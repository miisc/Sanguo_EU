# Model tool mapping

`schemaVersion: 1`

This table is independent from `.github/authorization-scope.md`. Logical
operations are not tool names. A host must register every actual tool before a
capability handshake can become ready. `unavailable` is explicit and never a
fallback.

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
