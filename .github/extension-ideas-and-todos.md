# Aproda ALDC Extension Ideas

> Curated fork backlog for proposed Aproda-ALDC enhancements.
>
> This is a fork-only, versioned file. It is intentionally not named with the
> `.aproda.` infix and is not listed in `tools/aproda-sync/aproda-sync.json`.
> The allowlist syncer therefore never distributes it to consuming project
> repositories.
>
> A proposal becomes implementation work only after explicit approval. Then
> create a dedicated `.github/plans/{req_name}/` folder with the required
> specification, architecture, and test plan. Record enduring architectural
> decisions in `decisions.aproda.md` only after adoption.
>
> `.github/plans/` is reserved for the ALDC tool itself. Plans for proposed
> **extensions** to the tool (this backlog) are worked on in `_A-ALDC-Plans/{id}-{req_name}/`
> at the repo root instead.

## Status Board

| ID | Idea | Source | Value | Status |
| --- | --- | --- | --- | --- |
| E-001 | Read-only upstream drift report for Aproda Sync | DSC `sync/upstream-2026-08-24` | High | Proposed |
| E-002 | Official Microsoft Learn MCP endpoint pilot | Dynamic-Technology-Partners `feat/official-microsoft-docs-endpoint` | Medium | Proposed |
| E-003 | Run Auto-Cleanup on task completion (Aproda VS Code extension command) | `todos.md` session note | Medium | Proposed |
| E-004 | Next AL object ID suggestion via a rule-based system + global per-repo assignment | Session note (Aproda) | Medium | Proposed |
| E-005 | Tiered AI translation workflow for XLIFF (Adaptive Waterfall) | Session note (Aproda) | High | In Progress |
| E-008 | Use BCQuality for **implementation**, not only for review (shift-left) | Session note (Aproda), 2026-09-25 | High | Proposed |
| E-009 | Migrate the 12 prompt-file workflows to flat agent skills (prompt files deprecated) | Audit side-finding, 2026-09-29 | High | In Progress |
| E-010 | AL MCP integration (`altool launchmcpserver`) as a reusable skill | Prototype in Gustav Gerig AG Base, 2026-10-15 | High | Approved |
| E-012 | BC Data Access skill — agents read live BC sandbox data via a signed API | Colleague prototype in Relesta AG, 2026-11-13 | High | Approved |
| E-013 | Private repositories: toolkit fork + BCQuality-Aproda | Maintainer request, 2026-11-17 | High | In Progress |

## Status Values

- `Proposed`: Captured and awaiting explicit approval.
- `Approved`: Create the corresponding implementation plan.
- `In Progress`: Approved plan is being implemented.
- `Implemented`: Delivered and validated; record a durable decision when applicable.
- `Rejected`: Not pursued; retain the reason below.

## E-001 - Read-Only Upstream Drift Report for Aproda Sync

- **Status:** Proposed
- **Source:** DSC Group branch `sync/upstream-2026-08-24`
- **Problem:** The Aproda layer has an allowlist-based syncer and fleet tools, but no consolidated read-only report that highlights upstream drift, retained Aproda overlays, and workflow conflicts before a pull or fleet update.
- **Proposal:** Add a non-mutating report mode under `tools/aproda-sync/` that compares the fork's upstream baseline, Aproda in-place edits, and source/target layer state.
- **Constraints:** Preserve the existing allowlist overlay model; never auto-merge upstream; never overwrite project or AL-Go files; support `-WhatIf`; remain SRP-safe.
- **Acceptance Criteria:**
  - Generates a readable summary and machine-readable report.
  - Identifies files affected by upstream drift and deliberate Aproda in-place edits.
  - Identifies workflow conflicts without modifying either repository.
  - Works for a single target and can be consumed by fleet-status tooling.
- **Approval Gate:** Approve a dedicated implementation plan before code changes.

## E-002 - Official Microsoft Learn MCP Endpoint Pilot

- **Status:** Proposed
- **Source:** Dynamic-Technology-Partners branch `feat/official-microsoft-docs-endpoint`
- **Problem:** The Claude plugin currently configures `microsoft-docs` through the third-party `@nicholasglazer/microsoft-docs-mcp` npx package.
- **Proposal:** Pilot the official Microsoft Learn MCP HTTP endpoint behind the existing `microsoft-docs` server identifier.
- **Constraints:** Do not change agent prose or server identifiers during the pilot; preserve a documented rollback path to the current stdio configuration; do not modify unrelated MCP servers.
- **Acceptance Criteria:**
  - Documentation search and code-sample retrieval provide equivalent or better results.
  - Claude Code supports the configured HTTP MCP transport in the supported target environment.
  - Connection, proxy, timeout, and fallback behavior are documented.
  - The current stdio configuration can be restored without changes to agent instructions.
- **Approval Gate:** Approve an isolated configuration and validation plan before changing the plugin configuration.

## E-003 - Run Auto-Cleanup on Task Completion

- **Status:** Proposed
- **Source:** `todos.md` session note (Aproda)
- **Problem:** After an implementation task is considered done, uncommitted files are not automatically passed through `al-code-outline`'s code-cleanup command (e.g. "Run Code Cleanup on Uncommited Files in the Active Project"). There is currently no hook that connects "agent marked the implementation as finished" to that cleanup action.
- **Proposal:** Add a manual command to the existing Aproda VS Code extension (e.g. "Aproda: Run Post-Implementation Cleanup") that internally calls `vscode.commands.executeCommand('<al-code-outline-cleanup-command-id>')`. The relevant ALDC agents/prompts recommend running this command to the human at the delivery boundary (same HITL pattern as the other gates in this framework); it is not invoked autonomously.
- **Constraints:** No real "implementation finished" event exists in the VS Code API — chat/agent session completion is not exposed to extensions, so this cannot be a fully automatic trigger; it must remain a human-invoked command, not bound to `onDidSaveTextDocument`/git events. The exact `al-code-outline` command ID must be confirmed via *Preferences: Open Keyboard Shortcuts* → filter "Code Cleanup" → *Copy Command ID*, not guessed. Requires real extension code (TypeScript), since `executeCommand` only exists inside the running Extension Host process and cannot be invoked from PowerShell/tasks/git hooks.
- **Acceptance Criteria:**
  - New command registered in the Aproda VS Code extension that invokes the confirmed `al-code-outline` cleanup command ID.
  - Command activates `al-code-outline` on demand if not already loaded.
  - Relevant agent/prompt guidance recommends running the command at the delivery boundary, without claiming it runs automatically.
  - Documented fallback/rollback: `alOutline.codeActionsOnSave` setting remains available as the zero-code alternative.
- **Approval Gate:** Approve a dedicated implementation plan (including the confirmed command ID) before code changes.

## E-004 - Next AL Object ID Suggestion via a Rule-Based System + Global Per-Repo Assignment

- **Status:** Proposed
- **Source:** Session note (Aproda)
- **Problem:** Multiple developers picking a "next free" AL object ID independently (e.g. from `app.json` `idRanges`) risk colliding IDs when several branches are worked on in parallel; there is no shared, authoritative record of which IDs are already claimed but not yet merged.
- **Proposal:** Add a rule-based "next object ID" suggestion to the Aproda VS Code extension: derive candidate IDs from the project's `idRanges` and existing object IDs in the repo, then check/reserve the suggestion against a **global assignment record scoped per repository** (not per branch/worktree) so concurrent developers don't get the same suggestion. Complements, rather than replaces, the existing `al_get_free_id` MCP tool (personal `al-tools.md` note), which only looks at local `.alpackages` state.
- **Constraints:** Must not write to shared BC objects or `app.json` automatically; suggestion only, human confirms before creating the object. The "global" assignment record must live somewhere reachable by every clone of the repo (e.g. a committed reservation file or a remote lookup) without becoming a merge-conflict-prone shared-write bottleneck. Extension-fork-only tooling classification (like other `tools/aproda-vscode-extension/` capabilities) unless a case is made for syncing it to projects.
- **Acceptance Criteria:**
  - Suggests the next free ID per object type, respecting `idRanges` boundaries and reserved sub-ranges.
  - Cross-checks against a per-repo global record so two developers requesting a suggestion around the same time get different IDs.
  - Never mutates `app.json` or creates objects; output is advisory only.
  - Documented conflict-resolution path if two developers still collide (e.g. simultaneous offline work).
- **Approval Gate:** Approve a dedicated implementation plan (including where the "global per-repo" record lives and how it stays authoritative) before code changes.

## E-005 - Tiered AI Translation Workflow for XLIFF (Adaptive Waterfall)

- **Status:** In Progress
- **Source:** Session note (Aproda)
- **Plans folder:** `_A-ALDC-Plans/E-005-translation-ai-workflow/`
- **Summary:** Cost-and-quality-optimized, staged AI translation workflow for BC/AL XLIFF files (Stage 0 delegated execution, Stage 1 deterministic resolution, Stage 2 terminology/glossary, Stage 3 adaptive retrieval). Stage 0 and Stage 1 are implemented and validated against a real BC app; Stage 2/3 are still design-only.

## E-008 - Use BCQuality for Implementation, Not Only for Review (Shift-Left)

- **Status:** Proposed
- **Source:** Session note (Aproda), 2026-09-25 — arose while deciding E-006 T-29
- **Problem:** BCQuality is consulted **only after the code exists**. `aldc.yaml → external.bcquality.consumedBy` lists exactly three agents: `al-review-subagent`, `dredd`, `al-triage`. The knowledge that would have prevented a defect is therefore applied at the moment the defect is *found*, not at the moment it is *written* — every cited finding is, by construction, rework.
- **Proposal:** Let the authoring side consult BCQuality **through the same routed contract**: invoke `skills/entry.md` with a task context whose `goal` describes authoring rather than reviewing, and apply the dispatched knowledge while writing. Candidate consumers: `al-implement-subagent` (per phase, scoped to the objects it is about to create) and `al-developer`.
- **Constraints:**
  - **Today's action skills are *review* skills** (`microsoft/skills/review/al-*-review.md`) — they judge finished code against a diff or file. Reusing them naively for authoring is a category error. An authoring path needs either a new action skill in the **`custom/`** layer (which exists for exactly this) or direct consumption of the knowledge files, shaped by READ.
  - **Never by ad-hoc search.** Routed consumption is what enforces the relevance filters (`bc-version`, `technologies`, `countries`, `application-area`) and the consumer's policy pruning — BCQuality states the guarantee explicitly: *"policy-excluded rules cannot leak into discovery."* A grep bypasses both, and can surface an `## Anti Pattern` body without its label.
  - **Token budget and double work.** If implementer and reviewer both consult, findings duplicate and cost doubles. Ownership per domain must be defined — e.g. the implementer consumes knowledge, the reviewer keeps the citable verdict.
  - Must degrade exactly like the review path: absent clone → `not-applicable`, never blocking.
- **Acceptance Criteria:**
  - The authoring agent applies cited BCQuality knowledge and names it in its skills-evidencing line.
  - No duplicated findings between implementation and review for the same object.
  - Measurable effect: fewer BCQuality findings at review time for comparable phases.
  - Works through `entry.md`; no direct knowledge-file globbing.
- **Approval Gate:** Approve a dedicated plan before any change. Depends on E-006 Block 4 (`#bcquality` tool / resolver) being in place, since the authoring path needs the same access channel.

## E-009 - Prompt Files Deprecated: Migrate Workflows to Agent Skills

- **Status:** In Progress (approved 2026-12-17, Marek; decision record D-57 proposed, D-16 pending confirmation)
- **Source:** Side-finding while auditing `al-spec.create.prompt.md`, 2026-09-29
- **Plans folder:** `_A-ALDC-Plans/E-009-prompt-files-deprecation/` — `E-009-plan.md` (finding, observed migration behaviour, decisions, name mapping, catalog list, phases)
- **Problem:** All 12 ALDC workflows are `*.prompt.md` files. Copilot-harness (Agent Host) sessions do not load prompt files; the Local harness that does is removed in February 2027. VS Code's experimental migration nests the converted skills under an unrelated skill folder, drops `agent`/`model`/`tools`, and leaves stale catalogs.
- **Proposal:** Convert each workflow deliberately into a flat skill `skills/skill-al-<name>/SKILL.md` (Aproda: `skills/skill-aproda-al-doc-update/`), explicit invocation only; merge the two identical agent-instructions prompts into the existing `skill-agent-instructions`; bind tool-dependent workflows to an existing agent; update every D-46 catalog, `aldc.yaml` and the sync manifest; verify in a Copilot-harness session, then delete the prompt files and tombstone them plus the built-in migration's nested output in projects.
- **Constraints:** Skill `name` must equal the folder name (`[a-z0-9-]`, else silent load failure); bodies unchanged except input handling and required-tools notes; Upstream still ships prompts (in-place divergence, D-2).
- **Acceptance Criteria:** `aldc-validate` clean; 10 new workflow skills + extended `skill-agent-instructions` listed as slash commands in a Copilot-harness session; no prompt files and no nested `skill-agent-instructions/al-*` folders left in a pulled project; one representative workflow run matches the former prompt's result.
- **Approval Gate:** Passed 2026-12-17 (decisions D1–D6 in `E-009-plan.md`). D-57 adopted on PR approval with D-16 confirmation.

## E-010 - AL MCP Integration as a Reusable Skill

- **Status:** Approved (2026-10-15, Florian; decision record D-53, D-16 confirmed)
- **Source:** Validated prototype in *Gustav Gerig AG Base* (`Base/.vscode/mcp.json` + `Start-AlMcpWithFkhCredential.ps1`), 2026-10-15
- **Plans folder:** `_A-ALDC-Plans/E-010-al-mcp-integration/` — `E-010-plan.md` (architecture + review), `E-010.spec.md`, `E-010.test-plan.md`, `E-010.rollout.md`
- **Problem:** Agents cannot build a specific project in a multi-root workspace (`al_build scope:current` follows the focused editor), cannot compile without producing an `.app`, and cannot publish or run a single test codeunit. The prototype solves this for one repo with hardcoded target and project paths.
- **Proposal:** New `skill-aproda-al-mcp` (SRP-safe starter + shared target/`altool` library), registered by the Aproda extension; one git-ignored target selection (`aldc.local.json`) for extension, starter and DRV; DRV engine prefers the `altool` CLI per step; every publish through the Dev Endpoint; credentials from the existing Fkh DPAPI store; DRV stays the lifecycle and phase-gate owner.
- **Constraints:** Target is a per-call parameter of MCP `al_publish` — every call carries the complete target bundle; Tier-2/3 tool calls need HITL. No secret in any file or global environment. Missing credential must degrade to build-only, never remove the whole tool set.
- **Acceptance Criteria:** See `E-010-plan.md` (*Acceptance criteria*) and `E-010.test-plan.md`.
- **Approval Gate:** Passed 2026-10-15 (Phase-0 measurements complete, D-53 recorded). Each phase is gated as listed in `E-010-plan.md` → *Phases*.

## E-012 - BC Data Access Skill (Read Live BC Data from Agents)

- **Status:** Approved (2026-11-13, Florian; decision record D-55, D-16 confirmed)
- **Source:** Colleague prototype in the *Relesta AG* project (`skill-aproda-data-access` + 4 AL objects + `DataAccessApi.ps1`), reviewed 2026-11-13
- **Plans folder:** `_A-ALDC-Plans/E-012-bc-data-access-skill/` — `E-012-plan.md` (analysis, findings, decisions, live runs 1–3), `E-012.spec.md`, `E-012.test-plan.md`, evidence `E-012-evidence-run-{1,2,3}.md`
- **Problem:** No ALDC agent can read live BC records. Support cases and root-cause analysis on customer setups depend on the user looking data up by hand.
- **Proposal:** New `skill-aproda-bc-data-access` for SaaS: browser Entra login (auth code + PKCE) → the skill installs its own read-only app (`DA APD`, IDs 91050–91099) as a PTE through the Automation API → generic table reader via the app's API page → guarded uninstall with data deletion + unpublish. `al-triage` wired in place; generally discoverable through the skill description.
- **Constraints:** Read-only, also on production; personal customer data never persisted in `plans/`, `documentation/` or git; identity guard (app id + name + publisher + PTE) before every uninstall/unpublish; Automation API `extensionUpload` is deprecated (removal planned 2027 wave 1); BC MCP Data Query Tools re-evaluated with BC 29.
- **Acceptance Criteria:** See `E-012.test-plan.md` → *Acceptance*.
- **Approval Gate:** Passed 2026-11-13. Implementation per `E-012.spec.md` (phase 3), live validation per the test plan (phase 5).

## E-013 - Private Repositories (Toolkit Fork and BCQuality-Aproda)

- **Status:** In Progress (approved 2026-11-18/2026-12-14, Florian; decision record D-56, D-16 confirmed)
- **Source:** Maintainer request, 2026-11-17
- **Plans folder:** `_A-ALDC-Plans/E-013-private-repository/` — `E-013-plan.md` (analysis, decisions, runbook, security and sensitive-data review)
- **Problem:** The fork and `BCQuality-Aproda` are public forks of public repositories. Going private needs leaving the fork network, a replacement for the Environment release approval (not available for private repositories on GitHub Team), and an extension that handles a missing GitHub credential instead of failing silently.
- **Proposal:** Release workflows by manual dispatch with a typed version; extension 0.3.4 with sign-in paths, REST tag check for self-update, access diagnostics, and layer tags trusted only on `aproda`; then leave the fork network and switch both repositories to private (manual runbook steps).
- **Constraints:** Everything pushed before the switch stays publicly retrievable through the former fork network; the URL stays unchanged (managed cache, extension, `aldc.yaml`); no tag ruleset (accepted residual risk on the VSIX path).
- **Acceptance Criteria:** See `E-013-plan.md` → *Acceptance criteria*.
- **Approval Gate:** Repository changes merged and extension 0.3.4 released before the visibility switch.
