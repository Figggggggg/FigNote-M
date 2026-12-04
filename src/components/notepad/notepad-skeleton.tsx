"use client";

import { Card, Skeleton } from "@heroui/react";

/** 加载态骨架：结构与就绪态一致（单行头部 + 双栏），避免首屏布局跳动。 */
export function NotepadSkeleton() {
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background" aria-busy="true">
      <span className="sr-only">正在加载本地笔记…</span>

      <header className="shrink-0 safe-pt border-b border-border bg-surface">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 py-2.5 sm:gap-3 sm:py-3">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <Skeleton className="size-8 shrink-0 rounded-xl sm:size-9 sm:rounded-2xl" />
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-4 w-28 rounded sm:w-32" />
              <Skeleton className="hidden h-3 w-44 rounded md:block" />
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Skeleton className="h-6 w-7 rounded-full sm:w-16" />
            <Skeleton className="size-9 shrink-0 rounded-full sm:size-10" />
            <Skeleton className="h-9 w-24 rounded-full sm:h-10 sm:w-28" />
          </div>
        </div>
      </header>

      <main className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-4 px-4 py-3 safe-pb md:flex-row md:py-4">
        <div className="h-full min-h-0 w-full md:w-80 md:shrink-0 lg:w-96">
          <Card className="flex h-full flex-col border border-border/60">
            <Card.Content className="gap-3">
              <div className="flex items-center justify-between">
                <Skeleton className="h-5 w-16 rounded" />
                <Skeleton className="h-5 w-10 rounded-full" />
              </div>
              <Skeleton className="h-9 w-full rounded-field" />
              <div className="flex flex-wrap gap-2">
                <Skeleton className="h-6 w-12 rounded-2xl" />
                <Skeleton className="h-6 w-16 rounded-2xl" />
                <Skeleton className="h-6 w-14 rounded-2xl" />
              </div>
              <div className="flex flex-col gap-2 pt-2">
                <Skeleton className="h-20 w-full rounded-2xl" />
                <Skeleton className="h-20 w-full rounded-2xl" />
                <Skeleton className="h-20 w-full rounded-2xl" />
                <Skeleton className="h-20 w-full rounded-2xl" />
              </div>
            </Card.Content>
          </Card>
        </div>

        <div className="hidden h-full min-h-0 flex-1 md:block">
          <Card className="flex h-full flex-col border border-border/60">
            <Card.Content className="gap-4">
              <div className="flex items-center justify-between border-b border-separator pb-3">
                <Skeleton className="h-5 w-16 rounded-full" />
                <div className="flex gap-2">
                  <Skeleton className="size-10 rounded-full" />
                  <Skeleton className="size-10 rounded-full" />
                </div>
              </div>
              <Skeleton className="h-4 w-10 rounded" />
              <Skeleton className="h-10 w-full rounded-field" />
              <Skeleton className="h-4 w-10 rounded" />
              <div className="flex gap-2">
                <Skeleton className="h-6 w-14 rounded-2xl" />
                <Skeleton className="h-6 w-14 rounded-2xl" />
              </div>
              <Skeleton className="h-4 w-10 rounded" />
              <Skeleton className="h-64 w-full flex-1 rounded-field" />
            </Card.Content>
          </Card>
        </div>
      </main>
    </div>
  );
}
