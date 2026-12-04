"use client";

import { Button, Chip } from "@heroui/react";
import { Pin } from "lucide-react";
import { cn } from "tailwind-variants";

import {
  formatAbsoluteTime,
  formatRelativeTime,
  noteDisplayTitle,
  noteExcerpt,
  type Note,
} from "@/lib/notes";

interface NoteListItemProps {
  note: Note;
  isSelected: boolean;
  onSelect: () => void;
  onTogglePin: () => void;
}

/** 列表项：标题（空标题占位）、摘要、相对更新时间、置顶标识与标签。 */
export function NoteListItem({ note, isSelected, onSelect, onTogglePin }: NoteListItemProps) {
  const title = noteDisplayTitle(note);
  const excerpt = noteExcerpt(note.content);

  return (
    <li>
      <div
        className={cn(
          "group flex items-start gap-1.5 rounded-2xl p-2 transition-colors duration-150 ease-out motion-reduce:transition-none",
          isSelected
            ? "bg-accent-soft ring-1 ring-accent/25"
            : "hover:bg-surface-secondary",
        )}
      >
        <button
          type="button"
          onClick={onSelect}
          aria-current={isSelected ? "true" : undefined}
          className={cn(
            "flex min-w-0 flex-1 flex-col gap-1.5 rounded-xl px-1.5 py-1 text-left text-foreground",
            "transition-opacity duration-150 ease-out active:opacity-80 motion-reduce:transition-none",
            "focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none",
          )}
        >
          <span className="flex min-w-0 items-center gap-1.5">
            {note.pinned && (
              <Pin
                aria-hidden="true"
                className="size-3.5 shrink-0 fill-current text-accent-soft-foreground"
              />
            )}
            <span
              className={cn(
                "truncate text-sm",
                isSelected ? "font-semibold" : "font-medium",
                note.title.trim().length === 0 && "text-muted",
              )}
            >
              {title}
            </span>
          </span>
          {excerpt.length > 0 && (
            <span className="line-clamp-2 text-xs leading-5 text-muted">{excerpt}</span>
          )}
          <span className="flex min-w-0 flex-wrap items-center gap-1.5 pt-0.5">
            <time
              dateTime={note.updatedAt}
              title={formatAbsoluteTime(note.updatedAt)}
              className="text-xs tabular-nums text-muted"
            >
              {formatRelativeTime(note.updatedAt)}
            </time>
            {note.tags.map((tag) => (
              <Chip key={tag} size="sm" variant="soft" className="max-w-full" title={tag}>
                <Chip.Label className="truncate">{tag}</Chip.Label>
              </Chip>
            ))}
          </span>
        </button>
        <Button
          isIconOnly
          size="sm"
          variant={note.pinned ? "secondary" : "ghost"}
          aria-label={note.pinned ? `取消置顶：${title}` : `置顶：${title}`}
          onPress={onTogglePin}
          className={cn(
            "hit-area-44 z-10 shrink-0",
            !note.pinned && "text-muted hover:text-foreground",
          )}
        >
          <Pin aria-hidden="true" className={note.pinned ? "fill-current" : undefined} />
        </Button>
      </div>
    </li>
  );
}
