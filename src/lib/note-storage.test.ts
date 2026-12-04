import { beforeEach, describe, expect, it, vi } from "vitest";

import { NOTES_STORAGE_KEY, NOTE_STORE_VERSION, type Note } from "./notes";
import { loadNotes, parseNotesPayload, resetNotes, saveNotes } from "./note-storage";

function makeNote(id: string, overrides: Partial<Note> = {}): Note {
  return {
    id,
    title: `标题 ${id}`,
    content: "内容",
    tags: ["工作"],
    pinned: false,
    createdAt: "2026-12-04T08:00:00.000Z",
    updatedAt: "2026-12-04T09:00:00.000Z",
    ...overrides,
  };
}

function readRaw(): string | null {
  return window.localStorage.getItem(NOTES_STORAGE_KEY);
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("首次访问与种子数据", () => {
  it("无本地记录时写入 3~4 条种子笔记并返回 seed 来源", () => {
    const result = loadNotes();

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.source).toBe("seed");
    expect(result.data.seeded).toBe(true);
    expect(result.data.notes.length).toBeGreaterThanOrEqual(3);
    expect(result.data.notes.length).toBeLessThanOrEqual(4);
    expect(result.data.notes.some((note) => note.pinned)).toBe(true);
    expect(result.data.notes.some((note) => note.tags.length >= 2)).toBe(true);

    const persisted = parseNotesPayload(readRaw() ?? "");
    expect(persisted).not.toBeNull();
    expect(persisted?.version).toBe(NOTE_STORE_VERSION);
    expect(persisted?.notes).toHaveLength(result.data.notes.length);
  });

  it("已有本地记录时直接返回存储内容（source = stored）", () => {
    expect(saveNotes([makeNote("only")]).ok).toBe(true);

    const result = loadNotes();

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.source).toBe("stored");
    expect(result.data.notes).toHaveLength(1);
    expect(result.data.notes[0]?.id).toBe("only");
  });
});

describe("保存与校验", () => {
  it("保存后读取可完整还原，并归一化标签", () => {
    const note = makeNote("n1", { tags: [" 工作 ", "work", "WORK", "生活"] });

    expect(saveNotes([note]).ok).toBe(true);

    const result = loadNotes();
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.notes[0]?.tags).toEqual(["工作", "work", "生活"]);
    expect(result.data.notes[0]?.title).toBe("标题 n1");
  });

  it("解析损坏的 JSON 返回 corrupt，且不覆盖原始数据", () => {
    window.localStorage.setItem(NOTES_STORAGE_KEY, "{not-json");

    const result = loadNotes();

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe("corrupt");
    expect(result.error.message).toContain("损坏");
    expect(readRaw()).toBe("{not-json");
  });

  it("版本或结构不符视为损坏", () => {
    window.localStorage.setItem(
      NOTES_STORAGE_KEY,
      JSON.stringify({ version: 2, seeded: true, notes: [] }),
    );
    expect(parseNotesPayload(readRaw() ?? "")).toBeNull();

    window.localStorage.setItem(
      NOTES_STORAGE_KEY,
      JSON.stringify({ version: 1, seeded: true, notes: [{ id: 1 }] }),
    );
    expect(parseNotesPayload(readRaw() ?? "")).toBeNull();

    const result = loadNotes();
    expect(result.ok).toBe(false);
  });
});

describe("重置种子数据", () => {
  it("覆盖当前笔记并恢复种子数据", () => {
    expect(saveNotes([makeNote("custom")]).ok).toBe(true);

    const result = resetNotes();

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.notes.length).toBeGreaterThanOrEqual(3);
    expect(result.data.notes.map((note) => note.id)).not.toContain("custom");

    const reloaded = loadNotes();
    expect(reloaded.ok).toBe(true);
    if (!reloaded.ok) return;
    expect(reloaded.data.source).toBe("stored");
    expect(reloaded.data.notes.length).toBe(result.data.notes.length);
  });
});

describe("异常处理", () => {
  it("写入配额不足时返回 write-failed 且文案可读", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("quota exceeded", "QuotaExceededError");
    });

    const result = saveNotes([makeNote("n1")]);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe("write-failed");
    expect(result.error.message).toContain("空间不足");
  });

  it("首次访问写入失败时返回结构化错误", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("quota exceeded", "QuotaExceededError");
    });

    const result = loadNotes();

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe("write-failed");
  });

  it("读取抛错时返回 read-failed", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("boom");
    });

    const result = loadNotes();

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe("read-failed");
  });

  it("普通写入异常也返回 write-failed，不抛出", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("unknown");
    });

    const result = resetNotes();

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe("write-failed");
  });
});
