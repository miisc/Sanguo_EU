# 按当前玩家身份判定暂停与随机事件（无势力分支）· Gap 21.16 任务实现规格

- **状态：`Approved`**。依据用户 2026-11-24「全部连续推进所有缺口」授权，由本次自主开发循环 Orchestrator 授权 Designer 直接产出 Approved 规格（与 `spec/identity-derivation-service-retire-21-13-14.md`、`spec/rise-in-arms-21-15.md` 的批准口径一致）。本批准仅表示本规格可作为 Developer 实现与 Simulator/Reviewer 验收依据；**不表示代码已实现、已运行或已验收通过**；亦**不代表 `21.16` 整条闭合或 `R-TIME-005` / `R-EVT-002` 整条完成**（见 §9）。
- **来源需求：**`docs/tasks/21_remaining_gaps.md:44` 的 `21.16`：「随当前玩家身份判定暂停与随机事件，无势力分支」，依赖 `21.13`。对应规则：`docs/rules/01_time.md` §7/§7.1（`:87`–`:115`）、§4 `:61`；`docs/rules/07_events.md` §3（`:22`–`:32`）、§5 用例 10（`:57`）。追踪 ID：`R-TIME-005`（`docs/implementation/02_rule_map.md:26`）、`R-EVT-002`（同文件 `:50`）。
- **任务性质：**本规格**不创设、不改写游戏规则**；游戏行为唯一权威为上述 `docs/rules/` 正文。全部玩法口径均来自已批准规则；本规格只把它们转写为可执行、可验证的任务要求。身份推导 helper 由 `21.13` 提供（批次 B 已落地），本切片是其第三个可见消费者。
- **Designer 工具边界：**本轮只创建/编辑本文件 `spec/identity-based-pause-events-21-16.md`；**不修改** `docs/`、`src/`、`tests/`、`e2e/`、`package.json`、其它 `spec/` 或任何状态文件；不实现代码或测试、不运行 npm 命令、不委派。
- **基线前提（用户确认背景，本轮未重复调研）：**`npm test` 429✓/0✗、`npm run typecheck` 与 `npm run build` Exit 0。批次 A（撤离/俘虏链）与批次 B（身份推导 helper 21.13、仕官/下野 21.14、起兵/自立 21.15）已落地。当前存档版本为 **v24**（`Liubiao196State.version: 24`，`src/simulation/liubiao196.ts:894`）；本切片**零 schema、零 version、零迁移、零加载校验结构变化**。

---

## 1. 切片边界裁定（最重要结论）

### 1.1 结论：**选 B（最小可验证切片）**，不是 A

**B 的定义（本规格范围）：**「玩家相关性判定去硬编码（战斗/死亡两类可无歧义推导的通知）+ 随机事件浪人无势力空候选分支 + §7.1:61 同日结算验证」。

**不纳入 A 的第三块——野望失效联动——的实证理由：**

1. `docs/tasks/21_remaining_gaps.md:44` 的 `21.16` 追踪列只写 `01_time.md` §7 与 `07_events.md` §3 / `R-TIME-005` / `R-EVT-002`，**完全没有引用 `09_ambition.md`**；野望在任务表中由 `21.18`（`:46`）承接，其追踪列明确含 `09_ambition.md` §1–§6 与 `R-AMB-001/002/003`，并写「身份类型依赖 `21.13`……野望转型（21.16/21.18）」。
2. 规则用例核对：`docs/rules/09_ambition.md:71` 用例 4 要求玩家武将持有「出任太守」下野后失效并**生成浪人类野望**；`:72` 用例 5 要求浪人持有「择主而仕」仕官后**判定达成**。用户背景中的「用例 9『玩家下野后当天第12步野望失效』」为引用笔误——`:76` 用例 9 实为「相同种子推进 10 年野望序列一致」；下野失效是**用例 4**。该项作为 Orchestrator 开放项 O-1 记录，不构成阻断。
3. 代码实证：`src/simulation/liubiao196.ts:546` 的 `rulerAmbitionDefinitions` 仅含 `AMB-L-01`..`AMB-L-05`；`:597` `rulerAmbitionIsComplete` 只识别 `AMB-L-*`，且开头 `if (!holder || !owner) return false`（`:600`）使浪人不可能达成；`:789` 失效后唯一兜底是 legacy `id:'earn-merit', title:'以功立名'`。`docs/content/04_ambitions.md` §1.2/§1.3 的 `AMB-O-*`（含「出任太守」）与 `AMB-R-*`（含「择主而仕」）**在代码中完全没有实现**。要在 21.16 内满足用例 4/5，等于实现整套武将/浪人野望目录——远超本任务行，属 `21.18`。
4. 与本切片相关的野望暂停**已经**按身份实现：`:178` `ambition-complete` 相关性用 `notification.id.startsWith('ambition-${state.playerPersonId}-')`，`:807` 玩家达成/失效通知 `pause: true`，NPC 通知 `:833` `pause: false`。因此 21.16 无需改野望判定或野望 pause。

**选 B 的其它理由：**随机事件浪人分支（用例 10）口径最明确、改动最局部（2 个判定点）、可在现有 `makeRoninPlayerState()` 夹具上直接验证；战斗/死亡相关性判定集中在 1 个导出函数 + 1 个 pause 生成点，可一次回归验证。三者都围绕「身份推导 helper 的玩家相关性」，改动面小且可一次跑完 `npm test` / typecheck / build，符合最小可验证原则。

### 1.2 §7.1:61 是否已满足：**已满足，只加测试、不改代码**

`advanceDay`（`:3364`–`:3434`）在入口 `:3365` 用 `isLiubiao196PlayerNotification` 门禁，通过后在**同一次调用内线性执行**第 1~12 步（战斗 `:3386` → 荆州局势 `:3409` → 历史事件 `:3410` → 外交 `:3411` → 月初结算 `:3419`–`:3433` → `settleDailyAmbitions` `:3433`）。暂停通知只是被追加进 `notifications`，**不中断循环**；下一次 `advance-day` 才被入口门禁挡回。因此「第 12 步后统一生效、不中断当天剩余步骤、不重复执行」由现有架构保证（对应 `01_time.md:61`、`:152`、`:156`）。本切片 MUST 新增一条 TC 固化该性质，MUST NOT 为此改动 `advanceDay` 结构。

---

## 2. 硬编码判定点分类清单（逐行号，Developer 必读）

> 来源：`grep -n "'liu-biao'" src/simulation/liubiao196.ts` 全量结果。分类口径：**只有「玩家相关性判定」才属 21.16**；开局内容/固定剧本势力/迁移/校验/权限守卫均不属本切片。行号为 Designer 起草时只读核对所得，Developer 以当前源码为准；若行号漂移 MUST 按语义定位，MUST NOT 按数字盲改。

### 2.1 本切片 MUST 改（玩家相关性判定，4 处）

| 行号 | 原文要点 | 分类 | 改法 |
|---|---|---|---|
| `:180`–`:181` | `isLiubiao196PlayerNotification` 中 `battleReport.attackerFactionId === 'liu-biao' \|\| defenderFactionId === 'liu-biao'` | **玩家相关性（战斗通知）** | 改为调用 `getLiubiao196IsRelatedToPlayerFaction`，按攻方主将/副将与守方君主判定（FR-1）。 |
| `:186` | `death-${person.id}` 通知按 `person.factionId === 'liu-biao'` 判定相关 | **玩家相关性（死亡通知）** | 改为 `getLiubiao196IsRelatedToPlayerFaction(state, person.factionId, person.id)`（FR-2）。 |
| `:1711` | 战斗 pause `campaign.factionId === 'liu-biao' \|\| target.ownerFactionId === 'liu-biao'` | **玩家相关性（pause 生成点）** | 改为按攻方主将/副将、守方君主即时推导（FR-3）；必须使 `:1716` 的 `battle-complete` 通知 pause 与 `:180` 判据一致。 |
| `:3070`、`:3089` | `randomEventCityMatches` 取 `faction(state,'liu-biao')`；候选城市 `ownerFactionId === 'liu-biao'` | **玩家相关性（随机事件玩家势力来源）** | 改为 `getLiubiao196PlayerFactionId(state)`；为 null 时候选集为空（FR-4）。 |

### 2.2 本切片 MUST NOT 改（明确分类与理由）

| 行号 | 分类 | 不改理由 / 归属 |
|---|---|---|
| `:184`、`:2945`、`:3055` | 历史事件相关性 / pause（`factionIds.includes('liu-biao')`、`pause:true`） | `eventCatalog.ts:236` 的 `HistoricalEventDefinition` 只有 `factionIds`、无人物级锚点；浪人「涉及玩家人物本人」无法从现有数据无歧义推导，强改会把 5 条事件全判为不相关或全判为相关。列开放项 O-2，后续切片处理。**本切片不宣称 §7.1 历史行全闭合。** |
| `:235`–`:236`、`:249`、`:257`、`:262`、`:264`、`:322`、`:337`–`:339`、`:354`、`:359`、`:367` | s196 开局内容：城市归属、势力名录、君主映射、继承人、家族、人物初始势力/配偶/继承人 | 固定开局/内容层，非玩家相关性判定；改它会破坏 s196 与 v24 加载校验（`:4664` 等）。属 `21.11`/`21.12`。 |
| `:380` | `liubiao196PlayableCharacterIds = ['liu-biao']` | 多剧本角色可选范围，属 `21.12`。 |
| `:894`、`:896`、`:911` | 初始 state（playerPersonId / rulerPersonId / 历史初始野望 / 初始资源） | 开局固定值，v24 结构；非运行时相关性判定。 |
| `:2836` | `resolveNpcDiplomacy` 只处理 `fromFactionId === 'liu-biao'` 的待回应提议 | 与 `:3710` 发送守卫同源：当前只有玩家势力能发提议；属 `21.13` 完整权限表 + `21.12`，非 pause 判定。 |
| `:2867`（及 `:2869` log） | 外交通知文案「刘表提出的……」 | **固定开局文案，不是玩家相关性判定**：pause 恒为 true 且该通知由玩家提议的回应产生，相关性由 `:188` 默认分支保证。文案改为动态势力名属多剧本本地化（`21.12`），本切片不改。 |
| `:2885`、`:2894`、`:2895` | 荆州局势「襄阳/新野/宛城属 liu-biao」条件 | 剧本专属局势规则（`content/02_events.md` §1.1），与玩家身份无关；`01_time.md:103` 该情形恒暂停。 |
| `:2922`、`:2933`、`:2937`、`:2990`、`:2991`、`:2998`、`:3029`、`:3035`、`:3040` | 历史事件固定结果的实体锚点（刘表存活、新野归属、曹操南下目标等） | 事件内容固定结果，由 `content/02_events.md` 授权；改名会改写史实结果，非玩家相关性。 |
| `:3186` | `applyEventEffect` 把金/粮写入 `'liu-biao'` 势力 | 随机事件**效果施加**落点。本切片使浪人候选集为空，该路径对目标状态不可达；改为动态势力来源属 `21.12`。列开放项 O-3，不改。 |
| `:3210`、`:3240` | NPC 策略/增援跳过玩家势力 | NPC AI 与「玩家势力」排除口径，属 `21.13` 权限表/NPC 策略，非 pause 或事件抽取；不改。 |
| `:3590`、`:3655`、`:3710`、`:3731`、`:3891`、`:3939` | 内政/出征/外交/征募的「仅玩家势力可操作」守卫 | `21.13` 完整权限表，用户显式列为 Out-of-Scope；不改。注意：这些是**权限**硬编码，不是**通知相关性**硬编码。 |
| `:4270`–`:4480`（含 `:4292`、`:4383`、`:4386`、`:4417`、`:4424`） | 旧档迁移与剧情标志恢复 | 历史版本迁移，现行 v24；零迁移边界。 |
| `:4664`、`:4783`、`:4784` | 加载校验（继承人、提议终态、势力归属不变量） | s196 结构校验，零校验结构变化边界。 |

### 2.3 关键代码事实（只读核对）

- 身份 helper：`getLiubiao196PersonIdentity:1892`（`ronin`/`ruler`/`officer`/`null`）、`getLiubiao196PlayerFactionId:1900`（浪人/已故返回 `null`）、`getLiubiao196IsRelatedToPlayerFaction:1906`（有势力按 `candidateFactionId === playerFactionId`，无势力回退 `candidatePersonId === state.playerPersonId`）。**三者 MUST 直接复用，MUST NOT 复制其逻辑。**
- 暂停门禁的关键杠杆：`advanceDay:3365` 只用 `isLiubiao196PlayerNotification` 判定是否阻止推进（**不检查 `notification.pause` 字段**）；`:1550` 的俘虏暂停辅助才同时检查 `notice.pause`。因此把 `:180/:181/:186` 改对即可让门禁按身份生效；本切片 MUST NOT 改门禁结构或 `pause` 字段语义。
- 随机事件链路：`rollMonthlyRandomEvent:3083`（入口 `:3084` 用 `isLiubiao196PlayerNotification` 跳过未处理通知）→ 30% 抽取 `:3085`–`:3086` → 候选 `:3087`–`:3094` → 权重/城市抽取 `:3096`–`:3104` → 通知 `:3112`–`:3118`。浪人时**必须在候选阶段返回空集**，30% 那一次 RNG 仍须消耗，之后 MUST NOT 再消耗。
- 随机事件效果：`applyEventEffect:3181` 仅由 `:3837` 的 `resolve-random-event` 调用；金/粮入账写 `'liu-biao'`（`:3186`）。
- 野望（边界确认）：`settleDailyAmbitions:733`–`:843` 第 12 步判定；达成/失效判定 `:759`–`:761`；玩家通知 `pause:true` `:801`–`:808`；NPC `pause:false` `:825`–`:835`。本切片不改。
- 测试夹具：`tests/liubiao196.test.ts:6865` `makeRoninPlayerState()` 已构造通过 v24 整档校验的浪人玩家状态（玩家 `factionId:null`、顶层 `rulerPersonId:null`、野望改 `earn-merit`、势力君主改蔡瑁并补 rulerAmbition）；`:6889` `makeOfficerPlayerState()` 构造玩家为武将状态；`:117` `advanceDaysResolvingPlayerNotices` 为通用推进+清通知助手。Simulator MUST 复用这些夹具或从它们推导等价夹具，MUST NOT 造非法存档。

---

## 3. 规则锚点（仅引用，不改写）

| 规则锚点 | 本切片对应要求 |
|---|---|
| `docs/rules/01_time.md` §7.1 `:91` | 「玩家身份与玩家势力 MUST 按 `rules/10_identity.md` 即时推导；有势力按玩家势力，浪人按玩家人物本人」——FR-1/FR-2/FR-3 的总纲。 |
| `01_time.md` §7.1 `:95`–`:98`、`:104`–`:109`、`:113` | 战斗/历史事件/野望/死亡/被俘等暂停表；「凡是暂停的通知 MUST 与当前玩家相关；浪人时 MUST 涉及玩家人物本人；其他通知 MUST NOT 暂停」——FR-1/FR-2/FR-3，历史行见 O-2。 |
| `01_time.md` §4 `:60`–`:62`、§7 用例 `:152`、`:156` | 第 12 步读取前 11 步全部结果、暂停在第 12 步后统一生效、恢复不补算——FR-6（验证性）。 |
| `docs/rules/07_events.md` §3 `:27`–`:31` | 候选三条件；「玩家为浪人且没有玩家势力时候选集合 MUST 为空；MUST NOT 将所在城 NPC 势力当作玩家势力」；「没有候选事件时 MUST NOT 追加额外随机数消耗」——FR-4/FR-5。 |
| `07_events.md` §3 `:23`–`:26`、§5 用例 `:51` | 月初第 5 步抽取、30% 判定、未处理通知跳过且不耗 RNG——FR-5。 |
| `07_events.md` §5 用例 10 `:57` | s200 黄巾渠帅（浪人）候选空、不以其所在城 NPC 势力代替——TC-2。 |
| `07_events.md` §4 `:36`、§5 用例 6 `:58` | 事件二选一与未选择前不推进；随机事件通知 `pause:true` 保持不变——FR-8（既有行为保持）。 |
| `docs/rules/10_identity.md` §1/§3（由 `21.13` 落地） | 三身份即时推导、不另存字段——FR-1..FR-4 直接复用 helper。 |
| `docs/implementation/02_rule_map.md` `:26`、`:50`、`:89` | `R-TIME-005`/`R-EVT-002` 的「待实现」描述与差异登记；实现后只更新局部状态，MUST NOT 标整条完成（§9）。 |

---

## 4. 功能需求（FR-1..FR-9）

### FR-1 — 战斗通知相关性去硬编码
`isLiubiao196PlayerNotification`（`:176`）的 `notification.battleReport` 分支 MUST 调用 `getLiubiao196IsRelatedToPlayerFaction`，分别以攻方势力+主将、攻方势力+副将（若存在）、守方势力+守方现任君主为候选判定；**MUST NOT** 再出现 `'liu-biao'` 字面量。守方君主须从「判定当时的 `state.factions`」派生（势力不存在或君主为 null 时该候选为 false）。该函数的其它分支（`:177`–`:178` 的 `succession-choice`/`person-event`/`ambition-complete` 按 `playerPersonId`、`:188` 默认 true）保持不变。

### FR-2 — 死亡通知相关性去硬编码
同函数 `notification.id.startsWith('death-')` 分支 MUST 改为 `getLiubiao196IsRelatedToPlayerFaction(state, person.factionId, person.id)`。玩家人物本人死亡（含浪人身份死亡）MUST 判为相关；玩家有势力时该势力任一人物死亡 MUST 判为相关；无关 NPC 死亡 MUST 判为不相关（若该通知 `pause:false` 则只进天下动态）。

### FR-3 — 战斗结算 pause 按身份生成
`:1711` 的 `pause` MUST 由以下谓词生成（值语义，不规定变量命名）：
`攻方相关(阵营= campaign.factionId, 人物= commander.id)` OR `副将相关(同上, campaign.deputyId)`（若存在） OR `守方相关(阵营= target.ownerFactionId, 人物= 该势力现任君主)`。必须保证 `:1716` 写入的 `battle-complete` 通知的 `pause` 值与 FR-1 对同一战报的相关性结论一致（避免「pause:true 但被门禁判为无关」或反之）。玩家为浪人且本人不是任何参战方人物时，NPC 战斗 `pause` MUST 为 false。

### FR-4 — 随机事件玩家势力来源改为身份推导；浪人候选空集
- `randomEventCityMatches`（`:3069`）的 `playerFaction` MUST 改成由 `getLiubiao196PlayerFactionId(state)` 取得，MUST NOT 硬编码 `'liu-biao'`。
- `rollMonthlyRandomEvent`（`:3083`）的 `cityOptions` 过滤（`:3089`）MUST 使用同一派生玩家势力 ID。
- **玩家为浪人（`getLiubiao196PlayerFactionId(state) === null`）时，候选集合 MUST 为空**：MUST NOT 用玩家所在城 `ownerFactionId` 代替，也 MUST NOT 用任何固定势力（含 `'liu-biao'`）代替；不得产生任何随机事件通知或 `randomEventHistory` 新记录。
- 玩家有势力时（含 `21.15` 起兵/自立后新势力），候选必须按该势力的城市与资源计算，行为与既有 s196 开局一致。

### FR-5 — RNG 消耗与原有抽取口径不变
- `:3084` 的未处理通知跳过（不消耗 RNG）保持不变。
- 30% 判定（`:3085`–`:3086`）消耗的**一次** `randomInt(...,100)` 保持不变；候选为空时（含浪人）MUST NOT 再调用权重抽取或城市抽取。
- 候选非空时的权重累减、城市均匀抽取、365 日冷却判定均保持不变。
- 本切片 MUST NOT 改动 `src/simulation/rng.ts`，MUST NOT 改变任何事件数值或 `eventCatalog.ts`。

### FR-6 — 同日结算不被暂停截断（验证性，无代码变更）
`advanceDay` 的第 1~12 步 MUST 在同一次调用内全部执行；暂停只在下一次 `advance-day` 生效，恢复后从下一天日期前进开始，MUST NOT 重放当天战斗、入城、月初结算或野望判定。Developer MUST NOT 为此改 `advanceDay` 流程；Simulator MUST 用 TC-6 固化。

### FR-7 — 零 schema / 零 version / 零迁移，v24 存档往返
MUST NOT 新增或删除持久化字段、MUST NOT 改 `version`（保持 **v24**）、MUST NOT 改 `deserializeLiubiao196State` 的校验结构或任何迁移分支。浪人状态与改动后的通知经 `serialize`→`deserialize` 往返 MUST 保持等价（见 TC-9）。

### FR-8 — 原子性、确定性与既有行为保持
- 门禁拒绝时（存在未处理玩家相关通知）`advance-day` MUST 返回原状态，不耗天、不耗 RNG：见 TC-10。
- 相同种子 + 相同操作序列 MUST 得到逐字段相同的状态（含 `rngState`、通知 ID、日志顺序）：见 TC-11。
- 固定刘表开局（有势力、君主）下的随机事件抽取、战斗暂停、死亡通知行为 MUST 与基线一致；`npm test` 既有断言 MUST NOT 被放宽或改写为适配新行为（见 FR-9、§8）。

### FR-9 — 文档联动义务（Developer 实现阶段；Designer 本轮不改）
按 `docs/README.md` §6，实现后 MUST 局部更新：`docs/implementation/02_rule_map.md:26` `R-TIME-005`、`:50` `R-EVT-002` 的「待实现」描述与 `:89` 差异登记（只记本切片进展），`docs/tasks/21_remaining_gaps.md:44` 的 `21.16` 进展栏。MUST NOT 改 `docs/rules/`、`docs/content/` 的规则/内容正文。

---

## 5. 关键裁定 U1..U13

- **U1（切片边界）：**选 B。只做「战斗/死亡相关性 + 随机事件浪人空候选 + §7.1:61 验证」；野望失效联动归 `21.18`，理由见 §1.1。用户背景「用例 9」更正为 `09_ambition.md:71` 用例 4（O-1）。
- **U2（逐行号分类）：**§2.1 四处改、§2.2 全部不改；判定标准是「玩家相关性判定」而非「出现 `'liu-biao'` 字面量」。权限守卫（`:3590` 等）属 `21.13`，文案与开局内容属 `21.12`/内容层，迁移/校验属零迁移边界。
- **U3（战斗相关性口径）：**`getLiubiao196IsRelatedToPlayerFaction` 的第 2 参为势力、第 3 参为人物；有势力时只看势力，浪人时只看人物本人。副将 MUST 单独判定（既有 `battleReport` 有 `deputyId` 字段）。
- **U4（死亡相关性口径）：**死亡通知直接传 `person.factionId` 与 `person.id`；浪人玩家死亡因 `candidatePersonId === playerPersonId` 自动成立，无需特例分支。
- **U5（历史事件不改）：**`:184`/`:2945`/`:3055` 保留现状并列 O-2。因 `eventCatalog.ts:236` 无人物级锚点，强制改造会引入新数据或误判；本切片不宣称历史行全闭合。
- **U6（随机事件浪人实现）：**候选空集的判定点放在 `rollMonthlyRandomEvent` 的 `cityOptions` 过滤（`:3089`），通过派生玩家势力为 null 自然产生空集；MUST NOT 用「玩家所在城 NPC 势力」兜底，也 MUST NOT 提前 `return` 跳过 30% RNG。
- **U7（粮草条件来源）：**`low-food`/`high-food`（`:3072`–`:3073`）取派生玩家势力资源；浪人状态因候选空集不会调用到，MUST NOT 为此新增分支。
- **U8（事件效果不改）：**`:3186` 保留，归 O-3/`21.12`；候选空集已保护浪人不进入 `applyEventEffect`。
- **U9（外交通知文案不改）：**`:2867`「刘表提出」是 s196 固定势力文案，不是相关性判定；`pause:true` 恒真且该通知由玩家提议回应产生。动态化属 `21.12`。
- **U10（§7.1:61 已满足）：**`advanceDay` 入口门禁 + 线性执行已保证同日不会被截断；只加 TC-6，不改流程。
- **U11（门禁口径不改）：**`:3365` 仅以相关性（不看 `pause` 字段）阻止推进是既有实现；FR-1/FR-2 通过修正相关性函数即可生效，MUST NOT 改门禁逻辑或通知结构。
- **U12（v24 措辞与零迁移）：**全文一律使用现行版本号 **v24**，MUST NOT 使用任何旧版本号措辞；CREATE/迁移/加载校验一律不动。
- **U13（不误标与推断标注）：**本切片只支持 `R-TIME-005`/`R-EVT-002` 局部进展；MUST NOT 标 `21.16`/`R-TIME-005`/`R-EVT-002` 整条完成。U5/U8 的「不改」是 Designer 基于现有数据的 [状态: 推断]（依据：`eventCatalog.ts:236` 仅 `factionIds`、`:3186` 受候选空集保护），不是规则正文结论；若 Orchestrator 裁定应改，MUST 回 Designer 修订规格并重新批准。

---

## 6. 验收用例 TC-1..TC-14（Given/When/Then）

> 所有 TC 均以 `tests/liubiao196.test.ts` 为落点；夹具优先复用 `makeRoninPlayerState()` / `makeOfficerPlayerState()` / `createLiubiao196State(196)` / `advanceDaysResolvingPlayerNotices`。断言 MUST 具体到字段/通知 ID/RNG 值，MUST NOT 只断言「有/无通知」。

### TC-1 — 既有行为不回归：固定刘表君主的战斗/死亡相关性
**Given** `createLiubiao196State(196)`，玩家为 liu-biao 君主。
**When** 调用 `isLiubiao196PlayerNotification`，分别传入 liu-biao 参与 / 纯 NPC 之间的 `battle-complete` 通知、玩家势力人物死亡 / 无关 NPC 死亡通知。
**Then** 前者为 `true`、后者为 `false`；与基线 429✓ 中的既有断言一致，无行为回归。

### TC-2 — 用例 10：浪人玩家随机事件候选为空、不多耗 RNG
**Given** `makeRoninPlayerState()`（玩家 `factionId === null`，所在城 `xiangyang` 仍属 NPC 势力 `'liu-biao'`），日期设为月初（每月 1 日），`rngState` 设为使 `randomInt(...,100)` 返回 `< 30` 的确定种子；`notifications` 为空。
**When** 执行一次 `advance-day`（或按现有测试方式直接调用月初抽取路径）。
**Then** 新增通知中**没有** `kind === 'event'` 且 `eventId` 存在的随机事件通知；`randomEventHistory` 深度不变；`rngState` 相对抽取前**恰好只消耗 30% 判定的一次**（与「候选非空」路径相比不消耗权重/城市两次）；MUST NOT 出现「以 liu-biao 城市为候选」的通知。

### TC-3 — 随机事件玩家势力来源改为派生：非 liu-biao 势力
**Given** 合法夹具：玩家人物 `playerPersonId='liu-biao'` 的 `factionId` 改为另一存活势力（如 `'cao-cao'`），原 `'liu-biao'` 势力仍有存活君主并持有 rulerAmbition（`makeOfficerPlayerState()` 变体，district 合法、通过 v24 往返校验），月初、`rngState` 强制 <30。
**When** 执行月初随机事件抽取。
**Then** 候选城市只能来自该玩家势力（以其 `ownerFactionId` 为过滤），**不得**来自 `'liu-biao'`；`low-food`/`high-food` 条件以该势力 `resources.food` 计算（可用一个定制 `RandomEventDefinition` 探针验证，不改 `eventCatalog.ts`）。

### TC-4 — 战斗 pause 按身份：无关 NPC 战斗不暂停
**Given** 浪人玩家状态（`makeRoninPlayerState()`），构造一场 `campaign.factionId` 与 `target.ownerFactionId` 都不是玩家本人相关的战斗（主将/副将/守方君主均非 `playerPersonId`），推进到结算日。
**When** 战斗结算。
**Then** `battle-complete` 通知 `pause === false`；`isLiubiao196PlayerNotification(state, notice) === false`；下一次 `advance-day` 正常前进（日期变化）。与「硬编码 liu-biao 时会误暂停」明确区分。

### TC-5 — 战斗 pause 按身份：浪人玩家本人参战仍暂停
**Given** 合法夹具中浪人玩家本人作为攻方主将或副将参与一场战斗（若 v24 校验不允许浪人在途出征，则改为直接以 `battleReport` 探针调用 `isLiubiao196PlayerNotification` 验证相关性，MUST 在报告中注明夹具限制）。
**When** 调用 FR-3 的 pause 谓词与 `isLiubiao196PlayerNotification`。
**Then** 二者均判为相关（`pause === true`），下一次 `advance-day` 被门禁挡回且状态深度不变。

### TC-6 — §7.1:61：第 3 步暂停不截断当天第 4~12 步，不重放
**Given** 月初某日状态，第 3 步将结算一场玩家相关战斗（产生 `pause:true`），且当日存在月初税收/人口增长（第 5 步）、野望第 12 步判定。
**When** 执行一次 `advance-day`，确认暂停后执行一次 `acknowledge-notification`，再执行一次 `advance-day`。
**Then** 第一次推进后的状态中：第 4~12 步产物全部存在（月初税收 log、`ambitionHistory`/通知按第 12 步口径生成），日期已前进到次日；确认通知仅移除该通知；第三次推进从再次下一天开始，MUST NOT 重复战斗战报、重复入账或重复野望判定。

### TC-7 — 死亡通知：浪人玩家死亡相关，NPC 死亡不相关
**Given** `makeRoninPlayerState()` 与同状态下的 NPC 人物（如 `'cai-mao'`）。
**When** 分别为两者构造 `id: 'death-<id>'` 通知并调用 `isLiubiao196PlayerNotification`。
**Then** 玩家本人死亡通知判为 `true`（即使 `factionId === null`）；NPC 死亡通知判为 `false`；断言不依赖 `'liu-biao'` 字面量。

### TC-8 — 玩家有势力时死亡相关性按势力而非固定势力
**Given** TC-3 的非 liu-biao 玩家势力夹具。
**When** 构造该势力人物死亡通知与 liu-biao 人物死亡通知，调用相关性函数。
**Then** 前者 `true`、后者 `false`；证明不再硬编码 `'liu-biao'`。

### TC-9 — v24 存档往返：浪人状态与改动后通知等价
**Given** 浪人玩家状态且含一条 `battle-complete`（`pause:false`）与一条玩家相关 `person-event`（`pause:true`）。
**When** `serializeLiubiao196State` → `deserializeLiubiao196State` 往返。
**Then** `version === 24`；通知 `kind`/`pause`/`battleReport` 字段等价；`getLiubiao196PlayerFactionId(after) === null`；无迁移或加载校验错误。

### TC-10 — 原子性：未处理玩家通知时 `advance-day` 返回原状态
**Given** 任一玩家相关暂停通知存在（战斗/随机事件/死亡之一）。
**When** 执行 `advance-day`。
**Then** 返回状态与输入深度相等（含 `date`、`rngState`、`notifications`、`log`、`randomEventHistory`）；不耗天、不耗 RNG、不改资源。

### TC-11 — 确定性：相同种子与操作得到逐字段相同状态
**Given** 两份相同种子（含相同 `rngState`）的浪人状态与有势力状态。
**When** 各自执行相同操作序列（含月初抽取、战斗推进、通知确认）。
**Then** 两份最终状态 `serialize` 字符串相等；尤其 `rngState`、通知 ID、日志顺序一致。

### TC-12 — 随机事件通知本身未被改动（既有行为保持）
**Given** 正常刘表君主开局、月初、`rngState` 强制 <30 且存在候选。
**When** 发生随机事件并调用 `resolve-random-event` 选择其一。
**Then** 通知 `kind==='event'`、含两个 `eventChoices`、`pause===true`；选择后 `eventChoices` 不再可选；确认仅移除结果通知不重复施加效果（`07_events.md` §5 用例 11）。证明 FR-4 只改候选来源，未改结算语义。

### TC-13 — 不改点的显式非回归：历史/外交文案与权限守卫
**Given** 同一初始状态的两份副本。
**When** 分别在 207-01-01 触发蔡夫人干政、在玩家势力发出外交提议后推进至回应日，并调用一个仅玩家势力可用的内政命令。
**Then** 蔡夫人干政通知的 `pause` 仍为既有值（`true`，见 O-2，本切片不宣称其按浪人身份改判）、外交通知文案仍含「刘表提出」（U9）、权限守卫的拒绝原因码不变（U2）。用于锁定本切片边界，MUST NOT 把这些当作已改造项。

### TC-14 — 全量门禁与类型检查
**Given** 实现完成的工作区。
**When** 运行 `npm test`、`npm run typecheck`、`npm run build`（命令须存在于 `package.json`）。
**Then** 三者 Exit 0；`npm test` 通过数不低于基线 429 且 0 失败；MUST NOT 通过放宽既有断言或重跑旧测试代替新增回归。

---

## 7. 文档联动（Designer 本轮不改，Developer 执行）

| 文件 | 联动内容 | 边界 |
|---|---|---|
| `docs/implementation/02_rule_map.md:26` | `R-TIME-005` 状态/备注：固定刘表开局已实现 + 本切片「战斗/死亡通知相关性按身份即时推导」局部进展；历史事件行仍标未闭合（O-2）。 | 只改本行局部；MUST NOT 标整条完成。 |
| `docs/implementation/02_rule_map.md:50` | `R-EVT-002`：`07_events.md` §3浪人空候选集已实现；仍受 `21.12` 多剧本限制。 | 同上。 |
| `docs/implementation/02_rule_map.md:89` | 差异登记 Update：`R-TIME-005`/`R-EVT-002` 从「待执行 21.16」改为本切片已落地项 + 剩余项（历史事件人物锚点、多剧本）。 | 不删历史记录；不写新规则。 |
| `docs/tasks/21_remaining_gaps.md:44` | `21.16` 进展栏只记本切片实际完成项；保留「整条仍待执行」措辞（历史事件/多剧本/野望仍未闭合）。 | MUST NOT 标完成。 |
| `spec/identity-based-pause-events-21-16.md` | 若实现发现与规则正文冲突，回 Designer 修订并重新批准后方可继续。 | 本文件由 Designer 独占。 |

`docs/rules/`、`docs/content/` 正文 MUST NOT 改动；`src/simulation/eventCatalog.ts`、`src/simulation/rng.ts` MUST NOT 改动（FR-5）。

---

## 8. Agent 流程与验证期望

- **执行链：**Orchestrator → Developer → Simulator → Reviewer → Orchestrator（`.github/copilot-instructions.md` §已批准规格工作流）。本规格状态 `Approved`，Developer 方可实现。
- **Developer：**先读本规格全文与原始需求；只改 `src/simulation/liubiao196.ts`（FR-1/FR-2/FR-3/FR-4）与 `tests/liubiao196.test.ts`（TC-1..TC-13 的新增/加强断言）；按 §7 局部更新文档。MUST NOT 改 `docs/rules/`、`eventCatalog.ts`、`rng.ts`、UI 代码、迁移/校验结构、`package.json`。
- **Simulator：**独立读规格推导 TC-1..TC-14，实际运行 `npm test` / `npm run typecheck` / `npm run build`；证据含规格哈希、HEAD、脏文件指纹、原始输出与退出码；MUST 使用 PASS/FAILED/BLOCKED/NOT-RUN 区分；UI 非本切片范围（无新增 UI 行为，无 E2E）。
- **Reviewer：**按 gap → AC → TC → evidence 映射复核；特别核对 §2.1 四处确已改、§2.2 全部未改、TC-2 的 RNG 恰好一次、TC-6 的同日不截断、TC-9 的 v24 往返、TC-14 的全量门禁；MUST 返回且只返回一个总体结论（PASS/FAIL/BLOCKED）。
- **验证命令（存在于 `package.json`）：**`npm test`、`npm run typecheck`、`npm run build`。MUST NOT 假定 lint 或其它未配置脚本。
- **修正循环：**初始模拟/审查后最多两次修正；规格变更 MUST 回 Designer 并经 Orchestrator 重新批准。

---

## 9. 闭合边界与开放项

- **本切片闭合条件：**FR-1..FR-8 实现 + TC-1..TC-14 通过 + §7 文档局部联动 + Reviewer PASS。此时可称 `21.16` 的「战斗/死亡通知身份相关性 + 随机事件浪人空候选」部分完成。
- **MUST NOT 宣称：**`21.16` 整条闭合、`R-TIME-005`/`R-EVT-002` 整条完成、§7.1 全部暂停行按身份改造完成、野望用例 4/5 满足、`21.12`/`21.13`/`21.18` 任何整条完成。
- **开放项（交 Orchestrator 裁定，均不阻断本切片）：**
  - **O-1：**用户背景「用例 9『玩家下野后当天第12步野望失效』」与 `09_ambition.md:76` 用例 9 不符；实为 `:71` 用例 4。野望用例 4/5 归 `21.18`（§1.1）。
  - **O-2：**历史事件相关性（`:184`/`:2945`/`:3055`）缺人物级事件锚点（`eventCatalog.ts:236` 仅 `factionIds`）。后续须决定是新增事件人物字段（内容/数据层）还是定义基于固定结果具名人物的派生口径；不属本切片。
  - **O-3：**`applyEventEffect:3186` 的金/粮入账仍指向 `'liu-biao'`；本切片靠浪人候选空集保护不可达，多剧本时应随玩家势力来源统一改造（`21.12`）。
  - **O-4：**`:3365` 门禁只看相关性、不看 `notification.pause` 字段的既有口径本切片不改；如需统一为「按 pause 字段」须另立规格。
  - **O-5：**`21.16` 追踪列未引用 `09_ambition.md`，与用户背景中「野望失效联动」的期待存在口径差异；本规格以任务表权威行 + 代码实证为准，已按 B 裁定。
- **规则冲突：**Designer 逐条核对 §3 全部锚点、`21_remaining_gaps.md:44`、`02_rule_map.md`、真实代码与既有规格后，**未发现阻断性规则冲突**。若实现中发现与 `docs/rules/**` 正文冲突，MUST 停止并报告 Orchestrator，由 Designer 重订规格并重新批准；MUST NOT 改规则或放宽断言取绿灯。
