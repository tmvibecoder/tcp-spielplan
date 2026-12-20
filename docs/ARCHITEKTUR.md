# Architektur — wie diese App funktioniert

> Für Agenten und neue Mitarbeitende, die das Projekt zum ersten Mal sehen.
> Diese Seite erklärt **das Ganze**: was die App ist, woher die Daten kommen,
> wie sie durch den Code fließen und was beim Bauen und Ausliefern passiert.
> Begriffe wie *Konkurrenz*, *Kreuztabelle*, *Meldeliste* oder *LK* stehen im
> **[Glossar](GLOSSAR.md)**. Konkrete Arbeitsaufträge stehen in
> **[AUFGABEN.md](AUFGABEN.md)**.

---

## 1. Was die App ist — in drei Sätzen

`tcp-spielplan` ist die inoffizielle Begleit-App zum Ligabetrieb des Tennisvereins
**TC Pliening**. Sie zeigt den **Spielplan** aller Vereinsmannschaften, die
**Tabellen** ihrer Ligen samt Kreuztabelle, die **Spielberichte** (jedes einzelne
Einzel und Doppel) und daraus abgeleitet eine **Spieler-Statistik**. Die Daten stammen
vom Bayerischen Tennis-Verband (BTV) und werden **vor dem Build** in TypeScript-Dateien
eingefroren — die ausgelieferte Seite ist reines statisches HTML/JS.

Live: <https://tcp-spielplan.de>

**Wichtig für das Verständnis:** Es gibt **kein eigenes Backend**. Kein Server, keine
eigene API, keine Datenbank im klassischen Sinn. Die gesamte Liga-Datenlage liegt als
eingecheckter TypeScript-Code in `src/data/`. Eine Datenänderung ist ein Commit, kein
Datenbank-Update.

Die einzige Ausnahme ist die **Live-Ergebnis-Eingabe** (Abschnitt 8): sie spricht zur
Laufzeit eine Supabase-Instanz an.

---

## 2. Technischer Stack

| Bereich | Wahl | Anmerkung |
|---|---|---|
| Build | **Vite 8** | `npm run build` = `tsc -b && vite build` |
| UI | **React 19** + TypeScript 5.9 | Funktionskomponenten, Hooks, **kein Router** |
| Styling | **Tailwind CSS 4** (`@tailwindcss/vite`) | keine eigene CSS-Datei außer `src/index.css` |
| Live-Daten | `@supabase/supabase-js` | nur für Live-Zwischenstände |
| Werkzeuge | Node-Skripte (`.mjs`) + `puppeteer-core` | Crawler und Generatoren, laufen **nie** im Browser |
| Hosting | nginx auf einem Hetzner-Server | statisches `dist/`, kein Node-Prozess |
| Zugang | Anmeldeseite + Cookie-Prüfung in nginx | seit 09.10.2026, kein Backend dafür — Abschnitt 11.1 |
| CI/CD | GitHub Actions | Push auf `main` → SSH → Build auf dem Server |

**Es gibt keine automatisierten Tests** (kein Vitest, kein Jest, keine `*.test.ts`).
Die Qualitätssicherung läuft über vier andere Wege — siehe Abschnitt 9.

---

## 3. Der Datenfluss — das zentrale Bild

```
   ┌──────────────────────────────────────────────────────────────┐
   │  BTV / nuLiga  (die offizielle Quelle, extern)               │
   │  • PDF-Reports:  btv.liga.nu/…/nuDokument?dokument=…         │
   │  • btv.de-Widget (ZK-Java-App) mit den Spielberichten        │
   └───────────────────────────┬──────────────────────────────────┘
                               │  Crawl (Puppeteer) bzw. curl
                               ▼
   ┌──────────────────────────────────────────────────────────────┐
   │  scripts/*.mjs   —   Crawler + Generatoren                   │
   │  scripts/seasons.mjs = Registry: welche Saison, welche       │
   │                        Gruppen, welches Layout               │
   │  Zwischenlager: scripts/.spielberichte-cache-<saison>.json   │
   │                 scripts/.meldelisten-cache-<saison>.json     │
   └──────────┬───────────────────────────────┬───────────────────┘
              │ schreibt TypeScript           │ schreibt JSON (generate-data.mjs)
              ▼                               ▼
   ┌──────────────────────────────┐  ┌────────────────────────────────────┐
   │ src/data/*.ts                │  │ public/data/  (eingecheckt)        │
   │ Spielplan + Tabellen je      │  │ groups/<saison>/<liga>.json        │
   │ Saison, data-stand.ts,       │  │   Spielberichte + Meldelisten      │
   │ data-version.ts              │  │ clubs/<verein>.json  Einsätze      │
   │ season-data.ts = Registry    │  │ search.json          Suchindex     │
   └──────────────┬───────────────┘  └──────────────┬─────────────────────┘
                  │ import (Build-Zeit)             │ fetch zur Laufzeit
                  ▼                                 │ (src/data/store.ts, bei Bedarf)
   ┌──────────────────────────────────────────────────────────────┐
   │  React-Komponenten  →  vite build  →  dist/ (inkl. data/)    │
   └───────────────────────────┬──────────────────────────────────┘
                               │  GitHub Action bei Push auf main
                               ▼
                    nginx  →  https://tcp-spielplan.de
                      │
                      ▼
                    Browser
```

Dazu **quer** dazu (nur ein kleiner Teil der App):

```
   Browser  ⇄  Supabase (match_scores / individual_matches)
            Live-Zwischenstände während einer laufenden Begegnung
```

**Die wichtigste Konsequenz:** Wer Liga-Daten ändern will, ändert **nicht die App**,
sondern lässt ein Skript laufen, das `src/data/…` bzw. `public/data/…` neu schreibt — und
committet das Ergebnis. Wer die Darstellung ändern will, fasst `src/components/…` an und rührt
die Daten nicht an.

**Warum zwei Ablagen (seit 08.10.2026):** Spielplan und Tabellen sind klein und gehören ins
Bundle. Spielberichte und Meldelisten sind groß (nach dem Voll-Crawl aller Gegnervereine über
alle Altersklassen mehrere tausend Berichte) und werden deshalb als JSON je Gruppe, je Verein und
als Suchindex ausgeliefert und erst beim Antippen geladen. Format: `src/data/data-format.ts`,
kompakte Schreibweise (Tupel + Stringtabelle): `src/data/data-codec.ts`; beide Module nutzen
Generator (Node, Typ-Stripping) **und** App — Pfade und Slugs entstehen nur an einer Stelle.

---

## 4. Verzeichnisbaum mit Zuständigkeiten

```
tcp-spielplan/
├── AGENTS.md                 ← Einstieg für Agenten: Regeln + Leseliste (ZUERST LESEN)
├── CLAUDE.md                 ← enthält nur „@AGENTS.md" (Import für Claude Code)
├── README.md                 ← Nachschlagewerk: Features, Datenpflege, Deployment
├── docs/
│   ├── ARCHITEKTUR.md        ← diese Datei
│   ├── GLOSSAR.md            ← Tennis- und BTV-Begriffe
│   ├── AUFGABEN.md           ← Rezepte für die typischen Arbeitsaufträge
│   ├── SKILL-VORLAGE-ergebnisse-nachziehen.md   ← Prompt-Vorlage für den Ergebnis-Abgleich
│   ├── SKILL-tcp-ergebnisse.md                  ← Skill „Ergebnisse nachziehen" (kurze Fassung)
│   └── server/               ← Skripte für den Hetzner-Server (führt Thomas als root aus)
│       ├── nginx-login-entfernen.sh ← Anmeldung wieder entfernt (10.10.2026, Abschnitt 11.1)
│       ├── nginx-gzip.sh     ← Komprimierung für JS/JSON
│       └── nginx-anon-ip.sh  ← gekürzte IP-Adressen in den Zugriffslogs
│
├── public/data/              ← AUTO-GENERIERT (generate-data.mjs), eingecheckt, zur Laufzeit geladen
│   ├── groups/<saison>/<liga>.json   Spielberichte + Meldelisten einer Gruppe
│   ├── clubs/<verein>.json           alle Personen eines Vereins mit allen Einsätzen
│   └── search.json                   Suchindex
│
├── src/
│   ├── main.tsx              ← Einstiegspunkt (React-Root)
│   ├── App.tsx               ← Zustandshalter: Saison, Reiter, Filter, Persistenz
│   ├── types.ts              ← ALLE Typen des Projekts an einer Stelle
│   ├── index.css             ← Tailwind-Import + wenige globale Regeln
│   │
│   ├── data/                 ← die eingecheckten Liga-Daten (Abschnitt 6)
│   ├── components/           ← die Oberfläche (Abschnitt 7)
│   ├── hooks/                ← useLiveScores (Supabase), useFavorites (localStorage)
│   ├── lib/supabase.ts       ← Supabase-Client, erst bei Zugriff und nur mit VITE_LIVE_SCORES=on
│   └── utils/                ← date-helpers, ics-export, pdf-export,
│                               score-helpers, spielbericht (Parser fürs Anzeigen)
│
├── scripts/                  ← Node-Werkzeuge (Abschnitt 10)
├── .github/workflows/deploy.yml
├── .github/workflows/server-skript.yml   ← Server-Skripte aus docs/server/ per Knopf ausführen (Abschnitt 11.2)
├── supabase-setup.sql        ← Schema der beiden Live-Score-Tabellen
└── public/, index.html, vite.config.ts, eslint.config.js, tsconfig*.json
```

---

## 5. Das Datenmodell (`src/types.ts`)

Alle Typen stehen in **einer** Datei. Wer die kennt, kennt das Projekt.

### Spielplan

| Typ | Bedeutung |
|---|---|
| `Team` | **Eine Mannschaft des TC Pliening** (im Projekt „Konkurrenz" genannt), z. B. „Herren 40". Felder: `id`, `label`, `shortLabel`, `league`, `color`, `emoji`. **Die `id` ist der Schlüssel, der überall wiederkehrt** — Filter, `team-format.ts`, `localStorage`. |
| `Match` | Eine **Begegnung** im Spielplan: `teamId`, `date` (`YYYY-MM-DD`), `time`, `day`, `home`, `away`, `isHome`. Enthält **kein** Ergebnis. |
| `WinterMatch extends Match` | Wie `Match`, aber **mit** Ergebnis: `mp` (z. B. `"2:4"`), `sets`, `games`, `venue`, `status: "played" \| "open"`. Nur im Winter-Layout. |
| `Club` | Adresse eines Vereins für den Google-Maps-Link, aus `src/data/clubs.ts`. |

### Tabellen

| Typ | Bedeutung |
|---|---|
| `LeagueStandings` | Die Tabelle **einer Liga**: `leagueName`, `teamLabel`, `teamColor`, `ownRank`, `entries[]`. |
| `StandingsEntry` | Eine **Tabellenzeile**: `rank`, `club`, `isOwnClub`, `points` (z. B. `"8:2"`), `matchPoints`, `sets` und `crossResults[]`. |

`crossResults` **ist** die Kreuztabelle: `crossResults[i]` ist das Ergebnis dieser
Mannschaft gegen die Mannschaft mit `rank === i + 1`. `"***"` markiert die Diagonale
(gegen sich selbst), `"0:0"` heißt „noch nicht gespielt". Die Array-Länge entspricht
immer der Anzahl Mannschaften der Liga.

### Spielberichte und Spieler

| Typ | Bedeutung |
|---|---|
| `IndividualMatch` | **Ein einzelnes Einzel oder Doppel**: `position` (Einzel 1–6, Doppel 7–9; in 4er-Ligen Einzel 1–4, Doppel 7–8), `match_type`, `home_player`, `away_player`, drei Satz-Paare, `winner`. |
| `MatchScore` | Der Container darum: eine Begegnung mit `home_wins`/`away_wins` und `individual_matches[]`. **Derselbe Typ dient zwei Zwecken** — er ist das Supabase-Schema *und* die Struktur der gecrawlten Spielberichte. |
| `Meldeliste` / `MeldelistenEintrag` | Die **gemeldeten Spieler** einer Mannschaft mit `season`, `rang` (Meldeposition), `name`, `lk`, `jahrgang`, optional `nation`. Herren und Damen werden getrennt nummeriert. |
| `Spielbericht` (in `src/utils/spielbericht.ts`) | Eine gecrawlte Begegnung: `season`, `league`, `teamLabel`, beide Vereine, Datum, Endstand, `matches[]`. |

Spieler stehen in Berichten als String: `"Nachname, Vorname (Meldeposition, LKxx,x)"`,
geparst von `src/utils/spielbericht.ts`. Das LK-Format hat ein **Komma**: `"LK14,3"`.

### Saison

| Typ | Bedeutung |
|---|---|
| `SeasonId` | Union-Typ: `"winter-2627" \| "sommer-26" \| "winter-2526" \| "sommer-25" \| "winter-2425"`. Die letzten beiden sind **Historien-Saisons** (nur Spielberichte/Meldelisten, `historyOnly`). **Muss bei jeder neuen Saison erweitert werden.** |
| `Season` | Anzeige-Metadaten: `label`, `shortLabel`, `icon`, optional `provisionalTimesUntil` (bis dahin gelten die BTV-Anspielzeiten als vorläufig, danach verschwindet der Hinweis von selbst). |
| `TeamFormat` | `"6er"` (6 Einzel + 3 Doppel) oder `"4er"` (4 Einzel + 2 Doppel) — steuert, wie viele Positionen eine Begegnung hat. |
| `SubTab` | `"spielplan" \| "tabelle"` — die zwei Reiter der App. |

---

## 6. Die zwei Registries — das Herzstück

Das Projekt hat **zwei parallele Saison-Registries**. Sie kennen einander nicht, und
wer eine ändert, muss fast immer auch die andere anfassen.

### 6.1 `src/data/season-data.ts` — die Registry der **App**

Beantwortet: *Welche Daten zeigt die Oberfläche für Saison X?*

```ts
export const SEASON_DATA: Record<SeasonId, SeasonData> = {
  "winter-2627": { season, teams, categories, matches, standings,
                   standingsStand, months, monthColors, supportsPdf: false },
  "sommer-26":   { … supportsPdf: true },
  "winter-2526": { … },
};
```

`App.tsx` und `CalendarDownloads.tsx` lesen **ausschließlich** hierüber. Früher stand
im Code `isSummer ? … : …`; das war mit zwei Winter-Saisons nicht mehr eindeutig und
wurde durch diese Registry ersetzt. **Konsequenz:** Eine neue Saison anzulegen
erfordert *keine* Änderung an Komponenten.

### 6.2 `scripts/seasons.mjs` — die Registry der **Werkzeuge**

Beantwortet: *Woher holt ein Skript die Daten für Saison X — und welche Saison ist
überhaupt gerade dran?*

Je Saison stehen dort `layout`, `prefix` (Präfix der Konstanten in der Datendatei,
z. B. `WINTER_2627`), `dataFile`, `matchesFile`, `reports`, `rosters`, `teamSize`,
`keepLeagues` und die Liste der `groups` mit ihren `groupid`s.

**Die Saison gibt niemand an.** `detectSeason()` liest per Regex alle `date:`-Einträge
aus der Datendatei, bestimmt daraus das Zeitfenster jeder Saison und wählt:

1. die Saison, in deren Zeitraum **heute** liegt (bei Überlappung die, die früher endet),
2. sonst die, die in **≤ 60 Tagen** beginnt,
3. sonst die zuletzt beendete (Nachlese).

Im Übergang zwischen zwei Runden wird die zweite Kandidatin als Hinweis mitgemeldet.
Jedes Skript druckt beim Start, worauf es wirkt; `--season <id>` überschreibt die
Erkennung, `--season list` zeigt alle bekannten Saisons.

Nützliche Exporte für eigene Skripte: `SEASONS`, `seasonById(id)`, `seasonWindow(s)`,
`detectSeason()`, `resolveSeason(argv)`, `describe(res)`, `cacheFile(season)`, `ROOT`.

### 6.3 `layout` — der wichtigste Unterschied zwischen Sommer und Winter

| | `layout: "summer"` | `layout: "winter"` |
|---|---|---|
| Wo steht das Ergebnis? | **Nur** in der Kreuztabelle (`crossResults`) | **Zusätzlich** an jeder Begegnung (`mp`/`sets`/`games`/`status`) |
| Spielplan-Datei | eigene Datei (`src/data/matches.ts`), kennt nur Termine | dieselbe Datendatei wie die Tabellen |
| Ergebnis im Spielplan | wird von `src/data/results.ts` aus der Kreuztabelle **abgeleitet** | steht direkt am `WinterMatch` |
| `gen:standings` schreibt | Tabellen | Tabellen **und** Begegnungen |

`npm run check` vergleicht bei Winter-Saisons genau diese beiden Quellen gegeneinander.

---

## 7. Die Oberfläche

Die App hat **keinen Router**. Es gibt genau zwei Reiter (`SubTab`) und zwei
Rechtsseiten (Impressum/Datenschutz), die über einen `page`-State getauscht werden.

```
App.tsx  ── hält: season, subTab, activeTeams (Set je Saison), homeOnly,
   │              page, calendarOpen  +  useLiveScores(), useFavorites()
   │
   ├─ Header ────────────── Reiter-Umschaltung, ⋯-Menü (PDF/Kalender)
   │     ├─ SeasonTabs.tsx  (exportiert als „SeasonDropdown") — Saison-Auswahl
   │     └─ TeamFilterDropdown → TeamFilter  — Konkurrenz-Filter, „Auswahl speichern"
   │
   ├─ Reiter „Spielplan"
   │     ├─ TimelineView ── Monatsblöcke, „Heute"-Linie, „Nächstes"-Marke
   │     │     ├─ MatchRow ──── eine Begegnung  (+ ScoreBadge)
   │     │     └─ MatchDetail ─ aufgeklappte Begegnung: Ort, Maps-Link, Bericht
   │     │           └─ LiveScorePanel → ScoreEntry   (Supabase, Abschnitt 8)
   │     └─ CalendarDownloads ─ Overlay mit einer ICS-Datei je Mannschaft
   │
   └─ Reiter „Tabelle"   (React.lazy → eigener Chunk!)
         └─ StandingsView ── Tabelle + Kreuztabelle je Liga
               ├─ SpielberichtDrawer → MatchCard   (Einzel/Doppel einer Begegnung)
               └─ TeamStatsDetail ── Mannschaftsseite: Kader · Einsätze · Doppel
                     ├─ LkProfile ───── LK-Verteilung als Punkt-/Säulengrafik
                     ├─ RosterTable ─── kompakte Kaderliste (auch im Gegnerbriefing)
                     └─ EinsatzMatrix ─ Spieler × Spieltage
```

**Zustand und Persistenz** (alles in `App.tsx`):

- `activeTeams` ist ein `Record<SeasonId, Set<string>>` — **jede Saison hat ihre eigene
  Filterauswahl**, weil die Konkurrenz-Ids je Saison andere sind (`herren40` vs.
  `w27-herren40`).
- Gespeichert wird **nur auf Knopfdruck** („Auswahl speichern"), nicht automatisch:
  `localStorage["tcp-filter-prefs"]` = `{ teams: { <seasonId>: string[] }, homeOnly: boolean }`.
  Die alte Fassung `{ summer: [...], winter: [...] }` wird beim Laden noch migriert.
- Favoriten liegen separat unter `localStorage["tcp-favorites"]` (`useFavorites`); die
  Suchhistorie unter `localStorage["tcp-search-recent"]` (`SearchOverlay`, höchstens 10 Einträge).

**Drei Fallen in der Oberfläche:**

1. **`StandingsView` wird lazy geladen.** Tabellen-, Spielbericht- und
   Meldelisten-Texte landen deshalb **nicht** im Startbundle, sondern in
   `StandingsView-*.js`. Ein `grep` im Startbundle nach „BTV-Stand" schlägt korrekt fehl.
2. **`TeamFilter` und `TeamFilterDropdown` haben einen stillen Fallback** auf die
   Sommer-Konstanten (`CATEGORIES`/`TEAMS`), wenn die Props fehlen. Wer sie ohne
   `teams`/`categories` einbindet, sieht wortlos die falsche Saison.
3. **Der PDF-Export ist Sommer-only.** `handlePdf` in `App.tsx` greift fest auf
   `MATCHES` und `activeTeams["sommer-26"]` zu; `pdf-export.ts` kennt nur die
   Sommer-Monatsfarben. Genau dafür gibt es `supportsPdf` in der Registry.

---

## 8. Live-Ergebnisse (Supabase) — der einzige dynamische Teil

Während eine Begegnung läuft, kann jeder Besucher im aufgeklappten Spiel
Zwischenstände eintragen. Das ist der **einzige** Teil der App mit Laufzeit-Daten.

- **Schema:** `supabase-setup.sql` — zwei Tabellen: `match_scores` (eine Begegnung,
  eindeutig über `team_id + match_date + match_time`) und `individual_matches` (ein
  Einzel oder Doppel je Position).
- **Zugriff:** `src/hooks/useLiveScores.ts` lädt beim Start beide Tabellen und
  abonniert Realtime-Updates; `saveScores` schreibt zurück.
- **Kein Login.** Die RLS-Policies erlauben der Rolle `anon` ausdrücklich Lesen,
  Einfügen und Ändern. Das ist bewusst so (Vereins-App ohne Benutzerkonten), man sollte
  es aber wissen, bevor man dort etwas erweitert.
- **UI:** `LiveScorePanel` (Anzeige und Bearbeiten-Umschaltung) → `ScoreEntry`
  (Eingabemaske); die Rechenlogik steht in `src/utils/score-helpers.ts`.
- Diese Live-Stände sind **unabhängig** von den offiziellen BTV-Ergebnissen. Sobald der
  offizielle Spielbericht vorliegt, wird er über die Skripte nachgezogen — er ist die
  maßgebliche Quelle.

**Seit 09.10.2026 standardmäßig aus** (Datenschutz-Prüfung): `src/lib/supabase.ts` erzeugt
den Client erst bei `getSupabase()`, und `useLiveScores` ruft das nur mit
`VITE_LIVE_SCORES=on`. Ohne die Variable gibt es weder Abfrage noch Realtime-Verbindung
noch Eingabe-Panel — und die frühere Build-Falle „leere Seite ohne Supabase-Env" ist damit
Geschichte: Ein Build ohne `.env` läuft durch und rendert normal.

Vite backt Env-Variablen **zur Build-Zeit** ein — nach einer Änderung muss neu gebaut
werden.

---

## 9. Prüfen statt testen

Es gibt keine Unit-Tests. Stattdessen vier Prüfebenen, die zusammen die Rolle der
Testsuite übernehmen:

| Ebene | Befehl | Prüft |
|---|---|---|
| Typen + Build | `npm run build` (`tsc -b && vite build`) | Kompiliert alles? Sind die Datendateien typkonform? |
| Lint | `npm run lint` | ESLint inklusive React-Hooks-Regeln |
| **Daten-Konsistenz** | `npm run check` (`-- --all` für alle Saisons) | Kreuztabelle ↔ Spielberichte ↔ Meldelisten, Format-Grenzen (6 Matches → höchstens 6:0 und 18 Sätze), im Winter zusätzlich Begegnung ↔ Kreuztabelle |
| **Echter Browser** | headless Chrome gegen `npm run preview` oder gegen die Live-URL | Rendert die Seite? Sind Reiter, Drilldown-Inhalte und Leerzustände da? |

Ergänzend: `node scripts/verify-parser.mjs` (Parser-Ausgabe gegen bekannte Daten
diffen) und `node scripts/check-names.mjs` (Spieler ohne Meldelisten-Eintrag zählen).

**Der Browser-Check ist Pflicht bei UI-Änderungen.** `tsc` sieht nicht, dass eine
Komponente zur Laufzeit nichts rendert. Die App ist **mobil-erst** — deshalb mit
Geräte-Emulation prüfen (Viewport **420×912**, `isMobile: true, hasTouch: true`, und
`.tap()` statt `.click()`), und zusätzlich auf horizontalen Overflow achten
(`document.documentElement.scrollWidth > clientWidth` muss `false` sein).

---

## 10. Die Werkzeuge in `scripts/`

Alle sind Node-ESM-Skripte, laufen über `node scripts/<name>.mjs` bzw. die
`npm run`-Aliase und bestimmen ihre Saison selbst.

| Skript | Aufgabe |
|---|---|
| `seasons.mjs` | Registry + Saison-Erkennung. Direkt aufgerufen (`npm run season`) zeigt es alle Saisons und die aktive. |
| `new-season.mjs` | Legt eine komplette neue Saison an: Mannschaften und `groupid`s aus dem Vereins-Widget, Spielplan-Reports, Spielorte → fertige `src/data/<id>.ts`. |
| `crawl-spielberichte.mjs` | Puppeteer-Crawl aller Spielberichte einer Gruppe → Cache-JSON. Langsam (~45 min für alles). |
| `parse-spielbericht.mjs` | Reines Text-Parsing des Bericht-Modals. **Keine Netzzugriffe** — dadurch kann man am Parser arbeiten, ohne neu zu crawlen. |
| `generate-data.mjs` | **Der** Generator (seit 08.10.2026): alle Caches + Bestand → `public/data/` (Gruppen, Vereine, Suchindex) + `src/data/data-version.ts`. Schreibt nur geänderte Dateien. |
| `generate-spielberichte.mjs`, `generate-meldelisten.mjs` | Nur noch Aufrufer von `generate-data.mjs` (Namen bleiben für npm-Aliase, Wecker und Doku). |
| `schutz.mjs` + `sperrliste.json` | Datenschutz im Generator (09.10.2026): Minderjährige, Jugend-Gruppen und Widersprüche nur als Initialen ohne Suche/Historie; Jahrgang nur in TCP-Listen; keine Nationalität. |
| `generate-standings.mjs` | Cache → Tabellen (und im Winter-Layout die Begegnungen). `--write` schreibt, ohne Flag gibt es nur den Diff. |
| `crawl-meldelisten.mjs` | Puppeteer-Crawl der Meldelisten → Cache-JSON, ruft am Ende den Generator (außer `--no-gen`). |
| `data-files.mjs` | Lesehilfe für die JSON-Daten (Gruppen, Vereine, Suchindex) — für alle Prüfskripte. |
| `check-data.mjs` | Der Konsistenz-Check (siehe oben). |
| `check-luecken.mjs` | Gemeldete der Gegner ohne jeden Einsatz in den Vorsaisons — Häufung unter den Top 6 = fehlende Gruppe (andere Altersklasse). |
| `discover-groups.mjs` | groupids **beliebiger** Saisons (auch vergangener) aus dem btv.de-Gruppen-Such-Widget — Grundlage für die Historien-Saisons. `--clubs` sucht Gruppen der Gegner, `--klassen alle` alle Erwachsenenklassen. |
| `vollcrawl-gegner.mjs` | Voll-Crawl zum Saisonwechsel: Gegner der laufenden Runde in allen Vorsaisons über alle Erwachsenenklassen suchen (`--discover`), eintragen (`--merge`), parallel crawlen (`--crawl`), erzeugen und prüfen (`--gen`), alles (`--all`). |
| `briefing-run.mjs` | Der Wecker: Fälligkeit 7/4/0 Tage vor und 1/3 Tage nach einer TCP-Begegnung, seit 20.12.2026 feste Ergebnis-Läufe über alle Gruppen (So/Mo 12+22, Di 06 Uhr), Crawl der betroffenen Gruppen, Generatoren, Check, Datenstand (Abschnitt 13.4). |
| `check-names.mjs` | Spieler aus Berichten ohne Meldelisten-Eintrag (das sind Ersatzspieler, kein Fehler). |
| `verify-parser.mjs` | Parser-Ausgabe gegen bekannte Daten diffen. |

**Zwei Sicherungen, die man kennen muss:**

- Crawl-Caches liegen **je Saison** (`scripts/.spielberichte-cache-<id>.json`,
  `scripts/.meldelisten-cache-<id>.json`) und sind gitignored. `generate-data.mjs` führt alle
  Caches zusammen und übernimmt Gruppen **ohne Cache aus dem Bestand** (den vorhandenen
  JSON-Dateien unter `public/data/groups`). Ein Teil-Crawl — auch auf dem GitHub-Runner ohne
  Caches — verliert dadurch nichts. Die Crawler mischen vor jedem Schreiben den Cache von der
  Platte ein und ersetzen ihn atomar — parallele Läufe derselben Saison sind seit 08.10.2026
  erlaubt (vorher überschrieb der zweite den ersten).
  **Kehrseite:** Der Meldelisten-Crawler überspringt jede Mannschaft, die im Cache steht — auch
  eine mit **leerer** Liste — und kennt kein `--force`. Wer lokal frisch holen will, löscht vorher
  den Saison-Cache (gefahrlos, der Generator übernimmt die übrigen Gruppen aus dem Bestand). Der
  Wecker auf dem GitHub-Runner hat keinen Cache und holt deshalb immer frisch.
- Für die Crawler wird **Google Chrome** gebraucht (`puppeteer-core`, Pfad über
  `CHROME_PATH`). Bei wenig Arbeitsspeicher gruppenweise crawlen und Chrome bremsen:
  `CHROME_ARGS="--disable-dev-shm-usage --js-flags=--max-old-space-size=384 --renderer-process-limit=1 --blink-settings=imagesEnabled=false"`.

---

## 11. Build und Auslieferung

```
Branch → Pull Request → gh pr merge --squash
                            │
                            ▼  Push auf main löst die Action aus
        .github/workflows/deploy.yml
                            │  SSH auf den Server
                            ▼
   cd /var/www/tcp-spielplan.de
   git fetch origin main && git reset --hard origin/main
   npm ci && npm run build && test -d dist/assets
                            │
                            ▼
              nginx serviert dist/ → tcp-spielplan.de
```

- **Nie direkt auf `main` pushen.** Immer Branch → PR → Squash-Merge.
- Reine Doku-Commits mit `[skip ci]` in der Commit-Message — dann läuft korrekt **kein**
  Deploy, und der Bundle-Hash bleibt unverändert.
- **„Grüner Workflow" ist kein Beweis.** Genau dieser Fehler ist im Juni 2026 passiert:
  `npm install` veränderte die `package-lock.json`, `git pull` scheiterte still, der
  alte Code wurde neu gebaut — und weil nur der Exit-Code des letzten Befehls zählte,
  meldete die Action trotzdem Erfolg. Der Workflow ist seitdem repariert
  (`set -euo pipefail`, `git reset --hard`, `npm ci`, `test -d dist/assets`), die
  **Nachkontrolle bleibt trotzdem Pflicht**:

```bash
curl -s https://tcp-spielplan.de/ | grep -oE 'assets/index-[^"]+\.js'
curl -s https://tcp-spielplan.de/assets/index-XXXX.js | grep -c '<neuer-datenschnipsel>'
```

Spielberichte und Meldelisten liegen **nicht im Bundle**, sondern unter `/data/…` — dort direkt
prüfen (Pfad = Saison + Liga-Slug, `?v=` wie in `src/data/data-version.ts`):

```bash
curl -s 'https://tcp-spielplan.de/data/groups/winter-2627/suedliga-2-gr-129.json' | grep -c 'Hasanbegovic'
curl -sI -H 'Accept-Encoding: gzip' https://tcp-spielplan.de/data/search.json | grep -i content-encoding   # muss gzip sein
```

### 11.1 Zugang: offen, ohne Anmeldung

Die Seite ist **ohne Passwort** erreichbar. Vom 09.10. bis 10.10.2026 war sie geschlossen: erst
per HTTP Basic Auth, dann mit eigener Anmeldeseite (`public/login.html`), die im Browser
SHA-256(`benutzer:passwort`) rechnete und als Cookie `tcp_auth` setzte; nginx verglich das Cookie
mit einer `map` in `/etc/nginx/conf.d/tcp-spielplan-auth.conf` und schickte sonst per 302 zur
Anmeldeseite. Am 10.10.2026 hat Thomas die Anmeldung wieder entfernen lassen.

- **Entfernt wird sie auf dem Server** mit `docs/server/nginx-login-entfernen.sh` (Thomas führt es
  aus, Abschnitt 11.2; gelaufen am 10.10.2026, Lauf 1 des Workflows): Das Tor in
  `/etc/nginx/sites-enabled/tcp-spielplan.de` wird wieder zur schlichten `location /`, die
  Hash-Datei und eine etwaige `.htpasswd-tcp` werden gelöscht; Sicherung in `/etc/nginx/backups/`.
- Die Einrichtungs-Skripte (`nginx-login.sh`, `nginx-passwort.sh`) und die Anmeldeseite
  `public/login.html` stehen nur noch in der Git-Historie (bis Commit `3e670b0` bzw. `6121bb6`),
  falls die Seite je wieder geschlossen werden soll — dann auch die Datenschutzerklärung
  (`src/components/LegalPages.tsx`) im selben Zug anpassen.

### 11.2 Server-Skripte ausführen: `server-skript.yml`

Die Skripte in `docs/server/` ändern die nginx-Konfiguration auf dem Hetzner-Server. Seit dem
10.10.2026 gibt es dafür den Workflow `.github/workflows/server-skript.yml`: Er meldet sich mit
denselben Secrets wie der Deploy an (`SERVER_IP`, `SERVER_USER`, `SSH_PRIVATE_KEY`) und reicht
das Skript per `bash -s` hinein — derselbe Weg wie `ssh hetzner 'bash -s' < docs/server/<skript>.sh`
vom Mac, nur per Knopf im Actions-Reiter („Server-Skript ausführen" → „Run workflow", Skript aus
der Auswahlliste). Die Ausgabe des Skripts steht im Protokoll des Laufs.

- **Wer startet:** Thomas (Eingriff in ein fremdes System, AGENTS.md). Die Agenten-Umgebung
  blockiert das Auslösen durch Agenten — per Knopf (die GitHub-App der Agenten darf keinen
  `workflow_dispatch`), per Auftragsdatei und per `ssh` gleichermaßen (Befund 10.10.2026).
  Deshalb: Agent nennt das Skript, Thomas drückt den Knopf, Agent prüft danach live.
- **Bewusst eng:** nur Skripte, die auf `main` liegen **und** in der Auswahlliste stehen; keine
  Argumente — Passwörter gehören nie in Workflow-Eingaben (sie stünden im Protokoll). Ein neues
  Skript kommt per PR nach `docs/server/` **und** in `options` (und `ERLAUBT`).
- Der zweite Auslöser im Workflow (Push auf `main`, der `docs/server/auftrag.txt` ändert) ist
  angelegt, aber ohne Auftragsdatei im Repo wirkungslos; er bleibt als Option für später.
- **Nachkontrolle:** Protokoll lesen (die Skripte melden Erfolg oder „Sicherung zurückgespielt"),
  dann live prüfen (`curl -sI https://tcp-spielplan.de/ | head -1`).

---

## 12. Woran man sich beim Ändern hält

1. **Daten kommen aus offiziellen BTV-Quellen und werden verbatim übernommen** — auch
   wenn eine Rangfolge falsch aussieht (bei ungleicher Spielzahl sortiert der BTV nach
   Punkt-*Quotient*, nicht nach Summe). Nichts schätzen, nichts hochrechnen, nichts
   „korrigieren".
2. **Generierte Dateien nie von Hand editieren**: `public/data/**`, `src/data/data-version.ts`
   und `src/data/data-stand.ts`. Änderungen laufen über die Skripte.
3. **Neue Saison = Daten + fünf Registrierungen**, aber keine Komponenten-Änderung
   (Rezept in [AUFGABEN.md](AUFGABEN.md)).
4. **Nach Datenänderungen `npm run check`**, nach UI-Änderungen der Browser-Check.
5. **Deutsche Sprache** in Code-Kommentaren, Doku und Oberflächentexten; Bezeichner und
   Fachbegriffe bleiben, wie sie sind.

---

## 13. Suche, Spielerhistorie, Gegnerbriefing und der Wecker

> Gebaut am 09./10.09.2026 nach Freigabe. Die fachliche Beschreibung steht im README
> („Suche, Spielerhistorie und Gegnerbriefing"), hier der Aufbau.

### 13.1 Datenmodell: Saison an jedem Bericht und jeder Meldeliste

`Spielbericht` (in `src/utils/spielbericht.ts`) und `Meldeliste` tragen `season: SeasonId`;
`Spielbericht` außerdem `teamLabel` (Konkurrenz des TC Pliening in dieser Gruppe). `SeasonId`
umfasst auch die **Historien-Saisons** `sommer-25` und `winter-2425`, die keinen Eintrag in
`SEASON_DATA` haben (deshalb ist die Registry jetzt `Partial<Record<SeasonId, SeasonData>>`) und
in `src/data/seasons.ts` unter `HISTORY_SEASONS` stehen; `ALL_SEASONS` = Dropdown-Saisons +
Historie, neueste zuerst. Gruppennummern wiederholen sich über die Jahre — deshalb ist jede
Gruppendatei unter ihrer Saison abgelegt (`data/groups/<saison>/<liga-slug>.json`).

**Seit 08.10.2026 lädt die App die Daten nach** (`src/data/store.ts`): `useGroup(season, league)`
liefert `GroupData` (Berichte + Meldelisten einer Gruppe), `useClub(club)` die `ClubData` eines
Vereins (alle Personen mit allen Einsätzen), `useSearchIndex()` den Suchindex. Jede Datei wird
höchstens einmal geholt; bis dahin rendern die Komponenten einen kurzen Ladehinweis.
`getSpielbericht(group, a, b)`, `getMeldeliste(group, club)`, `getTeamStats(group, club)` und
`getTeamSeason(group, club)` sind reine Funktionen auf der geladenen Gruppe; `recentBalance(clubData,
club, name)` und `getPlayer(clubData, key)` auf dem geladenen Verein; `search(index, query)` auf dem
Index. `TeamStatsDetail` und `RosterTable` bekommen die geladenen Vereinsdaten als `clubData`
hereingereicht (seit 24.11.2026 statt einer Funktion `balanceOf`) und rechnen daraus über
`playerProfile` Bilanz, Formverlauf und weitere Mannschaften — sie wissen nichts vom Laden.
`useGroups(season, leagues)` lädt mehrere Gruppen auf einmal (Vereinskader).

**`src/data/history-index.ts`** ist der saisonübergreifende Index — dieselbe Logik wie früher in
`player-history.ts`, aber ohne Datenimporte, weil ihn jetzt der **Generator** einmal rechnet und
je Verein in `data/clubs/` ablegt (die App baut nichts mehr beim ersten Zugriff):

- Spieler (`ClubPlayer`, Schlüssel `Verein::Name`): Saisons, Mannschaften, alle Einsätze
  (`AppearanceData` mit Position, Gegnern + LK, Partner, Sätzen aus eigener Sicht, `vsTcp` und
  `ref` auf Begegnung und Match — den vollständigen Spielbericht lädt die Historie erst beim
  Antippen über die Gruppendatei). Meldelisten-Spieler ohne Einsatz sind ebenfalls drin (Suche);
  die LK ist die der neuesten Meldeliste, sonst des neuesten Einsatzes.
- Mannschaften (`TeamHit`: Saison, Liga, Konkurrenz, Verein) — alle erfassten Gruppen. Das
  sind die Gruppen mit TCP **und seit 06.10.2026 die Vorsaison-Gruppen der Gegner** (in
  `scripts/seasons.mjs` mit `gegner: true` markiert, `teamLabel` = Altersklasse): für jeden
  Gegner der Winterrunde 2026/27 die Gruppen seiner Altersklasse in den vier Runden davor, damit
  die Spielerhistorie eines Gegners nicht erst mit der laufenden Saison beginnt. Solche Gruppen
  liefern nur Spielberichte und Meldelisten — keine Tabellen, keinen Spielplan, kein Briefing.
- `search(index, query)` (ab zwei Zeichen, diakritik-unempfindlich, Name in beiden Reihenfolgen)
  und `getTeamSeason(group, club)` (gespielte Begegnungen mit Aufstellungen, Einsatzzähler je
  Spieler, Doppelpartner) fürs Briefing — beide in `src/data/player-history.ts`.
- `recentBalance(clubData, club, name, days = 365)` (seit 07.10.2026): Siege/Niederlagen einer
  Person über die letzten 12 Monate aus allen Einsätzen — gerendert von `Bilanz12Cell` in
  `KaderBits.tsx` in jeder Kaderliste (`RosterTable`, auf der Mannschaftsseite wie im Briefing).
  `playerProfile(clubData, club, name, season, league)` (seit 24.11.2026) liefert dazu den
  Formverlauf je Saison und die weiteren Mannschaften der Person. `playerKey` und `normalizePlayerName` wohnen in **`src/data/player-key.ts`**, einem
  Blatt ohne Datenimporte (seit 07.10.2026, damals gegen 3 MB Meldelisten im Startbundle; seit
  dem Umzug der Daten nach `public/data` gibt es keine Datenchunks mehr — das Startbundle bleibt
  bei ~512 KB, die Komponenten-Chunks sind 6–14 KB).

`src/data/data-stand.ts` (generiert vom Wecker) hält Zeitpunkt und Umfang des letzten Einlesens
und den nächsten geplanten Lauf.

**Kader-Ansichten (Redesign 24.11.2026).** Alle Stellen, die eine Meldeliste zeigen, benutzen
dieselben Bausteine: `RosterTable` (kompakte Kaderliste mit Filter und aufklappbarer Person),
`LkProfile` (LK-Verteilung), `EinsatzMatrix` und `KaderBits` (LK-Kästchen, 12-Monats-Balken,
Ergebnis-Kachel, Form-Punkte). Reine Helfer liegen in `src/data/kader.ts`. Die Mannschaftsfarbe
wird als CSS-Variable `--accent` am umgebenden Element gesetzt, die Bausteine färben damit.
Der Reiter „Kader" des Gegnerbriefings ist seit 25.11.2026 `KaderAktiv`: je Mannschaft die zehn
Gemeldeten mit den meisten Spieltagen der letzten 12 Monate. Die Rechnung (`kaderAktiv` in
`src/data/kader-aktiv.ts`) ist rein und arbeitet auf Meldeliste + geladenen Vereinsdaten (mit
`onlySeason` nur die Einsätze einer Saison statt der letzten 12 Monate); „diese
Mannschaft" heißt gleiche Altersklasse (`teamLabel` ohne Ziffer) und gleiche Mannschaftsnummer
(Ziffer am Vereinsnamen). `RosterList`, `OwnRoster`, `KaderVergleich` und `LkDuel` gibt es nicht
mehr. Namen werden überall über `normalizePlayerName` verglichen, das seit 25.11.2026 auch
akademische Titel entfernt (README, „Namens-Matching"). `getTeamStats` liefert zusätzlich `meetings` (gespielte Begegnungen), jeder
Einsatz trägt deren Index; `assignToRoster` ordnet Bilanzen auch bei doppelten Namen (Initialen)
genau einem Meldelisten-Eintrag zu.

### 13.2 Oberfläche: Overlay und Unterseiten-Stapel, kein Router

```
Header ── „🔍 Suche" ──► SearchOverlay (lazy) ──► Spieler  ──► PlayerHistory (lazy)
       │                                      └─► Mannschaft ──► TeamPage (lazy) → TeamStatsDetail
       └─ ⋯-Menü ── Kalender · PDF (nur Spielplan) · Vereinskader (lazy) · Datenstand + nächster Lauf (immer)
TimelineView ► MatchRow ► MatchDetail ──► OpponentBriefing (lazy, nur laufende Saison)
                                            ├─ Kader         (KaderAktiv: die 10 mit den meisten Spieltagen je Mannschaft, 12 Monate)
                                            ├─ Aufstellungen (Nachname + LK; Gegner + „Unsere Aufstellungen")
                                            └─ Ergebnisse    (Begegnungen des Gegners, Gegnersicht)
StandingsView ► TeamStatsDetail ── „Spielerhistorie über alle Saisons ›" ──► PlayerHistory
```

- `App.tsx` hält `searchOpen` und einen **Stapel** `views` (`spieler` | `mannschaft` |
  `vereinskader`; der Vereinskader bleibt gemountet, solange er im Stapel liegt, damit Filter und
  Scrollposition beim „Zurück" aus der Spielerhistorie erhalten bleiben); „Zurück"
  nimmt eine Ebene, Reiter- oder Saisonwechsel leert ihn. `TimelineView`, `MatchDetail` und
  `StandingsView` reichen `onOpenPlayer` durch. **Spielplan und Tabellen bleiben unter dem Stapel
  gemountet** (nur per `hidden` ausgeblendet, seit 06.10.2026): jede Ebene merkt sich beim Öffnen
  `window.scrollY` (`returnScroll`), „Zurück" blendet die darunterliegende Ansicht wieder ein
  und springt an genau diese Stelle — die aufgeklappte Begegnung samt Meldeliste steht also
  unverändert da. Vorher wurde der Spielplan neu aufgebaut und man landete oben auf der Seite.
- Alle neuen Ansichten sind **lazy** (eigene Chunks), weil sie den Index über alle Saisons ziehen;
  der Spielplan startet unverändert schnell.
- `LkBadge` ist das LK-Abzeichen im Fließtext (Ton `own`/`opp`/`muted`; Spielberichte, Suche,
  Historie, Aufstellungen). In den Kaderlisten steht die LK seit 24.11.2026 als bündige Spalte
  (`LkCell` in `KaderBits.tsx`).

### 13.3 Farblogik: die betrachtete Seite bestimmt die Farbe

`viewOutcome(won)` in `src/utils/spielbericht.ts` liefert `tcpWin`/`oppWin` aus Sicht der
betrachteten Seite — damit färben Historie und Briefing; der bestehende `sideOutcome` bleibt für
Spielberichte (TCP-Sicht bei Pliening-Begegnungen, sky/amber bei Fremdpaarungen).

| Kontext | betrachtete Seite | grün bedeutet |
|---|---|---|
| Spielerhistorie (eigener oder gegnerischer Spieler), auch Zeilen gegen Pliening | der Spieler | der Spieler hat gewonnen |
| Meldeliste / Ergebnisse / Aufstellungen des Gegners im Briefing | der Gegner | der Gegner hat gewonnen |
| „Unsere Aufstellungen" im Briefing | TC Pliening | Pliening hat gewonnen |
| Spielbericht einer TCP-Begegnung (Spielplan, Kreuztabelle, aus Historie/Briefing geöffnet) | TC Pliening | Pliening hat gewonnen |
| Spielbericht einer Fremdpaarung | keine | Heim sky / Gast amber |

### 13.4 Der Wecker

```
GitHub Actions: cron 23:00 + 00:00 UTC (= 01:00 Berlin je nach Jahreszeit), workflow_dispatch
   └─ scripts/briefing-run.mjs
        ├─ Cron-Lauf vor 01 Uhr Berlin oder heute schon eingelesen (data-stand.ts)? → Ende
        │    (seit 25.11.2026; vorher „nur genau 01 Uhr" — verspätete GitHub-Crons liefen leer)
        ├─ Saison per seasons.mjs, TCP-Begegnungen aus der Datendatei
        ├─ Begegnung in genau 7 / 4 / 0 Tagen oder vor 1 / 3 Tagen?   nein → Ende (ran=false)
        ├─ je betroffener Gruppe: crawl-spielberichte --force · crawl-meldelisten
        ├─ gen:spielberichte (= generate-data → public/data) · gen:standings --write · check (rot = Abbruch)
        └─ data-stand.ts (crawledAt, scope, nextRun) · ran=true
   └─ Workflow: git add src/data public/data → bot/briefing-<Datum> → gh pr create → gh pr merge --squash
                → gh workflow run deploy.yml
```

Warum so: `GITHUB_TOKEN`-Merges lösen keinen `push`-Workflow aus, deshalb der explizite
`workflow_dispatch` des Deploys. Die Caches sind auf dem Runner nicht vorhanden — die Generatoren
übernehmen deshalb alles, was kein Cache abdeckt, aus dem Bestand (Abschnitt 10). Ein roter
Konsistenz-Check bricht ab, damit nichts Widersprüchliches live geht; der alte Datenstand bleibt.

