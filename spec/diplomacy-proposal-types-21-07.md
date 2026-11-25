# 外交提议类型扩为六类（21.07 发起侧最小切片）

- **状态：`Approved`**（Orchestrator 2026-11-25 审阅后明确批准本版本作为 `21.07` 发起侧最小切片的实现与验收依据；批准不代表代码已实现或整条 `21.07` 完成，见 §9）
  - 批准裁定：U1 采纳零 version（现行 v24）且不改大规格；U3 采纳「新三类过渡态原子拒绝」安全路径，属实现选择而非产品方向变更；U2/U4/U5/U6/U7/U8 一并采纳。U9 于 2026-11-25 由 Designer 应 Orchestrator 复核补记，Orchestrator 重新批准。规格哈希以批准时内容为准（见交付记录）。
- **来源需求：**用户在分批推进策略下要求推进批次 C 外交链 `21.07`–`21.10`；按依赖顺序 `21.07` 为起点，本规格只覆盖 `21.07` 的**发起侧**最小可验证切片。
- **与大规格的关系：**本规格是对已 Approved 大规格 `spec/diplomacy-remaining-gaps-21-07-to-21-10.md` 的 `21.07` 发起侧细化，**不修改、不替代该大规格**。该大规格获批后作为整条 `21.07`–`21.10` 的范围依据；本规格获批后作为 `21.07` 发起侧切片的**唯一实现与验收依据**。大规格与本规格冲突时，以本规格的显式裁定为准并向 Orchestrator 记录（见 §5 U1）。
- **权威来源：**
  - 游戏规则：`docs/rules/05_diplomacy.md` §1–§4、§6、§12（逐条行号见 §2）。
  - 数据契约与词表：`docs/implementation/03_data_contract.md` §1（`:21` 版本 24）、§2.5（`:127`–`:137`，`:131` 当前三类 action）、§2.8（`:166`–`:180`，`:173` `truces`、`:179` `diplomacyCooldowns` 词表）、§2.10（`:215` `S-DIP-PROPOSAL`）、§4（`:239`–`:253` 加载校验）、§5（`:255`–`:267` 迁移策略）、§6.4/§6.5（零 schema 惯例）。
  - 项目约定：`.github/copilot-instructions.md` §工作规则、§已批准规格工作流、§规格文档写作规则；`spec/README.md`；`.github/agents/designer.agent.md`。
- **追踪 ID：**`R-DIP-001`（提议类型与发起，主 ID）；`UI-DIP-001`（外交提议入口，`docs/design/02_ui.md:310`）、`UI-DIP-004`（劝降 / 借兵入口，`docs/design/02_ui.md:313`）；`A-DIP-001`（`docs/design/04_actions.md:464`）；`F-DIP-001`（`docs/design/05_flows.md:47`）。大规格登记的其余 ID（`R-DIP-002/003`、`UI-DIP-002/003`、`A-DIP-002`–`007`、`F-DIP-002`–`005`）属后续切片，本切片不消费。
- **适用模块：**`src/simulation/liubiao196.ts`（提议类型、命令联合、发起校验、加载校验白名单、回应路径的过渡安全）、`src/Liubiao196.tsx`（外交发起入口）。测试入口在 §8 列出；本规格不指定实现细节，Developer 以源码为准。

## §1 切片边界

### 1.1 In-Scope（本切片 MUST 实现）

| # | 范围 | 内容 |
|---|---|---|
| I1 | 类型值域 | `Liubiao196Proposal.action` 与 `propose-diplomacy` 命令的 `action` 由三类扩为权威 §1 六类；英文字符串按 U2 固定。原有三类取值与行为保持。 |
| I2 | 发起资格 | 劝降仅目标势力城池数 ≤ 1；借兵仅双方已有结盟条约；沿用既有发起校验（玩家势力君主、非自身、同类条约/待回应提议去重、不耗资源/行动）。 |
| I3 | 加载校验 | deserialize 时对提议 `action` 的白名单同步扩为六类，旧三类存档仍合法，非法第七类值整档拒绝。 |
| I4 | UI | 外交发起入口的 action 选项扩为六类（中文标签）；不满足前置条件时禁用并写明原因；只读预览 helper 与 `getLiubiao196ScoutPreview` 同构，数值/资格不硬编码在 UI。 |
| I5 | 零结构变更 | 不动字段结构、不升 version（保持 24）、不加 `truces` / 冷却字段、不加迁移；旧 v24 三类 action 档合法，新六类 action 档合法。 |
| I6 | 过渡安全 | 新三类被发起后，回应路径对它们的最小安全行为（见 FR-6、U3），这是对既有代码路径的**收窄保护**，不是 `21.08` 的回应实现。 |

### 1.2 Out-of-Scope（本切片 MUST NOT 实现）

| # | 留给 | 明确排除内容 |
|---|---|---|
| O1 | `21.08` | 六类回应判定：停战 / 劝降 / 借兵的接受条件与后果；拒绝好感后果；第 7 日唯一回应时点的新逻辑；无存活接受方跳过与到期作废。 |
| O2 | `21.09` | 顶层 `truces`、停战生效 / 每日递减 / 到期、双方出征限制、停战发起去重（同类未到期停战拒绝）。 |
| O3 | `21.10` | 赠礼、劝降并入、借兵结算、断交、`diplomacyCooldowns`（含劝降 / 借兵 30 日重复发起限制）。 |
| O4 | 其它 | `21.06` 俘虏、`21.13` 身份权限、`21.20` 记忆、`tasks/18` 参数迁移；不引入生成器、新依赖、框架或状态机。 |
| O5 | 文档 | 不编辑 `src/` / `tests/` / `docs/` / `e2e/` / `package.json` / 其它 `spec/`；文档联动留给 Orchestrator 后续执行（§7）。 |

**已识别但本切片不覆盖的规则条款**（MUST 在验收汇报中显式声明为已知缺口，MUST NOT 声称已实现）：`05_diplomacy.md:15` 对新三类的「同类未到期协议」去重（属 O2/O3）、`05_diplomacy.md:93` 劝降与 `:105` 借兵的 30 日重复发起限制（属 O3）、`05_diplomacy.md` §4 中新三类的接受条件（属 O1）。

## §2 规则锚点（权威逐条引用）

| 规则行 | 内容摘要 | 在本切片中的落点 |
|---|---|---|
| `docs/rules/05_diplomacy.md:9` | 提议 MUST 只有六种：求和、结盟、联姻、停战、劝降、借兵 | FR-1 六类值域的唯一来源。 |
| `:10` | 六种为全部关系类型；MUST NOT 建附庸等；劝降成功按 §9 并入 | FR-1 边界；不新增第七类、不改 `Treaty.kind`。 |
| `:11` | 借兵仅双方有结盟条约时发起；劝降仅目标城池数 ≤ 1 时发起 | FR-2 新增两项发起前置。 |
| `:12` | 只有势力君主可发起 / 撤回；非君主 MUST NOT 发起 | FR-2、TC-4/TC-6。 |
| `:13` | 只能玩家势力向其他国家势力发起；NPC MUST NOT 主动发起 | FR-2 保留 `sender.id === 'liu-biao'`；TC-4。 |
| `:14` | 发起 MUST NOT 消耗金钱、粮草或行动次数 | FR-2、TC-11。 |
| `:15` | 同类条约 / 同类未到期协议 / 同类待回应提议时 MUST 拒绝 | FR-2 的条约与待回应提案去重；协议去重对新三类为已知缺口（§1.2）。 |
| `:16` | 每条提议记录发起方、接受方、类型、发起日、到期日、剩余天数 | FR-1/TC-1 不改既有提议字段形状。 |
| `:17` | 停战 MUST NOT 视为条约；借兵与劝降 MUST NOT 生成条约 | FR-1 不改 `Treaty.kind`；FR-6 不生成条约。 |
| `:21`–`:24` | 初始 31 日；每日减 1；归 0 作废；玩家撤回立即终止且不生成条约 | FR-2/TC-1/TC-6 保持既有发起与撤回语义。 |
| `:28`–`:31` | 第 7 日（剩余天数首次 24）恰好回应一次；无存活接受方跳过 | 回应时点属 O1；FR-6 只保护既有路径遇到新值时不崩溃、状态合法。 |
| `:35`–`:36` | 在途互攻与已有同类条约的共同拒绝条件 | FR-6 沿用既有 `noCommonRejection`，不为新三类改写。 |
| `:40`–`:46` | 停战 / 借兵 / 劝降的接受与拒绝条件 | 属 O1；本切片 MUST NOT 实现。 |
| `:59`–`:60` | 发起、回应、撤回各产生一条通知并暂停；超期作废只写日志 | FR-2、FR-6、TC-1/TC-6/TC-8 通知与暂停回归。 |
| `:122`–`:126`、`:135`、`:138` | 验收样例：31 日 / 第 8 日回应 / 重复提案拒绝 / 劝降 2 城拒绝 / 借兵无盟约拒绝 | TC-1、TC-2、TC-3、TC-5 取边界。 |

`docs/rules/` 为游戏行为唯一权威。本规格只细化发起侧结构，MUST NOT 改写上述任何规则条文。

## §3 关键代码事实（只读核对，Developer 以源码为准）

以下行号仅为 Designer 只读核对结果；实现时 Developer MUST 以当前源码为准复核，不得把本表当作权威规则：

| 位置 | 事实 |
|---|---|
| `src/simulation/liubiao196.ts:88`–`:91` | `Liubiao196Proposal.action: 'alliance' \| 'peace' \| 'marriage'`，字段形状固定，无新增字段空间需求。 |
| `:138`、`:148` | `Liubiao196State.version: 24`；`proposals` / `treaties` 为顶层只读数组。 |
| `:233` | `propose-diplomacy` 命令 `action` 同为三类（命令层联合类型，非 state schema）。 |
| `:4786` | 加载校验中提议 `action` 白名单 `['alliance','peace','marriage']`；`:4807` 为 `Treaty.kind` 白名单（仍三类，MUST NOT 改）。 |
| `:3722`–`:3741` | 发起校验与提交：`sender.id !== 'liu-biao'`、`playerPersonId !== rulerPersonId`、自指、同类条约、同类待回应提案、构造 31 日提议、`actionName` 三分支文案、通知 `pause: true`、人物记忆 `eventType: 'proposal'`。 |
| `:3742`–`:3746` | 撤回：仅玩家君主可撤回本方 pending 提议，只写 `status='withdrawn'` 与一条 log。 |
| `:2840`–`:2885` | `resolveNpcDiplomacy`：第 7 日待回应提议；`hasEquivalentTreaty` 用 `treaty.kind === proposal.action`；`accepted` 仅 peace / marriage / 非霸道 alliance；否则 `rejected` 且 `treaty = []`；`:2862` `actionName` 三分支对非三类一律落为「联姻」。 |
| `:2713`–`:2721` | NPC 顾问候选仅从 `['alliance','marriage','peace']` 生成 `propose-diplomacy` 命令。 |
| `:4115` | `getLiubiao196ScoutPreview`：只读派生预览入口，UI helper 的「同构」参照。 |
| `src/Liubiao196.tsx:1124`–`:1130`、`:1663`–`:1672` | 两处外交发起入口：常驻 / 快捷弹窗的 `['peace','alliance','marriage']` 按钮与城市菜单的三项 action 列表；`actionName` 亦为三分支。`:1641` 文书区同样三分支，属同一文案映射问题。 |
| `docs/implementation/03_data_contract.md:21`、`:131`、`:166`–`:180`、`:215`、`:239`–`:267` | 版本 24、`Proposal.action` 三类词表、§2.8 词表、`S-DIP-PROPOSAL` 差异登记、加载校验与迁移策略。 |

## §4 功能要求（FR，MUST 条款）

### FR-1 六类提议值域（I1）

- `Liubiao196Proposal.action` 与 `propose-diplomacy` 命令的 `action` MUST 恰为 `'peace' | 'alliance' | 'marriage' | 'truce' | 'submission' | 'aid'` 六值；英文字符串按 U2 固定，MUST NOT 使用同义词或大小写变体。
- 原有三值 `'peace'` / `'alliance'` / `'marriage'` 的语义、字段形状与既有行为 MUST 不变。
- `Treaty.kind` MUST 保持 `'peace' | 'alliance' | 'marriage'` 三类；MUST NOT 因提议扩类而扩充或生成停战 / 劝降 / 借兵条约。

### FR-2 发起资格校验（I2）

- `propose-diplomacy` MUST 仅接受 `sender.id === 'liu-biao'` 且 `state.playerPersonId === state.rulerPersonId` 的发起；NPC 势力、非君主人物发起 MUST 被拒绝。
- `fromFactionId === toFactionId` MUST 被拒绝。`toFactionId` MUST 为现存的其他势力。
- `action === 'submission'` 时，目标势力在 `state.cities` 中 `ownerFactionId === toFactionId` 的城市数 MUST ≤ 1，否则发起 MUST 被拒绝（依据 `:11`、`:135`）。
- `action === 'aid'` 时，双方 MUST 已存在 `kind === 'alliance'` 的条约（任一方向）；仅存在待回应的结盟提议 MUST NOT 满足此条件，否则发起 MUST 被拒绝（依据 `:11`、`:17`、`:138`）。
- 同类去重 MUST 保持：双方已有 `treaty.kind === action` 的条约，或已有 `status === 'pending'` 且同双方同 `action` 的提议时，新提议 MUST 被拒绝。
- 发起 MUST NOT 消耗金钱、粮草或行动次数；成功 MUST 产生一条 `kind: 'diplomacy'` 且 `pause: true` 的通知、一条日志与一条 `eventType: 'proposal'` 的人物记忆，提议字段按 `:16` 与 `:21` 填充。
- 任一校验失败 MUST 原子拒绝：规范状态（含资源、`log`、`notifications`、`proposals`、`treaties`、`personMemories`、`rngState`、`date`）深度不变，且 MUST NOT 部分写入。

### FR-3 加载校验白名单（I3）

- 反序列化存档时，提议 `action` 的允许值 MUST 为 FR-1 六类；合法六值存档 MUST 通过整档校验，旧三类存档 MUST 继续通过。
- 非六类的 `action` 值 MUST 导致整档拒绝，且当前运行状态 MUST 不变；MUST NOT 静默归一或补默认值。
- `Treaty.kind` 白名单 MUST 仍为三类，MUST NOT 随提议扩类而放宽。
- 迁移链、版本号与其余校验维度 MUST 保持原样（I5）；本切片不新增校验分支之外的结构检查。结算提议方向校验见 §5 U9 裁定，属 FR-3/FR-6 的必要对齐（既有校验缺陷修正，非新增行为）。

### FR-4 UI 发起入口与禁用态（I4）

- `src/Liubiao196.tsx` 的常驻 / 快捷外交弹窗与城市菜单外交分类 MUST 提供六类发起选项，中文标签固定为：求和、结盟、联姻、停战、劝降、借兵。
- 每一选项的可用性 MUST 由 `src/simulation/liubiao196.ts` 中新增的**只读**派生 helper 给出（与 `getLiubiao196ScoutPreview` 同构：入参为规范状态与目标势力，输出可供 UI 直接渲染的资格与原因）；helper MUST NOT 修改状态。
- 不满足前置条件（非君主、目标城数、无结盟条约、同类条约 / 待回应提案、无效目标等）的选项 MUST 禁用并显示明确中文原因；资格与数值 MUST NOT 在 UI 中硬编码，须由该 helper 从权威状态派生。
- UI 文案 MUST NOT 宣称新三类会被接受或产生条约 / 停战 / 并入 / 资源；过渡期行为以 FR-6 为准。
- 现有三类选项的默认可用性与文案 SHOULD 保持，避免回归。

### FR-5 零 schema / version / migration（I5）

- 本切片 MUST NOT 新增、删除或重命名任何持久化字段，MUST NOT 改变 `Liubiao196State.version`（保持 24），MUST NOT 新增迁移器，MUST NOT 引入 `truces` / 冷却字段。
- `Liubiao196Command` 联合类型中 `action` 的扩类属**命令层**，MUST NOT 被当作 state schema 变更；数据契约的同步由 Orchestrator 后续执行（§7）。
- 旧 v24 三类 action 存档与新六类 action 存档 MUST 均可存读往返且通过相同整档校验。

### FR-6 新三类的过渡安全裁定（I6，关键）

- 新三类（`truce` / `submission` / `aid`）在 `21.07` 阶段 MUST 可被发起并走既有 31 日倒计时与第 7 日回应路径。
- 当 `resolveNpcDiplomacy` 在回应当步遇到新三类提议时，MUST 走既有 `accepted = false` 分支，产生**原子且最小安全**的结果：`status = 'rejected'`、恰好一条回应通知与日志、一条 `eventType: 'proposal'` 的人物记忆；MUST NOT 生成条约、`truces`、冷却记录、资源转移、势力并入、城市 / 人物 / 守军变更或好感变化。
- 该 `rejected` 为终态，MUST NOT 在第 7 日之后因读档或推进速度被再次回应；所得状态 MUST 通过 v24 整档校验且无悬挂引用。
- `actionName` 文案映射 MUST 为三类新增三个中文标签（停战 / 劝降 / 借兵），既有三类文案 MUST 逐字不变；此扩展仅为避免误导性文本，MUST NOT 被解释为改写 `accepted` 判定。
- MUST NOT 为此引入 schema、version、迁移，MUST NOT 改写既有三类（`peace` / `marriage` / `alliance`）的接受 / 拒绝判定与共同拒绝条件。
- 该行为是**过渡态**而非 `21.08` 实现；验收与汇报 MUST 明确声明新三类此时「发起可用、回应按未实现拒绝」，MUST NOT 据此标记 `21.08` 或整条 `21.07` 完成。

## §5 关键裁定表（U 项）

| ID | 议题 | 裁定 | 依据与理由 |
|---|---|---|---|
| **U1** | **版本冲突：大规格 v22→v23 vs 现行 v24** | **以现行 v24 为准，本切片零 version 变更。** 大规格 `:13`、`:88`–`:92` 的「v22 升至 v23」是其批准时的历史陈述；其后已有 `23→24`（`03_data_contract.md:267`、大规格未覆盖的主动谍报）及前 6 个增量均遵循零 schema/version 惯例（`:310`–`:316`）。本规格**不修改**大规格，只在操作上以现行源码 `version: 24` 为事实基线；数据契约§2.5/§2.8/§2.10 与 02_rule_map 的文本同步列为 Orchestrator 后续任务（§7），MUST NOT 在本切片伪造 v23 或新增迁移。 | `03_data_contract.md:21`、`:267`；源码 `:138`、`:901`、`:4222`；`copilot-instructions.md` 规则/实现分层与冲突上报要求。 |
| **U2** | **action 英文词表固定** | 六值固定为 `'peace'`（求和）、`'alliance'`（结盟）、`'marriage'`（联姻）、`'truce'`（停战）、`'submission'`（劝降）、`'aid'`（借兵）。前三类沿用 `:131` 与源码；`submission` / `aid` 取自 `:179` 既有词表；`truce` 与 `:173` `truces` / `Truce` 同根。MUST NOT 使用 `surrender`、`request-troops`、`ceasefire` 等别名。`Treaty.kind` 仍三类。 | `:131`、`:173`、`:179`；规则 `:9` 六类中文名。 |
| **U3** | **过渡状态处理（新三类第 7 日）** | 采用「未实现回应 → 原子拒绝且不产生非法状态」：新三类可被发起，第 7 日由既有 `accepted=false` 分支置 `rejected`，零条约 / 零 `truces` / 零冷却 / 零资源 / 零并入 / 零好感变化，仅状态 + 通知 + 日志 + 记忆；`actionName` 仅加标签不改判定。此路径 MUST 通过 v24 整档校验；既有三类判定逐字保留。MUST NOT 声称实现 `21.08`。 | 规则 `:17`、`:35`–`:36`、`:59`–`:60`；源码 `:2840`–`:2885`；不引入 schema 的边界（FR-5）。 |
| **U4** | **发起资格精确口径与已知缺口** | 劝降按 `cities.filter(ownerFactionId === toFactionId).length <= 1`（含 0 城，0 城的回应分支仍属 `21.08`）；借兵按「已生效的双向 alliance 条约」，待回应结盟提议不算；君主身份按 `playerPersonId === rulerPersonId`；去重按 `treaty.kind === action` 与 pending 提案。新三类的「同类未到期协议」去重（停战）与 30 日重复发起限制分别在 `21.09` / `21.10`，本切片 MUST 显式声明为缺口而非实现。 | 规则 `:11`、`:12`、`:13`、`:15`、`:93`、`:105`、`:135`、`:138`；源码 `:3722`–`:3741`。 |
| **U5** | **零 schema 论证** | 扩字符串字面量联合是**向后兼容的值域扩大**：字段名、类型（string）、存在性与持久化形状均不变；旧档三值与新档六值均合法；加载白名单扩为超集，无需迁移。命令联合扩类属命令层（对比 `:313`–`:316` 多次「仅扩展命令联合类型，零 state schema」的既有裁定）。因此不触发 `:257`「结构变更必须递增 version」。 | `03_data_contract.md:257`、`:310`–`:316`；FR-5。 |
| **U6** | **UI helper 同构与禁态来源** | 新增只读 helper 置于 `src/simulation/liubiao196.ts`（与 `:4115` `getLiubiao196ScoutPreview` 同构），返回六类资格与中文禁用原因；UI 仅渲染结果。helper 从权威状态派生城数 / 盟约 / 君主 / 去重，MUST NOT 在 UI 写 `<=1`、好感等数值副本。 | `:4115`；`copilot-instructions.md`「运行代码不得手写玩法数值副本」；FR-4。 |
| **U7** | **NPC 顾问候选是否扩六类** | **本切片不扩。** `:2713` 的 `['alliance','marriage','peace']` 保持不变，顾问 MUST NOT 在本切片生成新三类命令；否则须提前定义新三类的成功语义，超出 O1–O3。以回归测试锁定（TC-12）。 | 源码 `:2713`–`:2721`；`21.08`–`21.10` 依赖顺序。 |
| **U8** | **文档同步职责** | Designer 本轮只写本规格；§7 列出的文档同步 MUST 由 Orchestrator 后续安排并作为 `R-DIP-001` 闭合前置。本规格获批前 `docs/` 与 `spec/`（含大规格）一律不动。 | `designer.agent.md:12`、`:22`；`copilot-instructions.md` §6/`docs/README.md` §6 联动要求。 |
| **U9** | **结算提议方向校验语义对齐** | §3「其余校验维度保持原样（I5）」与 FR-3 末条以 FR-3/FR-6 为准：结算提议（`accepted` / `rejected`）方向校验 MUST 允许「玩家发起、NPC 结算」的 v24 存档（玩家 `liu-biao` → NPC，含新三类 `rejected` 与既有三类 `accepted` / `rejected`），仅拒绝两端同为玩家或同为非玩家的伪造结算记录。此为**既有校验缺陷的必要对齐**：不放松任何原有拒绝、不越界到 `21.08` 回应判定、零 schema / version / 迁移变化；本就是 FR-3「合法六值存档 MUST 通过整档校验」与 FR-6「`rejected` 终态 MUST 通过 v24 整档校验」的隐含要求，非新增功能行为。 | FR-3、FR-6、I5；源码 `deserializeLiubiao196State` 结算分支。 |

## §6 验收用例（TC）

所有 TC 在 Developer 实现并获 Orchestrator 批准后，经 Simulator 实际运行取证；「状态深度相等」指规范状态全字段结构化相等。规则数字仅来自 §2 引用，不构成本规格新规则来源。

| ID | 用例 | 预期 |
|---|---|---|
| **TC-1** | 六类发起各自成功（逐类独立构造合法前置） | 六类均生成 `status='pending'` 提议，`daysRemaining=31`、`expiresDate=createdDate+31`、双方与 action 正确；各产生一条 `pause:true` 通知、一条日志与一条 `'proposal'` 记忆；资源 / 城市 / 人物 / 势力 / 条约 / 日期 / RNG 不变；三类原有行为回归一致。 |
| **TC-2** | 劝降目标 2 城发起 vs 1 城 / 0 城发起 | 2 城时发起 MUST 拒绝且状态深度不变；1 城与 0 城 MUST 成功（0 城仅验证发起合法，不验证回应）。 |
| **TC-3** | 借兵前置 | 无结盟条约、或仅有待回应结盟提议时发起 MUST 拒绝且状态深度不变；存在已生效双向结盟条约时 MUST 成功。 |
| **TC-4** | 非君主 / NPC 发起 | `playerPersonId !== rulerPersonId`、或 `fromFactionId !== 'liu-biao'`、或 `toFactionId` 自指 / 不存在时，MUST 拒绝且状态深度不变。 |
| **TC-5** | 同类去重与不同类共存 | 已有同类生效条约或同类 pending 提议时同类发起 MUST 拒绝且状态深度不变；对同一目标发起不同类提议 MUST 成功。 |
| **TC-6** | 撤回 | 玩家君主可撤回本方 pending 提议：只写 `status='withdrawn'` 与一条 log，无条约生成；非君主 / NPC / 非本方 / 非 pending 撤回 MUST 拒绝且状态深度不变。 |
| **TC-7** | 加载白名单六类 + 旧档兼容 | 六类 action 的 v24 存档往返成功；旧三类存档往返成功且值不变；非法第七类 action 值 MUST 整档拒绝且当前状态不变；`Treaty.kind` 第四类值 MUST 仍被拒绝。 |
| **TC-8** | 过渡安全：新三类第 7 日 | 分别发起 `truce` / `submission` / `aid` 并推进至第 7 日：状态变 `rejected`，恰好一条回应通知与日志、一条 `'proposal'` 记忆；通知中文标签为「停战 / 劝降 / 借兵」（非「联姻」）；零条约、零 `truces`、零冷却、零资源 / 好感 / 城市 / 人物变更；终态不重复回应；状态通过 v24 整档校验；既有三类判定不受影响。 |
| **TC-9** | UI 六类选项与禁用态 | 两处发起入口均显示六类中文标签；TC-2/3/4/5 对应不满足条件的选项禁用并显示原因；点击可用选项派发正确 `propose-diplomacy`；调用 helper 前后规范状态深度相等；UI 文本无「会接受 / 生成条约」承诺。 |
| **TC-10** | v24 往返零 schema | 版本保持 24；无新增 / 删除字段、无迁移器调用；三类旧档与六类新档存读往返后状态深度相等；`version` 未被改写。 |
| **TC-11** | 无消耗与通知暂停 | 六类成功发起均不改 `gold` / `food` / 行动计数；发起与撤回通知 `pause:true`；与 `:14`、`:59` 一致。 |
| **TC-12** | 范围锁：顾问候选仍三类 | NPC 外交顾问候选在合法场景下仍只生成 `'peace' \| 'alliance' \| 'marriage'` 命令，MUST NOT 生成新三类；避免提前吞并 `21.08`–`21.10` 范围（U7）。 |

## §7 文档联动（由 Orchestrator 后续执行，本轮 MUST NOT 编辑）

本规格获批并实现后，Orchestrator MUST 安排同步以下位置；未完成前 MUST NOT 把 `R-DIP-001` 或 `21.07` 标为完成：

- `docs/implementation/03_data_contract.md`：`§2.5:131` 的 `Proposal.action` 六值与状态说明；`§2.8:168`、`:215` 的「停战 / 劝降 / 借兵提议未建模」差异登记；视需要新增 §6 消费登记（零 schema）。**MUST NOT** 改 `Treaty.kind`、版本 24、迁移链或 `truces` 结构。
- `docs/implementation/02_rule_map.md`：`R-DIP-001` 行（`:42`、`:78`）的差异描述从「三类」更新为「发起六类已建模、回应判定仍待」。
- `docs/design/02_ui.md`：`UI-DIP-001`（`:310`）与 `UI-DIP-004`（`:313`）的发起入口覆盖六类。
- `docs/design/04_actions.md` / `docs/design/05_flows.md`：`A-DIP-001` / `F-DIP-001` 的发起侧类型说明。
- `docs/tasks/21_remaining_gaps.md:35`：以独立状态反映 `21.07` **发起侧**完成且 `21.08`–`21.10` 未完成；MUST NOT 把整条 `21.07` 标为完成。
- `docs/implementation/01_architecture.md`（如登记提议类型）相应条目。
- **大规格 `spec/diplomacy-remaining-gaps-21-07-to-21-10.md` 不修改**；其版本陈述与范围差异由 Orchestrator 另行决定是否开独立文档任务。

## §8 Agent 流程与验证命令

- Designer（本轮）：仅读取权威文档与源码，创建本 Draft 规格；未编辑 `src/` / `tests/` / `docs/` / `e2e/` / `package.json` / 其它 `spec/`；未运行任何 npm 命令；未委派。
- 后续链：Orchestrator 审阅 → 明确批准本版本并指示 Designer 标为 `Approved` → Developer 仅实现批准范围 → Simulator 独立取证 → Reviewer 给出 `PASS` / `FAIL` / `BLOCKED` → Orchestrator 处置。规格为 Draft 或出现规则 / 需求冲突时，Developer MUST 停止。
- 验证命令（仅使用 `package.json` 已有脚本；项目无 lint 脚本，不新增或假定）：
  - `npm run typecheck`
  - `npm test`
  - `npm run build`
  - `npm run test:e2e`
- 实测入口：`tests/liubiao196.test.ts`、`tests/liubiao196-ui.test.tsx`，必要时 `e2e/mvp.spec.ts`。类型检查单独通过 MUST NOT 替代模拟 / UI / 存档往返验证。

## §9 闭合边界（MUST NOT）

- MUST NOT 把本切片汇报为整条 `21.07` 完成、`21.08` 完成、`R-DIP-001` 完成或大规格完成；仅可声明「`21.07` 发起侧切片」完成。
- MUST NOT 实现或声称实现 §1.2 的 O1–O5 任何内容，尤其六类回应判定、停战、赠礼 / 劝降并入 / 借兵 / 断交结算、冷却与字段 / version / 迁移变更。
- MUST NOT 因本切片为 `21.08` 的前置而修改 `resolveNpcDiplomacy` 的既有三类判定或引入 schema；FR-6 只在既有分支上做安全收窄。
- MUST NOT 在 Orchestrator 明确批准前以本规格作为实现依据；亦 MUST NOT 由 Designer 自行把状态改为 `Approved`。
- MUST NOT 以本切片扩大 `21.06`、`21.13`、`21.20` 或 `tasks/18` 的范围。
