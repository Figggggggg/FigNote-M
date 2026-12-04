"use client";

import { Card, Skeleton } from "@heroui/react";

/** 加载态骨架：结构与就绪态一致（头部 + 双栏），避免首屏布局跳动。 */
export function NotepadSkeleton() {
  return (
    <div className="flex min-h-dvh flex-col" aria-busy="true">
      <span className="sr-only">正在加载本地笔记…</span>

      <header className="shrink-0 border-b border-border bg-surface">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
          <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto sm:flex-1">
            <Skeleton className="size-9 shrink-0 rounded-2xl" />
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-4 w-32 rounded" />
              <Skeleton className="hidden h-3 w-44 rounded sm:block" />
            </div>
          </div>
          <div className="ms-auto flex items-center gap-1.5 sm:ms-0">
            <Skeleton className="h-4 w-14 rounded" />
            <Skeleton className="size-10 shrink-0 rounded-full" />
            <Skeleton className="h-10 w-28 rounded-3xl" />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-4 py-4 md:min-h-0 md:flex-row">
        <div className="w-full md:h-full md:w-80 md:shrink-0 lg:w-96">
          <Card className="md:h-full">
            <Card.Content className="gap-3">
              <Skeleton className="h-5 w-20 rounded" />
              <Skeleton className="h-10 w-full rounded-field" />
              <div className="flex flex-wrap gap-2">
                <Skeleton className="h-6 w-12 rounded-2xl" />
                <Skeleton className="h-6 w-16 rounded-2xl" />
                <Skeleton className="h-6 w-14 rounded-2xl" />
              </div>
              <div className="flex flex-col gap-2 pt-1">
                <Skeleton className="h-20 w-full rounded-2xl" />
                <Skeleton className="h-20 w-full rounded-2xl" />
                <Skeleton className="h-20 w-full rounded-2xl" />
                <Skeleton className="h-20 w-full rounded-2xl" />
              </div>
            </Card.Content>
          </Card>
        </div>

        <div className="flex-1">
          <Card className="md:h-full">
            <Card.Content className="gap-4">
              <Skeleton className="h-4 w-10 rounded" />
              <Skeleton className="h-10 w-full rounded-field" />
              <Skeleton className="h-4 w-10 rounded" />
              <div className="flex gap-2">
                <Skeleton className="h-6 w-14 rounded-2xl" />
                <Skeleton className="h-6 w-14 rounded-2xl" />
              </div>
              <Skeleton className="h-4 w-10 rounded" />
              <Skeleton className="h-64 w-full rounded-field" />
            </Card.Content>
          </Card>
        </div>
      </main>
    </div>
  );
}
