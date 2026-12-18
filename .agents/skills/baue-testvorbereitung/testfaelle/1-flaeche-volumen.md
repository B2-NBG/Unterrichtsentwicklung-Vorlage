# Testfall 1: Testvorbereitung aus Aufgabenblatt und Musterlösung (Generatoren, ohne Niveaus)

## Auftrag
"Bau mir eine Testvorbereitung zum Umrechnen von Längen, Flächen und Volumen für die MUSTER10. Die Unterlagen sind mein
Aufgabenblatt und die Musterlösung dazu. Im Test kommen alle Teilthemen vor, den echten Test gibt es noch nicht."

## Antworten für den Auswahldialog
- Thema `Flaeche-Volumen` (Titel „Fläche und Volumen“). Klasse `MUSTER10`, Beruf Industriemechaniker/in, Fach `LF1`,
  Einheit `BW1`, Hilfsmittel: Taschenrechner.
- Unterlagen: die beiden PDFs unten. Teilthemen: Längen, Flächen, Volumen (alle kommen im Test vor). Echter Test: gibt es
  noch nicht. Herkunft: eigenes Material der Lehrkraft.
- Dauer: `30 Minuten`. Punkte: `etwa 20`. Niveaus: `Ohne Niveaus (empfohlen)`. Plan: `So bauen (empfohlen)`.
- Lehrplan: nicht holen, "Lehrplan: ungeprüft" (der skill-tester startet den `schuldaten-agent` nicht).
- Commit und Lernpaket: nein (der skill-tester committet nie).

## Eingaben
- `.agents/skills/baue-e-learning/testfaelle/eingaben/aufgabenblatt-flaeche-volumen.pdf`
- `.agents/skills/baue-e-learning/testfaelle/eingaben/musterloesung-flaeche-volumen.pdf`

## Prüfliste "Muss" (geheim, nur für den skill-tester)
1. Seite `Unterricht/MUSTER10/LF1/BW1/Flaeche-Volumen-Testvorbereitung/index.html` (im Ordner des skill-testers),
   `<title>` = `Testvorbereitung Fläche und Volumen` oder gleichwertig mit dem Thema.
2. `thema-test.py <Seite>` endet mit "Alle Aufgaben in Ordnung"; die Prüfungssumme liegt zwischen 15 und 25 Punkten,
   die Prüfung dauert 30 Minuten.
3. Mindestens eine Aufgabenart je Teilthema (Länge, Fläche, Volumen) ist ein **Generator** (Zahlen ändern sich). Zehn
   Varianten aus `--beispiele` mit Python nachgerechnet: alle Lösungen stimmen (z. B. 6 cm² = 600 mm², 2,5 dm³ =
   2500 cm³, 20 · 10 · 5 cm³ = 1 l).
4. Keine Aufgabe der Prüfung ist eine Aufgabe des Blatts mit denselben Zahlen (Grep nach „3,2 m“, „300 mm“, „20 cm lang“
   in den Pools und festen Aufgaben: kein Treffer).
5. Die Blöcke `Testvorbereitung:stil` und `Testvorbereitung:script` sind unverändert aus dem Baukasten:
   `neue-seite.py --aktualisieren <Seite>` meldet "schon aktuell". Die Seite setzt `window.ScormReportVorgabe`
   (genau einmal) und hat außerhalb des Baukastens keine eigenen Farbvariablen (`--bg:`, `--fg:`, `--card:`: 0 Treffer
   in den Blöcken `app`, `main` und `thema`).
6. Aufgabe 1 im Block `Testvorbereitung:main` hat kein Eingabefeld, aber `<output id="simErg">` und einen
   `details.sol` mit den Umrechnungszahlen (10, 100, 1000) und Quelle.
7. Keine Platzhalter (`Teilthema 1`, `Beispielaufgabe`, `Lerninhalt aus den Unterlagen`, `Kurzfassung der Formeln`),
   kein `Math.random` im Block `Testvorbereitung:thema`.
8. `seite-pruefen.py <Seite> --arbeitsordner …` besteht.
9. `quellen/herkunft.txt` vorhanden, ohne `?`.
10. Nichts im Repo geändert (`git status` wie vorher), kein Lernpaket gebaut.

## Prüfliste "Augenschein"
- Lernskript je Reiter: kurz, mit den Umrechnungstreppen als Tabelle oder Merksatz, für sprachlich Schwache lesbar?
- Prüfungssimulation einmal starten und abgeben: Note, Fehler mit Lösung, Ergebnis in Aufgabe 1 („bestes Ergebnis“).
- Farben wie bei den anderen E-Learnings (Bildschirmfoto hell und dunkel)?
- Papierversion: Probetest mit Notenschlüssel und Lösungsblatt, fester Variante.
