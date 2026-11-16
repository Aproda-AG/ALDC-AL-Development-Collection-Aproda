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
    Support
      Live-Daten BC Online
      nur lesend
      App wird wieder entfernt
    Toolkit
      Channels edge und branch
      aldc.yaml in .github
      Auto-Migration
```

| Neu | Nutzen in einem Satz |
|---|---|
| **BCQuality als Workstation-Ressource** | Ein Clone für alle Projekte; Agents finden ihn immer, die Projektsuche bleibt sauber. |
| **AL MCP** (`al-mcp`) | Copilot baut, kompiliert, publiziert und testet direkt — gegen das Ziel, das du gewählt hast. |
| **Deploy-Run-Verify** | Fehlende Abhängigkeiten werden vor dem Publish erkannt; MS-Testbibliotheken kommen automatisch. |
| **BC-Datenzugriff** | `@AL Triage` liest bei Support-Fällen echte Kundendaten aus BC Online — nur lesend, mit Bestätigung. |
| **Release-Channels** | Pilot-Rechner können `edge` oder einen Branch testen, ohne auf ein Release zu warten. |

---

## Upgrade — Reihenfolge zählt

```mermaid
flowchart LR
   A["Extension ≥ 0.3.0<br/>(0.3.2)"] --> B["Toolkit .18<br/>Check for Updates → Apply"]
   B --> C["Auto-Migration<br/>Projekt-Layout"]
   C --> D["Reload Window<br/>falls angeboten"]
   D --> E["AL-Repos:<br/>Select AL Target"]
```

**Erst die Extension, dann das Toolkit.** Das Workspace-File enthält danach den virtuellen Root
`aldc-external:/`, den nur Extension ≥ 0.3.0 bereitstellt. Die Extension bietet ihr eigenes Update
deshalb immer vor dem Toolkit-Update an.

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

| Stufe | Tools | Freigabe |
|---|---|---|
| 1 | `al_compile`, `al_build`, Diagnostics, Symbole | keine |
| 2 | `al_publish`, `al_run_tests` gegen das gewählte Ziel | Umgebung 1× pro Spec + VS-Code-Bestätigung je Aufruf |
| 3 | `Recreate` / `forceUpgrade` oder fremdes Ziel | explizit pro Aufruf |

Der Server startet automatisch im AL-Workspace und startet neu, wenn Ziel, Credential, AL-Extension oder
Toolkit wechseln. Ohne gültiges Ziel: nur Build/Compile.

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

## 4 · Support-Fälle mit Live-Daten (BC Online)

```mermaid
sequenceDiagram
   actor Dev as Entwickler
   participant T as AL Triage
   participant BC as BC Online (Kunde)
   Dev->>T: Problem schildern
   T->>Dev: Browser-Anmeldung (eigenes Konto)
   T->>Dev: Tenant, Umgebung, Typ, Mandant, Zweck bestätigen?
   Dev->>T: Ja
   T->>BC: Lese-App installieren (Automation API)
   T->>BC: Tabellen abfragen
   BC-->>T: Datensätze
   T->>BC: App und Daten entfernen
   T->>Dev: Diagnose mit Belegen (Tabelle, Schlüssel)
```

Sandbox **und** Produktion, ausschliesslich lesend, max. 1000 Zeilen pro Tabelle. Nicht für OnPrem/Fkh
(dafür AL MCP).

---

## 5 · Toolkit-Verteilung

| Channel | Folgt | Für |
|---|---|---|
| `release` (Standard) | neuestes freigegebenes Tag | alle |
| `pinned` | eine feste Version | Sonderfälle |
| `edge` | Branch `aproda` | Pilot |
| `branch` | `aprodaAldc.branchName` | Pilot eines Feature-Branches |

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

## 6 · Kleiner, aber wichtig

- Agents und Prompts: 9 von 11 Agents auf **Claude Sonnet 5.5**; Tool-Listen mit semantischer Navigation und `#bcquality`.
- `aldc-validate`: neue Prüfung `agentToolCasing` (falsch geschriebene Tool-Publisher fallen sonst still aus).
- XLIFF-Tool: robuster unter Strict Mode, findet `alc.exe` versionsrichtig.
- Extension: TLS-Prüfung für Kindprozesse wieder aktiv; jeder übersprungene Startup-Abgleich wird geloggt.

---

## Checkliste für Entwickler

- [ ] **Check for Extension Updates** → 0.3.2 installieren, neu laden
- [ ] **Check for Updates** → **Apply Toolkit to Project (per Repo)**
- [ ] Workspace-Datei, `.external/README.md`, `.gitignore` committen
- [ ] AL-Repos: **Select AL Target** (+ **Store Credential** bei Fkh)
- [ ] Optional: **Show BCQuality Status** — Statusleiste zeigt *aktiv*
