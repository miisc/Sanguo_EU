# 工作规则

## 项目指引

- 命令：`npm run typecheck`、`npm test`、`npm run test:e2e`。
- 文档分四层：`docs/rules/`（规则）、`docs/content/`（内容）、`docs/design/`（设计）、`docs/implementation/`（实现）；分层与权威顺序见 `docs/README.md`，冲突时以 `docs/rules/` 为准。
- 产品形态与当前阶段形态见 `docs/design/01_vision.md`；系统规则规格在 `docs/rules/`。动手前先读相关文档。
- 每类文档的用途、必须包含、禁止包含与完成判定见 `docs/README.md` §2；动笔前 MUST 先确认目标文件该写什么，写完 MUST 按 §2 的完成判定自检。
- 改一处必须同步哪些文件，见 `docs/README.md` §6；MUST 按该表同步，MUST NOT 只改一处。
- 需要推断玩法时，依据 `docs/design/01_vision.md` 中列出的参照游戏给出有依据的默认方案，不要把可推断的内容都变成问题抛给用户。
- 指定参照游戏、史实或常理能支持的默认结论标为 `[状态: 推断]` 并写明依据；只有用户明确确认才标 `已确认`。没有可靠依据或存在无法裁定的关键分歧时标 `待确认`，阻断当前任务时再提问，MUST NOT 自创新规则或数值。
- 动作卡的数值只引用 `docs/rules/` 与 `docs/content/` 的权威出处，不复制数字或公式。运行代码不得手写玩法数值副本；从权威文档读取或生成带类型数据，缺失或冲突时显式报错。
- 动作前置条件与结果绑定实体状态维度；字段与派生映射见 `docs/implementation/03_data_contract.md` §2.10，不引入状态机框架。提交不合法被拒绝时规范游戏状态不变；合法执行但结果失败时只应用规则规定的后果，结果满足合法状态与不变量。

## 实现约定

- 项目是基于 Vite、React 18 和 TypeScript 的桌面浏览器 web demo；MUST 保持现有架构，不引入或迁移到其他框架。
- UI 入口在 `src/`，当前主界面为 `src/Liubiao196.tsx`；模拟与游戏状态逻辑位于 `src/simulation/`。MUST 将纯模拟逻辑与 UI 保持分离，并遵循现有模块边界。
- 单元与 UI 测试位于 `tests/`，端到端测试位于 `e2e/`。MUST 在适当的现有测试位置覆盖变更行为。
- `spec/` 中经 Orchestrator 批准的规格与完成清单是该任务的范围和完成依据；`docs/rules/` 仍是游戏规则权威。二者冲突时 MUST 停止并交回 Designer，不得改写规则或规格来掩盖冲突。

## 验证：少而准

- 测试只为证明清单项成立，MUST NOT 为凑覆盖而加测试。每个清单项一般对应一个具名测试；同一行为不在单元、UI、E2E 三层重复测试。
- 开发中只跑定向测试：`TEST_FILTER=<测试名关键字>` 让 `tests/run-tests.ts` 只运行名称匹配的测试。
- 收尾各门禁最多运行一次：改动 TypeScript 时运行类型检查；全量单元/UI 测试运行一次；`npm run build` 与 `npm run test:e2e` 只在改动了 UI 流程、存档或构建配置时运行。
- npm 的 `pretest`、`pretypecheck`、`prebuild`、`pretest:e2e` 会运行数据生成器并改写 `src/simulation/generated/**`。Verifier 只用直接入口：`npx tsx tests/run-tests.ts`、`npx tsc --noEmit`、`npx vite build`、`npx playwright test`。
- 没运行的不能说通过。失败的测试与本任务改动无关时，记录为既有问题，不阻塞完成，也不借机修复。
- 当前没有 lint 脚本；MUST NOT 假定或新增未配置的工具。

## 多 Agent 工作流

目标：agent 只凭用户的简短描述就能自主完成任务，并且在需求仍有未实现部分时不会自认为完成。手段是**结构化完成清单**、**独立找漏**和**缺口驱动的修正循环**。

| 角色 | 职责 | 可写 |
|---|---|---|
| Orchestrator | 理解目标、调用角色、审批规格与清单、按清单状态决定继续或完成 | 不改仓库 |
| Designer | 把描述拆成规格 `spec/<task>.md` 和完成清单 `spec/<task>.checklist.json` | 只写 `spec/` |
| Developer | 按清单实现，并填写每项的实现位置与测试 | 清单涉及的实现、测试与 `docs/README.md` §6 联动文档；清单的实现字段 |
| Verifier | 独立找漏并逐项核实；按 `layer` 可分逻辑与 UI 两个实例并行 | 只写清单的核查字段 |

1. **拆解**：用户只说明期望结果。Orchestrator 读需求与相关文档，确定任务；只有无法从需求或文档推断、且会改变关键结果的决定才提问。
2. **清单**：Designer 写规格（`Draft`）和完成清单，格式见 `spec/README.md`。每项必须有规则或设计出处、可判定的 `then`。Orchestrator 核对清单是否覆盖需求与相关规则的每个要点，批准后由 Designer 标为 `Approved`。已批准且未变化的清单可直接复用；清单范围变化须重新批准。
3. **实现**：Developer 按依赖顺序实现，每项填写 `implementedIn`、`test`，状态改为 `done`。不得自行增删清单项；发现规格缺漏或与规则冲突时交回 Orchestrator。
4. **核查**：Verifier 从原始需求和规则出发，先找清单没覆盖的要求，再逐项核实 `done` 项。结果为 `verified`（附 `evidence`）或 `gap`（附 `note`）。发现的漏项以 `gap` 状态追加为新项，`source` 写明出处，由 Orchestrator 确认属于需求范围。
5. **循环**：存在 `gap` 时交 Developer 修正，Verifier 只复核相关项。全部 `verified` 且清单校验通过才算完成。同一项连续两次修正仍为 `gap`、需要用户决定或必需工具不可用时，停止并说明原因和下一步。

### 核查方法

- **逻辑项**（`logic`、`save`）：读实现，确认测试断言真正覆盖 `then`（包括拒绝时状态不变），再运行定向测试。只看测试通过不够。
- **UI 项**（`ui`）：确认存在从完整应用渲染、经玩家可见入口操作的组件测试并运行它；绕过入口直接渲染子组件或调用处理函数的测试不算覆盖。每个任务最多做一次浏览器冒烟，只针对本次新增的主要入口。
- **文档项**（`doc`）：直接阅读并核对内容。
- 证据直接写进 Verifier 的返回内容和清单 `evidence` 字段：命令、退出码、关键输出。不依赖其他 agent 写在会话目录里的文件。

### 权限

权限只约束会造成损害的写操作，具体见 `.github/authorization-scope.md`。读取、搜索、运行测试和只读 Git 无需声明。agent 不绑定特定模型，按功能使用宿主提供的文件编辑能力，不按工具名称判断能否写入。

<!-- workflow-contract:v1
{
  "kind": "root",
  "roles": ["Orchestrator", "Designer", "Developer", "Verifier"],
  "coreChain": ["Orchestrator", "Designer", "Developer", "Verifier", "Orchestrator"],
  "rulesAuthority": "docs/rules/",
  "checklist": "spec/<task>.checklist.json",
  "completion": "all-checklist-items-verified"
}
-->

## 规格文档写作规则

- **规则规格与实现任务分开写。** `docs/rules/` 下的规格只描述游戏规则，不写函数名、代码文件路径或测试位置；引用其他文档时必须写文档路径。实现细节写在单独的任务说明里。
- **规则用 MUST / MUST NOT 表述**，避免“推荐”“可以”“逐步完善”这类软措辞。
- **“不包含”只列交给其他规格处理的主题。** 本规格自己定下的限制要写成正面规则（例如“速度档位只有三档”），不要放进排除清单。
- **改写或拆分文档后，逐条确认每一项属于哪一层**：规则、排除范围，还是本次任务。不要把任务里的“这次不做”带进规则文档。
- **每份文档写完后必须通读校验一次**，修正以下问题后再交给用户：
  - 文档内部自相矛盾；
  - 与 `docs/` 下其他文档冲突（发现冲突时，同步修改相关文档或明确说明）；
  - 与现有代码行为不符；
  - 验收条件有歧义或在某些情况下不成立。
- 汇报时列出校验发现并修正的问题。

## 文档改动流程

1. **定位**：按 `docs/README.md` §2.5 的五条问法判断内容归属，第一个"是"就是它该去的层；第 4 问成立时论证不进 `docs/`，第 5 问成立时内容属于代码、测试或 `tasks/`。
2. **对边界**：读目标文件头部的"层级 / 用途 / 读者 / 上游"行，确认新增内容不越界；越界时 MUST 写到相邻层并互加引用，MUST NOT 塞进现有文件。
3. **写**：遵守该层的书写约定（规则层 MUST / MUST NOT、内容层只给数值、设计层只写目标形态不做论证、实现层不重新定义规则）。
4. **同步**：按 `docs/README.md` §6 的变更联动表一次改完所有受影响文件。
5. **自检**：按 §2 该层的"完成判定"逐条核对，再按 §4 通读一次；不满足即视为未完成。
6. **不新建**：需要新文件时 MUST 先满足 §7 的四条准入条件，并同步更新 §3 索引与文件头部定位行。
