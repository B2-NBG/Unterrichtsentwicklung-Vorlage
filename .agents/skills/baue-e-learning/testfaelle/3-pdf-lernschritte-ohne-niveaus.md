# Testfall 3: Dieselben PDFs zu Lernschritten ohne Niveaus

## Auftrag
"Bau mir aus Aufgabenblatt und Musterlösung eine Lernschritte-Seite für eine Doppelstunde (90 Minuten), ohne Niveaus.
PDFs: `eingaben/aufgabenblatt.pdf` und `eingaben/musterloesung.pdf`."

## Antworten für den Auswahldialog
- Vorlage: Lernschritte. Klasse `MUSTER10`, Beruf Industriemechaniker/in, Fach `LF1`, Einheit `BW1`,
  Thema `Testfall-Messschieber-Lernschritte`. Hilfsmittel: wie im Aufgabenblatt.
- Herkunft: eigenes Material der Lehrkraft.
- Niveaus: "Ohne Niveaus". Sprachhilfen: keine. Prüfversuche: 3-mal mit gestuften Tipps.
- Commit: nein.

## Eingaben
- `eingaben/aufgabenblatt.pdf`, `eingaben/musterloesung.pdf` (wie Testfall 2).

## Prüfliste "Muss"
1. `seite-pruefen.py` besteht ohne Fehler.
2. `<meta name="kopf" content="band">` steht vor `<title>`.
3. Kein `level`-Block; alle sechs Aufgaben des Originals sind da.
4. Schrittnummern lückenlos, der letzte Schritt ist `section.step.result` mit `#stepResult`, jede `phasebar` hat ein
   gültiges `data-form`.
5. Die Minuten der Phasen ergeben zusammen 90 (zwei Stunden zu 45 Minuten).
6. Im Headless-Browser lassen sich alle Schritte über die Leiste und "Weiter" erreichen, ohne roten Fehlerkasten.
7. Lösungen nur in `details.sol`, `section.answers` oder `.sol-only`; `loesung-hash` ist gesetzt.
8. Der Helfer `inhalts-pruefer` meldet nichts unter "Muss korrigiert werden".
9. Nichts im Repo geändert (`git status` wie vorher).

## Prüfliste "Augenschein"
- Jeder Schritt hat eine bis drei zusammengehörige Phasen und höchstens 2 Rechenaufgaben, die Phasen sind sinnvoll (Einstieg, Erarbeitung, Sicherung).
- Leerdruck: Jede Aufgabe ist auf Papier lösbar.
