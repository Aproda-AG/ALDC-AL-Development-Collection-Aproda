# E-013 — Switch the Aproda ALDC fork and BCQuality-Aproda to private repositories

> **Status:** Analysis, revision 2 — nothing changed yet. No backlog entry in
> [`extension-ideas-and-todos.md`](../../.github/extension-ideas-and-todos.md) and no row in
> [`_A-ALDC-Plans/README.md`](../README.md) yet (phase 0 of the runbook).
> **Date:** 2026-11-17 · **Layer:** `1.2.0_aproda.18` · **Extension:** `0.3.2`
> **Scope:** `Aproda-AG/ALDC-AL-Development-Collection-Aproda` (**ALDC**) and `Aproda-AG/BCQuality-Aproda` (**BCQ**).
> **Guardrail:** every edit to `.aproda.*` / `skill-aproda-*/` listed here falls under D-16
> (`instructions/aproda-aldc-steward.aproda.instructions.md`, apply manually in the fork).

## 0. Decision log

> **Implemented 2026-12-14:** merged to `aproda` via PR #8 and folded into `feature/e010-wave-b`; ships as extension 0.4.0 + layer `1.2.0_aproda.20` together with E-010 Wave B + C (open: PR `feature/e010-wave-b` → `aproda`, manual release dispatch). D-56; extension 0.3.4 (ships as 0.4.0 together with E-010 Wave B + C)
> with G-1, G-2, G-3, G-4, G-6, G-7 (+ tests); W-1/W-2 (`workflow_dispatch` only, typed version, `environment:`
> removed); release skill, readme, onboarding, extension/sync READMEs, `docs/bcquality.md`; `aldc.yaml`
> `1.2.0_aproda.19` (ships as `1.2.0_aproda.20` together with E-010 Wave B + C); `CHANGELOG.aproda.md`; backlog E-013. Not done: G-8…G-10, W-6, S-9 on BCQ, the two Environments
> in the repo settings (unused after W-1/W-2, delete after merge).
>
> **Status 2026-12-14 (measured live):**
> - Done:
>   - S-9 on ALDC.
>   - Child fork no longer attached (ALDC `forks_count` 0), so *Leave fork network* is unblocked. **But** the owner
>     *detached* it instead of deleting it. `MarekDanowski/ALDC-AL-Development-Collection-Aproda` is now a
>     standalone **public** repo (anonymous 200) whose `aproda` is at `e3e318a9` (2026-09-24), more recent than its
>     previous copy.
> - Not done:
>   - ALDC and BCQ are still public forks.
>   - G-1…G-7 are on no branch (`aproda` 0.3.2, `feature/e010-wave-b` 0.4.0, `feature/configure-settings-branch-channel` 0.3.3).
>   - W-1/W-2: both workflows still have `environment:` and no `version` input.
>   - S-9 on BCQ.
> - **New:** the branch ruleset *Branch Protection* was `disabled` from 2026-12-08 and has been **re-enabled
>   2026-12-14 13:23** (PR + 1 approval from `dev-platform-admins`, no deletion, no force-push). Bypass `always`
>   for one user (the maintainer) remains, so the PR requirement does not apply to that user's own changes.
> - **Refined 2026-12-14 (Q2):** release workflows become **`workflow_dispatch` only** (no `push` trigger, no
>   automatic validation run on merge). See §4.2.

| # | Question | State | Answer |
|---|---|---|---|
| Q1 | How to leave the fork network | **Decided 2026-11-18** | Keep the repo and its URL (managed cache, extension and `aldc.yaml` point at it). No GitHub Support. The child-fork owner deletes his fork, then self-service *Leave fork network* (way B, §4.1), then private. BCQ: self-service, nothing to lose |
| Q2 | Release gate replacement | **Decided 2026-11-18** | Releases only by manual dispatch from `aproda` with typed version confirmation. Who: variant **A** — everyone with **write** (= `BC-TechBoard`, `Dev-Platform-Admins`, org owners); no `RELEASE_APPROVERS` list (§4.2) |
| Q3 | Read access | **Decided 2026-11-17** | Team `bc-developers` (BC-Developers, 35 members) gets **Read** on ALDC and BCQ |
| Q4 | Make BCQ private too | **Decided 2026-11-17** — yes | Analysis §5 |
| Q5 | Upstream contributions / upstream updates | Proposal §6 + §7 | Updates: `🔄 Update from Upstream` workflow + script (PR-based, not direct push). Contributions: optional separate public contribution fork |

## 1. Verdict

Neither repository can simply be switched in the settings. Four blockers must be solved first, and six
extension/CI gaps must ship before the switch so that ~25 production machines keep receiving updates.

| # | Finding | Severity |
|---|---|---|
| B-1 | Both repos are **forks of public repositories** (ALDC → `javiarmesto/ALDC-AL-Development-Collection`, BCQ → `microsoft/BCQuality`). GitHub: *"You cannot change the visibility of a fork by itself."* Both must leave their fork network first. | Blocker |
| B-2 | ALDC has a public child fork (`MarekDanowski/ALDC-AL-Development-Collection-Aproda`), which blocks the self-service *Leave fork network*. BCQ has none. | Blocker (ALDC) |
| B-3 | Both ALDC release workflows rely on **Environment required reviewers**, which on the org's **GitHub Team** plan are *"only available for public repositories."* Without a replacement, a version bump on `aproda` releases to all machines without approval (D-25 broken). | Blocker |
| B-4 | Read access for consumers: only `bc-techboard` (push) and `dev-platform-admins` (maintain) have explicit access to both repos. Resolved by Q3, plus an OAuth-app policy check (§4.3). | Blocker until §4.3 done |
| G-1…G-6 | Extension and fork CI assume anonymous read access (details §8.1/§8.2). | Must ship before the switch |
| — | PowerShell sync engine and fleet scripts (`tools/aproda-sync/**`) have **no network access**. Consuming projects hold **no runtime reference** to either repo URL; `bcquality-evidence.yaml` is **not** shipped to projects (only a `neverTouchExceptions` entry, no include — [aproda-sync.json](../../tools/aproda-sync/aproda-sync.json) line 176; absent in 4 checked project repos). Agents read BCQuality from the local clone. | Unaffected |

## 2. Measured facts (2026-11-17)

| Fact | ALDC | BCQ |
|---|---|---|
| Visibility / parent | public fork of `javiarmesto/ALDC-AL-Development-Collection` (MIT) | public fork of `microsoft/BCQuality` (MIT) |
| Size | 12,852 KB | 517 KB |
| Child forks | 1 — `MarekDanowski/…`, public, created/last push 2026-09-01, owner is an org member | 0 |
| Issues / PRs | 5 issues (2 open), 2 PRs | 0 |
| Releases / tags | 16 releases; VSIX assets on `vscode-ext/v0.1.1 … v0.1.7` | none |
| Branches | `aproda` (default), `main`, `gh-pages`, 3 feature/recovery | `main` |
| Divergence vs upstream `main` | 175 ahead / **235 behind**; upstream changed ≥ 5 files under `.github/workflows/` since `basePin` | 3 ahead (2 added files under `custom/knowledge/style/`) / **175 behind** (last Aproda commit 2026-06-23); upstream changed ≥ 7 workflow files |
| Teams | `bc-techboard` push, `dev-platform-admins` maintain | same |
| Environments | `aproda-layer-release`, `aproda-vscode-extension-release` (1 required reviewer each) | none |
| Ruleset | "Branch Protection" on default branch + `main`: no deletion, no force-push, PR with 1 approval incl. team `dev-platform-admins`; bypass: 1 user, `always` | none |
| Pages | not enabled; but `gh-pages` branch exists (MkDocs deploy 2026-09-15) | not enabled |
| Actions | 8 runs / 30 days; `default_workflow_permissions: write`, `can_approve_pull_request_reviews: true` | 2 upstream validation workflows |
| Secrets / variables / webhooks | none | — |
| Secret scanning | disabled | disabled |

| Org fact | Value |
|---|---|
| Plan | `team` |
| Forking private repos | disallowed (`members_can_fork_private_repositories: false`) |
| Public repo creation by members | allowed |
| Team `bc-developers` | 35 members; 16 of 51 org members are not in it |
| Maintainer (`Flobi-Wan-Kenobi`) | org role **member**, repo role **admin** on ALDC and BCQ |
| Not readable with the maintainer token | org base permission, *"Allow members to change repository visibilities"*, OAuth app policy, GitHub App installations — **org owner must check** |

## 3. Where the repositories are reached over the network

| Path | Repo | Mechanism | Credential | Private-ready? |
|---|---|---|---|---|
| Layer release check | ALDC | `git ls-remote --tags` — [version/service.ts](../../tools/aproda-vscode-extension/src/version/service.ts) `readAvailableReleaseTag` | GCM, `GIT_TERMINAL_PROMPT=0` | Only if credential stored — G-2 |
| Layer channel tip (`edge`/`branch`) | ALDC | `git ls-remote` — same file, `readRemoteSha` | GCM | Auth failure reads as silent `unavailable` — G-2 |
| Managed cache — first clone | ALDC | `git clone --no-checkout` — [layerSource.ts](../../tools/aproda-vscode-extension/src/source/layerSource.ts) `cloneManagedCache` | GCM, falls back to a sign-in terminal | Yes |
| Managed cache — refresh | ALDC | `git fetch --tags --prune` — same file, line 82 | GCM, **no fallback** | **No** — G-1 |
| Extension update check | ALDC | `git ls-remote --tags` — [extensionUpdate/service.ts](../../tools/aproda-vscode-extension/src/extensionUpdate/service.ts) line 25 | GCM | Partly — G-3 |
| Extension VSIX download | ALDC | REST `releases/tags/…` + asset — same file, lines 53–66 | VS Code GitHub session (`repo`) | Yes |
| Onboarding guide | ALDC | browser link — [package.json](../../tools/aproda-vscode-extension/package.json) line 247 | browser login | Yes (members only) |
| BCQuality install / update | BCQ | `git clone` / `git pull --ff-only` — [bcquality/install.ts](../../tools/aproda-vscode-extension/src/bcquality/install.ts) lines 11, 32, 34 | GCM, `GIT_TERMINAL_PROMPT=0`, **no fallback** | **No** — G-6 |
| BCQuality reads by agents / Explorer | BCQ | local clone (`#bcquality`, `aldc-external:/`) | none | Unaffected |
| `bcquality-evidence.yaml` (fork CI) | BCQ | `git clone` of `aldc.yaml` `url` — [bcquality-evidence.yaml](../../.github/workflows/bcquality-evidence.yaml) line 39 | none | **No** — W-4 |
| `tools/bcquality/install.ps1` / `.sh` (Upstream scripts) | BCQ | `git clone` of `aldc.yaml` `url` | interactive GCM | Yes (local); no CI use |
| CI checkout | both | `actions/checkout` + `GITHUB_TOKEN` | Actions token | Yes |
| `docs.yml` | ALDC | `mkdocs gh-deploy` (manual dispatch) | `GITHUB_TOKEN` | Risk — W-3 |

## 4. Blockers — how to resolve them

### 4.1 Leave the fork network (Q1)

#### BCQ — self-service (no loss)

Preconditions are already met (public, < 1 GB, no child forks), and there is nothing that could be lost
(0 issues, 0 PRs, no releases).

1. `https://github.com/Aproda-AG/BCQuality-Aproda/settings` → *General* → *Danger Zone* → **Leave fork network**.
2. Click **I have read and understand these effects**, type `BCQuality-Aproda`, then click **Leave fork network**.
3. Verify: `gh api repos/Aproda-AG/BCQuality-Aproda --jq '.fork'` → `false`.

#### ALDC — three ways

None of them makes the history up to the switch private again (§11): that is identical in all three, so choose by
loss and effort.

| | **B — Self-service** (recommended) | A — GitHub Support | C — Delete + recreate private |
|---|---|---|---|
| Precondition | Child fork deleted by its owner | none | none — deletion has **no** child-fork precondition |
| Lost | 5 issues + 2 PRs (export first); releases may be lost: GitHub's warning lists *"… or other metadata"*, so back up and verify | Nothing, per GitHub: *"Support-assisted detachment can retain issues and pull request history"* (confirm releases in the ticket) | Issues, PRs, all 16 GitHub releases incl. VSIX assets, Actions history, Environments, ruleset, variables, and team permissions (*"permanently delete team permissions … cannot be undone"*) |
| Kept | URL, git history incl. tags, (expected) settings | everything | URL, git history incl. all tags (via mirror push) |
| Undo | — | — | **None**: *"cannot be restored unless every other repository in the network is deleted or has been detached"*; the network still holds `javiarmesto/…` and the child fork |
| Lead time | same day | ticket turnaround | same day |

**B — steps**

1. Back up (as the maintainer):
   ```powershell
   $b = "$env:USERPROFILE\aldc-private-backup"; New-Item -ItemType Directory -Force $b | Out-Null
   $repo = 'Aproda-AG/ALDC-AL-Development-Collection-Aproda'
   gh release list -R $repo --limit 100 --json tagName,name,isPrerelease | Out-File "$b\releases.json"
   gh release list -R $repo --limit 100 --json tagName --jq '.[].tagName' | ForEach-Object {
       $d = Join-Path $b ($_ -replace '/', '_'); gh release download $_ -R $repo -D $d --skip-existing
       gh release view $_ -R $repo --json body --jq .body | Out-File "$d\notes.md" }
   gh issue list -R $repo --state all --limit 100 --json number,title,body,state,labels,comments | Out-File "$b\issues.json"
   gh pr list -R $repo --state all --limit 100 --json number,title,body,state,headRefName,comments | Out-File "$b\prs.json"
   ```
2. Ask the child fork's owner to delete it (*Settings → Danger Zone → Delete this repository*, or
   `gh repo delete MarekDanowski/ALDC-AL-Development-Collection-Aproda --yes`). This is also needed for
   confidentiality (§11), whichever way is chosen. Nothing is lost by deleting it: its only own branch,
   `feature/bcquality-path-casing`, was merged as PR #3; `aproda` in the fork is 62 commits behind, 0 ahead.

   **Aproda cannot enforce the deletion** (verified 2026-11-18):
   - The fork lives in a personal account. The maintainer has `READ` on it. GitHub grants org owners only
     *read* on forks in other namespaces; *"may have administrative access to forks created in personal
     namespaces"* concerns private forks of org-private repos — an org owner can confirm with
     `gh repo view MarekDanowski/ALDC-AL-Development-Collection-Aproda --json viewerPermission`.
   - Removing the owner from the org or team does **not** delete a public fork; GitHub deletes forks on
     access removal only for **private** forks of private repos.
   - GitHub Support *"won't remove non-sensitive data"*; it acts only on sensitive data whose risk cannot be
     mitigated by rotating credentials. The repo carries an MIT `LICENSE` at its root, so a takedown claim is a
     question for legal counsel, not a plan step.
   - The only lever is organisational: the owner is an org member and in `bc-developers`, so an internal
     instruction suffices in practice. Without the deletion, only the support detach (A) works; the fork then
     stays public in the old network.
3. Settings → *Danger Zone* → **Leave fork network** (same dialog as for BCQ).
4. Verify: `fork: false`, `gh release list` complete, both Environments, the ruleset and team access still present.
5. If a release is missing, recreate it from the backup with `gh release create <tag> <asset> --notes-file notes.md --verify-tag`.
   Re-open the 2 open issues by hand.

**A — steps**

1. Preferably an **org owner** opens the ticket (the maintainer is an org *member*; Support may ask for
   owner confirmation): <https://support.github.com> → *Sign in with GitHub* → (*Copilot in GitHub Support*
   answers first; continue) → **open a support ticket**.
2. Ticket text (BCQ can be handled by self-service, so it is not included):
   > Subject: Detach fork Aproda-AG/ALDC-AL-Development-Collection-Aproda from its fork network
   >
   > Please detach `https://github.com/Aproda-AG/ALDC-AL-Development-Collection-Aproda` from the network of
   > `javiarmesto/ALDC-AL-Development-Collection`, so that it becomes a standalone repository that we can make
   > private. Please keep the name/URL, issues, pull requests, releases including their assets, tags, Actions
   > environments, rulesets and team permissions. The child fork `MarekDanowski/ALDC-AL-Development-Collection-Aproda`
   > should stay in the original network (we are asking its owner to delete it). Organization: Aproda-AG (GitHub Team).
3. Verify as in B step 4.

**C — steps** (GitHub's documented *manual* way to leave a fork network)

1. Backup as in B step 1. Also record the settings to rebuild: `gh api repos/<repo>/rulesets/<id>`, Environments,
   variables, team permissions, default branch `aproda`.
2. `git clone --bare https://github.com/Aproda-AG/ALDC-AL-Development-Collection-Aproda.git aldc.git`.
   A bare clone takes branches and tags but not the 2 read-only `refs/pull/*`, which a mirror push would reject.
   Then delete `gh-pages` in the bare clone (W-3): `git -C aldc.git branch -D gh-pages`.
3. Delete the repo (Settings → *Danger Zone* → **Delete this repository**). This needs repo admin, unless an org
   policy restricts deletion to owners.
4. Create a **private** repo with the same name in `Aproda-AG`, with no README, no license and no `.gitignore`.
   Before pushing, set *Settings → Actions → Disable actions*. Otherwise the push to `aproda` (which touches
   `aldc.yaml` / `package.json`) starts both release workflows.
5. `git -C aldc.git push --mirror https://github.com/Aproda-AG/ALDC-AL-Development-Collection-Aproda.git`.
   The credential needs the `workflow` scope, because `.github/workflows/*` is pushed. GCM's GitHub token includes it.
6. Set the default branch to `aproda`. Rebuild team access (`BC-Developers` Read, `bc-techboard` push,
   `dev-platform-admins` maintain), the ruleset, the variables and secrets (§8.3), and the release gate (§4.2).
7. Recreate the GitHub releases from the backup, at least `vscode-ext/v<latest>` with its `aproda-aldc-<v>.vsix`
   (onboarding and self-update read the release asset; layer update checks only read tags):
   `gh release create <tag> <asset> --notes-file notes.md --verify-tag`. Then re-enable Actions.
8. Re-open the 2 open issues by hand.

#### Then switch visibility (both repos)

Settings → *Danger Zone* → **Change repository visibility** → *Private*. If the org disallows members from
changing visibility, an org owner does this step. Order: BCQ first (smaller impact), ALDC second.

### 4.2 Release gate (Q2) — proposal

**Idea:** a merge to `aproda` only *validates*. Publishing becomes a separate, explicit act: a manual
workflow run by someone with write access who must type the exact version to be released. This keeps D-25
("a release tag always denotes a validated, approved publication") without Environment reviewers.

| Element | Design | Why |
|---|---|---|
| Triggers | **`workflow_dispatch` only** (decided 2026-12-14) with required input `version`; the `push` trigger is removed | Nothing starts on merge. Layer content is still validated on push/PR by `aldc-validate.yml` (`aldc.yaml` in its paths). The extension's `npm test` then runs only when a release is dispatched — add a PR check for `tools/aproda-vscode-extension/**` if earlier feedback is wanted |
| `validate` job | Unchanged; runs as the first job of every dispatch | Release is still blocked if validation fails |
| `release` job condition | `needs.validate.outputs.release_required == 'true'` | Only a dispatch exists |
| Authorize step (first step of `release`) | Fail unless `github.ref == 'refs/heads/aproda'` and `inputs.version` == the validated candidate | Wrong branch or wrong version fails closed |
| Who may release | Everyone who can dispatch = **write** access (variant A, below) | GitHub enforces it; nothing to maintain |
| `environment:` lines | Remove from both workflows | No effect on private Team; avoids ambiguity about a rule that is no longer enforced |

```yaml
on:
  workflow_dispatch:
    inputs:
      version:
        description: "Layer version to release — must equal aldc.yaml aproda.layerVersion"
        required: true

  release:
    needs: validate
    if: needs.validate.outputs.release_required == 'true'
    runs-on: ubuntu-latest
    permissions: { contents: write }
    steps:
      - name: Authorize release
        env:
          REQUESTED: v${{ inputs.version }}
          CANDIDATE: ${{ needs.validate.outputs.tag }}
        run: |
          set -euo pipefail
          [[ "$GITHUB_REF" == "refs/heads/aproda" ]] || { echo "Releases run from aproda only." >&2; exit 1; }
          [[ "$REQUESTED" == "$CANDIDATE" ]] || { echo "Typed $REQUESTED, candidate is $CANDIDATE." >&2; exit 1; }
          echo "Release $CANDIDATE authorized by $GITHUB_TRIGGERING_ACTOR." >> "$GITHUB_STEP_SUMMARY"
      # … existing checkout / tag / gh-release steps unchanged
```

The VSIX workflow uses the same design, with `REQUESTED: vscode-ext/v${{ inputs.version }}`.

**Approvers — decided 2026-11-18: variant A.** Teams `Dev-Platform-Admins` + `BC-TechBoard`, mapped through the repo
role, because the workflow's `GITHUB_TOKEN` cannot read org team membership:

| Variant | Mechanism | Who can release | Maintenance |
|---|---|---|---|
| **A — repo role (decided)** | No list; `workflow_dispatch` already requires **write** access. Write today = exactly `BC-TechBoard` (Marek, Silas, Sandro, Florian), `Dev-Platform-Admins` (Florian) and the 2 org-owner admin accounts (`Aproda-AG-Admin`, `CodeCannoli`). The `aproda` ref check and the typed version remain | The two teams + org owners (who could change any setting anyway) | None. **Invariant: grant write to nobody else** (`BC-Developers` / org base permission stay read) |
| B — login list (rejected) | `RELEASE_APPROVERS` = the 4 current team logins | Exactly those 4 | Manual upkeep on every team change |
| C — live team check (rejected) | GitHub App token queries team membership | Exactly the current team members | GitHub App needed (org owner) |

**Honest limits — decided 2026-11-18: no tag ruleset (H-1 not done), G-7 only.** The release gate is a *process*
control, and so is today's Environment gate. Anyone with write access can still push a tag `v*_aproda.*` or
`vscode-ext/v*` directly.
- **G-7** in the extension makes the **layer** safe against that: a layer tag is only accepted if its commit is an
  ancestor of `origin/aproda`. Since `aproda` is protected by the PR ruleset, the commit must have been reviewed.
- **Accepted residual risk:** the **VSIX** release path is not covered. A write-access holder could push a
  `vscode-ext/v*` tag plus a release asset that all machines would install. The trust therefore rests on the ~6
  write/admin accounts.
- Recommendation for those accounts: 2FA (check whether the org enforces it) and no long-lived PATs.
- The H-1 ruleset (tag ruleset for both patterns, bypass: release workflow) stays available as a later step.

**S-9 (workflow token read-only) — done 2026-11-18 on ALDC.** Among the workflows only `aldc-validate.yml` lacks a
`permissions:` block, and it only validates (checkout, `npm install js-yaml`, validator). Set via
`gh api -X PUT repos/Aproda-AG/ALDC-AL-Development-Collection-Aproda/actions/permissions/workflow`
→ `{"default_workflow_permissions":"read","can_approve_pull_request_reviews":false}` (before: `write` / `true`).
Reversible in *Settings → Actions → General → Workflow permissions*. **Not applied to BCQ** (same old setting there;
its two upstream validation workflows are to be checked first).

### 4.3 Read access (Q3 — decided)

1. Repo admin, on **both** repos: *Settings → Collaborators and teams → Add teams →* `BC-Developers` → **Read**.
   (Or as org owner/team maintainer: `gh api -X PUT orgs/Aproda-AG/teams/bc-developers/repos/Aproda-AG/<repo> -f permission=pull`.)
2. Check that every ALDC user (~25 machines) is in `bc-developers`. 16 org members are not in it, so compare
   the list with the actual users.
3. **Org owner:** *Organization → Settings → Third-party access → OAuth app policy*. If restricted, approve
   **Git Credential Manager** and **GitHub for VS Code**. Otherwise their tokens cannot read the private repos, even for
   team members.
4. Each developer, while the repos are still public (nothing breaks yet):
   `git credential-manager github login` (verify with `git credential-manager github list`) and
   VS Code → *Accounts → Sign in with GitHub*.

## 5. BCQuality-Aproda private (Q4 — decided) — impact analysis

| # | Consumer | Effect when BCQ is private | Change |
|---|---|---|---|
| C-1 | Extension *Install / Update BCQuality* ([install.ts](../../tools/aproda-vscode-extension/src/bcquality/install.ts)) | `clone` / `pull --ff-only` run with `GIT_TERMINAL_PROMPT=0` and fail with the generic *"Git command failed"* on machines without a GCM credential. **Existing clones keep working** — only updates fail | **G-6**: same auth-failure detection + sign-in terminal as G-1 (shared helper) |
| C-2 | `bcquality-evidence.yaml` (fork CI, PRs touching `.github/plans/**`, `.github/audits/**`, `aldc.yaml`, `tools/bcquality/**`) | Anonymous clone fails. `GITHUB_TOKEN` is scoped to the ALDC repo only, so it cannot read BCQ. Every such PR goes red | **W-4**: read-only **deploy key** on BCQ (public key there, private key as ALDC secret `BCQUALITY_DEPLOY_KEY`); replace the clone step with `actions/checkout` (`repository: Aproda-AG/BCQuality-Aproda`, `ssh-key`, `ref:` = pin/ref resolved from `aldc.yaml` in a prior step, `fetch-depth: 0`, `path`). Alternative: token of the GitHub App from §6.3 limited to BCQ |
| C-3 | `tools/bcquality/install.ps1` / `install.sh` (Upstream scripts, read `aldc.yaml` `url`) | Interactive clone → GCM prompts → works for team members | None (doc note) |
| C-4 | Consuming projects | Not affected: the evidence workflow is not shipped (§1); agents read the local clone | None |
| C-5 | BCQ's own workflows (`knowledge-index.yml`, `validate-frontmatter.yml`) | Run with `GITHUB_TOKEN`; consume Team Actions minutes | None |
| C-6 | Upstream updates | BCQ is 175 commits behind `microsoft/BCQuality`; nobody has synced since 2026-06-23 | Same mechanism as ALDC (§6), branch `main` |
| C-7 | Upstream contributions to `microsoft/BCQuality` | Not possible from a private repo | Same pattern as §7, only if wanted |
| C-8 | Docs | Links to the repo return 404 for non-members | Prerequisite note in [readme.aproda.md](../../.github/readme.aproda.md) lines 153/170, [onboarding.aproda.md](../../.github/onboarding.aproda.md) line 147, `docs/bcquality.md` |
| C-9 | `aldc.yaml` `external.bcquality.url` | URL unchanged | None |

Detach + switch: §4.1 (self-service, nothing lost).

## 6. Upstream updates (Q5 — the important part)

Fetching from a **public** upstream needs no credentials, so pulling updates keeps working after both
repos are private. Leaving the fork network only removes the GitHub UI conveniences (*Sync fork*,
compare/PR across the network). What is missing today is a defined, repeatable mechanism: ALDC is 235 and
BCQ 175 commits behind.

### 6.1 Why the Template-AL-Go-PTE approach is not copied 1:1

Reference: `Aproda-AG/Template-AL-Go-PTE` → `__Update-FromMSALGo.yaml` + `.github/scripts/Update-TemplateFromMSALGo.ps1`
(manual dispatch → `git remote add upstream` → `fetch` → `merge --allow-unrelated-histories --no-edit` → `git push origin HEAD`).

| Template behaviour | Problem for ALDC/BCQ | Proposal |
|---|---|---|
| Pushes the merge **directly** to the default branch | ALDC ruleset requires a PR on `aproda` (bypass: one user), so the push is rejected. A direct merge also skips HITL and the in-place-edit review (D-6) | Branch `upstream-sync/<yyyyMMdd>-<sha8>` + **PR** into `aproda` / `main` |
| `--allow-unrelated-histories` | Histories are shared, so the flag is not needed. It would silently merge a wrong remote | Omit it |
| `git fetch upstream` (all tags) | Upstream tags would land in the fork's tag namespace, which the extension and release workflows read | `git fetch upstream <ref> --no-tags` |
| `GITHUB_TOKEN` | Upstream changed ≥ 5 (ALDC) / ≥ 7 (BCQ) workflow files. `GITHUB_TOKEN` has no `workflows` permission, so a push containing them is rejected. Also, PRs opened by `GITHUB_TOKEN` start CI only after a manual *Approve workflows to run* | GitHub App token (§6.3); local mode as fallback |
| Conflict → `exit 1` | Expected: conflicts occur exactly in the deliberate in-place edits (D-6). A bare failure gives no guidance | Abort, list conflicted files classified against the Upstream edits register, maintainer resolves locally with the same script |
| No checks, no context | The reviewer must see what changed | PR body with commit range, touched `inPlaceEdits` files, **changed upstream workflows** (could re-enable triggers, e.g. `docs.yml` → W-3), `core.version` change (→ D-17 version bump) |

### 6.2 Proposed mechanism

**Script** (fork-only) `tools/aproda-upstream/Update-FromUpstream.ps1`. It must be added to
`aproda-sync.json → neverTouch` so it never ships to projects. It runs identically in CI and locally:

| Parameter | Values |
|---|---|
| `-UpstreamUrl` | ALDC: `https://github.com/javiarmesto/ALDC-AL-Development-Collection.git`; BCQ: `https://github.com/microsoft/BCQuality.git` |
| `-UpstreamRef` | default `main` (branch, tag or SHA) |
| `-BaseBranch` | ALDC `aproda`, BCQ `main` |
| `-Mode` | `check` (report only), `pr` (CI), `local` (leave an open merge for manual conflict resolution) |

Steps:
1. `git remote add/set-url upstream`, then `git fetch upstream <ref> --no-tags`.
2. `behind = git rev-list --count <base>..upstream/<ref>`. If 0, write "up to date" and exit 0. In `check` mode, write the summary and exit.
3. If an open PR from `upstream-sync/*` already exists, update it instead of creating a second one (idempotent).
4. `git switch -c upstream-sync/<date>-<sha8> <base>` → `git merge --no-ff --no-edit upstream/<ref>`.
5. On conflict: list `git diff --name-only --diff-filter=U`, mark each file *registered in-place edit* or
   *unexpected*, then `git merge --abort` (CI) or stop with the merge open (`local`). Exit non-zero with a summary.
6. ALDC only: set `aldc.yaml → aproda.basePin` to the merged upstream SHA in the same branch; run
   `Test-InPlaceEditsRegister.ps1` and `node tools/aldc-validate/index.js --config aldc.yaml`.
7. Push the branch, then `gh pr create --base <base>`. The body contains the commit list `<old>..<new>`, the touched
   `inPlaceEdits` files, the changed `.github/workflows/*` (flagged), the `core.version` delta, and a checklist: bump
   `layerVersion` (D-17), pin row in `decisions.aproda.md`, `CHANGELOG.aproda.md` entry (D-27).
8. Never pushes to the base branch, never creates tags. ALDC: merging the PR touches `aldc.yaml`, so the
   release workflow runs as a validation-only dry run (§4.2). Releasing stays a separate act.

**Workflow** `.github/workflows/aproda-upstream-sync.yaml`, display name `🔄 Update from Upstream`, in each repo.
In ALDC, `workflows/**` is `neverTouch`, so it never ships to projects:

```yaml
name: 🔄 Update from Upstream
on:
  workflow_dispatch:
    inputs:
      upstream_ref: { description: "Upstream branch, tag or SHA", required: true, default: main }
  schedule:
    - cron: "0 5 * * 1"          # optional: weekly check-only report
permissions: { contents: read }
concurrency: { group: upstream-sync, cancel-in-progress: false }
jobs:
  sync:
    runs-on: ubuntu-latest
    steps:
      - id: app
        uses: actions/create-github-app-token@v2
        with:
          app-id: ${{ vars.ALDC_SYNC_APP_ID }}
          private-key: ${{ secrets.ALDC_SYNC_APP_KEY }}
      - uses: actions/checkout@v4
        with: { ref: aproda, fetch-depth: 0, token: "${{ steps.app.outputs.token }}" }
      - shell: pwsh
        env:
          GH_TOKEN: ${{ steps.app.outputs.token }}
          UPSTREAM_REF: ${{ inputs.upstream_ref || 'main' }}
          MODE: ${{ github.event_name == 'schedule' && 'check' || 'pr' }}
        run: ./tools/aproda-upstream/Update-FromUpstream.ps1 -UpstreamUrl 'https://github.com/javiarmesto/ALDC-AL-Development-Collection.git' -UpstreamRef $env:UPSTREAM_REF -BaseBranch aproda -Mode $env:MODE
```

For BCQ the workflow is identical except for `ref: main` / `-BaseBranch main` / the upstream URL. BCQ has no
toolkit layout, so the script is copied there. Keep it small and identical in both repos.

### 6.3 Token for the sync workflow

| Option | Effort | Remark |
|---|---|---|
| **GitHub App** `aproda-aldc-sync` (org-owned), installed on ALDC + BCQ only; permissions *Contents*, *Pull requests*, *Workflows*: read & write (+ *Metadata* read) | Org owner creates and installs it (the maintainer is an org member); App ID → repo variable, private key → repo secret | Recommended: not tied to a person, no expiry; PR CI runs without the approval prompt; can also serve W-4 and H-1 |
| Fine-grained PAT of the maintainer (same permissions, both repos) | 5 min | Personal, expires, leaves with the person |
| No token: **local mode only** | 0 | Works from day 1 with the maintainer's own credentials: `pwsh tools/aproda-upstream/Update-FromUpstream.ps1 … -Mode local`, then push + `gh pr create` |

**First run:** do it **locally** (ALDC: 235 commits, ≥ 300 files changed, conflicts are certain). Use CI for the
regular, smaller runs after that. BCQ: Aproda only added files under `custom/`, so conflicts are unlikely.

## 7. Upstream contributions (optional)

A private repo cannot open PRs to its former upstream. If Aproda wants to contribute improvements to
`javiarmesto/ALDC-AL-Development-Collection` (or `microsoft/BCQuality`), use a **separate public
contribution fork** that never contains Aproda history.

1. Once, after the detach: `gh repo fork javiarmesto/ALDC-AL-Development-Collection --org Aproda-AG --fork-name ALDC-upstream-contrib --clone=false`
   (members may create public repos; an org can hold only one fork per network, which is free again after the detach).
   Grant `bc-techboard` write. Description: *"Contribution fork only — no Aproda content."*
2. Per contribution, in the private clone:
   ```powershell
   git remote add upstream https://github.com/javiarmesto/ALDC-AL-Development-Collection.git   # once
   git remote add contrib  https://github.com/Aproda-AG/ALDC-upstream-contrib.git              # once
   git fetch upstream main --no-tags
   git switch -c contrib/<topic> upstream/main          # ALWAYS from upstream, never from aproda
   git cherry-pick -x <sha>                             # only commits touching upstream-owned files
   git push contrib contrib/<topic>
   gh pr create -R javiarmesto/ALDC-AL-Development-Collection --head Aproda-AG:contrib/<topic>
   ```
3. Leak guard before every push, ideally a small script `Test-UpstreamContribution.ps1`. It fails unless:
   - `git rev-list upstream/main..HEAD` contains only the cherry-picks,
   - `git diff --name-only upstream/main...HEAD` matches none of `\.aproda\.`, `skill-aproda-`, `_A-ALDC-Plans/`, `tools/aproda-`, `.github/plans/`,
   - the diff content matches none of the internal markers (customer names, `alphasol`, tenant/subscription IDs).

   **Never** push `aproda` or a branch based on it to `contrib`. That would publish the private history.
4. Once merged upstream, the change returns through the next §6 sync. The cherry-picked duplicate merges cleanly.

A developer's personal public fork works the same way and needs no org setup, but it is tied to that person.

## 8. Required changes

### 8.1 Extension (`tools/aproda-vscode-extension/`) — one VSIX, released **before** the switch

| ID | File / location | Problem in private mode | Change |
|---|---|---|---|
| G-1 | [layerSource.ts](../../tools/aproda-vscode-extension/src/source/layerSource.ts) `ensureManagedCache`, line 82 | Refresh of an existing cache fails with a generic git error; only the first clone has a sign-in path, so Apply/Update breaks silently on all configured machines | Shared helper `isGitAuthFailure(stderr)` (`Repository not found`, `Authentication failed`, `could not read Username`, `401`/`403`) → same sign-in terminal + message as `cloneManagedCache` |
| G-2 | [startup/check.ts](../../tools/aproda-vscode-extension/src/startup/check.ts) catch branch; `readRemoteSha` → `unavailable` | The automatic check only logs. Without a credential, no update is ever announced | On auth failure: non-modal, rate-limited (once/day) *"Sign in to GitHub to receive Aproda ALDC updates"* → `openGitAuthenticationTerminal` |
| G-3 | [commands/extensionUpdate.ts](../../tools/aproda-vscode-extension/src/commands/extensionUpdate.ts) lines 40–48, [extensionUpdate/service.ts](../../tools/aproda-vscode-extension/src/extensionUpdate/service.ts) line 25 | Tag check uses GCM, download uses the VS Code session; *Sign In / Retry* refreshes only the latter, so the retry can loop without effect | Query tags via REST `GET /repos/{o}/{r}/git/matching-refs/tags/vscode-ext/v` with the VS Code session (`silent: true` at startup, `createIfNone` on manual) → one credential for the whole self-update. Adapt `test/extension-update.test.js` |
| G-4 | [setup/doctor.ts](../../tools/aproda-vscode-extension/src/setup/doctor.ts), [commands/validate.ts](../../tools/aproda-vscode-extension/src/commands/validate.ts) | Only checks that `git` exists | Checks *Toolkit repository access* and *BCQuality repository access* (`git ls-remote <url> HEAD`, `GIT_TERMINAL_PROMPT=0`) + VS Code GitHub session. Message: *"not signed in"* vs. *"signed in, no access → ask for BC-Developers membership"* |
| G-6 | [bcquality/install.ts](../../tools/aproda-vscode-extension/src/bcquality/install.ts) `runGit` | Clone/pull of private BCQ fails generically | Use the G-1 helper; on auth failure open the sign-in terminal with `git ls-remote <BCQ url>` |
| G-5 | `package.json`, `CHANGELOG.md` | Bookkeeping | Version bump + entry |

### 8.2 Workflows

| ID | Repo / file | Change |
|---|---|---|
| W-1 | ALDC `aproda-layer-version.yaml` | Release gate §4.2 |
| W-2 | ALDC `aproda-vscode-extension-release.yaml` | Release gate §4.2 |
| W-3 | ALDC `docs.yml` (line 47 `mkdocs gh-deploy`) | On Team, Pages of a private repo are **public**. Pages is off, but a `gh-pages` branch from 2026-09-15 exists, so one dispatch plus enabling Pages would publish it. Guard the job (`if: false`) or remove it. Upstream-owned → register in the Upstream edits register. Delete the `gh-pages` branch. The §6 PR body flags any upstream re-enablement |
| W-4 | ALDC `bcquality-evidence.yaml` | Deploy-key checkout of BCQ (§5 C-2) |
| W-5 | ALDC + BCQ `aproda-upstream-sync.yaml` (new) | §6.2 |
| — | ALDC `aldc-validate.yml`, `lint.yml`, `release.yml`, `validate.yml`; BCQ workflows | No change |

### 8.3 Repository / org settings

| ID | Who | Setting |
|---|---|---|
| S-1 | Repo admin | `BC-Developers` → Read on ALDC + BCQ (§4.3) |
| S-2 | Org owner | OAuth app policy: approve GCM + GitHub for VS Code (§4.3) |
| S-3 | Repo admin | Delete both Environments after W-1/W-2 (no `RELEASE_APPROVERS` — variant A) |
| S-4 | Org owner | GitHub App `aproda-aldc-sync` (§6.3); App ID → variable `ALDC_SYNC_APP_ID`, key → secret `ALDC_SYNC_APP_KEY` (both repos) |
| S-5 | Repo admin | BCQ deploy key (read-only) + ALDC secret `BCQUALITY_DEPLOY_KEY` (W-4) |
| S-6 | Repo admin | H-1 tag ruleset — **not done** (decided 2026-11-18, G-7 instead; residual risk §4.2) |
| S-9 | Repo admin | Default workflow permissions → read; disable "Allow GitHub Actions to create and approve pull requests" (§12 F-6) — **done 2026-11-18 on ALDC** |
| S-7 | Org owner | Secret scanning on private repos needs paid *GitHub Secret Protection*; decide consciously. A one-off history scan before the switch is free (§9) |
| S-8 | — | Forking private repos is already disallowed org-wide; no action |

### 8.4 Documentation (D-16 applies to `.aproda.*` / `skill-aproda-*`)

| File | Location | Change |
|---|---|---|
| [decisions.aproda.md](../../.github/decisions.aproda.md) | new **D-56**; amend **D-25** (line 286 ff.) + summary line 277; Upstream edits register | Repos private, access model, release gate, upstream-sync mechanism; register W-3 |
| [readme.aproda.md](../../.github/readme.aproda.md) | line 119 (fallback clone), 153/170 (BCQ), 432–452 (*Upgrade cycle* — replace `git fetch upstream` flow with §6), 454 (gate) | |
| [onboarding.aproda.md](../../.github/onboarding.aproda.md) | before step 1 (line 96); line 147 | Step 0: BC-Developers membership, `git credential-manager github login`, VS Code GitHub sign-in; VSIX download needs a signed-in browser |
| [skill-aproda-aldc-release/SKILL.md](../../skills/skill-aproda-aldc-release/SKILL.md) | lines 78, 105–108 | New gate; add the upstream-sync procedure |
| [tools/aproda-vscode-extension/README.md](../../tools/aproda-vscode-extension/README.md) | lines 34, 44 | Download prerequisite; new gate |
| [tools/aproda-sync/README.aproda.md](../../tools/aproda-sync/README.aproda.md) | line 26 | Clone prerequisite |
| `docs/bcquality.md` | install section | BCQ clone needs BC-Developers membership |
| [CONTRIBUTING.md](../../CONTRIBUTING.md) | lines 275–277 | Upstream-owned; points at an outdated upstream URL. Only if §7 is adopted: reference the contribution flow |
| [CHANGELOG.aproda.md](../../.github/CHANGELOG.aproda.md), [00-ALDC-Aproda-Ground-Truth.md](../00-ALDC-Aproda-Ground-Truth.md), backlog, plan index | | E-013 entries |

No change: `aldc.yaml` URLs, consuming projects, `tools/aproda-sync/**` scripts (except the `neverTouch` entry for `tools/aproda-upstream/**`).

## 9. Runbook (order matters) — decided path: keep the repo, self-service detach

Step 1 can run in parallel with step 2. **Steps 3–4 may only start when step 2 is complete.**

### Step 1 — Child fork deleted (Marek)

- No *detach* is needed first, deletion is enough. Detaching his fork would only make a standalone **public** copy.
  Nothing is lost: his only own branch was merged as PR #3.
- Marek: `https://github.com/MarekDanowski/ALDC-AL-Development-Collection-Aproda/settings` → *Danger Zone* →
  **Delete this repository**, or `gh repo delete MarekDanowski/ALDC-AL-Development-Collection-Aproda --yes`.
- Verify: `gh api repos/MarekDanowski/ALDC-AL-Development-Collection-Aproda` → 404, and
  `gh api repos/Aproda-AG/ALDC-AL-Development-Collection-Aproda --jq .forks_count` → `0`. The counter may lag a few
  minutes.

### Step 2 — Make everything work against the private repo (while still public)

**Key finding (2026-11-18):** the deployed extension (`0.1.7` on `aproda` and in the latest release) and `0.3.2` on
`feature/e006-bcquality` reach the repos the same way:
- every access except the VSIX download goes through the `git` CLI, i.e. the **GCM** credential stored for
  `github.com`;
- the VSIX download goes through the VS Code GitHub session, which requests the `repo` scope once (`createIfNone`).

So **no code change is needed** for the switch on any machine whose GCM credential belongs to a `BC-Developers`
account. G-1…G-6 only make the failure cases visible.

| # | Item | Decision (2026-11-18) | Required before step 4? |
|---|---|---|---|
| 2a | `BC-Developers` → Read on ALDC + BCQ; compare the team with the actual ~25 users; **org owner** checks the OAuth app policy (GCM, GitHub for VS Code) | Accepted. **Measured 2026-11-18:** the org base permission is already **Read**; all 51 org members (incl. the 16 outside `BC-Developers`, e.g. `freddydk`) have read on ALDC + BCQ. The team grant is therefore redundant but harmless. **Decided: all org members may read** | **Yes** |
| 2b | Extension changes | **Decided: option 2 (full)** — G-1, G-2, G-3, G-4, G-6 (+ G-5 bookkeeping); security G-7…G-10 separate | No (may ship after the switch) |
| 2c | W-1/W-2: releases only by manual dispatch | **Accepted** (Q2), variant A — write access = the two teams + org owners (§4.2) | **Yes** |
| 2c+ | Tag protection; workflow token | **Decided:** no H-1 ruleset, **G-7** in the extension instead (in 2b's VSIX); **S-9 done** 2026-11-18 | G-7: with 2b |
| 2d | `docs.yml`, `bcquality-evidence.yaml` | **Decided: leave unchanged**; red evidence check on version-bump PRs accepted; Pages stays disabled | — |
| 2e | Release the VSIX through the old Environment gate | Accepted; only relevant if 2b ships before the switch | Only with 2b |
| 2f | Developer sign-in (GCM credential with a `BC-Developers` account) | **Verified 2026-11-18** (test below) | Done |
| 2g | Backup: releases + assets + notes, issues, PRs (script §4.1 B step 1); ruleset, environments, team permissions | Accepted | **Yes — before step 3** |
| — | W-5 upstream sync / GitHub App (S-4), docs §8.4, D-56, W-6 | — | After the switch |

**2b — options:**

| Option | Content | Effort | Effect |
|---|---|---|---|
| 0 — none | Ship nothing | — | Works for verified machines (2f). A machine without a valid credential gets no update and no hint: the automatic check only logs (G-2), and *Apply* shows a generic git error (G-1) |
| **1 — minimal (recommended)** | One shared helper `isGitAuthFailure(stderr)` plus a sign-in hint in G-1 (cache fetch), G-2 (startup check, once a day) and G-6 (BCQ install/update) | Small, 3 call sites, 1 test | Every failure case is visible and actionable |
| 2 — full | Option 1 + G-3 (self-update on one credential) + G-4 (access check in diagnostics) | Medium | Plus a clean self-update retry and self-diagnosis |
| Security | G-7…G-10 (§12.2) | Medium | Independent of the switch; **G-7 is decided** (replaces H-1) and ships with option 2 |

**2d — consequences of leaving them unchanged:**
- `docs.yml` is harmless as long as GitHub Pages stays **disabled**. A dispatch only pushes to the `gh-pages` branch,
  which becomes private with the repo. Rule: never enable Pages, because Pages of a private repo is public on Team.
- `bcquality-evidence.yaml` fails once BCQ is private, because an anonymous clone is no longer possible. It runs on
  PRs touching `.github/plans/**`, `.github/audits/**`, `aldc.yaml` (i.e. **every version-bump PR**) or
  `tools/bcquality/**`. It does not block merging, since the ruleset has no required status checks, but it shows a
  red check. Without a file change: `gh workflow disable bcquality-evidence.yaml -R Aproda-AG/ALDC-AL-Development-Collection-Aproda`
  (reversible).

**2f — verification:** the Copilot sign-in in VS Code is the VS Code session. It does **not** prove the GCM
credential that `git` uses. Proof per machine, before the switch, against a private repo that only `BC-Developers`
can read:
```powershell
$env:GIT_TERMINAL_PROMPT = '0'; git ls-remote https://github.com/Aproda-AG/straub-medical-ag-base HEAD; git credential-manager github list
```
Success = a SHA is printed and the listed account is the developer's Aproda GitHub account. The VS Code session asks
once for the `repo` scope on the first VSIX self-update after the switch; that is expected.

### Step 3 — Leave the fork network (ALDC and BCQ)

Who: repo admin (the maintainer is admin on both). Preconditions: step 1 verified (`forks_count` 0), public, < 1 GB.

1. BCQ first: `https://github.com/Aproda-AG/BCQuality-Aproda/settings` → *Danger Zone* → **Leave fork network** →
   *I have read and understand these effects* → type the repo name → confirm.
2. ALDC: the same in `…/ALDC-AL-Development-Collection-Aproda/settings`.
3. Verify for both: `gh api repos/<repo> --jq '[.fork, .parent.full_name]'` → `[false, null]`. Then
   `gh release list`, `gh api repos/<repo>/rulesets`, `…/environments`, `…/teams` → compare with the step 2g backup.

### Step 4 — Switch to private

1. *Settings → Danger Zone →* **Change repository visibility** → *Private*, BCQ first, then ALDC. If the org
   disallows members from changing visibility (setting not readable with a member token), an **org owner** does it.
2. Smoke test immediately on one signed-in machine and one not signed-in machine (§10 criteria 1–3): toolkit update
   check, *Apply Toolkit*, *Install / Update BCQuality*, *Check for Extension Updates*.
3. Push pending work only now (e.g. `feature/e006-bcquality` follow-ups); everything pushed from here on stays private.

### Step 5 — Restore what the detach removed

1. Issues: of 5 issues only #1 and #4 are open → recreate both from `issues.json`
   (`gh issue create --title … --body-file …`, with a line *"Recreated from former #n (2026-…)"*). The closed issues
   and the 2 merged PRs stay archived in the backup only.
2. Releases: if any are missing, recreate them, at least the latest `vscode-ext/v*` with its `.vsix` (self-update and
   onboarding need it): `gh release create <tag> <asset> --notes-file notes.md --verify-tag`. Layer update checks only
   need the tags, which survive the detach.
3. Re-apply settings if they were lost (team permissions, ruleset, variables).

### After the switch

First upstream sync locally (§6, ALDC then BCQ) → W-5 + GitHub App (S-4) → docs §8.4 + D-56 + CHANGELOG →
release a layer version through the new gate (§10 criterion 4). Follow-ups D-M1…D-M5 (§12.1).

**Rollback:** visibility can be switched back to public at any time; the fork-network link cannot be restored.

## 10. Acceptance criteria

1. Without credentials, `git ls-remote` fails for ALDC and BCQ. A BC-Developers member's GCM credential succeeds for both.
2. On a machine without credentials: startup shows the sign-in hint (G-2); *Apply Toolkit* (G-1) and *Install / Update BCQuality* (G-6) offer the sign-in path; *Validate Installation* reports both access checks (G-4).
3. On a signed-in machine: `release`/`edge`/`pinned` resolve, Apply/Update work, and extension self-update installs a newer VSIX (G-3).
4. A version bump merged to `aproda` creates **no** tag. A dispatch from a branch other than `aproda`, or with a wrong typed version, fails. A dispatch from `aproda` with the correct version releases (W-1/W-2). A layer tag on a commit outside `aproda` is ignored by the extension (G-7).
5. `bcquality-evidence.yaml` is green on a PR touching `.github/plans/**` (W-4).
6. `🔄 Update from Upstream` in `check` mode reports the behind-count. In `pr` mode it opens a PR containing workflow-file changes without a push rejection (W-5).
7. `docs.yml` cannot publish, and the `gh-pages` branch is gone (W-3).
8. The child fork is deleted (`gh api repos/MarekDanowski/ALDC-AL-Development-Collection-Aproda` → 404).
9. `vscode-ext/v*` releases still carry their VSIX assets (or were restored).

## 11. Residual risks

- **Content that was public stays disclosed.** Making the repos private hides the repo pages, issues, PRs,
  releases (incl. VSIX assets) and Actions logs, and everything pushed **after** the switch. It does not withdraw
  what was public until then:

  | Where | What stays publicly readable | Verified 2026-11-18 |
  |---|---|---|
  | Child fork `MarekDanowski/…` | Complete, browsable snapshot of 2026-09-01 (`aproda` 62 commits behind today) | Anonymous `GET` → 200 |
  | Upstream fork network | **Every commit pushed up to the switch**, by SHA via the upstream URL, e.g. `github.com/javiarmesto/ALDC-AL-Development-Collection/commit/<sha>` (file contents via `tree`/`blob`). Not browsable or searchable, but SHAs are guessable from short prefixes and appear in public push events | Current `aproda` HEAD `e3e318a9` resolves via `javiarmesto/…`; BCQ commit `d97329b8` resolves via `microsoft/BCQuality` |
  | Third parties | Clones made by anyone; public event archives (commit SHAs/messages); Software Heritage (not checkable automatically — bot challenge; check manually at archive.softwareheritage.org) | Wayback Machine: 0 captures for both repos |

  GitHub: *"Git data from any repository in a network may be accessed from any repository in the same network,
  including the upstream repository, even after a fork is deleted."* **Deleting the repo (way C) does not help
  either.** The old objects stay in the network, and a mirror push recreates the same SHAs. Even a rewritten history
  only gets new SHAs; the old ones remain retrievable. This covers the newest work too: `3b3ee77`
  (`feature/e006-bcquality`, 2026-11-17) resolves via `javiarmesto/…`. Only commits pushed **after** the switch
  stay private. Caution: the local commit `818cc2f`, which looks unpushed, was pushed on the since-deleted branch
  `feature/devdaysprep` and is still retrievable by SHA (§12, D-N5).

  **Ruled out (2026-11-18):**
  - *Deleting most files in a last public commit* does not help. Every earlier commit stays retrievable by SHA, and
    the new commit's parent link points straight to the full tree. It also empties the repo that becomes private;
    files restored later produce identical blob SHAs that already exist in the network.
  - *Purging the public history yourself* is impossible. The objects live in the network of `javiarmesto/…`, which
    Aproda does not own, and deleting or rewriting Aproda's repo does not remove them.
  - *Purging through GitHub*: Support *"won't remove non-sensitive data"*. The
    [Private Information Removal Policy](https://docs.github.com/en/site-policy/content-removal-policies/github-private-information-removal-policy)
    covers only specific pieces with a demonstrable security risk (credentials, security-relevant architecture
    documents). It explicitly excludes *"entire files or repositories that do not pose a specific security risk"*
    and *"mere mentions of your company's identity"*. Even then GitHub usually asks the repo owner to delete;
    for the child fork that is Marek.
  - *Mirror to a new private repo, then a Support purge of the old one*: mirroring is fine, because the new repo is
    standalone. Deleting the old repo needs no Support, but does not purge the network store. The only documented
    purge is [*Fully removing the data from GitHub*](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository#fully-removing-the-data-from-github),
    in this order:
    1. Rewrite the **existing** repo with `git-filter-repo --sensitive-data-removal` and force-push it.
    2. Make sure *"no forks have references to the sensitive data"*. Marek's fork must be deleted.
    3. Open a ticket. Support then garbage-collects the server storage, removes cached views, and dereferences or
       deletes the affected PRs.

    The same sensitive-data-only rule applies. Azure tenant/subscription IDs are identifiers, not credentials;
    credentials are rotated instead. Customer names alone are excluded, so a decline is likely. If attempted, the
    ticket must come **before** the old repo is deleted, while its refs can still be shown to be clean.
  - *Copyright (DMCA)*: the content was published by Aproda itself under the repo's MIT `LICENSE`. Whether a
    takedown is possible at all is a question for legal counsel.

  Whether leaving the network purges the old network's copy is undocumented — **assume it does not**. Deleting
  the child fork removes the browsable snapshot, not the by-SHA access. Removal from the network store is possible
  only through GitHub Support and only for sensitive data. What was disclosed is inventoried in §12; no credentials
  were found.
- **Two credential stores per machine:** GCM for git (layer, BCQ) and the VS Code session for self-update after G-3.
- **The release gate is a process control** (as today). G-7 protects the layer; the VSIX path rests on the write
  accounts (H-1 deliberately not done, §4.2).
- **The first ALDC upstream sync is large** (235 commits); expect a dedicated review session.

## 12. Security and sensitive-data review (2026-11-18)

Three read-only reviews ran in parallel:
- **Code/CI:** a security-review agent covering workflows, the extension, the PowerShell tools and agent instructions.
- **Full history + GitHub metadata:** Python with the gitleaks v8.30.1 rule set (222 rules) plus 18 custom rules
  (the gitleaks .exe is blocked by Group Policy). It covered 27 refs, 477 commits plus 1 dangling commit,
  3,342 blobs, unpacked Office/`.app`/VSIX files, issues, PRs, release bodies and assets, and 3 run logs.
  Raw results are in the session folder `files\scan\results.json`, outside the repo.
- **Current tree:** an explore agent.

**Result: no DANGEROUS item.** No credential, key, token or certificate was found in the history, metadata,
release assets or run logs. Nothing needs to be rotated.

### 12.1 Sensitive data (already public — §11 applies)

| ID | Severity | What | Where (first public) | Action |
|---|---|---|---|---|
| D-M1 | MODERATE | Internal NST host `apd-svw-nst0x.aproda.ch`, ports 80/8929/8930/9540, admin share `\\apd-svw-nst05\D$`, remote-PowerShell channel, GPO details | `.github/site-profile.aproda.md`, `skill-aproda-deploy-run-verify/**`, E-010 (2026-06-25) | Verify the NST servers are not internet-reachable; move infra details out of the shipped site profile (e.g. into a machine-local config) |
| D-M2 | MODERATE | File shares `\\APD-SVW-FS01.aproda.ch\DevDaten\…\53 AL Development\…` (signed AppSource apps), `\\APD-AZU-FS01\54_User_Development\…` | site profile, decisions, E-010/E-011 (2026-09-29) | Review share ACLs; write access to signed-app folders is a supply-chain risk |
| D-M3 | MODERATE | Internet-facing Fkh dev containers `…-gustavgerig-dev.switzerlandnorth.cloudapp.azure.com:7049` (password login), `…-dev2`, `…-straub-dev` | E-010 Phase-0 evidence (2026-09-13) | Check NSG/exposure and password strength; no password in the repo |
| D-M4 | MODERATE | Customer BC SaaS tenant ID (Toga Food), environment names, company IDs, an 86-extension inventory, GDAP `Financials.ReadWrite.All`, the data-access app ID | `_A-ALDC-Plans/E-012-…/E-012-evidence-run-1..4.md` (2026-11-13) | Inform the account owner; check contract/GDPR. No tokens or records, counts only |
| D-M5 | MODERATE | Customer names tied to systems: Gustav Gerig AG, Toga Food AG/SA (NST instance name), Straub Medical AG, Relesta AG (~68 files) | plans, evidence, decisions (since 2026-06-25) | Check customer NDAs; use placeholders in future evidence |
| D-N1 | NUISANCE | Aproda Entra tenant ID + subscription "Aproda-DevOps" ID | onboarding, readme, `skill-aproda-ado`, extension source and VSIX | None (identifiers); optionally move to configuration |
| D-N2 | NUISANCE | ADO org `alphasol`, project `GustavGerigAG`, a work-item ID | readme, `skill-aproda-ado` | None |
| D-N3 | NUISANCE | Windows user paths (`florian.koell`), a scratch path that holds a local token file (the file itself is not in the repo) | E-006/E-011/E-012 evidence | Delete the local token file |
| D-N4 | NUISANCE | Committer work e-mails `@aproda.ch` (2 persons) | git metadata | None |
| D-N5 | NUISANCE | Commit `818cc2f` (`_A-ALDC-Plans/dev-day-2026-09-16/`: 14 PowerPoint files, 2 PNGs, Aproda phone number, a partner name). Its branch `feature/devdaysprep` was pushed, then deleted. It is **still retrievable by SHA** from this repo and from the upstream — it is not "unpushed" | dangling, 2026-09-14/15 | None (content uncritical) |

Never pushed, so private: `ALDC-Detailfolien-Entwickler.docx`, 2 `github-repo-public*.xlsx`, 4 release PNGs
(untracked, local only).

**Would GitHub Support purge these?** This is assessed against the
[Private Information Removal Policy](https://docs.github.com/en/site-policy/content-removal-policies/github-private-information-removal-policy)
and the sensitive-data purge rule (*"only … where … the risk can't be mitigated by rotating"*). The final decision
is GitHub's.

| Finding | Likelihood | Reason |
|---|---|---|
| D-M1 (NST hosts, ports, admin share, GPO and remote-PowerShell details) | **Borderline — the only plausible candidate** | Hostnames, IPs and URLs alone are excluded. The combination could count as *"documentation … that poses a specific security risk"*, but only if a concrete risk can be shown (e.g. the hosts are reachable). If they are internal-only, the case is weak |
| D-M3 (internet-facing Fkh containers) | Unlikely | A URL alone is excluded, and the risk can be mitigated (NSG, password) |
| D-M2, D-M4 | Unlikely | Internal paths, IDs and an inventory, no credentials; mitigable |
| D-M5, D-N1…D-N5 | No | *"Mere mentions"* of company identity, identifiers, business e-mails in commit metadata, uncritical files |
| F-1…F-7 | Not applicable | Code defects; fixed in code |

If D-M1 is pursued, the order from §11 applies:
1. Rewrite only those strings across the whole history with `git-filter-repo --sensitive-data-removal --replace-text`.
2. Force-push.
3. Get the child fork deleted.
4. Open the ticket **before** deleting or detaching the repo.

Mitigating the risk (unreachable hosts, ACLs) is the better protection either way, but it also removes the
grounds for a purge.

### 12.2 Code and CI vulnerabilities (nothing exploitable by outsiders today)

All findings require either write access to the repo, a compromised third-party action, or a manipulated repo
opened as *trusted* in VS Code.

| ID | Severity | Finding | Location | Fix → plan item |
|---|---|---|---|---|
| F-1 | MODERATE (highest impact) | Write access (or any workflow, given F-6) can push a high tag `v*_aproda.*` / `vscode-ext/v*` on an unreviewed commit. All machines treat it as the latest release. *Update* or even *Preview Changes* runs that commit's `tools/aproda-sync/*.ps1`; the VSIX is installed without hash/signature check. **The private switch makes this worse: the Environment gate (B-3) disappears** | `src/source/layerSource.ts` 209–214, `src/version/service.ts` 149, `src/extensionUpdate/service.ts` 47–71; no tag ruleset | **H-1 decided against (2026-11-18)**; **G-7** decided (layer only). New **G-8**: verify a checksum/signature of the VSIX before install (open) |
| F-2 | MODERATE | `aldc.yaml` from a project repo controls `external.bcquality.home` (absolute / `..`) and `entryPoint` freely, e.g. `C:\`. `#bcquality` then reads any file ≤ 256 KB without confirmation (`.ssh`, `.git-credentials`, the BC token in `%TEMP%`); the `aldc-external:/` mount becomes writable; the path is written into global settings | `src/bcquality/aldcConfig.ts` 26–27, `resolve.ts` 44–53, `src/agent/bcqualityTool.ts` 62–70, `externalFileSystemProvider.ts` 150–190, `workspace/bcqualityRoot.ts` 146 | New **G-9**: fix `entryPoint` to `skills/entry.md`, reject absolute/`..` `home`, require proof of a BCQuality clone (git remote), add `confirmationMessages` to the tool |
| F-3 | MODERATE | Repo `.vscode/settings.json` can override `pwshPath` (any program starts as the MCP server), `source.mode`/`forkPath`, `channel`/`branchName`, `repositoryUrl` (probable git argument injection, untested). The local `psQuote` copies miss curly quotes. Trusted workspaces only | `package.json` (no `scope`), `src/alMcp/provider.ts` 186, `src/source/authenticate.ts` 6–12, `layerSource.ts` 104/123/227 | New **G-10**: `"scope": "machine"` on these settings, `--` before git positionals, shared `alMcp/psQuote.ts`, explicit `capabilities.untrustedWorkspaces: { supported: false }` |
| F-4 | MODERATE | Third-party actions not SHA-pinned (`softprops/action-gh-release@v1/v2`, `ad-m/github-push-action@master`). They run with `contents: write` next to the VSIX and could swap the release asset (→ F-1) | release workflows 125/105, `release.yml` 66, `lint.yml` 47 | New **W-6**: pin to full SHAs; remove the dead push step in `lint.yml` |
| F-5 | NUISANCE | `${{ inputs.tag }}` used unvalidated in `ref:` and `run:` (write-access users only) | `release.yml` 25/43 | W-6: pass via `env:` and validate, or delete this leftover Upstream workflow |
| F-6 | NUISANCE | Default workflow token is write; Actions may approve PRs; `aldc-validate.yml` has no `permissions:` and runs `npm install` without a lockfile | repo settings, `aldc-validate.yml` | New **S-9**: default read, disable "Actions can approve PRs"; W-6: `permissions: contents: read` |
| F-7 | NUISANCE | Release environments have no branch restriction | environments | Obsolete once W-1/W-2 remove the environments |

Checked clean: self-update token handling (only sent to `api.github.com`, dropped on redirect, HTTPS only),
`process.ts` TLS stripping, credential storage (DPAPI, never on the command line), path containment, PowerShell
tools (no dynamic `Invoke-Expression`, nothing executed from consuming projects, OAuth with PKCE), no
`pull_request_target`, and no agent instruction that writes or pushes without a HITL gate.
Not covered: `archive/`, `packages/`, `claude-plugin/`, the npm dependency tree, and a line-by-line read of
`Sync-AprodaLayer.ps1`.

**Runbook impact (updated 2026-11-18):** G-7 ships in the option-2 VSIX (G-1…G-6); G-8…G-10 and W-6 are open
follow-ups. S-9 is done on ALDC. H-1 is decided against. Phase 4 (secret scan) is done: nothing to rotate.
D-M1…D-M5 are follow-ups outside the switch.
