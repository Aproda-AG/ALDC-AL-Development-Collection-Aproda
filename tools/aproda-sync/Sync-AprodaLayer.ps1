<#
.SYNOPSIS
    Sync the Aproda ALDC layer between a project repo and the aproda-aldc fork,
    using an ALLOWLIST manifest (aproda-sync.json, D-18).

.DESCRIPTION
    Two directions, both OVERLAY-only (never delete files that are not part of
    the layer) and both restricted to the manifest allowlist:

        pull : fork  -> project   copy layer files INTO this repo's .github/
        push : project -> fork    stage layer files into a fork working clone

    Default = SAFE. Only paths resolved from the manifest are ever touched:
      - includeGlobs            (**/*.aproda.* ; skills/skill-aproda-*/**)
      - includeFiles            (named net-new files)
      - inPlaceEdits            (Upstream files we edited — the D-7 register)
      - aldc.yaml required/optional   (when includeAldcFramework = true)
    minus anything caught by neverTouch (unless listed in neverTouchExceptions).

    AL-Go system files, plans/, documentation/, app code and any UNKNOWN future
    file are never matched -> never overwritten, never uploaded.

    SRP-safe: this script is loaded content-based by the caller; it uses only
    cmdlets (no path-based dot-sourcing / Import-Module of other scripts).

.PARAMETER Direction
    'pull' or 'push'.

.PARAMETER ForkPath
    Local path to a clone of the aproda-aldc fork (the OTHER side of the sync).
    For pull: the source. For push: the destination working clone.

.PARAMETER ProjectRoot
    Repo root of THIS project (the one containing .github/). Defaults to two
    levels up from this script (.github/tools/aproda-sync -> repo root).

.PARAMETER WhatIf
    Dry-run: print the resolved file set and the planned copies, change nothing.

.EXAMPLE
    # Preview what a pull would bring in
    .\Sync-AprodaLayer.ps1 -Direction pull -ForkPath C:\src\aproda-aldc -WhatIf

.EXAMPLE
    # Apply a pull
    .\Sync-AprodaLayer.ps1 -Direction pull -ForkPath C:\src\aproda-aldc

.NOTES
    Decision: D-18 (decisions.aproda.md). Manifest: aproda-sync.json.
#>
[CmdletBinding(SupportsShouldProcess = $true)]
param(
    [Parameter(Mandatory = $true)]
    [ValidateSet('pull', 'push')]
    [string] $Direction,

    [Parameter(Mandatory = $true)]
    [string] $ForkPath,

    [Parameter(Mandatory = $false)]
    [string] $ProjectRoot
)

$ErrorActionPreference = 'Stop'

# ── Resolve roots ────────────────────────────────────────────────────────────
# This script: <repoRoot>/.github/tools/aproda-sync/Sync-AprodaLayer.ps1
# Under SRP content-loading $PSScriptRoot may be empty; fall back to env var.
$scriptDir = $PSScriptRoot
if ([string]::IsNullOrWhiteSpace($scriptDir)) {
    $scriptDir = $env:APRODA_SYNC_SCRIPTDIR
}
if ([string]::IsNullOrWhiteSpace($scriptDir)) {
    throw "Cannot resolve script directory. Pass it via `$env:APRODA_SYNC_SCRIPTDIR when loading content-based."
}

if ([string]::IsNullOrWhiteSpace($ProjectRoot)) {
    # Anchor at the REAL git root by walking up until a .git entry is found. This is
    # encoding-safe (pure path ops) — parsing `git rev-parse` stdout mangles non-ASCII
    # path segments (e.g. umlauts) under non-UTF-8 consoles. Robust for multi-app repos
    # where .github sits at the repo root next to several app folders. Fall back to the
    # structural "scriptDir up 3" only when no .git is found (off-git).
    $gitRoot = $null
    $dir = Get-Item -LiteralPath $scriptDir
    while ($null -ne $dir) {
        if (Test-Path -LiteralPath (Join-Path $dir.FullName '.git')) { $gitRoot = $dir.FullName; break }
        $dir = $dir.Parent
    }
    if ($gitRoot) {
        $ProjectRoot = $gitRoot
    }
    else {
        $ProjectRoot = (Resolve-Path (Join-Path $scriptDir '..\..\..')).Path
    }
}

$manifestPath = Join-Path $scriptDir 'aproda-sync.json'
if (-not (Test-Path $manifestPath)) {
    throw "Manifest not found: $manifestPath"
}

# JSONC: strip // line comments before parsing (naive but sufficient — no // inside strings here).
$manifestRaw = (Get-Content -LiteralPath $manifestPath -Raw)
$manifestJson = ($manifestRaw -split "`n" | ForEach-Object {
        ($_ -replace '^\s*//.*$', '') -replace '(?<![:"])//.*$', ''
    }) -join "`n"
$manifest = $manifestJson | ConvertFrom-Json

# Layout profiles (asymmetric — distilled from the ALDC extension's root<->.github
# remap). Logical paths in the manifest are PROJECT-layout (relative to .github/).
$projectBase = '.github'
if ($manifest.layouts -and $manifest.layouts.project -and $manifest.layouts.project.base) {
    $projectBase = $manifest.layouts.project.base
}
$forkBase = '.'
$forkDotGithub = @()
if ($manifest.layouts -and $manifest.layouts.fork) {
    if ($manifest.layouts.fork.base) { $forkBase = $manifest.layouts.fork.base }
    if ($manifest.layouts.fork.dotGithub) { $forkDotGithub = @($manifest.layouts.fork.dotGithub) }
}

# Source/destination are whole repo roots (not a single toolkit root) because the
# fork splits the layer across root + .github/.
if ($Direction -eq 'pull') {
    $srcRepo = $ForkPath
    $dstRepo = $ProjectRoot
    $srcSide = 'fork'
    $dstSide = 'project'
}
else {
    $srcRepo = $ProjectRoot
    $dstRepo = $ForkPath
    $srcSide = 'project'
    $dstSide = 'fork'
}

if (-not (Test-Path $srcRepo)) { throw "Source repo root not found: $srcRepo" }
if (-not (Test-Path $dstRepo)) { throw "Destination repo root not found: $dstRepo" }

Write-Host "Aproda layer sync — $Direction" -ForegroundColor Cyan
Write-Host "  source : $srcRepo ($srcSide layout)"
Write-Host "  dest   : $dstRepo ($dstSide layout)"
Write-Host ""

# ── Helpers ──────────────────────────────────────────────────────────────────

# Convert a manifest glob (toolkit-relative) into a regex anchored to '/'-paths.
function Convert-GlobToRegex([string] $glob) {
    $g = $glob -replace '\\', '/'
    $re = [System.Text.RegularExpressions.Regex]::Escape($g)
    # Restore glob tokens. Order matters: '**/' before '/**' before '**'.
    # '**/' spans zero or more directories: without this a leading '**/' demands a slash, so a
    # root-level path such as readme.aproda.md never matches and silently never ships.
    $re = $re -replace '\\\*\\\*/', '(?:.*/)?'  # '**/' -> optional leading dirs
    $re = $re -replace '/\\\*\\\*', '(/.*)?'   # '/**' -> optional deep
    $re = $re -replace '\\\*\\\*', '.*'        # '**'  -> any
    $re = $re -replace '\\\*', '[^/]*'         # '*'   -> segment
    $re = $re -replace '\\\?', '[^/]'          # '?'   -> one char
    return ('^' + $re + '$')
}

function Test-AnyGlob([string] $relPath, [string[]] $globs) {
    foreach ($g in $globs) {
        if ([string]::IsNullOrWhiteSpace($g)) { continue }
        if ($relPath -match (Convert-GlobToRegex $g)) { return $true }
    }
    return $false
}

# Forward map: LOGICAL path (project-layout, relative to .github/) -> physical
# path relative to a side's repo root.
function Get-PhysicalPath([string] $logical, [string] $side) {
    if ($side -eq 'project') {
        return (($projectBase.TrimEnd('/') + '/' + $logical) -replace '^\./', '')
    }
    # fork side
    if (Test-AnyGlob $logical $forkDotGithub) {
        return ('.github/' + $logical)
    }
    if ($forkBase -eq '.' -or [string]::IsNullOrWhiteSpace($forkBase)) {
        return $logical
    }
    return ($forkBase.TrimEnd('/') + '/' + $logical)
}

# Reverse map: physical path (relative to a side's repo root) -> LOGICAL path,
# or $null if the physical file is not part of the layer's namespace on that side.
function Get-LogicalPath([string] $physical, [string] $side) {
    $p = $physical -replace '\\', '/'
    if ($side -eq 'project') {
        $prefix = $projectBase.TrimEnd('/') + '/'
        if ($p.StartsWith($prefix)) { return $p.Substring($prefix.Length) }
        return $null
    }
    # fork side
    if ($p.StartsWith('.github/')) {
        $rem = $p.Substring('.github/'.Length)
        if (Test-AnyGlob $rem $forkDotGithub) { return $rem }
        return $null   # fork's own .github content (e.g. plans/) — not our layer
    }
    return $p          # root-level toolkit file -> logical is itself
}

# ── Build the allowlist set (toolkit-relative paths) ─────────────────────────
# aldc.yaml lives at <toolkitRoot>/aldc.yaml (T-33): .github/ in a project, the repo
# root in the fork. Probe .github first, then the root (pre-T-33 / fork layout).
function Resolve-AldcYamlPath([string] $repoRoot, [string] $name) {
    if ([string]::IsNullOrWhiteSpace($name)) { $name = 'aldc.yaml' }
    foreach ($rel in @((Join-Path '.github' $name), $name)) {
        $candidate = Join-Path $repoRoot $rel
        if (Test-Path -LiteralPath $candidate) { return $candidate }
    }
    return $null
}

$includeGlobs = @($manifest.includeGlobs)
$includeFiles = @($manifest.includeFiles)
$inPlaceEdits = @($manifest.inPlaceEdits)
$neverTouch = @($manifest.neverTouch)
$neverTouchExceptions = @($manifest.neverTouchExceptions)

$frameworkFiles = @()
if ($manifest.includeAldcFramework) {
    # Catalog MEMBERSHIP comes from the SOURCE's aldc.yaml; only the file CONTENT is
    # copied. Reading the destination made every newly registered entry wait one pull,
    # because aldc.yaml is itself written (dualVariant) at the END of the same run —
    # and it kept REMOVED entries alive forever (E-006 B-13/T-36).
    $aldcYamlPath = Resolve-AldcYamlPath $srcRepo ($manifest.aldcYaml)
    if ($aldcYamlPath) {
        # Lightweight YAML scrape: collect quoted "path/like/this" list entries under
        # required:/optional:. We only need the file paths, not full YAML semantics.
        # A trailing `# comment` is tolerated — anchoring on the closing quote silently
        # dropped every annotated entry (E-006: agents/index.md, docs/copilot-reference.md).
        $yamlLines = Get-Content -LiteralPath $aldcYamlPath
        foreach ($line in $yamlLines) {
            $m = [regex]::Match($line, '^\s*-\s*"([^"]+\.(md|py|sh|js|json))"\s*(#.*)?$')
            if ($m.Success) { $frameworkFiles += $m.Groups[1].Value }
        }
        $frameworkFiles = $frameworkFiles | Sort-Object -Unique
    }
    else {
        Write-Warning "includeAldcFramework=true but $($manifest.aldcYaml) not found under $srcRepo (.github/ or repo root) — skipping framework files."
    }
}

function Test-Allowed([string] $logical) {
    # For framework skill entries like "skills/skill-foo/SKILL.md", also allow the
    # entire skill folder (AUTHORS.md, CHANGELOG.md, references/, examples/, etc.).
    $frameworkFolderMatch = $frameworkFiles | Where-Object {
        $_ -match '/SKILL\.md$' -and $logical.StartsWith(($_ -replace '/SKILL\.md$', '/'))
    }
    return (
        (Test-AnyGlob $logical $includeGlobs) -or
        ($includeFiles -contains $logical) -or
        ($inPlaceEdits -contains $logical) -or
        ($frameworkFiles -contains $logical) -or
        ($null -ne $frameworkFolderMatch -and @($frameworkFolderMatch).Count -gt 0)
    )
}

# Enumerate every file in the SOURCE repo, reverse-map to a LOGICAL path, then
# apply the allowlist on the logical path. This is layout-aware: the same logical
# file resolves to root on the fork side and to .github/ on the project side.
$allSrc = Get-ChildItem -LiteralPath $srcRepo -Recurse -File -Force -ErrorAction SilentlyContinue |
ForEach-Object { ($_.FullName.Substring($srcRepo.TrimEnd('\').Length + 1)) -replace '\\', '/' }

$selected = New-Object System.Collections.Generic.List[string]
foreach ($phys in $allSrc) {

    # Skip VCS / noise early -- at ANY depth. Anchoring this to the repo root made a
    # localFork source walk ~24k files instead of ~600 (nested tool node_modules), which
    # reads as a hang: every one of them still ran the full glob/allowlist evaluation.
    if ($phys -match '(^|/)(\.git|node_modules)/') { continue }

    $logical = Get-LogicalPath $phys $srcSide
    if ([string]::IsNullOrWhiteSpace($logical)) { continue }

    if (-not (Test-Allowed $logical)) { continue }

    # Hard deny tripwire (logical-path based; unless an explicit exception).
    if ((Test-AnyGlob $logical $neverTouch) -and -not ($neverTouchExceptions -contains $logical)) {
        Write-Warning "SKIP (neverTouch): $logical"
        continue
    }

    $selected.Add($logical) | Out-Null
}

if ($selected.Count -eq 0) {
    Write-Warning "No files matched the allowlist. Nothing to do."
    return
}

Write-Host "Resolved $($selected.Count) layer file(s) [logical paths]:" -ForegroundColor Green
$selected | Sort-Object | ForEach-Object { Write-Host "  $_" }
Write-Host ""

# ── Apply (OVERLAY: copy only; never delete anything at the destination) ─────
$copied = 0
$dryRunChanges = 0
foreach ($logical in $selected) {
    $srcRel = Get-PhysicalPath $logical $srcSide
    $dstRel = Get-PhysicalPath $logical $dstSide
    $srcFile = Join-Path $srcRepo ($srcRel -replace '/', '\')
    $dstFile = Join-Path $dstRepo ($dstRel -replace '/', '\')

    if (-not (Test-Path $srcFile)) { continue }

    if ($WhatIfPreference -and (Test-Path $dstFile) -and ((Get-FileHash -LiteralPath $srcFile -Algorithm SHA256).Hash -eq (Get-FileHash -LiteralPath $dstFile -Algorithm SHA256).Hash)) {
        continue
    }

    $dstDir = Split-Path $dstFile -Parent
    if ($PSCmdlet.ShouldProcess($dstFile, "Copy from $srcFile")) {
        if (-not (Test-Path $dstDir)) { New-Item -ItemType Directory -Path $dstDir -Force | Out-Null }
        Copy-Item -LiteralPath $srcFile -Destination $dstFile -Force
        $copied++
    }
    if ($WhatIfPreference) { $dryRunChanges++ }
}

# ── Dual-variant files (D-18 follow-up) ──────────────────────────────────────
# Files that exist on BOTH sides but whose CONTENT must diverge on a few lines
# (currently only aldc.yaml's toolkitRoot). Copy verbatim, then rewrite the matched
# line(s) to the DESTINATION side's value. Since T-33 the PHYSICAL path may diverge
# too, so source and destination are resolved separately via `sidePaths`.
# Encoding (UTF-8, no BOM) and the destination's native EOL are preserved to avoid
# spurious diffs.
$dualCount = 0
foreach ($dv in @($manifest.dualVariant)) {
    if ([string]::IsNullOrWhiteSpace($dv.path)) { continue }

    $srcRelDv = if ($dv.sidePaths -and $dv.sidePaths.$srcSide) { $dv.sidePaths.$srcSide } else { $dv.path }
    $dstRelDv = if ($dv.sidePaths -and $dv.sidePaths.$dstSide) { $dv.sidePaths.$dstSide } else { $dv.path }
    $dvSrc = Join-Path $srcRepo ($srcRelDv -replace '/', '\')
    $dvDst = Join-Path $dstRepo ($dstRelDv -replace '/', '\')
    if (-not (Test-Path $dvSrc)) {
        Write-Warning "dualVariant source not found, skipping: $srcRelDv"
        continue
    }

    $raw = [System.IO.File]::ReadAllText($dvSrc)
    $srcLines = $raw -split "`r?`n"

    # Preserve the destination's native EOL (push: fork LF; pull: project CRLF),
    # falling back to the source's EOL when the destination does not exist yet.
    $nl = if ($raw -match "`r`n") { "`r`n" } else { "`n" }
    if (Test-Path $dvDst) {
        $dstRaw = [System.IO.File]::ReadAllText($dvDst)
        $nl = if ($dstRaw -match "`r`n") { "`r`n" } else { "`n" }
    }

    $lines = $srcLines
    foreach ($rw in @($dv.rewrites)) {
        $target = $rw.$dstSide
        if ([string]::IsNullOrEmpty($target)) { continue }
        $re = [regex] $rw.match
        $hit = $false
        $out = New-Object System.Collections.Generic.List[string]
        foreach ($line in $lines) {
            if (-not $hit -and $re.IsMatch($line)) { $out.Add($target); $hit = $true }
            else { $out.Add($line) }
        }
        $lines = $out.ToArray()
        if (-not $hit) {
            Write-Warning "dualVariant: no line matched /$($rw.match)/ in $($dv.path) — destination keeps source value."
        }
    }

    # Side-scoped computed injections (D-50): unlike $rw above (a static literal per
    # side), a value resolved at pull time (e.g. the source repo's HEAD commit) that
    # belongs on exactly ONE destination side. On every other side the field is
    # stripped rather than left alone, because the source file may already carry it
    # (e.g. pushing a project's aldc.yaml back to the fork).
    foreach ($inj in @($dv.sideInjections)) {
        if ([string]::IsNullOrWhiteSpace($inj.onlyOnSide) -or [string]::IsNullOrWhiteSpace($inj.match)) { continue }
        $injRe = [regex] $inj.match

        if ($dstSide -ne $inj.onlyOnSide) {
            $lines = @($lines | Where-Object { -not $injRe.IsMatch($_) })
            continue
        }

        $value = $null
        switch ($inj.value) {
            'sourceHeadSha' {
                try {
                    $headOut = (& git -C $srcRepo rev-parse HEAD 2>$null)
                    if ($LASTEXITCODE -eq 0 -and -not [string]::IsNullOrWhiteSpace($headOut)) { $value = $headOut.Trim() }
                }
                catch {
                    $value = $null
                }
                # The value is spliced into YAML unquoted-by-template: anything that is not a bare hex
                # commit id could break the file, so an unexpected shape is treated as "not resolved".
                if ($value -and $value -notmatch '^[0-9a-f]{7,64}$') {
                    Write-Warning "sideInjection '$($inj.key)': '$value' is not a commit id — ignoring."
                    $value = $null
                }
                if (-not $value) {
                    Write-Warning "sideInjection '$($inj.key)': could not resolve source HEAD commit ($srcRepo) — leaving field as-is."
                }
            }
            default {
                Write-Warning "sideInjection '$($inj.key)': unknown value type '$($inj.value)' — skipping."
            }
        }
        if (-not $value) { continue }

        $newLine = $inj.template.Replace('{value}', $value)
        $hit = $false
        $out2 = New-Object System.Collections.Generic.List[string]
        foreach ($line in $lines) {
            if (-not $hit -and $injRe.IsMatch($line)) { $out2.Add($newLine); $hit = $true }
            else { $out2.Add($line) }
        }
        $lines = $out2.ToArray()

        if (-not $hit) {
            # Deterministic insertion point: right after the anchor line, so the same
            # input always produces the same output position (never at end-of-file,
            # which would depend on whatever else ran first).
            $anchorRe = [regex] $inj.insertAfter
            $inserted = $false
            $out3 = New-Object System.Collections.Generic.List[string]
            foreach ($line in $lines) {
                $out3.Add($line)
                if (-not $inserted -and $anchorRe.IsMatch($line)) { $out3.Add($newLine); $inserted = $true }
            }
            if (-not $inserted) {
                Write-Warning "sideInjection '$($inj.key)': anchor /$($inj.insertAfter)/ not found in $($dv.path) — appending at end."
                $out3.Add($newLine)
            }
            $lines = $out3.ToArray()
        }
    }

    $expected = ($lines -join $nl)
    if ($WhatIfPreference -and (Test-Path $dvDst) -and ([System.IO.File]::ReadAllText($dvDst) -eq $expected)) {
        continue
    }

    Write-Host "Dual-variant: $srcRelDv -> $dstRelDv  (toolkitRoot -> $dstSide value)" -ForegroundColor Green
    if ($PSCmdlet.ShouldProcess($dvDst, "Write dual-variant from $dvSrc")) {
        $dstDir = Split-Path $dvDst -Parent
        if (-not (Test-Path $dstDir)) { New-Item -ItemType Directory -Path $dstDir -Force | Out-Null }
        $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
        [System.IO.File]::WriteAllText($dvDst, $expected, $utf8NoBom)
        $dualCount++
    }
    if ($WhatIfPreference) { $dryRunChanges++ }
}

Write-Host ""
if ($WhatIfPreference) {
    Write-Host "DRY-RUN complete — $dryRunChanges change(s) would be applied. No changes made." -ForegroundColor Yellow
}
else {
    Write-Host "Done — $copied file(s) copied + $dualCount dual-variant ($Direction)." -ForegroundColor Green
    if ($Direction -eq 'pull') {
        # ── Stale-file cleanup: remove paths renamed in the layer ────────────────
        # The syncer writes the NEW name but cannot delete the OLD one. Each entry
        # here is a one-time tombstone; add new renames with a version comment.
        # Paths are toolkit-relative (logical); we prefix with $projectBase (.github)
        # because the dst is the PROJECT repo root, not the toolkit root.
        $staleCleanup = [ordered]@{
            # v1.2.0_aproda.4
            'instructions\uat-loop.aproda.instructions.md' = 'renamed to hitl-validation.aproda.instructions.md'
            # v1.2.0_aproda.4
            'skills\skill-aproda-test-loop'                = 'renamed to skill-aproda-deploy-run-verify'
            # v1.2.0_aproda.5
            'skills\skill-ado'                             = 'renamed to skill-aproda-ado'
        }
        # E-009 / D-57 (v1.2.0_aproda.20): workflows moved from prompts/*.prompt.md to
        # skills/al-*/ (Upstream's names). Removes the old prompts and the output of VS Code's
        # built-in "Convert Prompt to Skills" (nested under skill-agent-instructions/, or flat in
        # skills/ where the flat name is not one of ours) so a pull never leaves both an old and
        # a new copy. Exact names only: project-own prompts and skills are untouched.
        $e009Workflows = @(
            @('al-spec.create', 'al-spec-create', 'al-spec-create'),
            @('al-build', 'al-build', 'al-build'),
            @('al-pr-prepare', 'al-pr-prepare', 'al-pr-prepare'),
            @('al-memory.create', 'al-memory-create', 'al-memory-create'),
            @('al-context.create', 'al-context-create', 'al-context-create'),
            @('al-initialize', 'al-initialize', 'al-initialize'),
            @('al-agent.create', 'al-agent-create', 'al-agent-create'),
            @('al-agent.task', 'al-agent-task', 'al-agent-task'),
            @('al-agent.test', 'al-agent-test', 'al-agent-test'),
            @('al-agent.instructions', 'al-agent-instructions', 'al-agent-instructions'),
            @('al-agent.build-instructions', 'al-agent-build-instructions', 'al-agent-instructions'),
            @('al-doc-update.aproda', 'al-doc-update-aproda', 'aproda-al-doc-update')
        )
        foreach ($w in $e009Workflows) {
            $why = "workflow moved to skills\$($w[2]) (E-009)"
            $staleCleanup["prompts\$($w[0]).prompt.md"] = $why
            $staleCleanup["skills\skill-agent-instructions\$($w[1])"] = "$why; VS Code migration output"
            if ($w[1] -ne $w[2]) {
                $staleCleanup["skills\$($w[1])"] = "$why; VS Code migration output"
            }
        }
        $staleCleanup['prompts\index.md'] = 'workflow catalog moved to skills\index.md (E-009)'
        $staleCleanup['prompts\README.md'] = 'workflow catalog moved to skills\index.md (E-009)'
        $cleanupBase = Join-Path $dstRepo $projectBase
        foreach ($kv in $staleCleanup.GetEnumerator()) {
            $stalePath = Join-Path $cleanupBase $kv.Key
            if (Test-Path $stalePath) {
                Remove-Item $stalePath -Recurse -Force
                Write-Host "Cleanup: removed stale '$($kv.Key)' ($($kv.Value))." -ForegroundColor DarkYellow
            }
        }
        $promptsDir = Join-Path $cleanupBase 'prompts'
        if ((Test-Path $promptsDir) -and -not (Get-ChildItem -LiteralPath $promptsDir -Force)) {
            Remove-Item -LiteralPath $promptsDir -Force
            Write-Host "Cleanup: removed empty 'prompts' folder (E-009)." -ForegroundColor DarkYellow
        }
    }
    if ($Direction -eq 'push') {
        Write-Host "Next: in the fork clone, review 'git status', commit, open a PR. The change is only adopted once merged into the fork (D-16)." -ForegroundColor Cyan
    }
}
