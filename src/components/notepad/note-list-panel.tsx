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
    <Card className="w-full md:h-full md:min-h-0">
      <Card.Header className="gap-3">
        <div className="flex items-center justify-between gap-2">
          <Card.Title>笔记</Card.Title>
          <span className="text-xs text-muted">
            {visibleNotes.length}/{totalCount}
          </span>
        </div>

        <SearchField
          fullWidth
          aria-label="搜索笔记"
          value={query}
          onChange={onQueryChange}
        >
          <SearchField.Group>
            <SearchField.SearchIcon />
            <SearchField.Input placeholder="搜索标题或正文" />
            <SearchField.ClearButton />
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
              <TagGroup.List>
                <Tag id={ALL_TAGS_FILTER_KEY} textValue="全部">
                  全部
                </Tag>
                {availableTags.map((tag) => (
                  <Tag key={tag} id={tag} textValue={tag} className="max-w-full">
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

      <Card.Content className="md:min-h-0 md:overflow-y-auto">
        {visibleNotes.length === 0 ? (
          totalCount === 0 ? (
            <EmptyState
              icon={NotebookPen}
              title="还没有笔记"
              description="新建一条笔记开始记录，或恢复示例笔记快速体验。"
            >
              <Button onPress={onCreate} className="touch-target">
                <Plus aria-hidden="true" />
                新建笔记
              </Button>
              <Button variant="secondary" onPress={onResetRequest} className="touch-target">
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
              <Button variant="secondary" onPress={onClearFilters} className="touch-target">
                清空筛选
              </Button>
              <Button onPress={onCreate} className="touch-target">
                <Plus aria-hidden="true" />
                新建笔记
              </Button>
            </EmptyState>
          )
        ) : (
          <ul className="flex flex-col gap-1">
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
