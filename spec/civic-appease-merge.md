# 安民合并（安抚民心 + 开仓赈济）任务规格

- **Status:** Approved
- **Source request:** 用户先提出「内政里面有些功能是重复的」；在 Orchestrator 解释规则约束并给出选项后，用户明确决定「走规则变更、把安抚和赈济合并掉」。这是用户明确要求的玩法规则变更，按 `.github/authorization-scope.md` §3 授权 Developer 修改批准的规格所列规则条款。
- **任务性质:** Designer 本轮只产出本规格与完成清单；规则权威仍为 `docs/rules/`，本规格不自行裁定新数值。
- **追踪:** `R-ECO-007`、`R-NPC-001`（局部）、`UI-CITY-003`、`A-ECO-005`、`F-ECO-003`；不据此标记整条规则或 `21.21` 完成。

## Scope

- **规则改写:** `docs/rules/03_economy.md` §9 将「安抚民心」与「开仓赈济」两个顶层动作合并为「安民」；命令类型保留 `pacify-city` 并新增必填参数 `method: 'gold' | 'food'`，移除 `relieve-city`。gold 路径成本 80 金、民生修正 `min(30, welfare+8)`；food 路径成本 250 粮、民生修正 `min(30, welfare+12)`；数值沿用现状、不重新裁定。
- **共用冷却:** 两条路径共用同一个 30 日冷却，存档只保留 `civicWorks.lastPacifyDate`，`lastRelieveDate` 从 v29 起移除；§10 用例 17/18 改写为安民的两条路径。临时征税、`welfare` 上下限 `-40..30` 与 §9 其余条款不变。
- **NPC 同步:** `docs/rules/06_npc.md` §2.1 / §7 用例 13 改为引用合并后的安民动作：NPC 每月仍只做一次，且 MUST 选择 gold 路径，MUST NOT 选择 food 路径、MUST NOT 征税；触发条件（治安<70 且民生<30、训练优先）与城市处理顺序不变。
- **存档迁移:** `version` 28→29，读档接受范围 4–29；`saveVersion < 29` 的每座城市取旧 `lastPacifyDate` 与 `lastRelieveDate` 中较晚者写入新 `lastPacifyDate` 并删除 `lastRelieveDate`；迁移链 MUST 逐级串联、不得跳步；迁移后重跑完整校验且失败保持当前状态不变；v29 原生存档含 `lastRelieveDate` 或冷却字段非法时整档拒绝。
- **实现与验证:** 命令联合类型与 reducer 合并、非法 `method` 原子拒绝、UI 三处入口（常驻指令栏 / 城市详情快捷 / 城市右键菜单）同步为单一「安民」且表单内选 gold/food、既有具名测试与 E2E 入口改写、按 `.github/copilot-instructions.md` §验证执行门禁、按 `docs/README.md` §6 同步联动文档。

## Out of scope

- 不改 `welfare` 上下限、不改临时征税（收益公式、60 日冷却、下限拒绝均保持原状）、不重裁任何数值。
- 不动 `21.12` / `21.18`；不做 `docs/tasks/18_document_numeric_sources.md` 的全量数值迁移或文档读取/生成入口（仅同步与本次命名冲突的文字）。
- 不宣称 `R-ECO-007` 或 `R-NPC-001` 整条完成，不宣称 `21.21` 完成。
- 不改 `docs/content/**`，不改安民与 NPC 之外的其他规则条款，不改变日期/RNG、暂停、通知、战报结构，不引入框架或新依赖。
- Designer 本轮除本规格与 `spec/civic-appease-merge.checklist.json` 外不写任何文件，不运行测试。

## Key decisions

- 两条资源路径保留为同一动作内的 `method` 选择，命令类型沿用 `pacify-city`：减少联合类型扩散，玩家与 NPC 共用同一校验与结算路径；`relieve-city` 不再存在。
- 取较晚冷却的理由：旧档无法反推两条路径中哪条更近，取两者较晚者可使合并后重新可执行的日期不早于任一旧动作的可执行日，避免合并导致静默放宽、额外获得一次行动机会；此为保守口径，须按非零行为变化声明。
- NPC 强制 gold 路径：保持既有 NPC 只以 80 金做一次条件安抚的行为边界，不因合并扩大 NPC 可用路径；food 路径与临时征税仍仅玩家可用。
- 数值原样沿用：80 金/+8、250 粮/+12、上限 30、临时征税与 60 日均不重裁；`liubiao196CivicParams` 差异延续不消除。

## Conflicts

- 用例位置：需求文字称「§9 的用例 17/18」，但 `docs/rules/03_economy.md` §9 无用例，用例 17/18 实际在 §10 验收行为。按 §10 用例 17/18 同步，不改动需求语义。**Orchestrator 裁定：**按 §10 用例 17/18 处理，Designer 的做法正确。
- 动作 ID 归属：合并后 `A-ECO-006`（开仓赈济）如何处置未在推定中指定；`docs/design/04_actions.md` §20/§21 与 `UI-CITY-003` 同时引用 `A-ECO-005`/`A-ECO-006`/`A-ECO-007`。需 Orchestrator 裁定是否将 `A-ECO-006` 标为 Deprecated 并让 `UI-CITY-003` 只引用 `A-ECO-005` 与 `A-ECO-007`；规格仅要求「合并为单一安民动作卡、引用一致」，不自行裁定 ID。**Orchestrator 裁定：**安民动作卡沿用 `A-ECO-005`（放在 §20）；§21 仅保留一行简明墓碑「开仓赈济 `A-ECO-006` 已合并入 `A-ECO-005`（安民 food 路径），不再作为独立动作」；`design/02_ui.md` UI-CITY-003 与 `implementation/02_rule_map.md` R-ECO-007 行的动作引用只保留 `A-ECO-005`、`A-ECO-007`；`docs/rules/06_npc.md` §107 的 `A-ECO-001`–`A-ECO-007` 候选 ID 枚举范围保持原样（命名空间范围，不是动作卡声明，不在本次变更范围），但旧 `A-ECO-006` 不得再被推荐或派发。
- 流程文档命中位置：用户列为必读的 `docs/design/05_flows.md` §7 是野望判定流程，无民生内容；真正的民生循环在 §15，其「两者冷却各自独立，可同日先后执行」与合并后共用冷却直接冲突。按 §4（NPC 训练/民生 pass）与 §15 同步，§7 不改。**Orchestrator 裁定：**按 §4 + §15 同步，§7 野望流程不改。
- 历史口径与现行口径并存：`docs/implementation/01_architecture.md`、`02_rule_map.md`、`03_data_contract.md` 与 `docs/tasks/21_remaining_gaps.md` §21.02 含大量标注「历史口径保留不改」的 v28 / 读档 4–28 / 三项民生行动记录。同步时须区分现行行与历史行，避免误改历史或漏改现行。**Orchestrator 裁定：**区分处理：明确标注历史口径的行保留不改，只改现行口径行。
- 迁移语义张力：`docs/implementation/03_data_contract.md` §5 写「迁移器不得修改行为语义」，而取较晚冷却会改变旧档中安抚冷却的重新可用日，属非零行为变化；按用户明确要求与既有 19→20「非零行为变化声明」先例显式声明，不视为阻断。**Orchestrator 裁定：**按用户明确要求与 19→20「非零行为变化声明」先例显式声明「取较晚冷却会改变旧档安民重新可用日」，不视为阻断。
- 差异延续边界：`docs/tasks/18_document_numeric_sources.md` §2.4.18 的「无文档读取/生成入口」差异须保留；本任务只同步命名，MUST NOT 借机宣称数值来源已核验或全量迁移完成。
- v29 原生档兼容策略未另行指定：按推定「含 `lastRelieveDate` 即整档拒绝」执行，不做静默忽略或兼容读取。**Orchestrator 裁定：**含 `lastRelieveDate` 即整档拒绝，不做兼容读取。
