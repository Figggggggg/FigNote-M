"use client";

import { Button } from "@heroui/react";
import { CircleAlert, NotebookPen, Plus } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "tailwind-variants";

import { loadNotes, resetNotes, saveNotes, type StorageFailure } from "@/lib/note-storage";
import {
  collectTags,
  createNote,
  filterNotes,
  noteDisplayTitle,
  sortNotes,
  type Note,
} from "@/lib/notes";

import { ConfirmDialog } from "./confirm-dialog";
import { NoteEditor, NoteEditorEmpty } from "./note-editor";
import { NoteListPanel } from "./note-list-panel";
import { NotepadErrorView } from "./notepad-error";
import { NotepadSkeleton } from "./notepad-skeleton";
import { SaveStatus, type SaveStatusValue } from "./save-status";
import { ThemeToggle } from "./theme-toggle";

type LoadPhase = "loading" | "ready" | "error";

type MobileView = "list" | "editor";

const AUTO_SAVE_DELAY_MS = 600;

/** 最近一次选中的笔记 id：刷新后回到同一条笔记，避免编辑上下文丢失。 */
export const SELECTED_NOTE_STORAGE_KEY = "multica-demo:selected-note:v1";

function readStoredSelectedNoteId(): string | null {
  if (typeof window === "undefined") return null;

  try {
    return window.localStorage.getItem(SELECTED_NOTE_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredSelectedNoteId(id: string | null): void {
  if (typeof window === "undefined") return;

  try {
    if (id === null) {
      window.localStorage.removeItem(SELECTED_NOTE_STORAGE_KEY);
    } else {
      window.localStorage.setItem(SELECTED_NOTE_STORAGE_KEY, id);
    }
  } catch {
    // 选中态只是辅助记忆，写入失败不影响笔记数据本身。
  }
}

interface NotepadAppProps {
  /** 防抖自动保存延迟，默认 600ms；单测可注入更短延迟。 */
  autoSaveDelayMs?: number;
}

interface SaveErrorBannerProps {
  error: StorageFailure;
  onRetry: () => void;
}

function SaveErrorBanner({ error, onRetry }: SaveErrorBannerProps) {
  return (
    <div
      role="alert"
      className="flex shrink-0 flex-wrap items-center gap-2 rounded-2xl border border-danger/20 bg-danger-soft px-3 py-2 text-sm text-danger-soft-foreground"
    >
      <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
      <span className="min-w-0 flex-1">{error.message}</span>
      <Button size="sm" variant="danger-soft" onPress={onRetry} className="hit-area-44 shrink-0">
        重试保存
      </Button>
    </div>
  );
}

/**
 * 记事本主工作台（客户端根组件）。
 *
 * 负责：加载/错误/就绪三阶段、笔记状态与防抖自动保存、搜索/标签筛选、
 * 选中笔记、移动端列表与编辑视图切换，以及删除 / 重置的二次确认。
 */
export function NotepadApp({ autoSaveDelayMs = AUTO_SAVE_DELAY_MS }: NotepadAppProps) {
  const [phase, setPhase] = useState<LoadPhase>("loading");
  const [notes, setNotes] = useState<Note[]>([]);
  const [loadError, setLoadError] = useState<StorageFailure | null>(null);
  const [saveError, setSaveError] = useState<StorageFailure | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatusValue>("idle");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<MobileView>("list");
  const [isDeleteOpen, setDeleteOpen] = useState(false);
  const [isResetOpen, setResetOpen] = useState(false);

  const notesRef = useRef<Note[]>([]);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearSaveTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const persist = useCallback((next: Note[]) => {
    const result = saveNotes(next);

    if (result.ok) {
      setSaveError(null);
      setSaveStatus("saved");
      return;
    }

    setSaveError(result.error);
    setSaveStatus("error");
  }, []);

  const commitNotes = useCallback(
    (next: Note[], options: { immediate?: boolean } = {}) => {
      notesRef.current = next;
      setNotes(next);
      clearSaveTimer();
      setSaveStatus("saving");

      if (options.immediate) {
        persist(next);
        return;
      }

      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        persist(notesRef.current);
      }, autoSaveDelayMs);
    },
    [autoSaveDelayMs, clearSaveTimer, persist],
  );

  /**
   * 立即写入待保存的编辑。
   *
   * 防抖只约束正常输入节奏；页面卸载 / 刷新 / 切到后台时若仍有挂起的定时器，
   * 必须同步落盘，否则防抖窗口内的最新编辑会丢失（AC-4）。
   */
  const flushPendingSave = useCallback(() => {
    if (timerRef.current === null) return;

    clearSaveTimer();
    persist(notesRef.current);
  }, [clearSaveTimer, persist]);

  const load = useCallback(() => {
    setPhase("loading");
    setLoadError(null);

    const result = loadNotes();

    if (!result.ok) {
      setLoadError(result.error);
      setPhase("error");
      return;
    }

    const loadedNotes = result.data.notes;
    const storedSelectedId = readStoredSelectedNoteId();
    const initialSelectedId =
      storedSelectedId !== null && loadedNotes.some((note) => note.id === storedSelectedId)
        ? storedSelectedId
        : (sortNotes(loadedNotes)[0]?.id ?? null);

    notesRef.current = loadedNotes;
    setNotes(loadedNotes);
    setSelectedId(initialSelectedId);
    setSaveError(null);
    setSaveStatus("saved");
    setPhase("ready");
  }, []);

  useEffect(() => {
    // 读取 localStorage 只能在挂载后进行（服务端没有 localStorage）；
    // 这是从外部系统同步状态，属于 effect 的正当用途。
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();

    const handlePageHide = () => flushPendingSave();
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") flushPendingSave();
    };

    window.addEventListener("pagehide", handlePageHide);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      // 组件卸载（含 SPA 内跳转）同样不能丢掉防抖窗口内的编辑。
      flushPendingSave();
    };
  }, [flushPendingSave, load]);

  const sortedNotes = useMemo(() => sortNotes(notes), [notes]);
  const availableTags = useMemo(() => collectTags(notes), [notes]);
  // 选中的笔记可能已被删除：派生一个有效选中项，避免在 effect 里同步 state。
  const effectiveSelectedId =
    selectedId !== null && notes.some((note) => note.id === selectedId)
      ? selectedId
      : (sortedNotes[0]?.id ?? null);
  // 当前筛选标签不存在（例如最后一条带该标签的笔记被删除）时按“全部”处理。
  const effectiveActiveTag =
    activeTag !== null && availableTags.includes(activeTag) ? activeTag : null;
  const visibleNotes = useMemo(
    () => filterNotes(sortedNotes, { query, tag: effectiveActiveTag }),
    [sortedNotes, query, effectiveActiveTag],
  );
  const selectedNote = useMemo(
    () => notes.find((note) => note.id === effectiveSelectedId) ?? null,
    [notes, effectiveSelectedId],
  );

  const handleCreateNote = useCallback(() => {
    const note = createNote();

    setQuery("");
    setActiveTag(null);
    setSelectedId(note.id);
    writeStoredSelectedNoteId(note.id);
    setMobileView("editor");
    commitNotes([note, ...notesRef.current], { immediate: true });
  }, [commitNotes]);

  const handleUpdateNote = useCallback(
    (id: string, patch: Partial<Pick<Note, "title" | "content" | "tags">>) => {
      const timestamp = new Date().toISOString();
      const next = notesRef.current.map((note) =>
        note.id === id ? { ...note, ...patch, updatedAt: timestamp } : note,
      );

      commitNotes(next);
    },
    [commitNotes],
  );

  const handleTogglePin = useCallback(
    (id: string) => {
      const next = notesRef.current.map((note) =>
        note.id === id ? { ...note, pinned: !note.pinned } : note,
      );

      commitNotes(next, { immediate: true });
    },
    [commitNotes],
  );

  const handleSelectNote = useCallback((id: string) => {
    setSelectedId(id);
    writeStoredSelectedNoteId(id);
    setMobileView("editor");
  }, []);

  const handleConfirmDelete = useCallback(() => {
    if (effectiveSelectedId === null) return;

    const remaining = notesRef.current.filter((note) => note.id !== effectiveSelectedId);
    const nextSelection = sortNotes(remaining)[0]?.id ?? null;

    setSelectedId(nextSelection);
    writeStoredSelectedNoteId(nextSelection);
    setMobileView(nextSelection === null ? "list" : "editor");
    commitNotes(remaining, { immediate: true });
    setDeleteOpen(false);
  }, [commitNotes, effectiveSelectedId]);

  const handleConfirmReset = useCallback(() => {
    const result = resetNotes();

    setResetOpen(false);

    if (!result.ok) {
      setSaveError(result.error);
      setSaveStatus("error");
      if (phase === "error") setLoadError(result.error);
      return;
    }

    const seededNotes = result.data.notes;
    const firstSeedId = sortNotes(seededNotes)[0]?.id ?? null;
    notesRef.current = seededNotes;
    setNotes(seededNotes);
    setSelectedId(firstSeedId);
    writeStoredSelectedNoteId(firstSeedId);
    setQuery("");
    setActiveTag(null);
    setSaveError(null);
    setSaveStatus("saved");
    setLoadError(null);
    setPhase("ready");
  }, [phase]);

  const handleClearFilters = useCallback(() => {
    setQuery("");
    setActiveTag(null);
  }, []);

  const handleRetrySave = useCallback(() => {
    persist(notesRef.current);
  }, [persist]);

  const resetDialog = (
    <ConfirmDialog
      isOpen={isResetOpen}
      onOpenChange={setResetOpen}
      status="warning"
      title="重置为示例数据？"
      description="当前所有笔记将被覆盖，恢复为 4 条示例笔记。此操作不可撤销。"
      confirmLabel="重置示例数据"
      onConfirm={handleConfirmReset}
    />
  );

  if (phase === "loading") {
    return <NotepadSkeleton />;
  }

  if (phase === "error") {
    return (
      <>
        <NotepadErrorView
          error={loadError ?? { code: "read-failed", message: "读取本地笔记时发生错误。" }}
          onRetry={load}
          onResetRequest={() => setResetOpen(true)}
        />
        {resetDialog}
      </>
    );
  }

  return (
    <>
      <div className="flex h-dvh flex-col overflow-hidden bg-background text-foreground">
        <header className="shrink-0 safe-pt border-b border-border bg-surface">
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 py-2.5 sm:gap-3 sm:py-3">
            <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-soft-foreground sm:size-9 sm:rounded-2xl">
                <NotebookPen aria-hidden="true" className="size-4 sm:size-5" />
              </span>
              <div className="min-w-0">
                <h1 className="truncate text-base font-semibold tracking-tight">Multica 记事本</h1>
                <p className="hidden text-xs text-muted md:block">
                  本地优先 · 自动保存到浏览器
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <SaveStatus status={saveStatus} />
              <ThemeToggle />
              <Button
                size="sm"
                onPress={handleCreateNote}
                className="hit-area-44 shrink-0 px-3 sm:h-10 sm:px-4"
              >
                <Plus aria-hidden="true" />
                新建笔记
              </Button>
            </div>
          </div>
        </header>

        <main className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-3 px-4 py-3 safe-pb md:py-4">
          {saveError ? (
            <SaveErrorBanner error={saveError} onRetry={handleRetrySave} />
          ) : null}

          <div className="flex min-h-0 flex-1 flex-col gap-4 md:flex-row">
            <div
              role="region"
              aria-label="笔记列表"
              className={cn(
                "h-full min-h-0 w-full min-w-0 md:w-80 md:shrink-0 lg:w-96",
                mobileView === "editor" && "hidden md:block",
              )}
            >
              <NoteListPanel
                totalCount={notes.length}
                visibleNotes={visibleNotes}
                availableTags={availableTags}
                query={query}
                activeTag={effectiveActiveTag}
                selectedId={effectiveSelectedId}
                onQueryChange={setQuery}
                onTagChange={setActiveTag}
                onSelect={handleSelectNote}
                onTogglePin={handleTogglePin}
                onCreate={handleCreateNote}
                onResetRequest={() => setResetOpen(true)}
                onClearFilters={handleClearFilters}
              />
            </div>

            <div
              role="region"
              aria-label="笔记编辑器"
              className={cn(
                "h-full min-h-0 min-w-0 flex-1",
                mobileView === "list" && "hidden md:block",
              )}
            >
              {selectedNote ? (
                <NoteEditor
                  note={selectedNote}
                  onUpdate={(patch) => handleUpdateNote(selectedNote.id, patch)}
                  onTogglePin={() => handleTogglePin(selectedNote.id)}
                  onRequestDelete={() => setDeleteOpen(true)}
                  onBack={() => setMobileView("list")}
                />
              ) : (
                <NoteEditorEmpty onCreate={handleCreateNote} />
              )}
            </div>
          </div>
        </main>
      </div>

      <ConfirmDialog
        isOpen={isDeleteOpen}
        onOpenChange={setDeleteOpen}
        title="删除这条笔记？"
        description={
          <>
            删除后不可恢复，确定要删除「
            {selectedNote ? noteDisplayTitle(selectedNote) : "这条笔记"}
            」吗？
          </>
        }
        confirmLabel="删除笔记"
        onConfirm={handleConfirmDelete}
      />
      {resetDialog}
    </>
  );
}
