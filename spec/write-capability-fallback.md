# Write-capability fallback policy

**Status: Approved**

## Request

Implement the user's approved Option 2 for missing host edit capability: check actual capability before substantive work; if absent, allow one fresh same-role retry with the explicitly selected fallback model. Permission, content, and approval denials are not capability failures and must not trigger retries or workarounds.

## Scope

- Update the existing root and Designer/Developer/Verifier role contracts and their contract tests for the early capability check, missing-capability report, and one-retry boundary.
- Use `gpt-6-luna` for the one Designer/Developer fallback retry and `gpt-6.1-sol` for the one Verifier fallback retry. Normal runs inherit host model selection.
- Report `TOOL_CAPABILITY_MISSING` with role, intended paths, actual tool inventory, and requested/actual model when observable. A create-only capability does not count when editing existing files is needed.
- Ensure mutation tests detect removal or weakening of the early-check/retry and denial policies. Tests validate repository policy declarations; they do not claim to prove host dispatch behavior.
- Synchronize only applicable files named by `docs/README.md` §6. Require parent-session evidence of requested versus `firstDispatched` model for any claimed explicit-model probe.

## Out of scope

No runtime wrappers, new agents, model pins/frontmatter, automatic routing of user-invoked Discovery, shell workaround, or expansion of role authorization in this design invocation. The approved task explicitly includes implementing the role policy and contract tests. Discovery remains user-invoked and does not trigger automatic rerouting.

## Key decisions

- Check the real exposed tool inventory before substantive work, without trial calls using invalid tool names. Any supported editor is acceptable; edit-existing-file capability is required when the intended path already exists.
- Orchestrator retries exactly once in a fresh instance of the same role only for `TOOL_CAPABILITY_MISSING`. Stop if the retry still lacks edit capability or the explicit model is unsupported.
- Never retry or work around permission/content/approval denials. Do not claim a model override was honored based on role text or a self-reported model; compare host log `requested` and `firstDispatched` values.
- Keep contract tests scoped to enforceable in-repository declarations and policy mutations, not claims about host execution.
- Keep a brief explainer/implementation notes and a three-question self-check in this task spec only; do not repeat them in agent role instructions.
- Parent-verified host probe: `subagent.started` at `2026-12-10T04:37:42.206Z` reported model `gpt-6-luna`, `taskModelSource=task_argument`, and `modelSelectionSource=explicit_override`; `subagent.completed` at `2026-12-10T04:39:08.530Z` reported `firstDispatchedModel=gpt-6-luna` and `explicitModelOverride=gpt-6-luna`; the editor `apply_patch` created the Draft task artifacts. This demonstrates only this explicit launch, not universal Fusion override reliability or automatic failover. The user did not ask to pin normal models. No runtime permission changes or denial bypass.

## Implementation notes and self-check

The policy applies at the role/workflow boundary: inspect the actually exposed editing capability before substantive work, distinguish a missing capability from a denied write, and constrain fallback retries to the approved single same-role case. Contract tests can guard repository instructions and policy declarations; they cannot guarantee host tool availability, permission enforcement, or model dispatch.

1. Did each affected role check its actual exposed editor against the intended paths before substantive work?
2. Is exactly one fresh same-role retry limited to `TOOL_CAPABILITY_MISSING`, with denials stopping without workaround?
3. Do contract tests enforce the repository policy without claiming to prove host execution or model dispatch?

## Conflicts

This approved policy supersedes only the fallback detail in the previously Approved `spec/model-agnostic-agent-writes.md` §Scope 1 / Key decisions, which permits a retry without a tool-name constraint but does not specify a model. Normal model-agnostic operation and its other scope remain unchanged. Do not edit that prior spec.
