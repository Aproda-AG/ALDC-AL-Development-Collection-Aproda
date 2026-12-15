<#
.SYNOPSIS
  Thin entry point for the Aproda Deploy-Run-Verify Cycle. IMMUTABLE — do not edit per project.
.DESCRIPTION
  Imports the engine module and runs the full Build -> Deploy -> Run loop. There is no config file (D-57):
  the context is derived from the repository containing the current directory (app.json, aldc.yaml
  aproda.site, aldc.local.json target + drv). Designed to be invoked via:  Get-Content <this> -Raw | Invoke-Expression
.PARAMETER (env)
  APRODA_DEPLOY_RUN_VERIFY_MODULE  Path to AprodaDeployRunVerify.psm1 (required when dot-loaded via iex,
                          because $PSCommandPath is empty in that case).
  APRODA_DEPLOY_RUN_VERIFY_MODE    'full' (default) | 'buildonly' | 'skipbuild' | 'runonly' (tests only); other values: DRV_INPUT_INVALID
  APRODA_DEPLOY_RUN_VERIFY_FORCE_UPGRADE  empty | '1' - pass --forceupgrade to altool publishapp (Tier 3, per explicit request)
  APRODA_DEPLOY_RUN_VERIFY_TEST_ROUTE     'auto' (default) | 'altool' | 'webClient'
  APRODA_DEPLOY_RUN_VERIFY_DEPLOY_ROUTE   'auto' (default) | 'altool' | 'devEndpoint'
                          A forced route that is unavailable stops with ROUTE_UNAVAILABLE.
  APRODA_DEPLOY_RUN_VERIFY_CONFIG  RETIRED - setting it stops the run with CONFIG_MIGRATION_REQUIRED.
.EXAMPLE
  $env:APRODA_DEPLOY_RUN_VERIFY_MODULE = '<skill>\scripts\AprodaDeployRunVerify.psm1'
  Get-Content '<skill>\scripts\Invoke-AprodaDeployRunVerify.ps1' -Raw | Invoke-Expression
#>
$ErrorActionPreference = 'Stop'

# Resolve the engine module path. When dot-loaded via iex, $PSCommandPath is empty,
# so the env hint takes precedence; otherwise derive it next to this script.
$modulePath = $env:APRODA_DEPLOY_RUN_VERIFY_MODULE
if ([string]::IsNullOrWhiteSpace($modulePath) -and $PSCommandPath) {
    $modulePath = Join-Path (Split-Path -Parent $PSCommandPath) 'AprodaDeployRunVerify.psm1'
}
if ([string]::IsNullOrWhiteSpace($modulePath) -or -not (Test-Path $modulePath)) {
    throw "Engine module not found. Set `$env:APRODA_DEPLOY_RUN_VERIFY_MODULE to the AprodaDeployRunVerify.psm1 path."
}

# Load the engine WITHOUT Import-Module: some machines block .psm1 import via Software
# Restriction Policy / Group Policy. Dot-sourcing the content (minus Export-ModuleMember)
# defines the functions in this scope and is SRP-safe.
$engineSrc = Get-Content $modulePath -Raw
$engineSrc = [regex]::Replace($engineSrc, '(?s)Export-ModuleMember.*$', '')
. ([ScriptBlock]::Create($engineSrc))

# Per-run switches from the environment (E-010 spec 6.8). Unknown values stop the run (DRV_INPUT_INVALID),
# they never fall through to a default; route values are validated by Invoke-AprodaDeployRunVerify.
$routeArguments = @{}
$forceUpgradeValue = $env:APRODA_DEPLOY_RUN_VERIFY_FORCE_UPGRADE
if (-not [string]::IsNullOrWhiteSpace($forceUpgradeValue)) {
    if ($forceUpgradeValue -ne '1') {
        Stop-DeployRunVerifyError -Code 'DRV_INPUT_INVALID' -Summary "APRODA_DEPLOY_RUN_VERIFY_FORCE_UPGRADE must be empty or '1' (got '$forceUpgradeValue')." -Human 'Use empty or 1.' -Agent 'rerun with a valid value; never guess.' -Diagnosis "APRODA_DEPLOY_RUN_VERIFY_FORCE_UPGRADE = '$forceUpgradeValue'; allowed: empty, 1"
    }
    $routeArguments.ForceUpgrade = $true
}
if (-not [string]::IsNullOrWhiteSpace($env:APRODA_DEPLOY_RUN_VERIFY_TEST_ROUTE)) { $routeArguments.TestRoute = $env:APRODA_DEPLOY_RUN_VERIFY_TEST_ROUTE }
if (-not [string]::IsNullOrWhiteSpace($env:APRODA_DEPLOY_RUN_VERIFY_DEPLOY_ROUTE)) { $routeArguments.DeployRoute = $env:APRODA_DEPLOY_RUN_VERIFY_DEPLOY_ROUTE }

switch -CaseSensitive ([string]$env:APRODA_DEPLOY_RUN_VERIFY_MODE) {
    '' { Invoke-AprodaDeployRunVerify @routeArguments }
    'full' { Invoke-AprodaDeployRunVerify @routeArguments }
    'buildonly' { Invoke-AprodaDeployRunVerify @routeArguments -BuildOnly }
    'skipbuild' { Invoke-AprodaDeployRunVerify @routeArguments -SkipBuild }
    'runonly' { Invoke-AprodaDeployRunVerify @routeArguments -RunOnly }
    default {
        Stop-DeployRunVerifyError -Code 'DRV_INPUT_INVALID' -Summary "APRODA_DEPLOY_RUN_VERIFY_MODE '$($env:APRODA_DEPLOY_RUN_VERIFY_MODE)' is not valid." -Human 'Use full, buildonly, skipbuild or runonly.' -Agent 'rerun with a valid value; never fall back to full.' -Diagnosis "APRODA_DEPLOY_RUN_VERIFY_MODE = '$($env:APRODA_DEPLOY_RUN_VERIFY_MODE)'; allowed: full, buildonly, skipbuild, runonly"
    }
}
