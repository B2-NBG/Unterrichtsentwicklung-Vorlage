# Schutz für Admins: Rulesets, Lauf auf GitHub, Einrichten, Grenzen

Nachschlagewerk für Werkzeug-Verantwortliche und Admins (Teil von `schutz.md`). Nur lesen, wenn danach gefragt wird.

## Auf GitHub: vor dem Push gesperrt (Rulesets)
- **Was gesperrt ist:** `schutz-github.py` macht aus `schutz.txt` die Rulesets des Repos (Settings → Rules →
  Rulesets), alle heißen „Schutz: …“:
  - „Schutz: Werkzeug“: die Werkzeug-Muster und alles außerhalb der Arbeitsordner (`*`, `**/*`), ausgenommen die
    Arbeitsordner und die Frei-Muster. Vorbei darf `werkzeug-verantwortliche`.
    `#Handbuch.html` ist nicht gesperrt (automatische Teile, Commit von GitHub), das von Hand Geschriebene prüft
    `pruefen.py` nach dem Push.
  - „Schutz: <team>“ je Team: seine Klassen (`Unterricht/<Klasse>/`), Fächer (`Unterricht/*/<Fach>/`), sein
    Notizbuch (`Notizen/<team>-NOTIZEN.md`) und seinen Anpassungsbereich (`Anpassungen/<team>/`), ausgenommen die Frei-Muster und in den eigenen Klassen die Fächer anderer Teams. Vorbei dürfen das Team und
    `werkzeug-verantwortliche`.
  - „Schutz: Unterricht ohne Zuordnung“: alles in `Unterricht/`, ausgenommen die Klassen und Fächer mit Team (Zeilen
    `Klasse` und `Fach`) und die Frei-Muster. Vorbei darf `werkzeug-verantwortliche`. So entstehen keine Klassen, Fächer
    ohne Team in den Sammelordnern oder Dateien direkt in `Unterricht/` an `schutz.txt` vorbei.
  - „Schutz: main“: kein Force-Push, kein Löschen von `main`, für alle.
  - „Schutz: Dateigröße“: Dateien über 5 MB und `.h5p`/`.zip` (wie `pruefen.py`, steht im Skript, nicht in
    `schutz.txt`). Vorbei dürfen nur Owner der Organisation. Hält auch eine alte Historie mit großen Dateien
    draußen, wenn jemand nach einer Bereinigung der Historie nicht neu klont („File size limit exceeded“ bzw.
    „File extension is restricted“).
  - „Schutz: Entfernt“: die Zeilen `Entfernt | <Pfad>` in `schutz.txt` (bei der Bereinigung der Geschichte entfernt),
    **ohne Ausnahme**, auch nicht für Owner. Weist einen Push ab, der diese Pfade zurückbringt, auch nach `git pull --rebase`
    aus einem veralteten Klon. `pruefen.py` meldet dieselben Pfade vor dem Commit.
- **Wie es wirkt:** auf allen Branches, auch für Commits über die GitHub-Webseite und für
  den Commit von GitHub selbst (der ändert nur Handbuch und Vorschau, beides ist frei). Groß- und Kleinschreibung
  der Pfade spielt keine Rolle. Ein Push wird **als Ganzes** abgewiesen, auch das Erlaubte darin
  („GH013: Repository rule violations“, „File path is restricted“, darunter die Dateien): `abschluss.md`.
  Ein Merge-Commit nach `git pull` ohne Rebase, der fremde Werkzeugänderungen von `main` mitbringt, geht durch.
- **Owner der Organisation** kommen an den Push-Rulesets vorbei, Admins des Repos können Rulesets ändern.
- **Prüfen:** `python .agents/gemeinsam/scripts/schutz-github.py --pruefen` vergleicht GitHub mit `schutz.txt`.
  Der Workflow macht das in jedem Lauf (Schritt „Rulesets passen zu schutz.txt?“, liest mit dem `GITHUB_TOKEN`):
  Fehlt ein Ruleset, ist eines abgeschaltet oder weicht es ab, wird nichts zugestellt. Wer vorbei darf, zeigt
  GitHub nur Admins: Das vergleicht nur `--pruefen` am Rechner eines Admins.
- **Notfall:** Sperrt ein Ruleset alle oder GitHub selbst aus, stellt ein Admin es unter Settings → Rules →
  Rulesets auf „Disabled“. Der nächste Lauf ist dann rot (gewollt), bis `--anwenden` wieder gelaufen ist.

## Auf GitHub (nach dem Push)
- **Zweite Sicherung:** Werkzeug- und Abteilungsschutz greifen hier nur noch, wenn ein Ruleset fehlt oder jemand
  daran vorbei durfte. Notizschutz und das von Hand Geschriebene im Handbuch prüft weiter nur diese Stufe. Sie ist
  jetzt verlässlich, weil Workflow und `pruefen.py` selbst gesperrt sind.
- **Jeder Push zählt für sich:** GitHub prüft alles seit dem letzten grünen Lauf, aber jeden Push einzeln: Was er
  geändert hat, muss die Person dürfen, die ihn gepusht hat. Der Workflow liefert dafür Commit und Person jedes Laufs
  seit dem letzten grünen (`UNTERRICHT_PUSHES`). Liefert GitHub diese Liste nicht vollständig (Fehler der API, kein grüner
  Lauf unter den 100 neuesten), wird der Lauf rot, statt alles dem letzten Push zuzuordnen. Es zählt nur, was sich wirklich geändert hat: Wurde eine Änderung
  zurückgenommen, ist sie erledigt. Ein späterer Push gibt nichts frei, auch nicht von Werkzeug-Verantwortlichen.
- **Was dann angehalten wird:** Werkzeug ohne Werkzeugrecht, gelöschte/geänderte Zeilen in den `Frei`-Listen ohne Werkzeugrecht,
  unlesbare Teams, abweichende Rulesets und Fehler im Handbuch halten **alles** an.
- **Zurückhalten (Schutz- und Inhaltsfehler je Bereich):** Ein Fehler in `Unterricht/` oder `Notizen/` (Abteilungs- oder Notizschutz,
  manuell geänderte fremde `Vorschau.html`, aber auch vergessene Lernpaket-Version, fehlerhafter Steckbrief/Kursplan, defektes
  Test-XML, fehlender `loesung-hash` oder Datei über 5 MB) hält nur das Betroffene an: den Themen-/Test-Ordner bzw. Kursplan
  samt abhängigen Kursen (`paket-zustellen.py --ohne <Datei>`). Alles andere wird sofort zugestellt.
- **Ruhiges Kollegium & Zustell-Stand:** Das Artefakt `zustellung-stand` merkt sich `zugestellt_bis` und offene Rückhalte, damit
  Folge-Pushes gesunde Pakete nicht erneut bauen. **Rot (Exit 1)** endet nur der Lauf, dessen Push einen Rückhalt verursacht oder
  berührt hat (`pruefen.py --aktueller-push`); unbeteiligte Folge-Pushes enden **grün** mit `::warning::` und Zusammenfassung.
- **Freigeben:** nur, wer den Lauf wiederholt (Actions → Lauf → Re-run jobs; wechselt automatisch auf aktuellen `origin/main`),
  nachdem er sich die Änderung angesehen hat: ein Mitglied des genannten Teams für dessen Bereich, Werkzeug-Verantwortliche für
  alles. Oder der Fehler wird per Commit/Revert behoben und gepusht – der nächste Lauf holt das Freigegebene automatisch nach.
- **Lauf von Hand:** nur Werkzeug-Verantwortliche (`pruefen.py --von-hand`). Auch der Handlauf prüft die Kette und lässt aktuell
  Zurückgehaltenes aus, sofern nicht ausdrücklich `zurueckgehaltenes_freigeben` angehakt wird.
- **Zugang zu den Teams:** Die Mitglieder liest `pruefen.py` im Lauf über eine GitHub-App der Organisation (nur
  Leserecht „Members“, Variable `TEAM_APP_CLIENT_ID` und Secret `TEAM_APP_KEY`), einmal je Team, Unterteams eingeschlossen. Fehlt der
  Zugang oder ein Team, ist der Lauf rot („konnte die Mitglieder des Teams … nicht lesen“) und nichts wird zugestellt.
  Neu einrichten: Organisation → Settings → Developer settings → GitHub Apps → New GitHub App (Webhook aus,
  Organization permissions → Members: Read-only, nur für diese Organisation), „Generate a private key“, „Install App“
  für die Organisation, dann die Client-ID der App (Seite der App, „Client ID“, beginnt mit `Iv`) als Variable und den Inhalt der
  `.pem`-Datei als Secret eintragen (`gh variable set TEAM_APP_CLIENT_ID --env zustellung --body <Client-ID>`,
  `gh secret set TEAM_APP_KEY --env zustellung < Datei.pem`). Ältere Einrichtungen mit dem Secret `TEAM_APP_ID` (App-ID)
  laufen weiter, der Workflow nimmt es, solange die Variable fehlt.
  Der Schlüssel kommt nie ins Repo und nie in den Chat.

## Einrichten
- **Neue Kolleg/innen:** auf GitHub in das Team ihrer Abteilung und ihrer Fachbereiche aufnehmen, mehr nicht.
- **Neues Team:** als Unterteam von `material-autor-innen` anlegen (sichtbar, nicht geheim) und in `schutz.txt`
  zuordnen. Neue Klasse oder neues Fach: Werkzeug-Verantwortliche tragen die Zeile in `schutz.txt` ein.
- **Nach jeder Änderung an `schutz.txt`:** `pruefen.py` lässt Änderungen an `schutz.txt` vor dem Commit nur mit Admin-Recht am
  Repo durch und erinnert vor `git push` an `python .agents/gemeinsam/scripts/schutz-github.py --anwenden` (so ist der Lauf gleich
  grün). `--anwenden` zeigt, was es anlegt, ersetzt oder löscht; andere Rulesets fasst es nicht an. `--zeigen` gibt sie als JSON aus.
- **Neue Werkzeug-Verantwortliche:** ins Team `werkzeug-verantwortliche` aufnehmen. Jeden ihrer Rechner richten sie
  einmal selbst ein (`git config unterricht.werkzeug ja`), damit sie auch ohne Verbindung zu GitHub arbeiten können.

## Neubeginn der Geschichte (Bereinigung mit `git filter-repo`)
Wer nicht neu klont, brächte die alte Geschichte zurück (Merge oder `pull --rebase`, dann Push). Dagegen: die Markierung
`.agents/gemeinsam/data/neubeginn.txt` (`neubeginn.py`, gelesen aus `origin/main`), Hook, `pruefen.py`, Pre-Push-Hook,
`--retten` (sichert nur) und die Prüfung auf GitHub („Dieser Push bringt Commits aus der alten Git-Geschichte zurück“).
1. **Vorlauf:** Dieser Schutz muss bei allen angekommen sein (ein alter Klon führt nur den Code aus, den er hat):
   frühestens zwei Wochen nach dem Einbau, Termin im Kollegium ankündigen, alle pushen vorher ihre Arbeit.
2. **Pfade festlegen:** jeden entfernten Pfad als `Entfernt | <Pfad>` in `schutz.txt` (fester Pfad oder Ordner mit `/`),
   committen, `schutz-github.py --anwenden`, pushen. Ab jetzt weist GitHub diese Pfade ab.
3. **Bereinigen** in einem frischen Klon: `git filter-repo --invert-paths --path <Pfad> …` (Tags werden mit
   umgeschrieben), Ergebnis prüfen (`git log --stat`, `pruefen.py --erneuern`).
4. **Force-Push** (nur Owner): „Schutz: main“ kurz abschalten, `git push --force origin main` und `git push --force origin --tags`,
   alte Tags und Branches auf GitHub löschen, „Schutz: main“ sofort wieder einschalten, `schutz-github.py --pruefen`.
5. **Markierung:** den eben gepushten Kopf eintragen: `Neubeginn | <git rev-parse HEAD> | <Datum> | <Grund>`, committen,
   pushen. Ab jetzt meldet jeder alte Klon „Veralteter Klon“ und hält Commit und Push auf.
6. **Kollegium:** Zeile in `neuigkeiten.txt`, alle klonen neu (`einrichtung.md`, „Neu klonen nach einem Neubeginn“).
   Einen eigenen alten Klon nie weiterverwenden.
- **Rot auf GitHub nach einem Neubeginn:** Hat doch jemand alte Commits gepusht, wird nichts zugestellt. `main` auf den Stand
  vor diesem Push zurücksetzen (Schritt 4, nur Owner), die Person bitten, mit `--retten` zu sichern und neu zu klonen.

## Grenzen
- Rulesets sperren Pfade, keinen Inhalt: Notizschutz und das von Hand Geschriebene im Handbuch bleiben eine
  Nachkontrolle (erkennen und zurückhalten, die Änderung liegt trotzdem auf `main`).
- Rulesets ändern (`--anwenden`, Notfall) kann nur, wer Admin am Repo ist. Das sind zwei Personen, beide
  auch Owner der Organisation (Vertretung).
- Wer vorbei darf, bestimmen die Teams: Team-Maintainer können Mitglieder aufnehmen.
- Ein neuer Branch auf einem **alten Commit** bringt keine geänderte Datei mit und wird nicht abgewiesen. Von dort
  ließe sich ein älterer Stand des Workflows von Hand starten. Er bekommt aber keine Secrets und kann nichts
  zustellen: Sie liegen im Environment `zustellung`, das nur `main` nutzen darf.
- Kein `CODEOWNERS`: Ohne Pull Requests zeigt es nur an, wer zuständig ist. Das steht in `schutz.txt`.
- Bei älteren Notizen ohne Login zählt der Name (`user.name`), den jede und jeder frei einstellen kann. Wer
  gepusht hat, steht aber immer im Lauf; mit dem Login nachgetragen ist auch das sicher.

## Am Rechner im Einzelnen (aus `schutz.md`)
- **Wer man ist:** `pruefen.py` fragt GitHub mit der gespeicherten Git-Anmeldung (`git credential fill`, nur lesen, die
  Anmeldung wird nie angezeigt oder gespeichert). GitHub geht vor: Steht `unterricht.werkzeug ja` auf einem Rechner, obwohl
  man nicht im Team ist, gilt der Schutz trotzdem (mit Warnung). Nur wenn GitHub nicht erreichbar ist, entscheidet
  `git config unterricht.werkzeug ja` (setzt nur die Lehrkraft selbst).
- **Was geprüft wird:** Werkzeug geändert ohne Werkzeugrecht → Fehler. Unterricht eines fremden Teams → Fehler, die KI
  committet nicht; ist GitHub nicht erreichbar, nur eine Warnung, wenn man im Bereich dieses Teams noch keine Commits
  hat (Git-Geschichte, `user.email`). Notizschutz wie oben. Werkzeug-Verantwortliche prüft der Rechner nicht.
- **Wem ein Eintrag gehört:** Am Rechner fragt `pruefen.py` den Login mit der gespeicherten Git-Anmeldung ab, auf GitHub
  zählen die Logins der Personen, die gepusht haben (nicht fälschbar). Am Rechner ohne Verbindung genügt vorerst der Name.
