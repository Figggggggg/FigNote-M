/**
 * AC-4 本地持久化与种子数据 + AC-5 错误态（BQB-2 轻 Spec）。
 * 覆盖：存储 key / 首次种子 / 刷新不丢 / 重置二次确认 /
 * 损坏 JSON / 结构不符 / 写入失败（配额）/ 存储不可用 / 重试与恢复。
 */
import { expect, test } from "@playwright/test";

import {
  NOTES_KEY,
  THEME_KEY,
  editorRegion,
  errorAlert,
  expectSaved,
  gotoApp,
  injectStore,
  listItems,
  listRegion,
  makeNote,
  makePayload,
  readStore,
  saveStatus,
} from "./helpers";

test.describe("AC-4 持久化与种子数据", () => {
  test("首次访问自动写入 4 条种子笔记（覆盖置顶/多标签/中英文/长文本）", async ({ page }) => {
    await gotoApp(page);
    const store = await readStore(page);
    expect(store?.version).toBe(1);
    expect(store?.seeded).toBe(true);
    expect(store?.notes).toHaveLength(4);
    expect(store?.notes.some((n) => n.pinned)).toBe(true);
    expect(store?.notes.some((n) => n.tags.length >= 2)).toBe(true);
    expect(store?.notes.some((n) => /^[A-Za-z]/.test(n.title))).toBe(true);
    expect(store?.notes.some((n) => n.content.length > 100)).toBe(true);
  });

  test("已保存数据刷新不丢；主题偏好持久化并在刷新后保持", async ({ page }) => {
    await gotoApp(page);
    await page.locator("header").getByRole("button", { name: "新建笔记" }).click();
    await editorRegion(page).getByRole("textbox", { name: "标题" }).fill("持久化验证");
    await expectSaved(page);

    // 主题切换 → dark 落盘
    await page.getByRole("button", { name: "切换浅色 / 深色主题" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    const theme = await page.evaluate((key) => window.localStorage.getItem(key), THEME_KEY);
    expect(theme).toBe("dark");

    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(listRegion(page).getByRole("button", { name: /^持久化验证/ })).toBeVisible();
  });

  test("重置示例数据：二次确认，取消不覆盖、确认恢复 4 条种子", async ({ page }) => {
    // 先删空进入空态（重置入口在空态与错误态提供）
    await gotoApp(page);
    for (let i = 0; i < 4; i += 1) {
      await editorRegion(page).getByRole("button", { name: "删除笔记" }).click();
      await page.getByRole("alertdialog").getByRole("button", { name: "删除笔记" }).click();
    }
    await expect(listItems(page)).toHaveCount(0);

    await listRegion(page).getByRole("button", { name: "恢复示例数据" }).click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toContainText("重置为示例数据？");
    await expect(dialog).toContainText("不可撤销");

    // 取消：仍为空
    await dialog.getByRole("button", { name: "取消" }).click();
    await expect(listItems(page)).toHaveCount(0);

    // 确认：恢复种子
    await listRegion(page).getByRole("button", { name: "恢复示例数据" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "重置示例数据" }).click();
    await expect(listItems(page)).toHaveCount(4);
    const store = await readStore(page);
    expect(store?.seeded).toBe(true);
    expect(store?.notes.some((n) => n.title === "周会要点：Stage 2 范围确认")).toBe(true);
  });
});

test.describe("AC-5 错误态与恢复", () => {
  test("损坏 JSON：可读错误 + 重试/重置入口，不白屏不暴露堆栈，原始数据不被静默覆盖", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });
    page.on("pageerror", (error) => consoleErrors.push(String(error)));
    await injectStore(page, null, "{这不是合法 JSON");
    await page.goto("/");
    await expect(page.getByText("打不开本地笔记")).toBeVisible();
    const alert = errorAlert(page);
    await expect(alert).toContainText("损坏");
    await expect(alert).not.toContainText("Error:");
    await expect(page.getByRole("button", { name: "重试读取" })).toBeVisible();
    await expect(page.getByRole("button", { name: "重置示例数据" })).toBeVisible();

    // 原始损坏数据未被覆盖
    const raw = await page.evaluate((key) => window.localStorage.getItem(key), NOTES_KEY);
    expect(raw).toBe("{这不是合法 JSON");

    // 重试读取：仍损坏 → 仍错误态
    await page.getByRole("button", { name: "重试读取" }).click();
    await expect(page.getByText("打不开本地笔记")).toBeVisible();

    // 重置恢复
    await page.getByRole("button", { name: "重置示例数据" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "重置示例数据" }).click();
    await expect(listItems(page)).toHaveCount(4);
    expect(consoleErrors).toEqual([]);
  });

  test("结构/版本不符：按损坏处理并可恢复", async ({ page }) => {
    await injectStore(page, { version: 2, seeded: true, notes: [] });
    await page.goto("/");
    await expect(page.getByText("打不开本地笔记")).toBeVisible();
    await expect(errorAlert(page)).toContainText("损坏");

    await page.getByRole("button", { name: "重置示例数据" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "重置示例数据" }).click();
    await expect(listItems(page)).toHaveCount(4);
  });

  test("修复存储后重试读取可恢复（不强制重置）", async ({ page }) => {
    await injectStore(page, null, "{bad");
    await page.goto("/");
    await expect(page.getByText("打不开本地笔记")).toBeVisible();

    const payload = makePayload([makeNote({ id: "fixed-1", title: "修复后的笔记" })]);
    await page.evaluate(
      ([key, value]) => window.localStorage.setItem(key as string, value as string),
      [NOTES_KEY, JSON.stringify(payload)] as const,
    );
    await page.getByRole("button", { name: "重试读取" }).click();
    await expect(listItems(page)).toHaveCount(1);
    await expect(listRegion(page).getByRole("button", { name: /^修复后的笔记/ })).toBeVisible();
  });

  test("写入失败（配额不足）：保存失败状态 + 横幅重试，恢复后重试成功且数据不丢", async ({
    page,
  }) => {
    await gotoApp(page);
    await page.locator("header").getByRole("button", { name: "新建笔记" }).click();

    // 模拟 QuotaExceededError：仅拦截笔记 key 的写入
    await page.evaluate((key) => {
      const original = Storage.prototype.setItem;
      // @ts-expect-error 测试注入
      window.__restoreSetItem = () => {
        Storage.prototype.setItem = original;
      };
      Storage.prototype.setItem = function (k: string, v: string) {
        if (k === key) {
          const error = new DOMException("quota exceeded", "QuotaExceededError");
          throw error;
        }
        return original.call(this, k, v);
      };
    }, NOTES_KEY);

    await editorRegion(page).getByRole("textbox", { name: "正文" }).fill("配额不足时写入的正文");
    await expect(saveStatus(page)).toHaveAttribute("data-status", "error", { timeout: 4000 });
    await expect(saveStatus(page)).toContainText("保存失败");
    const banner = errorAlert(page);
    await expect(banner).toContainText("存储空间不足");
    await expect(banner.getByRole("button", { name: "重试保存" })).toBeVisible();

    // 恢复存储后重试 → 成功落盘
    // @ts-expect-error 测试注入
    await page.evaluate(() => window.__restoreSetItem());
    await banner.getByRole("button", { name: "重试保存" }).click();
    await expect(saveStatus(page)).toHaveAttribute("data-status", "saved");
    const store = await readStore(page);
    expect(store?.notes.some((n) => n.content === "配额不足时写入的正文")).toBe(true);

    await page.reload();
    await expect(
      listRegion(page).getByRole("button", { name: /配额不足时写入的正文/ }),
    ).toBeVisible();
  });

  test("首次种子写入失败：进入错误态而非白屏", async ({ page }) => {
    await page.addInitScript((key) => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k: string, v: string) {
        if (k === key) throw new DOMException("quota exceeded", "QuotaExceededError");
        return original.call(this, k, v);
      };
    }, NOTES_KEY);
    await page.goto("/");
    await expect(page.getByText("打不开本地笔记")).toBeVisible();
    await expect(errorAlert(page)).toContainText("存储空间不足");
  });

  test("存储不可用（隐私模式）：可读提示 + 重试入口", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        configurable: true,
        get() {
          throw new DOMException("access denied", "SecurityError");
        },
      });
    });
    await page.goto("/");
    await expect(page.getByText("打不开本地笔记")).toBeVisible();
    await expect(errorAlert(page)).toContainText("无法访问本地存储");
    await expect(page.getByRole("button", { name: "重试读取" })).toBeVisible();
  });
});