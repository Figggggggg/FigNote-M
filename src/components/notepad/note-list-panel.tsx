"use client";

import { Button, Card, SearchField, Tag, TagGroup } from "@heroui/react";
import { NotebookPen, Plus, RotateCcw, SearchX } from "lucide-react";
import { useMemo } from "react";

import { ALL_TAGS_FILTER_KEY, type Note } from "@/lib/notes";

import { EmptyState } from "./empty-state";
import { NoteListItem } from "./note-list-item";

interface NoteListPanelProps {
  totalCount: number;
  visibleNotes: Note[];
  availableTags: string[];
  query: string;
  activeTag: string | null;
  selectedId: string | null;
  onQueryChange: (query: string) => void;
  onTagChange: (tag: string | null) => void;
  onSelect: (id: string) => void;
  onTogglePin: (id: string) => void;
  onCreate: () => void;
  onResetRequest: () => void;
  onClearFilters: () => void;
}

/** 列表栏：搜索、标签筛选、排序后的笔记列表与两类空态。 */
export function NoteListPanel({
  totalCount,
  visibleNotes,
  availableTags,
  query,
  activeTag,
  selectedId,
  onQueryChange,
  onTagChange,
  onSelect,
  onTogglePin,
  onCreate,
  onResetRequest,
  onClearFilters,
}: NoteListPanelProps) {
  const filterKeys = useMemo(
    () => new Set<string>([activeTag ?? ALL_TAGS_FILTER_KEY]),
    [activeTag],
  );

  return (
    <Card className="flex h-full min-h-0 w-full flex-col border border-border/60">
      <Card.Header className="shrink-0 gap-3 border-b border-separator pb-3">
        <div className="flex items-center justify-between gap-2">
          <Card.Title
            render={(props) => <h2 {...props} />}
            className="text-base font-semibold tracking-tight"
          >
            笔记
          </Card.Title>
          <span className="rounded-full border border-border bg-surface px-2 py-0.5 text-xs font-medium tabular-nums text-muted">
            {visibleNotes.length}/{totalCount}
          </span>
        </div>

        <SearchField
          fullWidth
          variant="secondary"
          aria-label="搜索笔记"
          value={query}
          onChange={onQueryChange}
        >
          <SearchField.Group className="overflow-visible">
            <SearchField.SearchIcon />
            <SearchField.Input placeholder="搜索标题或正文" enterKeyHint="search" />
            <SearchField.ClearButton className="hit-area-44 z-10" />
          </SearchField.Group>
        </SearchField>

        {availableTags.length > 0 ? (
          <div role="group" aria-label="标签筛选">
            <TagGroup
              aria-label="按标签筛选"
              selectionMode="single"
              size="sm"
              selectedKeys={filterKeys}
              onSelectionChange={(keys) => {
                if (keys === "all") return;
                const [key] = Array.from(keys);
                onTagChange(
                  key === undefined || key === ALL_TAGS_FILTER_KEY ? null : String(key),
                );
              }}
            >
              <TagGroup.List className="gap-2 md:gap-1.5">
                <Tag id={ALL_TAGS_FILTER_KEY} textValue="全部" className="hit-area-44">
                  全部
                </Tag>
                {availableTags.map((tag) => (
                  <Tag key={tag} id={tag} textValue={tag} className="hit-area-44 max-w-full">
                    <span className="truncate" title={tag}>
                      {tag}
                    </span>
                  </Tag>
                ))}
              </TagGroup.List>
            </TagGroup>
          </div>
        ) : null}
      </Card.Header>

      <Card.Content className="min-h-0 flex-1 overflow-y-auto overscroll-contain pt-1">
        {visibleNotes.length === 0 ? (
          totalCount === 0 ? (
            <EmptyState
              icon={NotebookPen}
              title="还没有笔记"
              description="新建一条笔记开始记录，或恢复示例笔记快速体验。"
            >
              <Button onPress={onCreate} className="hit-area-44">
                <Plus aria-hidden="true" />
                新建笔记
              </Button>
              <Button variant="secondary" onPress={onResetRequest} className="hit-area-44">
                <RotateCcw aria-hidden="true" />
                恢复示例数据
              </Button>
            </EmptyState>
          ) : (
            <EmptyState
              icon={SearchX}
              title="没有找到匹配的笔记"
              description="换个关键词，或清除标签筛选后再试。"
            >
              <Button variant="secondary" onPress={onClearFilters} className="hit-area-44">
                清空筛选
              </Button>
              <Button onPress={onCreate} className="hit-area-44">
                <Plus aria-hidden="true" />
                新建笔记
              </Button>
            </EmptyState>
          )
        ) : (
          <ul className="flex flex-col gap-1.5">
            {visibleNotes.map((note) => (
              <NoteListItem
                key={note.id}
                note={note}
                isSelected={note.id === selectedId}
                onSelect={() => onSelect(note.id)}
                onTogglePin={() => onTogglePin(note.id)}
              />
            ))}
          </ul>
        )}
      </Card.Content>
    </Card>
  );
}
