---
name: skill-aproda-aldc
description: "Explain, extend, change, or maintain the Aproda ALDC layer (the .aproda. fork customization on top of ALDC Core). Triggers on: extend/modify/add Aproda skill/agent/instruction/workflow, .aproda. convention, decisions.aproda.md, readme.aproda.md, stacking vs in-place edit, skill-aproda-*, Upstream-touch register, overlay sync, 'what is the Aproda layer', onboarding questions about ALDC. Also the knowledge entry point for Aproda infrastructure (site-profile.aproda.md). Aproda custom skill."
---

# Skill: Aproda ALDC — Explain & Extend the Customization Layer

> **Aproda custom skill** — the meta-skill for the Aproda ALDC layer itself. See `.github/readme.aproda.md` (how the layer works) and `.github/decisions.aproda.md` (why — the full decision record).
> **Two audiences:** the **many** who just ask what the layer is / why a rule exists (Explain mode), and the **few** who change it (Extend mode). Extend mode is **guarded** — see [`../../instructions/aproda-aldc-steward.aproda.instructions.md`](../../instructions/aproda-aldc-steward.aproda.instructions.md).

## When to Load

Load this skill when the task is **about the Aproda layer**, not about the BC extension being built:

- **Explain**: "what is the Aproda ALDC layer?", "why is X done this way?", "what does decision D-N mean?", onboarding questions about the framework, where a convention comes from.
- **Extend / change**: add a new Aproda skill/agent/instruction/workflow; change an existing Upstream behaviour; reroute an agent; decide stacking vs in-place edit; record a decision; maintain the Upstream-touch register; plan an overlay sync.
- **Infra lookup**: as the entry point to `.github/site-profile.aproda.md` (K: DVD, NST servers, SRP, remote-PS, paste mangling).

> This skill is **not** loaded for normal AL development. Building the BC extension uses the domain skills (`skill-api`, `skill-events`, …) and `skill-aproda-deploy-run-verify`. This one is meta — it changes/explains the **framework**, not the product.

## Knowledge map (where the truth lives — link, don't duplicate)

| Question | Source of truth |
|----------|-----------------|
| *How* does the layer extend ALDC? (conventions, naming, no override folder) | `.github/readme.aproda.md` |
| *Why* is it built this way? (the full decision record) | `.github/decisions.aproda.md` |
| What infra do we run on? (K:, NST servers, SRP, remote-PS) | `.github/site-profile.aproda.md` |
| How is the runtime Deploy-Run-Verify Cycle standardized? | [`skill-aproda-deploy-run-verify`](../skill-aproda-deploy-run-verify/SKILL.md) |
| How are layer or VSIX releases prepared and approved? | [`skill-aproda-aldc-release`](../skill-aproda-aldc-release/SKILL.md) (fork-maintainer only) |
| Which model does each agent run on, and when do we escalate to Opus? | `decisions.aproda.md` → **D-22** (pins + Model Escalation Gate) |
| Which Upstream files did we touch in place? | `decisions.aproda.md` → *Upstream edits register* |
| Which catalogs must I update when adding a primitive? | `decisions.aproda.md` → **D-46** + Step 2.5 below |
| Repo orientation: the two layouts, what Copilot **actually** loads, currently known defects + how to re-verify them | [`00-ALDC-Aproda-Ground-Truth.md`](../../_A-ALDC-Plans/00-ALDC-Aproda-Ground-Truth.md) — 🔒 **fork-only** |

This skill **orchestrates and links** those; it never copies their content.

> **🔒 Scope note on the last row.** `_A-ALDC-Plans/` is in `aproda-sync.json → neverTouch`, so the
> Ground-Truth document **never ships to a consumer project**. In a project that link is dead — that is
> expected, not a defect; rely on the rows above. Load it when working **in the aproda-aldc fork**, where
> it is the fastest way to learn what is true right now (it carries a `## 4. Current state` section with
> a verification command per claim, so you never have to take it on faith).
>
> **Why the `.github/` companions are plain paths, not links.** `readme.aproda.md`,
> `decisions.aproda.md` and `site-profile.aproda.md` live under `.github/` in **both** layouts — but no
> single *relative* link can express that: from the fork's `skills/skill-aproda-aldc/` it would be
> `../../.github/…`, from a project's `.github/skills/skill-aproda-aldc/` it would be `../…`. Any one
> relative link is therefore broken in exactly one layout (verified 2026-09-23: three of them were
> broken in the fork and correct in a project, which is why nobody noticed). **Repo-root-relative plain
> paths are correct in both — use them for the companions.** Links to *toolkit* siblings
> (`../skill-…`, `../../instructions/…`) stay safe, because this skill always sits at
> `<toolkitRoot>/skills/<name>/`. See Ground-Truth §2.1.

## Explain mode

Answer from the knowledge map above. Core facts to convey when onboarding someone:

- The Aproda layer is a **fork customization on top of ALDC Core**, kept in the **same Upstream folders** — there is **no separate `aproda/` override folder, no agent clones, no `.vscode` discovery registration** (D-3/D-4/D-5).
- **Two mechanisms only** (the TL;DR of `readme.aproda.md`):
  1. **Net-new** things use the **`.aproda.` infix** (files) or **`skill-aproda-*`** prefix (folders) → they never collide → the allowlist overlay sync selects them deliberately.
  2. **Changes to Upstream behaviour** are **in-place edits** of the original file → the next-pull **merge conflict is the deliberate change-log**.
- The `.aproda.` infix keeps the **type suffix intact** (`.prompt.md`, `.instructions.md`, `.agent.md`) so default discovery + `applyTo` keep working with zero registration.
- When the user is **about to change** something, always surface the relevant **decision (D-N)** so they don't unknowingly revert a deliberate choice (this is the steward guardrail's whole purpose).

## Extend / change mode

### Step 0 — Guardrail (mandatory, HITL)
Editing any Aproda-layer file triggers [`aproda-aldc-steward.aproda.instructions.md`](../../instructions/aproda-aldc-steward.aproda.instructions.md). Before changing/relaxing anything:
1. Read `decisions.aproda.md`, identify the **relevant D-entry**.
2. Tell the user which decision the change touches, and whether it **changes/relaxes** a deliberate choice.
3. **Stop and get explicit confirmation** before editing.

### Step 1 — Choose the mechanism (the core decision)
When working in the Aproda-ALDC fork (only there), check the fork-local
`.github/extension-ideas.md` before proposing a new extension. It records
curated candidates and avoids duplicate proposals; it is intentionally not
distributed to project copies.

Use the `readme.aproda.md` "Stacking vs. changing" table:

| Intent | Mechanism | Touches Upstream? |
|--------|-----------|-------------------|
| "Additionally always do X" | **Stacking**: new `.aproda.instructions.md` (matching `applyTo`) | ❌ no |
| New capability (skill/agent/workflow) | **Net-new** `.aproda.` file / `skill-aproda-*` folder | ❌ no |
| Reroute an agent to a custom skill/step | **Indirection** — edit the agent in place | ✅ yes (D-2) |
| Change/relax an existing rule or flow | **In-place edit** of the original | ✅ yes (D-2) |

> **Stacking can only add/strengthen, never revoke** an Upstream rule (F-5). Anything that must *change or relax* existing behaviour requires an in-place edit and a register entry.

### Step 2 — Implement following the conventions
- Net-new file → `.aproda.` infix / `skill-aproda-*` folder, type suffix intact.
- In-place edit → keep it **additive and minimal** (smaller conflicts on the next pull).
- Persisted artifacts under `.github/**` are **English** (copilot-instructions rule).
- Editing any agent's `tools:` frontmatter → publisher casing is **exact-match, case-sensitive**
  against the installed extension ID (verified 2026-09-29, see `docs/copilot-reference.md` → *Tool
  publisher casing*) — a lowercase typo silently resolves to zero tools, no error. Backstopped by
  `tools/aldc-validate`'s `agentToolCasing` rule; don't rely on the rule alone when hand-editing.
- Tool-name segments in `tools:` (E-010 Wave B, Q-26): for an **extension LM tool** the segment after
  the extension ID is its `toolReferenceName` from the extension's `package.json`
  (`aprodaag.aproda-aldc/aldcConfiguration`, `…/bcquality`, `…/startAlMcp`); for an **MCP server tool**
  it is `<server label>/<tool>` (`al-mcp/al_build`). Prefer single qualified entries over
  `al-mcp/*`; never an unqualified `al_*`. Verify against `package.json` or the session's tool list.
  Backstopped by `aldc-validate`'s `agentToolNames` rule (`validation.alToolReferenceNames`,
  `validation.alMcpToolNames` in `aldc.yaml`).

### Step 2.5 — Update the catalogs (D-46, mandatory)

A primitive that follows D-2 and D-4 perfectly is still **invisible** until every catalog that enumerates it is updated. D-46 makes catalog synchronisation part of the change, not a follow-up — this is not hypothetical: `skills/index.md`, `agents/index.md`, `instructions/index.md`, and `.github/copilot-instructions.md` have each been found missing entries for skills/agents/instructions that existed on disk for months, and `prompts/index.md` was found describing an entirely different, obsolete workflow set from a prior major version.

| You added/removed/renamed | Update these |
|---|---|
| Skill | `skills/index.md` · entrypoint Skills table (mark 🟦 if Aproda) · `readme.aproda.md` inventory (if `skill-aproda-*`) · `docs/copilot-reference.md` if it belongs to a documented sub-area (e.g. BC Agents Pack) |
| Agent | `agents/index.md` · entrypoint Agent Routing **and** Quick routing guide · `readme.aproda.md` inventory (if `.aproda.`) |
| Workflow | `prompts/index.md` · `prompts/README.md` · entrypoint Workflows table · `readme.aproda.md` inventory (if `.aproda.`) |
| Instruction | `instructions/index.md` · entrypoint Auto-Applied Instructions table · `readme.aproda.md` inventory (if `.aproda.`) |
| Any | entrypoint header count + footer "Primitives" line · `docs/copilot-reference.md` Workspace Structure tree · `aldc.yaml` (`required`/`optional` for Core, `aproda.primitives` for layer) |

**Verify, don't recall.** Re-open each catalog and confirm the row and the count — don't rely on memory of having already done it earlier in the session. `aldc-validate`'s `catalogCoherence` / `aprodaInventoryCoherence` rules (D-47) are the automated backstop; `skill-aproda-aldc-release` re-checks at release time. Neither substitutes for doing it here.

**Two layouts, one table.** Catalog paths differ between fork (`skills/…`) and project (`.github/skills/…`). `readme.aproda.md`'s inventory uses the **project** layout; keep it consistent and never mix the two in one table.

### Step 3 — Record the decision
- Add/extend a **D-N entry** in `decisions.aproda.md` for any non-trivial design choice (rationale + rejected alternative).
- If you touched an Upstream file in place, add a row to the **Upstream-edits register** (file / change / decision / date) — this is the list the upgrade reviewer diffs against (D-6/D-7).

### Step 4 — Validate where you are, then flow back to the fork
- You are almost always editing a **working copy** of the layer inside a concrete project (so you can validate live — e.g. run `skill-aproda-deploy-run-verify`). That is fine and encouraged.
- **The change is only "real" once it flows back to the aproda-aldc fork** through the allowed overlay-sync path or a fork PR. Until then, a later layer apply can overwrite the local-only edit and project copies drift.
- Direction: **fork = source of truth**; projects = working copies that read+apply and may edit+validate, then contribute the change upstream through the approved sync or PR process.

## Distribution model

```
aproda-aldc fork (source of truth)
  │  allowlist overlay apply     ▲  approved sync / PR
        ▼                             │  (layer changes flow back)
project repo A / B / C  ── read + apply (many) ── edit + validate (few) ──┘
```

- **Only manifest-allowed layer artifacts ship to projects** via the overlay sync. Fork-only tooling and governance, including `skill-aproda-aldc-release`, remains in the fork.
- **Reading/applying** happens in every project; **changing** happens where the need arises (with live validation), then **must** flow back to the fork.
- A repo that does **not** carry the full subtree relies on the personal **user-memory** summary of the infra facts as a fallback (redundant by design, like the self-describing `hitl-validation-issues.md`, D-11).

## Constraints

- This skill **explains and orchestrates** the layer; it does not duplicate `readme.aproda.md` / `decisions.aproda.md` / `site-profile.aproda.md` — it links them.
- Extend mode is **gated by the steward guardrail** (HITL stop). Never change/relax an Upstream behaviour without surfacing the D-entry and getting confirmation.
- It does **not** build BC product code — that is the domain skills + agents.
