# E-010 — Live test brief 4 (release candidate B+C: Gate A = L-4c, Gate B = phase 5 incl. L-4d)

**Status:** prepared 2026-12-11, not executed. Waits for the release candidate from `feature/e010-wave-b`
(Wave B + Wave C implemented, fork tests green, code review done — wave-c plan §9 steps 1–4).
**For:** the Copilot session in *Gustav Gerig AG Base* (with *Gustav Gerig AG Base Test*) on a developer
workstation, VS Code; for L-5.3 a second AL project.
**Scope:** one release candidate (wave-c plan §9 step 5, DEC-C14):
- **Gate A** — Wave B live cases `L-4c.1`–`L-4c.9` (without `L-4c.6`, obsolete) on the **migrated** Gustav copy.
- **Gate B** — phase 5 = live acceptance of Wave C: `L-4d.1`–`L-4d.10` and `L-5.1`–`L-5.3`.

Both gates green → release extension `0.4.0` first, then the layer tag `1.2.0_aproda.20` (one release together with E-013; `.19` was never released).
A red case → fix on the branch, new candidate, rerun the affected cases of **both** gates.

**Source of truth:** [`E-010-wave-c.plan.md`](E-010-wave-c.plan.md) (§4 value map, §4.1 derivations, §5 error
contract, §7 migration), [`E-010-wave-b.plan.md`](E-010-wave-b.plan.md) (DEC-1…DEC-6, §4 routing),
[`E-010.test-plan.md`](E-010.test-plan.md) (§2 safety rules, *Phase 4c*, *Phase 4d*, *Phase 5*). Case details for
Gate A are in [`E-010-live-test-brief-3.md`](E-010-live-test-brief-3.md) parts 1–3; this brief lists only the
deltas. Where this brief differs from the test plan, the test plan wins — report the difference.
**Report to:** `live-evidence/AlMcpE010WaveBEvidence.md` (Gate A rows, continue the existing file) and
`live-evidence/AlMcpE010WaveCEvidence.md` (Gate B, new file, English, created by the tester). Fallback location as in
brief 3. Row format: `| Case | Date | Target | Auth | AL / altool version | Route(s) | Result (counts, duration) | Deviation / note |`.

## Targets

| Target | Use | Facts (verify, do not assume) |
|---|---|---|
| Fkh `flobi-wan-kenobi-gustavgerig-dev2-deployment` | Gate A (all), Gate B L-4d.3–L-4d.6, L-4d.8, L-4d.9 | BC 28.3 (image `sandbox-28.3.52162.53362-ch`), `UserPassword` from the Fkh store, company `CRONUS CH` |
| ASINST `TOGA_FOOD_SA_28_AG_28_CH_FKO` on `apd-svw-nst05` | Gate B L-4d.7 | BC 28.0, company `CRONUS (Schweiz) AG`; a separate `launch.json` configuration selected via *Select AL Target* |
| BC 29 ASINST (optional) | L-4d.10 | only if a BC 29 instance with a compatible project exists; read-only |

**Never publish Test to `…-dev-deployment`.** Every publish/test row names the selected server/instance (T.3 of
brief 3 applies to both targets).

## Safety rules

Brief 3 *Safety rules* 1–8 apply, with these changes:

- **Rule 5 replaced:** there is no DRV config file any more. Scratch agent copies (L-4c.01 only, if repeated) are
  not committed. The only allowed DRV state edits are `aldc.local.json → drv.*` written by the helper
  `Set-AprodaAlLocalDrv` (L-4d.5) and the deliberate scratch configs of L-4d.3 (untracked, deleted afterwards).
- **Rule 7 adjusted:** the MS test-library auto-install is always on (D-57); every `AUTO-INSTALL (MS test library)`
  line is recorded.
- **Migration commit:** the staged deletions from *Apply Toolkit* (Init 6) are **not committed** in Gustav during the
  test unless Florian says so; after the test either commit them (Florian) or restore with `git restore --staged`
  and `git checkout -- <file>`.
- **ASINST:** only `TOGA_FOOD_SA_28_AG_28_CH_FKO`; no service stop/start on `apd-svw-nst05`; no `Recreate`,
  no `forceUpgrade`.

## Prerequisites (record in *Environment*)

| Item | Value |
|---|---|
| Fork | `feature/e010-wave-b` HEAD SHA; fork tests green (`DeployRunVerify`, `AlMcpTarget`, `MigrateDrvConfig`, `AprodaSyncWorkspace`, extension `npm test`) |
| Extension | `0.4.0` local VSIX from that SHA (`npm run package` in `tools/aproda-vscode-extension`, *Install from VSIX*, reload) |
| Gustav before Apply | `git status` clean except known local items; record: which `deploy-run-verify.config.jsonc` / `testloop.config.jsonc` exist and whether tracked/modified; content of `.github/aldc.local.json`; any `.vscode/tasks.json` with `Invoke-AprodaDeployRunVerify` |
| Toolkit | `aprodaAldc.source.mode = managed`, `channel = branch`, `branchName = feature/e010-wave-b` |
| Rest | as brief 3 *Prerequisites* (AL Language, `altool`, VS Code version, `chat.mcp.autostart`, harness per block, Fkh credential stored, chat permissions **Default**) |

## Order

```text
Part G  Apply Toolkit with migration (L-4d.1, L-4d.2, L-5.1)   ← must pass before anything else
Part A  Gate A: brief 3 parts 1–3 (L-4c.1–5, 7–9) on the migrated copy
Part B  Gate B engine cases: L-4d.3, L-4d.4, L-4d.9 (no target writes) → L-4d.5, L-4d.6, L-4d.7 → L-4d.8
        → L-5.2 → L-4d.10 (optional)
Part S  L-5.3 second project
```

## Part G — Apply Toolkit with migration

| Case | Steps | Expected |
|---|---|---|
| L-4d.1 | *Aproda ALDC: Apply Toolkit to Project (per Repo)*; read the confirmation dialog **before** confirming. | Dialog lists every Init 6 deletion/untrack (each found config, `Start-Pull.ps1`/`Start-Push.ps1` if tracked) and flags untracked, staged or locally modified configs as *not recoverable from git*; lists `tasks.json` hits as manual follow-ups. Screenshot (no secrets). |
| L-4d.2 | Confirm. Then `git status`, `.github/aldc.local.json`, `.gitignore` Aproda block, the `Init 6:` summary. Run *Apply Toolkit* a second time. | Configs gone from disk, tracked ones as staged deletions; `Start-Pull/Push` untracked if they were tracked (files stay); `drv.syncMode` written **only** if every config said `ForceSync` and no `drv.syncMode` existed, otherwise the summary names the unapplied preference; no `companyName`/target/path copied; `.gitignore` contains `**/deploy-run-verify.config.jsonc` and `**/testloop.config.jsonc`; template gone from `.github/skills/skill-aproda-deploy-run-verify/scripts/`. Second run: `Init 6: … already current`, no change. |
| L-5.1 | Inspect the migrated copy. | Prototype files removed, extension provider active, **no DRV config file in the repo**, `aldc.local.json` holds `target` (+ `drv` if set), `aldc.yaml` holds `aproda.site`. |

Stop if Part G fails: the engine would stop with `CONFIG_MIGRATION_REQUIRED` in every later case.

## Part A — Gate A (brief 3 parts 1–3, deltas only)

- **L-4c.6** obsolete (Dredd holds no `al-mcp` tool) — not run.
- **L-4c.3, L-4c.5, L-4c.9** (engine `buildonly`/`runonly`): run without any config; the first `runonly` may hit
  `DRV_COMPANY_MISSING` → that is L-4d.5's flow. Either run L-4d.5 first or answer the company question (`CRONUS CH`)
  and record it here.
- **L-4c.7/L-4c.8**: the full loop runs on derived values; record the derivation lines (app order, test app,
  bcVersion, runner dir) in the row. One engine call per loop, as before.
- Every expected result of brief 3 that mentions "config untouched" now reads "no config exists; `aldc.local.json`
  only changed by the helper".

## Part B — Gate B engine cases

Environment acknowledgement once per block that writes (L-4d.5–L-4d.8, L-5.2), as in brief 3 rule 2.

| Case | Target | Steps | Expected |
|---|---|---|---|
| L-4d.3 | — (no write) | (a) Create an **untracked** scratch `Test/deploy-run-verify.config.jsonc` (`{}`), run engine `buildonly`; delete it. (b) In a terminal set `$env:APRODA_DEPLOY_RUN_VERIFY_CONFIG='x'`, run `buildonly`; remove the variable. | (a) one block `CONFIG_MIGRATION_REQUIRED` with *Human: run Apply Toolkit*; (b) env variant with *Human: remove the variable*; in both nothing built or published; `.gitignore` keeps the scratch file out of `git status`. |
| L-4d.4 | Fkh dev2 | (a) Rename `.github/aldc.local.json` temporarily, `buildonly`, restore. (b) Stop dev2 (`fkh` / portal, Florian), `buildonly` with selection present; start it again. | (a) green, no server probe in the log; (b) green build plus a warning (warn-buildonly), no stop. |
| L-4d.9 | — | `APRODA_DEPLOY_RUN_VERIFY_MODE='fulll'`; then `…_TEST_ROUTE='foo'`; unset both. | `DRV_INPUT_INVALID` naming the value; nothing runs (no fall-through to `full`). |
| L-4d.5 | Fkh dev2 | Remove `drv.companyName` (helper or manual edit). Ask `al-developer` for a test run (59021). Then set a wrong company with `Set-AprodaAlLocalDrv -CompanyName 'NOPE'` and repeat. Restore `CRONUS CH`. | `DRV_COMPANY_MISSING` → agent asks **once** (offers the container's companies if listable), stores with `Set-AprodaAlLocalDrv`, reruns **once** in the same mode (missing is checked before any publish), green. Wrong name → `DRV_COMPANY_NOT_FOUND` only because the company list was read (diagnosis shows it); then rerun **once** with `runonly`. `aldc.local.json` keeps `version`/`target`/other keys. |
| L-4d.6 | Fkh dev2 | Engine `full` with `…_TEST_ROUTE` web, then altool. | Both green, same totals; log shows derived app order (Base → Test), test app = last, bcVersion `28.3.52162.53362` from the image tag, runner dir `<Test>/PowerShell/_runner/28.3`; `drv.syncMode` honoured. |
| L-4d.7 | ASINST TOGA | *Select AL Target* → TOGA configuration; ack; engine `full` web route, then altool route. Switch the selection back to dev2 afterwards. | Both green, same totals; diagnosis shows management module rule 1 (`<svc>\Management\Microsoft.Dynamics.Nav.Management.dll`) resolved inside the remote session; bcVersion live `28.0.x`; company `CRONUS (Schweiz) AG` asked/stored per L-4d.5 flow if absent. |
| L-4d.8 | Fkh dev2 | Stop dev2; engine `skipbuild`, then `runonly`; start dev2. | Each run ends with exactly one error block (`Human:`/`Agent:`/`Diagnosis:`), no hang, no fallback run on another route; record the code. |
| L-5.2 | both | Same scope as L-4d.6/L-4d.7 via level 1 single steps (`al-mcp/al_publish` + `al-mcp/al_run_tests`) vs level 2 engine. | Same verdict and totals per target. |
| L-4d.10 | BC 29 ASINST (optional) | Read-only state read through the engine (`buildonly` with that target selected does not reach it — use the engine function `Resolve-DeployRunVerifyMgmtDll` via a session only if Florian approves). | Module rule 2: both `Admin\*.psd1` resolved and importable. Otherwise "not run". |

## Part S — second project

| Case | Steps | Expected |
|---|---|---|
| L-5.3 | Another AL project with Aproda layer: *Apply Toolkit* (same channel/branch), *Select AL Target*, ask an agent for one full DRV run. | Migration message (or "already current"), no config file created, company asked once, one full run green. |

## Stop / abort criteria

Brief 3 criteria apply, plus:

- Part G fails (a config remains, a tracked file was deleted without staging, a path/target/company was copied).
- The engine falls back to `full` on an invalid input, or runs anything after `CONFIG_MIGRATION_REQUIRED`.
- An error block lacks `Human:` / `Agent:` / `Diagnosis:`, or contains a secret.
- An agent asks for the company more than once per stop, or reruns more than once.
- Any service stop/start on `apd-svw-nst05`, or a publish to an instance other than TOGA FKO / dev2.

## Hand-back checklist (to Florian)

- [ ] `AlMcpE010WaveBEvidence.md` (Gate A) and `AlMcpE010WaveCEvidence.md` (Gate B): *Environment*, one row per case,
      *Open defects* (case, observed, expected, log excerpt without secrets); close with passed / failed / not run.
- [ ] Screenshot of the L-4d.1 dialog; the `Init 6:` summary of both Apply runs.
- [ ] Gustav after the test: staged deletions committed by Florian or restored; scratch configs deleted;
      `APRODA_DEPLOY_RUN_VERIFY_*` variables unset; `drv.companyName` = `CRONUS CH`; selection back on dev2;
      dev2 running; brief 3 clean-up list done.
