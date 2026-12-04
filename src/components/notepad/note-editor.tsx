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
    <Card className="w-full md:h-full md:min-h-0">
      <Card.Header>
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1">
            <Button
              isIconOnly
              variant="ghost"
              aria-label="返回笔记列表"
              onPress={onBack}
              className="touch-target md:hidden"
            >
              <ArrowLeft aria-hidden="true" />
            </Button>
            <span className="truncate text-xs text-muted">
              {note.pinned ? "已置顶" : "编辑中"}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Button
              isIconOnly
              variant={note.pinned ? "secondary" : "ghost"}
              aria-label={note.pinned ? "取消置顶" : "置顶笔记"}
              onPress={onTogglePin}
              className="touch-target"
            >
              <Pin aria-hidden="true" className={note.pinned ? "fill-current" : undefined} />
            </Button>
            <Button
              isIconOnly
              variant="danger-soft"
              aria-label="删除笔记"
              onPress={onRequestDelete}
              className="touch-target"
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </div>
        </div>
      </Card.Header>

      <Card.Content className="gap-5 md:min-h-0 md:overflow-y-auto">
        <TextField
          fullWidth
          variant="secondary"
          value={note.title}
          onChange={(value) => onUpdate({ title: value })}
        >
          <Label className="text-xs text-muted">标题</Label>
          <Input placeholder="无标题笔记" />
        </TextField>

        <TagEditor tags={note.tags} onChange={(tags) => onUpdate({ tags })} />

        <TextField
          fullWidth
          variant="secondary"
          value={note.content}
          onChange={(value) => onUpdate({ content: value })}
        >
          <Label className="text-xs text-muted">正文</Label>
          <TextArea rows={14} placeholder="开始写点什么…" className="min-h-64 w-full" />
        </TextField>

        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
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
    <Card className={cn("w-full md:h-full")}>
      <Card.Content className="items-center justify-center gap-3 py-12 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-surface-secondary text-muted">
          <NotebookPen aria-hidden="true" className="size-6" />
        </span>
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium">选择一条笔记开始编辑</p>
          <p className="text-xs leading-5 text-muted">
            从左侧列表选择笔记，或新建一条空白笔记。
          </p>
        </div>
        <Button onPress={onCreate} className="touch-target">
          新建笔记
        </Button>
      </Card.Content>
    </Card>
  );
}
