# Multica-demo

Web 端记事本 Demo：Next.js App Router + TypeScript + Tailwind CSS v4 + HeroUI v3。

> 本地优先模式（R-026 / R-027）：本仓库仅进行本地 git 开发、验证与合入，远程推送由仓库维护者手动执行。

## 技术栈

`Next.js@16.5.0 / Tailwind@4.3.5 / HeroUI@3.2.8`（React 19.3.1、TypeScript 5.9、pnpm 10.30.3）

## 快速开始

```bash
pnpm install
pnpm dev          # http://localhost:3100
```

## 脚本

| 命令 | 说明 |
|---|---|
| `pnpm dev` | 开发服务，端口 3100 |
| `pnpm build` / `pnpm start` | 生产构建 / 生产模式预览（端口 3100） |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | 生成路由类型 + `tsc --noEmit` |
| `pnpm test` | Vitest 单测（`src/**/*.test.{ts,tsx}`） |
| `pnpm test:e2e` | Playwright e2e（`e2e/`，自动拉起 dev server） |
| `pnpm verify` | 落地门槛：lint → typecheck → test → build（不含 e2e） |

首次跑 e2e：`pnpm exec playwright install chromium`。

## 目录

```
src/app/          # 路由、根布局、全局样式
src/components/   # 业务与展示组件
e2e/              # Playwright 用例（归质量审查小队维护）
docs/             # 准入文档、前端校准层、仓库规则与模板副本
.github/workflows # 远程 CI 定义（需求方手动 push 后生效）
```

## 文档

- `docs/delivery-baseline.md`：R-020 准入五问（启动 / 测试 / CI / 预览 / 种子数据）
- `docs/frontend-standards.md`：栈版本、token、目录与档位（仓库校准层）
- `docs/team-rules.md`：仓库专属规则（R-101 起）
- `docs/templates/`：换仓库时复制的通用模板副本
