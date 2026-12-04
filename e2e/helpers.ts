/**
 * 质量审查线 e2e 共享工具（R-031：审查线只写测试代码）。
 * 契约来源：BQB-2 轻 Spec（存储 key / Note 模型 / 验收标准 AC-1 ~ AC-5）。
 */
import { expect, type Page } from "@playwright/test";

export const NOTES_KEY = "multica-demo:notes:v1";
export const THEME_KEY = "multica-demo:theme:v1";

export interface TestNote {
  id: string;
  title: string;
  content: string;
  tags: string[];
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

/** 构造注入用笔记（时间默认合法 ISO，避免触发损坏校验）。 */
export function makeNote(partial: Partial<TestNote> & { id: string }): TestNote {
  const now = new Date().toISOString();
  return {
    title: "",
    content: "",
    tags: [],
    pinned: false,
    createdAt: now,
    updatedAt: now,
    ...partial,
  };
}

export function makePayload(notes: TestNote[], seeded = false) {
  return { version: 1, seeded, notes };
}

/** 在页面加载前注入存储内容。 */
export async function injectStore(page: Page, payload: unknown, raw?: string) {
  const value = raw ?? JSON.stringify(payload);
  await page.addInitScript(
    ([key, v]) => {
      window.localStorage.setItem(key as string, v as string);
    },
    [NOTES_KEY, value] as const,
  );
}

export async function readStore(page: Page): Promise<{
  version: number;
  seeded: boolean;
  notes: TestNote[];
} | null> {
  return page.evaluate((key) => {
    const raw = window.localStorage.getItem(key);
    return raw === null ? null : JSON.parse(raw);
  }, NOTES_KEY);
}

/** 打开应用并等待就绪（列表区域可见）。 */
export async function gotoApp(page: Page) {
  const consoleErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(String(error)));
  await page.goto("/");
  await expect(page.getByRole("region", { name: "笔记列表" })).toBeVisible();
  return consoleErrors;
}

export function listRegion(page: Page) {
  return page.getByRole("region", { name: "笔记列表" });
}

export function editorRegion(page: Page) {
  return page.getByRole("region", { name: "笔记编辑器" });
}

export function listItems(page: Page) {
  return listRegion(page).getByRole("listitem");
}

export function saveStatus(page: Page) {
  return page.getByTestId("save-status");
}

/** 等待防抖自动保存落盘（600ms + 余量）。 */
export async function expectSaved(page: Page) {
  await expect(saveStatus(page)).toHaveAttribute("data-status", "saved", { timeout: 4000 });
}

/** 断言无横向滚动（B3）。 */
export async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    overflow.scrollWidth,
    `横向溢出: scrollWidth=${overflow.scrollWidth} clientWidth=${overflow.clientWidth}`,
  ).toBeLessThanOrEqual(overflow.clientWidth + 1);
}

/** 标签筛选 grid 中的某个标签。 */
export function filterTag(page: Page, tag: string) {
  return page.getByRole("grid", { name: "按标签筛选" }).getByRole("row", { name: tag, exact: true });
}

/** 编辑器已添加标签 grid 中的某个标签。 */
export function editorTag(page: Page, tag: string) {
  return page.getByRole("grid", { name: "已添加的标签" }).getByRole("row", { name: tag, exact: true });
}

export async function openDeleteDialog(page: Page) {
  await editorRegion(page).getByRole("button", { name: "删除笔记" }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toBeVisible();
  return dialog;
}

/** 应用内错误提示（排除 Next.js 路由播报器的 role=alert 空节点）。 */
export function errorAlert(page: Page) {
  return page.locator('[role="alert"]:not(#__next-route-announcer__)');
}