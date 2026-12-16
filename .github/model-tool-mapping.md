# Model tool mapping

`schemaVersion: 1`

This table is independent from `.github/authorization-scope.md`. Logical
operations are not tool names. A host must register every actual tool before a
capability handshake can become ready. `unavailable` is explicit and never a
fallback.

The agent-framework adapter applies the same operation policy during handshake
and dispatch. For Verifier/Reviewer, a readable repository path advertises
`read_file`, `search_text`, `list_files`, and `run_command`; an existing regular,
non-symlink `spec/<task>.checklist.json` target adds `patch_file`. `create_file`
is always excluded. Operation/mode and normalized-path checks happen before
mapping resolution or tool invocation, and patch target type/existence is
checked again at dispatch. `run_command` requires readable-path authorization,
not file-write permission. This role-specific gate does not change the generic
mapping table, bind tools outside the adapter's registered map, or sandbox the
host. Patch payload fields and opaque command arguments remain guidance, not
runtime-enforced restrictions or read-only guarantees.

| canonicalModel | alias | operation | tool |
|---|---|---|---|
| gpt-5.6-luna | gpt-5.6-luna | read_file | view |
| gpt-5.6-luna | gpt-5.6-luna | search_text | rg |
| gpt-5.6-luna | gpt-5.6-luna | list_files | glob |
| gpt-5.6-luna | gpt-5.6-luna | patch_file | apply_patch |
| gpt-5.6-luna | gpt-5.6-luna | create_file | apply_patch |
| gpt-5.6-luna | gpt-5.6-luna | run_command | execute |
| gpt-5.6-luna | gpt-5.6-luna | delegate_agent | agent |
| gpt-5.6-luna | GPT/Copilot Fusion | read_file | view |
| gpt-5.6-luna | GPT/Copilot Fusion | search_text | rg |
| gpt-5.6-luna | GPT/Copilot Fusion | list_files | glob |
| gpt-5.6-luna | GPT/Copilot Fusion | patch_file | apply_patch |
| gpt-5.6-luna | GPT/Copilot Fusion | create_file | apply_patch |
| gpt-5.6-luna | GPT/Copilot Fusion | run_command | execute |
| gpt-5.6-luna | GPT/Copilot Fusion | delegate_agent | agent |
| claude | Claude | read_file | unavailable |
| claude | Claude | search_text | unavailable |
| claude | Claude | list_files | unavailable |
| claude | Claude | patch_file | unavailable |
| claude | Claude | create_file | unavailable |
| claude | Claude | run_command | unavailable |
| claude | Claude | delegate_agent | unavailable |

DiscoveryReviewer is a distinct canonical role, not the `Reviewer` alias. Its
shared handshake/dispatch gate permits only `read_file`, `search_text` and
`list_files` on readable normalized paths; writes, commands, unknown operations,
mode spoofing and delegation are denied before resolution. Discovery alone may
use `delegate_agent` in read mode with explicit `targetRole: DiscoveryReviewer`.
The ready context binds caller, target, model, path, mapping snapshot and exact
registered function inventory. A missing target, another target, stale context
or unavailable registration fails closed, never to a generic role. The registered
`agent` function receives `{ targetRole, packet }` without trusting an input
payload's role field. A host must actually register a supported independent
dispatch function; this table neither registers nor loads a host agent.

Discovery frontmatter uses `tools: [..., 'agent']` and
`agents: ['DiscoveryReviewer']`; a host that cannot honor this allowlist is
unavailable, not an unrestricted fallback. These are adapter/configuration
facts, not proof of actual Discovery→DiscoveryReviewer dispatch, independent
source scrutiny or host-wide tool isolation. Inspect genuine host traces and
the child's actual inventory separately. Verifier/Reviewer checklist patch
privilege and command access described above are unchanged.
