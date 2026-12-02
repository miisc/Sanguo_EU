# Task specifications

Each task has two files here, written by Designer and approved by Orchestrator:

- `spec/<task>.md` — short specification: source request, scope, out-of-scope, key decisions, and any conflict with rules.
- `spec/<task>.checklist.json` — the structured completion checklist. The task is done only when every item is `verified`.

`docs/rules/` stays authoritative for game behavior; a specification never redefines rules. Both files stay `Draft` until the Orchestrator explicitly approves them. Older specifications without a checklist remain as historical records.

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

`npx tsx tests/agent-contract.test.ts` validates every checklist's structure. It cannot judge whether the behavior is correct — that is Verifier's job.
