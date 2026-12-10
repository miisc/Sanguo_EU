# Product Discovery agent

**Status** Approved  
**Checklist** `spec/discovery-agent.checklist.json`

## Request

Create a Product Discovery custom agent integrated into the existing GitHub Copilot framework, understanding WHAT/WHY before development. The current conversation's full requirements are the source request; no earlier original request is available here. The following decisions translate that request into a minimal implementation scope.

## Scope

Add `.github/agents/discovery.agent.md`; minimally synchronize Orchestrator intake, root workflow instructions/metadata, `spec/README.md`, authorization scope, canonical roles, and directly affected existing tests. Preserve the existing dirty worktree. This task specifies the framework, not a discovered game feature.

## Key decisions

### D1. Role and output

- Discovery is user-invocable, named `Discovery`, targets `github-copilot`, and exposes only `edit`, `read`, `search` tool sets (no `execute`, `agent`, or model pin). Its workflow contract uses `role: Discovery`, `canEdit: product-spec-only`.
- Discovery reads the request, root instructions, `spec/README.md`, `docs/README.md` §1–§2/§6, and relevant rules/content/design/implementation evidence before writing. It uses host editing capability by function; missing capability or denied writes are reported with path and exact error, never a shell workaround.
- Its sole deliverable is one `spec/<product>.product.md`, initially `Draft`, with a revision identifier and a user approval record bound to that revision. No separate product checklist, implementation plan, or auxiliary discovery files.
- The Markdown has sections: vision, intended UX, capabilities, functional requirements, inferred requirements, interactions, design principles, representative scenarios, acceptance criteria, assumptions/decisions, explicit exclusions. Metadata and compact review/question notes fit in this same file.
- Product content describes WHAT/WHY and observable outcomes, not architecture, code, APIs, implementation tasks, or feature implementation. Proposed capabilities stay within the requested vision; essentials and optional ideas are distinguished, and optional ideas are not silently committed scope.

### D2. Discovery behavior

- Infer relevant function completeness, lifecycle, workflows, dependencies, cross-system effects, persistence/resumption, boundaries, failures, UX and domain constraints. Record a justified N/A for irrelevant dimensions rather than inventing features.
- Challenge completeness with representative end-to-end scenarios, including alternate/error/recovery paths. For game requests, review mechanics, player agency, NPC autonomy, world simulation, balance, historical consistency, emergence and system interactions against project evidence; this is analysis, not permission to add mechanics.
- Before presenting a revision, critically review contradictions, missing requirements, unnecessary complexity, alternate interpretations, and essential versus optional scope; resolve evidence-backed issues and expose remaining material blockers.
- Ask grouped questions only for material vision/core-experience choices or applicable `docs/README.md` §1.2 blockers, with a recommended default and rationale (or explicit lack of a supportable default). Decide supported secondary matters autonomously with evidence.
- Follow `docs/README.md` §1.1–§1.2 and root inference conventions. Distinguish original request, evidence-backed inference and unresolved assumptions. Keep original inferred provenance distinct from later user confirmation; approving a revision does not relabel its original source as user-authored. Reference authoritative numeric sources, do not invent or copy gameplay numbers. Unverified parameters remain pending and identify blocked slices.

### D3. Product approval lifecycle

- Only explicit user confirmation of the identifiable current product revision permits Discovery to record `Approved`. Record the revision and the user's confirmation evidence; silence, recommendations, technical approval, or agent assertions are insufficient.
- Any correction to approved product content creates a new revision, returns status to `Draft`, and invalidates the prior approval for the new revision. Historical approval evidence may remain clearly bound to its old revision.
- Material unresolved blockers keep the product `Draft`, even if the user otherwise expresses approval; report the blocker. Nonblocking unknowns may remain explicitly excluded/deferred without silently becoming requirements.
- Product approval is not Designer task/checklist approval and is not authorization to edit game rules. An approved product is authoritative WHAT/WHY within the authority hierarchy of `docs/README.md` §1 and existing rule-edit authorization; conflicts stop the affected handoff.

### D4. Opt-in handoff

- Preserve the direct Orchestrator path when no Discovery output is referenced or pending for the request; do not make Discovery mandatory or scan unrelated product files as gates.
- When a request explicitly references Discovery output, or its conversation establishes pending Discovery output, Orchestrator reads that artifact and validates current revision, explicit user approval evidence and unresolved blockers before technical decomposition/implementation. Missing, Draft, stale, unsupported approval or materially blocked output stops that route with specific feedback; it cannot fall back to the direct route to bypass approval.
- On a valid handoff, Orchestrator gives Designer the original request and approved product path/revision, reviews technical scope against both, and retains its existing task/checklist approval and verification loop. Later product corrections require renewed product approval before affected work continues.
- Root instructions describe the optional entry and add Discovery to `roles`, preserving `coreChain` and the existing completion criterion. `spec/README.md` documents the product format, lifecycle, authority boundary, both approval gates and invocation. Include concrete examples: select Discovery with a brief; explicitly approve its current revision; invoke Orchestrator referencing the product path.

### D5. Permissions and direct dependencies

- In `.github/authorization-scope.md`, Discovery may read all repository files and write only its product Markdown. The existing normalized table supports prefixes, not suffix globs: use the established `*` read-only plus `spec/` writable pattern; explicitly document that product-only restrictions are textual/reviewed, not a new suffix sandbox. Discovery must not edit task specs/checklists or other roles' files.
- Add Discovery to `CanonicalRole` and `CANONICAL_ROLES` in `src/agentFramework/authorization.ts`. Preserve Reviewer normalization, existing roles' permissions, path normalization, fail-closed behavior and dirty authorization changes. Do not redesign authorization or model/tool mapping.
- Synchronize `tests/agent-contract.ts` role paths/rules and root-role expectations; test Discovery's required tool sets, forbidden execution/delegation, name and edit contract. Extend the existing permission-matrix test's hardcoded role enumeration. Focused permission proof covers read, permitted `spec/` writes, rejected out-of-prefix/invalid paths and zero tool calls/state changes on denied writes.
- `capabilityHandshake.ts` already imports canonical roles; verify Discovery propagates into its advertised roles without gratuitous production changes. Copilot frontmatter governs exposed tool sets; the legacy mapping handshake is not a new host sandbox and this task does not redesign its operation classification.

### D6. Verification and synchronization

- Doc items are verified by direct reading, not simulated claims that an LLM followed its prompt. Use focused named tests in existing contract/permission test files for executable contracts; do not introduce a Discovery runtime or approval parser.
- Inspect `docs/tasks/00_task_template.md` for consistency under `docs/README.md` §6; the current template already supports N/A gameplay tracking and selected gates, so leave it unchanged unless a concrete contradiction emerges.
- Developer/Verifier record actual commands, results and preserved unrelated baseline failures. Use `npx tsx tests/agent-contract.test.ts` and focused tests through `TEST_FILTER` with `npx tsx tests/run-tests.ts`; after TypeScript changes use `npx tsc --noEmit` and the existing full unit/UI suite once, reusing fresh unchanged evidence. No build/browser/E2E gates: no UI, save or build changes. Check the final diff/status against the incoming dirty baseline.
- Handoff summary lists changed files, verification results, optional workflow, invocation and remaining blockers.

### D7. Product-context reconnaissance

- Before drafting product content, Discovery performs read-only inspection of repository structure, existing agent definitions and instructions, and any skills or workflows present, to identify relevant product/framework constraints.
- This reconnaissance informs product WHAT/WHY only. Discovery does not select architecture or integration points, or prescribe implementation HOW.

### D8. Consolidated review before approval

- Before seeking approval, Discovery presents the consolidated current product revision to the user and explicitly invites corrections.
- Discovery revises misunderstandings and other user corrections in the product specification, then presents the updated consolidated revision for review. It requests explicit approval only after this review-and-correction step and records approval only after the user confirms that identifiable revision.

## Out of scope

Game feature implementation; gameplay rules/content/design/implementation documents or mapping updates; game state, saves/migrations, cooldowns or UI changes; repo skills, workflows, scaffolding or new dependencies; model mappings; gratuitous Designer/Developer/Verifier changes. Game-specific dimensions belong to Discovery's analysis contract, not gameplay changes in this task.

## Conflicts and open questions

No unresolved request/rule conflict found. Product WHAT/WHY and rationale live in `spec/`, not `docs/design/`, respecting `docs/README.md` §2.3/§2.5. Product user approval and technical Orchestrator approval are deliberately distinct. Product-only writes use existing coarse prefix authorization plus reviewed textual restrictions; no enforcement stronger than current conventions is claimed. This implementation task and its checklist are Orchestrator-approved under the existing task-specification process; approval of future discovered product specifications remains the user's alone.
