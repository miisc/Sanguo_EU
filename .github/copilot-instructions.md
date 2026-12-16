# 工作规则

## 项目指引

- 命令：`npm run typecheck`、`npm test`、`npm run test:e2e`。
- 文档分四层：`docs/rules/`（规则）、`docs/content/`（内容）、`docs/design/`（设计）、`docs/implementation/`（实现）；分层与权威顺序见 `docs/README.md`，冲突时以 `docs/rules/` 为准。
- 产品形态与当前阶段形态见 `docs/design/01_vision.md`；系统规则规格在 `docs/rules/`。动手前先读相关文档。
- 每类文档的用途、必须包含、禁止包含与完成判定见 `docs/README.md` §2；动笔前 MUST 先确认目标文件该写什么，写完 MUST 按 §2 的完成判定自检。
- 改一处必须同步哪些文件，见 `docs/README.md` §6；MUST 按该表同步，MUST NOT 只改一处。
- 需要推断玩法时，依据 `docs/design/01_vision.md` 中列出的参照游戏给出有依据的默认方案，不要把可推断的内容都变成问题抛给用户。
- 指定参照游戏、史实或常理能支持的默认结论标为 `[状态: 推断]` 并写明依据；只有用户明确确认才标 `已确认`。没有可靠依据或存在无法裁定的关键分歧时标 `待确认`，阻断当前任务时再提问，MUST NOT 自创新规则或数值。
- 动作卡的数值只引用 `docs/rules/` 与 `docs/content/` 的权威出处，不复制数字或公式。运行代码不得手写玩法数值副本；从权威文档读取或生成带类型数据，缺失或冲突时显式报错。
- 动作前置条件与结果绑定实体状态维度；字段与派生映射见 `docs/implementation/03_data_contract.md` §2.10，不引入状态机框架。提交不合法被拒绝时规范游戏状态不变；合法执行但结果失败时只应用规则规定的后果，结果满足合法状态与不变量。

## 实现约定

- 项目是基于 Vite、React 18 和 TypeScript 的桌面浏览器 web demo；MUST 保持现有架构，不引入或迁移到其他框架。
- UI 入口在 `src/`，当前主界面为 `src/Liubiao196.tsx`；模拟与游戏状态逻辑位于 `src/simulation/`。MUST 将纯模拟逻辑与 UI 保持分离，并遵循现有模块边界。
- 单元与 UI 测试位于 `tests/`，端到端测试位于 `e2e/`。MUST 在适当的现有测试位置覆盖变更行为。
- `spec/` 中经 Orchestrator 批准的规格与完成清单是该任务的范围和完成依据；`docs/rules/` 仍是游戏规则权威。二者冲突时 MUST 停止并交回 Designer，不得改写规则或规格来掩盖冲突。

## 验证：少而准

- 测试只为证明清单项成立，MUST NOT 为凑覆盖而加测试。每个清单项一般对应一个具名测试；同一行为不在单元、UI、E2E 三层重复测试。
- 开发中只跑定向测试：`TEST_FILTER=<测试名关键字>` 让 `tests/run-tests.ts` 只运行名称匹配的测试。
- 收尾各门禁最多运行一次：改动 TypeScript 时运行类型检查；全量单元/UI 测试运行一次；`npm run build` 与 `npm run test:e2e` 只在改动了 UI 流程、存档或构建配置时运行。
- npm 的 `pretest`、`pretypecheck`、`prebuild`、`pretest:e2e` 会运行数据生成器并改写 `src/simulation/generated/**`。Verifier 只用直接入口：`npx tsx tests/run-tests.ts`、`npx tsc --noEmit`、`npx vite build`、`npx playwright test`。
- 没运行的不能说通过。失败的测试与本任务改动无关时，记录为既有问题，不阻塞完成，也不借机修复。
- 当前没有 lint 脚本；MUST NOT 假定或新增未配置的工具。

## 多 Agent 工作流

目标：agent 只凭用户的简短描述或明确引用的已批准产品任务，就能自主完成任务，并且在需求仍有未实现部分时不会自认为完成。直接任务（direct-task route）仍使用结构化完成清单；产品任务另受已批准使命、持久工作状态、有限预算和独立产品门禁约束。手段是**结构化完成清单**、**独立找漏**和**缺口驱动的修正循环**。

| 角色 | 职责 | 可写 |
|---|---|---|
| Orchestrator | 理解目标、调用角色、审批规格与清单、按清单状态决定继续或完成 | 不改仓库 |
| Discovery | 可选地定义 WHAT/WHY 并取得绑定当前修订版的用户明确批准；不实现功能 | 仅 `spec/<product>.product.md` |
| DiscoveryReviewer | Discovery 专用、独立执行的 WHAT/WHY 来源审阅与问题分流；不是 Reviewer/Verifier | 不写仓库，仅返回意见 |
| Designer | 把描述拆成任务规格与完成清单；产品任务另规划并在工作边界保存 `spec/<product>.state.json` | 仅 `spec/`；产品状态仅由 Designer 持久化 |
| Developer | 按清单实现，并填写每项的实现位置与测试 | 清单涉及的实现、测试与 `docs/README.md` §6 联动文档；清单的实现字段 |
| Verifier | 独立找漏并逐项核实；按 `layer` 可分逻辑与 UI 两个实例并行 | 只写清单的核查字段 |

1. **拆解**：用户只说明期望结果。Orchestrator 读需求与相关文档，确定任务；只有无法从需求或文档推断、且会改变关键结果的决定才提问。
   - **可选产品发现**：用户可先显式调用 Discovery，或在请求/对话中引用 Discovery 产品规格。仅当请求明确引用或对话已建立该请求有待完成的 Discovery 输出时，Orchestrator 才读取并校验该修订版的明确用户批准证据与阻断项；不通过则停止，不能绕回直接路径。没有引用或待处理输出时保持原有直接流程，不扫描无关产品规格。有效交接时将原始请求和产品路径/修订版一并交给 Designer，既有任务规格与清单审批仍独立执行。
   - **Discovery 前置独立审阅**：Discovery 在对外实质提问、呈现完整草案、请求当前修订批准这三个入口前，必须取得绑定实际完整内容/问题/决定/相关来源的 DiscoveryReviewer 独立结论。先查原始需求漏项与错误前提，再查矛盾、来源、推断、必要边界、流程与可观察验收；游戏机制与精确参数分别核对，算术可复算不等于输入有事实依据。可查/可有据推断的事项内部解决并保留来源，内部纠错与争议保留处置后独立复审。仅 §1.2 当前阻断、证据不可裁定关键取舍、用户保留事项及必要授权/批准进入用户渠道，分组稳定 ID 并说明影响、证据、选项、推荐或不能推荐原因。非阻断未知明确延期/排除，不隐去必要阻断。
   - 审阅输出为 `ready-for-user-review` / `internal-revision` / `user-decision` / `incomplete`，不是产品 Approved、任务 verified 或使命 SUCCESS。修订/实质内容/问题/决定/相关来源变化使旧结论失效；用户局部回答产生新完整 Draft 与复审，不批准未见稿。Discovery 忠实记录在同一产品文件，审阅者不写文件。仅最小真实故障通知免除无法运行的前置审阅；失败、拒绝、无进展或有限预算耗尽保留未完成范围与下次证据，禁止原样重试/绕路或把修订责任伪装成用户选择。
   - Discovery 仅声明 `agent` 加 `agents: ['DiscoveryReviewer']`，不得以通用角色代替。配置存在、adapter/mock/契约测试通过或执行 ID 自报不等于宿主已加载或独立审阅。必须有实际受支持的 Discovery→DiscoveryReviewer 独立执行、原始请求/完整稿/来源及返回、子实例实际工具清单证据；缺注册时明确“未完成独立审阅”，等待受支持的新宿主会话注册和真实有界来源冒烟，不探测无效角色、不改设置/强制 reload。不走 Discovery 的 direct-task route 和四角色核心链不增加审阅/产品扫描门禁。
2. **清单**：Designer 写规格（`Draft`）和完成清单，格式见 `spec/README.md`。每项必须有规则或设计出处、可判定的 `then`。Orchestrator 核对清单是否覆盖需求与相关规则的每个要点，批准后由 Designer 标为 `Approved`。已批准且未变化的清单可直接复用；清单范围变化须重新批准。
3. **实现**：Developer 按依赖顺序实现，每项填写 `implementedIn`、`test`，状态改为 `done`。不得自行增删清单项；发现规格缺漏或与规则冲突时交回 Orchestrator。产品任务必须绑定用户明确引用且当前 `Approved` 的产品规格修订版；Orchestrator 决定使命与范围，Designer 在开发前记录使命对齐的里程碑、可执行工作、依赖，以及具体架构、接口、集成与测试设计。Designer 是唯一可持久化 `spec/<product>.state.json` 的角色；Orchestrator 不写仓库，Developer 与 Verifier 向 Designer 交还进展、真实命令结果及独立核查结论，由 Designer 在工作边界保存。
4. **核查**：Verifier 从原始需求和规则出发，先找清单没覆盖的要求，再逐项核实 `done` 项。结果为 `verified`（附 `evidence`）或 `gap`（附 `note`）。发现的漏项以 `gap` 状态追加为新项，`source` 写明出处，由 Orchestrator 确认属于需求范围。
5. **循环**：存在 `gap` 时交 Developer 修正，Verifier 只复核相关项。直接任务在全部 `verified` 且清单校验通过时完成。产品任务还必须由产品门禁检查当前批准修订、实际实现与实质清单指纹、每项已批准产品验收 ID 的新鲜证据、每项计划必需检查的新鲜通过证据、适用的 workflow/integration/persistence/edge-case 实际进程证据、无未解决阻断缺陷及 Verifier 独立产品证明；清单完成或通过测试本身不能产生 `SUCCESS`。同一项连续两次修正仍为 `gap` 时停止。根本阻断需要设计重审才记 `BLOCKED`；遇到宿主会话、时间或资源限制时，Designer 可在进程检查预算耗尽前以明确原因 checkpoint 为 `PAUSED`；调用资源预算耗尽也记 `PAUSED`，并在后续调用明确滚动新预算。CLI 资源单位按实际 `run-check` 进程尝试计数，不声称测量宿主模型 token、agent 调用或其他宿主资源。不得原样重试失败尝试。Designer 记录适用性；每个排除类别必须写原因。门禁只核对结构、新鲜度和执行结果，不替代 Verifier 的语义判断，也不执行或调度 agent。

产品使命按 **Plan → Design → Develop → Test → Verify → Improve → Repeat** 闭环；这是现有四角色之间的明确交接，不是自动调度器或后台循环。

产品任务使用 `scripts/product-workflow.ts` 在工作边界 checkpoint/resume；命令、状态格式、审批绑定与限制见 `spec/README.md` 及 `docs/implementation/01_architecture.md` §1.4。保存采用原子写入和冲突检测；宿主在下一个边界前超时或崩溃时，不能保证最终 checkpoint。

每次产品任务调用开始前，Orchestrator MUST 设定并向 Designer 说明有限的角色循环预算（最多多少轮 Designer→Developer→Verifier→Orchestrator 交接）；达到预算或临近宿主会话、时间、资源限制时，Designer MUST 先持久化相应 `PAUSED` 原因并结束本次调用。该角色循环预算是宿主流程指引，不由 CLI 进程检查计数代替或声称测量。

### 核查方法

- **逻辑项**（`logic`、`save`）：读实现，确认测试断言真正覆盖 `then`（包括拒绝时状态不变），再运行定向测试。只看测试通过不够。
- **UI 项**（`ui`）：确认存在从完整应用渲染、经玩家可见入口操作的组件测试并运行它；绕过入口直接渲染子组件或调用处理函数的测试不算覆盖。每个任务最多做一次浏览器冒烟，只针对本次新增的主要入口。
- **文档项**（`doc`）：直接阅读并核对内容。
- 证据直接写进 Verifier 的返回内容和清单 `evidence` 字段：命令、退出码、关键输出。不依赖其他 agent 写在会话目录里的文件。

### 权限

权限只约束会造成损害的写操作，具体见 `.github/authorization-scope.md`。读取、搜索、运行测试和只读 Git 无需声明。agent 不绑定特定模型，正常调用沿用宿主模型选择；按功能使用宿主提供的文件编辑能力，不按工具名称判断能否写入。Designer、Developer 与 Verifier 在实质工作前 MUST 检查实际暴露的工具清单；需要改已有文件时，只有具备编辑能力才算可写，create-only 不够。缺失时报告 `TOOL_CAPABILITY_MISSING`、角色、目标路径、实际工具清单及可观察到的请求/实际模型，不得用无效工具名试调用。权限、内容或审批拒绝不是能力缺失，不得重试或用 shell 绕过。

现有 agent-framework adapter 在 capability handshake 与请求执行共用 operation-level gate：Verifier/Reviewer 对可读路径提供 `read_file`、`search_text`、`list_files`、`run_command`；只有目标是仓库内已存在的普通文件 `spec/<task>.checklist.json` 时才额外提供 `patch_file`，并始终拒绝 `create_file`。该 gate 将 `Reviewer` 规范化为 `Verifier`，校验操作与 mode、规范化路径，并在映射解析和工具调用前检查 patch 目标；它只约束经过注册工具映射的请求，不会自动绑定宿主 SDK 的其他工具，也不是通用路径沙箱。Verifier 的 patch 内容与命令参数对 adapter 是不透明的：清单字段范围和只运行测试/只读诊断属于角色指引，不能据此声称字段级隔离、命令只读或命令沙箱。`run_command` 的可用性独立于文件写权限，但不保证不透明命令参数安全。

<!-- workflow-contract:v1
{
  "kind": "root",
  "roles": ["Orchestrator", "Discovery", "DiscoveryReviewer", "Designer", "Developer", "Verifier"],
  "coreChain": ["Orchestrator", "Designer", "Developer", "Verifier", "Orchestrator"],
  "rulesAuthority": "docs/rules/",
  "checklist": "spec/<task>.checklist.json",
  "completion": "all-checklist-items-verified",
  "productGate": "fresh-approved-product-evidence-and-verifier-attestation",
  "productStateOwner": "Designer",
  "discoveryReview": {
    "caller": "Discovery",
    "target": "DiscoveryReviewer",
    "entries": ["questions", "full-draft", "approval-request"],
    "reviewerOperations": ["read_file", "search_text", "list_files"],
    "hostEvidenceRequired": true,
    "directTaskGate": false
  },
  "writeCapabilityFallback": {
    "preflight": "actual-host-editor-before-substantive-work",
    "requiredCapability": "edit-existing-intended-files",
    "missingCode": "TOOL_CAPABILITY_MISSING",
    "report": ["role", "intendedPaths", "actualToolInventory", "requestedModelWhenObservable", "actualModelWhenObservable"],
    "retry": {
      "trigger": "TOOL_CAPABILITY_MISSING",
      "count": 1,
      "freshInstance": true,
      "sameRole": true,
      "models": { "Designer": "gpt-6-luna", "Developer": "gpt-6-luna", "Verifier": "gpt-6.1-sol" },
      "stopIf": ["retry-editor-still-missing", "model-explicitly-unsupported"]
    },
    "normalModelSelection": "host-selected",
    "denialsRetry": false,
    "shellWorkaround": false,
    "discoveryAutoReroute": false,
    "overrideEvidence": "parent-session-requested-versus-firstDispatched",
    "repositoryTestsProveHostDispatch": false
  }
}
-->

## 规格文档写作规则

- **规则规格与实现任务分开写。** `docs/rules/` 下的规格只描述游戏规则，不写函数名、代码文件路径或测试位置；引用其他文档时必须写文档路径。实现细节写在单独的任务说明里。
- **规则用 MUST / MUST NOT 表述**，避免“推荐”“可以”“逐步完善”这类软措辞。
- **“不包含”只列交给其他规格处理的主题。** 本规格自己定下的限制要写成正面规则（例如“速度档位只有三档”），不要放进排除清单。
- **改写或拆分文档后，逐条确认每一项属于哪一层**：规则、排除范围，还是本次任务。不要把任务里的“这次不做”带进规则文档。
- **每份文档写完后必须通读校验一次**，修正以下问题后再交给用户：
  - 文档内部自相矛盾；
  - 与 `docs/` 下其他文档冲突（发现冲突时，同步修改相关文档或明确说明）；
  - 与现有代码行为不符；
  - 验收条件有歧义或在某些情况下不成立。
- 汇报时列出校验发现并修正的问题。

## 文档改动流程

1. **定位**：按 `docs/README.md` §2.5 的五条问法判断内容归属，第一个"是"就是它该去的层；第 4 问成立时论证不进 `docs/`，第 5 问成立时内容属于代码、测试或 `tasks/`。
2. **对边界**：读目标文件头部的"层级 / 用途 / 读者 / 上游"行，确认新增内容不越界；越界时 MUST 写到相邻层并互加引用，MUST NOT 塞进现有文件。
3. **写**：遵守该层的书写约定（规则层 MUST / MUST NOT、内容层只给数值、设计层只写目标形态不做论证、实现层不重新定义规则）。
4. **同步**：按 `docs/README.md` §6 的变更联动表一次改完所有受影响文件。
5. **自检**：按 §2 该层的"完成判定"逐条核对，再按 §4 通读一次；不满足即视为未完成。
6. **不新建**：需要新文件时 MUST 先满足 §7 的四条准入条件，并同步更新 §3 索引与文件头部定位行。
