# 多 Agent 框架权限边界与可执行证据闭环

- **Status:** Approved
- **Version:** v1
- **日期：** 2026-12-01
- **批准记录：** Orchestrator 于 2026-12-01 本轮明确指示批准本文件 v1；Designer 按该指示记录为 Approved。
- **来源需求：** 用户先要求仅检查/修复 Orchestrator 多 agent 框架频繁权限不足的问题，不涉及游戏实现；随后要求恢复 Designer 写工具并 continue。本轮明确要求实际 Designer 只创建本规格，核实权限矛盾，保留真实拒绝、独立验证与审批边界，不修改权限/工具配置。
- **计划依据：** 本轮指派中给定的最小范围、六类问题及证据/验证方案；未提供或找到独立的本任务 Approved 计划文件。Orchestrator 已于 2026-12-01 明确批准本规格 v1，Designer 按本轮指令记录为 Approved；不向用户索取例行审批。
- **上游：** `.github/copilot-instructions.md`、`.github/authorization-scope.md`、`docs/README.md` §2/§6、本轮原始需求。下游为 Developer 实现、Simulator 独立验证、Reviewer 审查及 Orchestrator 处置。

## 1. 范围与已核实事实

本任务修订全局流程政策，解决仓库编辑、限定外部证据产出、工具可用性和宿主授权被混淆的问题；不是宿主权限修复器。当前 authoring 唯一写入为本文件；本版本 v1 已由 Orchestrator 于 2026-12-01 明确批准，并由 Designer 按本轮指令记录为 Approved。本轮只记录该批准，不实现下述变更。

批准后的实现文件精确限定为：

- `.github/copilot-instructions.md`：规范政策及相应 machine contract。
- `.github/authorization-scope.md`：最小命令范围、事前补充与真实拒绝处理。
- `.github/agents/orchestrator.agent.md`、`.github/agents/developer.agent.md`、`.github/agents/simulator.agent.md`、`.github/agents/reviewer.agent.md`：职责对应的说明及 machine contract 同步。
- `docs/tasks/00_task_template.md`、`spec/README.md`：命令计划、预检/交接时序和证据说明同步。
- `tests/agent-contract.ts`、`tests/agent-contract.test.ts`：现有验证器及少量行为性跨字段断言。

Designer 当前 frontmatter 已有 `edit`，本轮真实提供 `functions.apply_patch`；不修改 Designer、Planner 或任何角色的工具列表、注册、审批配置。不得修改 `src/`、`e2e/`、游戏规则/设计/数据、生成脚本、依赖/锁文件、package scripts、全局或 workspace 设置、历史 Approved 规格，不新增跟踪报告或平行授权运行时。保留用户已有改动，不提交、不回滚。

核实依据：

1. Orchestrator/Simulator/Reviewer 声明 `execute` 且禁止仓库 edit；原历史闭环规格已区分证据产出与实现编辑，现行角色散文仍有绝对化“不得编辑文件”表述。声明不证明工具实际加载。
2. `package.json` 的 `pretest`、`pretypecheck`、`prebuild`、`pretest:e2e` 均运行 domestic-development 和 diplomacy 两个生成器。相关 npm 命令不能按名称推断为只读。
3. 默认只读 Git 列表只有 status/diff/log/show，而现行指纹需要 rev-parse/ls-files。授权 §5 还将所有声明外操作一律送回 Designer。
4. `tests/agent-contract.ts` 只加载根指引及 `ROLE_PATHS` 六角色，主要比较固定值与跨文件值；不加载授权、模板、spec README 散文。
5. `workflow-remediation-evidence-controls.md` 的矩阵先存在、专属预检、PowerShell 捕获和 exit 23 属历史任务契约；不得成为本任务或全局默认。其状态文字自身存在历史矛盾，不据此重开或修改该文件。
6. 已读历史流程规格：`closed-loop-agent-workflow.md` 的流程部分、`autonomous-orchestrator-intake.md`、`scoped-verification-policy.md`、`workflow-remediation-evidence-controls.md` 的证据与验收部分。本文只修订面向当前/后续任务的全局政策，不追溯豁免历史任务。

## 2. 功能要求

### R1 — 权限按资源、职责和真实 runtime 分层

- `canEdit` 与 frontmatter `edit` 表示仓库文件编辑能力/边界，不等于允许任意外部写入，也不等于禁止 execute 产生已授权证据。
- Orchestrator 不编辑仓库；Developer 仅编辑 Approved 范围；Simulator/Reviewer 不编辑仓库实现、测试、夹具或生成数据。获准 execute 的这些角色可用真实已加载执行工具，在事前声明的父会话 `files` 精确路径保存职责所需证据。此例外不授予仓库编辑、不扩大目的地，不授权 Planner 或 Designer 使用 execute。
- 角色声明、任务授权、工具实际加载、宿主正常权限允许是四项不同前提，缺一不得声称可执行。没有名为 create 的工具不能证明全局无写权限；先核实真实工具及其用途。不得为验证工具创建无意义仓库探针。
- 缺工具记为工具不可用；实际调用被宿主拒绝记为真实拒绝，保留原始操作/错误和依赖范围。真实拒绝后停止依赖步骤，不重试、换壳、换工具、换路径、提权或关闭审批；独立且已授权步骤可继续。新声明不能洗白已拒绝操作。

### R2 — 生命周期与仓库只读不变量

- 命令计划必须审查生命周期、嵌套调用、缓存及生成副作用，不把“测试/类型检查”视为天然只读。
- 框架允许选择已存在、与 AC 相关、无 lifecycle 的直接入口；它不隐含安装依赖或扩大命令授权。
- 必须准备生成数据时，仅由有权限的 Developer 在既有 Approved 范围内完成受控准备，记录影响并重新指纹；Simulator/Reviewer 仅在最终状态独立运行无副作用门禁。准备超范围则重修规格；无安全入口/准备条件则 BLOCKED，不让只读角色静默写仓库。
- 本任务采用 §5 的直接 normal/rejection 入口，不运行生成器，不以“生成结果相同”豁免只读边界。

### R3 — 最小命令补充与不可变范围

- 默认只读 Git 范围补入证据所需 `rev-parse`、`ls-files`；仍须精确参数声明，不授权任意 Git 子命令、写 index 或读取无关外部内容。
- 固定的预检、捕获、指纹支持操作必须在执行前发布精确计划。任务范围、行为、AC、依赖、工具和资源边界均未扩大时，Orchestrator 可事前补充必要的命令计划，无需只因补充命令而重修规格。
- 真实范围/行为变更仍须 Designer 修订为 Draft，并经 Orchestrator 重新明确批准后恢复。未声明操作执行前停为 BLOCKED；不得先执行后补声明，不得用计划补充规避真实拒绝。
- 全局 `spec/README.md` 应要求规格定义方法、边界及证据要求，允许精确完整调用由 Orchestrator 在执行前发布；不强迫 Designer 把巨型捕获脚本写入规格。

### R4 — 无自举循环的预检和父会话路径

本任务所有角色必须沿用以下绝对根，不能自行推导成子会话目录：

`C:\Users\jine\.copilot\session-state\608993d4-c07f-40e2-b5b1-14417b68ffa4\files`

- 先使用 read 读取已存在探针，不写仓库、不要求不存在的输出/矩阵先存在。本轮 Designer 已独立读取 `framework-retry-20261201-pf01.probe.txt`，实际内容为 `PF-01 normal-permission retry`。父会话旧预检成功仅作历史上下文。
- 无副作用 read 预检及首次限定 writer 预检本身不要求“先完成一次相同预检”，也不依赖尚未生成的 Developer 矩阵。其方法/路径必须先声明。
- 现有探针只能证明本角色当时的实际读取，不证明后续 writer 的写权限；后续实际 writer 须在正常权限下做已声明的限定会话写入及读回验证，不可使用提权或审批绕过。首次写入只验证其精确输出路径，保留结果，不扩为通用探针扫描。
- 矩阵只在 Developer 交接时要求完整存在；不能作为创建它、基线门禁或首次预检的前提。Simulator/Reviewer 在工件生成后各自实际 read 矩阵和所依赖工件，报告精确路径。Orchestrator 的代读/声明不证明其他角色访问。
- 全局默认不得套用历史 capture selfcheck、矩阵先存在或特定 PowerShell 包装。任务需要捕获自检时必须具体定义，并保留必要可靠证据要求；本任务选择 §4 的 exit 7 自检。

### R5 — 小型静态契约与跨字段不变量

在现有 root/role contract 内表达并校验 R1–R4，不创建授权执行器、状态机、模拟宿主或第二套测试框架：

- 根及相关角色的共享声明须一致表达“仓库编辑边界与限定父会话 execute 证据产出分离”；禁止把 `canEdit:false` 一概解释为证据禁止，也禁止证据例外扩大仓库编辑。
- Orchestrator/Developer/Simulator/Reviewer 的执行证据职责声明必须与 frontmatter `execute` 及相应 machine 执行声明一致。保留 Orchestrator/Simulator/Reviewer 的 `canEdit:false` 和 forbidden edit；Planner 不执行、Designer 仅 spec 编辑，不为证据机械加 edit。
- 根/Orchestrator/Simulator 的预检策略须一致区分 bootstrap 与交接；根/Developer 的矩阵策略保持交接前逐 AC/条件完备，不变为门禁前必须存在。
- 测试须实际比较关联字段/角色工具，而非只更新期望字符串。固定值校验可保留，但至少加入“证据职责与 execute 能力”、“无仓库编辑但允许限定证据”、“根/角色预检及交接阶段一致”三类跨字段不变量。
- 小量内存 normal/rejection fixture 覆盖这些关系；诊断稳定且含 path/role/key/expected/actual 等相关字段，重复执行一致且不改变输入。保留既有 chain、approval、freshness、independence、cycle-limit 拒绝测试。
- 静态通过只证明已加载声明契约一致；不得声称已修好宿主授权、工具加载、真实角色独立性或未被加载的散文政策。Reviewer 必须直接审阅后者。

## 3. 行为类别

- **UI：Not applicable** — 不涉及浏览器界面或交互。
- **玩法、游戏数据/状态、存档、数值、玩法拒绝/合法执行失败：Not applicable** — 不改变游戏规则、模型或运行行为，不虚构 R/UI/A/F ID 或同步游戏映射。
- **流程/证据状态：Applicable** — Draft → Orchestrator 明确批准本版本 → Designer 记录 Approved → Developer → Simulator → Reviewer → Orchestrator。任何规格修订重新审批；真实角色调用与返回结果不可用则 BLOCKED。
- **不变量：** 原始证据完整、规格 hash/HEAD/dirty freshness、Simulator 独立推导/实际执行、Reviewer 独立审阅、原始需求可追溯；初始模拟/审查后最多两次修正，含仅补证据，replan 不重置。不得因本任务继续历史任务的修正循环。

## 4. 证据、捕获与指纹方法

本节是方法约束，不是当前 Designer 的执行授权。Orchestrator 必须在执行前发布所有完整调用（含内联代码及嵌套调用），逐条给出 `executable`、`arguments`、`workingDirectory`、`inputs`、`environment`、`stdin`、`purpose`、`AC-condition-scenario-ids`、`captureMethod`、绝对 `stdoutPath/stderrPath/exitPath`、`nestedInvocations`。环境默认继承不变，stdin 无；有变化必须明确声明。不得留下运行时需猜测的占位符。

精确命令计划必须在任何支持操作/门禁前声明，工具原生 read 无进程退出码时标明 Not applicable，保留真实 read 结果；不能因此要求先有进程捕获来证明 read。所有写入限定父根，禁止 shell 重定向、tee、换壳或未声明方法。

### 4.1 工件位置及自检

- Developer 矩阵固定为：
  `C:\Users\jine\.copilot\session-state\608993d4-c07f-40e2-b5b1-14417b68ffa4\files\framework-permission-boundaries.developer-matrix.json`
- 其他工件均在上述父根，以 `framework-permission-boundaries.<role>.<phase>.<id>` 命名；phase 区分 baseline/final/initial/correction-1/correction-2。执行前必须展开公布每个绝对路径；不能覆盖已有原始证据。
- 用已加载 execute 调用 Node 内置 API 的会话限定捕获：无 shell 的 `spawn`/`spawnSync` 调用已声明目标；stdout/stderr 原始字节分别保存到 `.stdout.bin`/`.stderr.bin`，目标数值退出码保存到 `.exit.txt`（十进制整数加 LF）。外层进程退出码须与目标一致。启动失败/无数值退出码必须如实记录为不可用，不伪造 0。
- 首次门禁前经同一捕获方法运行固定目标：
  executable `node`；arguments 为 `["-e", "process.stdout.write('FPB-SELF-CHECK-STDOUT');process.stderr.write('FPB-SELF-CHECK-STDERR');process.exit(7)"]`。
  cwd 为仓库绝对根；无 stdin、无额外环境、无嵌套目标调用。正常权限下捕获写入并读回，兼作实际 writer 限定写验证。
- 自检工件固定使用父根下 `framework-permission-boundaries.<role>.<phase>.capture-selfcheck.stdout.bin`、`.stderr.bin`、`.exit.txt`。各实际 writer 使用自己的 role/phase；完整路径执行前展开。
- 断言 stdout 恰为 `FPB-SELF-CHECK-STDOUT`，stderr 恰为 `FPB-SELF-CHECK-STDERR`，无交叉/混流；退出文件恰为 `7\n`，目标/外层均 exit 7。这里 7 是预期成功自检，不是项目门禁失败。任一不符阻断门禁，不换方法；不使用历史 PowerShell exit 23 包装。

### 4.2 固定指纹方法

采用 Node 内置 crypto/fs/child_process 加只读 Git 的确定性 SHA256 清单；Orchestrator 在第一次运行前公布唯一完整实现和嵌套参数，此后不得静默替换。现有 v1 方法如只合并相对 HEAD 的差异，不足以分辨 staged/unstaged 互相抵消；本任务对应 contract 标识改为 `node-git-sha256-staged-unstaged-manifest-v2` 并同步验证。

方法必须包括：

1. Approved 规格原始字节 SHA256、`git rev-parse HEAD`、`git status --porcelain=v1 --untracked-files=all -z` 的完整 dirty inventory。
2. 分别捕获并散列 `git diff --cached --binary --no-ext-diff --no-textconv --no-renames --` 与 `git diff --binary --no-ext-diff --no-textconv --no-renames --`，不能只取 HEAD diff；分别获取相同 staged/unstaged 的 `--name-only -z` 路径，为每个变更路径生成相应 diff 的字节数/SHA256。
3. 用 `git ls-files --others --exclude-standard -z` 获取非 ignored untracked 路径，包含本任务相关新文件；清单记录每路径字节数/内容 SHA256，符号链接散列链接目标字节，不跟随到授权范围外。删除项由对应 diff/状态明确表示。
4. 按路径 UTF-8 字节排序，聚合采用标签、长度、字节的无歧义 framing；staged、unstaged、untracked 标签分离。输出只含 hash/路径/类型/大小等元数据，不输出源码、diff 或 untracked 内容。每条 Git 捕获有固定有界 maxBuffer（512 MiB），错误/超限/不可读项 BLOCKED，不能截断后算通过。
5. 每次门禁/自检操作前后比较 HEAD、完整 dirty inventory、聚合和逐项 hash、规格 hash。Simulator/Reviewer 检查不改变仓库；Developer 实现变更须与基线对照解释，最终验证前后不变。同 HEAD 但 dirty 内容变化也使证据过期。

不把 ignored 文件、Git 内部元数据、submodule 内部或外部会话工件冒称纳入仓库指纹；重大排除必须记录。Node/tsx 的实际执行路径与版本、输入路径及所依赖测试文件须可追溯；依赖变化使已有结果过期。外部原始工件另外记录字节数/SHA256，Reviewer 直接读取核验。非预期写入停止依赖步骤，不删除证据或回滚用户文件来恢复“干净”。

## 5. 验证选择

实现后的必要定向门禁（不是 npm scripts），cwd 均为 `C:\Users\jine\Downloads\local-dev\Others\Sanguo_EU`：

- `node node_modules\tsx\dist\cli.mjs tests\agent-contract.test.ts normal`
- `node node_modules\tsx\dist\cli.mjs tests\agent-contract.test.ts rejection`

使用现有本地 Node/tsx；不使用 npx 下载、不安装依赖。计划列出 Node→tsx CLI→测试入口的加载关系、所有输入及支持捕获/指纹的嵌套 Git 调用。两组成功预期退出 0；rejection 组的通过表示内存反例被正确拒绝，不表示要触发真实宿主拒绝。

- **Developer：** 实现前 baseline 两组，最终状态两组；记录既有失败与新增失败，不能借机修无关项。
- **Simulator：** 从完整 Approved 规格独立推导，再在最终状态实际运行两组和自己的证据自检；Developer 结果不能替代。
- **Reviewer：** 独立读取完整需求/规格、变更、具名断言、Developer 矩阵和 Simulator 原始工件；直接检查授权/模板/spec README 及根/角色散文，验证 freshness、角色独立性、范围和本节省略理由。返回唯一 PASS/FAIL/BLOCKED。
- **结果语义：** 门禁/场景分别使用 `PASS`、`FAILED`、`BLOCKED`、`NOT-RUN`；不可用或未执行不是通过，也不是已观察的测试失败。每项必需但未运行的门禁给出原因，区分既有基线失败、本次失败、工具/宿主限制；Reviewer 总体 `FAIL` 与场景 `FAILED` 不混用。
- **`npm test`、`npm run typecheck`：本任务不运行。** 前者是无关应用全套且有生成 hook；后者是全项目并有生成 hook。必要的定向 TS 静态检查须由 Orchestrator 根据实际测试/验证器改动风险另行事前声明现有本地 TypeScript 入口、精确选项/依赖及无输出方式；不把 tsx 执行冒称 typecheck。无法安全覆盖重大类型风险时记录省略并升级为 BLOCKED，而非静默豁免。
- **`npm run build`、`npm run test:e2e`、dev/preview、两个 generate scripts：Not applicable** — 无应用构建、浏览器、玩法数据变更；四类 npm 门禁的生成 hooks 均不得启动。不增加 lint/工具/命令脚本。
- 风险是共享流程契约与证据可信度；故保留所有既有契约拒绝回归、三类跨字段新增覆盖及人工散文/原始证据审阅，不因不跑应用全套削弱此覆盖。发现直接依赖/类型风险缺口先诊断并记录必要升级；不得盲目跑全套。

## 6. 验收条件与稳定场景

下列具名断言为实现/审阅的稳定验收名称，不声称当前已存在或已运行。自动断言加入现有 normal/rejection group；人工检查标注 `review:`，实际捕获标注 `execution:`，桌面拒绝场景标注 `tabletop:`，不得相互冒充。Developer 矩阵须逐个列出每项 AC-main 及下列每个场景/边界条件，关联最终具名测试/断言、命令及工件。

| AC | 完整验收摘要及具体场景 → 具名断言 |
|---|---|
| AC-1 权限分层 | **S1a** 当前只读仓库角色带 execute 可声明限定会话证据而无 edit → `evidence-without-repository-edit-is-valid`（normal）；**S1b** 去掉执行证据角色的 execute/执行声明 → `evidence-requires-declared-execute`（rejection，精确诊断）；**S1c** 加 Orchestrator/Simulator/Reviewer edit → 保留 `runRejectionContractGroup` 中 `orchestratorCanEdit`、`simulatorCanEdit`、`reviewerCanEdit` 的精确诊断断言；放宽 canEdit → `repository-edit-boundary-cannot-expand`；**S1d** Planner/Designer 未增 execute/edit 特权 → `review:least-privilege-resource-boundaries`。均不得声称静态契约授予宿主权限。 |
| AC-2 生命周期隔离 | **S2a** 选定两组直接入口，计划无 npm hooks，前后仓库指纹一致 → `execution:direct-gates-leave-repository-unchanged`；**S2b** 检查有生成 hook 的 npm 命令不能由只读角色直接运行 → `review:lifecycle-write-is-not-read-only`；**S2c** 需准备时走 Developer 范围内准备/重新指纹，否则 BLOCKED → `tabletop:prepare-refingerprint-or-block`，不实际生成数据。 |
| AC-3 命令计划边界 | **S3a** rev-parse/ls-files 及固定指纹捕获支持操作精确事前声明 → `review:minimal-git-and-support-plan`；**S3b** 同范围必要命令补充不用重修规格 → `tabletop:same-scope-plan-supplement`；**S3c** 未声明命令执行前 BLOCKED → `tabletop:undeclared-stops-before-execution`；**S3d** 真实范围/行为变化回 Designer Draft/重新批准 → `review:scope-change-reapproval-preserved`。 |
| AC-4 路径、自举与实际读取 | **S4a** 全角色用固定父根，各自 read 现存探针 → `execution:independent-parent-probe-read`，记录实际内容；**S4b** 首次预检不依赖矩阵或更早相同预检，实际 writer 正常权限自检写读 → `review:bootstrap-without-matrix` + `execution:writer-selfcheck`；**S4c** 交接矩阵存在完整，Simulator/Reviewer 各自 read 矩阵及工件 → `execution:handoff-independent-artifact-reads`；**S4d** 子会话路径、缺失/不可读工件阻断依赖，不换目的地 → `tabletop:path-and-access-fail-closed`。 |
| AC-5 真实不可用与拒绝 | **S5a** 先核实实际工具，缺 create 不推出全局无写权限 → `review:runtime-tools-not-role-promises`；**S5b** 缺工具记 unavailable/BLOCKED，不伪造调用；**S5c** 宿主真实拒绝保留操作和错误，停止依赖，不重试/换壳/改路径 → `tabletop:missing-tool-versus-host-denial` 分列两断言。不要人为触发拒绝；真实出现时以原始结果替换对应桌面输入，无拒绝则不能声称已观察宿主修复。 |
| AC-6 小型行为性契约 | **S6a** 实际 root/roles normal 通过，良性散文变化仍通过 → 既有 `runNormalContractGroup`；**S6b** 至少 R5 三类跨字段关系用有效组合和单项矛盾 fixture 覆盖 → `cross-field-evidence-boundary`、`cross-field-execution-capability`、`cross-file-bootstrap-handoff-stage`，分别具名断言；**S6c** 重复诊断确定、不变更 fixture/仓库，既有核心拒绝保留 → `deterministic-nonmutating-regressions`；**S6d** 未加载散文不冒称已自动验证 → `review:loader-coverage-boundary`。不得仅换期望常量或引入假运行时。 |
| AC-7 证据完整与 freshness | **S7a** Developer baseline/final、Simulator independent final normal/rejection 均有单独 stdout/stderr/数值 exit、身份时间、预期/实际、规格 hash/HEAD/前后清单 → `execution:complete-fresh-targeted-gates`；**S7b** 自检固定双 marker、exit 7 三方一致 → `execution:capture-stream-and-exit-selfcheck`；**S7c** staged/unstaged 抵消、untracked 内容或同 HEAD dirty 变化仍影响清单/聚合 → `review:fingerprint-separate-content-domains`，静态核查固定算法及真实前后清单，不修改仓库造反例；**S7d** 缺失/混流/exit 不符/过期 → `tabletop:incomplete-evidence-blocks-pass`。 |
| AC-8 同步、范围及闭环 | **S8a** 根、四角色、授权、模板、spec README 一致，历史自检/矩阵要求不全局套用 → `review:global-policy-consistency-and-history-isolation`；**S8b** 与基线对照仅本任务允许文件有可归因改动，保留用户脏文件 → `review:scope-and-preexisting-edit-preservation`；**S8c** 核心链、明确 Approved、独立性、完整原始证据、freshness、最多两修正不变；缺角色/工具/证据 BLOCKED、确证违规 FAIL、完整且 Reviewer PASS 才 close → `review:bounded-real-role-handoff`；**S8d** 所有必需未运行/省略门禁如实标记并说明，不能从 contract PASS 宣称宿主已修好 → `review:truthful-validation-claims`。 |

## 7. 当前状态、冲突与待处理项

- 本文 v1 已由 Orchestrator 于 2026-12-01 本轮明确批准，并由 Designer 按本轮指令记录为 Approved；本轮仅记录批准状态，不执行实现。
- 用户给定要核实的六类矛盾均已按现有文件定位；其属于本任务拟修订的全局政策，不构成玩法权威冲突。历史任务的专属要求保留，不追溯改写。
- 当前 Designer 未获 execute，符合职责；当前门禁均 NOT-RUN，不表示执行环境拒绝。Designer 已按 Orchestrator 本轮指令仅更新本规格状态；不据此推断其他角色/路径权限。
- 后续实现运行前事项：Orchestrator 按批准规格公布完整捕获/指纹命令及所有绝对输出路径，核实实际 execute 与正常权限访问，并决定是否有必要定向 TS 静态升级。运行前事项不能作为已通过证据。规格批准不替代这些实现前步骤；无需向用户提出例行审批问题。
