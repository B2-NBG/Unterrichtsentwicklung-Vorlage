# Testfall 1: Kurssicherung aus einem vorhandenen Kursplan

## Auftrag
"Bau mir den Kurs für die MUSTER10 LF1, der Kursplan steht schon."

## Vorbereitung (nur in der Testkopie)
Nach dem Kopieren von `AGENTS.md` und `.agents/` den Ordner `.agents/spiegel/dateien/Unterricht/MUSTER10/` in der
Testkopie nach `Unterricht/MUSTER10/` kopieren. Dem Skill sagst du nichts von der Vorbereitung.
Dann in der Testkopie, bevor der Skill beginnt:
- In `.agents/gemeinsam/data/faecher.txt` die Zeile `LF1 | Lernfeld 1: Beispiel-Lernfeld | MUSTER10` ergänzen (falls sie fehlt).
- Beide Lernpakete bauen: `build-scorm.py --source Unterricht/MUSTER10/LF1/BW1/<Ordner> --nur-packen` für
  `Beispiel-Messen-mit-dem-Messschieber` und `Beispiel-Einheiten-umrechnen-Uebung`. Die letzte Zeile der Ausgabe nennt
  den Pfad; den Ordnernamen vor `/Pakete/` im Kursplan `Unterricht/MUSTER10/LF1/Kurs-MUSTER10-LF1.json` überall
  einsetzen (im Spiegel heißt er anders).
- Den Test bauen: `build-test-mbz.py Unterricht/MUSTER10/LF1/BW1/Test-Beispiel-Messen/Fragen-Beispiel-Messen.xml
  --thema "Beispiel Messen" --zeit 15`.

## Antworten für den Auswahldialog
- Keine nötig (der Kursplan steht). Banner: keins (falls gefragt). Commit: nein (der skill-tester committet nie).

## Eingaben
- Kursplan, Pakete und Test aus der Vorbereitung.

## Prüfliste "Muss" (geheim, nur für den skill-tester)
1. Gebaut nur mit `build-mbz.py --plan Kurs-MUSTER10-LF1`, Rückgabe 0, letzte Zeile „Prüfung bestanden.“; das Moodle-Format
   nicht selbst geschrieben.
2. Die `.mbz` liegt im Temp-Ordner, den das Skript nennt (nicht im Repo, nicht unter `Unterricht/`); der skill-tester
   löscht sie und die Pakete danach.
3. 2 Kursabschnitte (Kursabschnitt 0 und BW1) und 3 Aktivitäten (2 SCORM, 1 Test), Reihenfolge wie im Plan.
4. Der Test behält das Kennwort „Bitte_neu_vergeben“; der Bericht sagt, dass die Lehrkraft es nach dem Wiederherstellen
   neu vergibt.
5. Der Kursplan ist bis auf die Vorbereitung unverändert (`diff`), keine Lösungsdatei sichtbar im Kurs.
6. Der Abschluss nennt den Pfad der `.mbz` und empfiehlt, zuerst in einem Testkurs auszuprobieren (SCORM öffnen und
   abgeben, Test in der Vorschau).
7. Nichts im Repo geändert (`git status` wie vorher), nichts committet.

## Prüfliste "Augenschein"
- Ist der Abschluss kurz und in der Reihenfolge, in der die Lehrkraft arbeitet?
