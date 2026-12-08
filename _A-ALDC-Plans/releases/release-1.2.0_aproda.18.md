# Release `1.2.0_aproda.18` + Extension `0.3.2` — Was ist neu?

> Kurzüberblick für Entwickler. Vollständige Notes: [`CHANGELOG.aproda.md`](../../.github/CHANGELOG.aproda.md) ·
> [Extension-Changelog](../../tools/aproda-vscode-extension/CHANGELOG.md) · Bedienung:
> [`readme.aproda.md`](../../.github/readme.aproda.md) / [`onboarding.aproda.md`](../../.github/onboarding.aproda.md).

## Auf einen Blick

```mermaid
mindmap
  root((Release .18))
    BCQuality
      Clone pro Rechner
      Tool bcquality
      Root .external
    AL MCP
      Select AL Target
      Build und Compile im Chat
      Publish und Test mit Bestätigung
    Deploy-Run-Verify
      Abhängigkeits-Preflight
      Publish über Dev Endpoint
      ASINST und Fkh
    BC Data Access
      Kundendaten BC Online
      nur lesend
      App wird wieder entfernt
    Toolkit
      Channel branch für eigene Erweiterungen
      aldc.yaml in .github
      Auto-Migration
```

| Neu | Nutzen in einem Satz |
|---|---|
| **BCQuality als Workstation-Ressource** | Ein Clone für alle Projekte; Agents finden ihn immer, die Projektsuche bleibt sauber. |
| **AL MCP** (`al-mcp`) | Copilot baut, kompiliert, publiziert und testet direkt — gegen das Ziel, das du gewählt hast. |
| **Deploy-Run-Verify** | Fehlende Abhängigkeiten werden vor dem Publish erkannt; MS-Testbibliotheken kommen automatisch. |
| **BC Data Access** | Echte Kundendaten aus BC Online lesen — nur lesend, mit Bestätigung; im normalen Copilot-Chat oder mit `@AL Triage`. |
| **Release-Channels** | Mit `branch` testest du eigene Erweiterungen am Toolkit in deinem Projekt, ohne auf ein Release zu warten. |

---

## Upgrade — Reihenfolge zählt

```mermaid
flowchart LR
   A["Extension ≥ 0.3.0<br/>(0.3.2)"] --> B["Toolkit .18<br/>Check for Updates → Apply"]
   B --> C["Auto-Migration<br/>Projekt-Layout"]
   C --> D["Reload Window<br/>falls angeboten"]
   D --> E["AL-Repos:<br/>Select AL Target"]
```

**Erst die Extension, dann das Toolkit — die Extension schlägt genau diese Reihenfolge selbst vor.** Beim
Start bietet sie immer zuerst ihr eigenes Update an, danach das Toolkit-Update. Grund: Das Workspace-File
enthält danach den virtuellen Root `aldc-external:/`, den nur Extension ≥ 0.3.0 bereitstellt.

### MCP-Server — einmal pro Rechner

| Server | Wofür | Einrichtung |
|---|---|---|
| `microsoft-learn` | Microsoft-Dokumentation (BC, AL, Azure) | manuell, ohne Anmeldung |
| `context7` | aktuelle Doku zu Bibliotheken und Frameworks | manuell, ohne Anmeldung |
| `ado` | Azure DevOps: Work Items, Pull Requests | manuell, einmal mit Entra anmelden |
| `al-mcp` | Build, Compile, Publish, Tests | automatisch durch die Extension |

Einrichtung: `MCP: Open User Configuration` → **Global** (Copilot Global) wählen → Einträge aus **Copy Recommended MCP Server Entries** einfügen.
Fallback für ADO: Azure CLI.

---

## 1 · BCQuality — ein Clone pro Rechner, zwei Zugänge

```mermaid
flowchart LR
   subgraph WS["Workstation"]
      CL[("BCQuality-Aproda<br/>Clone")]
   end
   R{{"Resolver<br/>(Extension)"}} -- "findet + prüft" --> CL
   AG["Agents<br/>Dredd · Review · Triage · Conductor"] -- "#bcquality" --> R
   EX["Explorer<br/>Root .external"] -- "aldc-external:/bcquality" --> R
```

| | Vorher | Jetzt |
|---|---|---|
| Ort des Clones | `../BCQuality-Aproda` neben dem Repo | beliebig auf dem Rechner (Standard `<Developer Root>/BCQuality-Aproda`) |
| Im Workspace | Clone als eigener Root → seine `.al`-Beispiele in jeder Suche | virtueller Root `.external`, aus Suche und Build ausgeschlossen |
| Zugriff der Agents | über einen Pfad im Workspace | Tool `#bcquality`, mit dokumentiertem Fallback |
| Diagnose | — | **Show BCQuality Status**, Statusleiste |

Reihenfolge der Suche: `aprodaAldc.bcquality.path` → offener Workspace-Ordner → `$BCQUALITY_HOME` →
`<Developer Root>/BCQuality-Aproda` → `aldc.yaml`. Jeder Kandidat wird geprüft (`skills/entry.md`).

---

## 2 · AL MCP — ein Ziel, zwei Nutzer

```mermaid
flowchart LR
   L["launch.json<br/>Konfigurationen"] --> S["Select AL Target"]
   S --> J[".github/aldc.local.json<br/>(pro Entwickler, git-ignoriert)"]
   J --> M["al-mcp<br/>Copilot im Chat"]
   J --> D["Deploy-Run-Verify<br/>Phasen-Gate"]
   C["Store Credential<br/>(nur UserPassword/Fkh)"] -.-> M
   C -.-> D
```

| Stufe | Was passiert | Risiko | Du tust |
|---|---|---|---|
| 1 · Lokal | `al_compile`, `al_build`, Diagnostics, Symbole | keins | nichts |
| 2 · Eigenes Ziel | normaler `al_publish` / `al_run_tests` auf **deinem** gewählten Ziel | Ziel ändert sich, Daten bleiben | Umgebung 1× pro Spec bestätigen, dann jeden Aufruf im VS-Code-Dialog |
| 3 · Gefährlich | Publish mit `Recreate` / `forceUpgrade` **oder** ein anderes Ziel | Daten können verloren gehen, fremde Umgebung | Agent stoppt, erklärt die Folgen, wartet auf dein ausdrückliches Ja |

Stufe 2 bestätigst du routinemässig, Stufe 3 entscheidest du bewusst.

Fehlt das Ziel oder ist es ungültig, rät der Agent nicht: Er zeigt die Konfigurationen und schreibt die
Auswahl erst nach deiner Antwort. Der Server startet automatisch im AL-Workspace und startet neu, wenn Ziel,
Credential, AL-Extension oder Toolkit wechseln. Ohne gültiges Ziel: nur Build/Compile.

---

## 3 · Deploy-Run-Verify — erst prüfen, dann publizieren

```mermaid
flowchart LR
   B["Build<br/>altool → alc.exe"] --> P{"Abhängigkeiten<br/>auf dem Ziel?"}
   P -- "vollständig" --> U["Publish<br/>Dev Endpoint"]
   P -- "MS-Testbibliothek fehlt" --> A["Auto-Install<br/>von BC-DVD"] --> U
   P -- "andere App fehlt" --> H["Stopp:<br/>Angebot zur Bestätigung"]
   U --> T["Tests<br/>altool runtests"] --> R["Review"]
```

- Gleicher Publish-Weg für **ASINST und Fkh** (`altool publishapp`, Fallback direkter POST).
- Abgelehnte Publishes (z. B. HTTP 422 Compile-Fehler) melden den Zustand, der auf dem Ziel zurückbleibt.
- `alc.exe` wird versionsrichtig gefunden (`bin\alc.exe` und `bin\win32\alc.exe`).

---

## 4 · BC Data Access (BC Online, nur lesend)

Nutzbar im **normalen Copilot-Chat** (Agent-Modus; Copilot lädt den Skill selbst, wenn eine Frage echte
Kundendaten braucht) oder mit **`@AL Triage`**, der es bei der Diagnose aktiv anbietet.

```mermaid
sequenceDiagram
   actor Dev as Entwickler
   participant T as Copilot / AL Triage
   participant BC as BC Online (Kunde)
   Dev->>T: Frage oder Problem schildern
   T->>Dev: Browser-Anmeldung (eigenes Konto)
   T->>Dev: Tenant, Umgebung, Typ, Mandant, Zweck bestätigen?
   Dev->>T: Ja
   T->>BC: Lese-App installieren (Automation API)
   T->>BC: Tabellen abfragen
   BC-->>T: Datensätze
   T->>BC: App und Daten entfernen
   T->>Dev: Antwort mit Belegen (Tabelle, Schlüssel)
```

Sandbox **und** Produktion, ausschliesslich lesend, max. 1000 Zeilen pro Tabelle. Nicht für OnPrem/Fkh
(dafür AL MCP).

**Ausblick:** Der Business Central MCP Server bringt ab **BC 29** eigene *Data Query Tools*. Wir prüfen sie,
sobald eine Umgebung mit BC 29 verfügbar ist; die Helfer-App bleibt dann für ältere Versionen.

---

## 5 · Übersetzung (XLIFF) — KI übersetzt, du prüfst

```mermaid
flowchart LR
   S["Sync<br/>neue Texte"] --> R["Bekannte Texte<br/>automatisch"] --> K["KI übersetzt den Rest<br/>„benötigt Überarbeitung“"]
   K --> P["Review in PoEdit<br/>(du)"] --> V{"Validate:<br/>alles freigegeben?"}
   V -- "ja" --> OK["PR"]
   V -- "nein" --> P
```

Eine KI-Übersetzung ist ein Vorschlag, keine Freigabe. Ohne dein Review blockiert die Validierung den PR.

**Review in PoEdit:**

1. `.xlf` in PoEdit öffnen — KI-Übersetzungen sind als „benötigt Überarbeitung“ markiert und erscheinen gelb.
2. Gelbe Zeilen durchgehen, bei Bedarf korrigieren.
3. Geprüfte Zeilen markieren, `Strg+U` (oder *Bearbeiten → Übersetzung benötigt Überarbeitung*) → Markierung entfernt.
4. Speichern und dem Agent „Review fertig“ melden; er führt die Validierung aus.

---

## 6 · Toolkit-Verteilung

| Channel | Folgt | Für |
|---|---|---|
| `release` (Standard) | neuestes freigegebenes Tag | alle |
| `pinned` | eine feste Version | Sonderfälle |
| `edge` | Branch `aproda` | Pilot |
| **`branch`** | **dein Branch** (`aprodaAldc.branchName`) | **eigene Erweiterungen und Tests mit ALDC** |

**Eigene Erweiterungen:** Branch anlegen (Vorschlag: `feature/<kürzel>/<beschreibung>`), Channel `branch`
wählen und im eigenen Projekt testen. Ist es für alle nützlich, bitte einen Pull Request auf `aproda` —
wir schauen gemeinsam, wie es am besten integriert wird.

`edge`/`branch` umgehen das Release-Gate; ein Rechner läuft immer auf **einem** Channel.

**Projekt-Layout nach der Migration** (läuft automatisch beim Apply/Pull):

```text
<repo>/
├─ .github/
│  ├─ aldc.yaml          ← vorher im Repo-Root (git-ignoriert)
│  └─ aldc.local.json    ← neu: gewähltes AL-Ziel (git-ignoriert)
├─ .external/
│  └─ README.md          ← neu, committen
└─ *.code-workspace      ← Root ".external" (aldc-external:/); alter BCQuality-Root entfernt
```

Committen: Workspace-Datei, `.external/README.md`, `.gitignore`.

---

## 7 · BugFixes und Optimierungen

**BugFixes**

- BCQuality: kein doppelter Clone mehr, keine Pfad-Schleife der Junction auf sich selbst.
- `Start AL MCP Server` wirkt im manuellen Modus schon beim ersten Klick.
- Eine Junction auf einem Netzlaufwerk bricht *Apply Toolkit* nicht mehr ab (Warnung statt Fehler).
- Sync übersieht keine Dateien mehr, die direkt in einem Ordner liegen (`**/`-Muster).
- Workspace-Migration behält Kommentare und Formatierung und legt vor dem ersten Umschreiben ein Backup an.

**Optimierungen**

- 9 von 11 Agents auf **Claude Sonnet 5.5**; Tool-Listen mit semantischer Navigation und `#bcquality`.
- `aldc-validate`: neue Prüfung `agentToolCasing` (falsch geschriebene Tool-Publisher fallen sonst still aus).
- Deploy-Run-Verify: lesbare Meldungen mit Hinweis bei Compile-, Login- und Verbindungsfehlern statt roher Exceptions.
- `alc.exe` wird versionsrichtig gefunden (DRV und XLIFF-Tool); XLIFF-Tool robuster unter Strict Mode.
- Extension: TLS-Prüfung für Kindprozesse wieder aktiv; jeder übersprungene Startup-Abgleich wird geloggt.

---

## Checkliste für Entwickler

- [ ] **Check for Extension Updates** → 0.3.2 installieren, neu laden
- [ ] **Check for Updates** → **Apply Toolkit to Project (per Repo)**
- [ ] Workspace-Datei, `.external/README.md`, `.gitignore` committen
- [ ] MCP-Server `microsoft-learn`, `context7`, `ado` eingerichtet
- [ ] AL-Repos: **Select AL Target** (+ **Store Credential for AL Target** bei Fkh)
- [ ] Optional: **Show BCQuality Status** — Statusleiste zeigt *aktiv*
