/**
 * 最坏情况数据与边界（break-ui 口径，B2 长文本/极端数据）。
 * 覆盖：超长无断行标题/正文/标签、emoji/RTL、XSS 字符串、空白标题、
 * 加载期标签归一化、大量笔记、超长搜索词、重复高频操作。
 */
import { expect, test } from "@playwright/test";

import {
  editorRegion,
  expectNoHorizontalOverflow,
  expectSaved,
  gotoApp,
  injectStore,
  listItems,
  listRegion,
  makeNote,
  makePayload,
  readStore,
} from "./helpers";

const LONG_TITLE = "A".repeat(500);
const LONG_CONTENT = `开头标记。${"很长的正文内容没有断行".repeat(1000)}结尾标记`;
const LONG_TAG = "T".repeat(200);

function worstCasePayload() {
  return makePayload([
    makeNote({
      id: "worst-long",
      title: LONG_TITLE,
      content: LONG_CONTENT,
      tags: [LONG_TAG, "工作", "emoji🚀", "   ", "DUP", "dup", "extra6"],
    }),
    makeNote({
      id: "worst-xss",
      title: "<img src=x onerror=alert(1)>",
      content: "<script>alert('xss')</script> & \"quotes\" 'single'",
    }),
    makeNote({
      id: "worst-emoji",
      title: "🚀📝🎉",
      content: "مرحبا بالعالم\nעברית שלום\n🇨🇳🇺🇸 flags",
      tags: ["🚀"],
    }),
    makeNote({ id: "worst-blank", title: "   ", content: "纯空白标题" }),
    makeNote({ id: "worst-digits", title: "1234567890".repeat(30), content: "9".repeat(5000) }),
  ]);
}

test.describe("最坏情况数据", () => {
  test("超长/emoji/XSS/空白数据：可加载、不撑破布局、内容按文本渲染", async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });
    page.on("pageerror", (error) => consoleErrors.push(String(error)));
    page.on("dialog", async (dialog) => {
      consoleErrors.push(`意外弹窗: ${dialog.message()}`);
      await dialog.dismiss();
    });

    await injectStore(page, worstCasePayload());
    await page.goto("/");
    await expect(listItems(page)).toHaveCount(5);

    // 加载期标签归一化（trim / 忽略大小写去重 / 上限 5）：以 UI 为准
    // （存储仅在再次保存时重写，读取不改动原始记录）
    await listRegion(page).getByRole("button", { name: /^AAAA/ }).click();
    const tagGrid = page.getByRole("grid", { name: "已添加的标签" });
    await expect(tagGrid.getByRole("row")).toHaveCount(5);
    await expect(tagGrid.getByRole("row", { name: "DUP", exact: true })).toBeVisible();
    await expect(tagGrid.getByRole("row", { name: "dup", exact: true })).toHaveCount(0);
    await expect(
      page.getByRole("grid", { name: "按标签筛选" }).getByRole("row", { name: "dup", exact: true }),
    ).toHaveCount(0);

    // 桌面与窄屏均无横向滚动
    await expectNoHorizontalOverflow(page);

    // 超长标题在列表中截断显示（不撑破）
    const truncated = await page.evaluate(() => {
      const region = document.querySelector('[role="region"][aria-label="笔记列表"]');
      const el = [...(region?.querySelectorAll(".truncate") ?? [])].find((n) =>
        (n.textContent ?? "").startsWith("AAAA"),
      );
      if (!el) return null;
      return { scrollWidth: el.scrollWidth, clientWidth: el.clientWidth };
    });
    expect(truncated).not.toBeNull();
    expect(truncated!.scrollWidth).toBeGreaterThan(truncated!.clientWidth); // 确实被截断
    await expectNoHorizontalOverflow(page);

    // XSS 字符串按纯文本渲染
    await expect(
      listRegion(page).getByRole("button", { name: /^<img src=x onerror=alert\(1\)>/ }),
    ).toBeVisible();

    // 打开超长笔记：编辑器可完整持有内容
    await listRegion(page).getByRole("button", { name: /^AAAA/ }).click();
    await expect(editorRegion(page).getByRole("textbox", { name: "标题" })).toHaveValue(LONG_TITLE);
    const contentValue = await editorRegion(page)
      .getByRole("textbox", { name: "正文" })
      .inputValue();
    expect(contentValue).toBe(LONG_CONTENT);
    await expectNoHorizontalOverflow(page);
    // 编辑器内容不得被超长标题挤出可视区域（B2 长文本：不溢出、不撑破）
    const contentBox = await editorRegion(page)
      .getByRole("textbox", { name: "正文" })
      .boundingBox();
    expect(contentBox).not.toBeNull();
    expect(contentBox!.x + contentBox!.width).toBeLessThanOrEqual(1280);

    // 超长正文内关键词仍可搜索命中
    await page.getByRole("searchbox", { name: "搜索笔记" }).fill("结尾标记");
    await expect(listItems(page)).toHaveCount(1);

    expect(consoleErrors).toEqual([]);
  });

  test("375 窄屏下的最坏情况数据：无横向滚动、可编辑", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await injectStore(page, worstCasePayload());
    await page.goto("/");
    await expect(listItems(page)).toHaveCount(5);
    await expectNoHorizontalOverflow(page);

    await listRegion(page).getByRole("button", { name: /^AAAA/ }).click();
    await expectNoHorizontalOverflow(page);
    await editorRegion(page).getByRole("textbox", { name: "正文" }).fill("窄屏编辑");
    await expectSaved(page);
    await expectNoHorizontalOverflow(page);
  });

  test("150 条笔记：全量渲染、搜索可用、无崩溃", async ({ page }) => {
    const notes = Array.from({ length: 150 }, (_, i) =>
      makeNote({
        id: `bulk-${i}`,
        title: `批量笔记 ${i}`,
        content: `第 ${i} 条内容`,
        tags: i % 2 === 0 ? ["批量"] : [],
        updatedAt: new Date(Date.now() - i * 60_000).toISOString(),
      }),
    );
    await injectStore(page, makePayload(notes));
    const start = Date.now();
    await page.goto("/");
    await expect(listItems(page)).toHaveCount(150);
    const elapsed = Date.now() - start;
    // 记录性能证据（不设硬断言；B8：>100 项建议虚拟化，见审查报告）
    console.log(`[audit] 150 条笔记首屏就绪耗时 ${elapsed}ms`);

    await page.getByRole("searchbox", { name: "搜索笔记" }).fill("批量笔记 149");
    await expect(listItems(page)).toHaveCount(1);
    await expectNoHorizontalOverflow(page);
  });

  test("超长搜索词（1000 字符）：不崩溃，给出无结果空态", async ({ page }) => {
    await gotoApp(page);
    await page.getByRole("searchbox", { name: "搜索笔记" }).fill("x".repeat(1000));
    await expect(listRegion(page).getByText("没有找到匹配的笔记")).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test("高频重复置顶切换：状态一致且最终持久化", async ({ page }) => {
    await gotoApp(page);
    const pin = listRegion(page).getByRole("button", { name: /^置顶：Grocery list/ });
    for (let i = 0; i < 5; i += 1) {
      await listRegion(page).getByRole("button", { name: /置顶：Grocery list/ }).click();
    }
    await expectSaved(page);
    const store = await readStore(page);
    const grocery = store?.notes.find((n) => n.title === "Grocery list");
    expect(grocery?.pinned).toBe(true);
    await expect(pin).toHaveCount(0);
    await expect(
      listRegion(page).getByRole("button", { name: /^取消置顶：Grocery list/ }),
    ).toBeVisible();
  });
});