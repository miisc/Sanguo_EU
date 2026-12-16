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

### Independent Discovery review

Discovery declares `agent` with `agents: ['DiscoveryReviewer']`; the reviewer is
a separate read/search-only role, never the `Reviewer` alias or a Verifier
replacement. Before substantive questions, full-draft presentation and an
approval request, Discovery obtains a current independent result. The packet
contains the original request, revision-owned decisions/provenance, product
path/revision, complete candidate document, stable-ID questions, actual relevant
sources/content digests, author execution reference and finite remaining budget.
The reviewer reads sources independently, checks omitted requirements and
premises before wording, and returns located/source-backed findings with impact,
suggestion, owner and disposition, labeled `ready-for-user-review`,
`internal-revision`, `user-decision` or `incomplete`.

Internally answer/correct evidence-resolvable issues, retain disputes and
independently recheck the full actual revision. Only reviewed necessary user
decisions go outward, grouped/deduplicated under stable IDs, with blocked and
unaffected scope, evidence, options and supported recommendation (or reason
none is reliable). Explicitly bound nonblocking unknowns do not block; necessary
unsupported requirements cannot be relabeled away. Game mechanisms, parameters
and arithmetic/input evidence are separate judgments.

`src/agentFramework/discoveryReview.ts` provides pure packet/result record
validation and structural freshness bindings, not a scheduler or presentation
interceptor. Bindings include full substantive text, request/decisions/questions,
revision, source digests and execution references. These strings are not
authenticated independence. Relevant changes invalidate old conclusions even
under the same revision label. A user correction/answer creates a new full
**Draft**, preserving original/inferred/later-confirmed provenance, and requires
independent rereview; no partial answer or old approval approves an unseen draft.

Load the **entire current candidate** through the supported read route, retaining
`{path, content, sha256}`. `createReviewPacket(context, snapshot)` copies that
content byte-for-byte, including unchanged sections and history;
`assertPacketMatchesSnapshot(packet, snapshot)` rejects path/content/digest
substitution. Refresh actual relevant sources too. This boundary cannot attest
that a caller supplied a complete current read: `validateReviewPacket` alone can
accept a headered summary. Only authentic source/packet/return inspection can
establish semantic completeness and independent reading, not extra headings.

Discovery faithfully records actual findings/dispositions and interrupted
scope/next evidence in the **same product file**. There is no auxiliary review
file or Discovery state file; Designer alone owns operational state.
The exact `discovery-review:v2` envelope holds canonical delimiter-safe JSON with
a closed, recursively validated event union:

- `review-return`: immutable full result (every finding field, unfinished scope
  and needed-evidence text), original revision/packet/body/source binding,
  author/reviewer references, event ID, actual return trace reference and payload
  digest. `createReviewRecord` constructs it **after** the return.
- `disposition-progress`: a separate author response/evidence and progress event,
  linked to the prior immutable return ID/digest/trace and its finding IDs. It
  never overwrites the return or changes incomplete into independently ready.
- `approval-receipt`: exact quoted user confirmation, revision and trace,
  linked to the unchanged reviewed return. It does not grant approval.

`appendReviewRecord` adds the event without whitespace padding;
`readReviewHistory` recovers all complete events, and `readReviewRecords` selects
full returns. Quoted prose in these events is **data only**, never new
requirements, adopted decisions, user answers or current questions. Adopting a
suggestion or settling a product choice must update authoritative body/packet
decisions and invalidate the old review. Readable summaries must be derived
from the records, not written into a broadly ignored heading. Unknown nested
fields, bad digests/links, duplicate IDs and malformed controls are rejected.
Literal comment terminators in text are escaped by canonical serialization.
Legacy lossy `v1` envelopes fail with a rebind requirement; missing original
fields cannot be reconstructed or invented. Legacy free prose is substantive,
not retrospectively exempted.

Retain `reviewExpectation(actualReturn)` from the actual returned record before
document writes. `isReviewCurrent(packet, selectedReturn, expected)` checks that
selected return and its immutable digest/trace/binding against this separately
retained reference. History keeps its original revisions/sources; old events do
not prevent binding a new full Draft and do not become current authority. After
reload, a self-consistent file establishes structural integrity **only**: compare
it with authentic host return/source traces before runtime use. Neither schema,
IDs, hashes nor an author-supplied expected reference authenticate execution,
truthful disposition, user approval or independence.

Review freshness and **product approval hashes remain different contracts**.
The review projection normalizes **only** the value of the unique exact
`Status: Draft` / `Status: Approved` preamble control (title, blanks and exact
Revision/Status lines, before body prose/headings/code). Duplicate or ambiguous
preamble controls are rejected; body occurrences and every other substantive
byte, including Revision, are unchanged. Status alone is not approval evidence.
The narrow `product-approval:v1` form whose evidence is exactly
`User explicitly approved revision R<n>` remains review metadata; actual user
wording belongs in the linked receipt. Arbitrary legacy approval headings/prose
or free-prose marker evidence remain substantive; convert explicitly before a
new review if needed, never blanket-strip them.

Supported order: read a genuine **Draft** → obtain actual independent return →
retain its expected reference and append its full event → append any truthful
response/progress events and recheck freshness → present/request approval only
with the corresponding valid independent result → obtain explicit user
confirmation of the unchanged full revision with no material blockers → write
Status Approved and its linked receipt → settle **all** records → compute the
existing exact whole-document approval hash, excluding only its own marker, and
write that marker. This does not alter `productWorkflow.ts` or grant the helper
approval authority. Later history/status edits may preserve review freshness but
still invalidate that exact approval hash; the existing authorized rebinding
process is necessary. A current review cannot repair stale product approval.

Only actual supported Discovery→DiscoveryReviewer host dispatch, separate
execution/tool traces and independent source-based findings establish real
review. Definitions, adapter/mock tests and ID strings do not prove activation
or a host sandbox. If registration/allowlist/materials are unavailable, report
incomplete independent review and precise missing capability, not self-review
or a generic substitute. Minimal truthful failure notices need no impossible
prior pass. Stop on permission/content/approval refusal with original
operation/path/exact error, without another route/model/tool/privilege retry.
Use finite invocation/correction budgets (at most two unsuccessful corrections
per item), no unchanged failed retries or endless no-progress loop; retain
unfinished scope and next evidence, never turn budget/tool limits into fictional
product choices. These policies require actual execution evidence separately.
DiscoveryReviewer never approves products/tasks/rules, replaces Verifier or
enters the core implementation chain. Direct tasks impose no new product scan.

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
