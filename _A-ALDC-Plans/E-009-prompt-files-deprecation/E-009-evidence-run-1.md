# E-009 — Evidence run 1 (2026-12-17): conversion, catalogs, pull

Branch `feature/e009-prompts-to-skills`, uncommitted working tree on top of `aproda` @ `5b9e4ec`.

> **Superseded naming (2026-12-18).** This run used `skill-al-*` names and merged the agent-instructions
> workflow into `skill-agent-instructions`. Both were changed to Upstream's own migration (`al-*`,
> separate `al-agent-instructions`, `aproda-al-doc-update`); see evidence run 2.

## Phase 1 — per-workflow classification

Source: frontmatter `tools:` of each prompt, reduced to the tools the **body** actually names
(generic `read`/`edit`/`search`/`execute` omitted — every agent has them).

| Prompt | `${input:}` → `argument-hint` | Body tools → *Required tools* check | `model:` dropped |
|---|---|---|---|
| `al-spec.create` | `req_name`, `Complexity` | `al_symbolsearch` (required), `al_getnextobjectid`, `bclsp_documentSymbols` (optional) | Claude Sonnet 5.5 |
| `al-build` | `DeploymentType` | `al_build` (required), `al_publish` (required for deploy), `al_get_diagnostics`, `al_downloadsymbols` | GPT-5.6 Terra |
| `al-pr-prepare` | `Branch`, `Reviewer` | ADO MCP (optional, `az` fallback per `skill-aproda-ado`) | Claude Sonnet 5.5 |
| `al-initialize` | `ProjectName`, `EnvironmentName` | `al_downloadsymbols` (optional) | GPT-5.6 Terra |
| `al-agent.create` | — | `al_getnextobjectid`, `al_symbolsearch` (optional) | — |
| `al-agent.task` | — | `al_symbolsearch` (required: verification against the runtime API matrix) | — |
| `al-agent.test` | — | `al_symbolsearch` (optional) | — |
| `al-memory.create`, `al-context.create`, `al-doc-update.aproda` | — | none beyond generic tools — no check block | GPT-5.6 Terra / Claude Sonnet 5.5 |
| `al-agent.instructions` = `al-agent.build-instructions` | — | merged into `skill-agent-instructions` (SHA-256 identical: `DC42531E…34AD`) | — |

Body text otherwise unchanged; no relative links in any prompt body (the only hit is inside a template
example), so the move one folder deeper breaks nothing. Conversion is reproducible with
[`Convert-PromptsToSkills.ps1`](Convert-PromptsToSkills.ps1).

## Phase 3 — validation

| Check | Result |
|---|---|
| `node tools/aldc-validate/index.js --config aldc.yaml` | **COMPLIANT**, 2 warnings — both the known "ALDC Core v1.1" false positives in `skill-aproda-aldc-release` (listed in the aproda.19 release notes). `catalogCoherence` and `aprodaInventoryCoherence` clean. |
| `Test-InPlaceEditsRegister.ps1` (content-based, `APRODA_SYNC_SCRIPTDIR`) | **All 19 inPlaceEdits paths verified** against `basePin 4f3371f` (was 26: −9 prompts, +2 skills). |
| All 10 new `SKILL.md` | `name:` = folder name, no `${input:` left. |
| Upstream CI scripts (`sync-foundation.js --check`, `check-conformance.js`) | **Already failing on `aproda` HEAD** before this change (drift of Aproda files vs. `packages/foundation/`, undeclared Aproda skills). Not caused or fixed here. |

## Phase 5 — pull dry run (copies of `.github/` in `%TEMP%`, deleted afterwards)

| Project copy | Before | After pull from this branch |
|---|---|---|
| *Aproda DO CH PTE* (VS Code migration already run) | `prompts/` with `index.md` + `README.md`; 12 nested `skills/skill-agent-instructions/al-*` | `prompts/` removed (empty → folder removed); 0 nested; 10 workflow skills present |
| *Aproda DMS on Azure Base* (not migrated) | `prompts/` with 12 prompts + `index.md` + `README.md` | 14 files removed, folder removed; 10 workflow skills present |

Both: `Done — 146 file(s) copied + 1 dual-variant (pull)`, no errors.

## Not yet done

- **Phase 4 — live test in a Copilot-harness session** (needs a human in VS Code): skills visible in
  *Chat: Open Customizations → Skills*; `/al-build` and `/al-spec-create` run once each; tool
  activity shows `al_build` / `al_symbolsearch` actually called, or the *Required tools* check reports them missing.
