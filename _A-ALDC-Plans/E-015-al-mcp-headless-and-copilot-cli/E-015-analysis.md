# E-015 — al-mcp headless hardening and GitHub Copilot CLI portability

> **Status:** Analysis only — nothing built. Starting point for later work.
> **Date:** 2026-12-14 · **Branch at analysis time:** `feature/e010-wave-b` (after `bc26ad5`)
> **Origin:** follow-up of E-010 Wave B ([`../E-010-al-mcp-integration/`](../E-010-al-mcp-integration/)); read-only
> audit by a subagent on 2026-12-11. Findings were not re-verified line by line; line numbers marked `~` are approximate.
> **Governing decisions:** D-53 (+ addenda), D-16 (steward guardrail — several fixes touch the Aproda layer and need
> explicit confirmation), D-57 (no config file for the engine target).

## 0. Prerequisite

**First merge the current ALDC `main` branch from Javier Armesto (upstream) into the fork.** Upstream already contains
something related to GitHub Copilot CLI; the CLI part of this item (§4) must build on it instead of duplicating it.
Re-check the gaps below against the merged state before starting.

## 1. Core purpose of the al-mcp integration (owner statement)

1. **Explicit target** — chosen by parameter or the `aldc.local.json` selection; no dependency on the focused editor,
   the open file or the active workspace folder.
2. **No `launch.json` configuration pick** — no interactive "select a configuration"; controlled by parameter or
   `aldc.local.json`.
3. **Usable headless / autonomously** while the user is away.

Out of scope: the per-call tool approval (*Allow Once*). It is a harness / permission setting (e.g. "allow all",
assisted permissions, pre-set tool permissions), not a property of the integration.

## 2. Verdict per core property

| Property | Verdict | Residuals |
|---|---|---|
| (1) Explicit target | **Largely delivered.** Target from `aldc.local.json` (`launchProject` + `launchConfig`); endpoint read live by exact configuration name from `<launchProject>/.vscode/launch.json` in both `localSelection.ts` and `AprodaAlTarget.ps1` (~239-285, bundle 400-419). No focused editor, "first" folder or window state on the path. DRV engine reads the same selection (`AprodaDeployRunVerify.psm1` ~128-180) and throws `TARGET_SELECTION_<STATE>`. | Fields outside the 5-field bundle (`environmentType`, `company`, `projectPath`) fall back to altool's merge from the project's **first** `server` configuration (Q-1, Wave B F-2). Server registration depends on the workspace-folder set (`isAlWorkspace`, exactly one repo with `aldc.yaml`). |
| (2) No config pick | **Delivered in code, not yet in the instructions.** The only QuickPick (`resolveTargetRepo`) is init-only. | Instructions still say "ask which launch.json environment"; `prompts/al-build.prompt.md` routes build/publish through the editor-bound `ms-dynamics-smb.al` tools. |
| (3) Headless | **Mostly delivered.** Starter runs `-NonInteractive`, empty env, no UI; with a complete bundle a call is host-independent (Q-21, 10/10). | Engine `Get-Credential` hangs in an agent terminal; target warnings delay the server start by up to 30 s; guidance says "ask the user" without an autonomous fallback; `useInteractiveLogin` / `al_auth_login` not forbidden; MCP trust dialog and once-per-spec acknowledgement must happen before the user leaves. |

### Finding: the "unknown `al-mcp` instance" (Wave B open point)

It is the Copilot runtime embedded in VS Code (`copilot-runtime.exe --headless --stdio`, child of `Code.exe`). It
starts its **own** copy of the starter (pwsh → altool) with the same arguments as the VS Code–hosted instance. This
explains why those calls were missing from the VS Code al-mcp log and why their approval survived a window reload.
That instance is **not** restarted on a target or credential change (the provider version hash only triggers the VS
Code host). The rule "only the VS Code–hosted server" (`skill-aproda-al-mcp/SKILL.md` :21, :128) no longer matches
reality.

## 3. Gaps

| # | Location | Sev | Gap | Fix |
|---|---|---|---|---|
| 1 | `AprodaAlTarget.ps1` 400-419; `skill-aproda-al-mcp/SKILL.md` §4 ~68 | **major** | Bundle has 5 fields; `environmentType`, `company`, `projectPath` come from the first launch configuration / `MergeFromLaunchJson` (Wave B F-2). | Extend the bundle with `environmentType` (from the configuration, else `OnPrem`), `projectPath`, `company`; make `projectPath` mandatory for `al_publish` and `al_run_tests`. |
| 2 | `Start-AprodaAlMcp.ps1` ~118-127; `Test-AprodaAlFirstConfiguration` 504-533 | major | Starter env exports URL, instance, port, user/password only — not tenant, auth, environment type. `FIRST_CONFIG_DIFFERS` ignores tenant and `environmentType`. | Export the remaining fields altool supports; include tenant and `environmentType` in the comparison. |
| 3 | `skill-aproda-al-mcp/SKILL.md` :21, :128; Wave B evidence | **major** | "Only the VS Code–hosted server" contradicts the copilot-runtime instance (§2 finding). | D-53 addendum (D-16): "any host, complete bundle mandatory" (Q-21). Document restart/kill of the runtime-hosted instance after a target or credential switch. |
| 4 | `prompts/al-build.prompt.md` :5, 20-44 | major | Build/publish via `ms-dynamics-smb.al/al_build` and `al_publish` (editor-bound, pick their own configuration). | **Point to the existing tool hierarchy instead of restating a route** (see §3.1). |
| 5 | `AprodaDeployRunVerify.psm1` ~1626-1652 (D-43 retry) | major | On a credential-store miss and on AuthFailure retry it calls `Get-Credential`; fails fast only if `[Console]::IsInputRedirected` — an agent terminal is a pty, so it hangs. | Non-interactive switch (parameter or env, e.g. `APRODA_DRV_NONINTERACTIVE`) that throws on store miss and AuthFailure; agents set it. |
| 6 | DRV `SKILL.md` :13, 45, 86; `al-developer.agent.md` :98; `al-conductor.agent.md` :247 | minor | "Ask which launch.json environment" conflicts with the `aldc.local.json` selection. | Reword: "the confirmed `aldc.local.json` selection; acknowledge once per spec". |
| 7 | `readAldcConfigurationTool.ts` ~91 (`alMcpGuidance`) | minor | "Absent / invalid / stale → ask the user" stalls an unattended run. | Add: "no user available → Tier 1 only, skip Tier 2, report the state". |
| 8 | `skill-aproda-al-mcp` tiers; `aldc.yaml` ~256 | minor | `useInteractiveLogin`, `al_auth_login` / `al_auth_logout` (device code / browser) not forbidden. | Forbid in the skill or omit from agent tool lists; require `useInteractiveLogin:false`. |
| 9 | `al-developer`, `al-implement-subagent`, `al-triage` frontmatter; DRV route 5 | minor | Agents hold `ms-dynamics-smb.al/al_downloadsymbols` (editor/config-bound), not `al-mcp/al_downloadsymbols`. Route 5 (`scope:"current"`) follows the focused editor. | Add and prefer `al-mcp/al_downloadsymbols`; drop route 5 or restrict it to interactive sessions. |
| 10 | `provider.ts` ~214-250 | minor | Target-warning notifications wait up to 30 s before a build-only start. | Skip the wait when no window is focused, or make it configurable. |
| 11 | `alWorkspace.ts` :6-7; `gitRoot.ts` ~127-150 | minor | No server unless `app.json` is at a workspace-folder root and the repository is unambiguous. | Accept the configured `launchProject` paths, or report the reason in `aldcConfiguration`. |
| 12 | `al-planning-subagent.agent.md` :49-50 | minor | References nonexistent tools (`al_get_package_dependencies`, `al_download_source`). | Use `al-mcp/al_getpackagedependencies`. |
| 13 | D-53 HITL / trust | info | Once-per-spec acknowledgement and the first MCP trust dialog are deliberate gates. | Document "acknowledge before leaving" for autonomous runs. |

### 3.1 Gap 4 — reference the hierarchy, do not restate it

The prompt should not hard-code "al-mcp for build, engine for publish". The order already exists and has one owner:
[`skills/skill-aproda-deploy-run-verify/SKILL.md`](../../skills/skill-aproda-deploy-run-verify/SKILL.md) →
*Build route — order of preference* (level 1 / tiers owned by `skill-aproda-al-mcp`):

| # | Build route (single step) | Headless? |
|---|---|---|
| 0 | `al-mcp/al_build {projectPath, onlyErrors}` per app (Base → `Update-AprodaAlPackageCache` → Test) | yes |
| 1 | DRV engine `buildonly` (`altool compile`, fallback `alc.exe`) | yes |
| 2 | `alc.exe /project:` | yes |
| 3 | `altool workspace compile` (documented, not verified on this estate) | yes |
| 4 | `ms-dynamics-smb.al/al_build {"scope":"all"}` — last resort | editor-bound |
| 5 | `ms-dynamics-smb.al/al_build {"scope":"current"}` — single-project workspace only | editor-bound (focused editor) |

Publish / test: **DRV loop always via the engine** (one call). Ad-hoc single steps: `al-mcp/al_publish` /
`al_run_tests` (Tier 2, complete bundle) → engine fallback (`skipbuild` also runs the tests; `runonly` for tests).
`ms-dynamics-smb.al/al_publish` is not used by agents. Switch route only on an **invocation failure**, never on a
compile error / red test / `PublishFailed`.

Fix for `al-build.prompt.md`: replace the editor-tool steps with a pointer to these two skills plus "report the route
that ran"; editor tools appear only as the labelled last resort (route 4). Same principle for every other text that
names a route: point to the hierarchy, do not copy it.

## 4. Portability to GitHub Copilot CLI

**Answer:** yes — the target-resolution and headless advantages carry over, once the minimal steps below are done. The
convenience layer stays VS Code–only.

| Harness-neutral (reusable as is) | VS Code–specific |
|---|---|
| `altool launchmcpserver --transport stdio` | `registerMcpServerDefinitionProvider` + gating (`isAlWorkspace`, start modes `auto`/`manual`, version hash, restart on selection/credential change) |
| `Start-AprodaAlMcp.ps1` (finds altool via `Find-AprodaAlTool`; `-AlExtensionPath` optional) | File watchers |
| `AprodaAlTarget.ps1` (`Get-/Set-AprodaAlLocalSelection`, `Get-AprodaAlTargetBundle`) | LM tools `aldcConfiguration` / `startAlMcp` → `alMcpGuidance` and `local.targetBundle` delivery |
| `aldc.local.json`, Fkh DPAPI credential store, DRV engine | Notifications, select-target QuickPick, credential-store UI |
| Evidence: the embedded Copilot runtime already launches this starter unchanged; Q-26 measured `al-mcp/` names resolving in the CLI harness | Trust dialog and *Allow Once*; `-AlExtensionPath` from the running AL extension |

**Assumptions about Copilot CLI** (to verify, ideally against what upstream `main` already ships — §0): reads stdio
servers from `~/.copilot/mcp-config.json` (possibly a repo-level file) with command/args/cwd; does not expand
`${workspaceFolder}`; does not send MCP roots.

**Gaps:** no CLI config entry exists; no `aldcConfiguration` equivalent (no guidance, bundle, start mode); no automatic
restart after a target/credential switch; the skill forbids non-VS Code hosts (gap 3); parameterless Tier 2 calls fail
(Q-20 — acceptable, fail-safe once the complete bundle is mandatory).

**Minimal steps:**

1. Stdio entry: command `pwsh`, args `-NoProfile -NonInteractive -Command "& ([ScriptBlock]::Create((Get-Content -LiteralPath '<repo>\.github\skills\skill-aproda-al-mcp\scripts\Start-AprodaAlMcp.ps1' -Raw))) -RepositoryRoot '<repo>' -SkillRoot '<repo>\.github\skills\skill-aproda-al-mcp'"` — absolute paths, one entry per repository.
2. D-53 addendum (D-16): "any host; complete bundle + `projectPath` mandatory" (requires gap 1).
3. Neutral read path: a PowerShell `Get-AprodaAlConfiguration` (or the documented SKILL §2 fallback) emitting the same
   `local` block and guidance text; skills point to it when `aldcConfiguration` is unavailable.
4. CLI semantics: always started (no start modes, no `startAlMcp`); restart the CLI session after changing
   `aldc.local.json` or the credential.
5. Engine: no change apart from the non-interactive credential switch (gap 5).

## 5. Suggested order

1. §0 upstream merge; re-check gaps against it.
2. Gap 1 + 2 (complete bundle) — fixes Wave B F-2 and prepares the CLI.
3. Gap 3 (D-53 addendum "any host") — D-16 confirmation.
4. Gap 4 (prompt points to the hierarchy) + gap 6 wording.
5. Gap 5 (engine non-interactive switch) + gap 7/8 (autonomous fallback, no interactive login).
6. §4 CLI steps; then minor gaps 9-13.
