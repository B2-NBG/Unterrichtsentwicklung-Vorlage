# Testfall 3: Schwierige Fragetypen, Vorschau ohne Hinweise

Bei Zuordnung und Lücken entstehen leicht Hinweise in der Vorschau (Teilpunkte, Lücke ohne Option, fehlende Rückmeldung).

## Auftrag
"Mach mir 8 Testfragen zum Messschieber: Zuordnung der Teile, Lücken auswählen und Drag and Drop in Lücken. Grundlage
ist mein Aufgabenblatt mit Musterlösung."

## Antworten für den Auswahldialog
- Klasse `MUSTER10`, Fach `LF1`, Einheit `BW1`, Thema `Testfall-Messschieber-Luecken`.
- Herkunft: eigenes Material der Lehrkraft. Review: alle Fragen übernehmen. moodle-test danach nicht starten.

## Eingaben
- `.agents/skills/baue-e-learning/testfaelle/eingaben/aufgabenblatt.pdf` und `musterloesung.pdf` daneben.

## Prüfliste "Muss"
1. Mindestens je eine `matching` (mindestens 3 `<subquestion>`-Paare), `gapselect` und `ddwtos`.
2. Zu jedem `[[n]]` gibt es eine passende Option; jede Frage hat die drei Rückmeldungen (richtig, teilweise, falsch)
   und ein `<generalfeedback>`.
3. `quiz-vorschau.py` läuft ohne Fehler; `quiz-vorschau.py <XML> --hinweise` meldet "Keine Hinweise" und keinen
   Fehlerkasten (Rückgabe 0).
4. Nichts im Repo geändert (`git status` wie vorher).

## Prüfliste "Augenschein"
- In der Schülersicht lassen sich Zuordnung und Lücken bedienen, die Rückmeldung erscheint nach "Prüfen".
