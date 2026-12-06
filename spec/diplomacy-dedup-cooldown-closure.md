# 外交去重与重复发起收口：撤回同类提议写 30 日冷却

- **Status:** Approved
- **来源需求：**用户先问「21.10 外交结算 是什么，解释一下」；Orchestrator 解释后给出四个剩余方向，用户明确选择「去重/重复发起收口」。Orchestrator 据此识别的最高价值缺口是 `docs/rules/05_diplomacy.md` §1:15、§9:93、§10:105 的同类去重与重复发起限制未完全闭合。
- **归属声明：**该缺口在 `docs/tasks/21_remaining_gaps.md:36`（`21.07` 行）与 `docs/tasks/21_remaining_gaps.md:474`（`21.10` 切片 B 登记段「仍待」）均标为「已知缺口/仍待」，归属 `21.07`（`:15`/`:93`/`:105`）；用户是从 `21.10` 语境下选的收口。本规格只闭合经独立探针证实的撤回路径，MUST NOT 宣称 `21.07` 或 `21.10` 整条完成。
- **权威：**`docs/rules/05_diplomacy.md` §§1–3、§9–§10、§12 仍是行为唯一权威；本规格不创设或改写规则、不新增数值。
- **追踪：**`R-DIP-001`、`R-DIP-003`。

## Scope

- 撤回 `submission` / `aid` 待回应提议时，MUST 在既有 `diplomacyCooldowns`（v27 引入，现行版本不升版）写入该势力对、该动作的 30 日冷却，起点为**撤回当日**；与已批准 `spec/submission-aid-diplomacy-21-08-10.md` D1「结果日计起点、`date >= 截止日` 恢复、恰好 30 日恢复资格」同口径——撤回是提议终止的一种结果日（`src/simulation/liubiao196.ts:663`–`:711`）。
- 重发与只读预览 MUST 从同一权威判据 `diplomacyCooldownBlock`（`:712`–`:726`、`:4391`、`:4847`）派生；30 日内同类重发 MUST 在提交阶段原子拒绝，状态深度不变；截止日当日恢复；预览 MUST 给出既有中文禁用原因。
- 清单中的核查型条目（`docs/rules/05_diplomacy.md` §1:15 三类去重、§7:69 / 断交 `treatyKinds` 冻结、既有冷却写入）MUST 只核对既有实现与具名测试证据并确认不重写。
- 清单按 `logic` / `save` / `ui` / `doc` 分层，含既有具名测试不降级、新增具名测试与门禁（tsc、定向测试、完整套件、agent-contract）。

## Out of scope

- 不改 `docs/rules/` 正文、不改 schema/version/migration/加载校验结构、不改通知 `kind` / `eventType`、不改任何玩法数值；不弱化既有断言。
- **已覆盖、不得重复实施（verify-only）：**同类永久条约去重（`:4380`–`:4381`）、同类 pending 去重（`:4382`）、未到期停战去重（`:4384`）、断交按 `treatyKinds` 冻结提议（`:712`–`:726`）、赠礼/断交/劝降拒绝/借兵成功与拒绝的既有冷却写入（`:3248`–`:3250` 等）。Developer MUST NOT 重写这些逻辑。
- 不在本轮处理无存活接受方跳过回应后的作废路径与每日第 1 步 `expired` 写入（`:3903`–`:3907`、`docs/rules/05_diplomacy.md` §3:30、§12 用例 3）；按 Conflicts Q2 仅登记归属，不进待办。
- 不触碰其它提议类型、其它子任务整条状态、其它规格；不宣称 `21.07` / `21.10` / `R-DIP-001` / `R-DIP-003` 完成。Designer 本轮不运行测试，不写 `spec/` 以外文件。

## Key decisions（Orchestrator 初步裁定，待批准）

1. 撤回 `submission` / `aid` 提议 MUST 写入该势力对的 30 日冷却，起点为撤回当日（与切片 A D1 口径一致：结果日计起点、恰好 30 日恢复；撤回是提议终止的一种结果日）；撤回冷却写入与重发拦截/只读预览 MUST 复用同一权威派生判据，不另造计时。
2. 撤回 MUST 保持既有语义（只终止本方 pending 提议、log 恰 +1、不改条约/资源/城市/人物/守军/campaigns/情报），并按规则 §2:24/§6:59/§12 用例 7 恰产生一条与玩家相关的 `diplomacy` 类 `pause=true` 通知；冷却写入本身不另产通知；21.07 TC-6 既有断言逐条保留并加强通知断言，不得降级。
3. 借兵撤回同理写 `aid` 冷却；撤回后 30 日内重发同类提议 MUST 在提交阶段原子拒绝且状态深度不变，截止日当日恢复；只读预览同步给出中文禁用原因。
4. 不改 schema/version/migration/通知 kind/eventType（复用既有 `diplomacyCooldowns`），不改玩法数值，不改规则正文，不弱化既有断言。
5. 作废路径是否补写冷却为开放问题（见 Conflicts Q2），先不写进待办，等 Orchestrator 裁定。

## Conflicts（开放问题，交 Orchestrator 裁定）

- **Q1 撤回 pause 通知口径（阻断性，需先裁定）。**权威规则 `docs/rules/05_diplomacy.md:24`、`:59`、§12 用例 7（`:128`）要求玩家撤回产生一条与玩家相关的暂停通知；需求将出处写作「§2:28、§12 用例 7」（`:28` 实为 §3 起始行）。但 `src/simulation/liubiao196.ts:4405`–`:4410` 的现行撤回只改 `proposal.status` 并追加一条 log，**不写通知**；`tests/liubiao196.test.ts:9603` 的 `21.07 TC-6` 只断言 status/log/treaties，未断言通知。Key decisions 第 2 条按需求原文写「既有语义含一条 pause 通知」与「不新增通知」，二者与代码事实互相矛盾。裁定建议：若以权威规则为准，则在撤回同一步补一条既有 `diplomacy` 类 `pause=true` 通知并同步加强 `21.07 TC-6` 断言（算本收口对既有缺口的修复，不得静默加通知）；若确认保留现行行为，则把「撤回缺暂停通知」登记为独立已知差异、不进本清单待办，并相应修订 Key decisions 第 2 条表述。裁定前 Developer MUST NOT 自行选择分支。**Orchestrator 裁定：**以权威规则为准，纳入本收口最小修正：在 `withdraw-diplomacy` 分支补一条既有 `diplomacy` 类 `pause=true` 通知（复用现有通知结构，不新增通知 kind / eventType），并同步加强 21.07 TC-6 断言「撤回恰产生一条 pause 通知」。这属同一分支、规则明文，归属同为 21.07，是本收口内的最小修正，必须在文档登记中如实写明；不得扩大到其它通知场景或其它提议类型。冷却写入本身 MUST NOT 另产通知。
- **Q2 作废路径是否补写冷却（非阻断、不进待办）。**`src/simulation/liubiao196.ts:3903`–`:3907` 在每日第 1 步把 `daysRemaining <= 0` 的 pending 置为 `expired`；`docs/rules/05_diplomacy.md` §3:30 与 §12 用例 3（`:124`）要求无存活接受方时跳过回应、继续倒计时至作废、不生成条约、不产生暂停通知。提议初始 31 日（§2:21），从发起日算第 31 日才作废，已超过 §9:93 / §10:105 的 30 日间隔；「被拒绝后 30 日内」也不适用于作废。**建议裁定：作废不写冷却，仅在 `docs/tasks/21_remaining_gaps.md` 与 `docs/implementation/02_rule_map.md` 登记该路径的归属与判断依据，不新增待办、不改 `expired` 语义。**若 Orchestrator 认为「每 30 日至多发起一次」要求从发起日额外锁定，须另行明确裁定，本规格不自行扩展。**Orchestrator 裁定：**作废路径不写冷却，仅在 `docs/tasks/21_remaining_gaps.md` 与 `docs/implementation/02_rule_map.md` 登记归属与判断依据，不新增待办、不改 `expired` 语义。
- **Q3 核查范围校准（非阻断）。**Orchestrator 缺口描述涵盖 `:15`/`:93`/`:105`，但只读复核显示 §1:15 三类去重与断交冻结已实现并有具名测试（见清单 C-01–C-04）；经探针证实的真实缺口仅为撤回不写冷却。本规格因此把 `:15` 相关项写成核查型（verify-only）。若 Orchestrator 要求重开这些已覆盖逻辑，清单范围变化须重新批准。**Orchestrator 裁定：**认可：§1:15 三类去重与断交冻结按 verify-only 核查，不重开已覆盖逻辑。
