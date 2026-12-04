"use client";

import { Spinner } from "@heroui/react";
import { Check, CircleAlert } from "lucide-react";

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
      className="flex items-center gap-1.5 text-xs text-muted"
    >
      {status === "saving" && (
        <>
          <Spinner size="sm" color="current" />
          保存中…
        </>
      )}
      {status === "saved" && (
        <>
          <Check aria-hidden="true" className="size-3.5 text-success" />
          已保存
        </>
      )}
      {status === "error" && (
        <>
          <CircleAlert aria-hidden="true" className="size-3.5 text-danger" />
          <span className="text-danger">保存失败</span>
        </>
      )}
    </span>
  );
}
