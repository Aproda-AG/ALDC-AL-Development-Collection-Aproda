---
name: skill-aproda-al-mcp
description: "AL MCP access (altool launchmcpserver) for Business Central: target selection via aldc.local.json, starter, tool tiers and call rules. Use when calling al-mcp/al_build with projectPath, al-mcp/al_compile, al-mcp/al_publish, al-mcp/al_run_tests, deciding by start mode (auto/manual) whether level 1 is used, choosing or changing the AL target (launch.json configuration), refreshing the Test project's package cache, or when the al-mcp tools are missing from the session. Aproda custom skill (E-010, D-53)."
---

# Skill: AL MCP Access (level 1)

> **Aproda custom skill** — E-010 phase 2, decision D-53 (see [`../../decisions.aproda.md`](../../decisions.aproda.md) and [`../../readme.aproda.md`](../../readme.aproda.md)).
> **Status:** phase 3 shipped — the Aproda VS Code extension (`aprodaag.aproda-aldc`, minimum `0.4.0`) provides the `al-mcp` server, the *Select AL Target* command and the `aprodaag.aproda-aldc/startAlMcp` tool. Library and starter covered by synthetic tests (`S-2.*`); Wave B live evidence (Q-26…Q-28) recorded in E-010. The [interim registration](#9-interim-registration-historical) is historical/troubleshooting only.

## 1. Purpose and boundary

Gives agents the AL MCP server (`al-mcp`, Microsoft's `altool launchmcpserver`) as **level 1** for **interactive single steps only**: build with an explicit `projectPath`, compile, one ad-hoc publish, one test codeunit. **The DRV loop (build → package cache → publish → tests) always runs through the engine, one terminal call — never through `al-mcp`.** This skill does not own phase gates, test ranges, suites or the target lifecycle. Those belong to [`skill-aproda-deploy-run-verify`](../skill-aproda-deploy-run-verify/SKILL.md) (level 2, the DRV engine).

| Request | Route |
|---|---|
| Build check / build proof (`al-mcp/al_build {projectPath, onlyErrors: true}`), compiler evidence (`al-mcp/al_compile`), diagnostics, symbols, one ad-hoc `al-mcp/al_publish`, one codeunit (`al-mcp/al_run_tests`) | level 1: `al-mcp` |
| The DRV loop, more than one codeunit, a range, a suite, a DRV phase gate, Tier 3 | level 2: DRV engine |
| `al-mcp` tools absent (start mode `manual` and not started, start failed, disabled in VS Code) or an invocation failure | level 2 for the rest of the session — silently, route reported |

Never loop N `al-mcp/al_run_tests` calls to emulate a gate, and never spawn your own `launchmcpserver` from a script (Q-20: only the VS Code-hosted server resolves its target).

Files: [`scripts/AprodaAlTarget.ps1`](scripts/AprodaAlTarget.ps1) (shared library, also used by the DRV engine), [`scripts/Start-AprodaAlMcp.ps1`](scripts/Start-AprodaAlMcp.ps1) (starter). Load scripts content-based (SRP-safe, pwsh 7):

```powershell
. ([ScriptBlock]::Create((Get-Content -LiteralPath '<toolkitRoot>\skills\skill-aproda-al-mcp\scripts\AprodaAlTarget.ps1' -Raw)))
```

## 2. Target selection

The selected target is one git-ignored file next to `aldc.yaml`: `<repo>/.github/aldc.local.json` (or `<repo>/aldc.local.json` when `aldc.yaml` sits at the root).

```json
{
  "version": 1,
  "target": { "launchProject": "Base", "launchConfig": "<configuration name in launch.json>" }
}
```

It holds no endpoint data and no secrets; endpoint data is read live from `<launchProject>/.vscode/launch.json`.

| State | Meaning | Action |
|---|---|---|
| `noToolkit` | no `aldc.yaml` under the repository root | stop, ask |
| `absent` | file missing | ask the user which configuration, then write it |
| `invalid` | not strict JSON, wrong `version`, bad path or empty field (`reason` names the rule) | ask, do not infer |
| `stale` | `launch.json` missing/unparseable, configuration name not found (ordinal, case-sensitive) or without `server` | ask, do not infer |
| `configured` | usable; `resolvedLaunch` and `issues` are filled | check `issues` |

- **Read:** `aprodaag.aproda-aldc/aldcConfiguration` (`#aldcConfiguration`) — its `local` block carries the selection, `targetBundle` and `alMcp` (`startMode`, `startRequested`); without the extension `Get-AprodaAlLocalSelection -RepositoryRoot <repo>`. `Get-AprodaAlLaunchConfigurations` lists the candidates.
- **Change:** the extension command *Select AL Target*, or `Set-AprodaAlLocalSelection` **after asking the user**. It refuses a result that would not be `configured`. Never edit `launch.json` to switch targets.
- **Selection is not an acknowledgement.** The once-per-spec environment acknowledgement of DRV stays mandatory before the first publish.
- **Blocking `issues`** (`SERVER_INVALID`, `INSTANCE_MISSING`, `PORT_INVALID`, `NOT_ONPREM`, `AUTH_MISSING`, `AUTH_UNSUPPORTED`, `AUTH_UNKNOWN`, `USERPASSWORD_OVER_HTTP`, `DEPENDENCY_OPTION_INVALID`) block publish, test run and the MCP target; build-only stays possible. Supported authentication: `Windows`, `UserPassword`; `AAD`/`MicrosoftEntraID` stop with `AUTH_UNSUPPORTED`; a missing value is never defaulted.

## 3. Tool tiers

| Tier | Tools | Gate |
|---|---|---|
| 1 — local / read | `al-mcp/al_compile`, `al-mcp/al_build`, `al-mcp/al_getdiagnostics`, `al-mcp/al_symbolsearch`, `al-mcp/al_symbolrelations`, `al-mcp/al_inspectpage`, `al-mcp/al_getpackagedependencies`, `al-mcp/al_getnextobjectid`, `al-mcp/al_downloadsymbols`, `al-mcp/al_addproject`, `al-mcp/al_searchtranslations` | none |
| 1b — local write | `al-mcp/al_writetranslation` (writes XLIFF in the workspace) | normal edit review; ownership with E-005 |
| 2 — shared-target write | `al-mcp/al_publish` (ad hoc, `Synchronize`, or `ForceSync` per D-39, selected target), `al-mcp/al_run_tests` (one codeunit) | environment acknowledgement once per spec + VS Code tool confirmation per call; `ForceSync`: brief information to the user (D-39) |
| 3 — destructive / foreign | `forceUpgrade`, or any target other than the selected one; `Recreate` is never used on any route | never through `al-mcp`, never in a conductor loop. `forceUpgrade` only through the engine after an explicit request for that run (`APRODA_DEPLOY_RUN_VERIFY_FORCE_UPGRADE`); a foreign target only after a new selection and acknowledgement |

`al-mcp/al_publish` and `al-mcp/al_run_tests` are never auto-approved in VS Code: the confirmation dialog shows the parameters and is the enforcement point. Choose **Allow Once**. VS Code's approval is per tool and per session (or wider), **not per target** (Q-28a, measured: a session approval even survived a window reload), so a broader approval would also cover a later call against another target. A terminal auto-approve rule for the engine invocation is not offered (Q-28b: the rule syntax is accepted but has no effect).

## 4. Call rules (C-2)

Every `al-mcp/al_publish` and `al-mcp/al_run_tests` call carries the **complete** target bundle from `local.targetBundle` / `local.resolvedLaunch` (via `Get-AprodaAlTargetBundle`), never a partial set and never values that differ from the selection (that is tier 3). The call is then independent of `launch.json` order (altool takes the first `server` configuration for anything unset) and of the MCP host context.

| Bundle field | MCP parameter | From `resolvedLaunch` |
|---|---|---|
| `ServerUrl` | `serverUrl` | `scheme://host` |
| `ServerInstance` | `serverInstance` | `serverInstance` |
| `Port` | `port` | `port` (default 7049 when absent in `launch.json`) |
| `Authentication` | `authentication` | `authentication` (`Windows` or `UserPassword`) |
| `Tenant` | `tenant` | `tenant` (default `default`) |

- `schemaUpdateMode`: `Synchronize` by default. `ForceSync` per D-39 only when a destructive schema change requires it (it drops removed fields **including their data**); tell the user briefly, no separate confirmation. `al-mcp/al_publish` never sends `Recreate` or `forceUpgrade` (Tier 3, see §3).
- `UserPassword` only over HTTPS and only toward the host its credential is keyed to; any other combination stops before the call.
- `al-mcp/al_publish` with `appPath` + `skipBuild` publishes exactly the artifact that was built.
- `al-mcp/al_run_tests` takes exactly one `codeunitId` per call (Q-27, measured); suites and ranges go through the engine (`runonly`).
- `al-mcp/al_build` takes `projectPath` (plus `onlyErrors`, `maxDiagnostics`, `outputPath`, analyzers); `al-mcp/al_compile` has **no** `projectPath` and compiles the whole workspace — use `options.onlyErrors: true` or `maxDiagnosticsPerCompilation`. Neither shows a confirmation dialog.

## 5. Package cache (Q-2)

Neither `al-mcp/al_build {projectPath: Test}` nor `alc.exe` refreshes the Base package in `Test/.alpackages`; both build green against a stale Base. After a Base build and **before** the Test build:

```powershell
Update-AprodaAlPackageCache -SourceAppFile '<Base>\<Publisher>_<Name>_<Version>.app' -TargetProjectDir '<repo>\Test'
```

It removes older files of that app (`<Publisher>_<Name>_<version>.app`) from `<Test>/.alpackages`, copies the fresh file in, and leaves other apps untouched. A green Test build without this step proves nothing about what a publish will see.

## 6. Session flow by start mode (level 1 ↔ 2)

The start mode is the user setting `aprodaAldc.alMcp.start` (`auto` | `manual`), returned as `local.alMcp.startMode` by `aprodaag.aproda-aldc/aldcConfiguration`. **Never ask the user about `al-mcp`; always report the route** (e.g. *"Route: al-mcp/al_run_tests"*, *"Route: engine/runonly — al-mcp not available"*).

| Start mode / state | Agent action |
|---|---|
| `auto`, `al-mcp` tools present | level 1 for single steps |
| `auto`, tools missing | call `aprodaag.aproda-aldc/startAlMcp` **once per session**; still missing, `failed` or declined → level 2 pinned for the session |
| `manual` | never call `startAlMcp`, never ask; use the tools only if they are visible (the developer started the server), otherwise level 2 |
| `local.alMcp` missing (Aproda extension older than 0.4.0) | behave as `manual` — never call `startAlMcp` |
| disabled in VS Code | the tools are absent → level 2. Switching level 1 off is native: Chat *Customizations* → *MCP Servers* → `al-mcp` → *Disable (Workspace)* / *(Globally)*. `startAlMcp` may still report `started` (it only issues the VS Code start command) — the tools stay absent, so level 2 is pinned |

1. **Level-1 failure handling.** Switch to level 2 only on an **invocation** failure (tool missing, server not running, transport error, no structured result) and pin it for the rest of the session. A compile error, a red test, a sync/schema error or a duplicate-package `422` is a result: report it, never re-run it on another route. `al-mcp/al_publish` returns only `PublishFailed` without the server reason; the reason is in the *al-mcp* output channel — ask the user to read it there instead of guessing. A common cause is a duplicate package: the same `.app` (same package ID) was already published, e.g. by the engine; build a fresh package with `al-mcp/al_build` and publish that.
2. **Mid-session visibility.** In `manual`, a server the developer starts later may make the tools appear; the agent may then use them for further single steps (mixed routes, each reported).
3. `UserPassword` and no stored credential → credential flow (§7), then start or restart. Wrong password → clear it, re-prompt, restart **once**; a second failure is a blocker.
4. Before the first publish: DRV preflight (dependency check) and the environment acknowledgement. A target or credential change restarts the server automatically (extension provider).

## 7. Credentials

Only the Fkh DPAPI store (`%LOCALAPPDATA%\AprodaFkh\credentials`, keyed by host, D-43). The starter reads it and hands it to the `altool` child process only. A missing credential: extension command *Store Credential for AL Target* or the terminal flow of [`skill-aproda-fkh`](../skill-aproda-fkh/SKILL.md) (`Save-FkhCredential` with `Get-Credential`). **Never ask for a password in chat**, never put one in a file, command line, or terminal environment.

## 8. Failure modes

The starter never removes the whole tool set: on a target problem it starts **build-only** (build, compile, diagnostics and symbol tools work; every target call fails at call time with the server's own error) and logs to stderr (MCP output log) as `[al-mcp-starter] <LEVEL> <CODE> <text>`.

| stderr code | Cause | Fix |
|---|---|---|
| `SELECTION_ABSENT` / `_INVALID` / `_STALE` / `_NOTOOLKIT` | selection state (§2) | select a target |
| `TARGET_BLOCKED <codes>` | blocking issues (§2) | fix `launch.json` |
| `CREDENTIAL_MISSING <host>` | `UserPassword`, nothing stored | §7 |
| `FIRST_CONFIG_DIFFERS <project>` | first `server` configuration of a `launch.json` differs from the selection (informational) | rely on the complete bundle (C-2) |
| `ALTOOL_*` (exit 3), `NO_AL_PROJECT` (4), `PWSH_TOO_OLD` (5), `LIBRARY_LOAD_FAILED` (6) | start aborted | see error text |

- `UserNotAuthenticatedException` at call time: the server never prompts (Q-10); credential missing or wrong, see §6 step 3.
- `No server connection is configured`: a `launchmcpserver` started outside the VS Code MCP host (Q-20); use only the VS Code-hosted server.
- Two `al-mcp` servers: a leftover interim `mcp.json` entry plus the extension provider; remove the interim entry.
- **Harness note (Q-26).** Agent frontmatter names single qualified entries (`al-mcp/al_build`, `aprodaag.aproda-aldc/startAlMcp`); both these and `al-mcp/*` resolve in the Copilot window and in the VS Code chat. Where an agent also holds the VS Code AL extension tools (`ms-dynamics-smb.al/al_build`, `ms-dynamics-smb.al/al_publish`), always call the `al-mcp/` variant for level 1 — the unprefixed names are ambiguous.
- `altool` is the one of the active AL Language extension; ranking by parsed version, `.obsolete` folders excluded; the dotnet tool `al` is a fallback with warning `ALTOOL_FALLBACK_DOTNET_TOOL`.

## 9. Interim registration (historical)

*Superseded by the extension provider (phase 3). Kept for troubleshooting only (e.g. testing the starter without the extension).* A workspace-level entry that stays local: it is not covered by the managed ignore block — **do not commit it**. The workspace folder named `.github` is the toolkit root in a project (the repository root is anchored one level up):

```jsonc
// <repo>/.github/.vscode/mcp.json — local only, do not commit
{
  "servers": {
    "al-mcp": {
      "type": "stdio",
      "command": "pwsh",
      "args": [
        "-NoProfile", "-NonInteractive", "-Command",
        "& ([ScriptBlock]::Create((Get-Content -LiteralPath '${workspaceFolder}\\skills\\skill-aproda-al-mcp\\scripts\\Start-AprodaAlMcp.ps1' -Raw))) -RepositoryRoot '${workspaceFolder}\\..' -SkillRoot '${workspaceFolder}\\skills\\skill-aproda-al-mcp'"
      ]
    }
  }
}
```

Credential changes or target switches need *MCP: Restart Server* in this mode.
