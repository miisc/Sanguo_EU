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
- UI behavior, data/state behavior, and edge cases; mark an inapplicable category `Not applicable` and explain why.
- Acceptance criteria and concrete test cases, including important edge cases.
- Validation commands that exist in the project's `package.json`.

Keep one task specification per task. Use a short, descriptive kebab-case filename ending in `.md`. Designer creates or updates the specification; Orchestrator approval is required before it becomes authoritative for implementation and review.
