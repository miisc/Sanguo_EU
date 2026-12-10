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
| gpt-5.6-luna | GPT/Copilot Fusion | read_file | view |
| gpt-5.6-luna | GPT/Copilot Fusion | search_text | rg |
| gpt-5.6-luna | GPT/Copilot Fusion | list_files | glob |
| gpt-5.6-luna | GPT/Copilot Fusion | patch_file | apply_patch |
| gpt-5.6-luna | GPT/Copilot Fusion | create_file | apply_patch |
| gpt-5.6-luna | GPT/Copilot Fusion | run_command | execute |
| claude | Claude | read_file | unavailable |
| claude | Claude | search_text | unavailable |
| claude | Claude | list_files | unavailable |
| claude | Claude | patch_file | unavailable |
| claude | Claude | create_file | unavailable |
| claude | Claude | run_command | unavailable |
