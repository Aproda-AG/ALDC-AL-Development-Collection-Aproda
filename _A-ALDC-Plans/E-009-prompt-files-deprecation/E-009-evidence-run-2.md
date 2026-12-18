# E-009 — Evidence run 2 (2026-12-18): Upstream names

Branch `feature/e009-prompts-to-skills`, working tree on top of `7999c1f`.

## Why the rename

Upstream ALDC `main` made the same migration on 2026-11-08 (`056f9c2`, "ship the ten workflows as skills
instead of prompt files"), with unprefixed names: `al-agent-create`, `al-agent-instructions`, `al-agent-task`,
`al-agent-test`, `al-build`, `al-context-create`, `al-initialize`, `al-memory-create`, `al-pr-prepare`,
`al-spec-create`. Run 1 used `skill-al-*` and merged the agent-instructions workflow into
`skill-agent-instructions`. With those names the next Upstream merge would add duplicate slash commands, and the
flat-folder tombstones (`skills/al-build`, …) would delete Upstream's skills in every project.

Changed: folders and `name:` → Upstream names; `al-agent-instructions` restored as its own workflow skill (from
the original prompt); `skill-agent-instructions` back to its pre-E-009 content (no longer an in-place edit); Aproda
workflow → `aproda-al-doc-update` (new include glob `skills/aproda-*/**`); flat tombstones only for names that
are not ours (`al-agent-build-instructions`, `al-doc-update-aproda`).

## Validation

| Check | Result |
|---|---|
| `node tools/aldc-validate/index.js --config aldc.yaml` | **COMPLIANT**, the 2 known warnings |
| `npm run validate` | **0 errors** (52 successes, 107 warnings); manifest lists the 10 Upstream workflow skills as `kind: instruction` |
| `Test-InPlaceEditsRegister.ps1` | **All 18 inPlaceEdits paths verified** (`skill-agent-instructions` no longer listed) |
| All 11 workflow skills | `name:` = folder name |
| Mixed line endings in changed files | none |

## Pull dry run (copies of `.github/` in `%TEMP%`, deleted afterwards)

| Project copy | Result |
|---|---|
| *Aproda DO CH PTE* (VS Code migration already run) | 12 nested `skills/skill-agent-instructions/al-*` removed; no `prompts/`; 11 workflow skills; no `skill-al-*`; `skill-agent-instructions` present |
| *Aproda DMS on Azure Base* (not migrated) | all prompts removed; no `prompts/`; 11 workflow skills; no `skill-al-*` |

Both: `Done — 149 file(s) copied + 1 dual-variant (pull)`, no errors.

## Still open

Live test in a Copilot-harness session (Phase 4).
