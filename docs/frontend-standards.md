# 前端规范（Frontend Standards）— 仓库校准层

适用技术栈：**Next.js（App Router）+ Tailwind CSS v4 + HeroUI v3**
版本：v0.2（2026-12-04）
维护人：技术负责人｜执行：前端工程师、全栈工程师

**判据关系**：通用基线 = workspace skill `fig-web-frontend-baseline`（B1 ~ B11，栈无关）；本文件 = 本仓库校准层，只存**本仓库事实与栈专属写法**（版本结论、token 名与档位值、目录约定、豁免对象、存量冲突）。两者冲突时**以仓库事实为准**，并回哺基线修订。

---

## 0. 当前仓库结论与判定表读法

动手前读：`package.json`、`pnpm-lock.yaml`、`src/app/globals.css`、`postcss.config.mjs`、`next.config.ts`、`tsconfig.json`。按下面的表逐项判定。**以仓库实际版本为准，不凭记忆，不按另一代 API 写代码。**

| 判定项 | 读哪里 | 当前仓库结论（2026-12-04 校准） |
|---|---|---|
| 框架与版本 | `package.json` dependencies | Next.js 16.5.0（App Router、Turbopack） |
| UI 运行时版本 | `package.json` dependencies | React 19.3.1 / React DOM 19.3.1 |
| 样式方案与版本 | `package.json` devDependencies + `postcss.config.mjs` | Tailwind CSS 4.3.5 + `@tailwindcss/postcss` 4.3.5 |
| 组件方案（B0 判定结论） | `package.json` + `src/app/globals.css` | HeroUI v3（`@heroui/react` 3.2.8 + `@heroui/styles` 3.2.8），**无 Provider** |
| 变体与类名合并 | `package.json` | `tailwind-variants` 4.1.0（HeroUI 组件变体体系，统一入口） |
| 动画能力 | `package.json` + `@heroui/styles` | 无独立动画库；HeroUI v3 内置 CSS 动效（`@heroui/styles` 带入 `tw-animate-css`） |
| 主题切换方式 | `src/app/layout.tsx` + `@heroui/styles` 变量定义 | `html` 的 `class="dark"` + `data-theme="dark"` 同步切换；首屏由 layout 内联脚本应用（Stage 2 已实现切换） |
| 全局 Provider | `src/app/layout.tsx` | 无（HeroUI v3 不需要 Provider） |
| 字体 | `src/app/layout.tsx` | Tailwind 默认 `font-sans`（系统字体栈），未引入外部字体加载 |
| 图标 | `package.json` | `lucide-react` 1.87.0 |
| 包管理器 | 锁文件 | pnpm 10.30.3（`pnpm-lock.yaml`） |

- 判定结果写进 PR 描述第一行，格式固定：`Next.js@16.5.0 / Tailwind@4.3.5 / HeroUI@3.2.8`。
- **栈变了必须同时更新本节与附录 A**（改版本号、删掉不再成立的条目），否则规范会与代码长期打架。
- 本文件不允许出现"当前仓库不存在的机制"作为可判定条目（例如 HeroUI v2 的 `HeroUIProvider`、`@heroui/theme`、`framer-motion`）。
- 版本判定的通用纪律（判定项清单、查官方文档不猜 props、不混用两代 API）见 fig-web-frontend-baseline skill B1。

---

## 1. 目录与组件边界

仓库现状（校准依据：仓库实际目录，2026-12-04）：

```
src/
  app/
    layout.tsx          # 根布局（服务端组件，唯一 <html>/<body>，首屏主题内联脚本）
    page.tsx            # 路由 / 的服务端外壳（渲染 NotepadApp）
    globals.css         # 全局样式入口（Tailwind + HeroUI 导入顺序、dark 变体、--accent 对比度校准、hit-area-44 / safe-pt / safe-pb）
    favicon.ico
  components/
    notepad/            # 'use client' 工作台（Stage 2）
      notepad-app.tsx   # 状态编排：加载 / 错误 / 就绪、防抖自动保存、删除与重置确认
      note-list-panel.tsx / note-list-item.tsx
      note-editor.tsx / tag-editor.tsx
      notepad-skeleton.tsx / notepad-error.tsx / empty-state.tsx
      save-status.tsx / theme-toggle.tsx / confirm-dialog.tsx
      notepad-app.test.tsx
  lib/
    notes.ts            # Note 模型与纯函数（标签归一化、排序、搜索/筛选、时间格式化）
    seed-notes.ts       # 种子笔记生成（首次访问与重置共用）
    note-storage.ts     # localStorage 封装（结构化结果、损坏与写入异常处理）
    theme.ts            # 主题读写与 DOM 应用
    *.test.ts
e2e/
  smoke.spec.ts         # Playwright 冒烟用例（审查线在此继续扩展）
docs/                   # 准入与校准文档
```

- 默认服务端组件；只有需要 state、effect、浏览器 API、交互事件时才下沉为客户端组件，并放到最小的叶子组件（现有示例：`src/components/notepad/notepad-app.tsx` 为客户端根，`src/app/page.tsx` 保持服务端）。
- 首屏数据无服务端数据源（纯本地 `localStorage`）；笔记数据在客户端挂载后读取，挂载前渲染与就绪态结构一致的骨架屏。
- 新页面落位 `src/app/<route>/page.tsx`；新业务组件落位 `src/components/<feature>/`；跨页纯逻辑与存储层落位 `src/lib/`。
- 基础组件目录：**无自建基础组件目录**，基础组件全部来自 HeroUI v3（`@heroui/react`）。

### 1.1 生成代码豁免与存量代码边界（本仓库对象与清单）

本节优先于 §2–§5，各节不再重复写豁免；冲突时以本节为准。

- **豁免对象**：无（本仓库没有把组件库源码复制入库的目录；HeroUI 从 `node_modules` 直接消费）。`src/app/globals.css` 的 `@import` 两行是框架/token 入口，不属于手写样式判定对象。
- **手写代码不受豁免**：`src/app/**`、`src/components/**`、`src/lib/**` 里手写的样式，仍按 §2–§5 判定。
- **豁免只限样式写法**：本节只豁免 §2–§5 的取值与写法（任意值、`var()` 引用、非标准档位），**不豁免** §3 的触控目标，也不豁免 B6–B8 的动效、可访问性与性能要求。
- **改生成代码要说明**：本仓库无生成代码目录，暂不适用。
- **已知存量冲突**（按 B9 豁免，本 PR 不修）：无。

---

## 2. 颜色与主题 token 事实

- token 定义位置：`node_modules/@heroui/styles`（`dist/themes/default/variables.css` 定义 `--background` / `--foreground` / `--surface*` / `--accent` / `--muted` / `--border` / `--success` / `--danger` 等，`dist/themes/shared/theme.css` 映射为 Tailwind `@theme`）。仓库在 `src/app/globals.css` 全局主题块内仅校准 `--accent`（浅/深均由默认 `oklch(0.6204 0.195 253.83)` 调沉至 `oklch(0.515 0.195 253.83)`，使主按钮配 `--snow` 对比度从 3.59:1 提升至 ≥ 5.4:1，满足 B7 WCAG 2.2 AA 4.5:1 要求）及深色 `--accent-soft-foreground`；其余色值沿用 HeroUI 默认，组件内严禁裸色值。
- 变量命名规则（仓库现状）：无后缀 = 背景/填充色（`--accent`、`--surface`），`-foreground` = 其上的文字色（`--accent-foreground`、`--surface-foreground`）；`--muted` 为次要文字色。
- 变量到工具类的映射位置：由 `@heroui/styles` 的 `@theme inline` 统一提供，组件里只写工具类：`bg-background`、`text-foreground`、`text-muted`、`bg-surface`、`bg-surface-secondary`、`border-border`、`text-accent`、`text-success`、`text-danger`。
- 深色模式切换方式：`html` 上切换 `class="dark"` 与 `data-theme="dark"`（两处同步，同时更新 `color-scheme`）；工具栏右侧 `ThemeToggle` 为入口，首屏由 layout 内联脚本应用，`<html>` 带 `suppressHydrationWarning`。
- 语义 token 的使用纪律（禁止裸色值、色值只出现在主题文件、新增语义色先加 token、浅色/深色两套各验一次）见 fig-web-frontend-baseline skill B5。

## 3. 间距、尺寸与触控（本仓库档位与决定）

- 手写代码只用 Tailwind v4 默认间距阶梯（`--spacing: 0.25rem`，即 1 = 4px；常用 `gap-2` / `gap-3` / `px-4` / `py-12`）；禁止任意值（`p-[13px]` 一类）；确实需要新档位，先提案加 token。
- **页面容器**：统一 `mx-auto w-full` + 一个 `max-w-*` + 一套横向 gutter；内容页基准 = `max-w-3xl` + `px-4`，双栏工作台基准 = `max-w-6xl` + `px-4`（`src/components/notepad/notepad-app.tsx`）。
- **触控目标的仓库决定**（通用判定口径见 fig-web-frontend-baseline skill B3）：
  - 移动端判定：视口宽度 < 768px 或 `pointer: coarse`，命中其一即按移动端判定。
  - 覆盖范围：所有主要操作按钮与图标按钮（新建 / 删除 / 置顶 / 主题切换 / 保存等）。
  - 移动端合规机制：唯一允许伪元素热区外扩——控件加 `relative` + 居中 `::after`（`min-width: 2.75rem; min-height: 2.75rem; width: 100%; height: 100%`），父级不得 `overflow-hidden` 裁掉伪元素。因 `@heroui/styles` 已内置同名 `@utility touch-target`（24×24，会覆盖同名自定义类，见 BQB-5 P2-1），仓库改名为 `@utility hit-area-44`（`src/app/globals.css`，判定口径 = 视口 < 768px 或 `pointer: coarse`），所有主操作、图标按钮、搜索清空、筛选标签与标签删除按钮均加 `hit-area-44` 类。
  - 桌面端：沿用 HeroUI 现有尺寸（满足 WCAG 2.2 AA 最小 24×24）。
  - 不新增尺寸 variant；HeroUI 默认 `sm / md / lg` 已覆盖。
  - **G5 打磨现状**：新建 / 删除 / 置顶 / 主题切换 / 返回 / 搜索清空 / 筛选标签 / 标签删除 / 弹窗按钮均已加 `hit-area-44` 并经 375px + coarse 实证扫描 ≥ 44×44；桌面端保持 HeroUI 默认尺寸。

## 4. 字号阶梯与字体（本仓库档位）

- 字号只用阶梯：`text-xs`（12px，辅助/标签）、`text-sm`（14px，次要正文）、`text-base`（16px，正文默认）、`text-lg`（18px，区块标题）、`text-3xl`（30px，页面 h1）。同一页面正文不超过两种字号。
- 字体加载方式：Tailwind 默认 `font-sans`（系统字体栈），不引外部字体文件或外链；Stage 2 如需品牌字体，走 `next/font` 并在本文件登记。
- 标题层级、长文本处理等通用文本规则见 fig-web-frontend-baseline skill B4。

## 5. 圆角、边框、阴影（本仓库档位）

- 圆角：由 HeroUI `--radius`（0.5rem）派生（`--field-radius: calc(var(--radius) * 1.5)`）；手写代码不新写圆角值，同层级保持一致。
- 阴影：仅 `shadow-surface` / `shadow-overlay` / `shadow-field` 三档 token（来自 `@heroui/styles`），手写容器默认不用阴影，优先用 `bg-surface*` 与间距分层。
- 边框颜色用 token、分隔优先用间距与背景层次的通用规则见 fig-web-frontend-baseline skill B5。

## 6. 组件使用（本仓库约定）

- 基础组件来源与生成方式：`@heroui/react`（v3，compound 组件）。直接从包内导入，例如 `import { Button, Card } from "@heroui/react"`；**禁止** `<HeroUIProvider>`、`@heroui/system`、`@heroui/theme`、`framer-motion` 等 v2 写法。
- 类名合并：HeroUI 组件的变体由 `tailwind-variants` 4.1.0 提供；需要自定义变体时 `extend` HeroUI 已导出的 `xxxVariants`，不要引入第二套同类库。
- 交互事件：HeroUI v3 组件统一用 `onPress`（不是 `onClick`）；原生元素（如 `<a>`）仍用原生事件。
- 禁止 `!important`；确需覆盖第三方样式时，必须就地注释原因与影响范围。
- 组件复用优先级、一个上下文只出现一次主操作、表单 label 与错误关联的通用规则见 fig-web-frontend-baseline skill B2。

## 7. 状态覆盖清单

见 fig-web-frontend-baseline skill B2（七种状态表与最低要求；缺失即视为功能未完成）。

Stage 2 主工作台已覆盖空 / 加载 / 错误三状态（R-004）：

- 加载：`src/components/notepad/notepad-skeleton.tsx`（与就绪态同结构，避免跳动）；
- 空：无笔记与筛选/搜索无结果两种文案 + 主操作（`note-list-panel.tsx`）；
- 错误：存储不可用 / 数据损坏 / 写入失败（`notepad-error.tsx` 与保存失败横幅），提供重试与重置入口，不暴露堆栈。

## 8. 响应式

见 fig-web-frontend-baseline skill B3（移动优先、375 / 768 / 1280 三档验证、无横向滚动、表格窄屏降级、安全区、`100dvh`）。

Stage 2 已验证：1280 与 375 视口均无横向滚动（`scrollWidth === innerWidth`）；< 768px 时列表与编辑器单栏切换（返回按钮回到列表）。

## 9. 动效（本仓库动画能力）

- 动画能力来源：HeroUI v3 内置 CSS 动效（`@heroui/styles` 带入 `tw-animate-css`，无 Provider、无 JS 动画库）。**无独立动画库**；引入任何动画库需技术负责人批准。同一效果不叠加两套动画方案。
- 时长与缓动、只动 `transform` / `opacity`、尊重 `prefers-reduced-motion`、不加动效的场景等通用规则见 fig-web-frontend-baseline skill B6。

## 10. 可访问性基线

见 fig-web-frontend-baseline skill B7（键盘可达、`focus-visible`、`aria-label`、对比度、模态焦点管理、`alt`、错误不只靠颜色）。HeroUI v3 基于 React Aria Components，模态与焦点管理默认内置，不要覆盖。

## 11. 性能（框架专属手段）

- 默认服务端组件，客户端边界收敛到最小叶子组件；不在客户端组件里引入整包工具库。
- 图片统一 `next/image` 并给宽高；本阶段无图片资源。
- 动态导入重组件（如富文本编辑器）——本仓库非目标里已排除富文本。

## 12. 打磨验收清单（G5 / B10）

见 fig-web-frontend-baseline skill B10（提交前逐条自查并在 PR 贴勾选结果）。仓库专属的判定口径见 §0、§3、§1.1。

## 13. 本文如何修改

修订流程见 fig-web-delivery-process skill C 部分（任何人可提案 → 技术负责人确认后写入并记录变更 → 规则必须可判定 → 与仓库实际冲突时以仓库为准）。本文件只记录本仓库事实，通用条款的修订走 skill 治理流程。

### 变更记录

- v0.2（2026-12-04）G5 打磨校准：记录 `src/app/globals.css` 的 `--accent` WCAG AA 对比度校准（BQB-5 P2-2）与触控热区 utility 改名 `hit-area-44`（规避 `@heroui/styles` 同名 `touch-target` 冲突，BQB-5 P2-1）。
- v0.1（2026-12-04）初稿：按仓库实际栈（Next.js 16.5.0 / Tailwind 4.3.5 / HeroUI 3.2.8）校准判定表与档位。

---

## 附录 A：当前栈事实（不要当成长期约定，栈变了就改）

校准日期：2026-12-04｜校准对象：Multica-demo @ `feat/notepad-demo`（Stage 2 核心功能）

| 项目 | 事实 | 证据 |
|---|---|---|
| Next.js | 16.5.0（Turbopack、App Router、Cache Components 开启） | `package.json:24`、`next.config.ts` |
| React / React DOM | 19.3.1 | `package.json:25-26` |
| Tailwind CSS | 4.3.5 + `@tailwindcss/postcss` 4.3.5 | `package.json:42`、`package.json:31`、`postcss.config.mjs` |
| HeroUI | `@heroui/react` 3.2.8 + `@heroui/styles` 3.2.8（无 Provider） | `package.json:21-22`、`src/app/globals.css:1-2` |
| 变体 / 类名合并 | tailwind-variants 4.1.0 | `package.json:27` |
| 动画 | 无独立动画库；HeroUI 内置 CSS 动效（`tw-animate-css` 随 `@heroui/styles` 引入） | `node_modules/@heroui/styles/dist/index.css` |
| 主题 | `html` 的 `class="dark"` + `data-theme="dark"` | `src/app/layout.tsx:16`、`@heroui/styles` `variables.css` |
| 字体 | 系统字体栈（Tailwind 默认 `font-sans`） | `src/app/layout.tsx:17` |
| 图标 | lucide-react 1.87.0 | `package.json:23` |
| 单测 | Vitest 5.1.2 + @testing-library/react 16.3.3 + jsdom 31.0.1 | `package.json:44`、`package.json:33`、`package.json:41`、`vitest.config.mts` |
| e2e | @playwright/test 1.65.2 | `package.json:30`、`playwright.config.ts` |
| 包管理器 / Node | pnpm 10.30.3 / Node ≥ 20.9（开发机 24.7.0） | `package.json:5-7` |

**明确不存在（不要按这些写代码）**：

- HeroUI v2：`HeroUIProvider`、`@heroui/system`、`@heroui/theme`、扁平的 `title` / `description` props。
- `framer-motion` 或任何 JS 动画库。
- shadcn/ui、MUI、Ant Design、Chakra 等第二套基础组件库。
- 外部字体加载（Google Fonts / 外链字体）。
- 全局状态库（Redux / Zustand / Jotai）与后端服务、数据库。
- 任何 `var(--token)` 直接写在组件 class 里的写法（组件只写语义工具类）。

**复核方法**（栈变化时执行，结果写回 §0 与本附录）：

```bash
grep -n '"next"\|"react"\|"@heroui/react"\|"@heroui/styles"\|"tailwindcss"\|"tailwind-variants"\|"lucide-react"\|"vitest"\|"@playwright/test"' package.json
grep -n '@import' src/app/globals.css
grep -rn 'HeroUIProvider\|framer-motion\|@heroui/theme\|@heroui/system' src/ package.json
grep -n 'font\|data-theme' src/app/layout.tsx
pnpm list --depth 0
```
