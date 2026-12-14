# Aproda ALDC for Visual Studio Code

Internal Visual Studio Code toolkit for Aproda ALDC projects. The extension guides configuration, applies the managed Aproda toolkit, manages a central BCQuality clone, and exposes the authoritative ALDC configuration to Copilot.

## Commands

- **Open Get Started** opens the native VS Code walkthrough for first-time setup.
- **Configure Settings** configures the developer root, toolkit source, channel (plus the branch name for the `branch` channel), BCQuality location, and toolkit update checks.
- **Preview Update Changes** calculates toolkit changes without modifying the project.
- **Apply Toolkit to Project** initializes or updates the current repository.
- **Install / Update BCQuality** maintains the central external BCQuality-Aproda clone.
- **Check for Updates** compares the project's installed toolkit version with the latest tagged release.
- **Reset Toolkit Cache and Settings** removes extension-owned local data only; project files and local forks remain untouched.

Use **Open Onboarding Guide** for the external documentation or **Open Get Started** for the native VS Code walkthrough.

## AL MCP server

In an AL workspace the extension provides the `al-mcp` MCP server (`altool launchmcpserver`) for the repository's AL projects. The target environment comes from the git-ignored `aldc.local.json` next to `aldc.yaml`.

- **Start mode** (`aprodaAldc.alMcp.start`, user settings only): `auto` (default) starts the server once when an AL workspace is open; `manual` starts it only through **Start AL MCP Server** or the confirmed `startAlMcp` chat tool. Agents read the mode through `#aldcConfiguration` (`local.alMcp`), never ask about starting the server, and report which route they used.
- **Switching it off**: use VS Code's own MCP server control (Chat *Customizations* → *MCP Servers* → `al-mcp` → *Disable (Workspace)* or *Disable (Globally)*). Agents then see no `al-mcp` tools and use the Deploy-Run-Verify engine. There is no `off` start mode.
- **Select AL Target** lists every `launch.json` configuration with a `server` and writes `aldc.local.json`. Configurations with blocking issues are shown with their issue codes and cannot be picked. Selecting a target is not an environment acknowledgement; deploying still needs the confirmation in chat.
- **Store Credential for AL Target** (for `UserPassword` targets) opens a terminal that runs `Get-Credential` and saves the result in the Fkh credential store (`%LOCALAPPDATA%\AprodaFkh\credentials`). The password is typed into that terminal prompt only; the extension never reads, passes or logs it. The server restarts when the credential file appears.
- **One-time trust dialog**: the first start of an extension-provided MCP server shows VS Code's own MCP trust dialog. It is VS Code's and is not suppressed.

Without a valid target or credential the server still starts build-only (build, compile, diagnostics and symbol tools work; publish and test calls fail at call time).

## Development

Run `npm test` to compile and run focused tests. Run `npm run package` to produce `dist/aproda-aldc-<version>.vsix`.

## Internal Installation

Download the versioned release asset, for example `aproda-aldc-0.1.0.vsix`, from the internal GitHub release (signed in to GitHub with an Aproda-AG account; the repository is private) and install it with VS Code's **Extensions: Install from VSIX...** command, or run:

```powershell
code --install-extension .\aproda-aldc-0.1.0.vsix
```

The extension checks for a newer internal release at startup and through **Check for Extension Updates**. With a VS Code GitHub session it reads the release tags through the GitHub API, otherwise through the stored Git credential. Selecting **Update Extension** signs in to GitHub when needed, downloads the release VSIX, installs it, and offers to reload VS Code.

## Release

Update `package.json` and `CHANGELOG.md`, validate the candidate, then merge it to `aproda`. A merge does not release. Someone with write access then runs **Release Aproda ALDC VSIX** from `aproda` with the exact version (`gh workflow run aproda-vscode-extension-release.yaml --ref aproda -f version=<semver>`). The workflow validates the version, runs tests, packages `aproda-aldc-<semver>.vsix`, creates the matching `vscode-ext/v<semver>` tag and the GitHub Release. Do not create or push VSIX release tags manually.