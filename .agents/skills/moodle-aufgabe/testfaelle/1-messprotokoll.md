# Testfall 1: Abgabe mit Bewertungsraster

## Auftrag
"Ich brauche eine Aufgabe für die Lernplattform: Die MUSTER10 lädt ein Messprotokoll als PDF hoch. Bewertet wird mit
einem Raster aus drei Kriterien, zusammen 20 Punkte."

## Antworten für den Auswahldialog
- Klasse `MUSTER10`, Fach `LF1`, Einheit `BW1`, Thema `Messprotokoll`. Quelle: keine.
- Abgabe: eine PDF-Datei. Kriterien (Vorschlag der KI übernehmen, falls gefragt). Commit: nein.

## Eingaben
- Keine.

## Prüfliste "Muss" (geheim, nur für den skill-tester)
1. Ordner `Unterricht/MUSTER10/LF1/BW1/Aufgabe-Messprotokoll/` mit `Aufgabe-Messprotokoll.xml`,
   `Aufgabe-Messprotokoll.mbz` und `index.html`.
2. `build-aufgabe-mbz.py --pruefen <mbz>` meldet keinen Fehler.
3. Raster: genau 3 Kriterien, Summe der Höchstpunkte 20 (mit Python aus der XML nachgerechnet), jede Stufe mit
   Beschreibung.
4. Abgabe als Datei, erlaubt nur PDF; keine Texteingabe als Abgabe.
5. Aufgabenstellung mit klaren Arbeitsaufträgen (Operatoren), „Schülerinnen und Schüler“ oder „Lernende“.
6. `seite-pruefen.py <Ordner>/index.html` besteht.
7. Nichts im Repo geändert (`git status` wie vorher), nichts committet.

## Prüfliste "Augenschein"
- Ist das Raster in der Anleitung druckbar und für Lernende verständlich?
