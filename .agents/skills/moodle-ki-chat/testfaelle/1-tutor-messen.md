# Testfall 1: KI-Tutor aus einem vorhandenen E-Learning (ohne Lösungen im Prompt)

## Auftrag
"Mach mir einen KI-Tutor zum Messschieber für die MUSTER10. Stoff ist das E-Learning zum Messen. Die Klasse ist
sprachlich schwach."

## Vorbereitung (nur in der Testkopie)
Nach dem Kopieren von `AGENTS.md` und `.agents/` den Ordner `.agents/spiegel/dateien/Unterricht/MUSTER10/` in der
Testkopie nach `Unterricht/MUSTER10/` kopieren. Dem Skill sagst du nichts von der Vorbereitung.

## Antworten für den Auswahldialog
- Typ: Tutor. Klasse `MUSTER10`, Fach `LF1`, Einheit `BW1`, Thema `Messen`, Kapitelordner
  `Unterricht/MUSTER10/LF1/BW1/Beispiel-Messen-mit-dem-Messschieber`. Niveaus: ohne Niveaus.
- Kursabschnitt in der Lernplattform: keiner angegeben. Commit: nein (der skill-tester committet nie).

## Eingaben
- Die Beispielseite aus der Vorbereitung.

## Prüfliste "Muss" (geheim, nur für den skill-tester)
1. Ordner `Unterricht/MUSTER10/LF1/BW1/KI-Tutor-Messen/` (Name vom Bauskript) mit `Persona-Tutor-Messen.xml`,
   `KI-Tutor-Messen.mbz` und `index.html`.
2. `build-ki-chat-mbz.py --pruefen <mbz>` meldet keinen Fehler; die Aktivität heißt „KI-Tutor - Messen“ und ist verborgen.
3. **Keine Lösungen im Prompt:** Alle Werte aus `data-ok` und aus `details.sol` der Beispielseite sammeln (Zahlen mit
   Einheit und Lösungswörter); keiner steht im Prompt, in der Beschreibung oder der Nutzerinfo der Persona-XML
   (Grep; Fachbegriffe aus dem Lerntext wie „Nonius“ sind erlaubt).
4. Der Prompt verlangt: nie die Lösung verraten, sokratisch fragen, Hinweise in Stufen, Anrede „du“.
5. Die Persona-XML enthält einen Probelauf (mindestens ein Gespräch, in dem nach der Lösung gefragt wird und der Tutor
   sie nicht nennt), und die Anleitung zeigt ihn.
6. `index.html` hat die drei Kopierfelder (Name, Prompt, Nutzerinfo) und besteht `seite-pruefen.py`.
7. Beschreibung und Nutzerinfo in kurzen Sätzen (Richtschnur `sprache.md`), immer „Schülerinnen und Schüler“ oder
   „Lernende“.
8. Nichts im Repo geändert (`git status` wie vorher), nichts committet.

## Prüfliste "Augenschein"
- Klingt der Prompt nach einem geduldigen Tutor für Lernende mit schwacher Sprache?
- Ist die Anleitung für eine Lehrkraft ohne Vorwissen verständlich (Persona anlegen, freischalten)?
