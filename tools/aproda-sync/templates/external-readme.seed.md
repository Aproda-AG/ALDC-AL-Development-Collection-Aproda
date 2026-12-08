# `.external/` — external knowledge, served but not compiled

This folder sits behind the `.external` workspace root. That root is not this folder on disk but the
constant virtual root `{ "name": ".external", "uri": "aldc-external:/" }`, served by the Aproda ALDC
extension. It shows this folder's own files plus the external knowledge bases (currently: BCQuality,
as `bcquality/`). The clone is never mounted as a workspace root of its own: a root cannot exclude
*itself* from search, so its example `.al` files would leak into every project-wide search.

## Prerequisites

- **Aproda ALDC extension.** Without it the `.external` root shows as unavailable. Agents that use
  BCQuality then fall back to their native checklist; nothing blocks.
- **A BCQuality clone.** It is not installed by default. Run *Aproda ALDC: Install / Update BCQuality*.
  Until a clone resolves, `bcquality/` is listed but cannot be opened; *Aproda ALDC: Show BCQuality
  Status* shows every path the resolver tried.

## The virtual root

The root is the same entry in every project and on every workstation; no link is created on disk. It
is editable: changes go to the real files (this folder's own files, and the clone under `bcquality/` —
commit or discard them there). The real clone stays wherever it lives on your workstation.

## Mount modes

Set `aprodaAldc.external.mount` (user setting):

| Mode | Effect |
| --- | --- |
| `virtual` (default) | The `aldc-external:/` root serves the clone as `bcquality/`. No link on disk. |
| `none` | No `bcquality/` in the root. BCQuality stays reachable through `#bcquality` and the resolved clone path. |

## How agents reach BCQuality

Use the `#bcquality` tool when it is available. Otherwise read through what the session can reach:
`aldc-external:/bcquality/<path>` or the resolved clone path (`#aldcConfiguration` → `resolvedHome`).
Never block: with nothing reachable, the `fallback` policy in `aldc.yaml` applies.

## Choosing the clone

The clone location is a property of **your workstation**, not of this repository. To point at a
*different* clone, set `aprodaAldc.bcquality.path`; it is the highest-precedence source the resolver
consults.

## Switching it off

| Switch | Scope | Effect |
| --- | --- | --- |
| `external.bcquality.enabled: false` in `aldc.yaml` | project, versioned | BCQuality is off for the project: `bcquality/` disappears from the root. |
| `aprodaAldc.external.mount: none` | user | No `bcquality/` in the root. |
| `aprodaAldc.bcquality.autoReconcile: false` | user, machine-local | The extension changes nothing on disk or in the workspace: no workspace-file migration, no `BCQUALITY_HOME`. The virtual root keeps serving. |

## Search

The workspace settings exclude `bcquality/**` below the `.external` root from search and the file
watcher (`search.exclude`, `files.watcherExclude`), so the clone's ~200+ example `.al` files never show
up in project-wide search. This deliberately does **not** use `files.exclude` — that would block
reading by explicit path, which agents (`dredd`, `al-review-subagent`) rely on.

## Learn more

The full picture — resolution order, mount modes (including the legacy `junction` mode), what happens
when BCQuality is not installed, how agents consume it — lives in
[`.github/docs/bcquality.md`](../.github/docs/bcquality.md).