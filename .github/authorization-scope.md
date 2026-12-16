# 角色权限

**用途** 各角色可写范围与须用户明确提出的操作 ｜ **读者** Orchestrator 及各角色 agent ｜ **上游** `.github/copilot-instructions.md`

## 1. 原则

- 权限只约束会造成损害的写操作。读取任何仓库文件、搜索、运行测试和只读 Git（`status`、`diff`、`log`、`show`、`rev-parse`、`ls-files`）对所有角色开放，无需声明。
- 路径范围靠本表文字约束，并在核查时对照 `git status` 检查；本框架不采用 hooks 或路径沙箱。
- 越界写入是缺陷：发现后由 Developer 撤回或交 Orchestrator 处理，不使整个任务停止。
- 宿主拒绝某个操作时，报告原操作和错误；不换工具、路径或提权重试。
- DiscoveryReviewer 是独立只读角色，不是 `Reviewer` 别名，不继承 Verifier 的清单 patch 权限。其 adapter 操作仅 `read_file` / `search_text` / `list_files`；拒绝写入、命令、委派、未知操作、伪造 mode 及非法路径。Discovery 仅可通过显式 `targetRole: DiscoveryReviewer` 的 `delegate_agent` 前置审阅；不扩展作者文件写范围。handshake 和 dispatch 共用 operation/target gate，缺注册或上下文过期失败关闭，不替换角色。这仅覆盖注册 adapter，实际宿主工具与真实独立委派须另查，不声称通用沙箱。
- Discovery 仅可写 `spec/<product>.product.md`。现有规范化权限表只能表达目录前缀，不支持文件名后缀沙箱；因此 Discovery 的 `spec/` 写权限是粗粒度授权，产品文件限制由角色指令和评审文本约束，MUST NOT 声称为运行时强制隔离。Discovery MUST NOT 修改任务规格、清单或其他角色文件。
- Verifier 的规范化 `spec/` 写权限允许其更新任务清单核查字段并追加范围内缺口；仅修改核查字段、不得修改产品状态或无关内容的限制由角色指引与评审落实，不是运行时字段沙箱。
- Designer is the sole role permitted to persist `spec/<product>.state.json` for an explicitly referenced Approved product mission. This state stores operational progress only; it does not grant product-approval authority, change checklist ownership, or attest semantic correctness. The Orchestrator does not write repository files. This role/path rule is guidance, not a runtime sandbox.

## 2. 可写范围

| 角色 | 可写 |
|---|---|
| Orchestrator | 不写仓库 |
| Discovery | 仅 `spec/<product>.product.md` |
| DiscoveryReviewer | 不写仓库；仅返回 Discovery 前置审阅意见 |
| Designer | `spec/<task>.md`、`spec/<task>.checklist.json` 与产品任务的 `spec/<product>.state.json` |
| Developer | 清单涉及的实现与测试文件、`docs/README.md` §6 要求联动的文档；清单项的 `implementedIn`、`test`、`status`（`todo` → `done`） |
| Verifier | 清单项的 `status`（`verified` / `gap`）、`evidence`、`note`，以及追加 `gap` 状态的漏项；临时脚本只写在仓库外的临时目录 |

## 3. 规范化 role/path 表

路径均为仓库相对路径前缀；`*` 表示仓库内任意路径。所有角色均可读，
但写入必须同时匹配角色和 `write=true` 的行。`Reviewer` 不在表内，入口必须
规范化为 `Verifier`。

| role | pathPrefix | read | write |
|---|---|---:|---:|
| Orchestrator | * | true | false |
| Discovery | * | true | false |
| Discovery | spec/ | true | true |
| DiscoveryReviewer | * | true | false |
| Designer | * | true | false |
| Designer | spec/ | true | true |
| Developer | * | true | false |
| Developer | .github/ | true | true |
| Developer | src/ | true | true |
| Developer | tests/ | true | true |
| Developer | docs/ | true | true |
| Developer | e2e/ | true | true |
| Developer | scripts/ | true | true |
| Developer | package.json | true | true |
| Verifier | * | true | false |
| Verifier | spec/ | true | true |

The normalized role/path table remains a coarse authorization layer. The existing agent-framework adapter applies a shared operation gate during both handshake and execution: Verifier/Reviewer can read/search/list and run commands on readable repository paths; `patch_file` is narrowed to an existing regular, non-symlink `spec/<task>.checklist.json` file; `create_file` is denied. `run_command` uses readable-path permission independently of file-write permission. Normalization, operation/mode checks, and patch-target validation occur before mapping resolution/tool invocation. These adapter checks apply only to its registered tool map; they do not bind other host SDK tools or create a general path sandbox. Opaque patch fields and command arguments remain role guidance, not runtime field restrictions, read-only guarantees, or command sandboxing.

## 3. 须用户明确提出的操作

- 修改 `docs/rules/`；仅当用户请求明确要求改变玩法，且批准的规格列出拟修改的规则条款时，Developer 才可修改所列条款及必要同步。
- `git commit`、`push`、`reset`、`checkout`、`clean`、`stash` 等改变历史或丢弃改动的命令。
- 修改全局或用户设置、权限与审批配置。
- 依赖清单未变且没有缺包失败时安装依赖。
- 删除非本任务创建的文件。
