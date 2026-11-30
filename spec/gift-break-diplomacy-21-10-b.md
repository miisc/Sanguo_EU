# 21.10 切片 B：赠礼、断交、冷却复用与外交 typed 参数生成

**状态** Approved（2026-11-29，Orchestrator 批准） ｜ **上游** `spec/diplomacy-remaining-gaps-21-07-to-21-10.md` §3/§4/§5、`spec/submission-aid-diplomacy-21-08-10.md` D2/D3/U3 ｜ **权威规则** `docs/rules/05_diplomacy.md` §§1–4、§7–§11、§12 用例 10–12/18–19 ｜ **下游** `21.10` 整条闭合登记、`docs/tasks/18` 外交垂直差异

本规格只闭合切片 B：赠礼（§8）、断交（§11）、二者 30 日冷却的持久化消费，以及大规格 §4 的**仅外交** typed 参数读取/生成切片。切片 A（劝降并入、借兵、二者冷却，v27）已完成；本切片**不重开**切片 A 判定，**不宣称**整条 `21.10` / `21.08` / `21.07` / `docs/tasks/18` 完成。

## 1. 权威事实与冲突裁定

1. 赠礼 200 金、好感 +10（上限 100）、接受方 30 日内不得把发起方城市选为 NPC 出征目标、同一对势力 30 日至多一次，均出自 `05_diplomacy.md:75`–`:78`；断交的对象、全部条约解除、好感 −30、名望 −10、30 日内被解除类型不得再发起，出自 `:111`–`:118`。
2. 冷却形状沿用 v27 `diplomacyCooldowns`（`{ factionAId, factionBId, action, treatyKinds, lastUsedDate }[]`，字典序归一化、截止日 = `lastUsedDate + 30`），`gift` / `break-treaty` 值域已由切片 A 预留。**零 schema / version / 迁移 / 加载校验结构变化**，不升 v28。
3. **D1（赠礼保护方向）**：MVP 的赠礼只能由玩家势力 `liu-biao` 君主发起，保护对象是接受方 NPC 对 `liu-biao` 城市的出征；方向由玩家固定身份隐式派生，不新增方向字段。冷却记录仍按字典序势力对存储，判据为“记录未过期 ∧ 攻击方 ≠ `liu-biao` ∧ 目标城属于 `liu-biao`”。
4. **D2（断交冷却与提议拦截）**：`break-treaty` 记录的 `treatyKinds` 写入本次实际被解除的永久条约类型（按 `peace`/`alliance`/`marriage` 排序，去重）。`propose-diplomacy` 与只读预览对 `peace`/`alliance`/`marriage` 三类提议，除检查同名动作冷却外，MUST 同时检查该势力对 `break-treaty` 记录的 `treatyKinds` 是否含该类型；两种判据共用同一 helper，避免提交与 UI 漂移。赠礼/劝降/借兵/停战提议不受断交条约类型冷却影响。
5. **D3（生成器唯一来源）**：大规格 §4 要求机器可读参数必须在权威 `rules/` 文件中为同一事实的唯一来源。本切片在 `docs/rules/05_diplomacy.md` **末尾追加**带 marker 的参数表（只把现有正文数值整理为机器可读行，MUST NOT 改正文、数值、验收语义或增补新规则）。新脚本 `scripts/generate-diplomacy-params.ts` 解析该表并生成 `src/simulation/generated/diplomacyParams.ts`；`package.json` 的四个 `pre*` 钩子接入该生成器，与既有国内发展参数生成器并列。
6. **D4（参数覆盖范围）**：生成表覆盖大规格 §4 列举的全部外交参数（提议期限/回应时点、好感与名望上下限、赠礼/劝降/借兵/断交效果与冷却、停战期限、劝降城数与守军比例、借兵比例与上限、并入忠诚）。模拟与 UI 统一从生成模块派生；切片 A 的手写常量 `liubiao196DiplomacyParams` / `liubiao196TruceDurationDays` 在本切片改为从生成结果派生的别名，不再作为独立数字源。
7. **D5（重复/缺失/冲突显式失败）**：生成器对缺失标记、缺项、重复键、非法整数、负号越界、`待确认` 状态 MUST 抛错；不得用代码常量回退。相同规则来源 MUST 生成逐字节相同输出。
8. **D6（不扩记忆与动作语义）**：赠礼/断交只写日志、通知与冷却；不新增 `PersonMemory.eventType`、不改 `Proposal.action` 六类值域、不把即时动作计入提议数量。人物级事件记忆的完整覆盖归 `21.20`，本切片不宣称其完成。
9. **D7（既有差异不消除）**：`docs/tasks/18` 的非外交数值、手写副本、其它玩法无生成入口等差异仍保留；本切片只闭合外交垂直切片的生成义务。`05_diplomacy.md:129` 停战失效日示例笔误与 §7 公式差一天（21.09 D5 已裁定 196-03-08）不在本切片重整，参数表只收录 `truceDays: 60`，不收录示例日期。
10. **D8（原子性）**：赠礼/断交任何资格或合法条件失败 MUST 整笔原子拒绝，序列化状态深度不变（含资源、人物关系、名望、条约、停战、冷却、日志、通知、RNG、日期）。成功才写各自效果与恰好一条 `pause=true` 通知。

## 2. 功能需求

- **FR-1 赠礼命令**：新增 `{ type: 'gift-diplomacy'; fromFactionId; toFactionId }`。仅玩家势力君主可发起，目标为已知且不同的现存势力；金 ≥ `giftCostGold` 且 `gift` 冷却可用。成功后发起方金 −200、接受方君主对发起方君主好感 +10 clamp `[favorMin, favorMax]`、写 `gift` 冷却（30 日）、追加一条 `diplomacy` 通知（pause=true）与一条日志；不生成提议/条约/停战，不改城市、守军、人物所属。
- **FR-2 赠礼保护期**：抽出单一只读判据 `hasActiveGiftProtection(state, attackerFactionId, targetFactionId)`，按 D1 消费 `gift` 冷却与 `giftProtectionDays`。在 NPC 选敌的四处入口（NPC 出征规划、曹操→刘表事件出征、敌方邻邦计数、NPC 征募后选敌）追加该判据；玩家主动出征不受保护期限制。
- **FR-3 断交命令**：新增 `{ type: 'break-treaty'; fromFactionId; toFactionId }`。仅玩家势力君主可发起；目标与本方至少存在一条 `peace`/`alliance`/`marriage` 永久条约。成功后删除该对势力全部永久条约（保留停战）、接受方君主对本方君主好感 −30 clamp 下限 0、本方君主名望 −10 clamp 下限 0、写 `break-treaty` 冷却（`treatyKinds` = 实际解除类型），追加一条 `diplomacy` 通知（pause=true）与一条日志。不生成停战、不改城市/守军/人物所属/在途出征；次日出征能力不受本命令限制。
- **FR-4 冷却共用**：`getLiubiao196DiplomacyCooldownRemaining` / `getLiubiao196DiplomacyCooldownDeadline` 继续作为赠礼、断交、劝降、借兵与三类永久提议的唯一剩余天数来源；`upsertDiplomacyCooldown` 支持 `treatyKinds` 参数（默认 `[]`），写后仍按势力对 + 动作排序。
- **FR-5 只读预览与 UI**：新增即时动作预览 helper（赠礼：君主资格、目标有效、金充足、冷却；断交：君主资格、存在可解除条约、冷却），UI 在既有“外交”弹窗中并列显示“赠礼”/“断交”按钮与中文禁用原因，与六类提议入口共用同一目标选择；提交成功反馈走既有通知流。外交文书中冷却列表继续显示 `gift` / `break-treaty` 剩余天数与断交涉及类型。
- **FR-6 参数生成**：按 D3/D4/D5 建表、生成与钩子；生成模块为只读产物，禁止手改；测试覆盖解析确定性、缺失/重复/非法/`待确认` 失败、改动规则来源后输出同步。模拟与 UI 不含这些外交数值的手写副本。
- **FR-7 校验**：v27 整档校验对 `gift` / `break-treaty` 记录强制 `treatyKinds` 为合法、去重；`gift` 恒空；`break-treaty` 至少一类且全部属于 `peace`/`alliance`/`marriage`。既有对 `submission`/`aid` 的约束不变。

## 3. 验收标准（AC）

| AC | 可观察判据 |
|---|---|
| AC-1 | 足额赠礼：金 −200、目标君主好感 +10（上限 100）、恰好一条 pause 通知、一条日志、v27 往返一致；不生成提议/条约/停战，不改城与守军 |
| AC-2 | 199 金赠礼原子拒绝；好感、资源、冷却、通知、日志、RNG、日期深度不变（§12 用例 11） |
| AC-3 | 赠礼后同一对势力 30 日内重复赠礼在提交与只读预览均拒绝；第 31 日恢复（§8:78） |
| AC-4 | 赠礼保护期内 NPC 四处选敌入口均不把玩家城市选为目标；第 31 日恢复；玩家主动出征不受影响（§12 用例 12） |
| AC-5 | 断交对象同时有两类/三类永久条约时全部解除，停战保留；好感 −30（下限 0）、名望 −10（下限 0）、恰好一条 pause 通知与一条日志（§12 用例 18） |
| AC-6 | 无永久条约对象断交原子拒绝；30 日内对被解除类型提议在提交与预览均拒绝，未解除类型与赠礼/借兵/劝降/停战不受断交冷却影响（§12 用例 19） |
| AC-7 | 断交冷却 `treatyKinds` 持久化、读档不重置、剩余天数边界与 30 日截止日一致；非法/重复/空 `treatyKinds` 整档拒绝 |
| AC-8 | v27 存档含 `gift` / `break-treaty` 冷却可整档校验与 serialize/deserialize 往返；version 仍为 27，零 schema/version/迁移变化 |
| AC-9 | 生成模块逐字节可重复；规则表缺项/重复/非法/待确认均显式失败；模拟与 UI 从生成模块读取数值，手改生成模块在门禁中可被发现 |
| AC-10 | typecheck/test/build Exit 0；单测与 UI 测试具名覆盖 FR-1–FR-7；E2E 若运行须记录真实退出码与瞬态归因，不宣称未执行的套件全绿 |
| AC-11 | 文档联动限于批准范围；`21.10` 整条、`21.07`、`21.08`、`docs/tasks/18` 全量、`21.20` 均不得标完成 |

## 4. 非目标（O）

- O1：`21.07` `:15` 同类未到期协议去重、`:93`/`:105` 重复发起限制的完整整条闭合；本切片只消费断交导致的永久提议冷却。
- O2：`docs/tasks/18` 非外交数值迁移、其它玩法生成器、手写副本全量清理。
- O3：`21.20` 人物事件记忆完整覆盖；本切片不新增 `PersonMemory.eventType`。
- O4：身份链 `21.13`/`21.17`/`21.18`/`21.20`，浪人/多剧本及 NPC 主动外交。
- O5：`05_diplomacy.md:129` 日期示例笔误与 `R-DIP-003` 永久条约差异的历史登记修正。

## 5. 测试门禁与证据

- 具名单测：`tests/liubiao196.test.ts`（AC-1–AC-4、AC-6–AC-8）、`tests/liubiao196-ui.test.tsx`（AC-5、AC-6 的 UI 预览）、新生成器测试文件（AC-9，须加入 `tests/run-tests.ts`）、必要 E2E。
- 门禁：`npm run typecheck` / `npm test` / `npm run build` / `npm run test:e2e`（记录真实 Exit），全部归档 stdout/stderr/exit 与指纹；pre* 钩子生成两个模块，二者哈希分别恒定。
- 独立 Simulator 从本 AC 推导具名探针，不得把开发者测试当唯一证据；Reviewer 独立复核 AC/越界/完成宣称。

## 6. 授权与完成边界

- 允许改动：`docs/rules/05_diplomacy.md`（仅追加机器参数表）、新 `spec/gift-break-diplomacy-21-10-b.md`、`scripts/generate-diplomacy-params.ts`、新 `src/simulation/generated/diplomacyParams.ts`、`package.json`、`src/simulation/liubiao196.ts`、`src/Liubiao196.tsx`（必要时 `src/styles.css`）、`tests/*`、`e2e/mvp.spec.ts`、`docs/implementation/{01_architecture,02_rule_map,03_data_contract}.md`、`docs/design/{02_ui,04_actions,05_flows}.md`、`docs/tasks/{18_document_numeric_sources,21_remaining_gaps}.md`、`README.md`、证据目录。
- 本规格覆盖 FR-1–FR-7、AC-1–AC-11、D1–D8、O1–O5。切片 B 收口后登记“21.10 切片 A+B 完成”，**MUST NOT** 宣称整条 `21.10` / `21.08` / `21.07` / `docs/tasks/18` / `21.20` 或任何 rule-map 状态完成。
