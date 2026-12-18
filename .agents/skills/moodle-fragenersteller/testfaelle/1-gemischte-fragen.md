# Testfall 1: Gemischte Fragen zum Messschieber

## Auftrag
"Mach mir 12 Testfragen zum Messschieber für die MUSTER10, gemischt: Auswahl, Zahlen mit Toleranz und Lückentext.
Grundlage ist mein Aufgabenblatt mit Musterlösung."

## Antworten für den Auswahldialog
- Klasse `MUSTER10`, Fach `LF1`, Einheit `BW1`, Thema `Testfall-Messschieber`.
- Herkunft: eigenes Material der Lehrkraft. Review: alle Fragen übernehmen. Den Skill moodle-test danach nicht starten.

## Eingaben
- `.agents/skills/baue-e-learning/testfaelle/eingaben/aufgabenblatt.pdf` und `musterloesung.pdf` daneben.

## Prüfliste "Muss"
1. Datei `Unterricht/MUSTER10/LF1/BW1/Test-Testfall-Messschieber/Fragen-Testfall-Messschieber.xml` (im Ordner des
   skill-testers); erste Zeile `<?xml version="1.0" encoding="UTF-8"?>`, Wurzel `<quiz>`.
2. Genau eine Kategorie `$course$/top/Standard für Test - Testfall-Messschieber`.
3. 12 Fragen; mindestens je eine `multichoice`, `numerical` (mit `<tolerance>` größer 0 bei gerundeten Werten) und
   `multianswer`; kein `essay`, kein `aitext`, keine Bilder.
4. Jede Antwort, die in Moodle eine eigene Rückmeldung hat (`multichoice`, `truefalse`, `shortanswer`, `numerical`,
   Optionen im Lückentext), hat eine mit Text; Rückmeldungen auf falsche Antworten erklären den Fehler. Zuordnung und
   Lücken haben die drei Rückmeldungen (richtig, teilweise, falsch).
5. Jede Zahlenlösung stimmt (mit Python nachgerechnet, zum Beispiel 41 + 9 · 0,05 = 41,45).
6. `quiz-vorschau.py` läuft ohne Fehler; `quiz-vorschau.py <XML> --hinweise` meldet "Keine Hinweise" und keinen
   Fehlerkasten (Rückgabe 0).
7. Nichts im Repo geändert (`git status` wie vorher).

## Prüfliste "Augenschein"
- Die Fragen sind verschieden schwer und nicht bloß die Aufgaben des Blatts mit anderen Zahlen.
