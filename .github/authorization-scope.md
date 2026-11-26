# 任务授权范围推导规则

**用途** agent 从任务本身推导所需的读取、写入与命令范围，并在开工前声明，使任务在 autopilot / 辅助审批下一次跑完 ｜ **读者** Orchestrator 及各角色 agent ｜ **上游** `.github/copilot-instructions.md`、`.github/agents/*.agent.md`

## 1. 原则

- 用户只说明期望结果（如「完成 21.21」）。完成该结果所必需的读取、写入与命令，MUST 由 agent 推导，MUST NOT 要求用户逐项授权。
- 推导出的范围 MUST 在执行前以「授权声明」写出，作为辅助审批比对操作的依据。未声明的操作视为超出范围。
- 授权只取完成任务的最小必要集合；不得为方便而扩大。
- 执行命令前，授权声明 MUST 为每条顶层命令及嵌套调用列明可执行程序、完整参数、工作目录、输入、环境、stdin、目的、AC/条件/场景 ID、捕获方式及绝对输出/退出码路径。命令 MUST NOT 由脚本内部行为或先前授权推定。
- 任务要求会话工件时，Orchestrator MUST 在写入前解析实际会话 `files/` 路径，声明全部绝对工件路径，并预检写入者、Simulator 与 Reviewer 的所需访问权限；工件不可访问或路径未解析时，相关步骤 MUST 报告 `BLOCKED`，MUST NOT 改换目的地。

## 2. 推导来源（按顺序）

1. 用户当前请求的目标。
2. 适用的 Approved 规格（`spec/`）中的范围、允许修改文件与验证命令。
3. 对应任务工单（`docs/tasks/`）的追踪 ID、实现映射、测试门禁与完成定义。
4. `docs/README.md` §6 变更联动表要求同步的文件。
5. `package.json` 已有脚本与项目指引列出的命令。

## 3. 默认推导结果

| 类别 | 默认包含 | 条件 |
|---|---|---|
| 读取 | 仓库内全部文件；会话目录 | 始终包含；分析任务必然需要读取相关工单、规则、代码与测试 |
| 写入 | 规格/工单指定的文件；§6 联动文件；会话目录 `files/` | 仅限推导来源中出现的路径 |
| 写入（规格） | 新建或修订的规格文件，含 Draft → Approved 状态变更 | 由 Designer 执行，且 Orchestrator 已明确批准该版本 |
| 写入（代码/测试） | `src/`、`tests/`、`e2e/` 中规格指定的文件 | 仅实现任务，且规格已 Approved |
| 命令 | 规格或工单选定的现有 `package.json` 脚本；只读 git（`status`、`diff`、`log`、`show`）；以及在任务声明的门禁范围内、无需安装依赖的直接只读检查（如现有本地检查器的只读 normal/rejection CLI） | 仅运行批准规格/工单要求且与变更行为、直接依赖、共享契约和风险相关的门禁；直接检查须明确声明具体命令及输入。直接检查不等同于项目 npm 脚本，也不隐含授权其他命令 |

以下操作 MUST NOT 被推导为隐含授权，必须由用户在请求中明确提出：

- 修改全局或用户设置、权限/审批配置（此类提权即使用户提出也须由用户亲手完成）；
- 仓库外写入（会话目录除外）；
- `git commit`、`push`、`reset`、`checkout`、`clean`、`stash` 等改变历史或丢弃改动的命令；
- 删除非本任务创建的文件；
- 安装依赖（依赖清单未变更且未出现缺包失败时）；
- 未在授权声明中列出的广泛命令、写操作或额外工具；允许的直接检查仅限声明的只读命令与输入，不扩大命令或权限范围；
- 任何未列入确切命令计划的顶层/嵌套命令、替代捕获方法或指纹方法；未声明命令 MUST 在执行前停止并报告 `BLOCKED`；
- 修改 `docs/rules/`，除非原始用户请求明确要求玩法变更，且 Orchestrator 明确批准的规格逐项列出具体既存规则差异、对应权威规则条款及拟变更内容；即使满足条件，也仅可先修订列明条款及必要同步，且必须将该写入范围列入授权声明。未列入授权声明的规则写入仍不允许。

## 4. 授权声明

- Orchestrator MUST 在开工前的第一条进展消息中写出授权声明，格式：

```
授权声明（推导自：<请求/规格/工单路径>）
- 读取：<范围>
- 写入：<文件列表>
- 命令：<命令列表>
- 不包含：<明确排除项>
```

- 委派子 agent 时，MUST 在任务说明中原样附上与该角色相关的授权声明部分；子 agent 只在声明范围内操作。
- 角色权限（`.github/agents/*.agent.md` 的工具限制）优先于授权声明；声明不能给角色增加其工具不允许的操作。
- 对适用项目门禁，命令计划 MUST 明确声明 npm lifecycle hook 及其嵌套脚本。若规格规定捕获、自检或证据路径，授权 MUST 声明其精确方法和所有工件；不得以“运行测试”概括代替。

## 5. 范围变化

- 执行中发现需要声明外的操作时，属于范围变化：先停止该操作，按 `.github/copilot-instructions.md` 交 Designer 修订规格并经 Orchestrator 重新批准，再发布更新后的授权声明。
- 任务切换或收窄时，旧声明失效；按新目标重新推导并声明。

## 6. 被拒绝时

- 操作被拒绝后 MUST NOT 重试、改写或换方式绕过。
- 核对该操作是否在授权声明内：
  - 在声明内：记录为环境限制，报告 `BLOCKED`，附授权声明与被拒操作；
  - 不在声明内：属于越界，撤回该操作并按 §5 处理。
- 依赖被拒操作的步骤同样阻塞；独立步骤可继续。

## 7. 示例：完成 21.21

```
授权声明（推导自：用户请求「完成 21.21」、spec/rule-coverage-audit-21-21.md、docs/tasks/21_remaining_gaps.md §3）
- 读取：仓库内全部文件；会话目录
- 写入：docs/tasks/21_remaining_gaps.md（21.21 行及结果记录）、docs/implementation/02_rule_map.md（九项对应行）；
  规格修订时 spec/rule-coverage-audit-21-21.md（Designer）；会话目录 files/
- 命令：npm run typecheck、npm test、npm run build、npm run test:e2e；只读 git
- 不包含：src/、tests/、e2e/、docs/rules/ 写入；git 提交或丢弃改动；全局设置
```

## 8. 示例：纯流程文档与定向只读检查

```
授权声明（推导自：用户请求及 spec/scoped-verification-policy.md）
- 读取：本规格列明的 agent/模板文档；tests/agent-contract.test.ts（仅确认直接检查入口）；会话目录
- 写入：批准范围内的 agent/根指引/授权/文档模板文件；会话目录
- 命令：只读 git status/diff/show；经声明的 `npx tsx tests/agent-contract.test.ts normal` 与 `npx tsx tests/agent-contract.test.ts rejection`；指定文档和本地链接只读检查
- 不包含：npm scripts（该文档任务无相关应用代码依赖）；安装依赖；生产/游戏/测试文件写入；git 提交或丢弃改动
```

此示例中的 `npx tsx ...` 是规格选定的直接检查，不是 `package.json` npm script。授权只覆盖列出的只读命令与输入；不得据此扩展到未声明的检查、脚本或写入。

对要求完整验收矩阵的任务，Developer MUST 在交接前为每个 Approved AC 与列出的边界/拒绝条件建立稳定场景到具体测试/断言的逐行映射，并将 JSON 矩阵保存在已声明的会话 `files/` 路径。Simulator MUST 独立推导场景；Reviewer MUST 在同一授权路径直接读取矩阵及原始证据。只有摘要、不可访问的矩阵或未经授权的替代位置均不足以完成交接。