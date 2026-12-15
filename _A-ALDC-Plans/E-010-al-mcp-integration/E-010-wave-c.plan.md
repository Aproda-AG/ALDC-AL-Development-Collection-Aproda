# E-010 Wave C — DRV without a config file: single source of truth, derived values, migration through *Apply Toolkit* (phase 4d)

**Status:** Prepared 2026-12-11, reviewed 2026-12-11 (independent plan review, 17 findings; adopted as §12) —
**implemented 2026-12-11** (W-1…W-15 in `feature/e010-wave-b`; code review of the combined diff: 4 findings fixed —
layout/DRV preview failures no longer hide each other, staged configs count as not recoverable, `drv.syncMode`
stored in canonical case, unconfirmed (`Start-Pull`) runs keep unrecoverable configs as manual). **Awaiting Gate A
(L-4c) and Gate B (phase 5) per [`E-010-live-test-brief-4.md`](E-010-live-test-brief-4.md).** **Gate B run 2026-12-15 on Gustav:**
green after the fixes F-1/F-2/F-3 and observations O-1…O-4 were ported into the fork (D-57 addendum 2026-12-15);
L-4d.7 accepted as an environment exception (German test user); L-5.3 and the Gate A agent-dialog run (L-4c.2…L-4c.9) still open. Decisions DEC-C1…DEC-C14 by Florian (2026-12-11, chat). **D-57 text (§8) confirmed by Florian
2026-12-11 (D-16)** — W-1 may be written. **Q-29 and Q-30 measured 2026-12-11** (§3, [`live-evidence/E010WaveCMeasurements.md`](live-evidence/E010WaveCMeasurements.md)) — no gate open.
**Delivery (DEC-C11):** Wave C is implemented **in the Wave B branch `feature/e010-wave-b`** and ships **together
with Wave B in one release** (extension 0.4.0 + one layer tag). Release gates: L-4c (Wave B live) **and** phase 5
(*Gustav Gerig AG Base* migration + live acceptance of Wave C), both on the same release candidate (§9).
**Trigger:** colleague's working copy of *Gustav Gerig AG Base* (2026-12-11): the tracked
`Test/deploy-run-verify.config.jsonc` carried another developer's user and server paths (`runnerClientSource` under
`C:\_EphemeralWorkspace\<user>\…`, `alcPath` under `C:\Users\<user>\.vscode\…`, `mgmtDllPath` of a personal ASINST
instance) and the old `Test/testloop.config.jsonc` carried that developer's target (`launchConfig`, `server`,
`serverInstance`). A project-local `Test/.vscode/tasks.json` (agent-made, `"group": "build"`) bound Ctrl+Shift+B to
the DRV engine, which since D-53 stops with `CONFIG_MIGRATION_REQUIRED`.
**References:** [`E-010-plan.md`](E-010-plan.md) (*Phases*), [`E-010-wave-b.plan.md`](E-010-wave-b.plan.md) (format,
fallback chain), [`E-010.spec.md`](E-010.spec.md) §5 (phase 4a target source), `.github/decisions.aproda.md` D-53
(point 1: DRV config loses the target keys), D-39 (schema sync mode), D-52 (dependency preflight), D-16, D-18
(dual-variant `aldc.yaml`), `.github/site-profile.aproda.md` (DVD share, server conventions).

---

## 1. Goal

Every value the DRV engine uses has **exactly one source**, owned by whoever owns the fact. **What can be looked up is
never written into a file; what cannot be looked up is written in exactly one place.** No overrides, no "optional
keys". The per-project file `deploy-run-verify.config.jsonc` (and `APRODA_DEPLOY_RUN_VERIFY_CONFIG`) disappears. A
derivation that fails stops the run with a stable code and a recommendation for the human **and** the agent; the fix
is made in the derivation, never by adding a key. Existing projects are migrated softly by *Apply Toolkit*.

DRV stays an agent tool. Developers build with the AL extension (Ctrl+Shift+B / *AL: Package*); the layer ships no
`tasks.json` and no rule about it (DEC-C9).

### Starting point (verified 2026-12-11)

| Area | Today |
|---|---|
| Config file | `<test project>/deploy-run-verify.config.jsonc`, copied from `scripts/deploy-run-verify.config.template.jsonc` by the agent; tracked in the project repo. 20 keys, most "empty = derive". |
| Engine entry | `Invoke-AprodaDeployRunVerify.ps1` requires `$env:APRODA_DEPLOY_RUN_VERIFY_CONFIG` (line 23–24) and passes `-ConfigPath`. |
| Target | Already from `.github/aldc.local.json` + `launch.json` (D-53, phase 4a). Old target keys → `CONFIG_MIGRATION_REQUIRED` (psm1 ~95–125). |
| `appsInOrder` | Required, hand-maintained; test app = last entry (psm1 220–235). Exactly one test app. |
| `mgmtDllPath` | Required for ASINST (state read after publish, dependency preflight, cleanup, server version; psm1 313, 975, 1257–1327). Always used **inside** a remote session to `server` (`New-PSSession`). Hand-entered server-side path. |
| `bcVersion` | Optional pin; else live from the server via `mgmtDllPath` (psm1 308–328), `$null` without it. Fkh: no derivation. |
| Runner client DLLs | `runnerClientSource` (explicit, wins) or DVD derivation from `bcDvdRoot` + `bcCountry` (B-1: major-only gate). |
| `alcPath` | Optional; used without existence check (psm1 ~759); else auto-detect. |
| `aldc.local.json` | `{ "version": 1, "target": { launchProject, launchConfig } }`. Readers (`localSelection.ts` ~401, `AprodaAlTarget.ps1` ~267) check only `version` and `target`; both writers (`localSelection.ts` ~446, `AprodaAlTarget.ps1` ~323) **preserve unknown top-level keys**. |
| `aldc.yaml` | D-18 dual-variant file, synced from the fork, gitignored in projects (`/.github/aldc.yaml`). PowerShell readers use line/regex scalar reads (no YAML module). |
| Gitignore block | `tools/aproda-sync/templates/gitignore-block.txt`; has `**/PowerShell/_runner/`, `**/PowerShell/_temp/`, `aldc.local.json`; **no** DRV config patterns. |
| Apply Toolkit | Extension → `Bootstrap-AprodaProject.ps1` → `Initialize-AprodaProject.ps1`; Init 5 chains `Migrate-AprodaProjectLayout.ps1` (precedent for a migration step). `.gitignore` never untracks tracked files. |

---

## 2. Decisions (Florian, 2026-12-11)

| # | Decision |
|---|---|
| DEC-C1 | **Binary rule.** A value is either derived (never in a file) or stored in exactly one file by its owner. No overrides, no optional keys, no README "you may also set …". |
| DEC-C2 | **Ownership.** Project facts → `app.json` / `launch.json` (tracked). Aproda site facts → `aldc.yaml` (`bcDvdRoot`, `bcCountry`). Developer choices → `aldc.local.json` (target, company, sync mode). Per-run choices → the existing environment variables (`…_MODE`, `…_TEST_ROUTE`, `…_DEPLOY_ROUTE`, `…_FORCE_UPGRADE`). Everything else → engine constants. |
| DEC-C3 | **No config file.** `deploy-run-verify.config.jsonc`, its template and `APRODA_DEPLOY_RUN_VERIFY_CONFIG` are removed. The engine finds the repository root itself. |
| DEC-C4 | **Errors with recommendations.** Every derivation failure: stable code, one line for the human, one allowed action for the agent (or "stop and ask"), diagnosis (what was probed). A recommendation never says "write the value into a file". DRV is blocked until the derivation is fixed; build/publish via `al-mcp` or the AL extension stay available. |
| DEC-C5 | **Lazy per mode.** A mode derives only what it needs. `buildonly` needs app order and the compiler — never a server, `mgmtDllPath`, `bcVersion` or the company. |
| DEC-C6 | **Once per run, no disk cache.** Each derivation runs at most once per engine run (in-memory); nothing is cached to disk (a cache would go stale like the file did). |
| DEC-C7 | **Not strict on multiplicity.** All apps are published in dependency order; tests run for the **last test app in dependency order** only (as today's engine, `apps[-1]`). If more than one test app exists, the run prints a **hint** (`DRV_TESTAPP_MULTIPLE`, not a stop) naming the apps whose tests were not run. Running every test app is **not** built in Wave B or C (DEC-C12). Several `.app` outputs → the one whose app ID **and** version equal `app.json`. No "ambiguous candidates" stops beyond real contradictions (dependency cycle, duplicate app ID). Florian observes live and raises issues later. |
| DEC-C8 | **Migration through *Apply Toolkit*, soft.** Old configs are removed (untracked + deleted locally); only the sync mode is carried over; `launchConfig` and `companyName` are **never** carried over (they may be another developer's). The engine stays strict (no D-53 relaxation): a leftover config file stops with `CONFIG_MIGRATION_REQUIRED`, whose text now says "run *Apply Toolkit*". |
| DEC-C9 | **No rule "DRV only for agents / no VS Code tasks".** Developers use the AL extension; nothing is added to SKILL.md about tasks. |
| DEC-C10 | **Sync mode.** `ForceSync` stays allowed for dev targets (D-39 unchanged). |
| DEC-C11 | **One branch, one release.** Wave C is built in `feature/e010-wave-b` and released together with Wave B (extension 0.4.0 first, then one layer tag). No intermediate Wave-B-only layer release. |
| DEC-C12 | **Multi-test-app execution deferred.** Neither Wave B nor Wave C runs more than one test app; Wave C only prints the `DRV_TESTAPP_MULTIPLE` hint. |
| DEC-C13 | **Unrecoverable configs are deleted anyway.** An untracked or locally modified old config is deleted by the migration like a tracked one (no `.bak`); the *Apply Toolkit* preview warns about it explicitly before the user confirms (§7). |
| DEC-C14 | **MS test-library install is a constant.** `autoInstallMsTestLibraries` = always on; D-57 supersedes the D-52 switch. |

### 2.1 Points decided while writing this plan (no separate confirmation needed; revisable)

| # | Point | Decision |
|---|---|---|
| P-1 | `aldc.local.json` schema | Stays `version: 1`; new optional top-level block `drv` (readers ignore it, writers preserve it — verified, §1). No extension release needed. |
| P-2 | Extension change | **Revised after review (finding 1):** the *Apply Toolkit* confirmation preview (`tools/aproda-vscode-extension/src/ps/bridge.ts` ~43–81, `runMigrationPreflight` / `parseMigrationPreflight`) runs only `Migrate-AprodaProjectLayout.ps1 -WhatIf` and parses `Init 5:` lines; Bootstrap `-WhatIf` skips init. The destructive Init 6 therefore needs its own preview in the extension (W-15), shipped in **0.4.0** together with Wave B. Company: the agent asks once and stores it through a PowerShell helper; `#aldcConfiguration` does not expose the `drv` block. |
| P-3 | `aldc.yaml` shape | New block `aproda.site` with `bcDvdRoot` and `bcCountry` (Aproda-wide facts, next to `aproda.layerVersion`). Read with the existing line/regex scalar style; keys are unique in the file. |
| P-4 | Company scope | One `drv.companyName` per working copy (not per target). After a target switch a wrong company surfaces as `DRV_COMPANY_NOT_FOUND` with the recommendation to ask and store again. |
| P-5 | Sync-mode key | `drv.syncMode` (`Add` \| `ForceSync`), replaces the historical `fkhSyncMode` name; absent = `Add`. |
| P-6 | Runner folder | Constant `<test app>/PowerShell/_runner/<major.minor>` of the test app that is run (DEC-C7), already covered by the gitignore block. Used by the web-client route **and** by the altool route (engine ~1969–1984). |
| P-7 | Constants | `runTimeoutMs` = 900000 (Gustav needed it), `onServiceUnavailable` = `warn-buildonly` (applies to `buildonly` only; `full`/`skipbuild`/`runonly` stop with `DRV_SERVICE_UNREACHABLE` — D-57 addendum 2026-12-15), `autoInstallMsTestLibraries` = true (DEC-C14), `testSuite` = `DEFAULT`. |
| P-8 | Compiler search | The engine keeps its **own** compiler search (psm1 ~754–781: dotnet shim, both bin layouts); `Find-AprodaAlTool` is one more candidate source, not the replacement (finding 15). |
| P-9 | Run mode validation | An unknown `APRODA_DEPLOY_RUN_VERIFY_MODE` (or `…_TEST_ROUTE`, `…_DEPLOY_ROUTE`) stops with `DRV_INPUT_INVALID` instead of falling through to a full run (today `Invoke-AprodaDeployRunVerify.ps1` ~61–65, verified). Same for an invalid `drv.syncMode`. |
| P-10 | Company retry | After `DRV_COMPANY_*` the agent reruns **`runonly`** (the publish already happened), never `full`. `DRV_COMPANY_NOT_FOUND` only on positive evidence (company list read successfully and the name is absent); a failed read is `DRV_BCVERSION_UNKNOWN`/`DRV_REMOTE_DENIED` class, not a company error. |
| P-11 | Repository scan | One shared, bounded scan helper for app discovery (W-4), leftover-config detection (W-4) and migration (W-9): skips `.git`, `.github/skills`, `.github/tools`, `.external`, `.alpackages`, `node_modules`, reparse points (junctions/symlinks) and nested git repositories; app discovery additionally drops `app.json` files that git ignores (e.g. `PowerShell/_temp/` scratch, D-57 addendum 2026-12-15); an unreadable folder is reported in the diagnosis, never treated as absent. Tested on a UNC path (Gustav lives on `I:`/share). |

---

## 3. Measurements (live, before the engine derivations)

### 3.1 Q-29 — Can `mgmtDllPath` be derived inside the existing remote session? (gate for W-5)

The engine already runs `New-PSSession -ComputerName <server>` for every ASINST state read, so the derivation adds
no new permission. Procedure on `apd-svw-nst05` with Florian's instance (read-only):

| Step | Action | Record |
|---|---|---|
| 29.1 | In the remote session: `Get-CimInstance Win32_Service -Filter "Name='MicrosoftDynamicsNavServer`$<instance>'"` → `PathName`. | path of `Microsoft.Dynamics.Nav.Server.exe`, works as developer user y/n |
| 29.2 | From the service folder, locate `Microsoft.Dynamics.Nav.Management.dll` (candidates: `<service>\Management\`, `<instance root>\Management\`, `<service>\` itself). | which candidate holds the DLL; compare with the hand-entered value (`D:\28\<instance>\Management\…`) |
| 29.3 | Repeat on a second instance of a different major (if available). | same rule holds y/n |

**Decision table:** 29.1 works and one candidate rule finds the DLL on both → W-5 implements it. 29.1 denied → stop,
discuss (fallback would be a site convention in `aldc.yaml`, e.g. `aproda.site.nstRoot`, which needs a new decision
— not pre-approved). DLL elsewhere → extend the candidate list from the evidence.

**Result 2026-12-11** ([evidence](live-evidence/E010WaveCMeasurements.md)): service query works as developer (299
instances). BC ≤ 28: `<svc>\Management\Microsoft.Dynamics.Nav.Management.dll` found for 283 of 283 instances
(incl. Florian's TOGA, same as the hand-entered value). **BC 29: module split** — 0 of 15 by that rule; the app
cmdlets live in `<svc>\Admin\Microsoft.BusinessCentral.Apps.Management.psd1`, the server cmdlets in
`<svc>\Admin\Microsoft.BusinessCentral.Management.psd1` (both load in PS 5.1). Today's engine (one `Import-Module`)
would fail on BC 29 even with a correct hand-entered path. → W-5 derives a **module list** by file presence: rule 1
`Management\…Nav.Management.dll`; else rule 2 both `Admin\…Management.psd1` + `Admin\…Apps.Management.psd1`; else
`DRV_MGMTDLL_NOT_FOUND`. All remote blocks import every module of the list.

### 3.2 Q-30 — Platform version on Fkh (gate for the Fkh part of W-6)

The runner needs the **platform** `major.minor` (e.g. `28.0`), not the application version (`28.3.x`).

| Step | Action | Record |
|---|---|---|
| 30.1 | `fkh getappinfo --name <label> --appName '*' --asJson --backendUrl <url>` on `…-dev2-deployment`. | does any field carry the platform version (e.g. `System` app, `platform`)? |
| 30.2 | If not: other `fkh` commands (`getinfo`, `status`) or the Dev Endpoint metadata. | first source that returns the platform version |

**Decision table:** a source exists → W-6 uses it. None → derive `major` from the application version (`28.3.x` →
`28`) and use the highest runner subfolder for that major (B-1 made the DLL gate major-only); record that choice.

**Result 2026-12-11** ([evidence](live-evidence/E010WaveCMeasurements.md)): `fkh getappinfo` needs a running
container (dev2 was stopped → exit 1). `fkh listcontainers --all --asJson` — already called by the engine for target
verification — returns `image` (`businesscentral:sandbox-28.3.52162.53362-ch`) also for stopped containers. Rerun
on the started container: getappinfo has no platform field; all Microsoft apps report `28.3.52162.53362` = image tag.
That is
the application version, not the platform build, but B-1 gates on the major only. → W-6 parses the version from the
already resolved container's `image`; no match → `DRV_BCVERSION_UNKNOWN` (image string in the diagnosis).

---

## 4. Value map (target design)

| Today's key | After Wave C | Source / rule | Needed by mode |
|---|---|---|---|
| `launchConfig`, `server`, `serverInstance`, `tenant`, `scheme`, `authentication` | — | `aldc.local.json` → `launch.json` (D-53, unchanged) | full, skipbuild, runonly |
| `appsInOrder` | derived | all folders with `app.json` under the repository root (excluding `.github/`, `.external/`, `.alpackages/`, `node_modules/`), topologically sorted by `dependencies[].id`; test apps after the apps they depend on | all |
| *(test app)* | derived | apps with at least one codeunit whose object header declares `Subtype = Test` (scan of the app's own source folder via P-11, one object per file as today; files with several objects keep the existing `MULTI_OBJECT_FILE` handling); the **last** one in dependency order is run (DEC-C7) | full, skipbuild, runonly |
| `testCodeunitRange` | derived | the `Subtype = Test` codeunits of the test app that is run (source scan, as today's altool route) | full, skipbuild, runonly |
| `testSuite` | constant | `DEFAULT` | runonly/full (web-client route) |
| `runnerDir` | constant | P-6 | web-client and altool test routes |
| `bcVersion` | derived | ASINST: live via the management module(s) (existing `Get-DeployRunVerifyServerVersion`); Fkh: `image` tag from `fkh listcontainers` (Q-30) | web-client route, runner provisioning |
| `bcDvdRoot`, `bcCountry` | `aldc.yaml` | `aproda.site.bcDvdRoot`, `aproda.site.bcCountry` | runner provisioning, MS test-library install |
| `runnerClientSource`, `runnerClientFromServer` | removed | DVD only | — |
| `alcPath` | derived | engine's own compiler search (P-8), `Find-AprodaAlTool` as an additional candidate; existence checked | buildonly/full (legacy compiler route) |
| `mgmtDllPath` | derived | Q-29 module-list rule (BC ≤ 28 one DLL, BC 29+ two `Admin\*.psd1`), inside the remote session | ASINST: full, skipbuild, runonly |
| `companyName` | `aldc.local.json` → `drv.companyName` | asked once by the agent, stored with the helper (W-3) | full, skipbuild, runonly |
| `fkhSyncMode` | `aldc.local.json` → `drv.syncMode` | absent = `Add` | full, skipbuild |
| `autoInstallMsTestLibraries`, `runTimeoutMs`, `onServiceUnavailable` | constants | P-7 | — |

`aldc.local.json` after Wave C (example):

```json
{
  "version": 1,
  "target": { "launchProject": "Base", "launchConfig": "dev2" },
  "drv": { "companyName": "CRONUS CH", "syncMode": "Add" }
}
```

### 4.1 Derivations per mode × route (DEC-C5, finding 12)

Each derivation runs only if the cell is **y**; the implementation follows this table and W-13 asserts it.

| Derivation | buildonly (no target) | buildonly (target selected) | skipbuild / full, web route | skipbuild / full, altool route | runonly, web route | runonly, altool route |
|---|---|---|---|---|---|---|
| app order, compiler | y | y | y (full) / app order only (skipbuild) | same | n | n |
| target (`aldc.local.json` + `launch.json`) | n | y (only for the `onServiceUnavailable` probe; probe failure → warn, never stop) | y | y | y | y |
| remote session, `mgmtDllPath` (ASINST) | n | n | y | y (publish/state read) | y | only if the altool route needs a state read (decided in W-5 from the code) |
| `bcVersion` | n | n | y | y (runner dir) | y | y (runner dir) |
| test app, codeunits | n | n | y | y | y | y |
| company | n | n | y | y | y | y |
| `aproda.site.*` | n | n | only if the runner/test libraries must be provisioned | same | same | same |

---

## 5. Error contract (DEC-C4)

Every stop prints one block, machine-readable by its first line:

```text
DRV_<CODE>: <one-line summary>
  Human:     <what to do, one line>
  Agent:     <the one allowed action, or "stop and ask the user">
  Diagnosis: <what was probed, with values; no secrets>
```

| Code | Raised when | Human | Agent |
|---|---|---|---|
| `CONFIG_MIGRATION_REQUIRED` (kept) | a `deploy-run-verify.config.jsonc` / `testloop.config.jsonc` exists in the repo (P-11 scan) | Run *Aproda ALDC: Apply Toolkit to Project*. | stop and ask the user to run *Apply Toolkit*; do not edit or delete the file yourself |
| `CONFIG_MIGRATION_REQUIRED` (env) | `APRODA_DEPLOY_RUN_VERIFY_CONFIG` is set | Remove the variable from the terminal / task, then rerun. | stop and ask |
| `DRV_APPS_NONE` | no `app.json` found | Open the AL project root. | stop and ask |
| `DRV_APPS_CYCLE` / `DRV_APPS_DUPLICATE_ID` | dependency cycle / two apps with one ID | Fix `app.json`. | stop and ask |
| `DRV_TESTAPP_NONE` | test mode, no `Subtype = Test` codeunit | Add a test app or run `buildonly`. | report; `buildonly` only if the user asked for a build |
| `DRV_ALC_NOT_FOUND` | legacy compiler route needed, no `alc.exe` | Install/update the AL extension. | report; use `al-mcp/al_build` if available |
| `DRV_MGMTDLL_NOT_FOUND` | Q-29 rule finds no DLL | Check the instance on the server (running? installed?). | stop and ask; quote the diagnosis |
| `DRV_REMOTE_DENIED` | `New-PSSession` to the server fails | Check WinRM access to `<server>`. | stop and ask |
| `DRV_BCVERSION_UNKNOWN` | no platform version from the target | Check that the instance/container is running. | stop and ask |
| `DRV_SITE_MISSING` | `aproda.site.*` absent in `aldc.yaml` | Run *Apply Toolkit* (updates `aldc.yaml`). | stop and ask |
| `DRV_COMPANY_MISSING` | test mode, no `drv.companyName` | Answer the agent's company question. | ask the user for the company (offer the target's companies if listable), store with `Set-AprodaAlLocalDrv -CompanyName`, rerun once with `runonly` (P-10) |
| `DRV_COMPANY_NOT_FOUND` | the target's company list was read and has no company of that name (P-10) | Choose the company again. | same as `DRV_COMPANY_MISSING` |
| `DRV_TESTAPP_MULTIPLE` (hint, no stop) | more than one test app | Only the last test app was tested; run the others with the AL extension if needed. | report the untested apps in the summary; do not claim they passed |
| `DRV_INPUT_INVALID` | unknown `…_MODE` / `…_TEST_ROUTE` / `…_DEPLOY_ROUTE`, invalid `drv.syncMode`, unreadable/invalid `app.json` | Fix the named value. | stop and ask; never fall back to a full run |
| `REPO_ROOT_NOT_FOUND` (existing, `AprodaAlTarget.ps1` ~227–236) | no repository root from the cwd | Open the project folder in VS Code. | stop and ask |
| `TARGET_SELECTION_*` (existing) | unchanged (D-53) | *Select AL Target*. | unchanged |

**Recovery loops (finding 13).** Apply Toolkit cannot unset an environment variable in an already running caller:
for a set `APRODA_DEPLOY_RUN_VERIFY_CONFIG` the recommendation is "remove the variable from the terminal/task, then
rerun", not *Apply Toolkit*.

---

## 6. Work packages

Columns: **Gate** = measurement/confirmation first; **D-16** = Aproda-layer guardrail confirmation; **Upstream** =
upstream ALDC file (D-7 register row).

| # | Path | Change | Gate | D-16 | Upstream |
|---|---|---|---|---|---|
| W-1 | `.github/decisions.aproda.md` | New **D-57** (§8): DRV without a config file; extends D-53 point 1; **supersedes D-8** (template copy, ~81–85) and the **D-52 auto-install switch**; D-39 key moves to `aldc.local.json`; cross-references in D-39/D-52/D-53 updated ("see D-57"). Changelog/version row. Written **first** (step 0), before any other guarded edit. | Florian confirms the D-57 text | y | n |
| W-2 | `aldc.yaml` | Block `aproda.site` (`bcDvdRoot: "K:\\59 Environments\\_ms"`, `bcCountry: "CH"`), comment: Aproda-wide, not per project. Dual-variant sync unchanged (only `toolkitRoot` is rewritten). | — | y | n (D-18 dual-variant) |
| W-3 | `skills/skill-aproda-al-mcp/scripts/AprodaAlTarget.ps1` | `Get-AprodaAlLocalDrv` (returns `companyName`, `syncMode` with defaults) and `Set-AprodaAlLocalDrv [-CompanyName] [-SyncMode]` (atomic write, preserves `version`/`target`/unknown keys, same writer as `Save-AprodaAlLocalSelectionFile`; refuses `noToolkit`; creates no file without a target → `TARGET_SELECTION_ABSENT`). | — | y | n |
| W-4 | `skills/skill-aproda-deploy-run-verify/scripts/AprodaDeployRunVerify.psm1` — config | Replace `Resolve-DeployRunVerifyConfig` file load with `Resolve-DeployRunVerifyContext -RepositoryRoot`: app discovery + topological sort (DEC-C7), test-app detection, constants (P-7), `aldc.yaml` site read, `aldc.local.json` `drv` read; leftover config file / env var → `CONFIG_MIGRATION_REQUIRED` (new text, §5). Shared bounded scan (P-11). Error helper for §5 blocks. Lazy derivation per §4.1, memoized per run (DEC-C6). Input validation (P-9). Remove `runnerClientSource`/`runnerClientFromServer` paths. | — | y | n |
| W-5 | same psm1 — ASINST | `Resolve-DeployRunVerifyMgmtDll` inside the existing remote session (Q-29 rule); one session per run reused by state read, preflight, cleanup and server version where the code allows; `DRV_MGMTDLL_NOT_FOUND`, `DRV_REMOTE_DENIED`. | **Q-29** | y | n |
| W-6 | same psm1 — versions and compiler | `bcVersion`: ASINST via W-5; Fkh via Q-30 result. Compiler per P-8 (`DRV_ALC_NOT_FOUND`). Test app = last in dependency order; `DRV_TESTAPP_MULTIPLE` hint (DEC-C7/C12); `.app` selected by app ID + version. | **Q-30** (Fkh part) | y | n |
| W-7 | `skills/skill-aproda-deploy-run-verify/scripts/Invoke-AprodaDeployRunVerify.ps1` | No `APRODA_DEPLOY_RUN_VERIFY_CONFIG`; repository root from `Get-AprodaAlRepositoryRoot` (cwd); env var set → `CONFIG_MIGRATION_REQUIRED` (env); unknown mode/route → `DRV_INPUT_INVALID` (P-9). Usage block updated. | — | y | n |
| W-8 | `skills/skill-aproda-deploy-run-verify/scripts/deploy-run-verify.config.template.jsonc` | **Delete** in the fork **and** add it to the stale list of `Sync-AprodaLayer.ps1` (~298–316, ~460–478) so consumer copies under `.github/skills/…` are removed on the next *Apply Toolkit* (finding 9). | — | y | n |
| W-9 | `tools/aproda-sync/Migrate-AprodaDrvConfig.ps1` (new) + `Initialize-AprodaProject.ps1` (Init 6) + `aproda-sync.json` | Migration (§7). `-WhatIf`, idempotent, summary like `Migrate-AprodaProjectLayout.ps1`; chained as **Init 6** after Init 5. Register the new script in the sync allowlist. | — | y | n |
| W-10 | `tools/aproda-sync/templates/gitignore-block.txt` | Add `**/deploy-run-verify.config.jsonc` and `**/testloop.config.jsonc` (stale copies never get tracked again). | — | y | n |
| W-11 | Docs — sweep by **retired keys and names** (`deploy-run-verify.config`, `testloop.config`, `APRODA_DEPLOY_RUN_VERIFY_CONFIG`, `appsInOrder`, `mgmtDllPath`, `runnerClientSource`, `alcPath`, `companyName`, `fkhSyncMode`, `bcVersion`, `autoInstallMsTestLibraries`), not only filenames. Known hits (review 2026-12-11): `skills/skill-aproda-deploy-run-verify/SKILL.md` (~46, 66, 72), `scripts/README.md`, `references/build-deploy.md`, `references/runner.md` (~58–59), `references/redeploy-recovery.md` (~12), `references/triage-patterns.md` (~53, 74), `references/dependency-resolution.md` (~15), `.github/readme.aproda.md` (~265), `.github/onboarding.aproda.md`, `.github/site-profile.aproda.md`, `.github/CHANGELOG.aproda.md` | Value map §4, error contract §5, "no config file", company question flow, migration note. **No** "DRV only for agents" rule (DEC-C9). | — | y | n |
| W-12 | Agents / prompts | Re-check that no agent or prompt sets `APRODA_DEPLOY_RUN_VERIFY_CONFIG` or copies the template (grep 2026-12-11: none in `agents/`, `prompts/`); add the `DRV_COMPANY_*` handling only where the DRV loop is described (SKILL.md, not agent texts). **Wave B routing fix (finding 6):** route-1 availability in SKILL.md (~46, 66, 72) and Wave B §4–5 changes from "config exists" to "engine script present + repository root + target selection resolvable" (done in Wave B plan 2026-12-11; SKILL.md in this step); the level-2 fallback for an ad-hoc publish stays engine `skipbuild`, but the agent states that it also runs tests (Wave B §4 note ²). | — | n | y (only if text changes) |
| W-13 | `tests/powershell/DeployRunVerify.Tests.ps1`, new `tests/powershell/MigrateDrvConfig.Tests.ps1`, `tests/powershell/AlMcpTarget.Tests.ps1`, extension unit tests for W-15 | Derivations (app order, cycle, duplicate ID, `DRV_TESTAPP_MULTIPLE` hint, `.app` by ID + version), §4.1 laziness (no server probe in `buildonly` without target; probe failure with target only warns), input validation (P-9), error blocks, leftover-config stop, `drv` read/write preserving keys, scan exclusions (P-11), migration cases (§7). Run content-based (`$env:APRODA_TEST_REPOSITORY_ROOT`). | — | n | n |
| W-14 | `E-010-plan.md`, `E-010.spec.md` (incl. ~565–573), `E-010.test-plan.md` (incl. L-4c ~309–320), `E-010.rollout.md` (incl. ~119–121) | Phase 4d row (same release as 4c); spec section for the context resolver; `S-4d.*` / `L-4d.*` (L-4d folded into phase 5); L-4c cases that expect a surviving config are rewritten for the migrated candidate; rollout: combined B+C release, migration note, rollback. | — | n | n |
| W-15 | `tools/aproda-vscode-extension/src/ps/bridge.ts` (+ `Initialize-AprodaProject.ps1` / `Migrate-AprodaDrvConfig.ps1` output) | *Apply Toolkit* preview also runs `Migrate-AprodaDrvConfig.ps1 -WhatIf` and parses `Init 6:` lines; the confirmation dialog lists every file to be deleted/untracked and flags **untracked or modified** configs as "not recoverable from git" (DEC-C13). Shipped in extension **0.4.0**. | — | y | n |

---

## 7. Migration (*Apply Toolkit*, Init 6 — `Migrate-AprodaDrvConfig.ps1`)

Runs after Init 5 in every *Apply Toolkit*. Idempotent; `-WhatIf` supported (feeds the extension preview, W-15);
prints a summary (migrated / already current / manual), each line prefixed `Init 6:`.

1. **Find** `**/deploy-run-verify.config.jsonc` and `**/testloop.config.jsonc` with the shared bounded scan (P-11).
   Classify each file with `git status --porcelain`: *tracked-clean*, *tracked-modified*, *staged*, *untracked*.
   An unreadable folder → reported as "manual", nothing deleted there.
2. **Carry over only the sync mode, deterministically:**
   - Take `ForceSync` only if **every** found file that sets `fkhSyncMode` says `ForceSync`, the files parse
     (JSONC), `aldc.local.json` exists with a valid target, and `drv.syncMode` is **not** already set.
   - Otherwise (conflict, parse error, existing `drv.syncMode`, no target) → nothing written, the summary says which
     preference was **not applied** and why.
   - Never create `aldc.local.json` here; never copy `launchConfig`, `server*`, `tenant`, `companyName` or any path.
3. **Untrack + delete** each found file, in this order: `git rm --cached` if tracked → **check the exit code**; only
   on success delete the file locally. On failure: leave the file, report "manual". Untracked / staged / modified
   files are deleted too (DEC-C13) — but only when the caller confirmed them: the W-15 preview names them as "not
   recoverable from git", and the extension sets `APRODA_DRV_DELETE_UNRECOVERABLE=1` for preview and confirmed run.
   Without it (`Start-Pull.ps1`, manual run) they are kept and reported "manual" (code-review finding, 2026-12-11).
4. **Untrack the fixed list** if tracked (safety net): `.github/tools/aproda-sync/Start-Pull.ps1`,
   `.github/tools/aproda-sync/Start-Push.ps1`. Files stay on disk. Same exit-code check.
5. **Report only** (never edit): any `**/.vscode/tasks.json` whose text contains `Invoke-AprodaDeployRunVerify` or
   `deploy-run-verify.config` / `testloop.config` → "remove or adapt this task manually".
6. **Summary** names the staged deletions, deleted untracked files, unapplied preferences and the follow-ups:
   *Select AL Target* if no selection; the agent will ask for the company on the first test run.

**Ordering note (finding 9):** Bootstrap syncs the layer before Init runs; a failed Init 6 leaves the new engine
with an old config → the engine stops with `CONFIG_MIGRATION_REQUIRED` (safe, no mixed run). Rerunning *Apply
Toolkit* completes it (idempotent).

**Team note (rollout):** two developers migrating before either commits → the second pull may stop on the staged
deletion; `git restore --staged <file>` and pull again. A pulled deletion removes the file from the other working
trees — intended.

---

## 8. D-57 — text to be confirmed (D-16), written in W-1

> ### D-57 — DRV has no config file: every value is derived or stored once by its owner (E-010 Wave C; extends D-53 point 1)
>
> **Decision.** The DRV engine reads no per-project config file. Project facts come from `app.json` / `launch.json`,
> Aproda site facts from `aldc.yaml → aproda.site`, developer choices from `aldc.local.json` (`target`, `drv`),
> per-run choices from the `APRODA_DEPLOY_RUN_VERIFY_*` environment variables; everything else is derived at run time
> (lazily per mode, at most once per run, never cached to disk) or is an engine constant. There are no override keys.
> A failed derivation stops with a stable code and a recommendation for the human and the agent; the derivation is
> fixed, no key is added. Existing configs are removed by *Apply Toolkit* (Init 6); only the sync mode is carried
> over, target and company never (they may belong to another developer). A leftover config still stops with
> `CONFIG_MIGRATION_REQUIRED`. D-39's `fkhSyncMode` becomes `aldc.local.json → drv.syncMode`.
>
> **Supersedes.** D-8 (the agent copies the config template into the test project) — there is no template. The
> D-52 switch `autoInstallMsTestLibraries` — the install is always on. D-39, D-52 and D-53 get a "see D-57" note.
>
> **Why.** A tracked config carried user- and server-specific paths of one developer into every working copy
> (*Gustav Gerig AG Base*, 2026-12-11) and duplicated values that `app.json`, `launch.json` and the server already
> know. One source per value removes both failure classes.
>
> **Relaxes.** Only the D-52 opt-out (a developer can no longer switch the MS test-library install off). D-53 point 1
> is completed, not loosened; the engine stays strict.

---

## 9. Implementation order and gates

```text
Step 0  Florian confirms the D-57 text (§8, D-16) → W-1 written FIRST (before any guarded edit).
        Live: Q-29 (ASINST, apd-svw-nst05) and Q-30 (Fkh, …-dev2-deployment) → evidence in live-evidence/,
        decision tables §3 applied.

Step 1  independent of the measurements: W-2, W-3, W-4 (without ASINST/Fkh version parts), W-7, W-8, W-10,
        W-13 (synthetic) → DeployRunVerify / AlMcpTarget tests green

Step 2  after Q-29 / Q-30: W-5, W-6 → tests green

Step 3  W-9 migration + W-15 preview + MigrateDrvConfig tests (scratch git repo: tracked-clean, tracked-modified,
        staged, untracked, conflicting sync modes, unreadable folder, junction)

Step 4  W-11, W-12, W-14, Wave B route-1 predicate (Wave B plan §4–5); catalog check (D-46);
        D-7 register reconciled for the combined B+C diff; Test-InPlaceEditsRegister.ps1; code review

Step 5  One release candidate (B+C) from feature/e010-wave-b:
          extension 0.4.0 VSIX + layer candidate applied to a Gustav working copy
          Gate A  L-4c (Wave B live) on the migrated candidate (engine-dependent cases after migration)
          Gate B  phase 5 = live acceptance of Wave C: Apply Toolkit on Gustav (preview + migration observed),
                  DRV on ASINST and Fkh via engine and altool routes, derivations checked, error blocks provoked
                  (stopped instance, missing company, invalid mode), buildonly without server access,
                  second-project smoke
        Both gates green → release extension 0.4.0 first, then the layer tag 1.2.0_aproda.20 (together with E-013; .19 never released).
        A red gate → fix on the branch, new candidate, both gates' affected cases rerun.
```

---

## 10. Risks

| # | Risk | Mitigation |
|---|---|---|
| R-1 | Q-29 negative (no service query in the remote session, or DLL location varies). | Gate before W-5; fallback needs a new decision (site convention), not pre-approved. |
| R-2 | Fkh exposes no platform version. | Q-30 decision table: major from the app version + highest runner subfolder of that major (B-1). |
| R-3 | App discovery picks up foreign folders (`.alpackages`, symbol caches, sample apps). | Exclusion list in W-4; observed live in phase 5 (DEC-C7: not strict, adjust on evidence). |
| R-4 | Migration deletes a config someone still needs, or one that is not in git. | Tracked files: staged deletion, reversible with `git restore --staged` + `git checkout -- <path>`. Untracked/modified: not recoverable — accepted (DEC-C13), the W-15 preview names them before confirmation. Delete only after a successful `git rm --cached`. |
| R-5 | Wrong company after a target switch. | `DRV_COMPANY_NOT_FOUND` → agent asks again (P-4). |
| R-6 | Agents in projects still on the old layer read new docs. | Docs and engine ship in the same layer release; no mixed state inside one project. |
| R-7 | More remote sessions per run (performance). | DEC-C6 memoization; reuse one session per run where possible (W-5). |

---

## 11. Release / rollout note

- **Combined with Wave B** (DEC-C11): extension 0.4.0 (Wave B + W-15 preview) first, then one layer tag.
- Release notes: "DRV no longer uses `deploy-run-verify.config.jsonc`. Run *Apply Toolkit* (the preview lists what
  is removed); commit the staged deletion; select your target (*Select AL Target*) if you have none; the agent asks
  for the company once."
- **Rollback:** *Apply Toolkit* with the **pinned previous layer tag** (the `.18` release, written into the rollout
  doc) and the previous extension VSIX; the old engine needs a config again — restore a tracked one from git history
  (`git checkout <commit>~1 -- <path>`) and fix user paths by hand; an untracked one is recreated from the old
  template of that tag.
- Fork, done 2026-12-11 (outside this wave): `tools/aproda-sync/Start-Pull.ps1` / `Start-Push.ps1` untracked and
  added to the fork `.gitignore`.

---

## 12. Plan review 2026-12-11 (independent reviewer, 17 findings) — disposition

| # | Sev. | Finding (short) | Disposition |
|---|---|---|---|
| 1 | Critical | Apply preview shows only Init 5; Init 6 would delete without preview (verified: `bridge.ts` ~43–81) | adopted → P-2 revised, W-15 |
| 2 | Critical | Untracked/modified configs not recoverable from git; delete before checking `git rm` result | adopted partly → §7 classification + exit-code check; deletion kept (DEC-C13), preview warns |
| 3 | Critical | Release ladder inconsistent with B+C in one branch | adopted → DEC-C11, §9 step 5, `E-010-plan.md` row 4d |
| 4 | Major | L-4c brief expects the config untouched; conflicts with migration in the same Gustav copy | adopted → engine-dependent L-4c cases on the migrated candidate (§9 gate A, W-14) |
| 5 | Major | D-57 must be approved first and supersede D-8 / D-52 switch; update cross-references; D-7 register | adopted → W-1, §8, §9 steps 0 and 4 |
| 6 | Major | Wave B route 1 predicate "config exists" becomes always false; ad-hoc publish mapped to `skipbuild` also runs tests | adopted → Wave B plan §4–5 (W-12, step 4) |
| 7 | Major | Sync-mode carry-over non-deterministic | adopted → §7 step 2 |
| 8 | Major | Detection and migration need one bounded scan | adopted → P-11 |
| 9 | Major | Deleted template survives in consumers; bootstrap order; rollback pin | adopted → W-8 stale list, §7 ordering note, §11 rollback |
| 10 | Major | Multi-test-app execution incomplete (altool `apps[-1]`, web runner one extension ID) | **not built** (DEC-C12) → last test app + `DRV_TESTAPP_MULTIPLE` hint |
| 11 | Major | Test-app discovery underspecified | adopted → §4 row (own source folder, object header, existing `MULTI_OBJECT_FILE`), `.app` by ID + version; no new strict stops (DEC-C7) |
| 12 | Major | Laziness must be per mode **and** route | adopted → §4.1 |
| 13 | Major | Recovery loops (env var, company retry republishes, false `NOT_FOUND`) | adopted → P-10, §5 env row |
| 14 | Major | Error contract misses `REPO_ROOT_NOT_FOUND`, invalid `app.json`, sync mode; unknown MODE → full run (verified) | adopted → P-9, §5 |
| 15 | Major | Keep the engine's own compiler search | adopted → P-8 |
| 16 | Major | Doc sweep incomplete; search by retired keys | adopted → W-11 |
| 17 | Minor | Wave B status header stale; L-4c.6 obsolete | adopted → Wave B plan header, W-14 |
