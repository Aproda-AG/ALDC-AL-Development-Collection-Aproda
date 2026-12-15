# Changelog

## 0.4.0

- `#aldcConfiguration` (`aprodaAldc_readConfiguration`) reports the AL MCP start mode in `local.alMcp` (`startMode`: `auto` | `manual`, `startRequested`: `true` once *Start AL MCP Server* or the `startAlMcp` tool requested a start in this window in `manual` mode; always `false` in `auto`). Its guidance tells agents how to use `al-mcp` by mode: interactive single steps only, the Deploy-Run-Verify loop always through the engine, never ask about starting the server, always report the route. No running state is reported; agents check their own tool list.
- To switch the AL MCP server off, use VS Code's native MCP server control (*Disable (Workspace)* / *Disable (Globally)*); there is no separate `off` start mode.
- In `localFork` mode with the `branch` channel, the "local fork is on another branch" warning compares against `aprodaAldc.branchName` instead of always `aproda`.
- *Apply Toolkit to Project* previews the new Init 6 (`Migrate-AprodaDrvConfig.ps1 -WhatIf`, retired Deploy-Run-Verify config files) next to the layout migration: the confirmation lists every file to be deleted or untracked, flags untracked / locally modified configs as not recoverable from git, and names manual `.vscode/tasks.json` follow-ups.
- Install this version before the matching Aproda ALDC layer: an older extension omits `local.alMcp`, and agents then treat the mode as `manual` and never start `al-mcp`.

Prepares the toolkit and BCQuality repositories for private visibility (E-013; developed as 0.3.4, never released separately):

- A missing or insufficient GitHub credential is now told apart from other Git errors. Refreshing the toolkit cache (*Apply* / *Preview*), *Install / Update BCQuality* and the automatic toolkit update check show **Sign In** instead of a generic Git error or silence; the automatic check shows it at most once a day. The sign-in terminal starts with `git credential-manager github login`, so an account without access can be replaced by the Aproda account.
- The extension self-update reads its release tags through the VS Code GitHub session when one exists, the same credential the VSIX download uses, so **Sign In / Retry** fixes both. Without a session it falls back to the stored Git credential as before.
- *Environment Diagnostics* reports whether the toolkit and BCQuality repositories are reachable and whether a VS Code GitHub session exists; *Validate Installation* additionally checks the toolkit repository and offers sign-in.
- A toolkit release tag is only applied when its commit is on `aproda` (`release` and `pinned` channels). A tag pushed onto an unreviewed commit is ignored and logged.

## 0.3.3

- *Configure Settings* offers the `branch` channel; selecting it asks for the branch name (`aprodaAldc.branchName`, validated against Git ref-name rules) and stores both at User scope.

## 0.3.2

- *Set up recommended MCP servers*: the walkthrough step now points to the Copilot Global configuration `~/.copilot/mcp-config.json` (`mcpServers`; open it via **MCP: Open User Configuration** → **Global**) instead of the deprecated profile `mcp.json` (`servers`, Local harness). The command, now titled *Copy Recommended MCP Configuration*, copies a complete `{ "mcpServers": { … } }` document (`ado`, `context7`, `microsoft-learn`, each with `"tools": ["*"]`) that can be pasted as the whole file or merged into an existing `"mcpServers"` object, and names the target file.
- Every skipped startup reconcile now logs its reason (setup not completed, project not initialized, no repository resolved), and an already current workspace file logs *no migration needed*.

## 0.3.1

- Init refreshes an unmodified older `.external/README.md` seed from the current template; a locally edited README is left untouched with a notice.
- Reconcile: after a workspace-file migration it checks (delayed) that the entry applied and offers *Reload Window* if it did not.
- *Reveal external sources* opens the clone in the OS file manager (explorer / `open -R` / `xdg-open`).
- The invalid-explicit-path warning is shown once per source/path (persisted in global state), and the BCQuality install prompt is skipped when a verified clone is resolved.
- Workspace-file migration removes array elements together with the correct comma, so comments and formatting survive.
- `aldc-external:/` is writable: create, edit, delete and rename act on the real files (`.external/` passthrough and the BCQuality clone). The root itself and each source root (`bcquality/`) stay protected; writes stay contained (a link inside the clone cannot redirect a new file outside).

## 0.3.0

- New virtual `.external` mount: the workspace folder `{ "name": ".external", "uri": "aldc-external:/" }` serves BCQuality and other external sources through a file system provider; no junction needed. Setting `aprodaAldc.external.mount` (`virtual` default, `junction`, `none`).
- Reconcile migrates the `*.code-workspace` file: a `.external` path root or a legacy direct BCQuality clone root (incl. its search/watcher excludes and `BCQUALITY_HOME`) becomes the single `aldc-external:/` entry; comments and formatting are preserved, no write when nothing changes. Unparseable files are left untouched with a warning.
- With `virtual`/`none` an existing `.external/bcquality` junction is removed (link only); a failing removal warns with `cmd /c rmdir "<path>"` instead of throwing. `junction` stays available as an option.
- New command to reveal the external sources, and a warning for an invalid configured path.
- A migrated workspace file needs extension 0.3.0 on every machine that opens it.

## 0.2.2

- Fixes *Start AL MCP Server* (and the `startAlMcp` tool) doing nothing on the first call in `manual` mode: the start command is now issued only after VS Code has fetched the server definition (up to 5 s, then it is issued anyway with a warning).
- *Apply Toolkit to Project* no longer logs an error when the BCQuality link already exists but is unreadable (junction on a network drive); it logs a warning with the removal command and continues. A link that is created but not readable also warns.

## 0.2.1

- Fixes the AL MCP server id used by *Start/Restart AL MCP Server* and the `startAlMcp` tool: it is now derived from the extension id (`<lower-case extension id>/al-mcp`, measured in VS Code 1.144) instead of a guess that VS Code silently ignored.
- The AL MCP server is now restarted after its definition version changed (target, `launch.json`, stored credential, AL extension or layer version). VS Code only stops the server on such a change; a burst of changes ends in one restart, and `manual` mode restarts only after a start request.
- The credential terminal now closes after the credential is stored (no `-NoExit`); an error inside the save keeps the message visible until Enter. Cancelling the prompt is only possible with Ctrl+C, which closes the terminal (accepted behaviour). Storing a credential restarts the server through the version change, and the credential directory is created so its watcher sees the first file.
- Environment diagnostics no longer warn about `chat.mcp.autostart = never`; the start path no longer depends on it.
## 0.2.0

- Registers the AL MCP server (`al-mcp`, `altool launchmcpserver`) as an extension-provided MCP server for the repository's AL projects. The provider starts the toolkit's `Start-AprodaAlMcp.ps1` content-based (SRP-safe), passes no target or credential values itself, and restarts the server when the selected target, its `launch.json` configuration, the stored credential, the AL extension or the layer version changes.
- Adds the setting `aprodaAldc.alMcp.start` (`auto` | `manual`, user scope, default `auto`): `auto` starts the server once in an AL workspace, `manual` only on request.
- Adds the commands *Select AL Target*, *Start AL MCP Server*, *Restart AL MCP Server* and *Store Credential for AL Target*. The credential is typed into a terminal prompt only; the extension never sees the password.
- Adds the confirmed chat tool `startAlMcp` (`aprodaAldc_startAlMcp`), which can start or restart only this extension's AL MCP server.
- `#aldcConfiguration` now returns a separate `local` block with the git-ignored target selection (`aldc.local.json`): state, resolved launch values, issue codes and the target bundle. No credential state is reported.
- Environment diagnostics report the active `altool`, the start mode, duplicate `launchmcpserver` registrations in workspace `mcp.json` or the workspace file, and `auto` combined with `chat.mcp.autostart = never`.
- Offers to switch the ALDC target when an AL debug session starts with another `launch.json` configuration; it never switches silently.
- BCQuality resolver (E-006, D-49): one resolver finds the clone through a probe-verified precedence (setting `aprodaAldc.bcquality.path` → mounted workspace folder → `$BCQUALITY_HOME` → `<devRoot>/BCQuality-Aproda` → `aldc.yaml` `home`); `#aldcConfiguration` reports `resolvedHome` / `resolvedFrom` / `mounted` and finds `aldc.yaml` at `<toolkitRoot>` before the repository root.
- Adds the chat tool `#bcquality` (`aprodaAldc_bcquality`, `read` / `list`) serving files of the resolved clone with path containment, a BCQuality status bar item and the command *Show BCQuality Status* (declared vs. resolved).
- Reconciles BCQuality on startup instead of writing clone paths into `*.code-workspace` files; the setting `aprodaAldc.bcquality.autoReconcile` replaces `autoFixWorkspacePath` (old key still honoured). Fixes a duplicate clone, a machine-wide path leak and the resolver discovering its own junction (B-23..B-34).
- *Apply Toolkit to Project* runs a layout-migration preflight and asks before migrating an existing project.
- Adds the `branch` channel (`aprodaAldc.branchName`); update detection is channel-aware (D-50), and the extension update is always offered before the toolkit update (B-38).
- Child processes no longer inherit VS Code's `NODE_TLS_REJECT_UNAUTHORIZED=0`, so `npm install` verifies certificates again (B-35).

## 0.1.7

- Adds a scope suffix to each Get Started walkthrough step title ("one-time setup" vs. "per repository") so users can tell workstation-level setup apart from per-project actions at a glance.

## 0.1.6

- Expands the Get Started walkthrough with contextual descriptions for every step (what happens, prerequisites, one-time vs. per-project) instead of bare command links.
- Adds a Validate Installation step to the walkthrough, with a troubleshooting pointer to Environment Diagnostics and Show Log.
- Notes that the Azure CLI setup step has no linked command and must be marked done manually.
- Fixes a "Check for Extension Updates" sign-in/retry failure (`Invalid combination of options: forceNewSession, createIfNone`) by no longer combining both mutually exclusive authentication options.
- Fixes an extension update install failure (`No Servers`) by installing the downloaded VSIX from a `file:` URI instead of one derived from `globalStorageUri`, which VS Code's extension installer rejected for install.

## 0.1.5

- Clones the managed toolkit cache in full instead of as a partial (`--filter=blob:none`) clone, removing the on-demand blob fetch that failed with `RPC failed; HTTP 400 ... fatal: expected 'packfile'` on networks that mangle Git's smart-HTTP negotiation.
- Detects an existing partial-clone cache and rebuilds it as a full clone automatically, with no manual Git configuration required on any developer's machine.

## 0.1.4

- Retries a failed extension update check by forcing a fresh VS Code GitHub authentication session, then automatically re-running the check, instead of only opening a Git-credential terminal.

## 0.1.3

- Opens the Aproda ALDC walkthrough directly from the first-run notification and applies the toolkit from its second step.
- Uses Toolkit terminology consistently in user-facing commands, messages, setup, and onboarding documentation.
- Restores the initial setup notification after resetting extension-owned local data without resetting VS Code walkthrough progress.
- Packages local VSIX artifacts with the extension version in their file name.

## 0.1.2

- Activates after VS Code startup so first-run setup is offered in repositories without existing ALDC or AL files.
- Offers to initialize an AL project containing `app.json` but no `aldc.yaml`, with a per-repository dismissal option.

## 0.1.1

- Adds a GitHub sign-in retry path for private repository update checks.
- Uses the fixed Aproda repository as the trust root for extension self-updates.
- Publishes versioned VSIX assets and uses CI-gated release tags with GitHub Environment approval.

## 0.1.0

- Initial internal VSIX release with managed layer source, project apply and preview, version checks, configuration tool, setup wizard, central BCQuality management, and onboarding walkthrough.
- Checks tagged internal VSIX releases and, after explicit confirmation and GitHub authentication, installs newer releases and offers a VS Code reload.