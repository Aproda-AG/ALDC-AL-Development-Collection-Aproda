# Aproda ALDC — Developer Onboarding

> **Aproda ALDC** ist Aprodas angepasste Version des quelloffenen [ALDC (AL Development Collection)](https://github.com/javiarmesto/AL-Development-Collection-for-GitHub-Copilot) Frameworks — ein strukturiertes, spec-getriebenes KI-Entwicklungsframework für Microsoft Dynamics 365 Business Central.
>
> Weiterlesen: [Aproda-README](readme.aproda.md) · [VS Code Einstieg](readme.aproda.md#install-via-vs-code-extension-recommended)
>
> **Wie arbeite ich damit?** Der interaktive [Praxis-Walkthrough](../aproda-docs/A-ALDC-Praxis-Walkthrough.aproda.html) zeigt an einem fiktiven Work Item Schritt für Schritt, was du tust, was A-ALDC tut, welche Dateien entstehen und wo die Gates sind. Im Browser öffnen.

---

## Was ist Aproda ALDC?

ALDC ersetzt ad-hoc KI-Codegenerierung durch kontrollierten Engineering-Prozess in Form von **Spec-Driven Development** und nutzt Test-Driven-Development-Prinzipien: Spec → Architektur → Tests → Code → Review. Aproda ergänzt das Framework um echte AL-Test-Ausführung (Deploy-Run-Verify Cycle gegen ASINST und Fkh-Container), direkten AL-MCP-Zugriff (Build, Compile, Publish, Tests aus dem Chat), BCQuality-zitierte Reviews, strukturiertes HITL-Validation-Issue-Tracking, automatische Modul-Dokumentation, ADO-Integration, Lesezugriff auf Live-Daten von Kunden-SaaS-Umgebungen für Support-Fälle sowie einen gestuften KI-Übersetzungsworkflow für XLIFF (Sync/Resolve/Review/Validate).

Das Framework arbeitet mit **spezialisierten Agent-Persönlichkeiten** je nach Aufgabe und Komplexität: der **Architekt** für komplexe Anforderungen (Lösungsdesign, Datenmodell), der **Conductor** als Umsetzungs-Orchestrator (orchestriert Planung → Implementierung → Review, bei mittlerer/hoher Komplexität oder arbeitet Issues aus der HITL Validation ab.), der **Implementation Specialist** für direktes Codieren (eigenständig bei einfachen Aufgaben, oder angewiesen vom Conductor). Ergänzend: der **Triage-Agent** für Problemanalyse und Diagnose (bei Bedarf mit Live-Daten der Kunden-SaaS-Umgebung), der **Pre-Sales-Agent** für Aufwandschätzungen, der **Agent Builder** für BC-Agents (Designer/Agent SDK) und **Dredd** — der unabhängige Auditor, der bestehende Lösungen via BCQuality auf Security, Performance, Guidelines und Patterns prüft und bewertet.

**Beispielprozess (Komplexity MEDIUM/HIGH):**

```
ADO Work Item/Spez      → Anforderung, Akzeptanzkriterien
→ Architekt             → Lösungsdesign (optional, bei komplexen Features)
→ al-spec.create        → Spec-Dokument als Vertrag für die KI
→ Conductor             → Implementierung + Deploy-Run-Verify Cycle (deploy → run → fix → grün, je Phase)
→ HITL Validation       → Entwickler prüft in ASINST; ggf. Kunden-Sandbox; ggf. Berater/Kunde
                          Befunde werden in hitl-validation-issues.md getrackt → KI arbeitet nach, Deploy-Run-Verify Cycle läuft erneut
→ al-pr-prepare         → PR + Technische Modul-Doku & Handbuch.de-CH aktualisiert (repo-weit)
                          Bei neuen/geänderten Labels vorher: KI-Übersetzungsworkflow (Sync → Resolve → Review → Validate)
```
> Pro Work Item/Anforderung entsteht ein eigener `plans/{req}/`-Ordner (Spec, Architektur, Test-Plan, HITL-Validation-Issues). Doku und Handbuch gelten **repo-weit** — immer Vollstand, nicht nur Delta des letzten Work Items.

**LOW** (einfache Änderung, ein Objekt): Direkt `@AL Implementation Specialist` — kein Architekt, kein Conductor. Details: [Routing](#2--routing-komplexität-bestimmt-den-einstieg)


> [!IMPORTANT]
> - Wichtigster Grundsatz: **Qualitative Spezifikation → Qualitatives Ergebnis**
> - Genauere Beschreibungen im [readme.aproda.md](readme.aproda.md) und [README.md](../README.md)
> - ⚠️ Nicht kompatibel mit ACT (Aproda Copilot Template) von Antionio. **Nicht getestet und nicht empfohlen, beides gleichzeitig in einem Repo zu verwenden**

| Ohne Aproda ALDC | Mit Aproda ALDC |
|------------------|-----------------|
| Vibe Coding — Ergebnis unvorhersehbar | Spec-getrieben — KI arbeitet gegen einen Vertrag |
| Tests zuletzt (oder nie) | Integriertes Test Driven Development Enforcement |
| Reviews: „sieht gut aus" | BCQuality-zitierte Prüfungen |
| Kein OnPrem-Gate | Deploy-Run-Verify Cycle: deploy → run → fix → grün (echte Test-Runs gegen ASINST und Fkh-Container) |


---

## Was kann es?

### Kern-Agents (GitHub Copilot `@`-Syntax)

| Agent | Wann | Was |
|-------|------|-----|
| `@AL Architecture & Design Specialist` | Neue Features (MEDIUM/HIGH) | Lösungsdesign, Datenmodell, Integrationsstrategie |
| `@AL Development Conductor` | Vollständiger TDD-Zyklus | Orchestriert Planung → Impl. → Review mit Subagents |
| `@AL Implementation Specialist` | Implementieren, debuggen, fixen | Taktischer Code, direkte Änderungen |
| `@AL Triage — Reactive Diagnosis Specialist` | Bug, Fehler, Regression, Support-Fall | Reproduzieren, Ursache lokalisieren, Fix-Empfehlung; bei SaaS-Kunden optional mit Live-Daten |
| `@AL Pre-Sales & Project Estimation Specialist` | Aufwandschätzung | PERT, SWOT, Kostenaufstellung |
| `@Dredd` | Unabhängiges Audit | BCQuality-zitierter statischer Review |
| `@AL Agent Builder` | BC-Agent bauen | Agent Designer (No-Code) oder Agent SDK (Pro-Code) |

### Aproda-Erweiterungen

| Feature | Beschreibung |
|---------|--------------|
| **Deploy-Run-Verify Cycle** | `skill-aproda-deploy-run-verify` — build → Abhängigkeits-Preflight → publish (Dev Endpoint) → sync → run-tests → review gegen ASINST und Fkh-Container; loop bis grün. Fehlende MS-Testbibliotheken werden automatisch von der BC-DVD installiert, alle anderen fehlenden Abhängigkeiten nur nach Bestätigung |
| **AL MCP** | `skill-aproda-al-mcp` + MCP-Server `al-mcp` der Extension — Build, Compile, Diagnostics, Symbole direkt aus dem Chat; Publish und Tests gegen das gewählte AL-Ziel mit Bestätigung |
| **BCQuality** | Zitierbare BC-Qualitätsregeln für Reviews/Audits; Agents lesen sie über das Tool `#bcquality`, der Explorer zeigt sie im Workspace-Root `.external` |
| **ADO-Integration** | `skill-aproda-ado` — `req_name = {type}-{id}-{short-name}` (z.B. `bug-36370-posting-error`), ADO-URL in jedem Plan-Dokument; Work Items und PRs via Azure DevOps MCP Server (Fallback Azure CLI), Schreibaktionen nur nach Freigabe |
| **BC-Datenzugriff (Support)** | `skill-aproda-bc-data-access` — liest Live-Daten einer Kunden-SaaS-Umgebung (Sandbox oder Produktion, nur lesend) über eine temporäre Helfer-App; nach Bestätigung, App wird am Ende samt Daten entfernt |
| **Fkh-Transport** | `skill-aproda-fkh` — Fkh-Container auflösen, App-Status lesen, Credential-Store |
| **HITL Validation** | Strukturiertes Issue-Tracking in `{req}-hitl-validation-issues.md` über mehrere Pre-PR Feedback-Runden ([Bitte Lesen](readme.aproda.md#hitl-validation)) |
| **Modul-Doku** | `al-doc-update`-Workflow — `<Modul>.reference.md` (EN) + `<Modul>.Handbuch.de-CH.md` |
| **AI-Übersetzung (XLIFF)** | `skill-translate` — gestaffelter Workflow (Sync → Resolve → Export/Apply → PoEdit-Review → Validate); Stage 0/1 produktiv, Stage 2/3 in Planung ([readme.aproda.md](readme.aproda.md#ai-translation-workflow-xliff)) |

### Workflows / Prompts

| Workflow | Wann aufrufen | Was es tut |
|----------|---------------|------------|
| `al-spec.create` | Vor jeder Implementierung | Erstellt `{req}.spec.md` aus Anforderung + Architektur |
| `al-build` | Nach Implementierung | Baut, paketiert und deployed die Extension |
| `al-pr-prepare` | Vor dem PR | Erzeugt Modul-Doku + PR-Beschreibung |
| `al-memory.create` | Nach langer Session | Aktualisiert `memory.md` für Session-Kontinuität |
| `al-context.create` | Projektstart / neuer Kollege | Generiert `context.md` als KI-Kontext-Einführung |
| `al-initialize` | Einmaliges Setup | Vollständiges Workspace- und Umgebungs-Setup |
| `al-doc-update` | Vor PR (Aproda) | Erstellt/aktualisiert `reference.md` + `Handbuch.de-CH.md` |

---

## Wie verwenden?

> [!TIP]
> Die interne VS Code Extension **Aproda ALDC** ist der empfohlene Einstieg. Sie verwaltet den Toolkit-Cache, BCQuality und den AL-MCP-Server; ein lokaler Fork ist nur für Toolkit-Maintainer oder den PowerShell-Fallback nötig. Jeder Rechner, der ein eingerichtetes Projekt öffnet, braucht die Extension — sie stellt den Workspace-Root `.external` bereit.

### 1 — Installation und Projekt einrichten

> [!IMPORTANT]
> **Voraussetzung: GitHub-Zugang.** Das Toolkit-Repository und `BCQuality-Aproda` sind privat und nur für Mitglieder der GitHub-Organisation Aproda-AG lesbar. Einmalig pro Rechner mit dem eigenen Aproda-GitHub-Konto anmelden: `git credential-manager github login` (prüfen mit `git credential-manager github list`). Die VS-Code-Anmeldung bei GitHub fragt die Extension beim ersten Extension-Update selbst an. Fehlt der Zugriff, zeigt die Extension **Sign In**; **Environment Diagnostics** zeigt, welches Repository nicht erreichbar ist.

1. Die interne `aproda-aldc-<version>.vsix` aus dem GitHub Release herunterladen (im Browser bei GitHub angemeldet) und installieren: VS Code Command Palette → **Extensions: Install from VSIX...**.
2. VS Code bei Aufforderung neu laden und das Ziel-Git-Repository öffnen.
3. Beim ersten Hinweis **Open Get Started** wählen, oder Command Palette (`Strg+Shift+P`) → **Aproda ALDC: Open Get Started** ausführen. Dadurch öffnet sich der native VS Code Walkthrough.
4. Im Walkthrough **Configure Settings** ausführen. Der Wizard konfiguriert Developer Root, Toolkit-Quelle, Channel (`release` / `edge` / `pinned` / `branch`; bei `branch` fragt der Wizard den Branch-Namen ab), BCQuality-Standort und Toolkit-Update-Checks.
5. **Apply Toolkit to Project (per Repo)** auswählen. **Preview Update Changes** zeigt vorher, was sich ändert. Bei einem Projekt mit älterem Layout zeigt Apply zuerst einen Migrations-Preflight und fragt nach.
6. **Install / Update BCQuality** ausführen (einmalig pro Workstation, siehe Abschnitt 1e).
7. Den Walkthrough-Schritt **Set up recommended MCP servers** ausführen (einmalig pro Workstation, siehe Abschnitt 1b) und danach manuell als erledigt markieren.
8. Den Walkthrough-Schritt **Azure CLI Setup** ausführen (einmalig pro Workstation, empfohlener Fallback, siehe Abschnitt 1c) und danach manuell als erledigt markieren.
9. **Validate Installation** ausführen. Bei Fehlern **Environment Diagnostics** oder **Show Log** zur Fehlersuche nutzen.
10. In Repositories mit AL-Projekten: **Select AL Target** ausführen, bei `UserPassword`-Zielen zusätzlich **Store Credential for AL Target** (siehe Abschnitt 1d).

Beim Start prüft die Extension zuerst auf eine neuere VSIX, danach auf ein neueres Toolkit, gleicht BCQuality und die Workspace-Datei ab und startet in AL-Workspaces den AL-MCP-Server. Ein Statusleisten-Eintrag zeigt, ob BCQuality aktiv ist. Manuell: **Check for Updates** und **Check for Extension Updates**.

### 1b — Azure DevOps MCP einrichten (empfohlen, primärer Weg, einmalig pro Workstation)

`skill-aproda-ado` bevorzugt den offiziellen, von Microsoft gehosteten Azure DevOps MCP Server gegenüber dem CLI-Fallback (Abschnitt 1c) — kein lokaler Server, keine Node.js-Abhängigkeit. Einmalig global für alle Workspaces einrichten:

1. Die **Copilot-Global**-Konfiguration öffnen: Befehlspalette → **`MCP: Open User Configuration`** → in der Auswahl den Eintrag **Global** (Copilot Global) wählen, also `%USERPROFILE%\.copilot\mcp-config.json` — nicht den Legacy-/Profil-Eintrag `mcp.json` (`"servers"`, veraltetes Local-Harness-Format). Alternativ die Datei direkt öffnen (fehlt sie, als `{ "mcpServers": { } }` anlegen). Sie liegt lokal, gilt für alle Workspaces und für Copilot CLI und wird nicht über GitHub synchronisiert.
2. Empfohlenes Server-Bündel in das `"mcpServers"`-Objekt eintragen (`microsoft-learn` + `context7` sind zero-config, `ado` braucht die org-eigene URL + einmaligen Entra-Login) — die genaue Konfiguration steht in [readme.aproda.md → Recommended MCP servers](readme.aproda.md#recommended-mcp-servers-one-time-per-workstation) (die dort gezeigte JSON ist die verbindliche, mit dem Projekt ausgelieferte Fassung — nicht die in `_A-ALDC-Plans/`, die nie synchronisiert wird).
3. GitHub Copilot Chat im Agent-Modus öffnen — beim ersten Zugriff einmalig mit dem Microsoft-Entra-Konto anmelden (demselben Tenant wie `az login`).

### 1c — Azure CLI einrichten (empfohlener Fallback, einmalig pro Workstation)

`skill-aproda-ado` nutzt MCP bevorzugt; Azure CLI hält den ADO-Zugriff funktionsfähig, wenn MCP nicht erreichbar ist (Proxy/Firewall blockiert `mcp.dev.azure.com`, Ausfall, oder MCP ist auf diesem Rechner noch nicht eingerichtet) — deshalb weiterhin empfohlen, nicht überspringbar, sobald MCP läuft:

```powershell
az extension add --name azure-devops
az login --tenant 8ad57af3-4ca5-4c66-bc7d-a52dd71dc7c9 --subscription bdcf3613-1ee6-4c3c-9caf-962112b8a6aa
```

`--tenant` = Aproda AG, `--subscription` = Aproda-DevOps.
Hinweis-Zeile: einmalig pro Workstation, nicht pro Projekt (wie BCQuality).
Keine automatische Installation von Azure CLI selbst — siehe [readme.aproda.md](readme.aproda.md#azure-cli-setup-one-time-per-workstation).

> **Troubleshooting:** Meldet ein `az boards`/`az repos`-Befehl "Can't find
> token from MSAL cache" trotz erfolgreichem `az login`, fehlt der Token fuer
> die ADO-Ressource. Einmalig beheben mit:
> `az login --tenant 8ad57af3-4ca5-4c66-bc7d-a52dd71dc7c9 --scope 499b84ac-1321-427f-aa17-267ca6975798/.default`

### 1d — AL-Ziel und AL MCP (pro Repository)

Die Extension stellt in AL-Workspaces den MCP-Server `al-mcp` bereit (`altool launchmcpserver`). Copilot nutzt ihn über `skill-aproda-al-mcp`: Build, Compile, Diagnostics und Symbolsuche ohne Rückfrage; `al_publish` und `al_run_tests` gegen das gewählte Ziel nach einmaliger Umgebungsbestätigung pro Spec und Bestätigung jedes Aufrufs; destruktives Publish (`Recreate`, `forceUpgrade`) oder ein anderes Ziel nur mit expliziter Freigabe.

1. **Select AL Target** — wählt die `launch.json`-Konfiguration; die Auswahl landet in `.github/aldc.local.json` (git-ignoriert, pro Entwickler). Dasselbe Ziel nutzt der Deploy-Run-Verify Cycle.
2. **Store Credential for AL Target** — nur für `UserPassword`-Ziele (Fkh-Container): Eingabe in einem Terminal-Prompt, gespeichert im Fkh-Credential-Store. Die Extension sieht das Passwort nie.
3. Der Server startet automatisch (`aprodaAldc.alMcp.start: auto`) und startet neu, wenn Ziel, Konfiguration, Credential, AL-Extension oder Toolkit-Version wechseln. Mit `manual`: **Start AL MCP Server**. Beim ersten Start erscheint der MCP-Vertrauensdialog von VS Code.

Ohne gültiges Ziel läuft der Server nur für Build/Compile; Publish und Tests schlagen dann beim Aufruf fehl.

### 1e — BCQuality (einmalig pro Workstation)

BCQuality ist ein eigenständiger Clone ausserhalb aller Projekt-Repositories (Standard `<Developer Root>/BCQuality-Aproda`) und dient allen Projekten des Rechners. **Install / Update BCQuality** legt ihn nach Rückfrage an bzw. aktualisiert ihn.

- **Agents** lesen BCQuality über das Tool `#bcquality`.
- **Im Explorer** erscheint der Clone unter dem Workspace-Root `.external` als `bcquality/` (virtueller Root `aldc-external:/`, kein Link auf der Festplatte). Er ist von der Projektsuche ausgeschlossen und wird nie kompiliert.
- **Show BCQuality Status** zeigt, welcher Clone gefunden wurde; **Reveal BCQuality Clone** öffnet ihn im Datei-Explorer.
- Anderer Clone: User-Setting `aprodaAldc.bcquality.path`. Mount-Modus: `aprodaAldc.external.mount` (`virtual` Standard, `junction`, `none`).

Details: [readme.aproda.md → BCQuality](readme.aproda.md#bcquality-knowledge-base-one-time-per-workstation).

### 2 — Routing: Komplexität bestimmt den Einstieg

```
LOW   (ein Objekt, keine Integration):
  @workspace use al-spec.create  →  @AL Implementation Specialist

MEDIUM/HIGH (Logik, Events, externe Systeme):
  @AL Architecture & Design Specialist
    → @workspace use al-spec.create
      → @AL Development Conductor
```

Im Zweifel: `@AL Architecture & Design Specialist` fragen — er bewertet die Komplexität und empfiehlt den Weg.

### 3 — ADO-Anforderung starten

```
1. Work Item in ADO prüfen/ergänzen (Beschreibung, Akzeptanzkriterien)
2. URL ins Chat-Prompt kopieren:
   https://dev.azure.com/alphasol/<projekt>/_workitems/edit/<id>
3. Agent bestimmt `req_name = {type}-{id}-{short-name}` und legt `.github/plans/{type}-{id}-{short-name}/` an
```

Bei `Bug`/`User Story` lädt der Agent Titel, Beschreibung sowie Repro-Steps bzw.
Akzeptanzkriterien selbst (Azure DevOps MCP Server, Fallback Azure CLI) — kein
manuelles Kopieren des Inhalts nötig. Bei `Task`/`Feature` (kein eigenes
Akzeptanzkriterien-/Repro-Steps-Feld) bleibt der zusätzliche Kontext ein
manueller Copy-Schritt.

### 4 — Deploy-Run-Verify Cycle (OnPrem Gate)

Nach jeder Implementierungsphase läuft der Deploy-Run-Verify Cycle automatisch:
- `al-developer` → einmal vor PR (LOW)
- `al-conductor` → nach jeder Phase (MEDIUM/HIGH)

Ziel ist die mit **Select AL Target** gewählte Konfiguration — ASINST (Windows-Authentifizierung) oder Fkh-Container (`UserPassword`). Vor dem ersten Publish prüft der Cycle, ob alle Abhängigkeiten auf dem Ziel vorhanden sind: fehlende MS-Testbibliotheken installiert er automatisch von der BC-DVD, für alles andere stoppt er und bietet die Installation zur Bestätigung an.

Konfiguration: keine DRV-Konfigurationsdatei (D-57) — Ziel in `.github/aldc.local.json` (*Select AL Target*) + `launch.json`; Firma und Sync-Modus einmalig in `aldc.local.json` (`drv`, der Agent fragt die Firma beim ersten Testlauf); BC-DVD-Pfad in `aldc.yaml → aproda.site`. Alte `deploy-run-verify.config.jsonc` entfernt *Apply Toolkit* (Init 6).

### 5 — Support-Fall mit Live-Daten (BC SaaS)

```
@AL Triage  + Beschreibung des Problems (Tenant/Umgebung, falls bekannt)
```
Braucht die Diagnose echte Daten oder Setup des Kunden, bietet der Triage-Agent `skill-aproda-bc-data-access` an: Anmeldung im Browser (eigenes Konto, z. B. GDAP), Bestätigung von Umgebung, Typ (Sandbox/Produktion), Mandant und Zweck, dann Installation einer nur lesenden Helfer-App, Abfragen, und am Ende Entfernen der App samt Daten. Nur für BC Online; OnPrem/Fkh laufen über AL MCP.

### 6 — PR vorbereiten

```
@workspace use al-pr-prepare
```
Erzeugt Modul-Doku (`al-doc-update`) und PR-Beschreibung. Erst nach grünem Deploy-Run-Verify Cycle und HITL Validation Sign-off ausführen.

Bei neuen oder geänderten Labels/Captions läuft vorher zusätzlich der KI-Übersetzungsworkflow (`skill-translate`): Sync → Resolve → Export/Apply → PoEdit-Review → Validate.

---

## Wo finde ich was?

| Frage | Dokument |
|-------|----------|
| Toolkit-Struktur, Installation, Settings und Upgrade-Zyklus | [readme.aproda.md](readme.aproda.md) |
| Warum ist es so strukturiert? | [decisions.aproda.md](decisions.aproda.md) (D-1…D-55) |
| Was ist in welcher Version neu? | [CHANGELOG.aproda.md](CHANGELOG.aproda.md) |
| Infra-Details (K:, NST, SRP, Remote-PS) | [site-profile.aproda.md](site-profile.aproda.md) |
| ALDC-Framework-Spec | [docs/framework/ALDC-Core-Spec-v1.2.md](../docs/framework/ALDC-Core-Spec-v1.2.md) |
| BCQuality – Auflösung, Mount-Modi, Installation | [docs/bcquality.md](../docs/bcquality.md) |
| Deploy-Run-Verify Cycle – Technisches | [skills/skill-aproda-deploy-run-verify/SKILL.md](../skills/skill-aproda-deploy-run-verify/SKILL.md) |
| AL MCP – Ziel, Tool-Stufen | [skills/skill-aproda-al-mcp/SKILL.md](../skills/skill-aproda-al-mcp/SKILL.md) |
| Live-Daten für Support | [skills/skill-aproda-bc-data-access/SKILL.md](../skills/skill-aproda-bc-data-access/SKILL.md) |
| Toolkit selbst erweitern | [readme.aproda.md — TL;DR](readme.aproda.md#tldr--extend-aproda-aldc--the-two-rules) |

---

## VS Code Commands

Alle Befehle über die Command Palette (`Aproda ALDC: …`). Quelle der Wahrheit: `tools/aproda-vscode-extension/package.json` — bei Änderungen dort auch hier nachziehen. Die Settings (`aprodaAldc.*`) beschreibt [readme.aproda.md → VS Code settings](readme.aproda.md#vs-code-settings).

| Befehl | Funktion |
|--------|----------|
| **Open Get Started** | Öffnet den nativen VS Code Walkthrough (Configure → Toolkit anwenden → BCQuality installieren → MCP-Server einrichten → Azure CLI Setup → Validate Installation → Onboarding lesen). |
| **Configure Settings** | Konfiguriert Developer Root, Toolkit-Quelle (verwalteter Cache oder lokaler Fork), Channel (`release` / `edge` / `pinned` / `branch`; bei `branch` zusätzlich den Branch-Namen), BCQuality-Standort sowie Toolkit-Update-Checks. |
| **Apply Toolkit to Project (per Repo)** | Initialisiert oder aktualisiert das aktuelle Repository aus dem verwalteten Toolkit-Cache (Overlay-only, löscht nie Projektdateien); migriert ein älteres Projekt-Layout nach Rückfrage. |
| **Preview Update Changes** | Berechnet anstehende Toolkit-Änderungen für das Projekt, ohne etwas zu verändern. |
| **Check for Updates** | Prüft das Toolkit des Projekts gegen den Channel: `release` vergleicht `aproda.layerVersion` mit dem neuesten getaggten Release; `edge` / `branch` vergleichen den angewendeten Commit mit dem Stand von `aproda` bzw. `aprodaAldc.branchName`; `pinned` meldet keine Updates. |
| **Check for Extension Updates** | Prüft auf ein neueres internes VSIX-Release und bietet Anmeldung, Download, Installation und Neustart an. |
| **Install / Update BCQuality** | Legt den eigenständigen `BCQuality-Aproda`-Clone nach Rückfrage an oder aktualisiert ihn und gleicht den `.external`-Mount ab. |
| **Show BCQuality Status** | Zeigt die Auflösungskette (jeder Kandidat mit Ergebnis), den gefundenen Clone neben dem in `aldc.yaml` deklarierten Wert, den Mount-Modus und den Junction-Zustand. |
| **Reveal BCQuality Clone** | Öffnet den gefundenen Clone im Datei-Explorer des Betriebssystems. |
| **Select AL Target** | Listet alle `launch.json`-Konfigurationen mit `server` und schreibt die Auswahl nach `aldc.local.json`; Konfigurationen mit blockierenden Problemen sind mit Code sichtbar, aber nicht wählbar. |
| **Store Credential for AL Target** | Für `UserPassword`-Ziele: Terminal-Prompt (`Get-Credential`), Ablage im Fkh-Credential-Store. |
| **Start AL MCP Server** / **Restart AL MCP Server** | Startet bzw. startet den `al-mcp`-Server der Extension neu. |
| **Validate Installation** | Führt den `aldc-validate`-Compliance-Check gegen das angewendete Toolkit im Projekt aus. |
| **Environment Diagnostics** | Prüft die Voraussetzungen (`pwsh`, `git`, aktives `altool`, AL-MCP-Startmodus, doppelte `launchmcpserver`-Registrierungen, `.external`-Mount). |
| **Copy Recommended MCP Configuration** / **Copy Azure CLI Setup Commands** | Kopiert die vollständige MCP-Konfiguration bzw. die `az`-Setup-Befehle in die Zwischenablage. |
| **(Re)build Toolkit Cache** | Baut den verwalteten lokalen Toolkit-Cache aus der konfigurierten Quelle neu auf; nutzen bei defektem oder veraltetem Cache. |
| **Show Log** | Öffnet den Output-/Log-Kanal der Extension zur Fehlersuche. |
| **Open Onboarding Guide** | Öffnet [`onboarding.aproda.md`](onboarding.aproda.md) (dieses Dokument). |
| **Reset Toolkit Cache and Settings** | Entfernt ausschließlich extension-eigene lokale Daten; Projektdateien und lokale Forks bleiben unangetastet. |

---

> **Faustregel:** Spec kommt vor Code. KI generiert gegen einen Vertrag, nicht gegen eine Idee.
