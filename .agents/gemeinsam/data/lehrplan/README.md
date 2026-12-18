# Kompetenzlisten der Lehrpläne

Je Lehrplan eine Datei `<lehrplan>.txt` (z. B. `metall-grundbildung.txt`), nie der Lehrplan selbst (kein PDF, keine Kopie
der Webseite). Oben als Kommentar Beruf(e), Quelle und Stand, darunter je Kompetenzerwartung eine Zeile:

```
# Berufe: …
# Quelle: <URL>
# Stand: <laut Dokument>, abgerufen <Datum>
# LF1 | <Titel des Lernfelds> | <Stunden>
LF1.1 | <Wortlaut>
```

Kürzel: Lernfeldnummer nach dem Lehrplan, dahinter die Nummer des Spiegelstrichs (ohne Spiegelstriche: des Satzes).
Kürzel werden nie umnummeriert; ein neuer Lehrplan bekommt eine neue Datei mit Jahr. An der Seite:
`data-lehrplan="<lehrplan>:LF1.1"`, im Bestand in `<Kapitel>/quellen/bausteine.txt`. Neue Dateien und Zeilen darf jede
und jeder ergänzen, ändern oder löschen nur Werkzeug-Verantwortliche. Die Listen holt der Helfer `schuldaten-agent`.
