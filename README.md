# TC Pliening – Spielplan & Tabellen

React/Vite-App für Spielplan, Tabellen und Statistik des TC Pliening. Live: https://tcp-spielplan.de

> ### 📖 Diese Datei ist das Nachschlagewerk — nicht der Einstieg
>
> Wer das Projekt **zum ersten Mal** sieht (Mensch oder KI-Agent), liest in dieser
> Reihenfolge:
>
> 1. **[AGENTS.md](AGENTS.md)** — Regeln, Befehle, Wo-was-liegt · **zuerst lesen**
> 2. **[docs/ARCHITEKTUR.md](docs/ARCHITEKTUR.md)** — Aufbau, Datenfluss, Datenmodell, Registries, Deploy
> 3. **[docs/GLOSSAR.md](docs/GLOSSAR.md)** — die Fachsprache: Konkurrenz, Kreuztabelle, Matchpunkte, Meldeliste, LK …
> 4. **[docs/AUFGABEN.md](docs/AUFGABEN.md)** — Rezepte: „Ich soll X ändern — was genau tue ich?"
>
> **Dieses README** beschreibt danach jedes Feature, jede Datenquelle und jede
> Stolperfalle im Detail. Es ist zum **Nachschlagen** gedacht, nicht zum Lesen am Stück.

**Saisons** stehen im Dropdown oben links; die laufende Runde ist die Vorauswahl (`SEASONS[0]` in
`src/data/seasons.ts`). Aktuell: **Winter 2026/27** (7 Mannschaften, 34 Begegnungen), Sommer 2026
(18 Konkurrenzen) und Winter 2025/26 als Archiv. Welche Daten eine Saison zieht, steht an **einer**
Stelle — der Registry `src/data/season-data.ts`; siehe „Eine Saison anlegen" weiter unten.

## Features

- **Spielplan** – alle Begegnungen mit **offiziellem Endergebnis** (grün/rot/gelb aus Sicht des TC Pliening, „gestrichen" bei zurückgezogenen Mannschaften); springt beim Laden automatisch ans nächste Wochenende („Nächstes"-Marke), davor eine Trennlinie **„Heute · &lt;Datum&gt;"** (alles darüber ist gespielt, alles darunter steht aus; erscheint nicht über dem ersten Wochenende der Saison und nicht mehr nach Rundenende). Vergangene Begegnungen ohne Ergebnis stehen gedimmt auf „offen". Spiel antippen → Endergebnis, Spielort mit Google-Maps-Link und **Spielbericht (Einzel/Doppel)**; die Zeile hat keinen Aufklapp-Pfeil mehr, dafür brechen lange Gegnernamen um statt abgeschnitten zu werden. Die Ergebnisse kommen ohne Extra-Daten aus den Kreuztabellen (`src/data/results.ts`), Winter-Begegnungen bringen sie direkt mit.
- **Konkurrenz-Filter** – einzelne Mannschaften/Konkurrenzen ein-/ausblenden, `Nur Heim`, `Alle aus`/`Alle an` und **gespeicherte Auswahl** (seit 2026-06-22) – siehe unten.
- **Kalender-Downloads** – im **⋯-Menü** (Spielplan-Reiter, jede Saison) → Overlay mit einer ICS-Datei je Mannschaft. Bis 07.09.2026 stand der Block dauerhaft aufgeklappt unter dem Spielplan. `PDF exportieren` steht im selben Menü, aber nur in Saisons mit Druck-Spielplan (`supportsPdf` in der Registry — derzeit nur die Sommerrunde).
- **Tabellen** je Konkurrenz mit **Kreuztabelle**. Auf ein Ergebnis in der Kreuztabelle tippen → **Spielbericht** (Einzel/Doppel) der Begegnung. Solange eine Runde **noch nicht begonnen** hat (alle Punkte 0:0), zeigt der Kopf „*n* Mannschaften" statt „Platz *x*" und die Medaillen bleiben weg — die Reihenfolge ist dort nur die Setzliste des BTV.
- **Mannschaftsseite mit Kader, Einsätzen und Doppeln** (seit 2026-06-18, Redesign 24.11.2026) – Mannschaftszeile antippen. Drei Reiter: **Kader** (LK-Profil als Grafik + kompakte Kaderliste mit Filter), **Einsätze** (Matrix Spieler × Spieltage) und **Doppel** (gespielte Paarungen) – siehe unten.
- **Vereinskader** (seit 24.11.2026) – im **⋯-Menü**: wer ist in welcher eigenen Erwachsenen-Mannschaft auf welchem Rang gemeldet, sortiert nach LK – siehe unten.
- **Live-Zwischenstände** – im aufgeklappten Spiel lässt sich während einer laufenden Begegnung jedes Einzel/Doppel eintragen; die Stände liegen in Supabase und aktualisieren sich bei allen Betrachtern per Realtime. Der **einzige** Teil der App mit Laufzeit-Daten – siehe unten.
- **Suche, Spielerhistorie, Gegnerbriefing** (seit 10.09.2026) – „🔍 Suche" in der Kopfzeile findet Spieler (eigene und gegnerische) und Mannschaften aller erfassten Saisons; jeder Spieler hat eine Historie ab Winter 2024/25; jede aufgeklappte TCP-Begegnung zeigt ein Gegnerbriefing (Kader: wer in den letzten 12 Monaten wirklich gespielt hat, tatsächliche Aufstellungen beider Seiten, Ergebnisse). Ein nächtlicher **Wecker** liest die BTV-Berichte 7/4/0 Tage vor jeder Begegnung neu ein; Datenstand im ⋯-Menü – siehe eigener Abschnitt.

### Konkurrenz-Filter & gespeicherte Auswahl

Über dem Spielplan stehen die Konkurrenzen nach Kategorie (HERREN/DAMEN/MIXED/JUGEND); ein Klick blendet eine Mannschaft ein/aus, ein Klick auf die Kategorie-Überschrift schaltet die ganze Kategorie um. In der unteren Zeile:

- **`Alle aus` / `Alle an`** – ein Toggle-Button, der sich nach dem Zustand richtet: solange **noch eine** Konkurrenz aktiv ist, heißt er `Alle aus` (Klick → alle ab); ist **keine** aktiv, heißt er `Alle an` (Klick → alle ein). Wirkt nur auf die **gerade angezeigte Saison**, nicht auf die anderen.
- **`Nur Heim`** – blendet Auswärtsbegegnungen aus (saisonübergreifender Schalter).

**Auswahl speichern:** Unten im **„Konkurrenzen"-Panel** liegt **`Auswahl speichern`**. Das schreibt die aktuelle Auswahl **explizit** (nicht automatisch) in `localStorage` und zeigt kurz „✓ Gespeichert". Beim nächsten Seitenaufruf wird sie automatisch geladen – ohne erneutes Einstellen.

**Code-Landkarte:**
- `src/components/TeamFilter.tsx` – Filter-UI; `Alle aus`/`Alle an` leitet sich aus `anyActive` über alle Kategorie-IDs ab und ruft den Prop `setAllTeams(on)`.
- `src/App.tsx` – Quelle der Wahrheit: `activeTeams` als ein Set **je Saison** (+ `homeOnly`). `setAllTeams` und die Toggles wirken über `updateSelection` nur auf die aktive Saison. **Persistenz**: `loadPrefs()`/`initialSelection()` einmalig beim Mount, `savePrefs()` schreibt auf Knopfdruck.
- `src/components/TeamFilterDropdown.tsx` – Button `Auswahl speichern` (Prop `onSavePrefs`) inkl. „✓ Gespeichert"-Flash.
- `localStorage`-Key **`tcp-filter-prefs`**, Format `{ "teams": { "<seasonId>": string[] }, "homeOnly": boolean }` (Team-IDs der **aktiven** Konkurrenzen, alle Saisons in einem Eintrag). Die alte Fassung `{ "summer": [...], "winter": [...] }` wird beim Laden weiterhin übernommen. Liegt neben dem separaten Favoriten-Key `tcp-favorites` aus `src/hooks/useFavorites.ts`.

### Spieler-Statistik je Mannschaft

In der **Tabelle** eine **Mannschaftszeile antippen** (›-Pfeil rechts) → Mannschaftsseite. Dieselbe
Seite öffnet die **Suche** (dort mit Saison-Umschalter). Seit dem **Redesign vom 24.11.2026** hat sie
drei Reiter; vorher zeigten „Einzel" und „Doppel" zweimal dieselbe lange Kartenliste (9 Namen pro
Handy-Bildschirm, abgeschnittene Namen, 34-mal „ohne Einzel").

**Kader** (Vorauswahl)

- **LK-Profil** (`LkProfile.tsx`): ein Punkt je gemeldeter Person, gestapelt je voller LK-Stufe
  (LK 1 bis 25); wer in dieser Saison gespielt hat, trägt die Mannschaftsfarbe. Große Meldelisten
  (mehr als 7 Personen in einer Stufe) werden als Säulen gezeichnet.
- **Kaderliste** (`RosterTable.tsx`) in **Rang-Reihenfolge**: flache Zeilen mit festen Spalten
  **# · Spieler · LK · 12 Mon.** — der Name steht ungekürzt, darunter Jahrgang (nur eigene Listen)
  und die Saisonbilanz („Einzel 1:0 · Doppel 1:0"). Eingesetzte sind farbig hinterlegt. Die Spalte
  **12 Mon.** zeigt Siege:Niederlagen und einen Balken (Länge = Zahl der Matches, grün gewonnen,
  rot verloren); ohne Match steht „keine", bei geschützten Einträgen (Initialen) „–".
- **Filter** über der Liste: **Alle · Im Einsatz · Aktiv 12 Mon.** — ein Filter, der nichts zeigen
  würde (noch niemand eingesetzt, keine Vereinsdaten), wird gar nicht angeboten.
- **Zeile antippen** klappt die Person auf: jedes Einzel und Doppel der Saison als Kachel
  (**E1, D2** — gefüllt grün = Sieg, rot umrandet = Niederlage) mit Gegner, dessen LK, Sätzen;
  **▲ LK-Sieg** = gegen bessere (niedrigere) LK gewonnen, **▼** = gegen schwächere verloren.
  Darunter der **Formverlauf** der letzten 12 Monate als Punktreihe je Saison, „Diese Saison auch
  in …" (weitere Mannschaften des Vereins) und der Knopf zur Spielerhistorie.
- Herren und Damen als eigene Abschnitte (Mixed); **„Weitere Einsätze"** am Ende = Spieler, die in
  Berichten auftauchen, aber **nicht auf der Meldeliste dieser Mannschaft** stehen — echte
  **Ersatzspieler** aus anderen Mannschaften des Vereins. Kein Datenfehler.
- **Ohne Meldeliste** zeigt der Kader nur die Eingesetzten (ohne Rang), nach Ø-Einzel-Position.

**Einsätze** (`EinsatzMatrix.tsx`)

- Zeilen = eingesetzte Personen in Meldelisten-Reihenfolge, Spalten = Spieltage (Datum, Gegner,
  Ergebnis). Je Spieltag zwei Kacheln **E** und **D**; die Zahl ist die Position, gefüllt = Sieg,
  umrandet = Niederlage. Rechts die Gesamtbilanz. Viele Spieltage scrollen seitlich, die
  Namensspalte bleibt stehen.

**Doppel**

- Die gespielten **Paarungen** als Einheit (Schlüssel = sortierte Nachnamen), sortiert nach Zahl
  der gemeinsamen Einsätze; aufklappen zeigt die einzelnen Doppel.

Mannschaften ganz ohne Spielbericht **und** ohne Meldeliste zeigen den Hinweis-Leerzustand.

**Gleiche Namen in einer Meldeliste:** Geschützte Einträge tragen nur Initialen, und „W., L." kann
auf Rang 2 und auf Rang 9 stehen. `assignToRoster` (`player-stats.ts`) vergibt jede Bilanz deshalb
nur **einem** Eintrag — bei doppelten Namen entscheidet die Meldeposition aus dem Spielbericht.
Bis 24.11.2026 bekamen beide Einträge dieselben Einsätze zugeschrieben.

### Vereinskader (seit 24.11.2026)

**⋯-Menü → „Vereinskader"** (`Vereinskader.tsx`): eine Zeile je Person, eine Spalte je eigener
Mannschaft der gewählten Saison, in der Zelle der **Rang in deren Meldeliste**. Sortiert nach LK,
umschaltbar **Herren/Damen**, dazu der Filter **„Mehrfach gemeldet"**. Person antippen →
Spielerhistorie. Viele Mannschaften (Sommer) scrollen seitlich.

- Quelle sind nur die Meldelisten der eigenen Mannschaften — geladen über `useGroups` (`store.ts`),
  welche Mannschaft welche Liste ist, sagt der eigene Tabelleneintrag („TC Pliening II").
- **Datenschutz:** nur Erwachsenen-Konkurrenzen (Herren, Damen, Mixed), und Einträge, die nur mit
  Initialen erscheinen, fehlen hier ganz — gleiche Initialen ließen sich über Mannschaften hinweg
  nicht sicher derselben Person zuordnen. Die Datenschutzerklärung nennt den Vereinskader
  (Abschnitte 5 und 6).

**Datenquelle & Funktionsweise:** Bilanzen werden **live aus den echten nuLiga-Spielberichten**
(`public/data/groups/<saison>/<liga>.json`, nachgeladen) aggregiert – es gibt **keine Beispieldaten**; die Namensliste
kommt aus `meldelisten.ts`. Funktioniert für **jede** Mannschaft, die in einem Spielbericht vorkommt
(auch Gegner), da jeder Bericht beide Aufstellungen enthält. Seit 16.08.2026 sind **alle 18
Konkurrenzen** der Sommer-Saison komplett erfasst: 402 Spielberichte (3.168 Einzel/Doppel) und
132 Meldelisten (4.238 Spieler) — jede Mannschaft jedes Gegners inklusive.

**Code-Landkarte:**
- `src/data/player-stats.ts` – Aggregation: `getTeamStats(group, club)` (liefert auch `meetings`,
  die gespielten Begegnungen), `emptyTeamStats`, `aggregatePlayers`, `aggregateByName`,
  `assignToRoster`, `aggregateDoubles`, `parseLk`. Doppel-Einsätze werden **zusätzlich jedem der
  beiden Spieler** zugeordnet (`PlayerStat.doubles`, mit `partner`); jeder Einsatz trägt den Index
  seiner Begegnung (`meeting`) für die Einsatz-Matrix.
- `src/data/kader.ts` – kleine reine Helfer der Kader-Ansichten (`rosterEntries`, `isProtectedName`,
  `lkStep`, `fmtDay`, `clubShort`).
- `src/components/TeamStatsDetail.tsx` – Rahmen der Mannschaftsseite (Kopf, drei Reiter).
  `RosterTable.tsx` ist die Kaderliste (auch im Gegnerbriefing), `LkProfile.tsx` die LK-Grafiken,
  `EinsatzMatrix.tsx` die Matrix, `KaderBits.tsx` die gemeinsamen Bausteine (LK-Kästchen,
  12-Monats-Balken, Ergebnis-Kachel, Form-Punkte). Die Mannschaftsfarbe kommt als CSS-Variable
  `--accent` vom umgebenden Element.
- `src/components/StandingsView.tsx` – Tabellenzeile klickbar (`selectedClub`), lädt Stats **und**
  Meldeliste; bei Meldeliste ohne Bericht wird `emptyTeamStats` verwendet.
- **Namens-Matching Bericht ↔ Meldeliste:** `normalizePlayerName` (`player-key.ts`) entfernt
  Walkover-Vermerk, Länderkürzel und **akademische Titel** (`"Faschang, Michael AUT (w.o.)"` →
  `"Faschang, Michael"`, `"Dr. Schlüter, Thomas"` → `"Schlüter, Thomas"`); Einträge desselben Spielers
  aus mehreren Schreibweisen werden in `aggregateByName` zusammengeführt. Ohne diese Schritte
  landen ~100 statt 8 Spieler fälschlich unter „Weitere Einsätze".
- **⚠️ Titel („Dr.", „Prof. Dr.", „Dr. med.", „Dipl.", „Mag."):** Die Meldelisten des BTV führen
  sie (rund 5.300 Einträge), die Spielberichte fast nie. Bis 25.11.2026 war „Dr. Schlüter, Thomas"
  deshalb eine andere Person als „Schlüter, Thomas": in der Kaderliste „keine Matches" trotz 14:0,
  zwei Sucheinträge, die Einsätze unter „Weitere Einsätze". Seitdem zählt der Titel beim Zuordnen
  nicht mehr (`playerKey`, `assignToRoster`, `getTeamSeason`); **angezeigt** wird in der Meldeliste
  weiter der Name, wie ihn der BTV führt. „v." (von) ist kein Titel und bleibt. Der Personen-Index
  unter `public/data/clubs` und der Suchindex wurden dafür einmal neu erzeugt.
- Spieler-Strings in Berichten: `"Nachname, Vorname (Meldeposition, LKxx,x)"`, geparst von
  `src/utils/spielbericht.ts` (`parsePlayer`/`parseSide`). LK-Format `"LK14,3"` (Komma!).

### Live-Zwischenstände (Supabase) — der einzige dynamische Teil

**Seit 09.10.2026 standardmäßig ausgeschaltet** (Datenschutz-Prüfung; Thomas nutzt die
Funktion nicht): Ohne `VITE_LIVE_SCORES=on` erzeugt `src/lib/supabase.ts` keinen Client,
`useLiveScores` fragt nichts ab und abonniert nichts, `saveScores` ist `undefined` und
`MatchDetail` zeigt kein Eingabe-Panel — die Seite baut keine Verbindung zu Supabase auf.
Wer sie einschaltet, ergänzt vorher Abschnitt 8 der Datenschutzerklärung.

Während eine Begegnung läuft, kann (bei eingeschalteter Funktion) **jeder Besucher** im
aufgeklappten Spiel die einzelnen Einzel und Doppel eintragen. Diese Stände sind
**unabhängig** von den offiziellen BTV-Ergebnissen und werden später von ihnen abgelöst.

- **Schema:** `supabase-setup.sql` — `match_scores` (eine Begegnung, eindeutig über
  `team_id + match_date + match_time`) und `individual_matches` (ein Einzel/Doppel je
  Position, per `match_score_id` verknüpft, `ON DELETE CASCADE`).
- **Kein Login.** Die RLS-Policies erlauben der Rolle `anon` ausdrücklich Lesen,
  Einfügen und Ändern — bewusst so für eine Vereins-App ohne Benutzerkonten.
- **Code-Landkarte:** `src/hooks/useLiveScores.ts` (Initial-Load beider Tabellen +
  Realtime-Abo + `saveScores`), `src/components/LiveScorePanel.tsx` (Anzeige und
  Bearbeiten-Umschaltung, eingebunden aus `MatchDetail.tsx`),
  `src/components/ScoreEntry.tsx` (Eingabemaske),
  `src/utils/score-helpers.ts` (`computeWinner`, `needsThirdSet`,
  `isRegularSetComplete`, `isChampionsTiebreakComplete`),
  `src/components/ScoreBadge.tsx` (Kurzstand in der Spielplan-Zeile).
- Wie viele Positionen eine Begegnung hat, kommt aus `src/data/team-format.ts`
  (`getSinglesCount`/`getDoublesCount`) — steht eine Konkurrenz dort nicht drin, zeigt
  die Eingabemaske still **6 Einzel + 3 Doppel** statt 4 + 2.

Die frühere **Build-Falle „leere Seite ohne Supabase-Env"** gibt es seit 09.10.2026 nicht mehr:
`src/lib/supabase.ts` erzeugt den Client erst beim ersten Zugriff (`getSupabase()`), und der
passiert nur bei `VITE_LIVE_SCORES=on`. Ein Build ohne jede Supabase-Variable läuft durch und
die Seite rendert normal. Die Stub-Werte in älteren Anleitungen schaden nicht, sind aber
nicht mehr nötig.

---

## Suche, Spielerhistorie und Gegnerbriefing (seit 10.09.2026)

> Auftrag vom 09.09.2026, Freigabe für Anwendung **und** Automatik am selben Abend.
> Entscheidungen des Auftraggebers stehen in der Tabelle am Ende des Abschnitts.
> Aufbau: [docs/ARCHITEKTUR.md, Abschnitt 13](docs/ARCHITEKTUR.md); Rezepte:
> [docs/AUFGABEN.md, Abschnitt 9](docs/AUFGABEN.md); Begriffe im [Glossar](docs/GLOSSAR.md).

### Was die App jetzt kann

- **„🔍 Suche"** in der Kopfzeile (beschrifteter Knopf neben dem ⋯-Menü) → Overlay. Ab zwei
  Buchstaben zwei Gruppen: **Mannschaften** (nur solche, die mit einer TCP-Konkurrenz in derselben
  Gruppe spielen — mehr ist nicht erfasst) und **Spieler** (eigene und gegnerische, Name in beiden
  Reihenfolgen, Verein). Suche über **alle erfassten Saisons**; Treffer tragen Saison-Chips.
  Mannschaft → vollständige Meldeliste (`TeamPage`, bestehende Darstellung, mit Saison-Umschalter);
  Spieler → Spielerhistorie. **Suchhistorie** (seit 10.09.2026): Solange nichts eingegeben ist,
  stehen unter dem Feld die zuletzt angetippten Spieler und Mannschaften („Zuletzt angesehen",
  neueste zuerst, höchstens 10, „Verlauf löschen") — im Browser unter
  `localStorage["tcp-search-recent"]`, also je Gerät.
- **Spielerhistorie** (`PlayerHistory`): alle Einzel und Doppel einer Person über alle erfassten
  Saisons, **neueste zuerst**, je Einsatz Datum, Position (E1…/D1…), Gegner mit LK, Doppelpartner,
  Satzfelder und SIEG/NIEDERL.; Zeile antippen → Spielbericht. Schalter **„Nur gegen TC Pliening"**
  (nur bei gegnerischen Spielern). Saisons ohne Spielberichte im Bestand werden als **Datenlücke**
  ausgewiesen; eine noch nicht begonnene Runde zählt nicht als Lücke. Spieler-Identität =
  normalisierter Name + Verein **ohne Mannschaftsziffer** (`baseClub` in `player-key.ts`, seit
  07.10.2026: „TC Pliening III" und „TC Pliening" sind dieselbe Person — Nico Ehlers spielte im
  Sommer 2026 einmal Herren 30 und viermal Herren 40 III und erschien vorher als drei Spieler mit
  „nur einem Doppel") — ein echter **Vereinswechsel ergibt zwei Einträge**.
- **Gegnerbriefing** (`OpponentBriefing`) in jeder aufgeklappten TCP-Begegnung im Spielplan, unter
  Termin/Spielort, drei Reiter:
  *Kader* (siehe nächster Punkt),
  *Aufstellungen* (jede gespielte Begegnung des Gegners in der laufenden Saison mit E1…D2 als
  **Nachname + LK**, darunter **„Unsere Aufstellungen"** der eigenen Konkurrenz) und *Ergebnisse*
  (Begegnungsergebnisse des Gegners in der laufenden Saison). **Keine Prognosen** — nur belegte
  Einsätze. Spieler antippen → Historie, Begegnung antippen → Spielbericht.
- **Reiter „Aufstellungen": zwei klar getrennte Blöcke** (seit 25.11.2026, `LineupSection` in
  `OpponentBriefing.tsx`): oben der Gegner mit grauem Rahmen und dem Schild **„Gegner"**, darunter
  wir in der Mannschaftsfarbe mit dem Schild **„Wir"**, jeweils mit dem Vereinsnamen in der
  Kopfzeile. Die Kopfzeile bleibt beim Scrollen unter der App-Leiste stehen. Jede Karte nennt
  Heim/Auswärts ausgeschrieben („Heim gegen …", „Auswärts bei …"); die LK-Abzeichen sind beim
  Gegner grau, bei uns blau, und im Einzel bleibt die LK auch bei langen Namen ganz sichtbar.
  Vorher trennte nur eine kleine graue Zeile die beiden Mannschaften. Dafür schneidet die
  Wochenkarte im Spielplan (`TimelineView`) jetzt mit `overflow-clip` statt `overflow-hidden` ab —
  optisch gleich, aber sonst könnte in ihr nichts „sticky" stehen bleiben.
- **Kader im Gegnerbriefing: „Wer spielt wirklich?"** (`KaderAktiv.tsx`, Rechnung in
  `src/data/kader-aktiv.ts`, seit 25.11.2026): je Mannschaft — Gegner oben, wir darunter — die
  **zehn Gemeldeten mit den meisten Spieltagen der letzten 12 Monate**. Ausgewählt wird nach
  Einsätzen, **angezeigt nach LK** (beste LK oben, bei gleicher LK die Meldeliste; seit 25.11.2026 —
  vorher stand die Liste nach Spieltagen, und ein Spieler mit zwei Einsätzen stand über einem
  stärkeren mit einem). Das gilt für alle Filter und auch nach „weitere zeigen". Je Zeile Name, Rang, letzter Einsatz, LK, Spieltage (mit Balken) und Bilanz
  (Einzel und Doppel zusammen). Hintergrund (Thomas, 24.11.2026): Die ersten Ränge einer
  Meldeliste sagen wenig, weil viele davon gar nicht spielen — bei den Herren 40 sind 32 gemeldet
  und 11 eingesetzt, der Spieler mit den meisten Spieltagen steht auf Rang 7.
  - **Umschalter „In ‹Altersklasse›" / „In allen Mannschaften"**: Einsätze für *diese* Mannschaft
    (gleiche Altersklasse **und** gleiche Mannschaftsnummer, `ageClassOf`/`teamNoOf`) oder für
    irgendeine Mannschaft des Vereins.
  - **Häkchen „Nur aktuelle Saison"** (seit 25.11.2026): zählt statt der letzten 12 Monate nur
    die Einsätze der Saison der Begegnung (`onlySeason` in `kaderAktiv`). In einer Archiv-Saison
    heißt es „Nur diese Saison". Vor dem ersten Spieltag steht dann je Mannschaft der Hinweis,
    dass noch niemand gespielt hat — der Umschalter bleibt sichtbar, weil die 12-Monats-Sicht
    darüber entscheidet, ob es Einsatzdaten gibt.
  - **Zeile antippen** klappt die Aufschlüsselung je Saison und Mannschaft auf (Spieltage, Einzel-
    und Doppelbilanz, gespielte Einzel-Positionen) und bietet die Spielerhistorie an.
  - **„n weitere mit Einsatz zeigen"** hängt die übrigen Eingesetzten an; **„n Gemeldete ohne
    Einsatz … zeigen"** den Rest der Meldeliste mit Vermerk („nur in anderen Mannschaften · n
    Spieltage", „kein Match in 12 Monaten", „geschützter Eintrag · keine Bilanz").
  - **Ohne Einsatzdaten** (Jugend und andere Listen nur mit Initialen, Gegner ohne erfasste
    Vorsaison) steht für die Mannschaft stattdessen die gewohnte Kaderliste (`RosterTable`).
  - Gezählt wird nur, was in Spielberichten steht — **keine Aufstellungsprognose**.
  - Geschichte: Bis 24.11.2026 standen beide Meldelisten komplett untereinander, am 24.11. kurz
    ein Kopf-an-Kopf-Vergleich der ersten acht Ränge (`KaderVergleich`, `LkDuel`) — beides ersetzt.
- **12-Monats-Bilanz** (`Bilanz12Cell` in `KaderBits.tsx`, Zahlen aus `recentBalance` bzw.
  `playerProfile` in `player-history.ts`, seit 07.10.2026): in jeder Kaderliste (Mannschaftsseite,
  Gegnerbriefing) steht in der Spalte „12 Mon." die Bilanz mit **grünen Siegen : roten
  Niederlagen** über alle erfassten Einzel und Doppel der letzten 365 Tage, saisonübergreifend —
  seit 24.11.2026 mit Balken darunter. Ohne Match in dem Zeitraum steht „keine". Wunsch des
  Auftraggebers: auf den ersten Blick sehen, ob jemand zuletzt wirklich gespielt hat oder nur
  gemeldet ist — nicht als bloße Zahl, sondern als Bilanz. Zählt nur, was im Bestand ist (ab
  Winter 2024/25 für TCP-Gruppen und die Vorsaison-Gruppen der Gegner); ein Spieler, der nur
  anderswo gespielt hat, zeigt „–".
- **Datenstand im ⋯-Menü** (bewusst nicht im Briefing): Datum + Uhrzeit des letzten Einlesens der
  BTV-Berichte, was eingelesen wurde, und der **nächste geplante Wecker-Lauf** mit Grund.
- **LK überall als Abzeichen** (`LkBadge`): kleines Schild mit abgesetztem „LK"-Präfix und fetter
  Zahl — in Spielberichten, Suche, Historie und den Aufstellungen des Briefings. Die Kaderlisten
  setzen die LK seit 24.11.2026 als bündige Spalte (`LkCell` in `KaderBits.tsx`). Sky = betrachtete Seite,
  Slate = Gegenseite, gedimmt = ohne Einsatz. Wunsch des Auftraggebers: LKs sollen beim Überfliegen
  sofort ins Auge fallen. **Zwei LK-Quellen:** Die LK in Meldelisten, Suche, Spieler-Kopf und
  Briefing-Meldeliste ist die **aktuelle LK laut btv.de-Mannschaftsportrait beim letzten Crawl**
  (der Wecker liest die Meldelisten der betroffenen Gruppe bei jedem Lauf neu — 7/4/0 Tage vor der
  Begegnung, also mit den unter der Saison gestiegenen oder gefallenen LKs). Die LK in
  Spielberichten, Aufstellungen und Historie-Zeilen ist der **Stand des Spieltags** und bleibt so.
  Die App zeigt nie eine hochgerechnete LK.

  **Prognose-LK — geprüft am 10.09.2026, nicht verfügbar.** Die „Prognose LK" (LK-Portrait 2.0
  mit LK-Begleitwert auf drei Nachkommastellen, wöchentlicher Verbesserung/Abschlag und
  Vorhersage für die Folgewoche) stammt von **mybigpoint/DTB** und ist auf tennis.de im
  Spielerprofil unter „Ranking" zu sehen — laut tennis.de-Hilfe nur mit **LIZENZ-/PREMIUM-Abo
  nach Login**. Öffentlich gibt es sie nirgends: das nuLiga-Spielerportrait des BTV
  (`playerPortrait?person=<ID>`) leitet auf die btv.de-Startseite um, das DTB-Portrait liefert
  404, die tennis.de-Spielersuche verlangt Anmeldung, und im btv.de-Mannschaftsportrait (unsere
  Meldelisten-Quelle) stehen nur Rang, LK, ID-Nummer, Name, Nation, SG und Bilanzen — der
  Spielername ist dort zwar ein Link, führt aber nirgendwohin. Ein Login-Crawler mit dem
  tennis.de-Konto des Auftraggebers wäre technisch möglich (Zugangsdaten nur als GitHub-Secrets),
  ist aber **nicht empfohlen**: Nutzungsbedingungen des Abos (fremde Profile automatisiert
  abgreifen und öffentlich zeigen), Datenschutz, brüchige Login-Abläufe. Praktisch ersetzt die
  aktuelle LK das meiste: nuLiga setzt sie wöchentlich neu, der Wecker liest sie am Spieltag um
  01:00 Uhr — das ist der Wert, den die Prognose für diese Woche voraussagt. Denkbare Ergänzung
  ohne Login: ein **LK-Verlauf** je Spieler aus den Spieltags-LKs der eigenen Spielberichte
  (echte Historie, keine Hochrechnung). **Entscheidung des Auftraggebers steht aus.**
- **Farblogik: die betrachtete Seite bestimmt die Farbe.** Im Profil eines Gautingers ist sein Sieg
  gegen Pliening **grün**; im Briefing sind Gautings Ergebnisse aus Gautinger Sicht gefärbt,
  „Unsere Aufstellungen" aus Pliening-Sicht. Nur der Spielbericht einer TCP-Begegnung (aus
  Spielplan oder Kreuztabelle) bleibt wie bisher aus Pliening-Sicht. Zeilen gegen Pliening tragen
  in der Historie eine „TCP"-Marke (reine Kennzeichnung, Anker für den Filter). Technisch:
  `viewOutcome(won)` in `src/utils/spielbericht.ts`; neue Farbwerte gibt es nicht.

### Woher die Daten kommen — JSON je Gruppe und Verein (seit 08.10.2026)

Spielberichte und Meldelisten liegen **nicht im Bundle**, sondern als JSON-Dateien unter
`public/data/`, die die App bei Bedarf nachlädt (`src/data/store.ts`, Hooks `useGroup`,
`useClub`, `useSearchIndex`). Drei Dateifamilien, alle von `scripts/generate-data.mjs` erzeugt
(Format in `src/data/data-format.ts`, kompakte Schreibweise mit Stringtabellen in
`src/data/data-codec.ts` — Generator und App teilen sich beide Module per Node-Typ-Stripping):

| Datei | Inhalt | wer sie lädt |
|---|---|---|
| `data/groups/<saison>/<liga-slug>.json` | alle Spielberichte und Meldelisten einer Gruppe | Tabelle (aufgeklappte Liga), Begegnung (Spielbericht, Briefing), Mannschaftsseite, Spielbericht aus der Historie |
| `data/clubs/<verein-slug>.json` | alle Personen eines Vereins mit allen Einsätzen aller Saisons | Spielerhistorie, 12-Monats-Bilanz in jeder Meldeliste |
| `data/search.json` | Suchindex: Namen, Vereine, LK, Saisons, Mannschaften | Suche, Saison-Umschalter der Mannschaftsseite |

Jede Datei trägt ihre Saison, weil sich Gruppennummern über die Jahre wiederholen („Bayernliga ·
Gr. 022 SU" gab es im Winter 2025/26 und 2026/27); der Pfad ist `Saison + Liga-Slug`. Der
Spielerindex (früher live in `player-history.ts` gebaut) entsteht jetzt **einmal im Generator**
(`src/data/history-index.ts`, dieselbe Logik) und liegt fertig in den Vereinsdateien. Über die
Leitung gehen pro Tipp 10–80 KB (gzip) statt vorher 0,6–1,2 MB; der Browser cached die Dateien,
`?v=<Datenstand>` (`src/data/data-version.ts`, vom Generator geschrieben) holt nach jedem Lauf
frische. Fehlt eine Datei (404), gilt sie als leer — ein Verein ohne Einsätze ist kein Fehler.
**Voraussetzung auf dem Server:** nginx muss JSON und JS komprimieren (`gzip_types`), siehe
`docs/server/nginx-gzip.sh`.

Warum der Umbau: Thomas' Voll-Crawl aller Gegnervereine über alle Erwachsenenklassen (unten)
vervielfacht die Datenmenge; als TypeScript-Literale im Bundle (vorher 3,9 MB + 3,0 MB je Chunk)
wäre das auf dem Handy nicht mehr tragbar gewesen.

**Historische Saisons** (Winter 2024/25, Sommer 2025, Winter 2025/26) haben in der App keinen
Spielplan und keine Tabellen (`historyOnly` in `src/data/seasons.ts`, kein Eintrag in
`SEASON_DATA`); sie existieren nur als Spielberichte und Meldelisten. Wie sie geholt wurden:

- Das **Vereins-Widget** kennt nur die laufenden Runden. Der Schlüssel zu alten Runden ist das
  **Gruppen-Such-Widget** `widget.btv.de/btvgrpsearch/?region=<Region>` (eingebettet auf
  `btv.de/de/spielbetrieb/bezirks-archiv.html`): Knopf **„Archiv"** → Saison (bis Sommer 2002)
  → Altersbereich → Altersklasse → Gruppe; die gewählte Gruppe erscheint mit Tabelle, Spielplan,
  „ANZEIGEN"-Spielberichten und dem **„Link auf Gruppe"** mit der groupid. `?archive=true` führt
  dagegen in ein *altes* Archiv (bis Winter 2021/22) — nicht verwenden.
- **`scripts/discover-groups.mjs --season "<BTV-Name>"`** klickt das für alle Regionen
  (Bayern-/Landesliga = „BTV-Ligen", Südliga = „Südbayern", Regionalliga; Mixed-Runden sind eigene
  Saisons wie „Mixed 2025") und Altersklassen durch und listet die Gruppen mit TC Pliening samt
  groupid und Liganamen in richtiger Schreibweise (aus dem Gruppen-PDF). Fallen, alle im Skript
  behandelt: echte Maus-Klicks nötig (ZK), Altersklassen in einem **horizontalen Karussell**
  (Pfeilknöpfe `.btvbtn-prev/next`), nach einem Gruppenklick scrollt die Seite unter die feste
  Kopfleiste (vor jedem Klick `scrollTo(0,0)`), pro Altersklasse muss das Widget frisch geladen
  werden. `--only "<Bereich>::<Klasse>"` für die Fehlersuche.
- Danach wie gehabt `npm run crawl:spielberichte -- --season <id>` und
  `npm run crawl:meldelisten -- --season <id>` — die Gruppenseiten alter Runden funktionieren mit
  den bestehenden Crawlern. Zwei Parser-Fälle kamen dabei erst mit den alten Runden ans Licht
  (beide behoben): der Spielort kann wörtlich der Heimverein sein (Gast = letzter Vereinsname im
  Block, der nicht der Heimverein ist), und **nicht beendete Partien** („wegen Ablauf der
  Spielzeit … nicht gewertet") stehen mit Namen, aber ohne Ergebniszeilen im Modal — der Parser
  lässt sie aus, die Begegnung zählt dann weniger als das Format vorgibt.

**Datenstand 08.10.2026** (`npm run check -- --all` grün; Stand 06.10.2026 in Klammern, als
die Gegner nur in ihrer eigenen Altersklasse erfasst waren):

| Saison | Gruppen mit TCP | Gegner-Gruppen | Spielberichte | Meldelisten | Bemerkung |
|---|---|---|---|---|---|
| Winter 2026/27 | 7 | — | — (noch kein Spieltag) | 41 Mannschaften | Dropdown, Wecker aktiv |
| Sommer 2026 | 18 | 188 (37) | 4.877 (1.324) | 1.507 Mannschaften (405) | Dropdown |
| Winter 2025/26 | 7 | 127 (32) | 1.942 (572) | 784 Mannschaften (231) | Dropdown; Spielplan seit 07.10.2026 vollständig (33 statt 27 TCP-Begegnungen, siehe „Kontroll-Crawl Winter 2025/26") |
| Sommer 2025 | 13 (inkl. Mixed 40) | 195 (35) | 4.936 (1.187) | 1.541 Mannschaften (361) | nur Historie; zwei Freizeit-Doppel-60-Gruppen ohne Berichte |
| Winter 2024/25 | 7 (zwei Herren-40-Teams) | 112 (29) | 1.760 (534) | 698 Mannschaften (213) | nur Historie; Südliga 1 Gr. 146 ohne Berichte |

Zusammen **13.515 Spielberichte mit 99.311 Einzeln/Doppeln** (vorher 3.617 mit 27.023) und
**4.571 Meldelisten** (vorher 1.251) — 43.776 Personen in 529 Vereinen. Sie liegen als JSON unter
`public/data` (67 MB im Repo, siehe oben; größte Vereinsdatei 166 KB gzip, Suchindex 536 KB gzip,
Gruppen bis 91 KB roh); der Spielplan selbst bleibt beim alten Startbundle (~512 KB). Ein einziger
Bericht (Winter 2025/26 Südliga 2 Gr. 022, TSV Haar III – TC Sport Scheck) lässt sich nicht
parsen (Doppel ohne Ergebniszeilen) und fehlt bewusst. Lücken-Check danach: 491 von 1.590
gemeldeten Gegnerspielern (31 %) ohne Einsatz in den Vorsaisons (vorher 707, 44 %); die
verbliebenen Spitzenspieler ohne Einsatz sind nach Stichproben echte Nichtspieler (Ex-Profis bei
Wacker/Iphitos, Bundesliga-Spieler außerhalb des BTV).
Die Meldelisten der Winterrunde 2026/27 veröffentlicht der BTV erst kurz vor Saisonstart (am
10.09.2026 zeigten alle 41 Mannschaftsportraits 0 Spieler); der Wecker holt sie 7 Tage vor der
ersten Begegnung — bis dahin zeigt das Briefing im Reiter „Meldeliste" den Leerzustand und
`npm run check` meldet für diese Runde „OHNE MELDELISTE" (kein Fehler).
Jugend-Gruppen der alten Runden sind bewusst nicht erfasst (Historie ab Winter 2024/25 gilt den
Erwachsenen-Konkurrenzen; `discover-groups.mjs --jugend` holt sie bei Bedarf).

**Kontroll-Crawl Winter 2025/26 (07.10.2026).** Auf Wunsch des Auftraggebers wurden Sommer 2026
und Winter 2025/26 komplett neu vom BTV eingelesen (`crawl-spielberichte.mjs --eigene --force`)
und zeilenweise sortiert gegen den Bestand verglichen. Sommer 2026: identisch. Winter 2025/26:
Spielberichte identisch, aber **sechs TCP-Begegnungen fehlten im Spielplan** (`winter-2526.ts`
hatte 27 statt 33) — Herren 30 gegen SC Freimann II, Herren 50 gegen Gräfelfing, Damen 50 bei
Lohhof II und drei der vier Herren-30-II-Spiele. Ursache: Die Datei war im September von Hand aus
den Spielplan-PDFs übertragen worden, und im `ScheduleReportFOP` steht das Datum nur bei der
**ersten** Begegnung eines Tages; die Folgezeilen tragen nur die Uhrzeit und waren übersehen
worden. `new-season.mjs` trägt das Datum korrekt weiter (Winter 2026/27 war davon nie betroffen).
Außerdem waren die Tabellen Damen (Gr. 100) und Damen 40 (Gr. 192) auf dem Stand vom
29.03.2026, als drei Nachholspiele anderer Vereine noch „0:0" standen — jetzt Endstand (Plienings
Plätze unverändert: Damen 1, Damen 40 3). Lehre: Nach Saisonende einmal `gen:standings --write`
über einen frischen Crawl laufen lassen, und `check` meldet fehlende Spielplan-Zeilen **nicht**
(es prüft nur, was eingetragen ist) — die Zahl der Begegnungen je Mannschaft gegen die
Gruppengröße gegenlesen (n Mannschaften → n−1 Begegnungen je Team).

**Vorsaisons der Gegner (seit 06.10.2026).** Bis dahin waren nur Gruppen *mit* TC Pliening
erfasst — ein Gegner, der in den Vorjahren in einer anderen Gruppe spielte, hatte in der
Spielerhistorie nichts außer der laufenden Runde (TS Jahn München II: null Vorsaison-Einsätze,
TC Riemerling: nur Sommer 2025). Auftrag des Auftraggebers: für **alle 34 Gegner der
Winterrunde 2026/27** die **zwei Winter- und zwei Sommerrunden davor** holen. Dafür kennt
`discover-groups.mjs` jetzt `--clubs` (Gruppen, in denen einer der genannten Vereine spielt,
römische Mannschaftsziffern zählen nicht — alle Mannschaften des Vereins in der Altersklasse),
und `scripts/seasons.mjs` markiert solche Gruppen mit **`gegner: true`** (`teamLabel` = die
Altersklasse). Die Crawler nehmen mit `--gegner` nur diese Gruppen. Sie liefern ausschließlich
Spielberichte und Meldelisten: keine Tabellen, kein Spielplan, kein Briefing, und der Wecker
fasst sie nie an. In der App ändert sich dadurch nichts an der Oberfläche — die Historie und die
Suche zeigen schlicht mehr. Ergebnis: 133 Gegner-Gruppen (Winter 24/25 29, Sommer 25 35,
Winter 25/26 32, Sommer 26 37), alle 34 Gegner haben Vorsaison-Einsätze; Lücken bleiben nur, wo
ein Verein in einer Runde keine Mannschaft der Klasse hatte (ATSV Kirchseeon und ASV Glonn im
Sommer, MTV 1879 München im Winter). Zwei Parser-Fallen kamen dabei ans Licht (beide behoben):
kampflose Begegnungen stehen im Spielplan mit **„HEIM - W.O." / „GAST - W.O."** statt „ANZEIGEN"
(der Parser las sonst über die Zeile hinweg und verschluckte die nächste Begegnung), und ab rund
2.500 Berichten meldete TypeScript für das Array-Literal **TS2590** („union type too complex") —
seit dem Umzug der Daten nach `public/data` (08.10.2026) gegenstandslos, ebenso die frühere
Falle, dass zwei Meldelisten-Crawls derselben Saison einander den Cache überschrieben.

**Voll-Crawl aller Altersklassen (seit 08.10.2026).** Die Klassen-Suche von oben hatte eine
Lücke: Spieler wechseln die Altersklasse, die Mannschaft nicht. Hamza Hasanbegovic (Jg. 1997)
steht im Winter 2026/27 auf Rang 1 der Riemerlinger Herren 30, war im Sommer 2026 aber erst 29
und spielte in der offenen Herren-Mannschaft (Südliga 3 Gr. 047) — die hatte niemand gesucht,
weil für Riemerling nur „Herren 30" abgefragt war. `scripts/check-luecken.mjs` zählte danach
707 von 1.590 gemeldeten Gegnerspielern (44 %) ohne jeden Einsatz in vier Vorsaisons, darunter 40
unter den Top 6 ihrer Meldeliste: junge Jahrgänge aus „Herren", Bayernliga-Herren-40-Leute aus
Herren-30-Teams, alte Jahrgänge aus Herren 60/65. Thomas' Entscheidung: **zum Saisonwechsel
einmal alle Gegnervereine der neuen Runde über alle Erwachsenenklassen** in den Vorsaisons
erfassen — `node scripts/vollcrawl-gegner.mjs --all` (Rezept in AUFGABEN §9). Während der Saison
genügt der Wecker auf den TCP-Gruppen.

**Caches je Saison** (`scripts/.spielberichte-cache-<id>.json`, `.meldelisten-cache-<id>.json`,
gitignored). `scripts/generate-data.mjs` (Aufrufer: `gen:spielberichte`, `gen:meldelisten`)
führt alle Caches zusammen und übernimmt Gruppen **ohne Cache aus dem Bestand** (den vorhandenen
JSON-Dateien). Dadurch verliert ein Teil-Crawl nichts, und der GitHub-Runner (der keine Caches
hat) kann einzelne Gruppen nachziehen. Geschrieben wird nur, was sich geändert hat — Commits
bleiben klein. Seit 08.10.2026 mischen beide Crawler vor jedem Schreiben den Cache von der Platte
ein und ersetzen die Datei atomar: **beliebig viele Crawls derselben Saison dürfen parallel
laufen** (`crawl-meldelisten.mjs --no-gen` unterdrückt dabei den Generatorlauf am Ende).

### Der Wecker (automatische Aktualisierung)

`.github/workflows/briefing.yml` läuft täglich um **01:00 Uhr Berlin** (zwei UTC-Crons 23:00 und
00:00; `scripts/briefing-run.mjs` arbeitet ab 1 Uhr Berlin, höchstens einmal je Tag — erkennbar am
Datenstand in `src/data/data-stand.ts`). **Stolperfalle (bis 25.11.2026):** Die frühere Regel „nur
genau 1 Uhr" ließ jeden Lauf leer enden, weil GitHub geplante Läufe oft Stunden verspätet startet —
vom 14.10. bis 25.11.2026 kamen so keine Ergebnisse automatisch. Ein grüner Lauf heißt nichts; im
Protokoll steht `ran=true` oder `ran=false`. Er prüft, ob
eine TCP-Begegnung der laufenden Saison in **genau 7, 4 oder 0 Tagen** liegt — oder **vor 1 oder
3 Tagen** lag (Ergebnis-Nachlauf, seit 08.10.2026: die Resultate des Wochenendes stehen so am
Montag und Mittwoch von selbst in der App). Wenn ja:

**Feste Ergebnis-Läufe (seit 20.12.2026, Wunsch von Thomas):** zusätzlich **So 12:00 + 22:00,
Mo 12:00 + 22:00 und Di 06:00 Uhr Berlin** — dann liest der Wecker **alle Gruppen** der laufenden
Saison ein (auch Begegnungen anderer Vereine, Nachholspiele, BTV-Korrekturen), unabhängig von den
Abständen oben und vom „heute schon eingelesen". Je Termin zwei UTC-Crons (Winter +01:00,
Sommer +02:00); `briefing-run.mjs` lässt nur den zur aktuellen Zeitverschiebung passenden arbeiten
(`ERGEBNIS_SLOTS` im Skript und die Cron-Liste im Workflow müssen zusammenpassen). Ein Lauf über
7 Gruppen dauert gut eine halbe Stunde (Timeout 60 Min.); GitHub startet geplante Läufe oft
verspätet. Manuell: *Run workflow* mit Haken „Ergebnis-Lauf", lokal `--ergebnisse`.

Ablauf eines Laufs:

1. für die betroffenen Gruppen `crawl-spielberichte.mjs <groupid> --force` (neue und korrigierte
   Berichte, also auch die zwischenzeitlichen Gegnerspiele) und `crawl-meldelisten.mjs <groupid>`
   (Nachmeldungen);
2. `gen:spielberichte`, `gen:standings --write` (Tabellen, Ergebnisse, **Verlegungen** —
   die verlegten Termine kommen aus dem Widget-Spielplan mit, seit 14.12.2026 auch die noch offener
   Begegnungen), `check`; ein roter Check bricht ab;
3. `src/data/data-stand.ts` schreiben (Zeitpunkt, Umfang, nächster Lauf);
4. Commit auf `bot/briefing-<Datum>`, **eigener Pull Request, sofortiger Squash-Merge**, dann
   `gh workflow run deploy.yml` — Merges mit dem `GITHUB_TOKEN` lösen keinen push-Workflow aus,
   deshalb der ausdrückliche Deploy-Anstoß.

Spielverlegungen brauchen keine Sonderbehandlung: Der Wecker rechnet die Abstände jeden Tag aus
den aktuellen Terminen neu. Fällt ein Lauf aus (BTV nicht erreichbar, Chrome-Absturz, Check rot),
bleibt der alte Datenstand live, und GitHub schickt die übliche **E-Mail über den fehlgeschlagenen
Workflow** (Benachrichtigungen für Actions müssen im GitHub-Konto aktiv sein — Standard).
Manuell auslösen: Actions → „Gegnerbriefing aktualisieren" → *Run workflow* (Haken „Lauf
erzwingen" liest alle Gruppen mit Begegnungen ab heute ein, Haken „Ergebnis-Lauf" alle Gruppen der
Saison). Lokal:
`node scripts/briefing-run.mjs --dry-run` zeigt Fälligkeit und nächsten Lauf, `--force` crawlt.

Repo-Einstellung, die dafür nötig war (am 09.09.2026 gesetzt): *Settings → Actions → General →
„Allow GitHub Actions to create and approve pull requests"* (API:
`can_approve_pull_request_reviews: true`). Der Workflow fordert `contents`, `pull-requests` und
`actions: write` an; Chrome kommt vom Runner (`/usr/bin/google-chrome`, `--no-sandbox`).

### Entschieden (09.09.2026)

| # | Frage | Entscheidung |
|---|---|---|
| F1 | Suche über alle Saisons? | **Ja**, alle erfassten Saisons; Treffer nennen die Saisons. |
| F2 | Sind die BTV-Berichte von Winter 2024/25 und Sommer 2025 noch abrufbar? | **Ja** — über das Gruppen-Such-Widget (siehe oben); geprüft und eingelesen. |
| F3 | Vereinswechsel eines Spielers? | **Zwei getrennte Einträge.** Wechsel zwischen erster/zweiter/dritter Mannschaft desselben Vereins dagegen **ein** Eintrag (seit 07.10.2026). |
| F4 | Briefing-Reichweite? | **Nur laufende Saison** — Meldeliste, Aufstellungen, Ergebnisse. |
| F5 | Wo läuft der Automat? | **GitHub Actions** (Runner mit Chrome), nicht der Hetzner-Server. |
| F6 | Wie speichert der Automat? | **Eigener Pull Request mit sofortigem Merge**; „nie direkt auf `main`" bleibt. |
| F7 | E-Mail bei gescheitertem Lauf? | **Ja** (GitHub-Benachrichtigung bei rotem Workflow). |
| F8 | Farblogik in Profilen? | **Immer aus Sicht der betrachteten Mannschaft/des Spielers**, auch gegen Pliening. |
| — | Datenstand | Im **⋯-Menü**, nicht im Briefing. |
| — | LK | Überall als **grafisch hervorgehobenes Abzeichen**. |

Die Mockups aus der Planungsphase (Artefakt „TCP Gegnerbriefing Mockups") sind durch die
Umsetzung abgelöst und werden nicht weiter gepflegt.

---

## Datenschutz in der App (seit 09.10.2026)

Ergebnis der DSGVO-Prüfung vom 09.10.2026 (Auftrag von Thomas). Die Datenschutzerklärung
(`src/components/LegalPages.tsx`) beschreibt genau diesen Stand — Technik und Text gehören
zusammen, Änderungen an einem ziehen das andere nach.

- **Keine Drittanbieter beim Seitenaufruf.** Die Schrift Outfit (SIL OFL) liegt als variable
  woff2 unter `public/fonts/` und wird per `@font-face` in `src/index.css` eingebunden — vorher
  kam sie von Google-Servern (Abmahnrisiko seit LG München 2022). Live-Zwischenstände über
  Supabase sind standardmäßig **aus** (`VITE_LIVE_SCORES=on` schaltet sie ein; `src/lib/supabase.ts`
  erzeugt den Client erst dann, `useLiveScores` fragt nichts ab, `MatchDetail` zeigt kein
  Eingabe-Panel). Google Maps und BTV sind reine Links.
- **Schutz Minderjähriger und Sperrliste** — `scripts/schutz.mjs`, angewendet von
  `generate-data.mjs` auf Bestand und Caches: Personen mit Jahrgang ≥ (laufendes Jahr − 18) laut
  irgendeiner Meldeliste, alle Spieler in Jugend-Konkurrenzen (Junioren, Knaben, Mädchen,
  Midcourt, U-Klassen) und alle Einträge der `scripts/sperrliste.json` (Widerspruch nach
  Art. 21 DSGVO) erscheinen überall nur als Initialen („B., S."), ohne Jahrgang, ohne Nation,
  ohne Sucheintrag und ohne Spielerhistorie/Bilanz. Ihre Ergebnisse bleiben in den
  Spielberichten (sonst stimmt das Mannschaftsergebnis nicht). Stand 09.10.2026: 4.832
  Minderjährige, 4 Jugend-Gruppen. Die Abkürzung ist idempotent — ein Runner ohne Caches, der
  nur den Bestand übernimmt, verändert nichts.
- **Datenminimierung:** Jahrgänge nur noch in den TCP-eigenen Meldelisten (Thomas' Wunsch
  vom 02.10. bleibt für die eigenen Listen erhalten), Nationalitätskennzeichen nirgends mehr —
  auch nicht in den Spielberichts-Strings.
- **Aufbewahrung:** laufende Runde plus vier davor. Beim Anlegen einer neuen Saison wird die
  älteste ausgetragen (AUFGABEN §3, Schritt 6).
- **Server:** Zugriffslogs 14 Tage (logrotate), IP-Adressen gekürzt (`docs/server/nginx-anon-ip.sh`,
  Log-Format `anon`); gzip für JS/JSON (`docs/server/nginx-gzip.sh`).
- **Vereinskader (seit 24.11.2026):** nur Erwachsenen-Konkurrenzen, Initialen-Einträge fehlen
  dort ganz (`isProtectedName` in `src/data/kader.ts`); in der Datenschutzerklärung in den
  Abschnitten 5 und 6 genannt.
- **Impressum:** privates Angebot, ausdrücklich kein Angebot des TC Pliening e.V.; Anschrift auf
  Anfrage.
- **Zugang offen (seit 10.10.2026):** Die Seite ist ohne Passwort erreichbar. Die Anmeldung vom
  09.10.2026 (zuerst Basic Auth, dann eigene Anmeldeseite `public/login.html` mit Cookie
  `tcp_auth` und Hash-Vergleich in nginx) hat Thomas am 10.10.2026 wieder entfernen lassen:
  `docs/server/nginx-login-entfernen.sh` nimmt Tor und Passwort-Hashes vom Server (gelaufen am
  10.10.2026 per `.github/workflows/server-skript.yml`, ARCHITEKTUR 11.2), die alten
  Skripte `nginx-login.sh`/`nginx-passwort.sh` stehen nur noch in der Git-Historie
  (Hintergrund: [ARCHITEKTUR.md, Abschnitt 11.1](docs/ARCHITEKTUR.md)). Live-Checks brauchen
  kein Cookie mehr.

## Daten pflegen (nuLiga)

Alle Liga-/Spieldaten stammen aus offiziellen **BTV-nuLiga-PDFs** und liegen in zwei Dateien. `club=22844` = TC Pliening; Saison Sommer 2026 = `season=18103` (wechselt je Saison — aktuellen Link von der [Vereinsseite](https://www.btv.de/de/mein-verein/vereinsseite/tc-pliening.html) holen).

> **Zuordnung passiert automatisch aus dem PDF.** Jedes Spielbericht-PDF (MeetingReportFOP) nennt im Kopf **Liga/Gruppe, Termin, beide Mannschaften und Endergebnis** — daraus folgt eindeutig die Ziel-Liga und -Begegnung. Es genügt also, die **PDF-Links zu liefern** (die Konkurrenz muss nicht dazugeschrieben werden). Auch Begegnungen **ohne TC Pliening** werden eingetragen (sie füllen die Kreuztabelle der jeweiligen Liga). Den **Gesamt-Tabellen-Report** (ResultReportFOP, s. u.) holt man sich selbst dazu — er steckt NICHT im einzelnen Spielbericht.

### Winterrunde 2026/27 → `src/data/winter-2627.ts`

Angelegt am **09.09.2026**, als der BTV die Spieltage veröffentlicht hatte. **Sieben Mannschaften,
34 Begegnungen, Spieltage 10.10.2026 – 20.03.2027.** Alles steht auf `status: "open"`, die Tabellen
auf `0:0` — die Reihenfolge dort ist die **Setzliste** des BTV, kein erspielter Platz (die App zeigt
deshalb „*n* Mannschaften" statt „Platz *x*", solange alle Punkte 0:0 sind).

| Mannschaft | Liga | `groupid` |
| --- | --- | --- |
| Herren 40 | Bayernliga · Gr. 022 SU | 2253303 |
| Herren 50 | Bayernliga · Gr. 029 SU | 2253304 |
| Herren 30 | Südliga 1 · Gr. 119 | 2257785 |
| Herren 30 II | Südliga 2 · Gr. 129 | 2257803 |
| Damen | Südliga 1 · Gr. 082 | 2257743 |
| Damen 40 | Südliga 2 · Gr. 200 | 2257871 |
| Damen 50 | Landesliga 1 · Gr. 054 SU | 2253322 |

Quellen und Fallstricke:

- **Spielplan + Teilnehmer:** je Gruppe der Report „Tabelle und Spielplan" (nu.Dokument 013),
  `nuDokument?dokument=ScheduleReportFOP&group=<groupid>` — per `curl -L` erreichbar.
  In diesem PDF sind die **Hallennamen abgeschnitten** („TC Grün-Weiß Gräfe…"); die vollen Namen
  stehen im btv.de-Widget zwischen den Ergebnis-Spalten und dem Gastverein.
- Der Spielort kann **wörtlich der Heimverein** sein (Gräfelfing spielt in Gräfelfing). Beim Parsen
  des Widgets deshalb erst den **Gast aus dem PDF** festhalten und den Spielort als „die andere
  Zeile" bestimmen — sonst vertauschen sich beide.
- **Der vereinsweite `ResultReportFOP` deckt die Winterrunde nicht ab.** Ein Durchprobieren der
  `season`-IDs (18106–18420) fand nur Sommer-2026-Reports; die Winter-Saison-ID ist auf diesem Weg
  nicht zu finden. Die sieben Gruppen-Reports oben sind die Datenbasis.
- **Format: 4 Einzel + 2 Doppel** in *allen* Winter-Ligen, von der Bayernliga bis zur Südliga
  (geprüft am Blanko-Spielbericht, nu.Dokument 011d). In `team-format.ts` sind die `w27-*`-Ids
  darum durchgängig `"4er"`. *(Die alten `w-*`-Ids aus Winter 2025/26 stehen dort noch auf `"6er"`
  — folgenlos, weil in jener Saison jede Begegnung ein Endergebnis hat und „Ergebnis eintragen"
  deshalb gar nicht erscheint.)*
- **Neue `groupid` finden:** siehe „Meldelisten" weiter unten — im Widget
  `btv-prod.burdadigitalsystems.de/btvteams/?clubnr=02467` zuerst so oft **„MEHR LADEN"** klicken,
  bis der Button verschwindet (sonst fehlen Mannschaften), dann `window.open` überschreiben und die
  **„Tabelle/Spielplan [PDF]"**-Elemente klicken.

### Eine Saison anlegen

Sobald der BTV die Termine der nächsten Runde veröffentlicht hat, macht das Skript die Arbeit:

```bash
npm run season:new -- --discover-only                                  # nur ansehen, was gelistet ist
npm run season:new -- --id sommer-27 --label "Sommer 2027" --layout summer
```

Es öffnet das Vereins-Widget (klickt „MEHR LADEN" bis zum Ende), fängt die groupids ab, zieht je
Gruppe den Spielplan-Report, ergänzt die Spielorte aus dem Widget — im PDF sind die Hallennamen
abgeschnitten — und schreibt eine fertige `src/data/<id>.ts`: Teams, Kategorien, Tabellen auf 0:0,
Begegnungen auf `"open"`, Monate und Monatsfarben. Am Ende druckt es die Schnipsel für die fünf
Stellen, die es nicht selbst setzen kann:

1. `scripts/seasons.mjs` — Saison-Block **nach vorn** (fertig ausgegeben, inkl. groupids).
2. `SeasonId` in `src/types.ts` erweitern.
3. `src/data/seasons.ts` — **die laufende Runde nach vorn**, `SEASONS[0]` ist die Vorauswahl.
4. Eintrag in der Registry `src/data/season-data.ts` (`supportsPdf` nur für die Sommerrunde, weil
   `pdf-export.ts` deren Monatsfarben kennt).
5. `team-format.ts` um die neuen Konkurrenz-Ids ergänzen, sonst gilt still `"6er"`.

Danach `npm run season` — steht die neue Runde vorn, ziehen Crawler, Generator und Prüfskript ab
sofort auf sie. **Gegenlesen**, was das Skript nicht wissen kann: Das Widget nennt zweite
Mannschaften oft nur „Herren 30"; die römische Ziffer leitet das Skript aus dem Vereinsnamen ab
(„TC Pliening II") und meldet, wenn ein Name doppelt bleibt. Auch `layout` (Sommer = Ergebnisse nur
in der Kreuztabelle) und `teamSize` je Gruppe gegen den Blanko-Spielbericht prüfen.

App-Komponenten müssen **nicht** angefasst werden: `App.tsx` und `CalendarDownloads.tsx`
lesen alles aus der Registry. Die gespeicherte Filter-Auswahl liegt seit Winter 2026/27 als
`{ teams: { <seasonId>: [...] }, homeOnly }` im `localStorage`; die alte Fassung mit
`summer`/`winter` wird beim Laden weiterhin übernommen, neue Saisons starten mit allen
Konkurrenzen an.

### Welche Saison ziehen die Skripte?

Keines der Werkzeuge fragt danach — `scripts/seasons.mjs` liest die eingetragenen Spieltermine und
wählt die Runde, in deren Zeitraum das heutige Datum fällt (bzw. die in weniger als 60 Tagen
beginnt oder zuletzt endete). Im Übergang zwischen zwei Runden nennt es die zweite Kandidatin dazu.

```
$ npm run season
→ winter-2627   Winter 2026/27   2026-10-10 – 2027-03-20  ( 34 Begegnungen)  7 Gruppen, Layout winter
  sommer-26     Sommer 2026      2026-05-02 – 2026-09-06  (114 Begegnungen)  18 Gruppen, Layout summer
  winter-2526   Winter 2025/26   2025-10-04 – 2026-03-28  ( 33 Begegnungen)  0 Gruppen, Layout winter

Saison: Winter 2026/27 (winter-2627) — startet in 31 Tagen; 2026-10-10 – 2027-03-20, 34 Begegnungen
        Hinweis: Sommer 2026 endete vor 3 Tagen — Nachlese mit --season sommer-26
```

Jedes Skript nennt beim Start die Saison, auf die es wirkt, und lässt sich mit `--season <id>`
umlenken. `layout` entscheidet, wie Ergebnisse gespeichert sind: `"summer"` nur in der
Kreuztabelle (der Spielplan `matches.ts` kennt bloß Termine), `"winter"` zusätzlich an jeder
Begegnung (`mp`/`sets`/`games`/`status`) — `gen:standings` schreibt beides, `check` vergleicht sie.

### Mixed-Runde (Gr. 074) — Sonderfall

Seit 05.08.2026 ist die **Mixed-Mannschaft** (`mixed`, „Spielebene B · Gr. 074") in Sommer 2026 mit
aufgenommen. Sie gehört zur **Südbayern Mixed-Runde**, die **nach** der Sommerrunde läuft
(Spieltage **01.08.–27.09.2026**) und deshalb ein paar Besonderheiten hat:

- **Eigene Quelle:** Der vereinsweite `ResultReportFOP` deckt sie **nicht** ab. Datenbasis ist der
  Gruppen-Report **„Tabelle und Spielplan"** (`nu.Dokument 013`) der Gruppe 074 — er enthält Tabelle
  **und** Spielplan, aber **keine Kreuztabelle**; die `crossResults` werden aus den Spielplan-Ergebnissen
  abgeleitet (alles Ungespielte `"0:0"`).
- **Format:** 2 Herren-Einzel + 2 Damen-Einzel + 2 Mixed-Doppel = 6 Matches → in `team-format.ts` als
  `"4er"` geführt (Einzel 1–4, Doppel 7–8), damit Positions-Logik und Spielberichte passen.
- **August/September** sind in `MONTHS`/`MONTH_COLORS` (`src/data/constants.ts`) und in den
  Druckfarben von `src/utils/pdf-export.ts` ergänzt (Violett bzw. Türkis), sonst blieben die
  Monatsköpfe im Spielplan farb- und namenlos.
- **Spielbericht-PDFs ohne Meeting-ID:** Die Mixed-Berichte (`nu.Dokument 011d`) nennen im Kopf nur
  eine gruppeninterne **„Spielbericht (Nr. n)"**, keine Meeting-ID. Schlüssel in
  `spielberichte.ts` daher **`SB_mx074n<Nr>`** statt `SB_<meetingID>`.
- **Stand 07.09.2026 (letzter Abgleich):** Alle **zehn** bisher gespielten Begegnungen der Gruppe sind
  **mit Spielbericht** erfasst. TC Pliening hat seine **fünf** Begegnungen komplett: Kirchheim **4:2**,
  Haar **2:4** (A), Feldkirchen **4:2**, **Forstern 6:0** (30.08., H) und **Markt Schwaben 5:1**
  (06.09., A) — damit **Pliening 1.** (8:2, 21:9) vor Haar (7:1). Offen bleiben nur noch Begegnungen
  **ohne Pliening** (12.09.–27.09., mehrfach verlegt); sie stehen in der Kreuztabelle als `"0:0"`.
  Die Mixed-Berichte haben inzwischen Meeting-IDs (z. B. Nr. 5 = meeting 12927839) — die
  Druckversion-Links stehen im Spielbericht-Modal des btv.de-Widgets (s. u.).
- **Meldelisten:** siehe eigenen Abschnitt „Meldelisten" weiter unten — auch die Mixed-Vereine
  sind dort erfasst (Herren und Damen separat nummeriert, z. B. Markt Schwaben 35 H + 23 D).

**Datenstand (Tabellen-Abgleich 07.09.2026): Sommer 2026 vollständig.** Alle 18 Konkurrenzen sind mit
Tabelle, Kreuztabelle, Spielberichten und Meldelisten erfasst — 407 Berichte, 3.198 Einzel/Doppel,
132 Meldelisten mit 4.238 Spielern. `node scripts/check-data.mjs` meldet: von 816
Kreuztabellen-Zellen mit Ergebnis haben **814 einen passenden Spielbericht**, 0 Abweichungen. Die
zwei Ausnahmen sind bekannt und korrekt so:

- **Gr. 315 Markt Schwaben–Forstinning 6:3** (2 Zellen): Forstinning ist zurückgezogen, nuLiga liefert
  den Bericht nicht mehr aus — das Tabellen-Ergebnis bleibt.

Erledigt: Die früher hier dokumentierte Abweichung **Gr. 043 SU Schloßberg–Grün-Gold** (Tabelle 1:3
gegen gespielte 2:7) besteht nicht mehr — der BTV führt inzwischen 2:7, `check-data` meldet 0
Abweichungen.

Ebenfalls erwartbar: **Midcourt U10 (Gr. 870)** hat keine Meldelisten (s. o.), und rund 0,5 % der
Spieler-Nennungen (43 von 8.269) stehen nicht auf der Meldeliste ihrer Mannschaft — das sind
Ersatzspieler aus anderen Mannschaften des Vereins und erscheinen unter „Weitere Einsätze"
(`node scripts/check-names.mjs`). **Für den TC Pliening ist die Saison damit komplett** — auch die
Mixed-Runde. In Gr. 074 laufen nur noch Begegnungen ohne Pliening (12.09.–27.09.), die beim
nächsten Abgleich in die Kreuztabelle der Gruppe nachrücken.

### Tabellen → `src/data/summer-2026.ts` (`SUMMER_STANDINGS`)

**`SUMMER_STANDINGS_STAND`** (bzw. `WINTER_STANDINGS_STAND` in `winter-2526.ts`) ist das Datum des
letzten BTV-Abgleichs und wird in der App über den Tabellen als „BTV-Stand" angezeigt.
`generate-standings.mjs --write` setzt es automatisch auf das Tagesdatum; bei Hand-Änderungen mitpflegen.
Verlegte Begegnungen im Spielplan (`matches.ts`) auf das tatsächliche Spieldatum aus dem
Spielbericht setzen, sonst steht das Ergebnis am falschen Wochenende.

Quelle: **eine** PDF mit allen Ligen, „Ergebnistabellen gesamt":
`https://btv.liga.nu/.../nuDokument?dokument=ResultReportFOP&type=full&club=22844&season=18103`

Pro Liga ein `LeagueStandings`-Objekt; `entries` in **Rang-Reihenfolge**. `crossResults[i]` = Ergebnis der Zeilen-Mannschaft gegen die Mannschaft mit `rank = i+1` (`"***"` = Diagonale, `"0:0"` = noch nicht gespielt → „n.a."); Array-Länge = Mannschaftszahl. Werte **1:1** übernehmen — auch bei zurückgezogenen Teams, wo offizielle Matchpunkte von der Kreuztabelle abweichen. Erfasst sind die 13 Herren-/Damen-Ligen (Jugend bewusst nicht). `ownRank`/`isOwnClub` zeigen auf den TC-Pliening-Eintrag.

### Spielberichte (Kreuztabellen-Detailansicht) → `public/data/groups/<saison>/<liga>.json`

**AUTO-GENERIERT — nicht von Hand editieren** (bis 08.10.2026 `src/data/spielberichte-crawled.ts`
im Bundle, seitdem JSON je Gruppe, siehe „Woher die Daten kommen"). Seit 16.08.2026 sind **alle** Begegnungen aller 18 Konkurrenzen erfasst (Stand 07.09.2026: **407 Berichte, 3.198 Einzel/Doppel**); `src/data/spielberichte.ts` ist nur noch der Lookup drumherum (`getSpielbericht`, `getAllSpielberichte`). Die früher handgepflegten Berichte sind entfallen — der Crawl deckt sie alle ab (117/117 identisch bis auf Länderkürzel-Schreibweise und zwei Namen, die nuLiga inzwischen korrigiert hat).

```bash
npm run crawl:spielberichte          # alle Gruppen (~45 min) -> scripts/.spielberichte-cache.json
npm run crawl:spielberichte -- 292   # nur eine Gruppe; --force verwirft deren Cache
npm run gen:spielberichte            # Caches + Bestand -> public/data (generate-data.mjs, Sekunden)
node scripts/verify-parser.mjs       # Parser gegen vorhandene Daten diffen
node scripts/check-data.mjs          # Tabellen <-> Berichte <-> Meldelisten prüfen
```

Crawl und Parsing sind getrennt: am Parser (`scripts/parse-spielbericht.mjs`) kann man iterieren, ohne erneut zu crawlen. Seit 10.09.2026 liegen **alle Saisons** in der Datei (Feld `season`, dazu `teamLabel` = Konkurrenz des TC Pliening); der Generator führt alle `scripts/.spielberichte-cache-<id>.json` zusammen und übernimmt Ligen ohne Cache aus dem Bestand. `getSpielbericht(season, league, clubA, clubB)` braucht die Saison. Datenkonventionen (Parser hält sie ein):

- `league` / `homeClub` / `awayClub` müssen **exakt** den Strings in `summer-2026.ts` entsprechen (Lookup ist richtungsunabhängig — eine Begegnung steht in 2 Spiegel-Zellen der Kreuztabelle).
- Einzel-Spieler: `"Nachname, Vorname [LÄNDERKÜRZEL≠GER] (Meldeposition, LKx,x)"` — Meldeposition = Spalte „Nr. laut Meldeliste"; `GER` weglassen. Doppel: `"Nachname, Vorname [NAT] / …"` ohne LK.
- **`(w.o.)` gehört VOR die Klammer** (`"Name (w.o.) (23, LK7,2)"`): `src/utils/spielbericht.ts` erwartet `(Position, LK…)` am Zeilenende, sonst fehlen Position und LK.
- `position`: Einzel 1–6, Doppel 7–9 (4er-Ligen: Einzel 1–4, Doppel 7–8).
- `sets`: Liste von `[heim, gast]`; ein 3. Eintrag ist der Match-Tiebreak. Nicht gespielte Sätze fehlen im Modal und bleiben weg; reiner Walkover → `sets: []`.
- Unbenannte/abwesende Spieler („nicht anwesend k.A.*", „unbekannt / wird nachgenannt") → `"— (w.o.)"` bzw. `"—"`.
- **Endstand = offizielles Ergebnis aus dem Spielplan**, auch wenn die Summe der Matchsiege abweicht: bei Verstößen wertet der Spielleiter Matches um (z. B. Strafwertung aller Doppel nach WO §60.1). Der Generator meldet solche Fälle als HINWEIS.

### Meldelisten (Spielerlisten) → `public/data/groups/<saison>/<liga>.json` (Feld `rosters`)

**AUTO-GENERIERT — nicht von Hand editieren** (bis 08.10.2026 `src/data/meldelisten.ts` im
Bundle). Neu erzeugen mit:

```bash
npm run crawl:meldelisten                      # alle Gruppen der laufenden Saison
npm run crawl:meldelisten -- 074               # nur passende Gruppe(n) (Filter auf leagueName/groupid)
npm run crawl:meldelisten -- --season sommer-26   # andere Saison
npm run gen:meldelisten                        # nur neu schreiben (aus allen Saison-Caches + Bestand)
```

Der Crawler schreibt je Saison einen eigenen Cache (`scripts/.meldelisten-cache-<id>.json`) und
ruft danach `generate-meldelisten.mjs` (= `generate-data.mjs`), das alle Caches zusammenführt und
Mannschaften ohne Cache aus dem Bestand übernimmt (`--no-gen` lässt das aus, für parallele Läufe).
In der App: `getMeldeliste(group, club)` auf der nachgeladenen Gruppendatei (`useGroup`).

Der Crawler (`scripts/crawl-meldelisten.mjs`, braucht Google Chrome, Pfad via `CHROME_PATH`
überschreibbar) holt die Listen aus den **btv.de-Mannschaftsportraits**. Stand 09.10.2026 (nach
dem Voll-Crawl der Gegner): **4.571 Mannschaften, 178.291 Meldeplätze** über fünf Saisons —
Sommer 25 1.541, Sommer 26 1.507, Winter 24/25 698, Winter 25/26 784, **Winter 26/27 41**
(alle sieben TCP-Gruppen; vorläufige Meldungen seit 16.09.2026, am 10.09. waren die Listen beim
BTV noch leer). Meldeplätze, nicht Personen: wer in mehreren Mannschaften gemeldet ist, zählt
mehrfach. Die Gruppen stehen
je Saison in **`scripts/seasons.mjs`** (`groupid`, `leagueName`, `mode` herren/damen/mixed,
`teamSize` 9 oder 6); dieselbe Registry nutzen Spielbericht-Crawler, Generator und Prüfskript.

Ausnahme: **Midcourt U10 (Gr. 870)** hat in nuLiga keine namentliche Meldeliste (keine LK in dieser
Altersklasse) — die sechs Mannschaften haben deshalb keine Meldeliste in der Gruppendatei und zeigen
in der App die klassische Spieler-Ansicht.

**groupid einer beliebigen Mannschaft finden:** auf der [Vereinsseite](https://www.btv.de/de/mein-verein/vereinsseite/tc-pliening.html)
steckt das Mannschafts-Widget in einem iframe von `btv-prod.burdadigitalsystems.de/btvteams/?clubnr=02467`.
Dort `window.open` überschreiben und die **„Tabelle/Spielplan [PDF]"**-Elemente klicken → die
abgefangene URL enthält `group=<id>` (vorher ggf. „MEHR LADEN" klicken). Alle TCP-Gruppen 2026:
004→2144934, 005→2139346, 043 SU→2165598, 103 SU→2165662, 023→2215909, 160→2216042, 292→2216174,
315→2219941, 355→2224597, 379→2216258, 404→2224594, 441→2216316, 488→2216367, 596→2216473,
638→2216513, 686→2216568, 870→2219939, Mixed 074→2244334.

**Stolperfallen (alle im Script behandelt — nicht „wegoptimieren"):**

- **Rang startet nicht bei 1.** Die Meldeliste einer **II./III. Mannschaft** ist ein Ausschnitt der
  vereinsweiten Liste und beginnt bei dem Rang, ab dem der Verein für diese Mannschaft meldet
  (Feldkirchen II ab **7**, Aschheim III ab **13**). Nur **Lückenlosigkeit** prüfen, nicht den Start.
- **Nations-Spalte fehlt** in manchen Portraits komplett (z. B. Gr. 004) → im Zeilen-Regex optional.
- **Nachmelde-Ränge „4a", „16b"** (nachträglich zwischen zwei Ränge eingereiht; seit 08.10.2026 beim
  Voll-Crawl großer Vereine wie Raschke Taufkirchen, TSV Haar, Lindau gesehen): gespeichert wird die
  Zahl, der Zusatz erlaubt denselben Rang zweimal in Folge — ohne ihn wäre das ein Rücksprung.
- **ZK-Pager bleibt stehen:** Nach dem Wechsel zur nächsten Mannschaft zeigt das Grid noch die alte
  Seite → vor dem Auslesen `a.z-paging-first` klicken, bis die erste Zeile passt.
- **Vereinslinks nur aus der Tabelle** oben holen: im Spielplan darunter stehen auch **Spielort**-Links
  („TC Kirchheim bei Mü."), die kein Portrait haben und ins Timeout laufen.
- **Frame wird detached**, sobald etwas schiefgeht → Seite (notfalls Browser) neu aufbauen und den
  Frame **neu holen**; der alte Handle bleibt sonst für den Rest des Laufs kaputt.
- **Cache:** Nach jeder Mannschaft wird der Saison-Cache `scripts/.meldelisten-cache-<saison>.json`
  geschrieben (gitignored). Ein Wiederanlauf überspringt fertige Mannschaften — Abbrüche kosten
  daher fast nichts. Cache löschen = kompletter Neu-Crawl der Saison (Winter 26/27: 41 Mannschaften
  in rund 20 Minuten); die übrigen Saisons und Gruppen ohne Cache übernimmt der Generator aus dem
  Bestand, es geht also nichts verloren.
- **Leere Listen bleiben im Cache kleben:** Der Crawler überspringt auch Mannschaften, die mit
  **0 Spielern** im Cache stehen, und kennt kein `--force`. Genau so blieben die Winter-26/27-Listen
  in dem Worktree, in dem der erste Crawl am 10.09. lief, leer: der BTV hatte noch nichts, und der
  Cache hielt die 41 leeren Einträge fest; am 16.09. kamen die vorläufigen Meldungen erst mit einem
  Crawl in einem frischen Worktree ohne diesen Cache. Vor dem Saisonstart und für Nachmeldungen deshalb den Cache
  der Saison löschen. (Der Wecker auf dem GitHub-Runner hat keinen Cache und holt immer frisch.)
- **Ein Timeout ist kein Fehler:** „Waiting failed: 25000ms exceeded" bei einer Mannschaft — das
  Skript baut die Seite neu auf und versucht es bis zu dreimal (am 16.09. bei TC Pliening II im
  zweiten Versuch erfolgreich). Erst eine Mannschaft, die nach drei Versuchen fehlt, ist ein Problem.
- **Vereinsnamen müssen exakt** den `club`-Strings in `summer-2026.ts` entsprechen; Abweichungen über
  `CLUB_ALIASES` im Script abfangen (z. B. „VfB Forstinning" → „VfB Forstinning (zurückgezogen)").
  Nach dem Crawl gegenprüfen, dass jede Tabellen-Mannschaft eine Meldeliste hat.

### Workflow

PDF(s) ziehen → **erst prüfen, ob `SB_<meetingID>` schon existiert** (gelieferte Link-Listen enthalten öfter bereits eingetragene oder doppelte Links → überspringen) → Daten eintragen → `npm run build` (`tsc -b` + `vite`) → **PR + `gh pr merge --squash`** (löst Deploy aus; seit 07.09.2026 **ohne Rückfrage**, siehe „Deployment"). Sanity-Checks: Summe der gewonnenen Einzel/Doppel = Endstand der Begegnung; Kreuztabellen-Wert = Mannschafts-Matchpunkte. Nach dem Deploy den live ausgelieferten Bundle-Hash prüfen (siehe „Stolperfalle" unten).

**Fehlende Spiele finden:** aktuellen Gesamt-Report (ResultReportFOP) ziehen und dessen Kreuztabellen gegen `SUMMER_STANDINGS` diffen — Zellen, die bei uns `"0:0"` sind und offiziell ein Ergebnis haben, fehlen. Die **Spieltage** von Fremd-Begegnungen stehen nicht im Gesamt-Report; sie folgen aber eindeutig aus der Rundenlogik (jede Paarung genau 1×, pro Spieltag jedes Team genau 1×) — Vorsicht bei **Nachholspielen** (Beispiel Gr. 292: Finsing–Philathlos, Termin 27.06., erst am 18.07. „abgeschlossen" und damit lange ohne Ergebnis im Report). Der Spielbericht-PDF-Kopf nennt immer den echten Termin.

**Rangfolge verbatim übernehmen**, auch wenn sie „falsch" aussieht: bei ungleicher Spielzahl (ungespielte Begegnungen) sortiert der BTV nach Punkt-**Quotient**, nicht -Summe — z. B. steht in Gr. 292 Finsing (6:2 aus 4) vor Pliening (5:3 aus 4).

### nuLiga-Zugriff: Was funktioniert (und was nicht)

- ✅ **PDF-Endpoints** (`nuDokument`) sind per `curl` erreichbar: `ResultReportFOP` (Gesamt-Tabellen), `MeetingReportFOP&meeting=<ID>` (Einzelbericht; `etag` optional) und `ScheduleReportFOP&group=<interne-Gruppen-ID>` („Tabelle und Spielplan" einer Gruppe, nu.Dokument 013 — die interne ID steht im `groupid`-Parameter der btv.de-Seite, z. B. 2244334 = Gr. 074). Voller Pfad: `https://btv.liga.nu/cgi-bin/WebObjects/nuLigaDokumentTENDE.woa/wa/nuDokument?...` (`-L` nötig, der Redirect hängt das `etag` an).
- ❌ `btv.liga.nu/...groupPage?...` und alle anderen nuLiga-**HTML**-Seiten leiten generisch auf das btv.de-Portal um.
- ✅ **Das btv.de-Widget ist doch scrapbar** (Korrektur der alten Notiz „nicht scrapbar"): Die Seite „Tabelle/Spielplan" (`tabelle-spielplan.html?groupid=<id>`) ist ein iframe auf `widget.btv.de/btvgroup/` (**ZK-Java-App**). Das Widget **direkt** aufzurufen liefert nur ein Fehlerbild, und plain-HTTP/`--dump-dom` bleibt leer (Inhalte kommen per ZK-AJAX). Mit **Puppeteer über die einbettende btv.de-Seite** funktioniert es headless: Cookiebot-Banner wegklicken („Alle ablehnen"/„Nur notwendige Cookies"/„OK" — Texte variieren, im Zweifel alle Kandidaten probieren), dann im `widget.btv.de`-Frame arbeiten.

### Spielberichte selbst crawlen (statt Links liefern zu lassen)

Seit 15.08.2026 müssen **keine MeetingReportFOP-Links mehr geliefert werden** — sie lassen sich aus dem Widget holen (das gilt auch für die Mixed-Runde, deren PDFs im Kopf nur „Spielbericht (Nr. n)" nennen):

1. btv.de-Gruppenseite mit Puppeteer laden, Consent wegklicken, `widget.btv.de`-Frame greifen.
2. Gespielte Begegnungen erkennt man an **`span.gb-status`** mit Text **„anzeigen"** (CSS macht daraus optisch „ANZEIGEN"; ein Text-Match auf Großschreibung schlägt fehl). Offene Begegnungen haben „OFFEN"/„Blanko-Spielbericht".
3. Klick darauf öffnet ein **Inline-Modal** (`.z-window`) mit dem **kompletten Spielbericht** — Einzel und Doppel mit Namen, Meldeposition, LK und allen Sätzen. `innerText` des Modals reicht zum Auswerten.
4. Im Modal `window.open` überschreiben und **„Druckversion [PDF]"** klicken → die abgefangene URL ist der `MeetingReportFOP&meeting=<ID>`-Link; damit bekommt man auch die **Meeting-ID** (und via PDF die offizielle „Spielbericht (Nr. n)").
5. Modal schließen (ZK-Close-Icon oder `Escape`), nächste Begegnung.

**Vollständigkeits-Check:** alle gecrawlten Meeting-IDs gegen die `SB_<meetingID>`-Konstanten in `spielberichte.ts` diffen — was fehlt, ist wirklich neu (Vorsicht: ein paar alte Begegnungen liegen als Papier-Spielbericht ohne Meeting-ID vor, z. B. Gr. 292 Nr. 6961/6962 — die tauchen im Diff auf, sind aber erfasst).

---

## Tooling

Vite + React 19 + TypeScript + Tailwind 4. `npm run dev` (Entwicklung), `npm run build`
(`tsc -b` + `vite build`), `npm run lint`, `npm run preview`. Die Tabellen-Ansicht und die
Spielbericht-Daten werden per `React.lazy` als eigene Chunks nachgeladen, damit der Spielplan
schnell startet.

**Es gibt keine automatisierten Tests** (kein Vitest/Jest, keine `*.test.ts`). Die Rolle der
Testsuite übernehmen vier andere Ebenen — Typen/Build (`npm run build`), Lint
(`npm run lint`), der **Daten-Konsistenzcheck** (`npm run check`, `-- --all` für alle
Saisons) und der **Browser-Smoke-Test** (headless Chrome, mobil). Was das im Einzelnen
prüft, steht in [docs/ARCHITEKTUR.md](docs/ARCHITEKTUR.md) („Prüfen statt testen").

## Deployment

Seit 2026-06-17 Auto-Deploy via GitHub Actions (`.github/workflows/deploy.yml`):
Push auf `main` → SSH zu Server web01 → Repo synchronisieren + `npm ci` + `npm run build` (Vite).

- Statische Site: nginx serviert `/var/www/tcp-spielplan.de/dist`, kein pm2/Server-Prozess.
- Repo-Secrets: `SERVER_IP`, `SERVER_USER`, `SSH_PRIVATE_KEY` (gemeinsamer Deploy-Key auf web01).
- Deploy nur via **PR-Merge** auf `main` (kein Direkt-Push).
- **Stehende Freigabe (07.09.2026):** Fertige, geprüfte Änderungen werden **ohne Rückfrage** gemergt
  und live genommen — vorher die Prüfungen des Repos laufen lassen, danach das ausgelieferte Bundle
  verifizieren (s. u.). Das gilt für alle Repositories von Thomas.
- Doku-Commits, die NICHT deployen sollen, mit `[skip ci]` in der Commit-Message versehen.
- **Zweiter Weg seit 10.09.2026:** der Wecker (`briefing.yml`) mergt seine Bot-PRs selbst und
  startet den Deploy per `workflow_dispatch` (Merges mit `GITHUB_TOKEN` lösen keinen
  push-Workflow aus). Bot-Commits enden auf `[bot]`.

### ⚠️ Stolperfalle „grüner Deploy, aber alter Code" (behoben 2026-06-18)

Der ursprüngliche Workflow lief `git pull origin main && npm install && npm run build && echo …`.
Problem: `npm install` verändert die `package-lock.json`; danach bricht `git pull` mit
„local changes would be overwritten" ab → der **alte** Code wird neu gebaut. Weil der
SSH-Step nur den Exit-Code des **letzten** Befehls (`echo`) auswertet, meldete GitHub Actions
trotzdem **success**. Folge: PR #8 (Spieler-Statistik) war gemergt, CI grün – aber nie live.

**Fix (jetzt im Workflow):**
- `set -euo pipefail` – echte Fehler schlagen rot durch statt still verschluckt zu werden.
- `git fetch origin main && git reset --hard origin/main` – harter Sync; verwirft lokale
  Änderungen. `.env`, `node_modules`, `dist` bleiben unberührt (gitignored).
- `npm ci` statt `npm install` – deterministisch, verändert `package-lock.json` nicht.
- Build-Check (`test -d dist/assets`).

**Lehre:** Grüner Deploy ≠ neuer Code live. Nach einem Deploy den live ausgelieferten
Bundle-Hash prüfen:
```bash
curl -s https://tcp-spielplan.de/ | grep -oE 'assets/index-[^"]+\.js'   # Hash kann - und _ enthalten
curl -s https://tcp-spielplan.de/assets/index-XXXX.js | grep -c <feature-string>
```
Dabei beachten: **Tabellen- und Spielbericht-Texte stehen nicht im Startbundle**, sondern in den
lazy geladenen Chunks (`StandingsView-*.js`, `SpielberichtDrawer-*.js`); **Spielberichte und
Meldelisten selbst** liegen seit 08.10.2026 gar nicht mehr im Bundle, sondern unter
`/data/groups/<saison>/<liga>.json` — dort greppen. Ein `grep` nach
„BTV-Stand" oder „LK-Profil" im Startbundle schlägt deshalb korrekt fehl.

### ⚠️ Stolperfalle „leere Seite im git-worktree" (lokales Testen)

**Seit 09.10.2026 entschärft:** Live-Scores sind standardmäßig aus und `src/lib/supabase.ts`
erzeugt den Client erst bei Zugriff — ein Build ohne `.env` läuft durch und rendert normal.
Die Falle gilt nur noch, wenn jemand `VITE_LIVE_SCORES=on` setzt und dann die Supabase-Werte
fehlen. Für den lokalen Test reicht:
```bash
npm run build && npm run preview -- --port 4317
```
Nützliche Selektoren für den Tabellen-Smoke-Test: Liga-Akkordeon = `button` mit Text `Gr. <NNN>`;
Kreuztabellen-Zellen = `button[title$="Spielbericht öffnen"]` (Anzahl = gespielte Begegnungen × 2).
Headless-Browser-Smoke-Test (Chrome via `puppeteer-core`, `npm i --no-save puppeteer-core`,
damit `package.json`/`package-lock.json` unberührt bleiben): prüfen, dass `button`-Elemente
gerendert werden und `localStorage["tcp-filter-prefs"]` nach „Auswahl speichern" gesetzt ist.

**Derselbe Smoke-Test läuft auch direkt gegen die Live-URL** (`https://tcp-spielplan.de/`) —
praktisch zur Nach-Deploy-Kontrolle, ganz ohne lokale `.env`/Build. Achtung Race: direkt
nach „Deploy erfolgreich" kann der erste Aufruf noch den alten Stand liefern — bei rotem
Ergebnis zuerst den Bundle-Hash prüfen (s. o.) und den Test einfach wiederholen.

**Mobil mitprüfen (die App ist mobil-erst).** Geräte emulieren statt nur Desktop-Viewport:
`page.setUserAgent(<iPhone-UA>)` + `page.setViewport({ width, height, isMobile: true, hasTouch: true })`
und mit **`elementHandle.tap()` statt `.click()`** interagieren (echte Touch-Events; deckt z. B.
das ⋯-Menü-Öffnen ab). Sinnvolle Viewports: **iPhone Air `420×912`** (das Gerät, auf dem die Seite
tatsächlich gelesen wird), iPhone 13 `390×844` und iPhone SE `375×667` (kleinster gängiger Screen). Zusätzlich auf **horizontalen Overflow** prüfen
(`document.documentElement.scrollWidth > clientWidth` muss `false` sein).
