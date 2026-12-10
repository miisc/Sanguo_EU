# Task specifications

Each task has two files here, written by Designer and approved by Orchestrator:

- `spec/<task>.md` — short specification: source request, scope, out-of-scope, key decisions, and any conflict with rules.
- `spec/<task>.checklist.json` — the structured completion checklist. The task is done only when every item is `verified`.

`docs/rules/` stays authoritative for game behavior; a specification never redefines rules. Both files stay `Draft` until the Orchestrator explicitly approves them. Older specifications without a checklist remain as historical records.

## Optional product discovery

Discovery is an optional, user-invocable entry for shaping product intent before technical decomposition. It writes exactly one `spec/<product>.product.md`, initially `Draft`, with a revision identifier, approval record and these sections: vision, intended UX, capabilities, functional requirements, inferred requirements, interactions, design principles, representative scenarios, acceptance criteria, assumptions/decisions and explicit exclusions. Compact questions, provenance and review notes belong in that same file; Discovery does not create a task checklist or implementation plan.

The product specification defines WHAT/WHY and observable outcomes, not architecture or implementation. It distinguishes essential scope from optional proposals. It keeps original request, evidence-backed inference, unresolved assumptions and later user confirmation distinct. Inference and game-number sourcing follow `.github/copilot-instructions.md` and `docs/README.md` §1; `docs/rules/` remains authoritative.

Only explicit user confirmation of the identifiable current revision, recorded with revision-bound evidence, permits `Approved`. Silence, agent recommendation and technical approval do not. Material blockers keep the product `Draft`. Any correction to approved content creates a new `Draft` revision and invalidates approval for that new revision; historical evidence remains bound only to its old revision.

Product approval is not Orchestrator approval of a Designer task specification/checklist and does not authorize rule edits. Orchestrator uses the direct route unless the request explicitly references Discovery output or the conversation establishes pending Discovery output for that request. In that case it validates the referenced current revision, explicit user approval evidence and blockers before decomposition; invalid or blocked output stops that route rather than bypassing approval. A valid handoff gives Designer both the original request and approved product path/revision. The Orchestrator's task/checklist approval and verification gates remain separate, and later product corrections require renewed product approval before affected work continues. Do not scan unrelated products as gates.

Product documents may declare a concise machine-readable acceptance manifest:

```md
Revision: R1
Status: Approved

## Mission
Deliver the approved product outcome.

## Acceptance IDs
- AC-01
- AC-02

## Approval record
User explicitly approved revision R1.
```

The workflow helper reads IDs only from this explicit section or, for compatibility with existing Discovery documents, from named `AC...` rows in their `## Acceptance criteria` table. It does not claim to extract every requirement from prose. A product without recognizable acceptance IDs can be planned and checkpointed, but cannot pass the product completion gate. Approval evidence must identify the user and the exact current revision. Machine entry also requires an immutable SHA-256 content binding. A legacy document without one requires an explicit user-confirmed migration marker; no historical hash is inferred.

The approval or migration marker contains the SHA-256 of the exact document text with the marker removed. Use `product-approval-migration:v1` instead of `product-approval:v1` when explicitly migrating a legacy approved revision:

```md
<!-- product-approval:v1
{"revision":"R1","status":"Approved","contentSha256":"<sha256>","evidence":"User explicitly approved revision R1"}
-->
```

Changing approved content requires a new Draft revision and renewed user approval.

## Product mission checkpoint and resume

The durable operational state is `spec/<product>.state.json`, owned and persisted only by Designer. It is separate from task checklists and contains revision binding, mission plan, milestone progress, actual check outcomes, evidence applicability/reasons, defects, next step, invocation budget, lifetime counters, and independent Verifier findings. The helper is a technical checkpoint and gate, not an agent runner or semantic verifier. Its CLI executes `run-check` program/arguments as a real local process without a shell; the stored command output and exit code come from that process, not a claimed string.

Before initialization, Designer prepares a JSON plan with a mission exactly matching the approved product's Mission/Vision, milestones with actionable work/dependencies, architecture/interface/integration/test-design decisions, and relative implementation paths. For example:

```json
{
  "mission": "Deliver the approved product outcome.",
  "milestones": [
    { "id": "M-01", "outcome": "Core outcome is delivered", "work": ["Implement the core", "Verify integration"], "dependsOn": [] }
  ],
  "decisions": {
    "architecture": "Extend the existing module boundary",
    "interfaces": "Keep the role handoff explicit",
    "integration": "Use the existing application contract",
    "testDesign": "Exercise acceptance, failures, and edge cases"
  },
  "requiredChecks": [
    { "id": "workflow-core", "category": "workflow" },
    { "id": "integration-core", "category": "integration" },
    { "id": "edge-core", "category": "edge-case" }
  ],
  "implementationPaths": ["src/product.ts", "tests/product.test.ts"]
}
```

Every milestone work entry and planned required check is persisted with pending/in-progress/completed status. Each planned required check ID needs its own fresh passing process result; a passing check in its category cannot hide a missing or failed sibling. From the repository root, initialize the durable state with an explicit invocation budget and role:

```sh
npx tsx scripts/product-workflow.ts init --role Designer spec/campaign.product.md spec/campaign.state.json spec/campaign.checklist.json 24 plan.json
```

At workflow boundaries, Designer checkpoints milestone progress, applicability, and returned outcomes using the CLI; each mutation is atomically written and rejects a conflicting or stale state file. Run actual local evidence checks by category and ID, then record the independent Verifier findings and ask the gate:

```sh
npx tsx scripts/product-workflow.ts action --role Designer spec/campaign.state.json M-01 0 complete "Core implemented"
npx tsx scripts/product-workflow.ts action --role Designer spec/campaign.state.json M-01 1 complete "Integration verified"
npx tsx scripts/product-workflow.ts progress --role Designer spec/campaign.state.json M-01 complete "Implementation and integration reviewed"
npx tsx scripts/product-workflow.ts run-check --role Designer spec/campaign.state.json workflow workflow-core -- node -e "process.exit(0)"
npx tsx scripts/product-workflow.ts run-check --role Designer spec/campaign.state.json integration integration-core -- node -e "process.exit(0)"
npx tsx scripts/product-workflow.ts run-check --role Designer spec/campaign.state.json edge-case edge-core -- node -e "process.exit(0)"
npx tsx scripts/product-workflow.ts applicability --role Designer spec/campaign.state.json persistence false "The product has no persisted user or product data"
npx tsx scripts/product-workflow.ts acceptance --role Designer spec/campaign.product.md spec/campaign.state.json AC-01 "Verifier's finding for AC-01"
npx tsx scripts/product-workflow.ts attest --role Designer spec/campaign.state.json "Independent semantic review and blocking-defect assessment"
npx tsx scripts/product-workflow.ts gate --role Designer spec/campaign.product.md spec/campaign.state.json
```

An evidence category excluded for a specific mission MUST be recorded with a reason. Do not mark a category inapplicable while its required checks remain planned. The gate requires every planned required check to pass fresh, at least one planned check for every applicable category, every product-declared acceptance ID, fresh implementation/checklist/revision fingerprints, completed task checklist, milestones and actionable work, no unresolved blocking defects, and fresh Verifier attestation. A full task checklist or passing test does not alone produce `SUCCESS`.

Session, time, or resource limits can be checkpointed as an explicit `PAUSED` reason before the process-check budget is exhausted. Each `run-check` has a 120-second timeout, records the actual result and exits nonzero for process failure; consuming the final allowed process attempt durably sets `PAUSED` in that operation. Exhaustion means `PAUSED`, not `BLOCKED`. In a later invocation explicitly roll over a new budget; the consumed amount and lifetime history remain distinct:

```sh
npx tsx scripts/product-workflow.ts pause --role Designer spec/campaign.state.json time "Host invocation time limit approaching"
npx tsx scripts/product-workflow.ts resume --role Designer spec/campaign.product.md spec/campaign.state.json spec/campaign.checklist.json 24
```

`BLOCKED` is reserved for a fundamental blocker requiring design reassessment. If the blocker is explicitly resolved, the same active invocation may continue. A failed check cannot be repeated unchanged. Checkpoints happen at workflow boundaries; a host timeout or crash before a boundary cannot guarantee a final checkpoint. This file authorization is role guidance and is not a runtime sandbox.

The CLI invocation budget counts actual `run-check` process attempts; it does not measure host model tokens, agent invocations, Orchestrator role cycles, or any resource unavailable to this helper. Orchestrator sets a finite role-cycle budget for each product invocation and asks Designer to checkpoint `PAUSED` before host session/time/resource limits. Every mutating CLI command requires `--role Designer`; identity is self-declared and this is not an authenticated sandbox. State paths must be canonical repository-relative `spec/<product>.state.json` destinations matching the bound product; absolute, outside-repository, and non-spec destinations are rejected.

Record a fundamental design-reassessment blocker with `block <state.json> <description...>`; after Orchestrator/Designer resolves it, record the explicit decision with `resolve-blocker <state.json> <resolution...>`. Record defects separately using `defect <state.json> <id> <blocking:true|false> <resolved:true|false> <description...>`; a resolved defect must include `--resolution <resolution...>`. The helper does not decide whether a reported blocker or resolution is semantically correct.

Example opt-in flow:

1. Ask the user to select **Discovery** with a brief product request.
2. Review the resulting product specification and explicitly approve its current revision (for example, “I approve `spec/campaign.product.md` revision R2”).
3. Invoke **Orchestrator** and reference that product path/revision together with the original request.

## Checklist format

```json
{
  "task": "21.02 pacify, relieve, levy",
  "request": "the user's original words",
  "spec": "spec/civil-relief-tax-21-02.md",
  "status": "Approved",
  "items": [
    {
      "id": "C-01",
      "layer": "logic",
      "source": "docs/rules/03_economy.md §9",
      "given": "city welfare 25, enough gold, no cooldown",
      "when": "player pacifies the city",
      "then": "welfare becomes the cap; only gold is spent; pacify date recorded",
      "dependsOn": [],
      "implementedIn": ["src/simulation/liubiao196.ts"],
      "test": "CIV-B1 welfare caps",
      "status": "verified",
      "evidence": "TEST_FILTER=CIV-B1 npx tsx tests/run-tests.ts → exit 0, ✓ CIV-B1 welfare caps"
    }
  ]
}
```

| Field | Rule |
|---|---|
| `id` | `C-` plus digits; unique |
| `layer` | `logic`, `save`, `ui`, or `doc` — decides how Verifier checks it |
| `source` | required; document path and section the item comes from |
| `then` | required; a result that can be judged true or false |
| `given`, `when` | optional setup and action |
| `dependsOn` | optional; ids of existing items |
| `implementedIn`, `test` | filled by Developer; required for `done` and `verified` (`test` not required for `doc`) |
| `status` | `todo` → `done` (Developer) → `verified` or `gap` (Verifier) |
| `evidence` | required for `verified`: command, exit code, key output |
| `note` | required for `gap`: what is missing, where, expected behavior |

The existing agent-framework adapter uses a shared operation gate for Verifier/Reviewer handshakes and dispatch. On readable repository paths it exposes `read_file`, `search_text`, `list_files`, and `run_command`; it adds `patch_file` only for an existing regular, non-symlink `spec/<task>.checklist.json` target and never exposes `create_file`. `run_command` does not require file-write permission. The gate checks normalized paths and operation/mode before mapping or tool invocation, but opaque patch payloads and command arguments remain role guidance: this is not field-level enforcement, a read-only command guarantee, host SDK binding, or a general runtime sandbox.

`npx tsx tests/agent-contract.test.ts` validates every checklist's structure. It cannot judge whether the behavior is correct — that is Verifier's job.
