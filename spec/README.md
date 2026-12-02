# Task specifications

Approved specifications in this directory are the source of truth for implementation and review of their respective tasks. The Developer MUST implement only what an approved specification requires, and the Reviewer MUST evaluate the result against both that specification and the original user requirement.

## Authority and scope

- A specification records task-specific requirements and acceptance criteria; it does not create or redefine game rules.
- `docs/rules/` remains authoritative for game behavior. If a proposed specification conflicts with a rule or the user's requirement, the agents MUST report the conflict and resolve it through the Orchestrator and Designer before implementation.
- Draft specifications are not implementation contracts. The Orchestrator MUST explicitly approve a specification before Developer starts.
- Each specification MUST be limited to its task. It MUST NOT include unrelated cleanup or unrequested features.

## Required contents

Each task specification MUST include:

- Title, status (`Draft` or `Approved`), source requirement, and scope.
- Testable functional requirements and affected modules or dependencies, when applicable.
- UI behavior, data/state behavior, and edge cases; mark an inapplicable category `Not applicable` and explain why. Documentation/process-only specifications may mark gameplay/UI/data categories `Not applicable` with reasons.
- Acceptance criteria and concrete test cases, including important edge cases.
- Validation selected for the acceptance criteria, changed behavior, direct dependencies, shared-contract impact, and risk. State relevant existing `package.json` scripts when applicable; unrelated scripts may be `Not applicable` with a reason. Directly relevant existing checks may be specified where npm scripts are irrelevant. Record material omitted/escalated gates and do not invent commands, scripts, tools, or dependencies.

When a task requires session evidence or command authorization, its specification MUST name the gate commands (preferring direct entries that avoid npm lifecycle writes) and the session artifact location; role scopes come from `.github/authorization-scope.md`, and per-command declaration or fingerprinting is required only when the specification states it for a stated risk. When it requires acceptance traceability, Developer MUST hand off a complete per-AC/per-enumerated-condition matrix mapping stable scenarios to named test assertions; Simulator MUST derive scenarios independently, and Reviewer MUST inspect the matrix and raw evidence at the declared path. Contract tests validate only root/role contract or frontmatter data that their loader actually reads; they MUST NOT claim to validate policy prose in other files.

Permission statements MUST distinguish repository editing from narrowly authorized session evidence output. `canEdit` and frontmatter `edit` govern repository files; an `execute` role may write only its task-authorized evidence to predeclared exact paths under the actual current-session `files/` parent. Role declaration, actual tool loading, and host permission are separate prerequisites. Missing tools are unavailable; an actual host denial must be preserved and dependent steps stopped without retry through another tool, shell, path, privilege, or approval route.

Command plans MUST account for lifecycle hooks, nested invocations, caches, and generated-data side effects. A task may select an existing relevant no-lifecycle direct entry when appropriate. Bootstrap/preflight does not require the not-yet-created matrix or an earlier identical preflight; the full matrix is required at Developer handoff, after which Simulator and Reviewer independently read their required artifacts. Orchestrator may declare a precise same-scope support-command supplement before execution without revising an unchanged specification; it MUST NOT execute undeclared operations or use a supplement to bypass an actual denial. Contract validation does not cover prose in files absent from its declared loader paths.

Keep one task specification per task. Use a short, descriptive kebab-case filename ending in `.md`. Designer creates or updates the specification; Orchestrator approval is required before it becomes authoritative for implementation and review.
