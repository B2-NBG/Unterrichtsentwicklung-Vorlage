# Quell-Module der Vorlage Standardvorlage.html

Stil und Script von `Standardvorlage.html` liegen hier in kleinen Dateien (höchstens 400 Zeilen), damit Menschen und KI
nur den Teil lesen und ändern müssen, um den es geht. Für die Seiten ändert sich nichts: Sie laden weiter die Dateien in
`../kern/`.

- **Ein Ordner je Kern-Datei** (`Standardvorlage.head.css/`, `Standardvorlage.scripts-1.js/`, `Standardvorlage.scripts-2.js/`).
  Die Module darin, nach Namen sortiert und aneinandergehängt, ergeben genau den Inhalt der Kern-Datei. Die Nummer vorn
  legt die Reihenfolge fest.
- **Ein Modul ist ein Ausschnitt, kein eigenständiges Script:** Das Script der Vorlage ist eine einzige Funktion
  (`(function () { … })();`). Sie beginnt im ersten Modul und endet im letzten, alle Module teilen ihre Variablen.
- **Ändern:** das Modul bearbeiten, dann `python .agents/gemeinsam/scripts/sync-vorlage.py --vorlagen` (überträgt in
  `Standardvorlage.html`, die Vorlagen der Teams und `kern/`), danach wie immer Probelauf und
  `--schreiben` für die Seiten (`seite.md`). Wer doch `Standardvorlage.html` direkt ändert: `--vorlagen` verteilt die
  Änderung in die Module. Sind Modul und Vorlage beide geändert, bricht `--vorlagen` ab, ohne etwas zu schreiben.
- **Neues Modul:** an einer Abschnittsüberschrift (`/* ---------- … ---------- */`) teilen, Nummer dazwischen wählen
  (z. B. `55-…` zwischen `50-` und `60-`). Wird ein Modul länger als 400 Zeilen, meldet `pruefen.py` einen Fehler.
- `pruefen.py` prüft, dass Module, Vorlage und Kern zusammenpassen.
