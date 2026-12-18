# Reads AL source (.dal) of dependency objects (Base App etc.) from the AL Language
# extension's own language server. Never unpacks .app files.
# Load content-based (SRP-safe):
#   & ([ScriptBlock]::Create((Get-Content -LiteralPath '<script>' -Raw))) -ProjectPath <dir> -Item 'Table/18'
param(
  [Parameter(Mandatory)][string]$ProjectPath,
  # 'Type/Id' (e.g. Table/18, Codeunit/80) or a symbolId from al_symbolsearch (starts with ':')
  [Parameter(Mandatory)][string[]]$Item,
  [string]$OutDir = (Join-Path ([IO.Path]::GetTempPath()) 'al-source'),
  [int]$TimeoutSec = 180
)
$ErrorActionPreference = 'Stop'
$ProjectPath = (Resolve-Path -LiteralPath $ProjectPath).ProviderPath
if (-not (Test-Path -LiteralPath (Join-Path $ProjectPath 'app.json'))) { throw "No app.json in $ProjectPath" }
$cache = Join-Path $ProjectPath '.alpackages'
if (-not (Test-Path -LiteralPath $cache)) { throw "No .alpackages in $ProjectPath (run al_downloadsymbols)" }

$exe = foreach ($root in '.vscode', '.vscode-insiders') {
  $ext = Join-Path $HOME "$root\extensions"
  if (-not (Test-Path -LiteralPath $ext)) { continue }
  $obsolete = @{}
  $obsFile = Join-Path $ext '.obsolete'
  if (Test-Path -LiteralPath $obsFile) { (Get-Content -LiteralPath $obsFile -Raw | ConvertFrom-Json).PSObject.Properties.Name | ForEach-Object { $obsolete[$_] = 1 } }
  Get-ChildItem -LiteralPath $ext -Directory -Filter 'ms-dynamics-smb.al-*' |
    Where-Object { -not $obsolete.ContainsKey($_.Name) -and $_.Name -match 'al-(\d+(\.\d+)+)' } |
    ForEach-Object { [pscustomobject]@{ V = [version]$Matches[1]; P = Join-Path $_.FullName 'bin\Microsoft.Dynamics.Nav.EditorServices.Host.exe' } } |
    Where-Object { Test-Path -LiteralPath $_.P }
}
$exe = ($exe | Sort-Object V -Descending | Select-Object -First 1).P
if (-not $exe) { throw 'AL Language extension (ms-dynamics-smb.al) not found' }

$psi = [Diagnostics.ProcessStartInfo]::new($exe, '/sessionId:aldc-source /disableTelemetry')
$psi.UseShellExecute = $false; $psi.CreateNoWindow = $true
$psi.RedirectStandardInput = $psi.RedirectStandardOutput = $psi.RedirectStandardError = $true
$proc = [Diagnostics.Process]::Start($psi)
$null = $proc.StandardError.ReadToEndAsync()
$in = $proc.StandardInput.BaseStream
$out = $proc.StandardOutput.BaseStream
$script:id = 0

function Send($o) {
  $b = [Text.Encoding]::UTF8.GetBytes(($o | ConvertTo-Json -Depth 10 -Compress))
  $h = [Text.Encoding]::ASCII.GetBytes("Content-Length: $($b.Length)`r`n`r`n")
  $in.Write($h, 0, $h.Length); $in.Write($b, 0, $b.Length); $in.Flush()
}
function ReadBytes([int]$n) {
  $buf = New-Object byte[] $n; $got = 0
  while ($got -lt $n) {
    $t = $out.ReadAsync($buf, $got, $n - $got)
    if (-not $t.Wait($TimeoutSec * 1000)) { throw "Timeout after ${TimeoutSec}s waiting for the AL language server" }
    if ($t.Result -le 0) { throw 'AL language server closed the connection' }
    $got += $t.Result
  }
  , $buf
}
function Request([string]$method, $params) {
  $script:id++; $my = $script:id
  Send @{ jsonrpc = '2.0'; id = $my; method = $method; params = $params }
  while ($true) {
    $hdr = ''
    while (-not $hdr.EndsWith("`r`n`r`n")) { $hdr += [char](ReadBytes 1)[0] }
    $len = [int]([regex]::Match($hdr, 'Content-Length:\s*(\d+)').Groups[1].Value)
    $m = [Text.Encoding]::UTF8.GetString((ReadBytes $len)) | ConvertFrom-Json
    if ($m.method -and $null -ne $m.id) {
      $res = if ($m.method -eq 'workspace/configuration') { @($m.params.items | ForEach-Object { $null }) } else { $null }
      Send @{ jsonrpc = '2.0'; id = $m.id; result = $res }
    }
    elseif ($m.id -eq $my) { if ($m.error) { throw "$method failed: $($m.error.message)" }; return $m.result }
  }
}
function FileUri($p) { 'file:///' + $p.Replace('\', '/').Replace(' ', '%20').Replace(':', '%3A') }

try {
  $null = Request 'initialize' @{ processId = $PID; rootUri = (FileUri $ProjectPath); capabilities = @{}; workspaceFolders = @(@{ uri = (FileUri $ProjectPath); name = 'project' }) }
  Send @{ jsonrpc = '2.0'; method = 'initialized'; params = @{} }
  $ws = Request 'al/setActiveWorkspace' @{ settings = @{ workspacePath = $ProjectPath; setActiveWorkspace = $true; alResourceConfigurationSettings = @{ packageCachePaths = @($cache) } } }
  if (-not $ws.success) { throw 'al/setActiveWorkspace failed' }
  New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

  foreach ($it in $Item) {
    $line = $null
    if ($it.StartsWith(':')) {
      $def = Request 'al/gotodefinition' @{ symbolId = $it.Replace('\t', "`t") }
      if (-not $def.uri) { Write-Warning "No definition for $it"; continue }
      $uri = $def.uri; $line = $def.range.start.line + 1
    } else { $uri = "al-preview://allang/source/$it/x.dal" }
    if ($uri -notmatch '/source/(\w+)/(\d+)/([^/]+)$') { Write-Warning "Unexpected URI $uri"; continue }
    $type = $Matches[1]; $oid = $Matches[2]; $leaf = $Matches[3]
    # Interfaces have no object ID (hash only); their name segment is not ignored, so keep the one from gotodefinition.
    $doc = Request 'al/previewDocument' @{ Uri = "al-preview://allang/source/$type/$oid/$leaf" }
    if (-not $doc.content) { Write-Warning "No source for $type/$oid"; continue }
    $path = Join-Path $OutDir "${type}_$oid.dal"
    [IO.File]::WriteAllText($path, $doc.content, [Text.UTF8Encoding]::new($false))
    [pscustomobject]@{ Object = "$type/$oid"; Path = $path; Chars = $doc.content.Length; Line = $line }
  }
}
finally { if (-not $proc.HasExited) { $proc.Kill() } }
