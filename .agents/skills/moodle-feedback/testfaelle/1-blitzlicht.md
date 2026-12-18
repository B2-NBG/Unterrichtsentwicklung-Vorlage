# Testfall 1: Blitzlicht nach der Blockwoche

## Auftrag
"Mach mir ein kurzes Blitzlicht für die MUSTER10 am Ende der Blockwoche 1: wie es lief, was schwer war, was sie sich
wünschen. Höchstens 6 Fragen, anonym."

## Antworten für den Auswahldialog
- Klasse `MUSTER10`, Fach `LF1`, Einheit `BW1`, Thema `Blitzlicht-BW1`. Quelle: keine. Commit: nein.

## Eingaben
- Keine.

## Prüfliste "Muss" (geheim, nur für den skill-tester)
1. Ordner `Unterricht/MUSTER10/LF1/BW1/Feedback-Blitzlicht-BW1/` mit `Feedback-Blitzlicht-BW1.xml` und `index.html`.
2. `build-feedback.py --pruefen <xml>` meldet keinen Fehler.
3. Höchstens 6 Fragen; höchstens ein Freitext als Pflicht (`REQUIRED="1"`).
4. Keine Frage nach Name, E-Mail, Geburtsdatum, Betrieb oder anderen personenbezogenen Daten.
5. Kurze Aussagen mit „du“, keine Schachtelsätze.
6. `seite-pruefen.py <Ordner>/index.html` besteht; die Anleitung nennt den Import (Reiter „Vorlagen“ → „Importieren“).
7. Nichts im Repo geändert (`git status` wie vorher), nichts committet.

## Prüfliste "Augenschein"
- In zwei Minuten ausfüllbar?
