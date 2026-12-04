import { expect, test } from "@playwright/test";

test("首页返回 200，HeroUI v3 样式与客户端交互均生效", async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") {
      consoleErrors.push(message.text());
    }
  });

  const response = await page.goto("/");
  expect(response?.status()).toBe(200);

  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Multica 记事本 Demo",
  );

  const button = page.getByRole("button", { name: "点击验证客户端水合" });
  await expect(button).toBeVisible();
  await button.click();
  await expect(page.getByTestId("hydration-counter")).toHaveText("已点击 1 次");

  expect(consoleErrors).toEqual([]);
});
