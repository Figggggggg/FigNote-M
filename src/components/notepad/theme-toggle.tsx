"use client";

import { Button } from "@heroui/react";
import { Moon, Sun } from "lucide-react";

import { applyThemeToDocument, readAppliedTheme, saveTheme } from "@/lib/theme";

/**
 * 浅色 / 深色主题切换。
 *
 * 图标由 html 的 .dark class 通过 CSS 切换，组件本身不持有主题 state，
 * 这样首屏内联脚本应用的主题与服务端渲染结果不会产生 hydration 不一致。
 */
export function ThemeToggle() {
  const handlePress = () => {
    const nextTheme = readAppliedTheme() === "dark" ? "light" : "dark";

    applyThemeToDocument(nextTheme);
    saveTheme(nextTheme);
  };

  return (
    <Button
      isIconOnly
      size="sm"
      variant="ghost"
      aria-label="切换浅色 / 深色主题"
      onPress={handlePress}
      className="hit-area-44 shrink-0 text-muted hover:text-foreground sm:size-10"
    >
      <Moon aria-hidden="true" className="dark:hidden" />
      <Sun aria-hidden="true" className="hidden dark:block" />
    </Button>
  );
}
