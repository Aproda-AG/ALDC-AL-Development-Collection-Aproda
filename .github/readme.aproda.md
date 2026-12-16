# Aproda ALDC Layer — README

> **Version:** `1.2.0_aproda.20` &nbsp;·&nbsp; **ALDC base:** `4f3371f` (upstream merge-base 2026-08-18; not in sync — see `aldc.yaml → aproda.basePin`) &nbsp;·&nbsp; **Release:** CI-validated, started manually — scheme `<ALDC core.version>_aproda.<n>` ([`decisions.aproda.md`](decisions.aproda.md) D-17, D-25, D-56).
> Aproda's customization layer on top of **ALDC** (AL Development Collection).
> Fork: <https://github.com/Aproda-AG/ALDC-AL-Development-Collection-Aproda>
> Upstream: ALDC Core (tracked via `upstream` remote).

This file (and its sibling [`decisions.aproda.md`](decisions.aproda.md)) document **how Aproda extends and maintains ALDC** so the context is never lost between sessions or contributors.

---

## Features

What the Aproda layer adds on top of upstream ALDC:

| Feature | Description |
|---------|-------------|
| **ADO work item integration** | `skill-aproda-ado` — maps ADO work items to `req_name`, plans folder, and document headers; reads work item/PR context through the Azure DevOps MCP Server (Azure CLI fallback) and creates a PR / updates a work item only after HITL approval |
| **Deploy-Run-Verify Cycle** | `skill-aproda-deploy-run-verify` — build → dependency preflight → publish → sync → run tests → review against on-premises BC (ASINST) and Fkh containers; every publish goes through the Dev Endpoint (`altool publishapp`, fallback direct POST); a missing target dependency stops the run — Microsoft test libraries are installed automatically from the BC DVD, everything else is an HITL offer (D-51/D-52) |
| **AL MCP integration** | `skill-aproda-al-mcp` + the extension's `al-mcp` server — level-1 AL MCP access (`altool launchmcpserver`) for interactive single steps (the DRV loop stays on the engine): per-developer target selection in `aldc.local.json`, SRP-safe starter, start modes `auto`/`manual`, qualified tool names, tool tiers (compile/build/inspect ungated, publish/test after environment acknowledgement and per-call confirmation); D-53, live-validated on ASINST and Fkh |
| **BC data access (support/RCA)** | `skill-aproda-bc-data-access` — reads live data of a customer's BC SaaS environment (sandbox or production, read-only): browser sign-in, a session-lived helper app installed and removed through the Automation API behind an identity guard; wired into `al-triage`; D-55, live-validated. App source fork-only in `tools/aproda-bc-data-access/` |
| **BCQuality access** | The extension resolves the workstation's BCQuality clone (probe-verified), serves it to agents through the `#bcquality` tool and to the Explorer through the constant virtual workspace root `.external` (`aldc-external:/`); nothing of the clone is compiled or searched (D-49/D-54) |
| **Fkh transport** | `skill-aproda-fkh` — verified Fkh target resolution (`fkh listcontainers`), app-state inspection (`fkh getappinfo`), recovery and the credential store; publishing to Fkh uses the same Dev Endpoint chain as ASINST (D-53) |
| **AI translation workflow (XLIFF)** | `skill-translate` + `tools/aproda-ps-xliffsync/` — tiered Adaptive Waterfall for XLIFF translation (Stage 0 delegated batch translation with a PoEdit approval gate; Stage 1 deterministic invariant/memory resolution); Stage 0/1 VALIDATED against a real BC app |
| **HITL Validation instruction** | Auto-applied guardrail that wires the Deploy-Run-Verify Cycle into the HITL Validation phase |
| **Layer meta-skill** | `skill-aproda-aldc` — explains and extends the Aproda customization layer itself; entry to `site-profile.aproda.md` |
| **Steward guardrail** | HITL instruction that triggers on any proposed layer edit — all changes require explicit confirmation |
| **Doc-update workflow** | `/al-doc-update` — updates living documentation after implementation; integrated into `al-developer` and `al-conductor` |
| **VS Code extension** | `tools/aproda-vscode-extension/` — guided setup walkthrough, managed toolkit cache with release channels, project apply/update with layout migration, BCQuality resolver + `.external` mount, AL MCP server provider, chat tools `#aldcConfiguration` / `#bcquality` / `#startAlMcp`, validation, and internal VSIX self-update |
| **Release skill** | `skills/skill-aproda-aldc-release/` — fork-maintainer-only release governance for the layer and internal VSIX |
| **Overlay sync tool** | `tools/aproda-sync/` — allowlist-driven syncer to push/pull the layer between fork and projects (`Start-InitNewProject`, `Start-Pull`, `Start-Push`) |
| **Site profile** | `.github/site-profile.aproda.md` — concrete infrastructure facts (K: drive, NST servers, SRP, remote-PS) |

---

## Install via VS Code extension (Recommended)

> [!IMPORTANT]
> - ⚠️ (Noch) nicht kompatibel mit ACT (Aproda Copilot Template) von Antionio. **Nicht getestet und nicht empfohlen, beides gleichzeitig in einem Repo zu verwenden**

```mermaid
flowchart TB
   subgraph R1["1 · Install and apply"]
      direction LR
      A["Install internal<br/>Aproda ALDC VSIX"] --> B["Open target<br/>Git repository"] --> C["Open Get Started"] --> D["Configure Settings"] --> E["Apply Toolkit<br/>to Project"] --> F["Install / Update<br/>BCQuality"]
   end
   subgraph R2["2 · Connect and verify"]
      direction LR
      G["Set up recommended<br/>MCP servers"] --> H["Set up<br/>Azure CLI"] --> I["Validate<br/>Installation"] --> J["Read the<br/>onboarding guide"] --> K["AL repos:<br/>Select AL Target"]
   end
   R1 --> R2
```

The internal **Aproda ALDC** extension is the standard path for initializing and updating an open project repository. It owns a managed local cache of this fork, so project developers do not clone the fork themselves. Every workstation that opens an initialized project needs the extension: the project's `.external` workspace root is served by it.

**Prerequisite (private repositories, D-56).** The fork and `BCQuality-Aproda` are readable only by members of the Aproda-AG GitHub organization. The extension uses two credentials of your own GitHub account: the stored Git credential (toolkit cache, update checks, BCQuality) and the VS Code GitHub session (VSIX download). Set up the first once with `git credential-manager github login`; VS Code asks for the second on the first extension update. Without access the extension shows **Sign In** instead of failing silently; **Environment Diagnostics** reports which repository is not reachable.

1. Install the internal VSIX as described in [the extension README](../tools/aproda-vscode-extension/README.md#internal-installation).
2. Open the target Git repository in VS Code.
3. On first activation, select **Open Get Started** in the notification, then run **Configure Settings** in the native walkthrough (developer root, toolkit source, channel (plus the branch name for `branch`), BCQuality location, toolkit update checks).
4. Run **Apply Toolkit to Project (per Repo)**. Run **Preview Update Changes** first to see the pending changes without writing anything. On a project with an older layout, Apply shows a migration preflight and asks before migrating.
5. Run **Install / Update BCQuality** (one-time per workstation). It reuses a clone the resolver already verifies; otherwise it proposes `<developer root>/BCQuality-Aproda` and asks before cloning.
6. Follow **Set up recommended MCP servers** (one-time per workstation) so `skill-aproda-ado` can use the Azure DevOps MCP Server — see [Recommended MCP servers](#recommended-mcp-servers-one-time-per-workstation).
7. Follow **Set up Azure CLI for ADO integration** (one-time per workstation, recommended fallback) — see [Azure CLI setup](#azure-cli-setup-one-time-per-workstation).
8. Run **Validate Installation**. If it fails, use **Environment Diagnostics** or **Show Log**.
9. In a repository with AL projects: run **Select AL Target** to choose the `launch.json` configuration the AL MCP server and the Deploy-Run-Verify Cycle use; for `UserPassword` targets also run **Store Credential for AL Target** — see [AL MCP and the AL target](#al-mcp-and-the-al-target-per-repository).

**At startup** the extension checks for a newer VSIX first and for a newer toolkit second (at most once per `startupCheck.intervalHours` per repository), reconciles the BCQuality mount and the workspace file, and starts the AL MCP server in AL workspaces (`aprodaAldc.alMcp.start: auto`). A status-bar item shows whether BCQuality is active.

For the full command and settings reference, see [VS Code commands](#vs-code-commands) and [VS Code settings](#vs-code-settings) below.

### VS Code commands

All commands are available via the Command Palette (`Aproda ALDC: …`). Source of truth: `tools/aproda-vscode-extension/package.json` — keep this table in sync with it.

| Command | Function |
|---------|----------|
| **Open Get Started** | Opens the native VS Code walkthrough (configure → apply toolkit → install BCQuality → set up recommended MCP servers → Azure CLI setup → validate installation → read onboarding). |
| **Configure Settings** | Configures developer root, toolkit source (managed cache or local fork), channel (`release` / `edge` / `pinned` / `branch`; for `branch` the wizard also asks for the branch name), BCQuality location, and toolkit update checks. |
| **Apply Toolkit to Project (per Repo)** | Initializes or updates the current repository from the managed toolkit cache (overlay-only, never deletes project files); migrates an older project layout after confirmation. |
| **Preview Update Changes** | Calculates pending toolkit changes for the project without modifying anything. |
| **Check for Updates** | Checks the project's toolkit against the configured channel: `release` compares `aldc.yaml → aproda.layerVersion` with the latest tagged release; `edge` / `branch` compare the applied commit (`aproda.appliedRef`) with the tip of `aproda` / `aprodaAldc.branchName`; `pinned` and a local-fork source report no updates. |
| **Check for Extension Updates** | Checks for a newer internal VSIX release and offers to sign in, download, install, and reload. |
| **Install / Update BCQuality** | Installs (after confirmation) or updates (`git pull --ff-only`) the workstation's standalone `BCQuality-Aproda` clone and reconciles the `.external` mount. |
| **Show BCQuality Status** | Shows the resolver chain (every candidate with its verdict), the resolved clone next to the declared `aldc.yaml` value, the mount mode and the junction state. |
| **Reveal BCQuality Clone** | Opens the resolved clone in the OS file manager. |
| **Select AL Target** | Lists every `launch.json` configuration with a `server` and writes the selection to the git-ignored `aldc.local.json`; configurations with blocking issues are shown with their issue codes and cannot be selected. |
| **Store Credential for AL Target** | For `UserPassword` targets: opens a terminal prompt (`Get-Credential`) and saves the credential in the Fkh credential store; the extension never sees the password. |
| **Start AL MCP Server** / **Restart AL MCP Server** | Starts or restarts the extension-provided `al-mcp` server for the repository's AL projects. |
| **Validate Installation** | Runs the `aldc-validate` compliance checker against the applied toolkit in the project. |
| **Environment Diagnostics** | Checks prerequisites (`pwsh`, `git`, active `altool`, AL MCP start mode, duplicate `launchmcpserver` registrations, `.external` mount). |
| **Copy Recommended MCP Configuration** / **Copy Azure CLI Setup Commands** | Copy the walkthrough's complete MCP configuration or the `az` setup commands to the clipboard. |
| **(Re)build Toolkit Cache** | Rebuilds the managed local toolkit cache from the configured source; use after a corrupted or stale cache. |
| **Show Log** | Opens the extension's output/log channel for troubleshooting. |
| **Open Onboarding Guide** | Opens [`onboarding.aproda.md`](onboarding.aproda.md) (external documentation). |
| **Reset Toolkit Cache and Settings** | Removes extension-owned local data only; project files and local forks remain untouched. |

### VS Code settings

User settings (`aprodaAldc.*`), all per workstation:

| Setting | Default | Purpose |
|---------|---------|---------|
| `devRoot` | — | Base folder for shared Aproda tooling, including the default BCQuality location. |
| `source.mode` / `source.forkPath` / `source.repositoryUrl` | `managed` | Toolkit source: the managed cache of the fork, or a local fork clone (maintainers). |
| `channel` | `release` | `release` (latest approved tag), `pinned` (`pinnedVersion`), `edge` (`aproda` branch), `branch` (`branchName`). `edge` and `branch` bypass the release CI gate — pilots only. One channel per workstation: the managed cache is shared by all projects on the machine. |
| `bcquality.path` | — | Absolute path of the BCQuality clone; highest-precedence resolver source. |
| `bcquality.autoReconcile` | `true` | Maintains the Global `BCQUALITY_HOME` setting and the `.external` mount once a clone is verified. Removal on `enabled: false` happens regardless. |
| `external.mount` | `virtual` | `virtual` (the `aldc-external:/` root), `junction` (additionally the disk link `.external/bcquality`), `none`. |
| `alMcp.start` | `auto` | `auto` starts `al-mcp` once in an AL workspace (agents may start it once per session); `manual` only when you start it — agents never start it or ask. To switch level 1 off, disable `al-mcp` in VS Code's MCP server list. |
| `startupCheck.enabled` / `startupCheck.intervalHours` | `true` / `24` | Automatic toolkit update check. |
| `extensionUpdate.enabled` | `true` | Automatic VSIX update check. |
| `pwshPath` | `pwsh` | PowerShell executable for the toolkit scripts. |

---

## Fallback: Install via PowerShell initialization outside an open workspace

Use this path only when the target repository cannot be opened in VS Code, or when an administrator needs the external repository-picker workflow. It requires a local clone of this fork.

1. Clone the fork once: `git clone https://github.com/Aproda-AG/ALDC-AL-Development-Collection-Aproda`. The repository is private (D-56): sign in with your Aproda GitHub account first (`git credential-manager github login`).
2. Open `tools/aproda-sync/Start-InitNewProject-SRP-Safe.ps1` from the fork.
3. Select all content and run it with **PowerShell: Run Selection** in the PowerShell Extension terminal.
4. Select or enter the target repository path. To bypass the selector, pre-fill `$targetRepo` in the launcher.

The launcher writes the layer to `.github/` and materializes `Start-Pull.ps1` for later updates. Both the extension and PowerShell paths use the same allowlist-driven sync engine and never delete project files.

### What initialization changes and what to commit

The bootstrap performs an initial layer pull, a second framework settle-pull, and the project-local initialization. The initialization is idempotent, so it also runs safely after every later pull; its last step migrates an older project layout (`Migrate-AprodaProjectLayout.ps1`, also runnable alone with `-WhatIf`).

Commit the project configuration and persistent working documents created or maintained by the initialization:

- `aldc.code-workspace`, created when absent, with the roots `.github` (first, for toolkit discovery), `App`, `Test`, and `.external` — the constant virtual root `{ "name": ".external", "uri": "aldc-external:/" }`, identical in every project and served by the Aproda extension. Rename or remove the `App` and `Test` placeholders to match the repository layout before committing. Existing parseable workspace files are supplemented with the `.github` and `.external` roots; your app roots are never touched.
- The workspace settings `chat.useCustomizationsInParentRepositories: true` and the `search.exclude` / `files.watcherExclude` rules for `bcquality/**`.
- `.external/README.md`, seeded once (an unmodified older seed is refreshed; a locally edited one is kept). It explains the virtual `.external` root, the mount modes (`virtual`, `none`) and how agents reach BCQuality.
- `.github/plans/memory.md`, seeded once, and the requirement-specific planning documents beneath `.github/plans/`.
- Project-specific documentation and the root `.gitignore` update.

The root `.gitignore` gets one managed, clearly visible block: `# Aproda ALDC Tool - BEGIN/END`. Future init or pull runs update only this block. It ignores machine- or runtime-local material, notably:

- `.github/aldc.yaml` — the toolkit configuration. It is delivered by every pull (dual-variant, carries `layerVersion` and the applied commit) and therefore never committed in the project.
- `.github/aldc.local.json` — the developer's AL target selection.
- `.external/*` except `.external/README.md`, and `*.code-workspace.bak` (the one-time backup written before the first workspace-file migration).
- `.github/tools/aproda-sync/Start-Pull.ps1` and `Start-Push.ps1`, because they contain a workstation-specific absolute path to the fork.
- Temporary PowerShell execution folders: `**/PowerShell/_temp/` and `**/PowerShell/_runner/`.
- The synchronized Aproda/ALDC toolkit folders, preventing their distribution copy from being versioned independently in every consuming project. Project-specific skills can still be added alongside the ignored framework folders.

The syncer is an allowlist-only overlay: it copies the toolkit layer but never deletes files. Application code, AL-Go files, plans, and documentation are excluded from the sync and cannot be pushed from a project back to the fork.

### BCQuality knowledge base (one-time, per workstation)

**[BCQuality](https://github.com/microsoft/BCQuality)** is the official, agent-readable MS BC knowledge base for BC Development. `@Dredd`, `@AL Triage` and the Review Subagent cite it during reviews and audits. It is never compiled into the AL extension and never appears in project-wide search.

BCQuality defines three layers: **MS** (official Microsoft guidelines), **Community** (supplementary patterns), and **Custom** (company-specific rules). The Aproda fork [`Aproda-AG/BCQuality-Aproda`](https://github.com/Aproda-AG/BCQuality-Aproda) populates the Custom layer with Aproda-specific additions.

**The clone is a workstation property.** One standalone clone per workstation, outside every project repository (default `<developer root>/BCQuality-Aproda`), serves all projects. **Install / Update BCQuality** creates it after confirmation. The extension's resolver finds it and probe-verifies `skills/entry.md`, in this order: `aprodaAldc.bcquality.path` → a mounted workspace folder → `$BCQUALITY_HOME` → `<developer root>/BCQuality-Aproda` → `aldc.yaml → external.bcquality.home`. **Show BCQuality Status** shows the result.

**How it is reached:**

| Consumer | Path |
|----------|------|
| Agents | The `#bcquality` tool (`read` / `list` against the resolved clone). Fallback: `aldc-external:/bcquality/<path>`, the resolved path from `#aldcConfiguration` (`resolvedHome`), or `.external/bcquality/<path>` in junction mode. With nothing reachable, the `aldc.yaml` `fallback` policy applies and reviews run on the native A–G checklist. |
| Explorer | The `.external` workspace root (`aldc-external:/`) shows the clone as `bcquality/`. Edits act on the real files. |
| Scripts / CI | `$BCQUALITY_HOME` (a Global VS Code setting maintained by the extension). |

The mount mode is the user setting `aprodaAldc.external.mount`: `virtual` (default, no link on disk), `junction` (additionally the link `.external/bcquality` — delete the link only, never recursively), or `none`. `external.bcquality.enabled: false` in `aldc.yaml` switches BCQuality off for a project.

Without the extension (PowerShell fallback), clone it once anywhere outside the repositories and point `$BCQUALITY_HOME` at it, or create the optional junction by hand per `docs/bcquality.md` (fork) / `.github/docs/bcquality.md` (project). The repository is private; the clone needs a signed-in Git credential (`git credential-manager github login`):

```
git clone https://github.com/Aproda-AG/BCQuality-Aproda BCQuality-Aproda
```

Full reference: `docs/bcquality.md` (fork) / `.github/docs/bcquality.md` (project).

### Recommended MCP servers (one-time, per workstation)

`skill-aproda-ado` prefers the official, Microsoft-hosted Azure DevOps MCP Server over the az-CLI fallback below — no local server, no Node.js dependency. Set up once, globally, for every workspace:

1. Open the **Copilot Global** configuration: Command Palette → **`MCP: Open User Configuration`** → in the picker choose the **Global** (**Copilot Global**) entry, i.e. `~/.copilot/mcp-config.json` — not the legacy profile `mcp.json` (`"servers"`), which is the deprecated Local-harness format; existing entries there are only forwarded to Copilot. Alternatives: open the file directly (`%USERPROFILE%\.copilot\mcp-config.json`; create it as `{ "mcpServers": { } }` if missing), or **Chat: Open Customizations** → **MCP Servers** → **Add Server** → **Global** → **Copilot Global**. It is a local file, shared by every workspace and by Copilot CLI on this machine — not synced via GitHub.
2. Add the recommended server bundle to the `"mcpServers": { }` object (safe to merge with anything already there):

   ```jsonc
   "microsoft-learn": { "type": "http", "url": "https://learn.microsoft.com/api/mcp", "tools": ["*"] },
   "context7": { "type": "http", "url": "https://mcp.context7.com/mcp", "tools": ["*"] },
   "ado": { "type": "http", "url": "https://mcp.dev.azure.com/alphasol", "tools": ["*"] }
   ```

   `microsoft-learn`/`context7` are zero-config. `ado` needs the org-specific URL and a one-time Entra sign-in; no `X-MCP-Toolsets`/`X-MCP-Readonly` headers — the default `all` toolset is used unscoped (do **not** add `X-MCP-Readonly: true`, it would block every Tier-2/3 write the skill performs through MCP). This means most Tier-1 categories still have no MCP tool at all, but `pipelines` tools are technically reachable — Agent Instructions (`SKILL.md`) plus ADO's own permission model are the backstop for that, the same acceptance already made for the uncoded rest of Tier 1 on the az-CLI path.
3. Sign in with the same Microsoft Entra account used for `az login` on first use.

GitHub needs no entry: the GitHub MCP server is built into Copilot (read-only toolset). Adding the remote `https://api.githubcopilot.com/mcp/` yourself also exposes write tools (merge, push, delete repository) and duplicates the read tools.

For deeper reasoning (why MCP over CLI, troubleshooting, supported clients), see `_A-ALDC-Plans/E-007-azure-cli-skill/howto-setup-ado-mcp.md` — fork-only reference material, not shipped to consumer projects; the configuration above is the authoritative, shipping copy.

### Azure CLI setup (one-time, per workstation)

`skill-aproda-ado` falls back to Azure CLI when the MCP connection above isn't reachable (proxy/firewall blocking `mcp.dev.azure.com`, an outage, or before MCP is configured on a given workstation) — recommended, not skippable once MCP works. Requires the Azure CLI with the `azure-devops` extension, plus an interactive sign-in against the **Aproda AG** tenant and **Aproda-DevOps** subscription:

```powershell
az extension add --name azure-devops
az login --tenant 8ad57af3-4ca5-4c66-bc7d-a52dd71dc7c9 --subscription bdcf3613-1ee6-4c3c-9caf-962112b8a6aa
```

No automatic installation (deliberately out of scope, see `skill-aproda-ado/SKILL.md`) — install Azure CLI itself following [Microsoft's official instructions](https://learn.microsoft.com/cli/azure/install-azure-cli) if it isn't already on the workstation. Once installed and signed in, it is available to all projects on the same workstation — no per-project setup needed.

### AL MCP and the AL target (per repository)

In a repository with AL projects the extension provides the MCP server `al-mcp` (`altool launchmcpserver` of the active AL Language extension). Copilot uses it through `skill-aproda-al-mcp` for **interactive single steps only** — build check and build proof (`al-mcp/al_build {projectPath}`), one test codeunit ad hoc, an ad-hoc publish, package dependencies, page inspection. The Deploy-Run-Verify loop (build → package cache → publish → tests) always runs through the engine. Tiers: compile, build, diagnostics, symbol and page inspection without a gate; `al-mcp/al_publish` / `al-mcp/al_run_tests` against the selected target after one environment acknowledgement per spec plus the VS Code confirmation of every call (*Allow Once*); `forceUpgrade` or any other target only through the engine with explicit approval; `Recreate` is never used. Agents name every tool qualified (`al-mcp/…`, `ms-dynamics-smb.al/…`, `aprodaag.aproda-aldc/…`); `aldc-validate` checks this (`agentToolNames`).

- **Target:** **Select AL Target** writes the chosen `launch.json` configuration to `.github/aldc.local.json` (git-ignored, per developer). The same selection drives the Deploy-Run-Verify Cycle. Selecting a target is not an environment acknowledgement — deploying still needs the confirmation in chat.
- **Credential:** `Windows` targets need nothing. `UserPassword` targets (Fkh containers) need **Store Credential for AL Target** once; the credential lives in the Fkh credential store (`%LOCALAPPDATA%\AprodaFkh\credentials`).
- **Start:** with `aprodaAldc.alMcp.start: auto` the server starts once per AL workspace and restarts when the target, its `launch.json` configuration, the credential, the AL extension or the toolkit version changes; an agent whose `al-mcp` tools are missing may start it once per session. With `manual`, only you start it (**Start AL MCP Server** or the confirmed `#startAlMcp` chat tool); agents never start it and never ask — they use the engine until its tools appear. The first start shows VS Code's own MCP trust dialog.
- **Switching it off:** use VS Code's own control — Chat *Customizations* → *MCP Servers* → `al-mcp` → *Disable (Globally)* or *Disable (Workspace)*. Agents then use the Deploy-Run-Verify engine and say so (*"Route: engine/… — al-mcp not available"*).
- Without a valid target or credential the server runs build-only: build, compile, diagnostics and symbol tools work; publish and test calls fail at call time.

### PowerShell fallback — target repo not in the selection list

The script scans sibling folders of the fork for git repos. If the target project isn't found there (different drive, nested path, etc.):

**Option A — type the path at the console prompt** (no file edit needed):
When the grid is empty or you cancel/close it, the terminal falls back to a `Read-Host` prompt. Type the full path to the target repo and press Enter.

**Option B — pre-fill `$targetRepo` in the launcher** (line 9) and re-run:
```powershell
$targetRepo = 'C:\MyWorkspace\MyNewProject'
```
The selection dialog is skipped entirely.

---

## Aproda process extensions

### ADO work item integration

Requirements, bugs, and tasks are tracked in Azure DevOps and flow directly into the ALDC planning structure via `skill-aproda-ado`:

- **Type-ID-short-name pattern** — the `req_name` (plans folder name) is derived as `{type}-{id}-{short-name}` (e.g. `bug-36370-posting-error`). The short name is derived from the work item title in kebab-case, with up to four or five meaningful words.
- **ADO header** — every plan document gets an `**ADO**: [Bug 36370](…)` link at the top so context is never lost.
- **Process** — the agent fetches title/type/status/description directly via a Tier-4 read (MCP preferred, `az` CLI fallback per `skill-aproda-ado`), and for `Bug`/`User Story` also repro steps or acceptance criteria. The planner creates `.github/plans/{type}-{id}-{short-name}/` with spec, architecture, and test-plan files using the ADO ID as the anchor throughout.

**How to start:**

   > **Tip:** You can also attach a technical specification document to the chat prompt — the agent will incorporate it when generating the plan.
   > Requires the one-time MCP or Azure CLI setup below.

1. **Review the work item in ADO** — check title, description, and acceptance criteria. Add technical details, edge cases, or test scenarios directly in ADO if they are missing. The richer the work item, the better the generated spec.
2. **Paste the work item URL into the chat prompt**:
     ```
     https://dev.azure.com/alphasol/GustavGerigAG/_workitems/edit/36370
     ```
   For `Bug`/`User Story`, the agent fetches title, description, and repro steps/acceptance criteria via the Azure DevOps MCP Server (or az CLI fallback) — no manual copy needed. For `Task`/`Feature` (no equivalent acceptance-criteria/repro-steps field), also paste the relevant work item content as additional context.

   Hand it to the appropriate agent (`@al-architect` for MEDIUM/HIGH complexity, or start with `/al-spec.create` for LOW). The agent confirms the derived `req_name` before creating any files — if a plan folder for that `req_name` already exists, it stops and asks whether to extend it or choose a different name.


See `skill-aproda-ado` for the full naming, URL construction, and CLI operation rules (`org = alphasol`, project from `aldc.yaml → ado.project`).

---

### Deploy-Run-Verify Cycle

The Deploy-Run-Verify Cycle (`skill-aproda-deploy-run-verify`) is the technical CI surrogate for on-premises BC: it runs a full **build → deploy → run-tests → review → optimize** cycle against a live BC target after every implementation increment.

- Builds the apps (`altool compile`, fallback `alc.exe`), checks that every dependency the target needs is present, publishes through the Dev Endpoint (`altool publishapp`, fallback direct POST), syncs and installs, then runs the AL test suite (`altool runtests`, fallback web-client runner).
- A dependency missing on the target stops the run before any publish. Missing Microsoft test libraries are installed automatically from the BC DVD (only the missing links; always on, DVD location from `aldc.yaml → aproda.site`, D-57). Every other missing dependency — typically an Aproda app from the app-source fileshare — is an HITL offer and installed only after confirmation (D-51/D-52).
- On failure: surfaces the exact error with AL stack trace (publish rejections, e.g. HTTP 422 compile errors, are reported with the state left on the target), feeds it back to the implementation agent for a fix, then re-runs — loop until green (`@al-developer` for direct implementation, `@al-conductor` for orchestrated TDD cycles).
- On success: the app stays deployed in the target environment and is immediately available for manual testing.

This loop is wired into both `al-developer` and `al-conductor` as a pre-PR gate. Targets: **ASINST** (Windows authentication) and **Fkh containers** — an `OnPrem` launch configuration with an HTTPS `.cloudapp.azure.com` server loads `skill-aproda-fkh` for target verification (`fkh listcontainers`) and state reads (`fkh getappinfo`) (D-26, D-53). The target is the one chosen with **Select AL Target**.

---

### BC data access for support cases (SaaS, read-only)

For support cases and root-cause analysis on a customer's **Business Central Online** environment (sandbox or production), `@AL Triage` offers `skill-aproda-bc-data-access` when a diagnosis needs real data or setup instead of asking someone to look it up:

1. **Sign in** — the developer signs in through the browser (Entra, typically a GDAP partner account with the right to manage extensions).
2. **Acknowledge** — the agent shows tenant, environment, environment type (sandbox / production), company and purpose and waits for an explicit yes; nothing is installed before it.
3. **Install** — a read-only helper app (no write code) is installed through the Automation API behind an identity guard (≈ 1–2 min).
4. **Query** — table queries return setup, documents, ledger entries, extension fields and system tables (up to 1000 rows per table).
5. **Clean up** — the app is uninstalled with data deletion and unpublished; session folder and token are deleted.

Findings are cited by table, key and setup value, never with personal data. OnPrem and Fkh targets are out of scope (they use AL MCP and the Deploy-Run-Verify Cycle). See D-55.

---

### AI Translation Workflow (XLIFF)

`skill-translate` (loaded by `al-developer` / `al-conductor` whenever translatable strings change) runs a tiered, cost-and-quality-optimized "Adaptive Waterfall" over `tools/aproda-ps-xliffsync/Invoke-AprodaBuildXliffSync.ps1` instead of a single AI batch pass:

- **Sync** — build the app, then synchronize `*.g.xlf` into the target language file.
- **Resolve (Stage 1)** — writes tier 1 (invariant) and tier 2 (project-derived exact memory) units directly as `translated`, deterministically, with no AI or review involvement.
- **ExportOpen / Apply (Stage 0)** — exports only the remaining open units as a small AI batch (never a complete `.xlf` file); the `AL Translation Subagent` returns translations, and `Apply` validates placeholders, `maxwidth`, and batch integrity before writing them as `needs-review-translation`.
- **Review** — a human confirms or corrects each unit in PoEdit; confirming sets the approved `translated` state.
- **Validate / Report** — `Validate -FailOnIssues -FailOnUnapproved` is the approval gate that blocks delivery while any unit remains unapproved; `Report` produces the correction-rate and tier counts used as PR evidence.

Stage 0 and Stage 1 are implemented and validated against a real BC app; Stage 2 (terminology/glossary) and Stage 3 (adaptive retrieval) are design-only. See `_A-ALDC-Plans/E-005-translation-ai-workflow/` for the design rationale, cost model, and measured evidence, and `decisions.aproda.md` D-31/D-32 for the adopted decisions.

---

### HITL Validation

After the Deploy-Run-Verify Cycle is green, the feature moves to **HITL Validation** — human verification against real business scenarios, either in the **ASINST environment** (the most recent app build is already deployed there from the Deploy-Run-Verify Cycle and ready to test immediately) or in a customer development environment.

**When HITL Validation feedback arrives:**

Negative test results or user feedback are collected and handed to the implementation agent (`@al-developer` for direct fixes, `@al-conductor` for orchestrated TDD cycles) either as:
- a Markdown file with issue descriptions, or
- a direct chat prompt describing what failed.

The agent creates or updates a `{req_name}-hitl-validation-issues.md` file in `.github/plans/{req_name}/`. Each issue gets a global, monotonic ID (`I-1`, `I-2`, …) and a `Status` field (`TODO` / `DONE`). The agent works through open issues one at a time (Status = TODO), runs the Deploy-Run-Verify Cycle after each fix, and marks the issue `DONE`. Multiple feedback rounds append a new `## Loop N` section — the file is never split.

**The `hitl-validation.aproda.instructions.md` instruction** governs this contract: the spec is the target-state reference, not a checklist — only `hitl-validation-issues.md` status fields drive what is still to do.

**When HITL Validation is successful:**

Run `/al-pr-prepare` (see next section). This closes the current HITL Validation and the entire plan folder for this requirement. Any further changes or fixes — even small follow-ups — start as a **new** `.github/plans/{new-req-name}/` folder.

---

### PR preparation — living documentation

When running `/al-pr-prepare` (or the equivalent conductor phase), two documentation artifacts are **created or updated** as part of every PR:

| Artifact | What it contains |
|----------|-----------------|
| **Module Requirement** (technical documentation) | Complete specification of the entire module in its current state — object model, business logic, integration points, permissions. Not a delta; always the full picture. |
| **Handbuch DE-CH** (user manual) | End-user guide for the whole module in Swiss German, updated to reflect the current feature set. Again a full-module view, not a change log. |

Both artifacts live in the project's `documentation/` folder and are committed together with the code changes in the PR. This ensures that documentation is never left behind and always matches what is deployed.

---

## TL;DR — Extend Aproda ALDC — the two rules

1. **Net-new things** (our own skills, agents, prompts, instructions) → live in the **same Upstream folders** with an **`.aproda.` infix** (files) or **`skill-aproda-*`** prefix (skill folders). They never collide with Upstream → the overlay syncer (D-18) always merges them cleanly.
2. **Changes to Upstream behaviour** → edit the **original file in place**. The resulting **conflict on the next Upstream merge is the signal** ("Upstream changed something I also touched — review it"). We deliberately accept conflicts as a change-log rather than hiding edits in a shadow layer.

There is **no separate `aproda/` override folder, no agent clones, and no `.vscode` discovery registration** — by design (see [`decisions.aproda.md`](decisions.aproda.md), D-3/D-4/D-5).

---

## Naming convention (net-new)

| Primitive | Upstream example | Aproda net-new | Why |
|-----------|------------------|----------------|-----|
| Prompt / Workflow | `prompts/al-build.prompt.md` | `prompts/al-build.aproda.prompt.md` | ends in `.prompt.md` → Default discovery still finds it; sorts next to original |
| Instruction | `instructions/al-events.instructions.md` | `instructions/al-deploy.aproda.instructions.md` | ends in `.instructions.md` → `applyTo` glob still fires |
| Agent | `agents/al-developer.agent.md` | `agents/aproda-test-runner.aproda.agent.md` | ends in `.agent.md` → discoverable; `@`-callable |
| Skill (new) | `skills/skill-testing/` | `skills/skill-aproda-deploy-run-verify/` | folder namespace; agents read it by path |
| Skill (extend existing) | — | `skills/skill-testing/aproda-extra-patterns.md` | new file in existing folder merges conflict-free |

**Key property:** the `.aproda.` infix keeps the **type suffix intact** (`.prompt.md`, `.instructions.md`, `.agent.md`), so VS Code's default discovery and `applyTo` matching keep working **without any `.vscode/settings.json` registration**.

---

## What lives here (Aproda layer inventory = the index)

This table **is** the Aproda index (D-17) — the one place to answer "what has Aproda added?". Keep it current. Net-new items never conflict on an Upstream merge; in-place edits are the deliberate merge-points in the [Upstream edits register](decisions.aproda.md).

> **Path convention.** Every row below is written **fork-layout** (repo root), because this file is
> read in the fork where it is authored. In a consuming project the same item lives under `.github/…`
> instead, **except** the five files in the `dotGithub` exception list (`readme.aproda.md`,
> `decisions.aproda.md`, `CHANGELOG.aproda.md`, `site-profile.aproda.md`, `onboarding.aproda.md`),
> which stay under `.github/` on **both** sides — those five keep the `.github/` prefix here; nothing
> else does. `aldc-validate`'s `aprodaInventoryCoherence` rule (D-47) checks this table against disk.

### Net-new artifacts (`.aproda.` / `skill-aproda-*` — conflict-free)

| Item | Path | Decision | Status |
|------|------|----------|--------|
| This README (= the inventory/index) | `.github/readme.aproda.md` | D-1 | live |
| Design decisions | `.github/decisions.aproda.md` | D-1 | live (D-1…D-55) |
| Layer changelog (curated release notes) | `.github/CHANGELOG.aproda.md` | D-27 | live |
| Site profile (infra facts) | `.github/site-profile.aproda.md` | D-16 | live |
| Onboarding guide | `.github/onboarding.aproda.md` | D-1 | live |
| Practice walkthrough (interactive HTML, German: one work item from ADO to PR) | `aproda-docs/A-ALDC-Praxis-Walkthrough.aproda.html` | D-1, D-4 | live |
| Deploy-Run-Verify Cycle skill | `skills/skill-aproda-deploy-run-verify/` | D-8, D-15, D-51, D-52, D-53 | **VALIDATED** (live on ASINST and Fkh) |
| Meta-skill (explain + extend the layer) | `skills/skill-aproda-aldc/` | D-16 | live |
| ADO work-item integration skill | `skills/skill-aproda-ado/` | D-4, D-48 | live |
| Fkh transport skill | `skills/skill-aproda-fkh/` | D-26, D-43, D-53 | **VALIDATED** (live) |
| AL MCP integration skill (level 1) | `skills/skill-aproda-al-mcp/` | D-53 | **VALIDATED** (live on ASINST and Fkh) |
| BC data access skill (support/RCA, SaaS) | `skills/skill-aproda-bc-data-access/` | D-55 | **VALIDATED** (live) |
| BC data access app source (fork-only, never synced) | `tools/aproda-bc-data-access/` | D-55 | live |
| AL Translation Subagent | `agents/al-translate-subagent.aproda.agent.md` | D-32 | live |
| Steward guardrail (HITL on layer edits) | `instructions/aproda-aldc-steward.aproda.instructions.md` | D-16 | live |
| HITL Validation instruction | `instructions/hitl-validation.aproda.instructions.md` | D-11 | live |
| Doc-update workflow | `prompts/al-doc-update.aproda.prompt.md` | D-14 | live |
| Layer sync (allowlist manifest + overlay script) | `tools/aproda-sync/` | D-18 | live |
| Layer sync — README | `tools/aproda-sync/README.aproda.md` | D-18 | live |
| Fleet management tools (fork-only: status / update / gather) | `tools/aproda-sync/fleet/` | D-21 | live |
| VS Code extension (fork-only: guided project setup and updates) | `tools/aproda-vscode-extension/` | D-21 | live |
| Release skill (fork-only: tag and GitHub Release governance) | `skills/skill-aproda-aldc-release/` | D-25 | live |
| Lean XLIFF build/sync tool (AI translation workflow engine) | `tools/aproda-ps-xliffsync/` | D-31 | **VALIDATED** (Stage 0/1) |

### In-place Upstream edits (deliberate merge-points)

> **Curated highlights, not the full list** — the [Upstream edits register in `decisions.aproda.md`](decisions.aproda.md)
> is the single, complete, authoritative list (99 entries); if the two ever disagree, that register wins.
> `tools/aproda-sync/Test-InPlaceEditsRegister.ps1` verifies every registered path against `basePin`.

| File | Why | Decision |
|------|-----|----------|
| `copilot-instructions.md` | Agent routing and Skills/Instructions/Workflows rows for every Aproda primitive (🟦), primitive counts, BCQuality access rule | D-7 / D-16 / D-46 |
| `agents/*.agent.md` (all Upstream agents) | Model pins (D-22); tool lists with semantic navigation (`SShadowSdk.al-lsp-for-agents`), ADO MCP tools and the extension tools `#aldcConfiguration` / `#bcquality`, exact publisher casing | D-2 / D-22 / D-48 |
| `agents/al-developer.agent.md` | Deploy-Run-Verify Cycle and `al-doc-update` wiring | D-9 / D-14 |
| `agents/al-conductor.agent.md` | Deploy-Run-Verify Cycle gate, `al-doc-update` row (MEDIUM/HIGH), BCQuality evidence | D-9 / D-14 / D-49 |
| `agents/al-review-subagent.agent.md`, `agents/dredd.agent.md`, `agents/al-triage.agent.md` | BCQuality via `#bcquality` with documented fallback; `al-triage` offers `skill-aproda-bc-data-access` | D-49 / D-54 / D-55 |
| `agents/al-architect.agent.md` | CANNOT block (read-only terminal/subagent allowed for context-gathering), Model Escalation Gate | D-2 / D-22 |
| `prompts/*.prompt.md` | Model pins and tool lists | D-2 / D-22 |
| `tools/aldc-validate/index.js` | Two-rung `aldc.yaml` lookup, catalog/version/inventory coherence and `agentToolCasing` rules | D-17 / D-47 |

### Personal fallback (not synced)

| Item | Path | Decision |
|------|------|----------|
| Condensed infra facts (cross-workspace user memory) | `/memories/aproda-infra.md` | D-16 |

> Keep this table current — it is the one place to answer "what has Aproda added?".

---

## Extension Ideas

Open, fork-internal enhancement proposals are tracked in
[`extension-ideas-and-todos.md`](extension-ideas-and-todos.md). An approved item moves to a dedicated
plan folder; adopted architectural decisions are recorded in
[`decisions.aproda.md`](decisions.aproda.md).

---

## Upgrade cycle (ALDC → Aproda fork)

Goal: pull Upstream improvements with **as much automation as possible**, human only on real conflicts.

```mermaid
flowchart TD
    A[Upstream ALDC releases] --> B[git fetch upstream]
    B --> C[Sync-AprodaLayer pull<br/>overlay layer into project]
    C --> D{Conflicts?}
    D -- none --> E[aldc-validate CI]
    D -- only .aproda.* files --> E
    D -- in-place edits collide --> F[GitHub Copilot coding agent<br/>resolves in PR]
    F --> G{AI confident?}
    G -- yes --> E
    G -- no --> H[Human review]
    H --> E
    E -- green --> I[Auto-merge / adopt]
    E -- red --> H
```

**Why this works:** `.aproda.` files **never** conflict (Upstream doesn't create them), so the conflict set is **only** our deliberate in-place edits — small, predictable, and exactly the changes that deserve a review. See [`decisions.aproda.md`](decisions.aproda.md) D-6.

### Pinning

The ALDC base is **pinned** in `aldc.yaml → aproda.basePin` (analogous to the BCQuality SHA pin in `aldc.yaml → external.bcquality`) so upgrades are intentional and reproducible. Current pin: `4f3371f69c3013edb508540673f60e5e8a0b64b6`, the real upstream merge-base of the fork (upstream `main` is ahead of it). On each adopted upgrade, bump `aproda.layerVersion`, add a row to the [Version / pin changelog](decisions.aproda.md), and add a curated entry to [`CHANGELOG.aproda.md`](CHANGELOG.aproda.md) (D-27). Scheme: `<ALDC core.version>_aproda.<n>` (D-17).

On every version bump (Upstream upgrade **or** Aproda-layer change), merge the validated candidate to `aproda`. A merge alone does not release: a person with write access then starts **Release Aproda Layer** from `aproda` and types the exact version (D-56). The workflow validates the candidate, then creates the matching Git tag and GitHub Release. Do not create or push the tag manually. The tag name matches the composite version string exactly; this makes the exact fork state reproducible and lets projects record which layer version they pulled. The extension applies a layer tag only if its commit is on `aproda`.

---

## Distribution — how the layer ships (D-18)

The layer is **not** distributed by `git subtree`. A project's `.github/` has **three owners** — AL-Go (`workflows/*`, `.AL-Go/`, `AL-Go-Settings.json`), the Aproda toolkit (this layer), and the project itself (`plans/`, `documentation/`, the app) — and subtree treats the whole tree as one unit, so it would clobber the other two owners. Instead, a small **allowlist-driven overlay syncer** moves only layer files in and out:

| Piece | Path | Role |
|-------|------|------|
| Manifest | [`tools/aproda-sync/aproda-sync.json`](tools/aproda-sync/aproda-sync.json) | the allowlist (convention globs + named net-new files + `inPlaceEdits` + ALDC framework) and the `layouts` block |
| Syncer | [`tools/aproda-sync/Sync-AprodaLayer.ps1`](tools/aproda-sync/Sync-AprodaLayer.ps1) | `-Direction pull\|push`, overlay-copy, `-WhatIf`, SRP-safe (cmdlet-only) |

**Asymmetric layout.** The **fork** stores toolkit primitives at **repo root** (`agents/`, `skills/`, `instructions/`, `prompts/`, `docs/`, `tools/`) with only `copilot-instructions.md`, `plans/` and our `*.aproda.md` under its own `.github/`; a **consuming project** stores the *whole* toolkit under `.github/`. The syncer maps every file through a **logical path** (project-layout, relative to `.github/`) and remaps Root↔`.github/` per side via the manifest `layouts` block (`fork.base="."` + a `dotGithub` exception list; `project.base=".github"`). So `agents/x.md` ↔ fork-root `agents/x.md` but project `.github/agents/x.md`, while `copilot-instructions.md` / `*.aproda.md` stay under `.github/` on both ends.

**Two directions, two owners untouched:**

- **pull** (fork → project): overlay the layer into `.github/`; AL-Go and project files are never on the allowlist, so they survive untouched.
- **push** (project → fork): stage **only** layer files for a fork PR; `plans/`/`documentation/` physically can't reach the fork because they aren't listed (plus a `neverTouch` tripwire as belt-and-suspenders).

`aldc.yaml` is a **dual-variant** file (D-18, D-50): it lives at `<toolkitRoot>/aldc.yaml` — repo root in the fork, `.github/aldc.yaml` in a project — and the syncer copies it with two per-side adjustments (manifest `dualVariant`): the `toolkitRoot` line is rewritten to the destination side's value (`"."` / `".github"`), and on a pull into a project `aproda.appliedRef` is set to the commit the layer came from (the identity the `edge` / `branch` update check compares). Fully auto-synced, no manual upkeep; tools read it two-rung (`<toolkitRoot>/aldc.yaml`, then the repo root). **Provenance:** the Root↔`.github/` remap + overlay semantics were distilled from the published ALDC VS Code extension 4.2.0 (`extension.js → installToolkit()`) and **re-implemented in PowerShell as manifest data — no JavaScript adopted or executed** (D-18). The extension's bundled `templates/` is an offline snapshot of Upstream 4.2.0 (`a900263`), so it can also serve as an offline seed.

---

## Upstream touch-points (kept minimal)

We touch Upstream files in-place only where wiring or discovery requires it. The main touch-points are `copilot-instructions.md` (routing and catalog rows so Aproda primitives are visible), the Upstream agents and prompts (Deploy-Run-Verify / `al-doc-update` wiring, model pins, tool lists, BCQuality access), the catalogs (`skills/index.md`, `agents/index.md`, …), and `tools/aldc-validate`. Each is a *deliberate* merge-point — the full list with exact changes is the [Upstream edits register](decisions.aproda.md), mirrored for the syncer in `aproda-sync.json → inPlaceEdits`. Everything else is net-new `.aproda.` / `skill-aproda-*` and never conflicts.

---

## Upstream-owned content the fork does not maintain (do not delete)

These paths are **clean Upstream content**, not Aproda additions — the
fork keeps them unmodified so they merge cleanly on the next pull (D-2: converting inherited files into
merge-points to fix a defect Aproda did not cause is the wrong trade).

| Path | What it is | Why it stays |
|------|-----------|---------------|
| `.claude/` | Upstream's Claude Code chat-mode/agent/skill distribution | 6 of the last 27 upstream commits touch it; `origin/main:.claude/agents/dredd.md` is already ahead of the fork's copy. Deleting guarantees a pull conflict. Aproda's own runtime is GitHub Copilot (`.github/copilot-instructions.md`), not Claude Code — this directory is simply not read day-to-day here |
| `claude-plugin/` | Upstream's packaged Claude Code plugin (agents, commands, hooks, skills, tools) | Same reasoning as `.claude/` — actively maintained upstream, not Aproda's runtime |
| `.github/agents/test.agent.md` | Upstream scaffold placeholder (never filled in), shipped by an upstream commit (`179e782`, reachable from `origin/main`) | Confirmed Upstream-owned, not an Aproda leftover — do not delete; deleting an unmodified Upstream file creates the same needless merge-point as `.claude/` would |

---

## See also

- [`decisions.aproda.md`](decisions.aproda.md) — the **why** behind this structure (full decision record D-1…D-55).
- [`site-profile.aproda.md`](site-profile.aproda.md) — concrete infrastructure facts (K:, NST servers, SRP, remote-PS).
- [`skills/skill-aproda-aldc/SKILL.md`](skills/skill-aproda-aldc/SKILL.md) — meta-skill: explain & extend this layer.
- [`skills/skill-aproda-deploy-run-verify/SKILL.md`](skills/skill-aproda-deploy-run-verify/SKILL.md) — Deploy-Run-Verify Cycle.
- [`skills/skill-aproda-al-mcp/SKILL.md`](skills/skill-aproda-al-mcp/SKILL.md) — AL MCP access, target selection, tool tiers.
- [`skills/skill-aproda-bc-data-access/SKILL.md`](skills/skill-aproda-bc-data-access/SKILL.md) — live BC SaaS data for support/RCA.
- [`skills/skill-translate/SKILL.md`](skills/skill-translate/SKILL.md) — AI translation workflow (XLIFF), Stage 0/1 VALIDATED.
- `docs/bcquality.md` (fork) / `.github/docs/bcquality.md` (project) — BCQuality resolution, mount modes, install, evidence.
- [`tools/aproda-vscode-extension/README.md`](../tools/aproda-vscode-extension/README.md) — the VS Code extension (fork only).
- [`_A-ALDC-Plans/E-005-translation-ai-workflow/`](../_A-ALDC-Plans/E-005-translation-ai-workflow/) — translation workflow design rationale, cost model, and measured evidence.
