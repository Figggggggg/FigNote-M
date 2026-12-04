# 团队规则（Team Rules）— 仓库校准层

版本：v0.1（2026-12-04）
Owner 兼维护执行：技术负责人｜适用：web 系统开发小队、质量审查小队全体成员

本文件只收录**本仓库专属规则**。通用流程规则（R-001 ~ R-099、规则治理、生命周期、新增模板、复盘节奏、修订流程）见 workspace skill `fig-web-delivery-process`；通用规则只存 skill 一处，本文件不重复。

---

## 0. 仓库事实（填写本仓库的客观约定）

| 项 | 值 | 证据 |
|---|---|---|
| 包管理器 | pnpm 10.30.3 | `pnpm-lock.yaml`；`package.json:5` |
| 应用端口 | 3100（唯一；不使用 3000 / 3001） | `package.json:10-12`（`dev` / `start`）、`playwright.config.ts:3` |
| 数据 / 后端服务 | 无后端；浏览器 `localStorage`（Stage 2 起） | `docs/delivery-baseline.md` 第 5 问 |
| 组件库 / 基础组件来源 | HeroUI v3（`@heroui/react` 3.2.8 + `@heroui/styles` 3.2.8） | `package.json:21-22`、`src/app/globals.css:2` |
| 仓库既有约定入口 | `AGENTS.md`（运行时注入）、`README.md`、`docs/frontend-standards.md` | 仓库根目录 |

> 前端栈事实与版本结论不放这里，放 `docs/frontend-standards.md`（校准层），避免两处维护。

## 1. 仓库专属规则

| ID | 规则 | 来源 | 生效 | 适用 |
|---|---|---|---|---|
| R-101 | 本地 dev / start / e2e 一律使用端口 3100；不得改用 3000 / 3001 或新增第二个端口常量。 | 本仓库工程底座 issue BQB-4；`package.json:10-12` | 2026-12-04 | 全栈工程师、前端工程师、验收员 |
| R-102 | 单测只放 `src/**/*.test.{ts,tsx}`（Vitest 纳入 `verify`）；e2e 只放 `e2e/`（Playwright，`test:e2e` 单独运行，不进 `verify`）；两者目录不得互相混放。 | BQB-4；`vitest.config.mts`、`playwright.config.ts` | 2026-12-04 | 全栈工程师、验收员 |

> 规则必须可判定，且必须附仓库内可追溯的来源（文件路径、issue 或 PR 编号）。
> 写不出来源的条目不要收录；通用到跨仓库都成立的，回去提给 `fig-web-delivery-process` skill。

## 2. 存放与读取

- **通用流程规则**：workspace skill `fig-web-delivery-process`（agent 自动加载），是通用规则的唯一权威来源；不在仓库文件里重复。
- **仓库专属规则**：本文件，随代码版本化。
- **前端事实与栈专属写法**：`docs/frontend-standards.md`（校准层）；通用前端基线在 workspace skill `fig-web-frontend-baseline`。
- 每个 agent 开工前读取与本角色相关的条目；技术负责人在分派任务时点名适用规则编号。
- 仓库事实与本文件冲突时，以仓库为准，并回来修订本文件。

### 变更记录

- v0.1（2026-12-04）初稿：建立仓库专属规则表（R-101 起）；记录包管理器、端口、组件库与目录约定。
