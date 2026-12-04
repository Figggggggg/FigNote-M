import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { NOTES_STORAGE_KEY } from "@/lib/notes";

import { NotepadApp } from "./notepad-app";

const SEED_TITLES = [
  "周会要点：Stage 2 范围确认",
  "Grocery list",
  "阅读笔记 · 《Web 可用性》",
  "灵感碎片",
];

function renderApp() {
  return render(<NotepadApp autoSaveDelayMs={20} />);
}

async function renderReady() {
  const user = userEvent.setup();
  renderApp();

  await screen.findByRole("heading", { name: "Multica 记事本" });
  const list = screen.getByRole("region", { name: "笔记列表" });
  await waitFor(() => expect(within(list).getAllByRole("listitem")).toHaveLength(4));

  return { user, list };
}

function readStoredNotes() {
  const raw = window.localStorage.getItem(NOTES_STORAGE_KEY);
  if (raw === null) return null;

  return JSON.parse(raw) as { notes: Array<{ id: string; title: string; tags: string[]; pinned: boolean }> };
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("NotepadApp", () => {
  it("首次打开自动加载 4 条种子笔记并显示已保存状态", async () => {
    const { list } = await renderReady();

    for (const title of SEED_TITLES) {
      expect(within(list).getByText(title)).toBeInTheDocument();
    }

    expect(screen.getByTestId("save-status")).toHaveTextContent("已保存");
    expect(readStoredNotes()?.notes).toHaveLength(4);
  });

  it("新建笔记后可直接编辑标题，并在防抖后自动保存", async () => {
    const { user } = await renderReady();

    await user.click(screen.getByRole("button", { name: "新建笔记" }));

    const editor = screen.getByRole("region", { name: "笔记编辑器" });
    const titleInput = within(editor).getByLabelText("标题");

    await user.type(titleInput, "测试新笔记");

    await waitFor(
      () => {
        expect(window.localStorage.getItem(NOTES_STORAGE_KEY)).toContain("测试新笔记");
      },
      { timeout: 2000 },
    );

    await waitFor(() => expect(screen.getByTestId("save-status")).toHaveTextContent("已保存"));
    expect(readStoredNotes()?.notes).toHaveLength(5);
  });

  it("正文编辑会更新摘要并保持自动保存", async () => {
    const { user } = await renderReady();

    const editor = screen.getByRole("region", { name: "笔记编辑器" });
    const contentInput = within(editor).getByLabelText("正文");

    await user.clear(contentInput);
    await user.type(contentInput, "更新后的正文内容");

    await waitFor(
      () => {
        expect(window.localStorage.getItem(NOTES_STORAGE_KEY)).toContain("更新后的正文内容");
      },
      { timeout: 2000 },
    );
  });

  it("搜索按标题与正文实时过滤列表", async () => {
    const { user, list } = await renderReady();

    const search = within(list).getByRole("searchbox");
    await user.type(search, "Grocery");

    await waitFor(() => expect(within(list).getAllByRole("listitem")).toHaveLength(1));
    expect(within(list).getByText("Grocery list")).toBeInTheDocument();

    await user.clear(search);
    await waitFor(() => expect(within(list).getAllByRole("listitem")).toHaveLength(4));
  });

  it("标签筛选只保留带该标签的笔记，且可清空筛选", async () => {
    const { user, list } = await renderReady();

    const tagFilter = within(list).getByRole("group", { name: "标签筛选" });
    await user.click(within(tagFilter).getByText("阅读"));

    await waitFor(() => expect(within(list).getAllByRole("listitem")).toHaveLength(1));
    expect(within(list).getByText("阅读笔记 · 《Web 可用性》")).toBeInTheDocument();

    await user.click(within(tagFilter).getByText("全部"));
    await waitFor(() => expect(within(list).getAllByRole("listitem")).toHaveLength(4));
  });

  it("删除笔记需二次确认，确认后从列表与存储中移除", async () => {
    const { user, list } = await renderReady();

    await user.click(screen.getByRole("button", { name: "取消置顶：周会要点：Stage 2 范围确认" }));
    await waitFor(() => expect(within(list).getAllByRole("listitem")).toHaveLength(4));

    await user.click(screen.getByRole("button", { name: "删除笔记" }));

    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("删除这条笔记？")).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "删除笔记" }));

    await waitFor(() => expect(within(list).getAllByRole("listitem")).toHaveLength(3));
    expect(readStoredNotes()?.notes).toHaveLength(3);
  });

  it("取消置顶后按更新时间重新排序并持久化", async () => {
    const { user, list } = await renderReady();

    await waitFor(() => {
      expect(within(list).getAllByRole("listitem")[0]).toHaveTextContent(SEED_TITLES[0]!);
    });

    await user.click(screen.getByRole("button", { name: "取消置顶：周会要点：Stage 2 范围确认" }));

    await waitFor(() => {
      expect(within(list).getAllByRole("listitem")[0]).toHaveTextContent(
        "阅读笔记 · 《Web 可用性》",
      );
    });
    await waitFor(() =>
      expect(readStoredNotes()?.notes.filter((note) => note.pinned)).toHaveLength(0),
    );
  });

  it("无笔记时展示空态并可恢复示例数据", async () => {
    window.localStorage.setItem(
      NOTES_STORAGE_KEY,
      JSON.stringify({ version: 1, seeded: false, notes: [] }),
    );

    const user = userEvent.setup();
    renderApp();

    await screen.findByRole("heading", { name: "Multica 记事本" });
    const list = screen.getByRole("region", { name: "笔记列表" });

    expect(await within(list).findByText("还没有笔记")).toBeInTheDocument();
    expect(within(list).getByRole("button", { name: "新建笔记" })).toBeInTheDocument();

    await user.click(within(list).getByRole("button", { name: "恢复示例数据" }));

    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "重置示例数据" }));

    await waitFor(() => expect(within(list).getAllByRole("listitem")).toHaveLength(4));
  });

  it("搜索无结果时展示空态并提供清空筛选", async () => {
    const { user, list } = await renderReady();

    await user.type(within(list).getByRole("searchbox"), "不存在的关键词");

    expect(await within(list).findByText("没有找到匹配的笔记")).toBeInTheDocument();
    await user.click(within(list).getByRole("button", { name: "清空筛选" }));

    await waitFor(() => expect(within(list).getAllByRole("listitem")).toHaveLength(4));
  });

  it("存储数据损坏时展示错误态，重置示例数据后恢复", async () => {
    window.localStorage.setItem(NOTES_STORAGE_KEY, "{broken");

    const user = userEvent.setup();
    renderApp();

    expect(await screen.findByText("打不开本地笔记")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("本地笔记数据已损坏");

    await user.click(screen.getByRole("button", { name: "重置示例数据" }));

    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "重置示例数据" }));

    await screen.findByRole("heading", { name: "Multica 记事本" });
    const list = screen.getByRole("region", { name: "笔记列表" });
    await waitFor(() => expect(within(list).getAllByRole("listitem")).toHaveLength(4));
    expect(screen.getByTestId("save-status")).toHaveTextContent("已保存");
  });

  it("标签超过上限时提示且不追加", async () => {
    const { user } = await renderReady();

    const editor = screen.getByRole("region", { name: "笔记编辑器" });
    const tagInput = within(editor).getByLabelText("新增标签（回车添加）");

    for (const tag of ["一", "二", "三"]) {
      await user.type(tagInput, `${tag}{Enter}`);
    }

    await waitFor(() => {
      const stored = readStoredNotes();
      const tags = stored?.notes.find((note) => note.title === SEED_TITLES[0])?.tags ?? [];
      expect(tags).toEqual(["工作", "会议", "一", "二", "三"]);
    });

    expect(within(editor).getByLabelText("新增标签（回车添加）")).toBeDisabled();
    expect(within(editor).getByText("已使用 5/5 个标签")).toBeInTheDocument();
  });
});
