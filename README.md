# FigNote

一个纯前端的 Web 记事本 Demo：笔记增删改查、搜索与标签筛选、置顶排序、600ms 防抖自动保存、浅色 / 深色主题与响应式布局。

数据只保存在浏览器 `localStorage`：**无后端、无数据库、无账号体系、无遥测**。打开即用，刷新不丢。

技术栈：Next.js App Router + TypeScript + Tailwind CSS v4 + HeroUI v3。

> 仓库原名 Multica-demo；为保持已有本地数据兼容，`localStorage` key 仍沿用 `multica-demo:` 前缀。

## 功能特性

- **笔记管理**：新建、选中查看、实时编辑标题 / 正文 / 标签；空标题统一显示为「无标题笔记」。
- **自动保存**：编辑后 600ms 防抖写入 `localStorage`，顶部实时显示「保存中 / 已保存 / 保存失败」；刷新、切到后台或页面卸载前会立即落盘，防抖窗口内的编辑不丢失。
- **搜索与筛选**：搜索同时匹配标题与正文（忽略大小写与首尾空白），可叠加单标签筛选，列表计数随之联动。
- **置顶与排序**：置顶优先，同级按更新时间倒序；无结果和列表为空时提供不同的空状态与下一步操作。
- **标签**：自动 trim、忽略大小写去重，单条笔记最多 5 个标签。
- **数据持久化**：首次访问自动写入 4 条示例笔记；删除笔记与「重置示例数据」均需二次确认。
- **状态与恢复**：加载骨架、空态、错误态齐全；本地数据损坏、存储不可用或写入失败（如配额不足）时给出可读提示与重试 / 重置入口，不暴露堆栈、不静默覆盖原数据。
- **主题**：浅色 / 深色切换，偏好持久化；首屏内联脚本在 React 水合前应用主题，无浅色闪烁；无记录时跟随系统 `prefers-color-scheme`。
- **响应式与可访问性**：桌面双栏、移动端列表 / 编辑单栏切换；移动端触控热区不小于 44×44；语义化标题层级、图标按钮可访问名称、保存状态与标签提示的 `aria-live` 播报、弹窗焦点管理、键盘可达与 `focus-visible` 焦点样式、`prefers-reduced-motion` 降级。

## 技术栈

| 类别 | 选型与版本 |
|---|---|
| 框架 | Next.js 16.5.0（App Router、Turbopack） |
| UI 运行时 | React 19.3.1 / React DOM 19.3.1 |
| 语言 | TypeScript 5.x（`strict`） |
| 样式 | Tailwind CSS 4.3.5 + `@tailwindcss/postcss` 4.3.5 |
| 组件库 | HeroUI v3：`@heroui/react` 3.2.8 + `@heroui/styles` 3.2.8 |
| 变体与类名合并 | `tailwind-variants` 4.1.0 |
| 图标 | `lucide-react` 1.87.0 |
| 单测 | Vitest 5.1.2 + Testing Library + jsdom 31.0.1 |
| 端到端测试 | Playwright 1.65.2（Chromium） |
| 包管理器 | pnpm 10.30.3（`packageManager` 字段锁定） |

版本以 `package.json` 与 `pnpm-lock.yaml` 为准。

## 快速开始

### 环境要求

- Node.js ≥ 20.9.0（`package.json` 的 `engines`；CI 使用 Node 24）
- pnpm 10.30.3（`corepack enable` 后由 `packageManager` 字段自动匹配）
- 支持 `localStorage` 与现代 CSS 的桌面 / 移动浏览器

### 安装与开发

在仓库根目录执行：

```bash
pnpm install
pnpm dev
```

打开 <http://localhost:3100>。端口固定为 3100（`dev` / `start` 脚本与 `playwright.config.ts` 一致）。

### 生产构建预览

```bash
pnpm build
pnpm start   # http://localhost:3100
```

### 端到端测试准备

首次运行 Playwright 前需要安装浏览器：

```bash
pnpm exec playwright install chromium
```

## 常用脚本

| 命令 | 说明 |
|---|---|
| `pnpm dev` | 启动开发服务（Turbopack），端口 3100 |
| `pnpm build` / `pnpm start` | 生产构建 / 生产模式预览，端口 3100 |
| `pnpm lint` | ESLint（`eslint-config-next`，flat config） |
| `pnpm typecheck` | `next typegen` 生成路由类型后执行 `tsc --noEmit` |
| `pnpm test` | Vitest 单测（`src/**/*.test.{ts,tsx}`） |
| `pnpm test:watch` | Vitest 监听模式 |
| `pnpm test:e2e` | Playwright 端到端测试（`e2e/`，自动拉起 3100 的 dev server） |
| `pnpm verify` | 本地质量门槛：lint → typecheck → test → build（不含 e2e） |

- Playwright 默认端口 3100，可用 `PORT` 环境变量覆盖；本地已有 dev server 时复用，CI 中不复用。
- e2e 覆盖 CRUD、搜索 / 标签 / 置顶、持久化与种子重置、错误与恢复、响应式与主题、可访问性键盘走查、最坏情况数据等场景。

## 目录结构

```
src/
  app/
    layout.tsx            # 根布局：唯一 <html>/<body>、首屏主题内联脚本、元信息
    page.tsx              # 路由 / 的服务端外壳，渲染记事本工作台
    globals.css           # Tailwind + HeroUI 入口、主题 token 校准、触控热区与安全区工具类
  components/
    notepad/              # 记事本工作台（客户端组件）
      notepad-app.tsx     # 状态编排：加载 / 错误 / 就绪、防抖自动保存、删除与重置确认
      note-list-panel.tsx # 搜索、标签筛选、列表与空态
      note-list-item.tsx  # 列表项：标题、摘要、相对时间、标签、置顶标识
      note-editor.tsx     # 标题 / 正文编辑、置顶与删除入口
      tag-editor.tsx      # 标签增删与校验提示
      save-status.tsx / theme-toggle.tsx / confirm-dialog.tsx
      notepad-skeleton.tsx / notepad-error.tsx / empty-state.tsx
  lib/
    notes.ts              # Note 模型与纯函数（标签归一化、排序、搜索筛选、时间格式化）
    note-storage.ts       # localStorage 读写、损坏与写入异常处理
    seed-notes.ts         # 示例笔记生成（首次访问与重置共用）
    theme.ts              # 主题读写、DOM 应用与首屏脚本
e2e/                      # Playwright 用例与黑盒审计脚本
docs/                     # 交付基线、前端规范与团队协作模板
.github/workflows/ci.yml  # GitHub Actions：quality + e2e
```

路径别名：`@/*` → `src/*`（`tsconfig.json`）。

## 数据存储

| `localStorage` key | 内容 |
|---|---|
| `multica-demo:notes:v1` | `{ version: 1, seeded, notes }`，笔记数组 |
| `multica-demo:theme:v1` | `"light"` 或 `"dark"` |
| `multica-demo:selected-note:v1` | 最近选中的笔记 id（仅用于恢复编辑上下文） |

- 重置示例数据：使用界面中的「重置示例数据 / 恢复示例数据」入口，或在浏览器开发者工具中删除 `multica-demo:notes:v1` 后刷新。
- 写入失败（如 `QuotaExceededError`）或数据解析失败时，界面保留原始数据并提供重试 / 重置入口。
- 清除浏览器站点数据会同时删除笔记与主题偏好；项目不收集、不上传任何内容。

## 测试与 CI

- 单测位于 `src/**/*.test.{ts,tsx}`，覆盖笔记纯函数、存储异常与主要交互。
- e2e 位于 `e2e/`，由 Playwright 驱动；`e2e/audit.mjs` 为黑盒审计脚本。
- GitHub Actions（`.github/workflows/ci.yml`）在 push 到 `main` 与 PR 时运行：`lint` → `typecheck` → `test` → `build`，随后运行 Playwright e2e（Chromium），失败时上传报告。

提交前建议本地执行 `pnpm verify`；改动涉及界面或存储行为时再跑 `pnpm test:e2e`。

## 文档

- [`CHANGELOG.md`](CHANGELOG.md)：按日期记录功能与修复。
- [`docs/delivery-baseline.md`](docs/delivery-baseline.md)：启动、测试、CI、预览、种子数据五问的详细答案与已知环境注意事项。
- [`docs/frontend-standards.md`](docs/frontend-standards.md)：本仓库的版本结论、目录约定与前端写法校准。

`docs/team-rules.md` 与 `docs/templates/` 是仓库维护用的团队协作模板，与应用运行无关，可按需删除或替换。

## 贡献

欢迎通过 Issue 反馈问题、提出建议，或提交 Pull Request。提交前请：

1. 保持改动聚焦，遵循现有目录与命名约定；
2. 确保 `pnpm verify` 通过，界面相关改动补充或更新对应测试；
3. 在 PR 描述中说明改动动机、实现方式与验证步骤。

## 许可证

本项目基于 [MIT License](LICENSE) 开源，Copyright (c) 2026 FigNote contributors。
