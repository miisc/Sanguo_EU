# 在途撤军 / 召回（Gap 21.04）任务实现规格

- **状态：`Approved`**（Orchestrator 于 2026-11-20 显式批准；U1/U2/U3 已裁定，见 §11 裁定记录）
- **来源需求：**用户本轮自主循环请求「为本轮自主循环最高价值 Gap 创建任务实现规格」；具体缺口为 `docs/tasks/21_remaining_gaps.md:32` 的子任务 `21.04`（在途撤军与召回，状态：待执行）。
- **任务性质：**把已确定的游戏规则整理为可测的任务规格。本规格**不创设、不改写游戏规则**；游戏行为唯一权威是 `docs/rules/04_military.md` §1.2（`:33-46`）、§4（`:80-92`）、§3（`:75-78`），粮草不退依据 `docs/rules/03_economy.md` §6（`:73-80`），君主权限依据 `docs/rules/10_identity.md` §3 与 §1.2:39。
- **追踪 ID：**`R-MIL-005`（`docs/implementation/02_rule_map.md:64`，锚点 `docs/rules/04_military.md` §1.2）；交互 `UI-MIL-003`、动作 `A-MIL-003`、流程 `F-MIL-002`（ID 定义见 `docs/design/02_ui.md`、`docs/design/04_actions.md`、`docs/design/05_flows.md`）。
- **Designer 工具边界：**本轮 Designer 只创建本文件 `spec/recall-campaign-21-04.md`；不修改 `docs/`、`src/`、`tests/`、`e2e/`、`package.json`、其它 `spec/` 或任何状态文件；不委派；不实现代码或测试。
- **零依赖说明：**按 `docs/tasks/21_remaining_gaps.md:32`「实际前提：既有出征生命周期；无需等待战死或被俘系统」。召回是作用于既有 `campaigns` / `cities` 的纯命令，不依赖 `21.05`（战死）、`21.06`（被俘）或其它未决切片。

---

## 1. 权威来源与当前边界

### 1.1 逐条规则锚点（仅引用，不改写）

| 规则锚点 | 本规格对应要求 |
|---|---|
| `docs/rules/04_military.md` §1.2:37 | 撤军只表示部队抵达前的行军中召回，**不是战斗中的撤退**（§1:13 同样限定）。 |
| §1.2:38 | 仅 `remainingDays > 0` 的**己方**在途出征可召回；到达当日（`remainingDays` 降为 0、触发战斗结算的那一天）MUST NOT 召回，该日按 §3 结算。 |
| §1.2:39 | 仅该出征**势力的君主**可下达；部队主将本人 MUST NOT 自行撤军。 |
| §1.2:40 | 成功后部队**立即**返回出发城市并加入该城**可调守军**（三兵种），返程不耗天数；出征实体立即消失。 |
| §1.2:41 | 损失 = `向上取整(撤军时总兵力 × 10 / 100)`；MUST NOT 使返回兵力降为 0，**至少保留 1 人**（损失上限 = 总兵力 − 1）。 |
| §1.2:42 | 损失按 §4 的兵种比例分摊与余数补足规则，在**步兵→骑兵→水军**同一顺序上分摊。 |
| §1.2:43 | **MUST NOT 退还**已扣除的行军粮草（`docs/rules/03_economy.md` §6:78 明确包含「玩家放弃行动」）。 |
| §1.2:44 | 出发城市已不属于该势力时召回**失败**；部队继续行军并按到达日结算。 |
| §1.2:45 | **MUST NOT** 改变目标城、城市归属、动员比例或任何人物状态。 |
| §1.2:46 | **MUST NOT** 产生暂停通知，只写入日志与战报。 |
| §4:89-92 | 伤亡人数 `向上 ceil(该方总兵力 × 伤亡率 / 100)`；先按 `floor(该兵种兵力 × 损失总数 / 总兵力)` 分摊，余数按步→骑→水军补给仍有余量者；一次性扣除。 |
| §1:31 | 部队无每日补给或在途损耗，故召回时总兵力 = 发起时三兵种合计。 |
| `docs/rules/03_economy.md` §6:77-78 | 行军粮草行动开始时扣一次，途中不再扣；已扣粮草不退还。 |
| `docs/rules/10_identity.md` §1、§3 | 君主由势力 `rulerPersonId` 即时推导；权限不足的命令 MUST 失败且状态不变。§3 身份权限表无「撤军」行，故召回权限以 §1.2:39 的明文「该势力君主」为准。 |

### 1.2 通读冲突检查

- Designer 逐条核对 §1.2、§4、§3、`03_economy.md` §6、`10_identity.md` §3，**未发现规则正文之间的直接矛盾**。
- 唯一需要 Orchestrator 澄清的落地解释问题为「战报」的具体承载形态，见 §11 未决问题 **U1**；规格因此保持 `Draft`，Designer 不自行裁决。
- §7 用例 16（`:172`）给出精确数值期望：`1,000 兵出征在第 2 天撤军时，损失 MUST 为 100，出发城可调守军 MUST 增加 900，行军粮草 MUST 不退还；1 兵部队撤军时损失 MUST 为 0`。该期望与 §1.2:41 的 `ceil(总兵力×10/100)` 及「至少保留 1 人」上限自洽：`ceil(1000×0.1)=100`；`ceil(1×0.1)=1` 但被 `总兵力−1=0` 钳制为 0。

---

## 2. 范围

### 2.1 In-Scope（本任务 MUST 完成）

1. 为在途出征新增一条玩家命令（建议类型名 `recall-campaign`，参数至少含 `factionId` 与唯一标识出征实体的 `campaignId`），按 §1.2 逐条实现资格、权限、结算、失败分支与记录。
2. 在现有「战事与行军」/行军标记区域为己方在途出征提供召回入口，按现有 UI 惯例禁用与反馈（§6）。
3. 追加模拟测试、UI 测试，并按需补 E2E；真实调用运行链（`applyLiubiao196Command` / UI dispatch），不以静态断言代替（§9、§10）。
4. 在受影响文档按 `docs/README.md` §6 联动登记（§8），其中 `docs/implementation/02_rule_map.md` 的 `R-MIL-005` 状态由 Developer 在实现完成后按该表三态规则更新；Designer 本轮不改任何文档。

### 2.2 Out-of-Scope / 硬边界（MUST NOT 越界）

- **不新增游戏规则、不改写 `docs/rules/**` 正文**：10% 损失率、至少 1 人、§4 分摊、粮草不退、君主权限等只引用权威规则；实现如需常量，登记为 `docs/tasks/18_document_numeric_sources.md` 既有「手写副本 / 无文档读取生成入口」差异的延续，**MUST NOT** 宣称完成文档读取/生成或把推断冒充已确认。
- **不实现战斗中的撤退**：§1:13、§1.2:37 禁止；不得把召回接入战斗过程、不得改动 `resolveCampaigns` 的战斗结算语义。
- **不实现 `21.05` 战死 / `21.06` 被俘 / `21.13` 完整身份系统**：召回只在命令内按现有君主映射校验权限；不为召回新增身份字段。
- **不新增状态字段、不改存档版本、不写迁移**：召回是纯命令（§7）。命令联合类型新增变体属 TS 类型变更，命令本身不持久化。
- **不改目标城、城市归属、动员比例、人物状态、粮草库存、目标势力条约与情报**；不扩大召回的结算后果（§5 FR-8）。
- **不修复基线失败**：既有 `TS2769`、UI 失败、E2E 历史失败一律保持（见 `docs/tasks/21_remaining_gaps.md` 的门禁记录）；新增 UI 用例 MUST NOT 用 `exact`。
- **不新建 `docs/` 文档层文件**，不改 `docs/content/**`，不改 `package.json` 脚本，不引入框架、状态机或 EventBus。

---

## 3. 受影响模块与依赖

> 以下落点为 Designer 起草阶段只读核对所得，用于定位，**不构成对 Developer 的额外授权**。

| 模块 / 依赖 | 位置（代码事实） | 本任务中的用途 |
|---|---|---|
| 命令联合类型 `Liubiao196Command` | `src/simulation/liubiao196.ts:167-189`（当前 22 种，无 `recall-campaign`） | 新增召回命令变体。 |
| 命令分派 `applyLiubiao196CommandCore` | `src/simulation/liubiao196.ts:2025` 起的线性 `if (command.type === …)` 链；公开入口 `applyLiubiao196Command` 在 `:2465` | 新增召回分支；沿用 `fail()` 原子拒绝与公开入口的 `log` 截断 / 情报刷新语义。 |
| 在途出征实体 `Liubiao196Campaign` | `src/simulation/liubiao196.ts:62-66`，含 `infantry/cavalry/navy/food/remainingDays/trainingAtLaunch` | 按 `campaignId` 定位；读取三兵种与 `remainingDays`；成功后从 `campaigns` 移除。 |
| 战斗结算 `resolveCampaigns` | `src/simulation/liubiao196.ts:956-1035`（`:957` 以 `remainingDays <= 0` 判定到达；`:1003` 战败返兵到 `fromCity`；`:1020-1021` 更新主副将驻地） | **只读参照**：到达日语义、三兵种返兵路径；召回 MUST NOT 走此战斗分支，MUST NOT 写人物字段。 |
| 损失分摊 helper | `proportionalLosses`（`:923-936`，比例分摊 + 余数步→骑→水军补足）、`allocateBattleLosses`（`:949-954`，含 `min(total−1, …)` 保留 1 人语义） | §4 分摊与「至少保留 1 人」的自然复用点；10% 损失率唯一来源为 §1.2:41。 |
| 返兵 helper | `addGarrison` / `addTroops`（`:907-909`） | 成功后把存活三兵种加入出发城 `movableGarrison`。 |
| 粮草扣减先例 | 发起出征 `:2251`（`resources.food - command.food`）；`getLiubiao196CampaignFoodRequirement` | 召回 MUST NOT 反向写 `resources.food`；`campaign.food` 随实体消失仅为记录丢弃。 |
| 君主身份先例 | `launch-campaign` 分支 `:2238`（`state.playerPersonId !== state.rulerPersonId` 判定）与 `faction(...).rulerPersonId` | 召回权限按「该势力君主 = `playerPersonId`」校验（当前 MVP 玩家即刘表君主）。 |
| UI 派发 | `src/Liubiao196.tsx`：军事动作状态 `militaryAction: 'recruit'|'campaign'|'transfer'`（`:167`）；`launch-campaign` 派发（`:654`）、`move-garrison` 派发（`:627`） | 在既有入口派发召回命令；**不新增 `militaryAction` 取值或顶层菜单**。 |
| 在途出征展示 | `campaignMarkers`（`:501-517`，含 `remainingDays`）、地图标记 `aria-label`（`:1172`）、「战事与行军」outliner（`:1374-1378`） | 召回入口的挂载位置与禁用/反馈呈现。 |
| 测试入口 | `tests/liubiao196.test.ts`（模拟）、`tests/liubiao196-ui.test.tsx`（UI）、`e2e/mvp.spec.ts`（E2E） | 覆盖 §10 用例。 |
| 验证脚本 | `package.json:6-18`：`test` / `typecheck` / `build` / `test:e2e`（`pre*` 钩子生成开发参数）；无 `lint` | 见 §12。 |

---

## 4. 功能需求（可测试，FR-*）

### FR-1 召回资格（§1.2:37、:38）

- 召回命令 MUST 只匹配 `campaigns` 中 `factionId === command.factionId`（己方）且 `remainingDays > 0` 的出征实体。
- 到达当日（在 `advanceDay` 中 `remainingDays` 降至 0 并由 `resolveCampaigns` 结算的那一天）的部队 MUST NOT 召回；该出征按 §3 正常结算，召回命令 MUST 失败且不改变规范状态。
- 不存在的 `campaignId`、已结算移除的出征、非己方出征均 MUST 失败且规范状态深度不变。
- 召回 MUST NOT 被当作战斗中的撤退，MUST NOT 中断或改写正在进行的战斗结算。

### FR-2 权限：仅该势力君主（§1.2:39、`10_identity.md` §1、§3）

- 召回 MUST 由 `command.factionId` 对应势力的君主下达：实现校验 `faction(command.factionId).rulerPersonId === state.playerPersonId`（当前 MVP 玩家为刘表君主）。
- 部队主将（或副将）**仅以主将/副将身份** MUST NOT 召回其所在出征；非君主人物提交召回 MUST 失败且状态不变。
- 若玩家人物不是目标势力君主（例如未来身份切换为武将），召回 MUST 失败且状态不变；本任务只做该字段映射校验，不实现 `21.13` 的身份系统。

### FR-3 成功结算：返兵、消失、不耗天数（§1.2:40）

- 成功后 MUST 立即把该出征的**存活三兵种**（按 FR-4/FR-5 扣除损失后）加入 `fromCityId` 对应城市的 `movableGarrison`（步/骑/水军逐兵种相加）。
- 该 `campaign` 实体 MUST 立即从 `campaigns` 移除。
- 返程 MUST NOT 消耗天数：命令 MUST NOT 调用 `advance-day` / `advanceDay`，`date` 与目标城的 `remainingDays` 均不因召回改变。

### FR-4 损失计算（§1.2:41、§7 用例 16）

- 损失总数 MUST 为 `min(总兵力 − 1, ceil(总兵力 × 10 / 100))`，其中总兵力 = 出征 `infantry + cavalry + navy`（§1:31 无在途损耗，等于发起时合计）。
- 「至少保留 1 人」钳制 MUST 覆盖 `ceil` 结果：1 兵部队 `ceil(0.1)=1` 被钳制为 **0**；1000 兵 `ceil(100)=100`（未触及上限）。
- 10% 数值的唯一权威是 `docs/rules/04_military.md` §1.2:41；MUST NOT 另设来源或把该值标为已确认。

### FR-5 损失分摊（§1.2:42、§4:91-92）

- 损失 MUST 按 §4 分摊：`每兵种损失 = floor(损失总数 × 该兵种兵力 / 总兵力)`，差额（余数）按**步兵→骑兵→水军**固定顺序补给仍有余量的兵种，一次性扣除。
- 三兵种各自剩余 MUST ≥ 0；存活合计 MUST = 总兵力 − 损失总数（且 ≥ 1）。
- 分摊 MUST 在下表给出的精确整数结果上可验收（§10 TC-3、TC-4）。

### FR-6 粮草不退（§1.2:43、`03_economy.md` §6:77-78）

- 召回 MUST NOT 向所属势力 `resources.food` 加回任何粮草；发起时已扣的行军粮草保持扣除。
- `campaign.food` 字段随出征实体移除而丢弃，MUST NOT 据此产生退款或资源写入。
- 召回 MUST NOT 再次扣除粮草（§6:77「途中不再扣同批粮草」）。

### FR-7 出发城易主则失败（§1.2:44）

- 若 `city(fromCityId).ownerFactionId !== campaign.factionId`，召回 MUST 失败且规范状态深度不变；该出征 MUST 继续留在 `campaigns` 中，`remainingDays` 不变。
- 该出征后续 MUST 按到达日由既有 `resolveCampaigns` 正常结算（§3），召回失败分支 MUST NOT 改写目标城或触发额外后果。

### FR-8 不变字段（§1.2:45）

- 召回 MUST NOT 改变：目标城及其守军/归属/人口/城防/动员比例、任何城市的 `ownerFactionId`、任何人物的 `status`/`cityId`/健康/官职/所属/关系、势力 `resources`（含粮草与金钱）、条约、提议、情报报告、RNG 状态。
- 主副将的「在途」状态由 `campaigns` 集合派生（`isPersonInTransit`），随实体移除而自动结束；实现 MUST NOT 为此写入任何人物字段（与 `resolveCampaigns:1020-1021` 的战败返城写法严格区分）。

### FR-9 日志与战报、无暂停通知（§1.2:46）

- 召回成功 MUST 追加一条 `log` 记录（含出征标识、主将、出发城与目标城、损失与返回兵力）。
- MUST NOT 新增 `pause: true` 的 `notifications`；MUST NOT 因召回暂停时间。
- 「战报」的具体承载形态见 §11 **U1**：在 Orchestrator 裁定前，Developer 不得自行扩 `Liubiao196BattleReport` 或自行断言召回生成战斗报告；测试对无暂停通知与日志追加做硬断言，对战报形态的断言按 U1 裁定补齐。

### FR-10 原子拒绝与确定性（`copilot-instructions.md` 工作规则第 13 行、`03_data_contract.md` §3）

- 任一前置校验失败（FR-1/FR-2/FR-7 及非法参数）MUST 整笔拒绝，`fail()` 后规范状态（含 `campaigns`、`cities`、`factions.resources`、`persons`、`log`、`notifications`、`rngState`）逐项深度不变。
- 合法执行结果 MUST 只应用 FR-3~FR-6、FR-9 规定的后果，MUST NOT 产生「合法但半结算」状态。
- 决定性：相同初始状态 + 相同命令序列 + 相同 RNG 状态 MUST 产生深度相等状态；召回 MUST NOT 消耗 RNG。

---

## 5. 数据 / 状态行为

- **无 schema 变更、无版本迁移。** Designer 核对 `docs/implementation/03_data_contract.md` §1（`version: 22`）、§2.4 `Campaign`、§5 迁移链与 §6 变更模板后确认：召回不新增/删除/重命名持久化字段，不改 `version`，不引入 `N→N+1` 迁移，不改加载校验结构。若 Developer 在实现中发现确需字段变更，MUST 停止并报告 Orchestrator，由 Designer 重订规格，不得静默补字段。
- **命令不是持久化状态**：在 `Liubiao196Command` 联合类型中新增 `recall-campaign` 变体只影响 TS 类型与分派，不进存档、不触发 `deserializeLiubiao196State` 变更。
- **对 `campaigns` 的影响**：按 `campaignId` 精确移除一条；非己方/不存在/到达日已移除的实体 MUST NOT 被误删。
- **对 `cities[].movableGarrison` 的影响**：仅出发城三兵种按 FR-5 存活结果逐兵种相加；其他城市（含目标城）逐兵种保持原值。
- **对 `factions[].resources` 的影响**：完全不变（FR-6）。
- **对 `log` / `notifications` 的影响**：按 FR-9；`notifications` 既不加暂停项也不加非暂停项（U1 裁定前）。
- **对人物的影响**：无字段写入（FR-8）；`isPersonInTransit` 的派生结果随出征移除而改变，属自然结果而非状态改写。
- **失败原子性**：现状是 `applyLiubiao196Command` 的公开入口在 `fail()` 抛错时不返回新状态，调用方保留原状态；新增分支 MUST 沿用该机制。

---

## 6. UI 行为

- **入口（不新增玩法/菜单）**：在既有「战事与行军」outliner（`src/Liubiao196.tsx:1374-1378`）的己方在途出征条目上，和/或地图行军标记（`campaignMarkers`，`:501-517`；`aria-label` `:1172`）上，提供召回操作按钮，点击派发 `recall-campaign`（携带该 `campaignId`）。MUST NOT 新增 `militaryAction` 的第四种取值，MUST NOT 新增顶层菜单品类。
- **可见/可点条件**：仅当 `campaign.factionId === playerFactionId`、`campaign.remainingDays > 0`、出发城仍属该势力、且玩家为该势力君主时显示/启用。
- **禁用与反馈条件**（沿用现有 UI 惯例写明具体原因，参照 `src/Liubiao196.tsx` 中征募/训练的禁用原因文案形态）：
  - 非己方出征 → 不可用；
  - `remainingDays <= 0` / 到达当日 → 不可用并说明「已到达，按战斗结算」；
  - 出发城已易主 → 不可用并说明「出发城已不属本方」；
  - 玩家非该势力君主 / 以主将身份操作 → 不可用并说明「仅君主可召回」。
- **提交与反馈**：成功按 FR-3/FR-9 生效并在既有日志/战报区域可见；被拒绝时规范状态不变并给出与上述禁用条件一致的原因，区分「提交不合法被拒绝」与「合法执行结果」。
- **不变项**：UI MUST NOT 展示或计算新的玩法数值；损失/返还数字 MUST 来自模拟结算结果，不在 UI 重复计算 10% 或 §4 公式（遵循 `copilot-instructions.md`「UI 不手写玩法数值副本」）。
- **Not applicable**：民生/城市工程/训练入口（`21.01`/`21.02`/`21.03`）、身份动态权限 UI（`21.13`）、战死/被俘 UI（`21.05`/`21.06`）均不属本任务；本任务只改召回相关 UI。

---

## 7. 边界用例

| 编号 | 边界 | MUST / MUST NOT 判定 |
|---|---|---|
| B1 | 1 兵部队 | 损失 `min(1−1, ceil(1×0.1)) = 0`；返还 1 人；粮草不退；§7 用例 16 后半句。 |
| B2 | 到达当日 | `remainingDays` 降为 0、已由 `resolveCampaigns` 结算的那一天，召回 MUST 失败；该出征按 §3 结算；`remainingDays === 1` 且尚未推进日时仍满足 `> 0`，可召回。 |
| B3 | 出发城易主 | 召回 MUST 失败、状态不变；部队继续行军，按到达日结算（§1.2:44）。 |
| B4 | 非己方在途出征 / 不存在 `campaignId` | MUST 失败、状态深度不变；MUST NOT 误删他人出征。 |
| B5 | 非君主 / 主将本人 | 非该势力君主提交 MUST 失败；主将仅以主将身份 MUST NOT 召回自身出征（§1.2:39）。 |
| B6 | 粮草不退 | 势力 `resources.food` 与发起前一致；MUST NOT 因 `campaign.food` 丢弃而退款，MUST NOT 二次扣粮。 |
| B7 | 分摊余数 | 按 §4 `floor` 比例 + 余数步→骑→水军补足；三兵种剩余非负、合计 = 总兵力 − 损失（§10 TC-3/TC-4 精确断言）。 |
| B8 | 重复召回 | 出征已移除后再次提交同一 `campaignId` MUST 失败、状态不变（FR-1）。 |
| B9 | 不变字段 | 目标城守军/归属/人口/城防/动员、人物字段、资源、RNG、条约、情报均不变（FR-8）。 |
| B10 | 暂停通知 | MUST NOT 新增 `pause: true` 通知；MUST NOT 暂停时间；日志 MUST 追加（战报形态见 U1）。 |

---

## 8. 文档联动（Developer 实现阶段义务，Designer 本轮不改）

按 `docs/README.md` §6 同步下列文件；每份改后 MUST 按该文档 §4 通读自检一次：

| 文档 | 须同步内容 |
|---|---|
| `docs/implementation/02_rule_map.md` | `R-MIL-005`（`:64`）在召回实现并有测试覆盖后按 §0 三态更新状态与备注；`§2` 对应 `R-MIL-005` 差异行（`:94`）同步；MUST NOT 因本切片把其它规则行标为完成。 |
| `docs/tasks/21_remaining_gaps.md` | `21.04`（`:32`）状态与完成条件按实际实现/核验更新；`§5` 测试门禁与结果记录同步；其它子任务一律保持。 |
| `docs/implementation/03_data_contract.md` | **无需改字段/版本/迁移**；仅在 `§2.10` `S-CAMPAIGN-LIFE`（`:211`）把「召回待实现」登记为已实现，不改 §1/§5/§6 结构。 |
| `docs/implementation/01_architecture.md` | 在命令/实现清单登记新增 `recall-campaign`；不改架构、版本、字段表结构。 |
| `docs/design/02_ui.md` / `04_actions.md` / `05_flows.md` | 仅按既有 ID 行登记召回入口/动作/流程的一致性；**MUST NOT 创设新玩法或新数值**。 |
| `docs/rules/**` | **不改正文**（唯一权威）。U1 若需澄清，按 Orchestrator 裁定处理，MUST NOT 由 Developer 自行改写规则。 |

---

## 9. 验收标准与具体测试用例

> 各用例 MUST 调用真实运行链：`tests/liubiao196.test.ts` 用 `applyLiubiao196Command`，UI 用 `tests/liubiao196-ui.test.tsx` 的既有 dispatch 路径，E2E 用 `e2e/mvp.spec.ts`。数值预期唯一依据为 §1.2 / §4 / §7 用例 16，不构成新规则来源。

### 9.1 验收标准（AC-*，逐条可判定）

| AC | 验收项 |
|---|---|
| AC-1 | 召回命令仅匹配己方、`remainingDays > 0` 的在途出征；到达日 / 非己方 / 不存在实体均失败且状态不变（FR-1）。 |
| AC-2 | 仅势力君主可召回；非君主、主将本人以主将身份提交均失败且状态不变（FR-2）。 |
| AC-3 | 成功立即返兵出发城三兵种、出征实体移除、日期与 `remainingDays` 不推进（FR-3）。 |
| AC-4 | 损失 = `min(总兵力−1, ceil(总兵力×10/100))`；1000→100、1→0（FR-4、§7 用例 16）。 |
| AC-5 | 损失按 §4 比例 + 余数步→骑→水军分摊；三兵种剩余非负且守恒（FR-5）。 |
| AC-6 | 粮草不退还、不二次扣除；`resources.food` 不变（FR-6）。 |
| AC-7 | 出发城易主时失败、状态不变、部队继续行军按到达日结算（FR-7）。 |
| AC-8 | 目标城/归属/动员/人物状态/资源/RNG/条约/情报均不变（FR-8）。 |
| AC-9 | 写日志、无暂停通知（战报形态按 U1 裁定）；原子拒绝深度不变、决定性、不耗 RNG（FR-9/FR-10）。 |
| AC-10 | UI 入口只在合法条件显示/启用，禁用原因具体；不新增玩法/菜单，UI 不重复计算数值（§6）。 |
| AC-11 | 文档联动完成；`R-MIL-005` 与 `21.04` 状态更新；无字段/版本/迁移变更（§5、§8）。 |
| AC-12 | 相对既有基线不新增失败，新增/修改测试全部通过；未借机修复基线；无 `lint`/`spec-check`（§12）。 |

### 9.2 具体测试用例（TC-*，Given / When / Then）

| 用例 | 覆盖 | Given / When / Then（含精确数值） |
|---|---|---|
| **TC-1** §7 用例 16 主体 | AC-3/4/5/6/9 | **Given** 刘表势力从出发城出征 1000 兵（全步兵，三兵种 1000/0/0），到达总天数 > 2，行军粮草已在发起时扣除，`remainingDays = 2`（第 2 天）；**When** 君主提交 `recall-campaign`；**Then** 损失 `ceil(1000×10/100)=100`（未触及 `1000−1` 上限），出发城 `movableGarrison.infantry` **+900**（三兵种合计返还 900），势力 `resources.food` 与召回前**完全相等**（粮草不退），该 `campaign` 从 `campaigns` 移除，日期未变，`log` 追加召回记录，无 `pause: true` 通知。 |
| **TC-2** §7 用例 16 单兵 | AC-4/B1 | **Given** 1 兵（任意兵种，合计 1）在途出征，**When** 合法召回；**Then** 损失 = `min(1−1, ceil(1×0.1)) = 0`，返还 1 人（出发城该兵种 +1），粮草不退。 |
| **TC-3** 分摊与余数 | AC-5/B7 | **Given** 出征三兵种为步兵 11 / 骑兵 10 / 水军 9（合计 30，损失 `ceil(30×0.1)=3`）；**When** 召回；**Then** 按比例 `floor(3×11/30)=1`、`floor(3×10/30)=1`、`floor(3×9/30)=0`，余数 1 补给步兵 → 步兵损失 **2**、骑兵 **1**、水军 **0**；返还为步兵 **9** / 骑兵 **9** / 水军 **9**（合计 27 = 30−3）。 |
| **TC-4** 零兵种 / 上限钳制 | AC-4/5 | **Given** 出征为骑兵 10 / 水军 0（合计 10，损失 `ceil(10×0.1)=1`）；**When** 召回；**Then** 骑兵损失 1、返还骑兵 9；另 Given 2 兵部队损失 `min(1, ceil(0.2))=1`、返还 1；三兵种剩余均 ≥ 0。 |
| **TC-5** 到达当日不可召回 | AC-1/B2 | **Given** 出征 `remainingDays = 1`；**When** 先提交 `advance-day`（使其降至 0 并由 `resolveCampaigns` 按 §3 结算、实体移除），再提交召回；**Then** 召回失败、状态深度不变，战斗/到达结果按 §3 已确定；对照：`remainingDays = 1` 且在推进日前先召回 MUST 成功（满足 `> 0`）。 |
| **TC-6** 非己方 / 不存在 | AC-1/B4 | **Given** 一条他势力在途出征，及一个不存在的 `campaignId`；**When** 以刘表势力提交召回；**Then** 两者均整笔拒绝，所有出征实体与规范状态深度不变。 |
| **TC-7** 权限 | AC-2/B5 | **Given** 刘表势力在途出征，玩家 = 刘表君主；**When** 以君主身份提交召回；**Then** 成功。另 Given 玩家为同势力非君主武将（或其主将）提交同一命令；**Then** MUST 失败、状态不变，提示「仅君主可召回」。 |
| **TC-8** 出发城易主 | AC-7/B3 | **Given** 出征 `fromCityId` 已不属 `campaign.factionId`；**When** 提交召回；**Then** 失败、状态深度不变、`campaign` 仍在 `campaigns` 且 `remainingDays` 不变；继续推进至到达日后按 §3 结算。 |
| **TC-9** 不变字段 | AC-8/B9 | **Given** 合法召回场景，记录目标城守军/归属/人口/城防/动员、所有人物 `status`/`cityId`/健康/官职、双方资源、RNG、条约与情报快照；**When** 召回成功；**Then** 除「出发城三兵种 +返还、campaigns 减一、log 追加、派生在途状态结束」外，上述快照逐项相等。 |
| **TC-10** 重复召回 / 确定性 | AC-9/B8 | **Given** 已成功召回的场景；**When** 再次提交同一 `campaignId`，并以相同种子 + 相同命令序列重放；**Then** 重复召回失败、状态不变；重放结果深度相等；召回过程 `rngState` 不变。 |
| **TC-11** UI / E2E | AC-10 | **Given** 玩家势力有多个在途出征（含 `remainingDays=1`、出发城易主、他势力出征各一）；**When** 打开「战事与行军」与地图标记；**Then** 仅合法条目显示召回入口且可点，其余禁用并写明 B2/B3/B4/B5 对应原因；点击合法入口经真实 dispatch 完成召回、日志可见；提交被拒时状态不变并反馈原因。**新增 UI 用例 MUST NOT 用 `exact`**。 |

**验收总标准**：TC-1–TC-11 覆盖 §1.2 全部 MUST、§7 用例 16、§4 分摊与 §9 全部边界；拒绝 MUST 原子且状态深度不变；合法执行只应用规则后果；本任务完成 MUST NOT 被报告为任何整条规则或其它子任务（`21.05`/`21.06`/`21.13`/`21.21`）完成。

---

## 10. 验证命令

仅使用 `package.json` 中真实存在的脚本（`:6-18`）；`pretest`/`pretypecheck`/`prebuild`/`pretest:e2e` 会调用开发参数生成器，按既有约定执行：

- `npm run typecheck`
- `npm test`
- `npm run build`
- `npm run test:e2e`

四项均为实现完成门禁；UI/交互变更不得以仅通过类型检查替代。**项目无 `lint` 脚本，MUST NOT 假定或新增 lint 工具**；`docs/tasks/19_automatic_spec_checks.md` 尚未实现，MUST NOT 写入 `spec-check` 或声称自动规格检查通过。

---

## 11. 未决问题与 Orchestrator 裁定记录（已裁定，2026-11-20）

> 以下 U1/U2/U3 已由 Orchestrator 于 2026-11-20 显式裁定；裁定均为对既有规则的落地解释，不改 `docs/rules/**` 正文、不创设玩法、不构成产品方向决策。规格据此由 `Draft` 升为 `Approved`。

- **U1 裁定（战报承载形态）→ 采用候选 (a)：仅追加 `log`，不新增 `notifications`、不扩 `Liubiao196BattleReport`。** 依据：`spec/training-degree-implementation.md` §13 第 12 条存在 Orchestrator 对**同型措辞**（`docs/rules/04_military.md:72`「MUST NOT 产生暂停通知，结果只写入日志与战报」）的已批准裁定——训练为非战斗事件，以 `log` 承载"战报"语义、不生成 `battleReport`、不扩结构、登记为 `[状态: 推断]`。召回 §1.2:46 与 §1:13 的语义结构完全相同（非战斗、不暂停、只记日志/战报），故沿用同一口径以保持一致并避免 schema/迁移变更（符合 §5「无 schema 变更、无版本迁移」）。**Developer MUST**：召回成功追加且仅追加一条 `log`；MUST NOT 新增 notifications、MUST NOT 扩 BattleReport；此口径登记为 `[状态: 推断]` 知悉项（写入 docs 联动时按 `docs/tasks/18` 局限口径，不改规则正文）。**FR-9 的战报形态断言据此定为：断言 log 追加 + 无 pause 通知，不断言 battleReport 生成。**
- **U2 裁定（君主挂帅权限）→ 授权来自君主身份，允许君主挂帅时召回。** 权限校验唯一口径为「该势力 `rulerPersonId`（当前 MVP 即 `state.playerPersonId`）为召回下达者」，与 `launch-campaign`（`src/simulation/liubiao196.ts:2238`）现有权限一致。§1.2:39「主将本人 MUST NOT 自行撤军」的语义是「不得仅凭主将/副将身份触发召回」，而非「君主亲自挂帅时禁止召回」。**Developer MUST NOT** 把权限扩大到非君主人物；非君主（含仅以主将身份者）提交 MUST 失败（FR-2/TC-7 不变）。
- **U3 裁定（到达当日边界）→ 确认 Designer 的字面推导。** `remainingDays === 1` 且该日尚未执行 `advanceDay` 时召回合法（满足 `> 0`）；一旦 `advanceDay` 将 `remainingDays` 降至 0 并由 `resolveCampaigns` 按 §3 结算、实体移除后，召回 MUST 失败。符合 §1.2:38 字面与现有实现先减后算的顺序（`liubiao196.ts:1969`/`:957`）。TC-5 按此执行。

---

### 原始未决问题（Designer 提交 Draft 时记录，供追溯）

以下为 Designer 保持 Draft 时登记的未决问题原文；其裁定见上。

- **U1（战报承载形态，需裁定）：**`docs/rules/04_military.md` §1.2:46 明文「MUST NOT 产生暂停通知，只写入日志与战报」，但现有 `Liubiao196BattleReport` 仅在战斗结算时构造（`:1008-1016`）并挂在 `battle-complete` 通知上（`:1022`），而召回按 §1:13 / §1.2:37 **不属于战斗**。`spec/training-degree-implementation.md` §13 裁定 12 对同型措辞（训练「只写入日志与战报」）的既有口径是「仅追加 `log`、不新增 `notifications`、不扩 `Liubiao196BattleReport`」。Designer **不自行裁定**本切片采用哪一种：候选为 (a) 仅追加 `log`（沿用训练口径）；(b) 追加 `log` 并生成 `pause:false` 的战报通知；(c) 扩展 `Liubiao196BattleReport` 结构（会引发 schema/迁移变更，违反 §5）。在裁定前，FR-9 仅对「写日志、无暂停通知」做硬断言，战报形态断言暂缺；此不构成实现完成，规格保持 `Draft`。
- **U2（主将同时为君主，需确认口径）：**§1.2:39「主将本人 MUST NOT 自行撤军」与「由该势力君主下达」在「君主亲自挂帅」时重叠。Designer 的**待确认理解**（非裁决）：授权来自君主身份而非主将身份，君主挂帅时以君主身份召回应予允许；但 MUST NOT 由主将身份单独触发。请 Orchestrator 确认；在确认前 Developer MUST NOT 扩大权限到非君主人物。
- **U3（到达当日边界措辞，非冲突、仅记录）：**按 §1.2:38 字面，「剩余天数 > 0」可召回，「到达当日」= `remainingDays` 降为 0 并结算的那天；当前实现中 `advanceDay` 先递减再结算（`:1969`、`:957`），故 `remainingDays = 1` 且尚未推进日时召回合法（TC-5）。此为规则字面的直接推导，不是新规则；若 Orchestrator 另有口径以裁定为准。

---

## 12. Designer 通读自检与交付摘要

- **自检结论**：逐条核对 §1.2（10 条 MUST）、§4 分摊、§3 结算、`03_economy.md` §6、`10_identity.md` §3、`21_remaining_gaps.md:32`、`03_data_contract.md`、`02_rule_map.md:64` 后，除 §11 U1（战报形态）、U2（君主挂帅权限口径）外未发现内部矛盾或与用户需求的冲突；本规格全部要求均为对既有规则的可测转写，未创设数值、未改写规则、未扩大范围。
- **状态**：`Draft`（仅 Orchestrator 显式批准后改为 `Approved`）。
- **覆盖摘要**：
  - 功能需求 **10** 条（FR-1 ~ FR-10，覆盖 §1.2 全部 MUST 与原子性/决定性）；
  - 验收标准 **12** 条（AC-1 ~ AC-12）；
  - 具体测试用例 **11** 条（TC-1 ~ TC-11，含 §7 用例 16 的 `1000→损失100/返900/粮草不变`、`1 兵→损失0` 精确断言）；
  - 边界用例 **10** 条（B1 ~ B10，含题目要求的 1 兵、到达当日、出发城易主、非己方、非君主、粮草不退、分摊余数）。
- **未决问题**：U1、U2、U3（见 §11）；在裁定完成前规格保持 `Draft`。
- **交付物**：仅本文件 `spec/recall-campaign-21-04.md`；未修改其它任何文件。
