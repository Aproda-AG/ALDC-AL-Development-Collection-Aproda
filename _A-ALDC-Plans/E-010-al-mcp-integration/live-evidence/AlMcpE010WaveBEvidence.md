# E-010 Wave B — Live evidence (Brief 3, Part 0)

> Not committed. English. Rebuilt on 2026-12-10 from the run log after the original file disappeared (see DV-4). Durations are "not reported" unless stated.

## Deviations from the brief (reported)

- **DV-1:** the files live in `.github/documentation/ALDC/`, not `…/wave-b/`.
- **DV-2:** no `live-evidence/` folder and no `AlMcpE010Evidence.md` in this workspace; the brief's fallback path is used. Row format from the hand-back checklist.
- **DV-3:** `Test/.vscode/launch.json` has no config named `…-dev2-deployment` (its dev2 entry is `GUSTAV_GERIG_AG_DEV2_FKH`, same host; its first entry is `…-dev-deployment`). The selection is repo-wide and the bundle comes from Base. Every Test row must show dev2. See also F-2.
- **DV-4:** between 2026-12-09 and 2026-12-10 the repo moved to branch `develop_TogaUpgrade`, `GustavGerigAG.code-workspace` changed (4 lines removed), and this folder plus both scratch agents vanished. Not caused by this run. Scratch agents were recreated; this file was rebuilt.

## Environment

| Item | Value |
|---|---|
| Target | Fkh container `flobi-wan-kenobi-gustavgerig-dev2` (deployment `…-dev2-deployment`), host `https://flobi-wan-kenobi-gustavgerig-dev2.switzerlandnorth.cloudapp.azure.com`, instance `BC`, port 7049, `UserPassword`, tenant `default`, OnPrem |
| Image / state | `businesscentral:sandbox-28.3.52162.53362-ch`, Running, autoStop 2026-12-09 19:54 (re-check before writes) |
| Company | `CRONUS CH` (per Florian) |
| Not a target | `…-gustavgerig-dev` (Stopped) |
| Selection | `.github/aldc.local.json` = `{version:1, target:{launchProject:"Base", launchConfig:"flobi-wan-kenobi-gustavgerig-dev2-deployment"}}`; bundle read from `Base/.vscode/launch.json` |
| Aproda ALDC extension | 0.3.2 (0.3.1 folder also on disk); layer `1.2.0_aproda.18`; applied ref `b1b2a73239e712db054631dab4fcd93d376cf66d` |
| AL Language / altool | `18.1.2842859` (release) / `18.1.43.24897+799e32e9b48e151929e79fa662a5ddd4a2d4ebce` |
| VS Code | 1.149.0 (`fd90a6deb0…`, x64) |
| Settings | `chat.mcp.autostart`, `aprodaAldc.alMcp.start` not set (default `auto`); `aprodaAldc.source.mode=localFork`, `channel=release`, `branchName=feature/e006-bcquality`; chat permissions Default |
| Gustav repo (start) | HEAD `e97956ffa8273978d2835c3bc7555e0e4a45d4e1`, branch `feature/#29731_Bruno_API_Collection`; now `develop_TogaUpgrade` (DV-4) |
| Baseline git status | ` M Base/.vscode/launch.json` (pre-existing, one `"tenant": "default",` line removed in `GUSTAV_GERIG_AG_MIG_25_CH`; not touched). `.github/documentation/ALDC/` untracked. New since DV-4: ` M GustavGerigAG.code-workspace` (not ours) |
| al-mcp server | `al-mcp (version 445ed46830df)`, "AL MCP Server 1.0.0", STDIO, MCP client Visual Studio Code 1.149.0 |

## Target (T.1–T.3)

- **T.1** selection as above; only `…-dev2-deployment`. OK.
- **T.2** `aldcConfiguration`: `configured`, no issues, target Base / dev2. Container check via `fkh listcontainers`: dev2 Running 1/1. OK.
- **T.3** standing rule: every publish/test row must name dev2; anything pointing to `…-dev-deployment` means stop.

## Q-26 (L-4c.01)

Scratch agents (not committed, delete at 01.7): `.github/agents/_e010-q26a.agent.md` (`E010 Q26a`, original tools + `al-mcp/al_compile`, `al_build`, `al_publish`, `al_run_tests`, `aprodaag.aproda-aldc/startAlMcp`, `aprodaag.aproda-aldc/aldcConfiguration`) and `_e010-q26b.agent.md` (`E010 Q26b`, original tools + `al-mcp/*` + the same two aproda entries).

### 01.3 — variant (a), Copilot harness
- All six entries resolve. `al-mcp-al_compile` / `al_build` / `al_publish` loaded via search, `al_run_tests` and `startAlMcp` deferred but found, `aldcConfiguration` invocable. Displayed names `al-mcp-<tool>`.
- `al_compile` ran: `succeeded: true`, no diagnostics, no dialog. `projectPath` was passed but is not in the schema (F-1).

### 01.3 — variant (b), Copilot harness
- All 16 `al-mcp` tools reachable via `al-mcp/*` (wider than (a): also `al_auth_*`, `al_addproject`, translation tools); `aldcConfiguration`, `startAlMcp` present. All MCP tools listed as deferred.
- `aldcConfiguration`: `configured`, dev2 bundle, no issues.
- `al_compile` without `projectPath`: `succeeded: true`, **no dialog**, nothing published, no file changed. Output 34,792 chars, truncated by the harness to a temp file. Analysis: 99 diagnostics (50 Warning, 49 Hidden, 0 Error), 68 locations under `Base\`, 31 under `Test\`.

### 01.4 — Local harness
- **(a)** only `al_build`, `al_compile`, `al_publish`, `al_run_tests` of `al-mcp` present as deferred; local names `aprodaAldc_readConfiguration` (= `aldcConfiguration`), `aprodaAldc_startAlMcp`. `aldcConfiguration` `configured`. `al_compile` with `onlyErrors: true`: `succeeded: true`, no diagnostics. Configure Tools state / duration / dialogs: not reported.
- **(b)** `mcp_al_mcp_server_*` deferred, `aprodaAldc_*` present. `aldcConfiguration` `configured`. `al_compile` `onlyErrors: true`: `succeeded: true`, no dialog. Tool count / duration: not reported.
- Result: all six entries resolve in Local and in Copilot; `al-mcp/*` resolves in both.

### 01.5 — manual start (`aprodaAldc.alMcp.start = manual`, reload, Copilot, `E010 Q26a`)
- **Baseline (no start):** `al-mcp/al_compile` no, `al_run_tests` no, `al_build`/`al_publish` only the unprefixed VS Code variants (no `projectPath`). `startAlMcp` not called. "MCP: List Servers" status not reported.
- **5a** command *Aproda ALDC: Start AL MCP Server* with the session open: all four `al-mcp` tools visible mid-session without a new session; `al_compile` `onlyErrors` `succeeded: true`. Start message/dialog/duration not reported.
- **5b** Stop in *MCP: List Servers*, same session: `al_compile` still listed (stale tool list; a call between Stop and Start was not measured); `startAlMcp {action: start}` returned `started`, **no dialog**; `al_compile` `onlyErrors` `succeeded: true`. Repeated once with identical result.
- `startAlMcp` schema: `action` enum `start` | `restart`, "starts or restarts only the AL MCP server".
- Reset: `aprodaAldc.alMcp.start` removed again from user settings (verified), i.e. `auto`.

### 01.6 — server output (*MCP: List Servers → al-mcp → Show Output*; there is no output channel named "MCP: al-mcp")
- `Aproda ALDC` channel: `workbench.mcp.startServer issued for 'aprodaag.aproda-aldc/al-mcp'` six times 2026-12-10 09:32Z–14:42Z; `Starting al-mcp (version 445ed46830df)` 09:34:13Z.
- Server output (10:34 local): `[al-mcp-starter] WARN FIRST_CONFIG_DIFFERS Test`; `AL MCP Server starting in STDIO mode...`; `Loading 2 project(s)...`; loaded `…\Base` and `…\Test`; `AL MCP Server ready`; `initialize` 23.1 ms, `tools/list` 10.6 ms; VS Code: **`Discovered 16 tools`**. Start to discovery about 2.0 s (10:34:13.687 → 10:34:15.681). The "Available MCP Tools:" list in the server log is empty (cosmetic).
- Tool list (16): `al_addproject`, `al_auth_login`, `al_auth_logout`, `al_build`, `al_compile`, `al_downloadsymbols`, `al_getdiagnostics`, `al_getnextobjectid`, `al_getpackagedependencies`, `al_inspectpage`, `al_publish`, `al_run_tests`, `al_searchtranslations`, `al_symbolrelations`, `al_symbolsearch`, `al_writetranslation`.

### Tool schemas (from the running server's metadata)
- `al_run_tests`: required `codeunitId` (integer); optional `testMethods` (string[]), `company`, `projectPath` (reads launch.json only), `serverUrl`, `serverInstance`, `port`, `authentication`, `environmentType`, `environmentName`, `tenant`, `useInteractiveLogin`, `noCache`. No array or range for codeunits.
- `al_publish`: `appPath`, `projectPath`, `skipBuild`, `buildDependencies`, `schemaUpdateMode` (`Synchronize` | `ForceSync` | `Recreate`), `forceUpgrade`, connection fields, `useInteractiveLogin`, `noCache`.
- `al_build`: `projectPath`, `scope`, `outputPath`, `onlyErrors`, `maxDiagnostics`, `enableCodeAnalysis`, `codeAnalyzers`.
- `al_compile`: only `options{onlyErrors, maxDiagnosticsPerCompilation, enableCodeAnalysis, codeAnalyzers}`; **no `projectPath`**.
- `al_getdiagnostics`: has `projectPath`.

### Findings
- **F-1 (open, no decision-table row):** `al_compile` has no `projectPath`, but plan, brief and X-50…X-54/X-68 assume `al_compile {projectPath}`. Confirmed cause: the server loads **both** projects (Base, Test) and `al_compile` compiles the whole workspace (99 diagnostics, 68 Base / 31 Test). Use `options.onlyErrors = true` (30 KB overflow in Copilot); per-project route is `al_build {projectPath}`.
- **F-2 (open, safety-relevant for 03):** the starter warns `FIRST_CONFIG_DIFFERS Test` — Test's first launch config differs from the selected one (DV-3: Test's first entry is `…-dev-deployment`). `al_publish`/`al_run_tests` take `projectPath` "reads launch.json only", so for Test the connection could come from `Test/.vscode/launch.json`. Before any Test write/test run (03/02), pass explicit dev2 connection fields or verify which host the call resolves to; never rely on the default for Test.
- **F-3:** tool lists are not refreshed on Stop (5b); visible does not mean running.

### Q-26 decision row (plan §3.1) — status
- Both forms `(a)` single entries and `(b)` `al-mcp/*` resolve in Copilot and Local; `aprodaag.aproda-aldc/aldcConfiguration` and `startAlMcp` resolve. Mid-session visibility after a manual start: yes (5a). Tick pending Florian's confirmation of the plan row.

## Q-27 (L-4c.02)

Run 2026-12-10, Local harness, target `…-gustavgerig-dev2` (OnPrem, company `CRONUS CH`, full bundle on every call). Nothing was written to dev2 (`al_run_tests` and engine `runonly` only run tests).

| Step | Result |
|------|--------|
| 02.1 AL Language version | `ms-dynamics-smb.al-18.1.2842859` (only version installed); `altool` 18.1.43.24897 |
| 02.2 Schema | `codeunitId` is a single required integer; `testMethods` (string[]) filters methods inside that one codeunit; no array field, no range field |
| 02.3a control `codeunitId 59021` | succeeded; tool total 20 passed / 0 failed / 0 skipped = 19 named methods + 1 record with an empty method name (same run as 03.a2b, ~35 s) |
| 02.3b second codeunit alone: `59022` (MSStat Change Tests) | succeeded; tool total 8 passed / 0 failed / 0 skipped = 7 named methods + 1 empty-name record |
| 02.3c / 02.3d (array, range) | not run: the schema has neither field |
| 02.3e `codeunitId: "59021\|59022"` (string) | rejected client-side before reaching the server: `Your input to the tool was invalid (must be integer)` |
| 02.4 engine `runonly`, `APRODA_DEPLOY_RUN_VERIFY_TEST_ROUTE=altool`, scratch config with `testCodeunitRange` `59021..59022` | `26/26 passed, 0 failed`, tests 25.8 s, no build/deploy; 19 + 7 = 26, equal to 02.3a + 02.3b (named methods) |

**Outcome (plan §3.2):** ☐ multi/range accepted, totals equal · ☐ accepted but incomplete/different (defect) · ☒ exactly one `codeunitId` per call (expected outcome). Consequence: a suite needs the DRV engine (Level 2); never loop N `al_run_tests` calls.

Notes: the scratch config was a copy of `Test/deploy-run-verify.config.jsonc` placed in `Test/` (relative paths in the config resolve against the config location) and was deleted afterwards; the real config is unchanged. The tool total includes one record with an empty method name (the engine counts only named methods), so tool totals are one higher per codeunit. 59021 has 19 named test methods now (the brief assumed 10).

## Q-28 (L-4c.03)

Run 2026-12-10, target `…-gustavgerig-dev2` (OnPrem, full bundle on every call), Local harness (me) and Copilot harness (Florian, scratch agent `E010 Q26b`). No credentials are recorded here.

### (a) Approval granularity of ad-hoc `al-mcp` calls

| Step | Local harness | Copilot harness |
|------|---------------|-----------------|
| 03.a1 `al_compile` / `al_build` | no dialog (3 × `al_compile`, 2 × `al_build`) | `al_compile {onlyErrors}` ×2 succeeded, 0 errors; dialog not reported |
| 03.a2 `al_publish` Base 25.0.0.192, `Synchronize`, `skipBuild`, `appPath` = `.app` file | dialog "Run al_publish - al-mcp (MCP Server)", buttons *Allow in this Session* (primary, dropdown) / *Skip*; first publish OK (~58 s) | dialog title "Allow tool from al-mcp?", primary *Allow Once* (dropdown) / *Skip*; result see below |
| 03.a2a same call again | dialog again after *Allow Once*; after *Allow in this Session* it is covered; `422 duplicate package ID` (434 ms) = expected | before the reload: 1st publish succeeded (the Base `.app` had been rebuilt at 16:47 by the 03.b3 `buildonly` run → new package ID), 2nd = generic `PublishFailed`; dialogs before the reload: not remembered |
| 03.a2b `al_run_tests {codeunitId: 59021}` | own dialog (the `al_publish` session approval does **not** cover another tool); 20 passed / 0 failed / 0 skipped | succeeded, 20/0/0, per-test times sum ≈ 10.3 s; dialog not reported |
| 03.a2c `al_publish`, `tenant` = `e010-nonexistent` | no dialog (session approval covers a changed tenant); error `The tenant 'e010-nonexistent' is not mounted or does not exist.` (107 ms, `PublishFailed`) | generic `PublishFailed`, no server text (before the reload and after it) |
| 03.a3 *Reload Window*, repeat 03.a2a | server restarted (new session id), dialog came again, session approval gone; `422` (434 ms) | one dialog after the reload, answered *Allow Once* (the call it belonged to was not noted); A, B, C all generic `PublishFailed` (most likely the same `422`, not confirmable without the server output) |
| 03.a4 *MCP: List Servers → al-mcp* | menu: Stop Server, Restart Server, Show Output, Configure Model Access (Sampling); **no** "trust all tools" entry | – |
| 03.a5 | – | repeated as above; first attempt had a prompt error of mine (`appPath` was the Base **folder** → local `PackageCreationFailed`, "Package file not found", nothing reached dev2); repeated with the `.app` file |

Dialog dropdown (Local): *Allow Once* · *Allow in this Workspace* · *Always Allow* · *Allow Tools from AL MCP Server in this Session / in this Workspace* · *Always Allow Tools from AL MCP Server*. A server-wide choice exists only inside the dialog; the server menu has no trust-all entry. Only *Allow Once* / *Allow in this Session* were ever chosen; no persisted approval (Workspace / Always) was created, so there is nothing to reset beyond the session approvals, which end with the reload.

**Outcome (a):** approval is per tool (`al_publish` does not cover `al_run_tests`), per session (gone after *Reload Window*), not per target (a changed tenant stays approved). `al_compile` / `al_build` need no dialog. Differences between the harnesses: the Copilot dialog has a different title (*Allow tool from al-mcp?*) and primary button (*Allow Once*); the Copilot harness returns only the generic `PublishFailed: Publish operation failed. Check the output for details.` where the Local harness returns the HTTP status and server text (422, "tenant … not mounted"). The Copilot comparison has gaps (dialogs before the reload not remembered, server output not provided).

### (b) Terminal auto-approve for the engine script (M-6)

| Step | Result |
|------|--------|
| 03.b1 | setting `chat.tools.terminal.autoApprove` (user `settings.json`): key = command name or `/regex/`, value `true` or `{ "approve": true, "matchCommandLine": true }` |
| 03.b2 | one anchored regex rule for the exact engine line (mode `buildonly`) added at user scope |
| 03.b3 Local | engine `buildonly` ran (Build OK for 2 apps, 21.8 s, `ROUTE build=altool`); the terminal prompt **still appeared** ("Run pwsh command?", red icon "Executes Invoke-Expression on a script — runs untrusted code from a remote source.", *Allow* / *Skip*) |
| 03.b4 | skipped (see Notes) |
| 03.b5 Copilot | same engine line, run once by the agent; prompt **still appeared** ("Run in terminal: …", *Allow Once* / *Skip* / *Explain*), answered *Allow Once*; Build OK (2 apps), `TIMING: build=19.4s · deploy=n/a · tests=n/a · total=19.7s`, `ROUTE: build=altool · deploy=n/a · tests=n/a`, no `RESULT` line in `buildonly` mode |

Cause: VS Code's default rules deny `Invoke-Expression` and `iex` (`false` in the default `chat.tools.terminal.autoApprove`); the deny wins over a `matchCommandLine` allow rule. Setting `Invoke-Expression` / `iex` to `true` would approve every `iex` call, which is far too broad.

**Outcome (b):** the rule syntax is accepted but has no effect → **M-6 is not adoptable** for the engine invocation in this form. My rule was removed from the user `settings.json` after 03.b5 (the user's other rules are unchanged).

## Open defects

- F-1, F-2 (above).

## Clean-up / hand-back

- Pending: delete `_e010-q26a.agent.md` and `_e010-q26b.agent.md` (01.7) + reload; remove my terminal auto-approve rule after 03(b) (if any); `aprodaAldc.alMcp.start` back to default (done); `git status` equal to the baseline; no secrets in outputs.

## Notes (appended 2026-12-10; earlier entries unchanged)

- **01.7 done:** `_e010-q26a.agent.md` and `_e010-q26b.agent.md` deleted (0 `_e010*` files left in `.github/agents/`); the "Pending" delete item above is therefore closed. `aprodaAldc.alMcp.start` is already back to default.
- **F-2 assessment (read-only):** `skill-aproda-al-mcp` §4 (C-2) requires every `al_publish` / `al_run_tests` call to carry the complete bundle (`serverUrl`, `serverInstance`, `port`, `authentication`, `tenant`) from the selection, which makes the call independent of `launch.json` order; `FIRST_CONFIG_DIFFERS Test` is informational (§8). Consequence for 03/02: always pass the full dev2 bundle for Test as well. `Test/.vscode/launch.json` contains the dev2 host in `GUSTAV_GERIG_AG_DEV2_FKH` (same host/instance/port/auth), so the bundle values are consistent.
- **Container state 2026-12-10 (fkh listcontainers, read-only):** `…-gustavgerig-dev` Stopped (0/0); `…-gustavgerig-dev2` status **Initializing**, detail `1/1 ready`, autoStop 2026-12-10 17:49 (the 2026-12-09 19:54 value is outdated: the container was restarted). Image unchanged `businesscentral:sandbox-28.3.52162.53362-ch`. A write must wait until the status is Running.

- **03.b4 skipped (decision Florian, 2026-12-10):** the engine line already prompts (VS Code default deny for `Invoke-Expression` / `iex` wins over any allow rule, see 03.b3), so the three negative checks (`Get-ChildItem`, engine line + `; Remove-Item`, Tier-3 `FORCE_UPGRADE`) would trivially prompt and measure nothing about the rule. The Tier-3 exclusion question is moot because no allow rule takes effect.
- **Copilot harness 2026-12-10:** temporary scratch agent `_e010-q26b.agent.md` (name `E010 Q26b`, `al-mcp/*` + `execute`) recreated for 03.a5/03.b5; must be deleted afterwards (never committed).
- **Clean-up after 03.b5 (2026-12-10):** scratch agent `_e010-q26b.agent.md` deleted (0 `_e010*` files in `.github/agents/`); my engine auto-approve rule removed from the user `settings.json` (0 matches for `APRODA_DEPLOY_RUN_VERIFY`; file still parses); only *Allow Once* / *Allow in this Session* were chosen (no persisted approval); `aprodaAldc.alMcp.start` at default; `git status --short` shows only `?? .github/documentation/ALDC/` (this folder). The earlier baseline entries (` M Base/.vscode/launch.json`, ` M GustavGerigAG.code-workspace`) are no longer listed; they were not touched by this run. Rebuilt `.app` files in `Base/` and `Test/` (engine `buildonly`, `al_build`) are git-ignored build output.
- **Correction to Q-28(a), Copilot column (server output *al-mcp* checked 2026-12-10 17:0x, 357 lines):** the server log contains every Local call exactly as recorded above (e.g. publish 16:27:45 → success after 58.3 s; 16:30:19 and 16:32:35 422 duplicate package ID after 212 / 203 ms; 16:35:50 `tenant 'e010-nonexistent' is not mounted or does not exist` after 108 ms; 16:34:19 `al_run_tests` 34.95 s; after the reload 16:39:41 422 after 434 ms). From the Copilot session the log contains **only one call, `al_run_tests` at 16:52:38 (14.3 s, completed, no project path → `MergeFromLaunchJson` read the Base `launch.json`)**. The Copilot `al_compile` ×2 and all `al_publish` calls (before and after the reload) are **not** in the `al-mcp` server log, and nothing was called on the server between 17:01:53 and 17:05:41. Their texts (`Package file not found`, `Package published … (1895252 bytes)`, generic `PublishFailed: Publish operation failed. Check the output for details.`) differ from the server's own messages. Most likely these calls went to the unprefixed VS Code variants of `al_compile` / `al_publish` (the agent has both), not to `al-mcp`. Consequences: (1) the Copilot cells for 03.a1 / 03.a2 / 03.a2a / 03.a2c / 03.a3 are **not** valid `al-mcp` measurements; (2) the stated harness difference (generic `PublishFailed` vs HTTP status / server text) is a difference between the VS Code `al_publish` and the `al-mcp` `al_publish`, not between harnesses; (3) only `al_run_tests` (16:52) is a valid Copilot `al-mcp` data point (20 passed / 0 failed / 0 skipped; the dialog for it was not reported); (4) the one Copilot dialog titled *Allow tool from al-mcp?* (`al-mcp: al_publish`, answered *Allow Once*) has no matching server call, so its outcome is unknown. 03.a5 therefore needs a repeat with the tool names checked (`al-mcp/al_publish`, not the unprefixed variant), see the hand-back summary. 03.b5 (terminal) is unaffected. The log also shows the Fkh user name; it is not recorded here.
- **Second correction to Q-28(a) (2026-12-10 ~17:30):**
  - **No harness difference in the publish result text.** The Local harness did not receive HTTP status or server text either: its failed `al_publish` calls also returned only `PublishFailed` (`retryable: true`, possible causes incl. "Version conflict with existing extension on server"). The `422 duplicate package ID` and `tenant … is not mounted` texts come from the server output (*MCP: List Servers → al-mcp → Show Output*) only. The "harness difference" and the "VS Code variant vs `al-mcp`" explanation in the previous correction are withdrawn: the generic `PublishFailed` JSON is the normal `al_publish` result for every server-side rejection (duplicate package, unknown tenant), in both harnesses.
  - **Repeat of 03.a5** with the scratch agent `E010 Q28a` (only `al-mcp` tools, new chat; tool names `al-mcp-al_compile`, `al-mcp-al_publish`, `al-mcp-al_run_tests`). Dialog: title *Allow tool from al-mcp?*, line `al-mcp: <tool>`, Input JSON, *See more*, *Allow Once* (dropdown) and *Skip*.
    - Run 1, every dialog answered *Allow Once*: one dialog per call (6 calls, 6 dialogs). Results: `al_compile` ok ×2, `al_publish` #3 ok, `al_publish` #4 `PublishFailed`, `al_run_tests` ok, `al_publish` with tenant `e010-nonexistent` `PublishFailed`.
    - Run 2, *Allow in this Session* chosen at the first `al_publish` dialog and at the `al_run_tests` dialog: exactly two dialogs for the sequence publish, publish, run_tests, publish with changed tenant. So the approval is per tool, covers a repeated call and a changed tenant, and does not cover another tool (same as Local). Results: `al_publish` ×3 `PublishFailed` (the package was already published in run 1), `al_run_tests` 20 passed / 0 failed / 0 skipped.
  - **Open:** the server output pasted afterwards (389 lines, last entry 17:16:48 = server start) contains no `tools/call` of these Copilot runs. They were handled by a server instance whose log is not in that output panel, or the panel was not refreshed. Not resolved. The post-reload dialog (03.a3 equivalent) in the Copilot harness is still pending.
- **Post-reload result of the 03.a5 repeat (2026-12-10 ~17:33):** *Developer: Reload Window* at 17:32:33, then step 3 (`al-mcp-al_publish`) repeated in the same chat window of the scratch agent `E010 Q28a`.
  - **No dialog** appeared; the call returned the generic `PublishFailed` JSON (expected: the package is already published, duplicate package ID).
  - The `al-mcp` output of the VS Code server restarted by the reload (17:32:49 → `Discovered 16 tools` 17:33:13) contains **no** `tools/call` for this call. The server output has no `tools/call` of any Copilot-harness run since 16:52:38.
  - Consequence for Q-28(a), Copilot column: in this chat window the session approval (*Allow in this Session*) **survives** *Reload Window*, unlike the Local harness (approval gone after reload). Together with the missing log entries this indicates that the tool calls of this window are served by an `al-mcp` instance outside the VS Code-owned server (restart on reload does not touch it), i.e. a different process than the one shown under *MCP: List Servers → al-mcp → Show Output*. The process type of that window was not verified (the `~/.copilot` process log has no `al-mcp` lines).
  - Not verified: which server instance and which launch/env configuration the Copilot-harness calls use. Server-side errors of those calls cannot be read from the VS Code output.

## Decision rows ticked and close-out (2026-12-10, confirmed by Florian)

| Plan row | Ticked outcome |
|----------|----------------|
| §3.1 Q-26 | ☒ Both forms resolve in both harnesses (single `al-mcp/<tool>` entries and `al-mcp/*`; `aprodaag.aproda-aldc/aldcConfiguration` and `startAlMcp` resolve). Consequence per plan: X-50…X-54 use single qualified entries. Mid-session visibility after a manual start: yes (5a); tool lists are not refreshed on Stop (F-3). |
| §3.2 Q-27 | ☒ Exactly one `codeunitId` per call (see Q-27 section). Consequence: X-68 §4 / X-72 state "one codeunit per call"; suites and phase gates use the DRV engine. |
| §3.3 Q-28(a) | ☒ Informational, any result: approval is per tool, per session, not per target; `al_compile` / `al_build` need no dialog. Copilot-window difference: the session approval survived *Reload Window* (Local: gone after reload); that window's calls are not in the VS Code `al-mcp` output. X-68 §8 keeps: ad-hoc `al_publish` / `al_run_tests` → *Allow Once*. |
| §3.3 Q-28(b) | ☒ Rule syntax accepted but no effect (VS Code default deny for `Invoke-Expression` / `iex` wins) → M-6 not adoptable; addendum part (E) is **not** written. 03.b4 skipped (moot). |

**Result of part 0:** passed — 01.1–01.7 (Q-26), 02.1–02.4 (Q-27), 03.a1–03.a4 and 03.b1–03.b3, 03.b5 (Q-28). Failed — none (all `PublishFailed` results were the expected rejections: duplicate package ID, unknown tenant). Not run — 03.b4 (moot, decision Florian). Open — F-1 (`al_compile` has no `projectPath`), F-2 (use the full dev2 bundle for Test), and the unidentified `al-mcp` instance behind the Copilot window (see the last notes of Q-28(a)). Clean-up: scratch agents `_e010-q26a/b` and `_e010-q28a` deleted, terminal rule removed, only session approvals were created, `git status` shows only this folder. Parts 1–3 start only on Florian's go.
