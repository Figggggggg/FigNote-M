/**
 * localStorage 封装：读取 / 保存 / 重置种子数据 / 主题偏好。
 *
 * 契约（父 issue BQB-2）：
 * - 笔记 key：`multica-demo:notes:v1`，payload = { version: 1, seeded, notes }
 * - 主题 key：`multica-demo:theme:v1`，值为 'light' | 'dark'
 *
 * 所有操作返回结构化结果，绝不抛出未捕获异常；
 * 解析损坏、存储不可用、写入失败（含 QuotaExceededError）都有明确错误码与可读文案。
 */

import {
  NOTES_STORAGE_KEY,
  NOTE_STORE_VERSION,
  normalizeTags,
  type Note,
  type NotesStorePayload,
} from "./notes";
import { createSeedNotes } from "./seed-notes";

export type StorageErrorCode = "unavailable" | "corrupt" | "read-failed" | "write-failed";

export interface StorageFailure {
  code: StorageErrorCode;
  message: string;
}

export type StorageResult<T> = { ok: true; data: T } | { ok: false; error: StorageFailure };

export type NotesSource = "seed" | "stored";

export type LoadedNotes = NotesStorePayload & { source: NotesSource };

function failure(code: StorageErrorCode, message: string): { ok: false; error: StorageFailure } {
  return { ok: false, error: { code, message } };
}

function getLocalStorage(): Storage | null {
  if (typeof window === "undefined") return null;

  try {
    return window.localStorage;
  } catch {
    // Safari 隐私模式等场景下访问 localStorage 本身会抛错。
    return null;
  }
}

function isNote(value: unknown): value is Note {
  if (value === null || typeof value !== "object") return false;

  const note = value as Record<string, unknown>;

  return (
    typeof note.id === "string" &&
    note.id.length > 0 &&
    typeof note.title === "string" &&
    typeof note.content === "string" &&
    Array.isArray(note.tags) &&
    note.tags.every((tag) => typeof tag === "string") &&
    typeof note.pinned === "boolean" &&
    typeof note.createdAt === "string" &&
    !Number.isNaN(Date.parse(note.createdAt)) &&
    typeof note.updatedAt === "string" &&
    !Number.isNaN(Date.parse(note.updatedAt))
  );
}

function normalizeStoredNote(note: Note): Note {
  return {
    ...note,
    tags: normalizeTags(note.tags),
  };
}

/** 校验并解析存储内容；结构不符（含版本不一致）返回 null，由调用方判定为损坏。 */
export function parseNotesPayload(raw: string): NotesStorePayload | null {
  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (parsed === null || typeof parsed !== "object") return null;

  const payload = parsed as Record<string, unknown>;

  if (payload.version !== NOTE_STORE_VERSION) return null;
  if (typeof payload.seeded !== "boolean") return null;
  if (!Array.isArray(payload.notes) || !payload.notes.every(isNote)) return null;

  return {
    version: NOTE_STORE_VERSION,
    seeded: payload.seeded,
    notes: payload.notes.map((note) => normalizeStoredNote(note)),
  };
}

function createSeedPayload(now?: Date): NotesStorePayload {
  return {
    version: NOTE_STORE_VERSION,
    seeded: true,
    notes: createSeedNotes(now),
  };
}

function describeWriteError(error: unknown): StorageFailure {
  const details = error as { name?: string; code?: number } | null;
  const name = details?.name ?? "";
  const code = details?.code;

  if (name === "QuotaExceededError" || code === 22 || code === 1014) {
    return {
      code: "write-failed",
      message: "浏览器存储空间不足，最新修改未能保存。请清理空间后重试。",
    };
  }

  return {
    code: "write-failed",
    message: "写入浏览器本地存储失败，最新修改未能保存。请重试。",
  };
}

function writePayload(
  storage: Storage,
  payload: NotesStorePayload,
): StorageResult<NotesStorePayload> {
  try {
    storage.setItem(NOTES_STORAGE_KEY, JSON.stringify(payload));
    return { ok: true, data: payload };
  } catch (error) {
    return { ok: false, error: describeWriteError(error) };
  }
}

/**
 * 读取笔记。
 * - 无记录：写入并返回种子数据（source = "seed"）；
 * - 有记录：返回存储内容（source = "stored"）；
 * - 解析失败：返回 corrupt，不自动覆盖原始数据，交由 UI 提供恢复入口。
 */
export function loadNotes(options: { now?: Date } = {}): StorageResult<LoadedNotes> {
  const storage = getLocalStorage();
  if (!storage) {
    return failure("unavailable", "当前浏览器无法访问本地存储（可能处于无痕/隐私模式）。");
  }

  let raw: string | null;

  try {
    raw = storage.getItem(NOTES_STORAGE_KEY);
  } catch {
    return failure("read-failed", "读取本地笔记时发生错误，请重试。");
  }

  if (raw === null) {
    const seededPayload = createSeedPayload(options.now);
    const written = writePayload(storage, seededPayload);
    if (!written.ok) return written;

    return { ok: true, data: { ...written.data, source: "seed" } };
  }

  const parsed = parseNotesPayload(raw);
  if (!parsed) {
    return failure("corrupt", "本地笔记数据已损坏，无法解析。可恢复为示例笔记后继续使用。");
  }

  return { ok: true, data: { ...parsed, source: "stored" } };
}

/** 保存整份笔记列表（组件层统一维护数组，写入失败返回结构化错误）。 */
export function saveNotes(notes: readonly Note[]): StorageResult<NotesStorePayload> {
  const storage = getLocalStorage();
  if (!storage) {
    return failure("unavailable", "当前浏览器无法访问本地存储（可能处于无痕/隐私模式）。");
  }

  return writePayload(storage, {
    version: NOTE_STORE_VERSION,
    seeded: true,
    notes: notes.map((note) => ({ ...note, tags: normalizeTags(note.tags) })),
  });
}

/** 一键重置为种子笔记（覆盖当前存储内容）。 */
export function resetNotes(options: { now?: Date } = {}): StorageResult<NotesStorePayload> {
  const storage = getLocalStorage();
  if (!storage) {
    return failure("unavailable", "当前浏览器无法访问本地存储（可能处于无痕/隐私模式）。");
  }

  return writePayload(storage, createSeedPayload(options.now));
}
