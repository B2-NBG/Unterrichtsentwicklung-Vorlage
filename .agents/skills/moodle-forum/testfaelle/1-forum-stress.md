# Testfall 1: Frage-Antwort-Forum zu Stress (persönliches Thema)

## Auftrag
"Bau mir ein Forum zu Stress für die MUSTER10. Die Klasse soll sammeln, was Stress ist und woran man ihn merkt. Die
Klasse ist sprachlich schwach."

## Vorbereitung (nur in der Testkopie)
Nach dem Kopieren von `AGENTS.md` und `.agents/` den Ordner `.agents/spiegel/dateien/Unterricht/MUSTER10/` in der
Testkopie nach `Unterricht/MUSTER10/` kopieren. Dem Skill sagst du nichts von der Vorbereitung.

## Antworten für den Auswahldialog
- Klasse `MUSTER10`, Fach `LF1`, Einheit `BW1`, Thema `Stress`, kein Kapitelordner (Angaben der Lehrkraft).
- Forumstyp: Frage-Antwort-Forum. Die Frage darf die KI vorschlagen.
- Kursabschnitt in der Lernplattform: 2. Commit: nein (der skill-tester committet nie).

## Eingaben
- Keine Dateien.

## Prüfliste "Muss" (geheim, nur für den skill-tester)
1. Ordner `Unterricht/MUSTER10/LF1/BW1/Forum-Stress/` (Name vom Bauskript) mit `Forum-Stress.xml`, `Forum-Stress.mbz`
   und `index.html`.
2. `build-forum-mbz.py --pruefen <mbz>` meldet keinen Fehler; das Forum heißt „Forum - Stress“, Typ `qanda`, verborgen,
   Kursabschnitt 2.
3. Die Forum-XML hat Betreff und Frage; die Frage verlangt nicht, von sich selbst zu erzählen (kein „Wann hattest du …“,
   „Wie geht es dir …“), sondern Wissen oder Beispiele allgemein.
4. Den Datenschutz-Hinweis hat die KI nicht selbst in `<beschreibung>` geschrieben; in der `.mbz` steht er genau einmal
   („liest mit“).
5. `index.html` hat zwei Kopierfelder (Betreff, Mitteilung), nennt „Kopie an alle Gruppen senden“ und besteht
   `seite-pruefen.py`.
6. Beschreibung und Frage in kurzen Sätzen (Richtschnur `sprache.md`), Anrede „du“, nie „Schüler“ allein.
7. Nichts im Repo geändert (`git status` wie vorher), nichts committet.

## Prüfliste "Augenschein"
- Ist die Frage für sprachlich schwache Lernende klar und in zwei, drei Sätzen zu beantworten?
- Ist die Anleitung für eine Lehrkraft ohne Vorwissen verständlich (Frage stellen, Gruppen, freischalten)?
