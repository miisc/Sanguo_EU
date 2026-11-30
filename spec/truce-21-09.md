# 停战协议（21.09 外交链第一片）

- **状态：Approved**（Orchestrator 于 2026-11-27 审阅后明确批准，SHA 以批准时文件内容为准）。本规格为新建规格；批准前状态为 `Draft`，现由 Orchestrator 按 §11 裁定批准后生效，可作为实现与验收依据。
- **Orchestrator 裁定（2026-11-27）：**D1 采纳 U3 分层解释——第 7 日回应通知仍按 §6/§12 用例 7 暂停，停战生效本身只写日志、不追加第二条通知或改变既有回应通知 pause 语义；不修改规则正文。D2 确认为既有规则/实现差异，本切片不修、不宣称消除，另立登记在 21.21 核验处理。D3 大规格 v22→v23 口径保留为其批准时历史陈述，本轮不改。D4 并入保留归 21.10。其余 U1–U7 全部采纳。
- **来源需求：**用户 2026-11-27 指令「继续完成21.05 / 21.06， 21.07 / 21.08。 然后解决待核验问题。」；用户随后明确选择「完整依赖链」推进，并授权存档版本 v25→v26 升级与逐级迁移。本切片是外交链第一片：`21.09` 停战协议。
- **任务性质：**仅定义 `21.09` 停战的任务级实现要求与验收边界；MUST NOT 创设或改写游戏规则。行为权威始终为 `docs/rules/`，本规格只把权威规则落到当前代码的字段、命令、结算与测试入口。
- **与大规格的关系：**已 Approved 的 `spec/diplomacy-remaining-gaps-21-07-to-21-10.md` 是 `21.07`–`21.10` 的既有权威规格，其 §2「永久条约、停战与出征」、§数据契约与迁移、§验收用例 4/12/13 是本切片 `21.09` 停战行为要求的依据来源。本切片**只落该大规格中的 21.09 部分**，且**不继承其过期版本口径**（大规格 `:13`、`:88` 的 v22→v23 是其批准时历史陈述）；本切片 MUST 采用当前 v25→v26。本规格不修改大规格；冲突时以本规格的显式裁定为准并向 Orchestrator 记录（见 §5 U1）。
- **与前置切片的关系：**`spec/diplomacy-proposal-types-21-07.md`（Approved）已把 `Proposal.action` 扩为六类并确定英文词表与行动理由；本规格沿用其 `truce` 词表与「新三类第 7 日过渡安全拒绝」基线，把 `truce` 从过渡态改为按规则生成停战，MUST NOT 改写其余五类提议的既有行为。
- **权威来源：**
  - 游戏规则：`docs/rules/05_diplomacy.md` §1、§2、§3、§4、§5、§6、§7、§9、§12；`docs/rules/04_military.md` §1；日期推进遵循 `docs/rules/01_time.md` §4、§7–§8（本规格不重新定义结算顺序）。
  - 实现契约：`docs/implementation/03_data_contract.md` §1（`:21` 当前版本 25）、§2.5（`:132`–`:133`）、§2.8（`:169`、`:174` `truces` 词表）、§3、§4、§5（`:270` 24→25）、§6.6；`docs/implementation/01_architecture.md` §3.1、§6.3。
  - 项目约定：`.github/copilot-instructions.md` §工作规则、§已批准规格工作流、§规格文档写作规则；`spec/README.md`；`.github/agents/designer.agent.md`；`.github/authorization-scope.md`。
- **追踪 ID：**`R-DIP-003`（条约、停战与出征限制，主 ID）；`UI-DIP-001`（常驻外交入口，`docs/design/02_ui.md:310`）；`A-DIP-002`–`A-DIP-007` 中与停战相关的出征/文书登记；`F-DIP-001`–`F-DIP-005` 中与第 7 日回应、出征约束相关的流程登记。大规格其余 ID 由后续切片消费，本规格不扩大。
- **适用模块：**`src/simulation/liubiao196.ts`（状态类型、版本与迁移、加载校验、发起去重、NPC 回应、每日结算、出征限制、只读预览/查询 helper）；`src/Liubiao196.tsx`（现有外交文书区最小接入）；测试入口为 `tests/liubiao196.test.ts`、`tests/liubiao196-ui.test.tsx`，必要时 `e2e/mvp.spec.ts`。本规格不指定实现细节，Developer 以当前源码为准。

## §1 权威规则锚点与玩法数值来源

`docs/rules/` 是游戏行为唯一权威。下表逐条给出本切片消费的条款；表中数字均来自权威规则，**不是本规格创设的新数值**。凡需实现的数值 MUST 引用本表，MUST NOT 在 UI 或日志中另造副本。

| 规则位置 | 内容摘要 | 本切片落点 |
|---|---|---|
| `docs/rules/05_diplomacy.md:9`、`:17` | 提议恰六类；停战 MUST NOT 视为条约，条约永久、停战有期限 | FR-1 的 `truces` 与 `Treaty.kind` 分离；`truce` 为既有第六类提议，不新增第七类 |
| `05_diplomacy.md:15` | 同类条约 / 同类未到期协议 / 同类待回应提议存在时，新同类提议 MUST 拒绝 | FR-3 停战发起去重（同类未到期停战与同类 pending 停战提议） |
| `05_diplomacy.md:16`、`:21`–`:24` | 提议记录发起方/接受方/类型/发起日/到期日/剩余天数；初始 31 日；每日减 1；归 0 作废 | FR-4/FR-5 沿用既有提议期限与倒计时，不改写 |
| `05_diplomacy.md:28`–`:31` | 第 7 日（剩余天数首次为 24）在每日结算第 9 步恰好回应一次；无存活接受方跳过 | FR-4/FR-5；回应时点沿用既有 `resolveNpcDiplomacy`，本切片不改第 7 日判定 |
| `05_diplomacy.md:35`–`:36`、`:40`、`:47` | 在途互攻与已有同类条约的共同拒绝条件；停战接受不受方针影响；接受立即生成停战、生效日为回应当日 | FR-4 停战接受分支与生效日 |
| `05_diplomacy.md:51`–`:55` | 求和/结盟只约束 NPC 选敌、不阻止玩家主动出征；条约永久；停战不适用永久条款 | FR-6 区分永久条约限制与停战限制；本切片不修既有求和/结盟实现差异（§11 D2） |
| `05_diplomacy.md:59`–`:60` | 发出/回应/撤回各产生一条通知并暂停；超期作废只写日志 | FR-4/FR-5 沿用回应通知语义；生效日志不额外暂停（U3） |
| `05_diplomacy.md:64` | 停战初始 60 日、生效日为回应当日、失效日=生效日+60 | FR-1/FR-2/FR-4/FR-5；**直接来自权威规则，非推断** |
| `05_diplomacy.md:65`–`:67` | 停战期内双方不得向对方城市出征、玩家命令失败且状态不变；不阻止调兵/第三方出征/外交提议；不改变永久条约 | FR-6、FR-8 |
| `05_diplomacy.md:68` | 每日结算第 1 步递减停战剩余天数，减为 0 立即失效 | FR-5；以失效日为准 |
| `05_diplomacy.md:69` | 同一对势力至多一条未到期停战；已存在时新停战提议在发起阶段拒绝 | FR-2 唯一键、FR-3 去重 |
| `05_diplomacy.md:70` | 停战生效与失效各写一条日志；生效与失效均不产生暂停通知 | FR-4/FR-5；MUST NOT 为生效或失效追加暂停通知 |
| `05_diplomacy.md:88` | 劝降成功时目标与第三方停战不解除、剩余天数继续递减 | 本切片不实现劝降并入（§9 O2），MUST NOT 声称已实现；MUST NOT 借本切片新增删除停战的路径 |
| `05_diplomacy.md:129`、`:130` | 验收用例 8：196-01-01 发起停战、196-01-08 回应接受后剩余 60、失效日期示例写 196-03-09；用例 9：期内玩家出征失败且状态不变，失效当日之后可出击。**该示例日期与 §7:64「失效日=生效日+60」在 196 闰年下相差一天（公式得 196-03-08），经 Orchestrator 裁定采用公式口径，见 D5；测试按 196-03-08。** | TC-3、TC-5、TC-7、TC-8 |
| `docs/rules/04_military.md:11` | 目标城市所属势力与发起方存在未到期停战时，出征命令 MUST 失败 | FR-6、TC-7 |
| `docs/implementation/03_data_contract.md:21`、`:174`、`:257`–`:270` | 当前版本 25；`truces` 顶层词表；结构变更递增 version 并逐级迁移 | FR-1/FR-2、§6 |

**玩法数值/参数状态表**（本切片涉及的每个数值都在此登记）：

| 数值 | 含义 | 状态与来源 |
|---|---|---|
| `60` | 停战初始剩余天数与有效期 | **来自权威规则** `docs/rules/05_diplomacy.md:64`（§7），非 `[状态: 推断]`；失效日 = 生效日 + 60 同条明文 |
| `31`、第 `7` 日、剩余 `24` | 提议期限与唯一回应时点 | **来自权威规则** `05_diplomacy.md:21`、`:29`（§2/§3），沿用既有实现，非推断 |
| `0` | 剩余天数归零即失效/作废 | **来自权威规则** `05_diplomacy.md:23`、`:68`，非推断 |
| 每日结算第 `1` 步 / 第 `9` 步 | 递减与回应时点 | **来自权威规则** `05_diplomacy.md:29`、`:68`，非推断 |
| 双方势力 ID 按字典序规范化 | `truces` 存储唯一键 | `[状态: 推断][依据: docs/implementation/03_data_contract.md:180 既有外交势力对字典序口径；规则只要求「同一对势力至多一条」，未指定存储顺序]` |
| 手写单一带类型常量承载 `60` | 模拟与 UI 共用，不新增生成器 | `[状态: 推断]` 的实现落地方式；权威数值仍来自 §7；登记为 `docs/tasks/18`「无文档读取/生成入口」差异延续，**MUST NOT 宣称差异已消除**（见 U5） |

## §2 当前代码事实（Designer 只读核对；Developer 以源码为准）

| 位置 | 事实 |
|---|---|
| `src/simulation/liubiao196.ts:148`、`:929`、`:4332`–`:4334` | `Liubiao196State.version: 25`；读档白名单为 4–25；`saveVersion` 先捕获再把 `parsed.version = 25` |
| `:89`–`:101` | `liubiao196DiplomacyActions` 已为六类（含 `truce`）；`Liubiao196Proposal.action` 六值，`status` 为 `pending/withdrawn/expired/accepted/rejected` |
| `:140`–`:142`、`:147`–`:160` | `Liubiao196Treaty.kind` 仍仅 `alliance/peace/marriage`；`Liubiao196State` 顶层无 `truces`，仅有 `proposals` / `treaties` 等 |
| `:209`–`:237` | `Liubiao196Command` 含 `propose-diplomacy`、`withdraw-diplomacy`、`respond-diplomacy`、`launch-campaign`、`advance-day`；`respond-diplomacy` 当前恒 `fail` |
| `:3804`–`:3828` | `propose-diplomacy` 已有「同类条约 / 同类 pending 提议」去重，但 `treaty.kind === action` 对 `truce` 永不命中；需新增未到期停战去重 |
| `:3829`–`:3834` | `withdraw-diplomacy` 只写 `status='withdrawn'` 与一条 log |
| `:2868`–`:2916` | `resolveNpcDiplomacy` 第 7 日回应：三类接受生成条约，`truce`/`submission`/`aid` 走 `accepted=false` 原子拒绝（21.07 U3 过渡态）；`actionName` 六类标签已就绪 |
| `:3452`–`:3524` | `advanceDay`：第 1 步递减 `campaigns`/`transfers`/`personTransfers`/`proposals`（`:3467`–`:3471`）；`:3499` 调用 `resolveNpcDiplomacy`；无停战递减 |
| `:521`–`:525` | `hasNonAggressionAgreement` 仅检查 `treaties` 中 `kind !== 'marriage'`，供 `launch-campaign`（`:3750`）与 NPC 选敌（`:2702`、`:3078`、`:3293`、`:3381`）共用 |
| `:3743`–`:3767` | `launch-campaign` 校验失败走 `fail()` 抛错，成功前不改状态；出征限制检查在扣兵/扣粮之前 |
| `:4902`–`:4935` | 读档校验：`proposals` 六类 action 白名单与期限一致性；`treaties` 三类 kind 白名单、`kind` 键唯一；尚无 `truces` 校验 |
| `:4575`–`:4581`、`:4999`–`:5003` | `saveVersion < 25` 注入 `developmentFocus: null`；`saveVersion < 18` 的最终迁移分支写 `version: 25`；均须在升 26 后同步为 26 的口径 |
| `:4236`–`:4257` | `getLiubiao196ProposalPreview` 只读派生六类资格与中文禁用原因；停战去重需在此同步 |
| `src/Liubiao196.tsx:1680`–`:1696` | 现有「外交文书」`<details>` 列出 `state.proposals` 与状态/剩余天数；无 `truces` 显示 |
| `docs/implementation/03_data_contract.md:21`、`:132`、`:169`、`:174`、`:270` | 现行版本 25；`Proposal.action` 六类；`truces` 仍登记为「尚未完整建模」；24→25 迁移契约 |

## §3 功能要求（FR，MUST 条款）

### FR-1 顶层 `truces` 与版本升级（对应范围 1）

- `Liubiao196State` MUST 新增顶层只读数组 `truces: readonly Liubiao196Truce[]`；每条记录 MUST 含且仅需含：双方势力 ID（规范化有序对）、`effectiveDate`（生效日）、`expiresDate`（失效日）、`remainingDays`（剩余天数）。字段名与形状由 Developer 定，但 MUST 可被整档校验唯一确定；本规格称该双势力键为 `(factionAId, factionBId)`。
- 双方势力 ID MUST 按字典序规范化存储（`factionAId < factionBId`），且 MUST 均引用现存势力、互不相同。`[状态: 推断]` 的规范化顺序依据见 §1 数值表。
- `Liubiao196State.version` MUST 从 25 升为 26；新局初值 `truces: []`；读档接受 4–26，4–25 全部迁移路径 MUST 逐级到 26，MUST NOT 跳过或重写既有迁移。
- `truces` MUST NOT 写入 `treaties`，`Treaty.kind` MUST 仍仅三类；停战 MUST NOT 以任何形式成为第七种提议或第七种永久条约。
- 60 日与失效日计算 MUST 直接取 §1 规则锚点；实现可用单一带类型常量承载，但该常量 MUST NOT 被宣称为文档读取/生成入口（U5）。

### FR-2 `truces` 读档校验（对应范围 2）

反序列化时，对 `truces` MUST 执行整档校验，任一失败 MUST 整档拒绝且当前运行状态不变：

- `truces` MUST 为数组；v26 原生存档缺该字段 MUST 拒绝，MUST NOT 静默补 `[]`。
- 每条记录 MUST 为合法对象，双方势力 ID 为现存且不同的势力、按字典序规范化；同一对势力 MUST 至多一条。
- `effectiveDate` / `expiresDate` MUST 为合法日期且 `effectiveDate <= 当前日期`；`expiresDate` MUST 等于 `effectiveDate + 60`（§7）且 MUST 严格晚于当前日期；`remainingDays` MUST 为整数且等于 `expiresDate - 当前日期`，因此有效停战 `>= 1`。
- 剩余天数已归零或 `expiresDate <= 当前日期` 的停战 MUST NOT 存在于规范状态（到期即由 FR-5 在第 1 步移除），此类存档 MUST 整档拒绝；重复键 MUST 拒绝。
- 校验 MUST NOT 把停战并入 `treaties` 的条约一致性检查；永久条约与停战可共存，MUST NOT 因共存而拒绝。
- 迁移注入 `truces: []` 时 MUST NOT 推断任何历史停战；迁移与加载 MUST NOT 改变 `rngState`、日期、`log`、`notifications`、资源、提议、条约、情报与既有行为数据。

### FR-3 停战提议发起去重（对应范围 6）

- `propose-diplomacy` 在 `action === 'truce'` 时，除既有发起校验外 MUST 原子拒绝下列任一情形：双方已有未到期 `truces` 记录；或已有双方同类型的 `status === 'pending'` 停战提议（既有 pending 去重已覆盖后者，MUST 复用而非另造语义）。
- 去重判断 MUST 双向识别势力对（不依赖发起方向），并与 FR-2 的有序对规范化一致。
- 任一拒绝 MUST 保持规范状态深度不变（资源、提议、条约、`truces`、`log`、`notifications`、`personMemories`、`rngState`、日期均不变）。
- `getLiubiao196ProposalPreview` MUST 对停战同步给出「已有未到期停战」的中文禁用原因；helper MUST 只读，调用前后规范状态深度相等。

### FR-4 第 7 日接受生成停战（对应范围 3）

- `resolveNpcDiplomacy` MUST 把 `truce` 从 21.07 的过渡拒绝分支改为按 `docs/rules/05_diplomacy.md` §4 判定：无在途互攻、无同类已生效条约时 MUST 被接受；停战不是条约，§4 的同类条约条件对停战提议不触发；接受方方针 MUST NOT 影响停战判定（与结盟不同）。
- 接受 MUST 在同一步生成一条 `truces` 记录：`effectiveDate = 回应当日`、`expiresDate = 回应当日 + 60`、`remainingDays = 60`，双方 ID 按 FR-1 规范化；生效日 MUST 为回应当日，MUST NOT 顺延。
- 接受 MUST 写一条停战生效日志；该日志 MUST 为纯 `log`，MUST NOT 因生成停战而追加第二条通知或产生暂停（U3）。回应通知本身的 pause 语义按 `05_diplomacy.md` §6 与 §12 用例 7 保持。
- 生成前 MUST 检查同一对势力无未到期停战；已存在时 MUST NOT 生成第二条（§7 不变量的防御性保护）。
- 拒绝分支 MUST 保持规则与既有行为：`status='rejected'`、恰好一条回应通知与日志、一条 `eventType: 'proposal'` 记忆；MUST NOT 生成 `truces`、条约、资源、并入或好感变化。
- 无存活接受方时 MUST 跳过回应并继续倒计时至作废（§3），MUST NOT 生成停战。

### FR-5 每日递减与失效（对应范围 4）

- `advanceDay` MUST 在每日结算第 1 步递减每条有效 `truces` 的 `remainingDays` 1 日（与既有第 1 步递减同处）。
- `remainingDays` 减为 0 MUST 立即失效：从 `truces` 移除该条，并写一条失效日志；MUST NOT 产生通知或暂停，MUST NOT 改写 `treaties`、提议或其他状态。
- 失效 MUST 以 `expiresDate` 为准；通过 FR-2 校验的状态当前日期必严格早于 `expiresDate`，第 1 步递减使 `remainingDays` 归零的当日 MUST 同时满足「当前日期 == `expiresDate`」并移除该条，MUST NOT 留下归零残留。
- 递减 MUST 保持确定性：同一状态与 RNG 推进一天得到相同结果；MUST NOT 因读档、1×/2× 速度或 UI 重新打开改变失效日。

### FR-6 出征限制：玩家与 NPC（对应范围 5）

- 玩家 `launch-campaign` 命令的目标城市所属势力与本方存在有效停战时 MUST 失败，且规范状态深度不变；检查 MUST 发生在扣兵、扣粮、写入在途出征之前（复用现有 `fail()` 原子路径）。
- NPC 目标选择 MUST 同样避开停战对方城市；现有四处选敌入口（§2 所列 `hasNonAggressionAgreement` 调用点）MUST 以同一停战判据收窄，保证双方对称。
- 停战 MUST NOT 阻止 `move-garrison`（调兵）、向第三方出征、任何外交提议的发起与回应，也 MUST NOT 改变既有求和/结盟/联姻永久条约。
- 停战判据 MUST 独立于既有 `hasNonAggressionAgreement` 的永久条约语义；本切片 MUST NOT 修改永久条约对玩家/NPC 的既有行为（既有差异见 §11 D2）。

### FR-7 存档往返与读档后继续递减（对应范围 7）

- 成功生成的停战 MUST 随存档写出、读回后字段值完全一致；存读往返 MUST 通过 v26 整档校验。
- 读档后继续 `advance-day` MUST 从第 1 步接着递减，并在原 `expiresDate` 当日失效、写失效日志；不得重置为 60 或重新生成日志。
- 往返 MUST NOT 改变 RNG、日期、日志顺序、通知、情报与资源；除 `truces` 外状态深度一致。

### FR-8 UI 最小接入（对应范围 8）

- `src/Liubiao196.tsx` 现有「外交文书」区 MUST 可区分查看永久条约与有限停战：停战条目 MUST 显示双方势力与剩余天数（并可显示失效日），标签 MUST 明确为「停战」而非「条约」。
- 显示 MUST 从 `state.truces` 派生，不引入新的玩法数值副本；UI MUST NOT 新增超出既有设计形态的菜单、按钮或权限入口。
- 停战发起入口沿用 `spec/diplomacy-proposal-types-21-07.md` 的六类列表与 `getLiubiao196ProposalPreview` 禁用原因；不必为停战新增独立菜单。

## §4 UI / 数据 / 边界

- **UI 行为：**见 FR-8。仅在现有外交文书 `<details>` 内增加停战条目；不新增快捷键、弹窗或独立面板。停战与永久条约分组/标签可辨，显示剩余天数。
- **数据/状态行为：**见 FR-1、FR-2、FR-7。新增顶层 `truces`，v25→v26 迁移注入空数组；停战生成/失效为原子状态转换；永久条约结构不变。
- **边界与拒绝：**
  - 已有未到期停战或同类 pending 停战提议时发起停战 → 发起阶段拒绝，状态不变（FR-3）。
  - 在途互攻时第 7 日停战回应 → 按 §4 拒绝，不生成停战（FR-4）。
  - 接受方无存活人物 → 跳过回应、继续作废（FR-4）。
  - 停战期内玩家向对方城市出征 → 原子拒绝，状态不变（FR-6）。
  - 调兵、第三方出征、外交提议 → 不受停战影响（FR-6）。
  - 失效日当日第 1 步 → 递减至 0 并移除、写日志、不暂停（FR-5）。
  - v26 存档缺 `truces`、非法引用/日期/重复键 → 整档拒绝、当前状态不变（FR-2）。
- **不适用项（Not applicable）：**
  - **多发起方/多剧本外交矩阵：**Not applicable。规则 §1:13 限定只能玩家势力向其他国家势力发起，本切片沿用既有 `liu-biao` 发起与 NPC 回应路径，不扩展发起方或剧本。
  - **独立的新菜单/快捷键/权限：**Not applicable。本切片只做现有外交 UI 最小接入，不新增设计形态外的入口。
  - **完整身份/俘虏/记忆联动：**Not applicable。属 `21.13`/`21.17`/`21.18`/`21.20`，本切片不消费这些字段。
  - **会话证据与命令授权计划：**Not applicable。本规格不要求捕获、自检或指纹工件；Orchestrator 在执行门禁时按其工作流另行声明精确命令与工件路径。
  - **规则层编辑：**Not applicable。`docs/rules/` 为权威，本切片不改写任何规则条文或验收用例。

## §5 关键裁定（U 项）

| ID | 议题 | 裁定 | 依据与理由 |
|---|---|---|---|
| **U1** | 大规格 v22→v23 vs 现行 v25 | **采用现行 v25→v26。** 大规格的版本陈述是其批准时历史事实，已过期；现行源码 `version: 25`、数据契约 `:21`/`:270` 一致。本规格不修改大规格，只继承其 21.09 行为要求；MUST NOT 伪造 v23 或复用其迁移编号。 | `src/simulation/liubiao196.ts:148`；`03_data_contract.md:21`、`:270`；`copilot-instructions.md` 规则/实现分层 |
| **U2** | `truces` 记录字段与规范化 | 用独立顶层字段，双方 ID 字典序规范化；唯一键为该有序对；每条含生效日、失效日、剩余天数。`treaty.kind` 保持三类。 | 规则 §1:17、§7:69；`03_data_contract.md:174`、`:180`；§1 数值表标 `[状态: 推断]` |
| **U3** | §6/§12 用例 7 的「回应暂停」与 §7 的「生效不暂停」 | **分层解释：**第 7 日回应通知仍按 §6/§12 用例 7 暂停；「停战生效 MUST 不产生暂停通知」指停战生效这一事件本身只写日志、MUST NOT 追加第二条通知或改变既有回应通知的 pause 语义。两者同属一条规则文件，按「特定事件不新增暂停」与「回应仍暂停」并存解释。若 Orchestrator 要求按字面「接受当日零暂停」，须显式裁定后再改规格。见 §11 D1。 | `05_diplomacy.md:59`、`:70`、`:129`；大规格 §验收 7 |
| **U4** | 停战限制与永久条约限制的实现关系 | 新增独立停战判据并接入玩家出征与 NPC 选敌；MUST NOT 修改 `hasNonAggressionAgreement` 对永久条约的既有语义，MUST NOT 借本切片修正永久条约对玩家的既有差异（§11 D2）。 | 规则 §5:53、§7:65；源码 `:521`、`:3750`；范围 5 只要求停战约束双方 |
| **U5** | 60 日参数来源 | 数值直接来自 §7:64，非推断；实现以单一带类型常量承载，MUST NOT 新建生成器或改 `package.json`。登记为 `docs/tasks/18`「无文档读取/生成入口」差异延续，MUST NOT 宣称已消除。 | `copilot-instructions.md` 运行代码数值规则；`docs/tasks/18` §2.4.7–§2.4.8；源码 `:166`–`:184` 既有同类常量惯例 |
| **U6** | 劝降并入时停战保留（§9:88） | 属 `21.10`。本切片 MUST NOT 实现劝降，也 MUST NOT 新增任何删除 `truces` 的路径；MUST NOT 声称并入保留已验证。 | 规则 §9:88；§9 Out-of-Scope O2 |
| **U7** | 回应当步已有停战的防御处理 | 发起去重（FR-3）在合法路径上已排除重复；回应当步再检查一次，已有未到期停战时必须原子拒绝、不生成第二条，以维持 §7:69 不变量。属不变量保护，非新玩法。 | 规则 §7:69；FR-4 |

## §6 数据契约与迁移

- **字段：**新增顶层 `truces`（`readonly Liubiao196Truce[]`）。每条形如「规范化势力对 + 生效日 + 失效日 + 剩余天数」；唯一键为 `(factionAId, factionBId)`；有序对按字典序。`version` 25→26。
- **不变量影响：**新增「同一对至多一条未到期停战」「`expiresDate = effectiveDate + 60`」「有效停战 `remainingDays = expiresDate - 当前日期` 且 `>= 1`」「到期即移除且只写一条日志」「停战与永久条约分离、可共存」「引用闭包与日期合法」。全局引用闭包、资源非负、时间单调、决定性、提议唯一性、条约一致性均保持。
- **迁移方案（25→26）：**读档接受 4–26；对 `saveVersion < 26` 的所有旧档显式注入 `truces: []`；v4–v25 先经完整既有迁移链到 25 再执行本步，MUST NOT 跳过或重写旧迁移；`saveVersion < 18` 的最终迁移分支写 `version: 26`。迁移后重跑完整 v26 校验。MUST NOT 推断历史停战。迁移/加载 MUST NOT 改 RNG、日期、日志、通知、资源、城市、人物、提议、条约、情报。
- **失败策略：**v26 原生存档缺 `truces`、`truces` 非数组、非法引用/日期/重复键/归零残留 MUST 整档拒绝，当前状态不变，MUST NOT 部分载入。不存在自动回滚写回。
- **测试覆盖：**至少 1 个迁移成功用例、1 个 v26 缺字段整档拒绝用例、1 个 v4/v25 逐级迁移用例；见 TC-1/TC-2/TC-10。
- **文档联动（由 Orchestrator 后续执行，本轮 MUST NOT 编辑）：**`docs/implementation/03_data_contract.md`（§1 版本、§2.5、§2.8、§5 迁移、§6 变更记录）、`docs/implementation/01_architecture.md`（字段表与版本号）、`docs/implementation/02_rule_map.md`（`R-DIP-003` 行）、`docs/design/02_ui.md`（`UI-DIP-001` 停战显示）、`docs/tasks/21_remaining_gaps.md`（`21.09` 单独状态）、`docs/tasks/18_document_numeric_sources.md`（登记 60 日常量差异延续）。**大规格不修改**；`docs/rules/` 不修改。

## §7 验收标准（AC）与具体测试用例

每项 AC 均须有模拟测试；UI 项须有 UI 测试；至少一条 E2E 覆盖从 UI 发起停战到跨第 7 日生效。规则数字仅来自 §1 引用，不构成本规格新规则来源。「状态深度相等」指规范状态全字段结构化相等。

| AC | 验收标准 | 对应用例 |
|---|---|---|
| **AC-1** | v25→v26 迁移：旧档读入后 `version=26` 且每条旧档 `truces=[]`，其余字段/顺序/RNG/日志/通知不变；4–25 全链路逐级到 26 | TC-1 |
| **AC-2** | v26 `truces` 读档校验：形状、引用、有序对、日期一致、无归零残留、同一对唯一、不与条约混同；非法即整档拒绝且状态不变 | TC-2 |
| **AC-3** | 停战提议发起去重：已有未到期停战或同类 pending 停战提议时发起 MUST 拒绝且状态深度不变；只读预览同步禁用原因 | TC-3 |
| **AC-4** | 第 7 日接受生成停战：196-01-01 发起、196-01-08 接受后 `remainingDays=60`、`expiresDate=196-03-08`（§7:64 公式口径，D5）、生效日为 196-01-08；生效只写日志、无额外暂停通知 | TC-4 |
| **AC-5** | 接受判定：无在途互攻时接受（停战无同类条约），方针不影响停战；在途互攻时按 §4 拒绝，不生成停战 | TC-5 |
| **AC-6** | 每日第 1 步递减：逐日递减至 0、失效日当日移除并写一条失效日志、无暂停；以 `expiresDate` 为准 | TC-6 |
| **AC-7** | 玩家出征原子拒绝：停战期内向对方城市 `launch-campaign` 失败且状态深度不变；失效当日起可出击；调兵/第三方出征/外交提议不受阻 | TC-7 |
| **AC-8** | NPC 选敌遵守停战：四处选敌路径均不把停战对方城市选为目标；永久条约语义不变 | TC-8 |
| **AC-9** | 存档往返保留 `truces`；读档后继续递减并在原失效日失效 | TC-9 |
| **AC-10** | 永久条约与停战区分：停战不写入 `treaties`、`Treaty.kind` 仍三类；与永久条约共存不改变后者；不新增第七种提议 | TC-10 |
| **AC-11** | 无存活接受方跳过回应、提议继续倒计时至作废、不生成停战 | TC-11 |
| **AC-12** | UI 区分查看永久条约与有限停战并显示剩余天数；无新增菜单；发起入口沿用六类与禁用原因 | TC-12 |

**具体测试用例（正常 / 边界 / 拒绝）：**

| 用例 | 类型 | 前置 / 输入 | 预期 |
|---|---|---|---|
| **TC-1** | 正常（迁移） | 取 v25 有效存档，含城市发展方向与既有提议/条约，调用反序列化 | `version=26`、`truces=[]`；其他字段、RNG、日志、通知、资源与顺序不变；另取 v4 与 v24 各一条沿既有链升 26 且各自注入 `truces=[]` |
| **TC-2** | 拒绝（校验） | 构造 v26 档：缺 `truces`；非数组；非法/悬挂势力 ID；端点相等或非字典序；`expiresDate ≠ effectiveDate+60`；`expiresDate <= 当前日期`；`remainingDays` 与失效日不一致；归零残留；同一对两条；把停战写成 `Treaty.kind='truce'` | 每种均整档拒绝、抛错明确、当前状态不变；合法 v26 档（含与永久条约共存）通过 |
| **TC-3** | 拒绝（发起） | 先生成对曹操的未到期停战再发同类提议；另构造同类 pending 停战提议再发同类提议；反向势力对也测一次 | 发起失败、状态深度不变；`getLiubiao196ProposalPreview` 显示「已有未到期停战」禁用原因，调用前后状态深度相等；不同类提议仍可发起 |
| **TC-4** | 正常（生效） | 196-01-01 发起 `truce`，推进至 196-01-08（剩余 24） | 提议 `accepted`；生成一条 `truces`，`effectiveDate=196-01-08`、`expiresDate=196-03-08`（§7:64 +60 日、196 闰年，D5）、`remainingDays=60`；恰好一条生效 log；不因生成停战追加第二条通知/暂停；既有回应通知按 §6 保持 |
| **TC-5** | 正常/拒绝（判定） | 无互攻时接受；构造双方互攻；接受方为「霸道」；无存活接受方 | 前者接受并生成停战；互攻时拒绝且不生成；霸道方针不阻止停战接受；无存活接受方到作废不生成（详见 TC-11）；停战无同类条约，§4 同类条约条件不触发 |
| **TC-6** | 正常/边界（递减） | 从 TC-4 状态逐日推进至 196-03-07，再推进至 196-03-08 | 每日剩余天数依次 59…1；196-03-08 第 1 步归 0 即移除、写一条失效 log、无通知/暂停；196-03-08 起不再阻止出征；日期/RNG 变化符合既有推进规则 |
| **TC-7** | 拒绝/正常（出征） | 停战期内玩家对停战对方城市发 `launch-campaign`；同时发 `move-garrison`、对第三方 `launch-campaign`、`propose-diplomacy` | 前者失败且状态深度相等（守军、粮草、在途、日志、通知、RNG 不变）；其余三项按原有规则成功/判定，不受停战影响；失效后同类出征成功 |
| **TC-8** | 正常（NPC） | 构造停战对方城市为 NPC 唯一可选目标；另造仅有永久条约与第三方目标的场景 | NPC 不选停战对方城市；求和/结盟仍只约束 NPC 选敌、玩家主动出征的既有行为未被本切片改变；停战不阻止外交提议 |
| **TC-9** | 正常（往返） | 生成停战后序列化再反序列化，随后 `advance-day` 至失效日 | 往返后 `truces` 字段逐项一致、通过 v26 校验；读档后从第 1 步继续递减并在原失效日失效、只写一次失效 log；RNG 与其余状态一致 |
| **TC-10** | 边界（分离） | 同时存在求和/结盟/联姻条约与一条有效停战；检查 `treaties`、`Proposal.action`、`Treaty.kind` | 停战只在 `truces`；`treaties` 仍三类且不变；无第七种提议；断交（若被测）不删除停战 |
| **TC-11** | 边界（跳过） | 接受方势力君主无存活人物时发起停战 | 第 7 日不回应、不生成停战；提议继续倒计时，196-02-01 归 0 作废、只写日志不暂停 |
| **TC-12** | 正常（UI/E2E） | UI 打开外交文书；从 UI 发起停战并推进至第 7 日；检查停战条目 | 文书区分「永久条约」与「停战」，停战显示双方与剩余天数；发起前禁用原因正确；无新增菜单；至少一条 E2E 完成发起→生效→剩余天数显示 |

**覆盖映射说明：**AC-1/AC-2/AC-9 覆盖 v26 迁移与往返；AC-4/AC-6 覆盖生效/失效日志不暂停；AC-7 覆盖出征拒绝原子性；AC-3 覆盖同类去重；AC-6/AC-9 覆盖读档继续递减；AC-5/AC-11 覆盖接受/拒绝边界；AC-8/AC-10/AC-12 覆盖双方对称、永久条约分离与 UI。

## §8 验证（validation）

本切片改动状态 schema、版本/迁移、加载校验、每日结算、命令路径与 UI，四项目前 `package.json` 脚本均适用：

- `npm run typecheck`：验证 `Liubiao196State.version: 26`、`truces` 类型与命令/helper 的静态一致性。
- `npm test`：验证 FR-1–FR-7 的模拟、迁移、校验、往返与原子拒绝；主入口 `tests/liubiao196.test.ts`。
- `npm run build`：验证 UI 接入无构建期问题（`src/Liubiao196.tsx`）。
- `npm run test:e2e`：验证 UI 发起→第七日生效→剩余天数显示的完整交互；入口 `e2e/mvp.spec.ts`。

- **pre* 生成钩子注意：**`pretypecheck`、`pretest`、`prebuild`、`pretest:e2e` 均调用 `npm run generate:domestic-development-params`（`tsx scripts/generate-domestic-development-params.ts` → `src/simulation/generated/domesticDevelopmentParams.ts`）。本切片 MUST NOT 新增停战参数生成器、MUST NOT 改 `package.json`；验证时须如实归因钩子产生的生成文件，不把生成物误判为本切片改动。
- 项目当前没有 lint 脚本；MUST NOT 假定或新增 lint 工具。类型检查单独通过 MUST NOT 替代模拟、UI、存档往返与 E2E 验证。
- 门禁选择（适用/省略及理由）由 Orchestrator 按已批准规格与风险最终决定；本规格不发明命令、脚本、工具或依赖。

## §9 Out-of-Scope（明确不做）

| # | 留给 | 明确排除内容 |
|---|---|---|
| O1 | `21.08` | 六类回应判定中借兵/劝降的接受条件与后果；本规格只把 `truce` 一类从过渡拒绝改为按规则生成 |
| O2 | `21.10` | 劝降并入/借兵/赠礼/断交结算与冷却；§9:88「劝降成功时停战保留继续递减」不在本切片验证范围 |
| O3 | `21.13`/`21.17`/`21.18`/`21.20` | 完整身份、俘虏、家庭与广泛事件记忆联动 |
| O4 | `tasks/18` | 外交参数生成器；本切片把手写停战 60 日作为单一带类型常量并登记为「无文档读取/生成入口」差异延续，MUST NOT 宣称差异已消除，MUST NOT 改 `package.json` |
| O5 | 其它 | 不改 `docs/rules/`；不改大规格；不做无关重构；不引入框架、状态机、新依赖或第七种提议 |

## §10 闭合边界（MUST NOT）

- MUST NOT 在 Orchestrator 明确批准前以本规格作为实现或验收依据；MUST NOT 由 Designer 自行改为 `Approved`。
- MUST NOT 实现或声称实现 O1–O5 的任何内容；MUST NOT 把本切片汇报为整条 `21.07`–`21.10` 完成、`21.08` 完成或 `tasks/18` 完成。
- MUST NOT 修改 `docs/rules/`、`docs/content/` 或大规格来掩盖冲突；发现新冲突 MUST 停止并报告 Orchestrator。
- MUST NOT 以 `truces` 承载永久条约、以停止递减代替失效日志，或在失效时产生暂停通知。
- Designer 本轮只写本规格文件：MUST NOT 编辑 `src/`、`tests/`、`e2e/`、`docs/`、`package.json` 或其它 `spec/`；MUST NOT 运行任何 npm 命令。

## §11 未决问题与已知差异（上报 Orchestrator，不自行裁定）

- **D1（规则内张力）：**`05_diplomacy.md:59`/§12 用例 7 要求回应产生暂停通知，`:70` 要求停战生效不产生暂停通知。本规格按 U3 作「回应仍暂停、生效不追加第二条通知」的分层解释。若 Orchestrator 要求「接受当日零暂停」的字面口径，须明确裁定后再改规格；在裁定前 Developer MUST NOT 自行选择第三种行为。
- **D2（既有规则/实现差异，本切片不修）：**现行 `src/simulation/liubiao196.ts:521`–`:525` 的 `hasNonAggressionAgreement` 用于 `:3750` 的 `launch-campaign`，会阻止玩家对求和/结盟条约对方出征；而 `05_diplomacy.md:53` 与 §12 用例 6 规定玩家仍可主动出征。本切片按 U4 新增独立停战判据，**不改永久条约的既有行为**，也不声称该差异已消除；建议 Orchestrator 另立任务处理。
- **D3（大规格过期口径）：**大规格 v22→v23 陈述已过期；本切片以 v25→v26 为准，未修改大规格。是否统一修订大规格由 Orchestrator 决定。
- **D4（并入保留）：**§9:88 的停战保留属 `21.10`；本切片未验证该联动，MUST NOT 声称已覆盖。
- **D5（规则内部日期矛盾，Orchestrator 2026-11-27 裁定）：**`docs/rules/05_diplomacy.md` 自身存在冲突：§7:64 规定「失效日期 MUST 为生效日期加 60 日」，而 §12 验收用例 8（`:129`）写 196-01-08 生效、失效 196-03-09。196 年为闰年（`01_time.md:142`，2 月 29 天），从 196-01-08 加 60 日为 **196-03-08**，加 61 日才是 196-03-09。裁定：**采用 §7:64 规范性算法口径，失效日 = 196-03-08**；§12:8 的具体日期视为该验收示例的 off-by-one 笔误，本切片不修改 `docs/rules/` 正文（不满足 gameplay-change 规则修订门槛），仅把规格中照抄该示例的 AC-4/TC-4/TC-6 与 §1 锚点改为 196-03-08 并记录本条。Developer 初轮实现按公式（3/8）、测试按示例（3/9）导致 3 项失败，属规格矛盾暴露而非实现缺陷；规格修正后重跑即可。后续是否修订 `docs/rules/05_diplomacy.md:129` 由 Designer/Orchestrator 另立文档任务决定，本切片 MUST NOT 宣称该规则笔误已修。

**规格修订记录（Orchestrator，2026-11-27）：**本规格在 Developer 首次实现后因 D5 修订了 §1 锚点、AC-4、TC-4、TC-6 的失效日（196-03-09→196-03-08）并新增 D5；修订经 Orchestrator 审阅并明确重新批准，批准 SHA 以修订后文件内容为准（原批准 SHA `817c9361…93e2938d` 对应修订前版本，不再适用）。
