"use client";

import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  children?: ReactNode;
}

/** 通用空态：说明 + 下一步主操作（按钮由调用方传入）。 */
export function EmptyState({ icon: Icon, title, description, children }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3.5 px-3 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-surface-secondary text-muted">
        <Icon aria-hidden="true" className="size-6" />
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="text-xs leading-5 text-muted">{description}</p>
      </div>
      {children ? (
        <div className="flex flex-wrap justify-center gap-2 pt-1">{children}</div>
      ) : null}
    </div>
  );
}
