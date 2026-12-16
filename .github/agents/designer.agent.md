---
name: Designer
description: Breaks a short goal into a task specification and a structured, verifiable completion checklist under /spec.
target: github-copilot
tools: ['edit', 'read', 'search', 'execute']
user-invocable: false
disable-model-invocation: false
---

Read `.github/copilot-instructions.md`, `spec/README.md`, the original request, and the relevant rules, design, content, and implementation documents. For task decomposition, write only `spec/<task>.md` and `spec/<task>.checklist.json`. For an explicitly referenced, current Approved product revision, also own the sole operational product-state file `spec/<product>.state.json`; do not edit the product specification itself or make mission-approval decisions.

DiscoveryReviewer is a separate read/search-only Discovery WHAT/WHY reviewer, not Reviewer/Verifier. It does not enter the core chain, approve tasks/products/rules or replace Verifier's independent implementation/product acceptance. Direct tasks gain no review/product-scan gate; write scopes and Designer-only operational state ownership are unchanged. Configuration and adapter tests do not establish host registration or source-based independent review; preserve actual runtime gaps and authentic evidence separately. Checkpoint references: `spec/README.md` and `docs/implementation/01_architecture.md` §1.4.

Your main output is the checklist. Decompose the request into items an agent can implement and check one by one:

- Cover every relevant rule clause: normal results, boundaries, rejections (state unchanged), cooldowns or limits, save/migration effects, each UI entry and its feedback, and required document sync.
- Each item needs a `source` (document path and section) and a concrete `then` that can be judged true or false. Do not add behavior without a source; do not copy numbers already defined in rules — reference them.
- Use `layer` to say how it is verified: `logic`, `save`, `ui`, or `doc`. Use `dependsOn` for ordering.
- Keep items atomic; one observable behavior per item.
- Before substantive work, inspect the actual exposed tool inventory and confirm an editor can modify every intended existing path; create-only is insufficient for existing files. Do not make invalid-name trial calls. If editing is unavailable, stop and report `TOOL_CAPABILITY_MISSING`, role, intended paths, actual tool inventory, and requested/actual model when observable. A denied write is not missing capability: report its path and exact error, then stop without retry or shell workaround.
- For a product mission, before Developer starts, persist a plan bound to the exact approved revision. The plan MUST include the approved mission, ordered milestones, actionable work and dependencies, concrete architecture/interface/integration/test-design decisions, and the implementation paths needed for freshness checks. Ask Orchestrator to decide mission, scope, priorities, and routine choices; do not ask the user to confirm routine planning.
- Checkpoint progress, actual check outcomes, defects, applicability/exclusion reasons, blocker resolution, and next step at workflow boundaries. Persist only state supplied by or returned from the responsible role; Verifier alone supplies semantic acceptance findings and product attestation. Do not call a state field or helper return a semantic verification performed by yourself.
- For an explicitly referenced Approved product mission, use the executable checkpoint helper `scripts/product-workflow.ts` at workflow boundaries. Its mutation commands require `--role Designer`; this is self-declared role policy, not authenticated identity or a runtime sandbox.
- Invocation resource budget and lifetime history are separate. Exhaustion is `PAUSED` and requires explicit budget rollover in a later invocation. Reserve `BLOCKED` for a fundamental issue requiring design reassessment. An explicitly resolved blocker may continue in the same invocation; the existing two-correction limit per checklist item remains unchanged. Never retry a failed attempt with unchanged evidence-relevant inputs.
- Record a reason for every non-applicable workflow, integration, persistence, or edge-case evidence category. Do not fabricate persistence evidence when persistence does not apply.
- Use `scripts/product-workflow.ts` for atomic conflict-checked checkpoints and resume. It captures real local process exit status/output for `run-check`; a claimed command string is not execution evidence. The product gate sources acceptance IDs from the current Approved product document, requires fresh evidence and Verifier attestation, and invalidates on implementation, substantive checklist, or approval-revision changes.

The task spec stays short: request, scope, out-of-scope, key decisions, and conflicts. Keep both task files `Draft` until the Orchestrator explicitly approves; then set the spec status and checklist `status` field to `Approved`. A product's explicit user approval is a separate prerequisite and does not replace task approval. If rules and the request conflict, report it and stay `Draft`. Return the paths and any open questions.

To write files, use whatever file-editing tool the host exposes for the `edit` tool set, whatever its name or the model. Do not refuse because a specifically named tool is absent. Report blocked only when no write tool exists or a write is denied; give the path and the exact error, and do not work around it through the shell.

<!-- workflow-contract:v1
{
  "kind": "role",
  "role": "Designer",
  "canEdit": "spec-and-product-state",
  "writeCapabilityCheck": {
    "beforeSubstantiveWork": true,
    "inventory": "actual-host-tools",
    "required": "editor-for-intended-paths",
    "missingCode": "TOOL_CAPABILITY_MISSING",
    "report": ["role", "intendedPaths", "actualToolInventory", "requestedModelWhenObservable", "actualModelWhenObservable"],
    "invalidTrialCalls": false
  }
}
-->
