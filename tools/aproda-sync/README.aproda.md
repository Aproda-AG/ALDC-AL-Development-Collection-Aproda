# aproda-sync — the Aproda ALDC layer syncer

This folder is the **machinery that keeps the Aproda fork layer and a consuming
project in sync**. It is the `.aproda.` customization layer's transport: an
allowlist-driven OVERLAY syncer plus thin launchers. This README is the entry
point for a human or an AI agent that needs to understand or extend it.

> **Authority**: the *why* behind every design choice lives in
> [`../../decisions.aproda.md`](../../decisions.aproda.md) (decisions **D-18 / D-19 / D-20**).
> This README is the *map*; that file is the *law*. When they disagree, the
> decisions file wins — and you should update this README.
>
> **Guardrail (D-16)**: every file here is part of the `.aproda.` layer. Editing
> it is a deliberate fork-bound change — see
> [`../../instructions/aproda-aldc-steward.aproda.instructions.md`](../../instructions/aproda-aldc-steward.aproda.instructions.md).
> Changes must flow back to the fork, not silently diverge in one project.

## Quick start

**Fork**: <https://github.com/Aproda-AG/ALDC-AL-Development-Collection-Aproda>

### Onboard a new project (run from the aproda-aldc fork clone)

1. **Clone the fork** once (your machine-local source of the layer + the engine).
   The repository is private: sign in with your Aproda GitHub account first.
   ```powershell
   git credential-manager github login
   git clone https://github.com/Aproda-AG/ALDC-AL-Development-Collection-Aproda
   ```
2. **Commit everything in the target repo first** — safety net. The bootstrap
   overlays files into it; a clean working tree makes the change reviewable (and
   trivially revertible) via `git status` / `git diff`.
3. In the **fork clone**, trigger the VS Code task **`Aproda: Init New Project`**
   (`Ctrl+Shift+P → Tasks: Run Task → Aproda: Init New Project`) → pick the
   target repo from the list → done.
   → pull + framework settle-pull + init run automatically, and a filled
   `Start-Pull.ps1` is left in the target. **Ready.**

   *Fallback (no task / SRP-safe manual run):* open
   `tools/aproda-sync/Start-InitNewProject-SRP-Safe.ps1` → `Ctrl+A` →
   **PowerShell: Run Selection**.

### Recurring: pull the latest layer into a project

Open `Start-Pull.ps1` in the project (`.github/tools/aproda-sync/`) →
**Run Selection**. Only `APRODA_FORK_PATH` is filled in; the scriptdir
self-locates. (See *Two ways `Start-Pull.ps1` comes to exist* below.)

## Mental model in one picture

```
   FORK (ALDC-AL-Development-Collection-Aproda)          PROJECT (this repo)
   primitives at REPO ROOT:                              everything under .github/:
     agents/ skills/ instructions/ tools/ ...    <───►     .github/agents/ skills/ ...
                                                  pull
                                                  push
```

- **Fork layout**: toolkit primitives sit at the **repo root**.
- **Project layout**: the same primitives live under **`.github/`**.
- The syncer **translates between the two layouts** (the `layouts` block in
  `aproda-sync.json`). A few files stay under `.github/` on **both** sides
  (`dotGithub` exceptions). `aldc.yaml` is a **dual-variant** file: copied
  verbatim except its `toolkitRoot` line, rewritten per side.

## The files

| File | Role |
|------|------|
| `Sync-AprodaLayer.ps1` | **The engine.** Resolves the allowlist, translates layouts, copies files OVERLAY-only (never deletes). `-Direction pull\|push`, `-ForkPath` (mandatory), `-ProjectRoot` (optional, `.git`-walk default), `-WhatIf`. |
| `aproda-sync.json` | **The allowlist (D-18).** Default = SAFE: a path not matched here is invisible in **both** directions. Holds `layouts`, `dualVariant`, `includeGlobs`, `includeFiles`, `inPlaceEdits`, `includeAldcFramework`, `neverTouch`. |
| `Initialize-AprodaProject.ps1` | **One-time project bootstrap.** Seeds `plans/memory.md`, maintains the `.gitignore` Aproda block, ensures the workspace roots + `chat.useCustomizationsInParentRepositories`. Idempotent. Anchors via `.git`-walk. Chains `Migrate-AprodaProjectLayout.ps1` as its last step. |
| `Migrate-AprodaProjectLayout.ps1` | **Upgrade path from the pre-Block-4 layout (T-35).** Removes a stale root `aldc.yaml` once `.github/aldc.yaml` exists and looks like a real config; swaps a legacy sibling BCQuality workspace root for `.external` once it exists; drops `BCQUALITY_HOME` from the workspace file. Idempotent, no-op on an already-migrated project, `-WhatIf`-able, never touches an unparseable `*.code-workspace`. A workspace file that DOES parse (including one with `//` comments) is rewritten without them; the original is saved once to a sibling `.bak` before the first edit. See "Migrating a pre-Block-4 project" below. |
| `Migrate-AprodaDrvConfig.ps1` | **Upgrade path off the retired Deploy-Run-Verify config (E-010 Wave C, D-57).** Chained as Init 6. Finds `deploy-run-verify.config.jsonc` / `testloop.config.jsonc` with a bounded scan, carries a unanimous `fkhSyncMode: ForceSync` over to `aldc.local.json -> drv.syncMode` (only with a valid target and no existing `drv.syncMode`), untracks (`git rm --cached`, exit code checked) and deletes the files, untracks the machine-local `Start-Pull.ps1` / `Start-Push.ps1` (kept on disk) and reports `.vscode/tasks.json` references without editing. Idempotent, `-WhatIf`-able. Untracked / modified configs are deleted only after confirmation (Apply Toolkit) and otherwise kept as manual. See "Migrating off the Deploy-Run-Verify config" below. |
| `Bootstrap-AprodaProject.ps1` | **Zero-seed onboarding** of a FRESH repo from a fork clone: pull → settle-pull (framework) → init → generate a filled `Start-Pull.ps1`. `-ProjectRoot` (mandatory), `-ForkPath` (optional), `-Force`, `-WhatIf`. |
| `Start-Pull.ps1.template` | Recurring **pull** launcher. Self-locates `APRODA_SYNC_SCRIPTDIR`; only `APRODA_FORK_PATH` is filled. Copy → `Start-Pull.ps1` (git-ignored). |
| `Start-Push.ps1.template` | Recurring **push** launcher (same self-location; one path to fill). Copy → `Start-Push.ps1` (git-ignored). |
| `Start-InitNewProject.ps1` | **Fork-only**, committed (not a template, not synced). Pick a target folder → bootstrap it. Self-locates the fork from its own path. Triggered via the VS Code task (see below) or via `Start-InitNewProject-SRP-Safe.ps1`. |
| `Start-InitNewProject-SRP-Safe.ps1` | **Fork-only** manual launcher for `Start-InitNewProject.ps1`. Open → `Ctrl+A` → **Run Selection**. Machine-agnostic (self-locating). Use when the VS Code task is unavailable. |
| `fleet/Get-AprodaFleetStatus.ps1` | **Fork-only fleet tool.** Scans sibling project repos; reports layer version and status (`OK` / `UPDATE` / `DRIFT` / `NONE`). With `-FullDiff` runs a full SHA-256 layer compare. Writes a JSON report to `fleet/_status-output/`. |
| `fleet/Start-FleetUpdate.ps1` | **Fork-only fleet tool.** Updates all project repos whose layer version is older than the fork by running a pull via the engine. Supports `-WhatIf`. |
| `fleet/Start-FleetGather.ps1` | **Fork-only fleet tool.** Brings in-place edits from selected project repos back into the fork (push direction). Conflict guard: aborts if the fork has uncommitted tracked changes. Interactive repo selection (Out-GridView / console fallback). Supports `-WhatIf`. |

## Migrating a pre-Block-4 project (T-35)

`Initialize-AprodaProject.ps1` chains `Migrate-AprodaProjectLayout.ps1` as its last
step, so an existing project onboarded before Block 4 is migrated **automatically on
its next pull, with no opt-out**:

- The stale repo-root `aldc.yaml` is deleted once `.github/aldc.yaml` exists and looks
  like a real config.
- The legacy sibling BCQuality workspace root (`../BCQuality-Aproda`) is replaced with
  the tracked `.external` root, and any `BCQUALITY_HOME` entry is dropped from the
  workspace file — both are silent, irreversible rewrites of a tracked file.
- If your `*.code-workspace` carries `//` comments or custom formatting, they are lost
  in that rewrite (PowerShell's JSON parser tolerates comments on read but cannot
  reproduce them on write). The original is saved once, before the first edit, next to
  the workspace file as `<name>.code-workspace.bak` (git-ignored) — the migration
  report names it explicitly. To restore your prior workspace file, copy the `.bak`
  back over the `.code-workspace` file and re-apply your customizations by hand; there
  is no automated undo.
- This is a one-way migration by design (D-49) — it is not previewed without asking
  first. To see what it would do before it runs, invoke it directly:
  ```powershell
  $src = Get-Content "$env:APRODA_SYNC_SCRIPTDIR\Migrate-AprodaProjectLayout.ps1" -Raw
  & ([ScriptBlock]::Create($src)) -WhatIf
  ```
  (`Initialize-AprodaProject.ps1` itself does not support `-WhatIf` — its own Init
  1-4 steps write unconditionally.)

## Migrating off the Deploy-Run-Verify config (E-010 Wave C, D-57)

`Initialize-AprodaProject.ps1` chains `Migrate-AprodaDrvConfig.ps1` as **Init 6**, right after Init 5. The
Deploy-Run-Verify engine no longer reads a config file; a leftover file makes it stop with
`CONFIG_MIGRATION_REQUIRED` until the migration ran. Every output line is prefixed `Init 6:` (the VS Code extension
parses `[delete]`, `[untrack]`, `[syncMode]`, `[manual]`, `[current]`, `[next]` lines for its Apply preview):

1. Find the config files (bounded scan: skips `.git`, `.github/skills`, `.github/tools`, `.external`, `.alpackages`,
   `node_modules`, junctions/symlinks and nested git repos; an unreadable folder → `[manual]`) and classify them with
   git: tracked-clean, tracked-modified, staged, untracked.
2. Carry over only `fkhSyncMode: ForceSync` → `aldc.local.json -> drv.syncMode`, and only when every file that sets it
   agrees, all files parse, a valid AL target is selected and `drv.syncMode` is not yet set. Otherwise `[syncMode]`
   says why it was not applied. Never creates `aldc.local.json`; never copies target, company or paths.
3. `git rm --cached` (exit code checked), then delete. A failed untrack keeps the file (`[manual]`). **Untracked,
   staged and locally modified files cannot be restored from git** — they are marked `not recoverable from git` and
   deleted only on the *Apply Toolkit* path, after the user confirmed the preview (the extension sets
   `APRODA_DRV_DELETE_UNRECOVERABLE=1`). A `Start-Pull.ps1` or manual run keeps them and reports `[manual]`.
4. Untrack `.github/tools/aproda-sync/Start-Pull.ps1` / `Start-Push.ps1` if tracked (files stay on disk).
5. Report any `.vscode/tasks.json` that still references `Invoke-AprodaDeployRunVerify` or a retired config file
   (never edited).
6. Summary and follow-ups: *Select AL Target* if no target is stored, the agent asks for the company on the first test
   run, commit the staged deletions.

Preview without changing anything:

```powershell
$src = Get-Content "$env:APRODA_SYNC_SCRIPTDIR\Migrate-AprodaDrvConfig.ps1" -Raw
& ([ScriptBlock]::Create($src)) -WhatIf
```

A staged deletion can be undone with `git restore --staged <file>` (then restore the file with `git restore`).

## How to run it (SRP-safe)

The estate's Software Restriction Policy blocks **path-based** PS execution, so
everything is loaded **content-based**:

```powershell
$src = Get-Content "$env:APRODA_SYNC_SCRIPTDIR\Sync-AprodaLayer.ps1" -Raw
& ([ScriptBlock]::Create($src)) -Direction pull -ForkPath $env:APRODA_FORK_PATH
```

In practice you don't write that — you use a launcher:

| You want to… | Preferred | Fallback (SRP-safe manual) |
|--------------|-----------|----------------------------|
| Pull the layer into this project | open `Start-Pull.ps1` → **Run Selection** | — (self-locating, already SRP-safe) |
| Push local layer edits to the fork | open `Start-Push.ps1` → **Run Selection** | — |
| Onboard a brand-new repo (from fork) | `Ctrl+Shift+P` → **Tasks: Run Task** → **`Aproda: Init New Project`** | open `Start-InitNewProject-SRP-Safe.ps1` → `Ctrl+A` → **Run Selection** |
| *(Fork admin)* Check status of all local project repos | open `fleet/Get-AprodaFleetStatus.ps1` → **Run Selection** | add `-FullDiff` for content compare |
| *(Fork admin)* Update outdated project repos to current layer | open `fleet/Start-FleetUpdate.ps1` → **Run Selection** | add `-WhatIf` to preview first |
| *(Fork admin)* Gather in-place edits from project repos into fork | open `fleet/Start-FleetGather.ps1` → **Run Selection** | add `-WhatIf` to preview first |

> **Always dry-run first** when unsure: the engine supports `-WhatIf` (shows the
> resolved file set and writes nothing).

## Two ways `Start-Pull.ps1` comes to exist

1. **Generated** by the bootstrap during onboarding — the fork path is injected
   (correct-by-construction), the scriptdir is left empty (self-located).
   Zero-config.
2. **Hand-copied** from `Start-Pull.ps1.template` — fill the **one** fork path;
   the scriptdir self-locates.

## Extending it — the rules that bite

- **Add a new layer file?** If it carries the `.aproda.` infix or lives under
  `skills/skill-aproda-*/`, it is picked up **automatically** (D-4). Otherwise add
  it to `includeFiles` in `aproda-sync.json`.
- **Self-location** (`$PSScriptRoot` → `$psEditor` fallback) only works for files
  that physically sit in `.../tools/aproda-sync`. A separate repo (the fork) can
  **never** be self-located — that path stays manual.
- **`else { @() }` is a trap** in PowerShell: the `@()` branch is enumerated to
  *nothing* and the variable becomes `$null`. Wrap the whole conditional:
  `$x = @(if (cond) { ... })`.
- **Encoding-safe anchoring (D-19)**: resolve the repo root by walking up to
  `.git` with pure path ops — never `git rev-parse` (it mangles umlauts under a
  non-UTF-8 console).
- **OVERLAY-only**: the syncer never deletes. Removing a file from the layer
  means deleting it on both sides by hand.
- **Never touch**: `plans/**`, `documentation/**` (except its `README.md`),
  `workflows/**` (except `bcquality-evidence.yaml`), `*.code-workspace`,
  AL-Go system files. The allowlist already protects these; `neverTouch` is a
  redundant tripwire.

## Glossary

- **Layer** — the `.aproda.` fork customization on top of ALDC Core.
- **Overlay** — copy-on-top, additive, never destructive.
- **Dual-variant** — same physical path, content diverges on a few rewritten lines.
- **Settle-pull** — the bootstrap's second pull, once `aldc.yaml` exists, that
  brings the ALDC framework a fresh repo's first pull cannot.
