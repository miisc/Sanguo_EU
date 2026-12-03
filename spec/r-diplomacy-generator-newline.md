# 21.10 B GEN-TC-2 newline normalization

**Status:** Approved

## Request

Fix the existing 21.10 B GEN-TC-2 failure: on Windows, the generated diplomacy-parameter output differs from the checked-in generated file only because of LF/CRLF newline normalization. Make deterministic generator output and the checked-in generated file byte-identical on Windows and Unix.

## Scope

- Reproduce the current Windows mismatch and preserve a regression check for it.
- Define and implement one platform-independent newline representation for the rendered module and the generator write path.
- Verify repeated generation and byte identity against `src/simulation/generated/diplomacyParams.ts`.
- Preserve the authority chain from `docs/rules/05_diplomacy.md` and all existing parameter values and validation behavior.
- Synchronize implementation documentation if the newline contract or generated-artifact contract is documented there.

## Out of scope

- Changing diplomacy rules, parameter values, parsing/validation semantics, gameplay state, save data, UI behavior, or broad test behavior.
- Refactoring the generator or generated module beyond the newline fix.
- Reformatting unrelated files or changing line endings outside this generator artifact.

## Key decisions

- The canonical generated text MUST use a single newline representation independent of the host platform; the checked-in generated file MUST use that same representation.
- The fix belongs at deterministic rendering/writing boundaries, not in gameplay consumers or by weakening the byte-equality assertion.
- Existing rule-source parsing and generated parameter values remain authoritative and unchanged.

## Conflicts

None identified. `docs/rules/05_diplomacy.md` remains authoritative; this task addresses only generated-text bytes.
