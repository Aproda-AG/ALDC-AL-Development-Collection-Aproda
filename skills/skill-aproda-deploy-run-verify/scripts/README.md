# Aproda Test-Loop — Reusable Scripts

> Part of `skill-aproda-deploy-run-verify`. **Immutable templates** — copy/run, never edit the engine.
> The engine is parameter-driven and needs **no per-project config file** (D-57): every value is derived, stored once by its owner, a per-run environment variable, or an engine constant.

## Files

| File | Role | Edit? |
|------|------|-------|
| `AprodaDeployRunVerify.psm1` | Engine: context resolver, Build (altool → alc), Publish (altool → Dev Endpoint POST), Tests (altool → web-client runner), one-time ASINST cleanup, full Loop | ❌ never |
| `Invoke-AprodaDeployRunVerify.ps1` | Thin entry point (run via `Get-Content … -Raw \| iex`) | ❌ never |
| `runner-glue/` | The 3 version-agnostic glue scripts (central, shared by all projects/versions) | ❌ never |

## Usage

Run (no config to copy; the repository root is found from the working directory):

```powershell
# Set the env hints, then dot-load the entry via iex (SRP-safe; no Import-Module).
$env:APRODA_DEPLOY_RUN_VERIFY_MODULE = '<skillpath>/scripts/AprodaDeployRunVerify.psm1'
$env:APRODA_DEPLOY_RUN_VERIFY_MODE   = 'full'   # 'full' (default) | 'buildonly' | 'skipbuild' | 'runonly'
Get-Content '<skillpath>/scripts/Invoke-AprodaDeployRunVerify.ps1' -Raw | Invoke-Expression
```

`APRODA_DEPLOY_RUN_VERIFY_CONFIG` is retired: when set, the run stops with `CONFIG_MIGRATION_REQUIRED` (remove the variable). An unknown `…_MODE`, `…_TEST_ROUTE` or `…_DEPLOY_ROUTE` stops with `DRV_INPUT_INVALID`.

| `APRODA_DEPLOY_RUN_VERIFY_MODE` | Steps |
|---|---|
| `full` (default) | build → dependency preflight → publish → test |
| `buildonly` | build |
| `skipbuild` | dependency preflight → publish → test |
| `runonly` | test only (service preflight; no dependency check, no publish) |

Optional per-run environment variables:

| Variable | Values | Purpose |
|---|---|---|
| `APRODA_DEPLOY_RUN_VERIFY_FORCE_UPGRADE` | empty / `1` | per-run `altool publishapp --forceupgrade` (Tier 3: only on an explicit request; not available on the direct POST) |
| `APRODA_DEPLOY_RUN_VERIFY_TEST_ROUTE` | `auto` (default) / `altool` / `webClient` | force a test route, e.g. for a route comparison |
| `APRODA_DEPLOY_RUN_VERIFY_DEPLOY_ROUTE` | `auto` (default) / `altool` / `devEndpoint` | force a publish route, e.g. to validate the fallback |

A forced route that is unavailable stops with `ROUTE_UNAVAILABLE: <step>=<route>` instead of falling back. Invalid values stop the run before the engine starts.

**Routes (E-010).** Every step tries `altool` first and a legacy route second, and falls back **only** on an invocation failure (`altool` missing / cannot start / no HTTP answer / no parseable test result / incomplete test result) — never on a red test, a compiler error, a sync/schema message, or HTTP 401/415/422:

| Step | First | Fallback |
|---|---|---|
| Build | `altool compile` | `alc.exe` |
| Publish (both adapters) | `altool publishapp` | direct multipart POST to the Dev Endpoint |
| Tests | `altool runtests --testgroups` | web-client runner (needs the runner DLLs below) |

The run ends with the existing `TIMING:` line, then `ROUTE: build=<r> · deploy=<r> · tests=<r>` and one `ROUTE-FALLBACK: <step> → <route> (<reason>)` line per fallback; the summary object carries the same data as `Routes` and `AlTool = { Path, Version, Source }`.

**Schema mode (D-39), both adapters.** `aldc.local.json → drv.syncMode` (`Add` default, absent = `Add` | `ForceSync`) applies to **both** adapters and both publish routes: `Add` → `Synchronize` / `synchronize`, `ForceSync` → `ForceSync` / `forcesync` (the run prints `SCHEMA MODE: ForceSync (drv.syncMode)`). Set it with `Set-AprodaAlLocalDrv -SyncMode ForceSync` only for a destructive schema change and inform the user briefly. `Recreate` is never used. The DependencyPublishingOption is taken from the selected `launch.json` configuration (default `Default`).

Publishing goes through the Business Central Dev Endpoint for ASINST and Fkh alike; the Management DLL is used on ASINST only to read the app state and for the one-time cleanup (`Get-DeployRunVerifyCleanupCandidates` / `Remove-DeployRunVerifyAppVersion`, HITL per package — see `../SKILL.md`). Global-scope publishing is outside the engine and only on explicit user request.

Each completed run reports `TIMING: build=… · deploy=… · tests=… · total=…`. The `tests` duration includes runner initialization, connection, and test execution; skipped stages are shown as `skipped` or `n/a`. Use comparable runs against the same target to evaluate deployment changes such as the FKH Dev Endpoint default.

> **Why `iex` + `APRODA_DEPLOY_RUN_VERIFY_MODULE`?** Some machines block `.psm1` import via Software
> Restriction Policy / Group Policy, so the entry point does **not** use `Import-Module`; it
> dot-sources the engine content (SRP-safe). When dot-loaded via `iex`, `$PSCommandPath` is
> empty, so the module path must come from `$env:APRODA_DEPLOY_RUN_VERIFY_MODULE`.

> The agent never touches the engine, and there is no project file to maintain.

## New project / repo bootstrap (reproducible checklist)

A brand-new project needs **no DRV file**. Steps:

1. **Prerequisite — target selection**: the project has `.vscode/launch.json` with a `server`-type configuration (server/instance/tenant/authentication), and that configuration is selected in `.github/aldc.local.json` (*Select AL Target* in the Aproda extension, or `Set-AprodaAlLocalSelection`). Without a usable selection a full run stops with `TARGET_SELECTION_<STATE>` and lists the available configurations (build-only continues without a target).
2. **Prerequisite — site facts**: `aldc.yaml → aproda.site` (`bcDvdRoot`, `bcCountry`) is delivered by *Apply Toolkit*; the runner DLLs are materialized from that DVD. No DLLs are committed.
3. **`.gitignore`**: the toolkit's gitignore block already covers `**/PowerShell/_runner/` and `**/PowerShell/_temp/` (generated runner + scratch dirs) and the stale config names.
4. **Run** the entry point. The agent asks for the company once on the first test run (`DRV_COMPANY_MISSING` → `Set-AprodaAlLocalDrv -CompanyName`, rerun the same mode). First run materializes `_runner/<ver>/` from the DVD; later runs reuse it.

**Existing project with a `deploy-run-verify.config.jsonc` / `testloop.config.jsonc`:** run *Aproda ALDC: Apply Toolkit to Project*. Init 6 (`Migrate-AprodaDrvConfig.ps1`) untracks and deletes the old files (commit the staged deletion), carries over only a deterministic `ForceSync` as `drv.syncMode`, and reports (never edits) project `.vscode/tasks.json` entries that still call the engine. `launchConfig` and `companyName` are never carried over. Until then the engine stops with `CONFIG_MIGRATION_REQUIRED`.

## Where every value comes from (D-57)

| Kind | Value | Source |
|---|---|---|
| Derived | apps and dependency order | all `app.json` under the repository root (excluding `.github/`, `.external/`, `.alpackages/`, `node_modules/`), topologically sorted by `dependencies[].id` |
| Derived | test app, test codeunits | apps with a `Subtype = Test` codeunit; the **last** in dependency order is run (`DRV_TESTAPP_MULTIPLE` hint names the others) |
| Derived | `.app` to publish | the output whose app ID **and** version equal `app.json` |
| Derived | target (`server`, `scheme`, `serverInstance`, `tenant`, `port`, `authentication`, `dependencyPublishingOption`) | the configuration selected in `aldc.local.json`, resolved from `.vscode/launch.json` |
| Derived | `serviceUrl` | `http://{server}/{serverInstance}/cs?tenant={tenant}&company={companyName}` (web client, port 80) |
| Derived | BC version | ASINST: live from the server via the management module(s) (BC ≤ 28 one `Management\…Nav.Management.dll`, BC 29+ the two `Admin\*.psd1`, found inside the remote session); Fkh: image tag of `fkh listcontainers` |
| Derived | compiler | the engine's own search (altool folder, installed AL extensions, both bin layouts); only when the `alc.exe` fallback runs |
| Stored once | `bcDvdRoot`, `bcCountry` | `aldc.yaml → aproda.site` (Aproda-wide) |
| Stored once | company | `aldc.local.json → drv.companyName` (asked once; `Set-AprodaAlLocalDrv`) |
| Stored once | sync mode | `aldc.local.json → drv.syncMode` (`Add` \| `ForceSync`, absent = `Add`) |
| Per run | mode, routes, force upgrade | `APRODA_DEPLOY_RUN_VERIFY_MODE` / `_TEST_ROUTE` / `_DEPLOY_ROUTE` / `_FORCE_UPGRADE` |
| Constant | runner folder | `<test app>/PowerShell/_runner/<major.minor>` (client DLL **major** must match the target; git-ignored, materialized on demand) |
| Constant | `runTimeoutMs` 900000, `onServiceUnavailable` `warn-buildonly` (applies to `buildonly` only; other modes stop with `DRV_SERVICE_UNREACHABLE`), `testSuite` `DEFAULT`, MS test-library install always on | engine |

Scope note: only this repository's own apps are discovered — Aproda foundation/third-party dependencies are not repo artifacts; a missing one is caught by the engine's preflight (`Test-DeployRunVerifyTargetDependencies`) and resolved HITL (see [`../references/dependency-resolution.md`](../references/dependency-resolution.md)).

`authentication` is set in the selected `launch.json` configuration. **Required, no default**: `Windows` or `UserPassword`; missing (`AUTH_MISSING`), `AAD`/`MicrosoftEntraID` (`AUTH_UNSUPPORTED`), unknown (`AUTH_UNKNOWN`) values and `UserPassword` over `http` (`USERPASSWORD_OVER_HTTP`) stop with `TARGET_BLOCKED: <codes>` before any connection.

## Errors and target messages

Every derivation failure prints a block `DRV_<CODE>` with `Human` / `Agent` / `Diagnosis` lines; the full code table and the company flow are in [`../SKILL.md`](../SKILL.md#errors-and-recommendations). The fix is made in the derivation, never by adding a key. Target messages (library `skill-aproda-al-mcp/scripts/AprodaAlTarget.ps1`, loaded from the sibling skill; missing → `AL_MCP_SKILL_MISSING`):

| Message | Meaning / action |
|---|---|
| `CONFIG_MIGRATION_REQUIRED` | A leftover `deploy-run-verify.config.jsonc` / `testloop.config.jsonc` exists, or `APRODA_DEPLOY_RUN_VERIFY_CONFIG` is set. Run *Apply Toolkit* (file) or remove the variable (env). |
| `TARGET_SELECTION_<STATE>` (`ABSENT`, `INVALID`, `STALE`, `NOTOOLKIT`) | No usable selection; the message lists all `server` configurations so the user can choose. |
| `TARGET_BLOCKED: <codes>` | The selected `launch.json` configuration is not usable for a target run (`AUTH_MISSING`, `AUTH_UNSUPPORTED`, `AUTH_UNKNOWN`, `USERPASSWORD_OVER_HTTP`, `SERVER_INVALID`, `INSTANCE_MISSING`, `PORT_INVALID`, `NOT_ONPREM`, `DEPENDENCY_OPTION_INVALID`), followed by one message per issue. |

**Build-only** (`APRODA_DEPLOY_RUN_VERIFY_MODE='buildonly'`) needs only the app order and the compiler: no target, server, management module, BC version or company. Without a usable selection it continues with `TARGET: none (build-only)`; with a target selected, a failing service probe only warns.

> The 3 glue scripts are **not** project config — they ship centrally in `scripts/runner-glue/` and are loaded content-based (SRP-safe) at run time.

## Preflight / HITL

The engine calls a preflight before the first publish: it pings the service and (if reachable) checks for the Test Toolkit. On failure it **warns and offers build-only** — it does not hard-block. Per the skill's operational-safety rule, deploying to a **shared OnPrem server** requires the launch.json environment selection to be acknowledged once per spec.

> **Historical status (before E-010).** The block below describes the live verification of the former Management-DLL deploy (uninstall → unpublish → publish → sync → install). That deploy route is gone: publishing is now the Dev Endpoint chain described above. Items 1, 2 and 6 still apply.
>
> **Status:** Engine **fully live-verified** end-to-end against Straub Medical AG Base + Test (BC 28, server `apd-svw-nst05`): config resolution, preflight, server/runner-version validation, build of both apps, **deploy** (uninstall → unpublish → publish → sync → install), **runner materialization from the K: BC DVD**, and the **test run → 27/27 passed** — all via the entry point. Issues found and fixed during verification:
> 1. JSONC comment stripper destroyed `http://` URLs in `launch.json` → `(?<!:)` lookbehind.
> 2. Entry point used `Import-Module`, blocked by SRP on the target machine → SRP-safe dot-sourcing (needs `$env:APRODA_DEPLOY_RUN_VERIFY_MODULE`).
> 3. Same-version redeploy with a changed table set: `Install-NAVApp` refuses against the stale synced schema → **ForceSync → Install** fallback (drops data for changed tables — expected in a dev loop).
> 4. `Sync -Mode Add` emits a benign non-terminating error on redeploy that leaked to the `ErrorAction=Stop` caller and aborted before the run → silenced + `$Error.Clear()`.
> 5. Install failures were masked (loop ran tests against a half-deployed server) → **fail-loud**: deploy verifies `IsInstalled` and throws `DEPLOY INCOMPLETE` otherwise.
> 6. The run-bootstrap loaded the glue path-based (SRP-blocked) → **content-based** `[ScriptBlock]::Create` loading of all 3 glue files, Add-Type the client DLLs **before** the `ClientContext` scriptblock, and neutralize PsTestFunctions' internal `. $clientContextScriptPath`.
