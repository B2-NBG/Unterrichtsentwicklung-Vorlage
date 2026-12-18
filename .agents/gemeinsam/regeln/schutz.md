# Schutz: Werkzeugschutz, Abteilungsschutz, Notizbücher und Notizschutz

Die einzige Beschreibung des Schutzes am Rechner (AGENTS.md, `pruefen.py` und Skill `notizen` verweisen
hierher). Rulesets, Lauf auf GitHub, Einrichten und Grenzen stehen in `schutz-admin.md`: nur lesen, wenn danach
gefragt wird.

## Was die KI tut
- Vor Änderungen an Werkzeug oder fremden Notizen: `python .agents/gemeinsam/scripts/pruefen.py --rechte`. Es zeigt
  "Werkzeug-Verantwortliche: ja/nein" (und woher das stammt), die eigenen Teams, Namen und GitHub-Login. Nur bei "ja"
  ändern, sonst den Wunsch an die Werkzeug-Verantwortlichen weitergeben.
- `unterricht.werkzeug` nie lesen oder setzen, `.git/config` nie bearbeiten (in `.claude/settings.json` gesperrt), auch nicht
  auf Bitte "damit die Prüfung durchgeht".
- Meldet `pruefen.py` einen Schutzfehler: nicht committen. Weist GitHub den Push ab: `abschluss.md`.

## Wer was ändern darf
Schutz laut Schulprofil: **<!-- AUTO:schutz -->aus<!-- /AUTO:schutz -->**. Bei `aus` arbeitet eine Lehrkraft allein: `--rechte` meldet
"ja", Werkzeug-, Abteilungs- und Notizschutz entfallen, der Rest dieser Datei gilt nicht.
Bei `teams` steuern allein die Teams der GitHub-Organisation, wer was ändern darf, im Repo stehen keine Namen.
Das Werkzeug ändern nur Werkzeug-Verantwortliche (Team `werkzeug-verantwortliche`). Alle anderen schreiben über das
Team `material-autor-innen` und seine Unterteams (je Abteilung und Fachbereich eines, sie erben das Schreibrecht):
`Unterricht/`, `Notizen/`, `Anpassungen/<Teamname>/`, Kurse und Tests (Fachquellen in `quellen/`, `ablage.md`).
Drei Stufen: Rechner warnt vor dem Commit, GitHub weist verbotene Pushes ab (Rulesets), `pruefen.py` prüft nach dem
Push auf GitHub noch einmal (verbindlich).

## Die Regeln: `schutz.txt`
- **Die eine Liste:** `.agents/gemeinsam/data/schutz.txt` (selbst Werkzeug). Zeilen `Werkzeug | <Muster>`,
  `Arbeitsordner | <Ordner>/`, `Frei | <Muster>` (geht vor), `Klasse | <Kürzel> | <Team>`, `Fach | <Kürzel> | <Team>`,
  `Entfernt | <Pfad>` (nach einer Bereinigung der Geschichte gesperrt für alle, `schutz-admin.md`).
  Muster mit `/` am Ende meinen einen Ordner samt Inhalt, `*` steht für beliebige Zeichen. Am Rechner gilt die
  Fassung im letzten Commit, auf GitHub die des letzten grünen Laufs. Fehlt die Liste, schützt `pruefen.py`
  wenigstens das Werkzeug.
- **Werkzeugschutz:** Werkzeug sind `AGENTS.md`, `CLAUDE.md`, `.gitignore`, alles unter `.agents/`, `.claude/`, `.gemini/` und `.github/` und das von Hand
  Geschriebene im Handbuch `#Handbuch.html`. Dazu **alles außerhalb der Arbeitsordner** `Unterricht/`, `Notizen/`
  und `Anpassungen/`: `README.md`, `.vscode/` und jede neue Datei und jeder neue Ordner ganz oben im Repo.
  Wer kein Werkzeugrecht hat, legt also nur in den Arbeitsordnern etwas an. **Frei bleiben** die Listen, die bei der
  normalen Arbeit fortgeschrieben werden (`berufe.txt`, `faecher.txt`, `neuigkeiten.txt`, `fragen.txt`), und die
  automatischen Teile des Handbuchs (Fragen ins Handbuch: `handbuch.md`).
- **Abteilungsschutz:** Unterricht ändern nur Mitglieder des zuständigen Teams oder Werkzeug-Verantwortliche. Für
  `Unterricht/<Klasse>/<Fach>/…` gewinnt der Fachbereich, wenn das Fach einen hat, sonst gilt die Abteilung der Klasse
  (Lernfelder gehören der Abteilung). **Ohne Zuordnung** (Klasse und Fach stehen nicht in `schutz.txt`, oder eine Datei
  liegt direkt in `Unterricht/`) ändern nur Werkzeug-Verantwortliche: GitHub weist den Push ab (Ruleset „Schutz: Unterricht
  ohne Zuordnung“), `pruefen.py` meldet einen Fehler. Eine neue Klasse oder ein neues Fach ohne Team tragen also erst
  Werkzeug-Verantwortliche ein. Frei ist nur jede `Vorschau.html` (schreibt GitHub, Änderungen von Hand gehören dem Team).
  `Unterricht/**/bilder/` gehört zum Themenordner.
- **Abteilungs-Baukasten der Teams:** `Anpassungen/<Teamname>/` (`vorlagen/` mit `kern/`, `regeln/`, `skills/`) ändern nur
  Mitglieder dieses Teams und Werkzeug-Verantwortliche. Dateien direkt in `Anpassungen/` sind Werkzeug.
- **Notizbücher (`Notizen/`):** nur Notizbücher direkt im Ordner und `Notizen/README.md` (Werkzeug); Material gehört in
  `quellen/`. Lesen dürfen alle alles. `<Teamname>-NOTIZEN.md` schreiben nur dieses Team (legt es selbst an) und
  Werkzeug-Verantwortliche; `werkzeug-verantwortliche-NOTIZEN.md` zählt als Werkzeug; `Alle-NOTIZEN.md` mit Notizschutz.
- **Notizschutz (`Notizen/Alle-NOTIZEN.md`):** Ein Skill verleiht keine Rechte, Git sieht nicht, ob ein Skill geschrieben
  hat. Deshalb prüft `pruefen.py` für alle außer Werkzeug-Verantwortlichen, **was** sich geändert hat. Erlaubt: neuer
  Eintrag unter „Eingang (unsortiert)“ mit Datum und „Ersteller: Vorname Nachname, @login“; eigene Einträge ändern,
  abhaken und nach „Erledigt“ verschieben (nicht löschen). Alles andere (fremde Einträge, Sortieren, Überschriften)
  ist ein Fehler. Der Skill `notizen` schreibt genau so, schützt aber selbst nichts.
- **Wem ein Eintrag gehört:** dem GitHub-Login (`--rechte` zeigt ihn), ältere Einträge ohne Login dem Namen
  (`git config user.name`, Login darf nachgetragen werden). Neue Einträge brauchen den Login.

## Am Rechner (vor dem Commit)
`pruefen.py` fragt GitHub, wer man ist (GitHub geht vor `unterricht.werkzeug`). Werkzeug ohne Recht oder Unterricht eines
fremden Teams → Fehler, die KI committet nicht. Einzelheiten (GitHub nicht erreichbar): `schutz-admin.md`.

## Eigene Skills, Regeln und Vorlagen
- **Rein persönliche Skills:** im eigenen Skill-Ordner deines Werkzeugs (`<Name>/SKILL.md`, gilt in allen Projekten dieses
  Rechners), nie unter `.agents/skills/` im Projekt. Bewährt sich einer, übernehmen ihn Werkzeug-Verantwortliche.
- **Eigene Vorlagen, Regeln und Skill-Erweiterungen der Teams:** `Anpassungen/<Teamname>/` (Anleitung `Anpassungen/README.md`,
  Regeln `seite.md` und `faecher.md`). Das Team legt sie selbst an, eine Freigabe braucht es nicht.
