# Einrichtung: neuer Rechner, Teamordner, Passwort, im Browser arbeiten

Nur lesen, wenn etwas fehlt oder ein Rechner neu eingerichtet wird (auch bei Kolleg/innen). Workflow, Secrets, Flow und
Rulesets: `einrichtung-admin.md` (nur auf Nachfrage).

## Teamordner (nur bei Zustellung `power-automate`)
Zustellweg laut Schulprofil: **<!-- AUTO:zustellung -->download<!-- /AUTO:zustellung -->** (bei `download` entfallen dieser Abschnitt und
"Linkseite", die Pakete kommen als Download des Laufs, `zustellung.md`).
In den Teamordner <!-- AUTO:teamordner -->(im Schulprofil keiner, Zustellung "download")<!-- /AUTO:teamordner --> (OneDrive/SharePoint) stellt nur GitHub zu, nach jedem Push:
Lernpakete (`Pakete/<Klasse>/<Fach>/`), Kurse (`Kurse/<Klasse>[/<Fach>]/`), Tests (`Tests/…`), KI-Chats (`KI-Chats/…`) und das Handbuch. Dafür braucht ein
Rechner den Teamordner nicht. Am Rechner wird er nur gelesen: Download-Links für den Kursbau (`linkseite.py`), die
Prüfung `kette-pruefen.py --zugestellt` und das Hochladen von Kursen, Tests und KI-Chats in die Lernplattform.

**Prüfen und einrichten:** `python .agents/gemeinsam/scripts/linkseite.py --teamordner` zeigt, wo der Teamordner liegt,
oder gibt die Anleitung aus (am Mac Festplattenvollzugriff für VS Code, sonst "Operation not permitted"; Fenster öffnen:
`open "x-apple.systempreferences:com.apple.preference.security?Privacy_AllFiles"`). Die Anleitung der Lehrkraft ganz
weitergeben, nach ihrem "fertig" erneut prüfen. Liegt der Ordner an einer ungewöhnlichen Stelle:
`git config unterricht.ziel "<Pfad zum Ordner <SYNC>>"`. Nachzuholen ist nichts: GitHub stellt auch ohne Teamordner zu.

Im Teamordner wird nie gelöscht: Umbenannte oder entfernte Pakete, Kurse und Tests bleiben dort liegen, bis die
Lehrkraft sie löscht.

## Linkseite (nur bei `power-automate`)
Download-Links holt `python .agents/gemeinsam/scripts/linkseite.py` (Adresse aus `UNTERRICHT_LINKSEITE`,
`git config unterricht.linkseite` oder der Verknüpfung `# <Plattform-Kurz>-Links` im Teamordner; sie enthält einen
Schlüssel: nie ins Repo, nie in den Chat). Das Passwort der Linkseite fragt das Skript selbst in einem Fenster ab
(Einzelheiten: `einrichtung-admin.md`); nie im Chat danach fragen, nie ausgeben. "ohne Link": Paket noch nicht im
Teamordner oder OneDrive noch nicht fertig.

## Lehrkraft-Passwort
- Der Hash steht in `.agents/gemeinsam/data/solution-password.txt` (Zeile `hash=`). Die Datei liegt im Repo, damit alle
  Rechner und GitHub denselben Hash nutzen; das Passwort selbst steht nirgends. Jede Seite unter `Unterricht/` muss diesen Hash tragen.
- Fehlt die Datei, ist `hash=` leer oder wird das Passwort geändert: `python .agents/gemeinsam/scripts/pw-hash.py` (am Mac `python3`)
  starten, ohne Argument (`--uebertragen` übernimmt den gespeicherten Hash in alle bestehenden Seiten). Es fragt in einem verdeckten
  Fenster, auch wenn die KI es startet (Skill schule-einrichten); danach betroffene Lernpakete neu bauen und die Datei mit committen.

## Aktueller Stand, roter Lauf
`pruefen.py --start-pull` holt `main` beim Start und vor jeder Anfrage (Hook, überschreibt nie lokale Arbeit); meldet er
einen Hinweis, sagt die KI der Lehrkraft, warum. Einzelheiten dazu und zum roten Lauf (Mail von GitHub): `einrichtung-admin.md`.

## Neu klonen nach einem Neubeginn
Haben Werkzeug-Verantwortliche die Git-Geschichte bereinigt, melden Hook, `pruefen.py` und Pre-Push-Hook "Veralteter Klon"
und halten Commit und Push auf. Dann: 1. `python .agents/gemeinsam/scripts/pruefen.py --retten` (sichert die eigene Arbeit
nach `NurLokal/alte-arbeit-…/`, ändert nichts). 2. VS Code schließen, den Ordner umbenennen (`…-alt`), neu klonen wie beim
ersten Einrichten. 3. Die Dateien aus `alte-arbeit-…/dateien/` an dieselbe Stelle im neuen Klon kopieren, die KI prüft und committet. Den alten Ordner danach löschen.

## Diagnose und Notfall-Rettung
- **Alles auf einmal prüfen (Schritt 8 im Handbuch):** `python .agents/gemeinsam/scripts/pruefen.py --einrichtung` prüft Python,
  Ablageort (ein Klon in OneDrive/iCloud/SharePoint wird als Fehler abgewiesen), Git-Kennung, GitHub-Teams, Browser, Passwort und Teamordner.
- **Festgefahrener Git-Stand oder abgewiesener Push (`GH013`):** `python .agents/gemeinsam/scripts/pruefen.py --retten` sichert alle
  lokalen Änderungen nach `NurLokal/rettung-…/`, setzt `main` sauber auf `origin/main` zurück und spielt nur erlaubte Dateien wieder ein.

## Im Browser arbeiten (Cloud-Sitzung)
- **Dev Container / Codespaces:** gibt es in diesem Repo nicht und sind nie Voraussetzung. Keinen `.devcontainer/` anlegen.
- **Cloud-Sitzung der KI** (Web-Oberfläche des Anbieters): Terminal und Python sind da, die Passwortdatei kommt mit dem Repo.
  Fehlt sie doch, bekommen Lösungen keinen Hash: vor dem Fertigmelden sagen. Lässt die Sitzung den Push auf `main` nicht zu: AGENTS.md, Abschnitt Git.
  Die Prüfung vor dem Commit kennt dort weder Login noch Teams: Werkzeug und neue Notizen gehen aus einer Cloud-Sitzung
  nicht. Unterricht geht (Meldung "Teams unbekannt"), verbindlich prüft GitHub nach dem Push.
- **Grenzen im Browser:** Seiten öffnet man über die Vorschau statt per Doppelklick; der Teamordner fehlt (Kurse und
  Tests zum Wiederherstellen im Browser herunterladen: aus SharePoint bzw. aus dem Lauf auf GitHub); ohne installierten Browser läuft nur die statische Prüfung.
- **vscode.dev / github.dev** (Taste `.` im Repo): nur zum Lesen. Korrekturen laufen immer über die KI (am Rechner
  oder in einer Cloud-Sitzung), nie von Hand im Browser: Dort gibt es kein Terminal, keine Prüfung vor dem Commit und keinen Bau durch die KI.

## Skripte
Python 3, nur Standardbibliothek (am Mac `python3`), oder `sh`. Kein PowerShell. Für den Browser-Test braucht
`seite-pruefen.py` einen installierten Browser (Edge, Chrome oder Chromium); das Lesen von PDFs braucht, wenn die KI kein eigenes Lesewerkzeug hat, Poppler (`pdftotext`, `pdftoppm`; `werkzeuge.md`).
