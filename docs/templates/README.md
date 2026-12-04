# 交付底座模板（docs/templates）

换仓库时**从这里复制**，不要复制本仓库的结论。模板内不含任何具体仓库、具体端口、具体栈版本。

| 模板 | 复制到 | 说明 |
|---|---|---|
| `ci.yml` | `.github/workflows/ci.yml` | GitHub Actions：`quality`（lint / typecheck / test / build）+ 独立 `e2e` job，e2e 耗时写入 job summary |
| `team-rules.md` | `docs/team-rules.md` | 仓库规则校准层：只放仓库专属规则，编号从 **R-101** 起 |
| `frontend-standards.md` | `docs/frontend-standards.md` | 前端校准层：判定表 + 本仓库事实，通用条款指向 skill |

配套文件（不属于模板，按目标仓库实际栈写）：

- `docs/delivery-baseline.md`：逐条回答准入五问（启动 / 测试 / CI / 预览 / 种子数据）。结构可复用，**答案必须重写**。
- 脚本与种子：`lint` / `typecheck` / `test` / `test:e2e` / `verify` 五个脚本、一条重置种子数据的命令、端口常量（避开 3000 / 3001）。

## 复制自查

```bash
# 1. 模板内不得出现试点仓库专有内容（无输出即通过）
grep -rn "my-app\|Wang-Dachu\|FEIG-" docs/templates/
# 2. 占位符必须全部替换（除本 README 与 ci.yml 的注释外，模板正文不应残留 <> 占位）
grep -rn "<\.\.\.>\|<YYYY-MM-DD>" docs/team-rules.md docs/frontend-standards.md
```

## 判定标准

复制完成后，目标仓库 `docs/delivery-baseline.md` 的五问都必须有明确答案（命令、端口、检查项）。答不上来的，就是准入没过，先补底座再开功能开发（R-020）。


