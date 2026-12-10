# Verifier logical-operation scope

Status: Approved

## Request

Use one operation-level policy for Verifier/Reviewer in capability handshakes and execution: repository reads, `run_command`, and `patch_file` only for an existing `spec/<task>.checklist.json` target; never `create_file`. Reject invalid or disallowed requests before mapping resolution or tool invocation, without changing request inputs or target state. Add focused implementation tests and synchronize applicable workflow documentation.

## Scope

- Advertise Verifier's exact operations by path: repository reads and `run_command` on readable paths; add `patch_file` only at an existing checklist target. Normalize `Reviewer` to `Verifier`.
- Apply the same operation/mode policy during execution. Reject malformed or unsafe paths, operation/path mismatches, and `create_file` (including a request that labels it `read`) before resolving or invoking a tool.
- Require a patch target to be an existing regular file at `spec/<task>.checklist.json`; reject missing paths and directories with that suffix. A symlink must either resolve safely within the repository to an eligible regular file or be rejected before tool resolution.
- Add focused coverage for handshake sets, alias normalization, allowed and rejected execution, unchanged state on rejection, an existing-file fixture and non-file edge cases, and `run_command` without write access.
- Verification continuation approved by Orchestrator: retain C-03 execution-level rejection coverage for directory, symlink, and non-checklist-suffix targets, asserting unchanged request/target and zero resolver/tool invocations; retain C-06 non-Verifier compatibility acceptance, using existing MTM-08/MTM-09 regression evidence unless it reveals a concrete gap. Do not add behavior or redundant tests.
- Synchronize only the applicable documents named in C-05.

## Out of scope

- Binding host SDK tools, adding a runtime sandbox or scheduler/wrapper, or claiming the adapter controls tools outside its registered tool map.
- Parsing opaque patch payloads to enforce checklist-field restrictions, or parsing opaque command arguments to enforce shell-semantic restrictions.
- Changes to other roles except where required by the shared operation policy; game rules or mapping, save data/migrations, UI, build, and E2E behavior.

## Key decisions

- Use one shared operation-level policy for capability enumeration and request execution. Generic role/path authorization may remain coarse, but the operation gate narrows Verifier patch targets and enforces the operation's required mode.
- Normalize roles and paths and reject unsafe or disallowed requests before mapping resolution/tool invocation. Check patch target type/existence (and symlink containment or rejection) before resolving the tool.
- `run_command` availability is independent of file-write permission. Field-level patch limits and read-only/test-only command intent remain role guidance, not runtime guarantees, because inputs are opaque to this adapter.
- Preserve existing non-Verifier behavior unless directly coupled to fixing operation/mode spoofing.

## Implementation explainer

The change is in the existing capability/request adapter (`src/agentFramework/capabilityHandshake.ts`, `src/agentFramework/modelToolMapping.ts`, with shared path/role authorization in `src/agentFramework/authorization.ts`). Keep the same policy decision available to both handshake filtering and request dispatch; focused tests belong in `tests/model-tool-mapping.test.ts`. This adapter governs only operations routed through its registered tool map.

Self-checks:
1. Verifier and Reviewer handshake sets match the path-specific policy; execution enforces that policy and operation/mode pair before mapping resolution.
2. `patch_file` reaches the tool only for an eligible existing regular checklist file; missing paths, directories, and unsafe symlinks are rejected without changing target state.
3. `run_command` remains available without write permission; document guidance does not claim opaque payload enforcement, host SDK binding, or a runtime sandbox.

## Conflicts

No game-rule conflict applies. The existing Verifier `spec/` path grant is intentionally broader than this operation scope; documents must explain the difference and must not describe it as a runtime field sandbox. Tool registration here does not establish host SDK binding or safe command execution.
