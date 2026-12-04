/**
 * 质量审查线黑盒审计脚本（R-031 验收脚本，不被 playwright test 收集）。
 * 运行：node e2e/audit.mjs   （需 dev server 已在 3100 运行，或先 pnpm dev）
 * 输出：test-results/review/audit.json + 关键断点截图（375/768/1280 × 浅/深）。
 * 测量项：触控热区（B3）、对比度（B7）、横向滚动（B3）、主题冷启动、
 * 重置入口可达性、标签草稿跨笔记残留、reduced-motion、标签长度上限。
 */
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const BASE = "http://localhost:3100";
const OUT = "test-results/review";
mkdirSync(OUT, { recursive: true });

const THEME_KEY = "multica-demo:theme:v1";
const report = {};

const browser = await chromium.launch();

async function newPage(opts = {}) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    ...opts,
  });
  const page = await context.newPage();
  return { context, page };
}

async function ready(page) {
  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.waitForSelector('[role="region"][aria-label="笔记列表"]');
}

/* ---------- 1. 三断点 × 浅/深 截图 + 横向滚动 ---------- */
report.overflow = {};
for (const width of [320, 375, 768, 1280]) {
  for (const theme of ["light", "dark"]) {
    const { context, page } = await newPage({
      viewport: { width, height: width < 768 ? 812 : 900 },
      hasTouch: width < 768,
      isMobile: width < 768,
      colorScheme: theme,
    });
    await page.addInitScript((k) => localStorage.setItem(k, theme), THEME_KEY);
    await ready(page);
    const m = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    report.overflow[`${width}-${theme}`] = m;
    await page.screenshot({ path: `${OUT}/list-${width}-${theme}.png`, fullPage: false });
    if (width === 375) {
      await page.getByRole("button", { name: /^周会要点/ }).click();
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${OUT}/editor-375-${theme}.png` });
      const me = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      report.overflow[`375-editor-${theme}`] = me;
    }
    await context.close();
  }
}

/* ---------- 2. 触控热区（375 + coarse）：实证命中区域扫描 ---------- */
{
  const { context, page } = await newPage({
    viewport: { width: 375, height: 812 },
    hasTouch: true,
    isMobile: true,
  });
  await ready(page);
  // 让搜索清空按钮可见
  await page.getByRole("searchbox", { name: "搜索笔记" }).fill("a");
  const measure = () =>
    page.evaluate(() => {
      // 实证扫描：控件外扩 8px 范围内，命中该控件（含伪元素热区）的最大包围盒
      const scan = (el) => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return null;
        let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
        for (let x = Math.floor(r.left) - 8; x <= Math.ceil(r.right) + 8; x += 1) {
          for (let y = Math.floor(r.top) - 8; y <= Math.ceil(r.bottom) + 8; y += 1) {
            const hit = document.elementFromPoint(x, y);
            if (hit === el || el.contains(hit)) {
              minX = Math.min(minX, x); maxX = Math.max(maxX, x);
              minY = Math.min(minY, y); maxY = Math.max(maxY, y);
            }
          }
        }
        return {
          control: [Math.round(r.width), Math.round(r.height)],
          effectiveHit: [maxX - minX + 1, maxY - minY + 1],
          meets44: maxX - minX + 1 >= 44 && maxY - minY + 1 >= 44,
        };
      };
      const targets = [
        ["新建笔记", (b) => b.textContent.includes("新建笔记")],
        ["主题切换", (b) => b.getAttribute("aria-label") === "切换浅色 / 深色主题"],
        ["列表置顶(sm)", (b) => (b.getAttribute("aria-label") ?? "").startsWith("置顶：")],
        ["搜索清空", (b) => b.getAttribute("aria-label") === "Clear search"],
        ["筛选标签(全部)", (b) => b.getAttribute("data-slot") === "tag" && b.closest('[aria-label="按标签筛选"]')],
        ["返回列表", (b) => b.getAttribute("aria-label") === "返回笔记列表"],
        ["编辑器置顶", (b) => ["置顶笔记", "取消置顶"].includes(b.getAttribute("aria-label"))],
        ["编辑器删除", (b) => b.getAttribute("aria-label") === "删除笔记"],
        ["标签添加", (b) => b.textContent.trim() === "添加"],
        ["标签删除(sm)", (b) => b.getAttribute("data-slot") === "tag-remove-button"],
      ];
      const out = [];
      for (const [name, match] of targets) {
        const el = [...document.querySelectorAll("button,[data-slot='tag'],[data-slot='tag-remove-button']")].find(match);
        if (!el) { out.push({ name, found: false }); continue; }
        const m = scan(el);
        out.push(m ? { name, found: true, ...m } : { name, found: true, hidden: true });
      }
      return out;
    });
  report.touchTargets = { list: await measure() };
  await page.getByRole("searchbox", { name: "搜索笔记" }).fill("");
  await page.getByRole("button", { name: /^周会要点/ }).click();
  await page.waitForTimeout(300);
  report.touchTargets.editor = await measure();
  await context.close();
}

/* ---------- 3. 对比度（浅/深） ---------- */
async function contrastAudit(theme) {
  const { context, page } = await newPage({ colorScheme: theme });
  await page.addInitScript((k) => localStorage.setItem(k, theme), THEME_KEY);
  await ready(page);
  const result = await page.evaluate(() => {
    // 颜色归一化：Chromium 计算值可能序列化为 lab() / oklch() / rgb()，
    // 按 CSS Color 4 公式统一转 sRGB（0-255）。
    const gamma = (c) => {
      const v = Math.min(1, Math.max(0, c));
      return v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
    };
    const labToRgb = (L, a, b) => {
      const fy = (L + 16) / 116;
      const fx = a / 500 + fy;
      const fz = fy - b / 200;
      const e = 216 / 24389;
      const k = 24389 / 27;
      const xr = fx ** 3 > e ? fx ** 3 : (116 * fx - 16) / k;
      const yr = L > k * e ? ((L + 16) / 116) ** 3 : L / k;
      const zr = fz ** 3 > e ? fz ** 3 : (116 * fz - 16) / k;
      // D50 白点
      let X = xr * 0.3457 / 0.3585;
      let Y = yr;
      let Z = zr * 0.2958 / 0.3585;
      // Bradford D50 → D65
      const X65 = 0.9555766 * X - 0.0230393 * Y + 0.0631636 * Z;
      const Y65 = -0.0282895 * X + 1.0099416 * Y + 0.0210077 * Z;
      const Z65 = 0.0122982 * X - 0.0204830 * Y + 1.3299098 * Z;
      X = X65; Y = Y65; Z = Z65;
      const r = 3.2409699419045226 * X - 1.537383177570094 * Y - 0.4986107602930034 * Z;
      const g = -0.9692436362808796 * X + 1.8759675015077202 * Y + 0.04155505740717559 * Z;
      const bb = 0.05563007969699366 * X - 0.20397695888897652 * Y + 1.0569715142428786 * Z;
      return [gamma(r) * 255, gamma(g) * 255, gamma(bb) * 255];
    };
    const oklchToRgb = (L, C, H) => {
      const h = (H * Math.PI) / 180;
      const a = C * Math.cos(h);
      const b = C * Math.sin(h);
      const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
      const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
      const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
      const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
      const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
      const bb = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
      return [gamma(r) * 255, gamma(g) * 255, gamma(bb) * 255];
    };
    const normalize = (s) => {
      if (!s || s === "transparent") return null;
      let m = s.match(/^lab\(([^)]+)\)$/);
      if (m) {
        const [L, a, b] = m[1].trim().split(/\s+/).map(parseFloat);
        return [...labToRgb(L, a, b), 1];
      }
      m = s.match(/^oklch\(([^)]+)\)$/);
      if (m) {
        const [L, C, H] = m[1].trim().split(/\s+/).map(parseFloat);
        return [...oklchToRgb(L, C, H || 0), 1];
      }
      m = s.match(/^rgba?\(([^)]+)\)$/);
      if (m) {
        const parts = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat);
        return [parts[0], parts[1], parts[2], parts[3] ?? 1];
      }
      if (s.startsWith("#")) {
        return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16), 1];
      }
      return null;
    };
    const lum = (rgb) => {
      const [r, g, b] = rgb.map((v) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const effBg = (el) => {
      let p = el;
      while (p) {
        const c = normalize(getComputedStyle(p).backgroundColor);
        if (c && c[3] > 0.9) return c.slice(0, 3);
        p = p.parentElement;
      }
      return [255, 255, 255];
    };
    const ratio = (a, b) => {
      const l1 = lum(a);
      const l2 = lum(b);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };
    const worst = [];
    const seen = new Set();
    for (const el of document.querySelectorAll("body *")) {
      const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join("");
      if (!text) continue;
      const style = getComputedStyle(el);
      if (style.visibility === "hidden" || style.display === "none") continue;
      const fg = normalize(style.color);
      if (!fg) continue;
      const bg = effBg(el);
      const r = ratio(fg.slice(0, 3), bg);
      const size = parseFloat(style.fontSize);
      const bold = parseInt(style.fontWeight, 10) >= 700;
      const need = size >= 24 || (size >= 18.66 && bold) ? 3 : 4.5;
      const key = `${style.color}|${bg.join(",")}|${size}`;
      if (seen.has(key)) continue;
      seen.add(key);
      worst.push({ text: text.slice(0, 20), size, ratio: Math.round(r * 100) / 100, need, pass: r >= need, cls: (el.className ?? "").toString().slice(0, 60) });
    }
    return worst.sort((a, b) => a.ratio - b.ratio).slice(0, 10);
  });
  await context.close();
  return result;
}
report.contrast = { light: await contrastAudit("light"), dark: await contrastAudit("dark") };

/* ---------- 4. 主题冷启动（深色）首帧 ---------- */
{
  const { context, page } = await newPage();
  await page.addInitScript((k) => localStorage.setItem(k, "dark"), THEME_KEY);
  await page.goto(BASE, { waitUntil: "domcontentloaded" });
  report.themeColdStart = await page.evaluate(() => ({
    dark: document.documentElement.classList.contains("dark"),
    dataTheme: document.documentElement.dataset.theme,
    colorScheme: document.documentElement.style.colorScheme,
  }));
  await page.screenshot({ path: `${OUT}/cold-start-dark.png` });
  await context.close();
}

/* ---------- 5. 重置入口可达性 / 标签草稿残留 / 标签长度上限 / 初始保存状态 ---------- */
{
  const { context, page } = await newPage();
  await ready(page);
  report.resetEntryWithNotes = await page.evaluate(() =>
    [...document.querySelectorAll("button")].filter((b) => /重置示例数据|恢复示例数据/.test(b.textContent)).length,
  );
  report.initialSaveStatus = await page.evaluate(
    () => document.querySelector('[data-testid="save-status"]')?.getAttribute("data-status"),
  );
  report.tagInputMaxLength = await page.evaluate(() => {
    const inputs = [...document.querySelectorAll("input")];
    const tag = inputs.find((i) => (i.placeholder ?? "").includes("例如"));
    return tag ? { maxLength: tag.maxLength, hasMaxLengthAttr: tag.hasAttribute("maxlength") } : null;
  });
  // 草稿残留：在笔记 A 输入未提交草稿 → 切到笔记 B
  await page.getByRole("button", { name: /^Grocery list/ }).click();
  await page.getByRole("textbox", { name: /新增标签/ }).fill("未提交草稿");
  await page.getByRole("button", { name: /^阅读笔记/ }).click();
  await page.waitForTimeout(200);
  report.tagDraftLeak = await page.getByRole("textbox", { name: /新增标签/ }).inputValue();
  await context.close();
}

/* ---------- 6. reduced-motion（CSS 是否声明） ---------- */
{
  const { context, page } = await newPage({ reducedMotion: "reduce" });
  await ready(page);
  report.reducedMotion = await page.evaluate(() => {
    let found = false;
    const walk = (rules) => {
      for (const rule of rules) {
        if (rule instanceof CSSMediaRule && rule.conditionText.includes("prefers-reduced-motion")) {
          found = true;
        }
        if (rule.cssRules) walk(rule.cssRules);
      }
    };
    for (const sheet of document.styleSheets) {
      try {
        walk(sheet.cssRules);
      } catch {
        /* cross-origin sheet */
      }
    }
    return { cssDeclaresReducedMotion: found };
  });
  await context.close();
}

/* ---------- 7.  landmark / 标题层级 / 英文 aria-label ---------- */
{
  const { context, page } = await newPage();
  await ready(page);
  report.semantics = await page.evaluate(() => ({
    mains: document.querySelectorAll("main").length,
    nestedMain: !!document.querySelector("main main"),
    headerInsideMain: [...document.querySelectorAll("header")].every((h) => h.closest("main")),
    headings: [...document.querySelectorAll("h1,h2,h3,h4")].map((h) => `${h.tagName}:${h.textContent.slice(0, 12)}`),
    englishAriaLabels: [...new Set([...document.querySelectorAll("[aria-label]")].map((e) => e.getAttribute("aria-label")).filter((l) => /^[A-Za-z]/.test(l ?? "")))],
  }));
  await context.close();
}

await browser.close();
writeFileSync(`${OUT}/audit.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));