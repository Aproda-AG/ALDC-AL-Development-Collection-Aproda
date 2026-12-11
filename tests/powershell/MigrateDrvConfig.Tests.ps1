# E-010 Wave C (W-9 / W-13): Migrate-AprodaDrvConfig.ps1 (Init 6) against scratch git repositories.
# Self-contained harness (no Pester dependency). Run content-based (SRP-safe), pwsh 7, git on PATH:
#   $env:APRODA_TEST_REPOSITORY_ROOT = '<repo>'
#   Get-Content -LiteralPath tests\powershell\MigrateDrvConfig.Tests.ps1 -Raw | Invoke-Expression

Set-StrictMode -Off

$repositoryRoot = $env:APRODA_TEST_REPOSITORY_ROOT
if ([string]::IsNullOrWhiteSpace($repositoryRoot)) {
    $repositoryRoot = Split-Path -Parent (Split-Path -Parent (Split-Path -Parent $PSScriptRoot))
}
$syncRoot = Join-Path $repositoryRoot 'tools\aproda-sync'
$migrationSource = Get-Content -LiteralPath (Join-Path $syncRoot 'Migrate-AprodaDrvConfig.ps1') -Raw
$tempRoot = [System.IO.Path]::GetFullPath((Join-Path $env:TEMP ('aproda-drvmig-tests-' + [guid]::NewGuid().ToString('N'))))
$originalScriptDir = $env:APRODA_SYNC_SCRIPTDIR

$script:passed = 0
$script:failed = [System.Collections.Generic.List[string]]::new()

function Invoke-TestCase {
    param([string]$Name, [scriptblock]$Test)
    try {
        & $Test
        $script:passed++
        Write-Host "PASS: $Name"
    }
    catch {
        $script:failed.Add($Name)
        Write-Host "FAIL: $Name"
        Write-Host "      $($_.Exception.Message)"
    }
}

function Assert-True {
    param($Condition, [string]$Message)
    if (-not $Condition) { throw $Message }
}

function Assert-Match {
    param([string]$Text, [string]$Pattern, [string]$Message)
    if ($Text -notmatch $Pattern) { throw "$Message Pattern '$Pattern' not found in:`n$Text" }
}

function Assert-NoMatch {
    param([string]$Text, [string]$Pattern, [string]$Message)
    if ($Text -match $Pattern) { throw "$Message Unexpected pattern '$Pattern' in:`n$Text" }
}

function Write-TestFile {
    param([string]$Path, [string]$Content)
    $directory = Split-Path -Parent $Path
    if (-not (Test-Path -LiteralPath $directory)) { New-Item -ItemType Directory -Path $directory -Force | Out-Null }
    [System.IO.File]::WriteAllText($Path, $Content, [System.Text.UTF8Encoding]::new($false))
}

function Invoke-Git {
    param([string]$Repo, [string[]]$GitArguments)
    $output = & git -C $Repo @GitArguments 2>&1 | ForEach-Object { "$_" }
    if ($LASTEXITCODE -ne 0) { throw "git $($GitArguments -join ' ') failed: $output" }
    return $output
}

$validLaunch = '{ "version": "0.2.0", "configurations": [ { "name": "cfg-win", "type": "al", "request": "launch", "server": "http://nst.example.com", "serverInstance": "BC", "authentication": "Windows" } ] }'
$validLocal = "{`n  `"version`": 1,`n  `"target`": {`n    `"launchProject`": `"Base`",`n    `"launchConfig`": `"cfg-win`"`n  }`n}`n"
$forceSyncConfig = "{`n  // legacy config`n  `"alcPath`": `"C:\\x // not a comment`", /* block */`n  `"fkhSyncMode`": `"ForceSync`",`n}`n"
$addConfig = "{ `"fkhSyncMode`": `"Add`" }"

# Real scratch git repository: Base app with a valid launch.json, the given extra files committed.
function New-Repo {
    param([hashtable]$Committed = @{}, [string]$LocalJson)
    $repo = Join-Path $tempRoot ('r-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
    New-Item -ItemType Directory -Path $repo -Force | Out-Null
    Invoke-Git $repo @('init', '-q') | Out-Null
    Invoke-Git $repo @('config', 'user.email', 'test@example.com') | Out-Null
    Invoke-Git $repo @('config', 'user.name', 'Test') | Out-Null
    Invoke-Git $repo @('config', 'core.autocrlf', 'false') | Out-Null
    Write-TestFile (Join-Path $repo '.github\aldc.yaml') "toolkitRoot: `".`"`n"
    Write-TestFile (Join-Path $repo 'Base\app.json') '{ "name": "Base", "publisher": "F", "version": "1.0.0.0", "id": "11111111-1111-1111-1111-111111111111" }'
    Write-TestFile (Join-Path $repo 'Base\.vscode\launch.json') $validLaunch
    foreach ($relative in $Committed.Keys) { Write-TestFile (Join-Path $repo $relative) $Committed[$relative] }
    Invoke-Git $repo @('add', '-A') | Out-Null
    Invoke-Git $repo @('commit', '-q', '-m', 'init') | Out-Null
    if ($LocalJson) { Write-TestFile (Join-Path $repo '.github\aldc.local.json') $LocalJson }
    return $repo
}

function Invoke-Migration {
    # Default = the Apply Toolkit path (extension confirmed the preview); -Unconfirmed = Start-Pull / manual run.
    param([string]$Repo, [switch]$DryRun, [switch]$Unconfirmed)
    $env:APRODA_SYNC_SCRIPTDIR = $syncRoot
    $env:APRODA_DRV_DELETE_UNRECOVERABLE = if ($Unconfirmed) { $null } else { '1' }
    try {
        if ($DryRun) { return (& ([ScriptBlock]::Create($migrationSource)) -ProjectRoot $Repo -WhatIf *>&1 | Out-String) }
        return (& ([ScriptBlock]::Create($migrationSource)) -ProjectRoot $Repo *>&1 | Out-String)
    }
    finally { $env:APRODA_DRV_DELETE_UNRECOVERABLE = $null }
}

function Get-StatusText {
    param([string]$Repo)
    return ((Invoke-Git $Repo @('status', '--porcelain')) -join "`n")
}

function Get-LocalDrv {
    param([string]$Repo)
    $json = Get-Content -LiteralPath (Join-Path $Repo '.github\aldc.local.json') -Raw | ConvertFrom-Json
    return $json
}

New-Item -ItemType Directory -Path $tempRoot -Force | Out-Null
try {
    Invoke-TestCase 'tracked-clean config: staged deletion + deleted from disk' {
        $repo = New-Repo -Committed @{ 'Base\deploy-run-verify.config.jsonc' = $forceSyncConfig }
        $out = Invoke-Migration $repo
        Assert-Match $out 'Init 6: \[untrack\] Base/deploy-run-verify\.config\.jsonc' 'untrack line.'
        Assert-Match $out 'Init 6: \[delete\] Base/deploy-run-verify\.config\.jsonc \(tracked-clean\)\r?\n' 'delete line without unrecoverable flag.'
        Assert-True (-not (Test-Path -LiteralPath (Join-Path $repo 'Base\deploy-run-verify.config.jsonc'))) 'file still on disk.'
        Assert-Match (Get-StatusText $repo) 'D  Base/deploy-run-verify\.config\.jsonc' 'deletion not staged.'
        Assert-Match $out 'Commit the staged deletions' 'follow-up missing.'
    }

    Invoke-TestCase 'tracked-modified config: deleted, flagged not recoverable' {
        $repo = New-Repo -Committed @{ 'testloop.config.jsonc' = $addConfig }
        Write-TestFile (Join-Path $repo 'testloop.config.jsonc') '{ "fkhSyncMode": "Add", "local": true }'
        $out = Invoke-Migration $repo
        Assert-Match $out 'Init 6: \[delete\] testloop\.config\.jsonc \(tracked-modified; not recoverable from git\)' 'delete line.'
        Assert-True (-not (Test-Path -LiteralPath (Join-Path $repo 'testloop.config.jsonc'))) 'file still on disk.'
    }

    Invoke-TestCase 'staged + modified config (MM): untracked + deleted, flagged not recoverable' {
        $repo = New-Repo -Committed @{ 'testloop.config.jsonc' = $addConfig }
        Write-TestFile (Join-Path $repo 'testloop.config.jsonc') '{ "fkhSyncMode": "Add", "staged": true }'
        Invoke-Git $repo @('add', 'testloop.config.jsonc') | Out-Null
        Write-TestFile (Join-Path $repo 'testloop.config.jsonc') '{ "fkhSyncMode": "Add", "worktree": true }'
        $out = Invoke-Migration $repo
        Assert-Match $out 'Init 6: \[delete\] testloop\.config\.jsonc \(tracked-modified; not recoverable from git\)' 'delete line.'
        Assert-True (-not (Test-Path -LiteralPath (Join-Path $repo 'testloop.config.jsonc'))) 'file still on disk.'
        Assert-Match (Get-StatusText $repo) 'D  testloop\.config\.jsonc' 'deletion not staged.'
    }

    Invoke-TestCase 'staged config (index differs from HEAD): untracked + deleted, flagged not recoverable' {
        $repo = New-Repo -Committed @{ 'testloop.config.jsonc' = $addConfig }
        Write-TestFile (Join-Path $repo 'testloop.config.jsonc') '{ "fkhSyncMode": "Add", "staged": true }'
        Invoke-Git $repo @('add', 'testloop.config.jsonc') | Out-Null
        $out = Invoke-Migration $repo
        Assert-Match $out 'Init 6: \[delete\] testloop\.config\.jsonc \(staged; not recoverable from git\)' 'delete line.'
        Assert-True (-not (Test-Path -LiteralPath (Join-Path $repo 'testloop.config.jsonc'))) 'file still on disk.'
        Assert-Match (Get-StatusText $repo) 'D  testloop\.config\.jsonc' 'deletion not staged.'
    }

    Invoke-TestCase 'unconfirmed run (Start-Pull): unrecoverable files kept as manual, tracked-clean deleted' {
        $repo = New-Repo -Committed @{ 'testloop.config.jsonc' = $addConfig }
        Write-TestFile (Join-Path $repo 'Base\deploy-run-verify.config.jsonc') $addConfig
        $out = Invoke-Migration $repo -Unconfirmed
        Assert-Match $out 'Init 6: \[manual\] Base/deploy-run-verify\.config\.jsonc \(untracked; not recoverable from git\) -- kept' 'manual line.'
        Assert-True (Test-Path -LiteralPath (Join-Path $repo 'Base\deploy-run-verify.config.jsonc')) 'unconfirmed unrecoverable file deleted.'
        Assert-Match $out 'Init 6: \[delete\] testloop\.config\.jsonc \(tracked-clean\)' 'tracked-clean not deleted.'
    }

    Invoke-TestCase 'untracked config: deleted anyway, flagged not recoverable' {
        $repo = New-Repo
        Write-TestFile (Join-Path $repo 'Base\deploy-run-verify.config.jsonc') $addConfig
        $out = Invoke-Migration $repo
        Assert-Match $out 'Init 6: \[delete\] Base/deploy-run-verify\.config\.jsonc \(untracked; not recoverable from git\)' 'delete line.'
        Assert-NoMatch $out '\[untrack\] Base/' 'an untracked file must not be git rm-ed.'
        Assert-True (-not (Test-Path -LiteralPath (Join-Path $repo 'Base\deploy-run-verify.config.jsonc'))) 'file still on disk.'
    }

    Invoke-TestCase 'ForceSync carried over (JSONC with comments, trailing comma, // inside a string)' {
        $repo = New-Repo -Committed @{ 'Base\deploy-run-verify.config.jsonc' = $forceSyncConfig } -LocalJson $validLocal
        $out = Invoke-Migration $repo
        Assert-Match $out 'Init 6: \[syncMode\] fkhSyncMode ForceSync carried over' 'syncMode line.'
        $local = Get-LocalDrv $repo
        Assert-True ($local.drv.syncMode -ceq 'ForceSync') 'drv.syncMode not written.'
        Assert-True ($local.target.launchConfig -ceq 'cfg-win') 'target changed.'
        Assert-True ($null -eq $local.drv.companyName) 'company must never be copied.'
    }

    Invoke-TestCase 'conflicting sync modes: not applied, files still migrated' {
        $repo = New-Repo -Committed @{ 'Base\deploy-run-verify.config.jsonc' = $forceSyncConfig; 'testloop.config.jsonc' = $addConfig } -LocalJson $validLocal
        $out = Invoke-Migration $repo
        Assert-Match $out 'Init 6: \[syncMode\] fkhSyncMode not applied: the found configs disagree' 'syncMode line.'
        Assert-True ($null -eq (Get-LocalDrv $repo).drv) 'drv block must not be written.'
        Assert-True (-not (Test-Path -LiteralPath (Join-Path $repo 'testloop.config.jsonc'))) 'file still on disk.'
    }

    Invoke-TestCase 'unparseable config: sync mode not applied' {
        $repo = New-Repo -Committed @{ 'testloop.config.jsonc' = '{ "fkhSyncMode": ' } -LocalJson $validLocal
        $out = Invoke-Migration $repo
        Assert-Match $out 'Init 6: \[syncMode\] fkhSyncMode not applied: testloop\.config\.jsonc does not parse' 'syncMode line.'
        Assert-True ($null -eq (Get-LocalDrv $repo).drv) 'drv block must not be written.'
    }

    Invoke-TestCase 'existing drv.syncMode is kept' {
        $local = "{`n  `"version`": 1,`n  `"target`": { `"launchProject`": `"Base`", `"launchConfig`": `"cfg-win`" },`n  `"drv`": { `"syncMode`": `"Add`", `"companyName`": `"CRONUS`" }`n}`n"
        $repo = New-Repo -Committed @{ 'testloop.config.jsonc' = $forceSyncConfig } -LocalJson $local
        $out = Invoke-Migration $repo
        Assert-Match $out 'fkhSyncMode not applied: drv\.syncMode is already set' 'syncMode line.'
        $drv = (Get-LocalDrv $repo).drv
        Assert-True ($drv.syncMode -ceq 'Add' -and $drv.companyName -ceq 'CRONUS') 'existing drv block changed.'
    }

    Invoke-TestCase 'no target selection: not applied, aldc.local.json never created, follow-up names Select AL Target' {
        $repo = New-Repo -Committed @{ 'testloop.config.jsonc' = $forceSyncConfig }
        $out = Invoke-Migration $repo
        Assert-Match $out 'Init 6: \[syncMode\] fkhSyncMode not applied: no valid AL target selection' 'syncMode line.'
        Assert-True (-not (Test-Path -LiteralPath (Join-Path $repo '.github\aldc.local.json'))) 'aldc.local.json was created.'
        Assert-Match $out 'Init 6: \[next\] Run "Select AL Target"' 'follow-up missing.'
        Assert-Match $out 'asks for the Business Central company' 'company follow-up missing.'
    }

    Invoke-TestCase 'Start-Pull/Start-Push untracked but kept on disk' {
        $repo = New-Repo -Committed @{ '.github\tools\aproda-sync\Start-Pull.ps1' = '# pull'; '.github\tools\aproda-sync\Start-Push.ps1' = '# push' }
        $out = Invoke-Migration $repo
        Assert-Match $out 'Init 6: \[untrack\] \.github/tools/aproda-sync/Start-Pull\.ps1 \(kept on disk\)' 'Start-Pull line.'
        Assert-Match $out 'Init 6: \[untrack\] \.github/tools/aproda-sync/Start-Push\.ps1 \(kept on disk\)' 'Start-Push line.'
        Assert-True (Test-Path -LiteralPath (Join-Path $repo '.github\tools\aproda-sync\Start-Pull.ps1')) 'Start-Pull removed from disk.'
        Assert-True (Test-Path -LiteralPath (Join-Path $repo '.github\tools\aproda-sync\Start-Push.ps1')) 'Start-Push removed from disk.'
        $status = Get-StatusText $repo
        Assert-Match $status 'D  \.github/tools/aproda-sync/Start-Pull\.ps1' 'Start-Pull not untracked.'
        Assert-Match $status '\?\? \.github/tools/' 'files should now be untracked, not deleted.'
    }

    Invoke-TestCase 'tasks.json reference is reported and never edited' {
        $tasks = '{ "tasks": [ { "label": "drv", "command": "pwsh -File Invoke-AprodaDeployRunVerify.ps1" } ] }'
        $repo = New-Repo -Committed @{ '.vscode\tasks.json' = $tasks; 'Base\.vscode\tasks.json' = '{ "tasks": [] }' }
        $out = Invoke-Migration $repo
        Assert-Match $out 'Init 6: \[manual\] \.vscode/tasks\.json still references' 'manual line.'
        Assert-NoMatch $out 'Base/\.vscode/tasks\.json still references' 'a clean tasks.json must not be reported.'
        Assert-True ((Get-Content -LiteralPath (Join-Path $repo '.vscode\tasks.json') -Raw) -ceq $tasks) 'tasks.json was edited.'
    }

    Invoke-TestCase '-WhatIf changes nothing and prints the not-recoverable flags' {
        $repo = New-Repo -Committed @{ 'Base\deploy-run-verify.config.jsonc' = $forceSyncConfig; '.github\tools\aproda-sync\Start-Pull.ps1' = '# pull' } -LocalJson $validLocal
        Write-TestFile (Join-Path $repo 'testloop.config.jsonc') $addConfig
        Write-TestFile (Join-Path $repo 'Base\deploy-run-verify.config.jsonc') ($forceSyncConfig + "`n// local edit`n")
        $before = Get-StatusText $repo
        $localBefore = Get-Content -LiteralPath (Join-Path $repo '.github\aldc.local.json') -Raw
        $out = Invoke-Migration $repo -DryRun
        Assert-Match $out 'Init 6: \[delete\] Base/deploy-run-verify\.config\.jsonc \(tracked-modified; not recoverable from git\)' 'tracked-modified flag.'
        Assert-Match $out 'Init 6: \[delete\] testloop\.config\.jsonc \(untracked; not recoverable from git\)' 'untracked flag.'
        Assert-Match $out 'Init 6: \[untrack\] \.github/tools/aproda-sync/Start-Pull\.ps1 \(kept on disk\)' 'Start-Pull line.'
        Assert-Match $out 'Init 6: \[syncMode\] fkhSyncMode.* would be carried over|Init 6: \[syncMode\] fkhSyncMode not applied: the found configs disagree' 'syncMode line.'
        Assert-Match $out 'Init 6: dry-run -- no files were changed' 'dry-run trailer.'
        Assert-True ((Get-StatusText $repo) -ceq $before) 'git status changed.'
        Assert-True (Test-Path -LiteralPath (Join-Path $repo 'testloop.config.jsonc')) 'file deleted in dry-run.'
        Assert-True ((Get-Content -LiteralPath (Join-Path $repo '.github\aldc.local.json') -Raw) -ceq $localBefore) 'aldc.local.json changed in dry-run.'
    }

    Invoke-TestCase 'second run is idempotent: everything current' {
        $repo = New-Repo -Committed @{ 'Base\deploy-run-verify.config.jsonc' = $forceSyncConfig; '.github\tools\aproda-sync\Start-Pull.ps1' = '# pull' } -LocalJson $validLocal
        Invoke-Migration $repo | Out-Null
        $statusAfterFirst = Get-StatusText $repo
        $second = Invoke-Migration $repo
        Assert-Match $second 'Init 6: Deploy-Run-Verify config migration already current' 'current summary.'
        Assert-Match $second 'Init 6: \[current\] No retired Deploy-Run-Verify config file found' 'current line.'
        Assert-NoMatch $second '\[delete\]|\[untrack\]|\[manual\]' 'second run must not act.'
        Assert-True ((Get-StatusText $repo) -ceq $statusAfterFirst) 'second run changed the working copy.'
    }

    Invoke-TestCase 'excluded folders and nested repositories are ignored' {
        $repo = New-Repo
        $ignored = @('.github\skills\x\deploy-run-verify.config.jsonc', '.github\tools\testloop.config.jsonc', 'node_modules\a\testloop.config.jsonc',
            '.alpackages\testloop.config.jsonc', '.external\bc\testloop.config.jsonc', 'nested\testloop.config.jsonc')
        foreach ($relative in $ignored) { Write-TestFile (Join-Path $repo $relative) $addConfig }
        New-Item -ItemType Directory -Path (Join-Path $repo 'nested\.git') -Force | Out-Null
        $out = Invoke-Migration $repo
        Assert-NoMatch $out '\[delete\]' 'an excluded file was picked up.'
        foreach ($relative in $ignored) { Assert-True (Test-Path -LiteralPath (Join-Path $repo $relative)) "$relative was deleted." }
    }

    Invoke-TestCase 'junction / reparse point is not followed' {
        $repo = New-Repo
        $outside = Join-Path $tempRoot ('outside-' + [guid]::NewGuid().ToString('N').Substring(0, 6))
        Write-TestFile (Join-Path $outside 'testloop.config.jsonc') $addConfig
        $linkType = if ($IsWindows -or $env:OS -eq 'Windows_NT') { 'Junction' } else { 'SymbolicLink' }
        New-Item -ItemType $linkType -Path (Join-Path $repo 'linked') -Target $outside | Out-Null
        $out = Invoke-Migration $repo
        Assert-NoMatch $out '\[delete\]' 'a config behind a reparse point was picked up.'
        Assert-True (Test-Path -LiteralPath (Join-Path $outside 'testloop.config.jsonc')) 'the file outside the repository was deleted.'
    }

    Invoke-TestCase 'git rm --cached failure: file kept, reported as manual' {
        $repo = New-Repo -Committed @{ 'testloop.config.jsonc' = $addConfig; 'Base\deploy-run-verify.config.jsonc' = $addConfig }
        Write-TestFile (Join-Path $repo '.git\index.lock') ''
        $out = Invoke-Migration $repo
        Remove-Item -LiteralPath (Join-Path $repo '.git\index.lock') -Force
        Assert-Match $out 'Init 6: \[manual\] testloop\.config\.jsonc -- git rm --cached failed' 'manual line.'
        Assert-NoMatch $out '\[delete\] testloop' 'a file whose untrack failed was deleted.'
        Assert-True (Test-Path -LiteralPath (Join-Path $repo 'testloop.config.jsonc')) 'file deleted although untrack failed.'
        Assert-True (Test-Path -LiteralPath (Join-Path $repo 'Base\deploy-run-verify.config.jsonc')) 'second file deleted although untrack failed.'
    }

    Invoke-TestCase 'not a git working copy: git cannot classify, file kept as manual' {
        $repo = Join-Path $tempRoot 'plain'
        New-Item -ItemType Directory -Path (Join-Path $repo '.git') -Force | Out-Null
        Write-TestFile (Join-Path $repo 'testloop.config.jsonc') $addConfig
        $out = Invoke-Migration $repo
        Assert-Match $out 'Init 6: \[manual\] testloop\.config\.jsonc -- git could not classify' 'manual line.'
        Assert-True (Test-Path -LiteralPath (Join-Path $repo 'testloop.config.jsonc')) 'file deleted without classification.'
    }

    Invoke-TestCase 'chained: Initialize-AprodaProject runs Init 6 and skips it when the script is absent' {
        foreach ($withScript in $true, $false) {
            $repo = New-Repo -Committed @{ 'testloop.config.jsonc' = $addConfig }
            $scriptDir = Join-Path $repo '.github\tools\aproda-sync'
            New-Item -ItemType Directory -Path $scriptDir -Force | Out-Null
            Copy-Item -LiteralPath (Join-Path $syncRoot 'Initialize-AprodaProject.ps1') -Destination $scriptDir
            Copy-Item -LiteralPath (Join-Path $syncRoot 'templates') -Destination $scriptDir -Recurse
            if ($withScript) { Copy-Item -LiteralPath (Join-Path $syncRoot 'Migrate-AprodaDrvConfig.ps1') -Destination $scriptDir }
            $env:APRODA_SYNC_SCRIPTDIR = $scriptDir
            $out = & ([ScriptBlock]::Create((Get-Content -LiteralPath (Join-Path $scriptDir 'Initialize-AprodaProject.ps1') -Raw))) *>&1 | Out-String
            if ($withScript) {
                Assert-Match $out 'Init 6: \[delete\] testloop\.config\.jsonc \(tracked-clean\)' 'Init 6 did not run.'
            }
            else {
                Assert-Match $out 'Init 6: Migrate-AprodaDrvConfig\.ps1 not in this project yet' 'skip notice missing.'
                Assert-True (Test-Path -LiteralPath (Join-Path $repo 'testloop.config.jsonc')) 'file deleted without the script.'
            }
        }
    }

    Invoke-TestCase 'gitignore block ignores the retired config files' {
        $block = Get-Content -LiteralPath (Join-Path $syncRoot 'templates\gitignore-block.txt')
        Assert-True ($block -contains '**/deploy-run-verify.config.jsonc') 'deploy-run-verify.config.jsonc not ignored.'
        Assert-True ($block -contains '**/testloop.config.jsonc') 'testloop.config.jsonc not ignored.'
    }
}
finally {
    $env:APRODA_SYNC_SCRIPTDIR = $originalScriptDir
    Remove-Item -LiteralPath $tempRoot -Recurse -Force -ErrorAction SilentlyContinue
}

Write-Host ''
Write-Host "Passed: $($script:passed); failed: $($script:failed.Count)"
if ($script:failed.Count -gt 0) {
    $script:failed | ForEach-Object { Write-Host "  FAILED: $_" }
    throw "$($script:failed.Count) test(s) failed."
}
