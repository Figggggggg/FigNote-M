"use client";

import { Button, Input, Label, Tag, TagGroup, TextField } from "@heroui/react";
import { Plus } from "lucide-react";
import { useState } from "react";
import { cn } from "tailwind-variants";

import { addTagToNote, MAX_TAGS_PER_NOTE } from "@/lib/notes";

interface TagEditorProps {
  tags: string[];
  onChange: (tags: string[]) => void;
}

/** 标签编辑：增删标签，自动 trim / 去重，单条笔记最多 5 个。 */
export function TagEditor({ tags, onChange }: TagEditorProps) {
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const isFull = tags.length >= MAX_TAGS_PER_NOTE;

  const commitDraft = () => {
    const result = addTagToNote(tags, draft);

    if (result.status === "added") {
      onChange(result.tags);
      setDraft("");
      setNotice(null);
      return;
    }

    if (result.status === "duplicate") {
      setNotice("这个标签已经加过了。");
      return;
    }

    if (result.status === "limit") {
      setNotice(`最多添加 ${MAX_TAGS_PER_NOTE} 个标签。`);
      return;
    }

    setNotice("请输入标签名称。");
  };

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted">标签</span>
        <p
          aria-live="polite"
          className={cn("text-xs tabular-nums", notice ? "text-danger" : "text-muted")}
        >
          {notice ?? `已使用 ${tags.length}/${MAX_TAGS_PER_NOTE} 个标签`}
        </p>
      </div>

      {tags.length > 0 ? (
        <TagGroup
          aria-label="已添加的标签"
          selectionMode="none"
          size="md"
          onRemove={(keys) => onChange(tags.filter((tag) => !keys.has(tag)))}
        >
          <TagGroup.List className="gap-2.5 py-0.5">
            {tags.map((tag) => (
              <Tag key={tag} id={tag} textValue={tag} className="max-w-full">
                <span className="truncate" title={tag}>
                  {tag}
                </span>
                <Tag.RemoveButton
                  aria-label={`移除标签：${tag}`}
                  className="hit-area-44 z-10"
                />
              </Tag>
            ))}
          </TagGroup.List>
        </TagGroup>
      ) : (
        <p className="text-xs text-muted">暂无标签。</p>
      )}

      <div className="flex items-end gap-2">
        <TextField
          variant="secondary"
          value={draft}
          onChange={(value) => {
            setDraft(value);
            setNotice(null);
          }}
          isDisabled={isFull}
          className="min-w-0 flex-1"
        >
          <Label className="text-xs text-muted">新增标签（回车添加）</Label>
          <Input
            placeholder={isFull ? "已达到标签上限" : "例如：工作"}
            enterKeyHint="done"
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                commitDraft();
              }
            }}
          />
        </TextField>
        <Button
          variant="secondary"
          isDisabled={isFull}
          onPress={commitDraft}
          className="hit-area-44 shrink-0"
        >
          <Plus aria-hidden="true" />
          添加
        </Button>
      </div>
    </div>
  );
}
