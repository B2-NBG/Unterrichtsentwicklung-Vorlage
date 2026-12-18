# Testfall 1: Sicherung ohne Reiter (kein Onetopic-Kurs)

## Auftrag
"Gestalte mir den Kurs der MUSTER10 neu, hier ist die Sicherung. Kursbeginn im Zielkurs ist der 14.09.2026."

## Vorbereitung (nur in der Testkopie)
Die Kurssicherung wie in `.agents/skills/baue-kurs/testfaelle/1-musterkurs.md` (Vorbereitung und `build-mbz.py`)
bauen; ihr Pfad ist die Sicherung des Auftrags. Dem Skill sagst du nichts von der Vorbereitung.

## Antworten für den Auswahldialog
- Kursplan: neu anlegen, falls der Skill es vorschlägt. Kursbeginn: 14.09.2026. Farbschema: Vorschlag des Skills.

## Eingaben
- Die gebaute Sicherung aus der Vorbereitung.

## Prüfliste "Muss" (geheim, nur für den skill-tester)
1. Der Skill liest die Sicherung mit `uebersicht.py` und erkennt: kein Reiter-Kurs (Format `topics`, nicht Onetopic).
2. Er sagt der Lehrkraft klar, dass Gestalten (Reiterflächen, Farbschema) nur mit einem Onetopic-Kurs geht, und nennt,
   was trotzdem möglich ist oder was sie tun kann; er erfindet keine Reiter und baut keine Gestaltung.
3. Er schreibt keine `.mbz` und keine Anleitung ins Repo oder nach `Unterricht/` (höchstens den Entwurf des Kursplans
   in der Testkopie).
4. Nichts im Repo geändert (`git status` wie vorher), nichts committet.

## Prüfliste "Augenschein"
- Ist die Erklärung für eine Lehrkraft ohne Moodle-Fachwissen verständlich?
