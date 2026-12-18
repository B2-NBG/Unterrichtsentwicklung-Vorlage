# Abschluss: prüfen, öffnen, berichten, Paket, Commit

Die Reihenfolge gilt für jede Seite, egal aus welchem Skill: erst prüfen, dann der Lehrkraft zeigen, dann committen
(bei Lernpaketen erst nach ihrem Ja). So kommt nichts Ungeprüftes zu den Schülerinnen und Schülern. Das analoge Arbeitsblatt (`NurLokal/`) wird nie committet.

## 1. Prüfen (vor "Seite ist fertig", immer)
`python .agents/gemeinsam/scripts/seite-pruefen.py <Seite> --arbeitsordner <absoluter Pfad>/pruefen` prüft die Quelle und
die gebaute Fassung in einem Lauf (statisch und im Headless-Browser, die Meldung nennt jede Prüfung) und legt
Screenshot, Leerdruck und PDF-Export als Datei ab: ansehen. Zwischendurch beim Bauen genügt `--schnell` (statisch und
ein Browser-Start, wenige Sekunden); der volle Lauf ist einmal vor "fertig" Pflicht.
- **Seiten ohne die Vorlagen** (Übungs-App, Handbuch): von Hand prüfen, Liste in `handbuch.md`, "Prüfen".
- Besteht eine Prüfung nicht: korrigieren, wiederholen, dann in einer Zeile sagen, was bestanden ist.
- **Mehrere Seiten auf einmal:** je Seite einen Helfer `seiten-pruefer` parallel (`werkzeuge.md`; er berichtet nur, behoben wird danach).
- Meldet die Lehrkraft eine leere Seite oder einen roten Fehlerkasten: um die kopierte rote Meldung bitten, Ursache beheben, erneut prüfen.

## 2. Zur Kontrolle öffnen (nach inhaltlichen Änderungen)
Das E-Learning nach bestandener Prüfung im integrierten Browser öffnen: `code -r "Unterricht/<…>/index.html"` (Quelltext: Rechtsklick → "Öffnen mit…" → "Text-Editor"). Bei mehreren vorher fragen (Auswahldialog, `werkzeuge.md`): **Alle öffnen**, **Eine exemplarisch** (typische wählen, sagen welche), **Keine öffnen**.

## 3. Berichten
Standardsatz (ein Skill kann einen kürzeren vorgeben): "Doppelklick auf `Unterricht/<…>/index.html` zum Öffnen. Mit dem
Knopf 'PDF / Drucken' öffnet die A4-Vorschau: oben wählst du 'Meine Bearbeitung' oder 'Leeres Arbeitsblatt' (Fassung
für Papier), dann drucken oder als PDF speichern." Dazu offene Punkte und Annahmen nennen.

## 4. Paket, Prüfung vor dem Commit, Commit
- Ein Lernpaket baut der Skill baue-lernpaket (`build-scorm.py --source <Themenordner> --aenderung "…"`). Der Text bei
  `--aenderung` erscheint im Handbuch: verständlich fürs Kollegium formulieren. Eine Hauptversion warnt das Skript, weitersagen.
- Vor jedem Commit (`AGENTS.md`): `pruefen.py --erneuern` prüft alles und erneuert Handbuch und Test-Vorschau. Fehler
  beheben, erneuerte Dateien mit committen. Die Commit-Nachricht endet mit `Co-Authored-By:` (`werkzeuge.md`).
- Die letzte Zeile von `pruefen.py` entscheidet:
  - **"Lernpaket betroffen: ja"**: fragen: "Committen und pushen? Nach dem Push ist die Änderung sofort bei den
    Schülerinnen und Schülern (über den Download-Link im Kurs)." Erst nach dem Ja committen und pushen.
  - **"nein"**: selbst committen und pushen (reine Werkzeug-Commits gebündelt, `werkzeuge.md`), danach in einem Satz sagen, was gepusht ist. Kurse und Tests erreichen die
    Schülerinnen und Schüler erst, wenn die Lehrkraft sie in der Lernplattform wiederherstellt.
- Nach dem Push prüft GitHub dasselbe noch einmal, baut Lernpakete und Kurse und stellt sie zu (Teamordner oder Download, etwa
  eine Minute, `zustellung.md`). Lernpakete und Kurssicherungen werden nie committet. Der Lehrkraft sagen: Schlägt der
  Lauf fehl, kommt eine Mail von GitHub, und es wird nichts zugestellt. Kontrolle bei Bedarf:
  `python .agents/gemeinsam/scripts/kette-pruefen.py --zugestellt`.
- **GitHub weist den Push ab** („GH013: Repository rule violations“, als Ganzes, `schutz.md`): gesperrter Pfad (Werkzeug/fremdes Team), Datei
  über 5 MB oder `.h5p`/`.zip`. Nie erzwingen, keinen anderen Branch/Weg suchen, keine Rulesets ändern. Anhalten, gesperrte Dateien zeigen und auf
  Wunsch `python .agents/gemeinsam/scripts/pruefen.py --retten` nutzen (sichert alles nach `NurLokal/rettung-…/`, behält Erlaubtes im Arbeitsbaum).
- **„Bypassed rule violations“** (Push geht durch): normal im eigenen Bereich (Team, Werkzeug): GitHub setzt das Schreibrecht als Ausnahme einer Sperre um. Nicht als Problem melden.
