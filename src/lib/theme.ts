/**
 * 主题偏好的读取 / 保存与 DOM 应用。
 *
 * 深度切换契约：`html` 上同时切换 `class="dark"` 与 `data-theme="dark"`，
 * 并在首屏渲染前由 layout 内联脚本应用，避免闪烁与 hydration 不一致。
 */

import { THEME_STORAGE_KEY, type ThemeName } from "./notes";

export type ThemeStorageResult =
  | { ok: true; data: ThemeName }
  | { ok: false; error: { message: string } };

export function isThemeName(value: unknown): value is ThemeName {
  return value === "light" || value === "dark";
}

/** 读取已持久化的主题；无记录或读取失败返回 null（由调用方回退默认值）。 */
export function readStoredTheme(): ThemeName | null {
  if (typeof window === "undefined") return null;

  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemeName(stored) ? stored : null;
  } catch {
    return null;
  }
}

/** 持久化主题；失败只返回结构化错误，不抛出。 */
export function saveTheme(theme: ThemeName): ThemeStorageResult {
  if (typeof window === "undefined") {
    return { ok: false, error: { message: "当前环境不支持本地存储。" } };
  }

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    return { ok: true, data: theme };
  } catch {
    return { ok: false, error: { message: "主题偏好未能保存到本地存储。" } };
  }
}

/** 把主题应用到 <html>，同步 class、data-theme 与 color-scheme。 */
export function applyThemeToDocument(theme: ThemeName): void {
  if (typeof document === "undefined") return;

  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
}

/** 读取当前文档实际生效的主题（首屏内联脚本已应用）。 */
export function readAppliedTheme(): ThemeName {
  if (typeof document === "undefined") return "light";

  const root = document.documentElement;
  return root.classList.contains("dark") || root.dataset.theme === "dark" ? "dark" : "light";
}

/**
 * 首屏内联脚本：在 React 水合前应用已保存主题（无记录时跟随系统偏好）。
 * 作为字符串注入 layout，避免首帧浅色闪烁。
 */
export const THEME_INIT_SCRIPT = `(function(){try{var stored=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});var prefersDark=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches;var dark=stored==="dark"||(stored!=="light"&&prefersDark);var root=document.documentElement;root.classList.toggle("dark",dark);root.dataset.theme=dark?"dark":"light";root.style.colorScheme=dark?"dark":"light";}catch(e){}})();`;
