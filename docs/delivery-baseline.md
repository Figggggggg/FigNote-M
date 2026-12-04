# 交付基线（Delivery Baseline）— R-020 准入五问

仓库：Multica-demo｜校准日期：2026-12-04｜阶段：Stage 2 记事本核心功能（`feat/notepad-demo`）
栈判定首行：`Next.js@16.5.0 / Tailwind@4.3.5 / HeroUI@3.2.8`

本文件按 `R-020` 逐条回答仓库准入五问。换仓库或栈升级时**答案必须重写**，不要复制其他仓库的结论。

---

## 1. 怎么启动：命令、端口、依赖与服务

```bash
pnpm install        # 安装依赖（Node ≥ 20.9；开发机 Node 24.7.0 / pnpm 10.30.3）
pnpm dev            # 开发服务，http://localhost:3100
```

- **端口：3100**（`package.json` 的 `dev` / `start` 脚本；`playwright.config.ts` 的 `PORT` 默认值）。不使用 3000 / 3001（见 `docs/team-rules.md` R-101）。
- **依赖服务：无**。无后端、无数据库、无 mock server；数据在浏览器端（Stage 2 起用 `localStorage`）。
- 启动后终止：`Ctrl+C`。端口被占用时先用 `lsof -ti tcp:3100 | xargs kill` 释放。
- 生产模式预览：`pnpm build && pnpm start`（同样监听 3100）。

## 2. 怎么跑测试：框架、命令、覆盖范围

| 类型 | 命令 | 框架 | 覆盖范围 |
|---|---|---|---|
| 单测（纳入 `verify`） | `pnpm test`（监听模式 `pnpm test:watch`） | Vitest 5.1.2 + @testing-library/react 16.3.3 + jsdom 31.0.1 | `src/**/*.test.{ts,tsx}`；当前 40 条：`src/lib/*.test.ts`（存储读写/损坏恢复/写入异常/种子重置、排序搜索筛选、主题）+ `src/components/notepad/notepad-app.test.tsx`（主流程交互） |
| e2e（不进 `verify`） | `pnpm test:e2e` | Playwright 1.65.2（chromium） | `e2e/`；当前 1 条 `e2e/smoke.spec.ts` 验证首页 200、h1、搜索框/新建按钮可见、4 条种子笔记渲染、控制台无报错 |

- e2e 的 `webServer` 会自动执行 `pnpm dev` 并等待 `http://localhost:3100`（本地已启动则复用；CI 不复用）。首次运行前执行 `pnpm exec playwright install chromium`。
- **e2e 用例的编写与维护归质量审查小队（R-031）**；功能落地阶段只需保证框架可运行（R-007）。

## 3. CI 在哪：本地 verify 与远程口径

- **本地口径（落地门槛 G3）**：

```bash
pnpm run verify     # = lint && typecheck && test && build
```

  - `lint`：ESLint 10.16.0（`eslint-config-next` 16.5.0，flat config）
  - `typecheck`：`next typegen && tsc --noEmit`（先生成路由类型，保证干净检出也能通过）
  - `test`：Vitest 单测
  - `build`：`next build`（Turbopack）
- **远程 CI：无自动执行**。本仓库为本地优先模式（R-026），小队不 push、不开 PR；需求方手动 push 后，GitHub Actions 按 `.github/workflows/ci.yml` 执行 `quality`（lint / typecheck / test / build）与独立的 `e2e`（Playwright，`needs: quality`）两个 job。
- 分支保护与必需检查由需求方在 GitHub 仓库设置中开启；本仓库当前不配置远程。

## 4. 预览地址怎么来

- 本地预览：`pnpm dev` → **http://localhost:3100**（`localhost` 与 dev server 同源，HMR 正常；用 `127.0.0.1` 访问亦可，`next.config.ts` 的 `allowedDevOrigins` 已放行）。
- 生产构建预览：`pnpm build && pnpm start` → http://localhost:3100。
- 无 PR 预览、无部署环境（本地优先模式）。

## 5. 种子数据怎么来、怎么重置

- **种子常量**：`src/lib/seed-notes.ts` 的 `createSeedNotes()`，生成 4 条示例笔记（覆盖置顶、多标签、中英文与较长文本），时间以调用时刻为基准回溯，保证排序与“相对时间”可读。
- **首次写入**：`src/lib/note-storage.ts` 的 `loadNotes()` 在 `multica-demo:notes:v1` 不存在时自动写入种子数据（`seeded: true`）。
- **重置方式**（两种都可用）：
  1. UI 入口「重置示例数据 / 恢复示例数据」：HeroUI `AlertDialog` 二次确认，覆盖当前所有笔记后恢复 4 条种子笔记；
  2. 手工：DevTools → Application → Local Storage 删除 `multica-demo:notes:v1`（或执行 `localStorage.removeItem('multica-demo:notes:v1')`）后刷新。
- **主题偏好**：`multica-demo:theme:v1`（`'light' | 'dark'`），由 `src/lib/theme.ts` 读写；无记录时跟随系统 `prefers-color-scheme`。
- **损坏与写入失败**：`src/lib/note-storage.ts` 捕获 JSON 解析损坏、结构/版本不符与写入异常（含 `QuotaExceededError`），返回结构化错误；错误态提供「重试读取 / 重试保存」与「重置示例数据」，不暴露堆栈。
- **单测覆盖**：`src/lib/note-storage.test.ts`、`src/lib/notes.test.ts`、`src/lib/theme.test.ts`。

## 6. 已知环境注意事项

- `next dev` 默认会生成/改写仓库根 `AGENTS.md`（Next.js agent 规则）。本仓库 `next.config.ts` 已设 `agentRules: false`，不再改写。
- Turbopack 会向父目录探测锁文件；`next.config.ts` 已用 `turbopack.root` 固定为仓库根，避免误判 workspace。
- Cache Components 与 Partial Prefetching 已在 `next.config.ts` 开启（Next.js 16.5 新项目默认组合）。Stage 2 如使用动态 API，需按 Next.js 文档加 `Suspense` 边界。
- Playwright 浏览器已安装 chromium（本机 `~/Library/Caches/ms-playwright`）；换机器需重新 `pnpm exec playwright install chromium`。

## 7. 相关文档

- `docs/frontend-standards.md`：栈事实、token、目录与档位（校准层）
- `docs/team-rules.md`：仓库专属规则（R-101 起）
- `docs/templates/`：换仓库时复制的通用模板副本
- `.github/workflows/ci.yml`：远程 CI 定义（quality + e2e）
