# 全军覆没战死判定 · 最小切片（Gap 21.05 / §5.1）任务实现规格

- **状态：`Approved`**（Orchestrator 于 2026-11-20 显式批准；U1/U2/U3/U4 已裁定，见 §11 裁定记录）。
- **来源需求：**本轮自主循环 iteration 2 的最高价值 Gap 的第一切片。具体缺口为 `docs/tasks/21_remaining_gaps.md:33` 子任务 `21.05`（全军覆没战死与城破人物撤离，状态：待执行）的最小切片「§5.1 战死判定」。
- **任务性质：**把已确定的游戏规则转写为可测的任务规格。本规格**不创设、不改写游戏规则**；游戏行为唯一权威是 `docs/rules/04_military.md` §5（`:94-103`）、§5.1（`:104-117`）、§7 用例 9（`:165`）/用例 10（`:166`），以及 `docs/rules/08_character.md` §5（`:77-91`）、§7（`:106-115`）。暂停判定遵循 `docs/rules/01_time.md` §7.1（`:87-115`）。
- **追踪 ID：**`R-MIL-004`（`docs/implementation/02_rule_map.md:40`、`:86`，锚点 `docs/rules/04_military.md` §5.1–§5.2）；交互 `UI-MIL-001`、动作 `A-MIL-001`、流程 `F-MIL-001`。
- **Designer 工具边界：**本轮 Designer 只创建/编辑本文件 `spec/battle-death-21-05.md`；**不修改** `docs/`、`src/`、`tests/`、`e2e/`、`package.json`、其它 `spec/` 或任何状态文件；不委派；不实现代码或测试。
- **依赖前提：**`docs/tasks/21_remaining_gaps.md:33`「实际前提：既有战斗/死亡收尾；产生被俘结果时先完成 `21.06` 的被俘字段切片」。本切片只做 §5.1 攻方全军覆没的战死判定；不产生被俘结果（§5.3 / `21.06` 属 Out-of-Scope），故不依赖 `21.06` 字段，也不制造被俘悬挂状态。

---

## 1. 权威来源与当前边界

### 1.1 逐条规则锚点（仅引用，不改写）

| 规则锚点 | 本切片对应要求 |
|---|---|
| `docs/rules/04_military.md` §5.1:108 | 战死 MUST 只由 §5.1 判定产生；MUST NOT 依据武力、智力、单挑、俘虏或随机数判定，MUST NOT 因普通伤亡比例判定。 |
| §5.1:109 | 战死与被俘 MUST 互斥：同一次战斗中同一人物 MUST NOT 既战死又被俘。 |
| §5.1:110 | 被俘 MUST 只由 §5.3 判定；MUST NOT 在本节由伤亡比例或随机数产生。 |
| §5.1:111 | 全军覆没 MUST 以**本次战斗结算后的存活兵力**判定；某方结算后总兵力为 0 即视为全军覆没。 |
| §5.1:112 | 出征部队全军覆没时，该部队主将 MUST 在战斗结算的**同一步内战死**；死亡处理 MUST 遵循 `rules/08_character.md` §5。 |
| §5.1:113 | 出征部队全军覆没时，副将 MUST NOT 战死；副将 MUST 返回出发城市、MUST NOT 带回任何兵力；出发城市已不属本方时按 §5.2 撤离（**§5.2 本切片 Out-of-Scope**，见 §2.3、§11 U2）。 |
| §5.1:114 | 部队仍有存活兵力时，主将与副将 MUST NOT 战死，即使伤亡率超过 90%。 |
| §5.1:115 | 攻方获胜时，守方驻城人物 MUST NOT 因战斗死亡；守方人物按 §5.2 撤离（**撤离 Out-of-Scope**，本切片保持守方人物不死、不改其字段）。 |
| §5.1:116 | 战死 MUST 与战斗结算在**同一步内原子完成**，MUST NOT 延迟到当月健康判定（`rules/08_character.md` §3）再处理。 |
| §5.1:117 | 玩家势力人物战死 MUST 记为战斗报告的组成部分；暂停判定遵循 `rules/01_time.md` §7.1。 |
| §5:99-100（守方胜） | 守方胜时目标城保持原归属，固定守军与可调守军分别扣伤亡；攻方存活兵力返回出发城市加入可调守军。 |
| §5:101 | 战斗 MUST 生成战斗报告，记录日期、双方势力、主将与副将、各兵种兵力、攻方战力、守方防御、守方战前兵力、城防与双方伤亡。 |
| §5:102 | 涉及玩家势力的战斗 MUST 在结算后暂停；与玩家无关的战斗 MUST NOT 暂停，只记入天下动态。 |
| §7 用例 9（`:165`） | 出征部队 1,000 兵全军覆没、结算后兵力为 0 时，主将 MUST 战死，副将 MUST 返回出发城市且 MUST NOT 带回兵力，该出征 MUST 终止。 |
| §7 用例 10（`:166`） | 结算后仍有 1 名幸存士兵时，其主将与副将 MUST NOT 战死。 |
| `docs/rules/08_character.md` §5:79-80 | 死亡只来自四种来源（含 §5.1 战死）；死亡 MUST 在发生的结算步骤内原子完成。 |
| §5:81-88 | 死亡原子处理：①状态设为已故并记录死亡日期；②解除官职；③取消在途人物调动/自身移动；④若为在途出征主将，副将升任主将（**仅限非战死来源**，战死导致出征终止见 §5.1:112）；⑤若为副将则位置置空；⑥君主死亡按 §6 继承；⑦玩家人物死亡按 §7 接替；⑧家庭关系收尾。 |
| §5:89-91 | 死亡时若处于被俘状态须同时清除（本切片无 `captive` 字段、无被俘结果，不适用）；已故人物不得复活/行动；暂停遵循 §7.1。 |
| §7:108-109（玩家接替） | 玩家人物死亡后当天结算全部完成再暂停；未选接替者前不得推进时间。 |
| `docs/rules/01_time.md` §7.1:95-96、:112-114 | 玩家势力参与的战斗结算完毕 MUST 暂停；与玩家无关的 NPC 战斗 MUST NOT 暂停；不暂停通知列入天下动态且不阻断推进。 |

### 1.2 通读冲突检查

- Designer 逐条核对 §5、§5.1、§7 用例 9/10、`08_character.md` §5/§7、`01_time.md` §7.1、`21_remaining_gaps.md:33`、`03_data_contract.md`、`02_rule_map.md:40/:86`，**未发现规则正文之间的直接矛盾**；本规格全部要求均为对既有规则的可测转写，未创设数值、未改写规则、未扩大范围。
- 需在 `Draft` 阶段登记的落地/边界问题共 4 项（U1 战报承载与不扩 schema、U2 出发城易主时副将、U3 死亡处理深度与玩家主将接替、U4 §7 用例 9「1,000 兵」与 §4 伤亡率上限的张力），见 §11。Designer 不自行裁决，保持 `Draft`。
- 关键代码事实（只读核对，Developer 实现时以源码为准）：`resolveCampaigns`（`src/simulation/liubiao196.ts:961-1040`）中 `attackerSurvivors`（`:990-994`）为攻方结算后三兵种存活数；`won` 由 `:981` 决定；`remainingDays <= 0` 的出征在 `:962-964` 先被移出 `campaigns`（故战死与出征终止天然同一步）；主副将 `cityId` 在 `:1025-1026` 用 `persons.map` 更新为 `won ? target.id : fromCityId`；`battleReport` 在 `:1013-1021` 构造并挂到 `battle-complete` 通知（`:1027`）；`pause` 在 `:1022` 按双方是否含 `liu-biao` 计算。死亡处理先例见 `:1393`（疾病死亡收尾）、`:1618`（历史事件黄祖战死）。

---

## 2. 范围

### 2.1 In-Scope（本切片 MUST 完成）

仅 §5.1「攻方出征部队全军覆没」的战死判定，共 6 项硬要求：

1. **全军覆没判定 + 主将战死：**战斗结算后攻方存活兵力合计为 0（`attackerSurvivors` 三兵种之和 = 0）时，主将在结算同一步内战死：`status='deceased'`、`deathDate`=结算当日、`office='none'`，并遵循 `08_character.md` §5 的原子死亡处理。
2. **副将不战死、无兵返城：**副将 MUST NOT 战死；副将 `cityId = fromCityId`、返回出发城市且 MUST NOT 带回任何兵力（不写任何城市守军增量）。
3. **幸存不战死：**结算后攻方仍有 ≥1 幸存兵时，主将、副将均 MUST NOT 战死（即使伤亡率超过 90%）。
4. **互斥与唯一来源：**战死与被俘互斥、战死只由全军覆没判定；MUST NOT 由武力/单挑/随机数/普通伤亡率/§5.3 触发，MUST NOT 引入被俘状态或 `captive` 字段。
5. **原子同一步：**战死 MUST 与战斗结算在 `resolveCampaigns` 的同一步内原子完成，MUST NOT 延迟到月度健康判定。
6. **战报记载 + 暂停不变：**战死 MUST 记入战斗报告（battleReport 组成部分）；暂停判定沿用既有 §7.1 / `01_time.md` 逻辑（`liubiao196.ts:1022` 与 `isLiubiao196PlayerNotification:155-166`），本切片 MUST NOT 改动暂停判定。

### 2.2 同步义务（Developer 实现阶段，Designer 本轮不改）

- 在 `tests/liubiao196.test.ts`（模拟）、`tests/liubiao196-ui.test.tsx`、`e2e/mvp.spec.ts`（按需）覆盖 §9 用例。
- 按 `docs/README.md` §6 联动登记受影响文档（§8），其中 `02_rule_map.md` 的 `R-MIL-004` 与 `21_remaining_gaps.md` 的 `21.05` 状态由 Developer 在实现并有测试覆盖后按各自三态规则更新；Designer 本轮不改任何文档。

### 2.3 Out-of-Scope / 硬边界（MUST NOT 越界，留后续切片）

- **§5.2 城中人物撤离**：城市易主后原势力人物撤离、无城市转浪人——需 `factionId: null` 等 schema 变更，留后续切片。本切片 MUST NOT 实现撤离。
- **§5.3 被俘判定与处置（21.06）**：被俘字段、生命周期、释放/登用/处斩/赎金全部留后续切片；本切片 MUST NOT 产生被俘结果、MUST NOT 新增 `captive` 字段或迁移。
- **守方驻城人物因攻方获胜的撤离/战死**：§5.1:115「攻方获胜时守方驻城人物 MUST NOT 因战斗死亡，按 §5.2 撤离」中撤离属 Out-of-Scope；本切片保持现状——守方人物不新增战死、不改其字段，MUST NOT 在攻方获胜时改动任何守方人物。
- **不为战死新增状态字段、不改 schema、不改 `version`、不写迁移**（详见 §5）。
- **不新增游戏规则、不改写 `docs/rules/**` 正文**；10% 之类数值并非本切片来源，本切片不引入任何新数值常量。
- **不修复基线失败**：既有 `TS2769`、11 个 UI 失败、E2E 历史失败一律保持（见 `docs/tasks/21_remaining_gaps.md:82/:134/:166`）；新增 UI 用例 MUST NOT 用 `exact`。
- **不新建 `docs/` 文档层文件**、不改 `docs/content/**`、不改 `package.json` 脚本、不引入框架/状态机/EventBus。

### 2.4 重要边界说明（为何 Out-of-Scope 不产生悬挂状态）

本切片场景是**攻方战败且全军覆没**：目标城不易主（守方胜，§5:99）、无守方人物撤离需求；副将按 `cityId = fromCityId` 回到出发城（仍为有效城市引用，不产生悬挂引用）。因此被俘（§5.3）、撤离（§5.2）在本切片内不产生悬挂状态。**攻方获胜（城市易主）场景的人物处置整体留后续切片；本切片 MUST NOT 在攻方获胜时改动守方人物。** 唯一需登记的边界是「出发城在战斗结算时已易主」时副将的处置（§5.1:113 指向 §5.2，属 Out-of-Scope），见 §7 B6 与 §11 U2；本切片保持既有写法（副将 `cityId = fromCityId`），不实现撤离。

---

## 3. 受影响模块与依赖

> 以下落点为 Designer 起草阶段只读核对所得，用于定位，**不构成对 Developer 的额外授权**；实现以源码为准。

| 模块 / 依赖 | 位置（代码事实） | 本任务中的用途 |
|---|---|---|
| 战斗结算 `resolveCampaigns` | `src/simulation/liubiao196.ts:961-1040` | 主落点；战死、副将返城、出征终止、战报与暂停均在此结算同一步原子完成。 |
| 攻方存活兵力 | `attackerSurvivors`（`:990-994`）、`liubiao196TroopsTotal` | 全军覆没判定 = 三兵种存活合计为 0（§5.1:111）。 |
| 主副将驻地更新（既有写法） | `:1025-1026` 的 `persons.map`（`won ? target.id : fromCityId`） | 副将 MUST NOT 战死且 `cityId = fromCityId`；主将战死 MUST NOT 被此写法覆盖（死亡分支优先，见 §5）。 |
| 出征终止 | `:962-964` 先按 `remainingDays <= 0` 移出 `campaigns` | 用例 9「该出征 MUST 终止」天然满足；战死分支 MUST NOT 重新插入出征。 |
| 战斗报告 `Liubiao196BattleReport` | 类型 `:80-89`；构造 `:1013-1021`；挂载 `:1027` | 战死 MUST 记入战报组成部分；承载方式见 §5 与 §11 U1（不扩 schema 的最小口径）。 |
| 报告反序列化校验 | `:3206-3234` | 若维护报告字段，MUST NOT 使旧存档或新报告被拒；不扩必填字段、不改加载结构（§5、§11 U1）。 |
| 暂停判定 | `pause` 计算 `:1022`；`isLiubiao196PlayerNotification:155-166`；`01_time.md` §7.1 | 沿用现状，MUST NOT 改动。 |
| 死亡处理先例 | 疾病死亡收尾 `resolvePersonDeaths:1370-1440`（触发 `:1371`，三字段写入 `:1393`）；历史事件黄祖战死 `:1618` | 死亡三字段口径与 §5 原子收尾的复用参照；机制选择见 §11 U3。 |
| 在途派生状态 | `isPersonInTransit:1083-1086` | 主将战死/出征移除后派生在途状态自然结束；MUST NOT 为此新增持久化字段。 |
| 死亡通知识别 | `isLiubiao196PlayerNotification:164-165`（`death-` 前缀） | 玩家主将战死时既有接替/通知入口的参照（见 §11 U3）。 |
| UI 战报呈现 | `src/Liubiao196.tsx:442-444`、`:1576-1616`（战报 modal、主副将名、战后剩余、进攻部队去向）、战报栏 `:1492-1495` | 战死通过既有战报/日志呈现，MUST NOT 新增独立 UI（§6）。 |
| 测试入口 | `tests/liubiao196.test.ts`（模拟）、`tests/liubiao196-ui.test.tsx`、`e2e/mvp.spec.ts` | 覆盖 §9 用例；真实调用链 `applyLiubiao196Command` / UI dispatch / E2E。 |
| 验证脚本 | `package.json:6-18`：`test` / `typecheck` / `build` / `test:e2e`（`pre*` 钩子生成开发参数）；无 `lint` | 见 §10。 |

---

## 4. 功能需求（可测试，FR-*）

### FR-1 全军覆没判定与战死来源（§5.1:108、:111）

- 全军覆没 MUST 以**本次战斗结算后的存活兵力**判定：`attackerSurvivors.infantry + attackerSurvivors.cavalry + attackerSurvivors.navy === 0`。
- MUST NOT 用出征发起时兵力、战前兵力或伤亡率本身判定；MUST NOT 用武力、智力、单挑、随机数或 §5.3 俘虏规则判定。
- 结算后攻方总兵力 > 0 时，MUST NOT 判定全军覆没。

### FR-2 主将战死与死亡处理（§5.1:112、`08_character.md` §5）

- 满足 FR-1 时，主将 MUST 在战斗结算同一步内被置为已故，至少原子写入三字段：`status='deceased'`、`deathDate`=结算当日（与 `state.date` / 战报 `date` 一致）、`office='none'`（解除官职）。
- 死亡处理 MUST 遵循 `08_character.md` §5 原子收尾：取消在途人物调动/自身移动；若为君主按 §6 确定新君主；若为玩家人物按 §7 进入接替；家庭关系按 §5:88 收尾。§5:84 的「副将升任主将」**只适用于非战死来源**，战死时该出征 MUST 按 §5.1:112 终止，MUST NOT 升任副将。
- §5:89 被俘清理在本切片不适用（无 `captive` 字段、无被俘结果）；实现 MUST NOT 为此新增字段。
- 三字段以外的 §5 收尾机制（复用既有 `resolvePersonDeaths` 或等价原子写入）见 §11 U3；在裁定前 Developer MUST 保证上述三字段与「出征终止」在同一步原子生效，MUST NOT 把死亡延迟到月度健康判定。

### FR-3 副将不战死、无兵返城（§5.1:113、§7 用例 9）

- 全军覆没时副将 MUST NOT 战死、`status` 保持 `alive`、`deathDate` 保持原值。
- 副将 MUST 返回出发城市：`cityId = campaign.fromCityId`（沿用 `:1025-1026` 既有写法）。
- 副将 MUST NOT 带回任何兵力：MUST NOT 因副将返回而向任何城市 `movableGarrison` 增加兵力；出发城兵力增量 MUST 为 0。
- `deputyId === null`（无副将）时本 FR 不适用；MUST NOT 为 null 副将创建人物或字段。

### FR-4 幸存则不战死（§5.1:114、§7 用例 10）

- 结算后攻方存活兵力 ≥ 1 时，主将与副将 MUST NOT 战死：`status` 保持 `alive`、`deathDate` 保持原值、`office` 不因本切片被解除。
- 该 MUST 覆盖伤亡率超过 90% 的情形（伤亡比例本身 MUST NOT 触发战死）。
- 若军中另有与本次出征无关的人物死亡（如历史事件），MUST NOT 归因于本切片的战死判定。

### FR-5 互斥与唯一来源（§5.1:108-110）

- 同一次战斗中同一人物 MUST NOT 既战死又被俘。本切片不产生被俘结果，故战死判定 MUST NOT 写入任何被俘字段/状态；被俘仍只由 §5.3 / `21.06` 判定。
- 战死 MUST 只由全军覆没（FR-1）触发；MUST NOT 由普通伤亡率、武力/单挑、随机数或 §5.3 产生。

### FR-6 原子同一步（§5.1:116）

- 战死判定、主将三字段写入、副将返城、出征终止 MUST 全部在 `resolveCampaigns` 处理该到达日出征的**同一次调用**内完成；MUST NOT 新增延后处理阶段。
- MUST NOT 把战死推迟到 `rules/08_character.md` §3 的月初健康判定或任何月度结算步骤。
- 同一批结算中多支出征分别判定时，每支 MUST 独立按 FR-1~FR-5 处理，互不影响；确定性不变量（`03_data_contract.md` §3）保持。

### FR-7 战报记载与暂停不变（§5.1:117、§5:101-102、`01_time.md` §7.1）

- 玩家势力人物战死 MUST 记入战斗报告的组成部分；承载方式与「不扩 schema」口径见 §5、§11 U1。
- 涉及玩家势力的战斗（含战死）结算后 MUST 暂停；与玩家无关的 NPC 战斗 MUST NOT 暂停，只记入天下动态。
- 本切片 MUST NOT 改动 `pause` 计算（`:1022`）、`isLiubiao196PlayerNotification`（`:155-166`）及既有通知/天下动态分流逻辑。

### FR-8 守方人物与攻方获胜场景（§5.1:115、§2.3）

- 攻方获胜时，守方驻城人物 MUST NOT 因战斗死亡；本切片 MUST NOT 写入任何守方人物 `status`/`deathDate`/`office`/`cityId`/`factionId`。
- 守方人物撤离（§5.2）Out-of-Scope：MUST NOT 实现撤离、MUST NOT 转浪人、MUST NOT 新增 `factionId: null` 表达。
- 本切片对攻方获胜的唯一允许变化是既有战斗结算产出（城池归属、守军、战报），不叠加人物处置。

### FR-9 在途派生状态与确定性（`03_data_contract.md` §2.10 S-PER-LIFE/S-CAMPAIGN-LIFE、§3）

- 主将战死后，其「在途出征」状态由 `campaigns` 派生（`isPersonInTransit:1083-1086`），随出征实体移除自然结束；MUST NOT 为此新增持久化字段。
- 副将返回后不再处于该出征的在途状态；MUST NOT 写入与返城无关的人物状态。
- 战死判定 MUST NOT 消耗 RNG；相同初始状态 + 相同命令序列 + 相同 RNG 状态 MUST 产生深度相等状态。

---

## 5. 数据 / 状态行为

- **无 schema 变更、无版本迁移。** Designer 核对 `docs/implementation/03_data_contract.md` §1（`version: 22`）、§2.3 `Person`（`status`/`deathDate`/`office` 已存在）、§2.4 `Campaign`、§5 迁移链与 §6 变更模板后确认：本切片**只写入既有字段**（人物三字段、既有战报/通知/日志结构），不新增/删除/重命名持久化字段，不改 `version`，不引入 `N→N+1` 迁移，不改加载校验结构。`captive`/`factionId: null` 等缺口仍登记在 §2.8，本切片不触碰。若 Developer 实现中发现确需字段变更，MUST 停止并报告 Orchestrator，由 Designer 重订规格，不得静默补字段或静默补齐默认值。
- **对 `persons` 的影响（死亡三字段口径）：**仅对满足 FR-1 的攻方主将写入 `status='deceased'`、`deathDate`=结算当日（合法日期，等于 `state.date` 与战报 `date`）、`office='none'`；副将 `cityId = fromCityId` 且三字段保持存活态；其余人物字段本切片不写（§5 完整原子收尾按 §11 U3 裁定执行）。已故人物 MUST NOT 复活或在后续公式中参与（既有死亡处理语义保持）。
- **对 `battleReport` 的影响（不扩 schema 的最小口径，待 U1 裁定）：**本切片场景本身已由 `resolveCampaigns:1013-1027` 生成真实 `battle-complete` 通知与 `battleReport`（含 `commanderId`、`won`、`casualties` 等既有字段）。战死 MUST 记入该战报的组成部分；**推荐最小口径**：在同一步追加一条明确的战死日志（如「主将 X 于全军覆没中战死」），并依赖该通知上既有 `commanderId` + `won:false` + `casualties` 中攻方损失等于参战兵力（结算后存活 0）的可派生事实把死亡关联到该战报——以此满足 §5.1:117「记为战斗报告的组成部分」且**不新增 `Liubiao196BattleReport` 字段、不改 `:3206-3234` 反序列化校验、不改 `version`**。若 Orchestrator 要求显式布尔/枚举字段（如 `commanderDied`）作为报告组成，则属 schema 变更，MUST 由 Designer 修订规格并经显式批准后另立版本/迁移，Developer 不得自行扩字段。裁定前见 §11 U1。
- **对 `campaigns` 的影响**：到达日出征在 `:962-964` 已移出 `campaigns`；战死分支 MUST NOT 重新插入。用例 9「该出征 MUST 终止」由此满足。
- **对 `cities[].movableGarrison` 的影响**：副将返城不写入兵力；攻方战败场景的攻方存活兵力返城沿用既有 `:1008` 逻辑（本切片全军覆没时该增量为 0，符合「副将 MUST NOT 带回任何兵力」）。目标城守军按既有 `:1002-1007` 结算，本切片不改。
- **对 `log` / `notifications` 的影响**：按 FR-7 与 U1；`pause` 判定不变；MUST NOT 新增与玩家无关却 `pause:true` 的通知；战死日志为同一步追加。玩家主将战死触发的接替通知沿用既有 §08 §7 入口（见 U3），本切片不改其结构。
- **失败/边界原子性**：本切片为战斗结算内部逻辑，不引入新的玩家命令；既有公开命令入口 `applyLiubiao196Command` 的拒绝/提交语义保持不变。

---

## 6. UI 行为

- **无新 UI（既有呈现即可，Not applicable for new UI）：**本切片不新增 UI 组件、不新增菜单/动作品类、不新增玩法数值展示。理由：战死是战斗结算的既有结果，不是新的玩家命令；现有战报 modal（`src/Liubiao196.tsx:1576-1616`）已展示主将/副将姓名、参战兵力、战损、战后剩余与「进攻部队去向」，战报栏（`:1492-1495`）展示 `log`。
- **既有呈现的验收含义**：全军覆没战死后，玩家在战报中仍可看到该战报（含主将 `commanderId` 对应人物、攻方战后剩余 0 人、进攻部队去向为出发城 0 人），并在日志中看到明确的战死记录；副将姓名仍在战报中出现且 `status` 为存活。UI MUST NOT 重复计算战死或伤亡数字，数字 MUST 来自模拟结算结果（`copilot-instructions.md`「UI 不手写玩法数值副本」）。
- **暂停表现不变**：玩家势力参与的战斗结算后照旧暂停并弹出战报；NPC 战斗照旧只进天下动态、不暂停。主将为玩家人物时的接替暂停沿用既有 §08 §7 流程（见 §11 U3）。
- **新增 UI 测试**：若需断言战死结果可见，只在 `tests/liubiao196-ui.test.tsx` 用既有 dispatch/`advance-day` 路径断言既有战报字段与战死日志文案；**MUST NOT 用 `exact`**（沿用基线问题登记）。

---

## 7. 边界用例

| 编号 | 边界 | MUST / MUST NOT 判定 |
|---|---|---|
| B1 | 恰好 1 幸存兵（§7 用例 10） | 结算后攻方存活合计 = 1 → 主将、副将均 MUST NOT 战死（`status` 保持 `alive`、`deathDate` 原值）；即使伤亡率 > 90%。 |
| B2 | 0 幸存（全军覆没，§7 用例 9） | 结算后攻方存活合计 = 0 → 主将战死（三字段）、副将存活且 `cityId=fromCityId`、不带兵、出征终止。 |
| B3 | `deputyId === null` | 副将规则不适用；MUST NOT 为 null 创建人物；主将仍按 FR-1/FR-2 判定。 |
| B4 | 主将战前已死（历史/既有测试数据，如 `liubiao196.ts:979`、`tests/liubiao196.test.ts:1798`） | 既有「主将已死→有效统率 0 结算」语义不变；本切片 MUST NOT 对已 `deceased` 主将重复写死亡或重置 `deathDate`；若该出征仍因全军覆没终止，副将按 FR-3 返城。 |
| B5 | 攻方获胜（城市易主） | 守方驻城人物 MUST NOT 因战斗死亡、MUST NOT 被撤离/转浪人/改字段（§2.3、FR-8）；本切片只改既有战斗产出。 |
| B6 | 出发城在结算时已易主 | §5.1:113 指向 §5.2（Out-of-Scope）。本切片按既有写法保持副将 `cityId=fromCityId`（仍为有效城市引用，不产生悬挂）；MUST NOT 实现撤离或转浪人；此边界的裁定见 §11 U2。 |
| B7 | 战死与在途派生状态 | 主将战死/出征移除后，`isPersonInTransit` 派生结果自然结束；MUST NOT 为此写人物字段或新增状态字段。 |
| B8 | 战死与被俘互斥 | 本切片不产生被俘、不写 `captive`；MUST NOT 由伤亡率/随机数触发被俘或战死以外的死亡。 |
| B9 | 同批多支出征 | 每支独立判定；某支全军覆没不得影响同批其它出征的主副将与胜负。 |
| B10 | RNG / 确定性 | 战死判定不消耗 RNG；相同状态 + 命令序列 + RNG 状态结果深度相等。 |
| B11 | 月度健康判定 | 战死 MUST 已在战斗结算同一步完成，MUST NOT 等到月初健康判定（§5.1:116）。 |
| B12 | 暂停 | 玩家势力战斗照旧暂停；NPC 战斗照旧不暂停、只进天下动态；本切片不改判定。 |

---

## 8. 文档联动（Developer 实现阶段义务，Designer 本轮不改）

按 `docs/README.md` §6 同步下列文件；每份改后 MUST 按该文档 §4 通读自检一次：

| 文档 | 须同步内容 |
|---|---|
| `docs/implementation/02_rule_map.md` | `R-MIL-004`（`:40`、`:86`）在战死实现并有测试覆盖后按 §0 三态更新「全军覆没战死」部分与备注；**MUST NOT** 因本切片把 §5.2 撤离或整条 `R-MIL-004` 标为完成。 |
| `docs/tasks/21_remaining_gaps.md` | `21.05`（`:33`）状态与完成条件按实际实现/核验更新，明确「仅 §5.1 攻方全军覆没战死切片，§5.2 撤离仍待后续」；其它子任务一律保持。 |
| `docs/implementation/03_data_contract.md` | **无需改字段/版本/迁移**；仅在 `§2.10` `S-PER-LIFE`（`:201`）把「战死待实现」登记为已实现、`S-CAMPAIGN-LIFE`（`:211`）把战死部分登记，不改 §1/§5/§6 结构、不改 §2.8 缺口表。 |
| `docs/implementation/01_architecture.md` | 在战斗结算/死亡收尾清单登记本切片行为；不改架构、版本、字段表结构。 |
| `docs/design/02_ui.md` / `04_actions.md` / `05_flows.md` | 仅按既有 ID 行登记一致性；**MUST NOT 创设新玩法或新数值**。 |
| `docs/rules/**` | **不改正文**（唯一权威）。任何落地歧义按 §11 问题由 Orchestrator 裁定，MUST NOT 由 Developer 自行改写规则。 |

---

## 9. 验收标准与具体测试用例

> 各用例 MUST 调用真实运行链：`tests/liubiao196.test.ts` 用 `applyLiubiao196Command`（含 `advance-day` 触发 `resolveCampaigns`），UI 用 `tests/liubiao196-ui.test.tsx` 的既有 dispatch 路径，E2E 用 `e2e/mvp.spec.ts`。数值/状态预期唯一依据为 §5.1 / §7 用例 9、10 与 §5 伤亡公式，不构成新规则来源。

### 9.1 验收标准（AC-*，逐条可判定）

| AC | 验收项 |
|---|---|
| AC-1 | 全军覆没以结算后攻方存活兵力合计 0 判定；>0 不判（FR-1）。 |
| AC-2 | 全军覆没时主将同一步战死，三字段 `status/deathDate/office` 精确断言；出征终止（FR-2、§7 用例 9）。 |
| AC-3 | 副将存活、`cityId=fromCityId`、不带兵、不新增守军；无副将时不创建（FR-3）。 |
| AC-4 | ≥1 幸存（含恰好 1）时主副将均不战死，即使伤亡率 > 90%（FR-4、§7 用例 10）。 |
| AC-5 | 战死只由全军覆没触发；战死与被俘互斥；不消耗 RNG、不延迟月度（FR-5/FR-6/FR-9）。 |
| AC-6 | 战死记入战报组成部分；玩家战斗照旧暂停、NPC 战斗不暂停，判定逻辑未改（FR-7、U1）。 |
| AC-7 | 攻方获胜不改守方人物；不实现撤离/被俘/新字段/迁移（FR-8、§2.3）。 |
| AC-8 | 在途派生状态自然结束；同批多支出征独立判定；决定性保持（FR-9、B9/B10）。 |
| AC-9 | UI 仅用既有战报/日志呈现战死、不新增组件、不改暂停；新增 UI 用例不用 `exact`（§6）。 |
| AC-10 | 文档联动完成；`R-MIL-004` 与 `21.05` 更新；无 schema/版本/迁移变更；不修复基线失败（§5、§8、§10）。 |

### 9.2 具体测试用例（TC-*，Given / When / Then）

> **构造说明（重要）：**现有 §4 伤亡率对败方攻方的上限严格小于 90%（`30 + 60×守方防御/合计战力 < 90`），因此**1,000 兵部队在公式下无法被一次战斗打到 0  survivor**（`ceil(1000×<0.9) ≤ 900`，至少剩约 100 人）。§7 用例 9 的「1,000 兵全军覆没、结算后兵力为 0」是**题设条件**，不是由公式推导的常规结果。测试 MUST 构造攻方结算后存活为 0 的场景：推荐用小股兵力（例如 1–9 兵，`ceil(T×率/100)=T` 可达 0）对压倒性守军，使真实 `resolveCampaigns` 产出 0 survivor；若坚持字面 1,000，须显式构造结算后 0 兵力的合成状态再断言规则后果。该张力登记为 §11 U4，Designer 不自行裁决、不改规则。

| 用例 | 覆盖 | Given / When / Then（含精确状态断言） |
|---|---|---|
| **TC-1** §7 用例 9（主将战死 + 出征终止） | AC-1/2/5 | **Given** 刘表势力从 `xiangyang` 出征至强守军目标城（攻方兵力取可全灭的小股值，如 1–9 兵全步兵），主将 `liu-biao`、副将 `cai-mao`，主将结算前 `status='alive'`、`office='administrator'`；**When** 以 `advance-day` 推进至到达日触发 `resolveCampaigns`，结算后攻方存活合计为 0（守方胜、目标城不易主）；**Then** 主将 `status='deceased'`、`deathDate` 精确等于结算当日 `{...state.date}`、`office='none'`，该 `campaign` 不在 `campaigns` 中，且主将 `deathDate` 不晚于该日（未被延迟到月度）。 |
| **TC-2** §7 用例 9（副将返城无兵） | AC-3 | **Given** 同 TC-1，副将 `cai-mao` 结算前 `status='alive'`、`office` 非 none、`cityId=fromCityId` 的出征；**When** 同 TC-1 结算；**Then** 副将 `status='alive'`、`deathDate` 保持原值不变、`cityId === campaign.fromCityId`，且出发城 `movableGarrison` 三兵种相对战前增量 **0**（不带回兵力），目标城守军按既有 §5 结算但不含副将带回项。 |
| **TC-3** §7 用例 10（恰好 1 幸存） | AC-4/B1 | **Given** 构造攻方结算后存活合计 **恰好 1** 的出征（如 10 兵对高城防守军使伤亡 9、剩 1；或按 §4 公式选取使 `ceil(T×率)=T−1` 的兵力），主副将均存活；**When** `advance-day` 结算；**Then** 主将、副将 `status` 均为 `'alive'`、`deathDate` 均保持原值、`office` 均未被解除；战报照常生成，无战死日志。 |
| **TC-4** 伤亡率 >90% 但不全灭 | AC-4/B1 | **Given** 攻方伤亡率 > 90% 但结算后存活 ≥ 1（如 9 兵在极高守方防御下伤亡 8、剩 1）；**When** 结算；**Then** 主副将 MUST NOT 战死；证明战死不由伤亡比例触发（§5.1:108/:114）。 |
| **TC-5** 副将为 null | AC-3/B3 | **Given** 同 TC-1 但 `deputyId=null`；**When** 全军覆没结算；**Then** 主将按 FR-2 战死、`campaign` 终止，且 `persons` 不新增任何人物、无空副将字段被写入。 |
| **TC-6** 主将战前已死（既有场景） | B4 | **Given** 出征主将结算前已 `status='deceased'`（既有 `liubiao.ts:979` 的零统率结算路径）；**When** 该出征全军覆没结算；**Then** 既有「有效统率 0」结算语义不变，MUST NOT 对已故主将重写 `deathDate`/重复战死；若有副将，副将按 FR-3 存活返城无兵。 |
| **TC-7** 攻方获胜不改守方人物 | AC-7/B5 | **Given** 攻方战力 ≥ 守方防御、目标城有守方驻城人物且驻地在目标城；**When** `advance-day` 结算攻方获胜；**Then** 所有守方人物 `status`/`deathDate`/`office`/`cityId`/`factionId` 与结算前逐项相等（不战死、不撤离、不转浪人），仅城池归属/守军/战报按既有 §5 变化。 |
| **TC-8** 战报与暂停 | AC-6 | **Given** 玩家势力（`liu-biao`）参与且主将全军覆没战死；**When** 结算；**Then** 生成 `battle-complete` 通知与 `battleReport`（含 `commanderId`、攻方战后剩余 0 的既有字段），战死按 U1 口径记入报告组成，且该通知 `pause=true`；另 Given 与玩家无关的 NPC 战斗全军覆没；**Then** 该通知 `pause=false`、只进天下动态（§5.1:117、§7.1）。 |
| **TC-9** 互斥 / RNG / 确定性 | AC-5/8 | **Given** 记录 `rngState`、所有人物 `status`/`deathDate` 快照；**When** 两次以相同种子 + 相同出征/推进序列分别结算全军覆没；**Then** 两次结果深度相等、`rngState` 不变、无任何人物既战死又被俘（本切片无被俘字段写入）。 |
| **TC-10** 同批多支出征 | AC-8/B9 | **Given** 同日有两支到达出征：一支全军覆没、一支恰好 1 幸存；**When** 同一次 `advance-day`；**Then** 前者主将战死/副将返城无兵/出征终止，后者主副将均存活，两者互不串扰，战报各自独立。 |
| **TC-11** UI / E2E | AC-9 | **Given** 玩家势力一场全军覆没战死战报；**When** 经既有 dispatch/`advance-day` 渲染战报 modal 与战报栏；**Then** 战报可见主将、攻方战后剩余 0 人、进攻部队去向为出发城 0 人，日志含战死记录；玩家战斗照旧暂停。新增 UI 用例 MUST NOT 用 `exact`。 |

**验收总标准**：TC-1–TC-11 覆盖 §5.1 全部 MUST、§7 用例 9/10、§8 死亡三字段与 §7 边界；本任务完成 MUST NOT 被报告为整条 `R-MIL-004`、`21.05` 全部（含 §5.2 撤离）或其它子任务（`21.06`/`21.13`/`21.21`）完成。

---

## 10. 验证命令

仅使用 `package.json` 中真实存在的脚本（`:6-18`）；`pretest`/`pretypecheck`/`prebuild`/`pretest:e2e` 会调用开发参数生成器，按既有约定执行：

- `npm run typecheck`
- `npm test`
- `npm run build`
- `npm run test:e2e`

四项均为实现完成门禁；涉及战斗结算与 UI 呈现，不得以仅通过类型检查替代。**项目无 `lint` 脚本，MUST NOT 假定或新增 lint 工具**；`docs/tasks/19_automatic_spec_checks.md` 尚未实现，MUST NOT 写入 `spec-check` 或声称自动规格检查通过。既有基线（7 个 `TS2769`、11 个 UI 失败、E2E 历史失败）保持，新增用例 MUST 通过且 MUST NOT 借机修复基线。

---

## 11. 未决问题与 Orchestrator 裁定记录（已裁定，2026-11-20）

> 以下 U1/U2/U3/U4 已由 Orchestrator 于 2026-11-20 显式裁定；裁定均为对既有规则的落地解释，不改 `docs/rules/**` 正文、不创设玩法、不构成产品方向决策。规格据此由 `Draft` 升为 `Approved`。

- **U1 裁定（战报承载与不扩 schema）→ 采用候选 (a)：不扩 `Liubiao196BattleReport`，追加战死日志，依赖既有字段关联。** 与 `spec/recall-campaign-21-04.md` U1、`spec/training-degree-implementation.md` §13#12 对同型措辞的已批准口径一致。Developer MUST：战死在同一步追加明确战死日志（如「主将 X 于全军覆没中战死」），不改 `Liubiao196BattleReport` 结构、不改 `:3206-3234` 反序列化校验、不改 version/迁移；战死与战报的关联通过既有 `commanderId` + `won:false` + `casualties`（攻方损失=参战兵力、结算后存活 0）派生事实体现。登记为 `[状态: 推断]` 知悉项。
- **U2 裁定（出发城已易主时副将）→ 确认 Designer 理解，本切片可接受。** 本最小切片只覆盖「攻方战败、目标城不易主」；副将按 `cityId=fromCityId` 返回（有效城市引用、无悬挂状态）。「出发城已易主」的副将 §5.2 撤离交后续切片，本切片保持既有写法、不实现撤离/转浪人。B6 按此执行。
- **U3 裁定（死亡处理深度与玩家主将接替）→ 采用候选 (a)：复用 `resolvePersonDeaths` 完整收尾。** 事实依据：`resolvePersonDeaths`（`liubiao196.ts:1370-1440`）当前仅在月度健康判定 `:1734` 调用，`advanceDay` 战斗结算链（`:1981 resolveCampaigns`）不调用它；其触发条件为 `status==='alive' && deathDate` 到期，且内含 §5 要求的家庭/婚姻收尾、君主继承、玩家 §7 接替通知、personTransfers 清理。**Developer MUST**：在 `resolveCampaigns` 战死分支先写攻方主将 `deathDate=结算当日`（等于 `state.date` 与战报 date），再于同一步调用 `resolvePersonDeaths`，使 §5.1:112「遵循 08_character §5」与 §5.1:116「原子同一步」成立。**关键约束**：调用前该出征实体必须已从 `campaigns` 移除（`:962-964` 已满足），使 `resolvePersonDeaths` 内 `campaigns.map`（把主将死亡出征改为副将升任，`:1437-1439`）不会命中本次已终止的出征——战死 MUST NOT 触发「副将升任主将」（§5.1:112 出征终止优先于 §5:84 非战死来源的升任）。玩家主将战死时由 `resolvePersonDeaths` 生成 `successor-choice` 暂停通知，属 §5.1:117 + 08 §7 的正确后果；本切片 MUST NOT 改动既有 pause 计算（`:1022`）与 `isLiubiao196PlayerNotification`（`:155-166`），接替通知的暂停语义沿用该函数既有实现。若 Developer 发现复用会破坏上述约束，MUST 停止并报告 Orchestrator，不得静默降级为仅三字段。
- **U4 裁定（用例9「1,000 兵」与伤亡率上限张力）→ 确认 Designer 测试构造口径。** §7 用例9 的「1,000 兵全军覆没、结算后 0」是题设条件；因 §4 败方伤亡率严格 <90%，1,000 兵在公式下无法一次归零。测试口径：以**可真实归零的小股兵力**（经真实 `resolveCampaigns` 产出 0 survivor）为主要验收路径；可辅以显式合成 0-survivor 状态断言规则后果。MUST NOT 改规则数值或把该张力写成产品缺陷。此张力登记为规则内知悉项，不阻断规格。

---

### 原始未决问题（Designer 提交 Draft 时记录，供追溯）

以下为 Designer 保持 Draft 时登记的未决问题原文；其裁定见上。

- **U1（战报承载与「不扩 schema」口径，需裁定）：**`§5.1:117` 要求「玩家势力人物战死 MUST 记为战斗报告的组成部分」，但现有 `Liubiao196BattleReport`（`:80-89`）无「战死」字段，且 `:3206-3234` 对新字段有校验逻辑。本切片场景本身已生成真实 `battleReport`（§5:101）。候选：**(a)（推荐）** 不扩 `Liubiao196BattleReport`，同一步追加明确战死日志，并依赖报告既有 `commanderId` + `won:false` + `casualties`（攻方损失=参战兵力、存活 0）把死亡关联到该战报，满足「报告组成部分」且不改 schema/version（与 `spec/recall-campaign-21-04.md` U1、`spec/training-degree-implementation.md` §13 第 12 条的同型既有口径一致）；**(b)** 新增可选字段（如 `commanderDied?: boolean`）显式标记，须同步类型、反序列化校验、是否递增 `version`/迁移的判定。裁定前 §5 与 FR-7 按 (a) 的「不扩 schema」硬约束执行，Developer MUST NOT 自行扩字段。
- **U2（出发城已易主时副将，需确认口径）：**`§5.1:113` 明文「出发城市已不属于本方时，该副将 MUST 按 §5.2 撤离」，而 §5.2 是本切片 Out-of-Scope（需 `factionId:null` schema 变更）。Designer 的**待确认理解**（非裁决）：本最小切片只覆盖「攻方战败、目标城不易主」，副将按 `cityId=fromCityId` 返回（仍为有效城市引用、无悬挂状态）；「出发城已易主」交由后续 §5.2 切片，本切片保持既有写法、不实现撤离。请 Orchestrator 确认该边界在本切片可接受；B6 按此执行。
- **U3（死亡处理深度与玩家主将接替，需确认口径）：**`§5.1:112` 要求死亡处理遵循 `08_character.md` §5（含家庭收尾、君主继承、玩家 §7 接替），而任务最小切片只显式要求三字段 `status/deathDate/office`。候选：**(a)（推荐）** 复用既有 `resolvePersonDeaths:1370-1440`（在结算同一步先写 `deathDate=结算当日` 再调用，沿用疾病死亡路径 `:1732-1734`），使 §5 原子收尾（配偶/妾室、继承、玩家接替通知）自动一致；(b) 仅在 `persons.map` 写三字段（参照 `:1393`/`:1618`），玩家主将战死的接替另行处理。注意：玩家主将（当前 MVP 常为 `liu-biao` 本人）战死时，`§5:87`+§7 接替与「现有 pause 逻辑不变」（FR-7）如何叠加需明确。Designer 不自行裁决；裁定前 FR-2 至少保证三字段 + 出征终止同一步原子生效。
- **U4（§7 用例 9「1,000 兵全军覆没」与 §4 伤亡率上限的张力，需知悉/裁定测试口径）：**§4 败方攻方伤亡率严格小于 90%，`ceil(1000×<0.9) ≤ 900`，故 1,000 兵在公式下无法一次战斗归零；§7 用例 9 的「1,000 兵、结算后 0」是题设条件。Designer **不自行改写规则或数值**；测试口径建议用可真实归零的小股兵力或显式合成 0-survivor 状态断言规则后果（见 §9.2 构造说明）。请 Orchestrator 确认该测试构造口径；此为规则内张力记录，不阻断规格存在，但保持 `Draft` 直至裁定。

---

## 12. Designer 通读自检与交付摘要

- **自检结论**：逐条核对 `04_military.md` §5/§5.1/§7 用例 9/10、`08_character.md` §5/§7、`01_time.md` §7.1、`21_remaining_gaps.md:33`、`03_data_contract.md`、`02_rule_map.md:40/:86` 及真实代码落点后，规则正文之间未发现直接矛盾；规格全部要求均为对既有规则的可测转写，未创设数值、未改写规则、未扩大范围。已按 `spec/README.md` §Required contents 覆盖 Title/状态/来源需求/范围、FR、受影响模块、UI、数据状态、边界、AC+Given/When/Then、验证命令。
- **状态**：`Draft`（仅 Orchestrator 显式批准后改为 `Approved`；规格变更须经 Designer 修订并重新批准）。
- **覆盖摘要**：
  - 功能需求 **9** 条（FR-1 ~ FR-9，覆盖 §5.1 全部 MUST、死亡三字段、副将无兵返城、幸存不战死、互斥、原子、战报/暂停、守方不改、派生状态与确定性）；
  - 验收标准 **10** 条（AC-1 ~ AC-10）；
  - 具体测试用例 **11** 条（TC-1 ~ TC-11，含 §7 用例 9 主将战死三字段/副将返城无兵/出征终止与用例 10 恰好 1 幸存的精确状态断言）；
  - 边界用例 **12** 条（B1 ~ B12，含 0/1 幸存、无副将、主将已死、攻方获胜不改守方、出发城易主、在途派生、互斥、同批多支、RNG、月度、暂停）。
- **未决问题**：U1（战报承载/不扩 schema）、U2（出发城易主时副将）、U3（死亡处理深度与玩家主将接替）、U4（用例 9「1,000 兵」与伤亡率上限张力）；裁定前保持 `Draft`。
- **交付物**：仅本文件 `spec/battle-death-21-05.md`；未修改其它任何文件。
