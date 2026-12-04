"use client";

import { Button, Card } from "@heroui/react";
import { NotebookPen, RotateCcw, TriangleAlert } from "lucide-react";

import type { StorageFailure } from "@/lib/note-storage";

interface NotepadErrorViewProps {
  error: StorageFailure;
  onRetry: () => void;
  onResetRequest: () => void;
}

/** 错误态：存储不可用或数据损坏时给出可读说明 + 重试 / 重置恢复入口（不暴露堆栈）。 */
export function NotepadErrorView({ error, onRetry, onResetRequest }: NotepadErrorViewProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="shrink-0 safe-pt border-b border-border bg-surface">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-2.5 px-4 py-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent-soft-foreground">
            <NotebookPen aria-hidden="true" className="size-5" />
          </span>
          <h1 className="truncate text-base font-semibold tracking-tight">Multica 记事本</h1>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-10 safe-pb">
        <Card className="border border-border/60">
          <Card.Header className="gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-danger-soft text-danger-soft-foreground">
                <TriangleAlert aria-hidden="true" className="size-5" />
              </span>
              <Card.Title
                render={(props) => <h2 {...props} />}
                className="text-base font-semibold tracking-tight"
              >
                打不开本地笔记
              </Card.Title>
            </div>
            <Card.Description>读取浏览器中的笔记数据时出错，页面没有白屏。</Card.Description>
          </Card.Header>

          <Card.Content className="gap-3">
            <p
              role="alert"
              className="rounded-2xl border border-danger/20 bg-danger-soft px-3 py-2 text-sm text-danger-soft-foreground"
            >
              {error.message}
            </p>
            <p className="text-sm leading-6 text-muted">
              可以先重试读取；如果数据已经损坏，恢复示例笔记会覆盖本地这条无法解析的记录，并重新写入 4 条示例笔记。
            </p>
          </Card.Content>

          <Card.Footer className="flex-wrap gap-2">
            <Button variant="secondary" onPress={onRetry} className="hit-area-44">
              <RotateCcw aria-hidden="true" />
              重试读取
            </Button>
            <Button variant="danger-soft" onPress={onResetRequest} className="hit-area-44">
              重置示例数据
            </Button>
          </Card.Footer>
        </Card>
      </main>
    </div>
  );
}
