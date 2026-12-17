# 任务：剩余缺口、核验与暂缓事项清单

**用途** 为既有工单未承接的已知差异建立可执行子任务 ｜ **读者** 实现者、验收者 ｜ **上游** `docs/implementation/01_architecture.md` §6、`docs/implementation/02_rule_map.md`、`docs/implementation/03_data_contract.md` §2.8–§2.10、既有任务记录 ｜ **下游** 分切片实现、测试与追踪更新

## 0. 基本信息

- 负责人：待分配；目标分支：执行时确定；状态：待执行。
- 本清单只登记当前已发现的缺口，不代表已经审计全部代码。已确认缺口记为待执行；仅有追踪状态或历史失败记录的项记为待核验；用户暂缓的项保留暂缓。
- `docs/tasks/01_autumn_harvest.md` 至 `docs/tasks/15_city_intelligence_fog.md` 保留各自已完成切片和历史门禁记录，不把剩余差异反向算作这些切片尚未实现。
- 版本口径：当前存档版本为 36（读档 4–36）；各切片记录中的较早版本号是实施时点口径，历史核验记录按记录时点保留，不覆盖当前版本。已批准墓碑规格（`spec/extinct-faction-id-tombstones.md`，2026-12-17 裁决 B，版本号同日修订为 v38）的目标口径为 v38 起只接受 v38 及以后、v4–v37 旧档整档拒绝且不迁移（v37 为未发布中间档），待 `21.09`/`21.10` 实现。
- 2026-12-13 Discovery 四项推断闭合：逐人个性/特技、逐城特产、水将效果、赠礼忠诚按用户“四项全推断，含赠礼忠诚”授权落为 `[状态: 推断]` 并允许消费；v33→34 按目录补缺、不改写已有非 null 值。权威依据与边界见 `spec/discovery-pending-authority-closure.md`，当前映射见 `docs/implementation/02_rule_map.md` §2 v34 补充与 `docs/implementation/03_data_contract.md` §2.16、§6.15。赠礼忠诚改变核心玩法已获用户明确确认；其余推断不得冒充史实核验或用户逐项确认。

## 1. 追踪 ID

- 规则、交互、动作、流程的逐项关联见 `docs/implementation/02_rule_map.md` §1；本清单各行列出规则 ID，不另定义玩法。
- 代表入口：`R-MIL-005` / `UI-MIL-003` / `A-MIL-003` / `F-MIL-002`；`R-ECO-006` / `UI-CITY-002` / `A-ECO-003` / `F-ECO-002`；`R-IDN-001` / `UI-PER-002` / `A-PER-002` / `F-IDN-001`。
- 子任务开工前按 `docs/tasks/00_task_template.md` 补齐该切片的 R/UI/A/F、代码和真实测试入口；未核验项不得因本清单存在而升级为已确认缺口或已实现。

## 2. 需求边界

- In-Scope：登记全部现有差异记录、缺失状态维度和未核验覆盖；明确任务归属、依赖与完成条件。
- Non-Goals：本次实现玩法、执行全量代码审计、引入状态机框架或 EventBus。
- 已有独立工单不重复开工：`docs/tasks/16_campaign_composition_snapshot.md`、`docs/tasks/17_designated_heir_candidates.md`、`docs/tasks/18_document_numeric_sources.md`、`docs/tasks/19_automatic_spec_checks.md`、`docs/tasks/20_player_action_coverage.md`。
- 数值消费者统一遵循 `docs/tasks/18_document_numeric_sources.md`。相关数据入口和来源按切片先落地，不把全量迁移完成作为所有任务的前提，也不引入循环依赖；缺精确来源的切片保持阻塞并标待确认。
- 执行顺序仍由 `docs/implementation/02_rule_map.md` §0–§2 决定；下表编号用于稳定引用，不等于排期顺序。

## 3. 子任务与验收

| 子任务 ID | 状态 | 缺口 / 任务 | 权威来源与追踪 | 实际前提 | 完成条件 |
|---|---|---|---|---|---|
| `21.01` | 已实现 | 城市工程：发展商业、发展农业与修筑城防 | `docs/rules/03_economy.md` §8；`R-ECO-006`；批准规格 `spec/fortify-city-21-01.md` | 商业 / 农业参数表生成与 v22 冷却记录、迁移已完成；城防由批准规格落地，参数以单一手写常量 `liubiao196FortifyParams` 提供（差异见 `docs/tasks/18_document_numeric_sources.md` §2.4.10） | 商业 / 农业 / 城防三项城市工程切片均已实现并测试：城防 `min(100, +5)`、150 金/100 粮、30 日独立冷却写 `cityWorks.lastFortifyDate`、易主与读档随城保留、log-only、原子拒绝与确定性，不耗天/RNG、不改通知/战报/暂停；模拟/UI/E2E 用例覆盖。此状态仅指三项城市工程切片，MUST NOT 据此标整条 `R-ECO-006` 完成或闭合 `21.21`；`21.02` 民生仍待执行 |
| `21.02` | 已实现（校正后验证：本轮类型检查与本切片 civic UI 测试通过；完整 suite 仍因既有外交参数生成器 CRLF/LF 字节差异失败，不得声称全套通过） | 玩家安抚、赈济、临时征税、`welfare`/治安重算、独立行动冷却、v28 存档迁移与 UI；另仅实现 `docs/rules/06_npc.md` §2.1 / §7 用例 13–14 要求的 NPC 安抚分支，并将月度征募及训练/民生 pass 共用城市顺序修正为该规则的完整优先级 | `docs/rules/03_economy.md` §3、§9；`docs/rules/06_npc.md` §2、§2.1、§7 用例 13–14；`R-ECO-007`（本切片范围）；`R-NPC-001`（局部覆盖） | 对应文档数值读取/生成切片仍未完成；沿用 `21.01` / `21.04` 的单一手写常量与 `docs/tasks/18_document_numeric_sources.md` `[状态: 推断]` 知悉项记录差异延续，不宣称消除前置差异 | 玩家三动作、民生字段、治安/人口联动、独立冷却、v28 迁移与校验、易主/存档保留及 UI 按批准规格覆盖。NPC 仅尝试规则要求的一次安抚并将两个指定 pass 按来袭敌军数、敌对邻邦数、城市 ID 完整排序；保持月初战略步骤顺序、征募数量/公式/资格、逐项资源记账及其他 NPC 决策规则不变。本轮类型检查通过；构建与 E2E 的既有新鲜结果为通过，本次未重跑（生产源、E2E 测试、配置与依赖均未变）。本轮全套模拟/UI 测试退出码 1，唯一失败为既有外交参数生成器输出 CRLF/LF 字节差异；civic UI disabled-reason 用例通过，旧测试夹具因无效非君主存档导致的断言失败已修正，不是最终运行失败。不得标整条 `R-ECO-007` 或 `R-NPC-001` 完成，亦不得闭合 `21.21`。后续安民合并由批准规格 `spec/civic-appease-merge.md`（Approved）承接：安抚民心与开仓赈济合并为安民 `gold`/`food` 两路径、共用 30 日冷却，`relieve-city` 与 `lastRelieveDate` 自 v29 移除，NPC 仅 `gold` 路径；本行历史状态文字保留，不据本合并改判 `R-ECO-007` / `R-NPC-001` 或 `21.21` 完成 |
| `21.03` | 已实现 | 训练守军动作、冷却与训练度成长 | `docs/rules/04_military.md` §2–§2.1；`R-MIL-007` | 用户 2026-11-15 授权合理推断后，训练参数依赖已解除（见 `docs/tasks/18` §2.4）；`train-troops` 命令、字段 / 快照（由 `docs/tasks/16` 承接）与数值验收（用例 20–22 / 12–14）已落地并有测试覆盖 | 训练扣费、增长、上限和冷却按 `[状态: 推断]` 的规则数值结算（用户 2026-11-15 授权合理推断，非来源核验通过、非用户明确确认，独立依据与局限见 `docs/tasks/18` §2.4）；战斗读取对应训练值；不重复实施快照；该子任务实现不代表整条 `R-MIL-001` / `R-MAP-002` 完成，其余验收待 `21.21` |
| `21.04` | 已实现 | 在途撤军与召回 | `docs/rules/04_military.md` §1.2；`R-MIL-005`；批准规格 `spec/recall-campaign-21-04.md` | 既有出征生命周期；无需等待战死或被俘系统 | `recall-campaign` 纯命令已实现：仅己方且 `remainingDays > 0` 的在途出征可召回（到达当日已结算移除则失败），君主身份授权（U2：君主亲自挂帅允许、非君主失败），返兵出发城三兵种且出征实体移除，损失 `min(总兵力−1, ceil(总兵力×10/100))` 按 §4 步→骑→水军分摊，粮草不退、出发城易主失败，原子拒绝且深度不变、不耗 RNG；U1 口径为成功仅追加一条 `log`、不新增 notifications、不扩 `Liubiao196BattleReport`，登记为 `[状态: 推断]` 知悉项（见 `docs/tasks/18` §2.4，不改规则正文）；10% 损失率手写常量沿用既有「无文档读取/生成入口」差异，不代表整条 `R-MIL-005` 之外规则或 `21.05`/`21.06`/`21.13` 完成；TC-1~TC-11 已由模拟/UI/E2E 覆盖 |
| `21.05` | 已完成（后续任务覆盖，非活动待办） | 全军覆没战死与城破人物撤离 | `docs/rules/04_military.md` §5.1–§5.2；`R-MIL-004`；批准规格 `spec/battle-death-21-05.md`、`spec/city-fall-evacuation-21-05.md`、`spec/event-city-transfer-evacuation-21-05.md` | 既有战斗/死亡收尾；产生被俘结果时先完成 `21.06` 的被俘字段切片；v23 `factionId` / `captive` 基础设施已就绪 | ①§5.1 攻方全军覆没战死切片已实现（主将三字段、副将返城不带兵、战死日志，TC-1~TC-11 由模拟/UI/E2E 覆盖）；②§5.2 战斗占领且守方结算合计 > 0 的城中人物撤离切片已实现：同一步撤离原势力驻城存活人物，专用目的地算法取道路天数最少且并列 ID 字典序最小者、不实际行军，原势力无城/有城但不可达转浪人并做 v23 引用闭包最小化清理，太守官职随城迁出（无城置 none），出发城易主副将按同口径撤离，只追加 log、不新增通知/暂停/战报字段、零 schema/version/迁移变化，模拟 15 例 + UI 1 例覆盖；③§5.3 用例 15（守军合计 0 被俘）已由 21.06 最小切片承接（判定 + 释放 + 30 日届满一般释放，见本表 `21.06` 行）；④§5.2 事件归属变化分支（张绣归附 199 / 孙权取江夏 208）已实现（批准规格 `spec/event-city-transfer-evacuation-21-05.md`）：在 `updateAdditionalHistoricalEvents` 的同一步以归属写入前原势力为基准复用 G9 撤离 helper（目的地 / 并列字典序 / 无城转浪人 / 官职清理 / 引用闭包 / log-only），张绣事件「部众转入曹操」条款排除撤离者（U7，规则优先于内容固定结果），黄祖死亡维持事件固定结果，零字段 / version（实施时 24，当前 25）/ 迁移变化，模拟 13 例 + UI 1 例覆盖；**已由 `21.06` 承接**：NPC 俘玩家专门分支（`spec/player-captive-ransom-21-06.md`）；被俘处置的四个单一命令（释放/届满见 `21.06` G10，索赎 G11、登用 G12、处斩见 `spec/execute-captive-21-06.md`）。**仍待**：全面资格联动的其余身份动作（`21.13`/`21.17`/`21.18`）与俘虏事件记忆（`21.20`）；整条 `21.06` 仍未完成。MUST NOT 标整条 `21.05` 或 `R-MIL-004` 完成；资格联动维度已由新框架验证闭合；其余身份动作属于已退役的玩家人物分支（见本文 §5 与已批准 `spec/player-faction-only.md`），俘虏事件记忆由 `21.20` C-54 闭合，故本行不再列为活动待办。整条 `R-MIL-004` 的规则覆盖状态仍按 `docs/implementation/02_rule_map.md` §1 追踪 |
| `21.06` | 已完成（后续任务覆盖，非活动待办） | 被俘判定、处置、释放、登用、处斩与赎金 | `docs/rules/04_military.md` §5.3、`docs/rules/08_character.md` §5；`R-MIL-006`；批准规格 `spec/captive-detention-21-06.md` | v23 字段/加载/迁移基础设施已就绪；战死（21.05）与撤离（21.05，用例 15 移交）已就绪 | ①**已实现最小切片**（批准规格 `spec/captive-detention-21-06.md`）：§5.3 被俘判定（守军合计 0 时恰好 1 名守方人物被俘，太守优先否则 ID 字典序最小；其余按 §5.2 复用 G9 helper 撤离，二者互斥）、被俘字段写入（v23 校验与存档往返）、释放口径（保持原势力、清 captive、迁回 §5.2 目的地、无城/不可达转浪人、不恢复官职）、30 日届满一般自动释放（日期序数、跨月跨年、当天释放、越档下一日步开头补释放）、玩家俘获当日暂停（复用既有 `battle-complete` 通知，不新增 kind、不死锁）、被俘期间最小 guard（太守/继承人/接替/顾问候选点排除 captive）、死亡清 captive；log-only、零 schema/version/迁移/校验结构变化，模拟 17 例 + UI 1 例覆盖；②**已实现索赎单一处置切片**（批准规格 `spec/ransom-captive-21-06.md`）：`ransom-captive` 命令（`{factionId, personId}`，仅俘获方君主且玩家可操作势力），金额 `charisma × 10` 从权威字段派生、原势力扣款/俘获方入账，金币不足/无合法支付方/届满一律原子拒绝；放人复用 G10 释放核心与 §5.2 目的地/引用闭包 helper 逐字段同构（无城/不可达转浪人、满足 v23），一条索赎 log + 一条复用 `'release'` 记忆，不新增 eventType/通知 kind、不碰 pause/战报/RNG/date，零 schema/version/迁移/校验结构变化，模拟 14 例 + UI 1 例覆盖；③**已实现登用单一处置切片**（批准规格 `spec/draft-captive-21-06.md`）：`draft-captive` 命令（`{factionId, personId}`，仅俘获方君主且玩家可操作势力），所属改俘获方、忠诚 60、官职为无、驻地保持俘获城（不迁往原势力城市，与释放/索赎严格区分）、清 captive；原君主（原势力君主且非被登用者本人）→俘获方君主好感 −40（经 `adjustPersonRelation`、trust 不变、clamp 0–100），本人即原君主/原势力无君主跳过 −40 并 log 注明；同一步显式清理旧势力君主/继承人/顶层继承人/`personTransfers`/`rulerAmbitions` 指向被登用者，在途出征主副将引用按 §5 停止并报告，不触发 §6 继承、不改 `playerPersonId`；一条登用 log + 一条复用 `'recruitment'` 记忆，不新增 eventType/通知 kind、不碰资源/城市数值/date/RNG/pause/战报，零 schema/version/迁移/校验结构变化，模拟 18 例 + UI 1 例覆盖。④**已实现处斩单一处置切片**（批准规格 `spec/execute-captive-21-06.md`）：`execute-captive` 命令（`{factionId, personId}`，仅俘获方君主且玩家可操作势力），标记 `deathDate`=当日后复用 `resolvePersonDeaths` 完成 §5 死亡原子收尾与 §6 继承（不新增 `deathReason` 字段、不改 `deathYear`），被处斩者状态已故、官职解除、清 captive；原势力其余存活人物（排除已故者/仍在押者/俘获方君主）对俘获方君主经 `adjustPersonRelation` 好感各 −10、trust 不变、clamp 0–100，与 §6 继位忠诚 −10 独立并存；非君主不触发继承、君主处斩按 §6 确定新君主、不改 `playerPersonId`；`rulerAmbitions`/`personTransfers`/势力与顶层继承人引用闭包清理，在途出征主副将引用按 §5 停止并报告且整笔原子拒绝；一条处斩 log + 恰一条复用 `execution` 的记忆（importance 2，无新 eventType/通知 kind），不耗天/RNG、不碰资源/城市数值/pause/战报，零 schema/version/迁移/校验结构变化，模拟 18 例 + UI 1 例覆盖。⑤**已实现 NPC 俘玩家专门分支**（批准规格 `spec/player-captive-ransom-21-06.md`）：无参 `pay-ransom`（U1，从状态派生 personId/capturerFactionId，仅被俘玩家本人可执行，不经常规城市行动资格过滤），金额 `charisma × 20`（用例 18 的 70→1,400）单一来源、原势力整笔支付（1,399 原子拒绝）、俘获方 NPC 不入账，复用 `releaseCaptiveCore` 放人、移除被俘暂停通知（不新增 kind/字段、其它暂停来源保持）；`releaseExpiredCaptives` 的保持态由专门分叉替代——届满 gold ≥ charisma×10（用例 18 的 700）复用抽取的 G11 索赎核心（原势力付/俘获方入账/release 记忆），gold <（用例 18 的 699）复用抽取的 G17 处斩核心（死亡 + 其余存活人物好感各 −10 + execution 记忆），系统 actor = NPC 俘获方君主、不新增通知 kind/eventType/字段；玩家死亡复用既有 `resolvePersonDeaths`/`succession-choice`/`choose-successor`，本切片不直接改写 `playerPersonId`；两分支原子、不耗 RNG、零 schema/version（实施时 24，当前 25）/迁移/加载校验结构变化，模拟 21 例 + UI 1 例覆盖。⑥**已实现被俘期间全面资格联动切片**（批准规格 `spec/captive-command-guard-21-05-06.md`）：公开 `applyLiubiao196Command` 入口统一拦截无专用守卫的玩家面向命令（默认玩家执行者、被移动者、主副将与城市行动官任一被俘即原子拒绝），已有专用 captive 守卫的命令保留原原因码；`advance-day`/`acknowledge-notification` 为例外，`pay-ransom` 为被俘玩家唯一可执行命令，三类俘虏处置目标豁免，但其专用守卫显式检查玩家执行者 `captive`，被俘玩家不得反向处置他人；NPC/系统内部经 `applyLiubiao196CommandInternal(..., { playerGuard: false })` 复用 Core，不把玩家被俘态误加给 NPC；`settleDailyAmbitions` 以 `advanceDay` 起始被俘快照跳过达成/失效判定，死亡终止仍照常处理，当日内部释放仍跳过、次日恢复。⑦**收口（2026-12-17）**：其余身份动作属于已退役的玩家人物分支（见本文 §5 与已批准 `spec/player-faction-only.md`），俘虏事件记忆由 `21.20` C-54 闭合；G10 判定/释放/届满、G11 索赎、G12 登用、G17 处斩、NPC 俘玩家专门分支、被俘命令守卫与野望暂停七项切片均已完成，本行不再列为活动待办。整条 `R-MIL-006` 的规则覆盖状态仍按 `docs/implementation/02_rule_map.md` §1 追踪 |
| `21.07` | 已完成（后续任务覆盖，非活动待办） | 补齐停战、劝降、借兵的待回应提议类型 | `docs/rules/05_diplomacy.md` §1–§2、§7、§9–§10；`R-DIP-001`；批准规格 `spec/diplomacy-proposal-types-21-07.md` | 既有提议结构；对应文档数据切片 | ①**已实现发起侧最小切片**：`Proposal.action` 与 `propose-diplomacy` 命令、加载白名单扩为六类；发起前置（劝降目标 ≤1 城、借兵需生效双向盟约）；只读资格 helper 与两处 UI 入口按权威状态派生禁用原因；新三类第 7 日走既有拒绝分支（过渡安全、非回应实现）；零 schema/version（24）/迁移，模拟 TC-1..TC-12 与 UI TC-9 覆盖。②**后续任务已覆盖**：六类回应判定（`21.08`）、停战字段/生效/到期（`21.09`）、劝降并入/借兵结算/赠礼/断交与 30 日冷却（`21.10`）均已落地；规则 `:15` 同类未到期协议去重与 `:93`/`:105` 30 日重复发起限制原为已知缺口；按批准规格 `spec/diplomacy-dedup-cooldown-closure.md`（顶层 Approved）：同类去重（永久条约 / pending / 未到期停战）、断交 `treatyKinds` 冻结与既有结果日冷却写入经独立探针与既有具名测试**核查完毕（verify-only，未重写、未降级断言）**；探针证实的真实缺口——撤回 `submission`/`aid` 不写冷却且缺 pause 通知、30 日内可重发同类提议——**已闭合**：撤回按撤回当日写 30 日冷却（复用 `upsertDiplomacyCooldown`、双向规范化势力对、`treatyKinds=[]`、不升 version/schema），同一步恰补一条既有 `diplomacy`/`pause=true` 撤回通知（不新增 kind/eventType），重发与只读预览共用 `diplomacyCooldownBlock` 与剩余天数派生，D+29 拒绝、D+30 恢复。缺口归属 `21.07`（`:15`/`:93`/`:105`），用户从 `21.10` 语境下选收口；作废路径（无存活接受方至 `expired`）经 Orchestrator 裁定不写冷却，仅登记归属与判断依据、不进待办。本行作为发起侧与去重/冷却收口切片已完成，不再列为活动待办；整条 `21.07` / `R-DIP-001` 的规则覆盖状态仍按 `docs/implementation/02_rule_map.md` §1 追踪。 |
| `21.08` | 已完成（后续任务覆盖，非活动待办） | 固定回应时点、联姻接受条件与新增回应分支 | `docs/rules/05_diplomacy.md` §3–§4；`R-DIP-002` | 新增类型的回应依赖 `21.07`；现有类型修正不必等待它 | 已实现（批准规格 G6 切片，仅现有三类回应判定的联姻分支修复）：第 7 日唯一回应、无存活接受方跳过至作废、存读档/推进速度一致的时点测试已固化；`resolveNpcDiplomacy` 按 §4 分派求和接受、联姻接受且不受势力方针限制、结盟仅霸道拒绝，共同拒绝（在途相互进攻/同类条约）对所有类型优先，接受仅生成对应永久条约与回应通知/日志/人物记忆，不改个人配偶/妾室/家庭履历/子女；过期测试契约按权威规则改写为接受预期并显式记录契约迁移。其余六类回应分支已由本行 G6 切片（现有三类）、`21.08` 切片 A（劝降 / 借兵）与 `21.09`（停战）覆盖，v23 已由历史迁移链承接（当前 v36）；本行不再列为活动待办，整条 `21.08` 的规则覆盖状态仍按 `docs/implementation/02_rule_map.md` §1 追踪 |
| `21.08`（21.08/21.10 切片 A 增补） | 已完成（切片；后续任务覆盖） | 劝降 / 借兵第 7 日回应判定 | `docs/rules/05_diplomacy.md` §3–§4；`R-DIP-002`；批准规格 `spec/submission-aid-diplomacy-21-08-10.md`（SHA 初版 `79949ba3…c1656`，D10 修订后 `3b0f3264…86ff3c4`，D1–D11） | 依赖 `21.07` 发起侧与 `21.09` 第 7 日骨架 | `resolveNpcDiplomacy` 中 `submission` / `aid` 已由过渡恒拒绝改为按 §4 判定：共同拒绝（在途互攻）优先、同类条约对两类恒不成立（D9）、借兵好感 ≥50、劝降好感 ≥60 ∨ 条件 2（D8：`defense < floor(相邻可调守军合计/2)`，道路判据同 `launch-campaign`），目标无城只按条件 1、目标与第三方结盟拒绝劝降；拒绝仅扣好感 −20/−10 并 clamp 0–100（D5），判定与后果在同一状态转换完成。现有求和 / 结盟 / 联姻 / 停战四类行为未改；赠礼 / 断交由 `21.10` 切片 B 覆盖，本增补切片已完成；整条 `21.08` 状态见上一行，不再列为活动待办。 |
| `21.09` | 规格已批准，待实现（限消亡势力 ID 墓碑与引用闭包） | 条约与停战效力、到期和出征权限 | `docs/rules/05_diplomacy.md` §5、§7；`R-DIP-003`；批准规格 `spec/truce-21-09.md`（修订批准 SHA `f0aba768…0f75f4`，D5） | 停战生命周期依赖 `21.07` 发起侧与 `21.08` 第 7 日回应骨架 | ①**21.09 停战切片已实现**（批准规格 `spec/truce-21-09.md`）：v26 顶层 `truces`（有序势力对 + 生效日 / 失效日 / 剩余天数），v25→26 迁移对所有旧档注入 `[]`，v4–v25 逐级到 26、整档校验与存读往返；停战发起去重（未到期停战 / pending）与只读禁用原因；第 7 日接受生成停战（60 日、生效日=回应当日、失效日=生效+60，D5 公式口径 196-03-08）、仅写生效日志不追加第二条通知 / 暂停（U3/D1）；每日第 1 步递减、失效日移除并写一条失效日志、无通知 / 暂停，读档后继续；玩家向停战对方出征原子拒绝且状态深度不变，四处 NPC 选敌入口接入同一独立判据；调兵 / 第三方出征 / 外交提议不受阻，永久条约语义与求和 / 结盟既有差异（D2）未改；外交文书分组显示「永久条约」与「停战」及剩余天数；模拟 TC-1–TC-11、UI TC-12、E2E 一条覆盖。**仍待**：劝降并入时停战保留（§9:88）属 `21.10`（D4），求和 / 结盟永久条约对玩家主动出征的既有差异（D2）未修且不宣称消除；`05_diplomacy.md` §12 用例 8 的 `196-03-09` 示例笔误按 D5 记录（该示例已于 2026-12-17 文档修订改为 `196-03-08`，公式与数值未变）；`docs/tasks/18` 无文档读取 / 生成入口差异延续（60 日单一带类型常量），不宣称消除。MUST NOT 标整条 `21.09` 完成（并入清理仍待）。2026-12-17：并入时的势力 ID 墓碑与跨系统引用闭包已由批准规格 `spec/extinct-faction-id-tombstones.md`（Approved，用户口径「并入后的 ID 永不复用」；规则依据 `docs/rules/05_diplomacy.md` §9）覆盖，该部分待实现，本行状态据此为「规格已批准，待实现」；同规格的旧档策略为 v38 起只接受 v38 及以后、v4–v37 整档拒绝且不补历史不迁移（v37 为未发布中间档） |
| `21.10` | 规格已批准，待实现（限消亡势力 ID 墓碑与引用闭包） | 势力赠礼、劝降并入、借兵与断交的结算及冷却 | `docs/rules/05_diplomacy.md` §8–§11；`R-DIP-003` | 待回应动作依赖 `21.07`–`21.08`；既有动作与观察者清理不重复实施 | 21.08/21.10 切片 A 与 21.10 切片 B 的赠礼/断交实现范围仅记为部分且已验证；切片 B 具名模拟/UI 测试为 B-TC-1–B-TC-8，赠礼/冷却/读档 E2E 证据见 `spec/diplomacy-npc-completion.md` §2（由 Orchestrator 提供）。完整 `21.10` 及 `R-DIP-003` 仍未完成；劝降完整墓碑等其余边界继续依赖各自任务，不得据此标整条完成。2026-12-17：劝降并入后的 ID 墓碑、停战保留引用与加载校验已由批准规格 `spec/extinct-faction-id-tombstones.md`（Approved，用户口径「并入后的 ID 永不复用」）覆盖，待实现；本行状态据此为「规格已批准，待实现」；同规格的旧档策略为 v38 起只接受 v38 及以后、v4–v37 整档拒绝且不补历史不迁移（v37 为未发布中间档） |
| `21.10`（21.08/21.10 切片 A 增补） | 部分完成 | 劝降并入、借兵结算与二者 30 日冷却 | `docs/rules/05_diplomacy.md` §8–§10；`R-DIP-003`；批准规格 `spec/submission-aid-diplomacy-21-08-10.md`（SHA 初版 `79949ba3…c1656`，D10 修订后 `3b0f3264…86ff3c4`） | 依赖 `21.07` 发起前置、`21.08` 判定与 `21.09` 停战保留语义 | ①劝降接受原子并入（§9）：全城易主、列举字段逐字段不变、`developmentFocus` 按 D6 重置 `null` 且 `cityWorks`/`civicWorks` 保留、钱粮并入、目标势力移除且无活动引用（D7）、人物忠诚 40 / 官职无 / 驻地健康不变、原君主为武将不继承、三类永久条约解除而 `truces` 按 D10 清理涉消亡势力记录（第三方存续停战保留递减）、在途出征解散不返兵、目标观察者情报全删且其他观察者快照保留、被俘人物转浪人留俘获城；②借兵接受（§10）双向转移金 `min(500, floor(金×25/100))` / 粮 `min(1000, floor(粮×25/100))`、不生成条约、接受方非负；③v27 顶层 `diplomacyCooldowns` 与 26→27 逐级迁移、整档校验、往返保留、读档不重置，发起与只读预览共用 30 日判据（D1 截止日当日恢复、拒绝日计起点）与中文禁用原因，文书显示剩余天数；结果恰一条 `pause=true` 回应通知（D4）。赠礼/断交现由切片 B 完成部分实现并由 B-TC-1–B-TC-8 与 E2E 基线覆盖；完整墓碑（D7）已由批准规格 `spec/extinct-faction-id-tombstones.md` 覆盖并待实现；MUST NOT 标整条 `21.10` 完成。 |
| `21.11` | 已完成（内容已齐，非活动待办） | 补齐世界、城市、道路、势力与人物内容 | `docs/content/01_world.md` §3、`docs/rules/02_map.md` §1–§3；`R-MAP-001` | `docs/tasks/18_document_numeric_sources.md` 的场景来源与数据入口切片 | 已按 `content/01_world.md` §2.2、§3.3–§3.6 建立 13 州、43 城、30 势力、32 人物、54 条道路（`src/simulation/worldCatalog.ts` 机械转写，v31→32 显式迁移并校验），逐实体、逐道路与内容表一致；`R5-M03 C-11/C-20` 覆盖目录与迁移。本行不再列为活动待办；`R-MAP-001` 的地图表现与其余规则覆盖差异仍按 `docs/implementation/02_rule_map.md` §1 追踪 |
| `21.12` | 已暂缓（超出当前固定 s196 产品范围） | 历史剧本/多人物开局扩展（非当前范围） | `docs/content/03_scenarios.md` §1、`docs/rules/10_identity.md` §2；`R-IDN-001` | 不构成当前工作的活动前置；当前产品目标以固定 s196 为准 | 当前不要求剧本选择或多剧本加载；`s200` / `s208` 仅为参考数据，不宣称可玩。重新纳入须经新批准范围 |
| `21.13` | 已退役（玩家人物分支；保留范围见 §5） | 君主、武将、浪人的即时身份推导与权限 | `docs/rules/10_identity.md` §1、§3；`R-IDN-001` | 无所属人物表达、引用校验与显式迁移的 v23 基础设施已就绪（仅 `factionId:null` 字段 / 22→23 迁移 / 加载校验，玩法仍待）；身份即时推导与权限属本子任务 | 不新增组合身份字段；玩家与 NPC 共用资格检查，权限随实际人物状态即时变化；21.13/21.14 最小切片已落地纯 helper（`getLiubiao196PersonIdentity` 等）并作为 `serve-faction` / `retire-from-faction` 的可见消费者（TC-1–TC-24 适用项），仕官/下野资格共用身份判定。**2026-12-17 退役：**玩家作为具体人物的权限锚点与身份切换部分按已批准 `spec/player-faction-only.md` 与本文 §5 退役，不再列为活动待办；保留的 NPC 身份推导、资格规则及固定 `playerFactionId` 势力治理范围见 §5，若实施须按新批准范围另立切片。 |
| `21.14` | 已退役（玩家人物分支；保留范围见 §5） | 自身移动、拜访、登用、人物赠礼、仕官、下野及名望/关系/冷却 | `docs/rules/10_identity.md` §4–§5；`R-IDN-002` | `21.13`；涉及被俘资格的切片依赖 `21.06` 的字段与校验 | 仕官/下野既有实现保持；拜访、登用他人、人物赠礼及相关 UI、冷却、关系、记忆与参数生成项已由 Verifier 独立核实。仍未完成：自身移动；§4 的战斗胜利、攻占城市、战败、月初君主/太守、劝降成功、断交及野望奖励声望变化均未在本任务实现/核验（§4 的初始声望、下野、登用成功变化不属于未完成项）。起兵/自立归 `21.15`，不得计入本行。**2026-12-17 退役：**玩家人物自身移动、拜访、个人登用、人物赠礼、仕官与下野的玩家行动入口及其专属冷却/反馈，按已批准 `spec/player-faction-only.md` 与本文 §5 退役，不再列为活动待办；NPC 人物关系、记忆与世界行动保留。 |
| `21.15` | 已退役（玩家人物分支；保留范围见 §5） | 起兵与自立 | `docs/rules/10_identity.md` §6、`docs/rules/04_military.md` §5.2；`R-IDN-003` | `21.13`、`21.05` 的撤离切片 | 资格、兵源、城池归属、人物/官职和新势力状态按规则原子转换；批准规格 `spec/rise-in-arms-21-15.md` 的最小切片已落地：无参 `rise-in-arms`（浪人，名望≥300/治安≤50/城非在途目标，守军清零后步兵名望×2、金名望/粮名望×2）与 `declare-independence`（太守，名望≥250/原势力≥2 城，方针沿用、守军保留、金 500/粮 1000），资格拒绝 vs 合法条件不满足分层原因码、身份推导 helper 可见消费者、只读权威预览、§5.2 撤离（复用 G9 并排除执行者）、原君主好感 −50 clamp、occupation 记忆、顶层君主镜像同一步写入且 `playerPersonId` 不变，仅玩家本人 UI 按钮与禁用原因；零 schema/version（实施时 24，当前 25）/迁移/加载校验结构变化，模拟 TC-1–TC-25 与 UI TC-21–TC-23 覆盖。**2026-12-17 退役：**玩家人物起兵或自立、藉此转换玩家控制身份的分支按已批准 `spec/player-faction-only.md` 与本文 §5 退役，不再列为活动待办；NPC 起兵、自立及其人物/势力世界模拟仍保留为独立范围（当前未实现），不得解释为 NPC 机制移除。 |
| `21.16` | 已退役（玩家人物分支；保留范围见 §5） | 随当前玩家身份判定暂停与随机事件，无势力分支 | `docs/rules/01_time.md` §7、`docs/rules/07_events.md` §3；`R-TIME-005`、`R-EVT-002` | `21.13` | 通知按当前玩家人物/势力关联；浪人没有势力时不抽取势力事件；同日结算不被暂停截断。按批准规格 `spec/identity-based-pause-events-21-16.md` 的最小切片已落地：战斗/死亡通知相关性与战斗结算 pause 改由身份推导 helper 即时推导、随机事件玩家势力改派生且浪人候选空集（30% RNG 仍消耗一次）、§7.1:61 同日不截断由 TC-6 固化，模拟 TC-1–TC-13 覆盖；O-1–O-5 不阻断。整条仍待执行：历史事件人物级锚点（O-2）、事件效果落点（O-3）、野望目录（`21.18`）；原多剧本扩展关联 `21.12` 已暂缓，非当前产品范围或活动前置。**2026-12-17 退役：**以玩家人物身份或“玩家无所属势力”为前提的暂停、事件目标分支按已批准 `spec/player-faction-only.md` 与本文 §5 退役，不再列为活动待办；固定玩家势力关联与一般随机事件规则保留，`R-TIME-005` / `R-EVT-002` 的规则覆盖状态仍按 `docs/implementation/02_rule_map.md` §1 追踪。 |
| `21.17` | 已退役（玩家人物分支；保留范围见 §5） | 浪人婚配、被俘家庭资格与死亡/继承/接替边界 | `docs/rules/08_character.md` §5–§7、§9–§11；`R-CHA-003`、`R-CHA-004` | `21.13`、`21.06` 的字段/死亡清理；主动立嗣仍由 `docs/tasks/17_designated_heir_candidates.md` 承接 | 补齐对应未覆盖分支；不重写已完成家庭/继承切片；接替者资格与新身份/野望一致。按批准规格 `spec/ronin-marriage-captive-family-21-17.md` 的最小切片已落地：婚配显式势力口径（同势力非 null ∨ 双方 null）与双方未被俘、妾室候选未被俘、浪人不可纳妾；死亡后再婚/接替边界只加断言不改既有逻辑；模拟 TC-1–TC-12/TC-14 与 UI TC-13 覆盖。其余分支（主动立嗣、纳妾执行者被俘规则空缺、NPC 主动婚配、其余身份权限项、完整家庭/记忆覆盖、野望多剧本）仍待执行。**2026-12-17 退役：**仅供玩家人物接替/选择身份的专属分支按已批准 `spec/player-faction-only.md` 与本文 §5 退役，不再列为活动待办；NPC 家庭、被俘资格、死亡、继承与接替规则继续保留并按各自缺口核验（`R-CHA-003` / `R-CHA-004` 规则覆盖状态仍按 `docs/implementation/02_rule_map.md` §1 追踪）。 |
| `21.18` | 已退役（玩家人物分支；保留范围见 §5） | 武将/浪人野望、被俘暂停与其他剧本初始野望 | `docs/rules/09_ambition.md` §1–§6、`docs/content/04_ambitions.md`；`R-AMB-001`、`R-AMB-002`、`R-AMB-003` | 身份类型依赖 `21.13`；被俘依赖 `21.06`；s200/s208 初始野望属于已暂缓的 `21.12` 扩展，不是当前活动前置 | 目录生成、进度基准、奖励、历史、暂停及身份转换按规则；旧占位不得冒充完整目标。当前固定 s196 目标与其余身份/被俘边界仍按本行范围核验。**2026-12-17 退役：**玩家个人野望与以玩家人物身份转型为目标的分支按已批准 `spec/player-faction-only.md` 与本文 §5 退役，不再列为活动待办；`rules/09_ambition.md` §1 现仅允许 NPC 君主持有野望，武将/浪人目标不再是规则要求；`s200` / `s208` 初始野望仍按 `21.12` 暂缓。`R-AMB-001`–`R-AMB-003` 的规则覆盖状态仍按 `docs/implementation/02_rule_map.md` §1 追踪。 |
| `21.19` | 已完成 | 顾问完整动作候选与持久观测时效/风险 | `docs/rules/06_npc.md` §8、`docs/rules/02_map.md` §7；`R-NPC-003` | 按新增可执行动作切片接入；已有情报报告复用，不重建 | 时效/风险切片已有模拟 TC-1~TC-10 / UI TC-11。历史清单 59/59 项核验及既有 C-01–C-07、C-09–C-20、C-55–C-56、C-59 覆盖记录已完成；本任务 C-01–C-08 核对明确同城现任太守不得再次任命，拒绝时完整规范状态不变，不同合格候选人可原子接任。`21.19` 保持已完成，`R-NPC-003` §8 适用覆盖闭合并标记完成 |
| `21.20` | 已完成 | 补齐拜访、登用、赠礼、援助、断交与俘虏事件记忆 | `docs/rules/06_npc.md` §9；`R-NPC-004` | 各对应动作切片：`21.06`、`21.10`、`21.14` | C-07–C-10 既有记忆范围保持已核验结果；C-43–C-48 的个人行动记忆观察者/字段/顺序/剪裁/中立性/存档要求均已独立核实；C-54 已核对 §9 全部 19 种 `eventType` 均有实现与具名测试，详见本文件「21.20 §9 事件类型完整审计」。`R-NPC-004` 的 §9 记忆覆盖完成 |
| `21.21` | 已核验 | 九条既有规则覆盖审计（不重做 `R-TIME-001`） | `docs/implementation/02_rule_map.md` §1；`R-SCALE-001`、`R-TIME-002`、`R-MAP-002`、`R-ECO-001`、`R-ECO-002`、`R-ECO-004`、`R-MIL-001`、`R-MIL-002`、`R-MIL-003` | 以 `docs/rules/` 为权威，核对当前运行链与真实测试；保留 `R-TIME-001` 既有核验结论 | 九项逐条审计记录见本文件末尾「21.21 规则覆盖审计结果」：列明入口、实际 PASS 测试及未验证边界；未复现规则违反，故无确认缺口及修复任务。审计完成不代表九条规则已实现，九个 rule-map 状态均保持 `待实现` |
| `21.22` | 已关闭（E2E 阻塞已过期，非活动待办） | 历史 E2E 基线失败及任务门禁阻塞 | `docs/tasks/13_campaign_march_food.md` §7、`docs/tasks/15_city_intelligence_fog.md` §7；`R-TIME-002`、`R-TIME-005`、`R-AMB-002` | 先按当前规则运行相关测试确认是否仍复现 | 三处历史失败点（初始暂停时钟 / 外国通知分类 / 野望 UI 断言）当前实测均通过，属过期历史记录；断言未降低、历史记录原文保留。完整 E2E 其余失败为 Jiangling 视口 `page.goto ERR_ABORTED` 瞬态，与本核验无关。2026-12-17 台账校正：该 E2E 门禁阻塞已过期，本行关闭，不再列为活动待办或活动门禁。 |
| `21.23` | 已核验（2026-11-28，差异登记见本文件末尾） | 菜单层级与品类常规一致性 | `docs/design/01_vision.md` §6、`docs/design/02_ui.md` §2、§6；`R-IDN-001` | `docs/tasks/20_player_action_coverage.md` 的真实入口清单 | 当前菜单层级与设计页面树 / 参照锚点同构，无当场可改差异；三处差异（无开局选择页、三个占位命令非入口、入口清单未完成）均归属 `21.12` / `21.20`，不新增玩法或重排 UI，只做差异登记 |

**2026-12-17 台账校正（本表为当前状态，下文历史记录不覆盖本表）：**`21.05`–`21.08` 的剩余范围已由后续任务（`21.08` 切片 A、`21.09`、`21.10`、`21.20`）覆盖；`21.11` 的 13 州、43 城、30 势力、32 人物、54 条道路已由 v31→32 世界目录补齐；`21.13`–`21.18` 的玩家人物分支按已批准 `spec/player-faction-only.md` 与本文 §5 退役，保留的 NPC/势力范围见 §5；`21.22` 的 E2E 门禁阻塞已过期并关闭。上述各项均不再列为活动待办。下文各切片历史记录中的「仍待 / 仍为部分完成」等表述为记录时点口径；当前状态以本表与 `docs/implementation/02_rule_map.md` §1 为准。

## 4. 实现映射

- 当前运行入口：`src/simulation/liubiao196.ts`、`src/simulation/eventCatalog.ts`、`src/Liubiao196.tsx`；`21.21` 核验不能以旧控制器或原型测试替代。
- 各子任务改变字段时同步 `docs/implementation/03_data_contract.md`、显式存档迁移与 `docs/implementation/01_architecture.md`；不在登记阶段改变版本。
- 完成或核验后同步本清单、`docs/implementation/02_rule_map.md` §1–§2 和相关既有工单；新缺口追加子任务，不复用编号。

## 5. 测试门禁

- 本次登记只检查工单引用、ID、覆盖落点、依赖和文档一致性；不运行无关模拟全套。
- 行为实现使用 `tests/liubiao196.test.ts`；UI 使用 `tests/liubiao196-ui.test.tsx` 和适用 E2E；数值数据消费/生成按独立工单补真实测试。
- 实现命令：`npm run typecheck`、`npm test`；涉及 UI 时 `npm run test:e2e`；涉及数据生成时 `npm run build`。
- `21.22` 执行时按失败记录选择最小当前测试集合，再根据结果决定是否运行完整 E2E；历史登记时点未重跑、不报告其仍失败或已通过；2026-11-28 已按最小集合重跑，结论见本文件末尾「21.22 历史 E2E 失败核验记录」。
- 逐验收项自动门禁由 `docs/tasks/19_automatic_spec_checks.md` 承接，未实现前不填不存在的命令。
- `21.04` 召回切片实测记录（Developer 自报，属上下文而非 Simulator 证据）：`npm run typecheck` Exit 0；`npm test` Exit 0、204 用例全过（新增召回 TC-1~TC-11 共 12 个用例）；`npm run build` Exit 0（vite 构建成功）；`npm run test:e2e` Exit 0、33 passed（新增召回 E2E 1 例）。`pre*` 钩子重跑 `generate:domestic-development-params` 重写 `src/simulation/generated/domesticDevelopmentParams.ts`（CRLF/LF 行尾幻影，`git diff` 内容为空），不归因于本切片。

## 6. 完成定义

- 当前架构、数据契约、规则追踪和历史门禁中的每项剩余缺口均有独立工单或本清单子任务落点。
- 已确认缺口、待核验状态和用户暂缓项不混淆；依赖按实际切片建立，不由编号推断。
- 登记完成不等于子任务完成；每行完成必须有实际实现/核验和适用测试证据。
- 仅用于通知的 EventBus、状态机框架和可选存档封套不因尚不存在而变成必须实现的缺口。

## 7. 结果记录

- 本次新增剩余缺口登记与追踪关联，没有实现运行行为或修改持久化结构。
- 核对发现：状态表中的城市工程、民生、召回与被俘等缺口原先未逐项关联正式工单；部分追踪“待实现”仅表示尚未核验，不能全部当成已证实缺失。
- 历史任务记录显示 E2E 存在门禁失败，已登记待核验；旧记录不是当前测试结果。
- 上一轮登记（历史记录）：`docs/tasks/18_document_numeric_sources.md` 训练参数来源核验与状态裁定单一垂直切片结论仍 `待确认`（见其 §2 / §7），未解除子任务 `21.03` 的数值切片阻塞；`21.03` 保持「待执行（数值切片阻塞）」，训练动作 / 冷却 / 成长未实现，训练参数仍依赖 `docs/tasks/18_document_numeric_sources.md` 核验。该结论保留为历史记录，用户 2026-11-15 授权推断后阻断已解除（见 `docs/tasks/18` §2.4）。
- 本轮结果（训练度单一垂直切片，依据 `spec/training-degree-implementation.md`）：用户 2026-11-15 授权对四组待确认数值合理推断后，`21.03` 训练守军动作 / 冷却 / 成长已落地并标 `已实现`，推断来源与独立依据、非来源核验通过 / 非用户明确确认的局限登记于 `docs/tasks/18` §2.4；`R-MIL-007` / `R-NPC-001` 改判见 `docs/implementation/02_rule_map.md` §1。
- 保持为后续切片（MUST NOT 借机修复）：`21.01` / `21.02`（城市工程、民生与「不满足训练条件→民生行动」分支，本切片显式跳过）、`21.16`（随当前玩家身份判定暂停）、`21.21`（`R-MIL-001` / `R-MAP-002` 整条完成判定、其余验收与 `R-CHA-002` / `R-TIME-005` 实现覆盖核验）、`21.22`（历史 E2E 基线门禁）；5 条 Reviewer 非阻断风险；B8 引用范围差异（`04_actions.md §7 :176`「用例 22–23」vs `05_flows.md §16 :326`「用例 20–23」，Orchestrator 裁定不统一）；8 处 `TS2769` / 11 个 UI 失败 / 3 个 E2E 历史失败一律保持、不借机修复，本轮未重跑 E2E、不声称通过或仍失败。


## 本切片进度补记（2026-11-16）

`21.01` 三项城市工程切片现已完成：此前已完成发展商业与发展农业、城市工程参数生成、v22 冷却记录与迁移；本切片按批准规格 `spec/fortify-city-21-01.md` 实现修筑城防（`fortify-city` 命令、+5/150 金/100 粮/30 日独立冷却/log-only/随城保留），并有模拟、UI 与 E2E 用例覆盖。本状态仅指 `21.01` 三项城市工程切片，不代表整条 `R-ECO-006` 完成，也不闭合 `21.21`；上文 §7「保持为后续切片」清单中 `21.01` 一项为上一轮历史记录，以本节与 §3 表格为当前状态。其他子任务一律保持；本切片不实施 NPC 自动投资、不重构其他行动、不实施 `21.02` 民生。

## R-SCALE-001 单切片核验记录（2026-11-18 Reviewer FAIL follow-up）

范围仅为 `spec/r-scale-001.md`（Approved）和 `docs/rules/00_scale.md` §5.1–§5.6。下表区分已由真实入口测试证明的行为与部分/未验证行为；状态不代表关闭 `21.21` 或整条 `R-SCALE-001`。

**历史口径（2026-12-03 superseded）：**本节至“第二轮 Reviewer FAIL 修正与验证（2026-11-18）”保留当时测试与门禁记录，不作为当前覆盖声明。骑兵端点/小数、全境征募、迁移链、加载原子性和事件资源/兵力下界的当前事实以本文件“修正循环 2：R-SCALE-001 最终定向修正”及其公式清单为准。

| 权威规则 | 实际运行代码位置 | 准确测试标题 / 入口 | 状态与限制 |
|---|---|---|---|
| §5.1 数量单位、基础产出、月金/月粮 | `src/simulation/liubiao196.ts`: `getLiubiao196CityYields`（466–470）、`getLiubiao196NextMonthCityProjection`（810–816）、月初按 `ownerFactionId` 入共同库存（2009–2018） | `tests/liubiao196.test.ts`: `R-SCALE-001 §5.1-§5.2 uses thousand-person floors and the approved agricultural monthly food addition`; `R-SCALE-001 monthly settlement credits city yields to its current faction, not a city or former owner`; `next-month projection uses grown population across a thousand-person threshold and matches settlement` | **已测通过**：999/9,999/10,000 的人口基础产出为 0/9/10；12,000 人、土地 3、农业 2 的金粮为 15/14；增长后人口用于产出；结算只进当时所属势力共同库存，被测易主城市无 `gold` / `food` 副本。未改农业参数。 |
| §5.2 治安百分点公式及 `round` | `getLiubiao196CityPublicOrder`（794–800） | `R-SCALE-001 §5.1-§5.2 uses thousand-person floors and the approved agricultural monthly food addition`; `daily advancement is deterministic and monthly growth and taxation occur at the month boundary` | **已测通过的边界**：动员 5 得治安 90；真实生产计算 89.5 得 90。治安 0 **不可由当前合法输入构造**：动员上限 20、最大局势扣减 10，而现行 helper 只读取动员与局势；因此治安 0 及其对应增长为 **未验证**，不得记为通过。 |
| §5.3 增长率百分数表达与取整点 | `getLiubiao196CityMonthlyPopulationGrowthRate`、`getLiubiao196NextMonthCityProjection`（802–816） | 上述 `R-SCALE-001 §5.1-§5.2 ...`；`daily advancement is deterministic and monthly growth and taxation occur at the month boundary` | **已测通过的边界**：治安 90 时百分数值 0.135、人口 12,000 增量 16；治安 100 时 0.15、增量 18；公式仅在规定位置 `/100`，人口增量向下取整。治安 0 见上一行，未验证。 |
| §5.4 half-up | `getLiubiao196CityPublicOrder`（794–800）的真实 `Math.round` 路径 | `R-SCALE-001 §5.1-§5.2 uses thousand-person floors and the approved agricultural monthly food addition`（动员 5.25 产生 89.5） | **已测通过**：生产计算 89.5 得 90；不是孤立数学 helper 测试。 |
| §5.5 人口/城防/资源边界 | `deserializeLiubiao196State` 加载校验（城市人口/城防 2820–2824；情报报告人口 3362–3371）；随机事件写入（1788）；征募命令（2424–2456） | `R-SCALE-001 accepts zero city and report population and rejects invalid population saves atomically`; `R-SCALE-001 random-event population effects clamp to zero and city fort writes stay within bounds`; `monthly random events are deterministic, pause for a choice, and persist resolution` | **已测通过的已有路径**：城市及报告接受 0；负数、小数、非有限值拒绝；随机事件人口 `5 - 10 < 0` 时钳制 0、`10 - 10 = 0` 有效；事件城防写入钳制并测试 0/100。**城防工程无写入路径**（历史结论：该核验记录时点尚无修筑城防动作；当前 `fortify-city` 已由 §3 `21.01` 实现，工程写入精度/边界仍未逐项核验），故当时工程写入边界不适用，不得虚构测试。 |
| §5.6 兵力人单位 | `Liubiao196City` / 军队兵力状态、征募命令（2424–2456）、战斗结算与战报（`src/simulation/liubiao196.ts`）；`src/Liubiao196.tsx` 战报进攻方“参战兵力”（1558） | `R-SCALE-001 zero-population recruitment commands reject atomically and troop counts remain persons`; `R-SCALE-001 combat percentage rates produce the rule-example casualties through battle settlement`; `tests/liubiao196-ui.test.tsx`: `R-SCALE-001 battle report displays 1,000 soldiers as 1,000 persons without thousand-person conversion` | **状态、结算与该 UI 字段已测通过**：征募 1,000 后状态兵力为 1,000；1,000 人战斗实际结算并得规则示例伤亡；新增 UI 测试经 `advance-day` 生成真实战报、存档加载后断言进攻方“参战兵力”为 `1,000 人`，不含千人单位或 ×1000 结果。此断言不代表其他 UI 字段均已验证；零人口预览仍由 `zero-population city recruitment previews stay finite and disabled` 单独覆盖。 |

### Approved spec §5 验收项对照

| 项 | 证据入口 | 状态 |
|---|---|---|
| 1 月金 15、月粮 14 及农业加项 | `R-SCALE-001 §5.1-§5.2 uses thousand-person floors and the approved agricultural monthly food addition` | 通过 |
| 2 人口基础产出 999/9,999/10,000 与 12,000 示例 | 同上 | 通过 |
| 3 易主后按当前归属记共同库存 | `R-SCALE-001 monthly settlement credits city yields to its current faction, not a city or former owner` | 通过 |
| 4 城市/报告 0 人口加载，负数/小数/非有限拒绝 | `R-SCALE-001 accepts zero city and report population and rejects invalid population saves atomically` | 通过；加载拒绝且当前对象保持不变 |
| 5 负向事件归零及恰好归零 | `R-SCALE-001 random-event population effects clamp to zero and city fort writes stay within bounds`；旧随机事件断言 `monthly random events are deterministic, pause for a choice, and persist resolution` | 通过；旧断言下限已由 1 改为 0 |
| 6 零人口分母命令保护、原子拒绝、UI 有限预览 | `R-SCALE-001 zero-population recruitment commands reject atomically and troop counts remain persons`; `zero-population city recruitment previews stay finite and disabled` | 通过；覆盖 `recruit` 与 `recruit-muster` 两个现存人口分母命令 |
| 7 治安 90/100 的增长率与人口增量 | `R-SCALE-001 §5.1-§5.2 uses thousand-person floors and the approved agricultural monthly food addition`；`daily advancement is deterministic and monthly growth and taxation occur at the month boundary` | 部分通过；治安 0 在当前合法域不可构造，故该边界未验证 |
| 8 89.5 half-up | `R-SCALE-001 §5.1-§5.2 uses thousand-person floors and the approved agricultural monthly food addition` 的生产路径断言 | 通过 |
| 9 百分比、比例表达、精度与取整 | 下方“百分数字段与精度记录” | 部分通过；未测字段保持未验证 |
| 10 城防及兵力单位 | `R-SCALE-001 accepts zero city and report population and rejects invalid population saves atomically`; `R-SCALE-001 random-event population effects clamp to zero and city fort writes stay within bounds`; `R-SCALE-001 zero-population recruitment commands reject atomically and troop counts remain persons`; `R-SCALE-001 combat percentage rates produce the rule-example casualties through battle settlement`; `tests/liubiao196-ui.test.tsx`: `R-SCALE-001 battle report displays 1,000 soldiers as 1,000 persons without thousand-person conversion` | 已存在随机事件写入的 0..100、兵力状态/结算及战报进攻方“参战兵力”显示 `1,000 人` 路径通过；城防工程无写入路径（不适用；历史：截至该记录时点，当前城防切片见 §3 `21.01`）；不外推其他 UI 展示覆盖 |
| 11 非法加载及零人口命令拒绝原子性 | 上述加载与零人口命令测试；命令拒绝比较完整序列化状态 | 通过已覆盖路径；未扩大到本切片以外的命令 |
| 12 §5.1–§5.6 追踪 | 本矩阵及上表 | 逐项记录完成；这不表示所有子要求均已验证或整条规则完成 |

### 百分数字段与精度记录

- **动员比例 `mobilizedPopulationPercent`**：状态以 0..20 的百分数值存储，征募为 `征募人数 / 人口 × 100`，容量按 `人口 × (20 - 动员比例) / 100` 向下取整；生产代码入口为 `src/simulation/liubiao196.ts` 的 `planLiubiao196Recruitment`（832–835）及征募/全境征募命令（2424–2456）。`appointment records an office and recruitment respects the twenty-percent ceiling` 覆盖 5、20 与越界拒绝；`R-SCALE-001 zero-population recruitment commands reject atomically and troop counts remain persons` 覆盖 1,000 人征募后比例为 `1000 / population × 100`。已测公式不提前取整；任意小数比例的 6 位精度边界未单独验证。
- **骑兵占比 `cavalrySharePercent`**：权威尺度为 `docs/rules/00_scale.md` §3 的 0–100 百分数表达、仅换算一次与默认向下取整；征募资源/兵种归属依据 `docs/rules/03_economy.md` §5。实际代码 `src/simulation/liubiao196.ts`: `planLiubiao196Recruitment`（820–837）接受 0–100 的有限百分数值（默认 0）；先以 `floor(人口 × additionalRatio / 100 + 1e-8)` 得征募总人数，再以 `floor(recruits × cavalrySharePercent / 100)` 得骑兵，步兵为总数减骑兵；骑兵占比只在后一式 `/100` 一次。`tests/liubiao196.test.ts`: `muster orders allocate by city capacity and apply atomically` 经真实规划入口传 25，已验证 600 人分为步兵 450 / 骑兵 150，并经 `recruit-muster` 验证入城总数 600、金钱余额 300；同测试省略该参数的补征验证默认 0 得步兵 600。**已测限于这些整数结果**；0/100 两端的完整分配、非法占比拒绝、小数占比及非整除骑兵人数的取整边界、中间至少 6 位精度均 **未验证**，不以公式或整数例子代替精度证明。
- **治安 / 月人口增长率**：治安是整数并经真实 `round`；增长率为 `0.15 × 治安 / 100` 的百分数值，增量为 `floor(人口 × 增长率 / 100)`，实现位置 `794–816`。前述 R-SCALE 与月结算测试覆盖 90、100、0.135、0.15、16、18 及 89.5；治安 0 当前不可构造，未验证。
- **战斗百分数**：`docs/rules/04_military.md` §2 的攻方战力 `floor(兵力 × (1 + 统率 / 100) × (1 + (训练度 - 50) / 100))`、守方训练倍率 `(1 + (训练度 - 50) / 100)`、城防项 `floor(固定守军 × 城防 / 100)`，以及 §4 的伤亡率公式和 `ceil(该方兵力 × 伤亡率 / 100)`，在代码中分别位于 `src/simulation/liubiao196.ts`（395–407、约 930–1015）。`tests/liubiao196.test.ts`: `R-SCALE-001 combat percentage rates produce the rule-example casualties through battle settlement` 以 1,000 人真实结算验证规则示例的 165/365/73 伤亡输出；**具体测试值**为统率 50、训练度 50、城防 0。同文件 `训练度切片 TC-2 用例21 守方防御 1600/2100/1100 且固定守军部分恒 600`（2424，真实 `liubiao196CityDefense` 入口）已在固定守军 500、可调守军 1,000、城防 20、训练度 50/100/0 验证防御整数结果 1600/2100/1100；可调守军为 0 时三种训练度下均为 600，故**非零城防公式的上述整数结果已测通过**。城防乘除产生非整数时的小数中间精度及取整边界仍 **未验证**；其他统率/训练组合、其他伤亡率的精确中间小数位及半整数伤亡取整也 **未验证**，不得由整数结果推断全字段精度已通过。
- **其他比率及取整点**：招募 UI 将动员比例显示为一位小数，但零人口测试只断言预览有限、禁用和 `0.0% → 0.0%`（`zero-population city recruitment previews stay finite and disabled`），未验证非零比例的 UI 格式精度。NPC 月度征募的 `0.02` / `0.03` 直接作为倍率（`src/simulation/liubiao196.ts` 1861–1865），不是百分数值字段；其规则来源、精度与取整点本次 **未验证**。其他未由上述真实测试逐字段证明的比例/精度项同样 **未验证**。规则要求中间值至少保留 6 位小数；本记录不以 JavaScript 双精度或代码公式代替该精度验收。
- **城防工程（历史记录）**：该核验时点城防写入路径只有已测随机事件钳制；没有可调用的修筑城防命令/工程写入路径。当前修筑城防已由 §3 `21.01` 实现，本历史结论仅保留当时范围，不代表当前状态。

### 门禁基线、当前结果与工作区保护

以下保留第一轮 follow-up 的历史记录；本次第二轮结果单列于后，不将历史门禁当作第二轮执行结果。

- 原切片保护基线为 19 个 tracked 修改、7 个 untracked 文件；本轮开工首次实际观察到 21 个 tracked 修改、8 个 untracked 文件（包含既有 R-SCALE 工作区差异）。所有开工时文件均保留。此次仅编辑 `tests/liubiao196.test.ts` 的旧事件期望和本记录，不回退或覆盖其他工作区文件。每条 npm 门禁前后均核对 `git status --short --untracked-files=all`。
- npm hooks 会生成的 `src/simulation/generated/domesticDevelopmentParams.ts` 每条门禁前后 SHA-256 均为 `D580C9BCF60CE6B3726F6B75CEEF1549563D33D5B76729C79B87CA7E05C19404`；输出字节未变。
- **基线**：`npm run typecheck` 7 个 `TS2769`（`tests/liubiao196-ui.test.tsx:73,74,79,81–84` 旧 `ByRole exact` 参数）；`npm test` 11 个既存 UI 失败；`npm run test:e2e` 32 项 26 通过、6 既存 UI 失败；前一轮 `npm run build` 退出码 0。E2E 六项标题为 `city menus cascade beside the selected city and launch contextual actions without obscuring the map`、`standalone commands support map selection, target confirmation, cancellation and original time controls`、`routes foreign events to the outliner without blocking player notices, time, or save restoration`、`city actions only offer resident officers and exclude unmanned cities from muster`、`single-city recruitment sliders respect money, food, and mobilization limits in both entry points`、`recruits in Xiangyang and captures adjacent Wancheng through the map workflow`。
- **本轮当前**：`npm test` 退出码 1，仍为同一 11 个 UI 失败；六个带 `R-SCALE-001` 标记的用例及 `monthly random events are deterministic, pause for a choice, and persist resolution` 均通过。`npm run typecheck` 退出码 2，仍为同七个 `TS2769`。`npm run build` 退出码 0。`npm run test:e2e` 退出码 1，32 项 26 通过 / 6 失败，失败仍是上述六项。未修复这些无关基线问题；本切片的旧人口断言及新增边界证据通过。
- `package.json` 未配置 lint 脚本；未运行或声称 lint 通过。
- `21.21` 总表仍为“待核验”，其后续项状态不变；其余 `R-SCALE-001` 未验证项仍须保留，不能据本记录宣称整条 `R-SCALE-001` 或 `21.21` 已完成。

### 第二轮 Reviewer FAIL 修正与验证（2026-11-18）

- 本轮仅修改 `docs/tasks/21_remaining_gaps.md`、`tests/liubiao196-ui.test.tsx`，未改 Approved 规格、产品 UI、玩法数值或比例公式；保留既有工作区。修正百分比记录遗漏的 `cavalrySharePercent` 证据，并将 TC-2 已证明的城防 20 整数公式结果与未验证的小数中间精度分开登记。
- 新增测试：`tests/liubiao196-ui.test.tsx` 的 `R-SCALE-001 battle report displays 1,000 soldiers as 1,000 persons without thousand-person conversion`。由含 1,000 步兵的在途状态执行真实 `advance-day` 战斗结算，再经现有存档加载入口渲染；仅断言战报进攻方“参战兵力”的值为 `1,000 人`，并排除千人及 ×1000 结果，不新增产品显示或真实浏览器路径。
- `npm test`：退出码 1；新增 UI 测试、六个原有 R-SCALE 模拟测试、`muster orders allocate by city capacity and apply atomically`、`训练度切片 TC-2 用例21 守方防御 1600/2100/1100 且固定守军部分恒 600` 及零人口 UI 测试均通过；仍为同一 11 个既存 UI 失败，未修复基线。
- `npm run typecheck`：退出码 2；仍为 `tests/liubiao196-ui.test.tsx:73,74,79,81–84` 的 7 个既存 `TS2769`，无新增诊断。`git diff --check`：退出码 0。
- 每条 npm 命令运行前均只读调用现有生成器的解析/渲染函数，将权威参数的预期输出与现有模块作 Buffer 逐字节比较，一致后才运行脚本；每条命令前后保存并核对完整 `git status --short --untracked-files=all`（21 个 tracked 修改、8 个 untracked 文件）及所有已列文件 SHA256，均未变化。生成模块 `src/simulation/generated/domesticDevelopmentParams.ts` 前后 SHA256 均为 `D580C9BCF60CE6B3726F6B75CEEF1549563D33D5B76729C79B87CA7E05C19404`。
- 本轮仅补单元 UI 测试与证据记录，未涉及构建实现或扩展浏览器路径，未重跑 `npm run build`、`npm run test:e2e`；无 lint 脚本。未验证项仍按上表保留，不能宣称整条 R-SCALE 已完成。

### Approved R-SCALE-001 implementation update (2026-12-03)

本次只实施 `spec/r-scale-001.md` 与 Approved checklist。当前生产链为 `src/main.tsx` → `src/Liubiao196.tsx` → `src/simulation/liubiao196.ts`；历史 `core.ts` / `gameState.ts` 不作为实现或测试证据。以下按 checklist ID 记录实现与具名测试；共享测试只引用其直接断言覆盖的行为。

| Checklist | 实现位置 | 具名测试 / 状态 |
|---|---|---|
| C-01, C-02, C-33 | `src/simulation/liubiao196.ts`：`getLiubiao196CityYields`、月初增长后投影与 `advanceDay` | `R-SCALE-001 §5.1-§5.2 uses thousand-person floors and the approved agricultural monthly food addition`; `R-SCALE-001 monthly settlement applies the growth percentage once before population and yield updates` |
| C-03 | `src/simulation/liubiao196.ts`：月初按结算时 `ownerFactionId` 汇入势力资源 | `R-SCALE-001 monthly settlement credits city yields to its current faction, not a city or former owner` |
| C-04–C-06, C-35, C-36 | `deserializeLiubiao196State` 完整校验及完整应用玩家可见加载入口 | `R-SCALE-001 accepts zero city and report population and rejects invalid population saves atomically`; `R-SCALE-001 player-visible save loading rejects invalid city and report populations without replacing live state`（每次失败前/后分别保存槽位 2/3，反序列化比较完整规范状态） |
| C-07 | `deserializeLiubiao196State` 既有版本迁移及迁移后完整校验；本切片未增加字段、版本或迁移步骤 | `R-SCALE-001 preserves zero population and rejects invalid population after every supported save migration`：v4–v28 城市零人口保留及负数/小数拒绝；v19–v28 已有报告字段同样覆盖。v4–v18 不注入不存在的历史报告字段，迁移从合法城市刷新情报。 |
| C-08, C-09, C-34 | 随机事件 `applyEventEffect`：人口下限钳制到 0 | `R-SCALE-001 random-event population effects clamp to zero and city fort writes stay within bounds` |
| C-10, C-11, C-20 | `recruit` / `recruit-muster` 的零人口分母前拒绝；兵力状态和征募输入以人计 | `R-SCALE-001 zero-population recruitment commands reject atomically and troop counts remain persons` |
| C-12 | 随机事件城防钳制；`fortify-city` 实际工程写入与满级拒绝 | `R-SCALE-001 random-event population effects clamp to zero and city fort writes stay within bounds`; `R-SCALE-001 actual fortification command keeps every written fort value an integer within zero and one hundred` |
| C-13, C-19 | 单城与全境征募比例 / 容量 / 上限计算；骑兵占比规划 | `R-SCALE-001 recruitment percentages retain person units and reject requests above the 20 percent cap atomically`; `R-SCALE-001 all-city muster uses legal mobilization capacity and floors cavalry share endpoints and fractions`（19.5%、19.93%、0/100/33.3% 与原子超限拒绝）。其余精度限制见当前公式清单。 |
| C-14, C-15 | `getLiubiao196CityMonthlyPopulationGrowthRate`、`getLiubiao196NextMonthCityProjection` 与月初 `advance-day` 结算 | `R-SCALE-001 monthly settlement applies the growth percentage once before population and yield updates` |
| C-16, C-17 | 真实战斗伤亡率与战损结算；其他百分数按下方当前公式清单逐项记录 | `R-SCALE-001 combat percentage rates produce the rule-example casualties through battle settlement`; `R-SCALE-001 monthly settlement applies the growth percentage once before population and yield updates`; `R-SCALE-001 all-city muster uses legal mobilization capacity and floors cavalry share endpoints and fractions` |
| C-18 | `getLiubiao196CityPublicOrder` 的生产 `Math.round` 路径 | `R-SCALE-001 §5.1-§5.2 uses thousand-person floors and the approved agricultural monthly food addition`（输入产生 89.5，期望 90） |
| C-21 | 不扩展 UI；零人口征募预览显示有限数值并禁用 | `tests/liubiao196-ui.test.tsx`: `zero-population city recruitment previews stay finite and disabled` |
| C-23–C-25 | `docs/rules/03_economy.md` §10 用例 2；`docs/implementation/03_data_contract.md` §2.1 / §2.9；`docs/implementation/01_architecture.md` §2.3；`docs/rules/07_events.md` 原有零人口条款已合规，无需改写 | 文档核对；`R-SCALE-001 §5.1-§5.2 uses thousand-person floors and the approved agricultural monthly food addition`;加载 / 迁移测试见上 |
| C-26–C-30 | `docs/implementation/01_architecture.md` §6；`docs/implementation/02_rule_map.md` §1；本节 | 文档核对；追踪保持部分实现，未验证项不升级为已验证 |
| C-31 | 既有完整应用战报显示 | `tests/liubiao196-ui.test.tsx`: `R-SCALE-001 battle report displays 1,000 soldiers as 1,000 persons without thousand-person conversion` |
| C-32 | 实际战斗结算与战报兵力字段 | `R-SCALE-001 combat percentage rates produce the rule-example casualties through battle settlement`; UI 战报用例见 C-31 |

规则 §5 文本同步仅修正 `docs/rules/03_economy.md` §10 用例 2，使人口 12,000、土地等级 3、农业等级 2 的金粮示例与月粮公式一致。`docs/rules/00_scale.md` §5.1 与 `docs/rules/07_events.md` §4、§5 用例 7 原本已允许 0 人口，本次不改写或增补其条款；不修改农业参数、事件效果数值、事件目录或城防工程规则。

**明确未验证，不能记为通过：**
- 治安为 0 不是当前合法输入域：民生修正最低 -40、动员比例最高 20、局势扣减最高 10，治安公式的最小可达值为 10；治安 0 的增长边界因此未验证，未用非法状态代替。
- `cavalrySharePercent` 的 0/100 两端、33.3% 与 7 人非整除分配已由真实规划及全境征募测试覆盖；100.1 非法占比被拒绝。任意至少六位小数精度边界仍未验证，不能从这些输出外推。
- 战斗公式当前通过规则数值例验证伤亡结果；非整数中间值的至少六位精度、不同战力/城防组合的小数边界、伤亡率半整数的 `ceil` 边界未验证。
- UI 只验证 0 人口预览有限与 1,000 人战报格式；非零百分比 UI 格式未验证。未扩展到 NPC 月度征募等本任务不能独立裁定或无相应验收证据的比例路径。
- 迁移当前覆盖 v4–v28 的城市零人口、负数/小数，以及 v19–v28 存在历史报告字段时的报告零人口、负数/小数；v4–v18 仅检查由迁移刷新出的零人口情报，不宣称不存在的历史报告人口输入已验证。

**初次实施历史执行结果（2026-12-03；最终修正结果见后）：**`TEST_FILTER=R-SCALE-001` 的直接 `tsx tests/run-tests.ts` 退出码 0，11 项聚焦用例通过；直接 `tsc --noEmit` 退出码 0。直接全量 `tsx tests/run-tests.ts` 有 571 项通过、1 项失败，退出码 1；唯一失败 `21.10 B GEN-TC-2：相同来源逐字节可重复生成`（`tests/diplomacy-params.test.ts:20`）是外交生成器预期 CRLF 与实际 LF 的字节差异，与本任务无关，未改动。`git diff --check` 结果由交接报告记录。该执行记录不构成独立核查或整条规则通过声明。

除已列实现以外，本次未发现可复现的本范围生产规则冲突；不创建额外功能、不处理 `R-TIME` 或后续队列项。Verifier 仍需独立核查。

## R-TIME-001 日历推进与闰年核验记录（2026-11-18）

范围仅为 `spec/r-time-001.md`（Approved）、`docs/rules/01_time.md` §2 与 §9.1–§9.4 的日历行为，以及月界触发时点所引用的 `docs/rules/01_time.md` §4–§5、`docs/rules/03_economy.md` §2–§3。收入预期使用当前城市投影入口及推进时城市归属，不重裁经济口径。此记录只完成 `R-TIME-001` 切片，不关闭 `21.21`，也不核验 `R-TIME-002`。

| 权威规则 | 当前运行代码位置 | 准确测试标题 / TC | 本轮结果与限制 |
|---|---|---|---|
| `rules/01_time.md` §2 开局 196-01-01；§9.1 首日推进一天且金粮不变 | `src/simulation/liubiao196.ts`: `createLiubiao196State`（840）、公开 `applyLiubiao196Command`（2465）→ `advanceDay`（1956） | TC-1 复用 `Liubiao 196 scenario starts with all nine provinces and a connected strategic city map`；TC-2 `R-TIME-001 default opening day advances one day without changing player resources` | 两项本轮 `npm test` 均通过；TC-2 不调整默认开局日期或初始资源，实际命令推进到 196-01-02 并分别断言金粮不变。 |
| `rules/01_time.md` §2 公历月长与闰年；§9.3–§9.4 | `daysInMonth`（441）由真实 `advanceDay`（1956）调用；公开命令入口（2465） | TC-4 `R-TIME-001 leap day and monthly income occur exactly once across the February boundary`：196-02-28 → 02-29 → 03-01 → 03-02；TC-5 `R-TIME-001 Gregorian common year 197 has no February 29`：197-02-27 → 02-28 → 03-01；TC-6 `R-TIME-001 Gregorian century year 1900 is not a leap year`：1900-02-28 → 03-01；TC-7 `R-TIME-001 Gregorian four-century year 2000 includes February 29 and advances to March`：2000-02-28 → 02-29 → 03-01 | 四个真实命令测试均通过，分别证明 196 闰年、197 平年、1900 世纪平年和 2000 四百年闰年。 |
| `rules/01_time.md` §2 每月天数；§9.1–§9.4 日期粒度 | `daysInMonth`（441）、`advanceDay`（1956）、`applyLiubiao196Command`（2465） | TC-8 `R-TIME-001 fixed vectors cover 30-day and 31-day month ends`：独立向量 196-01-31→02-01、03-31→04-01、05-31→06-01、07-31→08-01、08-31→09-01、10-31→11-01、04-30→05-01、06-30→07-01、09-30→10-01、11-30→12-01 | 十个独立明确的日期向量均以真实公开命令推进并通过；此用例只断言日期，尤其不把 9 月秋收当作月收入断言。向量期望不从被测日期算法生成。 |
| `rules/01_time.md` §4.1/§5.1；`rules/03_economy.md` §2–§3 月界收入 | `getLiubiao196NextMonthCityProjection`（809–816）；`advanceDay`（1956 起，月初人口增长及 ownerFactionId 收入约 1980–2018） | TC-3 `R-TIME-001 monthly income is credited exactly once across the January boundary`：196-01-30 → 01-31 → 02-01 → 02-02；TC-4 同上：196-02-28 → 02-29 → 03-01 → 03-02 | 两项本轮均通过。每个相邻日期均断言金粮增量；非月初增量为零，进入月初的增量动态对照当时归属城市的增长后投影，下一日不重复；月度摘要新增次数只作辅助核对。合成状态将人物置为死亡以隔离年龄/健康、清空 ruler ambitions 并将全部历史事件标记错过，给所有玩家城市建立近期随机事件记录以抑制随机事件，令势力君主为空以跳过 NPC 月初策略；仍通过真实 `advance-day` 命令，不 stub 日历或月结算。 |
| `rules/01_time.md` §2 年末逐日推进；§9.1 日期证据 | `createLiubiao196State`（840）、`advanceDay`（1956）、公开命令入口（2465） | TC-9 复用 `a ruler sets a child education focus without side effects and annual growth follows it` 中 196-12-31 → 197-01-01 的真实 `advance-day` 日期断言 | 本轮测试通过；只复用日期证据，不扩展年度人物成长行为。 |

TC-1–TC-9 均有本轮运行的真实测试结果：最终重跑中，既有 TC-1、TC-9 与新增 TC-2–TC-8 均通过；首次运行的 TC-8 误断言失败及修正见下方独立记录。日期合成状态仅用于边界用例；默认首日使用未调整的默认开局。没有发现日历生产缺陷；未改生产、UI、生成器、generated 模块、状态字段、规则或内容。

### 本轮正式门禁、基线归因与工作区保护

- `npm test`（首次运行）：退出码 **1**；187 项，175 通过、12 失败（本次文档修正从保留的原始输出逐项统计 ✓ / ✗，末尾为 `Error: 12 test(s) failed`）。其中 11 项 UI 失败的准确标题与下条最终运行所列标题逐项一致；另 1 项为 TC-8：`R-TIME-001 fixed vectors cover 30-day and 31-day month ends`。准确诊断为 `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:`，`48 !== 0`；`actual: 48`、`expected: 0`、`operator: 'strictEqual'`、`code: 'ERR_ASSERTION'`。当时位置为 `tests/liubiao196.test.ts:163:10` 的 `assertCalendarAdvance`，调用点 `tests/liubiao196.test.ts:667:5`（历史运行位置，不冒充修正后的行号）。TC-1–TC-7、TC-9 均通过。证据为现存临时执行输出 `%TEMP%/1794989031543-copilot-tool-output-12728-2af2fc7f-6150-47d0-af4c-e924c8b1a346.txt`，其中第 49–65 行保存 TC-8 标题及断言诊断；本次只读核对，未重跑测试。相对最终运行多出的失败为 TC-8 测试误断言，不能将首次失败全部归为 UI 基线；历史基线无准确标题/诊断，身份仍无法逐项确认。
- TC-8 误断言修正审计：此前测试把 196-08-31 → 09-01 的粮草变化错误地断言为零，但 9 月 1 日已有秋收，实际粮草增量为 48。此前实施已将 TC-8 改为仅经真实公开命令推进并断言日期，符合 Approved 规格 §4 对 8 月 → 9 月向量的明确边界；未修改生产秋收行为，也不是用改期望掩盖日历缺陷。月收入时点、金粮及次数仍由 TC-3 / TC-4 单独直接断言。下条最终重跑中 TC-8 通过，证据为 `%TEMP%/1794989097527-copilot-tool-output-12728-87ca10aa-6e3f-4ede-82dc-38689eb7866c.txt:49`；其逐项结果核算为 187 项、176 通过、11 失败，末尾为 `Error: 11 test(s) failed`。本次仅补审计文档，不再修改测试或断言。
- `npm test`：最终运行退出码 **1**；测试输出 187 项，176 通过、11 失败。所有 R-TIME-001 新增测试和复用 TC-1 / TC-9 均通过；失败均为现有 UI 测试，不是日历测试。11 个失败标题及首条诊断为：`offers recruitment under military rather than internal commands and city menus`（找到多个名为“襄阳”的 button）；`opens standalone commands and switches owned cities without opening their details`、`requires explicit target confirmation for standalone military commands and cancels drafts safely`、`provides time controls, recruitment, campaign targeting, and three save slots`、`displays a marching army and updates its map position as days advance`、`moves troops through friendly roads to a selected friendly city`（均找不到“确认征兵” button）；`supports keyboard shortcuts, right-click step-back, hover previews, and explicit feedback`、`caps single-city recruitment sliders at the shared budget and preserves the other troop count`（找不到“步军” slider）；`opens city-bound two-level menus and carries the selected city and action into commands`、`city forms only offer local officers and block commands when a city has none`（找不到“征兵” button）；`shows the internal, military, and diplomacy menus`（找不到“前往内政征募” button）。先前记录仅有“11 个 UI 失败”计数，没有基线标题/诊断，因此本轮相同计数但**不能据此断言逐项与历史基线相同**；失败所属 UI 路径和本切片无关，本轮未改 UI。
- `npm run typecheck`：退出码 **2**，7 个既有形态的 `TS2769`，全部在未修改的 `tests/liubiao196-ui.test.tsx`（73、74、79、81–84 行），错误均为 Testing Library `ByRoleOptions` 不接受 `exact` 属性；符合既有“7 个 TS2769”记录，未修复。无新增日历测试诊断。
- 每条 npm 命令之前均重新只读调用当前 `scripts/generate-domestic-development-params.ts` 的 `parseDomesticDevelopmentParameters` 与 `renderDomesticDevelopmentModule`，以当前 `docs/rules/03_economy.md` 的渲染 UTF-8 Buffer 同 `src/simulation/generated/domesticDevelopmentParams.ts` 比较：字节相同，836 字节，SHA-256 `D580C9BCF60CE6B3726F6B75CEEF1549563D33D5B76729C79B87CA7E05C19404`。每条 npm 命令前后再次核对 status/diff 和生成模块；hooks 重写后字节仍相同，生成模块无差异。
- 开工时实际观察为 23 个 tracked 修改、9 个 untracked 项（此前历史记录中的 21/8 不是本轮基线）。三次正式 npm 调用（首次 `npm test`、最终 `npm test`、独立 `npm run typecheck`）前后均保护并复核该既有清单；生成器安全检查沿用上条已记录的一致证据，包含首次运行前检查，不以本次补跑代替。未触碰其余路径。原实施实际增量仅限本任务获准的 `tests/liubiao196.test.ts`、`docs/tasks/21_remaining_gaps.md`、`docs/implementation/02_rule_map.md`，原有三文件差异均保留；未执行 reset/revert/stash/clean/checkout 等回退操作。`git diff --check` 通过。本次 Reviewer FAIL 文档修正只修改本文件，不运行任何 npm 命令。
- `npm run build` 与 `npm run test:e2e` 按本 Approved 切片规定为 Not applicable，未运行；分别无生产/UI 变更。`package.json` 没有 lint 脚本，未运行 lint。11 个 UI 失败、7 个类型诊断及历史 E2E 记录均未修复；其余 `21.21` 规则与 `R-TIME-002` 仍待核验。下一项依现有队列为 `R-TIME-002`，不在本切片启动。

## G13 / Increment-16 主动谍报切片登记（2026-11-22）

用户新指令「增加谍报功能，可以探听周围势力的情况，包括城市，道路等」显式覆盖旧 Non-Goal 中「独立侦察/谍报」边界；按 Approved 规格 `spec/active-scouting.md`（SHA-256 `1bdc234f5b92b07f6e0796bc036312ee74117f54f6619c002535e5b0464c8858`）新增追踪 `R-MAP-005` / `A-INT-002` / `UI-INT-001`，复用 `F-INT-001`。

- 已完成：`scout-faction` 命令（接壤/自身/浪人/已故/不存在原子拒绝）、非可见城市 `source:'scouted'` 真实报告、`scoutedRoads` 权威天数与 30/90 时效、v23→v24 迁移与加载校验、`getLiubiao196ScoutPreview` / `getLiubiao196ScoutedRoadsForObserver`、势力面板最小 UI 与城市来源标签。成功只追加一条 log，不改资源/人物/归属/日期/RNG/通知；不生成虚假情报，不含间谍/离间/破坏，NPC 不使用谍报。
- 测试：`tests/liubiao196.test.ts` G13 TC-1–TC-8、TC-10 与 `tests/liubiao196-ui.test.tsx` G13 TC-9（无 `exact`）。
- 本登记只表示 G13 主动谍报基础能力完成；** MUST NOT 据此标 `21.11` / `21.13` / `21.19` / `21.21` / `21.22` 或其它未完成缺口完成**。

## 21.21 规则覆盖审计结果（2026-11-25）

**范围与结论。** 本记录完成对批准范围九条规则的当前运行链审计，不修改玩法或测试，也不代表规则实现完成。`R-TIME-001` 继续沿用本文件既有核验记录，本轮不重新裁定。分类口径：测试直接证明的条件记为“已验证（部分）”；未有测试证明的要求记为“未验证”；“确认缺口”只用于已复现规则冲突。本轮未观察到任何可复现规则冲突，因此没有确认缺口，也不为单纯未验证项虚构后续修复任务。

### 修正循环 1：历史脏内容归因（2026-11-25）

- §7 R-SCALE-001 矩阵第 10 项中的 `城防工程无写入路径（不适用；历史：截至该记录时点，当前城防切片见 §3 `21.01`）` 是 21.21 实施前已存在的用户工作区脏内容，不是本轮 Developer 的编辑；本次按要求原样保留，不回退历史行。相对 HEAD 的该 hunk 在实施前即已存在，不能将当前累计 git diff 全部归因于本任务。
- 证据：会话 `C:/Users/jine/.copilot/session-state/e84ca89f-da86-4d93-b7bf-4b6708372ea7/events.jsonl` 第 916 行（`tool.execution_complete`，只读 `view` 调用 `call_6e81718a23fb4b5eba018993a44cf3dd`，读取本文件 90–180 行）在 `2026-11-25T07:48:37.510Z`（北京时间 15:48:37）已返回该完整短语；早于第 2651 行首次实施委派（16:16:01）和第 4635 行 `dev-21-21` Developer 调用（17:01:06）。指定 `files/` 工件中的 `21-21-simulator/baseline-unstaged-diff.stdout.txt:324` 也已记录同一新增行；该 Simulator 基线晚于 Developer 实施，单独不能证明实施前归属，上述早期只读事件补足时间证据。本次编辑前的 `git diff -- docs/tasks/21_remaining_gaps.md` 仍显示相同历史 hunk。本次仅在此专属结果记录补记归因，不改规格、rule-map 或其他脏内容。

### 逐规则证据矩阵

#### `R-SCALE-001` — 尺度、精度与边界
以下 2026-11-25 实际运行与分类保留为历史；当前 R-SCALE 覆盖以随后 2026-12-03 修正记录为准，不能将历史“未列边界”解释为否定新增具名测试。
- **权威：** `docs/rules/00_scale.md` §1–§5；消费者另见 `docs/rules/03_economy.md` §1–§5、`docs/rules/04_military.md` §2–§4、`docs/rules/07_events.md` §4。
- **当前入口：** `src/simulation/liubiao196.ts` 的 `getLiubiao196CityYields`、城市投影、征募与战斗结算、存档加载；`src/Liubiao196.tsx` 战报呈现。
- **本轮实际测试（`npm test`，各项 PASS）：** `tests/liubiao196.test.ts` 的 `R-SCALE-001 §5.1-§5.2 uses thousand-person floors and the approved agricultural monthly food addition`、`R-SCALE-001 monthly settlement credits city yields to its current faction, not a city or former owner`、`R-SCALE-001 accepts zero city and report population and rejects invalid population saves atomically`、`R-SCALE-001 random-event population effects clamp to zero and city fort writes stay within bounds`、`R-SCALE-001 zero-population recruitment commands reject atomically and troop counts remain persons`、`R-SCALE-001 combat percentage rates produce the rule-example casualties through battle settlement`；`tests/liubiao196-ui.test.tsx` 的 `R-SCALE-001 battle report displays 1,000 soldiers as 1,000 persons without thousand-person conversion`。
- **分类：** 已验证（部分）；整条仍未验证。既有 §7 R-SCALE 详细记录、公式边界和限制保持原文。当前运行再次证明列出的单测及 UI 测试通过；百分数字段全面精度/小数取整、城防工程精度及其他未列边界仍未验证。无确认缺口。

### 修正循环 2：R-SCALE-001 最终定向修正（2026-12-03）

本节 supersedes 修正循环 1 的当前覆盖声明。本轮仅修正 C-05、C-06、C-07、C-13、C-17、C-19、C-35、C-36、C-37；C-21/C-38 已独立通过，本轮不修改其测试或清单项。生产规则、存档版本和既有玩家流程均未改变。以下为测试断言与代码映射，不是 Developer 的独立核查结论。

**精度口径（适用于下表每一项）：**规则要求中间至少六位小数、不得提前取整。乘除消费者当前使用 JS Number，保留中间值至下表指定取整点；这只是实现事实，不能据此声称任意六位精度已验证。各行测试仅证明所列输入/输出，未列小数/不可构造边界一律未验证。整数概率阈值没有小数中间值，不需 `/100` 或人数取整。下表的非 R-SCALE 测试只作已有证据引用，本轮不运行、不修改。

| 百分数字段 / 公式与权威 | 运行换算、精度与取整 | 实际测试与边界结论 |
|---|---|---|
| 动员比例；`docs/rules/03_economy.md` §5、§10 用例 4–7 | 单城与全境征募均以人数 / 当时人口 × 100 累加；上限 20；`planLiubiao196Recruitment` 剩余容量为 `floor(人口 × 剩余百分点 / 100 + 1e-8)`（既有浮点误差补偿，不是新的规则）。比例不提前取整，招募人数为整数。 | `R-SCALE-001 recruitment percentages retain person units and reject requests above the 20 percent cap atomically` 覆盖单城人数单位及 20% 拒绝；`R-SCALE-001 all-city muster uses legal mobilization capacity and floors cavalry share endpoints and fractions` 经规划与真实 `recruit-muster`，覆盖人口 10,000、动员 19.5% 剩 50 人、19.93% 剩 7 人至 20%，以及非法超限整笔原子拒绝。 |
| 月增长率与人口增量；`docs/rules/03_economy.md` §3、§10 用例 3 | 增长率为百分数值 `0.15 × 治安 / 100`；增量为结算前人口 × 增长率 / 100 后向下取整，只在结果处取整。 | `R-SCALE-001 monthly settlement applies the growth percentage once before population and yield updates` 覆盖 0.135%、人口 12,000 增 16，以及 0.15% 增 18。治安 0 无法由现存合法状态构造（民生下限、动员上限及荆州扣减后仍大于 0），该边界未验证，不以非法状态替代。 |
| 攻防公式中的统率、训练度、城防；`docs/rules/04_military.md` §2、§7 | 统率 / 100、(训练度−50) / 100、城防 / 100 按公式各换算一次；战力与可调守军加成按规则向下取整，固定守军城防加成向下取整。 | `R-SCALE-001 combat percentage rates produce the rule-example casualties through battle settlement` 经真实到达战斗覆盖规则示例的攻防与守城加成值。所有训练度输入/中间浮点边界未逐项覆盖，仍未验证。 |
| 战斗伤亡率与兵种分摊；`docs/rules/04_military.md` §4、§7 | 规则百分数公式的 /100 在实现中已合并为 `0.05 + 0.4 × 对方战力/合计` 或 `0.3 + 0.6 × 对方战力/合计` 的内部归一化中间值（非持久化百分数字段）；`allocateBattleLosses` 为 `ceil(总兵力 × rate)`，不再次 /100，胜方受上限限制；兵种份额先 floor，再按步、骑、水补余数。JS Number 中间伤亡率不提前取整。 | `R-SCALE-001 combat percentage rates produce the rule-example casualties through battle settlement` 证明规则例的 165、365、73 人结果。其他战力比值、各兵种余数竞争边界和完整中间精度未逐项构造，明确未验证。 |
| 行军粮草局势修正；`docs/rules/03_economy.md` §6 | 基础兵力 × 路线天数后，荆州局势增加 10%，对应实现为基础需求 + 向上取整(基础需求 / 10)；不做提前取整基础人数。 | `campaign food requirements scale with route duration and Jingzhou tension` 覆盖真实路线天数与局势加成。无法由现有可达路线构造的分数基础需求边界未验证。 |
| 召回损失；`docs/rules/04_military.md` §1.2、§4、§7 用例 16 | 总兵力 × 10 / 100 后向上取整，并受至少保留 1 人上限约束；兵种按比例向下取整后补余数。 | `召回 TC-1 用例16主体：1000兵撤军损失100/返900/粮草不退/出征移除/仅追加一条log` 与 `召回 TC-2 用例16单兵：1兵损失0、返还1人、粮草不退` 覆盖真实入口；`召回 TC-3 分摊余数：步兵11/骑兵10/水军9 → 损失3（步2骑1水0）→ 返9/9/9` 已有混合余数例，其他组合与任意中间精度仍未验证。 |
| 骑兵份额；`docs/rules/00_scale.md` §2–§3、`docs/rules/03_economy.md` §5 | 份额是 0–100 的百分数值；规划时骑兵人数按总征募人数 × 份额 / 100 向下取整，步兵为余数；分享比例保留小数。`recruit-muster` 命令只接受整数步/骑人数分配，本身不接收份额。 | `R-SCALE-001 all-city muster uses legal mobilization capacity and floors cavalry share endpoints and fractions` 覆盖 0%、100%、33.3% 的 7 人输入向下取整为 2 骑 / 5 步，并以生成的整数分配执行实际命令；UI 数字输入配置步长为 5，非 5 倍数的玩家键盘输入边界未由 UI 测试覆盖。 |
| 借兵资源比例；`docs/rules/05_diplomacy.md` §10 | 权威百分数值 25 经 / 100 后参与资源转移，向下取整并应用上限。 | `A-TC-10/AC-15 借兵转移：1000/3000→250/750，2500/5000→500/1000，双向守恒、不生成条约` 覆盖两个实际资源边界。 |
| 健康属性修正；`docs/rules/08_character.md` §4、§8 用例 6 | `getLiubiao196EffectiveAttribute` 患病原属性 × 0.8、重病 × 0.5 后 floor；此处为规则指定倍率，不再额外 /100。 | `person age, health transitions, and effective attributes follow life rules` 覆盖患病 80→64、重病 81→40；其他组合未逐项覆盖。 |
| NPC 月征募 2% / 局势 3%、临战增援 2%；`docs/rules/06_npc.md` §1–§2、§7 | `runMonthlyNpcStrategy` 使用 `floor(人口 × 0.02)` 或 `floor(人口 × 0.03)`；`reinforceNpcCampaignTargets` 使用 `floor(人口 × 0.02)`；常量为已归一化倍率，分别等价于 2/100、3/100，不再转换。容量另按剩余百分点 /100 floor。 | 有 `NPC recruitment and appointments never borrow officers from a different city` 等真实策略测试，但未验证 2%/3% 的精确数量与中间精度边界；保留未验证。 |
| 随机事件 30% 抽取；`docs/rules/07_events.md` §3、§5 | `rollMonthlyRandomEvent` 以 `randomInt(100)` 结果小于 30 判定，采用 0–99 整数阈值而非浮点 /100 公式；事件权重比例是权重系数，不当作百分数字段。 | `monthly random events are deterministic, pause for a choice, and persist resolution` 覆盖真实抽取链，但未断言 29/30 边界，故概率边界未验证。 |
| 健康转移概率（万分点，非百分数字段）；`docs/rules/08_character.md` §3 | `getLiubiao196HealthOutcome` 将 0–9999 整数与规则万分点阈值比较；不 /100，无浮点或人数取整。 | `person age, health transitions, and effective attributes follow life rules` 有 59/60 等边界；`monthly health checks each living person once in ID order after the daily and event RNG draws` 有实际月初入口。所有年龄/寿限阈值未逐项覆盖。 |
| 生育 1% 与性别抽取；`docs/rules/08_character.md` §7–§8 | `settleLiubiao196MonthlyBirths` 以 0–9999 整数 `<100` 判定生育，`<5000` 决定性别；无 /100、无小数取整。子女属性平均值另 floor，非百分数字段。 | `monthly births draw eligible mothers in ID order and create deterministic children and relationships`; `advance-day integrates births after the monthly health step deterministically` 为已有入口证据；完整性别阈值边界未验证，不扩展本切片。 |

**当前未验证边界摘要（逐项依据为上表对应消费者记录）：**

- 月增长：治安为 0 的边界无法由现存合法状态构造，仍未验证；不得以非法状态测试替代。
- 百分数精度：任意六位小数精度及上表未列的小数边界仍未验证；JS 中间值实现描述不构成验证，也不单独证明实现缺陷。
- 战斗攻防：训练度输入及相关中间精度未逐项验证。
- 战斗伤亡：其他战力比值、兵种余数竞争边界及完整中间精度未逐项验证。
- 行军粮草：现有可达路线无法构造的分数基础需求边界未验证。
- 召回：已测主体、单兵与一个混合分摊例以外的兵种组合，以及任意中间精度未验证。
- 骑兵份额：规划器已测端点和 33.3% 小数份额；非 UI 步长倍数的玩家键盘输入边界未由 UI 测试覆盖。
- NPC 征募/增援：月征募及临战增援的精确数量边界和中间精度未验证；资格或排序断言不等同精确数量断言。
- 随机事件：30% 抽取阈值 29/30 两侧没有断言，概率边界未验证。
- 健康：未逐项覆盖的健康转移概率、年龄/寿限阈值及其他健康属性组合仍未验证。
- 生育：完整性别抽取阈值边界未验证。
- 除上述从当前消费者记录得出的分类外，其他未列边界仍未验证；不另行推造边界。

**不得误列为未验证的已有证据：**零人口合法值、非法存档拒绝且完整状态不变、支持迁移链、负资源/兵力拒绝、真实事件效果下界、零人口月界结算、零人口全境征募入口、城防写入边界及兵力以人为单位均由上文所列具名测试映射。尤其加载、迁移、玩家可见加载原子性及兵力单位证据见本节「存档加载 / UI 原子性」「迁移」「全境征募 UI」「兵力与资源负值」记录；它们不改变上述未验证边界，也不改变 `R-SCALE-001` 的“部分实现”状态。

其他适用消费者核对：伤亡率、攻防倍率、固定守军城防项、健康倍率/概率、借兵资源比例、NPC 2%/3%、随机事件 30%、生育/性别抽取均已列。动员比例是持久化百分数字段；人口增长率是导出百分数值，骑兵分享是规划输入；训练度/统率/城防是有持久化与快照的数值属性，其倍率换算已列，不新增字段。伤亡率内部使用归一化中间系数，不重复 /100；健康 `0.8` / `0.5` 是规则明示倍率，事件权重和万分点阈值不误标为百分数字段。

- **存档加载 / UI 原子性：** parser 检查保留于 `R-SCALE-001 accepts zero city and report population and rejects invalid population saves atomically`。完整应用测试 `R-SCALE-001 player-visible save loading rejects invalid city and report populations without replacing live state` 对城市 / 报告分别输入 -1、1.5、JSON `1e309`（解析为非有限值）；每次玩家可见读槽位 1 前保存槽位 2、失败反馈后保存槽位 3，反序列化对象深比较完整规范状态（含所有资源、人口、兵力、冷却、日志、通知、RNG 等），不是仅比较日期/城市文案。
- **迁移：** `R-SCALE-001 preserves zero population and rejects invalid population after every supported save migration` 覆盖 v4–v28 各入口的合法零城市人口及迁移后负数/小数城市人口拒绝；v19–v28 字段存在时同样测试报告人口。v4–v18 无历史报告字段，既有迁移从城市刷新当前报告并保留零人口，不虚构历史报告输入；v28 当前存档另做往返检查。
- **全境征兵 UI：** `R-SCALE-001 full-app muster entry shows zero capacity and keeps zero-population allocations unchanged` 经完整应用、读取合法零人口存档和玩家可见“颁布全境征兵令”入口，检查零上限、禁用滑块/确认、有限显示及无状态改变。
- **兵力与资源负值：** `R-SCALE-001 negative troop and resource save values are rejected atomically on actual persisted fields` 覆盖实际城市守军、势力金粮存档字段和单城/全境征募负人数拒绝；真实 `launch-campaign` 命令写入的在途兵力/粮草存档值也验证负数整档拒绝。`Liubiao196Army` 的 `armies` 数组初始化为空，当前无新增/修改军队记录的命令写入路径（仅在势力移除时过滤），因此不虚构军队写入行为；其加载校验仍拒绝负兵力/粮草。
- **实际事件写入下界（C-37）：** `R-SCALE-001 real random-event catalog effects clamp gold food and soldiers at and below zero` 遍历真实 `randomEventCatalog` 所有含金/粮/可调守军负效果的选项，直接使用原目录效果，以合法可解析状态分别构造数学结果 0 和 -1，通过 `resolve-random-event` 证明资源与三兵种始终非负、被减字段归零，结果整档可解析。未增加事件/效果数值、未修改产品规则。上述 persisted 拒绝测试与 `armies` 无写入路径说明保留。
- **零人口月界：** `R-SCALE-001 zero population stays zero and all month-boundary output remains finite` 经真实 `advance-day` 从 196-01-31 到 196-02-01，断言零人口保持 0、所有数值字段有限，并以完整存档解析证明结算输出仍合法。

**最终修正执行记录（2026-12-03）：**按授权使用 PowerShell `Start-Process` 各运行一次：`TEST_FILTER=R-SCALE-001` 的 `tsx.cmd tests/run-tests.ts` exit 0（17 项），`tsc.cmd --noEmit` exit 0（无诊断）。stdout/stderr/exit-code 证据位于 `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\`，分别为 `r-scale-final-focused`、`r-scale-final-typecheck` 的 `.stdout.txt` / `.stderr.txt` / `.exit-code.txt`。最终 `git --no-pager diff --check` 与 `r-scale-final-diff-check` 同名证据的退出码由交接报告给出。沿用最新全套 exit 1 的唯一既有 `21.10 B GEN-TC-2` CRLF/LF 失败记录，本轮不重跑全套、不修复该无关失败；未运行 npm/generator/build/E2E/install 或其他命令。无生产/UI 流程/schema/build config 改动，非 R-SCALE 范围保持。此记录仅为 Developer 执行结果，等待 Verifier 独立复核。

#### `R-TIME-002` — 速度只影响实时推进频率
- **权威：** `docs/rules/01_time.md` §3。
- **当前入口：** `src/Liubiao196.tsx` live `setInterval`、速度控件与暂停门禁，经 `src/simulation/liubiao196.ts` 的 `applyLiubiao196Command` / `advanceDay` 推进。
- **本轮实际测试（所列当前 UI/E2E 场景逐项 PASS）：** `npm run test:e2e` 退出码 0：`e2e/mvp.spec.ts` 的 `runs at 1x by default, pauses only for event windows, and preserves manual time controls`（虚拟浏览器时钟核对 1× 的 699/700ms、对话框暂停、事件通知暂停/恢复、2× 的 349/350ms 及手动暂停）；`centers city action dialogs and pauses until closed without losing speed or manual pause` PASS。`tests/timeController.test.ts` 的 `keeps simulation results deterministic across speeds` 虽在 `npm test` 中通过，但属 legacy `timeController.ts` / `core.ts` 路径，不作为当前应用证据。
- **分类：** 已验证（部分）；整条未验证。当前 UI 的速度间隔、暂停/阻断及恢复有实际浏览器证据；不同速度推进相同天数后的完整规范状态逐字段一致、设备实时频率/性能影响仍未由现有测试证明。无确认缺口。

#### `R-MAP-002` — 路线选定、锁定与抵达分支
- **权威：** `docs/rules/02_map.md` §3–§6；路线数据 `docs/content/01_world.md` §3。
- **当前入口：** `src/simulation/liubiao196.ts` 的 `getLiubiao196FriendlyRoute`、`move-garrison` / `launch-campaign` 校验、`advanceDay` 到达结算；`src/Liubiao196.tsx` 地图目标选择与确认。
- **本轮实际测试（所列测试逐项 PASS；`npm test` / `npm run test:e2e` 均退出码 0）：** `tests/liubiao196.test.ts` 的 `moves garrison over the shortest friendly road route and restores it on arrival`、`campaign launch requires route-distance food and deducts the committed amount`、`a campaign arriving at a friendly target enters without battle or resetting fixed garrison`、`a supplied campaign travels by road, resolves automatically, and captures the target`；`tests/liubiao196-ui.test.tsx` 的 `requires explicit target confirmation for standalone military commands and cancels drafts safely`；`e2e/mvp.spec.ts` 的 `Jiangling occupation map selection confirms via button at 1024px`、`Jiangling occupation map selection confirms via same-city at 1024px`、`Jiangling occupation map selection confirms via button at 1280px`、`Jiangling occupation map selection confirms via same-city at 1280px`、`Jiangling occupation map selection confirms via button at 1440px`、`Jiangling occupation map selection confirms via same-city at 1440px`、`Jiangling map targeting cancel remains clickable and preserves state`、`recruits in Xiangyang and captures adjacent Wancheng through the map workflow`。
- **分类：** 已验证（部分）；整条未验证。已覆盖的己方路线、粮草、地图确认/取消、己方目标直入和一次真实到达占领路径通过；在途路线锁定面对沿途归属变化、第三方目标到达分支、敌城路径拒绝及全部规则路线/并列路径仍未逐项由当前测试证明。测试 fixture 不作为生产地图数据的证明。无确认缺口。

#### `R-ECO-001` — 月度收入与资源归属
- **权威：** `docs/rules/03_economy.md` §1–§2；触发顺序见 `docs/rules/01_time.md` §5。
- **当前入口：** `src/simulation/liubiao196.ts` 的 `advanceDay`、`getLiubiao196NextMonthCityProjection`、`getLiubiao196CityYields` 与势力资源写回。
- **本轮实际测试（`tests/liubiao196.test.ts` 所列测试逐项 PASS，`npm test` 退出码 0）：** `daily advancement is deterministic and monthly growth and taxation occur at the month boundary`、`next-month projection uses grown population across a thousand-person threshold and matches settlement`、`R-SCALE-001 monthly settlement credits city yields to its current faction, not a city or former owner`、`a city governor does not change the fixed monthly yield formula`。
- **分类：** 已验证（部分）；整条未验证。测试经真实 `advance-day` / 月初结算证明增长后投影与收入、城市当前势力共同库存归属，以及无城市 `gold` / `food` 副本；非月初各日不重复结算与 9 月秋收/月收入区别未由这些测试逐项完整证明。无确认缺口。

#### `R-ECO-002` — 人口增长与治安
- **权威：** `docs/rules/03_economy.md` §3；触发顺序见 `docs/rules/01_time.md` §5。
- **当前入口：** `src/simulation/liubiao196.ts` 的 `getLiubiao196CityPublicOrder`、`getLiubiao196CityMonthlyPopulationGrowthRate`、月初增长投影/写回与荆州局势更新。
- **本轮实际测试（`tests/liubiao196.test.ts` 所列测试逐项 PASS，`npm test` 退出码 0）：** `daily advancement is deterministic and monthly growth and taxation occur at the month boundary`、`R-SCALE-001 §5.1-§5.2 uses thousand-person floors and the approved agricultural monthly food addition`、`R-SCALE-001 accepts zero city and report population and rejects invalid population saves atomically`、`R-SCALE-001 random-event population effects clamp to zero and city fort writes stay within bounds`、`Jingzhou tension triggers deterministically on February 1 and applies its regional effects`。
- **分类：** 已验证（部分）；整条未验证。已测人口 0.15%/治安影响、正常月增量、局势效果、89.5 四舍五入和负向事件人口钳制等已有用例；治安完整合法输入域的上下界、月初仅一次以及其他合法边界未逐项测试。无确认缺口。

#### `R-ECO-004` — 单城/全境征募
- **权威：** `docs/rules/03_economy.md` §1.1、§5。
- **当前入口：** `src/simulation/liubiao196.ts` 的 `planLiubiao196Recruitment`、`recruit` / `recruit-muster` 命令和驻城资格检查；`src/Liubiao196.tsx` 单城/全境征募表单与预览。
- **本轮实际测试（所列测试逐项 PASS；`npm test` / `npm run test:e2e` 均退出码 0）：** `tests/liubiao196.test.ts` 的 `appointment records an office and recruitment respects the twenty-percent ceiling`、`muster orders allocate by city capacity and apply atomically`、`city commands reject remote and marching officers without changing state`、`R-SCALE-001 zero-population recruitment commands reject atomically and troop counts remain persons`；`tests/liubiao196-ui.test.tsx` 的 `issues one faction-wide recruitment order with a city-specific allocation override`、`caps single-city recruitment sliders at the shared budget and preserves the other troop count`、`zero-population city recruitment previews stay finite and disabled`；`e2e/mvp.spec.ts` 的 `single-city recruitment sliders respect money, food, and mobilization limits in both entry points`、`city actions only offer resident officers and exclude unmanned cities from muster`。
- **分类：** 已验证（部分）；整条未验证。已覆盖动员上限、容量/共享资源规划与若干命令拒绝、UI/E2E 预览；未覆盖全部资源恰好够/少 1、全境任一分配城缺驻将时公开命令的整笔状态、各种资格和所有拒绝完整规范状态。UI 禁用不代替 reducer 拒绝证据。无确认缺口。

#### `R-MIL-001` — 出征资格、战力与胜负
- **权威：** `docs/rules/04_military.md` §1–§3、§7；粮草与路线另依经济/地图规则。
- **当前入口：** `src/simulation/liubiao196.ts` 的 `launch-campaign` 校验、`advanceDay` 到达结算、战力/防御与胜负；`src/Liubiao196.tsx` 编组和地图确认。
- **本轮实际测试（所列测试逐项 PASS；`npm test` / `npm run test:e2e` 均退出码 0）：** `tests/liubiao196.test.ts` 的 `campaign launch requires route-distance food and deducts the committed amount`、`a supplied campaign travels by road, resolves automatically, and captures the target`、`a failed campaign returns only survivors and reduces defending troops without changing ownership`、`R-SCALE-001 combat percentage rates produce the rule-example casualties through battle settlement`；新增稳定场景 `R-MIL-001-TIE-ARRIVAL-01` 的具名测试 `R-MIL-001 exact attackPower equals defensePower tie wins at actual advance-day arrival [R-MIL-001-TIE-ARRIVAL-01]` 通过 `applyLiubiao196Command` 发起并连续 `advance-day` 到达，断言战报精确平局、攻方胜利、占领、攻方存活兵力、固定守军清零及守方幸存者不留置/不转移；`tests/liubiao196-ui.test.tsx` 的 `requires explicit target confirmation for standalone military commands and cancels drafts safely`；`e2e/mvp.spec.ts` 的 `recruits in Xiangyang and captures adjacent Wancheng through the map workflow`。
- **分类：** 已验证（部分）；整条未验证。真实出征、行军到达后胜/负结算、规则伤亡示例与粮草拒绝已测；精确攻防相等及完整资格/兵种/目标拒绝矩阵仍未逐项验证；空城场景虽覆盖零守军与攻方零伤亡，但不替代全部胜负边界验收。无确认缺口。
- **R-MIL-001 exact-tie arrival audit（本次追加）：** `R-MIL-001-TIE-ARRIVAL-01` 只证明 `attackPower === defensePower` 时战报 `won: true`，目标归属转为攻击方、固定守军为 0、攻击方存活兵力进入目标城；本任务补齐 C-07 具名回归断言：在原势力仍控制新野的场景中，战报显示守方仍有 200 名幸存者，三名原守方人物均排除宛城并按 §5.2 唯一目的地到达新野、保持原势力。原势力无控制城的 `撤离 TC-4` 与零守军 §5.3 的 `撤离 TC-11` 继续覆盖浪人与被俘互斥分支。该 exact-tie slice 已记录，但 `R-MIL-001` 仍为“部分验证/整条未验证”，不创建新任务追踪项。与 `docs/tasks/16_campaign_composition_snapshot.md` §0、§6–§7 交叉检查一致，该文件不变。

#### `R-MIL-002` — 伤亡与兵种分摊
- **权威：** `docs/rules/04_military.md` §4、§7；精度另见 `docs/rules/00_scale.md` §3。
- **当前入口：** `src/simulation/liubiao196.ts` 到达战斗结算调用的伤亡率、伤亡人数及兵种分配逻辑。
- **本轮实际测试（`tests/liubiao196.test.ts` 所列测试逐项 PASS，`npm test` 退出码 0）：** `casualties conserve mixed troop counts, remain deterministic and handle tiny forces and empty cities`、`a larger winning force suffers a lower proportional casualty rate against the same defenses`、`R-SCALE-001 combat percentage rates produce the rule-example casualties through battle settlement`。
- **分类：** 已验证（部分）；整条未验证。真实结算覆盖混合兵种、微小兵力、空城、伤亡上限/守恒和确定性；规则示例覆盖一组准确伤亡值。混合兵种每个兵种的比例分摊与步→骑→水余数优先顺序未在现有测试中逐项以期望数值断言。无确认缺口。

#### `R-MIL-003` — 占领、返回与动员
- **权威：** `docs/rules/04_military.md` §5–§6、§7；己方/友方到达见 `docs/rules/02_map.md` §4、§6。
- **当前入口：** `src/simulation/liubiao196.ts` 战斗结算、战败返兵、己方目标入城、占领写入及城市动员字段读写。
- **本轮实际测试（所列测试逐项 PASS；`npm test` / `npm run test:e2e` 均退出码 0）：** `tests/liubiao196.test.ts` 的 `a campaign arriving at a friendly target enters without battle or resetting fixed garrison`、`a supplied campaign travels by road, resolves automatically, and captures the target`、`a failed campaign returns only survivors and reduces defending troops without changing ownership`、`casualties conserve mixed troop counts, remain deterministic and handle tiny forces and empty cities`、`moves garrison over the shortest friendly road route and restores it on arrival`；`tests/liubiao196-ui.test.tsx` 的 `displays a marching army and updates its map position as days advance`；`e2e/mvp.spec.ts` 的 `recruits in Xiangyang and captures adjacent Wancheng through the map workflow`。
- **分类：** 已验证（部分）；整条未验证。己方目标直入、战胜占领、战败幸存者返城、调兵抵达及部分动员/兵力守恒有真实测试；占领与返回后的全部城市状态字段（人口、土地、城防、动员等）未在各分支中完整逐字段断言。无确认缺口。

### 门禁、生成器保护与工件

- `npm test`：退出码 **0**，442 个模拟/UI 测试均 PASS；九项对应测试逐条结果如上。原始完整输出：`C:\Users\jine\.copilot\session-state\e84ca89f-da86-4d93-b7bf-4b6708372ea7\files\21-21-rule-coverage-audit\npm-test.txt`。
- `npm run typecheck`：退出码 **0**（`tsc --noEmit` 成功）。原始输出：`C:\Users\jine\.copilot\session-state\e84ca89f-da86-4d93-b7bf-4b6708372ea7\files\21-21-rule-coverage-audit\npm-run-typecheck.txt`。
- `npm run test:e2e`：退出码 **0**，Playwright **35 passed**；时间控制、地图确认/取消、单城征募及真实地图出征相关测试如上。原始输出：`C:\Users\jine\.copilot\session-state\e84ca89f-da86-4d93-b7bf-4b6708372ea7\files\21-21-rule-coverage-audit\npm-run-test-e2e.txt`。
- 每条 npm 命令前均执行生成器内存预检：以 `docs/rules/03_economy.md` 调用 `scripts/generate-domestic-development-params.ts` 的 `parseDomesticDevelopmentParameters` / `renderDomesticDevelopmentModule`，预期与现存 generated module 均为 836 bytes 且逐字节相同，SHA-256 `D580C9BCF60CE6B3726F6B75CEEF1549563D33D5B76729C79B87CA7E05C19404`；每条命令前后 worktree/diff 指纹均为 `9ECDC7F8E0ECD534B73FC252922EBB5A4F0CC2CA58D2068FF8E8805EE6B6ECB0`，生成文件字节/哈希不变。
- `npm run build`：不适用，本审计仅更新两份追踪文档；未运行，不报告通过。仓库未配置 lint 脚本，未运行 lint。
- 测试集里的 `agent workflow normal contract validates repository files and allows narrative variation` 与 `agent workflow rejection contracts return precise deterministic diagnostics` 均 PASS。此前转交所提及的 Orchestrator frontmatter 问题在这两项中本轮没有表现为失败；本轮未修改 agent 文件，也未将其算作九项规则失败。
- 当前审计结论：未发现确认缺口；九项均有部分验证但仍存在对应未验证验收点，故 `docs/implementation/02_rule_map.md` 中九项继续为 `待实现`。不创建修复任务，不代表实现完成。`R-TIME-001` 的既有 §7 结论未改写/重测。
- 下一步：交 Simulator 对上述逐项证据与分类进行独立模拟核查；Developer 未执行 Simulator 或 Reviewer 工作。

### 证据刷新记录（2026-11-28，Orchestrator 当前时点核对）

本段只刷新证据口径，不重做九条规则审计、不改分类结论、不宣称规则已实现。上方 2026-11-25 审计正文与其门禁数字（442 / 35 passed）为审计时点历史记录，原样保留。

- **当前门禁（本轮 Orchestrator 独立执行，Exit 与计数见下）：** `npm run typecheck` Exit 0；`npm test` Exit 0、**514 ✓ / 0 ✗**；`npm run build` Exit 0；generated module SHA-256 仍 `d580c9bc…c19404`，pre* 钩子重写内容哈希恒定。测试数由 442 增至 514 属 `21.09` 停战、`21.08/21.10` 劝降借兵等后续切片新增用例，不构成九条规则审计结论变化。原始工件：`/tmp/wb-verify-2123/{typecheck,test,build}.log` 与对应 `.exit`（会话临时目录，非长期归档）。
- **九条审计引用的具名测试存在性复核：** 除 Jiangling 六例外，审计正文引用的全部具名单测/UI/E2E 在 `tests/` 与 `e2e/` 中逐字存在。Jiangling 六例（`...via button/same-city at 1024/1280/1440px`）在源码中为参数化模板 `test(\`Jiangling occupation map selection confirms via ${confirmation} at ${width}px\`)`（`e2e/mvp.spec.ts:22`，`for width [1024,1280,1440] × for confirmation ['button','same-city']`），审计正文写的是展开后的测试名，二者等价，非测试缺失。
- **历史工件可访问性限制：** 上方引用的原始输出路径 `C:\Users\jine\.copilot\session-state\…\21-21-rule-coverage-audit\` 属另一用户目录，本会话环境不可访问，无法重新逐字节核验其哈希；其存在性由当时的审计记录陈述，本轮不冒充已复核。当前时点门禁工件在本会话 `/tmp/wb-verify-2123/`，供本次核对使用。
- **E2E 计数口径：** 本轮完整 E2E（2026-11-28）为 **37 passed / 3 failed**，3 项失败均为 Jiangling 视口用例 `page.goto net::ERR_ABORTED`（Playwright 并发瞬态，与历史基线同类），非九条规则功能失败；历史审计时点的 35 passed 为其当时结果，两者不同时点不互相覆盖。
- **结论不变：** 未发现可复现规则冲突，无确认缺口；九项保持"已验证（部分）/ 整条未验证"分类，九个 rule-map 状态继续 `待实现`。本轮不创建修复任务，不把"审计完成"写成"规则已实现"。

### 2026-12-03 Verifier 复核结果（当前结论）

本节只更新本次批准范围的当前复核结果；2026-11-25 审计及 2026-11-28 证据刷新中的 Simulator 参与/交接措辞仍为历史记录，未改写。以下区分 fresh run 与复用的既有 Verifier 工件；本 Developer 未运行任何命令。R-SCALE 清单、分类及 `R-SCALE-001` 的 `部分实现` 状态均保持不变。

| 规则 / checklist | 逐条件与具名证据 | 当前核查结果 |
|---|---|---|
| `R-SCALE-001` C-13 | 聚焦命令 `TEST_FILTER=R-SCALE-001; & 'C:\Users\jine\Downloads\local-dev\Others\Sanguo_EU\node_modules\.bin\tsx.cmd' 'tests\run-tests.ts'` → exit 0，stdout 记录 17 项匹配测试通过。包括 `R-SCALE-001 accepts zero city and report population and rejects invalid population saves atomically`、`R-SCALE-001 player-visible save loading rejects invalid city and report populations without replacing live state`、`R-SCALE-001 preserves zero population and rejects invalid population after every supported save migration`、`R-SCALE-001 negative troop and resource save values are rejected atomically on actual persisted fields`、`R-SCALE-001 real random-event catalog effects clamp gold food and soldiers at and below zero`、`R-SCALE-001 zero population stays zero and all month-boundary output remains finite`、`R-SCALE-001 full-app muster entry shows zero capacity and keeps zero-population allocations unchanged`、城防范围及兵力单位测试。 | 复用 checklist C-13 的 Verifier 记录；退出码 `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\r-scale-verifier-gate-verifier-rscale.exit-code.txt`，stdout `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\r-scale-verifier-gate-verifier-rscale.stdout.txt`（含具名 ✓ 结果），stderr `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\r-scale-verifier-gate-verifier-rscale.stderr.txt` 为空。R-SCALE 仍为部分实现；其它未验证边界维持原清单。 |
| `R-TIME-002` C-14、C-16、C-35、C-17 | 仅依据 `rules/01_time.md` §3 和当前 live 路径：具名 E2E 覆盖开局 1×、暂停/1×/3× 可见档、旧 2× 控件/按键不可用及实际 1:3 日期推进频率。`live 3× matches 1× through monthly governor development and exposes only focus controls` 在 196-01-31→196-02-01 对两个完整 `Liubiao196State` 作相等比较（包含该 fixture 的土地及 `lastDevelopDate`）；ratio 测试只比较日期/频率。不得外推到所有状态或操作序列。 | 复用 fresh E2E 记录：既有直接 Playwright 定向运行 exit 0、7 passed，stdout `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\verifier-gate-e2e.stdout.txt`。R-TIME-002 覆盖为`部分实现`，不足以声称普遍全状态等价；§7 暂停、通知和对话框观察全部排除在本规则结论外。 |
| `R-ECO-006` C-18 | `TEST_FILTER=development` → exit 0；`development boundaries allow exact cost and qualified governors; all focused rejections preserve complete state` 深比较精确费用成功与资源不足、太守资格/远程君主/行军资格拒绝后的完整状态；同一聚焦运行还覆盖封顶、冷却与具名 UI development tests。 | 复用 checklist C-18 Verifier 记录；既有运行工件：stdout `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\verifier-gate-development.stdout.txt`、exit code `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\verifier-gate-development.exit-code.txt`。E2E 未作为 C-18 命令证据，亦不声称本次重跑。 |
| `R-ECO-006` C-19 | Fresh direct focused runs：`TEST_FILTER=R-SCALE-001` → exit 0，城防实际命令范围测试通过；`TEST_FILTER=修筑城防 TC-` → exit 0，TC-3–TC-10 通过，含费用/封顶/冷却原子性、TC-5 工程冷却独立、TC-6 资格拒绝深比较不变状态、TC-8 存读档/易主冷却保持。 | 第二个聚焦运行的工件：exit `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\r-scale-verifier-gate-verifier-fortify-tc.exit-code.txt`（0），stdout `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\r-scale-verifier-gate-verifier-fortify-tc.stdout.txt`（TC-1–TC-10 ✓），stderr `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\r-scale-verifier-gate-verifier-fortify-tc.stderr.txt` 为空。复用同一既有 7-passed UI/E2E 工件 `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\verifier-gate-e2e.stdout.txt`：完整应用内政入口提交城防、存档/重载后冷却持续且按钮禁用；不将其外推为整条 R-ECO-006 完成。 |
| `R-ECO-006` C-20 | Fresh `TEST_FILTER=monthly investment competition` → exit 0，`monthly investment competition is city-ID ordered and atomically skips later cities after inventory is consumed` 通过：反转城市数组后江陵仍先投资，襄阳库存耗尽后跳过且资源/等级/日期/log 不变。另复用既有 `TEST_FILTER=monthly automatic investments` exit 0 结果核对收入后、摘要及 NPC 战略前结算、合格太守、玩家位置独立与 RNG 比较；既有月度 governor E2E 同在 7-passed 运行中。 | fresh 聚焦运行工件：exit `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\r-scale-verifier-gate-verifier-investment-competition.exit-code.txt`（0），stdout `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\r-scale-verifier-gate-verifier-investment-competition.stdout.txt`（含具名 ✓），stderr `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\r-scale-verifier-gate-verifier-investment-competition.stderr.txt` 为空；复用的自动投资运行工件：stdout `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\verifier-gate-monthly-auto.stdout.txt`、exit code `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\verifier-gate-monthly-auto.exit-code.txt`。 |
| `R-ECO-006` C-21 | 已有原子跳过测试覆盖空方向、缺太守、封顶、冷却；非玩家城市不投资测试通过；C-20 的竞争例覆盖城市 ID 顺序及后城因库存耗尽被跳过。 | 历史 Verifier 复核记录当时判为 gap。Developer fresh `TEST_FILTER=R-ECO-006 C-21` → exit 0：`R-ECO-006 C-21 skips ineligible incumbent governor atomically and completes settlement` 证明仍在任的重病太守被跳过，城市等级、冷却、发展日志、势力资源和 RNG 对比无差异且月结摘要完成；`R-ECO-006 C-21 skips unaffordable earlier city and invests in later affordable city` 以生成参数计算费用，证明 ID 较早但不可支付的城市原子跳过，后续可支付城市投资并完成摘要。无生产代码修复必要；两项实现证据待独立 Verifier 复核。 |
| `R-ECO-006` C-22 | 复用 `TEST_FILTER=development` exit 0 的方向持久状态、太守更换保留、易主清方向并保留等级/冷却、v4–v21 迁移/v25 字段校验与往返证据；fresh `TEST_FILTER=v24 migration preserves all other data and resets each city focus to null` → exit 0，具名测试逐字段比较 v24 迁移结果与除方向清空外的完整当前状态。此前 development 运行工件：stdout `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\verifier-gate-development.stdout.txt`、exit code `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\verifier-gate-development.exit-code.txt`。 | 历史 Verifier 复核记录当时判为 gap。Developer fresh `TEST_FILTER=R-ECO-006 C-22` → exit 0：`R-ECO-006 C-22 player-visible invalid focus load preserves complete live state` 从应用顶部“存档”菜单操作可见槽位读取，断言读档失败反馈，并深比较玩家分别保存到槽位 2/3 的完整规范状态快照；无效槽位仍保持无效。开发中首次聚焦运行因测试暂时嵌套、未注册而 exit 1（0 匹配）；修正注册位置后同一过滤器重跑 exit 0。该开发失败已修正，不是生产代码缺陷；C-22 实现证据待独立 Verifier 复核。 |
| `R-ECO-006` C-23 | 完整应用 E2E：从 `/` 打开城市详情，以可见控件设置商业方向、核对太守提示/手动工程可见性、保存方向并检查月结；商业/农业与城防 E2E 也经玩家可见内政入口检查预览、执行、结算及冷却。另定向运行 `a still-appointed but ineligible governor keeps manual development unavailable while focus remains selectable`，通过完整 app 与可见控件覆盖在任但不合格太守的手动发展禁用、焦点仍可选择。 | 新定向 E2E 使用 repo `node_modules\.bin\playwright.cmd`，参数 `test --workers=1 --grep="a still-appointed but ineligible governor keeps manual development unavailable while focus remains selectable"`，exit 0；stdout `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\r-scale-verifier-gate-c23-e2e-retry.stdout.txt`，stderr `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\r-scale-verifier-gate-c23-e2e-retry.stderr.txt` 为空，numeric exit `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\r-scale-verifier-gate-c23-e2e-retry.exit-code.txt` 为 0。既有完整应用 E2E 的 7 passed 工件 `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\verifier-gate-e2e.stdout.txt` 作为其他具名场景的复用证据保留。孤立组件/处理函数不作为依据。 |
| `R-ECO-006` C-24 | Fresh `TEST_FILTER=修筑城防 TC-` → exit 0，TC-5 证明工程冷却独立，TC-6 证明在任太守时手动商业/农业拒绝保持完整状态不变、合格驻城太守仍可修城防；复用 `TEST_FILTER=development` exit 0 的在任太守手动命令拒绝深比较及 `TEST_FILTER=monthly automatic investments` exit 0 的非玩家城市不投资测试。 | fresh 聚焦的 exit `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\r-scale-verifier-gate-verifier-fortify-tc.exit-code.txt`、stdout `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\r-scale-verifier-gate-verifier-fortify-tc.stdout.txt`、stderr `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\r-scale-verifier-gate-verifier-fortify-tc.stderr.txt`；复用的 development 工件：stdout `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\verifier-gate-development.stdout.txt`、exit code `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\verifier-gate-development.exit-code.txt`；复用的自动投资工件：stdout `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\verifier-gate-monthly-auto.stdout.txt`、exit code `C:\Users\jine\.copilot\session-state\e2445de2-ef85-4409-b584-2aea5e6d7f0d\files\verifier-gate-monthly-auto.exit-code.txt`；分别核对完整状态拒绝断言，不将 UI 禁用替代模拟证据。 |
| `R-ECO-006` C-25 | 汇总 C-18–C-24：商业/农业/城防命令、自动发展与完整应用 UI 切片有证据；在下方 Developer checkpoint 时 C-21/C-22 的 focused evidence 已补充、独立复核仍待；随后 C-21/C-22 独立通过的记录见本节末尾。 | `部分实现`是当前实现覆盖的准确状态，不能标`已实现`。C-17/C-25 的 Verifier findings 已按证据落实到 rule map；C-21/C-22 的独立通过不闭合整条 R-ECO-006，城市工程数值手写来源差异仍单独登记于 `tasks/18_document_numeric_sources.md` §2.4.10。 |

#### §7 / `R-TIME-005` 暂停观察交接（文档记录；独立任务待批准）

本交接对应**先前获批的时间复核** C-15、C-31–C-33；这些编号在该先前复核中指向暂停观察，不是本文件 R-SCALE 清单中的同号项目。本节仅记录待处理发现，不是 `R-TIME-002` §3 的验收，也不改变 `R-TIME-005` 映射状态。以下四条为任务批准前的历史观察（原文保留，描述当时的未验证状态，不代表当前结论）：

- 手动暂停后切换速度的既有 E2E 观察到时间重新推进；这可能与 `docs/rules/01_time.md` §7.3「此前手动暂停则保持暂停」冲突，仍未验证。
- 通知测试中的通用 `pause:false` 事件仍进入阻断对话框并使日期停止；该测试不能证明真实“不暂停天下动态”不会阻断时间。此行为仍未验证，可能与 §7.1 冲突。
- 对话框打开时暂停、关闭后恢复原速度及手动暂停状态的既有观察仍未验证；不得将其视为本任务的成功结论。
- 是否存在规则/实现冲突、如何处理这些行为，均留待单独获批任务；本任务不授权任何代码或测试行为修改。不得把范围外观察或 E2E 失败计作通过。

**独立任务执行结果（2026-12-04，批准规格 `spec/r-time-005-pause-resume.md` Approved）：**本任务依 `docs/rules/01_time.md` §7.1/§7.3 把上述历史观察判定为规则-实现差异（非规则冲突），按批准清单完成 C-01–C-13 的最小切片，并同步 `docs/implementation/02_rule_map.md` §1 `R-TIME-005` 行与 §2 差异登记。

- 已验证行为（具名测试）：`isLiubiao196BlockingNotification` 仅在 `notification.pause === true` 且玩家相关时为真，`isLiubiao196PlayerNotification` 既有语义与 `tests/liubiao196.test.ts:1977` 对 `pause:false` 仍返回 true 的断言不变（C-01）；`pause:false` 玩家相关通知不使 `advanceDay` 提前返回、不抑制月初随机事件，且进“天下动态”不阻断时间（C-02/C-03/C-10）；`pause:true` 玩家相关通知阻断 `advanceDay` 与月初抽取并保留待处理，UI 中以阻断弹窗呈现直到确认（C-04/C-11）；手动暂停后点击 1×/3× 或按键盘 1/3 均保持暂停并记录档位，档位仅三档、不出现 2×（C-05/C-06）；空格切换手动暂停且不误触聚焦的速度按钮（C-07）；此前无手动暂停者处理完全部 `pause:true` 通知或关闭内政/军事/外交/全境征兵对话框后按原速恢复，此前有手动暂停者保持暂停（C-08/C-09）；读档保持手动暂停与 3× 档位、日期不因读档推进（C-12）。
- 已加强的 E2E 具名测试（C-13）：`e2e/phase0.spec.ts` 的 `starts the daily clock at 1x and preserves manual pause across speed changes` 以点击 3× 后 `runFor(1400)`（远超约 233ms 的一个推进周期）日期仍不变取代原 225+20ms 弱时序，覆盖键盘 1/3 与空格的手动暂停保持、不出现 2×，并保留原有 1× 启动频率断言；若手动暂停被清除该测试必然失败。
- 仍未验证边界：历史事件人物级锚点（O-2）、`21.12` 多剧本、`21.18` 野望、天下动态显示期限数值来源（`tasks/18_document_numeric_sources.md`），以及 §7 全部暂停行与 `21.16` 整条。天下动态 12 秒显示期限沿用 `docs/rules/01_time.md` §7.1/§9.11 已标注的推断，本任务不重裁、不改规则正文与推断标注。
- 边界：本记录只覆盖批准规格 C-01–C-13 的行为与定向测试证据；MUST NOT 宣称 `R-TIME-005` 整条或 `21.21` 完成，也不扩大到 `21.12`/`21.18` 或其它子任务；清单各项的独立核查由 Verifier 另行进行，本记录不代替其结论。

**Developer 2026-12-04 C-15–C-19 补充（同一批准规格 `spec/r-time-005-pause-resume.md`，Verifier 找漏追加条目）：**Orchestrator 确认属本任务范围、Designer 标为 `gap` 后，按最小修正原则在完整应用 UI 测试层补齐具名测试，并同步 `docs/implementation/02_rule_map.md` §1 `R-TIME-005` 行与 §2 差异登记。本段只记录 Developer 实现与定向证据，不声称 Verifier 结论。

- C-15（天下动态计时）：`tests/liubiao196-ui.test.tsx` 具名测试 `R-TIME-005 C-15 world feed timers survive pause and new notices, expiry keeps logs and pending notices, reload re-times`，通过扩展既有 12 秒计时捕获 helper 的创建次数断言：手动暂停与 `pause:false` 新动态到来均不为已有动态重建计时器；到期自动移除只删该世界动态，`pause:true` 待处理通知与战报日志均保留；同一槽位重读先清后建使动态重新计时。命令 `TEST_FILTER="R-TIME-005 C-15" npx tsx tests/run-tests.ts`，退出码 0，具名 ✓。12 秒推断值与重裁规则未改。
- C-16（快捷键禁用）：具名测试 `R-TIME-005 C-16 shortcuts are inert while inputs, selects, notices or dialogs are active`，逐项断言输入框、下拉框、事件通知、居中对话框、停靠指令对话框与全境征兵令期间空格/1/3 不改变手动暂停与档位，条件解除后恢复。测试先暴露出停靠指令对话框（`commandMode`）未拦截时间快捷键的最小实现缺口，已在 `src/Liubiao196.tsx` 快捷键分支增加 `commandMode !== null` 时对空格/1/3 的早退判据，`q/w/e` 与 `,/.` 指令快捷键保持可用。命令 `TEST_FILTER="R-TIME-005 C-16" npx tsx tests/run-tests.ts`，退出码 0，具名 ✓。
- C-17（双阻断合取恢复）：具名测试 `R-TIME-005 C-17 notice and dialog blockers resume at 3x only after both are cleared in either order`，对“先确认通知再关对话框”与“先关对话框再确认通知”两种顺序分别断言：任一阻断未解除时保持暂停，全部解除后按原 3× 恢复、档位不丢失且不出现 2×。命令 `TEST_FILTER="R-TIME-005 C-17" npx tsx tests/run-tests.ts`，退出码 0，具名 ✓。
- C-18（四类对话框分别断言）：具名测试 `R-TIME-005 C-18 each of the four dialog kinds pauses and resumes at the original 3x speed`，对内政、军事、外交、全境征兵四类对话框各自断言打开暂停、关闭后原速恢复，不以单一对话框外推。命令 `TEST_FILTER="R-TIME-005 C-18" npx tsx tests/run-tests.ts`，退出码 0，具名 ✓。
- 回归与门禁：`TEST_FILTER="R-TIME-005" npx tsx tests/run-tests.ts` 退出码 0，C-01–C-12 与 C-15/C-16 全部 ✓；`npx tsc --noEmit` 退出码 0；`npx tsx tests/run-tests.ts` 退出码 1（596 ✓ / 1 ✗），唯一失败为既有的 `21.10 B GEN-TC-2：相同来源逐字节可重复生成`（生成文件 CRLF 与本环境期望 LF 不一致，与本任务改动无关，本轮未修复）；`npx tsx tests/agent-contract.test.ts` 退出码 0，清单结构校验通过。本轮未新增/改动 E2E，未运行浏览器冒烟。
- 仍未验证边界：历史事件人物级锚点（O-2）、`21.12` 多剧本、`21.18` 野望、天下动态显示期限数值来源（`tasks/18_document_numeric_sources.md`），以及 §7 全部暂停行与 `21.16` 整条。天下动态 12 秒显示期限沿用 `docs/rules/01_time.md` §7.1/§9.11 已标注的推断，本轮不重裁、不改规则正文与推断标注；MUST NOT 宣称 `R-TIME-005` 整条或 `21.21` 完成，也不扩大到其它子任务；清单各项的独立核查由 Verifier 另行进行，本段不代替其结论。

**当前执行边界与文档自检（截至 2026-12-03 Verifier 复核时点；该段为历史口径）：**当前范围记录中的活动 Simulator-only gate 已替换为 Verifier 复核结论；历史审计与证据刷新中的 Simulator 参与/交接内容保持不动。`R-SCALE-001` 仍为`部分实现`；R-TIME-002 与 R-ECO-006 均按实际覆盖为`部分实现`，其中 C-21、C-22 在该 Verifier 检查点保持 gap 并待复查。未改变 R-TIME-005 或其他规则映射状态。§7/R-TIME-005 handoff 独立保留未验证与可能规则冲突状态，等待另行批准，不属于 R-TIME-002 §3 结论。按 `docs/README.md` §2，自检确认本节仍是实现追踪/任务记录，不重新定义规则；按 §6，该检查点仅更新复核结果，没有触发规则、设计、内容或代码联动。既有工作流已指定 Verifier；未增添角色或修改政策。本 Developer 在该 Verifier 复核阶段未运行命令（历史口径）。Verifier 运行的四个 fresh 聚焦单元过滤器 `R-SCALE-001`、`monthly investment competition`、`v24 migration preserves all other data and resets each city focus to null`、`修筑城防 TC-` 均 exit 0；Orchestrator 捕获了精确命令回放工件，路径见本表，未将其误记为 Verifier 创建。既有 `development` 与 `monthly automatic investments` 结果复用自 `verifier-gate-development.*` / `verifier-gate-monthly-auto.*`（stdout 与 exit-code 路径已列入 C-18/C-20/C-21/C-22/C-24）。C-23 定向 E2E 已运行并通过（exit 0；工件见 C-23 行）；先前 7-passed E2E 组继续作为其他具名场景的复用证据，不代表该定向 E2E 或完整 E2E suite。该 Verifier 检查点未运行完整 E2E suite、typecheck、完整单元/UI suite 与 build。

**Developer 2026-12-03 C-21/C-22 补充：**C-21/C-22 两项历史 gap 已提交 Developer 实现与 focused test evidence，清单状态为 `done`，等待独立 Verifier 逐项核查；不变更任何 Verifier 的 `gap` 结果，也不宣称整条 `R-ECO-006` 或 `21.21` 完成。C-01/C-02 断言未发现生产实现不匹配，因此没有源代码修复。C-21/C-22 命令、精确测试名、失败/修正说明与 exit code 见上表对应行及交接报告。独立 numeric-source limitation（`tasks/18_document_numeric_sources.md` §2.4.10）仍未解决并继续单独登记。

**独立 Verifier 2026-12-03 后续记录（C-01–C-04）：**Verifier 独立将 C-01 至 C-04 标记为 `verified`。`TEST_FILTER=R-ECO-006 C-21 npx tsx tests/run-tests.ts` 退出码为 0，两个具名 C-21 测试均通过：不合格的在任太守跳过/对照测试并完成月度结算；以及较早城市因资金不足而跳过、随后较晚且可负担的城市成功投资。`TEST_FILTER=R-ECO-006 C-22 npx tsx tests/run-tests.ts` 退出码为 0，`R-ECO-006 C-22 player-visible invalid focus load preserves complete live state` 通过：完整应用的可见存档槽位读取入口报告读取失败；无效候选存档与当前状态快照在日期、刘表金钱和襄阳人口上不同；分别在操作前后通过玩家存档获得的完整规范状态快照彼此相等。此记录仅将上文较早 Developer 检查点中 C-21/C-22 的待复核状态更新为已独立通过；它不代表整条 `R-ECO-006` 或 `21.21` 已闭合。城防数值来源限制仍未解决，并继续单独登记于 `docs/tasks/18_document_numeric_sources.md` §2.4.10。

## 21.22 历史 E2E 失败核验记录（2026-11-28，Orchestrator 实测）

**范围与结论。** 按 `docs/tasks/13_campaign_march_food.md` §7 与 `docs/tasks/15_city_intelligence_fog.md` §7 记载的三处历史 E2E 失败，逐项用当前测试集合重跑，确认是否仍复现。结论：三处均不再复现，属**过期历史记录**；本轮未降低或删除任何断言，历史记录原文保持不动。`21.22` 由「待核验」改为「已核验」。

| 历史失败点 | 当前对应用例 | 本轮实测 | 归因 |
|---|---|---|---|
| `phase0` 初始暂停时钟 | `e2e/phase0.spec.ts:10` `starts the daily clock at 1x and preserves manual pause across speed changes` | **PASS**（定向 Exit 0，6.6s） | 1× 699/700ms、3× 225+20ms、手动暂停保持断言全部通过 |
| 外国通知分类 | `e2e/mvp.spec.ts:574` `routes foreign events to the outliner without blocking player notices, time, or save restoration` | **PASS**（定向 Exit 0，7.1s） | 外国事件进局势概览、本方战报进通知、不阻断时间/存读档断言通过 |
| 野望 UI 断言 | `e2e/mvp.spec.ts:1036` `shows Liu Biao and the initial personal ambition with progress and rewards` | **PASS**（串行重跑 Exit 0，10.1s） | 断言未改；首次定向运行败于 `page.goto net::ERR_ABORTED`（并发瞬态），串行 `--workers=1` 重跑通过 |

**门禁与工件：**
- 完整 E2E（2026-11-28）：37 passed / 3 failed，Exit 1；3 项失败均为 Jiangling 视口用例 `page.goto net::ERR_ABORTED`（1024 same-city、1280 button、1280 same-city），与三处历史失败点无关，属 Playwright 并发瞬态。工件：`/tmp/wb-verify-2123/e2e.log`、`.exit`。
- 最小定向集合（三个历史点，`--grep`）：2 passed / 1 failed（野望点瞬态 `ERR_ABORTED`），Exit 1。工件：`/tmp/wb-verify-2123/e2e-targeted.log`、`.exit`。
- 野望点串行复核（`--workers=1`）：1 passed，Exit 0。工件：`/tmp/wb-verify-2123/e2e-ambition.log`、`.exit`。
- 上述四件日志/exit 已归档副本至 `.workbuddy/autonomous-loop/evidence/iter-21-22/`。
- 生成器保护：三轮 E2E 前后 generated module SHA-256 恒为 `d580c9bc…c19404`（pre* 钩子重写内容不变）；typecheck/test/build 本轮 Exit 0、514 ✓ / 0 ✗（见 21.21 证据刷新记录）。

**边界：** 本核验只证明三处历史失败点在当前代码/test 下不再复现；不宣称这些规则（R-TIME-002 / R-TIME-005 / R-AMB-002）整条完成——其 rule-map 状态保持 `待实现`，未验证边界仍按各自追踪登记。完整 E2E 的 Jiangling 瞬态失败单独记录在案，不在本核验中判为功能通过或失败。

## 21.23 菜单层级一致性核验记录（2026-11-28，Orchestrator 只读核对）

**范围与方法。** 按 `01_vision.md` §6 参照锚点（三国志14 = 据点/道路/战线；EU4 = 连续时间/期限/回应窗口；三国志13 = 人物身份/关系/人生）与 `02_ui.md` §2 页面树、§6 交互路径，对当前实现的菜单层级做只读核对，不修改 UI、不新增玩法、不重排菜单。证据快照：`.workbuddy/autonomous-loop/evidence/iter-21-23/ui-structure.txt`。

**历史注记（2026-12-09）：** 以下 `21.23` 审计内容按其记录时点保留，涉及“开局选择页”及归入 `21.12` 的表述已被当前固定 `s196` 产品目标取代；现行 `docs/design/01_vision.md` §1–§2、`docs/content/03_scenarios.md` §1 与 `docs/rules/10_identity.md` §1–§2 均不提供场景选择。`s200` / `s208` 仍仅为参考数据，不表示可玩。该历史审计不再构成当前工作或阻断项；其中有关 `21.20` 和入口清单的差异保持原状。

**层级对照结果（当前实现 vs 设计页面树）：**

| 设计页面树（§2.1） | 当前实现 | 判定 |
|---|---|---|
| 顶部状态栏（人物/野望/资源/日期/1×-3×/存档） | `Liubiao196.tsx:873` `<header class=topbar>`、`:902` 日期、`:903` run-state | 一致 |
| 常驻指令栏：内政/军事/外交/人物 | `:921` `<nav aria-label="常驻指令栏">`，`:924-927` 四个按钮（Q/W/E + 人物） | 一致 |
| 中央战略地图（城市节点/道路/缩放/图例） | `region aria-label="天下九州战略地图"`；悬停卡、缩放/拖拽见 §5.3 | 一致 |
| 右侧局势概览（战事/外交文书/天下动态） | `:1654` `<aside aria-label="局势概览">` | 一致 |
| 底部战报栏 | `:1799` `<footer aria-label="战报栏">` | 一致 |
| 城市指令菜单（内政/军事/外交 → 居中对话框） | `:1556-1559` city 面板 `province-action` 三按钮 | 一致 |
| 左侧对象详情面板（城市/势力/野望） | 城市面板（`:55` 驻守人物）、人物详情（UI 测试 `:275`）、野望摘要 | 一致 |
| 事件通知 | `dialog aria-label="事件通知"`（E2E 多处断言） | 一致 |
| 开局选择页（历史年份 + 该年真实人物） | **不存在** | 差异 → 归 `21.12`（待执行），非本核验可当场补 |

**参照锚点一致性：** 菜单为"常驻品类（内政/军事/外交/人物）+ 地图选点 + 对象面板 + 局势概览"，与三国志14 的据点/道路决策密度、EU4 的连续时间/期限呈现、三国志13 的人物身份入口同构；无需要按参照重排的层级。跨品类动作（军事训练/出征/调兵、外交六类提议、人物身份）均落在既有四品类之下，未出现第五顶层品类。

**登记的差异（均不属 21.23 可当场修改范围）：**
1. 无开局选择页：设计 §2.1 顶层含"开局选择"，当前固定刘表 196 开局（`scenarioId` 仅 `s196`）。归属 `21.12`（多剧本、多人物开局，待执行），`R-IDN-001` 状态 `待实现`。
2. 三个占位命令不可达：`select-player-character` / `designate-heir` / `appease-bloc` 在 reducer 分支统一 `fail`（`liubiao196.ts:3775/3923/3927`），不是玩家可执行入口。归属 `21.20` 与 `docs/tasks/20_player_action_coverage.md` §7（入口清单"尚未完整核对"）；本核验不从联合类型推断入口，不新增玩法。
3. 真实入口双向清单未完成：`tasks/20` 状态仍"待执行"，其 §7 仅确认三个占位命令报错。`21.23` 的层级形态核对可独立完成，但"每个真实动作 ↔ 卡片双向覆盖"须待 `21.20`；本核验不冒充该项完成。

**结论：** 菜单层级与品类常规一致性在当前可核验范围内无冲突，无需当场改 UI；三处差异均归属其他追踪任务并保持其原状态。`21.23` 由「待核验」改为「已核验（差异登记）」，不宣称 `R-IDN-001`、`21.12`、`21.20` 完成。

## 21.05/21.06 被俘期间全面资格联动切片登记（2026-11-28）

**范围与结论。** 按批准规格 `spec/captive-command-guard-21-05-06.md`（Designer 初稿 SHA-256 `15b71a8b…b226d`，Developer 同步后 Simulator 基线 `b529a573…970c03e6`，U4 澄清后当前哈希 `5e4afc1d…c26bff08`，指纹见本轮 `SIMULATION.md`/`HASHES.md`）落地 `docs/rules/04_military.md` §5.3:137 与 `docs/rules/09_ambition.md` §5:57。只闭合「被俘人物不得执行命令、野望不推进」两个维度；**不**宣称整条 `21.05`、`21.06`、`R-MIL-004`、`R-MIL-006`、`R-AMB-002` 完成。

- **实现**：公开 `applyLiubiao196Command` 入口新增统一被俘守卫；无专用守卫的命令以 `state.playerPersonId` 为默认执行者，另检查 `move-person.personId`、`officerId`、`commanderId`/`deputyId`。已有专用 captive 守卫的命令（婚配/纳妾/收养/教育、仕官/下野/起兵/自立/任命/接替/占位、三类俘虏处置）保留原原因码，其中三类俘虏处置的专用守卫另显式检查玩家执行者 `captive`，目标豁免不变；`advance-day`、通知确认、`pay-ransom` 为例外。NPC/系统内部改经 `applyLiubiao196CommandInternal(..., { playerGuard: false })` 复用命令核心，避免玩家被俘阻断 NPC 施政。
- **野望**：`advanceDay` 在任何释放/日期推进之前取「当日开始被俘持有者」快照并传给 `settleDailyAmbitions`；快照内持有者跳过达成/失效/奖励/历史/新目标生成，但 §5:56 死亡终止仍照常处理。当日内部释放仍跳过，次日恢复；命令提前释放则当日开始快照不含该持有者，正常判定。
- **零结构变化**：仅复用既有 `captive`、野望与命令字段；零 schema/version（当前 27）/migration/加载校验结构变化，不新增通知 kind、eventType 或玩法数值。
- **测试**：`tests/liubiao196.test.ts` 新增具名 21.05/21.06 联动 TC-1–TC-7（命令拒绝、显式人物字段、三类例外、被俘玩家不得反向处置他人俘虏、野望跳过/对照、当日释放次日恢复、确定性与 v27 往返）。`npm test` **521 ✓ / 0 ✗**（前序基线 514，+7）；`npm run typecheck` Exit 0；`npm run build` Exit 0；本切片无 UI/E2E 变更，E2E 在 Simulator 阶段按规格如实标注适用/不适用：归档完整套件曾 39 passed / 1 failed（Jiangling `page.goto` 超时），该用例 90 秒超时与默认 30 秒超时串行单跑均 1 passed；2026-11-29 完整套件重跑 **40 passed / Exit 0**，确认先前失败为加载超时瞬态。
- **仍待**：`21.13`/`21.17`/`21.18` 的其余身份动作、`21.20` 俘虏事件记忆、整条规则验收；UI 层对所有命令的统一被俘禁用提示归 `21.13`/`tasks/20`，本切片未新增 UI。

**验证型收口增补（新框架，批准规格 `spec/captive-guard-closure-21-05-06.md`，清单 23 项顶层 Approved）：** 按 `dependsOn` 逐项复核既有具名测试与实现，C-01–C-16 补齐「资格联动维度已由新框架验证闭合」的具名证据：多类玩家面向命令统一守卫原子拒绝并保留失败原因、`appoint` 专用原因码 `a captive person cannot be appointed`、顾问与继承/接替候选排除被俘者、野望三分支（当日跳过、日内释放次日恢复、命令提前释放当日照常判定、死亡终止照常）、四类例外与 NPC 内部 `{ playerGuard: false }` 不继承玩家被俘态、拒绝路径完整序列化深度相等、相同序列确定性一致、现行版本整档校验与序列化往返。实现位置仍为 `src/simulation/liubiao196.ts`（统一守卫约 `:3933`、原因码 `:4207`、专用守卫约 `:1488`/`:1599`/`:1720`、起始快照 `:3853`、野望跳过 `:994`），证据测试为 `tests/liubiao196.test.ts` 的「被俘全面联动 TC-1–TC-7」与新增「被俘资格联动收口 C-01–C-16」。零 schema/version/migration/通知 kind/eventType 变化，不写死历史版本号，本轮不新增 UI/E2E。**整条 `21.05` / `21.06` 仍为「部分完成」及 `R-MIL-004` / `R-MIL-006` / `R-AMB-002` 仍为「待实现」，MUST NOT 据本段标完成。** 已识别越界缺口仅登记归属、不修、不进本清单待办：`settleLiubiao196MonthlyBirths` 的 mother/partner 未过滤 `captive`，属 `docs/rules/08_character.md` §5 / `21.17`（见本表 `21.17` 行）；其待执行状态不变。被俘玩家不得以非俘目标执行 appoint，已由 C-24 具名验证（统一守卫保留 appoint 专用原因码 `a captive person cannot be appointed`，拒绝时序列化状态深度不变、无新日志）。

- 已识别但未修的越界缺口（仅登记、不属本清单待办）：take-concubine / adopt-child / set-education-focus 的执行者 captive 未检查，属 docs/rules/08_character.md §9/§10 家庭资格 / 21.17；其中纳妾执行者被俘在 spec/ronin-marriage-captive-family-21-17.md U4/O-B 已裁定「规则未明文、不纳入、须先改规则」。按用户「严格收口21.05/21.06、不碰21.17」选择，本轮不修、不宣称已闭合。

## 21.10 切片 B：赠礼、断交与外交参数生成登记（2026-11-29）

**范围与结论。** 按批准规格 `spec/gift-break-diplomacy-21-10-b.md`（SHA `a72c800e…f8d530`）落地 `docs/rules/05_diplomacy.md` §8（赠礼）、§11（断交）、§12 用例 10–12/18–19，以及大规格 §4 的**仅外交** typed 参数生成义务。本登记只表示「21.10 切片 A + 切片 B 已完成」，**MUST NOT** 标整条 `21.10`、`21.08`、`21.07`、`docs/tasks/18` 或 `21.20` 完成。

- **实现**：新增 `gift-diplomacy` / `break-treaty` 即时命令（不是提议），分别扣 200 金 + 好感 +10（上限 100）+ 30 日赠礼冷却、解除该对势力全部永久条约 + 好感 −30 + 名望 −10 + 写 `treatyKinds` 的 30 日断交冷却；两者各产一条 pause 通知与一条日志，原子拒绝不改状态。赠礼保护期按 D1 由玩家固定身份派生方向，接入 NPC 四处选敌入口；断交冷却按 D2 只冻结实际被解除的永久提议类型，提交与只读预览共用 `diplomacyCooldownBlock`。复用 v27 `diplomacyCooldowns`，零 schema/version（当前 27）/migration/加载校验结构变化。
- **参数生成**：在 `docs/rules/05_diplomacy.md` 末尾追加唯一机器可读表，新增 `scripts/generate-diplomacy-params.ts` → `src/simulation/generated/diplomacyParams.ts`，四个 `pre*` 钩子并列调用两个生成器；模拟与 UI 的外交数值（含先前切片 A 与停战 60 日）改从生成模块派生，不再维护独立手写副本。权威规则缺项/重复/非法/待确认一律显式失败，同来源逐字节可重复。
- **测试**：`tests/liubiao196.test.ts` 新增 B-TC-1–B-TC-7（赠礼足额/不足/冷却/保护期、断交多条约与好感名望、断交冷却按类型冻结、v27 往返与非法冷却拒绝、生成同源）；`tests/diplomacy-params.test.ts` 新增 GEN-TC-1–GEN-TC-5 并接入 `tests/run-tests.ts`；`tests/liubiao196-ui.test.tsx` 新增 B-TC-8（入口禁用原因与读档后断交即时生效）。`npm test` **534 ✓ / 0 ✗**（前序 521，+13）。
- **仍待**：`21.07` `:15`/`:93`/`:105` 完整去重与重复发起限制、`docs/tasks/18` 非外交数值全量迁移、`21.20` 事件记忆；本切片不新增 `PersonMemory.eventType`，不宣称其它规则完成。
- **去重/重复发起收口登记（批准规格 `spec/diplomacy-dedup-cooldown-closure.md`，顶层 Approved）**：用户从本 `21.10` 切片 B 语境下选收口，缺口归属仍为 `21.07`（`:15`/`:93`/`:105`）。同类去重（永久条约 / pending / 未到期停战）、断交 `treatyKinds` 冻结与既有结果日冷却写入经独立探针及既有具名测试**核查完毕（verify-only，未重写、未降级断言）**；探针证实的真实缺口——撤回 `submission`/`aid` 不写冷却、缺 pause 通知——**已闭合**：撤回按撤回当日写 30 日冷却（双向规范化势力对、`treatyKinds=[]`、不升 version/schema），同一步恰补一条既有 `diplomacy`/`pause=true` 撤回通知，重发与只读预览共用 `diplomacyCooldownBlock`，D+29 拒绝、D+30 恢复。作废路径经 Orchestrator 裁定不写冷却，仅登记归属与判断依据、不进待办。`21.07` 与 `21.10` 整条仍分别保持部分完成 / 待执行，MUST NOT 标整条完成。

## 21.20 §9 事件类型完整审计（C-54）

逐项对照 `docs/rules/06_npc.md` §9 的 19 个允许 `eventType`，确认每类均有 `src/simulation/liubiao196.ts` 写入路径及 `tests/liubiao196.test.ts` 具名断言：

| `eventType` | 实现 / 具名验证 |
|---|---|
| `appointment` | `appointing a governor does not move the person and replaces the same-city office atomically`; `C-07 appointment changes only the office plus its permitted log and memory records` |
| `visit` | `C-21/C-22/C-23/C-24 visit uses shared eligibility, directional relations, generated parameters, and no resource or time cost`; `C-44 visit, recruitment, and gift memories preserve event fields, date, source, and importance` |
| `gift` | `C-07 gift and treaty-break memories are written only after success and notify only the participating rulers`; `C-44 visit, recruitment, and gift memories preserve event fields, date, source, and importance` |
| `recruitment` | `C-27/C-28/C-29/C-30/C-31/C-32/C-33 recruit distinguishes rejection, success, and zero-favor failure with independent cooldown`; `C-43 rejected personal-action submissions create no visit, recruitment, or gift memories` |
| `aid`, `treaty` | `C-08 battle memory batches attack, capture, occupation in sequence order and accepted aid is labeled aid` |
| `proposal` | `21.07 TC-1 六类提议各自成功发起：31日/字段/通知/日志/记忆/零副作用` |
| `break-treaty` | `C-07 gift and treaty-break memories are written only after success and notify only the participating rulers` |
| `attack`, `capture`, `occupation` | `C-08 battle memory batches attack, capture, occupation in sequence order and accepted aid is labeled aid` |
| `release` | `索赎 TC-1 成功资金流、释放字段与其余状态逐项不变`; `届满索赎 TC-9 gold≥700：原势力 −700、俘获方 +700、放人、release 记忆` |
| `execution` | `处斩 TC-1 成功：死亡字段、好感 −10 逐对象、一条处斩 log 与一条 execution 记忆`; `处斩 TC-15 log/记忆边界：恰一条处斩 log 与恰一条 execution 事实、不新增事件类型/kind` |
| `succession`, `death` | `a severe ruler death installs the designated adult heir and blocks time until player succession` |
| `marriage` | `formal marriage enforces eligibility and favor threshold without partial changes`; `concubinage requires an eligible target, records one relation, and preserves the marriage` |
| `adoption` | `adoption updates lineage metadata, initializes both relationships, and records memory` |
| `birth` | `monthly births draw eligible mothers in ID order and create deterministic children and relationships` |
| `education` | `C-09 education-setting writes one memory while annual education growth writes none` |

该审计覆盖规则 §9 允许的全部 19 种事件类型；C-54 已核实每类均有实现与具名测试映射，且 C-43–C-48 的个人行动记忆观察者可见性、字段、顺序、裁剪优先级、关系/RNG 中立性及存档校验现均已由 Verifier 独立核实。因此 `21.20` / `R-NPC-004` 按 C-53 更新为已完成。该结论只表示 §9 记忆范围闭合，不替代其他规则整体核验。本文更早的 `21.05`/`21.06` 历史记录若称 `21.20` 记忆待办，均为 C-54 前快照；`21.05`/`21.06` 当前按 §3 表为「已完成（后续任务覆盖）」，其规则覆盖状态仍按 `docs/implementation/02_rule_map.md` §1 追踪。

## 5. 固定玩家势力基线：身份待办范围校正

依据 `spec/gameplay-rebaseline.product.md` R5 §4 FR-01、FR-02、FR-06 与已批准的 `spec/gameplay-rebaseline-baseline.md` C-01–C-02，以下标记只调整旧玩家人物身份的活动计划，不移除 NPC 人物模拟，也不改变 `rules/`：

| 子任务 | 退役的仅玩家人物范围 | 保留的活动范围 |
|---|---|---|
| `21.13` | 玩家作为具体人物的权限锚点或身份切换工作 | NPC 人物身份推导、资格规则及固定 `playerFactionId` 的势力治理权限保持 |
| `21.14` | 玩家人物自身移动、拜访、个人登用、人物赠礼、仕官与下野的玩家行动入口及其专属冷却/反馈工作 | NPC 人物关系、记忆与世界行动保持；势力级外交和治理行为不因此删除 |
| `21.15` | 玩家人物起兵或自立、藉此转换玩家控制身份的分支 | NPC 起兵、自立及其人物/势力世界模拟仍保留为独立范围；不得将玩家个人分支的退役解释成 NPC 机制移除 |
| `21.16` | 以玩家人物身份或“玩家无所属势力”为前提的暂停、事件目标分支 | 固定玩家势力关联与一般随机事件规则保留；NPC 事件模拟不受影响 |
| `21.17` | 若有仅供玩家人物接替/选择身份的专属分支，该分支不再作为玩家功能待办 | NPC 家庭、被俘资格、死亡、继承与接替规则继续保留并按各自缺口核验 |
| `21.18` | 玩家个人野望或以玩家人物身份转型为目标的分支 | NPC 武将/浪人野望、被俘暂停及相关世界模拟继续保留；多剧本范围仍按 `21.12` 暂缓 |

上表退役的是待办的玩家人物专属部分，不表示对应行内其余工作已完成；混合范围仍按原子任务状态保留。`docs/rules/10_identity.md` §5–§6 对旧玩家人物命令的拒绝规则、NPC 的人物/家庭/继承/野望规则及 `docs/content/` 中 NPC 数据均不因本次计划校正而删除。修订此登记未改变规则实现覆盖状态，因此 `implementation/02_rule_map.md` 的 rule-map 状态无需调整。按 `docs/README.md` §6，本次 baseline 变更不新增或修改游戏规则、内容实体、命令或状态字段；但已同步 `docs/design/02_ui.md` 的终局目标/进度界面目标形态（胜利与失败两类终局、常驻可见的胜利目标与进度），属于对外说明/界面目标层同步，原“没有界面结构变化”的 N/A 理由据此修正。规则验收用例、`content/`、`design/04_actions.md`、`design/05_flows.md`、`implementation/01_architecture.md`、`implementation/02_rule_map.md` 和 `implementation/03_data_contract.md` 无需同步，理由均为本切片未改变其所承载的行为或实现追踪。
