/**
 * AC-2 笔记 CRUD 与实时编辑（BQB-2 轻 Spec）。
 * 覆盖：新建 / 选中查看 / 标题正文标签实时编辑 / trim 去重上限 /
 * 600ms 防抖自动保存与状态反馈 / 删除二次确认 / 重复提交。
 */
import { expect, test } from "@playwright/test";

import {
  NOTES_KEY,
  editorRegion,
  editorTag,
  expectSaved,
  gotoApp,
  listItems,
  listRegion,
  openDeleteDialog,
  readStore,
  saveStatus,
} from "./helpers";

test.describe("AC-2 笔记 CRUD 与实时编辑", () => {
  test("新建笔记：立即持久化、进入编辑、列表可见", async ({ page }) => {
    const errors = await gotoApp(page);
    await expect(listItems(page)).toHaveCount(4);

    await page.locator("header").getByRole("button", { name: "新建笔记" }).click();

    await expect(listItems(page)).toHaveCount(5);
    await expect(editorRegion(page).getByRole("textbox", { name: "标题" })).toHaveValue("");
    // 新建为立即保存（非防抖）
    await expect(saveStatus(page)).toHaveAttribute("data-status", "saved");
    const store = await readStore(page);
    expect(store?.notes).toHaveLength(5);
    expect(errors).toEqual([]);
  });

  test("选中查看：点击列表项切换编辑器内容", async ({ page }) => {
    await gotoApp(page);
    await listRegion(page).getByRole("button", { name: /^Grocery list/ }).click();
    await expect(editorRegion(page).getByRole("textbox", { name: "标题" })).toHaveValue(
      "Grocery list",
    );
    await expect(editorRegion(page).getByRole("textbox", { name: "正文" })).toContainText(
      "Oat milk",
    );
  });

  test("实时编辑标题与正文：保存中 → 已保存，落盘且刷新不丢", async ({ page }) => {
    await gotoApp(page);
    await page.locator("header").getByRole("button", { name: "新建笔记" }).click();

    const title = editorRegion(page).getByRole("textbox", { name: "标题" });
    const content = editorRegion(page).getByRole("textbox", { name: "正文" });
    await title.fill("审查测试笔记");
    // 防抖窗口内：状态为保存中，存储尚未更新
    expect(await saveStatus(page).getAttribute("data-status")).toBe("saving");
    await content.fill("第一段正文内容。\n第二段：防抖自动保存验证。");

    await expectSaved(page);
    const store = await readStore(page);
    const saved = store?.notes.find((n) => n.title === "审查测试笔记");
    expect(saved?.content).toBe("第一段正文内容。\n第二段：防抖自动保存验证。");

    await page.reload();
    await expect(listRegion(page).getByRole("button", { name: /^审查测试笔记/ })).toBeVisible();
  });

  test("AC-4 刷新不丢数据：防抖窗口内（<600ms）立即刷新，最新编辑不得丢失", async ({
    page,
  }) => {
    await gotoApp(page);
    await page.locator("header").getByRole("button", { name: "新建笔记" }).click();
    const content = editorRegion(page).getByRole("textbox", { name: "正文" });
    await content.fill("刷新前最后一刻写入的正文");
    // 不等待防抖落盘，立即刷新（模拟用户编辑后马上刷新页面的常见操作）
    await page.reload();
    await expect(editorRegion(page).getByRole("textbox", { name: "正文" })).toHaveValue(
      "刷新前最后一刻写入的正文",
      { timeout: 4000 },
    );
  });

  test("标签：trim、忽略大小写去重、空输入提示、最多 5 个、可删除", async ({ page }) => {
    await gotoApp(page);
    await page.locator("header").getByRole("button", { name: "新建笔记" }).click();

    const tagInput = editorRegion(page).getByRole("textbox", { name: /新增标签/ });
    const addButton = editorRegion(page).getByRole("button", { name: "添加" });
    const notice = editorRegion(page).getByRole("paragraph").filter({ hasText: /个标签|已经加过|请输入/ });

    // trim + 内部空白合并
    await tagInput.fill("  工作   汇报 ");
    await tagInput.press("Enter");
    await expect(editorTag(page, "工作 汇报")).toBeVisible();

    // 忽略大小写去重
    await tagInput.fill("English");
    await addButton.click();
    await tagInput.fill("english");
    await addButton.click();
    await expect(notice).toContainText("这个标签已经加过了");
    await expect(editorTag(page, "English")).toBeVisible();

    // 空输入
    await tagInput.fill("   ");
    await addButton.click();
    await expect(notice).toContainText("请输入标签名称");

    // 补满 5 个
    for (const tag of ["生活", "阅读", "灵感"]) {
      await tagInput.fill(tag);
      await addButton.click();
    }
    await expect(notice).toContainText("已使用 5/5 个标签");

    // 第 6 个：上限提示 + 输入禁用
    await expect(tagInput).toBeDisabled();
    await expect(addButton).toBeDisabled();
    await expect(editorRegion(page).getByPlaceholder("已达到标签上限")).toBeVisible();

    // 删除一个标签后可继续添加
    await editorTag(page, "生活").getByRole("button").click();
    await expect(editorTag(page, "生活")).toHaveCount(0);
    await expect(tagInput).toBeEnabled();
    await tagInput.fill("设计");
    await addButton.click();
    await expect(editorTag(page, "设计")).toBeVisible();

    await expectSaved(page);
    const store = await readStore(page);
    const note = store?.notes.find((n) => n.tags.includes("工作 汇报"));
    expect(note?.tags).toHaveLength(5);
    expect(note?.tags).not.toContain("生活");
  });

  test("删除：AlertDialog 二次确认，取消保留、确认删除并转移选中", async ({ page }) => {
    await gotoApp(page);
    await listRegion(page).getByRole("button", { name: /^Grocery list/ }).click();

    const dialog = await openDeleteDialog(page);
    await expect(dialog).toContainText("删除这条笔记？");
    await expect(dialog).toContainText("Grocery list");

    // 取消：笔记仍在
    await dialog.getByRole("button", { name: "取消" }).click();
    await expect(dialog).toBeHidden();
    await expect(listItems(page)).toHaveCount(4);

    // 确认：删除并选中下一条
    const dialog2 = await openDeleteDialog(page);
    await dialog2.getByRole("button", { name: "删除笔记" }).click();
    await expect(listItems(page)).toHaveCount(3);
    await expect(listRegion(page).getByRole("button", { name: /Grocery list/ })).toHaveCount(0);
    const store = await readStore(page);
    expect(store?.notes.some((n) => n.title === "Grocery list")).toBe(false);
    // 选中项转移到剩余笔记（编辑器非空）
    await expect(editorRegion(page).getByRole("textbox", { name: "标题" })).not.toHaveValue("");
  });

  test("删除全部笔记后进入空态，可恢复示例数据", async ({ page }) => {
    await gotoApp(page);
    for (let i = 0; i < 4; i += 1) {
      const dialog = await openDeleteDialog(page);
      await dialog.getByRole("button", { name: "删除笔记" }).click();
    }
    await expect(listItems(page)).toHaveCount(0);
    await expect(listRegion(page).getByText("还没有笔记")).toBeVisible();
    await expect(editorRegion(page).getByText("选择一条笔记开始编辑")).toBeVisible();

    // 空态提供恢复示例数据入口（二次确认）
    await listRegion(page).getByRole("button", { name: "恢复示例数据" }).click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toContainText("重置为示例数据？");
    await dialog.getByRole("button", { name: "重置示例数据" }).click();
    await expect(listItems(page)).toHaveCount(4);
  });

  test("重复提交：快速连续新建两条，均持久化且不串数据", async ({ page }) => {
    await gotoApp(page);
    const create = page.locator("header").getByRole("button", { name: "新建笔记" });
    await create.click();
    await create.click();
    await expect(listItems(page)).toHaveCount(6);
    await expectSaved(page);
    const store = await readStore(page);
    expect(store?.notes).toHaveLength(6);
    const ids = new Set(store?.notes.map((n) => n.id));
    expect(ids.size).toBe(6);
  });

  test("空标题与纯空白标题：列表显示占位「无标题笔记」", async ({ page }) => {
    await gotoApp(page);
    await page.locator("header").getByRole("button", { name: "新建笔记" }).click();
    await editorRegion(page).getByRole("textbox", { name: "标题" }).fill("   ");
    await expectSaved(page);
    await expect(listRegion(page).getByRole("button", { name: /无标题笔记/ }).first()).toBeVisible();
    const store = await readStore(page);
    expect(store?.notes.some((n) => n.title === "   ")).toBe(true);
  });

  test("存储 key 与结构符合契约", async ({ page }) => {
    await gotoApp(page);
    const store = await readStore(page);
    expect(store?.version).toBe(1);
    expect(typeof store?.seeded).toBe("boolean");
    const keys = await page.evaluate(() => Object.keys(window.localStorage));
    expect(keys).toContain(NOTES_KEY);
  });
});