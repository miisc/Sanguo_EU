# 系统架构

**层级** `implementation/` ｜ **用途** 定义分层、数据流、命令、存档与 Reducer 合约，并标注实现状态 ｜ **读者** 实现者 ｜ **上游** 全部 `rules/` 与 `content/`

## 0. 文档定位

本文以当前代码为准，记录模块边界、状态流转、存档、事件分发与 Reducer 合约。行为判定以 `docs/rules/` 为准，本文不重新定义规则；代码与规则、内容的差异记录在 §6。当前存档版本为 36（读档 4–36）；文中较低版本均为对应切片实施时点的历史口径，不覆盖本句当前口径。

运行链路为 `src/Liubiao196.tsx` 与 `src/simulation/liubiao196.ts`。`gameState.ts` 与 Phase 0 模拟属于历史原型，不在运行链路中。

## 1. 系统架构

Agent capability requests use a separate boundary: one shared operation/path
authorization helper is used during both capability handshake and request
execution, before mapping resolution and registered-tool invocation. Startup
filters Markdown-loaded mapping rows against registered tools and the
canonical role/path rows; until ready, requests fail closed with
`model tool mapping failed`. `Reviewer` is normalized to `Verifier`. For
Verifier/Reviewer, readable paths allow repository read/search/list operations
and `run_command` independent of file-write permission; `patch_file` additionally
requires an existing regular, non-symlink `spec/<task>.checklist.json` target,
while `create_file` is denied. The shared gate rechecks patch eligibility at
dispatch. This adapter policy governs only its registered tool map: it does not
bind other host SDK tools or provide a general runtime sandbox, and opaque
patch/command payload semantics remain role guidance. Mapping configuration is
not part of game state.

DiscoveryReviewer is a distinct canonical Discovery-only WHAT/WHY reviewer, not
the `Reviewer` alias. `authorization.ts` permits only read/search/list operations
for it, rejecting writes, opaque commands, delegation and unknown operations
before mapping resolution. Discovery's frontmatter declares `agent` and
`agents: ['DiscoveryReviewer']`. The shared operation/target gate in
`authorization.ts`, `capabilityHandshake.ts` and `modelToolMapping.ts` permits
`delegate_agent` only for caller Discovery, read mode and that explicit target.
The ready context binds target, normalized path, caller/model, mapping snapshot
and exact registered function inventory; dispatch wraps `{ targetRole, packet }`.
Missing or changed registrations fail closed. No registration is created by the
adapter itself; the actual host must expose a supported independent dispatch.
Verifier/Reviewer command and eligible-checklist patch privileges are unchanged.

`src/agentFramework/discoveryReview.ts` is a pure data-binding helper, not a
scheduler, host identity authenticator or outward-message interceptor. Its
packet carries original request, complete revision document, provenance-owned
decisions, questions, source content/digests, author reference and finite budget.
Returned findings carry location/source/impact/suggestion/owner/disposition.
Bindings hash substantive content and relevant sources plus execution references;
synthetic IDs cannot certify independence. `createReviewPacket` copies the entire
loaded candidate snapshot `{path, content, sha256}`; `assertPacketMatchesSnapshot`
compares exact complete bytes/path/digest. Packet shape alone can accept a
headered summary and cannot prove complete current input or source reading.
Closed canonical `discovery-review:v2` events preserve the full original return,
trace/digest/binding and all finding/progress prose as quoted data. Linked
disposition/progress and approval-receipt events append without overwriting the
original or adopting requirements/decisions. `readReviewHistory` recovers all
events; `isReviewCurrent` compares the selected return to a separately retained
expected actual-return reference, not just a self-consistent document. This
structural check cannot authenticate traces, dispositions, approval or execution.
Old events remain historical across new Drafts without blocking their binding.
Only the unique exact preamble Status Draft/Approved value is normalized for
review; body controls/prose and arbitrary legacy approval headings remain
substantive. Malformed/unknown nested fields, duplicate IDs/ambiguous controls,
bad links/digests and legacy lossy envelopes fail closed. Delimiter text is
escaped, not dropped. Full return/status/receipt writes precede the unchanged
exact whole-file product-approval hash; later metadata can preserve review but
still stale that hash. The lifecycle and legacy boundaries are specified in
`spec/README.md` §Independent Discovery review. No game state,
productWorkflow approval/gate behavior, save schema or dependency changes result.
Discovery's three presentation gates and source/correction/budget protocol are
role instructions, not interception of arbitrary host SDK messages/tools.

`tests/model-tool-mapping.test.ts` has DR-AUTH tests C-04..C-11 for canonicalization,
allowed reads, denied writes/commands/targets, registered dispatch and stale
registration. `tests/agent-contract.test.ts` has DR-CONTRACT declaration/mutation,
direct-route and unchanged-core tests. `tests/discovery-review.test.ts` has
DR-EDGE C-42..C-47/C-72 structural freshness, anti-smuggling, full-snapshot and
genuine Draft-to-explicit-approval fixture tests; DR-PERSIST C-53/C-68/C-73 perform
real post-return and subsequent disposition/reload roundtrips in a single
temporary product file outside the repository, preserving every returned field
and rejecting changed body/decisions/questions/sources. These do not prove
source judgment or real agent dispatch. Current implementation session has no
DiscoveryReviewer in the parent agent catalog and no dynamic registration tool:
runtime activation/behavior remain uncompleted pending a supported fresh host
session registering the role, actual Discovery→DiscoveryReviewer dispatch and
a bounded independent source-based smoke with authentic traces. No host sandbox
or product SUCCESS is claimed.

### 1.3 Capability acceptance matrix

| AC | scenario | named test | assertion |
|---|---|---|---|
| authorization precedes mapping | unauthorized path | MTM-12 authorization-before-mapping | `AUTHORIZATION_DENIED`, zero mapping/tool calls |
| canonical roles and paths | Reviewer and role matrix | MTM-03 / MTM-04 | Reviewer becomes Verifier; read/write rows match |
| no path escape | absolute or parent path | MTM-05 normalized path rejection and unchanged state | rejection and unchanged snapshot |
| exact mapping | seven logical operations, including restricted delegation | MTM-06 logical-to-actual mapping | exact actual tools; role/target gate still applies |
| fail closed | missing/unavailable model tool | MTM-07 / MTM-08 | no default, fallback, or tool call |
| structured failure | mapping failure | MTM-09 mapping error schema | fixed message and configured mappings |
| startup gate and Verifier operation sets | complete/incomplete capability set; checklist and readable paths | MTM-10 / MTM-11 | Verifier/Reviewer get exactly five operations for an eligible checklist and four for another readable path; create is excluded |
| operation/mode rejection | spoofed mode, disallowed operation, unsafe path | MTM-20 Verifier operation gate rejects spoofed and unsafe requests before resolution | rejection leaves request/target unchanged with no resolver or tool call |
| existing checklist patch target | existing regular file, missing path, directory, symlink | MTM-21 Verifier patch gate accepts only existing regular checklist files | only eligible existing regular checklist targets reach the registered patch tool |
| run command without write grant | readable source path not writable by Verifier | MTM-22 Verifier run_command uses readable path without write grant | handshake includes run_command and dispatches execute independently of write permission |
| configuration separation | mapping configuration and game state | MTM-13 implementation documentation sync | mapping is loaded separately and is not stored in saves |

### 1.4 Approved product workflow state

The optional product-mission workflow keeps durable operational state in `spec/<product>.state.json`; this is not game state, a game save, or an agent runtime. Only Designer persists it. The Orchestrator retains mission decisions and does not write repository files; Developer returns implementation/check results; Verifier independently returns semantic findings and attestation, which Designer records. The path rule is documented authorization, not a runtime sandbox.

`src/agentFramework/productWorkflow.ts` validates the typed schema and computes gate decisions; `scripts/product-workflow.ts` provides explicit init, resume, checkpoint mutations, actual-process evidence collection, and gate commands. It never schedules or invokes role agents.

| State group | Persisted fields and purpose |
|---|---|
| Approved binding | repository-relative product/checklist paths, current revision, approval content hash, and exact mission; current product approval is re-read on resume and gate |
| Plan/progress | mission, ordered milestone IDs/outcomes/actionable work/dependencies, architecture/interface/integration/test decisions, required check IDs/categories, implementation paths, per-milestone and per-action status/note, pending/passed/failed check progress, and next step |
| Evidence and defects | actual process command/arguments/exit/output/fingerprint, acceptance IDs and Verifier evidence, per-category applicability plus reason, blocking/resolved defects, and independent Verifier attestation |
| Budget/history | invocation number, invocation budget and consumed units, distinct lifetime invocation/attempt/failure totals and per-checklist-item corrections |
| Outcome | `RUNNING`, `PAUSED`, `BLOCKED`, or gate-derived `SUCCESS`; `PAUSED` records explicit session/time/resource reason or exhausted process-check budget, while `BLOCKED` requires a fundamental issue needing design reassessment |

The stable SHA-256 evidence fingerprint includes the bound current product document, task checklist semantics (`task`, request, source, acceptance behavior, dependencies), approved plan, `src/`, `tests/`, `e2e/`, `scripts/`, role/document files, `package.json`, lockfile, and build/test configuration. It excludes operational state, status/progress, implementation/test bookkeeping, and evidence bookkeeping to avoid self-invalidation. Product acceptance IDs are read only from an explicit acceptance-ID/manifest section, or from the named acceptance table rows supported for legacy Discovery documents; prose-wide extraction is not claimed. A document without machine-readable IDs cannot pass the product gate. Legacy product approvals without an immutable hash require an explicit user-confirmed migration hash; existing approval text is never converted into a guessed historical hash.

Checkpoints write a temporary file, flush it, rename atomically, and flush the parent directory where supported. A lock and expected-file hash reject concurrent/stale writers; malformed JSON/schema, stale product approval, invalid evidence, unavailable files, and conflicts report explicit failures rather than silently falling back. State destinations are canonical repository-relative `spec/<product>.state.json` paths bound to the product. Mutating CLI commands require explicit self-declared `--role Designer`; this policy is not an authenticated runtime sandbox. Each actual `run-check` executes the supplied executable and argument vector without a shell, has a bounded 120-second timeout, and persists its observed process exit/output; failure exits nonzero, and the final budgeted process attempt checkpoints `PAUSED` immediately. It does not prove semantic correctness. The gate separately requires current approved revision, complete task checklist, milestones and actionable work, fresh Verifier evidence for each approved acceptance ID, a fresh passing result for every planned required check ID (with at least one planned check for each applicable category), no unresolved blocking defects, and current independent Verifier attestation. Attestation freshness also binds substantive plan, applicability, defect, and acceptance-evidence inputs. Test success or checklist completion alone cannot yield `SUCCESS`.

The task correction allowance remains two unsuccessful corrections per checklist item. A failed approach cannot be retried while the implementation and evidence-relevant fingerprint remain unchanged. Checks are admitted only from a `RUNNING` state still bound to the current approved product; blocked or stale/unapproved work is rejected before spawning a process. Resolving a recorded fundamental blocker can continue in the same active invocation; session/time/resource pauses and exhausted process budget require a later explicit resume with a new budget while retaining consumed counters and lifetime history. Orchestrator supplies a finite role-cycle budget that is separate from the CLI process budget. Checkpointing occurs at workflow boundaries; a host crash or timeout before the next checkpoint can lose uncheckpointed work.

The CLI invocation budget counts actual `run-check` process attempts only; it does not measure host model tokens, role invocations, or resources unavailable to the helper.

### 1.1 分层

```mermaid
flowchart TB
    UI[React 表现层<br/>Liubiao196.tsx] --> APP[应用层<br/>输入适配 / 时间控制 / 存档槽]
    APP --> RED[模拟核心<br/>命令校验与状态转移]
    RED --> STATE[规范游戏状态<br/>日期 / 城市 / 势力 / 人物 / 军队]
    RED --> DOMAIN[规范状态通知与日志]
    APP --> STORE[持久化适配器<br/>浏览器 localStorage]
    STORE --> APP
    CONTENT[场景内容<br/>初始城市 / 势力 / 人物 / 道路] --> RED
```

各层职责如下：

| 层 | 职责 | 禁止事项 |
|---|---|---|
| 表现层 | 展示快照、收集输入、管理地图缩放、面板选择等纯 UI 状态 | 不直接修改城市、资源、人物或军队数据；不自行实现模拟规则 |
| 应用层 | 将 UI 输入转成命令；驱动日推进；协调载入与保存 | 不复制领域规则；不在渲染帧中产生模拟副作用 |
| 模拟核心 | 校验命令、按固定顺序结算，返回新规范状态（含通知与日志） | 不依赖 React、DOM、localStorage、系统时钟或浏览器随机源 |
| 内容层 | 提供场景初始数据和静态地图关系，并在进入模拟前校验引用 | 不把运行中的可变状态藏在模块级共享对象中 |
| 持久化适配层 | 对存档编码、解码、版本检查及槽位读写 | 不承担状态规则或静默修复非法存档 |

本场景为前端单机应用，无服务端、账号或多人同步层。React 组件直接持有 `Liubiao196State`，用 `applyLiubiao196Command` 转换状态，并通过 `localStorage` 实现三个存档槽。分层不要求一次性拆成更多目录或服务；新增抽象应由真实复用需求驱动。

### 1.2 规范状态与非规范状态

**规范游戏状态**是模拟结果的唯一事实来源。`Liubiao196State` 的完整字段见 §3.1。

以下属于 UI 会话状态，不进入模拟核心：选中的城市/势力、详情面板模式、常驻指令模式、内政/军事动作、待确认目标、当前操作对话框、地图缩放和平移、征兵令与编组草稿、时间运行/倍速，以及界面临时提示。`Liubiao196.tsx` 的 `commandMode` 驱动与地图并列的操作区，`ActionDialog` 复用表单并通过 `docked` 区分操作区和 Portal 快捷弹窗。未确认草稿不提交命令；取消指令与成功读档清理草稿；军事动作切换清理目标并返回当前城编组；势力印章退出指令并显示势力检查器。人物指令复用当前人物所在城的人物与家庭信息，不新增独立人物页。影响模拟规则或需要确认后才能继续的状态 MUST 放入规范状态并通过命令修改，MUST NOT 只留在 React state。

数量输入在 `Liubiao196.tsx` 的完整应用表单内保持受控：`recruitmentForSelectedCity`、全境 `musterAllocations`、按城市标识归属的 `campaignQuantities` / `transferQuantities` 分别派生当前有效数量。`QuantityRange` 承载军事数量与马军占比，人数/携粮用整数步进，占比保留原 `step=5`。出征/调兵表单打开时只归一对应动作的会话值，合法选择不重置，越界截取写回会话，防止后续范围变化恢复旧超额值；返回编组使用同一有效值。显示、合计、预览及提交消费这些值，禁用的零值与固定合法携粮不依赖 `FormData`。取消/成功读档沿用 `closeCommands` 清理当前草稿；`campaignPreset` 的既有人选与逐兵种截取政策不变，不引入全局快照失效监听或自动返回编组。以上均不进入存档，无新增字段、版本或迁移。

## 2. 数据流

### 2.1 玩家命令

```mermaid
sequenceDiagram
    actor P as 玩家
    participant UI as React UI
    participant APP as 应用层
    participant SIM as 模拟 Reducer
    participant BUS as EventBus
    participant SAVE as 存档适配器
    P->>UI: 输入操作
    UI->>APP: 提交命令
    APP->>SIM: reduce(当前状态, 命令)
    SIM-->>APP: 新状态 + 领域事件
    APP->>APP: 原子提交新状态
    APP-->>BUS: 发布已提交事件
    BUS-->>UI: 刷新提示/通知
    UI-->>P: 展示新状态与结果
    APP->>SAVE: 玩家请求保存时写入状态快照
```

应用层先计算转换结果，前置校验拒绝时显示错误且不提交新状态；合法执行的结果（含规则定义的执行失败）整体原子提交，不能把登用失败、外交被拒或战败当成命令结构错误。UI 只发送公开命令，不先行乐观地改写规范状态。图中 EventBus 与领域事件一环的现状见 §4.3。

城市行动通过 `getLiubiao196CityActionPersons` 共享驻地、势力、年龄、存活、健康和在途筛选（`rules/03_economy.md` §1.1）；在途包含人物调动与出征主副将。征募、太守任命、出征及调兵在命令边界再次校验；`move-garrison` 的 `officerId` 只用于发起时校验，不写入在途实体。各存档版本迁移细节见 `implementation/03_data_contract.md` §5–§6；当前为 v36（读档 4–36），29→30 固定玩家势力并引入持久化失败终局，30→31 注入战斗状态，31→32 补齐世界与终局状态，32→33 补齐势力成长数值、设施与人物成长字段，33→34 按推断目录为缺字段或 null 的人物/城市补入个性、特技与特产归属，34→35 注入疲劳、季节快照、NPC 撤围评估基线及关键节点状态，35→36 将单一待决围城处置迁移为按 siege/round 独立的选择集合。玩家个人身份动作不再作为应用入口，NPC 模拟与势力治理仍保持既有架构边界。

出征携粮范围的派生边界位于 `Liubiao196.tsx` 的 `campaignNonFoodTargetReason` / `campaignFoodRequirements`：先按当前情报、邻接、归属及只读 `getLiubiao196CampaignDiplomacyBlockReason` 构造候选，再聚合模拟 `getLiubiao196CampaignFoodRequirement`，不复制粮耗公式、不试执行命令，也不以库存或手选携粮提前筛候选。最小需求与势力库存形成合法区间，最大候选需求仅用于初值；无区间时有限零值只是禁用占位并显示原因，会话携粮以 `null` 区分未形成合法选择，首次得到合法区间再初始化，不把占位零值当作手选。兵力、出发城、日期与规范状态改变时重新派生。只读外交接口与命令使用相同既有条约、停战及附庸判据，命令原错误契约与结算不变；求和/结盟阻止玩家出征的 D2 既有分叉仍隔离保留，见 `implementation/02_rule_map.md` 的 `R-DIP-003`。调兵继续使用 `getLiubiao196FriendlyRoute` 与 `getLiubiao196TransferFoodRequirement` 筛选目标并自动携带路线最低粮草，命令仍独立校验全部输入。

旧 `playerPersonId` 兼容字段通常保留为当前 NPC 君主引用；若旧档映射的玩家势力没有存活君主，则可回退保留旧人物 ID。该字段不参与玩家控制权判定。玩家个人移动、拜访、登用、赠礼、仕官、下野、起兵和自立入口均已拒绝或移除；玩家势力治理与 NPC 俘虏处置仍由固定 `playerFactionId` 授权。遗留 `personActionCooldowns` 仅用于存档兼容，不再开放上述玩家个人动作。

野望运行状态保留 NPC 君主内部野望及历史记录；每日按规则判定、发放既有奖励并接续生成。NPC 野望不作为玩家条件、UI 目标或玩家通知。旧 `ambition` 字段保留为 schema 兼容占位，不参与玩家状态判定。

### 2.2 时间推进

- 时间控制器属于应用层，只决定何时发出 `advance-day`，不决定游戏规则。
- 暂停时不提交推进命令；1×/3× 改变命令发出频率，不改变单次日结算结果。
- 实际运行状态由手动运行意愿、本方阻断通知、指令模式和操作对话框共同决定，不覆盖手动运行意愿或倍速。常驻指令从选城、编组到目标确认均暂停，退出后恢复原状态；城市快捷弹窗编组转入地图选点时关闭弹窗并恢复原运行意愿。外交提议成功后退出操作，由事件通知接续暂停。
- 每个 `advance-day` 的权威结算顺序见 `rules/01_time.md` §4–§5；野望判定见 `rules/09_ambition.md` §3。秋收、月初健康/生育、1 月 1 日教育成长与君主野望第 12 步已接入；情报在规范状态转换后更新，见 `implementation/03_data_contract.md` §2.9–§2.10；本文不另列结算步骤。
- UI 重绘、浏览器帧率和真实时间不得改变模拟结果。固定种子、初始状态和相同命令序列必须产生相同终态。
- 若一次日结算触发需暂停的通知，应用层在提交结果后暂停时间控制器；暂停信号不能依靠 UI 监听时再补做一次模拟结算。

`Liubiao196.tsx` 用定时器定期提交 `advance-day`；模拟核心在 `applyLiubiao196Command` 内推进日期和 RNG。实时控制维持“调度器发命令、模拟器结算”的边界。

R2 日步在日期及在途计数更新后立即调用 `recoverCampaignFatigue`，同日月初 NPC 策略读取恢复后的士气；后续结算点不再恢复第二次。月度目标过滤同时检查在途 `campaigns` 和持续 `sieges`。待决围城通知内部的存档控件复用顶栏 `save` / `load`，因此模态遮罩不阻止保存和恢复同轮处置；读档不派发日推进或处置命令。城市无合格主将时疲劳信息显示不可出征原因，不构造虚假的士气预览。

### 2.3 加载与保存

保存流程：取得同一时点的规范状态快照 → 序列化 → 写入指定槽位 → 向 UI 报告成功或存储错误。加载流程：读取原始字符串 → 解析和校验版本、字段及实体引用 → 必要时执行显式版本迁移 → 替换当前状态 → 刷新派生视图。无效存档不得部分载入，也不得悄悄回退到初始状态。失败终局档仍可保存和载入，载入必须保留终局状态；任何模拟命令和时间推进均须在提交状态变更前拒绝，读取、保存和新开局不受该门禁影响。

v30 以 `playerFactionId` 固定玩家控制锚点并持久化 `gameOutcome`。29→30 迁移按旧 `playerPersonId` 指向的存活人物当前合法 `factionId` 确定映射；人物无效时拒绝整档。映射势力无城市时标记失败，有城市时不新增失败。失败终局档可保存和载入，载入后不推进且不能恢复该局；详情见 `implementation/03_data_contract.md` §6.11。

城市归属数、选中城市摘要等纯派生值由规范状态计算，不重复持久化。城市人口与情报报告人口加载校验接受非负整数（含 0），拒绝负数、小数和非有限值；失败整档拒绝且不替换当前状态。人口边界没有新增存档字段、版本或迁移；既有迁移链保留人口值并在迁移后执行完整校验。月初人口增长及事件效果不产生负人口，零人口征募命令在计算比例前拒绝，零人口城市的征募预览保持有限值。载入后继续执行相同命令序列，应与不中断运行得到相同状态。

## 3. Save 结构

### 3.1 存档格式

实现将整个 `Liubiao196State` 直接 JSON 序列化，`version` 为 `36`，存储在浏览器三个槽位中；读档接受版本 4–36，旧版本在反序列化时按既有链逐级升级到当前版本。**已批准墓碑规格的目标口径（待实现）：**`spec/extinct-faction-id-tombstones.md` 决定墓碑落地时 `version` 升至 `38`，顶层新增 `retiredFactionIds`，读档只接受 `38` 及以后，`4–37` 旧档整档拒绝、不迁移、不补历史（`37` 为未发布中间档，同样拒绝）；该变更由 `21.09`/`21.10` 实施，落地前当前实现仍为 `36` 与 `4–36`。此前 `19→20` 至 `28→29` 的字段迁移保持既有行为；29→30 依据旧 `playerPersonId` 指向的人物当前有效归属写入 `playerFactionId`，并按映射势力当前城市归属写入 `gameOutcome`；30→31 注入围城与在途出征战斗状态；31→32 补齐权威世界目录与世界关系；32→33 以默认势力数值、空设施/项目、空成长字段显式迁移，不推断历史研发、设施或经验；33→34 仅对缺字段或 null 的人物/城市按推断目录补入个性、特技与特产归属，已有非 null 值不改写；34→35 注入城市疲劳、战役/围城季节快照、撤退评估基线与关键节点状态；35→36 将遗留单一待决围城处置迁移为按 `siegeId` / `siegeDay` 独立的集合。旧引用无效时整档拒绝；新字段缺失、引用非法或失败状态与城市归属矛盾时拒绝。终局档读写往返保留失败状态；失败后推进与改变该局的命令不产生状态变化。

v24→v25 为每座城市迁移注入 `developmentFocus: null`，v25 原生存档须包含且只可使用合法方向值；具体校验、旧档迁移与测试覆盖见 `implementation/03_data_contract.md` §1、§2.1、§5、§6.6。v25→26 为所有 `saveVersion < 26` 旧档注入顶层 `truces: []`，不推断历史停战；v26 原生存档缺 `truces`、形状 / 引用 / 有序对 / 日期 / 剩余天数 / 重复键非法均整档拒绝，且校验独立于 `treaties`，永久条约与停战可共存；停战 `expiresDate = effectiveDate + 60 日` 按 `rules/05_diplomacy.md` §7:64 公式（D5：196-01-08 → 196-03-08，196 闰年）；§12 用例 8 原示例 `196-03-09` 为验收示例笔误，已于 2026-12-17 文档修订改为 `196-03-08`；具体见 `implementation/03_data_contract.md` §2.8、§5、§6.7 与 `spec/truce-21-09.md` §11 D5。

**27→28 增补（21.02）：**每座旧城显式注入 `welfare: 0`，不推断历史民生；v28 原生档必须含整数且范围合法的 `welfare`，缺失或非法整档拒绝。城市 `civicWorks` 三项民生冷却字段沿用既有结构及严格日期校验。详见 `implementation/03_data_contract.md` §5、§6.9。

```text
sanguo-eu-liubiao196-slot-1
sanguo-eu-liubiao196-slot-2
sanguo-eu-liubiao196-slot-3
```

规范状态字段：

| 字段 | 内容 | 恢复用途 |
|---|---|---|
| `version` | 状态格式版本（36） | 拒绝不支持的格式，选择迁移路径；当前实现读档接受 4–36；已批准墓碑规格落地后（v38）只接受 38 及以后、4–37 整档拒绝且不迁移（37 为未发布中间档）；既有字段迁移顺序不变，34→35 注入 R2 fatigue/season/key-node 缺省值，35→36 迁移独立 siege-decision 集合 |
| `seed`, `rngState` | 起始种子、当前伪随机数状态 | 继续确定性推进 |
| `date` | 年、月、日 | 恢复模拟时间 |
| `scenarioId` | 开局剧本 ID；当前新局固定为 `s196` | 验证并恢复场景标识 |
| `playerFactionId` | v30 必需字段；固定玩家势力 ID | 恢复固定势力控制锚点 |
| `gameOutcome` | v30 必需字段；`null` 或失败结果与原因、日期 | 恢复失败终局；失败档不得继续模拟 |
| `rulerPersonId`, `designatedHeirPersonId` | 玩家势力当前君主与指定继承人 | 恢复继承政治状态 |
| `ambition` | 兼容占位字段；不作为玩家个人目标或条件 | 满足当前 schema，不恢复玩家个人野望玩法 |
| `rulerAmbitions` | NPC 君主当前野望，包含玩家势力君主 | 恢复 NPC 君主进行中的野望链 |
| `ambitionHistory` | NPC 君主已完成/失效的逐条结果与奖励 | 防止 NPC 结果丢失并恢复接续参数 |
| `historicalEvent` | 196 年“荆州局势恶化”的状态：未触发、进行中、已错过、已结束与结束日期 | 恢复在途局势 |
| `historicalEvents`, `successionEvent` | 5 条历史事件与蔡夫人干政的一次性检查记录 | 恢复“已触发 / 已错过”，保证同一事件不重复检查 |
| `randomEventHistory` | 随机事件抽取记录：事件、城市、日期、所选项、是否已处理 | 恢复冷却与待选事件 |
| `politicalBlocs` | 荆州派系及其支持度 | 恢复继承派系状态 |
| `court` | 朝廷首都与官制品级 | 恢复全局政治状态 |
| `factions` | 势力身份、方针与钱粮 | 恢复资源和势力状态 |
| `cities` | 归属、坐标、人口、土地（兼商业等级）、农业等级、`developmentFocus`、`welfare`（民生修正）、城防、固定守军、可调守军（步/骑/水军三兵种）、动员比例、`training`、`campaignFatigue` / `campaignFatigueRecoveryProgress`、`civicWorks`、`cityWorks`、`specialty`（v34 推断特产归属与加成） | 恢复地图、城市经营、发展方向、民生、训练与疲劳、冷却与特产月收入加成；治安由共享 helper 派生 |
| `persons` | 性别、生卒年、健康、声望、家庭关系、教育重点、官职、六项属性、存歿与继承信息 | 恢复当前人物状态 |
| `personRelations` | 人物间好感与信任 | 恢复人物关系 |
| `familyHistory`, `personActionCooldowns`, `personMemories` | 当前版本家庭履历、人物行动冷却兼容字段与记忆序号/记录 | 恢复人物关系历史与 NPC 记忆；冷却字段不恢复已移除的玩家个人行动 |
| `armies`、`campaigns` | 军队编组与进行中的出征（含 `trainingAtLaunch`、v31 `morale` / `supplyStatus` / `launchDate`、v35 `winterLaunch` / `withdrawalBaselineTroops`，`food` 即携粮余量） | 恢复军事状态、剩余时间、士气/补给/冬季快照与撤退评估基线 |
| `sieges`（v31 新增，v35 扩展） | 持续围城实体：攻守双方、目标城、出发城、兵力、训练/士气/补给快照、发起日、当前围城日（`day` 允许 `0`）、冬季快照、撤退损失基线、连续挫折计数及已消费关键节点 | 恢复到达敌城后的逐日围城状态与 R2 围城结算快照；抵达日只建立状态、次日起推进 |
| `pendingSiegeDecisions`（v36 新增） | 待决玩家围城处置集合，每项按 `siegeId` 与 `siegeDay` 唯一键记录该轮原因 | 恢复每场 siege 独立的待决报告和选择；多场围城可同时待决 |
| `transfers`, `personTransfers` | 在途调兵（步/骑/水军三兵种）与人物调动（含锁定路线） | 恢复在途行动 |
| `proposals` | 外交提议及剩余期限 | 恢复待处理外交流程 |
| `treaties` | 求和 / 结盟 / 联姻永久条约 | 恢复永久条约约束 |
| `truces` | 有期限停战（有序势力对 + 生效日 / 失效日 / 剩余天数） | 恢复停战期限与出征限制；每日第 1 步递减、失效日移除 |
| `intelligenceReports` | 观察者对城市的最新观测记录；每个观察者/城市组合至多一条 | 恢复已知城市情报及其日期、来源 |
| `notifications` | 待展示通知（战斗、外交、和约、独立请求、事件、NPC 野望等）；`battleReport.defenderCommanderId?: string` 保存报告时已知的守方主将引用 | 恢复尚未处理的阻断通知或天下动态及战报时点身份；主将引用存在时校验人物闭包，旧报告缺省不补历史；29→30 移除旧玩家个人野望、赎金、病重、死亡与接替通知 |
| `gameOutcome`（v29 起） | 失败终局或胜利终局（统一 / 外交）及达成日期 | 恢复终局状态并阻止继续命令与时间推进 |
| `wars`（v32 新增） | 战争记录：攻守势力、目标城、理由、开始日、最近战斗与胜方、状态与结束日 | 恢复战争理由、和约资格与世界战事历史 |
| `peaceProposals`（v32 新增） | 和约提议：战争引用、条款（割城 / 钱粮 / 臣服）、期限与状态 | 恢复第 7 日回应、接受/拒绝/过期与和约后果 |
| `vassalRelations`（v32 新增） | 宗主—附庸关系及建立日期；无朝贡 | 恢复附庸出征限制、盟友视同与宗主消亡自动独立 |
| `independenceRequests`（v32 新增） | 附庸独立请求：双方、期限与状态 | 恢复第 7 日回应、接受独立或拒绝开战 |
| `stageGoals`（v32 新增） | 十三州势力阶段目标：进度、总数、状态与达成日 | 恢复由权威州/城目录派生的目标进度；无奖励、无暂停、无胜利改变 |
| `factionMeasures`（v33 新增） | 每势力一条声望、稳定度、在研科技与两项完成级别 | 恢复势力成长数值、研发进度与永久乘数；旧档不推断历史研发 |
| `cities[].facilities` / `facilityProjects`（v33 新增） | 每城已建设施与唯一在建设施项目：种类、执行者、起始/完工日 | 恢复设施槽、施工状态与月收入/训练冷却/围城城防效果；旧档注入空数组 |
| `persons[].personality` / `specialty` / `traitSource` / `experience`（v33 新增，v34 注入推断归属） | 个性/特技按推断目录注入，`traitSource: 'verified'` 表示允许消费而非史实核验；未登记人物保持 null，经验为成长计数 | 恢复成长进度与战斗因子；已有非 null 历史值不被迁移改写，目录外历史归属不猜测 |
| `log` | 最近 500 条可读模拟记录 | 恢复近期战报与世界记录；命令提交时丢弃更早条目 |

上表描述当前 v36 运行格式。v35 及以下为历史迁移输入；30→31 显式注入 `sieges: []`、在途出征的 `morale: 70` / `supplyStatus: 'carried'` / `launchDate = 当前日期`，31→32 补齐 43 城 / 30 势力 / 32 人物目录种子并注入空战争、和约、附庸与独立请求及由权威目录派生的阶段目标，32→33 注入默认声望/稳定度、空科技与空设施项目、空个性/特技与经验 0，33→34 按推断目录补入缺失个性/特技与城市特产，34→35 注入 R2 城市疲劳、战役/围城快照与围城待决占位值，35→36 将遗留单值处置迁移为数组并补齐对应报告的选择关联。历史步骤不推断研发、设施或经验。字段约束与迁移链见 `implementation/03_data_contract.md` §1、§2.4、§2.12、§2.14、§5–§6.17。

**成长实现切片登记（M-04 已落地，v34 历史口径）：**该切片实施时 `version` 为 `34`。`rules/08_character.md` §13–§15、`rules/11_technology.md` §2–§4、`rules/12_faction.md` §2–§3 与 `rules/03_economy.md` §8.1 已转写为 `src/simulation/growthCatalog.ts` 与 `src/simulation/liubiao196.ts` 的确定性实现：固定顺序成长、两条三线三级科技、声望/稳定度、四类设施、忠诚预警与月初叛变；逐人个性/特技与逐城特产按用户授权的 `[状态: 推断]` 目录进入开局及 33→34 迁移并参与战斗因子与月收入结算，界面标注为非史实核验。赠礼成功后接受方势力人物忠诚 +5 的推断联动复用同一确定性命令边界。字段类型、范围和迁移约定见 `implementation/03_data_contract.md` §2.15–§2.16、§6.15；本切片不宣称整条规则族完成。

**Campaign pacing / siege report 实现切片（R2，v36，待独立产品验收）：**campaign numeric 参数由 `rules/06_npc.md`、`rules/02_map.md`、`rules/03_economy.md` 与 `rules/04_military.md` 中带来源元数据的标记参数表生成至 `src/simulation/generated/campaignParameters.ts`；生成脚本为 `scripts/generate-campaign-parameters.ts`，并进入 `pretypecheck` / `pretest` / `prebuild` / `pretest:e2e`。缺项、重复键、非法范围或来源不符会失败。命令入口仍复用 `applyLiubiao196Command` 与 `advance-day`；已提供 `launch-campaign`、`continue-siege` 与待决节点上的 `withdraw-siege`。模拟包含 NPC 出征阈值、疲劳/恢复、季节补给快照、玩家围城关键节点决定、确定性 NPC 撤围与 v36 存档迁移；`City.campaignFatigue` / `campaignFatigueRecoveryProgress`、campaign/siege 快照和 `pendingSiegeDecisions[]` 位于规范状态。每场 siege 的待决选择及通知独立保存，所有待决项处理前不推进下一日。冬季出征途中按 campaign launch 快照、围城攻方日补给按 siege-entry 快照，守方断粮仍按既有围城日数规则，不引入守方粮库存/季节耗粮。实际规则→实现→具名测试及未实现差异按 `implementation/02_rule_map.md` 维护；清单实现、v36 schema 与开发定向测试均不代表 R2 独立验收完成。

反序列化依次检查 JSON、版本、标量与日期、必需数组，并逐实体校验势力、城市、人物、出征、调动、提议、条约与通知，并校验 `training` / `trainingAtLaunch` 为 `0..100` 整数、`civicWorks.lastTrainDate` 为合法日期、引用闭包与确定性；v23 另校验每名人物 `captive` 显式存在且为 null 或合法对象、捕获势力/城市/日期引用闭包、日期不晚于当前日、`captive.cityId` 等于人物驻地、非空 `factionId` 引用现存势力、空 `factionId` 仅用于无所属人物（不得身兼官职/君主/在途/出征引用）；任一项失败即抛出错误，UI 只显示错误信息、不替换当前状态。

围城待决处置加载检查覆盖 pending、同轮消费键与对应通知报告的完整关联及相同原因集合；35→36 不把缺失的 v35 必需单值默认为空。`acknowledge-notification` 在任何写入前拒绝关键节点报告，保留可往返的待决状态（`implementation/03_data_contract.md` §2.17、§6.17）。UI 编组的受控主将选择直接传入既有 `getLiubiao196CampaignDepartureMorale`；通知使用局部 `NotificationDialog` 按既有 `ActionDialog` 的进入/恢复模式处理焦点，并补齐展开控件的 Tab 循环及断开入口的时间控制回退，不改其他对话框。围城详情按仍存在的匹配围城上下文区分继续围攻与实际结束/攻占，该去向判定本身无新增规范字段或版本。

围城破城报告由 `resolveSieges` 将完整已结算轮报告传给 `settleLiubiao196Assault` 的可选 `resolvedSiegeReport` 参数；占领仍使用扣损后的 campaign / city，报告中的战前兵力与损失不再进入扣兵计算。最终通知仅把该轮 `won` 改为 `true`，保留实际 `siegeDay`、战前兵力、本轮伤亡、战力、因子、城防与补给；`noteBattleForWars` 在破城时只由占领收尾调用一次，非破城日仍按原日结算记录。守方主将在日结算/普通攻城报告生成时、占领撤离或被俘清理官职前写入可选 `defenderCommanderId`。UI 摘要及守方详情按该引用读姓名，不从当前官职/势力/城市推断；旧报告缺日数或主将时显式显示未记录。此可选报告字段保持 v36、读档 4–36，无新迁移或历史补值；契约见 §3.1 字段表与 `implementation/03_data_contract.md` §2.12，定向入口为两份 `tests/liubiao196*.test.*` 的 `capture report snapshot`。

本轮新增命令 `train-troops`（训练守军，动作 `A-MIL-006`）：参数 `{ type:'train-troops'; factionId; cityId; officerId }`，与 `recruit` 同构，执行者由 UI 提交并校验；经 `applyLiubiao196CommandCore` 线性 `if (command.type === …) return …` 分派，`fail()` 前置实现原子拒绝，成功只含规则规定后果（训练度 `min(100,+5)`、扣 `120` 金 / `120` 粮、写 `civicWorks.lastTrainDate`、写一条 `log`，不消耗天数 / RNG、不产生通知、不扩 `Liubiao196BattleReport`）。训练参数集中为单一带类型常量对象（`min/max/initial/base/divisor/costGold/costFood/increment/cooldownDays/npcThreshold`），数值状态为 `[状态: 推断]`（用户 2026-11-15 授权合理推断，非来源核验通过、非用户明确确认，独立依据与局限见 `docs/tasks/18` §2.4）；该对象在 §6.3 登记为既有「手写副本 / 无生成入口」差异的延续，MUST NOT 宣称已满足 `docs/README.md` §4 第 172 行「从文档读取或生成」。

召回切片新增命令 `recall-campaign`（动作 `A-MIL-003`，追踪 `R-MIL-005` / `UI-MIL-003` / `F-MIL-002`）：参数 `{ type:'recall-campaign'; factionId; campaignId }`，只新增 TS 联合类型变体与 `applyLiubiao196CommandCore` 的一个线性分派分支，不进存档、不改 `version`、不写迁移；沿用公开入口 `applyLiubiao196Command` 的 `fail()` 原子拒绝、`log` 截断与情报刷新语义。成功仅移除目标 `campaign`、把存活三兵种加入出发城 `movableGarrison`、追加一条 `log`；权限按该势力 `rulerPersonId === playerPersonId` 校验（U2：君主亲自挂帅允许、非君主失败），损失 `min(总兵力−1, ceil(总兵力×10/100))` 按 `rules/04_military.md` §4 分摊。U1 战报口径沿用训练同型裁定：仅追加 `log`，不新增 notifications、不扩 `Liubiao196BattleReport`，登记为 `[状态: 推断]` 知悉项（局限见 `docs/tasks/18` §2.4，不改规则正文）。10% 损失率在本代码库以手写常量提供，属 §6.3 既有「手写副本 / 无生成入口」差异的延续，MUST NOT 宣称完成文档读取或生成。规格见 `spec/recall-campaign-21-04.md`。

修筑城防切片新增命令 `fortify-city`（动作 `A-ECO-004`，追踪 `R-ECO-006` / `UI-CITY-002` / `F-ECO-002`）：参数 `{ type:'fortify-city'; factionId; cityId; officerId }`，经 `applyLiubiao196CommandCore` 线性分派，`fail()` 前置拒绝；执行者资格复用 `getLiubiao196CityActionPersons` 与太守/君主过滤，玩家须为势力君主或该城太守，玩家与 NPC 同一判定。成功只写目标城 `fort = min(100, fort + 5)` 与既有 `cityWorks.lastFortifyDate`、按势力共同库存扣规则规定的钱粮、追加一条 `log`，不耗天/RNG、不改通知/战报/暂停、不改其它城市或商业/农业/训练/民生字段；城防冷却仅读写 `lastFortifyDate`，随城保留、易主不重置，读档连续。参数现由 `docs/rules/03_economy.md` §8 的精确城防冷却与参数条款，经既有 `scripts/generate-domestic-development-params.ts` 生成至 `src/simulation/generated/domesticDevelopmentParams.ts`，模拟与 UI 预览/资格检查共用 `domesticDevelopmentParams.fortification`；原手写城防参数对象已移除。此来源迁移不改变命令或 UI 行为，Task 18 仍开放其它数值迁移。规格见 `spec/fortify-city-21-01.md`。

### 3.2 格式与兼容性

存档 MUST NOT 混入非确定性时间戳。引入外层封套时采用以下结构：

```typescript
interface GameSaveV1 {
  format: 'sanguo-eu-save';
  version: number;
  state: Liubiao196State;
}
```

无论是否采用封套，都必须遵守：

- 每次改变持久化结构时递增格式版本，并提供显式迁移或明确拒绝旧版本；不得静默补齐关键字段。
- 持久化所有继续模拟所需数据，包括 RNG 状态、未完成出征、提议期限和未处理通知；UI 选择、地图视口和表单草稿默认不保存。
- 如需命令回放，另行保存带稳定顺序号的命令日志及起始种子/快照；`log` 是可读记录，不是可重放命令日志。
- 写入失败（包括配额和浏览器存储不可用）必须反馈给用户，不得报告保存成功。
- 事件确认状态若影响游戏是否可继续，应进入规范状态；单纯关闭非阻断的 UI 提示可以保持为临时界面状态。

**21.08/21.10 切片 A 增补（§3.1 字段表与迁移链）：**状态格式现行版本为 `27`；顶层新增规范化 `diplomacyCooldowns`（字典序势力对 + `action` + `treatyKinds` + `lastUsedDate`），初值 `[]`，唯一键 `(factionAId, factionBId, action)`，截止日由 `lastUsedDate + 30` 派生；读档接受 `4–27`，v4–v26 经既有链（含 25→26 `truces: []`）逐级到 27，`saveVersion < 27` 注入空冷却，`saveVersion < 18` 最终分支写 `version: 27`；v27 原生存档缺字段 / 非法形状 / 悬挂引用 / 非字典序 / 非法日期 / 重复键 / 未按势力对+动作排序均整档拒绝。Reducer 侧 `resolveNpcDiplomacy` 在同一次状态转换完成 `submission` / `aid` 判定、并入或转账、冷却记录、提议终态与一条 `pause=true` 回应通知；`propose-diplomacy` 与 `getLiubiao196ProposalPreview` 共用同一冷却派生判据，UI 仅渲染权威 helper 的中文禁用原因与文书剩余天数。上表 `version: 26` 与接受 4–26 为 21.09 时点记录，保留不改。

21.02 民生切片新增 `City.welfare`（整数 `-40..30`，开局 0）并完成 v27→v28 迁移；28→29 安民合并（历史上曾为 `pacify-city` 增加 `method` 参数）后，现行玩家 `pacify-city` 不含 `method`，固定同时扣除规则规定的金钱与粮草并沿用原 gold 增量；它与 `levy-tax` 通过共享资格 helper、`liubiao196CivicParams` 与同一权威预览派生写入民生字段、唯一 `civicWorks.lastPacifyDate`/`lastLevyDate` 冷却及规则要求的资源/log。治安统一由 `getLiubiao196CityPublicOrder` 派生并传导到人口增长、征募/起兵/UI 消费；NPC 只在规则规定的训练条件不满足时尝试一次 gold-only 安民（不扣玩家安民粮草成本）、不征税，gold 不足原子跳过。月度征募及训练/民生 pass 共用完整目标优先级。参数常量手写，无文档读取/生成入口，差异延续见 `docs/tasks/18_document_numeric_sources.md` §2.4.18；不表示全量数值迁移或整条 `R-ECO-007` / `R-NPC-001` 完成。

## 4. EventBus

### 4.1 语义与边界

EventBus 是进程内的观察者通知机制，用于把一次成功状态转换产生的事实通知给 UI、日志输出或音效等消费者。它不是状态容器，也不替代命令接口：

- **命令（Command）**表达请求，例如 `launch-campaign`、`appoint`、`advance-day`。
- **领域事件（Domain Event）**表达已发生事实，例如 `CampaignLaunched`、`BattleResolved`、`ProposalExpired`、`MonthAdvanced`。
- 命令可能失败；事件只在状态转换成功并提交后发布。
- 订阅者可以展示反馈或发起新的用户交互，但不得直接修改已提交状态。

### 4.2 发布规则

建议 Reducer 返回 `{ state, events }`，应用层先提交 `state`，再按固定顺序将 `events` 发布到 EventBus。事件应包含稳定的事件 ID、类型、模拟日期及必要实体 ID；需要审计或存档的事件事实同时写入规范状态中的事件历史/日志。UI 通知由领域事件映射产生，而非成为第二份可写的权威状态。

EventBus 消费者应短小、可替换，不得参与核心结算，也不得依赖订阅注册顺序决定模拟结果。取消订阅应与组件生命周期绑定，异常消费者不能回滚已经提交的状态。任何可能再次改变模拟状态的响应都必须转成新命令，经 Reducer 校验后执行。

### 4.3 实现状态

代码没有独立 EventBus，Reducer 也不返回领域事件。通知与日志存放在规范状态的 `notifications` 与 `log` 中，UI 直接读取；玩家确认通过 `acknowledge-notification` 从规范状态移除通知。§4.1–§4.2 是接入 EventBus 时必须遵守的约束：同一条通知 MUST NOT 既由规范状态驱动又由总线重复触发。

`Liubiao196.tsx` 的“局势概览”将非玩家通知列为天下动态，以按通知 ID 独立维护的浏览器定时器自动从 `notifications` 移除，不提供忽略按钮；定时器不保存，成功读档后全部重建，组件卸载时清理。该显示计时不改变日志、RNG 或玩家通知，对应 `rules/01_time.md` §7.1。

`resolve-random-event` 按 `rules/07_events.md` §4 一次结算后，将原通知替换为同 ID 的普通 `event` 结果通知；`title` 记录所选方案，`eventDescription` 记录结算前后实际差值，不保留 `eventChoices`、`eventId` 与 `eventCityId`。结果通知继续阻断时间并随存档保存，确认只移除通知。复用现有字段，不改存档结构；该切片实施时存档版本为 24，当前版本为 26。

通知相关性以固定 `playerFactionId` 为锚点；`playerPersonId` 通常是当前 NPC 君主兼容引用，但映射势力无存活君主时可保留旧人物 ID，且不决定玩家通知归属。`isLiubiao196PlayerNotification` 对势力级通知按玩家势力 ID 判定，对 NPC 野望通知不将其转为玩家个人目标或阻断通知；旧存档中误标为暂停的 NPC 野望通知仍进入天下动态，不阻断日推进。此处对应 `rules/09_ambition.md` §3 与 `rules/01_time.md` §7.1；通知字段与存档版本不变。

## 5. Reducer 设计

### 5.1 合约

模拟核心采用确定性、同步、无副作用的状态转移：

```typescript
type ReduceResult<State, Event> = Readonly<{
  state: State;
  events: readonly Event[];
}>;

function reduce(
  state: Liubiao196State,
  command: Liubiao196Command
): ReduceResult<Liubiao196State, Liubiao196DomainEvent>;
```

代码中的 `applyLiubiao196Command(state, command): Liubiao196State` 承担状态转移和命令校验，返回值只含新状态；上述 `ReduceResult` 是接入领域事件分发时的接口形式。

Reducer 必须满足：

1. **输入只读**：不修改传入状态、数组或实体对象；成功时返回新状态。
2. **确定性**：结果只依赖输入状态、命令和显式 RNG 状态；不读取系统时间、Math.random、DOM 或网络。
3. **原子拒绝与结算**：前置条件不合法时抛出明确领域错误或返回拒绝结果，原状态保持不变；前置校验通过后的成功或执行失败，按对应规则原子返回新状态，禁止半执行扣费与范围合法但规则未规定的变化。
4. **规则唯一**：所有玩家与 NPC 命令共用同一校验和结算路径，不允许 UI 或 AI 绕过规则直接改对象。
5. **顺序固定**：集合遍历、同日事件和多个战事的结算顺序稳定且可测试。
6. **可回放**：命令及 RNG 状态是确定性输入；UI 的倍速、重绘和 EventBus 订阅者不进入模拟输入。

### 5.2 命令与状态转换

`Liubiao196Command` 是有限、可判别的命令联合类型。新增命令前应明确：执行者、目标、状态绑定、前置条件、资源成本、成功后的状态变化、拒绝原因、执行失败后果、领域事件及存档/回放影响。实体状态表见 `implementation/03_data_contract.md` §2.10；状态维度独立检查，不引入状态机框架。命令处理可以按领域拆分内部函数，但公开入口保持单一，避免 UI 根据操作类型选择不同规则实现。

`advance-day` 是系统命令，执行日期推进及到期处理。其结算顺序由 `rules/01_time.md` §4（每日 1–12 步）与 §5（月初 1–6 步）唯一定义，本文不另给顺序；实现若调整顺序，MUST 视为规则变化并同步更新规则文件与回放测试，MUST NOT 只改代码。

21.05 §5.2 事件归属变化撤离切片（批准规格 `spec/event-city-transfer-evacuation-21-05.md`）在同一 `applyLiubiao196Command` 的 `advance-day` 入口内落地，不新增命令、不改结算顺序：`updateAdditionalHistoricalEvents` 遍历到 `zhang-xiu-submits-199`（宛城 `zhang-xiu`→`cao-cao`）与 `sun-quan-takes-jiangxia-208`（江夏 `huang-zu`→`sun-quan`）时，在城市归属写入的同一步以写入前原势力为基准、以事件城市为起点调用 G9 `evacuatePersons`；撤离对象精确为城内 `status==='alive' && captive===null && factionId===原势力` 的人物，黄祖死亡维持 `02_events.md` 事件固定结果并由 helper 存活过滤自然排除，不新增战死/被俘/战报。张绣事件「部众转入曹操」条款排除撤离者（U7，规则优先于内容固定结果）。只消费现行 v24 既有字段，逐字段复用 G9 目的地/并列字典序/无城转浪人/官职清理/引用闭包，只追加 log 并沿用既有事件通知与 pause，零 schema/version（现行 24）/迁移/加载校验结构变化。

21.06 §5.3 最小切片（批准规格 `spec/captive-detention-21-06.md`）在上述单一入口内落地，不新增命令、不改结算顺序规则：被俘判定在 `resolveCampaigns` 攻方胜且守方结算合计 = 0 的同一步完成（恰好俘 1、其余复用 G9 `evacuatePersons` 撤离，二者互斥）；一般届满释放在 `advanceDay` 每日步按日期序数判定——推进日期前扫描越过届满日的存档（U5），并在战斗结算后按当日日期释放，`sinceDate + 30 日` 当天释放、此前不释放；死亡清理在既有 `resolvePersonDeaths` 死亡写入处补 `captive=null`。被俘期间只在太守/指定继承人/玩家接替/顾问建议候选等可达选择点追加 `captive !== null` 排除（U3）。全程只消费 v23 既有字段，复用 G9 目的地/引用闭包 helper，只追加 log 并沿用既有战斗暂停通知，零 schema/version/迁移/校验结构变化。

21.06 索赎单一处置切片（批准规格 `spec/ransom-captive-21-06.md`）在同一 `applyLiubiao196Command` 入口登记玩家命令 `ransom-captive`（`{ factionId, personId }`，`factionId` 为俘获方）：仅俘获方君主可发起，金额 `charisma × 10` 从权威人物字段派生，原势力 `resources.gold` 扣款、俘获方等额入账，不足/支付方不存在/届满原子拒绝；放人抽出并与 G10 届满释放共用单一人物释放核心（复用 §5.2 目的地与 v23 引用闭包 helper），逐字段同构且不改变 G10 既有行为；成功只追加一条索赎 log 与一条复用 `'release'` 的人物记忆，不新增 eventType/通知 kind、不改 pause/战报/RNG/date，仅扩展命令联合类型，零 state 字段/version/迁移/加载校验结构变化。

21.06 处斩单一处置切片（批准规格 `spec/execute-captive-21-06.md`）在同一 `applyLiubiao196Command` 入口登记玩家命令 `execute-captive`（`{ factionId, personId }`，`factionId` 为俘获方、`personId` 为被俘者）：仅俘获方君主可发起，无权限/无俘虏/非法引用/届满原子拒绝；成功先以 `deathDate`=当日标记（保持 alive 作触发标记）再复用既有 `resolvePersonDeaths` 完成 §5 死亡原子收尾与 §6 继承，MUST NOT 复制第二套死亡逻辑、MUST NOT 新增 `deathReason` 字段或改写 `deathYear`；原势力其余存活人物对俘获方君主经 `adjustPersonRelation` 好感各 −10（trust 不变、clamp 0–100），与 §6 继位忠诚 −10 独立并存，非君主不触发继承、君主处斩按 §6 立即确定新君主且顶层玩家君主引用不变。引用闭包显式清理 `rulerAmbitions`/`personTransfers`/势力与顶层继承人指向被处斩者，在途出征主副将引用按 §5 停止并报告（throw，整笔原子拒绝、不静默删改出征）；死亡/继位记忆与 `execution` 记忆分别由既有记忆函数写入，只追加一条处斩 log（合并死亡收尾文案，不追加第二条）。效果预览 `getLiubiao196ExecutePreview` 与结算共用对象集合与 −10 数值、继位提示从权威状态派生，UI 不复制公式；不耗天/RNG、不碰资源/城市数值/pause/战报/通知结构，仅扩展命令联合类型，零 state 字段/version/迁移/加载校验结构变化。

历史记录（21.06，v24）：曾按批准规格 `spec/player-captive-ransom-21-06.md` 实现 NPC 俘获玩家人物时的无参 `pay-ransom` 命令与届满索赎/处斩专门分支。该人物专属流程已被 v30 固定玩家势力规则取代：当前玩家命令拒绝 `pay-ransom`，玩家势力君主届满处理与普通 NPC 俘虏相同，自动释放且不触发个人赎金、处斩或接替流程。相关 NPC 俘虏的势力级 `ransom-captive` 处置仍保留。

21.06 登用单一处置切片（批准规格 `spec/draft-captive-21-06.md`）在同一 `applyLiubiao196Command` 入口登记玩家命令 `draft-captive`（`{ factionId, personId }`，`factionId` 为俘获方、`personId` 为被俘者）：仅俘获方君主可发起，无权限/无俘虏/非法引用/届满原子拒绝；成功只写被登用者 `factionId=俘获方`、`loyalty=60`、`office='none'`、`cityId` 保持俘获城（不迁城、不复用 `releaseCaptiveCore` 或 §5.2 目的地算法）、`captive=null`，原君主（原势力君主且非被登用者本人）→俘获方君主经 `adjustPersonRelation` 好感 −40、trust 不变、clamp 0–100；本人即原君主/原势力无君主跳过 −40 并 log 注明。引用闭包按旧势力显式清理 `rulerPersonId`/`designatedHeirPersonId`、顶层 `designatedHeirPersonId`、`personTransfers`、`rulerAmbitions` 指向被登用者，在途出征主副将引用按 §5 停止并报告（throw，不静默删改出征），MUST NOT 简单复用面向 factionless 的 `clearFactionlessReferences`；不触发 §6 继承、不改 `playerPersonId`/顶层 `rulerPersonId`、不放宽 v23。效果预览 `getLiubiao196DraftPreview` 与结算共用规则数值和原君主判断，UI 不复制公式；成功只追加一条登用 log 与一条复用 `'recruitment'` 记忆，不新增 eventType/通知 kind、不碰资源/城市数值/date/RNG/pause/战报，仅扩展命令联合类型，零 state 字段/version/迁移/加载校验结构变化。

按批准规格 `spec/captive-guard-closure-21-05-06.md` 的验证型收口增补（不新增命令、不改结算顺序、不新增状态字段）：公开入口 `applyLiubiao196Command` 在统一包装内经 `assertNoCaptiveCommandActor`（`src/simulation/liubiao196.ts:3933`）拦截无专用守卫的玩家面向命令，`advance-day` / `acknowledge-notification` 为例外，`pay-ransom` 是被俘玩家唯一成功命令，三类俘虏处置目标豁免但专用守卫（约 `:1488`/`:1599`/`:1720`）显式检查玩家执行者并保持 `appoint` 专用原因码（`:4207`）；NPC/系统内部经 `applyLiubiao196CommandInternal(..., { playerGuard: false })` 复用 Core，不继承玩家被俘态。`advanceDay` 在任何释放/日期推进前快照当日开始被俘的野望持有者（`:3853`），`settleDailyAmbitions` 跳过达成/失效/奖励/历史/新目标生成（`:994`），日内释放仍跳过、次日恢复，命令提前释放当日照常判定，死亡终止仍照常。资格联动维度已由新框架验证闭合（具名测试「被俘全面联动 TC-1–TC-7」与「被俘资格联动收口 C-01–C-16」），零 schema/version/migration/通知 kind/eventType 变化；整条 `21.05` / `21.06` 与 `R-MIL-004` / `R-MIL-006` / `R-AMB-002` 仍为部分完成/待实现，UI 统一禁用提示归 `21.13`/`tasks/20`。

21.13/21.14 身份即时推导 + 仕官/下野最小切片（批准规格 `spec/identity-derivation-service-retire-21-13-14.md`）只扩展 `Liubiao196Command` 联合类型，登记两个无参命令 `serve-faction` / `retire-from-faction`（U1/U13：执行者固定 `state.playerPersonId`，目标/原势力从所在城与所属派生，不经参数传入），经 `applyLiubiao196CommandCore` 线性分派并沿用 `applyLiubiao196Command` 统一包装（日志裁剪 + 情报刷新）与 `fail()` 原子拒绝。新增导出纯 helper `getLiubiao196PersonIdentity` / `getLiubiao196PlayerFactionId` / `getLiubiao196IsRelatedToPlayerFaction` 与仕官/下野资格 helper，命令与 UI 共用同一原因码与派生数据：身份为浪人且所在城有存活君主、好感≥50 或名望≥200 仕官成功（忠诚 70、官职无、驻地不变，阈值不足为 `threshold-not-met` 合法执行失败且整份状态深度不变、无 log/记忆/通知）；身份为武将且非在途出征主副将可下野（所属空、官职无、名望−20、原君主好感−30 clamp、引用闭包清理、log-only）。预览 `getLiubiao196ServePreview` / `getLiubiao196RetirePreview` 与结算共用权威数值，UI 只在玩家本人的驻守人物条目/人物详情按身份显示按钮与禁用原因，不新建顶层菜单。零 state 字段/枚举/version（24）/迁移/加载校验结构变化；整条 `21.13` 权限表与 `21.14` 其余个人动作仍未闭合。

21.15 起兵/自立最小切片（批准规格 `spec/rise-in-arms-21-15.md`）只扩展 `Liubiao196Command` 联合类型，登记两个无参命令 `rise-in-arms`（浪人起兵）/ `declare-independence`（武将自立）（U1/U2：执行者固定 `state.playerPersonId`，无 `personId`/`factionId`/`cityId` 参数），经 `applyLiubiao196CommandCore` 线性分派并沿用 `applyLiubiao196Command` 统一包装与 `fail()` 原子拒绝。新增导出只读资格 helper `getLiubiao196RiseEligibility` / `getLiubiao196IndependenceEligibility`（身份推导 helper 的可见消费者）与权威预览 `getLiubiao196RiseInArmsPreview` / `getLiubiao196DeclareIndependencePreview`；原因码分资格拒绝类（`not-ronin` / `not-officer` / `in-transit` / `severe-health` / `captive` / `no-home-city` / `no-owner-faction` / `rebel-id-exists`）与合法条件不满足类（`reputation-below-threshold` / `public-order-too-high` / `city-targeted-by-campaign` / `not-governor` / `fewer-than-two-cities` / `city-not-owned-by-faction`），后者为合法执行失败（整份状态深度不变、无 log/记忆/通知）。成功同一步追加 `rebel-{personId}` 势力（起兵 `wodao`、固定守军清零且可调守军全部置步兵「名望×2」、新势力金=名望/粮=名望×2；自立沿用原 `doctrine`、守军逐字段保留、金 500/粮 1000），写城归属、执行者任新势力君主且顶层 `rulerPersonId` 镜像同一步写入、`playerPersonId` 不变、原君主好感 −50 clamp、复用 G9 §5.2 撤离并排除执行者、一条主 log 与一条复用 `occupation` 的记忆；在途目标仅计 `campaigns[].targetCityId`（`transfers[].targetCityId` 与 `armies[].cityId` 不计入），不新增 eventType/通知 kind、不耗天/RNG。UI 只在玩家本人的驻守人物条目/人物详情按身份显示按钮与权威预览和禁用原因、不用 `exact`、不新建顶层菜单。零 state 字段/枚举/version（现行 24）/迁移/加载校验结构变化；21.15 整条与 `R-IDN-003` 仍未闭合（NPC 触发、野望转型与身份权限表其余项留后续切片）。

R5 M-04 成长与势力治理实现（批准规格 `spec/gameplay-rebaseline-growth-implementation.md`）在同一 `applyLiubiao196Command` 入口登记两条玩家命令：`start-research`（`{ factionId, line }`，对应 `design/04_actions.md` 的 `A-GOV-005`「科技研发」）与 `build-facility`（`{ factionId, cityId, officerId, kind }`，对应 `A-ECO-011`「设施建造」）。两条命令只接受固定玩家势力身份，分别从 `getLiubiao196ResearchPreview` / `getLiubiao196FacilityBuildPreviews` 取得权威资格与禁用原因，UI 不复制目录、成本、工期或槽位规则；资源不足、已有在研/在建设施、达等级或槽位上限、同类重复、城市工程未冷却、非己方城市或执行者不合资格均在提交边界原子拒绝。成功只写入在研/在建设施并按 `completionDate` 到期结算；NPC 研发、经验成长、稳定度靠拢、忠诚预警与月初离队均在 `advance-day` 既有链内按同一权威参数派生，不新增第二条玩家命令，也不读取系统时间或额外 RNG。新增状态为 v33 的 `factionMeasures`、`cities[].facilities` / `facilityProjects` 与四类人物成长字段；迁移与严格校验见 `implementation/03_data_contract.md` §2.15、§6.14。

### 5.3 派生数据与校验

派生数据（例如某势力城市数、地图显示名称、可否选择目标）由状态和查询函数计算，不在 Reducer 中维护重复缓存，除非有经测试的性能理由。命令校验分为：

- 结构校验：ID、整数、枚举、正负范围；
- 引用校验：势力、城市、人物、军队存在且关联一致；
- 规则校验：所有权、相邻道路、资源、兵力、时限及权限许可；
- 转换后不变量：资源合法、引用仍有效、城市所有权唯一且状态结构有效。

存档加载校验与命令校验都应复用同一组领域不变量，避免加载出游戏运行永远无法产生的非法状态。

### 5.4 测试契约

每个命令至少覆盖成功、拒绝和边界路径；具有合法执行失败分支的动作还必须覆盖规则规定的失败后果、未变字段与结果不变量；推进命令还需覆盖月末、出征到期、提议过期及多个结果同日发生的顺序。架构级验收包括：

- 相同初始状态、种子和命令序列产生深度相等的规范状态与领域事件；
- 命令被拒绝后规范状态（含资源、冷却、RNG、日志与通知）不变，错误反馈位于应用层；
- 合法执行失败只改变对应规则明确规定的字段，结果仍满足合法状态与不变量；
- 保存后读取再执行相同命令，结果与不中断执行一致；
- UI 只通过命令改变模拟数据；
- 观察者订阅、卸载和异常不会改变模拟结果；
- 系统能力不以占位行为改变场景规则；历史事件与继承政治按 §2.2 和 §3.1 记录。

**战斗实现切片（M-02，R5）：**`spec/gameplay-rebaseline-battle-implementation.md`（Approved）已把 `rules/04_military.md` §1.3–§1.4、§2.2–§2.7 与 `rules/03_economy.md` §6.1 落入纯模拟与完整应用 UI。v31 状态显式包含 `campaigns[].morale`、`supplyStatus`、`launchDate`、携粮余量 `food` 与顶层 `sieges`；30→31 迁移注入缺省值且 v31 原生存档缺字段即整档拒绝。确定性战斗因子集中在 `src/simulation/battleMechanics.ts`，地形权威目录在 `src/simulation/terrainCatalog.ts`，UI 只消费模拟层导出的 preview/report/factorDetails。具名覆盖见 `R5-M02 C-01`–`C-09`（含 `C-02` 围城到达、次日推进与破城/撤军/超期终局）与完整应用 UI 用例 `M-02 C-06`–`C-08`。补给线在锁定路线与敌军相向交会时写 `interrupted` 并每日士气 −5，恢复补给后停止扣减；M02-RESIDUAL-01 三项差异已于 2026-12-12 闭合：守方粮尽 ×0.5 由围城日数（`day > carriedSiegeDays(10)`）驱动接入围城比较，补给源由 `nearestSupplyCity` 按道路最短路取最近连通己方城市，城墙设施降低城防日降量由 M-04 按 `rules/03_economy.md` §8.1 用例 35 接入；`supplyCut` 不作为独立字段而以 `supplyStatus` 与交会事件派生，见 `spec/m02-residual-01-closure.md`。具名覆盖另见 `R5-M02R C-01`–`C-03`。

## 6. 与规则、内容的差异

以下条目是代码与 `rules/`、`content/` 不一致之处。MUST 以规则与内容为准修改代码；修复后 MUST 删除对应行，MUST NOT 反过来修改规则迁就代码。规则条目、代码入口与测试的映射见 `implementation/02_rule_map.md`。既有独立工单以外的剩余缺口、待核验覆盖与暂缓项见 `tasks/21_remaining_gaps.md` §3；任务登记不代表实现完成。

### 6.1 规则差异

| 规则 | 规则要求 | 代码现状 | 影响 |
|---|---|---|---|
| `rules/00_scale.md` §1–§5（R-SCALE-001） | 非负人口（含 0）、人口基础产出与农业月粮加项、百分数值换算/取整、势力共同资源、城防范围与兵力人单位 | 现行链为 `src/main.tsx` → `src/Liubiao196.tsx` → `src/simulation/liubiao196.ts`；现有测试已覆盖增长后产出与当前所属势力入账、人口加载边界、随机事件和 `fortify-city` 城防写入、征募及战斗的人单位、治安 half-up 边界。当前验收仍有未验证的百分比精度/边界，详见 `implementation/02_rule_map.md` 与 `tasks/21_remaining_gaps.md` | 仅部分验收有证据，不标整条规则已实现；历史 `core.ts` / `gameState.ts` 不作为现行实现或测试依据 |
| `rules/04_military.md` §1.1 | 各兵种分别校验可调守军 | 分兵种切片已落地：城市可调守军为步/骑/水军三兵种库存，出征/调兵/征募/NPC/顾问按兵种独立校验与原子扣减、守军增减全路径守恒，旧存档 19→20 显式迁移（旧合计注入步兵，行为非零变化见 §3.1） | 分兵种差异已消除；训练度快照切片亦已落地（发起时锁定 `trainingAtLaunch` 并由战斗消费，见下方 `rules/04_military.md` §2 行），「出征未锁定发起时训练度」不再是当前差异；历史记录：上一轮曾登记本规则族剩余差异仅为「出征未锁定发起时训练度」（依赖 `tasks/18_document_numeric_sources.md` 来源核验），结论 `待确认`（权威缺口登记），用户 2026-11-15 授权合理推断后该依赖已解除（见 `docs/tasks/18` §2.4「用户授权推断后已解除」）；训练数值仍为 `[状态: 推断]`；本行不标整条 `R-MIL-001` 完成，其余验收待 `tasks/21_remaining_gaps.md` 子任务 `21.21` |
| `rules/08_character.md` §6；`design/04_actions.md` §25 | 玩家势力君主按 NPC/势力规则继承，玩家可管理本势力继承人 | `designate-heir` 仅接受同势力存活成年、未被俘候选，成功更新继承人字段；完整应用入口见 `src/Liubiao196.tsx` | 立嗣可用并由玩家可见 C-40 覆盖；其他继承边界按 `rules/08_character.md`，不构成人物接替 UI |
| `rules/05_diplomacy.md` §3 | 回应恰在第 7 日执行一次 | 现有三类回应已锁定为剩余天数首次为 24 当日（196-01-01 发起→01-08 回应）且仅一次；01-07 尚未回应、01-09 不再回应、无存活接受方跳过至作废、存读档/推进速度一致均由测试覆盖 | 第 7 日唯一回应差异已消除；停战/劝降/借兵等新增提议类型的回应时点仍待 `21.07`–`21.10` |
| `rules/05_diplomacy.md` §4 | 联姻在无冲突时被接受，且不受势力方针限制 | 现有三类回应判定已按 §4 分派：求和接受；联姻接受且不受 `doctrine` 限制；结盟仅当接受方非霸道时接受；共同拒绝（在途相互进攻/同类条约）对所有类型优先，接受仅生成对应永久条约与回应通知/日志/人物记忆，不改个人家庭字段 | 联姻恒拒差异已消除（行为修正，无字段/版本/迁移变更）；新增类型回应分支与 v23 仍待 `21.07`–`21.10`，本行不代表整条 `R-DIP-002` 完成 |
| `rules/09_ambition.md` §1–§6 | NPC 君主野望按目录判定、奖励、失效并保留历史；野望不是玩家目标 | NPC 君主目标、判定、奖励、历史与接续运行；玩家个人野望目标、摘要与通知不作为玩家条件或界面目标 | s200/s208 目录和各类 NPC 君主的完整覆盖仍按本行的既有缺口核查；玩家势力君主仍是 NPC 野望持有人 |
| `rules/04_military.md` §5.1~§5.2 | 全军覆没时主将战死、副将返回；城破时守方人物撤离 | §5.1 攻方全军覆没战死已实现（结算后攻方存活 0 时主将同一步战死并复用 `resolvePersonDeaths`、副将返城不带兵，只由全军覆没触发）；§5.2 战斗占领且守方结算合计 > 0 的城中人物撤离已按批准规格 `spec/city-fall-evacuation-21-05.md` 在 `resolveCampaigns` 同一步实现：撤离对象为归属写入前原势力驻城存活且未被俘人物，专用目的地算法以刚易主城为起点、中间节点限原势力当前控制城市、只按道路天数与并列字典序选目的地而不行军，有目的地只写 `cityId`，无城/不可达写 `factionId=null`/`office='none'` 并最小化清理 v23 引用闭包，太守 `office` 随城迁出，出发城易主副将按同口径撤离；只在同一步追加 log，不改 notifications/pause/战报结构，零 schema/version/迁移变化 | §5.2 事件归属变化分支（张绣归附 199 / 孙权取江夏 208）已按批准规格 `spec/event-city-transfer-evacuation-21-05.md` 在 `updateAdditionalHistoricalEvents` 同一步实现：触发点为两事件归属写入后，以写入前原势力为基准调用 G9 helper，张绣事件「部众转入曹操」条款排除撤离者（U7），只追加 log、不新增通知/战报/暂停、零字段/version（现行 24）/迁移变化；用例 15（守军合计 0 被俘）已由 21.06 最小切片承接（判定 + 释放 + 30 日届满一般释放，同一步、log-only、零 schema/version 变化，见 §5.2 与 `03_data_contract.md` §2.10）；城破撤离仅覆盖战斗占领 > 0 切片，战死不以伤亡率/被俘触发 |
| `rules/10_identity.md` §1–§2 | 玩家控制权固定绑定开局确定的势力，不绑定玩家人物；当前仍为固定 `s196` 开局 | 新局设置固定 `playerFactionId='liu-biao'`；`playerPersonId` 通常引用当前 NPC 君主，迁移映射势力无存活君主时可回退到旧人物 ID；该字段不参与玩家控制权判定 | 不提供剧本、势力或人物选择入口 |
| `rules/10_identity.md` §3–§6 | 玩家使用固定玩家势力控制；规则已移除玩家人物拜访、个人登用、人物赠礼、仕官、下野、起兵与自立等个人行动 | 上述旧命令在公开玩家命令入口被明确拒绝；`personActionCooldowns` 仅为兼容字段，不再开放这些命令 | 不把已移除的个人行动记录为待实现功能；玩家势力治理与 NPC 俘虏处置仍按各自规则保留 |
| `content/03_scenarios.md` §1；`rules/10_identity.md` §1–§2 | 当前使用固定 `s196` 开局与固定玩家势力，不提供场景或人物选择 | 状态保留 `scenarioId`；新局固定创建 `s196`，加载校验只接受 `s196`，`playerFactionId` 固定为 `liu-biao` | `s200`、`s208` 不属于当前可选开局 |
| `rules/04_military.md` §1.3–§1.4、§2.2–§2.7；`rules/03_economy.md` §6.1 | 遭遇战与围城、兵种克制/地形/士气/计谋/单挑、在途补给与断粮、围城守方粮尽防御 | M-02 已实现相向锁定路线交会一次结算、到达敌城入围城且次日逐日推进、援军解围顺序、五类因子按权威目录与顺序计算、携粮/共同库存补给、补给线交会切断、断粮/切断扣士气及恢复停止；v31 显式持久化围城与出征士气/补给/发起日期，显式 30→31 迁移。地形归属已由 `content/05_terrain.md` 核验后接入 | M02-RESIDUAL-01 三项差异已于 2026-12-12 闭合：守方粮尽 ×0.5 由围城日数（`day > carriedSiegeDays(10)`）驱动接入围城比较；补给源改由 `nearestSupplyCity` 按道路最短路取最近连通己方城市；城墙设施降低城防日降量已由 M-04 按 `rules/03_economy.md` §8.1 用例 35 接入。判据仅由状态派生，零 schema/version/迁移变化，见 `spec/m02-residual-01-closure.md`。`supplyCut` 仍保持派生而非独立持久化字段。其余按 `tasks/21_remaining_gaps.md` 继续追踪，MUST NOT 把本行视为整条规则族全部验收完成 |
| `rules/05_diplomacy.md` §1、§9、§13–§17；`rules/06_npc.md` §1、§4、§4.1–§4.2；`rules/07_events.md` §6；`content/02_events.md` §2 | 胜利终局与阶段目标、NPC 三类主动提议、战争理由/和约/附庸、边境集结与情报估算、共同参战排序、民变事件 | 当前仅落文档规则与内容，代码不实现胜利/阶段目标进度、NPC 主动提议、和约/臣服、附庸关系、边境集结与民变条目的消费；`Proposal.action` 尚未含和约/臣服/独立，`gameOutcome` 尚未表达胜利类型 | 本轮为纯文档切片，不新增字段/version/迁移；依赖三个规则/内容切片全部批准后才进入实现切片（`spec/gameplay-rebaseline-world-rules.md` §Dependencies）；D-15/D-35 gate 规定推断条款写入规则前不得进入代码；实现切片 MUST 递增版本、同步字段表（`implementation/03_data_contract.md` §2.8）与 `implementation/02_rule_map.md`，MUST NOT 把 `[状态: 推断]` 当已确认 |
| `rules/04_military.md` §2 | 出征时锁定出发城市训练度，战斗读取该快照 | 训练度单一垂直切片已落地：`City.training` / `City.civicWorks` / `Campaign.trainingAtLaunch` 已建模并经 20→21 显式迁移（旧档注入 `training: 50` / `civicWorks: {}` / `trainingAtLaunch: 50`），攻方用 `trainingAtLaunch`（发起锁定）、守方用结算时 `target.training`，固定守军部分恒 `600` 不受训练度影响，公式各调用点同步、UI 健康缩放与模拟对齐，初值 50 乘数 1.0 保证零回归 | 训练度差异已消除；数值状态为 `[状态: 推断]`（用户 2026-11-15 授权合理推断，非来源核验通过、非用户明确确认，独立依据与局限见 `docs/tasks/18` §2.4）；本行不标整条 `R-MIL-001` / `R-MAP-002` 完成，其余验收待 `tasks/21_remaining_gaps.md` 子任务 `21.21` 按当前运行链与真实测试逐项裁定（§13 第 10 条）；确认状态 MUST NOT 冒充实现完成 |
| `rules/05_diplomacy.md` §1–§4、§9 | 支持六类提议；势力并入时清理并入方作为观察者的情报记录 | 势力并入时的情报观察者清理已接入；`Proposal.action` 仅支持求和、结盟、联姻 | 停战、劝降与借兵提议不能发起/结算 |
| `rules/05_diplomacy.md` §8–§11；`rules/10_identity.md` §5.2、§5.5–§5.6 | 势力与遗留人物行动冷却数据按存档契约保留 | 外交冷却使用既有 `diplomacyCooldowns`；`personActionCooldowns` 仅作为兼容字段保留，当前玩家拜访、登用与人物赠礼已移除且不消费该数组 | 字段结构、校验及迁移见 `implementation/03_data_contract.md` §1、§5–§6 |
| `rules/03_economy.md` §3、§9 | 城市民生修正、玩家固定双资源安民与临时征税命令及 NPC 规则要求的 gold-only 安民分支 | 21.02 已接入 `welfare`、共享治安派生与人口增长联动；28→29 曾合并为安民两条路径，现行玩家安民无路径选择、`pacify-city` 无 `method`，固定同时扣除金钱与粮草，与临时征税并列，共用安民冷却；仅训练条件不成立且治安/民生满足规则条件时 NPC 执行 gold-only 安民；月度征募及训练/民生 pass 共用完整排序 | `welfare` v28 与安民合并 28→29 迁移及加载校验已接入；其他城市行为不改变民生状态；手写参数与全量规则覆盖差异见 `docs/tasks/18` §2.4.18、`docs/implementation/02_rule_map.md` |
| `rules/01_time.md` §7；`rules/07_events.md` §3；`rules/10_identity.md` §1 | 通知关联以固定玩家势力为锚点；NPC 君主浪人化或继承不改变玩家控制权 | 固定刘表势力开局；按 `playerFactionId` 判定势力级通知相关性，NPC 野望通知不作为玩家个人目标或暂停条件 | 不存在玩家人物浪人开局；旧 `playerPersonId` 不决定通知相关性 |
| `rules/06_npc.md` §8–§9 | 官职任免、顾问建议与人物记忆按共同规则运行 | §8 适用条款由历史清单 59/59 项核验、既有 C-01–C-07/C-09–C-20/C-55–C-56/C-59 覆盖记录及本任务 C-01–C-08 核对；同城现任太守不得再次任命，拒绝原子且规范状态不变，不同合格候选人可接任。C-54 对照 §9 全部记忆事件类型并确认具名验证，含三种人物行动 | `21.20` / `R-NPC-004` 保持已完成；`21.19` / `R-NPC-003` §8 适用覆盖已闭合并标记完成 |
| `rules/08_character.md` §5–§11；`content/01_world.md` §3.9 | 人物生命周期、NPC 君主继承、婚配、生育、子女教育与嫡庶继承按规则结算；玩家控制权留在固定势力 | 生卒年、健康、生育、教育重点/成长、指定继承、死亡关系收尾、同势力家庭动作、无副将死亡主将零统率及无君主 NPC 停止已实现；不提供玩家人物接替流程；浪人婚配和被俘边界未完成 | 家庭与子女循环、浪人婚配及部分死亡边界仍不完整 |

### 6.2 内容差异

| 内容 | 内容层 | 代码现状 |
|---|---|---|
| `content/01_world.md` §3 | 十三州、43 城、30 势力、32 人物、54 条道路 | v32 已按权威目录建入 13 州、43 城、30 势力、32 人物、54 条道路；`src/simulation/worldCatalog.ts` 为唯一目录转写入口 |
| `content/01_world.md` §3.5、§3.7–§3.8 | 196 开局人物及剧本补充人物按内容提供身份、生卒年和属性数据 | 当前 `s196` 有 32 名人物且含性别、出生年、卒年字段；其余内容人物与 `s200`、`s208` 剧本仍未进入模拟 | `s200`、`s208` 场景超出当前固定 `s196` 范围，不作可玩声明 |

随机事件选项文案与效果数值以 `content/02_events.md` §2 为准，代码 MUST 直接消费该表，MUST NOT 自定义额外事件数值。

### 6.3 数值来源与规格覆盖差异

| 约束 | 当前事实 | 待执行任务 |
|---|---|---|
| 运行玩法数值从权威文档读取或生成，代码不维护副本 | `src/simulation/liubiao196.ts` 手写城市、人物、道路、资源初值、疾病概率、经济系数、野望参数与奖励，`liubiao196RecallLossPercent`、`liubiao196TruceDurationDays` 亦为手写常量；`src/simulation/eventCatalog.ts` 手写事件月份、权重和效果；`src/Liubiao196.tsx` 仍重复计算征募成本与战力，没有文档读取或生成入口 | `tasks/18_document_numeric_sources.md`；权威来源见 `docs/README.md` §4，迁移不能只改为另一份手写 TypeScript 常量 |
| 城防参数来源迁移（本次 P1 切片） | `docs/rules/03_economy.md` §8 的指定冷却与参数条款由既有生成器精确解析为 `domesticDevelopmentParams.fortification`；`src/simulation/liubiao196.ts` 与 `src/Liubiao196.tsx` 共用生成对象，手写 `liubiao196FortifyParams` 已移除 | `tasks/18_document_numeric_sources.md` §2.4.10；`tests/liubiao196.test.ts` 来源校验与既有模拟回归、`tests/liubiao196-ui.test.tsx` UI 回归；Task 18 其余数值来源差异仍待迁移 |
| 天下动态显示时长来源迁移（Task 18 #22） | `docs/rules/01_time.md` §7.1/§9 用例 11 经 `scripts/generate-world-notice-duration.ts` 生成 `worldNoticeDurationMs`，由 `src/Liubiao196.tsx` 每条非阻断通知 timer 消费；权威状态仍为推断，非确认或来源核验通过；timer 不进入规范状态或存档 | `tasks/18_document_numeric_sources.md` §8.2 #22；`tests/world-notice-duration.test.ts` 来源/生成校验与 `tests/liubiao196-ui.test.tsx` R-TIME-005 C-12–C-14、C-22–C-24 timer 回归；其他数值来源差异仍待迁移 |
| R2 campaign pacing 参数来源迁移（Task 18 #27） | `rules/06_npc.md`、`02_map.md`、`03_economy.md`、`04_military.md` 的带状态来源参数表由 `scripts/generate-campaign-parameters.ts` 生成 `src/simulation/generated/campaignParameters.ts`；模拟与出征预览消费同一 typed object，参数保持 `[状态: 推断]` | `tasks/18_document_numeric_sources.md` §8.2 #27；`tests/liubiao196.test.ts` `C-15 campaign numeric generation uses complete rule sources and rejects malformed or conflicting input before output`；其余 R2 行为仍按 checklist 映射，不表示生成成功等于玩法验收 |
| 民生参数单一化与规则来源 | `liubiao196CivicParams` 是模拟与 UI 共用的单一带类型手写常量，参数出处为 `rules/03_economy.md` §3、§9 明文，不在现有生成表内 | 作为 `tasks/18_document_numeric_sources.md` §2.4.18 登记的既有「无文档读取/生成入口」差异延续；不宣称数值已完成全量迁移或来源生成化 |
| 自动检查动作卡、状态绑定、权威引用与验收追踪 | 当前只有类型检查、模拟/UI 测试与 E2E；没有完整规格静态检查或逐验收项覆盖门禁 | `tasks/19_automatic_spec_checks.md`；自动检查通过不得被解释为全部玩法已实现 |
| 玩家可触发入口与动作卡双向覆盖 | `select-player-character`、`designate-heir`、`appease-bloc` 都是当前会报错的占位命令；命令联合类型不证明存在玩家入口或已实现行为 | `tasks/20_player_action_coverage.md`；立嗣已有规则，单独实现；安抚派系无动作卡时先核对入口与规则，MUST NOT 自创新规则补卡 |
| 剩余缺口和待核验覆盖均有任务落点 | 既有差异表未逐项关联工单；状态表还包含民生等未实现维度；被俘维度由 21.06 最小切片部分落地（判定/释放/届满已实现，处置命令/专门分支仍待，见 `03_data_contract.md` §2.10）（训练度切片见 §6.1 与 `implementation/03_data_contract.md` §2.10；城市工程三项已由 `21.01` 落地、召回由 `21.04` 落地，均不代表对应整条规则完成）；历史工单记载 E2E 门禁失败但本次未重跑 | `tasks/21_remaining_gaps.md` §3；缺失维度、历史门禁和未核验项分开登记，菜单核对待核验 |

分兵种切片改动了持久化字段（城市可调守军、在途调兵改为步/骑/水军三兵种结构）并完成 19→20 显式迁移；训练度切片再完成 20→21 显式迁移（注入 `training: 50` / `civicWorks: {}` / `trainingAtLaunch: 50`）；v23 基础设施切片再完成 22→23 显式迁移（注入 `Person.captive: null`、`factionId` 扩为可空并补齐加载校验）；主动谍报切片再完成 23→24 显式迁移（注入 `scoutedRoads: []`），太守城市自动发展方向切片完成 24→25 显式迁移（每城注入 `developmentFocus: null`）；21.09 停战切片新增顶层 `truces` 并完成 25→26 显式迁移（所有旧档注入 `truces: []`）；21.08/21.10 切片 A 再新增顶层 `diplomacyCooldowns` 并完成 26→27 显式迁移，此处的 v27 及读档 4–27 是 21.08/21.10 切片实施时点的历史口径；当前存档版本为 v36（读档 4–36），29→30 固定玩家势力并引入持久化失败终局，30→31 注入战斗状态，31→32 补齐世界与终局状态，32→33 注入势力成长、设施与人物成长缺省值，33→34 按推断目录补入缺失个性/特技与特产归属，34→35 加入 R2 战役/围城与城市疲劳字段，35→36 将单一待决处置迁移为独立集合（见本文 §0、§3.1 与 `implementation/03_data_contract.md` §6.11–§6.17）。v23 切片本身仅为字段/迁移/校验基础设施，不实现俘虏判定、撤离、身份权限、六类提议或停战等玩法；其中被俘判定/释放/届满、四类处置与 NPC 俘玩家专门分支已由后续 21.06 切片在零 schema/version/迁移变化前提下落地（见 §5.2）；21.05/21.06 被俘全面资格联动切片再补公开命令入口统一守卫与野望暂停：公开 `applyLiubiao196Command` 入口前置拦截被俘执行者/关联人物，NPC/系统内部改经 `applyLiubiao196CommandInternal(..., { playerGuard: false })` 复用同一 Core 而不继承玩家被俘态；`advanceDay` 以起始被俘快照令 `settleDailyAmbitions` 跳过达成/失效判定（死亡终止仍照常处理）。此切片零 schema/version/migration/通知 kind/eventType 变化，全面身份权限、UI 统一禁用提示与俘虏事件记忆仍未实现，相关规则仍按差异登记；其余差异登记不涉及运行代码或持久化字段变化。「手写玩法数值副本 / 无文档读取或生成入口」差异仍保留，MUST NOT 宣称已满足 `docs/README.md` §4 第 172 行「从文档读取或生成」；城市发展参数已由 `docs/rules/03_economy.md` 参数表经 `scripts/generate-domestic-development-params.ts` 生成 `src/simulation/generated/domesticDevelopmentParams.ts`，模拟与 UI 共用，且 `pretest` / `pretypecheck` / `prebuild` / `pretest:e2e` 自动生成；城防参数此前亦为同类手写差异，现由本次 P1 切片依 `docs/rules/03_economy.md` §8 指定精确条款生成并由模拟与 UI 共用（见 §3.1 与本表新增行）；campaign 参数现亦由 `rules/06_npc.md`、`02_map.md`、`03_economy.md` 与 `04_military.md` 的标记参数表经 `scripts/generate-campaign-parameters.ts` 生成并纳入 `pretest` / `pretypecheck` / `prebuild` / `pretest:e2e`（见本文 R2 登记与 `tasks/18` §8.2）；21.09 停战 60 日仍以单一带类型常量承载，属于历史差异延续。其他玩法常数的全量迁移与数据入口仍待后续切片。历史默认精确数值的确认状态，本轮已由用户 2026-11-15 授权对四组 `待确认` 数值合理推断并统一改标 `[状态: 推断]`（推断 ≠ 来源核验通过、≠ 用户明确确认；独立依据与局限见 `docs/tasks/18` §2.4），不得将代码现值复制回文档冒充权威数据；上一轮 `docs/tasks/18` 训练参数来源核验与状态裁定切片结论 `待确认`（权威缺口登记，见其 §2 / §7）保留为历史记录，用户授权推断后其「阻断不解除」已解除（见 `docs/tasks/18` §2.4）。

**21.10 切片 B 追加（2026-11-29，历史口径保留不改）：**赠礼与断交以 `gift-diplomacy` / `break-treaty` 两个即时命令接入既有外交弹窗，复用该切片实施时点的 v27 顶层 `diplomacyCooldowns`（`gift` 恒空 `treatyKinds`、`break-treaty` 记录实际解除类型）；当时存档版本为 27（读档 4–27），当前版本以本文 §0、§3.1 和 `implementation/03_data_contract.md` §6.11 为准。该切片当时零 schema/version/迁移/加载校验结构变化。外交数值来源已从手写常量切换为 `docs/rules/05_diplomacy.md` 末尾唯一机器表 → `scripts/generate-diplomacy-params.ts` → `src/simulation/generated/diplomacyParams.ts`；生成器渲染与写入均使用显式 CRLF 字节表示，生成文件因此在 Windows 与 Unix 保持字节一致；`pretypecheck` / `pretest` / `prebuild` / `pretest:e2e` 同时调用国内发展参数与外交参数两个生成器，模拟与 UI 共用生成结果。上文中「21.09 停战 60 日以手写常量承载 / 本任务不改生成脚本与 generated 模块」是 21.09 与 21.05/21.06 时点历史事实，现由本切片更新：停战 60 日与切片 A 的外交数值均改由生成模块派生。非外交数值的手写副本与无生成入口差异仍保留，`tasks/18` 全量迁移未完成；本切片不宣称整条 `21.10` / `21.08` / `21.07` 完成。

**21.02 民生切片历史记录：**实施时存档曾为 v29（读档 4–29），每城新增必需 `welfare` 并完成 27→28 迁移，后续 28→29 合并了安民冷却；当前版本以本文 §0 为准。民生参数 `liubiao196CivicParams` 来源及无生成入口差异见 `docs/tasks/18_document_numeric_sources.md` §2.4.18。玩家安民固定双资源、`pacify-city` 无 `method`；NPC 使用规则规定的 gold-only 安民分支。

**Task 18 当前数值来源盘点（2026-12-09）：**当前生成链已覆盖商业/农业、城防、外交、身份行动参数四族；其中身份行动数值仍保留其原 `推断` 权威状态。全量运行链审计、代码观察值与规则/内容差异、当前消费者与依赖、保存影响及计数见 `docs/tasks/18_document_numeric_sources.md` §8：**26 族（待迁移 21、来源阻断 4、待审计 1）是 #22 迁移前的历史基线；#22 已迁移后，当前为 24 个 outstanding families（待迁移 19、来源阻断 4、待审计 1）**。该登记不表示迁移或 schema/version 变更已发生；UI 征募预算公式仍重复，战力/防御 UI 预览调用模拟共享 helper，二者均不另计迁移族。历史“未有任何生成链”表述只对应当时记录，不覆盖本段当前事实。

**Task 18 #22 单一切片（2026-12-09）：**天下动态 12 秒推断时长现由 `docs/rules/01_time.md` §7.1/§9 用例 11 经 `scripts/generate-world-notice-duration.ts` 生成 `src/simulation/generated/worldNoticeDuration.ts`，并由 `src/Liubiao196.tsx` 计时器消费；该值仍为推断，非已确认或来源核验通过。直接命令 `npm run generate:world-notice-duration` 已加入现有 `pretypecheck`、`pretest`、`prebuild`、`pretest:e2e` hooks。只迁移 #22 后剩余 25 族（待迁移 20、来源阻断 4、待审计 1）；#21 召回损失及其余差异保留，Task 18 继续开放。UI timer 仍为临时状态，无存档/schema/version/migration 变化。

**R2 campaign pacing numeric-source update (Task 18 #27):**5 个具来源元数据的参数表由 `scripts/generate-campaign-parameters.ts` 汇入 `src/simulation/generated/campaignParameters.ts`，并纳入 `pretypecheck`、`pretest`、`prebuild`、`pretest:e2e`；生成测试名为 `C-15 campaign numeric generation uses complete rule sources and rejects malformed or conflicting input before output`。新增 generated family 保留 `[状态: 推断]`，不改权威身份，不表示全量迁移完成。当前盘点共 27 个独立迁移族，其中 2 个已迁移生成族（#22、#27），另有 #1 基础世界实体目录按 v31→32 机械转写计为已迁移，24 个仍未迁移（19/4/1）；schema/version 影响另见 §3.1 与 `implementation/03_data_contract.md` §6.16。
