# R-TIME-005 暂停与恢复行为缺口闭合

- **Status:** Approved
- **Source request:** 用户原话「采用orchestrator框架继续推进」。Orchestrator 据此识别的最高价值缺口是 `docs/rules/01_time.md` §7 的暂停/恢复行为，即 `docs/tasks/21_remaining_gaps.md` §21.21「§7 / `R-TIME-005` 暂停观察交接（文档记录；独立任务待批准）」登记的待独立批准项。
- **权威依据：** `docs/rules/01_time.md` §7.1、§7.2、§7.3、§9；形态见 `docs/design/02_ui.md` §5.1、§5.4、§5.7；追踪见 `docs/implementation/02_rule_map.md` §1 `R-TIME-005` 行与 §2 差异登记。规格只描述任务范围，不重新定义规则。
- **用途 / 读者：** 任务级实施与验收要求，供 Developer、Verifier、Orchestrator 使用；本文件与同名 checklist 均保持 `Draft`，须经 Orchestrator 显式批准后才改为 `Approved`。

## Scope

仅闭合规则已明文规定、但当前实现未满足的暂停/恢复行为：

1. 手动暂停保持：速度按钮 `1×`/`3×` 与键盘 `1`/`3` 不得清除手动暂停；空格按 `docs/design/02_ui.md` §5.1 切换手动暂停且不误触聚焦按钮。
2. 恢复原速度：玩家此前没有手动暂停时，处理完全部暂停通知并关闭全部对话框后按原速度恢复；玩家此前手动暂停时保持暂停。
3. 通知分流：`pause:false` 的通知（包括与玩家相关的）不进入阻断弹窗且不阻断时间推进，进入“天下动态”；`pause:true` 且玩家相关的通知仍阻断弹窗与时间。模拟侧 `advanceDay` 与 `rollMonthlyRandomEvent` 的提前返回、UI 侧弹窗门禁与“天下动态”筛选均须按此分流。
4. 增加独立的“阻断性通知”判据，不改变 `isLiubiao196PlayerNotification` 既有语义。
5. 读档不改变手动暂停状态。
6. 加强既有 E2E 具名测试的弱时序断言，并同步规则映射与任务交接记录。

## Out of scope

不扩大到 `21.12` 多剧本、`21.18` 野望或其它未完成子任务；不改玩法数值、不改速度档位集合、不重裁天下动态显示期限；不宣称 `R-TIME-005` 整条完成；不修改规则文档、代码、测试或其它既有文档（本轮 Designer 只新建本规格与同名 checklist）。

## Key decisions

- 以 `notification.pause` 与“与玩家相关”两个条件的合取作为阻断判据；`isLiubiao196PlayerNotification` 继续只回答“与玩家相关”，保留 `tests/liubiao196.test.ts:1977` 对 `pause:false` 仍返回 `true` 的既有断言，不改写其语义。
- 手动暂停与“因通知/对话框而暂停”视为不同原因；速度选择只记录档位，不自动解除手动暂停。这是落实 `docs/rules/01_time.md` §7.3 的最小实现口径，不新增规则。
- 时间常数沿用 `docs/rules/01_time.md` §7.1/§9.11 已标注的 12 秒推断（现行实现值），本任务不重裁、不改推断标注。
- 清单项按 `logic` / `save` / `ui` / `doc` 分层，逐项给出文档出处与可判定结果；依赖顺序用 `dependsOn` 表达。
- 验证遵循 `.github/copilot-instructions.md`「少而准」：同一行为不在多层重复测试，只运行定向测试与必要门禁，未运行的不得声称通过。

## Conflicts

- `docs/tasks/21_remaining_gaps.md` §21.21 交接段把手动暂停后切换速度仍推进、`pause:false` 通知进入阻断弹窗记为“未验证、可能与 §7 冲突”；本任务据 `docs/rules/01_time.md` §7.1/§7.3 判定为规则-实现差异而非规则冲突，按证据修正实现与断言，不改规则正文。
- `docs/tasks/21_remaining_gaps.md` §21.22 记载 `e2e/phase0.spec.ts` 的“3× 225+20ms、手动暂停保持断言”通过；该时序在手动暂停被清除时仍可满足，与 §7.3 的“保持暂停”不构成规则冲突，但属断言不足，须加强，不删减其它断言。
- 开放问题：`R-TIME-005` 其余已登记差异（历史事件人物级锚点 O-2、多剧本 `21.12`、野望 `21.18`、天下动态数值来源 `tasks/18`）不在本任务范围，保持各自状态；本规格不裁定。
