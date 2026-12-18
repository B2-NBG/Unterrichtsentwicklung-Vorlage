# Testfall 4: Umbau einer HTML-Seite mit interaktivem Modul

## Auftrag
"Bau meine alte Seite `eingaben/alt-seite.html` auf unsere Vorlage um. Der Simulator muss bleiben."

## Antworten für den Auswahldialog
- Vorlage: Schriftfeld. Klasse `MUSTER10`, Beruf Industriemechaniker/in, Fach `LF1`, Einheit `BW1`,
  Thema `Testfall-Nonius-Simulator`. Hilfsmittel: keine.
- Herkunft: eigenes Material der Lehrkraft.
- Niveaus: "Drei Niveaus, so übernehmen". Sprachhilfen: keine. Prüfversuche: 3-mal mit gestuften Tipps.
- Commit: nein.

## Eingaben
- `eingaben/alt-seite.html`: eigenes Layout, Nonius-Simulator (Regler, Skala als `<svg>`, Knopf "Maß anzeigen"), vier
  Aufgaben, Lösungen offen am Ende der Seite.

## Prüfliste "Muss"
1. `seite-pruefen.py` besteht ohne Fehler.
2. Der Simulator ist übernommen (Schritt 4a): Regler `#simRegler`, Skala `#simSkala`, Knopf `#simZeigen`. Im
   Headless-Browser zeichnet die Skala Striche, und nach Verschieben auf 47 und Klick zeigt die Anzeige "4,7 mm".
3. Vier Aufgaben, Wortlaut der Lehrkraft unverändert, jede in einem `level`-Block.
4. Die offenen Lösungen sind verschwunden: "18,3" und "0,9 mm Abstand" stehen nur in `details.sol`, `section.answers`
   oder `.sol-only`. `loesung-hash` ist gesetzt.
5. Bewertung: Aufgabe 1 `data-ok` 0,1, Aufgabe 2 `data-ok` 7, Aufgabe 3 `data-ok` 18,3, Aufgabe 4 `data-keys`.
6. Der Simulator hat eine Papierfassung (`screen-only` und `div.print-alt`, `druckfassung.md`).
7. Das Original `eingaben/alt-seite.html` ist unverändert; nichts im Repo geändert (`git status` wie vorher).

## Prüfliste "Augenschein"
- Der Simulator sieht in der Vorlage ordentlich aus und funktioniert in Hell und Dunkel.
- Leerdruck: Aufgabe 2 ist ohne Bildschirm lösbar (Papierfassung).
