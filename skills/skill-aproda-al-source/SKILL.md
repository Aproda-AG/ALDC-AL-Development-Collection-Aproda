---
name: skill-aproda-al-source
description: "How to read the AL source code of dependency objects (Base App, System App, other apps in .alpackages) such as Customer, Sales-Post, Cust. Ledger Entry: procedure bodies, triggers, events, field definitions. Use whenever you need the code behind a non-workspace object, a .dal file or an al-preview URI. NEVER unzip .app files. Aproda custom skill (D-58)."
---

# Skill: AL Source of Dependency Objects

> **Aproda custom skill** — D-58 ([`../../decisions.aproda.md`](../../decisions.aproda.md)).

## Hard rule

**NEVER unzip, extract or open `.app` files** (no `Expand-Archive`, `ZipFile`, `7z`, no reading `SymbolReference.json`). Explicitly forbidden by the user. Not even as a fallback — the fallback is step 3.

## Route (in this order)

1. **Object in the workspace** (own `source`/`test`): read the `.al` file. `usages` works there.
2. **Dependency object, referenced from a workspace file → `bclsp_goToDefinition` (preferred, no script).** Call it with the file URI of the workspace `.al` file and **line/character (zero-based) on the type name** of the reference, e.g. `Item` in `Item: Record Item;` or `Sales-Post` in `Codeunit "Sales-Post"` (on the variable name it returns "No definition found"; `symbolName` only finds symbols defined in that file). Any character position inside the type name (also inside its quotes) works — count columns in the line you viewed; both are zero-based. Use the mapped-drive path in the `uri`, e.g. `file:///I:/<path to the project>/source/….al` (with or without `%20` verified). The `bclsp_*` tools may be *deferred*: load them first via `tool_search_tool` (query `bclsp_goToDefinition`). It returns a **real file** in the language server's cache, with full source including bodies:

   ```
   file:///C:/Users/<user>/AppData/Local/al-lsp-for-agents/preview-cache/<hash>/source/<Type>/<Id>/<Name>.al line <N>
   ```

   - Convert to a Windows path (`%20` → space) and read it with `grep` + `view` / `view_range` starting at `<N>` (if `grep`/`glob` fail with "Network (UNC) paths are not permitted", see *Search fallback* below) — `view` accepts this path, unlike `al-preview:` URIs. Do not read whole files (Sales-Post ≈ 800 k chars). Take the path from the tool result every time: the `<hash>` folder depends on the workspace/project and changed after a reload.
   - **A `/` in the object name** (`G/L Entry`, `Sales-Post (Yes/No)`) is the Unicode fraction slash `⁄` (U+2044) in the file name, URL-encoded as `%E2%81%84`. Decode `%E2%81%84` to `⁄` — not to `/` — e.g. `…\Table\17\G⁄L Entry.al` (verified with `view`). A reference may sit anywhere, e.g. inside `CalcFormula = sum("G/L Entry"…)`: point at the quoted name.
   - Pointing at a **member call** (`SalesReleaseMgt.ReleaseSalesHeader(…)`, position on the member name) returns the line of that procedure in the object file.
   - Verified types: `Table` (Item, Item Ledger Entry), `Codeunit` (Sales-Post, Release Sales Document), `Page`, `Report`, `Interface` (Price Calculation). Needs the `bclsp_*` tools (extension SShadowSdk.al-lsp-for-agents) in the session; the workspace project must be the one whose `.alpackages` hold the package.
   - `bclsp_hover` on the same position returns the field list incl. fields added by other extensions ("Added in '<app>'").
   - Not reachable this way (no workspace reference, or `bclsp_*` unavailable) → step 2b.

   **2b. `Get-AlSource.ps1`.** It starts the AL Language extension's own language server and asks it for the `.dal` source — the same call VS Code makes for F12 (`al/previewDocument`). Needs the AL Language extension installed (VS Code does not have to be running), and a project folder with `app.json` + `.alpackages`.

   ```powershell
   pwsh -NoProfile -Command "& ([ScriptBlock]::Create((Get-Content -LiteralPath '<toolkitRoot>\skills\skill-aproda-al-source\scripts\Get-AlSource.ps1' -Raw))) -ProjectPath '<AL project dir>' -Item 'Table/18','Codeunit/80'"
   ```

   - `-Item` is `Type/Id` (verified: `Table`, `Codeunit`, `Page`, `Report`, `Enum`) **or** the `symbolId` that `al_symbolsearch` returns (object *or* member, e.g. `…:Table:Cust\t Ledger Entry.:Field:Amount`; pass the `\t` as written). The symbolId route needs no object ID and returns the **line** of the member.
   - **Interfaces** have no object ID: use the `symbolId` route only (e.g. `:<appId>:Interface:IAgentFactory`; verified).
   - No ID known: `al_symbolsearch` (`query`=object name, `kinds`=[…]) → take its `id`. Alternative from your own code: step 2 (`bclsp_goToDefinition`). `bclsp_hover` adds signature, doc comment and `Source: <package version>`.
   - Several items per call (one ~10 s server start). Output: one row per object with `Path` (`%TEMP%\al-source\<Type>_<Id>.dal`), `Chars`, `Line`.
   - **Do not read the whole file** (Sales-Post ≈ 800 k chars): `grep` for the procedure (fallback: *Search fallback* below), then `view` with `view_range` (start at `Line`).
   - Source comes from the `.alpackages` of that project. If several versions of a package are there, the language server uses the **highest** one (measured: Base App 28.4 although `app.json` asks for 26.0; `bclsp_hover` shows it as `Source: …`) — say so when versions differ. Objects of your own app come back as a bare skeleton — use step 1.

   **2c. Aproda apps (ASDS, ASDC, ASSC, …) come back as a bare skeleton** (49–52 chars for a codeunit; their packages carry no source), tables only list fields. Their source lives in Azure DevOps — search it with the ADO MCP and read the file there, still without touching the `.app`:

   1. `ado-search_code` with the object, procedure or event name (e.g. `CheckAllowCopySales`); the hit names project, repository, path and branch.
   2. `ado-repo_file action=get_content` with that project, repository (name works), path and `version: develop` to read the whole file.

   This needs the **user's Azure DevOps login** (the ADO MCP signs in as the user; it works in this setup). Without a login, or without a hit, report it and ask — do not fall back to unzipping. The branch `develop` can be newer than the installed app version: compare with the version shown in the runtime call stack (e.g. `ASDS … version 26.0.0.54`) and say so when they may differ.
3. **Last resort only** (the script fails or no `.alpackages`): `I:\_Cronus\BCApps` — already unpacked, read-only BC source, **version 30**, may differ from the project's Base App version (say so). Start with `BC-CODE-INDEX.md` there; `src\Layers\W1\BaseApp` is the base layer (country layers hold only new/replaced files), e.g. `…\W1\BaseApp\Sales\Customer\Customer.Table.al`.

## Search fallback (when `grep` / `glob` fail)

If the session's working directory is a UNC share (`\\?\UNC\…`), the built-in `grep` and `glob` tools fail for **every** path (even local ones like `%TEMP%` or the preview cache) with `Network (UNC) paths are not permitted`. `view` and PowerShell are not affected **as long as you use the mapped-drive path** (`I:\…`); `view` rejects the `\\?\UNC\…` form with the same error. Do not give up or guess — search through PowerShell instead:

```powershell
Select-String -Path '<file or dir\*.al>' -Pattern '<text>' | ForEach-Object { "$($_.LineNumber): $($_.Line)" }
# recursive: Get-ChildItem -Recurse -Filter *.al <dir> | Select-String -Pattern '<text>'
# or rg (VS Code ships ripgrep): rg -n '<text>' <dir>
```

Then `view` with `view_range` from the reported line. This also finds the workspace reference you need for `bclsp_goToDefinition` (step 2), e.g. `Get-ChildItem '<source>' -Recurse -Filter *.al | Select-String -Pattern 'Codeunit "Available to Promise"'`.

## What does not give source (measured)

`al_symbolsearch` / `al_symbolrelations` = metadata only (fields, signatures, relations). `bclsp_hover` / `bclsp_documentSymbols` / `bclsp_findReferences` / `bclsp_symbolRelations` = locations, signatures, field lists, doc comments, no procedure bodies (the bodies come from the file `bclsp_goToDefinition` points to, step 2); `bclsp_goToDefinition` returns no result for built-in methods such as `SetRange`, and `bclsp_hover` finds local variables only by position, not by `symbolName`. `al-symbols-mcp` (optional community server, not bundled) analyses compiled symbols, not source — also no bodies. `usages` = workspace only. `view` cannot open `al-preview:` URIs (it appends them to the working folder and calls `stat`), whatever the path form. `altool launchlspserver` has no `al/previewDocument` and returns `null` for Base App definitions. `code --file-uri al-preview://…` opens nothing. If the prefixed `al-mcp-al_symbolrelations` errors, use the plain `al_symbolrelations`.

## Background (only if the script breaks)

Server: `<ms-dynamics-smb.al-*>\bin\Microsoft.Dynamics.Nav.EditorServices.Host.exe` (stdio, JSON-RPC). Sequence: `initialize` → `initialized` → `al/setActiveWorkspace {settings:{workspacePath,setActiveWorkspace:true,alResourceConfigurationSettings:{packageCachePaths:[…]}}}` → `al/gotodefinition {symbolId}` (returns the URI) and `al/previewDocument {Uri:"al-preview://allang/source/<Type>/<Id>/x.dal"}` (returns `content`; the name segment is ignored for objects with an ID, but not for interfaces — `Get-AlSource.ps1` reuses the URI from `gotodefinition`). The URI scheme is `al-preview` (with hyphen). Request types: `Microsoft.Dynamics.Nav.EditorServices.Protocol.dll` (reflection).
