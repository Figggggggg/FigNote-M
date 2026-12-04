/**
 * AC-3 列表管理、搜索与置顶（BQB-2 轻 Spec）。
 * 覆盖：列表项信息（占位标题/摘要/相对时间/置顶标识/标签）、
 * 标题+正文实时搜索、标签筛选、置顶排序（置顶优先 + 更新时间倒序）。
 */
import { expect, test } from "@playwright/test";

import { expectSaved, filterTag, gotoApp, listItems, listRegion } from "./helpers";

/** 读取当前列表顺序（每项标题）。 */
async function titleOrder(page: import("@playwright/test").Page): Promise<string[]> {
  return page.evaluate(() => {
    const region = document.querySelector('[role="region"][aria-label="笔记列表"]');
    return [...(region?.querySelectorAll("li") ?? [])].map(
      (li) => li.querySelector(".truncate")?.textContent?.trim() ?? "",
    );
  });
}

test.describe("AC-3 列表管理、搜索与置顶", () => {
  test("种子排序：置顶优先，其余按更新时间倒序", async ({ page }) => {
    await gotoApp(page);
    expect(await titleOrder(page)).toEqual([
      "周会要点：Stage 2 范围确认",
      "阅读笔记 · 《Web 可用性》",
      "Grocery list",
      "灵感碎片",
    ]);
  });

  test("列表项展示：摘要、相对时间（time[datetime]）、标签与置顶标识", async ({ page }) => {
    await gotoApp(page);
    const grocery = listItems(page).filter({ hasText: "Grocery list" });
    await expect(grocery).toContainText("Oat milk, brown rice");
    await expect(grocery.locator("time")).toHaveAttribute("datetime", /.+/);
    await expect(grocery).toContainText("2 小时前");
    await expect(grocery).toContainText("生活");
    await expect(grocery).toContainText("english");

    const reading = listItems(page).filter({ hasText: "阅读笔记" });
    await expect(reading).toContainText("5 分钟前");

    // 置顶标识：置顶项的列表按钮为「取消置顶：…」
    await expect(
      listRegion(page).getByRole("button", { name: /^取消置顶：周会要点/ }),
    ).toBeVisible();
  });

  test("实时搜索：标题与正文均命中，忽略大小写，计数联动", async ({ page }) => {
    await gotoApp(page);
    const search = page.getByRole("searchbox", { name: "搜索笔记" });

    await search.fill("oat milk");
    await expect(listItems(page)).toHaveCount(1);
    await expect(listRegion(page)).toContainText("1/4");
    await expect(listItems(page).first()).toContainText("Grocery list");

    await search.fill("GROCERY");
    await expect(listItems(page)).toHaveCount(1);

    await search.fill("周会");
    await expect(listItems(page)).toHaveCount(1);
    await expect(listItems(page).first()).toContainText("周会要点");

    // 清空按钮恢复全量
    await page.getByRole("button", { name: "Clear search" }).click();
    await expect(listItems(page)).toHaveCount(4);
  });

  test("搜索无结果：空态说明 + 清空筛选恢复", async ({ page }) => {
    await gotoApp(page);
    await page.getByRole("searchbox", { name: "搜索笔记" }).fill("zzz不存在的关键词");
    await expect(listItems(page)).toHaveCount(0);
    await expect(listRegion(page).getByText("没有找到匹配的笔记")).toBeVisible();
    await listRegion(page).getByRole("button", { name: "清空筛选" }).click();
    await expect(listItems(page)).toHaveCount(4);
  });

  test("标签筛选：单标签命中、与搜索组合、全部恢复", async ({ page }) => {
    await gotoApp(page);
    await filterTag(page, "工作").click();
    await expect(listItems(page)).toHaveCount(1);
    await expect(listItems(page).first()).toContainText("周会要点");

    // 组合搜索：生活标签 + oat → Grocery
    await filterTag(page, "全部").click();
    await filterTag(page, "生活").click();
    await page.getByRole("searchbox", { name: "搜索笔记" }).fill("oat");
    await expect(listItems(page)).toHaveCount(1);
    await expect(listItems(page).first()).toContainText("Grocery list");

    // 组合无结果 → 空态
    await page.getByRole("searchbox", { name: "搜索笔记" }).fill("zzz");
    await expect(listRegion(page).getByText("没有找到匹配的笔记")).toBeVisible();

    await listRegion(page).getByRole("button", { name: "清空筛选" }).click();
    await expect(listItems(page)).toHaveCount(4);
  });

  test("置顶/取消置顶：排序即时更新并持久化，编辑器与列表状态同步", async ({ page }) => {
    await gotoApp(page);
    await listRegion(page).getByRole("button", { name: /^置顶：Grocery list/ }).click();

    // 置顶组内按更新时间倒序：Grocery（2h）在周会（26h）之前
    expect(await titleOrder(page)).toEqual([
      "Grocery list",
      "周会要点：Stage 2 范围确认",
      "阅读笔记 · 《Web 可用性》",
      "灵感碎片",
    ]);
    const store = await page.evaluate(() =>
      JSON.parse(window.localStorage.getItem("multica-demo:notes:v1") ?? "{}"),
    );
    expect(store.notes.find((n: { title: string }) => n.title === "Grocery list").pinned).toBe(true);

    // 编辑器内置顶按钮同步为「取消置顶」
    await listRegion(page).getByRole("button", { name: /^Grocery list/ }).click();
    await page
      .getByRole("region", { name: "笔记编辑器" })
      .getByRole("button", { name: "取消置顶", exact: true })
      .click();
    expect(await titleOrder(page)).toEqual([
      "周会要点：Stage 2 范围确认",
      "阅读笔记 · 《Web 可用性》",
      "Grocery list",
      "灵感碎片",
    ]);
  });

  test("编辑笔记后更新时间刷新，排序上移（非置顶组内）", async ({ page }) => {
    await gotoApp(page);
    await listRegion(page).getByRole("button", { name: /^灵感碎片/ }).click();
    await page
      .getByRole("region", { name: "笔记编辑器" })
      .getByRole("textbox", { name: "正文" })
      .fill("更新后的正文");
    await expectSaved(page);
    const order = await titleOrder(page);
    expect(order[0]).toBe("周会要点：Stage 2 范围确认"); // 置顶仍第一
    expect(order[1]).toBe("灵感碎片"); // 刚编辑，上移到非置顶组首位
  });
});