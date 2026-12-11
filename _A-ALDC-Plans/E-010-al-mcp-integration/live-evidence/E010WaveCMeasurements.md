# E-010 Wave C — live measurements Q-29 / Q-30

**Date:** 2026-12-11 · **Run by:** agent (Copilot) on Florian's machine, user `aproda\florian.koell` (developer
account, no extra rights) · **Mode:** read-only (no service started/stopped, no publish, no file written on a server).
**Plan:** [`../E-010-wave-c.plan.md`](../E-010-wave-c.plan.md) §3.

## Q-29 — `mgmtDllPath` derivable inside the remote session?

Server `apd-svw-nst05.aproda.ch`, `Test-WSMan` OK, `New-PSSession` as developer OK, remote Windows PowerShell
`5.1.20348.6016 Desktop` (`pwsh` 7 also installed).

| Step | Result |
|---|---|
| 29.1 | `Get-CimInstance Win32_Service -Filter "Name LIKE 'MicrosoftDynamicsNavServer$%'"` works as developer: **299** instances. `PathName` = `"<svc dir>\Microsoft.Dynamics.Nav.Server.exe" $<instance> /config …`. |
| 29.2 | Candidate `<svc dir>\Management\Microsoft.Dynamics.Nav.Management.dll` (svc dir = folder of the server exe). |
| 29.3 | Aggregated over all 299 instances (below). |

| Major (folder) | Rule `<svc>\Management\Microsoft.Dynamics.Nav.Management.dll` |
|---|---|
| 25 | 1 / 1 found |
| 26 | 51 / 51 found |
| 27 | 124 / 124 found |
| 28 | 104 / 104 found |
| `C:\Program Files\…\<nnn>\Service` | 3 / 4 found (the miss is `BC290`) |
| 29 | **0 / 15 found** |

Florian's instances: `TOGA_FOOD_SA_28_AG_28_CH_FKO` → `D:\28\TOGA_FOOD_SA_28_AG_28_CH_FKO\Management\Microsoft.Dynamics.Nav.Management.dll`
(`28.0.50938.0`, same as the hand-entered value); `GUSTAV_GERIG_AG_28_CH_FKO` and `AUTRONIC_AG_28_CH_FKO` likewise.
On BC 28 this one DLL exports `Get-NAVServerInstance`, `Get-NAVAppInfo`, `Publish-NAVApp` (module
`Microsoft.Dynamics.Nav.Management`).

**BC 29 (finding, also affects today's engine):** the management module is split and renamed.

- `<svc>\Microsoft.Dynamics.Nav.Management.psm1` (compat shim) imports `Admin\NAVWebClientManagement.psm1` and
  `Admin\Microsoft.BusinessCentral.Management.psd1` → imports in PS 5.1, exports `Get-NAVServerInstance`,
  `Get-NAVTenant`, but **not** `Get-NAVAppInfo` / `Publish-NAVApp` / `Sync-NAVApp`.
- `<svc>\Admin\Microsoft.BusinessCentral.Apps.Management.psd1` (`CompatiblePSEditions Desktop, Core`,
  `PowerShellVersion 5.1`) imports in PS 5.1 and exports `Get-NAVAppInfo`, `Publish-NAVApp`, `Sync-NAVApp`,
  `Install-NAVApp`, `Unpublish-NAVApp`.
- Same layout under `C:\Program Files\Microsoft Dynamics 365 Business Central\290\Service\`.
- Today's engine imports exactly **one** module path (`Import-Module $mgmt`, psm1 ~319, 972, 1291, 1325, 1551,
  1585); with a BC 29 instance it would lack the app cmdlets even with a correct hand-entered path.

**Outcome (decision table §3.1: "DLL elsewhere → extend the candidate list from the evidence"):** derivation yields a
**module list**, chosen by file presence (not by version number):

1. `<svc>\Management\Microsoft.Dynamics.Nav.Management.dll` exists → `[that]` (BC ≤ 28).
2. else `<svc>\Admin\Microsoft.BusinessCentral.Management.psd1` **and** `<svc>\Admin\Microsoft.BusinessCentral.Apps.Management.psd1`
   exist → `[both]` (BC 29+).
3. else → `DRV_MGMTDLL_NOT_FOUND` with the probed paths in the diagnosis.

No new permission; the service query runs in the remote session the engine already opens.

## Q-30 — platform version on Fkh

| Step | Result |
|---|---|
| 30.1 | `fkh getappinfo --name flobi-wan-kenobi-gustavgerig-dev2 --appName '*' --asJson` → exit 1, `No running container found` (container stopped). getappinfo needs a running container. |
| 30.2 | `fkh listcontainers --all --asJson` (the engine already calls it for target verification, D-26) returns per container `image`, e.g. `businesscentral:sandbox-28.3.52162.53362-ch` for `flobi-wan-kenobi-gustavgerig-dev2` — **also when the container is stopped**. Other containers: `sandbox-29.1.57326.59444-ch`, `sandbox-29.1.57326.59742-us`. |
| 30.1 (rerun, container started by Florian) | `fkh getappinfo … --asJson` → exit 0. Top level `apps`, `container`, `tenant`; per app `AppId, Dependencies, ExtensionType, IsInstalled, IsPublished, Name, NeedsUpgrade, Publisher, Scope, SyncState, Version`. **No platform field.** `System Application`, `Business Foundation`, `Base Application`, `Application` all `28.3.52162.53362` = the image tag. getappinfo adds no information beyond `listcontainers` and needs a running container. |

The image tag is the **artifact (application) version** (`28.3…`), not the platform build (`28.0.53322.0` per
phase-0 evidence). Since B-1 the runner DLL gate compares the **major only**, so the major from the image tag is
sufficient.

**Outcome (decision table §3.2: "a source exists → W-6 uses it"):** Fkh `bcVersion` = version parsed from
`image` (`-(?<v>\d+\.\d+\.\d+\.\d+)-`) of the container already resolved by `Resolve-DeployRunVerifyFkhContainer`;
no extra call, works with the container stopped. No match → `DRV_BCVERSION_UNKNOWN` with the image string in the
diagnosis.
