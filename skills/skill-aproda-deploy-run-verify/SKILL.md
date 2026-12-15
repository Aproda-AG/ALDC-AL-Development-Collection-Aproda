---
name: skill-aproda-deploy-run-verify
description: "Aproda Deploy-Run-Verify Cycle for Business Central (formerly: Aproda test-loop): build → deploy → run → review, looped until green or a real blocker. Use when validating an AL extension end-to-end against a live BC service (publish app + test app, run the AL test runner, triage failures, fix, re-deploy). Aproda custom skill (see readme.aproda.md)."
---

# Skill: Deploy-Run-Verify Cycle (Build → Deploy → Run → Review)

> **Aproda custom skill** — part of the Aproda ALDC layer. See [`../../readme.aproda.md`](../../readme.aproda.md) and [`../../decisions.aproda.md`](../../decisions.aproda.md).
> **Status: ASINST + FKH VALIDATED end-to-end through this entry point.** The ASINST engine runs the full build → deploy → materialize-runner → run → parse cycle against a live BC OnPrem service (e.g. 27/27 on the Audit Trail extension). The Fkh adapter (D-36) was live-validated 2026-09-12 against `flobi-wan-kenobi-straub-dev-deployment`: adapter classification, HTTP(S) preflight, Fkh backend/container resolution, publish, and a `UserPassword`-credentialed test run all passed for real, ending **26/26 passed, 0 failed** on the DC Blob Proxy Tests suite. D-39 supersedes its former Global-scope same-version removal path with Dev Endpoint publishing by default.

## Purpose

Own the Build → Deploy → Run → Review lifecycle for a **live BC OnPrem service**. Select the target adapter from the acknowledged `launch.json` configuration: ASINST and FKH both perform the validated full loop through their respective transport adapters.

## When to Load

Load this skill when:
- An implementation is finished and needs runtime verification before PR (LOW complexity → once, before PR).
- A conductor phase reaches its quality gate (MEDIUM/HIGH → at each phase boundary).
- Tests are failing and need the structured Fix → Deploy → Run → Review loop.
- Build/deploy against the OnPrem server needs to be (re)run.

> Trigger policy is bound to the **existing LOW / MEDIUM-HIGH** complexity tiers — not a new heuristic. See [Workflow](#workflow).

## The Loop (state machine)

```mermaid
flowchart TD
    P[Preflight: service reachable? toolkit present?] -->|unavailable| W[Warn + HITL: build-only or abort]
    P -->|ok| B[Build]
    B --> D[Deploy: publish/sync/install]
    D --> R[Run AL tests]
    R --> V{All green?}
    V -- yes --> DONE[Done ✅]
    V -- no --> T[Triage failure → see triage-patterns.md]
    T --> F[Fix source]
    F --> B
    T -->|real blocker| STOP[Stop + report to human]
```

**Loop discipline:** loop until all tests pass **or** a real blocker (service down, spec contradiction). **Do not** brute-force the same strategy repeatedly — if a fix doesn't move the result, escalate.

## Preflight gate (HITL)

- **Once per spec, before the first publish**, ask the user which environment to use, sourced from `launch.json` configurations (server/instance/tenant per `configuration`). Selection, not free-text.
- **Target selection comes from `.github/aldc.local.json`** (git-ignored; E-010), never from a DRV config (there is none, D-57). If the engine stops with `TARGET_SELECTION_<STATE>` (`ABSENT`, `INVALID`, `STALE`, `NOTOOLKIT`), its message already lists the available configurations (project, name, server, instance, authentication): show that list, ask the user to choose one, write the choice with `Set-AprodaAlLocalSelection -RepositoryRoot <repo> -LaunchProject <project> -LaunchConfig <name>` (loaded content-based from [`../skill-aproda-al-mcp/scripts/AprodaAlTarget.ps1`](../skill-aproda-al-mcp/scripts/AprodaAlTarget.ps1)), then ask for the environment acknowledgement below. **Selection ≠ acknowledgement**: choosing a configuration never replaces the acknowledgement. `NOTOOLKIT` means no `aldc.yaml` exists, so nothing can be stored — stop and report.
- **`CONFIG_MIGRATION_REQUIRED`** means a leftover `deploy-run-verify.config.jsonc` / `testloop.config.jsonc` exists in the repository, or `APRODA_DEPLOY_RUN_VERIFY_CONFIG` is set. Do not edit or delete the file yourself: stop and ask the user to run *Aproda ALDC: Apply Toolkit to Project* (Init 6 removes the config and carries over only the sync mode); for the environment variable, the user removes it from the terminal/task. See [Errors and recommendations](#errors-and-recommendations).
- **`TARGET_BLOCKED: <codes>`** means the selected `launch.json` configuration is unusable (e.g. `AUTH_MISSING`, `USERPASSWORD_OVER_HTTP`): report the messages; the fix is in `launch.json`.
- Record the choice + acknowledgement (session memory / phase report) → the loop then runs autonomously for that spec (no re-prompt per iteration).
- Only `server`-type (OnPrem/shared) configs require the acknowledgement; a local Cronus sandbox may be auto-allowed.
- **Service unavailable** → warn, differentiated: (a) no service reachable, (b) service up but **no Test Toolkit / no test environment**. Allow **build-only** (static validation via `alc.exe` + Dredd/BCQuality) with an explicit HITL acknowledgement; never hard-block. Warn **once per spec**, not per iteration.

  > Suggested wording: *"No BC service reachable. Quality is higher with a Cronus BC environment incl. Test Toolkit. Without a service only static validation (build + audit) is possible, no runtime verification. Proceed build-only?"*

- **Missing dependency on the target** → `Invoke-AprodaDeployRunVerify` runs `Test-DeployRunVerifyTargetDependencies` before any publish attempt, for both adapters, and throws a named `MISSING TARGET DEPENDENCY` error if the target is missing something the configured apps need. Treat that error as the trigger for [`references/dependency-resolution.md`](references/dependency-resolution.md) — the full closed loop: match against the known Aproda app sources, offer to the user, install only the confirmed file via `Install-DeployRunVerifyResolvedDependency`, then re-verify before letting the normal publish proceed. The engine never resolves or installs a missing dependency by itself, with one exception: missing **Microsoft test libraries** (allowlist) are installed automatically from the K: DVD (`aldc.yaml → aproda.site.bcDvdRoot` + `bcCountry`), only the missing links, before the first publish (always on, no switch; D-52 addendum, D-57 — see [`references/dependency-resolution.md`](references/dependency-resolution.md)).

## Build route — order of preference

**The DRV loop (build → package cache → publish → tests) always runs through the engine, one terminal call. `al-mcp` is used only for interactive single steps outside the loop (build check, build proof, one codeunit ad hoc, ad-hoc publish as Tier 2).** Level 1 (`al-mcp`), the start modes and the tiers are owned by [`skill-aproda-al-mcp`](../skill-aproda-al-mcp/SKILL.md).

Every **single-step** build an agent triggers in this repository follows this order. Take the first route that is available; fall through only when the one above is genuinely not applicable, and record which route actually ran. The build step **inside** the loop is always route 1.

| # | Route | Use when | Command / call |
|---|---|---|---|
| 0 | **`al-mcp/al_build`** (level 1) | the agent holds the tool and the `al-mcp` server answers; single steps only, never the DRV loop | `{"projectPath": "<App>", "onlyErrors": true}` per app — Base, then `Update-AprodaAlPackageCache`, then Test |
| 1 | **DRV `buildonly`** | the engine script is present, the repository root is found and the target selection is resolvable (no config file exists, D-57) | `APRODA_DEPLOY_RUN_VERIFY_MODE='buildonly'` → [`Invoke-AprodaDeployRunVerify.ps1`](scripts/Invoke-AprodaDeployRunVerify.ps1) |
| 2 | **`alc.exe /project:`** | the build must match what a publish would see, or there is exactly one known app folder | `alc.exe /project:"<App>" /packagecachepath:"<App>\.alpackages" /out:"<App>\<name>.app" /loglevel:Error` |
| 3 | **`altool workspace compile`** | generic multi-app graph | documented for BC 2026 wave 1+ (`--packagecachepath`, `--analyzers`, `--maxcpucount`); **documented ≠ verified on this estate** — record the result |
| 4 | **`ms-dynamics-smb.al/al_build {"scope":"all"}`** | last resort: no engine and no `al-mcp`; a source-level check across all projects | `{"scope":"all"}` |
| 5 | **`ms-dynamics-smb.al/al_build {"scope":"current"}`** | **only** in a workspace with exactly one AL project | `{"scope":"current"}` |

**`al-mcp/al_compile` is not a build route.** It has no `projectPath` and compiles the whole workspace; al-triage uses it for compiler evidence, al-developer for a whole-workspace check — never as a build route. Switch from route 0 to the next available route (route 1 if the engine predicate holds) only on an **invocation failure** (tool missing, server not running, transport error, no structured result); a compile error is a result and is never re-run on another route. **Ad-hoc publish fallback:** the level-2 fallback for a single publish is engine `skipbuild`, which **also runs the tests** (dependency preflight → publish → test); the agent says so when it falls back.

**Route 5 is unusable in a multi-root workspace.** `current` binds to the *active project*, which follows the focused editor; with a plan or spec file open under `.github` there is no active AL project at all (`.github` has no `app.json`). `scope:"all"` has no such dependency. Details and the measurement behind this: `docs/copilot-reference.md` → *AL/BC Tools & MCP Servers* (same relative path from this file in both the fork and a consuming project: [`../../docs/copilot-reference.md`](../../docs/copilot-reference.md)).

**Engine build route (E-010).** Inside route 1 the engine builds each app with **`altool compile`** (the verb passes its arguments to `alc`) and falls back to **`alc.exe`** only when `altool` is not available, has no `compile` command, cannot be started, or exits non-zero **without** a compiler diagnostic (`error AL\d{4}`). A compiler error is a real failure and never triggers the fallback. The route that ran is reported (see *Route reporting*).

**What each route proves.** Route 1 refreshes the Base package in `Test/.alpackages` before building Test — it builds against the state that is also deployed. Route 0 does the same only when the agent runs `Update-AprodaAlPackageCache` between the Base and the Test build (Q-2: `al-mcp/al_build` alone never refreshes the cache). **Route 4 does not touch the package cache** (measured 2026-09-29: the Base `.app` in `Test/.alpackages` stayed six days old while an `alc.exe` build of Test failed with `AL0132`), so a green route-4 result says nothing about what a publish will see. Route 2 is the exact opposite — cache-true, and therefore failing until the fresh Base has been copied in; with several apps, build Base first and refresh the cache yourself.

> **Build proof = exit code 0 + the path of the produced `.app`** (routes 1–3), or an `al-mcp/al_build` result without errors for that `projectPath` after the cache refresh (route 0). `ms-dynamics-smb.al/al_get_diagnostics`, `read/problems` and `bclsp_codeQualityDiagnostics` report editor/language-server state, not a build. In a multi-root workspace the language server resolves across projects **from source**, so a clean Problems panel is not evidence that the build used the right Base.

> **Route report wording.** A single step names its route and, after a fallback, the reason — e.g. *"Route: al-mcp/al_build"*, *"Route: engine/buildonly — al-mcp not available"*, *"Route: engine/runonly — al-mcp invocation failed"*. The fallback is silent (no question to the user); the report is mandatory.

## Target Adapter Selection

After the user acknowledges a `launch.json` selection, classify the target. The adapter decides **how the target is verified and inspected**, not how apps are published: **one publish chain serves both adapters** (E-010, D-53).

| Selected configuration | Adapter | Verification / inspection | Publish | Tests |
|---|---|---|---|---|
| `environmentType: OnPrem`, HTTPS server, hostname ending `.cloudapp.azure.com` | Fkh | Load [`skill-aproda-fkh`](../skill-aproda-fkh/SKILL.md); verify the launch hostname against `fkh listcontainers`; read state with `fkh getappinfo` | Dev Endpoint chain (below) | `altool runtests`, else the SRP-safe web-client runner |
| Any other acknowledged OnPrem configuration | ASINST | Remote PowerShell + NAV Management DLL, **read only** (state after publish, dependency check, one-time cleanup) | Dev Endpoint chain (below) | same |

This initial classifier is intentionally conservative and mechanical. A target that satisfies the Fkh candidate rule but cannot be verified by Fkh is unknown, not ASINST: stop and ask the user.

**Publish chain (both adapters), per app in dependency order:** (a) `altool publishapp` with the complete target bundle (`--server --serverinstance --port --authentication --tenant --environmenttype OnPrem`, no `--project`) → (b) direct multipart POST to the Dev Endpoint, **only** when (a) is unavailable or fails on invocation (no HTTP answer, connection/TLS/timeout, `altool` cannot start) → state verification (exact version installed and `Synced`, else `DEPLOY INCOMPLETE`). The engine never calls `Publish-NAVApp`, `Sync-NAVApp` or `fkh publishapp`; the Management DLL is not used to publish.

| Publish outcome | Engine action |
|---|---|
| `Published` | verify state |
| `AuthFailure` (`UserNotAuthenticated`, HTTP 401) | `UserPassword`: re-prompt **once** (stored credential skipped, D-43), then blocker; `Windows`: blocker. No route change. |
| `Duplicate` (HTTP 422 **and** *duplicate package ID* text) | stop; inspect the state ([`redeploy-recovery.md`](references/redeploy-recovery.md)); **never repeat** the publish |
| `ProtocolError` (HTTP 415) | stop (engine defect) |
| `Rejected` (other HTTP 4xx/5xx incl. a 422 without *duplicate package* such as a compile error `AL1024`, sync/schema message, unrecognized failure) | stop with the redacted server text; no fallback |
| `InvocationFailure` (also: request sent but no HTTP answer, locale independent; a wrong password on the `altool` route lands here, the direct POST then returns the 401) | `altool` → direct POST (pinned for the rest of the run); direct POST → stop |

After a `Rejected` stop the engine prints `STATE AFTER REJECT:` (installed/published versions on the target).

**Schema mode (D-39), both adapters and both routes.** The developer's sync mode `aldc.local.json → drv.syncMode` (`Add` default, absent = `Add` | `ForceSync`) drives the publish: `Add` → `--schemaupdatemode Synchronize` / `SchemaUpdateMode=synchronize`; `ForceSync` → `ForceSync` / `forcesync`. Set `ForceSync` (with `Set-AprodaAlLocalDrv -SyncMode ForceSync`) when a destructive schema change requires it and inform the user briefly — no separate confirmation (D-39); the run prints `SCHEMA MODE: ForceSync (drv.syncMode)`. `Recreate` is never used. `forceUpgrade` (`--forceupgrade`) is a Tier-3 action: only after an explicit request for that run, via `APRODA_DEPLOY_RUN_VERIFY_FORCE_UPGRADE=1`; it is not available on the direct POST (`FORCEUPGRADE_REQUIRES_ALTOOL`). `DependencyPublishingOption` comes from the selected `launch.json` configuration (default `Default`).

## Test route

The test step runs **`altool runtests --testgroups`** first and the **web-client runner** ([`references/runner.md`](references/runner.md)) second. The engine reads the test codeunits of the test app from source (`Subtype = Test;`; the test app is the last test app in dependency order, derived from the repository) so setup/helper codeunits are never sent. It uses the web-client runner directly when `runtests --testgroups` is not available, the range is not `a..b`/`a|b` syntax (`RANGE_UNSUPPORTED`), a file declares more than one codeunit (`MULTI_OBJECT_FILE`), or an earlier invocation failure pinned the legacy route.

Fallback to the web-client runner happens **only** on `InvocationFailure` (no parseable result, process failure/timeout, other error code) or `Incomplete` (empty run, or a requested codeunit missing from the result). A **red** result (`TestRunFailed`) is a test result: it is reported as is and never re-run on another route. `UserNotAuthenticated` follows the D-43 retry above. Counts come from records with a non-empty `methodName` only; `Failures` are `<codeunitId>:<methodName>` with the error text and AL call stack in `FailureDetails`. Triage patterns: [`references/triage-patterns.md`](references/triage-patterns.md).

## Route reporting

Every run reports the route per step in the summary (`Routes = { Build, Deploy, Tests }`, each `{ Route, Reason }` with `altool | alc | devEndpoint | webClient | n/a`) and the tool (`AlTool = { Path, Version, Source }`). The console prints, after the `TIMING:` line, `ROUTE: build=<r> · deploy=<r> · tests=<r>` and one `ROUTE-FALLBACK: <step> → <route> (<reason>)` line per fallback. Quote these lines in the phase report.

## Modes and route environment

| `APRODA_DEPLOY_RUN_VERIFY_MODE` | Steps |
|---|---|
| `full` (default) | build → dependency preflight → publish → test |
| `buildonly` | build |
| `skipbuild` | dependency preflight → publish → test |
| `runonly` | test only (service preflight; no dependency check, no publish) — for a phase gate re-run without a redeploy |

| Variable | Values | Purpose |
|---|---|---|
| `APRODA_DEPLOY_RUN_VERIFY_FORCE_UPGRADE` | empty / `1` | per-run `--forceupgrade` (Tier 3, explicit request) |
| `APRODA_DEPLOY_RUN_VERIFY_TEST_ROUTE` | `auto` / `altool` / `webClient` | force a test route (route comparison) |
| `APRODA_DEPLOY_RUN_VERIFY_DEPLOY_ROUTE` | `auto` / `altool` / `devEndpoint` | force a publish route (fallback validation) |

A forced route that is unavailable stops with `ROUTE_UNAVAILABLE: <step>=<route>` instead of falling back. Do not force a route in a normal run.

## Errors and recommendations

Every engine stop prints one block, machine-readable by its first line (D-57). A recommendation never says "write the value into a file" — the derivation is fixed, no key is added. While a derivation fails, DRV is blocked; build/publish via `al-mcp` or the AL extension stay available.

```text
DRV_<CODE>: <one-line summary>
  Human:     <what to do, one line>
  Agent:     <the one allowed action, or "stop and ask the user">
  Diagnosis: <what was probed, with values; no secrets>
```

| Code | Raised when | Human | Agent |
|---|---|---|---|
| `CONFIG_MIGRATION_REQUIRED` | a `deploy-run-verify.config.jsonc` / `testloop.config.jsonc` exists in the repo | Run *Aproda ALDC: Apply Toolkit to Project*. | stop and ask the user to run *Apply Toolkit*; do not edit or delete the file yourself |
| `CONFIG_MIGRATION_REQUIRED` (env) | `APRODA_DEPLOY_RUN_VERIFY_CONFIG` is set | Remove the variable from the terminal / task, then rerun. | stop and ask |
| `DRV_APPS_NONE` | no `app.json` found | Open the AL project root. | stop and ask |
| `DRV_APPS_CYCLE` / `DRV_APPS_DUPLICATE_ID` | dependency cycle / two apps with one ID | Fix `app.json`. | stop and ask |
| `DRV_TESTAPP_NONE` | test mode, no `Subtype = Test` codeunit | Add a test app or run `buildonly`. | report; `buildonly` only if the user asked for a build |
| `DRV_ALC_NOT_FOUND` | legacy compiler route needed, no `alc.exe` | Install/update the AL extension. | report; use `al-mcp/al_build` if available |
| `DRV_MGMTDLL_NOT_FOUND` | no management module found for the instance | Check the instance on the server (running? installed?). | stop and ask; quote the diagnosis |
| `DRV_REMOTE_DENIED` | `New-PSSession` to the server fails | Check WinRM access to `<server>`. | stop and ask |
| `DRV_BCVERSION_UNKNOWN` | no platform version from the target | Check that the instance/container is running. | stop and ask |
| `DRV_SERVICE_UNREACHABLE` | `full` / `skipbuild` / `runonly` and the selected target's service gives no HTTP answer (`buildonly` only warns and builds) | Choose: start the environment, compile check only, or stop. | ask the user **once**: 1) start the DRV environment (Fkh or ASINST), then rerun the same mode once; 2) compile check only → rerun once with `buildonly`; 3) stop. Never start/stop the environment or switch the target yourself |
| `DRV_SITE_MISSING` | `aproda.site.*` absent in `aldc.yaml` | Run *Apply Toolkit* (updates `aldc.yaml`). | stop and ask |
| `DRV_COMPANY_MISSING` | test mode, no `drv.companyName` | Answer the agent's company question. | company flow below |
| `DRV_COMPANY_NOT_FOUND` | the target's company list was read and has no company of that name | Choose the company again. | company flow below |
| `DRV_TESTAPP_MULTIPLE` (hint, no stop) | more than one test app | Only the last test app was tested; run the others with the AL extension if needed. | report the untested apps in the summary; do not claim they passed |
| `DRV_INPUT_INVALID` | unknown `…_MODE` / `…_TEST_ROUTE` / `…_DEPLOY_ROUTE`, invalid `drv.syncMode`, unreadable/invalid `app.json` | Fix the named value. | stop and ask; never fall back to a full run |
| `REPO_ROOT_NOT_FOUND` | no repository root from the cwd | Open the project folder in VS Code. | stop and ask |
| `TARGET_SELECTION_*` | see Preflight gate (D-53) | *Select AL Target*. | see Preflight gate |

**Company flow (`DRV_COMPANY_MISSING` / `DRV_COMPANY_NOT_FOUND`).** Ask the user once for the company (offer the target's companies if listable), store it with `Set-AprodaAlLocalDrv -RepositoryRoot <repo> -CompanyName <name>` (content-based from [`../skill-aproda-al-mcp/scripts/AprodaAlTarget.ps1`](../skill-aproda-al-mcp/scripts/AprodaAlTarget.ps1)) and rerun **once**: after `DRV_COMPANY_MISSING` (checked before any publish) the same mode, after `DRV_COMPANY_NOT_FOUND` (raised after the publish) **`runonly`** — never a second publish. The company is one value per working copy (`aldc.local.json → drv.companyName`); after a target switch a wrong company surfaces as `DRV_COMPANY_NOT_FOUND`. `DRV_COMPANY_NOT_FOUND` appears only on positive evidence (company list read, name absent); a failed read is a `DRV_BCVERSION_UNKNOWN` / `DRV_REMOTE_DENIED` class error.

## Where every value comes from (D-57)

There is no DRV config file. Each value has one source: project facts from `app.json` / `launch.json` (apps, dependency order, test app, target connection); Aproda site facts from `aldc.yaml → aproda.site` (`bcDvdRoot`, `bcCountry`); developer choices from `aldc.local.json` (`target`, `drv.companyName`, `drv.syncMode`); per-run choices from the `APRODA_DEPLOY_RUN_VERIFY_*` variables; everything else is derived at run time (lazily per mode, once per run, never cached) or an engine constant. Tests run for the **last test app in dependency order**; further test apps are named in a `DRV_TESTAPP_MULTIPLE` hint. Details: [`scripts/README.md`](scripts/README.md).

## One-time ASINST cleanup (HITL)

Versions published by the former Management-DLL route (Tenant scope) or by a Global publish can linger on an NST. Provenance cannot be read from the NST (`PublishedAs` is absent on BC 28), so the cleanup lists candidates by **full package identity** and the human decides **per package**. Procedure, once per NST, only on request — never inside the loop or a phase gate:

1. Load the engine (content-based, like the entry point) and resolve the context from the repository: `$cfg = Resolve-DeployRunVerifyContext -RepositoryRoot <repo> -Mode runonly`. List (read only): `Get-DeployRunVerifyCleanupCandidates -Cfg $cfg` → rows `{ Name, Publisher, Version, Scope, IsInstalled, SyncState, Candidate, Reason }`. An installed version is never a candidate. Show the table.
2. For **each** candidate the user wants removed, ask explicitly (name, publisher, version, scope, sync state; Global scope affects every tenant), then run `Remove-DeployRunVerifyAppVersion -Cfg $cfg -Name <n> -Publisher <p> -Version <v>`. It refuses an installed version, unpublishes (tenant-scoped for Tenant scope, no `-ClearSchema`/`-DoNotSaveData`/`-ForceSync`) and re-reads to confirm absence.
3. Never remove a historical artifact (e.g. a documented `NotSynced` evidence leftover) without its own explicit confirmation. Fkh targets have no cleanup (`CLEANUP_ASINST_ONLY`).

## Workflow

### LOW complexity (direct `@AL Implementation Specialist`)
Run the loop **once**, after implementation, before PR. No phases to gate.

### MEDIUM / HIGH complexity (`@AL Development Conductor`, TDD phases)
Run the loop at **each phase boundary** as the quality gate. The conductor already cuts the code into phases (`phase-N-complete.md`) — the loop **attaches to those existing boundaries**; a phase is "complete" only when its loop is green.

## References (load on demand)

- [`skill-aproda-fkh`](../skill-aproda-fkh/SKILL.md) — Fkh target resolution, dependency sorting, state inspection and recovery (DRV does not publish with it).
- [`references/build-deploy.md`](references/build-deploy.md) — build routes, Base→Test symbol copy, the Dev Endpoint publish chain, schema modes, test-library prerequisite chain.
- [`references/redeploy-recovery.md`](references/redeploy-recovery.md) — duplicate package (422), schema-change recovery, NotSynced leftovers, and the explicitly requested Global-scope recovery.
- [`references/dependency-resolution.md`](references/dependency-resolution.md) — the full closed loop for a missing target dependency (ASINST + FKH): engine detection, HITL match against the known Aproda app sources, confirmed-file install, re-verification.
- [`references/runner.md`](references/runner.md) — the web-client runner (legacy test route): ServiceUrl, runner DLLs materialized from the K: BC DVD, central version-agnostic glue, **SRP content-based script loading**, result parsing.
- [`references/triage-patterns.md`](references/triage-patterns.md) — the falsifiable failure→cause→fix patterns (the gold), including the route/classification patterns.

## Scripts (reusable engine — `scripts/`)

The skill ships an **immutable, parameter-driven engine** so the agent never rebuilds the loop from scratch — it needs no per-project config.

- [`scripts/AprodaDeployRunVerify.psm1`](scripts/AprodaDeployRunVerify.psm1) — engine. Key functions: `Resolve-DeployRunVerifyContext` (derives apps, test app, site facts, developer choices — no file), `Invoke-DeployRunVerifyBuild` (altool compile → alc), `Invoke-DeployRunVerifyPublish` (altool publishapp → direct Dev Endpoint POST → state check; both adapters), `Invoke-DeployRunVerifyTests` (altool runtests → web-client runner), `Resolve-DeployRunVerifyClientSource` (derives the runner DLL source from the BC DVD), `Initialize-DeployRunVerifyRunner` (idempotently materializes the 4 client DLLs), `Invoke-DeployRunVerifyRun` (the web-client runner = legacy test route), `Get-DeployRunVerifySummary`, `Get-DeployRunVerifyCleanupCandidates` / `Remove-DeployRunVerifyAppVersion` (one-time ASINST cleanup), `Invoke-AprodaDeployRunVerify`. **Never edit per project.**
- [`scripts/Invoke-AprodaDeployRunVerify.ps1`](scripts/Invoke-AprodaDeployRunVerify.ps1) — thin entry (run via `Get-Content … -Raw | iex`). Loads the engine **content-based** (`[ScriptBlock]::Create`) because SRP blocks path-based execution; finds the repository root from the cwd.
- [`scripts/runner-glue/`](scripts/runner-glue/) — the 3 **version-agnostic** glue scripts (`ClientContext.ps1`, `PsTestFunctions.ps1` — MS canonical; `AprodaRunner.ps1` — Aproda wrapper). Central, shared by all projects/versions; never copied into `_runner/`.
- [`scripts/README.md`](scripts/README.md) — full usage, the value table (derived / stored once / per-run / constants) and the **New project / repo bootstrap** checklist.

**First run in a NEW project/repo** → follow [`scripts/README.md` → *New project / repo bootstrap*](scripts/README.md): (1) ensure `.vscode/launch.json` has a `server` config and select it in `.github/aldc.local.json` (*Select AL Target* or `Set-AprodaAlLocalSelection`), (2) run the entry point — the agent asks for the company once on the first test run, and the **first run materializes** `_runner/<ver>/` from the DVD (later runs reuse it). **Subsequent runs** are just the entry point. An existing project with an old config file is migrated by *Apply Toolkit*.

The 4 version-pinned client DLLs are **materialized on demand** from the K: BC DVD (`<bcDvdRoot>\<major>\<bcCountry>.<major>.<minor>\Applications\TestFramework\TestRunner\Internal`); the whole `_runner/` folder is git-ignored. Results: `<test app>/PowerShell/_runner/<version>/TestResults.xunit.log` (XUnit-style XML; the altool route keeps its raw output in `_runner/_altool/runtests.out.log`; `.log` because the AL compiler reports `.xml`/`.txt` files in the project as AL1025) → `Get-DeployRunVerifySummary` returns pass/fail counts + failed names.

> **SRP**: this estate blocks path-based PowerShell execution (Group Policy) — engine and glue are always loaded **content-based** via `[ScriptBlock]::Create((Get-Content -Raw))`. See `references/runner.md`. Canonical infra facts (SRP, K: DVD, NST servers, remote-PS): [`../../site-profile.aproda.md`](../../site-profile.aproda.md).

> The proven origin scripts (`Test/PowerShell/_Cycle.ps1`, `_RunTests.ps1`) stay project-local as the validated reference; the engine is their generalized, parameterized form (Aproda decision D-8).

## Constraints

- This skill owns the **process** (how/when to loop). Generic, citable BC truths (e.g. xRec semantics) belong in **BCQuality** (`custom/knowledge/...`) and are **linked, not duplicated**, from `references/triage-patterns.md`.
- Does **not** cover writing tests (→ `skill-testing`) or root-cause debugging strategy (→ al-developer / skill-debug). It orchestrates them.
- Deploy writes to a **shared OnPrem server** → the preflight HITL gate is mandatory (operational safety).
- Do not route an HTTPS `.cloudapp.azure.com` target through the ASINST engine unless the Fkh verification is explicitly resolved with the user.
- Every publish (both adapters) goes through the Business Central Dev Endpoint — `altool publishapp`, fallback the direct POST. Default schema mode is `synchronize`; inform the user briefly when `drv.syncMode = ForceSync` is required, without requesting separate confirmation (D-39). `Recreate` and `forceUpgrade` are never applied implicitly; `fkh publishapp` and `Publish-NAVApp` are not used. Global-scope publishing is out of the engine and only on explicit user request.
