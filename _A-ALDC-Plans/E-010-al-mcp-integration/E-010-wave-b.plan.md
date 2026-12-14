# E-010 Wave B — `al-mcp` as level 1 for interactive agent steps; DRV loop stays on the engine (phase 4c)

**Status:** *(updated 2026-12-11)* **Implemented on `feature/e010-wave-b`** (§7 steps 1–2: `d8bfaa5`, `bc26ad5`; not
released). **Wave C (phase 4d, [`E-010-wave-c.plan.md`](E-010-wave-c.plan.md)) is built in the same branch and ships
in the same release** (Florian, 2026-12-11): extension 0.4.0 + one layer tag, gated by L-4c **and** phase 5 on one
release candidate (Wave C §9 step 5). Wave C changes this plan's §4/§5 route-1 predicate (no DRV config exists any
more) and makes L-4c.6 obsolete. Originally prepared 2026-12-09. Decisions DEC-1…DEC-6 by Florian
(2026-12-09); DEC-1 (start-mode semantics), DEC-3 and DEC-4 **revised the same day** *(revised 2026-12-09, Florian)*:
the whole DRV loop stays one engine call (D-53 §4 and §8 unchanged), `al-mcp` is level 1 only for interactive single
steps outside the loop, and no start mode ever asks the user. *(decided 2026-12-09, Florian)* All open review points
are answered (§2.1): R-9 container = `…-dev2-deployment`; M-6 relaxation accepted conditional on Q-28(b); no
`manualOnly` state (OS-8 closed); `al-conductor` gets `aldcConfiguration`; `notAlWorkspace` wins over `disabled`; D-53
addendum (A, C, D + conditional E) confirmed (D-16); no doctor warning for a minimum extension version.
**Part 0 executed 2026-12-09/10** on Gustav Gerig AG / `…-dev2-deployment`
([`live-evidence/AlMcpE010WaveBEvidence.md`](live-evidence/AlMcpE010WaveBEvidence.md), outcome rows confirmed by
Florian 2026-12-10): **Q-26 gate passed** (both forms resolve in both harnesses → single qualified entries); Q-27 =
exactly one `codeunitId`; Q-28(a) = approval per tool and session, not per target; Q-28(b) negative → **M-6 not
adopted, addendum part (E) not written**. *(decided 2026-12-10, Florian; revised the same day)* F-1: `al-mcp/al_compile` has
no `projectPath` (compiles the whole workspace) → build check **and** build proof = `al-mcp/al_build {projectPath,
onlyErrors: true}` (per project, Test after the cache refresh); `al-mcp/al_compile` only where no `.app` may be
written (Dredd, al-triage) or a whole-workspace check is wanted. *(decided 2026-12-10, Florian)* **DEC-1 revised
again: no `off` start mode** — switching level 1 off uses VS Code's native MCP server control (*Customizations → MCP
Servers → al-mcp → Disable (Globally)* / *Disable (Workspace)*); X-64 dropped, X-65 reduced to `auto` | `manual`. **Next:** §7 steps 1–2 (unblocked). Still open: F-2 (R-13), unidentified
`al-mcp` instance behind the Copilot window (R-14), E-009 dependency of X-60.
**References:** [`E-010-plan.md`](E-010-plan.md) (*Routing*, *Tool surface — Wave B*, *Phases*),
[`E-010.spec.md`](E-010.spec.md) §4.3a, §4.6–§4.8, §7, §8, [`E-010.test-plan.md`](E-010.test-plan.md) (`S-4c.*`,
`L-4c.*`), [`E-010.rollout.md`](E-010.rollout.md), [`live-evidence/AlMcpE010Evidence.md`](live-evidence/AlMcpE010Evidence.md)
(Q-5, Q-26, open defect D-9), `.github/decisions.aproda.md` D-53 (§4 routing, §8 tool tiers), D-7, D-2, D-16, D-39, D-48.

---

## 1. Goal

*(revised 2026-12-09, Florian)* Make the extension-provided `al-mcp` server (`altool launchmcpserver`) the **first**
route for the **interactive single steps** an agent triggers outside the DRV loop — build checks
and build proof (`al-mcp/al_build {projectPath, onlyErrors: true}` — F-1), single-codeunit reproduction
(`al-mcp/al_run_tests`), `al-mcp/al_getpackagedependencies`, `al-mcp/al_inspectpage` and,
as an ad-hoc Tier-2 step only, `al-mcp/al_publish`. The **DRV loop** (build → package cache → publish → tests, single
codeunit or suite) stays **one terminal call of the DRV engine** (`altool` CLI → legacy fallback), as today (D-53 §4
unchanged): same compiler as `al-mcp`, one call instead of N, no per-call VS Code Tier-2 dialogs,
`altool runtests --testgroups` covers several codeunits, the engine's completeness classification (Q-13) exists and
is tested, and there is no second loop implementation. No start mode ever asks the user; the fallback is silent and
the route is always reported. Developers can switch level 1 off entirely with VS Code's native MCP server control (*Disable (Globally)* /
*Disable (Workspace)*; *revised 2026-12-10, Florian* — no `off` start mode). All tool references in agents,
skills and docs become fully qualified and are checked by `aldc-validate`.

### Starting point (verified 2026-12-09)

| Area | Today |
|---|---|
| Setting `aprodaAldc.alMcp.start` | enum `auto` \| `manual`, default `auto`, `scope: application` (extension `0.3.2`). `alMcpStartMode()` maps every value other than `manual` to `auto`. |
| Agents | No `tools:` list contains `al-mcp/*` or `aprodaag.aproda-aldc/startAlMcp`. `al-developer` lacks `aprodaag.aproda-aldc/aldcConfiguration` (live defect D-9) and says `al_build`/`al_publish` are "not granted here". |
| DRV engine | Never uses `al-mcp`. Loads `skill-aproda-al-mcp/scripts/AprodaAlTarget.ps1`, calls the `altool` CLI, falls back to `alc.exe` / direct Dev Endpoint POST / web-client runner. |
| DRV *Build route* table | Routes 2 and 5 say unqualified `al_build` and mean the AL extension LM tool `ms-dynamics-smb.al/al_build` (no `projectPath`) — ambiguous with `al-mcp/al_build`. |
| `skill-aproda-al-mcp/SKILL.md` | Header stale ("phase 3 not shipped", interim registration); unqualified tool names; §6 session flow knows only `auto`/`manual`/interim. |
| MCP `al_run_tests` | Measured 2026-10-15 on AL 18.1: exactly one `codeunitId` (+ optional method names). |
| Tool tiers (D-53 §8) | `al_publish` / `al_run_tests` = Tier 2: once-per-spec acknowledgement **plus** the VS Code tool confirmation per call; never auto-approved. |

---

## 2. Decisions (Florian, 2026-12-09; DEC-1, DEC-3, DEC-4 revised 2026-12-09)

*(revised 2026-12-09, Florian)* The revised DEC-1 (start-mode semantics), DEC-3 and DEC-4 **replace** the earlier
versions of the same day (`manual` = ask once per session; agent-led DRV loop on `al-mcp` with B-full/B-hybrid test
routing; session approval of `al-mcp` Tier-2 tools). Those earlier versions are not implemented.

| ID | Decision | Consequence | Gate |
|---|---|---|---|
| **DEC-1** *(revised 2026-12-09, Florian; revised again 2026-12-10, Florian)* | *(2026-12-10)* **Start modes stay `auto` \| `manual`; no `off` value.** Switching level 1 off = VS Code's native MCP server control (*Customizations → MCP Servers → al-mcp → Disable (Globally)* / *Disable (Workspace)*) — native, per workspace possible, nothing to build. A natively disabled server shows no tools → agents use the engine (routing column "tools not visible"). The `off` parts of this row are **superseded** (kept for history). *Previous text:* Start modes `aprodaAldc.alMcp.start` = `auto` \| `manual` \| `off` (new). **No agent question in any mode**; the fallback is silent, but the route is always reported (e.g. *"Route: engine/altool — al-mcp not available"*). | **`auto`:** the extension starts `al-mcp` automatically; if the agent's `al-mcp` tools are missing or not running, the agent may call `aprodaag.aproda-aldc/startAlMcp` **once per session**; on failure → engine, pinned for the session, no question. **`manual`:** extension and agents never start `al-mcp` and never ask; if the developer started it himself (command *Start AL MCP Server*), its tools are visible and agents use them, otherwise the engine directly. Agents must not call `startAlMcp` in `manual`; *(decided 2026-12-09, Florian)* this agent-text rule is sufficient — no `manualOnly` state in code (OP-1/OS-8 closed). **`off`:** never available — the provider returns `[]` even after a start request; command and `startAlMcp` tool return `disabled` and start nothing; engine always. *(decided 2026-12-09, Florian)* Outside an AL workspace `notAlWorkspace` wins over `disabled` (also in `off`). The doctor reports the mode; `#aldcConfiguration` exposes it as `local.alMcp.startMode`. | none |
| **DEC-2** | Agent fallback chain: `al-mcp` (level 1) → DRV engine (level 2: `altool` CLI → legacy) → `ms-dynamics-smb.al/al_build` only as last resort. Always fully qualified tool names in agents, skills and docs. | `aldc-validate` rule `agentToolNames` (X-61) enforces qualification. | none (form of the names: Q-26) |
| **DEC-3** *(revised 2026-12-09, Florian)* | **DRV route:** the whole DRV loop (build → package cache → publish → tests, incl. a single codeunit and suites) runs through the DRV engine (`altool` CLI → legacy fallback) as **one terminal call**, as today. D-53 §4 unchanged. `al-mcp` stays primary for the agents' **interactive single steps outside the loop**. | Level-1 steps: *(revised 2026-12-10, F-1)* `al-mcp/al_build {projectPath, onlyErrors: true}` for build checks during implementation and build proof (`al-mcp/al_compile` has no `projectPath`; only where no `.app` may be written); single-codeunit reproduction `al-mcp/al_run_tests` (triage/developer, ad hoc); `al-mcp/al_getpackagedependencies`; `al-mcp/al_inspectpage`; Dredd `al-mcp/al_compile`. `al-mcp/al_publish` only as an ad-hoc single step, **never inside the DRV loop**, Tier 2 as today. No agent-led loop, no engine modes `preflight`/`verifystate` (X-70 dropped), no B-full/B-hybrid choice (Q-27 informational). Reasons: same compiler (`altool`) as `al-mcp`; one call instead of N; no per-call VS Code Tier-2 dialogs; `altool runtests --testgroups` handles several codeunits (list of `{codeunitId}`, no range); the engine's completeness classification (Q-13) exists and is tested; no second loop implementation (old R-5). | Q-26 (agent tool lists only) |
| **DEC-4** *(revised 2026-12-09, Florian)* | Environment acknowledgement stays **once per spec** (D-53 §8 unchanged). | No repeated confirmation inside the DRV loop, because the loop is one engine terminal call. Ad-hoc `al-mcp` Tier-2 calls keep the VS Code confirmation per call. Tier 3 (`Recreate`, `forceUpgrade`, foreign target) always explicit HITL, through the engine. Chosen mechanism: **M-3** (§8). Optional **M-6** (terminal auto-approve rule for exactly the engine script invocation): *(decided 2026-12-09, Florian)* the relaxation of D-53 point 8 is accepted in advance (D-16); M-6 is adopted **if and only if** Q-28(b) shows an exact match is possible — opt-in, scoped to exactly `Invoke-AprodaDeployRunVerify.ps1`, never matching invocations that carry Tier-3 switches (§3.3, §8, §9 (E)). | Q-28(b) (M-6 only) |
| **DEC-5** *(revised 2026-12-11, Florian)* | ~~Dredd gets `al-mcp/al_compile`.~~ **Dredd gets no `al-mcp` tool.** | Dredd audits without it (diagnostics + LSP); an "optional" compile step gave the model no clear trigger and adds a whole-workspace compile. | Q-26 (form only) |
| **DEC-6** | Live tests only on *Gustav Gerig AG*, Fkh container BC 28.3 — *(decided 2026-12-09, Florian)* = `flobi-wan-kenobi-gustavgerig-dev2-deployment` (R-9 resolved, §2.1). | No ASINST/TOGA case in Wave B; L-4c.2 moves to Fkh. Base **and** Test target dev2. | — |

### 2.1 Answers to the open points (decided 2026-12-09, Florian)

| # | Point | Decision |
|---|---|---|
| 1 | R-9 — which container is "Fkh BC 28.3" | `flobi-wan-kenobi-gustavgerig-dev2-deployment` (the one `Base/.vscode/launch.json` points to). Base and Test both target dev2. `Test/.vscode/launch.json` lists `…-dev-deployment` first: the tester sets the AL target selection (`aldc.local.json` `launchProject`/`launchConfig`) to the dev2 configuration and never publishes Test to dev. Neither `launch.json` is edited. R-9 resolved. |
| 2 | Q-28(b) / M-6 | Relaxation of D-53 point 8 accepted (D-16 confirmation given in advance). **If** Q-28(b) shows that VS Code terminal auto-approve can match exactly the engine invocation (`Invoke-AprodaDeployRunVerify.ps1`), M-6 is adopted: opt-in rule documented, scoped to exactly the engine script. Tier-3 switches (e.g. `APRODA_DEPLOY_RUN_VERIFY_FORCE_UPGRADE`) are never auto-approved: the rule must not match invocations carrying them; if the pattern syntax cannot express that exclusion, M-6 is limited to a pattern that cannot match such invocations (e.g. anchored exact strings for the plain mode prefixes), and if even that is not expressible, no M-6. Q-28(b) stays a measurement; only its outcome decides whether the M-6 note ships. Part (E) of the D-53 addendum (§9). |
| 3 | OS-8 / OP-1 — `startAlMcp` in `manual` | No `manualOnly` state. The agent-text rule ("agents never call `startAlMcp` in `manual`") is sufficient. OS-8 closed; no test for `manualOnly`. |
| 4 | X-52 — `al-conductor` | Gets `aprodaag.aproda-aldc/aldcConfiguration` (reads `local.alMcp.startMode` and `local.targetBundle`); still no `al-mcp` tools, no `startAlMcp`. |
| 5 | Precedence `notAlWorkspace` vs `disabled` | ~~`notAlWorkspace` wins: outside an AL workspace the tool and the command report `notAlWorkspace`, also in `off`.~~ **Obsolete 2026-12-10** — no `off` mode, no `disabled` state. |
| 6 | D-53 addendum (D-16) | Reduced text (A), (C), (D) plus new conditional (E) **confirmed** by Florian; written into `decisions.aproda.md` in X-67 (not yet written). No longer an open gate. |
| 7 | Doctor warning for a minimum extension version | Dropped (not planned). R-1 mitigation stays: upgrade order in the release notes, extension before layer. |

**Remaining open (measurements only):** Q-26 (gate), Q-27 (informational), Q-28(a) (informational), Q-28(b) (decides
only the M-6 note and addendum part (E)); E-009 dependency of X-60.

---

## 3. Measurements (live brief part 0)

*(revised 2026-12-09, Florian)* Only **Q-26** gates implementation (agent tool lists, X-61 allow-list). **Q-27** is
informational (low priority; documents the current `al_run_tests` cardinality for the skill text and future AL
releases; gates nothing). **Q-28** is reduced to (a) approval granularity of ad-hoc `al-mcp` Tier-2 calls
(informational) and (b) whether a VS Code terminal auto-approve rule can approve exactly the engine script
invocation (gates only the optional M-6 doc note).

All three run in *Gustav Gerig AG Base* against the Fkh container BC 28.3 `flobi-wan-kenobi-gustavgerig-dev2-deployment`
(`CRONUS CH`, `UserPassword` from the Fkh store; *decided 2026-12-09, Florian* — R-9 resolved; Base and Test both on
dev2 via the selection), extension `0.3.2` installed, selection configured, `al-mcp`
started. Record per the live safety rules
(test plan §2): date, AL Language version, `altool` version, harness, exact call (no secrets), result. Evidence goes
to `live-evidence/AlMcpE010WaveBEvidence.md` (new). Test cases: `L-4c.01`–`L-4c.03`.

### 3.1 Q-26 — Do the frontmatter forms resolve for a custom agent in the Copilot harness?

Q-5 (2026-11-09) proved `al-mcp/<tool>` and `al-mcp/*` for the **Local** harness. In *Copilot* sessions
*Configure Tools* is hidden and the session tool list shows `al-mcp` tools as `al-mcp-<tool>`.

**Procedure.**

1. Scratch copy of `agents/al-developer.agent.md` in the Gustav toolkit (not committed), `tools:` extended by
   `al-mcp/al_compile`, `al-mcp/al_build`, `al-mcp/al_publish`, `al-mcp/al_run_tests`,
   `aprodaag.aproda-aldc/startAlMcp`, `aprodaag.aproda-aldc/aldcConfiguration`.
2. Second scratch variant with `al-mcp/*` instead of the single `al-mcp/` entries.
3. For each variant: new session, *Session Target* = **Copilot**, custom agent selected; read the session tool list;
   ask the agent to list its tools and to call `#aldcConfiguration` and `al-mcp/al_compile {projectPath: Base}`.
4. Same in a **Local** session (control).
5. *(revised 2026-12-09, Florian)* Variant (a) only, **Copilot** harness: set `aprodaAldc.alMcp.start = manual`,
   reload, `al-mcp` not started; open a session and read the tool list. Then (5a) run the command *Aproda ALDC: Start
   AL MCP Server* (developer start, the `manual` path) and check whether the `al-mcp` tools become visible **in the
   same session**; (5b) stop the server, call `aprodaag.aproda-aldc/startAlMcp` explicitly (measurement of the `auto`
   start-retry path — in Wave B agents never call it in `manual`) and check the same. Set back to `auto`.
6. *(revised 2026-12-09, Florian)* MCP `tools/list` on `al-mcp` (output panel *MCP: al-mcp* or a direct dump): save
   the complete tool-name list (input for the X-61 `validation.alMcpToolNames` allow-list; moved here from Q-27).

**Record:** per entry and harness: present yes/no, invocable yes/no, displayed name; step 5: tools visible after a
mid-session start yes/no (per 5a/5b); step 6: tool-name list.

| Outcome | Consequence |
|---|---|
| Both forms resolve in both harnesses | Proceed; X-50…X-54 use single qualified entries (`al-mcp/<tool>`; no `al-mcp/*`, so Tier 2 is explicit). |
| Only `al-mcp/*` resolves in Copilot | Use `al-mcp/*` where Tier 2 is wanted anyway (al-developer, al-triage); keep single entries for implement-subagent and Dredd only if they resolve, else document the gap and leave those agents without `al-mcp` (fallback level 2). *(revised 2026-12-09, Florian: al-conductor gets no `al-mcp` tools.)* |
| `aprodaag.aproda-aldc/*` does not resolve in Copilot (D-9 persists) | Agents cannot read `local.alMcp.startMode` or start the server in Copilot sessions → in Copilot, agents treat `al-mcp` as "not available" unless its tools are listed; record as a harness limitation in `skill-aproda-al-mcp` §8 and `docs/copilot-reference.md`; consider an upstream Copilot issue. |
| No `al-mcp` form resolves in Copilot | Level 1 is Local-only. Copilot sessions use the engine for every step (the DRV loop does so anyway). Plan, spec and SKILL.md state this explicitly; no further agent change for Copilot. |
| Tools started mid-session (step 5) do not appear in the running session | `auto` start retry and `manual` developer start take effect only in a new session; state it in X-68 §6 and X-59; the agent reports the engine route meanwhile. |

**Result 2026-12-09/10 (confirmed by Florian 2026-12-10):** ☒ *Both forms resolve in both harnesses* — single
`al-mcp/<tool>` entries and `al-mcp/*`; `aprodaag.aproda-aldc/aldcConfiguration` and `startAlMcp` resolve (D-9 does
not persist in Copilot). X-50…X-54 use single qualified entries. Mid-session start: tools appear in the running session
(5a, 5b). F-3: the tool list is not refreshed on *Stop* — listed does not mean running (state in X-68 §6). Display
names differ per harness (Copilot `al-mcp-<tool>`; Local `mcp_al_mcp_server_*`). F-1: `al_compile` has no
`projectPath` (compiles the whole workspace) → build check and proof with `al_build {projectPath, onlyErrors: true}`;
`al_compile` only where no `.app` may be written (al-triage) or as al-developer's whole-workspace check *(decided 2026-12-10, Florian; Dredd dropped 2026-12-11, DEC-5 revised)*. Evidence:
[`live-evidence/AlMcpE010WaveBEvidence.md`](live-evidence/AlMcpE010WaveBEvidence.md).

### 3.2 Q-27 — Does the current AL `al_run_tests` accept more than one codeunit or a range? *(informational)*

*(revised 2026-12-09, Florian)* No longer a gate: suites and phase gates always run through the engine
(`altool runtests --testgroups`). Low-priority measurement; the result only sharpens the `al_run_tests` cardinality
statement in X-68 §4 and X-72 and is the baseline for future AL releases.

**Procedure.**

1. Record the AL Language version (≥ 18.1; use the newest installed pre-release/stable available on the workstation;
   note both if two are installed).
2. Save the full `inputSchema` of `al_run_tests` (and of `al_publish`, for Q-28(a) parameter names) from the
   `tools/list` dump of L-4c.01 step 6.
3. Calls with the complete bundle (C-2), each on the Gustav Test app:
   a. `codeunitId: 59021` (control, 10 tests);
   b. a second codeunit alone (pick one from the 21-codeunit suite);
   c. if the schema shows an array/list field: both codeunits in it;
   d. if the schema shows a filter/range field: `59021..<second>` and `59021|<second>`;
   e. if the schema shows neither: pass `"59021|<second>"` as `codeunitId` (string) — expected: schema rejection.
4. Compare totals with `altool runtests --testgroups` (engine `runonly`, `TEST_ROUTE=altool`) for the same set.

**Record:** schema excerpt, per call verdict + totals + duration, any error text.

| Outcome | Consequence |
|---|---|
| Array or range accepted and totals equal the engine's | Record only. X-68 §4 may mention it as an option for **ad-hoc** reproduction of a few codeunits; DRV loop, suites and phase gates stay on the engine. |
| Accepted, but incomplete result or totals differ | Record as defect; re-measure on the next AL release. No routing change. |
| Exactly one `codeunitId` (as on 18.1) | Record; X-68 §4 and X-72 state "one codeunit per call". No routing change. |

**Result 2026-12-09/10:** ☒ *Exactly one `codeunitId` per call* (AL Language 18.1.2842859). Reference: engine
`runonly` for `59021..59022` = 26/26 passed. X-68 §4 / X-72 state "one codeunit per call"; never loop N
`al_run_tests` calls for a suite.

### 3.3 Q-28 — (a) approval granularity of ad-hoc `al-mcp` Tier-2 calls, (b) terminal auto-approve for the engine script

*(revised 2026-12-09, Florian)* (a) is informational: ad-hoc Tier-2 calls keep the VS Code confirmation per call (D-53
§8 unchanged); the measurement records what the dialog offers so that X-68 §8 can tell the user which option to pick
(*Allow once*) and why a session approval is not wanted. (b) decides whether the optional M-6 note is written
(*decided 2026-12-09, Florian:* the D-53 point-8 relaxation behind M-6 is accepted in advance — only the measurement
outcome decides; addendum part (E), §9).

**Procedure (a)** (chat permissions = **Default**; with *Allow all* VS Code shows no confirmation — R-3.6):

1. `al-mcp/al_compile {projectPath: Base}` twice — record the dialog buttons (e.g. *Allow once*, *Allow in this
   Session*, *Allow in this Workspace*, *Always allow*) and whether the second call prompts.
2. `al-mcp/al_publish` (Base, `schemaUpdateMode: Synchronize`, complete bundle) as an ad-hoc step → choose *Allow in
   this Session* (measurement only); then:
   a. same call again (expected: no prompt);
   b. `al-mcp/al_run_tests 59021` — does the `al_publish` approval cover another tool of the same server?
   c. `al_publish` with a **changed bundle** (e.g. `tenant` altered to a non-existing value so that the call fails
      harmlessly) — re-prompt? (Do **not** call `Recreate` or `forceUpgrade` against Gustav Base/Test.)
3. Reload the window — is the session approval gone?
4. *MCP: List Servers* → server → actions: is there a per-server "trust all tools" option?
5. Same in a Copilot-harness session (approval UI may differ). Reset every approval created.

**Procedure (b)** (Local harness, then Copilot harness):

1. Find the current setting for terminal command auto-approval (e.g. `chat.tools.terminal.autoApprove`, or its
   current name) and its pattern syntax (prefix / regex / exact).
2. Add **one** rule that matches exactly the engine invocation the skill prescribes
   (`$env:APRODA_DEPLOY_RUN_VERIFY_MODE='…'; Get-Content '<…>\Invoke-AprodaDeployRunVerify.ps1' -Raw | Invoke-Expression`,
   SRP-safe content loading) — workspace or user scope, record which.
3. Let an agent run engine `buildonly` (no target write): terminal prompt yes/no.
4. Negative checks: a different command (`Get-ChildItem`) and the engine line with an appended `; Remove-Item <scratch>`
   (scratch file under `Test/PowerShell/_temp/`) — both must still prompt. *(decided 2026-12-09, Florian)* Tier-3
   check: the engine line carrying a Tier-3 switch (`$env:APRODA_DEPLOY_RUN_VERIFY_FORCE_UPGRADE='1';` prepended, mode
   `buildonly`, decline at the prompt — nothing is published) must still prompt; record whether the pattern syntax can
   express that exclusion.
5. Remove the rule.

**Record:** (a) options, scope (call / session / workspace / global), unit (tool / server), parameter sensitivity,
persistence across reload, harness differences; (b) setting name, pattern syntax, scope, matches yes/no, negative
checks still prompt yes/no, harness differences.

| Outcome | Consequence |
|---|---|
| (a) any result | Informational. X-68 §8: ad-hoc `al-mcp/al_publish` / `al_run_tests` → choose *Allow once*; a session approval would also cover Tier-3 parameters if not parameter-sensitive, therefore Tier 3 never through `al-mcp` (unchanged). |
| (b) exact rule possible, negative checks still prompt (incl. the Tier-3 check) | **M-6** adopted *(decided 2026-12-09, Florian)* — documented as an **opt-in** per developer (X-66, X-68 §8, X-59), rule scoped to exactly the engine script, never matching Tier-3 switches; addendum part (E) written in X-67. After the acknowledgement the DRV loop runs without a terminal prompt. |
| (b) exact rule possible, but the Tier-3 exclusion is not expressible | M-6 limited *(decided 2026-12-09, Florian)*: documented only with a pattern that cannot match invocations carrying Tier-3 switches (e.g. anchored exact strings for the plain mode prefixes); if no such pattern exists, treat as the next row. |
| (b) rule over-matches (chained command not prompted) or no such setting | No M-6, no addendum part (E). The DRV loop shows one terminal prompt per engine run (not per step) — acceptable. Record. |

**Result 2026-12-09/10 (confirmed by Florian 2026-12-10):**
- ☒ **(a)** informational — approval is per tool and per session, not per target (changed `tenant` stays approved; an
  `al_publish` approval does not cover `al_run_tests`); `al_compile` / `al_build` show no dialog; Local: the session
  approval is gone after *Reload Window*, Copilot window: it survived; no per-server "trust all tools" option. A failed
  publish returns only a generic `PublishFailed` (real reason only in the server output). X-68 §8 keeps *Allow once*.
- ☒ **(b)** `chat.tools.terminal.autoApprove` accepts the rule syntax but it has no effect — VS Code's default deny for
  `Invoke-Expression` / `iex` wins over a `matchCommandLine` allow rule → **row 3: no M-6, no addendum part (E)**; one
  terminal prompt per engine run. Step 03.b4 skipped (moot).

---

## 4. Routing matrix (target design after Wave B)

*(revised 2026-12-09, Florian)* Rebuilt for the revised DEC-1/DEC-3/DEC-4. Inputs: request; start mode; `al-mcp`
state as the agent sees it (its own tool list). "Engine" = DRV engine, **one terminal call**, with its own per-step
`altool` → legacy fallback. No cell asks the user anything except the once-per-spec environment acknowledgement
before the first target write (and explicit HITL for Tier 3). Every answer states the route used, e.g.
*"Route: engine/altool — al-mcp not available"*.

| Request | `auto`, running | `auto`, start failed ¹ | `manual`, started by the developer | `manual`, not started | disabled in VS Code *(was `off`; revised 2026-12-10)* | tools not visible (Q-26) |
|---|---|---|---|---|---|---|
| Build check (during implementation) *(revised 2026-12-10, F-1)* | `al-mcp/al_build {projectPath, onlyErrors: true}` (Test after `Update-AprodaAlPackageCache`) | engine `buildonly` | `al-mcp/al_build {projectPath, onlyErrors: true}` (as `auto`) | engine `buildonly` | engine `buildonly` | engine `buildonly` |
| Build proof (Base → cache → Test) | `al-mcp/al_build {projectPath}` per app after `Update-AprodaAlPackageCache` | engine `buildonly` | as `auto`, running | engine `buildonly` | engine `buildonly` | engine `buildonly` |
| 1 test codeunit, ad hoc (triage / developer) | `al-mcp/al_run_tests` (Tier 2) | engine `runonly` | `al-mcp/al_run_tests` (Tier 2) | engine `runonly` | engine `runonly` | engine `runonly` |
| DRV loop (build → cache → publish → tests, any number of codeunits, suite, phase gate) | engine `full` / `skipbuild` / `runonly` — **never** `al-mcp` | engine | engine | engine | engine | engine |
| Ad-hoc publish (single step, outside the loop) | `al-mcp/al_publish` (Tier 2: C-2 bundle, `Synchronize`/`ForceSync` per D-39, VS Code confirmation per call) | engine `skipbuild` ² | `al-mcp/al_publish` (Tier 2) | engine `skipbuild` ² | engine `skipbuild` ² | engine `skipbuild` ² |
| Tier 3 (`Recreate`, `forceUpgrade`, foreign target) | engine only, explicit HITL per action: `forceUpgrade` on explicit request (`APRODA_DEPLOY_RUN_VERIFY_FORCE_UPGRADE=1`); `Recreate` never; foreign target only after a new selection + new acknowledgement | same | same | same | same | same |
| DRV engine not usable *(revised 2026-12-11, Wave C: was "no `deploy-run-verify.config.jsonc`")* — engine script absent, no repository root, or no resolvable target selection | build steps via `al-mcp` as above; DRV loop not possible → say so | `ms-dynamics-smb.al/al_build {"scope":"all"}` (last resort, build only; record) | as `auto`, running | `ms-dynamics-smb.al/al_build` (last resort) | `ms-dynamics-smb.al/al_build` (last resort) | `ms-dynamics-smb.al/al_build` (last resort) |

² *(added 2026-12-11, review finding 6)* The engine has no publish-only mode: `skipbuild` publishes **and runs the
tests** (psm1 ~2107–2118). The agent says so before the call ("level 2 has no publish-only step; publish + tests")
and reports the test results as such, not as a requested test run.

¹ `auto`, start failed: the agent's `al-mcp` tools were missing or not running, the agent called
`aprodaag.aproda-aldc/startAlMcp` **once** in this session, and the server still is not usable (tool result `failed`,
confirmation declined, or tools still absent). From then on level 2 is pinned for the session; no question. In
`manual` the agent never calls `startAlMcp`. If the server is disabled in VS Code, the tools stay absent after the one
`startAlMcp` call (the tool may still report `started` — it only issues `workbench.mcp.startServer`) → level 2 pinned (R-15).

**Level-1 failure handling (agent side, mirrors D-53 §4).** Switch from `al-mcp` to the engine only on an
**invocation** failure (tool missing, server not running, transport error, no structured result). A red test, a
compile error, a sync/schema error or a duplicate-package `422` is a result: report it, never re-run it on another
route. After an invocation failure the agent pins level 2 for the rest of the session and records it. In `manual`, a
server the developer starts mid-session may make `al-mcp` tools appear later; the agent may then use them for
further single steps (mixed routes, each reported — R-11).

---

## 5. Fallback chain (DEC-2)

```text
Level 1  al-mcp (VS Code-hosted, extension provider)   interactive single steps only — never the DRV loop
         auto: use (startAlMcp once if tools missing) · manual: use only if the developer started it · disabled in VS Code: skip
         al-mcp/al_build {projectPath, onlyErrors} (al_compile: triage, whole-workspace check) · al_run_tests (1 codeunit, ad hoc) · al_getpackagedependencies ·
         al_inspectpage · al_publish (ad hoc, Tier 2)
   ↓ invocation failure / not available / disabled in VS Code   (silent; route reported)
Level 2  DRV engine (Invoke-AprodaDeployRunVerify)     modes full · buildonly · skipbuild · runonly (unchanged)
         per step: a. altool CLI → b. legacy (alc.exe · direct Dev Endpoint POST · web-client runner)
         always the route for the DRV loop (one terminal call)
   ↓ DRV engine not usable (script absent / no repository root / no target selection) and no al-mcp   (revised 2026-12-11, Wave C)
Level 3  ms-dynamics-smb.al/al_build {"scope":"all"}  build only; proves source state, not the package cache
```

Naming rule: every reference in agents, skills, prompts and docs names the server or extension —
`al-mcp/al_build`, `ms-dynamics-smb.al/al_build`, `aprodaag.aproda-aldc/startAlMcp`. An unqualified `al_build` is a
validator finding (X-61) in frontmatter and a review finding in prose.

---

## 6. Work packages

Columns: **Gate** = measurement that must be recorded first; **D-16** = Aproda-layer guardrail confirmation needed;
**Upstream** = file is an upstream ALDC file listed in `tools/aproda-sync/aproda-sync.json → inPlaceEdits` (needs a
D-7 register row, D-2 merge point).

**Status 2026-12-10 (implemented on `feature/e010-wave-b`, each block reviewed by a code-review subagent):**
**done** — X-50, X-51, X-52, X-53, X-54, X-56, X-58, X-59, X-61, X-62, X-65, X-66, X-67 (addendum (A)/(C)/(D); (E) not
written — Q-28(b) negative), X-68, X-69, X-71 (prose qualified in all three agents; D-7 row), X-72;
**skipped** — X-55 (E-005 not decided), X-60 (E-009 not migrated); **dropped** — X-64, X-70;
**superseded** — X-57 (→ X-68), X-63 (→ X-67). Added during implementation: a missing `local.alMcp` (extension
< 0.4.0) is treated as `manual`; `Recreate` is never used by any level-1 route.

**Revision 2026-12-11 (Florian, after review of the agent texts):** (1) al-developer's level-1 block shortened to
route pointers; (2) the start-mode rule lives in the `#aldcConfiguration` guidance only — agents read it and follow it
(no `local.alMcp` → never call `startAlMcp`); (3) the restated prohibitions dropped from the agents ("never ask about
`al-mcp`", "`ms-dynamics-smb.al/al_build` is not granted", "never a series of `al-mcp` calls"); al-triage runs a test
codeunit only if one already covers the symptom; (5) X-54 reverted (DEC-5 revised).

### 6.1 Agents, skills, docs (existing X numbers, updated)

| # | Path | Change (Wave B, 2026-12-09) | Gate | D-16 | Upstream |
|---|---|---|---|---|---|
| X-50 | `agents/al-developer.agent.md` | Add `al-mcp/al_compile`, `al-mcp/al_build`, `al-mcp/al_getpackagedependencies`, `al-mcp/al_inspectpage` (Tier 1), `al-mcp/al_publish`, `al-mcp/al_run_tests` (Tier 2), `aprodaag.aproda-aldc/startAlMcp`, `aprodaag.aproda-aldc/aldcConfiguration` (fixes D-9). *tool_boundaries*: remove "not granted here"; fallback chain §5; start-mode rule (`auto`/`manual`; *revised 2026-12-10:* no `off`, natively disabled = tools not visible) from `local.alMcp.startMode` — never ask, `startAlMcp` at most once per session and only in `auto`, always report the route; C-2 bundle; *(revised 2026-12-09, Florian)* DRV loop = engine (one call), `al-mcp/al_publish` only as an ad-hoc single step, Tier 2 as today (acknowledgement + VS Code confirmation per call); Tier 3 only through the engine with explicit HITL. | Q-26 (form) | n | **y** |
| X-51 | `agents/al-implement-subagent.agent.md` | Add `al-mcp/al_build` (build check and proof with `{projectPath, onlyErrors: true}` after the cache refresh — F-1); no `al-mcp/al_compile` (no `projectPath`); no publish/test; on disabled/unavailable: engine `buildonly`. | Q-26 | n | **y** |
| X-52 | `agents/al-conductor.agent.md` | *(revised 2026-12-09, Florian)* **No `al-mcp` tools and no `startAlMcp`.** Phase gates run the DRV loop through the engine (one terminal call; unchanged). *(decided 2026-12-09, Florian)* Add `aprodaag.aproda-aldc/aldcConfiguration` — the conductor reads `local.alMcp.startMode` and `local.targetBundle` for the acknowledgement text and the route report. Prose: qualified names; "DRV loop = engine; `al-mcp` only for the subagents' interactive single steps"; Tier 3 never inside the loop (unchanged). No question about starting `al-mcp`. | Q-26 (form of the `aprodaag.aproda-aldc/*` entry) | n | **y** |
| X-53 | `agents/al-triage.agent.md` | Add `al-mcp/al_run_tests` (Tier 2), `al-mcp/al_compile`, `aprodaag.aproda-aldc/startAlMcp` (`auto` only, once per session); reproduce with one codeunit ad hoc; fallback engine `runonly`; route reported. | Q-26 | n | **y** |
| X-54 | `agents/dredd.agent.md` | **Reverted 2026-12-11 (DEC-5 revised, Florian)** — Dredd keeps no `al-mcp` tool; only the qualified tool names remain. *Previous scope:* **Decided (DEC-5): yes** — add `al-mcp/al_compile` (with analyzers). Static evidence without an `.app` written into the source tree; no build/publish/test tools. *(2026-12-10, F-1)* `al_compile` compiles the whole workspace → `options.onlyErrors: true` or `maxDiagnosticsPerCompilation`; whether `al-mcp/al_build {projectPath, outputPath: <outside the source tree>}` could replace it is measured in L-4c.6. On disabled/unavailable: no compile evidence (state it), no engine call. | Q-26 | n | **y** |
| X-55 | `agents/al-translate-subagent.aproda.agent.md` | Unchanged — only if E-005 decides for `al-mcp/al_searchtranslations` / `al_writetranslation`. | E-005 | y | n |
| X-56 | `skills/skill-aproda-deploy-run-verify/SKILL.md` — *Build route* | Qualify every route: route 2/5 → `ms-dynamics-smb.al/al_build`; add level-1 route `al-mcp/al_build {projectPath, onlyErrors: true}` (F-1; `al_compile` has no `projectPath`) after `Update-AprodaAlPackageCache` as route 0 (DEC-2); `ms-dynamics-smb.al/al_build` moves to last resort. | Q-26 (form) | y | n |
| X-57 | `skills/skill-aproda-al-mcp/SKILL.md` | Superseded by X-68 (kept as ID for traceability). | — | y | n |
| X-58 | `skills/skill-aproda-aldc/SKILL.md` | Step 2 conventions: frontmatter segment = `toolReferenceName` (extension LM tools) or MCP server label (`al-mcp/<tool>`); verify against `package.json` / session tool list (Q-26). | Q-26 | y | n |
| X-59 | `docs/copilot-reference.md` | Qualified `al-mcp` names; fallback chain §5; start modes `auto`/`manual` and how to switch level 1 off natively (*Disable (Globally)/(Workspace)*); Copilot-harness result of Q-26; tier table pointer. | Q-26 | n | **y** |
| X-60 | `prompts/al-build.prompt.md` | Nested fallback (§5) — only in the E-009 migrated form; if E-009 not done at implementation time: skip and record. | E-009 | n | **y** |
| X-61 | `tools/aldc-validate/index.js` + `aldc.yaml` | Rule `agentToolNames` (warn): `ms-dynamics-smb.al/*` entries against `validation.alToolReferenceNames` (AL `package.json` 18.1); `al-mcp/*` entries against `validation.alMcpToolNames` (`tools/list` dump of L-4c.01 step 6 — *revised 2026-12-09, Florian*: moved from Q-27); unqualified `al_*` entries flagged; `al_getdiagnostics` flagged; unknown names flagged. | Q-26 (accepted forms, tool list) | n | **y** (`index.js`); `aldc.yaml` is a D-18 dual-variant file, not `inPlaceEdits` |
| X-62 | catalogs (D-46) | Re-check: `skills/index.md`, `.github/copilot-instructions.md`, `.github/readme.aproda.md`, `docs/copilot-reference.md` — level-1 names and start modes. | — | y (`readme.aproda.md`) | **y** (`copilot-instructions.md`, `docs/copilot-reference.md`) |
| X-63 | `.github/decisions.aproda.md` + `tools/aproda-sync/aproda-sync.json` | Superseded by X-67 (kept as ID). | — | y | n |

### 6.2 New work packages

| # | Path | Change | Gate | D-16 | Upstream |
|---|---|---|---|---|---|
| X-64 | `tools/aproda-vscode-extension/` — `package.json`, `src/config.ts`, `src/alMcp/provider.ts`, `src/alMcp/control.ts`, `src/alMcp/register.ts`, `src/agent/startAlMcpTool.ts`, `src/alMcp/doctorChecks.ts`, `test/*.test.js`, `README.md`, `CHANGELOG.md` | **Dropped 2026-12-10 (DEC-1 revised, Florian)** — no `off` mode; VS Code's native MCP server disable replaces it. Nothing in this row is implemented. *Previous scope:* **`off` mode (DEC-1).** `package.json`: enum `auto`/`manual`/`off` + `enumDescriptions` (one sentence each), default `auto`, `scope: application` unchanged. `config.ts`: `AlMcpStartMode = "auto" \| "manual" \| "off"`; unknown values → `auto` (unchanged rule). `provider.ts`: `off` → `[]` regardless of `startRequested`; `scheduleRestart` skips; a switch to `off` fires `onDidChangeMcpServerDefinitions` (VS Code stops the server) and clears `startRequested`. `control.ts`: new `ControlState` `disabled`; `start` and `restart` in `off` → `{ state: "disabled", message: "AL MCP is switched off (aprodaAldc.alMcp.start = off). Use the Deploy-Run-Verify engine." }`, no VS Code command issued. `register.ts`: `disabled` shown as information message with a *Open Setting* button; `AlMcpAutoStart` unchanged (`off` ≠ `auto`). `startAlMcpTool.ts`: in `off` no confirmation dialog (`prepareInvocation` returns no `confirmationMessages`; nothing is started) and result `disabled`. *(decided 2026-12-09, Florian)* Outside an AL workspace `notAlWorkspace` wins over `disabled` (tool and command, also in `off`). `manual`: provider/command/tool behaviour unchanged (the developer's command is the start path); agents never call the tool in `manual` — the agent-text rule is sufficient, **no `manualOnly` state** (OP-1/OS-8 closed). Doctor: `AL MCP start mode: off — level 1 disabled, agents use the DRV engine` (info). New tests appended to the `npm test` script. | none | n | n |
| X-65 | `tools/aproda-vscode-extension/src/agent/readAldcConfigurationTool.ts` (+ `src/alMcp/localSelection.ts` if the block is built there) | `local.alMcp = { "startMode": "auto" \| "manual", "startRequested": <bool> }` (*revised 2026-12-10:* no `off`; the `off` sentence of the guidance text below is dropped, replaced by *"if `al-mcp` tools are absent (e.g. disabled in VS Code), use the DRV engine"*) — always present, also for `noToolkit`/`absent`; guidance text *(revised 2026-12-09, Florian)*: *"`local.alMcp.startMode`: `auto` → use `al-mcp` for interactive single steps; if its tools are missing, call `aprodaag.aproda-aldc/startAlMcp` once per session, on failure use the DRV engine for the rest of the session; `manual` → never start it and never ask; use `al-mcp` tools only if they are visible (the developer started the server), otherwise the DRV engine; `off` → always the DRV engine. The DRV loop always runs through the engine. Never ask the user about `al-mcp`; always report the route."* No running-state claim (no public VS Code API for MCP server state; the agent checks its tool list). | none | n | n |
| X-66 | `skills/skill-aproda-deploy-run-verify/SKILL.md`, `references/build-deploy.md`, `references/triage-patterns.md` | *(revised 2026-12-09, Florian — shrunk by the DEC-3 revision)* Every tool reference qualified (`al-mcp/…`, `ms-dynamics-smb.al/…`, `aprodaag.aproda-aldc/…`), and one clear statement: **"The DRV loop (build → package cache → publish → tests) always runs through the engine, one terminal call. `al-mcp` is used only for interactive single steps outside the loop (build check, build proof, one codeunit ad hoc, ad-hoc publish as Tier 2)."** Route report wording for the silent fallback. Optional M-6 note (terminal auto-approve rule for exactly the engine invocation, opt-in; *decided 2026-12-09, Florian:* must not match invocations carrying Tier-3 switches such as `APRODA_DEPLOY_RUN_VERIFY_FORCE_UPGRADE`) only if Q-28(b) is positive. No agent-led loop, no new modes. | Q-28(b) (M-6 note only) | y | n |
| X-67 | `.github/decisions.aproda.md`, `tools/aproda-sync/aproda-sync.json` | D-53 addendum — *(decided 2026-12-09, Florian)* text of §9 **confirmed** (D-16): (A) start modes, (C) confirmation clarified (no relaxation of D-53 point 4), (D) qualified names; plus (E) M-6 relaxation of point 8, written only if Q-28(b) is positive. Written into `decisions.aproda.md` here (not before). D-7 register rows for every upstream file touched in Wave B (X-50…X-54, X-59, X-60, X-61 `index.js`, X-62, X-69 `README.md` if touched, X-72 if done). `inPlaceEdits`: all these files are already listed (checked 2026-12-09) — no manifest change expected; re-check with `tools/aproda-sync/Test-InPlaceEditsRegister.ps1`. Version / pin changelog row. | Q-28(b) (only whether (E) is written) | y | n (Aproda files) |
| X-68 | `skills/skill-aproda-al-mcp/SKILL.md` | Header: status "phase 3 shipped (extension provider)", remove interim-registration primacy (§9 kept as historical/troubleshooting only, or removed). *(revised 2026-12-09, Florian)* §1/§3: `al-mcp` = interactive single steps only; DRV loop = engine. §3 tiers unchanged (D-53 §8): ad-hoc `al-mcp/al_publish` / `al_run_tests` Tier 2 with VS Code confirmation per call (*Allow once*; Q-28(a) result as background). §4: qualified names; `al_run_tests` = one codeunit per call (Q-27 result recorded, informational). §6 *Session flow by start mode*: `auto` → use; tools missing → `aprodaag.aproda-aldc/startAlMcp` once per session, failure → engine pinned; `manual` → never start, never ask, use the tools only if visible (developer started the server), else engine; disabled in VS Code (tools absent) → engine (*revised 2026-12-10:* no `off`/`disabled`); always report the route; mid-session visibility per L-4c.01 step 5. §8: level-1 failure handling (§4 of this plan); Copilot-harness note per Q-26; optional M-6 note per Q-28(b). | Q-26; Q-28(b) (M-6 note only) | y | n |
| X-69 | Docs: `.github/readme.aproda.md` (inventory, settings table line 108, AL MCP section ~208), `tools/aproda-vscode-extension/README.md` (start mode line 21), `tools/aproda-vscode-extension/CHANGELOG.md`, `.github/CHANGELOG.aproda.md` (upgrade order), `.github/site-profile.aproda.md` (workstation minimum), onboarding walkthrough text in the extension (if it names the start modes), `E-010.rollout.md` (versions, §4 minimum, §7 rollback: `off` replaces "set `manual` and do not start it") | Native disable as the way to switch level 1 off (*revised 2026-12-10:* replaces `off` mode; rollback §7 = disable `al-mcp` in VS Code) and the revised `manual` semantics (never asks), fallback chain, "DRV loop = engine", qualified names, extension minimum `0.4.0` as prose and upgrade order (extension before layer; *decided 2026-12-09, Florian:* no doctor version check). | none *(revised 2026-12-09, Florian)* | y (`*.aproda.md`) | n (`README.md` at repo root only if touched → y) |
| X-70 | `skills/skill-aproda-deploy-run-verify/scripts/**`, `tests/powershell/DeployRunVerify.Tests.ps1` | **Dropped by DEC-3 revision (2026-12-09, Florian)** — no engine modes `preflight`/`verifystate`, no external route `alMcp` in the report; the DRV loop stays one engine call. ID kept for traceability. | — | — | — |
| X-71 | `agents/al-review-subagent.agent.md`, `al-planning-subagent`, `al-architect` | No tool change (read-only roles) — review-only check that their prose uses qualified names. | — | n | y (only if text changes) |
| X-72 | `skills/skill-testing/SKILL.md` | Optional one-line pointer *(revised 2026-12-09, Florian)*: one codeunit ad hoc → `al-mcp/al_run_tests`; several codeunits, suites, phase gates → DRV engine `runonly` / `full`. | none (Q-27 informational) | n | **y** |

---

## 7. Implementation order and gates

*(revised 2026-12-09, Florian)* Q-26 is the only gate for agent tool lists and the X-61 `al-mcp` allow-list. Q-27
gates nothing. Q-28(b) gates only the optional M-6 note.

```text
Step 0  Live brief part 0 (Gustav, Fkh 28.3 = `…-dev2-deployment`, decided 2026-12-09, Florian):
        L-4c.01 (Q-26 + tools/list) — gate · L-4c.03 (Q-28 a informational, b → M-6) · L-4c.02 (Q-27, optional, low priority)
        → evidence file; decision tables §3 applied; plan/spec updated

Step 1  independent of step 0 (may run in parallel):
        X-65 (start mode exposure `auto`/`manual`, revised guidance) → S-4c.10, npm test
        (X-64 / S-4c.4…S-4c.9 dropped 2026-12-10 — no `off` mode)
        X-61 rule skeleton (qualification + al_getdiagnostics + ms-dynamics-smb.al allow-list) → S-4c.1, S-4c.11, S-4c.12
        X-56 (qualify DRV build-route names) · X-66 (names + "DRV loop = engine" statement, without M-6)
        X-58 · X-59 (names only) · X-69 (start modes, docs)

Step 2  after Q-26:  X-50, X-51, X-52, X-53, X-54 (tools lists, DEC-1/2/3/5 wording), X-68 (incl. §6 session flow),
                     X-61 `al-mcp/*` allow-list (tools/list from L-4c.01), X-72 (optional)
                     → S-4c.3, S-4c.13
                     → live part 1: L-4c.1, L-4c.3, L-4c.5, L-4c.6
                     → live part 2: L-4c.2, L-4c.4, L-4c.7, L-4c.9

Step 3  after Q-28(b) (D-53 addendum already confirmed, decided 2026-12-09, Florian):
        optional M-6 note in X-66, X-68 §8, X-59 → L-4c.8 (incl. the M-6 check if adopted)
        → MOOT 2026-12-10: Q-28(b) negative, M-6 not adopted; L-4c.8 runs without the M-6 check

Step 4  X-62 catalogs, X-67 addendum (A, C, D; E not written — M-6 not adopted) + register rows + version row, X-69 release
        notes, X-60 (if E-009 done)
        → S-4c.2 (validator baseline), aldc-validate compliant; phase 4c review

Step 5  Releases (§11): extension first, then the layer.
```

Everything except the agent tool lists (step 2) and the M-6 note (step 3) can be implemented and reviewed before
step 0. *(decided 2026-12-09, Florian)* The D-53 addendum is confirmed (D-16); X-67 writes it into
`decisions.aproda.md` before the layer release (step 5).

---

## 8. DEC-4 — mechanisms for "no repeated confirmation"

*(revised 2026-12-09, Florian)* **Requirement.** After the once-per-spec environment acknowledgement, the DRV loop
(publish and tests on that environment) runs without a further confirmation per iteration; Tier 3 keeps an explicit
human step that no prior approval bypasses. **Chosen design: M-3** — the loop is one engine terminal call, so there is
nothing to re-confirm per step. M-1, M-2, M-4, M-5 are not needed.

| # | Mechanism | Status |
|---|---|---|
| M-1 | Session approval of `al-mcp/al_publish` / `al_run_tests` + agent rule | **Rejected** — not needed (the loop does not use `al-mcp`); a session approval would also cover Tier-3 parameters. Ad-hoc Tier-2 calls keep *Allow once*. |
| M-2 | Tier 3 forced through the engine while Tier 2 runs on `al-mcp` | **Absorbed** — Tier 3 always goes through the engine with explicit HITL anyway (`forceUpgrade` on explicit request, `Recreate` never, foreign target only after a new selection + acknowledgement). |
| M-3 | **Engine publish** — the whole DRV loop as one engine terminal call | **Chosen.** Tier 3 stays in the engine; no MCP session approval; publish chain unchanged and tested; at most one terminal prompt per engine run (none with M-6). |
| M-4 | Guarded extension wrapper tool (`publishAcknowledged`) | **Rejected** — second publish path ("wrapping proxy" pattern rejected in D-53). |
| M-5 | Settings-based auto-approve for selected MCP tools | **Rejected** — workspace-wide, not tied to the acknowledgement, not parameter-aware. |
| M-6 *(new)* | **Terminal auto-approve rule for exactly the engine invocation** (`chat.tools.terminal.autoApprove` or its current name), opt-in per developer | **Not adopted** — Q-28(b) negative 2026-12-09/10 (rule syntax accepted, no effect: VS Code's default deny for `Invoke-Expression` / `iex` wins); no M-6 note in X-66, X-68 §8, X-59; no addendum part (E). *Original condition:* **Relaxation accepted, adoption conditional on Q-28(b)** *(decided 2026-12-09, Florian; D-16 confirmation given in advance)*. Adopted only if a rule can match exactly `Invoke-AprodaDeployRunVerify.ps1` invocations and chained/other commands still prompt. Tier-3 switches (`APRODA_DEPLOY_RUN_VERIFY_FORCE_UPGRADE` etc.) are never auto-approved: the rule must not match invocations carrying them; if not expressible, M-6 is limited to a pattern that cannot match them, else dropped (§3.3). Then documented as an opt-in in X-66, X-68 §8, X-59 and as addendum part (E); never a default, never shipped as a workspace setting by the layer. |

**Verification:** `L-4c.7` (one engine call, no per-iteration prompt beyond the acknowledgement), `L-4c.8` (second
iteration, Tier 3, foreign target; M-6 if adopted).

---

## 9. D-53 addendum (**reduced 2026-12-09; confirmed by Florian 2026-12-09 (D-16)**) — to be written into `decisions.aproda.md` in X-67

*(decided 2026-12-09, Florian)* Text below confirmed as is (A, C, D, plus conditional E). It is **not** written into
`decisions.aproda.md` yet; X-67 does that (E only if Q-28(b) is positive). **Q-28(b) was negative (2026-12-09/10)
→ (E) is not written**; the addendum consists of (A), (C), (D) and then relaxes no D-53 point.

> **Addendum 2026-12-xx (E-010 Wave B; confirmed by Florian 2026-12-09, D-16).** *(A)–(D) do not relax D-53 point 4
> or point 8; they extend point 9. (E), if written, relaxes point 8.* *(revised 2026-12-09, Florian)*
>
> *[Revised 2026-12-10, Florian: (A) is written without `off` — modes `auto` | `manual`; level 1 is switched off with
> VS Code's native MCP server control (Disable Globally / Workspace); the `off`/`disabled` sentences and the
> "older extension maps `off`" clause below are dropped.]*
>
> (A) **Start modes.** `aprodaAldc.alMcp.start` = `auto` | `manual` | `off`. `auto`: the extension starts level 1;
> an agent whose `al-mcp` tools are missing may call `startAlMcp` once per session, then pins level 2 on failure.
> `manual`: neither extension nor agents start level 1; agents use it only if the developer started it. `off`: the
> provider returns no definition, *Start* / `startAlMcp` return `disabled` (outside an AL workspace `notAlWorkspace`
> takes precedence). No mode asks the user; the route is always reported. `#aldcConfiguration` exposes
> `local.alMcp.startMode`. Requires Aproda extension ≥ `0.4.0` (an older extension maps `off` to `auto`).
>
> (B) *Removed by the DEC-3 revision (2026-12-09): the DRV loop stays on the engine (point 4 unchanged).*
>
> (C) **Confirmation (point 8 unchanged, clarified).** The environment acknowledgement is given once per spec; the DRV
> loop is one engine call and therefore needs no further confirmation per iteration. Ad-hoc `al-mcp` Tier-2 calls keep
> the VS Code confirmation per call. Tier 3 (`Recreate`, `forceUpgrade`, a foreign target) runs only through the engine
> with explicit HITL: `forceUpgrade` on explicit request, `Recreate` never, a foreign target only after a new
> selection and acknowledgement. Terminal auto-approve of the engine call: see (E).
>
> (D) **Qualified tool names and level-1 scope.** Agents, skills, prompts and docs name every tool with its server or
> extension; `aldc-validate` rule `agentToolNames` checks frontmatter. Fallback chain: `al-mcp` → DRV engine →
> `ms-dynamics-smb.al/al_build` (last resort). `al-mcp` serves interactive single steps only (build check, build
> proof, one codeunit ad hoc, ad-hoc publish as Tier 2, package dependencies, page inspection). Dredd may use
> `al-mcp/al_compile`.
>
> (E) *[Written only if Q-28(b) is positive.]* **Terminal auto-approve for the engine call (M-6) — relaxes point 8.**
> A developer may opt in to one VS Code terminal auto-approve rule that matches exactly the DRV engine invocation
> (`Invoke-AprodaDeployRunVerify.ps1`, SRP-safe form); chained or other commands still prompt. The rule never matches
> an invocation carrying a Tier-3 switch (e.g. `APRODA_DEPLOY_RUN_VERIFY_FORCE_UPGRADE`); where the pattern syntax
> cannot express that exclusion, only patterns that cannot match such invocations are documented. Never a layer
> default, never shipped as a workspace setting. The once-per-spec acknowledgement and Tier-3 HITL are unchanged.
>
> **Does not relax** D-53 points 1–7, D-39, D-43, or the compiler-error rule; point 8 is relaxed only by (E), if
> written. **Touches.** Agents (X-50…X-54),
> `skills/skill-aproda-deploy-run-verify/SKILL.md` + references (names, scope statement), `skills/skill-aproda-al-mcp/SKILL.md`,
> `skills/skill-aproda-aldc/SKILL.md`, `docs/copilot-reference.md`, `tools/aldc-validate/index.js`, `aldc.yaml`,
> Aproda extension (`package.json`, `src/config.ts`, `src/alMcp/**`, `src/agent/**`), catalogs, D-7 register.

---

## 10. Risks

*(revised 2026-12-09, Florian)* R-2, R-4, R-5 resolved by the DEC-3/DEC-4 revision (the DRV loop stays on the
engine); R-7 and R-11 rewritten/added for the revised start modes. *(decided 2026-12-09, Florian)* R-9 resolved
(container dev2); R-1 mitigation unchanged (upgrade order, no doctor version check).

| # | Risk | Mitigation |
|---|---|---|
| R-1 | ~~Mixed versions: an extension < `0.4.0` reads `off` as `auto` and starts the server.~~ **Resolved 2026-12-10** (no `off` mode). Remaining: an older extension exposes no `local.alMcp`. | Layer release notes: upgrade order (extension first); doctor of the new extension reports the mode; `#aldcConfiguration` without `local.alMcp` → agents treat the mode as `manual` (never call `startAlMcp`) and say so *(revised 2026-12-10)*. No doctor check of the extension version *(decided 2026-12-09, Florian)*. |
| R-2 | ~~Session approval of `al_publish` also approves Tier-3 parameters (DEC-4).~~ | **Resolved by DEC-3/DEC-4 revision** — no session approval in the loop; ad-hoc Tier-2 calls keep *Allow once*; Tier 3 only through the engine. |
| R-3 | ~~Q-26 negative: Copilot harness does not resolve `al-mcp/*` / `aprodaag.aproda-aldc/*`.~~ | **Resolved** — Q-26 positive 2026-12-09/10 (both forms resolve in both harnesses). |
| R-4 | ~~B-full on a future AL version reports success for an incomplete multi-codeunit run.~~ | **Resolved by DEC-3 revision** — suites never run through `al-mcp/al_run_tests`; the engine's completeness rule (Q-13) applies. |
| R-5 | ~~Agent-led loop drifts from the engine (two loop implementations).~~ | **Resolved by DEC-3 revision** — one loop implementation (engine). |
| R-6 | Stale package cache on level 1 (Q-2). | `Update-AprodaAlPackageCache` mandatory before every `al-mcp` Test build; `L-4c.4`. |
| R-7 | *(revised)* `manual` users never get level 1 unless they start it themselves; users who disabled `al-mcp` in VS Code never get level 1. | Intended (DEC-1); doctor and `#aldcConfiguration` make the mode visible; the route is always reported. |
| R-8 | Upstream merge load: five agents + `copilot-reference.md` + `aldc-validate` edited in place. | All already in `inPlaceEdits`; D-7 rows; keep edits additive (tools entries + one boundary block). |
| R-9 | ~~Base and Test `launch.json` in Gustav point to different Fkh containers (`…-dev2-deployment` vs `…-dev-deployment`).~~ | **Resolved** *(decided 2026-12-09, Florian)* — target is `…-dev2-deployment` for Base and Test; the tester sets the selection to the dev2 configuration and checks it resolves to dev2 before step 0; Test is never published to `…-dev-deployment`; recorded in the evidence. |
| R-10 | X-60 depends on E-009. | Skip and record if E-009 is not done. |
| R-11 | *(new)* `manual` users who start `al-mcp` mid-session get mixed routes (engine for earlier steps, `al-mcp` for later single steps). | Acceptable: each answer reports its route; the DRV loop is engine-only in every mode, so loop results never mix routes. |
| R-12 | ~~*(new)* M-6 terminal auto-approve rule over-matches (approves a chained command or a Tier-3 invocation).~~ | **Resolved** — M-6 not adopted (Q-28(b) negative 2026-12-09/10). |
| R-13 | *(new 2026-12-10, F-2)* Test's first launch configuration is `…-dev-deployment` (starter warns `FIRST_CONFIG_DIFFERS Test`); a Test `al_publish` / `al_run_tests` without the full bundle would hit the wrong container. | X-50/X-53/X-68: every Test call passes the full dev2 bundle (C-2); never rely on the first launch configuration. |
| R-15 | *(new 2026-12-10, DEC-1 revised)* Not measured whether VS Code's `workbench.mcp.startServer` (issued by the extension's `auto` start and by `startAlMcp`) starts a natively disabled server, and whether the native disable also applies to the Copilot window (R-14). `startAlMcp` reports `started` without knowing whether anything started. | Agents decide by their tool list, not the `startAlMcp` result (tools still absent → engine pinned). Observe incidentally in live part 1; if the native disable is bypassed, reopen DEC-1 (reintroduce a guard or `off`). |
| R-14 | *(new 2026-12-10)* The Copilot window's `al-mcp` calls do not appear in the VS Code `al-mcp` output log → an unidentified separate `al-mcp` instance serves that harness (approval persisted across reload there). | Open — identify the instance before or during live part 1; until then route reporting and diagnostics for Copilot sessions name "Copilot harness instance" and do not point to the VS Code output panel. |

---

## 11. Release / rollout note

- **Extension:** `0.3.2` → **`0.4.0`** (*revised 2026-12-10:* only the new `local.alMcp` block of X-65 — no new setting
  value, no new control state; minor vs patch bump decided at release). CI-gated tag
  `vscode-ext/v0.4.0` per `tools/aproda-vscode-extension/README.md` release section; `CHANGELOG.md` entry; README
  start-mode line.
- **Layer:** next free revision at release time (*revised 2026-12-14:* `1.2.0_aproda.20`, together with E-013; `.19` never released). E-010 phases 2–4b
  (`skill-aproda-al-mcp`, DRV `altool` routes, extension provider ≥ `0.3.0`) ship with `1.2.0_aproda.18`
  (go-live 2026-12-09). *(revised 2026-12-11)* Wave B and Wave C ship **together** in this one layer release
  (Wave C §9 step 5, §11); extension 0.4.0 also carries the Wave C *Apply Toolkit* preview (Wave C W-15).
  `.github/CHANGELOG.aproda.md`
  states the upgrade order: *install the Aproda ALDC extension 0.4.0 or newer before applying this layer*. There is
  no machine-checked minimum (only prose, as in `.18`); *(decided 2026-12-09, Florian)* a doctor warning for the
  minimum extension version is not planned.
- **Order:** extension `0.4.0` released → layer released. A project on the new layer with an older extension: agents
  see no `local.alMcp`, treat it as `manual` (R-1; revised 2026-12-10).
- **`E-010.rollout.md`** must be updated in X-69: versions in §1/§4 (`0.2.2` → `0.4.0`), rollback §7 ("set
  `manual`" → "disable `al-mcp` in VS Code: *Customizations → MCP Servers → Disable (Globally/Workspace)*"),
  communication §8 (two modes + native disable). *(revised 2026-12-10)*
- **Gustav during implementation:** `aprodaAldc.channel = branch`, `branchName = feature/e010-wave-b`; extension via
  local `npm run package` VSIX.
