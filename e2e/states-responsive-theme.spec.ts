/**
 * AC-5 三状态、响应式与主题（BQB-2 轻 Spec）。
 * 覆盖：SSR 骨架屏 / 空态 / 桌面双栏 / 移动端单栏切换 /
 * 320~1280 无横向滚动 / 浅深主题切换与冷启动（含系统偏好）。
 */
import { expect, test } from "@playwright/test";

import {
  THEME_KEY,
  editorRegion,
  expectNoHorizontalOverflow,
  gotoApp,
  injectStore,
  listItems,
  listRegion,
  makePayload,
} from "./helpers";

test("加载态：SSR 首帧即输出与就绪态同结构的骨架屏", async ({ page, request }) => {
  const response = await request.get("/");
  expect(response.status()).toBe(200);
  const html = await response.text();
  expect(html).toContain('aria-busy="true"');
  expect(html).toContain("正在加载本地笔记");
  // 骨架屏与就绪态同结构：头部 + 双栏区域占位
  expect(html).toContain("max-w-6xl");

  await gotoApp(page);
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
});

test("空态（无笔记）：说明 + 新建 / 恢复示例数据主操作", async ({ page }) => {
  await injectStore(page, makePayload([]));
  await page.goto("/");
  await expect(listRegion(page).getByText("还没有笔记")).toBeVisible();
  await expect(listRegion(page).getByRole("button", { name: "新建笔记" })).toBeVisible();
  await expect(listRegion(page).getByRole("button", { name: "恢复示例数据" })).toBeVisible();
  await expect(editorRegion(page).getByText("选择一条笔记开始编辑")).toBeVisible();

  // 空态直接新建可用
  await listRegion(page).getByRole("button", { name: "新建笔记" }).click();
  await expect(listItems(page)).toHaveCount(1);
});

test("桌面 1280：双栏同屏，无横向滚动", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await gotoApp(page);
  await expect(listRegion(page)).toBeVisible();
  await expect(editorRegion(page)).toBeVisible();
  const listBox = await listRegion(page).boundingBox();
  const editorBox = await editorRegion(page).boundingBox();
  expect(listBox && editorBox && editorBox.x > listBox.x + listBox.width - 2).toBe(true);
  await expectNoHorizontalOverflow(page);
});

test("768 边界：md 断点双栏；767 单栏切换", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 900 });
  await gotoApp(page);
  await expect(listRegion(page)).toBeVisible();
  await expect(editorRegion(page)).toBeVisible();

  await page.setViewportSize({ width: 767, height: 900 });
  await expect(editorRegion(page)).toBeHidden();
  await expect(listRegion(page)).toBeVisible();
});

test.describe("移动端 375（触控）", () => {
  test.use({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true });

  test("列表/编辑单栏切换：选中进入编辑、返回回到列表、新建直达编辑", async ({ page }) => {
    await gotoApp(page);
    await expect(listRegion(page)).toBeVisible();
    await expect(editorRegion(page)).toBeHidden();

    await listRegion(page).getByRole("button", { name: /^Grocery list/ }).click();
    await expect(editorRegion(page)).toBeVisible();
    await expect(listRegion(page)).toBeHidden();

    await page.getByRole("button", { name: "返回笔记列表" }).click();
    await expect(listRegion(page)).toBeVisible();
    await expect(editorRegion(page)).toBeHidden();

    await page.locator("header").getByRole("button", { name: "新建笔记" }).click();
    await expect(editorRegion(page)).toBeVisible();
    await expect(listRegion(page)).toBeHidden();
    await expectNoHorizontalOverflow(page);
  });

  test("移动端删除最后一条笔记后回到列表空态", async ({ page }) => {
    await injectStore(
      page,
      makePayload([
        {
          id: "only-1",
          title: "唯一笔记",
          content: "内容",
          tags: [],
          pinned: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ]),
    );
    await page.goto("/");
    await listRegion(page).getByRole("button", { name: /^唯一笔记/ }).click();
    await editorRegion(page).getByRole("button", { name: "删除笔记" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "删除笔记" }).click();
    await expect(listRegion(page)).toBeVisible();
    await expect(listRegion(page).getByText("还没有笔记")).toBeVisible();
  });

  test("375 无横向滚动（列表视图与编辑视图）", async ({ page }) => {
    await gotoApp(page);
    await expectNoHorizontalOverflow(page);
    await listRegion(page).getByRole("button", { name: /^周会要点/ }).click();
    await expectNoHorizontalOverflow(page);
  });
});

test("320 超窄屏：无横向滚动", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await gotoApp(page);
  await expectNoHorizontalOverflow(page);
  await listRegion(page).getByRole("button", { name: /^周会要点/ }).click();
  await expectNoHorizontalOverflow(page);
});

test.describe("主题切换与冷启动", () => {
  test("切换：class / data-theme / color-scheme 同步，再切回浅色", async ({ page }) => {
    await gotoApp(page);
    const html = page.locator("html");
    await expect(html).toHaveAttribute("data-theme", "light");

    await page.getByRole("button", { name: "切换浅色 / 深色主题" }).click();
    await expect(html).toHaveClass(/dark/);
    await expect(html).toHaveAttribute("data-theme", "dark");
    expect(await html.evaluate((el) => el.style.colorScheme)).toBe("dark");

    await page.getByRole("button", { name: "切换浅色 / 深色主题" }).click();
    await expect(html).toHaveAttribute("data-theme", "light");
    expect(await html.evaluate((el) => el.style.colorScheme)).toBe("light");
  });

  test("冷启动已保存深色：DOM 就绪时即为深色（首屏内联脚本，无浅色闪烁窗口）", async ({
    page,
  }) => {
    await page.addInitScript((key) => window.localStorage.setItem(key, "dark"), THEME_KEY);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const applied = await page.evaluate(() => ({
      dark: document.documentElement.classList.contains("dark"),
      dataTheme: document.documentElement.dataset.theme,
      colorScheme: document.documentElement.style.colorScheme,
    }));
    expect(applied).toEqual({ dark: true, dataTheme: "dark", colorScheme: "dark" });
  });

  test("冷启动无记录：跟随系统偏好（深色 / 浅色）", async ({ browser }) => {
    const darkContext = await browser.newContext({ colorScheme: "dark" });
    const darkPage = await darkContext.newPage();
    await darkPage.goto("/", { waitUntil: "domcontentloaded" });
    expect(await darkPage.evaluate(() => document.documentElement.dataset.theme)).toBe("dark");
    await darkContext.close();

    const lightContext = await browser.newContext({ colorScheme: "light" });
    const lightPage = await lightContext.newPage();
    await lightPage.goto("/", { waitUntil: "domcontentloaded" });
    expect(await lightPage.evaluate(() => document.documentElement.dataset.theme)).toBe("light");
    await lightContext.close();
  });

  test("非法主题记录：回退系统偏好，不报错", async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: "light" });
    const page = await context.newPage();
    await page.addInitScript((key) => window.localStorage.setItem(key, "blue"), THEME_KEY);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe("light");
    await context.close();
  });
});