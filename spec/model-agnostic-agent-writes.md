# Model-agnostic agent writes

**Status** Approved ｜ **Checklist** `spec/model-agnostic-agent-writes.checklist.json`

## Request

「不指定特定模型， 修复这个问题」

Context: in `spec/pacify-fixed-dual-cost`, multi-agent work got blocked because (a) Orchestrator delegation prompts named concrete tools (`edit`/`create`) that the host-picked model did not expose, although a differently named edit tool existed; (b) a subagent reported "no edit tool" and stopped instead of using the edit tool it had; (c) `.github/authorization-scope.md` §3 has no Developer write row for `e2e/`, while §2 lets Developer write "清单涉及的实现与测试文件".

## Scope

1. `.github/agents/orchestrator.agent.md`: delegation prompts do not name concrete tools; if a role reports it has no write capability at all, re-dispatch once to a fresh instance with no tool-name constraint; if still blocked, stop and report the file and the exact error. A denied write is a permission decision: MUST NOT re-dispatch to write the same file; stop and report the file and the exact error (authorization-scope §1).
2. `.github/agents/developer.agent.md`, `designer.agent.md`, `verifier.agent.md`: use whatever file-editing tool the host exposes for the `edit` tool set, whatever its name or model; do not refuse because a specifically named tool is missing; report blocked only when no write tool exists or a write is denied (path + error, no shell workaround).
3. `.github/authorization-scope.md` §3: add `| Developer | e2e/ | true | true |`.
4. `.github/copilot-instructions.md` 权限: one sentence saying agents are model-agnostic and use the host's edit capability by function, not by tool name.
5. `docs/README.md` §6 row "验证流程/agent 门禁策略": check `spec/README.md` and `docs/tasks/00_task_template.md`, and change them only if they contradict.

## Out of scope

- Any `model:` frontmatter or other pinning of an agent to a model.
- Game rules, `docs/rules/`, gameplay mapping or other gameplay documents.
- `.github/model-tool-mapping.md` and `src/agentFramework/**` (the host does not enforce the in-repo mapping table).
- The duplicate `## 3.` heading in `authorization-scope.md`, and any other wording changes there.

## Key decisions

- Keep the frontmatter `tools:` sets unchanged. `tests/agent-contract.ts` requires them, and `edit` there names a host tool *set*, not a concrete tool.
- Prove the new `e2e/` row with MTM-04, which reads the real `authorization-scope.md` rows, plus `npx tsx tests/agent-contract.test.ts`.
- Validation: `npx tsx tests/agent-contract.test.ts` and `TEST_FILTER=MTM npx tsx tests/run-tests.ts` both exit 0.

## Conflicts / open questions

- Decided (Orchestrator): re-dispatch applies only when the role has no write capability at all. A denied write is a permission decision and is never re-dispatched for the same file; stop and report the file and exact error, consistent with `authorization-scope.md` §1 ("宿主拒绝某个操作时，报告原操作和错误；不换工具、路径或提权重试").
- `.github/copilot-instructions.md` §流程 step 5 ("必需工具不可用时，停止") stays as it is. The re-dispatch-once step comes before that stop and does not contradict it.
