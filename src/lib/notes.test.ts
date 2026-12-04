import { describe, expect, it } from "vitest";

import {
  ALL_TAGS_FILTER_KEY,
  MAX_TAGS_PER_NOTE,
  addTagToNote,
  collectTags,
  createNote,
  filterNotes,
  formatAbsoluteTime,
  formatRelativeTime,
  normalizeTagText,
  normalizeTags,
  noteDisplayTitle,
  noteExcerpt,
  sortNotes,
  type Note,
} from "./notes";

function makeNote(overrides: Partial<Note> & { id: string }): Note {
  return {
    title: "",
    content: "",
    tags: [],
    pinned: false,
    createdAt: "2026-12-01T08:00:00.000Z",
    updatedAt: "2026-12-01T08:00:00.000Z",
    ...overrides,
  };
}

describe("标签归一化", () => {
  it("trim 并合并内部连续空白", () => {
    expect(normalizeTagText("  工作   会议  ")).toBe("工作 会议");
  });

  it("去重时忽略大小写并保留首次出现的写法", () => {
    expect(normalizeTags(["Work", "work", " WORK ", "生活"])).toEqual(["Work", "生活"]);
  });

  it("最多保留 5 个标签并丢弃空标签", () => {
    expect(normalizeTags(["a", " ", "b", "c", "d", "e", "f"])).toEqual([
      "a",
      "b",
      "c",
      "d",
      "e",
    ]);
  });

  it("addTagToNote 覆盖新增 / 重复 / 上限 / 空值四种结果", () => {
    expect(addTagToNote(["工作"], "  会议 ")).toEqual({
      status: "added",
      tags: ["工作", "会议"],
    });
    expect(addTagToNote(["Work"], "work").status).toBe("duplicate");
    expect(addTagToNote(["a", "b", "c", "d", "e"], "f")).toEqual({
      status: "limit",
      tags: ["a", "b", "c", "d", "e"],
    });
    expect(addTagToNote(["工作"], "   ").status).toBe("empty");
  });
});

describe("列表排序", () => {
  it("置顶优先，同级按更新时间倒序，且不修改入参", () => {
    const notes = [
      makeNote({ id: "old", updatedAt: "2026-12-01T08:00:00.000Z" }),
      makeNote({ id: "pinned", pinned: true, updatedAt: "2026-12-01T07:00:00.000Z" }),
      makeNote({ id: "new", updatedAt: "2026-12-02T08:00:00.000Z" }),
    ];
    const snapshot = notes.map((note) => note.id);

    expect(sortNotes(notes).map((note) => note.id)).toEqual(["pinned", "new", "old"]);
    expect(notes.map((note) => note.id)).toEqual(snapshot);
  });

  it("更新时间相同按 id 稳定排序", () => {
    const notes = [
      makeNote({ id: "b", updatedAt: "2026-12-01T08:00:00.000Z" }),
      makeNote({ id: "a", updatedAt: "2026-12-01T08:00:00.000Z" }),
    ];

    expect(sortNotes(notes).map((note) => note.id)).toEqual(["a", "b"]);
  });
});

describe("搜索与标签筛选", () => {
  const notes = [
    makeNote({ id: "1", title: "周会要点", content: "讨论 Stage 2 范围", tags: ["工作"] }),
    makeNote({ id: "2", title: "Grocery list", content: "Oat milk", tags: ["生活"] }),
    makeNote({ id: "3", title: "阅读笔记", content: "可用性设计", tags: ["阅读", "设计"] }),
  ];

  it("关键词匹配标题与正文，忽略大小写与首尾空白", () => {
    expect(filterNotes(notes, { query: "  grocery " }).map((note) => note.id)).toEqual(["2"]);
    expect(filterNotes(notes, { query: "stage 2" }).map((note) => note.id)).toEqual(["1"]);
    expect(filterNotes(notes, { query: "可用性" }).map((note) => note.id)).toEqual(["3"]);
  });

  it("标签筛选与关键词可叠加", () => {
    expect(filterNotes(notes, { tag: "阅读" }).map((note) => note.id)).toEqual(["3"]);
    expect(filterNotes(notes, { tag: "工作", query: "可用性" })).toEqual([]);
  });

  it("空关键词返回全部，空标签等于不过滤", () => {
    expect(filterNotes(notes, { query: "  ", tag: null })).toHaveLength(3);
  });

  it("汇总标签去重、排序且与筛选保留 key 不冲突", () => {
    expect(collectTags(notes)).toEqual(["工作", "生活", "设计", "阅读"].sort((a, b) => a.localeCompare(b)));
    expect(ALL_TAGS_FILTER_KEY.startsWith("__")).toBe(true);
  });
});

describe("展示工具", () => {
  it("空标题使用统一占位文案", () => {
    expect(noteDisplayTitle({ title: "   " })).toBe("无标题笔记");
    expect(noteDisplayTitle({ title: " 真实标题 " })).toBe("真实标题");
  });

  it("摘要合并空白、按码点截断并补省略号", () => {
    expect(noteExcerpt("第一行\n\n第二行   第三行")).toBe("第一行 第二行 第三行");
    expect(noteExcerpt("abcdef", 3)).toBe("abc…");
    expect(noteExcerpt("😀😀😀😀", 2)).toBe("😀😀…");
  });

  it("相对时间覆盖刚刚 / 分钟 / 小时 / 天 / 日期", () => {
    const now = new Date("2026-12-04T12:00:00.000Z");

    expect(formatRelativeTime("2026-12-04T11:59:40.000Z", now)).toBe("刚刚");
    expect(formatRelativeTime("2026-12-04T11:30:00.000Z", now)).toBe("30 分钟前");
    expect(formatRelativeTime("2026-12-04T09:00:00.000Z", now)).toBe("3 小时前");
    expect(formatRelativeTime("2026-12-02T12:00:00.000Z", now)).toBe("2 天前");
    expect(formatRelativeTime("2026-11-01T12:00:00.000Z", now)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(formatRelativeTime("not-a-date", now)).toBe("");
  });

  it("绝对时间格式为 YYYY-MM-DD HH:mm", () => {
    expect(formatAbsoluteTime("2026-12-04T08:05:00.000Z")).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
    expect(formatAbsoluteTime("bad")).toBe("");
  });
});

describe("createNote", () => {
  it("生成未置顶、无标签且创建/更新时间一致的空白笔记", () => {
    const now = new Date("2026-12-04T12:00:00.000Z");
    const note = createNote(now);

    expect(note.title).toBe("");
    expect(note.content).toBe("");
    expect(note.tags).toEqual([]);
    expect(note.pinned).toBe(false);
    expect(note.createdAt).toBe(now.toISOString());
    expect(note.updatedAt).toBe(now.toISOString());
    expect(note.id.length).toBeGreaterThan(0);
    expect(MAX_TAGS_PER_NOTE).toBe(5);
  });
});
