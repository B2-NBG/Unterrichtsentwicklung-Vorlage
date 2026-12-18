# Einrichtung für Admins: Workflow, Secrets, Flow, Rulesets

Nachschlagewerk für Werkzeug-Verantwortliche und Admins (Teil von `einrichtung.md`). Nur lesen, wenn danach gefragt
wird. Rulesets, Zugang zu den Teams und Freigabe: `schutz-admin.md`.

## GitHub: prüfen, bauen, zustellen ("Bauen und zustellen")
- Workflow `.github/workflows/paket-zustellen.yml` (Zwei-Job-Aufbau: `vorbereiten` ohne Environment erledigt den Einzelbetrieb
  `Schutz | aus` + `Zustellung | download` direkt für GitHub Free; `zustellen` mit Environment `zustellung` übernimmt bei
  `Schutz | teams` oder `Zustellung | power-automate`):
  1. liest das Status-Artefakt `zustellung-stand` (`zugestellt_bis` und offene Rückhalte, Fallback: letzter grüner Lauf),
  2. prüft mit `pruefen.py --seit … --erneuern --zurueckhalten … --aktueller-push …` und erneuert Handbuch sowie gesunde Vorschauen,
  3. committet Erneuertes als `github-actions[bot]` ("Automatisch: Handbuch und Vorschau erneuert [intern]"),
  4. baut nur seit `zugestellt_bis` Geändertes plus frisch Freigegebenes (ohne aktuell Zurückgehaltenes) und stellt es zu.
  Globale Fehler halten alles an; Bereichsfehler in `Unterricht/` oder `Notizen/` halten nur ihren Bereich an und machen nur den
  verursachenden Push rot (`schutz-admin.md`).
- Von Hand (nur Werkzeug-Verantwortliche): GitHub → Actions → "Bauen und zustellen" → Run workflow (`was`, `probe`, optional
  `zurueckgehaltenes_freigeben`). Ohne den Haken `zurueckgehaltenes_freigeben` prüft auch der Handlauf die Kette und lässt aktuell
  zurückgehaltene Pfade aus.
- Secrets (Settings → Environments → `zustellung`, nur `main` darf es nutzen; keine Repository-Secrets): `FLOW_URL`,
  `FLOW_SCHLUESSEL` (Flow), `UNTERRICHT_LINKSEITE` (Adresse der Linkseite für den Kursbau), `TEAM_APP_KEY` (Teams lesen, `schutz-admin.md`). Nie ins Repo,
  nie in den Chat. Dazu in derselben Umgebung die Variable `TEAM_APP_CLIENT_ID` (Client-ID der App, nicht geheim; ältere
  Einrichtungen: Secret `TEAM_APP_ID`).
- Einstellung: Settings → Actions → General → Workflow permissions: **Read and write** (für den Commit des Handbuchs).
- Schulprofil (`schule.txt`): Der Schritt "Schulprofil" liest `Schutz` (in der Fassung des letzten grünen Laufs, im
  Zweifel an) und `Zustellung`. Bei `Schutz | aus` entfallen Zugang zu den Teams und Rulesets, bei
  `Zustellung | download` legt der Lauf die Pakete als Download ab (Actions → Lauf → Artifacts) statt an den Flow.
- Der Flow (Power Automate, eigenes Dienstkonto, Schreibrecht auf den ganzen Ordner `<SYNC>`, `zustellung.md`) nimmt in `Pakete/`,
  `Kurse/`, `Tests/`, `KI-Chats/`, `Feedbacks/`, `Aufgaben/` und `Foren/` samt Unterordnern nur `.html`, `.mbz`, `.xml` und `_scorm.zip` an,
  in `PDFs/` samt Unterordnern nur `.pdf` (leere Arbeitsblätter der Lernpakete), ganz oben nur das Handbuch.
  Er ersetzt eine vorhandene Datei an Ort und Stelle (der Download-Link bleibt) und legt fehlende Unterordner an.

## Power Automate einrichten (nur bei `Zustellung | power-automate`)
Zwei Flows mit einem eigenen Dienstkonto, das nur auf den Teamordner (`schule.txt`, `Teamordner`) schreiben darf:
1. **Zustellung:** Auslöser "Wenn eine HTTP-Anforderung empfangen wird" (POST, JSON mit `pfad`, `datei`, `inhalt`;
   `paket-zustellen.py`, Funktion `schicken`). Zuerst den Kopf `Flow-Kopf` (aus `schule.txt`) mit dem geheimen Schlüssel
   vergleichen, sonst mit 403 antworten. Nur die Endungen oben annehmen, sonst 400. Dann im Teamordner unter `pfad`
   fehlende Ordner anlegen und die Datei `datei` mit `base64ToBinary(inhalt)` anlegen oder ersetzen (ersetzen, nicht neu
   anlegen: Der Freigabelink bleibt). Antwort 200. Die HTTP-Adresse kommt als Secret `FLOW_URL`, der Schlüssel als
   `FLOW_SCHLUESSEL` ins Environment `zustellung`.
2. **Linkseite** (für Lernpakete mit Download-Link im Kurs): Jedes `_scorm.zip` unter `Pakete/` bekommt einen
   Freigabelink "Jeder mit dem Link". Ein zweiter HTTP-Flow (GET, mit Passwort) liefert eine HTML-Tabelle, je Paket eine
   Zeile `<tr data-p="Pakete/…">` mit `<td>Dateiname</td>`, dem Link in `data-link="https://…"` und dem Datum der
   letzten Änderung (`linkseite.py`, `RX_ZEILE` usw.). Die Adresse mit `&pw=…` kommt als Secret `UNTERRICHT_LINKSEITE`
   ins Environment, am Rechner liest `linkseite.py` sie wie in `einrichtung.md` beschrieben.
Probe: GitHub → Actions → "Bauen und zustellen" → Run workflow mit Haken "Probe" (legt nach `<Bereich>/_Pilot/`).

## GitHub: Werkzeug testen ("Werkzeug testen")
- Workflow `.github/workflows/werkzeug-testen.yml` nach jedem Push auf `main`, der `.agents/`, `.claude/`, `.gemini/`,
  `AGENTS.md`, `.github/`, `Anpassungen/` oder in `Unterricht/` eine `index.html` oder ein Bild ändert:
  `seite-pruefen.py --ohne-browser` für jede geänderte Seite. Alle `*.test.py` (parallel, je Kern einer; störende Tests in
  `NACHEINANDER`), gleichzeitig die Browser-Tests `*.test.js` (Chrome des Runners), nur, wenn sich seit dem letzten grünen Lauf das
  Werkzeug geändert hat (`gh run list`, Recht `actions: read`); reine Seiten-Pushes kosten so kaum Minuten. Nur
  Leserechte, ohne Environment und Secrets. Er hält die Zustellung nicht an; ist er rot, mailt GitHub der Person, die
  gepusht hat. Von Hand: Run workflow (alle Tests, alle Seiten).
- Nur in einem Repo mit eigenem öffentlichem Spiegel: Workflow "Spiegel testen" baut ihn daneben und führt darin alle
  Tests aus, nicht nach jedem Push, sondern von Hand (vor jedem Veröffentlichen) und nachts, wenn sich seit dem letzten
  grünen Lauf etwas geändert hat (Startdatum im Workflow). Rot mailt GitHub an die Person, die die `cron`-Zeile zuletzt
  geändert hat.
- **Minuten sparen:** Private Repos haben im kostenlosen Plan begrenzte Actions-Minuten. Werkzeug-Commits gebündelt pushen
  (`werkzeuge.md`). Als Puffer ein Budget setzen: Organisation → Settings → Billing and licensing → Budgets and alerts →
  New budget (Produkt Actions, Betrag festlegen, „Stop usage when budget limit is reached“ an, Alerts bei 75/90/100 %;
  braucht eine Zahlungsart, Preis pro Minute dort prüfen).
- Actions sind auf einen Commit gepinnt, die Version steht als Kommentar daneben (`actions/checkout`,
  `actions/create-github-app-token`, `actions/upload-artifact`). Zweimal im Jahr (Februar, September) neue Versionen prüfen: Commit des Tags mit
  `gh api repos/<action>/git/ref/tags/<tag>` lesen, in allen Workflows eintragen, einen Lauf von Hand machen. Eine neue
  Hauptversion erst nach dem Lesen der Änderungen übernehmen.

## GitHub: eigener Runner (spart Actions-Minuten)
Alle drei Workflows laufen auf `${{ vars.RUNNER || 'ubuntu-latest' }}`. Ist die Repo-Variable `RUNNER` gesetzt (Settings
→ Secrets and variables → Actions → Variables, Wert `unterricht`), laufen sie auf dem eigenen Runner mit diesem Etikett,
sonst bei GitHub. Zurückschalten heißt Variable löschen, ohne Commit. Der Spiegel hat keine Variable und läuft bei GitHub.
Eigene Runner verbrauchen keine Inklusiv-Minuten (die 2025 angekündigte Gebühr ist verschoben, in der Abrechnung prüfen).
- **Folgen:** Ist der Rechner aus, warten Läufe, nach 24 h brechen sie ab (dann Run workflow von Hand). Die Secrets der
  Zustellung liegen beim Lauf auf dem Rechner: eigener Container, sonst nichts darauf, Runner nur an diesem Repo, `.github/`
  nur für Werkzeug-Verantwortliche (`schutz.txt`). Ein Runner arbeitet die Läufe nacheinander ab, ein zweiter im selben
  Container (eigener Ordner, gleiches Etikett) verhindert das Warten.
- **Container (Proxmox, Helper-Script "GitHub-Runner" von community-scripts):** in der Shell des Proxmox-Hosts
  `var_cpu=4 var_ram=6144 var_disk=30 bash -c "$(curl -fsSL https://raw.githubusercontent.com/community-scripts/ProxmoxVE/main/ct/github-runner.sh)"`
  (Ubuntu 24.04, unprivilegiert, nesting; legt Benutzer `runner`, `/opt/actions-runner` und den Dienst `actions-runner`
  an, mit git, gh und Node). Im Container als root ergänzen: `apt install -y python3 wget && wget -q
  https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb && apt install -y ./google-chrome-stable_current_amd64.deb`
  (Chromium aus Ubuntu ist ein Snap und läuft im Container nicht; Tests finden `/usr/bin/google-chrome`).
- **Runner anmelden:** Repo → Settings → Actions → Runners → New self-hosted runner → Linux x64, dort Adresse und Token
  aus der `config.sh`-Zeile ablesen. Im Container: `su - runner -c "cd /opt/actions-runner && ./config.sh --url <Adresse>
  --token <Token> --labels unterricht --unattended"`, dann `systemctl start actions-runner`. Den Download von der
  GitHub-Seite nicht ausführen, das Script hat ihn erledigt. Ein Update des Runners: dasselbe Script im Container erneut
  aufrufen (oder `update`).
- **Zweiter Runner** (Zustellung wartet nicht auf Tests), im selben Container als root:
  `cp -a /opt/actions-runner /opt/actions-runner-2`, dann in `/opt/actions-runner-2`: `rm -f .runner* .credentials* .service;
  rm -rf _work _diag; chown -R runner:runner .` (neuere Runner heißen `.runner_migrated` usw.) (mit `ls -a` prüfen; meldet `config.sh`
  "already configured": nie `config.sh remove` in der Kopie, das meldet den ersten Runner ab, nur die Dateien löschen), dann dort `runuser -u runner -- ./config.sh --url <Adresse> --token <Token> --name github-runner-2 --labels
  unterricht --unattended`, dann `sed 's#/opt/actions-runner#/opt/actions-runner-2#g'
  /etc/systemd/system/actions-runner.service > /etc/systemd/system/actions-runner-2.service && systemctl daemon-reload &&
  systemctl enable --now actions-runner-2`. Das Update-Script kennt nur den ersten; der zweite aktualisiert sich selbst.
- **Prüfen:** Runner steht unter Runners als "Idle". Variable `RUNNER` setzen, "Werkzeug testen" von Hand starten (alle
  Tests, auch Browser), dann ein normaler Push. Rot im Browser-Test: Chrome-Fehler im Log lesen, sonst Variable löschen.
- **Pflege:** Der Runner aktualisiert sich meist selbst; das System monatlich mit `apt update && apt upgrade`. Abmelden: Runners → Remove.

## Aktueller Stand (automatisch holen, aus `einrichtung.md`)
`pruefen.py --start-pull` holt `main` (`git fetch`, `git merge --ff-only`) und überschreibt nie lokale Arbeit. Warten lokale
Commits (gebündelte Werkzeug-Commits) und kam auf GitHub Neues dazu, setzt es sie bei sauberem Arbeitsbaum mit `git rebase`
obenauf; bei Konflikt bricht es ab, lässt alles wie es war und meldet einen Hinweis. Es läuft in VS Code beim Öffnen
und dann alle 5 Minuten (`--immer-wieder 5`, `.vscode/tasks.json`, einmal „Tasks: Manage Automatic Tasks“ → Allow) und als Hook der KI beim Start und vor jeder Anfrage
mit `--hoechstens-alle 5` (`.claude/settings.json`, `.gemini/settings.json`, Gemini fragt einmal nach). KIs ohne Hooks folgen `AGENTS.md`.
Meldet er einen Hinweis, sagt die KI der Lehrkraft, warum. Er setzt den Pre-Push-Hook (`core.hooksPath`, ein eigenes bleibt).

## Roter Lauf (GitHub schickt eine Mail)
Im Protokoll des Workflows "Bauen und zustellen" stehen die Fehler (`::error::` bzw. `FEHLER:`). Meist stimmt der
Steckbrief oder die Version nicht (am Rechner beheben, pushen), ein Kurs wartet noch auf den Download-Link eines
neuen Pakets (Lauf nach 10 Minuten mit "Re-run jobs" wiederholen) oder der Flow antwortet nicht (nur
`power-automate`: Ausführungsverlauf in Power Automate ansehen, dann "Re-run jobs"). Ist die Prüfung rot, wird nichts zugestellt (Ausnahme: `schutz-admin.md`,
"Zurückhalten").

## Linkseite im Einzelnen (aus `einrichtung.md`)
Die Download-Links der Lernpakete holt `python .agents/gemeinsam/scripts/linkseite.py`. Die Adresse liest es aus der
Umgebung `UNTERRICHT_LINKSEITE`, aus `git config unterricht.linkseite` oder aus der Verknüpfung `# <Plattform-Kurz>-Links` (`schule.txt`) im Teamordner (auch bei
OneDrive-Verknüpfungen unter „Meine Dateien“; die Adresse enthält einen Schlüssel: nie ins Repo, nie in den Chat). Die Linkseite
verlangt ein Passwort: Auf GitHub steht es in der Adresse im Secret (`…&pw=…`). Am Rechner fragt `linkseite.py` beim ersten Mal
in einem kleinen Fenster danach und merkt es im Anmeldespeicher von Git (`git credential`, Alt-Einträge aus `.git/config` werden
automatisch übernommen und dort gelöscht). Nie im Chat nach dem Passwort fragen und es nie ausgeben. Meldet es "ohne Link",
liegt das Paket noch nicht im Teamordner oder OneDrive ist noch nicht fertig.
