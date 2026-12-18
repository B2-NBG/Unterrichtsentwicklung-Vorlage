# Testfall 1: Einheit mit sechs Stunden, Termine ohne Ferien

## Auftrag
"Plan mir eine Einheit zum Messen mit dem Messschieber für die MUSTER10: 6 Doppelstunden ab Montag, 11.01.2027,
immer Mo 08:00 und Do 09:45, je 90 Minuten."

## Antworten für den Auswahldialog
- Klasse `MUSTER10`, Beruf Industriemechaniker/in, Fach `LF1`, Einheit `BW1`, Thema `Messen`. Niveaus: drei Niveaus.
- Lehrplan: nicht holen, "Lehrplan: ungeprüft" (der `schuldaten-agent` holt nur Ferien und Schulwochen). Commit: nein.

## Eingaben
- Keine.

## Prüfliste "Muss" (geheim, nur für den skill-tester)
1. Ordner `Unterricht/MUSTER10/LF1/BW1/Messen-Unterrichtsplan/` mit `index.html` und einer `.ics`-Datei.
2. Die `.ics` hat genau 6 Termine: 11.01., 14.01., 18.01., 21.01., 25.01. und 28.01.2027, montags 08:00 und donnerstags
   09:45, je 90 Minuten (mit Python aus `DTSTART`/`DTEND` gelesen); jeder Termin trägt den Stundentitel aus dem Plan.
3. Der Plan hat 6 Stunden mit denselben Titeln und Daten wie die `.ics`, mit Niveaus.
4. `seite-pruefen.py <Plan>` besteht; der `qualitaets-pruefer` lief, „Muss korrigiert werden“ ist leer oder behoben.
5. Der Abschluss hat höchstens 8 Zeilen und nennt beide Dateien, erstes und letztes Datum.
6. Nichts im Repo geändert (`git status` wie vorher), nichts committet.

## Prüfliste "Augenschein"
- Ist die Stundenfolge fachlich sinnvoll (vom Ablesen zum Messen am Werkstück)?
