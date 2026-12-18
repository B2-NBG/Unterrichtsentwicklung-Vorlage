---
name: baue-e-learning
description: Baut aus PDFs (Aufgabenblatt, Musterlösung) ein E-Learning nach Standardvorlage.html, baut HTML auf die Vorlage um oder arbeitet ein neueres Skript ein. Verwenden bei E-Learning aus PDFs oder HTML, Umbau, neuem Skript.
---

# PDF oder HTML in ein E-Learning nach Vorlage umwandeln

Du baust aus Unterrichtsmaterial ein E-Learning, das genauso aussieht und funktioniert wie jedes andere Dokument aus der gewählten Vorlage (Aufgaben mit Eingabefeldern, PDF-Export, Hell/Dunkel, Lösungssperre). Das fertige Ergebnis kann danach mit dem Skill **baue-lernpaket** zu einem SCORM-Paket werden.

**Das Grundgerüst (Stil und Script der Vorlage) bleibt unverändert.** `neue-seite.py` legt die Seite aus `Standardvorlage.html` an (für Lernschritte mit `--kopf band`), du füllst Kopf und `<main>`. Interaktive Module aus dem Original (3D-Ansicht, Simulationen, Spiele) werden **übernommen, nicht weggelassen** (Schritt 4a). Bei **neuen E-Learnings aus PDFs** darfst du zusätzliches CSS und eigenes JavaScript schreiben, um Aufgaben interaktiv zu machen (Schritt 4b). Die Bausteine stehen in `bausteine.md`; `Standardvorlage.html` und `kern/*` nie mit dem Lesewerkzeug öffnen (nur kopieren, `seite.md`).

## Zwei Arbeitsweisen
- **A. Aus PDFs:** ein Aufgabenblatt (Schülerversion, zum Ausfüllen) und eine Musterlösung. Beide werden gelesen und zusammengeführt.
- **B. Aus bestehender HTML-Datei:** Inhalt übernehmen, in die Struktur der Vorlage umbauen.

**Quelle ist ein Arbeitsblatt aus baue-arbeitsblatt** (`NurLokal/Arbeitsblaetter/<Klasse>/<Fach>/<Einheit>/<Kapitel>/`
mit `index.html` und `loesung.html`, nur auf ausdrücklichen Wunsch der Lehrkraft): Arbeitsweise B mit diesen Abweichungen.
- Klasse, Fach, Einheit und Thema aus dem Pfad, Beruf und Hilfsmittel aus dem Schriftfeld übernehmen und im
  Auswahldialog nur bestätigen lassen. Vorlage ist `Standardvorlage.html`.
- Die Niveaus sind entschieden: übernehmen, keinen Einteilungsvorschlag (Fall B nur "so übernehmen" oder auf Wunsch "Ohne Niveaus").
- Ziel ist `Unterricht/<Klasse>/<Fach>/<Einheit>/<Kapitel>/` (ohne `-Arbeitsblatt`). Danach der normale Ablauf: Kern
  auslagern, Hash, Bewertung (`data-keys`, `data-ok`, …), `details.sol` aus den Lösungen in `loesung.html`,
  Bewertungshinweise in `section.answers`, interaktive Aufgaben nur auf Wunsch, Prüfung, Commit nach `abschluss.md`.
  Den Schalter `<meta name="bewertung" content="aus">` nicht übernehmen (im E-Learning zählen die Punkte).
- Die Dateien in `NurLokal/` bleiben unverändert.

## Eine Vorlage, zwei Layouts
- **Schriftfeld** (`Standardvorlage.html`): technisches Schriftfeld, eine lange Seite mit Schritten (Reitern) und Niveaus. Für Arbeitsblätter, Lernskripte, Übungen für eine Stunde.
- **Lernschritte** (`Standardvorlage.html` mit `<meta name="kopf" content="band">` vor `<title>`): Schritt-Leiste (Reiter mit Text), ein überschaubarer Abschnitt je Schritt (höchstens 2 Rechenaufgaben), Phasen mit Timer, Ergebnis-Seite (Beispiele: Seiten mit `content="band"` in `Unterricht/`). Für Unterrichtsfolgen über mehrere Stunden. Bis 06.12.2026 hieß das `Allgemeinbildung.html`.

Beide haben dieselben Funktionen (derselbe Kern). Alles hier gilt für beide, die Unterschiede stehen in Schritt 4c und Schritt 5.

**Vorlagen der Teams** (`Anpassungen/<Teamname>/vorlagen/<Name>.html`, Auswahl im Dialog, Regeln in `seite.md`): Eine Layout-Vorlage wird genauso kopiert und gefüllt wie die beiden oben, ihre Bausteine stehen im Kommentar am Anfang der Vorlage. Eine freie Vorlage hat keine Bewertung, keinen Leerdruck und keinen PDF-Export: Das vor dem Bau sagen und im Bericht nennen.

**Vorlage geändert?** Ablauf in `seite.md` (Abschnitt Vorlage). Markierte Bereiche nie von Hand ändern.

Annahme bei "Schülerlösung": gemeint ist das **Aufgabenblatt für die Schülerinnen und Schüler** (ohne Lösungen). Ist stattdessen eine **ausgefüllte Schülerarbeit** gemeint, frage nach, wofür sie gebraucht wird. Ausgefüllte Arbeiten werden nie als Vorgabewerte in das E-Learning übernommen.

## Teile dieses Skills
| Datei | Inhalt |
|---|---|
| `dialog.md` | Schritt 1: Auswahldialog für alle Skills (Vorlage, Klasse, Beruf, Fach · Einheit, Hilfsmittel, Niveaus, Sprachhilfen, Prüfversuche: `dialog-niveaus.md`), Listen, Ablageort |
| `bausteine.md` | Schritt 4: Bausteine der Vorlage, Regeln für Lösungsvorschläge, Bewertung, Punkte, Schlüssel, Modul-Attribute (4e) |
| `bausteine-interaktiv.md` | nur bei Bedarf: `<meta>`-Schalter (4f), gestufte Tipps, Reihenfolge-Aufgaben, interaktive Elemente, Einstiegs-Check |
| `lernschritte.md` | nur bei Lernschritten: Schritt 4c |
| `module-grafiken.md` | 4a Module übernehmen, 4b eigene Interaktivität, 4d Grafiken neu zeichnen und putzen |
| `druckfassung.md` | Leeres Arbeitsblatt: was die Vorlage automatisch macht, Tabellen auf A4, Prüfen |
| `druckfassung-interaktiv.md` | nur bei interaktiven Aufgaben: Papierfassungen (`.print-alt`, `.screen-only`), Katalog Bildschirm → Papier, Standbilder |
| `skript-uebernahme.md` | einen neueren Quelltext (z. B. ein Skript) in bestehende Kapitel übernehmen, Zuordnung SuS/Lös, Rückmeldung an den Ersteller |

Regeln für alle Skills in `.agents/gemeinsam/regeln/`: `ablage.md`, `seite.md`, `sprache.md`, `abschluss.md` (vor dem Bauen lesen).

Werkzeuge in `.agents/gemeinsam/scripts/`: `neue-seite.py` (neue Seite anlegen), `sync-vorlage.py` (Vorlagenblöcke und Schrift fürs Zeichnen einsetzen), `bauen.py` (Kern und Bilder auslagern, einzelne Datei bauen), `seite-pruefen.py` (Prüfung plus Browser-Test), `medien-einsetzen.py` (eingebettete Bilder auflisten, ablegen, einsetzen), `pw-hash.py` (nur die Lehrkraft führt es aus).

Helfer (`werkzeuge.md`): `skript-abgleicher` (je Seite einen Quelltext einarbeiten, parallel einsetzbar), `seiten-pruefer` (fertige Seite prüfen, nur lesend), `inhalts-pruefer` (Lösungen, Bewertung, Fachinhalt, Niveaus, Sprache, Lehrplan; nur lesend) und `schuldaten-agent` (Lehrplanziele für den Inhaltsprüfer).

**Fachregeln** (z. B. Technisches Zeichnen mit Schrift und Festlegungen): `faecher.md`.

## Schritt 1 – Angaben klären (nur was fehlt)
Ablauf, Fragen, Listen und Ablageort: **`dialog.md`** (vorher lesen). Fehlende Pfade (PDFs, HTML-Datei, Skript) im Chat fragen. Nach dem Einlesen nach Niveaus, Sprachhilfen und Prüfversuchen fragen (Fall B).
**Herkunft der Unterlagen** (PDF, Buchseite, Webseite) nach `quellen.md`: einmal fragen, wenn nicht gesagt (eigenes Material / Verlag oder Schulbuch / frei lizenziert mit Quelle / aus dem Netz); ohne Antwort wie Verlagsmaterial behandeln.

## Schritt 1b – Vorbilder suchen
Steht der Ablageort fest, mit Glob und Grep bis zu drei vorhandene Seiten (`index.html`) als Vorbild suchen, in dieser
Reihenfolge: gleiche Klasse und gleiches Fach (`Unterricht/<Klasse>/<Fach>/`), gleiches Fach in einer Nachbarklasse
desselben Berufs (gleicher Klassenstamm, andere Jahrgangsstufe), gleiches Stichwort im Thema (Ordnername oder `<title>`,
ohne Treffer auch der Oberbegriff, z. B. "Messen" für "Messschieber") in ganz `Unterricht/`. Seiten, die das Thema fachlich berühren, gehen vor; lesen darf die KI auch Seiten anderer Teams.
- **Übernehmen:** Fachbegriffe und ihre Schreibweise, Zuschnitt der Niveaus (was im Einsteigerniveau steht),
  Aufgabenformate, die die Klasse kennt, bei Lernschritten die Länge der Phasen.
- **Nicht übernehmen:** Aufgaben oder Texte wörtlich (nur nach Rückfrage bei der Lehrkraft); Bilder ohne passenden
  Eintrag in der `quellen/herkunft.txt` des Vorbilds (`quellen.md`); den Aufbau von Seiten, die nicht auf der aktuellen
  Vorlage stehen (ohne die Blöcke `<!-- Standardvorlage.html:… -->`, z. B. Übungs-Apps): von ihnen nur Begriffe.
- **Texte der Lehrkraft bleiben wörtlich:** Die Begriffe der Vorbilder gelten für das, was die KI selbst schreibt
  (Tipps, Merksätze, ergänzte Lösungsvorschläge, Überschriften). Weicht das Original davon ab, im Bericht nennen.
- Fasst die KI Regeln eines Vorbilds in einem eigenen Merke-Kasten zusammen und verweisen Tipps darauf, steht dort
  jede Angabe, die die Tipps brauchen.

## Schritt 2 – Einlesen
**PDFs:** mit dem Lesewerkzeug der KI seitenweise lesen (höchstens 20 Seiten pro Aufruf, `werkzeuge.md`).
- Meldet Read, dass `pdftoppm` fehlt: Poppler (enthält `pdftoppm`) muss auf diesem Rechner installiert sein. Sag das der Lehrkraft und biete als Ausweg an, den Text des PDFs hier einzufügen.
- Liefert eine Seite keinen Text (Scan, Foto): Das kann ich nicht zuverlässig lesen. Sag es und bitte um die Textfassung.
- Namen oder andere personenbezogene Daten im PDF: nicht übernehmen, durch "Schülerin oder Schüler A" ersetzen und die Lehrkraft erinnern (Datenschutz laut AGENTS.md).
- Verlag, Schulbuch oder Netz (`quellen.md`): Lernziel und Fachinhalt übernehmen, Aufgaben neu schreiben (andere Werte, anderer Betrieb, anderer Zusammenhang), keine Sätze wörtlich, keine Seite und kein Bild als Scan; Abbildungen nicht 1:1 nachzeichnen, sondern mit eigenen Maßen und eigener Gestaltung (4d). Gelbe Auszüge kommen nicht in die Seite.

**HTML (Arbeitsweise B):** Datei lesen (große Dateien in Teilen, Bilder als `data:`-Adressen nicht ausgeben; zum Ansehen auspacken, siehe Schritt 4d). Das Original wird nie verändert.

## Schritt 3 – Zusammenführen (Arbeitsweise A)
1. Aus dem Aufgabenblatt eine Liste bauen: Aufgabennummer, Titel, Aufgabentext, Punkte/Hinweise, Abbildungen, Antwortart.
2. Aus der Musterlösung zu jeder Aufgabe die Lösung, den Lösungsweg und die Bewertungshinweise.
3. Über die Aufgabennummer zuordnen. Melde der Lehrkraft am Ende: Aufgaben ohne Lösung, Lösungen ohne Aufgabe, abweichende Nummerierung. Nichts erfinden: Fehlt eine Lösung, gilt die Regel **Lösungsvorschläge** in Schritt 4 (nur Aussagen mit Quelle, bei Meinungsaufgaben nur Vergleichskriterien; für eine Fundstelle darfst du ohne Rückfrage im Web suchen). Lässt sich keine Quelle finden, keinen Vorschlag schreiben und darauf hinweisen.

## Schritt 4 – Umbau in Bausteine der Vorlage
- Bausteine, Lösungsvorschläge, Bewertung (`data-ok`, `data-keys`, `data-score`), Rechenaufgaben mit Rechenblatt, Punkte (`data-gewicht`), Speicherschlüssel (`data-k`), Abbildungen, Formeln: **`bausteine.md`**.
- Lernschritte (Schritte, Phasen, Karten): **`lernschritte.md`**.
- Gestufte Tipps, Reihenfolge-Aufgaben, interaktive Elemente, `<meta>`-Schalter: **`bausteine-interaktiv.md`** (nur wenn die Seite sie braucht).
- Modul-Attribute (Pflicht an jeder Aufgabe), Schritt-Reiter und Zurück/Weiter, Sprunglinks: **`bausteine.md`, Schritt 4e**.
- Interaktive Module übernehmen (4a), eigene Interaktivität bei neuen E-Learnings (4b), alte Grafiken neu zeichnen oder putzen (4d): **`module-grafiken.md`**.
- **Jede Aufgabe muss sich auf Papier lösen lassen** (leeres Arbeitsblatt): Interaktive Teile bekommen `screen-only` und eine Papierfassung `div.print-alt` nach dem Katalog in **`druckfassung-interaktiv.md`**, Textfelder genug Schreiblinien (`data-zeilen`).
- Neuerer Quelltext für vorhandene Kapitel (z. B. ein Skript für mehrere Kapitel): **`skript-uebernahme.md`**.

## Schritt 5 – Bauen
Vorgehen nach `seite.md`:
1. Seite anlegen: `python .agents/gemeinsam/scripts/neue-seite.py "<Thema-Ordner>"` (bei Lernschritten `--kopf band`, Technisches Zeichnen `--zeichnen`); Vorlage eines Teams nach `seite.md` (Abschnitt Vorlage).
2. `<title>`, Schriftfeld (Titel, Untertitel, Beruf, Ausbildungsjahr, Lernfeld · Blockwoche, Hilfsmittel) füllen. Der `<title>` ergibt auch den Namen der PDF-Datei ("Als PDF speichern"): Bei Kapiteln `<Kapitel> – <Thema> – <Titel im Schriftfeld>`, z. B. `Werkstück 4 – Formelemente, Bemaßung und Oberflächen – Technisches Zeichnen 1`; der Titel aus dem Schriftfeld am Ende entfällt im Dateinamen. Name-Zelle und `<span class="ver">` bleiben, wie sie sind (`seite.md`). Bei Lernschritten statt "Benennung" die Zeile über dem Titel füllen (z. B. `Ethik · 10. Klasse · <Kurzname der Schule>`, `schule.txt`); das Logo setzt `sync-vorlage.py` ein.
3. Lösungssperre: Den Hash setzt `neue-seite.py` (sonst nach `seite.md`; nie ein Passwort im Klartext oder im Chat). Übernommene Module mit eigener Passwortabfrage prüfen ebenfalls gegen diesen Hash.
4. `<main>` mit den Bausteinen aus Schritt 4 füllen.
5. Speichern als **`Unterricht/<Klasse>/<Fach>/<Einheit>/<Kapitel>/index.html`** (z. B. `Unterricht/MUSTER10/LF1/BW1/Beispiel-Messen-mit-dem-Messschieber/index.html`, siehe Schritt 1). Der Ordner ist direkt als Quelle für baue-lernpaket geeignet. Bilder stehen als `data:`-Adressen in der Seite; `bauen.py --bilder <Seite> --schreiben` legt sie als Dateien in `bilder/` ab (`seite.md`). Nur große Medien (Video, 3D-Modell) liegen als Datei im selben Ordner.
6. Herkunft: `quellen/herkunft.txt` legt `neue-seite.py` an (sonst `python .agents/gemeinsam/scripts/herkunft.py --anlegen "<Thema-Ordner>"`), dann darin `quellen/herkunft.txt` jede `?` ausfüllen (Zeile `Seite` und je Bild Quelle, Lizenz, Ampel; mit KI Erstelltes so benennen, `quellen.md`). Beim Umbau einer vorhandenen Seite ebenso, soweit die Herkunft bekannt ist; Unbekanntes im Bericht nennen. **Keine Quellenangabe am Seitenende** (kein `<footer>` mit „Grundlage: …“ oder „Quellen“, auch nicht aus dem Original übernehmen): Die Herkunft steht nur in `herkunft.txt`. Sichtbar beim Inhalt bleiben nur Pflichtangaben (CC BY, `quellen.md`).

## Schritt 6 – Prüfen (Pflicht)
1. `python .agents/gemeinsam/scripts/seite-pruefen.py <Seite> --arbeitsordner <Arbeitsordner>/pruefen` (Prüfung aus `abschluss.md` plus Browser-Test). Screenshot und Leerdruck ansehen (PDF-Seiten im Arbeitsordner mit pypdfium2 in Bilder umwandeln, sonst `pdftoppm -png -r 100 <pdf> <name>` aus Poppler). Hinweise beheben oder im Bericht nennen.
2. **Vollständigkeit:** Anzahl der Aufgaben im HTML = Anzahl im Original. Jede zugeordnete Lösung steht in einer Aufgabe oder in `section.answers`.
3. **Lösungen verborgen:** Mit Grep prüfen, dass in `<main>` keine Lösungstexte außerhalb von `details.sol`, `section.answers`, `.sol-only` stehen (Stichproben mit markanten Lösungswörtern).
4. **Eingabefelder:** Jede Aufgabe mit Antwort hat ein Feld, jedes `<select>` beginnt mit leerer Option, kein Feld hat einen Vorgabewert, jedes Feld hat einen eigenen `data-k` (kein Schlüssel doppelt).
5. **Niveaus:** Jede Aufgabe liegt in einem `level`-Block (außer die Lehrkraft hat "Ohne Niveaus" gewählt).
6. **Nur Lernschritte:** Schrittnummern in den Überschriften lückenlos, letzter Schritt ist `section.step.result` mit `#stepResult`, jede `phasebar` hat ein gültiges `data-form`, kein `<h3>` in `.teacher`/`.sol-only`. Im Headless-Browser einmal durch alle Schritte klicken (Leiste und Weiter).
7. **Abbildungen:** Jede neue Fassung neben dem Original ansehen (Vergleich aus Schritt 4d). Jedes Maß, Symbol und jede Beschriftung des Originals einzeln abhaken. Nichts ist abgeschnitten oder überdeckt, keine Lösung steht im Bild oder im `alt`, kein Scan steht ungeputzt in der Seite.
8. **Leerdruck:** Jede Aufgabe ist auf Papier lösbar (`druckfassung.md`, Abschnitt 6).
9. **Inhalt:** Zuerst holt der Helfer `schuldaten-agent` (Auftrag **Lehrplan**: Thema, Fach, Klasse bzw. Jahrgangsstufe,
   Beruf) die Lehrplanziele, jedes Mal frisch. Dann prüft der Helfer `inhalts-pruefer` die Seite, parallel zum
   `seiten-pruefer` aus Punkt 1. Er bekommt Seite, Klasse, Fach, Niveaus, die Originale, die Lehrplanziele (oder "Quelle
   nicht erreichbar") und `<Arbeitsordner>/inhalt`. "Muss korrigiert werden" beheben und den Inhaltsprüfer erneut laufen
   lassen, höchstens drei Runden; was danach bleibt (meist Grenzfälle der `data-keys` wie Verneinungen oder vertauschte
   Zuordnungen), kommt unter "Entscheidet die Lehrkraft" in den Bericht. Texte der Lehrkraft nie von selbst ändern.
Fehler beheben, erneut prüfen, dann in einer Zeile sagen, welche Prüfungen bestanden sind.

## Schritt 7 – Abschluss
Kurz und konkret:
- Öffnen, Standardsatz und Commit-Frage nach `abschluss.md`.
- **Vorbilder:** "Vorbilder: <Pfade>, übernommen: …" (Begriffe, Niveaus, Formate) oder "kein Vorbild gefunden".
- Welches Layout (Schriftfeld oder Lernschritte) und was übernommen wurde (Anzahl Aufgaben, Niveaus, Lösungen verknüpft; bei Lernschritten Anzahl Schritte und Minuten je Stunde).
- **Inhaltsprüfung:** was der Inhaltsprüfer gefunden hat und behoben ist (je Punkt eine Zeile), was die Lehrkraft
  entscheiden muss (Liste "Entscheidet die Lehrkraft") und der Lehrplanabgleich mit Quelle oder "ungeprüft".
- **Lösungsvorschläge:** bei welchen Aufgaben ein Vorschlag mit Quelle steht, bei welchen nur Vergleichskriterien und welche keinen haben (Organisationsaufgaben, keine Quelle gefunden).
- **Abbildungen:** welche neu gezeichnet, welche nur geputzt (mit Grund), welche unverändert geblieben sind, und jede inhaltliche Korrektur (z. B. ergänztes Ø).
- **Offene Punkte:** fehlende Abbildungen, Aufgaben ohne Lösung, nicht übernommene Interaktivität, gemachte Annahmen (z. B. Niveau-Einteilung, "Schülerlösung" = Aufgabenblatt).
- Nächster Schritt anbieten: "Soll ich daraus mit baue-lernpaket ein SCORM-Paket für die Lernplattform bauen?"

## Grenzen (offen sagen)
- Abgabe, Punkte (25/50/25 aus dem Schulprofil, bestanden ab 70 %), Bewertung und was Lernende nach der Abgabe sehen: `.agents/skills/baue-lernpaket/punkte.md`. Kurz: Nach der Abgabe sehen sie alle Lösungsvorschläge in `details.sol` (auch im PDF); was sie nie sehen sollen (Bewertungsraster, Hinweise für die Lehrkraft), gehört in `section.answers` oder `.sol-only`. Aufgaben ohne hinterlegte Lösung zählen als "bearbeitet = volle Punkte".
- Eigene interaktive Module (Schritt 4a/4b) werden nach der Abgabe nicht automatisch gesperrt; ihr Ergebnisfeld schon, und es wird nichts mehr gemeldet.
- Die Lösungssperre hält nur ab, wer nicht in den Quelltext schaut. Für Prüfungen sind die Lösungen in einer getrennten Datei besser aufgehoben.
- Neu zeichnen und putzen geht nur, wo das Original lesbar ist: Unlesbare Scans und sehr komplexe Zeichnungen lassen sich ohne bessere Vorlage nicht vollständig übernehmen.
- Beide Layouts speichern Eingaben nur in der Lernplattform (SCORM). Per Doppelklick geöffnet, gehen Eingaben beim Neuladen verloren; eine Lernschritte-Seite merkt sich dort nur den zuletzt geöffneten Schritt.

## Datenschutz
Nach AGENTS.md. Felder für Gruppenmitglieder: Schritt 4.
