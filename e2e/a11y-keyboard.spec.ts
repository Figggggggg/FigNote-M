/**
 * 可访问性与键盘走查（B7）。
 * 覆盖：可访问名称完整性 / lang / h1 / 键盘搜索与选中 /
 * 弹窗焦点陷阱、Esc 关闭、焦点回归 / aria-live 状态播报 / focus-visible。
 */
import { expect, test } from "@playwright/test";

import { editorRegion, gotoApp, listRegion } from "./helpers";

test("所有按钮均有可访问名称；图标按钮有 aria-label", async ({ page }) => {
  await gotoApp(page);
  const nameless = await page.evaluate(() => {
    const accName = (el: Element): string => {
      const labelledby = el.getAttribute("aria-labelledby");
      if (labelledby) {
        return labelledby
          .split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent?.trim() ?? "")
          .join(" ")
          .trim();
      }
      return (el.getAttribute("aria-label") ?? el.textContent ?? "").trim();
    };
    return [...document.querySelectorAll("button")]
      .filter((el) => accName(el).length === 0)
      .map((el) => el.outerHTML.slice(0, 120));
  });
  expect(nameless).toEqual([]);

  for (const name of ["切换浅色 / 深色主题", "删除笔记"]) {
    await expect(page.getByRole("button", { name })).toHaveCount(1);
  }
  // 「返回笔记列表」仅移动端渲染（md:hidden），在移动端用例中覆盖
});

test("文档语言与标题层级：lang=zh-CN，唯一 h1", async ({ page }) => {
  await gotoApp(page);
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Multica 记事本");
});

test("键盘走查：Tab 可达搜索与新建，Enter 选中列表项", async ({ page }) => {
  await gotoApp(page);
  // 从 body 开始 Tab，应能到达搜索框
  await page.keyboard.press("Tab");
  let reachedSearch = false;
  for (let i = 0; i < 12; i += 1) {
    const active = await page.evaluate(() => {
      const el = document.activeElement;
      return { role: el?.getAttribute("role"), type: el?.getAttribute("type"), label: el?.getAttribute("aria-label") };
    });
    if (active.type === "search") {
      reachedSearch = true;
      break;
    }
    await page.keyboard.press("Tab");
  }
  expect(reachedSearch).toBe(true);

  await page.keyboard.type("Grocery");
  await expect(listRegion(page).getByRole("listitem")).toHaveCount(1);

  // 继续 Tab 直到焦点落在列表项按钮上（中间可能经过清空按钮与标签筛选）
  let reachedItem = false;
  for (let i = 0; i < 20; i += 1) {
    await page.keyboard.press("Tab");
    reachedItem = await page.evaluate(() => {
      const el = document.activeElement;
      return el?.tagName === "BUTTON" && (el.textContent ?? "").includes("Grocery list");
    });
    if (reachedItem) break;
  }
  expect(reachedItem).toBe(true);
  await page.keyboard.press("Enter");
  await expect(editorRegion(page).getByRole("textbox", { name: "标题" })).toHaveValue("Grocery list");
});

test("删除弹窗：焦点陷阱、显式取消关闭且焦点回到触发按钮", async ({ page }) => {
  await gotoApp(page);
  const trigger = editorRegion(page).getByRole("button", { name: "删除笔记" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toBeVisible();

  // 焦点在弹窗内
  expect(
    await page.evaluate(() => {
      const d = document.querySelector('[role="alertdialog"]');
      return d?.contains(document.activeElement) ?? false;
    }),
  ).toBe(true);

  // Tab 陷阱：多次 Tab 焦点仍在弹窗内
  for (let i = 0; i < 6; i += 1) {
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(() => {
        const d = document.querySelector('[role="alertdialog"]');
        return d?.contains(document.activeElement) ?? false;
      }),
    ).toBe(true);
  }

  // HeroUI v3 AlertDialog 内置 isKeyboardDismissDisabled=true / isDismissable=false：
  // Esc 与点击背景不关闭（破坏性确认需显式选择，B7「组件库已内置时不要覆盖」）。
  await page.keyboard.press("Escape");
  await expect(dialog).toBeVisible();

  // 显式取消：关闭且焦点回到触发按钮
  await dialog.getByRole("button", { name: "取消", exact: true }).click();
  await expect(dialog).toBeHidden();
  expect(
    await page.evaluate(() => document.activeElement?.getAttribute("aria-label")),
  ).toBe("删除笔记");
});

test("状态播报：保存状态 role=status，标签提示 aria-live=polite", async ({ page }) => {
  await gotoApp(page);
  await expect(page.getByTestId("save-status")).toHaveAttribute("role", "status");
  await expect(
    editorRegion(page).locator('[aria-live="polite"]'),
  ).toContainText("已使用 2/5 个标签");
});

test("键盘 focus-visible：列表项按钮有可见焦点样式", async ({ page }) => {
  await gotoApp(page);
  const itemButton = listRegion(page).getByRole("button", { name: /^Grocery list/ });
  await page.keyboard.press("Tab");
  // 直接以键盘方式聚焦列表项
  await itemButton.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  const focusStyle = await itemButton.evaluate((el) => {
    const style = getComputedStyle(el);
    return { boxShadow: style.boxShadow, outline: style.outlineStyle };
  });
  const visible = focusStyle.boxShadow !== "none" || focusStyle.outline !== "none";
  expect(visible).toBe(true);
});