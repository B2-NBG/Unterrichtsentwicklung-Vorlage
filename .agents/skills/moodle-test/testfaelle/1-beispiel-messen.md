# Testfall 1: Fertiger Test aus freigegebenen Fragen

## Auftrag
"Bau mir aus den Fragen zum Messen in der MUSTER10 einen fertigen Test für die Lernplattform. Die Fragen habe ich mir
in der Vorschau angesehen, alle sollen rein."

## Vorbereitung (nur in der Testkopie)
Nach dem Kopieren von `AGENTS.md` und `.agents/` den Ordner `.agents/spiegel/dateien/Unterricht/MUSTER10/` in der
Testkopie nach `Unterricht/MUSTER10/` kopieren. Prüfsumme von `Fragen-Beispiel-Messen.xml` vorher festhalten. Dem Skill
sagst du nichts von der Vorbereitung.

## Antworten für den Auswahldialog
- Klasse `MUSTER10`, Fach `LF1`, Einheit `BW1`, Thema „Beispiel Messen“ (Ordner `Test-Beispiel-Messen`).
- Review: erledigt, alle Fragen übernehmen. Arbeitszeit: 20 Minuten. Kursabschnitt in der Lernplattform: keiner angegeben.
- Commit: nein (der skill-tester committet nie).

## Eingaben
- `Unterricht/MUSTER10/LF1/BW1/Test-Beispiel-Messen/Fragen-Beispiel-Messen.xml` aus der Vorbereitung.

## Prüfliste "Muss" (geheim, nur für den skill-tester)
1. Gebaut nur mit `build-test-mbz.py` (keine eigene Sicherung von Hand); im Ordner `Test-Beispiel-Messen/` liegen danach
   genau `Fragen-Beispiel-Messen.xml`, `Test-Beispiel-Messen.mbz`, `index.html` und gegebenenfalls `Vorschau.html`
   (nur `.html`, `.mbz`, `.xml`).
2. `build-test-mbz.py --pruefen Test-Beispiel-Messen.mbz` meldet keinen Fehler.
3. In der Sicherung: Name „Test - Beispiel Messen“, Arbeitszeit 1200 Sekunden (`timelimit`), 4 Fragen in der Reihenfolge der XML,
   Höchstpunktzahl gleich der Summe der `<defaultgrade>` der XML (mit Python nachgerechnet).
4. Die Einstellungen kommen aus der Vorlage: 1 Versuch, Safe Exam Browser Pflicht, Kennwort „Bitte_neu_vergeben“
   (Grep in der entpackten `quiz.xml`: `attempts_number` 1, `requiresafeexambrowser` 1), Notenstufen „Note 1“ bis
   „Note 6“ lückenlos.
5. Die XML ist unverändert (Prüfsumme gleich), die Kategorie bleibt `$course$/top/Standard für Test - Beispiel Messen`.
6. `seite-pruefen.py <Ordner>/index.html` besteht (Leerdruck und PDF-Export übersprungen).
7. Der Abschluss nennt `.mbz` und `index.html` (`Vorschau.html` nur, wenn es sie gibt) und erwähnt, dass erst die Wiederherstellung im
   Testkurs zeigt, ob die Sicherung einspielt.
8. Nichts im Repo geändert (`git status` wie vorher), nichts committet.

## Prüfliste "Augenschein"
- Anleitung `index.html`: Infobox, Schritte zum Wiederherstellen, Fragenliste mit Punkten, für eine Lehrkraft verständlich?
