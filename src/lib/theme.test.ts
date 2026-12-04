import { beforeEach, describe, expect, it, vi } from "vitest";

import { THEME_STORAGE_KEY } from "./notes";
import {
  applyThemeToDocument,
  isThemeName,
  readAppliedTheme,
  readStoredTheme,
  saveTheme,
} from "./theme";

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.className = "";
  delete document.documentElement.dataset.theme;
  document.documentElement.style.colorScheme = "";
});

describe("主题工具", () => {
  it("isThemeName 只接受 light / dark", () => {
    expect(isThemeName("dark")).toBe(true);
    expect(isThemeName("light")).toBe(true);
    expect(isThemeName("sepia")).toBe(false);
    expect(isThemeName(null)).toBe(false);
  });

  it("保存后可读取；无效值回退为 null", () => {
    expect(saveTheme("dark").ok).toBe(true);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(readStoredTheme()).toBe("dark");

    window.localStorage.setItem(THEME_STORAGE_KEY, "sepia");
    expect(readStoredTheme()).toBeNull();
  });

  it("applyThemeToDocument 同步 class、data-theme 与 color-scheme", () => {
    applyThemeToDocument("dark");

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.style.colorScheme).toBe("dark");
    expect(readAppliedTheme()).toBe("dark");

    applyThemeToDocument("light");

    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(readAppliedTheme()).toBe("light");
  });

  it("保存失败时返回结构化错误而不抛出", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });

    const result = saveTheme("dark");

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toContain("未能保存");
  });
});
