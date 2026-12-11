<#
.SYNOPSIS
    Aproda ALDC — one-time migration away from the retired Deploy-Run-Verify config files (E-010 Wave C, D-56).

.DESCRIPTION
    The Deploy-Run-Verify engine no longer reads `deploy-run-verify.config.jsonc` / `testloop.config.jsonc`;
    everything is derived from the AL target selection, the repository and the machine. This script removes
    what the old setup left behind in a project. Idempotent; a no-op on an already-migrated project.

      1. Finds every `deploy-run-verify.config.jsonc` / `testloop.config.jsonc` with a bounded scan and
         classifies it with git: tracked-clean, tracked-modified, staged or untracked. An unreadable
         folder is reported as manual, never treated as empty.
      2. Carries over ONLY the schema sync mode: `ForceSync` is written to `aldc.local.json -> drv.syncMode`
         when every found file that sets `fkhSyncMode` says ForceSync, all of them parse (JSONC), the
         developer already has a valid AL target selection and no `drv.syncMode` yet. Otherwise nothing is
         written and the report says why. `aldc.local.json` is never created; target, company and paths
         are never copied.
      3. Untracks (`git rm --cached`, exit code checked) and then deletes each found file. A failed
         untrack keeps the file and reports it as manual. Untracked, staged and locally modified files
         are flagged "not recoverable from git" and deleted (DEC-C13) only when the caller confirmed
         them: the VS Code extension sets $env:APRODA_DRV_DELETE_UNRECOVERABLE = '1' after its Apply
         preview. Without it (Start-Pull, manual runs) they are kept and reported as manual.
      4. Untracks `.github/tools/aproda-sync/Start-Pull.ps1` and `Start-Push.ps1` if they are tracked
         (they are machine-local copies; the files stay on disk).
      5. Reports (never edits) any `.vscode/tasks.json` that still references the Deploy-Run-Verify
         script or one of the retired config files.
      6. Prints a summary and the follow-ups.

    Output lines are machine-parsable (the VS Code extension parses them for the Apply preview):
        Init 6: [delete] <relpath> (<class>[; not recoverable from git])
        Init 6: [untrack] <relpath>[ (kept on disk)]
        Init 6: [syncMode] ...   Init 6: [manual] ...   Init 6: [current] ...   Init 6: [next] ...

    SRP-safe: content-load and invoke (no path-based dot-sourcing / execution):

        $src = Get-Content "$env:APRODA_SYNC_SCRIPTDIR\Migrate-AprodaDrvConfig.ps1" -Raw
        & ([ScriptBlock]::Create($src))

.PARAMETER ProjectRoot
    Optional: lets a caller that is NOT inside the project (the VS Code extension runs this from the
    managed fork cache) target the project explicitly.

.PARAMETER WhatIf
    Dry-run: print every file that would be deleted/untracked (with its class), change nothing.

.NOTES
    Decision: D-56 (decisions.aproda.md); plan E-010-wave-c.plan.md §7. Sibling of
    Migrate-AprodaProjectLayout.ps1; chained by Initialize-AprodaProject.ps1 as Init 6.
#>
[CmdletBinding(SupportsShouldProcess = $true)]
param(
    [string]$ProjectRoot
)

$ErrorActionPreference = 'Stop'

# ── Resolve roots (same self-location + .git-walk pattern as Migrate-AprodaProjectLayout.ps1) ──
$scriptDir = $PSScriptRoot
if ([string]::IsNullOrWhiteSpace($scriptDir)) {
    $scriptDir = $env:APRODA_SYNC_SCRIPTDIR
}
if ([string]::IsNullOrWhiteSpace($scriptDir)) {
    throw "Cannot resolve script directory. Set `$env:APRODA_SYNC_SCRIPTDIR when loading content-based."
}

if (-not [string]::IsNullOrWhiteSpace($ProjectRoot)) {
    if (-not (Test-Path -LiteralPath $ProjectRoot)) {
        throw "ProjectRoot does not exist: $ProjectRoot"
    }
    $projectRoot = (Resolve-Path -LiteralPath $ProjectRoot).Path
}
else {
    $gitRoot = $null
    $dir = Get-Item -LiteralPath $scriptDir
    while ($null -ne $dir) {
        if (Test-Path -LiteralPath (Join-Path $dir.FullName '.git')) { $gitRoot = $dir.FullName; break }
        $dir = $dir.Parent
    }
    if ($gitRoot) { $projectRoot = $gitRoot }
    else { $projectRoot = (Resolve-Path (Join-Path $scriptDir '..\..\..')).Path }
}
$projectRoot = [IO.Path]::GetFullPath($projectRoot).TrimEnd('\', '/')

$configNames = @('deploy-run-verify.config.jsonc', 'testloop.config.jsonc')
$deleteUnrecoverable = ($env:APRODA_DRV_DELETE_UNRECOVERABLE -eq '1')
$untrackOnlyList = @('.github/tools/aproda-sync/Start-Pull.ps1', '.github/tools/aproda-sync/Start-Push.ps1')

# ── Helpers ───────────────────────────────────────────────────────────────────
# Local copy of Find-DeployRunVerifyFiles (skills/skill-aproda-deploy-run-verify/scripts/AprodaDeployRunVerify.psm1, P-11):
# this script must run standalone in a consumer project, so the engine module is not loaded. KEEP THE EXCLUSION
# RULES IDENTICAL: skip .git, .external, .alpackages, node_modules, .github\skills, .github\tools, reparse points
# (junctions/symlinks) and nested git repositories; unreadable folders are collected, never treated as absent.
function Find-ProjectFiles {
    param([string]$Root, [string[]]$Patterns)
    $skipNames = @('.git', '.external', '.alpackages', 'node_modules')
    $skipRelative = @('.github\skills', '.github\tools')
    $files = [System.Collections.Generic.List[string]]::new()
    $unreadable = [System.Collections.Generic.List[string]]::new()
    $rootFull = [IO.Path]::GetFullPath($Root).TrimEnd('\', '/')
    $stack = [System.Collections.Generic.Stack[string]]::new()
    $stack.Push($rootFull)
    while ($stack.Count -gt 0) {
        $current = $stack.Pop()
        $entries = $null
        try { $entries = @(Get-ChildItem -LiteralPath $current -Force -ErrorAction Stop) }
        catch { $unreadable.Add($current); continue }
        foreach ($entry in $entries) {
            if ($entry.PSIsContainer) {
                if ($entry.Name -in $skipNames) { continue }
                if ($entry.Attributes -band [IO.FileAttributes]::ReparsePoint) { continue }
                $relative = $entry.FullName.Substring($rootFull.Length).TrimStart('\', '/')
                if ($relative -in $skipRelative) { continue }
                if (Test-Path -LiteralPath (Join-Path $entry.FullName '.git')) { continue }
                $stack.Push($entry.FullName)
            }
            else {
                foreach ($pattern in $Patterns) {
                    if ($entry.Name -like $pattern) { $files.Add($entry.FullName); break }
                }
            }
        }
    }
    return [pscustomobject]@{ Files = @($files | Sort-Object { $_.ToLowerInvariant() }); Unreadable = @($unreadable) }
}

function Get-RelativePath {
    param([string]$FullPath)
    return ($FullPath.Substring($projectRoot.Length).TrimStart('\', '/') -replace '\\', '/')
}

function Invoke-ProjectGit {
    # Never throws on a non-zero exit (callers check Ok); stderr is folded into Output.
    param([string[]]$GitArguments)
    $savedPreference = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        $output = @(& git --literal-pathspecs -C $projectRoot @GitArguments 2>&1 | ForEach-Object { "$_" })
        $code = $LASTEXITCODE
    }
    catch {
        $output = @($_.Exception.Message)
        $code = -1
    }
    finally { $ErrorActionPreference = $savedPreference }
    return [pscustomobject]@{ Ok = ($code -eq 0); Output = $output }
}

function Get-GitClass {
    # tracked-clean | tracked-modified | staged | untracked ; $null when git cannot answer.
    param([string]$Relative)
    $tracked = Invoke-ProjectGit @('ls-files', '--', $Relative)
    if (-not $tracked.Ok) { return $null }
    $isTracked = (@($tracked.Output | Where-Object { $_ }).Count -gt 0)
    if (-not $isTracked) { return [pscustomobject]@{ Class = 'untracked'; Recoverable = $false } }
    $status = Invoke-ProjectGit @('status', '--porcelain', '--', $Relative)
    if (-not $status.Ok) { return $null }
    $line = @($status.Output | Where-Object { $_ })[0]
    if (-not $line -or $line.Length -lt 2) { return [pscustomobject]@{ Class = 'tracked-clean'; Recoverable = $true } }
    $worktree = $line[1]
    if ($worktree -ne ' ') { return [pscustomobject]@{ Class = 'tracked-modified'; Recoverable = $false } }
    # Staged content (add, modify, rename) is not in HEAD: git rm --cached drops the only copy git has.
    return [pscustomobject]@{ Class = 'staged'; Recoverable = $false }
}

function ConvertFrom-Jsonc {
    # Strips // and /* */ comments outside strings and trailing commas, then parses.
    param([string]$Text)
    $sb = [System.Text.StringBuilder]::new()
    $i = 0
    $n = $Text.Length
    $inString = $false
    while ($i -lt $n) {
        $c = $Text[$i]
        if ($inString) {
            [void]$sb.Append($c)
            if ($c -eq '\' -and ($i + 1) -lt $n) { $i++; [void]$sb.Append($Text[$i]) }
            elseif ($c -eq '"') { $inString = $false }
            $i++
            continue
        }
        if ($c -eq '"') { $inString = $true; [void]$sb.Append($c); $i++; continue }
        if ($c -eq '/' -and ($i + 1) -lt $n -and $Text[$i + 1] -eq '/') {
            while ($i -lt $n -and $Text[$i] -ne "`n") { $i++ }
            continue
        }
        if ($c -eq '/' -and ($i + 1) -lt $n -and $Text[$i + 1] -eq '*') {
            $i += 2
            while ($i -lt $n -and -not ($Text[$i] -eq '*' -and ($i + 1) -lt $n -and $Text[$i + 1] -eq '/')) { $i++ }
            $i += 2
            continue
        }
        [void]$sb.Append($c)
        $i++
    }
    $stripped = $sb.ToString()
    $out = [System.Text.StringBuilder]::new()
    $inString = $false
    for ($i = 0; $i -lt $stripped.Length; $i++) {
        $c = $stripped[$i]
        if ($inString) {
            [void]$out.Append($c)
            if ($c -eq '\' -and ($i + 1) -lt $stripped.Length) { $i++; [void]$out.Append($stripped[$i]) }
            elseif ($c -eq '"') { $inString = $false }
            continue
        }
        if ($c -eq '"') { $inString = $true; [void]$out.Append($c); continue }
        if ($c -eq ',') {
            $j = $i + 1
            while ($j -lt $stripped.Length -and [char]::IsWhiteSpace($stripped[$j])) { $j++ }
            if ($j -lt $stripped.Length -and ($stripped[$j] -eq '}' -or $stripped[$j] -eq ']')) { continue }
        }
        [void]$out.Append($c)
    }
    return ($out.ToString() | ConvertFrom-Json -ErrorAction Stop)
}

# ── Output collections ────────────────────────────────────────────────────────
$lines = [System.Collections.Generic.List[object]]::new()
function Add-Line {
    param([string]$Tag, [string]$Text, [string]$Color = '')
    $lines.Add([pscustomobject]@{ Tag = $Tag; Text = $Text; Color = $Color })
}
$deleted = 0; $deletedUnrecoverable = 0; $stagedDeletions = 0; $untrackedKept = 0; $manualCount = 0; $actionCount = 0

# ── Step 1: find + classify ───────────────────────────────────────────────────
$scan = Find-ProjectFiles -Root $projectRoot -Patterns ($configNames + @('tasks.json'))
$configFiles = @($scan.Files | Where-Object { (Split-Path -Leaf $_) -in $configNames })
$taskFiles = @($scan.Files | Where-Object { (Split-Path -Leaf $_) -eq 'tasks.json' -and (Split-Path -Leaf (Split-Path -Parent $_)) -eq '.vscode' })

foreach ($folder in $scan.Unreadable) {
    Add-Line 'manual' "Folder not readable: $(Get-RelativePath $folder) -- retired config files there (if any) were not checked; check it manually." 'Yellow'
    $manualCount++
}

$items = [System.Collections.Generic.List[object]]::new()
foreach ($file in $configFiles) {
    $relative = Get-RelativePath $file
    $classification = Get-GitClass $relative
    if ($null -eq $classification) {
        Add-Line 'manual' "$relative -- git could not classify the file (not a git working copy, or git failed); file kept." 'Yellow'
        $manualCount++
        continue
    }
    $items.Add([pscustomobject]@{ Full = $file; Relative = $relative; Class = $classification.Class; Recoverable = $classification.Recoverable })
}

# ── Step 2: sync mode carry-over (ForceSync only) ─────────────────────────────
$carryFailed = $false
$targetLibraryLoaded = $false
if ($items.Count -gt 0) {
    # Consumer: .github\tools\aproda-sync -> .github\skills; fork / extension cache: tools\aproda-sync -> skills.
    foreach ($candidate in @(
            (Join-Path $scriptDir '..\..\skills\skill-aproda-al-mcp\scripts\AprodaAlTarget.ps1'),
            (Join-Path $projectRoot '.github\skills\skill-aproda-al-mcp\scripts\AprodaAlTarget.ps1'),
            (Join-Path $projectRoot 'skills\skill-aproda-al-mcp\scripts\AprodaAlTarget.ps1'))) {
        if (Test-Path -LiteralPath $candidate -PathType Leaf) {
            . ([ScriptBlock]::Create((Get-Content -LiteralPath $candidate -Raw)))
            $targetLibraryLoaded = $true
            break
        }
    }
    $syncValues = [System.Collections.Generic.List[string]]::new()
    $parseProblem = $null
    foreach ($item in $items) {
        try {
            $json = ConvertFrom-Jsonc ([IO.File]::ReadAllText($item.Full))
            $prop = if ($json -is [System.Management.Automation.PSCustomObject]) { $json.PSObject.Properties['fkhSyncMode'] } else { $null }
            if ($prop -and $null -ne $prop.Value) { $syncValues.Add([string]$prop.Value) }
        }
        catch { $parseProblem = "$($item.Relative) does not parse as JSONC" }
    }
    $reason = $null
    $wantsForceSync = $false
    if ($parseProblem) { $reason = $parseProblem }
    elseif ($syncValues.Count -gt 0) {
        $forceCount = @($syncValues | Where-Object { $_ -ieq 'ForceSync' }).Count
        if ($forceCount -eq $syncValues.Count) { $wantsForceSync = $true }
        elseif ($forceCount -gt 0) { $reason = "the found configs disagree on fkhSyncMode ($($syncValues -join ', '))" }
    }
    if ($reason -or $wantsForceSync) {
        if (-not $reason -and $wantsForceSync) {
            if (-not $targetLibraryLoaded) { $reason = 'the AL target library (skill-aproda-al-mcp) is not in this project yet' }
            else {
                $selection = Get-AprodaAlLocalSelection -RepositoryRoot $projectRoot
                if ($selection.State -notin @('configured', 'stale')) {
                    $reason = "no valid AL target selection in aldc.local.json (state: $($selection.State)); run Select AL Target first"
                }
                else {
                    $hasSyncMode = $false
                    try {
                        $local = [IO.File]::ReadAllText($selection.Path) | ConvertFrom-Json -ErrorAction Stop
                        if ($local.PSObject.Properties['drv'] -and $local.drv -is [System.Management.Automation.PSCustomObject] -and $local.drv.PSObject.Properties['syncMode']) { $hasSyncMode = $true }
                    }
                    catch { $hasSyncMode = $true }
                    if ($hasSyncMode) { $reason = 'drv.syncMode is already set in aldc.local.json (kept)' }
                }
            }
        }
        if ($reason) {
            Add-Line 'syncMode' "fkhSyncMode not applied: $reason." 'Yellow'
        }
        elseif ($wantsForceSync) {
            if ($PSCmdlet.ShouldProcess($selection.Path, 'Write drv.syncMode = ForceSync')) {
                try {
                    Set-AprodaAlLocalDrv -RepositoryRoot $projectRoot -SyncMode ForceSync | Out-Null
                    Add-Line 'syncMode' 'fkhSyncMode ForceSync carried over to aldc.local.json -> drv.syncMode.' 'Green'
                    $actionCount++
                }
                catch {
                    $carryFailed = $true
                    Add-Line 'syncMode' "fkhSyncMode not applied: writing aldc.local.json failed ($($_.Exception.Message))." 'Yellow'
                }
            }
            else {
                Add-Line 'syncMode' 'fkhSyncMode ForceSync would be carried over to aldc.local.json -> drv.syncMode.' 'Green'
            }
        }
    }
}

# ── Step 3: untrack + delete ──────────────────────────────────────────────────
foreach ($item in $items) {
    $flag = if ($item.Recoverable) { '' } else { '; not recoverable from git' }
    if ($carryFailed) {
        Add-Line 'manual' "$($item.Relative) -- kept because its sync mode could not be carried over; re-run Apply Toolkit after fixing aldc.local.json." 'Yellow'
        $manualCount++
        continue
    }
    if (-not $item.Recoverable -and -not $deleteUnrecoverable) {
        Add-Line 'manual' "$($item.Relative) ($($item.Class); not recoverable from git) -- kept: copy what you still need, then delete it, or run Apply Toolkit in VS Code, which previews and asks first." 'Yellow'
        $manualCount++
        continue
    }
    $tracked = ($item.Class -ne 'untracked')
    if ($WhatIfPreference) {
        if ($tracked) { Add-Line 'untrack' $item.Relative }
        Add-Line 'delete' "$($item.Relative) ($($item.Class)$flag)" $(if ($item.Recoverable) { '' } else { 'Yellow' })
        continue
    }
    if ($tracked) {
        # -f only drops the index entry (--cached); needed for MM files, which DEC-C13 deletes anyway (flagged above).
        $rm = Invoke-ProjectGit @('rm', '--cached', '-f', '-q', '--', $item.Relative)
        if (-not $rm.Ok) {
            Add-Line 'manual' "$($item.Relative) -- git rm --cached failed ($(($rm.Output -join ' ').Trim())); file kept. Untrack and delete it manually." 'Yellow'
            $manualCount++
            continue
        }
        Add-Line 'untrack' $item.Relative
        $stagedDeletions++
    }
    try {
        Remove-Item -LiteralPath $item.Full -Force
        Add-Line 'delete' "$($item.Relative) ($($item.Class)$flag)" $(if ($item.Recoverable) { 'Green' } else { 'Yellow' })
        $deleted++
        if (-not $item.Recoverable) { $deletedUnrecoverable++ }
        $actionCount++
    }
    catch {
        Add-Line 'manual' "$($item.Relative) -- untracked but could not be deleted ($($_.Exception.Message)); delete it manually." 'Yellow'
        $manualCount++
    }
}
if ($WhatIfPreference) {
    $actionCount += $items.Count
}

# ── Step 4: untrack the machine-local sync scripts (files stay on disk) ──────
foreach ($relative in $untrackOnlyList) {
    $listed = Invoke-ProjectGit @('ls-files', '--', $relative)
    if (-not $listed.Ok -or @($listed.Output | Where-Object { $_ }).Count -eq 0) {
        Add-Line 'current' "$relative is not tracked."
        continue
    }
    if ($WhatIfPreference) {
        Add-Line 'untrack' "$relative (kept on disk)"
        $actionCount++
        continue
    }
    $rm = Invoke-ProjectGit @('rm', '--cached', '-q', '--', $relative)
    if ($rm.Ok) {
        Add-Line 'untrack' "$relative (kept on disk)"
        $stagedDeletions++
        $actionCount++
    }
    else {
        Add-Line 'manual' "$relative -- git rm --cached failed ($(($rm.Output -join ' ').Trim())); run it manually." 'Yellow'
        $manualCount++
    }
}

# ── Step 5: tasks.json references (report only) ──────────────────────────────
$taskHits = 0
foreach ($taskFile in $taskFiles) {
    $taskText = Get-Content -LiteralPath $taskFile -Raw -ErrorAction SilentlyContinue
    if ($taskText -and $taskText -match 'Invoke-AprodaDeployRunVerify|deploy-run-verify\.config|testloop\.config') {
        Add-Line 'manual' "$(Get-RelativePath $taskFile) still references Invoke-AprodaDeployRunVerify / a retired config file -- remove or adapt this task manually (not edited)." 'Yellow'
        $manualCount++
        $taskHits++
    }
}
if ($taskHits -eq 0) { Add-Line 'current' 'No .vscode/tasks.json references the retired Deploy-Run-Verify config.' }

# ── Step 6: summary + follow-ups ─────────────────────────────────────────────
if ($items.Count -eq 0) { Add-Line 'current' 'No retired Deploy-Run-Verify config file found.' }
$summaryNeeded = ($actionCount -gt 0 -or $manualCount -gt 0)
if ($summaryNeeded -and -not $WhatIfPreference) {
    $parts = @()
    if ($stagedDeletions -gt 0) { $parts += "$stagedDeletions staged deletion(s)" }
    if ($deleted -gt 0) { $parts += "$deleted file(s) deleted" }
    if ($deletedUnrecoverable -gt 0) { $parts += "$deletedUnrecoverable of them not recoverable from git" }
    if ($parts.Count -gt 0) { Add-Line 'summary' ($parts -join ', ') 'Green' }
}
if ($items.Count -gt 0) {
    $selectionState = 'unknown'
    if ($targetLibraryLoaded) { $selectionState = (Get-AprodaAlLocalSelection -RepositoryRoot $projectRoot).State }
    if ($selectionState -notin @('configured', 'stale')) {
        Add-Line 'next' 'Run "Select AL Target" (stores the AL target in aldc.local.json); the Deploy-Run-Verify engine needs it.'
    }
    Add-Line 'next' 'The agent asks for the Business Central company once on the first test run and stores it in aldc.local.json -> drv.companyName.'
    if ($stagedDeletions -gt 0) { Add-Line 'next' 'Commit the staged deletions (git status shows them).' }
}

if (-not $summaryNeeded -and $items.Count -eq 0 -and $manualCount -eq 0) {
    Write-Host 'Init 6: Deploy-Run-Verify config migration already current -- nothing to migrate.' -ForegroundColor Green
}
foreach ($entry in $lines) {
    $text = "Init 6: [$($entry.Tag)] $($entry.Text)"
    if ($entry.Color) { Write-Host $text -ForegroundColor $entry.Color } else { Write-Host $text }
}
if ($WhatIfPreference) {
    Write-Host 'Init 6: dry-run -- no files were changed.' -ForegroundColor Yellow
}
