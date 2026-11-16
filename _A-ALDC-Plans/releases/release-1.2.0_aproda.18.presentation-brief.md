# Briefing für Microsoft 365 Copilot in PowerPoint — Präsentation „Release 1.2.0_aproda.18“

> **Für den Menschen, der Copilot bedient:** So gehst du vor:
> 1. Lege diese Datei und [`release-1.2.0_aproda.18.md`](release-1.2.0_aproda.18.md) in OneDrive oder SharePoint ab. Bietet Copilot `.md` nicht zur Auswahl an, speichere beide Dateien in Word als `.docx`.
> 2. Öffne in PowerPoint eine neue Präsentation, wähle die Aproda-Vorlage und starte Copilot → *Präsentation erstellen*.
> 3. Verwende den **Start-Prompt** am Ende dieser Datei und verweise darin auf diese Datei.
> 4. Überarbeite danach einzelne Folien mit den **Nachbearbeitungs-Prompts**.
> 5. Ersetze die Diagramme bei Bedarf durch Screenshots aus VS Code (siehe *Bildmaterial*).

---

## 1. Auftrag an Copilot

Du erstellst eine Präsentation für **AL-Entwickler von Aproda**. Inhalt ist das Release **1.2.0_aproda.18** des
Aproda-ALDC-Toolkits zusammen mit der VS-Code-Extension **0.3.2**.

| Vorgabe | Wert |
|---|---|
| Sprache | Deutsch (Schweiz): „ss“ statt „ß“ |
| Dauer | 15–20 Minuten, **14 Folien** |
| Ziel | Nach dem Vortrag kennen die Entwickler die fünf Neuerungen, upgraden in der richtigen Reihenfolge und wissen, welche Befehle sie ausführen müssen |
| Ton | sachlich, kurz, technisch präzise; keine Werbesprache, keine Superlative |
| Quelle | **ausschliesslich** diese Datei. `release-1.2.0_aproda.18.md` dient nur als Hintergrund. Verwende keine Fakten von ausserhalb dieser Quellen. |

### Regeln für jede Folie

- Maximal **5 Aufzählungspunkte** pro Folie, jeder höchstens **10 Wörter**. Details gehören in die Sprechernotizen.
- Befehle, Settings und Dateinamen stehen **exakt** wie hier, in Monospace-Schrift (z. B. `Select AL Target`, `.github/aldc.yaml`).
- Jede Folie bekommt **Sprechernotizen** (2–4 Sätze) aus dem Abschnitt *Notizen*.
- Diagramme werden mit **nativen PowerPoint-Mitteln** gebaut (SmartArt, Formen, Tabellen) wie in *Visual* beschrieben. Kein Mermaid-Code, keine Code-Blöcke als Bild.
- Auf jeder Folie höchstens **ein** Hauptvisual.
- Farblogik durchgehend: **Grün** = läuft automatisch / ohne Rückfrage, **Gelb** = mit Bestätigung, **Rot** = Stopp / explizite Freigabe.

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
- **Notizen:** Grosses Release mit fünf Neuerungen. Zuerst ein Überblick, dann die Upgrade-Reihenfolge, dann jede Neuerung kurz. Am Schluss steht eine Checkliste zum Mitnehmen.

### Folie 2 — Auf einen Blick

- **Titel:** Fünf Neuerungen auf einen Blick
- **Inhalt:** fünf Kacheln, je mit Icon, Überschrift und einem Satz:
  1. **BCQuality** — ein Clone pro Rechner, Agents finden ihn immer.
  2. **AL MCP** — Copilot baut, publiziert und testet direkt.
  3. **Deploy-Run-Verify** — prüft Abhängigkeiten vor dem Publish.
  4. **Live-Daten für Support** — BC Online lesen, nur lesend.
  5. **Release-Channels** — Pilot-Rechner testen vor dem Release.
- **Visual:** 5 gleich grosse Kacheln in einer Reihe (SmartArt *Horizontale Bildliste* oder 5 abgerundete Rechtecke). Icons: Buch/Schild (BCQuality), Stecker (AL MCP), Kreislauf-Pfeil (DRV), Lupe auf Datenbank (Support), Weiche/Abzweigung (Channels).
- **Notizen:** Jede Kachel bekommt gleich eine eigene Folie. Wichtig vorab: Es gibt eine feste Upgrade-Reihenfolge.

### Folie 3 — Upgrade: Reihenfolge zählt

- **Titel:** Upgrade: erst Extension, dann Toolkit
- **Inhalt (Prozess, 5 Schritte):**
  1. Extension auf 0.3.2 (mindestens 0.3.0)
  2. Toolkit .18: `Check for Updates` → `Apply Toolkit to Project (per Repo)`
  3. Projekt-Layout wird automatisch migriert
  4. `Reload Window`, falls angeboten
  5. AL-Repos: `Select AL Target`
- **Hervorhebung:** Warnhinweis-Kasten (Gelb): „Ohne Extension ≥ 0.3.0 fehlt im Workspace der Ordner `.external`.“
- **Visual:** SmartArt *Einfacher Prozess* (Chevrons, links → rechts). Schritt 1 farblich hervorgehoben.
- **Notizen:** Nach dem Update enthält die Workspace-Datei einen virtuellen Root, den nur die neue Extension bereitstellen kann. Deshalb bietet die Extension ihr eigenes Update immer vor dem Toolkit-Update an. Die Migration läuft beim Apply automatisch.

### Folie 4 — Abschnittsfolie

- **Titel:** BCQuality
- **Untertitel:** Ein Clone pro Rechner, zwei Zugänge
- **Visual:** Abschnittslayout der Vorlage.

### Folie 5 — BCQuality: vorher und jetzt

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

### Folie 6 — BCQuality: wie es gefunden wird

- **Titel:** Ein Resolver, zwei Zugänge
- **Inhalt:**
  - Agents lesen über das Tool `#bcquality`
  - Explorer zeigt den Clone unter `.external` → `bcquality/`
  - Anderer Clone: Setting `aprodaAldc.bcquality.path`
  - Status prüfen: `Show BCQuality Status`
- **Visual:** In der Mitte ein Kreis „Resolver (Extension)“. Rechts ein Zylinder „BCQuality-Clone auf dem Rechner“, Pfeil Resolver → Clone mit der Beschriftung „findet + prüft“. Links zwei Kästen mit Pfeilen zum Resolver: oben „Agents (Dredd, Review, Triage, Conductor)“, Pfeil beschriftet `#bcquality`; unten „Explorer“, Pfeil beschriftet `.external`.
- **Notizen:** Die Extension sucht den Clone in fester Reihenfolge: zuerst das Setting, dann ein offener Workspace-Ordner, dann `$BCQUALITY_HOME`, dann der Developer Root, zuletzt `aldc.yaml`. Jeder Kandidat wird geprüft, bevor er gilt. `Install / Update BCQuality` legt den Clone bei Bedarf nach Rückfrage an.

### Folie 7 — Abschnittsfolie

- **Titel:** AL MCP
- **Untertitel:** Build, Publish und Tests direkt aus dem Chat
- **Visual:** Abschnittslayout der Vorlage.

### Folie 8 — AL MCP: ein Ziel für alles

- **Titel:** Ein AL-Ziel für Chat und Deploy-Run-Verify
- **Inhalt:**
  - `Select AL Target` wählt die `launch.json`-Konfiguration
  - Auswahl liegt in `.github/aldc.local.json` (pro Entwickler)
  - Fkh/UserPassword: einmal `Store Credential for AL Target`
  - Server startet automatisch, Neustart bei Zielwechsel
- **Visual:** Links-nach-rechts-Fluss: Kasten „`launch.json`“ → Kasten „`Select AL Target`“ → Kasten „`aldc.local.json`“. Von dort zwei Pfeile nach rechts zu „al-mcp (Copilot im Chat)“ und „Deploy-Run-Verify“. Unten ein gestrichelter Kasten „Store Credential (nur Fkh)“ mit gestrichelten Pfeilen zu beiden Zielen.
- **Notizen:** Dieselbe Zielauswahl steuert den MCP-Server und den Deploy-Run-Verify Cycle. Die Datei ist git-ignoriert, jeder Entwickler hat sein eigenes Ziel. Das Passwort tippst du nur in ein Terminal, die Extension sieht es nie. Ohne gültiges Ziel funktionieren nur Build und Compile.

### Folie 9 — AL MCP: drei Freigabestufen

- **Titel:** Was Copilot darf und was du bestätigst
- **Inhalt:** Tabelle, Zeilen mit Ampelfarben:

  | Stufe | Was | Freigabe |
  |---|---|---|
  | 🟢 1 | Compile, Build, Diagnostics, Symbole | keine |
  | 🟡 2 | Publish und Tests auf dem gewählten Ziel | Umgebung 1× pro Spec + jeder Aufruf |
  | 🔴 3 | `Recreate` / `forceUpgrade` oder anderes Ziel | explizit pro Aufruf |

- **Visual:** Die Tabelle, Zeilen als Ampel hinterlegt (Grün/Gelb/Rot). Alternativ drei gestapelte Balken.
- **Notizen:** Lesende und lokale Werkzeuge laufen frei. Alles, was ein geteiltes Ziel verändert, braucht eine Bestätigung, und VS Code zeigt jeden Publish- und Test-Aufruf zur Bestätigung an. Destruktive Varianten laufen nie automatisch.

### Folie 10 — Deploy-Run-Verify: erst prüfen, dann publizieren

- **Titel:** Deploy-Run-Verify prüft vor dem Publish
- **Inhalt:**
  - Gleicher Publish-Weg für ASINST und Fkh
  - Fehlende MS-Testbibliothek → automatisch von BC-DVD
  - Andere fehlende App → Stopp mit Angebot
  - Abgelehnter Publish meldet Zustand auf dem Ziel
- **Visual:** Entscheidungsbaum links → rechts: „Build“ → Raute „Abhängigkeiten vollständig?“. Drei Ausgänge:
  - Grün „vollständig“ → „Publish“ → „Tests“ → „Review“
  - Grün „MS-Testbibliothek fehlt“ → „Auto-Install von BC-DVD“ → zurück zu „Publish“
  - Rot „andere App fehlt“ → „Stopp: Angebot zur Bestätigung“
- **Notizen:** Die Prüfung läuft vor jedem Publish. Microsoft-Testbibliotheken installiert der Cycle selbst, alles andere bietet er an und installiert es erst nach deinem Ja. Publiziert wird für ASINST und Fkh gleich, über den Dev Endpoint.

### Folie 11 — Support-Fälle mit Live-Daten

- **Titel:** Support: echte Kundendaten, nur lesend
- **Inhalt:** 5 nummerierte Schritte:
  1. Anmelden im Browser (eigenes Konto)
  2. Bestätigen: Umgebung, Typ, Mandant, Zweck
  3. Lese-App wird installiert
  4. Tabellen abfragen
  5. App und Daten werden entfernt
- **Fusszeile auf der Folie:** Nur BC Online · Sandbox und Produktion · max. 1000 Zeilen pro Tabelle
- **Visual:** SmartArt *Prozess mit Akzenten* oder *Schritt-für-Schritt*, Schritt 2 gelb (Bestätigung), Schritt 5 grün (Aufräumen).
- **Notizen:** `@AL Triage` bietet das an, wenn die Diagnose echte Daten braucht, statt dass jemand im Web-Client nachschauen muss. Ohne dein Ja wird nichts installiert. Die App enthält keinen Schreibcode und wird am Ende samt Daten entfernt. Für OnPrem und Fkh nutzt man AL MCP.

### Folie 12 — Toolkit-Verteilung und Projekt-Layout

- **Titel:** Channels und neues Projekt-Layout
- **Inhalt links (Tabelle):**

  | Channel | Folgt | Für |
  |---|---|---|
  | `release` | neuestes freigegebenes Release | alle (Standard) |
  | `pinned` | feste Version | Sonderfälle |
  | `edge` | Branch `aproda` | Pilot |
  | `branch` | eigener Branch | Pilot |

- **Inhalt rechts (Ordnerbaum als Formen oder Text):**
  - `.github/aldc.yaml` — vorher im Repo-Root, git-ignoriert
  - `.github/aldc.local.json` — neu, git-ignoriert
  - `.external/README.md` — neu, **committen**
  - `*.code-workspace` — Root `.external`, **committen**
- **Visual:** Zweispaltig. Rechts die zu committenden Dateien grün markiert.
- **Notizen:** Standard bleibt `release`. `edge` und `branch` umgehen das Release-Gate und sind nur für Piloten gedacht. Ein Rechner läuft immer auf einem Channel. Nach der Migration committest du Workspace-Datei, `.external/README.md` und `.gitignore`.

### Folie 13 — Kleiner, aber wichtig

- **Titel:** Weitere Verbesserungen
- **Inhalt:**
  - 9 von 11 Agents auf Claude Sonnet 5.5
  - Neue Prüfung: falsch geschriebene Tool-Namen
  - XLIFF-Tool robuster, findet `alc.exe` richtig
  - Extension: TLS-Prüfung wieder aktiv, besseres Logging
- **Visual:** 4 kleine Icon-Zeilen, kein grosses Bild.
- **Notizen:** Diese Punkte merkt man kaum, sie machen den Alltag aber stabiler. Details stehen im Changelog.

### Folie 14 — Checkliste und Fragen

- **Titel:** Deine Checkliste
- **Inhalt (Checkboxen):**
  - ☐ `Check for Extension Updates` → 0.3.2, neu laden
  - ☐ `Check for Updates` → `Apply Toolkit to Project (per Repo)`
  - ☐ Workspace-Datei, `.external/README.md`, `.gitignore` committen
  - ☐ AL-Repos: `Select AL Target` (+ `Store Credential for AL Target` bei Fkh)
  - ☐ `Show BCQuality Status` → Statusleiste zeigt aktiv
- **Unten:** „Fragen?“ · Weiterlesen: `onboarding.aproda.md`, `readme.aproda.md`, `CHANGELOG.aproda.md`
- **Visual:** Checkliste gross und gut lesbar, sonst nichts.
- **Notizen:** Diese Folie bleibt während der Fragerunde stehen. Alle Befehle findet man in VS Code über die Command Palette unter „Aproda ALDC“.

---

## 3. Bildmaterial (optional, vom Menschen ergänzen)

Echte Screenshots wirken stärker als generierte Grafiken. Gut geeignet sind:

| Folie | Screenshot |
|---|---|
| 5 oder 6 | VS-Code-Explorer mit Root `.external` → `bcquality/` und Statusleiste „BCQuality“ |
| 6 | Ausgabe von `Show BCQuality Status` |
| 8 | Auswahl-Liste von `Select AL Target` |
| 9 | VS-Code-Bestätigungsdialog bei `al_publish` |

Screenshots ohne Tenant-IDs, Servernamen oder Kundendaten.

---

## 4. Start-Prompt (in Copilot einfügen)

```text
Erstelle eine Präsentation für AL-Entwickler auf Deutsch (Schweiz, "ss" statt "ß") aus der Datei
/release-1.2.0_aproda.18.presentation-brief. Halte dich exakt an den Folienplan in Abschnitt 2:
14 Folien, Titel, Inhalt, Visual und Sprechernotizen wie beschrieben. Maximal 5 Aufzählungspunkte pro
Folie. Befehle und Dateinamen unverändert übernehmen. Diagramme mit SmartArt, Formen oder Tabellen bauen.
Farblogik: Grün = automatisch, Gelb = mit Bestätigung, Rot = Stopp. Keine Fakten ausserhalb der Datei,
keine internen Kennungen, keine Fotos von Personen.
```

## 5. Nachbearbeitungs-Prompts (Beispiele)

- „Folie 3: Wandle die Aufzählung in eine SmartArt *Einfacher Prozess* mit 5 Schritten um und markiere Schritt 1.“
- „Folie 9: Färbe die Tabellenzeilen grün, gelb und rot entsprechend der Stufe.“
- „Folie 10: Erstelle aus der Beschreibung im Abschnitt *Visual* einen Entscheidungsbaum mit Formen.“
- „Kürze auf allen Folien jeden Aufzählungspunkt auf höchstens 10 Wörter.“
- „Prüfe alle Folien: Stehen Befehle und Dateinamen genau so wie in der Briefing-Datei?“

## 6. Abnahme (Mensch, vor dem Vortrag)

- [ ] 14 Folien, Reihenfolge wie im Folienplan
- [ ] Folie 3 (Upgrade-Reihenfolge) ist klar und korrekt
- [ ] Alle Befehle exakt geschrieben (`Apply Toolkit to Project (per Repo)`, `Select AL Target`, …)
- [ ] Keine erfundenen Zahlen, keine internen IDs, keine sensiblen Daten
- [ ] Jede Folie hat Sprechernotizen
