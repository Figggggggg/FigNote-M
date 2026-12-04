"use client";

import { Button, Card, Input, Label, TextArea, TextField } from "@heroui/react";
import { ArrowLeft, NotebookPen, Pin, Trash2 } from "lucide-react";
import { cn } from "tailwind-variants";

import { formatAbsoluteTime, noteDisplayTitle, type Note } from "@/lib/notes";

import { TagEditor } from "./tag-editor";

interface NoteEditorProps {
  note: Note;
  onUpdate: (patch: Partial<Pick<Note, "title" | "content" | "tags">>) => void;
  onTogglePin: () => void;
  onRequestDelete: () => void;
  onBack: () => void;
}

/** 编辑器：标题 / 正文实时编辑、标签管理、置顶与删除入口。 */
export function NoteEditor({
  note,
  onUpdate,
  onTogglePin,
  onRequestDelete,
  onBack,
}: NoteEditorProps) {
  const title = noteDisplayTitle(note);

  return (
    <Card className="flex h-full min-h-0 w-full flex-col border border-border/60">
      <Card.Header className="shrink-0 border-b border-separator pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <Button
              isIconOnly
              size="sm"
              variant="ghost"
              aria-label="返回笔记列表"
              onPress={onBack}
              className="hit-area-44 shrink-0 md:hidden"
            >
              <ArrowLeft aria-hidden="true" />
            </Button>
            <h2 className="sr-only">笔记编辑区</h2>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
                note.pinned
                  ? "bg-accent-soft text-accent-soft-foreground"
                  : "border border-border bg-surface text-muted",
              )}
            >
              {note.pinned && <Pin aria-hidden="true" className="size-3 fill-current" />}
              {note.pinned ? "已置顶" : "编辑中"}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              isIconOnly
              size="sm"
              variant={note.pinned ? "secondary" : "ghost"}
              aria-label={note.pinned ? "取消置顶" : "置顶笔记"}
              onPress={onTogglePin}
              className={cn(
                "hit-area-44 sm:size-10",
                !note.pinned && "text-muted hover:text-foreground",
              )}
            >
              <Pin aria-hidden="true" className={note.pinned ? "fill-current" : undefined} />
            </Button>
            <Button
              isIconOnly
              size="sm"
              variant="danger-soft"
              aria-label="删除笔记"
              onPress={onRequestDelete}
              className="hit-area-44 sm:size-10"
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </div>
        </div>
      </Card.Header>

      <Card.Content className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain pt-1">
        <TextField
          fullWidth
          variant="secondary"
          value={note.title}
          onChange={(value) => onUpdate({ title: value })}
        >
          <Label className="text-xs font-medium text-muted">标题</Label>
          <Input
            placeholder="无标题笔记"
            className="text-lg font-semibold tracking-tight"
          />
        </TextField>

        <div className="border-y border-separator py-3">
          <TagEditor key={note.id} tags={note.tags} onChange={(tags) => onUpdate({ tags })} />
        </div>

        <TextField
          fullWidth
          variant="secondary"
          value={note.content}
          onChange={(value) => onUpdate({ content: value })}
          className="flex min-h-0 flex-1 flex-col"
        >
          <Label className="text-xs font-medium text-muted">正文</Label>
          <TextArea
            rows={12}
            placeholder="开始写点什么…"
            className="min-h-48 w-full flex-1 resize-none text-base leading-7 md:min-h-64"
          />
        </TextField>

        <div className="flex shrink-0 min-w-0 flex-wrap items-center gap-x-4 gap-y-1 border-t border-separator pt-3 text-xs tabular-nums text-muted">
          <span className="max-w-full min-w-0 truncate" title={title}>
            编辑：{title}
          </span>
          <span>创建于 {formatAbsoluteTime(note.createdAt)}</span>
          <span>更新于 {formatAbsoluteTime(note.updatedAt)}</span>
        </div>
      </Card.Content>
    </Card>
  );
}

interface NoteEditorEmptyProps {
  onCreate: () => void;
}

/** 未选中笔记时的编辑器占位。 */
export function NoteEditorEmpty({ onCreate }: NoteEditorEmptyProps) {
  return (
    <Card className={cn("flex h-full w-full flex-col border border-border/60")}>
      <Card.Content className="items-center justify-center gap-4 py-12 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-surface-secondary text-muted">
          <NotebookPen aria-hidden="true" className="size-6" />
        </span>
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium text-foreground">选择一条笔记开始编辑</p>
          <p className="text-xs leading-5 text-muted">
            从左侧列表选择笔记，或新建一条空白笔记。
          </p>
        </div>
        <Button onPress={onCreate} className="hit-area-44">
          新建笔记
        </Button>
      </Card.Content>
    </Card>
  );
}
