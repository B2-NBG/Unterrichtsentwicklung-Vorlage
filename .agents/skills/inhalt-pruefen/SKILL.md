---
name: inhalt-pruefen
description: Prüft vorhandene Seiten auf Lösungen, Bewertung, Niveaus, Sprache und Lehrplan, nur als Bericht. Verwenden bei "Inhalt prüfen", "Seiten prüfen lassen", "Bestand prüfen", "stimmen die Lösungen".
---

# Inhalt vorhandener Seiten prüfen

Helfer (`werkzeuge.md`): `schuldaten-agent` (Lehrplanziele) und `inhalts-pruefer` (je Seite, nur lesend).

## Zuerst die Regeln
- **Nur Bericht:** Der Skill ändert keine Seite, keine Datei im Repo und committet nichts (`sprache.md`: Bestand nie von
  selbst umschreiben). Der Bericht liegt im Arbeitsordner, nie im Repo.
- **Lesen** darf der Skill alle Seiten in `Unterricht/`. Seiten anderer Teams prüft er nur, wenn die Lehrkraft den
  Bereich ausdrücklich nennt; ihre Befunde sind dann ein Hinweis für das andere Team, nie dort behoben. Seiten ohne
  Team-Zuordnung prüft er mit, wenn die Lehrkraft sie in den Umfang nimmt (Team "unbekannt").
- Schutz laut Schulprofil: **<!-- AUTO:schutz -->aus<!-- /AUTO:schutz -->**. Bei `aus` gibt es keine fremden Teams.
  Bei `teams` nennt `python .agents/gemeinsam/scripts/pruefen.py --rechte` (im Repo) die eigenen Teams, welche Klasse
  und welches Fach zu welchem Team gehören, steht in `.agents/gemeinsam/data/schutz.txt` (`Fach` geht vor `Klasse`,
  `schutz.md`).
- Lösungen stehen nur im Bericht an die Lehrkraft, nie im Chat außerhalb davon; das Lösungspasswort nie.

## Schritt 1 – Umfang klären (nur was fehlt)
Hat die Lehrkraft eine Seite oder einen Ordner genannt, gilt er. Sonst im **Auswahldialog** (`dialog.md`, nur Klasse,
Fach und Einheit, keine Vorlage, kein Beruf, keine Hilfsmittel) fragen, dazu "Umfang": eine Seite, ein Thema, eine
Einheit oder Klasse mit Fach (zuerst Bereiche der eigenen Teams). Alle Ordner darunter auflisten (nicht nur
`index.html` suchen, sonst fehlen Aktivitäten ohne Seite in der Liste "Übersprungen").
- **Überspringen** (im Bericht nur eine Zeile "Übersprungen: …" mit Grund): Anleitungen von Aktivitäten (Ordner mit den
  Präfixen aus `aktivitaeten.py`, z. B. `Test-`, `KI-Tutor-`, `Feedback-`, `Aufgabe-`), jede `Vorschau.html`, Dateien in
  `quellen/`, Übungs-Apps (`<script id="app-data">`) und freie Seiten ohne die Blöcke `<!-- Standardvorlage.html:`.
- Mehr als 20 prüfbare Seiten: erst fragen, mit Dauer (etwa 3 bis 5 Minuten je Seite, fünf gleichzeitig) und dem
  Hinweis, dass jede Seite einen eigenen Helfer braucht. Vorschlag: mit einer Einheit anfangen.
- Je Seite festhalten: Klasse, Fach (aus dem Pfad oder den Metas `klasse`/`fach`), Niveaus (`level`-Blöcke da oder "Ohne
  Niveaus"), Art (Testvorbereitung: Kommentar `<!-- Testvorbereitung`; Lernschritte: `kopf` `band`; sonst Schriftfeld)
  und **Lernpaket ja/nein** (ja, wenn der Kommentar `VERSIONEN:` nach `<title>` steht).

## Schritt 2 – Lehrplan
Je Fach und Jahrgangsstufe einmal den Helfer `schuldaten-agent` (Auftrag **Lehrplan**: Thema bzw. Themen, Fach, Klasse,
Beruf aus dem Schriftfeld der ersten Seite, entfällt bei allgemeinbildenden Fächern) aufrufen, jedes Mal frisch. Als
Thema den vollen Fachnamen aus `faecher.txt` und die Themen aller Seiten der Gruppe, damit ein Abruf alles abdeckt. Beim
Sammelnamen `ALLE` ohne Zahl keinen Lehrplan raten, "Lehrplan: ungeprüft (fach- und jahrgangsübergreifend)"; will die
Lehrkraft ihn weglassen: "Lehrplan: ungeprüft (auf Wunsch der Lehrkraft)". Seine Rückgabe schreibt die KI nach
`<Arbeitsordner>/inhalt-pruefen/lehrplan.md` (je Fach ein Abschnitt). Ist die Quelle nicht erreichbar, steht dort der
Vermerk.

## Schritt 3 – Prüfen
Je Seite den Helfer `inhalts-pruefer` mit: Seite, Klasse, Fach, Niveaus, "sprachlich schwach", falls die Lehrkraft das
sagt (`sprache.md`), Lehrplanziele als Datei `<Arbeitsordner>/inhalt-pruefen/lehrplan.md` (oder Vermerk), Arbeitsordner
`<Arbeitsordner>/inhalt-pruefen/<Thema>` (`<Thema>` = Ordnername der Seite) und den Satz **"Bestand: jeder Text gilt als
Text der Lehrkraft"** (Sprache meldet der Prüfer darum unter "Entscheidet", nicht unter "Muss"). Originale gibt es im
Bestand meist nicht: dann den Satz "Kein Original, Aufgabe, Lösung und Bewertung miteinander vergleichen". Liegen in
`quellen/` des Themas Aufgabenblatt oder Musterlösung, gibst du sie mit. Testvorbereitung: vorher `python
.agents/skills/baue-testvorbereitung/scripts/thema-test.py <Seite> --beispiele
<Arbeitsordner>/inhalt-pruefen/<Thema>/beispiele.json`. Höchstens fünf Helfer gleichzeitig. Bricht einer ab, ihn einmal
neu starten, sonst im Bericht "nicht geprüft".

## Schritt 4 – Bericht
Eine Datei `<Arbeitsordner>/inhalt-pruefen/bericht.md`:
1. Kopf: Umfang, Datum, Lehrplanquellen mit Stand, Zahl der Seiten.
2. Übersicht als Tabelle: Seite | Muss | Entscheidet | Wünschenswert | Lernpaket (ja/nein) | Team (eigenes, anderes oder
   "unbekannt", wenn `--rechte` oder `schutz.txt` es nicht sagen). Gezählt werden die obersten Punkte jeder Liste, die
   Teilliste "Sprache" als ein Punkt. Sortiert: Seiten mit "Muss" und Lernpaket zuerst (dort kostet ein Fehler heute
   Punkte).
3. Je Seite die drei Listen des Prüfers, unverändert übernommen (Überschriften eine Ebene tiefer, auch sein "Ohne Befund
   geprüft", ohne es zu zählen).

Der Lehrkraft im Chat die Übersicht zeigen (nur Zahlen und die Muss-Befunde in je einem Satz, ohne Lösungen), dazu den
Pfad zum Bericht. Ohne Befunde: "keine Befunde" je Seite, nichts erfinden.

## Schritt 5 – Danach (nur auf Wunsch)
- **Beheben** ist ein eigener Auftrag, Seite für Seite, nach Ja der Lehrkraft und nur an Seiten, die ihr Team ändern
  darf (`schutz.md`). Texte der Lehrkraft nur nach ihrem Ja. Danach `seite-pruefen.py`. Trägt die Seite eine Version
  (Lernpaket), braucht jede Änderung eine neue Paket-Version (`build-scorm.py --source <Kapitelordner> --aenderung "…"`,
  Skill `baue-lernpaket`; sonst bricht `pruefen.py` ab; ändern sich `data-k` oder die Zahl bewerteter Aufgaben, wird es
  eine Hauptversion, dann warnen), und vor dem Push gilt "Lernpaket betroffen" aus `abschluss.md`.
- **Notizbuch:** Auf Wunsch die Muss- und Entscheidet-Befunde nach dem Skill `notizen`, je Seite ein Eintrag: eigene
  Seiten ins Notizbuch des eigenen Teams; für ein fremdes Team nie in dessen Notizbuch, sondern als Eintrag "Bitte an
  das Team <Teamname>: …" ins gemeinsame (oder als Text zum Weitergeben). Bei Schutz `aus` alles ins gemeinsame. Meldet
  `--rechte` "Login: unbekannt", keine Notiz schreiben, sondern den Text zum Weitergeben geben.
