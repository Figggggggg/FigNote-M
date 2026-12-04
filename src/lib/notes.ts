/**
 * 笔记数据模型与纯函数工具。
 *
 * 契约来源：父 issue BQB-2 轻契约（Note / NotesStorePayload / 存储 key）。
 * 本文件不访问浏览器 API，便于被组件与单测直接复用。
 */

export const NOTES_STORAGE_KEY = "multica-demo:notes:v1";
export const THEME_STORAGE_KEY = "multica-demo:theme:v1";
export const NOTE_STORE_VERSION = 1 as const;
export const MAX_TAGS_PER_NOTE = 5;
export const UNTITLED_NOTE_LABEL = "无标题笔记";

/** 标签筛选里代表“全部”的保留 key，避免与用户标签冲突。 */
export const ALL_TAGS_FILTER_KEY = "__all_tags__";

export type ThemeName = "light" | "dark";

export interface Note {
  id: string;
  title: string;
  content: string;
  tags: string[];
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NotesStorePayload {
  version: 1;
  seeded: boolean;
  notes: Note[];
}

export type AddTagStatus = "added" | "duplicate" | "limit" | "empty";

export interface AddTagResult {
  status: AddTagStatus;
  tags: string[];
}

/** 生成笔记 id：优先用 crypto.randomUUID，降级为时间戳 + 随机串。 */
export function createNoteId(): string {
  if (
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.randomUUID === "function"
  ) {
    return globalThis.crypto.randomUUID();
  }

  return `note-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** 标签统一 trim 并合并内部连续空白。 */
export function normalizeTagText(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

/**
 * 标签数组归一化：trim、按忽略大小写去重（保留首次出现的写法）、最多 5 个。
 */
export function normalizeTags(tags: readonly string[]): string[] {
  const normalized: string[] = [];
  const seen = new Set<string>();

  for (const raw of tags) {
    const tag = normalizeTagText(raw);
    if (tag.length === 0) continue;

    const dedupeKey = tag.toLocaleLowerCase();
    if (seen.has(dedupeKey)) continue;

    seen.add(dedupeKey);
    normalized.push(tag);

    if (normalized.length >= MAX_TAGS_PER_NOTE) break;
  }

  return normalized;
}

/** 向已有标签追加一个标签，并返回结构化结果（用于 UI 提示）。 */
export function addTagToNote(
  existingTags: readonly string[],
  raw: string,
): AddTagResult {
  const tags = normalizeTags(existingTags);
  const nextTag = normalizeTagText(raw);

  if (nextTag.length === 0) {
    return { status: "empty", tags };
  }

  const dedupeKey = nextTag.toLocaleLowerCase();
  if (tags.some((tag) => tag.toLocaleLowerCase() === dedupeKey)) {
    return { status: "duplicate", tags };
  }

  if (tags.length >= MAX_TAGS_PER_NOTE) {
    return { status: "limit", tags };
  }

  return { status: "added", tags: [...tags, nextTag] };
}

function toTimestamp(iso: string): number {
  const value = Date.parse(iso);
  return Number.isNaN(value) ? 0 : value;
}

/**
 * 列表排序：置顶优先，同级按更新时间倒序；更新时间相同再按 id 稳定排序。
 * 不修改入参。
 */
export function sortNotes(notes: readonly Note[]): Note[] {
  return [...notes].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;

    const diff = toTimestamp(b.updatedAt) - toTimestamp(a.updatedAt);
    if (diff !== 0) return diff;

    return a.id.localeCompare(b.id);
  });
}

export interface NoteFilter {
  query?: string;
  tag?: string | null;
}

/** 关键词匹配标题 + 正文（忽略大小写与首尾空白），并按标签过滤。 */
export function filterNotes(notes: readonly Note[], filter: NoteFilter = {}): Note[] {
  const keyword = (filter.query ?? "").trim().toLocaleLowerCase();
  const tag = filter.tag ?? null;

  return notes.filter((note) => {
    if (tag !== null && !note.tags.includes(tag)) return false;
    if (keyword.length === 0) return true;

    return (
      note.title.toLocaleLowerCase().includes(keyword) ||
      note.content.toLocaleLowerCase().includes(keyword)
    );
  });
}

/** 汇总所有笔记用到的标签（去重并按本地化顺序排序）。 */
export function collectTags(notes: readonly Note[]): string[] {
  const tagsByKey = new Map<string, string>();

  for (const note of notes) {
    for (const tag of note.tags) {
      const dedupeKey = tag.toLocaleLowerCase();
      if (!tagsByKey.has(dedupeKey)) tagsByKey.set(dedupeKey, tag);
    }
  }

  return Array.from(tagsByKey.values()).sort((a, b) => a.localeCompare(b));
}

/** 列表与编辑器展示用标题：空标题回退到统一占位文案。 */
export function noteDisplayTitle(note: Pick<Note, "title">): string {
  const title = note.title.trim();
  return title.length > 0 ? title : UNTITLED_NOTE_LABEL;
}

/** 正文摘要：合并空白、截断到 max 个字符（按 Unicode 码点计），超出补省略号。 */
export function noteExcerpt(content: string, max = 120): string {
  const normalized = content.replace(/\s+/g, " ").trim();
  const chars = Array.from(normalized);

  if (chars.length <= max) return normalized;
  return `${chars.slice(0, max).join("")}…`;
}

function pad(value: number): string {
  return value.toString().padStart(2, "0");
}

/** 绝对时间：YYYY-MM-DD HH:mm（本地时区），用于 title 与详情。 */
export function formatAbsoluteTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

/** 相对时间：刚刚 / N 分钟前 / N 小时前 / N 天前 / 绝对日期。 */
export function formatRelativeTime(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  const diffMs = now.getTime() - date.getTime();
  if (diffMs < 0) return "刚刚";

  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes} 分钟前`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} 天前`;

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** 新建一条空白笔记（未置顶、无标签）。 */
export function createNote(now: Date = new Date()): Note {
  const timestamp = now.toISOString();

  return {
    id: createNoteId(),
    title: "",
    content: "",
    tags: [],
    pinned: false,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}
