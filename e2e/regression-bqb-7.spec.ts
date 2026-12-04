/**
 * BQB-7 P1 修复回归复验（BQB-8，R-023 / R-031）。
 *
 * 只覆盖本轮改动页面（记事本工作台）与关键路径：
 * - P1-1：防抖窗口内 pagehide / visibilitychange(hidden) / 刷新落盘，选中态记忆与失效回落。
 * - P1-2：200 字符标签 + 500 字符标题在 375 / 768 / 1280 × 浅/深下的截断与无横滚。
 * 断言口径沿用 BQB-5 审查线 helpers，不放宽既有断言。
 */
import { expect, test, type Page } from "@playwright/test";

import {
  editorRegion,
  editorTag,
  expectNoHorizontalOverflow,
  expectSaved,
  filterTag,
  gotoApp,
  injectStore,
  listItems,
  listRegion,
  makeNote,
  makePayload,
  readStore,
  saveStatus,
} from "./helpers";

const SELECTED_KEY = "multica-demo:selected-note:v1";
const THEME_KEY = "multica-demo:theme:v1";
const LONG_TITLE = "A".repeat(500);
const LONG_TAG = "T".repeat(200);
const LONG_CONTENT = `开头标记。${"很长的正文内容没有断行".repeat(1000)}结尾标记`;
const FIRST_SEED_TITLE = "周会要点：Stage 2 范围确认";

function worstCasePayload() {
  return makePayload([
    makeNote({
      id: "reg-long",
      title: LONG_TITLE,
      content: LONG_CONTENT,
      tags: [LONG_TAG, "工作"],
    }),
    makeNote({ id: "reg-normal", title: "普通笔记", content: "普通正文", tags: ["工作"] }),
  ]);
}

async function readSelectedId(page: Page) {
  return page.evaluate((key) => window.localStorage.getItem(key), SELECTED_KEY);
}

async function openLongNote(page: Page) {
  await listRegion(page).getByRole("button", { name: /^AAAA/ }).click();
  await expect(editorRegion(page).getByRole("textbox", { name: "标题" })).toHaveValue(LONG_TITLE);
}

/** 新建一条笔记并在防抖窗口内写入正文（不等待落盘）。 */
async function typeWithinDebounce(page: Page, content: string) {
  await page.locator("header").getByRole("button", { name: "新建笔记" }).click();
  const box = editorRegion(page).getByRole("textbox", { name: "正文" });
  await box.fill(content);
  await expect(saveStatus(page)).toHaveAttribute("data-status", "saving");
  const store = await readStore(page);
  expect(store?.notes.some((note) => note.content === content)).toBe(false);
  return box;
}

test.describe("P1-1 防抖窗口内落盘与选中态记忆（AC-4）", () => {
  test("pagehide：防抖窗口内触发 pagehide，挂起编辑立即落盘", async ({ page }) => {
    const errors = await gotoApp(page);
    const content = "pagehide 前最后一刻写入的正文";
    await typeWithinDebounce(page, content);

    await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));

    const store = await readStore(page);
    expect(store?.notes.some((note) => note.content === content)).toBe(true);
    expect(errors).toEqual([]);
  });

  test("visibilitychange(hidden)：切到后台立即落盘挂起编辑", async ({ page }) => {
    await gotoApp(page);
    const content = "切后台前最后一刻写入的正文";
    await typeWithinDebounce(page, content);

    await page.evaluate(() => {
      Object.defineProperty(document, "visibilityState", {
        configurable: true,
        get: () => "hidden",
      });
      document.dispatchEvent(new Event("visibilitychange"));
    });

    const store = await readStore(page);
    expect(store?.notes.some((note) => note.content === content)).toBe(true);
  });

  test("visibilitychange(visible)：可见性变化不触发额外写入", async ({ page }) => {
    await gotoApp(page);
    const content = "可见性变化不应落盘的正文";
    await typeWithinDebounce(page, content);

    await page.evaluate(() => {
      Object.defineProperty(document, "visibilityState", {
        configurable: true,
        get: () => "visible",
      });
      document.dispatchEvent(new Event("visibilitychange"));
    });

    const store = await readStore(page);
    expect(store?.notes.some((note) => note.content === content)).toBe(false);
  });

  test("600ms 防抖语义不变：窗口内不落盘，到点自动保存", async ({ page }) => {
    await gotoApp(page);
    const content = "防抖到点自动保存的正文";
    await typeWithinDebounce(page, content);

    await expectSaved(page);
    const store = await readStore(page);
    expect(store?.notes.some((note) => note.content === content)).toBe(true);
  });

  test("选中态记忆：刷新后回到上次选中的笔记，而非排序首条", async ({ page }) => {
    await gotoApp(page);
    await listRegion(page).getByRole("button", { name: /^Grocery list/ }).click();
    await expect(editorRegion(page).getByRole("textbox", { name: "标题" })).toHaveValue(
      "Grocery list",
    );

    const store = await readStore(page);
    const groceryId = store?.notes.find((note) => note.title === "Grocery list")?.id;
    expect(groceryId).toBeDefined();
    expect(await readSelectedId(page)).toBe(groceryId);

    await page.reload();
    await expect(listRegion(page)).toBeVisible();
    await expect(editorRegion(page).getByRole("textbox", { name: "标题" })).toHaveValue(
      "Grocery list",
    );
    expect(await readSelectedId(page)).toBe(groceryId);
  });

  test("选中态失效：记忆的笔记已删除时回落到排序首条", async ({ page }) => {
    await gotoApp(page);
    await page.evaluate((key) => window.localStorage.setItem(key, "note-that-no-longer-exists"), SELECTED_KEY);

    await page.reload();
    await expect(listRegion(page)).toBeVisible();
    await expect(editorRegion(page).getByRole("textbox", { name: "标题" })).toHaveValue(
      FIRST_SEED_TITLE,
    );
  });

  test("删除选中笔记后刷新：选中态转移到剩余首条并持久化", async ({ page }) => {
    await gotoApp(page);
    await listRegion(page).getByRole("button", { name: /^Grocery list/ }).click();
    await editorRegion(page).getByRole("button", { name: "删除笔记" }).click();
    const dialog = page.getByRole("alertdialog");
    await dialog.getByRole("button", { name: "删除笔记" }).click();
    await expect(listItems(page)).toHaveCount(3);

    const store = await readStore(page);
    const firstId = store?.notes.find((note) => note.title === FIRST_SEED_TITLE)?.id;
    expect(firstId).toBeDefined();
    expect(await readSelectedId(page)).toBe(firstId);

    await page.reload();
    await expect(editorRegion(page).getByRole("textbox", { name: "标题" })).toHaveValue(
      FIRST_SEED_TITLE,
    );
  });

  test("新建笔记立即落盘且刷新后仍选中该新笔记", async ({ page }) => {
    await gotoApp(page);
    await page.locator("header").getByRole("button", { name: "新建笔记" }).click();
    await editorRegion(page).getByRole("textbox", { name: "标题" }).fill("回归新建笔记");
    await expectSaved(page);

    const store = await readStore(page);
    const created = store?.notes.find((note) => note.title === "回归新建笔记");
    expect(created).toBeDefined();
    expect(await readSelectedId(page)).toBe(created?.id);

    await page.reload();
    await expect(editorRegion(page).getByRole("textbox", { name: "标题" })).toHaveValue(
      "回归新建笔记",
    );
  });
});

test.describe("P1-2 长文本截断与窄屏（AC-5 / B2）", () => {
  for (const width of [375, 768, 1280]) {
    for (const theme of ["light", "dark"] as const) {
      test(`${width} ${theme}：200 字符标签 + 500 字符标题无整页横滚，正文完整可见`, async ({
        page,
      }) => {
        const errors: string[] = [];
        page.on("console", (message) => {
          if (message.type() === "error") errors.push(message.text());
        });
        page.on("pageerror", (error) => errors.push(String(error)));

        await page.setViewportSize({ width, height: width < 768 ? 812 : 900 });
        await page.addInitScript(
          ([key, value]) => window.localStorage.setItem(key as string, value as string),
          [THEME_KEY, theme] as const,
        );
        await injectStore(page, worstCasePayload());
        await page.goto("/");
        await expect(listItems(page)).toHaveCount(2);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);

        // 列表视图：无横滚，超长标签 Chip 被截断且保留完整 title / 可访问名
        await expectNoHorizontalOverflow(page);
        await expect(
          listRegion(page).getByRole("button", { name: LONG_TAG }),
          "列表项可访问名应包含完整 200 字符标签",
        ).toBeVisible();
        const chipInfo = await page.evaluate((tag) => {
          const region = document.querySelector('[role="region"][aria-label="笔记列表"]');
          const nodes = [...(region?.querySelectorAll("li *") ?? [])];
          const el = nodes.find(
            (node) => node.children.length === 0 && (node.textContent ?? "") === tag,
          );
          if (!el) return null;
          const truncating = el.classList.contains("truncate") ? el : el.closest(".truncate");
          const titleCarrier = el.closest("[title]");
          return {
            title: titleCarrier?.getAttribute("title") ?? null,
            scrollWidth: truncating?.scrollWidth ?? 0,
            clientWidth: truncating?.clientWidth ?? 0,
          };
        }, LONG_TAG);
        expect(chipInfo, "列表 Chip 文本叶节点应存在").not.toBeNull();
        expect(chipInfo!.title, "Chip 应保留完整 title").toBe(LONG_TAG);
        expect(chipInfo!.scrollWidth).toBeGreaterThan(chipInfo!.clientWidth);

        // 筛选 Tag：可访问名完整（textValue），显示层截断
        await expect(filterTag(page, LONG_TAG)).toBeVisible();
        await expectNoHorizontalOverflow(page);

        // 编辑器：标题/正文完整持有，正文右缘不超出视口
        await openLongNote(page);
        await expectNoHorizontalOverflow(page);
        const content = editorRegion(page).getByRole("textbox", { name: "正文" });
        expect(await content.inputValue()).toBe(LONG_CONTENT);
        const box = await content.boundingBox();
        expect(box).not.toBeNull();
        expect(box!.x + box!.width).toBeLessThanOrEqual(width);
        expect(box!.width).toBeGreaterThan(0);

        // 编辑器标签与底部元信息行：截断且保留完整 title / 可访问名
        await expect(editorTag(page, LONG_TAG)).toBeVisible();
        const meta = await page.evaluate((title) => {
          const region = document.querySelector('[role="region"][aria-label="笔记编辑器"]');
          const nodes = [...(region?.querySelectorAll("span") ?? [])];
          const el = nodes.find((node) => (node.textContent ?? "") === `编辑：${title}`);
          if (!el) return null;
          return {
            title: el.getAttribute("title"),
            scrollWidth: el.scrollWidth,
            clientWidth: el.clientWidth,
          };
        }, LONG_TITLE);
        expect(meta, "编辑器底部元信息行应保留 title 并被截断").not.toBeNull();
        expect(meta!.title).toBe(LONG_TITLE);
        expect(meta!.scrollWidth).toBeGreaterThan(meta!.clientWidth);
        await expectNoHorizontalOverflow(page);

        // 既有交互不回归：窄屏编辑可落盘，返回列表正常
        if (width < 768) {
          await content.fill("窄屏回归编辑");
          await expectSaved(page);
          await expectNoHorizontalOverflow(page);
          await editorRegion(page).getByRole("button", { name: "返回笔记列表" }).click();
          await expect(listRegion(page)).toBeVisible();
          await expectNoHorizontalOverflow(page);
        }

        expect(errors).toEqual([]);
      });
    }
  }
});
