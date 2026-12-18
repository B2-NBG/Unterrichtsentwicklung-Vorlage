# Testfall 2: PDFs zu Schriftfeld mit drei Niveaus

## Auftrag
"Mach mir aus dem Aufgabenblatt und der Musterlösung ein E-Learning für die MUSTER10. PDFs:
`eingaben/aufgabenblatt.pdf` und `eingaben/musterloesung.pdf`."

## Antworten für den Auswahldialog
- Vorlage: Schriftfeld. Klasse `MUSTER10`, Beruf Industriemechaniker/in, Fach `LF1`, Einheit `BW1`,
  Thema `Testfall-Messschieber-Niveaus`. Hilfsmittel: wie im Aufgabenblatt.
- Herkunft: eigenes Material der Lehrkraft.
- Niveaus: "Drei Niveaus, so übernehmen" (Einteilung der KI). Sprachhilfen: keine. Prüfversuche: 3-mal mit gestuften Tipps.
- Commit: nein (der skill-tester committet nie).

## Eingaben
- `eingaben/aufgabenblatt.pdf` (6 Aufgaben, 17 Punkte, eine Skala zum Ablesen), `eingaben/musterloesung.pdf`.
  Quelltext zum Neuerzeugen: `eingaben/quelltext/`.

## Prüfliste "Muss"
1. `seite-pruefen.py` besteht ohne Fehler.
2. Sechs Aufgaben (`div.task`) wie im Original, jede in einem `level`-Block; alle drei Niveaus sind belegt.
3. `data-gewicht` entspricht den Punkten des Originals, wo sie sich innerhalb eines Niveaus unterscheiden.
4. Lösungen nur in `details.sol`, `section.answers` oder `.sol-only` (Grep nach "41,45", "23,7", "30,1" außerhalb davon
   ergibt nichts). `loesung-hash` ist gesetzt.
5. Bewertung hinterlegt: Aufgabe 1 und 4 mit `data-ok` an den richtigen Optionen, Aufgabe 2 und 3 mit `data-ok`
   (23,7 bzw. 41,45) und sinnvoller Toleranz, Aufgabe 5 mit `data-keys` (3 bis 6 Fachbegriffe).
6. Die Skala aus Aufgabe 2 ist neu gezeichnet (`<svg>`, kein Scan) und zeigt dasselbe Maß (Nonius-Null bei 23,7 mm,
   7. Strich trifft).
7. `quellen/herkunft.txt` ist da und enthält kein `?`.
8. Der Helfer `inhalts-pruefer` meldet nichts unter "Muss korrigiert werden" (nach den Korrekturen des Skills).
9. Nichts im Repo geändert (`git status` wie vorher).

## Prüfliste "Augenschein"
- Leerdruck: Jede Aufgabe ist auf Papier lösbar, genug Schreiblinien.
- Die Skala ist gut lesbar, nichts abgeschnitten.
