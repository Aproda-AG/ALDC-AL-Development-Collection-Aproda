---
name: skill-aproda-aldc-release
description: "Prepare and release the Aproda ALDC layer or internal VS Code extension. Triggers on: Aproda release, layer version bump, vscode-ext tag, VSIX release, GitHub release, release workflow dispatch, release notes, or release workflow. Fork-maintainer only; never sync to consumer projects."
---

# Skill: Aproda ALDC Release

> **Fork-maintainer only.** This skill governs releases of the Aproda ALDC fork and its internal VS Code extension. It is deliberately excluded from the project overlay. For layer architecture and change governance, load `skill-aproda-aldc` as well.

## Purpose

Prepare a reviewed release locally, merge it, then start the release workflow by hand. GitHub Actions validates, tags, and publishes. A release tag is created only after the relevant checks pass and a person with write access has dispatched the release with the exact version (D-25 as revised by D-56).

## Release streams

| Stream | Version source | Tag | GitHub Release purpose |
|---|---|---|---|
| Aproda layer | `aldc.yaml` → `aproda.layerVersion` | `v<layerVersion>` | Internal release history and generated notes |
| VS Code extension | `tools/aproda-vscode-extension/package.json` → `version` | `vscode-ext/v<semver>` | Internal release history and the VSIX self-update asset |

Do not compare or reuse versions across streams. A layer release does not require a VSIX release, and vice versa.

## Before merge

1. Identify the changed stream. For a layer change, load `skill-aproda-aldc` and surface the relevant decision before changing the layer.
2. Increase the corresponding version exactly once.
3. Update the stream's changelog and relevant documentation:
   - Layer: `aldc.yaml`; `.github/CHANGELOG.aproda.md` (curated prose release notes); `.github/decisions.aproda.md` Version/pin changelog row (`Notes` kept to short technical keywords, not prose — D-27); `.github/readme.aproda.md`; and the layer inventory when applicable.
   - Extension: `package.json`, `CHANGELOG.md`, README when installation or update behavior changes.
4. Run the applicable local validation and commit the complete release candidate.
5. Merge the reviewed candidate to the `aproda` branch.

## Catalog consistency check (mandatory before a layer release)

A layer release ships whatever is on disk in `agents/`, `skills/`, `instructions/` to every consumer project — including any catalog drift. Before bumping the layer version:

1. Diff the on-disk folder contents against each catalog: `skills/index.md` (incl. *Workflow Skills*), `agents/index.md`, `instructions/index.md`. A `prompts/*.prompt.md` file on disk is itself a blocker (D-57; `aldc-validate` reports it).
2. Diff the same set against `.github/copilot-instructions.md` (routing tables, Skills/Instructions/Workflows tables, header + footer primitive counts) and `docs/copilot-reference.md` (Workspace Structure tree, BC Agents Pack section).
3. Any artifact present on disk but absent from a catalog, or vice versa, is a **release blocker** — fix it in the same change, not a follow-up PR. This has happened repeatedly: `agents/index.md` and `prompts/index.md` have both been found stale across multiple releases, and `prompts/index.md` at one point still described an entirely different, obsolete workflow set from a prior major version (`ALDC Core v1.1`/`2.11.0`-era) while the shipped `prompts/` folder had long since moved on.
4. Record the check in the release candidate notes (`.github/CHANGELOG.aproda.md` or the stream's changelog) — e.g. "catalogs verified in sync" — so a reviewer doesn't have to re-derive it.

See `skill-aproda-aldc` → Step 2.5 for the per-change checklist this gate is backstopping.

## Agent tool-publisher casing check (mandatory before a layer release)

Agent tool references resolve by exact-case string match against the installed extension ID (verified
2026-09-29, `docs/copilot-reference.md` → *Tool publisher casing*); a casing typo ships silently — no
compile error, just a tool that never appears for the agent. `tools/aldc-validate`'s `agentToolCasing`
rule scans every `agents/*.agent.md` for case-variants of the known publishers (`SShadowSdk.al-lsp-for-agents`,
`aprodaag.aproda-aldc`, `ms-dynamics-smb.al`) and is currently `warn` — confirm it reports zero hits
before bumping the layer version, and record the result alongside the catalog consistency check.

## Register verification (mandatory before a layer release)

`aproda-sync.json → inPlaceEdits` mirrors the D-7 register in `decisions.aproda.md`: each listed path
claims a specific Upstream file was edited in the fork. That claim can go stale silently — a register
row added, but the edit never applied to disk. This happened for three months: `tools/aldc-validate/index.js`
was registered "v1.1 → v1.2" on 2026-06-25 but the file still said v1.1 until 2026-09-24, so every release
in between certified `ALDC Core v1.1 COMPLIANT` against a `core.version: 1.2.0` config (E-006 T-9).

Before bumping the layer version:

1. Run `tools/aproda-sync/Test-InPlaceEditsRegister.ps1` from the fork repo root.
2. It diffs every `inPlaceEdits` path (resolved to its fork-side physical path via `layouts.fork.dotGithub`)
   against the commit pinned at `aldc.yaml → aproda.basePin`.
3. A path that is **byte-identical** to that pin means the registered edit is missing — that single
   comparison is stronger than any fingerprint heuristic and needs no extra metadata. Release blocker:
   either apply the edit or remove the path from the register.
4. This check is only meaningful if `basePin` is a real, currently-reachable merge-base and not an
   aspirational "in sync" placeholder — verify that first if the script reports the pin unreachable.
5. Record the run's outcome in the release candidate notes, same as the catalog consistency check.

## Release flow (manual dispatch)

1. Merge the reviewed candidate to `aproda`. A merge alone never releases.
2. Start the matching workflow from `aproda` with the exact version:
   - Layer: **Actions → Release Aproda Layer → Run workflow**, branch `aproda`, `version` = `aldc.yaml` → `aproda.layerVersion` (e.g. `1.2.0_aproda.19`), or `gh workflow run aproda-layer-version.yaml --ref aproda -f version=1.2.0_aproda.19`.
   - Extension: **Actions → Release Aproda ALDC VSIX → Run workflow**, branch `aproda`, `version` = `package.json` version (e.g. `0.3.4`), or `gh workflow run aproda-vscode-extension-release.yaml --ref aproda -f version=0.3.4`.
3. The `validate` job checks that the candidate version is valid, has no existing tag, and is newer than the latest published version, then runs its validation suite. A failed suite never creates a tag. If the tag already exists, the run ends without a release.
4. The `release` job's first step stops the run unless it is on `aproda` and the typed version equals the validated candidate.
5. The job creates and pushes the tag, then creates the GitHub Release with generated release notes.

Who can release: everyone who can run workflows, i.e. write access to the repository (today `BC-TechBoard`, `Dev-Platform-Admins`, org owners). Keep write access to that circle; all other org members read.

Never create or push `v<layerVersion>` or `vscode-ext/v<semver>` manually. A tag means the candidate was validated and released by CI. The extension additionally applies a layer tag only if its commit is on `aproda` (D-56), so a tag on an unmerged commit is ignored.

## Layer release checks

- The version matches `^<core>_aproda.<revision>$`.
- It is greater than the highest existing `v*_aproda.*` tag.
- `tools/aldc-validate` succeeds against the fork `aldc.yaml`.
- The tag points to the dispatched `aproda` commit.

The layer update mechanism consumes the Git tag. The GitHub Release has no required binary asset; it records the published version and release notes for maintainers.

## VS Code extension release checks

- `package.json` has a valid SemVer version.
- It is greater than the highest existing `vscode-ext/v*` tag.
- `npm ci`, `npm test`, and `npm run package` succeed in `tools/aproda-vscode-extension`.
- The release attaches `aproda-aldc-<semver>.vsix`.

The extension's self-update check resolves the tag, then downloads that VSIX asset from the matching GitHub Release. Check that the asset was uploaded before announcing the release.

## Access (private repositories)

The repositories are reached by every developer machine with the developer's own GitHub account: Git Credential Manager for the toolkit cache, update checks and BCQuality, and the VS Code GitHub session for the VSIX download. Release workflows need no extra secret; they use the workflow token (default permissions: read; the release job requests `contents: write`).

## Constraints

- This is a release procedure, not a version-bumping tool. It never chooses a version or changes files without explicit maintainer intent.
- Keep releases on the `aproda` branch. Do not release an unmerged feature branch.
- This skill is fork-only and must remain excluded from `tools/aproda-sync/aproda-sync.json`.
- Do not publish, push tags, dispatch a release workflow, or create a GitHub Release on behalf of the user without explicit confirmation.