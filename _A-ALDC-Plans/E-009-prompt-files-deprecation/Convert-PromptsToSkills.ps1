# E-009 / D-57 — one-off conversion of prompts/*.prompt.md into flat workflow skills.
# Fork-only (lives under _A-ALDC-Plans/, never synced). Rerunnable only against a tree that still has
# prompts/ (e.g. `git worktree add <dir> <commit-before-E-009>`): overwrites skills/<name>/SKILL.md.
# Not converted here: al-agent.instructions / al-agent.build-instructions (merged by hand into skill-agent-instructions, D7).
# SRP-safe run from the repo root:
#   & ([scriptblock]::Create((Get-Content -Raw _A-ALDC-Plans\E-009-prompt-files-deprecation\Convert-PromptsToSkills.ps1))) -Root (Get-Location).Path
param([string]$Root = (Get-Location).Path)
$ErrorActionPreference = 'Stop'
$nl = "`r`n"

$map = [ordered]@{
  'al-spec.create'      = @{ skill = 'skill-al-spec-create';  hint = '[req_name] [LOW|MEDIUM|HIGH]'
    inputs = [ordered]@{ req_name = 'Requirement name (`.github/plans/{req_name}/`)'; Complexity = '`LOW`, `MEDIUM` or `HIGH`' }
    tools = @(
      @('al_symbolsearch', 'Verifying every subscribed base-app event exists (Step 1.3)', 'Required — stop'),
      @('al_getnextobjectid', 'Allocating object IDs inside `app.json` `idRanges`', 'Optional — allocate from `idRanges` by hand and say so'),
      @('bclsp_documentSymbols', 'Alternative symbol lookup against `.alpackages/`', 'Optional — `al_symbolsearch` suffices')) }
  'al-build'            = @{ skill = 'skill-al-build'; hint = '[Development|Testing|Production]'
    inputs = [ordered]@{ DeploymentType = 'Target environment type: `Development`, `Testing` or `Production`' }
    tools = @(
      @('al_build', 'Compiling and packaging', 'Required — stop'),
      @('al_publish', 'Deploying to the environment', 'Required for deploy — offer build-only'),
      @('al_get_diagnostics', 'Reading compiler diagnostics', 'Optional — read the build output instead'),
      @('al_downloadsymbols', 'Fetching missing symbols', 'Optional')) }
  'al-pr-prepare'       = @{ skill = 'skill-al-pr-prepare'; hint = '[Branch] [Reviewer]'
    inputs = [ordered]@{ Branch = 'Source branch of the pull request'; Reviewer = 'Optional reviewer to name in the draft' }
    tools = @(
      @('ADO MCP (`repo_pull_request`, `wit_work_item_comment_write`)', 'PR creation and work-item comment', 'Optional — fall back to `az` CLI per `skill-aproda-ado`')) }
  'al-memory.create'    = @{ skill = 'skill-al-memory-create' }
  'al-context.create'   = @{ skill = 'skill-al-context-create' }
  'al-initialize'       = @{ skill = 'skill-al-initialize'; hint = '[ProjectName] [EnvironmentName]'
    inputs = [ordered]@{ ProjectName = 'Name of the AL project'; EnvironmentName = 'Business Central environment name for `launch.json`' }
    tools = @(
      @('al_downloadsymbols', 'Downloading symbols', 'Optional — tell the user to run *AL: Download Symbols*')) }
  'al-agent.create'     = @{ skill = 'skill-al-agent-create'
    tools = @(
      @('al_getnextobjectid', 'Allocating object IDs', 'Optional — allocate from `app.json` `idRanges` by hand and say so'),
      @('al_symbolsearch', 'Verifying Agent SDK objects and signatures', 'Optional — mark affected code "unverified"')) }
  'al-agent.task'       = @{ skill = 'skill-al-agent-task'
    tools = @(
      @('al_symbolsearch', 'Verifying generated code against the runtime API availability matrix', 'Required — stop')) }
  'al-agent.test'       = @{ skill = 'skill-al-agent-test'
    tools = @(
      @('al_symbolsearch', 'Verifying test library and Agent SDK signatures', 'Optional — mark affected tests "unverified"')) }
  'al-doc-update.aproda' = @{ skill = 'skill-aproda-al-doc-update' }
}

function Get-ToolsBlock($tools) {
  $l = @('## Required tools (check first)', '',
    'Before step 1, confirm these tools are available to you (search deferred tools before concluding one',
    'is missing). Names differ by harness — match the bare name (`al_symbolsearch`) or the qualified one',
    '(`ms-dynamics-smb.al/al_symbolsearch`).', '',
    '| Tool | Needed for | If missing |', '|---|---|---|')
  foreach ($t in $tools) { $n = if ($t[0] -match '`') { $t[0] } else { "``$($t[0])``" }; $l += "| $n | $($t[1]) | $($t[2]) |" }
  $l += @('', 'If a **required** tool is missing: tell the user which tool, what it affects, and ask whether to stop',
    'or continue without it. Never silently skip the step it supports.', '')
  $l -join $nl
}

foreach ($kv in $map.GetEnumerator()) {
  $src = Join-Path $Root "prompts\$($kv.Key).prompt.md"
  $cfg = $kv.Value
  $raw = [IO.File]::ReadAllText($src) -replace "`r`n", "`n"
  $m = [regex]::Match($raw, '(?s)^---\n(.*?)\n---\n')
  $desc = ([regex]::Match($m.Groups[1].Value, '(?m)^description:\s*(.+)$')).Groups[1].Value.Trim()
  $body = $raw.Substring($m.Length).TrimStart("`n")
  $body = [regex]::Replace($body, '\$\{input:([A-Za-z_]+)\}', '{$1}')

  $insert = @()
  if ($cfg.inputs) {
    $i = @('## Inputs', '', 'Taken from the slash-command arguments. **If an input was not given, ask the user before step 1.**', '')
    foreach ($e in $cfg.inputs.GetEnumerator()) { $i += "- ``{$($e.Key)}`` — $($e.Value)" }
    $insert += ($i + '') -join "`n"
  }
  if ($cfg.tools) { $insert += (Get-ToolsBlock $cfg.tools) -replace "`r`n", "`n" }

  if ($insert) {
    $idx = [regex]::Match($body, '(?m)^## ').Index
    $body = $body.Substring(0, $idx) + ($insert -join "`n") + "`n" + $body.Substring($idx)
  }

  $fm = @('---', "name: $($cfg.skill)", "description: $desc")
  if ($cfg.hint) { $fm += "argument-hint: `"$($cfg.hint)`"" }
  $fm += @('disable-model-invocation: true', '---',
    "<!-- Converted from prompts/$($kv.Key).prompt.md (E-009, D-57). Upstream still ships the prompt: port Upstream changes here by hand. -->", '')
  $out = (($fm -join "`n") + "`n" + $body) -replace "`n", $nl

  $dir = Join-Path $Root "skills\$($cfg.skill)"
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  [IO.File]::WriteAllText((Join-Path $dir 'SKILL.md'), $out, (New-Object Text.UTF8Encoding $false))
  Write-Host "$($kv.Key) -> skills/$($cfg.skill)/SKILL.md"
}
