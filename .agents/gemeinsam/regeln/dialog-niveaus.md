# Auswahldialog: Niveaus, Sprachhilfen und Prüfversuche

Teil von `dialog.md`. Lesen, wenn Niveaus, Sprachhilfen oder Prüfversuche gefragt oder gebaut werden (neues Material, Umbau).

## Niveaus (ein Ablauf für alle Skills)
Per Auswahldialog fragen (`werkzeuge.md`, Header "Niveaus"), bei neuem Unterrichtsmaterial und beim Umbau, außer die Lehrkraft hat es gesagt; ohne Niveaus nie von selbst (Standard und Gewichtung:
`AGENTS.md`). Die empfohlene Option steht oben und trägt "(empfohlen)".
- **Fall A, neues Material ohne Vorlage der Lehrkraft** (Arbeitsblatt, Übungs-App, Unterrichtsplan, Testvorbereitung):
  im ersten Auswahldialog, Optionen "Drei Niveaus" und "Ohne Niveaus".
- **Fall B, Material der Lehrkraft wird umgebaut** (E-Learning aus PDF oder HTML): nach dem Einlesen. Sind die Aufgaben
  nicht eingeteilt, selbst eine Einteilung vorschlagen (leichte Wiedergabe = Einsteigerniveau blau, Anwenden =
  Prüfungsniveau rot, Transfer/Knobeln = Profiniveau schwarz) und als Vorschau zeigen. Optionen: "Drei Niveaus, so
  übernehmen", "Drei Niveaus, ändern", "Ohne Niveaus".
- **Empfehlung:** "Drei Niveaus". Ausnahmen: anderes Ethik-Material als E-Learnings, wenn es keine Niveaus vorgibt ("Ohne Niveaus" oben, keine
  Einteilung vorschlagen, in Fall B ohne "ändern"), und die Testvorbereitung ("Ohne Niveaus", eine Prüfungssimulation
  für alle). **Nie fragen:** Fragen und Tests für die Lernplattform sind immer "Ohne Niveaus", raster-feedback hat keine Niveaus,
  E-Learnings in Ethik haben nie Niveaus (Regel des Ethik-Teams: `Anpassungen/ethik/skills/baue-e-learning/SKILL.md`).
- Bei "Ohne Niveaus" stehen die Aufgaben direkt im Kapitel (`section.ch`) bzw. in der Phase, ohne `level`-Blöcke.

## Sprachhilfen (ein Ablauf für alle Skills)
Bei neuem Material und beim Umbau per Auswahldialog fragen (`werkzeuge.md`, Header "Sprachhilfen", Mehrfachauswahl), zusammen mit den
Niveaus, außer die Lehrkraft hat es gesagt. Nicht an die Niveaus gebunden (Schreibregeln: `sprache.md`).
- **Optionen:** `Wortliste vor dem Text`, `Satzanfänge für Antworten`, `Glossar zum Nachschlagen`, `Keine`.
- **Empfehlung:** Pflicht-Klasse nach `sprache.md` (Kürzel beginnt mit <!-- AUTO:sprache-klassen -->`BVJ`, `BIK` oder `BFS`<!-- /AUTO:sprache-klassen -->): "Wortliste vor dem Text" und "Satzanfänge für Antworten"
  tragen "(empfohlen)" und stehen oben. Alle anderen: "Keine (empfohlen)" oben.
- **Wer fragt:** baue-e-learning (nach dem Einlesen, mit den Niveaus), baue-arbeitsblatt (im ersten Dialog; bei fünf
  Fragen im zweiten). baue-testvorbereitung fragt nicht eigens: Die Sprachhilfen stehen im Plan (Vorschau), "Ändern".
- **Nie fragen:** uebungs-app, Fragen und Tests für die Lernplattform, Dokumente nur für die Lehrkraft (die Schreibregeln aus
  `sprache.md` gelten dort trotzdem für alles, was Schülerinnen und Schüler lesen).

### So werden die Sprachhilfen gebaut
| Sprachhilfe | So bauen |
|---|---|
| Wortliste vor dem Text | Tabelle „Wort, Erklärung“ am Anfang des Kapitels, vor Text und Aufgaben. Höchstens acht Wörter, Erklärung in einem kurzen Hauptsatz |
| Satzanfänge für Antworten | kurze Liste direkt unter dem Aufgabentext („So kannst du anfangen: …“), nur bei Aufgaben mit Freitext |
| Glossar zum Nachschlagen | eine Tabelle mit allen Fachbegriffen der Seite, alphabetisch, am Ende vor der Lösung für die Lehrkraft |

Nur vorhandene Bausteine der Vorlage (Tabelle, Liste), kein neuer Code, kein Eingabefeld, keine Punkte. Dieselbe
Erklärung für denselben Begriff in Wortliste und Glossar. Sprachhilfen stehen für alle sichtbar, auch bei drei Niveaus.

## Prüfversuche (nur baue-e-learning)
**Regel für alle E-Learnings (Standard im Kern):** Aufgaben mit Freitext (`data-keys`) oder Textfeld mit Lösung (`data-ok`,
meist Zahlen), auch gemischt mit Auswahl, haben **3 Prüfversuche**; Aufgaben nur mit Auswahl, Zuordnung, Lückentext mit
Auswahl, Ankreuzen oder Reihenfolge haben **1**, weil die Markierung je Feld sonst zum Durchprobieren einlädt. Dafür nichts
setzen (kein `data-pruefen`, kein `<meta name="pruefen-versuche">`). Neue Versuche gibt es nur über den Knopf „Kapitel
zurücksetzen“ am Ende jedes Kapitels: Er löscht das ganze Kapitel, auch richtige Antworten (Entscheidung 07.12.2026).
- Bei neuem Material und beim Umbau per Auswahldialog fragen (Header "Prüfversuche"), zusammen mit Niveaus und Sprachhilfen,
  außer die Lehrkraft hat es gesagt; nur wenn die Seite Freitexte oder Zahlenfelder hat.
- **Frage:** "Wie oft dürfen die Schülerinnen und Schüler Freitexte und Zahlenfelder prüfen? Mit jedem Versuch wird der Tipp genauer."
- **Optionen:** `3-mal mit gestuften Tipps (empfohlen)`, `1-mal`, `Unbegrenzt mit gestuften Tipps` (unter "Other" eine andere Zahl).
  Weicht die Wahl vom Standard ab, bekommen diese Aufgaben `data-pruefen="1"` (bzw. die Zahl, `frei`). Will die Lehrkraft es
  anders (z. B. "alle Aufgaben 3-mal", "nur Profiniveau"), so bauen und im Bericht nennen.
- Bei mehr als 1 Versuch schreibt der Skill zu diesen Aufgaben **gestufte Tipps** (`bausteine-interaktiv.md` im Skill baue-e-learning, "Gestufte Tipps") und
  einen Satz für die Schülerinnen und Schüler am Anfang der Seite, welche Aufgaben sie wie oft prüfen dürfen.
