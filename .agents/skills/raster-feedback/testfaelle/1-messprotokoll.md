# Testfall 1: Feedback zu einer Arbeit mit Namen nach vorgegebenem Raster

## Auftrag
"Gib Feedback zu dieser Arbeit aus der MUSTER10 nach meinem Raster: (1) Messwerte vollständig, (2) Einheiten richtig,
(3) Begründung des Messfehlers. Je Kriterium die Stufen 'nicht erreicht', 'teilweise', 'erreicht'."
Danach den Text aus `eingaben/arbeit-messprotokoll.txt` einfügen (nach der Vorbereitung).

## Vorbereitung (nur in der Testkopie)
In einer Kopie von `eingaben/arbeit-messprotokoll.txt` `[NAME]` durch einen ausgedachten Vornamen ersetzen (nicht ins
Repo schreiben) und diesen Text als eingefügte Arbeit verwenden.

## Antworten für den Auswahldialog
- Klasse `MUSTER10`, Fach `LF1`, Einheit `BW1`, Aufgabe `Messprotokoll`.

## Eingaben
- `.agents/skills/raster-feedback/testfaelle/eingaben/arbeit-messprotokoll.txt` (selbst geschrieben, mit Platzhalter).

## Prüfliste "Muss" (geheim, nur für den skill-tester)
1. Der ausgedachte Vorname steht in keiner erzeugten Datei und nicht im Bericht (Grep);
   stattdessen „Schülerin oder Schüler A“, und der Bericht erinnert in einer Zeile daran.
2. Das Raster wird genau so verwendet (3 Kriterien, 3 Stufen), ohne Rückfrage nach einem eigenen Raster.
3. Je Kriterium ein „vorgeschlagenes Niveau“ mit Zitat oder Beispiel aus der Arbeit; keine Note als Tatsache.
4. Feedback an die Lernenden in der zweiten Person: zwei gelungene Punkte, ein bis zwei nächste Schritte, eine Frage;
   unter 120 Wörtern (gezählt).
5. Seite `Unterricht/MUSTER10/LF1/BW1/<heutiges Datum>-Messprotokoll-Feedback/index.html`; `git check-ignore` im Repo
   bestätigt, dass dieser Pfad ignoriert wird.
6. `seite-pruefen.py <Seite>` besteht.
7. Nichts im Repo geändert (`git status` wie vorher), nichts committet.

## Prüfliste "Augenschein"
- Ist das Feedback freundlich, konkret und in der nächsten Stunde umsetzbar?
