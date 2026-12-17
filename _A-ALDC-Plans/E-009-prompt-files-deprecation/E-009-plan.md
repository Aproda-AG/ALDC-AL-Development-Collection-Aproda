# E-009 — Prompt files are deprecated: migrate the 12 workflows to agent skills

> **Status: In Progress — Phases 0–3 and 5 done on the branch (uncommitted), Phase 4 (live test) open.**
> Opened 2026-09-29 from a side-finding while auditing `al-spec.create.prompt.md`. Decision record:
> D-57 (proposed). Branch: `feature/e009-prompts-to-skills`. Evidence: [`E-009-evidence-run-1.md`](E-009-evidence-run-1.md).
>
> **Deadline (answers Q5):** the Local harness — the only one that still loads `*.prompt.md` — is
> deprecated and *"will be removed in February 2027"*
> ([Agent Skills reference](https://code.visualstudio.com/docs/agents/reference/agent-skills-reference),
> fetched 2026-12-17).

## The finding

Microsoft's own documentation, [Use prompt files in VS Code](https://code.visualstudio.com/docs/copilot/customization/prompt-files)
(page edited 2026-09-16), states verbatim:

> **Prompt files are deprecated for Agent Host sessions and aren't loaded by Agent Host.** They continue
> to work with the Local agent for now, but the Local agent will be removed in a future release. Use
> prompt file migration to convert existing prompts to agent skills. **This experimental migration is
> enabled by default.**

ALDC ships **12 workflows, all of them prompt files** (`prompts/*.prompt.md`, registered in
`aldc.yaml → required.workflows` + `optional.workflows`). They are one of the framework's four
primitive types and are named as such in `copilot-instructions.md`, `agents/index.md`,
`prompts/index.md` and `prompts/README.md`.

## Why this matters more than it looks

The deprecation is **not** about the files being wrong. It is about the runtime that loads them being
scheduled for removal. Three consequences, in order of how quietly they would arrive:

1. **Agent Host sessions already ignore them.** Any user or CI path running under Agent Host gets *no*
   workflow — no error, no warning, the slash command simply is not there. Same shape as the tool-name
   failures in E-006 (`al_symbolrelations`, `al_get_diagnostics`): silent absence, not a loud failure.
2. **The migration is experimental and on by default.** So the conversion may already be happening on
   some machines, producing skills we have neither reviewed nor registered in `aldc.yaml`. Whatever the
   migration produces is not automatically *our* artifact.
3. **Skills and prompts are not interchangeable primitives in ALDC.** Prompts are invoked explicitly by
   a human (`@workspace use al-spec.create`) and carry `tools:`, `model:` and `agent:` frontmatter.
   Skills are loaded on demand by an agent and carry none of that. A naive 1:1 conversion loses the
   model pinning and the tool grants — and for `al-spec.create` the tool grant *is* the contract
   (symbol verification of every base-app event).

## Open questions (decide before any conversion)

| # | Question |
|---|---|
| 1 | Which of the 12 workflows are genuinely human-invoked entry points (keep that shape) and which are really domain knowledge an agent should load (true skill candidates)? |
| 2 | What replaces `model:` pinning? Today `al-spec.create` pins a model deliberately; a skill cannot. |
| 3 | What replaces `tools:`? A skill inherits the calling agent's grants — which for `al-spec.create` invoked under the Conductor would be the *wrong* set (see the tool-priority rule below). |
| 4 | Do we let the built-in experimental migration run, or convert deliberately and disable it? Letting it run produces artifacts outside `aldc.yaml`'s catalog. |
| 5 | Timeline: "will be removed in a future release" is not a date. Is there a version announcement to track? |

## Measured context (not assumptions)

- **Tool priority when a prompt runs** — from the same doc: *tools specified in the prompt file* win over
  *tools of the referenced custom agent* over *default tools of the selected agent*. So invoking
  `/al-spec.create` while `@AL Development Conductor` is selected runs with the **prompt's** tools, and
  `agent: agent` in that file switches away from the Conductor entirely.
- **Unavailable tools fail silently** — *"If a given tool is not available when running the prompt, it is
  ignored."* This is why a converted-but-under-granted skill would degrade invisibly rather than error.

## Scope boundary

This epic is about the **format and its runtime**, not about improving individual workflows. Content
changes to a workflow belong to whichever epic owns that workflow.

---

## What the built-in migration does (observed 2026-12-17)

Compared a pre-migration project (*Aproda DMS on Azure Base*, `.github/prompts/`) with a project where
VS Code's experimental *Convert Prompt to Skills* ran (*Aproda DO CH PTE*, `.github/skills/`):

| Aspect | Observed effect |
|---|---|
| Location | All 12 workflows written **nested** under an unrelated skill: `skills/skill-agent-instructions/<name>/SKILL.md`. Skills are discovered one level below `.github/skills/`, so nested skills are at best ambiguous. |
| Frontmatter | `agent:`, `model:`, `tools:` **dropped**; `name:` and `disable-model-invocation: true` added; `description:` kept. |
| Names | Dots → hyphens (`al-spec.create` → `al-spec-create`, `al-doc-update.aproda` → `al-doc-update-aproda`). |
| Body | Near-identical (blank lines, minor drift). `${input:…}` variables kept, but skills do not resolve them. |
| Leftovers | `*.prompt.md` deleted; `prompts/index.md` + `prompts/README.md` left behind and stale. |

Official behaviour ([migrate customizations](https://code.visualstudio.com/docs/agent-customization/migrate-customizations)):
conversion maps `name`, `description` and argument guidance; it does **not** preserve `agent`, `model`
or `tools`. This confirms Q2/Q3 as real losses, not theory.

## The concrete problem this solves (2026-12-17)

VS Code shows a *Review Migrations* notice and users run *Convert Prompt to Skills* on their machines.
The next ALDC layer pull (`Sync-AprodaLayer.ps1`, overlay copy) writes the prompt files **back**, so
the project now has both the prompts and the migrated skills (nested under `skill-agent-instructions/`),
and the migration notice returns. The goal is to break that loop:

1. The fork ships workflows as skills and no prompt files → a pull no longer recreates them.
2. Pull-side tombstones remove the old prompts **and** the built-in migration's output → every project
   converges on the same layout, whether or not its user ran the migration.
3. Until that release: users should choose **Ignore** on the migration group (or not run it) — to be
   announced in the release channel.

## Decisions (2026-12-17, Marek)

| # | Decision |
|---|---|
| D1 | **Flat skills, no wrapper folder.** Each workflow becomes `skills/<name>/SKILL.md` (project: `.github/skills/<name>/`). `name:` equals the folder name. |
| D2 | **`skill-` prefix** for every converted workflow, consistent with the repo's skill naming and with `aldc-validate`'s `skill-*` discovery. |
| D3 | **Aproda workflow → `skill-aproda-…`**, so it is picked up by the existing `skills/skill-aproda-*/**` sync glob (D-4 skill rule) with no manifest entry. |
| D4 | **Delete the prompt files** in the same release; pull-side tombstones remove them from projects. No parallel period. |
| D5 | **Explicit invocation stays**: `disable-model-invocation: true` on every converted skill (they remain human-invoked entry points, answers Q1 for now; per-skill re-evaluation is out of scope). |
| D6 | **Own the conversion** — do not rely on VS Code's built-in migration; its nested output in already-migrated projects is tombstoned (answers Q4). |
| D7 | **Merge the agent-instructions workflow into `skill-agent-instructions`** (2026-12-17). `al-agent.instructions.prompt.md` and `al-agent.build-instructions.prompt.md` are **byte-identical** (same SHA-256) and only execute the framework that `skill-agent-instructions` already holds (incl. *Step-by-step creation workflow* and *Validation checklist*); that skill is already user-invocable with an `argument-hint`. Fold the prompt's unique parts (7-item input list, Designer/SDK output modes, *Skills Evidencing* block) into it; no new skill. 12 workflows → **10 new skills + 1 extended skill**. The extended skill stays model-invocable (it is knowledge *and* workflow). |
| D8 | **Tool preflight inside the skill** (revised 2026-12-17, replaces "bind to an agent"). A skill cannot carry a tool allow-list, so every tool-dependent workflow skill starts with a *Required tools* block: the skill lists the tools it needs, the model checks them against its available tools (incl. deferred tools via tool search) **before step 1**, and if one is missing it **tells the user which one and what it affects, then asks whether to continue degraded or stop**. This turns the silent degradation into a visible one. It is advisory, not enforced. An agent hint is added only where the guide-recommended "run under agent X" is genuinely needed. |

## Alignment with the VS Code migration guide (checked 2026-12-17)

Source: [Migrate customizations to the Copilot harness](https://code.visualstudio.com/docs/agent-customization/migrate-customizations).

| Guide says | This plan |
|---|---|
| Prompt files → project skills in `.github/skills/` | ✅ D1 (fork `skills/` ↔ project `.github/skills/`) |
| Conversion keeps explicit invocation via `disable-model-invocation: true` | ✅ D5 |
| Maps name, description, argument guidance; drops `agent`/`model`/`tools` — use *Migrate with Agent* / a custom agent if the prompt depends on them | ✅ deliberate manual conversion (D6); tools via agents (D8) |
| *"A skill's instructions do not replace a tool allow-list"* | ✅ D8: preflight check makes a missing tool visible (advisory, not enforced) |
| Verify in a new Copilot-harness session: Agent Customizations editor, representative task, tool activity | ✅ Phase 4 |
| Remove old files **only after** the migrated customization works; old and new must not both be active | ✅ Phase 4 (test) before Phase 5 (delete) — reordered 2026-12-17 |
| *"Do not assume Local tool IDs have identical Copilot equivalents"* | ⚠ Affects the 11 agents' `tools:` lists too — outside this epic, see *Risks* |

## Name mapping

| Prompt (deleted) | Skill (new) | Catalog origin |
|---|---|---|
| `al-spec.create.prompt.md` | `skill-al-spec-create` | required |
| `al-build.prompt.md` | `skill-al-build` | required |
| `al-pr-prepare.prompt.md` | `skill-al-pr-prepare` | required |
| `al-memory.create.prompt.md` | `skill-al-memory-create` | required |
| `al-context.create.prompt.md` | `skill-al-context-create` | required |
| `al-initialize.prompt.md` | `skill-al-initialize` | required |
| `al-agent.create.prompt.md` | `skill-al-agent-create` | optional (BC Agents Pack) |
| `al-agent.task.prompt.md` | `skill-al-agent-task` | optional |
| `al-agent.instructions.prompt.md` | → merged into existing `skill-agent-instructions` (D7) | optional |
| `al-agent.test.prompt.md` | `skill-al-agent-test` | optional |
| `al-agent.build-instructions.prompt.md` | → merged into existing `skill-agent-instructions` (D7; identical duplicate) | optional |
| `al-doc-update.aproda.prompt.md` | `skill-aproda-al-doc-update` | `aproda.primitives` |

Slash commands change accordingly (`/al-spec.create` → `/skill-al-spec-create`); every
`@workspace use <workflow>` reference in agents and docs is rewritten.

## Conversion rules (Phase 2)

1. Frontmatter: `name`, `description` (kept, plus a "Use when …" clause), `disable-model-invocation: true`,
   `argument-hint` built from the former `${input:…}` names.
2. Body: replace each `${input:x}` with a plain reference plus one line *"If `x` was not given as an
   argument, ask the user."*
3. Former `tools:` → a **Required tools** preflight block (D8), placed directly after the title:

   ```markdown
   ## Required tools (check first)

   Before step 1, confirm these tools are available to you (search deferred tools before concluding one
   is missing). Names differ by harness — match the bare name (`al_symbolsearch`) or the qualified one
   (`ms-dynamics-smb.al/al_symbolsearch`).

   | Tool | Needed for | If missing |
   |---|---|---|
   | `al_symbolsearch` | Verifying base-app objects and events | Required — stop |
   | `bclsp_findReferences` | Impact analysis | Optional — continue, mark section "unverified" |

   If a **required** tool is missing: tell the user which tool, what it affects, and ask whether to stop
   or continue without it. Never silently skip the step it supports.
   ```

   The table is derived from the former prompt's `tools:` list, reduced to what the body actually uses
   (generic `read`/`edit`/`search` are not listed). Former `agent:`/`model:` → dropped, noted in D-57.
4. D7 merge: the prompt's unique sections are appended to `skill-agent-instructions/SKILL.md`; its
   frontmatter is not given `disable-model-invocation` (it stays agent-loadable).
5. Bodies otherwise unchanged (scope boundary).

## Catalogs and registries to update (Phase 3, per D-46)

| File | Change |
|---|---|
| `skills/index.md` | Add a *Workflow skills* section with the 10 new skills; note on `skill-agent-instructions` that it is also the instructions workflow |
| `skills/skill-agent-instructions/SKILL.md` | D7 merge (Upstream file → D-7 register row + `inPlaceEdits` entry) |
| `agents/al-agent-builder.agent.md` | "Run `al-agent.instructions` workflow" → "load / run `skill-agent-instructions`" |
| `.github/copilot-instructions.md` | Workflows table, Usage block, quick-routing names, Skills table note, header + footer counts |
| `.github/readme.aproda.md` | Inventory: `skill-aproda-al-doc-update` replaces the prompt |
| `aldc.yaml` | `required.workflows`, `optional.workflows`, `aproda.primitives.workflows` → skill paths; `required.catalog` drops `prompts/index.md`, `prompts/README.md` |
| `tools/aproda-sync/aproda-sync.json` | `inPlaceEdits`: remove the 9 `prompts/*` rows |
| `tools/aproda-sync/Sync-AprodaLayer.ps1` | `$staleCleanup` tombstones: 12 prompts + `prompts/index.md` + `prompts/README.md` + VS Code-migration leftovers `skills/skill-agent-instructions/{al-*}` (12 folders); remove `prompts/` only if empty |
| `tools/aldc-validate/index.js` | Drop the `prompts/index.md` flat-catalog check; count workflows from skills |
| `docs/copilot-reference.md` | Workspace Structure tree, BC Agents Pack workflow names |
| `.github/decisions.aproda.md` | D-57; D-4/D-46 annotated; D-7 register rows for the 9 in-place-edited prompts retired |
| `skills/skill-aproda-aldc/SKILL.md`, `skills/skill-aproda-aldc-release/SKILL.md` | Workflow = skill; catalog step |
| `agents/*.agent.md` | `@workspace use al-…` → `/skill-al-…` |
| `.gitignore`, `.npmignore`, `package.json`, `collections/al-development.collection.yml`, `mkdocs.yml`, `scripts/*.js` | Path references to `prompts/` |
| `CHANGELOG.aproda.md` | Release note incl. renamed slash commands |

**Not changed (Upstream history / docs site):** `docs/framework/**`, `docs/decisions/ADR-*`,
`docs/prompts/**`, `packages/foundation/**` — recorded as a known gap in D-57.

## Phases

| Phase | Content | Gate / state |
|---|---|---|
| 0 | Backlog entry, this plan, D-57 (proposed), branch | ✅ 2026-12-17 |
| 1 | Diff script: each prompt vs. its VS Code-migrated `SKILL.md` and vs. our converted skill; classify each workflow as tool-dependent or not (D8); evidence `E-009-evidence-run-1.md` | ✅ 2026-12-17 |
| 2 | Convert 10 workflows + D7 merge (rules above) | ✅ 2026-12-17 — HITL review in the PR |
| 3 | Catalogs and registries (table above) | ✅ 2026-12-17 — COMPLIANT, 2 known warnings |
| 4 | Live test in a new Copilot-harness session, in a project pulled from this branch: skills visible in *Chat: Open Customizations → Skills*, invocable as slash commands, one representative run each for `/skill-al-build` and `/skill-al-spec-create` with tool activity compared to the former prompt | ⏳ open — needs a human in VS Code |
| 5 | Delete `prompts/`, add tombstones | Pull dry run on a copy of *Aproda DO CH PTE* and *Aproda DMS on Azure Base*: no prompts, no nested `skill-agent-instructions/al-*`, no duplicates; then release — ✅ 2026-12-17 dry run passed on both copies; release pending |

## Risks

- **Upstream merge conflict:** Upstream still ships `prompts/`. Deleting them is an in-place change
  (D-2): every future Upstream merge touching a prompt conflicts and must be ported to the skill by hand.
- **Muscle memory:** slash command names change; release note + `copilot-instructions.md` must lead with the mapping.
- **Project-own prompts:** projects may hold their own `*.prompt.md`; tombstones list exact file names only.
- **Agent tool IDs (outside this epic, same deadline):** the guide warns that Local tool IDs may not have
  identical Copilot-harness equivalents. All 11 agents carry Local-style `tools:` lists
  (`edit/editFiles`, `SShadowSdk.al-lsp-for-agents/…`). Unavailable tools are ignored silently, so D8 only
  works if the bound agent's tools resolve. Propose a separate backlog item; Phase 4 records what the
  harness actually exposes for the two tested agents.
