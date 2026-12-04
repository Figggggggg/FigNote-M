import { expect, test } from "@playwright/test";

test("首页返回 200，记事本工作台与种子笔记可用", async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") {
      consoleErrors.push(message.text());
    }
  });

  const response = await page.goto("/");
  expect(response?.status()).toBe(200);

  await expect(page.getByRole("heading", { level: 1 })).toContainText("Multica 记事本");
  await expect(page.getByRole("searchbox")).toBeVisible();
  await expect(page.getByRole("button", { name: "新建笔记" })).toBeVisible();

  // 首次访问自动加载 4 条种子笔记
  const noteList = page.getByRole("region", { name: "笔记列表" });
  await expect(noteList.getByRole("listitem")).toHaveCount(4);
  await expect(noteList.getByText("周会要点：Stage 2 范围确认")).toBeVisible();

  expect(consoleErrors).toEqual([]);
});
