# 21.05/21.06 被俘资格联动验证型收口

- **Status:** Approved
- **Source request:** 用户原话「继续把 21.05/21.06 俘虏资格联动收口做完」。Orchestrator 就"收口范围"给出三选项，用户明确选择「严格收口21.05/21.06」：用新 Orchestrator 框架把五个 MUST NOT + 野望暂停逐项独立验证、补该维度内真实遗漏、更新登记，不碰 21.13/21.17/21.20 编号。
- **权威依据：** `docs/rules/04_military.md` §5.3:137（五个 MUST NOT）、`docs/rules/09_ambition.md` §5:57（被俘暂停与次日恢复）、`docs/rules/10_identity.md` §3:48–50（权限不足命令失败且状态不变）。历史基线为已批准规格 `spec/captive-command-guard-21-05-06.md`（2026-11-28，只闭合命令守卫 + 野望暂停两维度，仅模拟侧具名测试 TC-1–TC-7）。
- **用途 / 读者：** 任务级验证与登记要求，供 Developer、Verifier、Orchestrator 使用；本文件与同名 checklist 均保持 `Draft`，须经 Orchestrator 显式批准后才改为 `Approved`。规格只描述验证范围，不重新定义规则、不写精确玩法数值。

## Scope

本次是**验证型收口**，不是大规模新实现：以新框架的原子完成清单加独立 Verifier 逐项复核，把已落地的五个 MUST NOT 与野望暂停在"被俘期间全面资格联动"维度正式闭合。允许补该维度内被 Verifier / Designer 发现的真实遗漏并更新登记，但不得越界。清单逐项覆盖：

1. 五个 MUST NOT 各至少一条 logic 项：执行任一玩家面向命令被拒且深度不变、被 `appoint` 任命被拒且保留原因码、顾问建议候选中不出现被俘者且其余建议不受影响、继承人与玩家接替候选中不出现被俘者且继承照常完成、被俘野望持有者当日不判定/不发奖/不写历史/不生成新目标。
2. 例外边界：advance-day、acknowledge-notification、pay-ransom、三类俘虏处置目标豁免且玩家执行者被俘时拒绝、NPC/系统内部调用不继承玩家被俘态。
3. 野望恢复边界：当日内部释放仍跳过、advance-day 前命令释放则当日正常判定、死亡终止照常。
4. 原子性与确定性：拒绝路径深度不变、相同输入确定性一致、现行存档往返通过。
5. 文档登记与收尾门禁。

## Out of scope

- 不碰 `21.13` 全身份权限表、`21.14` 个人动作、`21.17` 家庭/生育/婚姻被俘资格、`21.18` 野望多剧本、`21.20` 俘虏事件记忆、`21.12` 多剧本编号。
- 特别：`settleLiubiao196MonthlyBirths`（`src/simulation/liubiao196.ts:2717`、`:2731-2735`）的 mother/partner 未过滤 `captive`，属 `docs/rules/08_character.md` §5 / `21.17`；本次不修，只在登记中标注为已识别的越界缺口，不写进清单待办。
- 不改规则正文、不改玩法数值、不新增 state 字段/version/迁移/通知 kind/eventType、不弱化既有断言。
- 不标整条 `21.05`/`21.06` 或 `R-MIL-004`/`R-MIL-006`/`R-AMB-002` 完成。
- 旧规格 `spec/captive-command-guard-21-05-06.md` 保持历史记录不改；本次是新框架收口清单。
- Designer 本轮只新建本文件与同名 checklist；不修改 `docs/`、`src/`、`tests/`、`e2e/` 或既有 spec，不实现代码/测试、不运行门禁。

## Key decisions

- **验证型收口定位：** 以清单 + 独立 Verifier 逐项复核把既有实现正式闭合，不重做架构改造；仅在发现该维度内真实遗漏时最小补齐，且须由 Orchestrator 确认属于本范围。
- **五个 MUST NOT 逐项原子化：** 每条 MUST NOT 至少一条可判定 logic 项，`given`/`when`/`then` 明确，拒绝路径必须断言状态深度不变；不把多条 MUST NOT 合并成一条模糊断言。
- **例外边界沿用旧规格 U1–U6 不重裁：** `advance-day`/`acknowledge-notification` 不受人物守卫、`pay-ransom` 是唯一例外、三类处置目标豁免而玩家执行者由专用守卫显式检查、已有专用守卫保留原因码、NPC 内部经 `applyLiubiao196CommandInternal(..., { playerGuard: false })` 不继承玩家被俘态。本轮只验证既有契约，不改其语义。
- **UI 统一禁用提示与本轮无关：** UI 层对全部命令的统一被俘禁用提示归属 `21.13` / `tasks/20`，本轮只在模拟侧（logic/save）与文档（doc）验证，无 ui 层清单项、不新增 UI/E2E 测试。
- **越界缺口仅登记不修：** 生育 captive 缺口（`21.17`）只在文档登记中标注归属，不作为本清单待办，不暗示已闭合或已修。

## Conflicts

- **版本口径差异（开放问题，不阻断 Draft）：** 旧规格记为存档版本 27（历史口径），当前 `Liubiao196State.version` 为 29（`src/simulation/liubiao196.ts:189`，读档 4–29，`docs/implementation/01_architecture.md` §3.1）。本轮不新增 version/migration，清单存档项按"现行版本整档校验与序列化往返"表述，不写死数字；列出此差异供 Orchestrator 知悉。
- **越界缺口非规则冲突：** `docs/rules/08_character.md` §5 的被俘生育资格属 `21.17`，与 `04_military.md` §5.3 / `09_ambition.md` §5 的五个 MUST NOT 不冲突，但实现未过滤 captive；按 Key decisions 仅登记不修。
- **与旧批准规格的关系：** 旧规格 Approved 且只做模拟侧测试，本轮用新框架清单与独立 Verifier 复核同一维度，二者并存不冲突；不改写、不作废旧规格，也不据本轮宣称整条任务完成。
- **Orchestrator 裁定（越界缺口仅登记不修）：** Verifier/Developer 另识别 take-concubine / adopt-child / set-education-focus 的执行者 captive 未检查，属 docs/rules/08_character.md §9/§10 家庭资格与 21.17；其中纳妾执行者被俘在 spec/ronin-marriage-captive-family-21-17.md U4/O-B 已裁定不纳入、须先改规则。按用户「严格收口21.05/21.06、不碰21.17」选择，三项从本清单移除，只在任务登记文档中标注归属，不作为本清单待办，亦不暗示已修或已闭合。
