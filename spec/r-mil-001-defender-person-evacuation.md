# R-MIL-001 C-07 守方人物占领结算处置

- **Status:** Approved
- **Source request:** 修订 `R-MIL-001 C-07` Draft 规格与 checklist：按 `docs/rules/04_military.md` §5.2 裁定原守方人物的占领结算去向，并补齐 `R-MIL-001-TIE-ARRIVAL-01` 回归断言；只编辑本规格与 checklist，状态保持 Draft。
- **Authority:** `docs/rules/04_military.md` §5.2、§5.3、§7；`docs/implementation/03_data_contract.md` §§2.3、2.10；现有回归基线 `spec/r-mil-001-exact-tie-arrival-regression.md` 与其 checklist。

## Scope

仅处理战斗占领结算中的原守方人物驻地/所属状态，以及 `R-MIL-001-TIE-ARRIVAL-01` 的具名回归断言。验收矩阵覆盖：有原势力控制城时目标城离开、唯一权威撤离目标；无控制城时转为浪人并留在原城；目标城排除、边界与拒绝状态不变；既有存档往返/迁移契约和实现文档同步。实现必须复用现有 `Person.cityId`、`factionId`、`office`、`captive` 数据契约和状态不变量；不得修改原已批准规格、`docs/rules/`、UI 入口或新增存档字段。

## Out of scope

事件归属变化、战斗公式/伤亡、俘虏处置实现、路线规则修改、UI/E2E 新入口、存档版本/迁移、其他 R-MIL-001 覆盖，以及任何非本次 C-07 所需的清理。

## Key decisions

- 正常的 exact-tie 场景沿用真实 `applyLiubiao196Command` → `advance-day` 到达链；有原势力控制城时，断言原守方人物离开目标城并到达 §5.2 选定的唯一撤离城市。
- 按 §5.2 权威分支：有原势力控制城时必须撤离到规则选定城市；无控制城时转为浪人并留在原城。该行为是占领结算中的撤离，不另造战斗转移。
- 本规格不改变 §5.3 守军合计为 0 时的被俘分支；该分支必须保持与现有数据契约兼容。
- 本任务无 UI 变更、无新增命令、无新增序列化字段，因此无 UI 反馈或存档迁移同步项；实现层追踪和现有 `21.21` 审计记录须在实现后同步。

## Conflict

按项目文档权威顺序，本 Draft 采用 `docs/rules/04_military.md` §5.2 的权威分支：有原势力控制城时必须撤离到规则选定城市；无控制城时转为浪人并留在原城。旧回归规格/旧 C-07 的“不得去任何其他城市”过宽断言不再适用，不能据此改写规则；§5.3 守军合计为 0 的被俘分支仍按规则保留。

## Acceptance matrix

| Checklist item | Acceptance result |
|---|---|
| C-01 | 真实 exact-tie 占领结算中，有原势力控制城的原守方存活人物离开被占领目标城。 |
| C-02 | 同一有控制城场景中，每名原守方人物均到达 §5.2 按最短道路天数、并列按城市 ID 字典序选出的唯一撤离城市，并保持原势力。 |
| C-03 | 原势力无控制城时，原守方人物转为浪人、解除官职、留在被占领原城，且忠诚与好感不变。 |
| C-04 | 回归断言排除被占领目标城，并验证有控制城分支的唯一合法撤离城市；不要求排除所有其他城市。 |
| C-05–C-08 | 保留人物字段边界、太守清理、§5.3 零守军分支及非法命令状态不变，且不扩展到未相关行为。 |
| C-09–C-10 | 保留既有字段的存档往返/迁移不变量与实现文档同步要求，不新增字段或规则文件。 |

## Required document sync

实现并核验后，按 `docs/README.md` §6 同步 `docs/implementation/02_rule_map.md` 的 R-MIL-001/R-MIL-004 追踪、`docs/implementation/03_data_contract.md` 的实现差异记录（仅在实际差异变化时），以及 `docs/tasks/21_remaining_gaps.md` §7 的既有 R-MIL-001 审计记录；不得创建新的规则文件或修改 `docs/rules/04_military.md`。
