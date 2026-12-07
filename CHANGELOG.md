# Changelog

## Unreleased

- 2026-12-07: 全仓更名 Multica-demo → FigNote：包名、页面标题与描述、`localStorage` 命名空间（`fignote:*`）、单测与 E2E 断言、README 与基线文档同步（BQB-16）。
- 2026-12-07: 优化 README 与 `.gitignore`，补充 MIT 许可证、`package.json` license 字段与公开仓库文档说明（BQB-16）。
- 2026-12-04: 修复记事本 Demo 两项 P1 缺陷：防抖窗口内刷新/切后台/卸载兜底 flush 与选中态记忆、长文本/超长标签展示层截断防横向溢出，并合入审查线回归测试（BQB-7 / BQB-8）。
- 2026-12-04: 完成 Web 端记事本 Demo MVP（Next.js 16.5 + Tailwind v4 + HeroUI v3 工程底座准入、笔记 CRUD/防抖自动保存/搜索/标签筛选/置顶/种子数据与重置/三状态/浅深主题切换与响应式布局，BQB-2 / BQB-4 / BQB-3）。
