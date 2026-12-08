# 角色权限

**用途** 各角色可写范围与须用户明确提出的操作 ｜ **读者** Orchestrator 及各角色 agent ｜ **上游** `.github/copilot-instructions.md`

## 1. 原则

- 权限只约束会造成损害的写操作。读取任何仓库文件、搜索、运行测试和只读 Git（`status`、`diff`、`log`、`show`、`rev-parse`、`ls-files`）对所有角色开放，无需声明。
- 路径范围靠本表文字约束，并在核查时对照 `git status` 检查；本框架不采用 hooks 或路径沙箱。
- 越界写入是缺陷：发现后由 Developer 撤回或交 Orchestrator 处理，不使整个任务停止。
- 宿主拒绝某个操作时，报告原操作和错误；不换工具、路径或提权重试。

## 2. 可写范围

| 角色 | 可写 |
|---|---|
| Orchestrator | 不写仓库 |
| Designer | `spec/<task>.md` 与 `spec/<task>.checklist.json` |
| Developer | 清单涉及的实现与测试文件、`docs/README.md` §6 要求联动的文档；清单项的 `implementedIn`、`test`、`status`（`todo` → `done`） |
| Verifier | 清单项的 `status`（`verified` / `gap`）、`evidence`、`note`，以及追加 `gap` 状态的漏项；临时脚本只写在仓库外的临时目录 |

## 3. 规范化 role/path 表

路径均为仓库相对路径前缀；`*` 表示仓库内任意路径。所有角色均可读，
但写入必须同时匹配角色和 `write=true` 的行。`Reviewer` 不在表内，入口必须
规范化为 `Verifier`。

| role | pathPrefix | read | write |
|---|---|---:|---:|
| Orchestrator | * | true | false |
| Designer | * | true | false |
| Designer | spec/ | true | true |
| Developer | * | true | false |
| Developer | .github/ | true | true |
| Developer | src/ | true | true |
| Developer | tests/ | true | true |
| Developer | docs/ | true | true |
| Developer | e2e/ | true | true |
| Verifier | * | true | false |
| Verifier | spec/ | true | false |

## 3. 须用户明确提出的操作

- 修改 `docs/rules/`；仅当用户请求明确要求改变玩法，且批准的规格列出拟修改的规则条款时，Developer 才可修改所列条款及必要同步。
- `git commit`、`push`、`reset`、`checkout`、`clean`、`stash` 等改变历史或丢弃改动的命令。
- 修改全局或用户设置、权限与审批配置。
- 依赖清单未变且没有缺包失败时安装依赖。
- 删除非本任务创建的文件。
