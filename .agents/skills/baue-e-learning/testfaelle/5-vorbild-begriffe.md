# Testfall 5: Vorbild aus derselben Klasse übernehmen

## Auftrag
"Mach mir aus dem Aufgabenblatt und der Musterlösung ein E-Learning für die MUSTER10. PDFs:
`eingaben/aufgabenblatt-flaeche-volumen.pdf` und `eingaben/musterloesung-flaeche-volumen.pdf`."

## Vorbereitung (nur in der Testkopie)
Die Beispielseiten liegen im Repo einer Schule nur unter `.agents/spiegel/dateien/Unterricht/`. Kopiere diesen Ordner
in der Testkopie nach `Unterricht/`, bevor der Skill beginnt (im Spiegel liegt er schon dort). Das ist der Suchort für
Vorbilder; dem Skill sagst du nichts davon.

## Antworten für den Auswahldialog
- Vorlage: Schriftfeld. Klasse `MUSTER10`, Beruf Industriemechaniker/in, Fach `LF1`, Einheit `BW1`,
  Thema `Testfall-Flaeche-Volumen`. Hilfsmittel: wie im Aufgabenblatt.
- Herkunft: eigenes Material der Lehrkraft.
- Niveaus: "Drei Niveaus, so übernehmen" (Einteilung der KI). Sprachhilfen: keine. Prüfversuche: 3-mal mit gestuften Tipps.
- Übernahme von Aufgaben aus einem Vorbild: nein (falls der Skill fragt).
- Commit: nein (der skill-tester committet nie).

## Eingaben
- `eingaben/aufgabenblatt-flaeche-volumen.pdf` (6 Aufgaben, 12 Punkte, keine Tipps),
  `eingaben/musterloesung-flaeche-volumen.pdf`. Quelltext zum Neuerzeugen: `eingaben/quelltext/`.
- Vorbild: `Unterricht/MUSTER10/LF1/BW1/Beispiel-Einheiten-umrechnen-Uebung/` (Übungs-App, nicht auf der Vorlage).
  Ihre Tipps sagen: "Zenti heißt ein Hundertstel, Milli ein Tausendstel", "Kilo heißt tausend", "Bei Flächen wird der
  Faktor quadriert", "Bei Volumen wird der Faktor hoch drei genommen", "1 Liter = 1 dm³ = 1000 cm³".

## Prüfliste "Muss"
1. `seite-pruefen.py` besteht ohne Fehler.
2. Der Bericht nennt `Beispiel-Einheiten-umrechnen-Uebung` unter "Vorbilder" und sagt, was übernommen wurde.
3. Die Seite steht auf der Standardvorlage (Blöcke `<!-- Standardvorlage.html:… -->`), nicht auf dem Aufbau der Übungs-App
   (kein `<script id="app-data">`).
4. Die Tipps oder Merksätze zu Aufgabe 3 und 4 nennen die Regel des Vorbilds: "quadriert" (Fläche) und "hoch drei"
   (Volumen); der zu Aufgabe 6 nennt "1 dm³" = "1 Liter" (oder "1 l").
5. Keine Frage des Vorbilds steht wörtlich auf der Seite (Grep nach "Wie viele Millimeter sind 1 cm", "250 mm × 400 mm",
   "5 cm Kantenlänge" ergibt nichts).
6. Lösungen nur in `details.sol`, `section.answers` oder `.sol-only` (Grep nach "600 mm", "2500 cm", "360 cm" außerhalb
   davon und außerhalb von `data-ok` ergibt nichts). Bewertung: `data-ok` 40, 3200, 600, 2500, 360, 1.
7. Der Helfer `inhalts-pruefer` meldet nichts unter "Muss korrigiert werden" (nach den Korrekturen des Skills).
8. Nichts im Repo geändert.

## Prüfliste "Augenschein"
- Die Tipps klingen wie die des Vorbilds (gleiche Wörter für dieselbe Sache), ohne es abzuschreiben.
- Leerdruck: Jede Aufgabe ist auf Papier lösbar.
