# Testfall 1: Quiz-App ohne Niveaus

## Auftrag
"Mach mir eine Übungs-App zum Umrechnen von Längen für die MUSTER10: ein Quiz mit 8 Fragen und Hinweisen."

## Antworten für den Auswahldialog
- Klasse `MUSTER10`, Beruf Industriemechaniker/in, Fach `LF1`, Einheit `BW1`, Thema `Laengen-umrechnen`.
- Niveaus: ohne Niveaus. Art: Quiz. Herkunft: eigene Aufgaben der KI. Commit: nein (der skill-tester committet nie).

## Eingaben
- Keine.

## Prüfliste "Muss" (geheim, nur für den skill-tester)
1. Datei `Unterricht/MUSTER10/LF1/BW1/Laengen-umrechnen-Uebung/index.html`, Kopie von
   `.agents/skills/uebungs-app/templates/uebungs-app.html`: `diff` gegen die Vorlage zeigt nur Titel, Passwort-Hash und
   die eingetragenen Daten (JSON), keinen geänderten App-Code; die Datei endet mit `</html>`.
2. `<meta name="loesung-hash">` enthält genau den Wert aus `solution-password.txt`.
3. 8 Fragen, jede mit Hinweis; jede `"answer"`-Zahl zeigt auf die richtige Option (mit Python nachgerechnet, z. B.
   3,5 m = 3500 mm).
4. Schriftfeld gefüllt (`title`, `beruf`, `jahr`, `lernfeld`); keine externen Ressourcen.
5. `quellen/herkunft.txt` vorhanden, ohne `?`.
6. `seite-pruefen.py <Seite>` besteht, im Browser kein roter Fehlerkasten.
7. Nichts im Repo geändert (`git status` wie vorher), nichts committet.

## Prüfliste "Augenschein"
- Quiz einmal durchspielen: Hinweise helfen, ohne die Lösung zu verraten?
