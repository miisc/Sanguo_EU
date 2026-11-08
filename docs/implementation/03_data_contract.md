# 数据契约与存档迁移

**层级** `implementation/` ｜ **用途** 统一定义状态字段、类型约束、不变量与存档迁移规则 ｜ **读者** 实现者、验收者、自动化 agent ｜ **上游** `docs/rules/`、`docs/content/`、`docs/implementation/01_architecture.md` ｜ **下游** 实现、测试、存档兼容

> 本文定义“数据必须长什么样”。行为判定仍以 `rules/` 为准。

## 0. 契约边界

- 规范状态是唯一权威数据源；UI 临时状态不得写入存档。
- 任何字段变更必须同步：本文件、`implementation/01_architecture.md`、`implementation/02_rule_map.md`、相关测试。
- 违反不变量的数据 MUST 在加载阶段被拒绝或显式迁移，MUST NOT 静默放行。

## 1. 顶层状态契约

字段名与类型以 `Liubiao196State` 为准；集合字段均为只读数组，元素按 `id` 唯一。

| 字段 | 类型 | 必填 | 约束 | 规则来源 |
|---|---|---|---|---|
| `version` | `16` | 是 | 当前格式版本；读档接受 4–16 并迁移为 16 | `rules/01_time.md` §8 |
| `seed` | `number` | 是 | 整数，`0..0xffffffff` | `rules/01_time.md` §8 |
| `rngState` | `number` | 是 | 整数，`0..0xffffffff` | `rules/01_time.md` §8 |
| `date` | `{ year, month, day }` | 是 | 公历合法日期 | `rules/01_time.md` §2 |
| `playerPersonId` | `string` | 是 | 必须存在于 `persons` | `content/01_world.md` §0 |
| `rulerPersonId` | `string` | 是 | 必须存在于 `persons` | `content/02_events.md` §1.1 |
| `designatedHeirPersonId` | `string` | 是 | 必须存在于 `persons` | `content/02_events.md` §1.1 |
| `ambition` | `Ambition` | 是 | 见 §2.7 | 无（见 `implementation/01_architecture.md` §6.1） |
| `historicalEvent` | `HistoricalEvent` | 是 | 荆州局势状态 | `rules/07_events.md` §2 |
| `historicalEvents` | `HistoricalEventRecord[]` | 是 | 每条历史事件恰一条记录 | `rules/07_events.md` §2 |
| `randomEventHistory` | `RandomEventRecord[]` | 是 | 至多一条 `pending` | `rules/07_events.md` §3–§4 |
| `successionEvent` | `SuccessionEvent` | 是 | 蔡夫人干政检查记录 | `content/02_events.md` §1.1 |
| `politicalBlocs` | `PoliticalBloc[]` | 是 | 领袖与继承候选必须存在于 `persons` | `content/02_events.md` §1.1 |
| `court` | `{ capital: 'changan'; rank }` | 是 | `rank` 整数 `1..100` | `content/01_world.md` §1.1 |
| `factions` | `Faction[]` | 是 | 至少 1 个势力 | `content/01_world.md` §3.4 |
| `cities` | `City[]` | 是 | 至少 1 座城市 | `content/01_world.md` §3.3 |
| `persons` | `Person[]` | 是 | 至少 1 名人物 | `content/01_world.md` §3.5 |
| `personRelations` | `PersonRelation[]` | 是 | 双方人物必须存在 | 无 |
| `armies` | `Army[]` | 是 | 可空 | `rules/04_military.md` |
| `campaigns` | `Campaign[]` | 是 | 在途出征，可空 | `rules/04_military.md` |
| `transfers` | `Transfer[]` | 是 | 在途调兵，可空 | `rules/02_map.md` §4 |
| `personTransfers` | `PersonTransfer[]` | 是 | 在途人物调动，可空 | `rules/02_map.md` §4 |
| `proposals` | `Proposal[]` | 是 | 外交提议，可空 | `rules/05_diplomacy.md` |
| `treaties` | `Treaty[]` | 是 | 条约，可空 | `rules/05_diplomacy.md` |
| `notifications` | `Notification[]` | 是 | `kind` 取 `battle-complete` / `diplomacy` / `event` / `ambition-complete` | `rules/01_time.md` §7 |
| `log` | `string[]` | 是 | 最多 500 条，按时间顺序 | `implementation/01_architecture.md` §3.1 |

## 2. 实体契约

### 2.1 City

| 字段 | 类型 | 约束 |
|---|---|---|
| `id` | `string` | 唯一，且在 `content/01_world.md` §3.3 中存在 |
| `name` | `string` | 非空 |
| `region` | 州枚举 | 与 `content/01_world.md` §2.2 一致 |
| `ownerFactionId` | `string` | 必须存在于 `factions` |
| `x` / `y` | `number` | 地图坐标 |
| `population` | `number` | 整数，`>= 1` |
| `land` | `number` | 整数，`>= 0` |
| `fort` | `number` | 整数，`0..100` |
| `fixedGarrison` | `number` | 整数，`>= 0` |
| `movableGarrison` | `number` | 整数，`>= 0`；不分兵种 |
| `mobilizedPopulationPercent` | `number` | `0..20`，允许小数 |

### 2.2 Faction

| 字段 | 类型 | 约束 |
|---|---|---|
| `id` | `string` | 唯一 |
| `name` | `string` | 非空 |
| `doctrine` | `'wangdao' \| 'badao' \| 'wodao' \| 'local'` | 枚举值限定 |
| `resources.gold` | `number` | 整数，`>= 0` |
| `resources.food` | `number` | 整数，`>= 0` |

### 2.3 Person

| 字段 | 类型 | 约束 |
|---|---|---|
| `id` | `string` | 唯一 |
| `name` | `string` | 非空 |
| `factionId` | `string` | 必须存在于 `factions` |
| `cityId` | `string` | 必须存在于 `cities` |
| `office` | `'none' \| 'administrator'` | `administrator` 即太守 |
| `leadership` / `might` / `intellect` / `politics` / `charisma` / `loyalty` | `number` | 整数，`0..100` |
| `status` | `'alive' \| 'deceased'` | 必填 |
| `deathDate` | 日期 \| `null` | 合法日期或空 |
| `successorId` | `string \| null` | 非空时必须存在于 `persons` |
| `politicalBlocId` | 派系枚举 \| `null` | 非空时必须存在于 `politicalBlocs` |

### 2.4 Campaign

| 字段 | 类型 | 约束 |
|---|---|---|
| `id` | `string` | 唯一 |
| `factionId` | `string` | 存在于 `factions` |
| `fromCityId` / `targetCityId` | `string` | 存在于 `cities` |
| `commanderId` / `deputyId` | `string` | 存在于 `persons` |
| `infantry` / `cavalry` / `navy` | `number` | 整数，`>= 0`，总和 `>= 1` |
| `food` | `number` | 整数，`>= 0` |
| `remainingDays` | `number` | 整数，`>= 0` |

### 2.5 Proposal / Treaty

| 字段 | 类型 | 约束 |
|---|---|---|
| `Proposal.action` / `Treaty.kind` | `'peace' \| 'alliance' \| 'marriage'` | 仅三种，对应求和 / 结盟 / 联姻 |
| `fromFactionId` / `toFactionId` | `string` | 均存在于 `factions` 且不相同 |
| `Proposal.daysRemaining` | `number` | 整数，`0..31` |
| `Proposal.createdDate` / `Proposal.expiresDate` | 日期 | 合法日期 |
| `Proposal.status` | `'pending' \| 'withdrawn' \| 'expired' \| 'accepted' \| 'rejected'` | 枚举值限定 |
| `Treaty.formedDate` | 日期 | 合法日期 |

### 2.6 Transfer / PersonTransfer

| 字段 | 类型 | 约束 |
|---|---|---|
| `fromCityId` / `targetCityId` | `string` | 存在于 `cities` |
| `route` | `string[]` | 发起时锁定的城市序列 |
| `Transfer.troops` / `Transfer.food` | `number` | 整数，`>= 0` |
| `PersonTransfer.personId` | `string` | 存在于 `persons` |
| `remainingDays` | `number` | 整数，`>= 0` |

### 2.7 Ambition

| 字段 | 类型 | 约束 |
|---|---|---|
| `id` | `'unify-jingzhou' \| 'earn-merit' \| 'expand-territory'` | 枚举值限定 |
| `title` | `string` | 非空 |
| `status` | `'active' \| 'completed'` | 提交后的状态恒为 `active`（达成即被下一条替换） |
| `completedDate` | 日期 \| `null` | `active` 时为空 |
| `targetCityCount` | `number \| null` | `expand-territory` 时为正整数 |
| `chain` | `number` | 正整数，每接续一条加 1 |

### 2.8 规则要求但尚未建模的字段

以下字段由 `rules/` 要求，当前 `Liubiao196State` 尚未包含。落地时 MUST 递增 `version` 并提供显式迁移（§5），MUST NOT 以默认值静默补齐。

| 字段 | 所属实体 | 类型 | 约束 | 规则来源 |
|---|---|---|---|---|
| `birthYear` | Person | `number` | 整数，取自 `content/01_world.md` §3.7 | `rules/08_character.md` §2 |
| `deathYear` | Person | `number \| null` | 整数或空；空表示寿限按出生年 + 65 计算 | `rules/08_character.md` §2 |
| `health` | Person | `'healthy' \| 'ill' \| 'severe'` | 开局为 `healthy`；重病不得任主将、副将或太守候选 | `rules/08_character.md` §3–§4 |
| `rulerPersonId` | Faction | `string \| null` | 必须存在于 `persons`；`null` 表示无君主势力。当前只有顶层 `rulerPersonId` 记录玩家势力君主，需扩展到每个势力 | `content/01_world.md` §3.4、`rules/08_character.md` §6 |
| `ambitionHistory` | 顶层 | `AmbitionRecord[]` | 已完成与已失效野望的逐条记录：类型、参数、完成或失效日期、所得奖励 | `rules/09_ambition.md` §2 |
| `reputation` | Person | `number` | 整数，`0..1000`；开局按 `rules/10_identity.md` §4 计算 | `rules/10_identity.md` §4 |
| `relations` | 顶层 `PersonRelation[]` | 数组 | 每对人物至多一条，含 `favor` 与 `trust`（整数 `0..100`，初值取 `rules/10_identity.md` §5.2）与 `lastVisitDate`（用于 30 日间隔校验） | `rules/10_identity.md` §5.2 |
| `captive` | Person | `{ byFactionId: string; cityId: string; sinceDate: 日期 } \| null` | 非空表示被俘；`byFactionId` 与 `cityId` 必须存在；处置或死亡时置空 | `rules/04_military.md` §5.3 |
| `truces` | 顶层 | `Truce[]` | 每条含双方势力 ID、`remainingDays`（整数 `>= 0`）与 `expiresDate`；同一对势力至多一条 | `rules/05_diplomacy.md` §7 |
| `cityWorks` | City | `{ lastDevelopDate?: 日期; lastFortifyDate?: 日期 }` | 用于 30 日冷却；易主时随城保留 | `rules/03_economy.md` §8 |
| `welfare` | City | `number` | 民生修正，整数 `-40..30`，开局 0；治安按 `100 + welfare - 2 × 动员 - 局势` 重算 | `rules/03_economy.md` §3、§9 |
| `training` | City | `number` | 训练度，整数 `0..100`，开局 50；影响攻方战力与可调守军防御 | `rules/04_military.md` §2、§2.1 |
| `civicWorks` | City | `{ lastPacifyDate?: 日期; lastRelieveDate?: 日期; lastLevyDate?: 日期; lastTrainDate?: 日期 }` | 三项民生行动与训练的冷却记录；易主时随城保留 | `rules/03_economy.md` §9、`rules/04_military.md` §2.1 |

补充约束：

- `Ambition.id` 枚举 MUST 扩展为 `content/04_ambitions.md` §1 的编号（`AMB-L-*` / `AMB-O-*` / `AMB-R-*`），并新增 `generatedIdentity`、`baseValue`、`generatedDate` 字段；当前 `ambition.status` 仍恒为 `'active'`，`'completed'` 与 `'failed'` 只出现在 `ambitionHistory` 的记录中。
- 身份 MUST 由 `factionId`、势力君主映射与存活状态推导，MUST NOT 新增 `identity` 字段（`rules/10_identity.md` §1）。
- 包含本节字段的下一个格式版本 MUST 为 `17`；`16 -> 17` 迁移只做字段注入（`birthYear`、`deathYear`、`health`、`Faction.rulerPersonId`、`ambitionHistory`、`reputation`、`relations`、`City.welfare`、`City.training`、`City.civicWorks`），MUST 保持既有存档可读；`reputation` 与 `relations` 的注入值 MUST 由 `rules/10_identity.md` §4 与 §5.2 的口径从既有属性计算，MUST NOT 统一填默认值。

## 3. 全局不变量

- 城市归属唯一性：每座城市恰好归属一个势力。
- 引用闭包：所有 `*Id` 引用必须可解析，禁止悬挂引用。
- 资源非负：`gold`、`food`、兵力、人口、守军任何时刻不得为负。
- 时间单调：`advance-day` 成功后日期只能前进 1 天。
- 决定性：同状态 + 同命令 + 同 RNG 状态，结果必须一致。
- 提议唯一性：同一势力对同目标同类型的在途提议同时最多一条。
- 条约一致性：同一对势力同类型条约不得重复。

## 4. 加载校验与失败策略

加载存档时按顺序执行：

1. JSON 可解析校验；
2. 版本校验；
3. 字段完整性与类型校验；
4. 跨实体引用与不变量校验；
5. 迁移（如需要）后再次校验。

任一步失败时：

- MUST 返回明确错误；
- MUST NOT 部分载入；
- MUST 保持当前运行状态不变。

## 5. 迁移策略

- 每次状态结构变更必须递增 `version`。
- 每个版本迁移器只负责 `N -> N+1`，按序串联，不允许跨版本“猜测补齐”。
- 迁移器不得修改行为语义，只允许结构重排、字段重命名、明确默认值注入。
- 无法安全迁移时必须拒绝加载，并给出可操作错误信息。

## 6. 变更模板

每次数据结构变更必须在 PR/任务中记录：

- 变更字段：新增/删除/重命名/类型变化；
- 不变量影响：新增或移除哪些约束；
- 迁移方案：版本号、迁移步骤、回滚策略；
- 测试覆盖：至少 1 个迁移成功用例 + 1 个迁移失败用例。
