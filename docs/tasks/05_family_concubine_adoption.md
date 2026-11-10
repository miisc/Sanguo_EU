# 任务：实现纳妾与收养

## 0. 基本信息

- 任务标题：实现纳妾与收养
- 负责人（agent/人）：GitHub Copilot
- 优先级：P1
- 目标分支：当前分支
- 状态：纳妾与收养已实现；E2E 门禁受既有基线失败阻塞

## 1. 追踪 ID（必填）

- 规则 ID（`R-*`）：`R-CHA-004`、`R-NPC-004`
- 交互 ID（`UI-*`）：`UI-PER-004`
- 动作 ID（`A-*`）：`A-PER-011`、`A-PER-013`
- 流程 ID（`F-*`）：`F-CHA-002`

## 2. 需求边界

- In-Scope（本任务必须完成）：玩家纳妾与君主收养命令；目标资格、关系门槛、关系唯一性和数量限制；人物当前家庭字段、家庭履历、人物关系、记忆及存档校验；人物详情入口。
- Out-of-Scope / Non-Goals（本任务明确不做）：出生/生育、教育重点、浪人家庭关系、战争迷雾持久报告。
- 依赖前提（文档或任务）：`rules/08_character.md` §9、`rules/06_npc.md` §9、`design/02_ui.md` §9.3、`design/04_actions.md` §43、§45、`design/05_flows.md` §12。

## 3. 输入与验收

- Given（初始状态/数据）：成年男性玩家人物已有在世正妻，且同城同势力有未婚合格女性；或玩家为君主且本势力有未满 16 岁的无养父母子女。
- When（执行动作）：玩家提交 `take-concubine` 或 `adopt-child`。
- Then（可判定结果）：妾室关系或养亲字段与唯一家庭履历原子更新；收养按规则更新双方关系；知情人物记忆序号递增；存档往返不变。
- 失败分支（至少 1 条）：年龄、性别、健康、婚姻、归属、驻地、好感、妾室数量或已有养父母任一条件不符时命令失败且状态不变。

## 4. 实现映射

- 目标代码入口：`src/simulation/liubiao196.ts` 家庭命令与记忆；`src/Liubiao196.tsx` 人物详情。
- 需要修改的状态字段：复用 `Person.concubineIds`、`adoptiveParentId`、`adoptionDate`、`familyHistory`、`personRelations`、`personMemories`。
- 影响的存档版本/迁移：无新增字段；v17 已覆盖所需状态。
- 需要同步的文档：`implementation/01_architecture.md`、`implementation/02_rule_map.md`、本任务记录。

## 5. 测试门禁（必填）

- 单元测试：`tests/liubiao196.test.ts` 覆盖成功、资格边界、唯一性、关系变化、记忆与存档往返。
- 集成/流程测试：`tests/liubiao196-ui.test.tsx` 覆盖人物详情入口。
- 回归测试：完整单测、类型检查、E2E。
- 自动化命令：
  - `npm run typecheck`
  - `npm test`
  - `npm run test:e2e`

## 6. 完成定义（DoD）

- 规则行为与文档一致（引用具体 `R-*`）：待验证。
- 测试全部通过：`npm run typecheck`、`npm test` 通过；`npm run test:e2e` 为 11/12，唯一失败是既有 `e2e/phase0.spec.ts` 初始暂停时钟断言。
- `02_rule_map` 状态、代码入口与测试入口已更新：是；`R-CHA-004` 整体仍待实现。
- `01_architecture` 差异记录已同步；本任务无字段变化，存档格式保持 17。

## 7. 结果记录

- 实际改动：纳妾和收养命令、家庭履历、双向关系、记忆、存档往返及人物详情候选表单已接入。
- 新增/更新测试：覆盖合格/不合格目标、妻妾独立与数量上限、收养日期/关系初值和上限、记忆及存档往返；UI 连续执行婚配、纳妾、收养。
- 发现的规则缺口：被俘状态和持久战争迷雾报告尚未建模；生育、浪人家庭关系和教育重点仍待后续任务。
- 补充任务记录：生育与教育重点另行完成。