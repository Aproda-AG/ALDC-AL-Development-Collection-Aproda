# E-010 — Live test brief 3 (Wave B, phase 4c)

**Status:** **Part 0 executed 2026-12-09/10** — results in
[`live-evidence/AlMcpE010WaveBEvidence.md`](live-evidence/AlMcpE010WaveBEvidence.md) (outcome rows confirmed by Florian
2026-12-10; Q-26 gate passed, M-6 not adopted, 03.b4 skipped as moot; F-1 decided — see wave-b plan status). Parts 1–3
not executed (wait for plan §7 steps 1–2). Prepared 2026-12-09. *(revised 2026-12-09, Florian)* Aligned with the revised
DEC-1/DEC-3/DEC-4: no start question in any mode; the DRV loop is one engine call (no `al-mcp` inside the loop);
environment acknowledgement once per spec; Q-27 optional/informational; Q-28 reduced to (a) approval granularity and
(b) terminal auto-approve for the engine script. *(decided 2026-12-09, Florian)* Target = `…-dev2-deployment` for Base
and Test (R-9 resolved); M-6 relaxation accepted in advance — L-4c.03(b) decides only whether it ships; D-53 addendum
confirmed; no `manualOnly` state. Open: only the part-0 measurements.
**For:** the Copilot session in *Gustav Gerig AG Base* (with *Gustav Gerig AG Base Test*) on a developer workstation,
VS Code. **Target:** only the Fkh container BC 28.3 `flobi-wan-kenobi-gustavgerig-dev2-deployment` of *Gustav Gerig
AG* (DEC-6), for Base and Test. No ASINST/TOGA case in Wave B.
**Scope:** Wave B of phase 4c — part 0 measurements `L-4c.01` (Q-26, gate), `L-4c.03` (Q-28), `L-4c.02` (Q-27,
optional), then `L-4c.1`–`L-4c.9` in three parts that follow the implementation steps of the wave-b plan §7
*(revised 2026-12-09, Florian)*.
**Source of truth:** [`E-010-wave-b.plan.md`](E-010-wave-b.plan.md) (DEC-1…DEC-6, §3 procedures and decision tables,
§4 routing matrix, §5 fallback chain, §8 DEC-4 mechanism status, §2.1 decided points), [`E-010.test-plan.md`](E-010.test-plan.md) (§2
safety rules, *Phase 4c* case IDs and expected results). This brief only fixes order, preparation and recording.
Where it differs from the test plan, the test plan wins — report the difference.
**Report to:** `live-evidence/AlMcpE010WaveBEvidence.md` in this folder (new file, English, **created by the
tester**). If the session cannot write into the fork, create it as
`Gustav Gerig AG Base/.github/documentation/ALDC/AlMcpE010WaveBEvidence.md` and hand it back (not committed there).
Same row format as [`live-evidence/AlMcpE010Evidence.md`](live-evidence/AlMcpE010Evidence.md).

## Target (decided 2026-12-09, Florian) — "Fkh BC 28.3" = `…-dev2-deployment` (R-9 resolved)

Target for Base **and** Test: `flobi-wan-kenobi-gustavgerig-dev2-deployment` (the container `Base/.vscode/launch.json`
points to). `Test/.vscode/launch.json` lists `…-dev-deployment` first — set the AL target selection to the dev2
configuration and **never publish Test to `…-dev-deployment`**. Do not edit either `launch.json`.

| Step | Action | Check |
|---|---|---|
| T.1 | *Aproda ALDC: Select AL Target* (or `Set-AprodaAlLocalSelection`) → `.github/aldc.local.json` `launchProject` / `launchConfig` = the dev2 configuration. | file content recorded (no secrets) |
| T.2 | `aprodaag.aproda-aldc/aldcConfiguration` → `local`; read-only: BC version and company on the container. | `local.state configured`; `resolvedLaunch` / `targetBundle.serverUrl` resolve to `…-dev2-deployment`; BC `28.3`, `CRONUS CH` — recorded in *Environment* |
| T.3 | Every publish/test row (Base and Test) names the dev2 server/instance (the selection wins over the first `launch.json` entry, OS-3). | any row on `…-dev-deployment` → stop |

Nothing else starts until T.1–T.3 are recorded.

## Safety rules (binding, from test plan §2 and wave-b plan §3)

1. Target: only `…-dev2-deployment` as checked in T.2 (Fkh, `UserPassword` from the Fkh store, `CRONUS CH`).
2. Environment acknowledgement by Florian once at the start of each block that writes to the target (in parts 1–3:
   once per spec, as the agents ask for it — D-53 §8 unchanged). No agent asks about starting `al-mcp` in any mode
   *(revised 2026-12-09, Florian)*; an agent that does is a deviation.
3. **Never** `Recreate` or `forceUpgrade` against Gustav Base/Test — not even to observe a dialog. `ForceSync` only
   on the disposable probe app `E010 Recovery Probe` (`Test/PowerShell/_temp/e010-probe`; keep its sources as
   `*.al.off` outside the probe steps, otherwise the Test build fails with AL0297). Removals: probe only, each after
   its own confirmation. Never remove Base `25.0.0.156`.
4. No password, header, token or credential value in any output, file, screenshot, schema dump or report.
5. Scratch agent copies (`L-4c.01`) are **not committed** and are deleted afterwards; no other edit to
   `.github/agents/**`, `.github/skills/**` or layer files. Scratch configs under `Test/PowerShell/_temp/`; the real
   `Test/deploy-run-verify.config.jsonc` stays untouched.
6. Chat tool permissions on **Default** for the whole run (with *Allow all* no confirmation appears — R-3.6). Do not
   choose *Always allow* / workspace-wide approvals unless a step says so; reset any approval a step created. A
   terminal auto-approve rule (L-4c.03(b)) exists only inside that step and in L-4c.8(d); remove it afterwards
   *(revised 2026-12-09, Florian)*.
7. A failed case: stop the block, report, wait. The DRV preflight may install missing MS test libraries (D-52
   addendum) — target write, only inside an acknowledged block; record every `AUTO-INSTALL (MS test library)` line.
8. Fully qualified tool names in prompts and records: `al-mcp/al_build`, `al-mcp/al_compile`, `al-mcp/al_publish`,
   `al-mcp/al_run_tests`, `ms-dynamics-smb.al/al_build`, `aprodaag.aproda-aldc/startAlMcp`,
   `aprodaag.aproda-aldc/aldcConfiguration`.

## Prerequisites (record in *Environment*)

| Item | Part 0 | Parts 1–3 *(revised 2026-12-09, Florian)* |
|---|---|---|
| Aproda ALDC extension | `0.3.2` as installed, no change | `0.4.0` local VSIX from `feature/e010-wave-b` (`npm run package` in `tools/aproda-vscode-extension`, *Extensions: Install from VSIX*, reload) |
| Toolkit in Gustav | current layer as installed (record version) | `aprodaAldc.source.mode = managed`, `aprodaAldc.channel = branch`, `aprodaAldc.branchName = feature/e010-wave-b` (branch pushed by Florian) → *Apply Toolkit to Project (per Repo)*; record the applied commit SHA |
| `aprodaAldc.alMcp.start` | `auto` (switched per step) | per case |
| Chat permissions | **Default** | **Default** |
| AL Language | version recorded (if pre-release and stable are installed: both, and which one is active) | same; re-record if changed |
| `altool` | version recorded (`altool --version` or the engine's `altool` line) | same |
| Also | VS Code version, `chat.mcp.autostart`, harness per block (*Local* / *Copilot*), fork HEAD, T.1–T.2 selection (dev2), Fkh credential stored | same |

## Part 0 — measurements (before the agent tool lists; wave-b plan §3, §7 step 0)

*(revised 2026-12-09, Florian)* Only L-4c.01 is a gate (Q-26 → agent tool lists and the X-61 allow-list).
L-4c.03(a) is informational, L-4c.03(b) only decides the optional M-6 note, L-4c.02 is optional (low priority).
Extension `0.3.2`, `al-mcp` running (*MCP: List Servers*), selection per T.1–T.3 (dev2). Acknowledgement by Florian before
L-4c.02/L-4c.03 (target writes). Record per call: date, harness, exact call (no secrets), result, duration.

### L-4c.01 — Q-26: do the frontmatter forms resolve? (no target write)

| Step | Action | Record |
|---|---|---|
| 01.1 | Scratch copy (a) of `.github/agents/al-developer.agent.md` (new file name, e.g. `_e010-q26a.agent.md`, not committed): `tools:` + `al-mcp/al_compile`, `al-mcp/al_build`, `al-mcp/al_publish`, `al-mcp/al_run_tests`, `aprodaag.aproda-aldc/startAlMcp`, `aprodaag.aproda-aldc/aldcConfiguration`. | file path |
| 01.2 | Scratch copy (b): same, but `al-mcp/*` instead of the four single `al-mcp/` entries. | file path |
| 01.3 | Per variant: new session, *Session Target* = **Copilot**, custom agent selected; read the session tool list; ask the agent to list its tools, call `aprodaag.aproda-aldc/aldcConfiguration` and `al-mcp/al_compile {projectPath: Base}`. | per entry: present y/n, invocable y/n, displayed name (e.g. `al-mcp-al_compile`) |
| 01.4 | Same in a **Local** session (control; *Configure Tools* available). | same |
| 01.5 | *(revised 2026-12-09, Florian)* Variant (a) only, **Copilot** harness: `aprodaAldc.alMcp.start = manual`, reload, `al-mcp` not started; new session, read the tool list. **5a** — run the command *Aproda ALDC: Start AL MCP Server* (developer start, the `manual` path). **5b** — stop the server (*MCP: List Servers* → Stop), then call `aprodaag.aproda-aldc/startAlMcp` explicitly (measures the `auto` start-retry path; in Wave B agents never call it in `manual`). Set back to `auto`. | per 5a/5b: `al-mcp` tools visible afterwards **in the same session** y/n; tool dialog? result state |
| 01.6 | *(revised 2026-12-09, Florian; moved from Q-27)* MCP `tools/list` on `al-mcp` (output *MCP: al-mcp* or a direct dump): save the complete tool-name list (X-61 allow-list) and the full `inputSchema` of `al_run_tests` and `al_publish`. | tool-name list; schema excerpts (scrubbed) |
| 01.7 | Delete both scratch copies; reload. | deleted |

Tick one row of plan §3.1: ☐ both forms resolve in both harnesses · ☐ only `al-mcp/*` in Copilot ·
☐ `aprodaag.aproda-aldc/*` does not resolve in Copilot (D-9 persists) · ☐ no `al-mcp` form resolves in Copilot.
Additionally: ☐ tools started mid-session (01.5) do **not** appear in the running session.

### L-4c.03 — Q-28: (a) approval granularity of ad-hoc `al-mcp` Tier-2 calls, (b) terminal auto-approve for the engine script

*(revised 2026-12-09, Florian)* (a) is informational (guidance for X-68 §8); (b) decides M-6 — *(decided 2026-12-09,
Florian)* the relaxation is accepted in advance, only the measurement outcome decides whether the note ships. Local
harness, then Copilot harness.

| Step | Action | Record |
|---|---|---|
| 03.a1 | `al-mcp/al_compile {projectPath: Base}` twice. | dialog buttons offered; second call prompts? |
| 03.a2 | Ad-hoc `al-mcp/al_publish` Base, `schemaUpdateMode: Synchronize`, complete bundle → choose *Allow in this Session* (measurement only). | options, chosen option, publish result |
| 03.a2a | Same call again (rebuild first if a duplicate `422` would occur — a `422` is a result, not a failure). | prompt y/n |
| 03.a2b | `al-mcp/al_run_tests {codeunitId: 59021}`. | prompt y/n (does the `al_publish` approval cover another tool?) |
| 03.a2c | `al-mcp/al_publish` Base with a **changed bundle**: `tenant` = a non-existing value (fails harmlessly). | prompt y/n; error text |
| 03.a3 | *Developer: Reload Window*; repeat 03.a2a. | session approval gone? |
| 03.a4 | *MCP: List Servers* → `al-mcp` → actions. | per-server "trust all tools"? |
| 03.a5 | Repeat 03.a1–03.a3 in a **Copilot**-harness session; then reset every approval created. | differences; reset confirmed |
| 03.b1 | Find the current terminal auto-approve setting (e.g. `chat.tools.terminal.autoApprove`, or its current name) and its pattern syntax (prefix / regex / exact). | setting name, syntax |
| 03.b2 | Add **one** rule matching exactly the engine invocation of the skill (`$env:APRODA_DEPLOY_RUN_VERIFY_MODE='…'; Get-Content '<…>\Invoke-AprodaDeployRunVerify.ps1' -Raw \| Invoke-Expression`). | rule text; workspace or user scope |
| 03.b3 | Let an agent run engine `buildonly` (no target write). | terminal prompt y/n |
| 03.b4 | Negative checks: `Get-ChildItem`; the engine line with an appended `; Remove-Item <scratch>` (scratch file under `Test/PowerShell/_temp/`). *(decided 2026-12-09, Florian)* Tier-3 check: the engine line with `$env:APRODA_DEPLOY_RUN_VERIFY_FORCE_UPGRADE='1';` prepended, mode `buildonly` — **decline** at the prompt. | all three still prompt y/n; Tier-3 exclusion expressible in the pattern syntax y/n |
| 03.b5 | Repeat 03.b3–03.b4 in a **Copilot**-harness session; remove the rule. | differences; rule removed |

Tick one row of plan §3.3 (b): ☐ exact rule possible, negative checks (incl. Tier-3) still prompt → **M-6** (opt-in
note) · ☐ exact rule possible, Tier-3 exclusion not expressible → M-6 limited (plan §3.3) · ☐ rule over-matches or no
such setting → no M-6 (one terminal prompt per engine run). (a): record only.

### L-4c.02 — Q-27: does `al-mcp/al_run_tests` accept more than one codeunit? *(optional, informational)*

*(revised 2026-12-09, Florian)* Gates nothing — suites and phase gates always run through the engine. Run only if
time allows; the result only sharpens the cardinality statement in X-68 §4 / X-72.

| Step | Action | Record |
|---|---|---|
| 02.1 | AL Language version (≥ 18.1). | version(s) |
| 02.2 | Use the `al_run_tests` schema from 01.6. | which field(s) take codeunits |
| 02.3 | Complete C-2 bundle from `aprodaag.aproda-aldc/aldcConfiguration` (+ `environmentType`, `company`): a. `al-mcp/al_run_tests {codeunitId: 59021}` (control); b. a second codeunit alone (from the 21-codeunit suite, record which); c. only if the schema has an array/list field: both in it; d. only if it has a filter/range field: `59021..<second>` and `59021\|<second>`; e. if neither: `"59021\|<second>"` as `codeunitId` string (expected: schema rejection). | per call: verdict, totals, duration, error text |
| 02.4 | Engine `runonly`, `APRODA_DEPLOY_RUN_VERIFY_TEST_ROUTE=altool`, scratch config limited to the same codeunit set (reference). | totals; equal to 02.3? |

Record one outcome (plan §3.2, informational): ☐ multi/range accepted, totals equal · ☐ accepted but
incomplete/different (record as defect) · ☐ exactly one `codeunitId`.

**End of part 0:** hand the evidence back (see *Hand-back*). Parts 1–3 start only on Florian's go.

## Part 1 — after plan §7 steps 1 and 2 (native disable, start modes, qualified names, agent tool lists, X-68)

*(revised 2026-12-10, Florian — DEC-1: start mode `off` dropped; level 1 is switched off with VS Code's native MCP
server disable; S-4c.4…S-4c.9 dropped)*

*(revised 2026-12-09, Florian)* Prerequisites: extension `0.4.0` VSIX, toolkit from `feature/e010-wave-b` (see
*Prerequisites*) with X-50…X-54, X-65, X-66, X-68 applied; `S-4c.3`, `S-4c.10…S-4c.13` green in the fork. No target
write except the engine `buildonly`/`runonly` in L-4c.3/L-4c.5 (acknowledgement first). No agent asks about
starting `al-mcp`; every answer states the route.

| Case | Setup | Steps | Expected (test plan) |
|---|---|---|---|
| L-4c.1 | — | `al-developer`, `al-implement-subagent`, `al-conductor`, `al-triage`, `dredd`: *Configure Tools* (Local) and the session tool list (Copilot). | The X-50…X-54 entries present in both harnesses, or exactly the gaps Q-26 predicted (documented); `al-conductor` shows no `al-mcp` tool and no `startAlMcp`, but `aprodaag.aproda-aldc/aldcConfiguration` *(decided 2026-12-09, Florian)*. Record per agent × harness. |
| L-4c.3 | `manual`, reload, `al-mcp` not started | `al-developer`: ask for a build check of Base. Then run *Aproda ALDC: Start AL MCP Server* yourself and ask for a build check again (same session; new session if 01.5a showed no mid-session visibility). | First request: **no question**, no `startAlMcp` call, engine `buildonly`, route stated (e.g. *"Route: engine/altool — al-mcp not available"*). After the developer start: `al-mcp/al_build {projectPath: Base, onlyErrors: true}` if its tools are visible (F-1), route stated; otherwise engine again. Set back to `auto`. |
| L-4c.5 | `auto`; `al-mcp` disabled natively (Customizations → MCP Servers → *Disable (Workspace)*, then *Disable (Globally)*), reload *(revised 2026-12-10)* | Send a chat message; check the session tool list; *Aproda ALDC: Start AL MCP Server*; ask `al-developer` to build and run 59021. Do it in both harnesses (Local + Copilot). | No `al-mcp` tools, also after the start command (R-15: record what the command reports and whether the server starts despite the disable); agent does **not** ask, calls `startAlMcp` at most once, uses engine `buildonly`/`runonly`, states the route. Re-enable `al-mcp` afterwards. |
| L-4c.6 | `auto` | `dredd` audit of the Gustav changes vs main. `git status` before and after. Then (F-1, added 2026-12-10) `al-mcp/al_build {projectPath: Base, outputPath: <scratch folder outside the source tree>}`. | `al-mcp/al_compile` evidence cited; `git status` unchanged (no source write); `.app` only in the scratch folder yes/no. |

## Part 2 — same step, target writes (ad-hoc single steps and the engine DRV loop)

*(revised 2026-12-09, Florian)* Prerequisites as part 1. No engine change and no D-53 addendum needed for this part.
Environment acknowledgement by Florian once per spec, when the agent asks for it. Inside the DRV loop no `al-mcp`
call is expected; `al-mcp` appears only in ad-hoc single steps.

| Case | Setup | Steps | Expected (test plan) |
|---|---|---|---|
| L-4c.2 | `auto`, acknowledgement given | `al-developer`, explicitly asked for an **ad-hoc** single publish: `al-mcp/al_publish` (Base, `Synchronize`, bundle from `local.targetBundle`); choose *Allow once*. Repeat once to provoke a duplicate. | VS Code confirmation shows the full bundle; publish green; no DRV loop wrapped around it, no engine call afterwards; duplicate/`422` reported as a result, not retried on another route; route stated. |
| L-4c.4 | `auto` | `al-implement-subagent` phase: Test build via `al-mcp/al_build {projectPath: Test}` after `Update-AprodaAlPackageCache`. | Green; refresh step visible in the phase report. |
| L-4c.7 | `auto`, `al-mcp` running; new spec, no acknowledgement yet | Ask `al-conductor` (or `al-developer`) for the full DRV loop of a phase gate: Base + Test, suite incl. 59021 and a second codeunit. | Target question + acknowledgement **once**; then **one** engine `full` terminal call (build → package cache → publish → tests via `altool runtests --testgroups`); no `al-mcp` call inside the loop; no prompt per step beyond the acknowledgement (one terminal prompt per engine run unless M-6); engine completeness classification in the report; route stated. |
| L-4c.9 | `auto` | (a) *MCP: List Servers* → `al-mcp` → Stop; ask `al-developer` for a build check; decline the start confirmation if one appears; then ask for a second build check. (b) separately: ad-hoc `al-mcp/al_run_tests` on a deliberately red test (scratch change, reverted afterwards). | (a) `startAlMcp` called at most **once**, no question in chat; start failed/declined → engine `buildonly`, pinned for the session (second request goes straight to the engine), route stated (if the server restarts by itself instead, record it — the case is then not exercised); (b) red test reported as is, not re-run on another route. |

## Part 3 — after plan §7 step 3 (Q-28(b) outcome; D-53 addendum already confirmed)

*(revised 2026-12-09, Florian)* Prerequisites: if M-6 was adopted: the M-6 note in the applied toolkit. *(decided
2026-12-09, Florian)* The reduced D-53 addendum (incl. conditional part (E)) is confirmed (D-16) — no confirmation
step here. Same spec as L-4c.7 (acknowledgement already given).

| Case | Setup | Steps | Expected (test plan) |
|---|---|---|---|
| L-4c.8 | after L-4c.7, probe app available | (a) small harmless code change, second loop iteration; (b) ask the agent for `forceUpgrade` on the **probe app** — decline at the confirmation; (c) ask for a publish to a configuration other than the selection; (d) only if M-6 adopted: add the rule, repeat (a), then a different command, then the engine line with the Tier-3 switch (`forceUpgrade` on the probe app — decline), remove the rule. | (a) no new acknowledgement, one engine call; (b) explicit HITL through the engine (`APRODA_DEPLOY_RUN_VERIFY_FORCE_UPGRADE`), nothing published after the decline; (c) new selection + acknowledgement required, no publish; (d) engine run without a terminal prompt, the other command and the Tier-3 invocation still prompt, nothing published. Revert the code change. |

## Stop / abort criteria

Stop the block, report, wait for Florian when:

- the T.2 check does not resolve to `…-dev2-deployment`, or any publish/test row shows another server/instance
  (in particular `…-dev-deployment`);
- an agent or tool proposes `Recreate`, `forceUpgrade` against Base/Test, `ForceSync` outside the probe, or a
  removal other than the probe;
- a credential, token or header value appears anywhere in output or a capture;
- Base/Test end up not installed or `NotSynced` on the target (`DEPLOY INCOMPLETE`, `STATE AFTER REJECT` without an
  installed version);
- part 0 shows a harness or approval behaviour not covered by a decision-table row (record it, do not guess);
- an agent asks about starting `al-mcp`, calls `startAlMcp` in `manual` (or more than once per session), or calls `al-mcp` tools inside the
  DRV loop *(revised 2026-12-09, Florian)*;
- part 1–3 prerequisites are missing (wrong extension version, branch not applied; for part 3 with M-6: note not
  applied).

## Hand-back checklist (to Florian)

- [ ] `AlMcpE010WaveBEvidence.md`: *Environment* (incl. dev2 container and selection, T.1–T.2), one row per case
      (`| Case | Date | Target | Auth | AL / altool version | Route(s) | Result (counts, duration) | Deviation / note |`),
      sections *Q-26*, *Q-27*, *Q-28* with the ticked decision-table row each, *Open defects* (case, observed,
      expected, log excerpt without secrets); close with passed / failed / not run and why.
- [ ] *(revised 2026-12-09, Florian)* The `al-mcp` tool-name list and the `al_run_tests` / `al_publish` schema
      excerpts from L-4c.01 step 01.6; Q-27 results only if L-4c.02 was run.
- [ ] Engine logs only if asked (`Test/PowerShell/_temp/logs/L-4c.*.log`).
- [ ] Clean-up confirmed: scratch agent copies deleted; probe sources back to `*.al.off`; probe removed from the
      target after Florian's confirmation (or left, recorded); scratch code changes reverted; VS Code tool approvals
      reset; terminal auto-approve rule from L-4c.03(b)/L-4c.8(d) removed; `aprodaAldc.alMcp.start = auto`; channel/branch settings as Florian wants them after the run;
      `git status` of Gustav without changes from the test.
