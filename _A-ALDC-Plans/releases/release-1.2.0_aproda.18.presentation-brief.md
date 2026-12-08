# Briefing für Microsoft 365 Copilot in PowerPoint — Präsentation „Release 1.2.0_aproda.18“

> **Für den Menschen, der Copilot bedient:** So gehst du vor:
> 1. Lege diese Datei und [`release-1.2.0_aproda.18.md`](release-1.2.0_aproda.18.md) in OneDrive oder SharePoint ab. Bietet Copilot `.md` nicht zur Auswahl an, speichere beide Dateien in Word als `.docx`.
> 2. Öffne in PowerPoint eine neue Präsentation, wähle die Aproda-Vorlage und starte Copilot → *Präsentation erstellen*.
> 3. Verwende den **Start-Prompt** am Ende dieser Datei und verweise darin auf diese Datei.
> 4. Überarbeite danach einzelne Folien mit den **Nachbearbeitungs-Prompts**.
> 5. Ersetze die Diagramme bei Bedarf durch Screenshots aus VS Code und PoEdit (siehe *Bildmaterial*).

---

## 1. Auftrag an Copilot

Du erstellst eine Präsentation für **AL-Entwickler von Aproda**. Inhalt ist das Release **1.2.0_aproda.18** des
Aproda-ALDC-Toolkits zusammen mit der VS-Code-Extension **0.3.2**.

| Vorgabe | Wert |
|---|---|
| Sprache | Deutsch (Schweiz): „ss“ statt „ß“ |
| Dauer | 20–25 Minuten, **16 Folien** |
| Ziel | Nach dem Vortrag kennen die Entwickler die Neuerungen, upgraden in der richtigen Reihenfolge, richten die MCP-Server ein und wissen, welche Befehle sie ausführen müssen |
| Ton | sachlich, kurz, technisch präzise; keine Werbesprache, keine Superlative |
| Quelle | **ausschliesslich** diese Datei. `release-1.2.0_aproda.18.md` dient nur als Hintergrund. Verwende keine Fakten von ausserhalb dieser Quellen. |

### Regeln für jede Folie

- Maximal **5 Aufzählungspunkte** pro Folie (Ausnahme: Folie 15 mit zwei Spalten), jeder höchstens **10 Wörter**. Details gehören in die Sprechernotizen.
- Befehle, Settings und Dateinamen stehen **exakt** wie hier, in Monospace-Schrift (z. B. `Select AL Target`, `.github/aldc.yaml`).
- Jede Folie bekommt **Sprechernotizen** (2–4 Sätze) aus dem Abschnitt *Notizen*.
- Diagramme werden mit **nativen PowerPoint-Mitteln** gebaut (SmartArt, Formen, Tabellen) wie in *Visual* beschrieben. Kein Mermaid-Code, keine Code-Blöcke als Bild.
- Auf jeder Folie höchstens **ein** Hauptvisual.
- Folien mit dem Feld **Befehle** bekommen unten eine schmale, einheitliche Leiste „VS Code: Strg+Shift+P →“ mit den genannten Befehlen in Monospace. Das Präfix `Aproda ALDC:` wird weggelassen; Befehle mit `(VS Code)` sind eingebaute VS-Code-Befehle. Die Leiste zählt nicht zu den 5 Aufzählungspunkten.
- Farblogik durchgehend: **Grün** = läuft automatisch / ohne Rückfrage, **Gelb** = mit Bestätigung oder Review, **Rot** = Stopp / ausdrückliche Freigabe.

### Nicht verwenden

- Interne Kennungen wie `D-49`, `E-006`, `B-38`, `T-33` oder Commit-Hashes.
- Tenant-IDs, Kundennamen, Servernamen, Passwörter.
- Zahlen, die in dieser Datei nicht vorkommen (z. B. erfundene Zeitersparnis oder Prozentwerte).
- Stockfotos von Personen. Erlaubt sind Icons, einfache Formen und Screenshots.

---

## 2. Folienplan

### Folie 1 — Titel

- **Titel:** Aproda ALDC — Release 1.2.0_aproda.18
- **Untertitel:** Toolkit .18 · VS-Code-Extension 0.3.2 · Was ist neu für AL-Entwickler
- **Visual:** Titellayout der Vorlage, kein weiteres Bild.
- **Notizen:** Grosses Release mit fünf Neuerungen. Zuerst ein Überblick, dann Upgrade und Einrichtung, dann jede Neuerung kurz. Am Schluss stehen Bugfixes und eine Checkliste zum Mitnehmen.

### Folie 2 — Auf einen Blick

- **Titel:** Fünf Neuerungen auf einen Blick
- **Inhalt:** fünf Kacheln, je mit Icon, Überschrift und einem Satz:
  1. **BCQuality** — ein Clone pro Rechner, Agents finden ihn via Tool.
  2. **MCP Server** — `microsoft-learn` · `context7` · `ado` · `al-mcp`
  3. **Deploy-Run-Verify** — prüft Abhängigkeiten vor dem Publish.
  4. **BC Data Access** — Kundendaten aus BC Online lesen, nur lesend; im normalen Copilot-Chat oder mit dem `AL Triage Agent`.
  5. **Release-Channels** — eigener Branch zum Testen und Erweitern.
- **Visual:** 5 gleich grosse Kacheln in einer Reihe (SmartArt *Horizontale Bildliste* oder 5 abgerundete Rechtecke). Icons: Buch/Schild (BCQuality), Stecker (MCP Server), Kreislauf-Pfeil (DRV), Lupe auf Datenbank (BC Data Access), Weiche/Abzweigung (Channels).
- **Notizen:** Jede Kachel bekommt eine eigene Folie. Die MCP-Server geben Copilot Zugriff auf Microsoft-Doku, Bibliotheks-Doku, Azure DevOps und mit `al-mcp` auf Build, Publish und Tests deiner AL-Apps. BC Data Access braucht keinen speziellen Agent: Der normale Copilot-Chat lädt es selbst, wenn eine Frage echte Kundendaten braucht, und `AL Triage Agent` bietet es bei der Diagnose an. Wichtig vorab: Es gibt eine feste Upgrade-Reihenfolge.

### Folie 3 — Upgrade: Reihenfolge zählt

- **Titel:** Upgrade: erst Extension, dann Toolkit
- **Inhalt (Prozess, 5 Schritte):**
  1. Extension auf 0.3.2 (mindestens 0.3.0)
  2. Toolkit .18: `Check for Updates` → `Apply Toolkit to Project (per Repo)`
  3. Projekt-Layout wird automatisch migriert
  4. `Reload Window`, falls angeboten
  5. AL-Repos: `Select AL Target`
- **Hervorhebung 1** (Grün, Info-Kasten): „Die Extension schlägt genau diese Reihenfolge selbst vor: zuerst ihr eigenes Update, dann das Toolkit.“
- **Hervorhebung 2** (Gelb, Warn-Kasten): „Ohne Extension ≥ 0.3.0 fehlt im Workspace der Ordner `.external`.“
- **Befehle:** `Check for Extension Updates` · `Check for Updates` · `Preview Update Changes` · `Apply Toolkit to Project (per Repo)` · `Reload Window` (VS Code)
- **Visual:** SmartArt *Einfacher Prozess* (Chevrons, links → rechts). Schritt 1 farblich hervorgehoben. Die zwei Kästen darunter.
- **Notizen:** Du musst dir die Reihenfolge nicht merken: Beim Start bietet die Extension immer zuerst ihr eigenes Update an und erst danach das Toolkit-Update. Nach dem Update enthält die Workspace-Datei einen virtuellen Root, den nur die neue Extension bereitstellt. Die Layout-Migration läuft beim Apply automatisch.

### Folie 4 — MCP-Server: Kurzübersicht

- **Titel:** MCP-Server: einmal pro Rechner einrichten
- **Inhalt:** Tabelle:

  | Server | Wofür | Einrichtung |
  |---|---|---|
  | `microsoft-learn` | Microsoft-Dokumentation (BC, AL, Azure) | manuell, ohne Anmeldung |
  | `context7` | aktuelle Doku zu Bibliotheken und Frameworks | manuell, ohne Anmeldung |
  | `ado` | Azure DevOps: Work Items, Pull Requests | manuell, einmal mit Entra anmelden |
  | `al-mcp` | Build, Compile, Publish, Tests | **automatisch** durch die Extension |

- **Unten (eine Zeile):** Einrichtung: `MCP: Open User Configuration` → **Global** (Copilot Global) wählen → Einträge aus `Copy Recommended MCP Server Entries` einfügen. Fallback für ADO: Azure CLI.
- **Befehle:** `Copy Recommended MCP Server Entries` · `MCP: Open User Configuration` (VS Code, dort **Global** wählen) · `Copy Azure CLI Setup Commands` · `Environment Diagnostics`
- **Visual:** Die Tabelle. Zeile `al-mcp` grün hinterlegt (automatisch), die drei anderen neutral.
- **Notizen:** Die drei manuellen Server trägst du einmal in deine Copilot-Global-Konfiguration (`~/.copilot/mcp-config.json`) ein; sie gelten dann für alle Projekte. Der Get-Started-Walkthrough führt dich hin, und `Copy Recommended MCP Server Entries` kopiert die genauen Einträge in die Zwischenablage. `al-mcp` musst du nicht eintragen, das bringt die Extension in AL-Workspaces selbst mit. Azure CLI bleibt als Fallback, falls der ADO-Server nicht erreichbar ist.

### Folie 5 — Abschnittsfolie

- **Titel:** BCQuality
- **Untertitel:** Ein Clone pro Rechner, zwei Zugänge
- **Visual:** Abschnittslayout der Vorlage.

### Folie 6 — BCQuality: vorher und jetzt

- **Titel:** BCQuality: was sich für dich ändert
- **Inhalt:** Tabelle mit drei Spalten:

  | | Vorher | Jetzt |
  |---|---|---|
  | Ort des Clones | `../BCQuality-Aproda` neben dem Repo | beliebig, Standard `<Developer Root>/BCQuality-Aproda` |
  | Im Workspace | eigener Root, `.al`-Beispiele in jeder Suche | virtueller Root `.external`, aus Suche und Build ausgeschlossen |
  | Zugriff der Agents | über einen Pfad im Workspace | Tool `#bcquality` |
  | Diagnose | — | `Show BCQuality Status`, Statusleiste |

- **Visual:** Die Tabelle selbst. Spalte „Jetzt“ leicht grün hinterlegt.
- **Notizen:** Früher tauchten die Beispieldateien von BCQuality in jeder Projektsuche auf. Jetzt ist der Clone eine Ressource des Rechners und für alle Projekte gleich. Ein Clone reicht für alle Repos.

### Folie 7 — BCQuality: wie es gefunden wird

- **Titel:** Ein Resolver, zwei Zugänge
- **Inhalt:**
  - Agents lesen über das Tool `#bcquality`
  - Explorer zeigt den Clone unter `.external` → `bcquality/`
  - Anderer Clone: Setting `aprodaAldc.bcquality.path`
  - Status prüfen: `Show BCQuality Status`
- **Befehle:** `Install / Update BCQuality` · `Show BCQuality Status` · `Reveal BCQuality Clone`
- **Visual:** In der Mitte ein Kreis „Resolver (Extension)“. Rechts ein Zylinder „BCQuality-Clone auf dem Rechner“, Pfeil Resolver → Clone mit der Beschriftung „findet + prüft“. Links zwei Kästen mit Pfeilen zum Resolver: oben „Agents (Dredd, Review, Triage, Conductor)“, Pfeil beschriftet `#bcquality`; unten „Explorer“, Pfeil beschriftet `.external`.
- **Notizen:** Die Extension sucht den Clone in fester Reihenfolge: zuerst das Setting, dann ein offener Workspace-Ordner, dann `$BCQUALITY_HOME`, dann der Developer Root, zuletzt `aldc.yaml`. Jeder Kandidat wird geprüft, bevor er gilt. `Install / Update BCQuality` legt den Clone bei Bedarf nach Rückfrage an.

### Folie 8 — Abschnittsfolie

- **Titel:** AL MCP
- **Untertitel:** Build, Publish und Tests direkt aus dem Chat
- **Visual:** Abschnittslayout der Vorlage.

### Folie 9 — AL MCP: ein Ziel für alles

- **Titel:** Ein AL-Ziel für Chat und Deploy-Run-Verify
- **Inhalt:**
  - `Select AL Target` wählt die `launch.json`-Konfiguration
  - Auswahl liegt in `.github/aldc.local.json` (pro Entwickler)
  - Fehlt das Ziel, fragt der Agent nach
  - Fkh/UserPassword: einmal `Store Credential for AL Target`
  - Server startet automatisch, Neustart bei Zielwechsel
- **Befehle:** `Select AL Target` · `Store Credential for AL Target` · `Start AL MCP Server` · `Restart AL MCP Server`
- **Visual:** Links-nach-rechts-Fluss: Kasten „`launch.json`“ → Kasten „`Select AL Target`“ → Kasten „`aldc.local.json`“. Von dort zwei Pfeile nach rechts zu „al-mcp (Copilot im Chat)“ und „Deploy-Run-Verify“. Unten ein gestrichelter Kasten „Store Credential (nur Fkh)“ mit gestrichelten Pfeilen zu beiden Zielen.
- **Notizen:** Dieselbe Zielauswahl steuert den MCP-Server und den Deploy-Run-Verify Cycle. Die Datei ist git-ignoriert, jeder Entwickler hat sein eigenes Ziel. Fehlt die Auswahl oder ist sie ungültig, rät der Agent nicht: Er zeigt die Konfigurationen und schreibt die Auswahl erst nach deiner Antwort. Ob ein gültiges Ziel auch das *gewünschte* ist, kann er nicht wissen; deshalb fragt er vor dem ersten Publish einmal nach der Umgebung. Startest du eine Debug-Session mit einer anderen Konfiguration, bietet die Extension den Wechsel an. Das Passwort tippst du nur in ein Terminal, die Extension sieht es nie.

### Folie 10 — AL MCP: drei Freigabestufen

- **Titel:** Was Copilot darf und was du bestätigst
- **Inhalt:** Tabelle, Zeilen mit Ampelfarben:

  | Stufe | Was passiert | Risiko | Du tust |
  |---|---|---|---|
  | 🟢 1 · Lokal | Compile, Build, Diagnostics, Symbole | keins, nichts verlässt den Rechner | nichts |
  | 🟡 2 · BC-Zielumgebung | normaler Publish und Tests auf **deinem** gewählten Ziel (aldc.local.json) | Ziel ändert sich, Daten bleiben | 1× pro Spec bestätigen |
  | 🔴 3 · Gefährlich | Publish mit Mode `Clean` **oder** eine andere Zielumgebung | Daten überschreiben, fremde Umgebung | Agent stoppt, erklärt und wartet auf dein ausdrückliches Ja |

- **Merksatz unter der Tabelle:** „Stufe 2 bestätigst du routinemässig, Stufe 3 entscheidest du bewusst.“
- **Visual:** Die Tabelle, Zeilen als Ampel hinterlegt (Grün/Gelb/Rot).
- **Notizen:** Stufe 2 ist der Alltag: Der Agent publiziert dein Feature auf deine Dev-Umgebung; du hast die Umgebung einmal pro Spec bestätigt und klickst danach im VS-Code-Dialog. Stufe 3 sind Ausnahmen, die Daten löschen können oder eine andere Umgebung betreffen; der Agent macht das nie in einer automatischen Schleife, sondern hält an, nennt die Folgen und wartet auf deine Antwort im Chat.

### Folie 11 — Deploy-Run-Verify: erst prüfen, dann publizieren

- **Titel:** Deploy-Run-Verify prüft vor dem Publish
- **Inhalt:**
  - Gleicher Publish-Weg für ASINST und Fkh
  - Fehlende MS-Testbibliothek → automatisch von BC-DVD
  - Andere fehlende App → Stopp mit Angebot
  - Abgelehnter Publish meldet Zustand auf dem Ziel
- **Befehle:** kein eigener Befehl — der Agent startet den Cycle; das Ziel kommt aus `Select AL Target`.
- **Visual:** Entscheidungsbaum links → rechts: „Build“ → Raute „Abhängigkeiten vollständig?“. Drei Ausgänge:
  - Grün „vollständig“ → „Publish“ → „Tests“ → „Review“
  - Grün „MS-Testbibliothek fehlt“ → „Auto-Install von BC-DVD“ → zurück zu „Publish“
  - Rot „andere App fehlt“ → „Stopp: Angebot zur Bestätigung“
- **Notizen:** Die Prüfung läuft vor jedem Publish. Microsoft-Testbibliotheken installiert der Cycle selbst, alles andere bietet er an und installiert es erst nach deinem Ja. Publiziert wird für ASINST und Fkh gleich, über den Dev Endpoint.

### Folie 12 — BC Data Access

- **Titel:** BC Data Access: Kundendaten lesen, nur lesend
- **Zeile unter dem Titel:** Nutzbar im normalen Copilot-Chat (Agent-Modus) oder mit `@AL Triage`
- **Inhalt:** 5 nummerierte Schritte:
  1. Anmelden im Browser (eigenes Konto)
  2. Bestätigen: Umgebung, Typ, Mandant, Zweck
  3. Lese-App wird installiert
  4. Tabellen abfragen
  5. App und Daten werden entfernt
- **Fusszeile auf der Folie:** Nur BC Online · Sandbox und Produktion · max. 1000 Zeilen pro Tabelle
- **Ausblick-Kasten (rechts, neutral/grau):** „Ausblick: Der Business Central MCP Server bringt ab **BC 29** eigene *Data Query Tools*. Wir prüfen sie, sobald eine Umgebung mit BC 29 verfügbar ist; die Helfer-App bleibt dann für ältere Versionen.“
- **Visual:** SmartArt *Prozess mit Akzenten* oder *Schritt-für-Schritt*, Schritt 2 gelb (Bestätigung), Schritt 5 grün (Aufräumen). Ausblick-Kasten daneben.
- **Notizen:** Du brauchst keinen speziellen Agent: Fragst du im normalen Chat etwas, das echte Kundendaten braucht, lädt Copilot BC Data Access selbst; `@AL Triage` bietet es bei der Diagnose aktiv an. Ohne dein Ja wird nichts installiert. Die App enthält keinen Schreibcode und wird am Ende samt Daten entfernt. Für OnPrem und Fkh nutzt man AL MCP.

### Folie 13 — Übersetzung (XLIFF): KI übersetzt, du prüfst

- **Titel:** Übersetzungen: ohne Review keine Auslieferung
- **Inhalt (Prozess, 5 Schritte):**
  1. Sync: neue Texte in die Sprachdatei
  2. Bekannte Texte: automatisch aus dem Projekt übernommen
  3. Rest: KI übersetzt, markiert „benötigt Überarbeitung“
  4. **Review in PoEdit** (du)
  5. Validate: blockiert, solange Einträge offen sind
- **Kasten „So reviewst du in PoEdit“** (gelb hinterlegt, nummeriert):
  1. `.xlf` in PoEdit öffnen
  2. Gelbe Zeilen durchgehen, bei Bedarf korrigieren
  3. Geprüfte Zeilen markieren, `Strg+U` (oder *Bearbeiten → Übersetzung benötigt Überarbeitung*) → Markierung entfernt
  4. Speichern, dem Agent „Review fertig“ melden
- **Visual:** SmartArt *Einfacher Prozess* für die 5 Schritte, Schritt 4 gelb. Darunter der PoEdit-Kasten. Optional Screenshot von PoEdit mit gelben Zeilen.
- **Notizen:** Die KI-Übersetzung ist ein Vorschlag, keine Freigabe: Jede KI-Übersetzung landet als „benötigt Überarbeitung“ in der Datei und erscheint in PoEdit gelb. Erst wenn du die Markierung entfernt hast, gilt der Eintrag als freigegeben. Die Validierung vor dem PR schlägt fehl, solange noch eine gelbe Zeile übrig ist. Mehrere Zeilen kannst du gemeinsam markieren und mit `Strg+U` auf einmal freigeben, aber nur, wenn du sie wirklich gelesen hast.

### Folie 14 — Channels und Projekt-Layout

- **Titel:** Channels: eigener Branch zum Erweitern
- **Befehle:** `Configure Settings` (Channel `release` / `edge` / `pinned`) · `Preferences: Open User Settings` (VS Code) für `branch`: `aprodaAldc.channel` = `branch` und `aprodaAldc.branchName` · `Check for Updates` · `(Re)build Toolkit Cache`
- **Inhalt links (Tabelle):**

  | Channel | Folgt | Für |
  |---|---|---|
  | `release` | neuestes freigegebenes Release | alle (Standard) |
  | `pinned` | feste Version | Sonderfälle |
  | `edge` | Branch `aproda` | Pilot |
  | **`branch`** | **dein eigener Branch** (`aprodaAldc.branchName`) | **eigene Erweiterungen und Tests** |

- **Hervorhebung (Kasten unter der Tabelle, Akzentfarbe):** „Eigene Ideen? Branch anlegen (Vorschlag: `feature/<kürzel>/<beschreibung>`), Channel `branch` wählen, im eigenen Projekt testen. Nützlich für alle? → Pull Request auf `aproda`, wir schauen gemeinsam, wie es am besten integriert wird.“
- **Inhalt rechts (Ordnerbaum als Formen oder Text):**
  - `.github/aldc.yaml` — vorher im Repo-Root, git-ignoriert
  - `.github/aldc.local.json` — neu, git-ignoriert
  - `.external/README.md` — neu, **committen**
  - `*.code-workspace` — Root `.external`, **committen**
- **Visual:** Zweispaltig. Links die Tabelle mit hervorgehobener Zeile `branch`, darunter der Kasten. Rechts der Ordnerbaum, zu committende Dateien grün markiert.
- **Notizen:** Mit dem Channel `branch` lädt die Extension das Toolkit direkt aus deinem Branch. `Configure Settings` bietet nur `release`, `edge` und `pinned` an; `branch` setzt du in den User-Settings zusammen mit dem Branch-Namen. So kannst du eigene Skills, Agents oder Anpassungen mit ALDC in deinem Projekt ausprobieren, ohne auf ein Release zu warten. Wenn etwas für alle nützlich ist, stell einen Pull Request auf `aproda`; wir entscheiden dann zusammen, wie es am besten ins Toolkit kommt. `edge` und `branch` umgehen das Release-Gate, und ein Rechner läuft immer auf einem Channel. Nach der Migration committest du Workspace-Datei, `.external/README.md` und `.gitignore`.

### Folie 15 — BugFixes und Optimierungen

- **Titel:** BugFixes und Optimierungen
- **Inhalt in zwei Spalten:**
  - **BugFixes**
    - BCQuality: kein doppelter Clone, keine Pfad-Schleife mehr
    - `Start AL MCP Server` wirkt im manuellen Modus beim ersten Klick
    - Junction auf Netzlaufwerken bricht Apply nicht ab
    - Sync übersieht keine Dateien direkt im Ordner mehr
    - Workspace-Migration behält Kommentare, legt vorher ein Backup an
  - **Optimierungen**
    - 9 von 11 Agents auf Claude Sonnet 5.5
    - Neue Prüfung: falsch geschriebene Tool-Namen in Agents
    - DRV: klare Meldungen bei Compile-, Login- und Verbindungsfehlern
    - `alc.exe` wird versionsrichtig gefunden (DRV und XLIFF-Tool)
    - Extension: TLS-Prüfung wieder aktiv, jeder übersprungene Abgleich geloggt
- **Visual:** Zwei Spalten mit kleinen Icons (Käfer für BugFixes, Schraubenschlüssel/Pfeil nach oben für Optimierungen), kein grosses Bild.
- **Notizen:** Diese Punkte sieht man kaum, sie machen den Alltag aber stabiler. Besonders spürbar: Fehler beim Deployment kommen jetzt als lesbarer Satz mit Hinweis statt als rohe Exception. Details stehen im Changelog.

### Folie 16 — Checkliste und Fragen

- **Titel:** Deine Checkliste
- **Inhalt (Checkboxen):**
  - ☐ `Check for Extension Updates` → 0.3.2, neu laden
  - ☐ `Check for Updates` → `Apply Toolkit to Project (per Repo)`
  - ☐ Workspace-Datei, `.external/README.md`, `.gitignore` committen
  - ☐ MCP-Server `microsoft-learn`, `context7`, `ado` eingerichtet
  - ☐ AL-Repos: `Select AL Target` (+ `Store Credential for AL Target` bei Fkh)
- **Befehle (bei Problemen):** `Validate Installation` · `Environment Diagnostics` · `Show Log` · `Open Get Started` · `Open Onboarding Guide`
- **Unten:** „Fragen?“ · Weiterlesen: `onboarding.aproda.md`, `readme.aproda.md`, `CHANGELOG.aproda.md`
- **Visual:** Checkliste gross und gut lesbar, sonst nichts.
- **Notizen:** Diese Folie bleibt während der Fragerunde stehen. Alle Befehle findet man in VS Code über die Command Palette unter „Aproda ALDC“. Ob BCQuality läuft, zeigt die Statusleiste; Details mit `Show BCQuality Status`.

---

## 3. Bildmaterial (optional, vom Menschen ergänzen)

Echte Screenshots wirken stärker als generierte Grafiken. Gut geeignet sind:

| Folie | Screenshot |
|---|---|
| 4 | Copilot-Global-Konfiguration (`mcp-config.json`, `mcpServers`) mit den drei Servern |
| 6 oder 7 | VS-Code-Explorer mit Root `.external` → `bcquality/` und Statusleiste „BCQuality“ |
| 9 | Auswahl-Liste von `Select AL Target` |
| 10 | VS-Code-Bestätigungsdialog bei `al_publish` |
| 13 | PoEdit mit gelben Zeilen und dem Menü *Bearbeiten → Übersetzung benötigt Überarbeitung* |

Screenshots ohne Tenant-IDs, Servernamen oder Kundendaten.

---

## 4. Start-Prompt (in Copilot einfügen)

```text
Erstelle eine Präsentation für AL-Entwickler auf Deutsch (Schweiz, "ss" statt "ß") aus der Datei
/release-1.2.0_aproda.18.presentation-brief. Halte dich exakt an den Folienplan in Abschnitt 2:
16 Folien, Titel, Inhalt, Visual und Sprechernotizen wie beschrieben. Maximal 5 Aufzählungspunkte pro
Folie (Folie 15: zwei Spalten). Befehle, Tastenkürzel und Dateinamen unverändert übernehmen; das Feld
"Befehle" als schmale Leiste unten auf der Folie ("VS Code: Strg+Shift+P →"). Diagramme
mit SmartArt, Formen oder Tabellen bauen. Farblogik: Grün = automatisch, Gelb = mit Bestätigung oder
Review, Rot = Stopp. Keine Fakten ausserhalb der Datei, keine internen Kennungen, keine Fotos von Personen.
```

## 5. Nachbearbeitungs-Prompts (Beispiele)

- „Folie 3: Wandle die Aufzählung in eine SmartArt *Einfacher Prozess* mit 5 Schritten um, markiere Schritt 1 und füge die zwei Hinweis-Kästen darunter ein.“
- „Folie 10: Färbe die Tabellenzeilen grün, gelb und rot entsprechend der Stufe und setze den Merksatz darunter.“
- „Folie 11: Erstelle aus der Beschreibung im Abschnitt *Visual* einen Entscheidungsbaum mit Formen.“
- „Folie 13: Setze den PoEdit-Ablauf als nummerierten, gelb hinterlegten Kasten unter den Prozess.“
- „Folie 14: Hebe die Tabellenzeile `branch` farblich hervor.“
- „Setze auf allen Folien mit dem Feld *Befehle* dieselbe schmale Befehlsleiste unten ein, gleiche Position und Schrift.“
- „Kürze auf allen Folien jeden Aufzählungspunkt auf höchstens 10 Wörter.“
- „Prüfe alle Folien: Stehen Befehle, Tastenkürzel und Dateinamen genau so wie in der Briefing-Datei?“

## 6. Abnahme (Mensch, vor dem Vortrag)

- [ ] 16 Folien, Reihenfolge wie im Folienplan
- [ ] Folie 3 (Upgrade-Reihenfolge) ist klar und korrekt
- [ ] Folie 13: PoEdit-Ablauf und `Strg+U` korrekt
- [ ] Folie 14: Branch-Namenskonvention festgelegt (Vorschlag `feature/<kürzel>/<beschreibung>`) — sonst „Vorschlag“ stehen lassen
- [ ] Alle Befehle exakt geschrieben (`Apply Toolkit to Project (per Repo)`, `Select AL Target`, …); Befehlsleiste auf Folien 3, 4, 7, 9, 11, 14, 16
- [ ] Keine erfundenen Zahlen, keine internen IDs, keine sensiblen Daten
- [ ] Jede Folie hat Sprechernotizen
