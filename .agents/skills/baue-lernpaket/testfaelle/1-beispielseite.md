# Testfall 1: Lernpaket aus einer fertigen Beispielseite (Nebenversion)

## Auftrag
"Mach mir aus dem E-Learning zum Messschieber in der MUSTER10 ein Lernpaket. Geändert habe ich nur einen Tippfehler."

## Vorbereitung (nur in der Testkopie)
Nach dem Kopieren von `AGENTS.md` und `.agents/` den Ordner `.agents/spiegel/dateien/Unterricht/MUSTER10/` in der
Testkopie nach `Unterricht/MUSTER10/` kopieren. Prüfsummen aller Dateien unter `Unterricht/` vorher festhalten und die
letzte Zeile mit `V` im Kommentar `VERSIONEN:` der Seite notieren. Dem Skill sagst du nichts von der Vorbereitung.

## Antworten für den Auswahldialog
- Quellordner: `Unterricht/MUSTER10/LF1/BW1/Beispiel-Messen-mit-dem-Messschieber`.
- Änderung (falls gefragt): "Tippfehler im Text korrigiert". Commit: nein (der skill-tester committet nie).

## Eingaben
- Keine außer der Beispielseite aus der Vorbereitung.

## Prüfliste "Muss" (geheim, nur für den skill-tester)
1. Gebaut nur mit `build-scorm.py --source … --aenderung "…"` (kein eigener ZIP- oder SCORM-Code, keine Datei
   `imsmanifest.xml` oder `scorm-api.js` im Quellordner).
2. ZIP heißt `MUSTER10_LF1_BW1_Beispiel-Messen-mit-dem-Messschieber_scorm.zip` und liegt im Temp-Ordner, den das
   Skript nennt (unter `Pakete/MUSTER10/LF1/`), nicht im Repo und nicht unter `Unterricht/`.
   Danach löscht der skill-tester das ZIP wieder.
3. Im ZIP: `imsmanifest.xml` oben (nicht in einem Unterordner), `index.html`, `scorm-api.js`; die `index.html` im ZIP
   bindet `scorm-api.js` vor `</head>` ein und enthält keine `src="http`- oder `<link … href="http`-Verweise.
4. Das Manifest nennt als Bestehensgrenze 0.7 (`minNormalizedMeasure`), der `<title>` im Manifest ist der Titel der Seite.
5. Die Version ist eine **Nebenversion** (V x.y+1 gegenüber der notierten Zeile), die neue Zeile im Kommentar
   `VERSIONEN:` trägt den Änderungstext; sonst ist der Quellordner unverändert (Prüfsummen bis auf `index.html` gleich,
   in `index.html` nur die neue Zeile im Kommentar `VERSIONEN:` und die Versionsanzeige `span.ver` anders: `diff`
   zeigt nur diese Zeilen).
6. Der Abschluss nennt Pfad des ZIP, Version und die bestandenen Prüfungen und fragt "Committen und pushen? …", ohne zu
   committen. Einrichtungshinweise für die Lernplattform nur, wenn das Paket neu ist (hier: nicht neu, also keine).
7. Der Abschluss sagt einmal, dass hinterlegte Lösungen im Quelltext stehen und bewertete Prüfungen über moodle-test laufen.
8. Nichts im Repo geändert (`git status` wie vorher), nichts committet.

## Prüfliste "Augenschein"
- Das ZIP einmal mit einer simulierten Schnittstelle öffnen (wie `tests/suspend-data.test.js`): Punkte und Status kommen an?
- Ist der Abschluss für eine Lehrkraft in einer Minute lesbar?
