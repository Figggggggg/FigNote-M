"use client";

import { Spinner } from "@heroui/react";
import { Check, CircleAlert } from "lucide-react";
import { cn } from "tailwind-variants";

export type SaveStatusValue = "idle" | "saving" | "saved" | "error";

interface SaveStatusProps {
  status: SaveStatusValue;
}

/** 保存状态反馈：保存中 / 已保存 / 保存失败，并通过 role="status" 播报。 */
export function SaveStatus({ status }: SaveStatusProps) {
  if (status === "idle") return null;

  return (
    <span
      role="status"
      data-testid="save-status"
      data-status={status}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium transition-colors duration-150 ease-out motion-reduce:transition-none sm:px-2.5",
        status === "error"
          ? "bg-danger-soft text-danger-soft-foreground"
          : "border border-border bg-surface text-muted",
      )}
    >
      {status === "saving" && (
        <>
          <Spinner size="sm" color="current" />
          <span className="sr-only sm:not-sr-only">保存中…</span>
        </>
      )}
      {status === "saved" && (
        <>
          <Check aria-hidden="true" className="size-3.5 shrink-0 text-success" />
          <span className="sr-only sm:not-sr-only">已保存</span>
        </>
      )}
      {status === "error" && (
        <>
          <CircleAlert aria-hidden="true" className="size-3.5 shrink-0" />
          <span className="sr-only sm:not-sr-only">保存失败</span>
        </>
      )}
    </span>
  );
}
