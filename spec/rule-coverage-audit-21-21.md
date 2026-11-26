# 21.21 规则覆盖审计

- **状态：Approved**
- **来源需求：**用户原始要求「完成21.21」；本任务按 `docs/tasks/21_remaining_gaps.md` §3 的 21.21 行及 Planner 已提交并经 Orchestrator 批准的本轮计划执行：核对指定规则 ID 的当前运行实现和实际测试；不实现玩法；只更新 21.21 审计记录和对应规则映射条目。
- **追踪范围：**`R-SCALE-001`、`R-TIME-002`、`R-MAP-002`、`R-ECO-001`、`R-ECO-002`、`R-ECO-004`、`R-MIL-001`、`R-MIL-002`、`R-MIL-003`。`R-TIME-001` 不属于本轮九项范围；保留其现有 `spec/r-time-001.md` 与任务记录 §7 审计边界，不扩展、不重做、不改写其结论。
- **用途 / 读者 / 上下游：**任务级审计要求，供 Developer 与 Reviewer 对照执行；规则行为以上游 `docs/rules/` 为准，`docs/implementation/` 仅定位现状。下游仅为 `docs/tasks/21_remaining_gaps.md` 中 21.21 的审计结果，以及 `docs/implementation/02_rule_map.md` 中本规格九项的对应条目。

## 1. 权威依据与审计约束

1. 规则追踪 ID 与权威章节以 `docs/implementation/02_rule_map.md` §1 为索引，具体行为以如下规则章节为准：
   - `R-SCALE-001`：`docs/rules/00_scale.md` §1–§5；相关人口、经济和战斗消费者引用 `docs/rules/03_economy.md` §1–§5、`docs/rules/04_military.md` §2–§4、`docs/rules/07_events.md` §4。
   - `R-TIME-002`：`docs/rules/01_time.md` §3。
   - `R-MAP-002`：`docs/rules/02_map.md` §3–§6；路线所用场景数据见 `docs/content/01_world.md` §3。
   - `R-ECO-001`：`docs/rules/03_economy.md` §1–§2，并结合 `docs/rules/01_time.md` §4–§5 的触发时序。
   - `R-ECO-002`：`docs/rules/03_economy.md` §3，并结合 `docs/rules/01_time.md` §5。
   - `R-ECO-004`：`docs/rules/03_economy.md` §1.1、§5。
   - `R-MIL-001`：`docs/rules/04_military.md` §1–§3 与 §7。
   - `R-MIL-002`：`docs/rules/04_military.md` §4 与 §7。
   - `R-MIL-003`：`docs/rules/04_military.md` §5–§6 与 §7；友军到达另见 `docs/rules/02_map.md` §4、§6。
2. `docs/implementation/01_architecture.md` §0–§3、`docs/implementation/02_rule_map.md` §0–§2 与 `docs/implementation/03_data_contract.md` §1–§3 用于识别实际运行链、映射入口、状态表达及加载边界，不得用来覆盖规则。
3. 目标运行链为 `src/main.tsx` → `src/Liubiao196.tsx` → `src/simulation/liubiao196.ts`。历史 `src/simulation/core.ts`、`src/simulation/timeController.ts` 及其测试不证明当前游戏实现；测试名相似、代码公式阅读或旧任务摘要单独也不构成实际测试通过证据。
4. 适用设计定位为 `docs/design/01_vision.md` §1–§3、`docs/design/02_ui.md` §2–§5、`docs/design/04_actions.md` §1.1–§3、`docs/design/05_flows.md` §1、§3–§4。设计文档仅用于找到产品入口和流程，不增加游戏规则或验收义务。
5. 已存在的 `spec/r-scale-001.md` 与 `spec/r-time-001.md` 均为 Approved。R-SCALE-001 必须沿用其既有审计结论与未验证边界，不新设计或重裁规则；R-TIME-001 只保持原有边界，不纳入本轮评判。任何冲突均须报告 Orchestrator，本规格维持 Draft，不能自行改写权威内容。

## 2. 范围与允许修改

### 本任务范围

- 对九个指定 ID 分别追踪权威条款、当前活动代码路径、真实测试入口与实测结果；逐项区分**已由运行路径和实际测试证明**、**经当前运行路径复现的确认缺口**、**证据未验证 / 不足**。
- 对每条规则填写具体的测试标题 / 场景、当前代码模块与符号、真实执行结果、限制和结论；不能从 rule-map 当前状态或历史测试摘要推导通过。
- 将每个已确认缺口分别指派到独立、可执行的后续任务目的地；不把多个无关规则缺陷合并成一个修复项。
- 仅将审计结果写入 `docs/tasks/21_remaining_gaps.md` 的 21.21 行及其对应结果记录；仅更新 `docs/implementation/02_rule_map.md` §1–§2 中九项直接对应内容，使状态和备注与证据相符。

### 明确禁止

- MUST NOT 修改生产代码、测试代码、规则、内容、设计、架构、数据契约、脚本、依赖、生成器或生成文件；不得以此审计之名修复或弱化断言。
- MUST NOT 改写 `R-TIME-001` 既有审计范围、任务结果或 rule-map 行；也不得借机核验 `R-TIME-003` 及其他 ID。
- MUST NOT 改动 21.21 之外的 backlog 任务行、既有批准规格、历史记录、失败记录或任何与本任务无关的脏改动。
- MUST NOT 把 rule-map 的 `待实现` 直接解释成已确认缺陷；也 MUST NOT 将部分覆盖升级为整条规则 `已实现`。
- MUST NOT 在本规格复述规则公式、玩法数值或场景数据；下方只引用权威路径和章节。测试标题中既有的标识文字仅用于精确识别证据。
- 若审计证明生产行为与规则冲突，记录最小反例、规则出处和实际结果，并指派独立后续任务；本任务到此为止，不实现修复。

## 3. 分类与证据要求

### 3.1 结果分类

每一条验收点及每个规则 ID MUST 使用以下可区分结论：

- **已验证：**当前应用使用的生产路径已定位；一个或多个适用真实测试已实际运行并通过；证据足以支持该条验收点。只有该规则全部要求均有证据时，rule-map 才可改为 `已实现`。
- **确认缺口：**当前运行路径以可复现输入违反对应权威条款，且有实际运行结果 / 失败诊断证明。须列出违反的条款、最小复现、实际和预期差异，并分配独立后续任务目的地。
- **未验证：**缺少真实测试、测试未运行、结果不能证明该要求、只读代码推测、依赖旧原型、或只有非当前入口测试。不可将“未验证”写成已实现或已证实缺陷。

一个规则允许同时含已验证条目、确认缺口和未验证条目；总体状态只能由全部适用要求的证据决定。只要仍有任何验收要求未验证或确认缺口，rule-map 状态 MUST 保持 `待实现`，并在备注中保留部分证据和限制。审计未发现失败不等于已证明规则完整。

### 3.2 每项证据最小记录

对于每个已验证点或确认缺口，结果记录 MUST 包含：

1. 规则 ID 与权威文件 / 章节。
2. 实际当前运行模块、导出入口或可定位符号；必要时记录行号，但符号优先、行号不得替代入口说明。
3. 精确测试文件与测试标题；若覆盖来自多项测试，逐项说明各自证明的条件。
4. 本轮真实执行命令、逐场景结果（`PASS` / `FAILED` / `NOT-RUN` / `BLOCKED`）、数值退出码及原始输出工件位置。测试未执行、输出不可得或被环境阻止时必须标为 `NOT-RUN` / `BLOCKED`，不得推作通过或失败。
5. 当前状态的输入安排、命令 / UI 操作、关键状态字段检查，以及预期与实际差异；拒绝场景须比较规范状态是否保持原样，合法失败则只核对规则规定的后果。
6. 已验证范围、未验证边界、是否为确认缺口，以及独立后续任务目的地（仅确认缺口需要）。

只读生产代码可用来定位现行入口与检查调用关系，不足以单独证明通过或确认缺陷。只读测试代码可用来定位场景，不足以证明用例实际运行结果。

## 4. 可测试要求与逐规则验收

每项下列案例都是审计场景，不预先宣告代码符合。执行时以被引用规则裁决，不得在此复制公式或补入新阈值。若仓库内不存在能证明该场景的测试，记录为未验证；本任务不新增测试。

### AC-SCALE — `R-SCALE-001` 尺度、精度与边界

- **要求：**沿用 `spec/r-scale-001.md` 及 `docs/tasks/21_remaining_gaps.md` 中既有 R-SCALE 审计结果，复核对应当前代码入口和实际测试证据是否仍能定位；完整保留该规格逐项记录与既有未验证项，不在本任务重审或重裁其数值。
- **既有证据入口：**`src/simulation/liubiao196.ts` 的城市产出、治安 / 人口投影、征募、战斗结算与状态加载路径；`src/Liubiao196.tsx` 的招募预览和战报呈现。现有测试包括：
  - `tests/liubiao196.test.ts`：`R-SCALE-001 §5.1-§5.2 uses thousand-person floors and the approved agricultural monthly food addition`
  - `R-SCALE-001 monthly settlement credits city yields to its current faction, not a city or former owner`
  - `R-SCALE-001 accepts zero city and report population and rejects invalid population saves atomically`
  - `R-SCALE-001 random-event population effects clamp to zero and city fort writes stay within bounds`
  - `R-SCALE-001 zero-population recruitment commands reject atomically and troop counts remain persons`
  - `R-SCALE-001 combat percentage rates produce the rule-example casualties through battle settlement`
  - `tests/liubiao196-ui.test.tsx`：`zero-population city recruitment previews stay finite and disabled`、`R-SCALE-001 battle report displays 1,000 soldiers as 1,000 persons without thousand-person conversion`。
- **场景：**正常城市收入 / 资源归属、人口和情报加载边界、随机人口效果与城防实际写入路径、零人口命令拒绝与兵力单位；对不能由现有场景证明的比例精度 / 取整边界及其他限制继续明确标为未验证，依照既有规格，不构造不存在的工程入口。
- **判定：**精确保留历史结论及其局限；不得因本轮全套测试的整体结果覆盖、合并或删除 R-SCALE 的已验证点及未验证点。此项不重新批准或修改 `spec/r-scale-001.md`。

### AC-TIME-002 — `R-TIME-002` 速度只影响实时推进频率

- **要求：**核对当前实际 UI 定时器和界面速度控制如何触发真实 `advance-day`；验证速度变化只改变推进频率、不改变相同推进天数的模拟结果，并核对暂停 / UI 阻断时不意外推进。
- **当前入口定位：**`src/Liubiao196.tsx` 的 live `setInterval` 与时间控制按钮；模拟结果以 `src/simulation/liubiao196.ts` 的 `applyLiubiao196Command` / `advance-day` 为准。设计定位为 `docs/design/02_ui.md` 时间控制区域及 `docs/design/05_flows.md` §3。
- **候选现有测试：**`tests/liubiao196-ui.test.tsx` 的 `displays a marching army and updates its map position as days advance`；`e2e/mvp.spec.ts` 的 `runs at 1x by default, pauses only for event windows, and preserves manual time controls`。分别核对其是否真实操作当前 UI、是否只证明日期 / 地图更新、是否覆盖速度变更后频率及相同天数终态。
- **必须区分的非证据：**`src/simulation/timeController.ts` 和 `tests/timeController.test.ts` 的 `keeps simulation results deterministic across speeds` 使用未接入当前应用的 legacy `core.ts` 路径和不同速度枚举，不得证明当前 live UI 或游戏 reducer 的 `R-TIME-002`。
- **场景：**运行中的正常情形：分别通过界面可用速度控件推进相同游戏日数，确认日期及全部规范状态一致，同时实测实际墙钟间隔与频率关系；边界情形：暂停、手动暂停 / 阻断 UI 对话框期间无额外推进，恢复后只恢复实时调度而不跳日或重算状态。
- **未覆盖处理：**若现有自动测试只断言地图随日推进、未记录 live 调度频率或等天数状态一致性，按各验收点分别标未验证，不从 timer 代码静态阅读宣告通过。

### AC-MAP-002 — `R-MAP-002` 路线选定、锁定与抵达分支

- **要求：**对实际出征、调兵和相关目标选择 UI 核对地图规则所要求的合法路线、路线锁定、在途剩余时间，以及到达时目标状态分支；分别审计规则地图数据与命令运行路径，不把测试 fixture 的构造本身当成生产数据证明。
- **当前入口定位：**`src/simulation/liubiao196.ts` 的出征 / 调兵命令校验、路线与日推进结算；`src/Liubiao196.tsx` 的地图目标选择和确认；`docs/implementation/03_data_contract.md` 中 `Campaign` / `Transfer` 的锁定路线状态。
- **候选现有测试：**`tests/liubiao196.test.ts` 的 `moves garrison over the shortest friendly road route and restores it on arrival`、`a campaign arriving at a friendly target enters without battle or resetting fixed garrison`、`a supplied campaign travels by road, resolves automatically, and captures the target`、`save loading rejects a campaign whose route has no road`、`Jiangling actual occupation refreshes intelligence and permits a lawful Xiangyang counterattack`；地图 UI / E2E 候选为 `tests/liubiao196-ui.test.tsx` 的 `requires explicit target confirmation for standalone military commands and cancels drafts safely` 及 `e2e/mvp.spec.ts` 的 `Jiangling map targeting cancel remains clickable and preserves state`、`recruits in Xiangyang and captures adjacent Wancheng through the map workflow`。
- **场景：**正常：沿己方合法道路移动 / 出征并实际到达，验证固定路线、日期与三兵种守军守恒；成功攻击按到达当时守方结算。边界：路线包含敌方城市、非相邻 / 无合法道路目标或取消未确认的地图草稿时拒绝 / 取消且不扣兵粮、不产生出征；目标在途变化或已归己方时按规则对应分支处理，不错误进行战斗或重置固定守军。
- **判定：**仅按每个被实际测试覆盖的分支记结果；已完成的江陵入口切片不等于整条 `R-MAP-002` 完成。

### AC-ECO-001 — `R-ECO-001` 月度收入与资源归属

- **要求：**核对真实日推进到月初后的收入顺序、按增长后城市状态结算的收入消费者、城市现时归属势力的共同资源库存，以及城市无独立资源副本。月度收入规则见 `docs/rules/03_economy.md` §1–§2，触发见 `docs/rules/01_time.md` §5。
- **当前入口定位：**`src/simulation/liubiao196.ts` 的 `advanceDay`、城市投影 / 产出入口和收入写回；规则追踪入口为 `R-ECO-001` 的 rule-map 行。
- **候选现有测试：**`tests/liubiao196.test.ts` 的 `daily advancement is deterministic and monthly growth and taxation occur at the month boundary`、`next-month projection uses grown population across a thousand-person threshold and matches settlement`、`R-SCALE-001 monthly settlement credits city yields to its current faction, not a city or former owner`、`a city governor does not change the fixed monthly yield formula`。
- **场景：**正常：真实 `advance-day` 穿越月界，核对当月城市增长后所得与势力共同库存变化；归属边界：在结算前变更一城归属后推进，核实当时归属方得收入且原所属方不增加，城市没有 `gold` / `food` 库存副本。非月初日不得重复结算；不得把 9 月秋收误计为月度收入。
- **未覆盖处理：**单独的预览测试或静态 helper 测试不替代真实月初结算。无法从本轮测试证明的归属 / 月界条件保持未验证，不重做 R-TIME-001 的日历验收。

### AC-ECO-002 — `R-ECO-002` 人口增长与治安

- **要求：**核对人口 / 民生 / 动员 / 局势等输入如何映射到治安及月初自然增长；验证规定下限、上限和当前合法输入域，并确认月初流程只执行一次。规则见 `docs/rules/03_economy.md` §3、`docs/rules/01_time.md` §5。
- **当前入口定位：**`src/simulation/liubiao196.ts` 的治安派生、人口增长投影 / 月初写回及事件人口效果；人口加载范围参考 `docs/implementation/03_data_contract.md` §2.1、§2.9。
- **候选现有测试：**`tests/liubiao196.test.ts` 的 `R-SCALE-001 §5.1-§5.2 uses thousand-person floors and the approved agricultural monthly food addition`、`daily advancement is deterministic and monthly growth and taxation occur at the month boundary`、`R-SCALE-001 accepts zero city and report population and rejects invalid population saves atomically`、`R-SCALE-001 random-event population effects clamp to zero and city fort writes stay within bounds`。
- **场景：**正常：按真实月初结算核对合法城市治安和人口变化；边界：人口为零或接近产出 / 增长转换边界、治安下界 / 上界所需输入、局势施加与解除后的城市对照；拒绝 / 钳制：非法输入或人口负向事件只能按权威条款拒绝或钳制，不产生负人口。逐项说明每个现有测试到底证明了哪一项。
- **判定：**若某规则边界无法由合法游戏状态构造，或测试没有直接检查该结果，标为未验证；不得基于数学推演宣称边界已通过。

### AC-ECO-004 — `R-ECO-004` 单城 / 全境征募

- **要求：**核对征募可执行者资格、兵种库存、动员容量、共享势力资源和全境分配的原子性；UI 预览仅作 UI 证据，生产命令和实际结算须分别核对。权威为 `docs/rules/03_economy.md` §1.1、§5。
- **当前入口定位：**`src/simulation/liubiao196.ts` 的征募规划、`recruit` / `recruit-muster` 命令路径、人员资格检查；`src/Liubiao196.tsx` 的单城 / 全境招募表单与预览。
- **候选现有测试：**`tests/liubiao196.test.ts` 的 `appointment records an office and recruitment respects the twenty-percent ceiling`、`muster orders allocate by city capacity and apply atomically`、`city commands reject remote and marching officers without changing state`、`R-SCALE-001 zero-population recruitment commands reject atomically and troop counts remain persons`；UI 候选为 `offers recruitment under military rather than internal commands and city menus`、`issues one faction-wide recruitment order with a city-specific allocation override`、`caps single-city recruitment sliders at the shared budget and preserves the other troop count`、`zero-population city recruitment previews stay finite and disabled`；E2E 候选为 `single-city recruitment sliders respect money, food, and mobilization limits in both entry points`、`recruits in Xiangyang and captures adjacent Wancheng through the map workflow`。
- **场景：**正常：合法单城征募与合法全境多城分配，核对共同库存、城市兵种库存和动员状态；边界：资源恰好够 / 少于所需、容量恰满 / 超限、零人口、无合格驻将、单一城市无驻将的全境订单；拒绝时比较完整规范状态，不接受部分扣费、部分增兵或改变其他城市计数。
- **判定：**准确核实测试是否经公开命令入口、是否断言完整原子状态；UI 禁用状态不单独证明 reducer 拒绝。

### AC-MIL-001 — `R-MIL-001` 出征资格、战力与胜负

- **要求：**核对出征提交流程、有效部队与执行者资格、发起后兵粮状态、到达触发、当前战力 / 防御和胜负判定；规则中已明确的条件以 `docs/rules/04_military.md` §1–§3、§7 为准。
- **当前入口定位：**`src/simulation/liubiao196.ts` 的 `launch-campaign` 校验、`advanceDay` 到达结算、战力 / 防御及胜负结算；UI 入口在 `src/Liubiao196.tsx` 的编组和地图确认。
- **候选现有测试：**`tests/liubiao196.test.ts` 的 `campaign launch requires route-distance food and deducts the committed amount`、`a supplied campaign travels by road, resolves automatically, and captures the target`、`a failed campaign returns only survivors and reduces defending troops without changing ownership`、`R-SCALE-001 combat percentage rates produce the rule-example casualties through battle settlement`；UI / E2E 候选为 `requires explicit target confirmation for standalone military commands and cancels drafts safely`、`recruits in Xiangyang and captures adjacent Wancheng through the map workflow`。
- **场景：**正常：合法出征在途，到达日才真实结算；输入正常胜 / 负分支与规则规定的平局边界分别核对胜方及城 / 军状态。边界 / 拒绝：零兵、单兵种超库存、人员不合格、非合法目标或粮草不足的提交被原子拒绝；到达前不得发生战斗。
- **未覆盖处理：**仅使用 R-SCALE 伤亡用例不能代替所有战力 / 胜负条件；未覆盖的平局、零防御或资格边界分别标未验证。

### AC-MIL-002 — `R-MIL-002` 伤亡计算与兵种分摊

- **要求：**核对战斗真实结算后的两方伤亡总数、胜方保留边界、逐兵种分摊 / 余数处理、伤亡守恒和确定性；权威章节为 `docs/rules/04_military.md` §4、§7 及计量要求 `docs/rules/00_scale.md` §3。
- **当前入口定位：**`src/simulation/liubiao196.ts` 中由到达战斗路径调用的伤亡率、伤亡总数与兵种分配逻辑。
- **候选现有测试：**`tests/liubiao196.test.ts` 的 `casualties conserve mixed troop counts, remain deterministic and handle tiny forces and empty cities`、`a larger winning force suffers a lower proportional casualty rate against the same defenses`、`R-SCALE-001 combat percentage rates produce the rule-example casualties through battle settlement`。
- **场景：**正常：混合兵种真实战斗验证伤亡总数与逐兵种兵力守恒；边界：伤亡分摊有余数、极小兵力、空城、胜方只能保留最小存活兵力、失败方不超过战前兵力；相同初态重复结算结果一致。
- **未覆盖处理：**测试只证明总损失、不检查各兵种余数或胜方最低残存时，细项必须记为未验证；不能用规则示例单例外推所有分支。

### AC-MIL-003 — `R-MIL-003` 占领、撤退 / 返回与动员关系

- **要求：**核对胜利占领后的归属与守军状态、战败后的幸存部队返回、友军目标直接入城，以及这些路径对动员比例及城池其他规则规定字段的影响。权威章节为 `docs/rules/04_military.md` §5–§6、§7，及 `docs/rules/02_map.md` §4、§6。
- **当前入口定位：**`src/simulation/liubiao196.ts` 战斗结算、出征返回、到达己方目标、占领写入及城市动员字段的读写路径。
- **候选现有测试：**`tests/liubiao196.test.ts` 的 `a campaign arriving at a friendly target enters without battle or resetting fixed garrison`、`a supplied campaign travels by road, resolves automatically, and captures the target`、`a failed campaign returns only survivors and reduces defending troops without changing ownership`、`casualties conserve mixed troop counts, remain deterministic and handle tiny forces and empty cities`；UI / E2E 候选为 `displays a marching army and updates its map position as days advance`、`recruits in Xiangyang and captures adjacent Wancheng through the map workflow`。
- **场景：**正常胜利占领：核对新归属、固定守军 / 可调守军结果及规则规定保持不变的城池字段；正常战败：幸存部队返回并守恒，城市归属不变；友军目标：部队直接并入，不发生战斗且固定守军不被重置。边界：各分支核实动员比例不被战损、占领、返回或调兵意外更改；涉及原子拒绝的出征错误沿用 `R-MIL-001` 对应案例，不混作合法战败。
- **未覆盖处理：**仅有地图动画或战报画面不得证明模拟字段转换；没有测试直接观察到的守军 / 动员 / 归属状态逐项保留未验证。

## 5. UI、数据 / 状态与边界适用性

### UI 行为

- **适用。**`R-TIME-002` 必须从当前运行 UI 的速度控件 / 定时推进路径核验，不能以 legacy 控制器单测代替。`R-MAP-002`、`R-ECO-004`、`R-MIL-001`、`R-MIL-003` 有目标选择、编组、征募或行军展示的现存 UI / E2E 入口；只核对与规则 ID 直接相关的呈现、输入和 dispatch，不增加 UI 行为。
- `R-SCALE-001` 仅沿用既有 UI 断言范围；战报某一字段的计量显示不得扩张成其他字段均通过。
- `R-ECO-001`、`R-ECO-002` 与 `R-MIL-002` 的规则判定属于模拟状态；无直接 UI 要求的子项可以 **Not applicable：界面只是呈现模拟结果，不是规则计算权威**。若已有对应显示测试，可记作辅助证据，不替代真实模拟测试。

### 数据 / 状态行为

- **适用。**对九项中影响规范状态的每条路径，核对输入状态、公开命令 / 每日结算入口、转换后的字段、资源 / 守军守恒、拒绝原子性和规则不变量；读档或迁移只在规则 / 数据契约直接涉及并有现成测试时作为证据，不扩大为存档系统全量审计。
- 模拟规则的正向测试须经过现行公开运行入口；内部纯函数或 fixture 只可用于定位 / 隔离，不能独立证明运行链行为。

### 边界与提交拒绝

- **适用。**按 §4 每条规则的正常 / 边界 / 拒绝场景核查；拒绝须比较完整规范状态。合法但战败的出征则按规则后果检查，不要求状态完全不变。
- **Not applicable：新增 schema / migration。**本任务不改变字段、存档格式或持久化结构；发现此类问题只记录并指派后续任务，不在本任务处理。
- **Not applicable：新 UI / 游戏行为。**不新增界面、交互、生产逻辑或测试代码；发现缺测试只能记录未验证，不能临时补测试。

## 6. 受影响模块、依赖及记录落点

### 审计读取范围

- **模拟：**`src/simulation/liubiao196.ts` 的当前活动命令校验、时间推进、城市收入 / 人口、征募、路线、战斗和状态写回入口。
- **UI：**`src/Liubiao196.tsx` 的 live 时间调度、速度控件、地图目标 / 行军、招募与战报信息；相关 `src/styles.css` 仅在定位可见交互问题时读取，不允许修改。
- **实际测试：**`tests/liubiao196.test.ts`、`tests/liubiao196-ui.test.tsx`、`tests/timeController.test.ts`（仅用于确认其 legacy 限制）、`e2e/mvp.spec.ts`；根据上述矩阵追到精确测试标题。
- **只读权威 / 设计 / 契约：**本规格 §1 所列文件。无新增依赖。

### 唯一允许的任务结果改动

1. `docs/tasks/21_remaining_gaps.md`：只更新 §3 的 `21.21` 行及该任务专属的新审计结果记录；记录九项逐条状态、证据与局限、确认缺口的独立任务目的地、验证门禁和基线归因。保留现有 R-SCALE 与 R-TIME-001 历史记录及所有无关记录，不修改其它 backlog 行。
2. `docs/implementation/02_rule_map.md`：只更新九项的 §1 行及 §2 中直接对应九项的必要跟踪；状态受规则全部要求证据约束，`待实现` / `已实现` / `已决策不实现` 状态集合不得扩展。若某条仅部分验证，保持 `待实现` 并清晰注明哪些已测、哪些未验证或确认缺口。不得修改 `R-TIME-001` 行或其历史结论。

其他文件改动均超出授权；发现需要改动时停止并报告 Orchestrator。

## 7. 验收标准与结果追踪要求

1. **九项覆盖：**AC-SCALE、AC-TIME-002、AC-MAP-002、AC-ECO-001、AC-ECO-002、AC-ECO-004、AC-MIL-001、AC-MIL-002、AC-MIL-003 均在任务结果中逐条列出权威章节、当前运行入口、准确测试和结论；无缺行、合并或以一个规则的测试替代另一个规则。
2. **现行运行链：**所有“已验证”与“确认缺口”均有当前实际应用路径证据；历史原型、`timeController.ts` legacy 用例、代码公式阅读和测试 fixture 不得冒充当前执行证据。
3. **具体场景：**每项按 §4 记录实际运行的正常场景及适用的边界 / 拒绝场景；测试不存在或未执行时明确留为未验证，不要求或允许新增测试代码。
4. **结果分类：**逐条区分已验证、确认缺口和未验证证据。只有完全满足全部适用条款并有当前测试证明，rule-map 方可标为已实现；不能因为观察到部分成功、无本轮失败或检查静态代码就升级整条。
5. **缺口处置：**每个确认缺口须有可复现实际结果、规则差异及一个独立后续任务目的地；任务目的地须记录在 21.21 专属结果记录中，不得扩展本轮允许改动范围。未验证项不得虚构为缺陷或分配修复任务。
6. **范围保护：**不改游戏行为、测试、R-TIME-001 边界、其余规则映射、其他 backlog、历史门禁或无关脏改动；不宣称所有规则均已实现，也不宣称 `21.21` 本身在缺证据时完成。
7. **记录同步：**21.21 结果记录与九个 rule-map 条目逐项一致；每条状态、测试结果与限制可互相追踪，不能只改一侧。

## 8. 验证命令、生成器保护与基线归因

`package.json` 当前配置有 `npm test`、`npm run typecheck`、`npm run build`、`npm run test:e2e`，并配置 `pretest`、`pretypecheck`、`prebuild`、`pretest:e2e` 生命周期钩子调用 `generate:domestic-development-params`。没有 lint 脚本。该审计不新增验证工具，也不得声称 lint 执行。

### 必须执行的适用验证

- `npm test`：MUST 运行，记录整套结果以及九项相关测试标题各自结果；当前脚本不保证支持单测过滤参数，不得臆造筛选调用。
- `npm run typecheck`：MUST 独立运行；无论 `npm test` 是否失败均须分别记录，除非生成器保护条件导致安全阻断。
- `npm run test:e2e`：MUST 运行；本审计涉及当前 UI 时间调度、地图行军 / 目标选择与招募流程，现有 Playwright 套件适用。明确列出相关 E2E 结果和其他无关失败，不得用模拟测试替代 UI / 浏览器结论。
- `npm run build`：**Not applicable**，理由是任务只允许读取代码并更新两处追踪文档，不改生产代码、测试、生成数据或依赖；不得因历史构建结果宣称本轮通过。若 Orchestrator 后续另行要求运行，须遵循相同生成器保护。

### 每次 npm 命令的生成器 / 工作区保护

1. 每条 npm 命令之前，必须只读调用当前 `scripts/generate-domestic-development-params.ts` 的解析与渲染逻辑，以当前 `docs/rules/03_economy.md` 得出预期 UTF-8 Buffer，与 `src/simulation/generated/domesticDevelopmentParams.ts` 逐字节比较；此检查只能在内存完成。
2. 若解析失败、无法安全比较或字节不同，必须阻止该命令并报告 Orchestrator；不得先执行生成器、写入生成模块、对齐文件或绕过 npm 生命周期钩子。
3. 每条命令运行前后都须复核 `git status --short --untracked-files=all`、既有差异和生成模块字节；只允许 §6 指明的两个文档出现任务增量。保留开工时全部 tracked / untracked dirty changes、已批准规格和历史记录；不得使用 reset、revert、stash、checkout、clean 或覆盖操作。
4. 不允许以关闭生命周期钩子、直接运行底层二进制、改写 generated 模块或另造脚本来绕过上述保护。

### 无关基线失败的处理

- `docs/tasks/21_remaining_gaps.md` §6–§7、现有 R-SCALE 审计记录与历史切片记录包含不同时点的 TypeScript、单元 / UI、E2E 失败记录。它们只作为历史背景，不是本轮运行结果；不得将历史失败数当成当前基线。
- 本轮必须记录每条正式命令的真实退出码、测试总数 / 通过 / 失败数（适用时）、准确失败测试标题或 TypeScript 诊断、相关性判断及原始输出工件位置。要声称某失败与历史基线相同，须按准确标题 / 诊断逐项比较，不能只比失败数量。
- 与九项验收无关且经证据确认属于既存基线的失败，单独登记并保留，不修复、不弱化断言；同一测试标题若本轮新出现失败、或关联的当前运行路径实际违反规则，必须按规则缺口调查，不可笼统归入基线。
- 全套命令失败不能覆盖本任务相关测试的逐项结果；全套命令通过也不能替代无测试覆盖项目的“未验证”标注。

## 9. 完成报告与待决事项

最终结果记录须列出：九条规则的逐条矩阵；现行代码 / 符号；精确测试标题与本轮状态；确认缺口的最小复现及独立任务目的地；未验证的证据限制；两处且仅两处文档的增量；三条必跑命令的生成器安全检查、退出码与基线比较；E2E 结果；build / lint 不适用理由；R-SCALE-001 遗留限制及 R-TIME-001 边界保持情况。

**当前未决冲突：**根据本轮已读的规则、设计、架构、数据契约与 21.21 记录，未发现阻断本规格 Draft 的规则冲突；实际审计若发现冲突，立即提交 Orchestrator，停止相应结论并保持 Draft。规格批准权属于 Orchestrator；本文件不得自行转为 Approved。
