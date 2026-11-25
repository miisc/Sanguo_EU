# ASSUMPTIONS — 本轮假设（均简单、可逆、不触及核心产品方向）

| ID | 假设 | 依据 | 可逆性 / 验证方式 |
|---|---|---|---|
| A1 | 用户点名的 `PRODUCT_GOAL.md` / `CURRENT_STATE` / `ASSUMPTIONS.md` 在仓库中不存在（`find` + `Glob` 全盘确认）。本轮在 `.workbuddy/autonomous-loop/` 初始化它们，内容从现有权威文档推导，不新定产品方向。 | 用户「使用合理、简单、可逆的假设继续推进」 | 删除该目录即可完全还原；不改动任何 tracked 源码 |
| A2 | `CURRENT_BIGGEST_GAP` = **可执行验证基线失效**：`npm test` 11 失败 + `typecheck` 7 诊断被长期当作「基线」豁免，导致产品「实际可运行状态」无法被证明，且每次 increment 的 Evidence 失去判据。 | 实测基线；`docs/tasks/21_remaining_gaps.md` `21.22` 自己登记该门禁「待核验」并要求「区分实现错误和过期测试」 | 若 Simulator 证明是生产缺陷，改判 Gap 并回到 Orchestrator 决策 |
| A3 | 11 个 UI 失败是**测试与 UI 脱节**，不是生产缺陷；不改 `src/` 产品代码。 | UI 源码与 E2E 均存在同名新路径控件 | **待 Simulator 独立实跑复核**；若发现真实产品缺陷则改判并切换 Gap |
| A4 | 修复测试时**不降低断言强度**（不把 `getByRole` 改成 `queryByRole` 放过、不删断言、不改期望数值来换绿灯）。 | `21.22` 明确要求 | Reviewer 逐用例核对 |
| A5 | 不需要 Planner / Designer：本 Gap 不改规则、不改产品行为、不改 API/存档契约、不新增规格；现有 `docs/rules/`、`README.md`、`e2e/mvp.spec.ts` 已足以作为判据。 | 工作流「existing Approved spec fits unchanged scope → Planner/Designer optional」 | 若后续 increment 触发规格/规则变更，重新调用 Designer |
| A6 | `Orchestrator` 不承担编辑；实现以 Developer 角色执行。Simulator 与 Reviewer 以**显式命名的 general-purpose 子代理**执行（载入完整对应 agent 文件、禁止委派、禁止编辑），作为 session-only fallback，符合 R1。 | `.github/agents/orchestrator.agent.md:22`、`spec/closed-loop-agent-workflow.md` R1 | 记录每次调用身份与返回 |
| A7 | 每轮 Evidence 存于 `.workbuddy/autonomous-loop/evidence/iter-N/`（外部/会话工件，非 tracked Markdown 报告）。 | 工作流 R2「Preserve raw stdout/stderr as addressable artifacts」 | — |
| A8 | 连续 3 轮同 Gap 无明显改善 → 停止该 Gap 并分析；「明显改善」以**实测数值**（诊断数、失败数、exit code）定义，不用主观描述。 | 用户指令 | — |
