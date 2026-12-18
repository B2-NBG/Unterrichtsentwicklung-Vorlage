# Handbuch für Kolleg/innen und Mitdokumentieren

`#Handbuch.html` (ganz oben im Repo) ist die Startseite für das Kollegium: Der Einstieg fragt "Was willst du tun?" und
zeigt nur den gewählten Weg (nutzen, korrigieren, erstellen). GitHub stellt es nach jedem Push, der es ändert, mit den
Paketen zu. Eigenes Layout mit CSS und JavaScript in der Datei (nicht `Standardvorlage.html`), kein Paket. Bausteine:
Kommentar am Anfang der Datei.

## Mitdokumentieren ist Pflicht
- Wer Skills, Vorlagen, Skripte, Helfer, Regeln, Einstellungen, den Workflow oder `AGENTS.md` ändert, trägt im selben
  Commit oben in `.agents/handbuch/neuigkeiten.txt` eine Zeile ein:
  `TT.MM.JJJJ | ein Satz ohne Technik, aus Sicht der Kolleg/innen`.
- Ändert sich die Bedienung, auch den passenden Abschnitt im Handbuch anpassen.
- `pruefen.py` meldet sonst einen Fehler. Nur bei rein internen Änderungen: `pruefen.py --intern` und "[intern]" in der
  Commit-Nachricht (auf GitHub nur eine Warnung bei Commits einer KI, Zeile "Co-Authored-By", `werkzeuge.md`).
- Neue Skills in `.agents/handbuch/skills.txt` eintragen (`Skill | Wofür | Beispiel`). Die `description` im Kopf der
  `SKILL.md` höchstens 220 Zeichen (steht in jeder Sitzung im Kontext; `<Was der Skill tut>. Verwenden bei <Auslöser>.`)
  und **ohne Doppelpunkt mit Leerzeichen** (sonst wird der Kopf nicht gelesen).
- **"Nimm diese Frage ins Handbuch auf":** Text des Handbuchs ändern nur Werkzeug-Verantwortliche, `fragen.txt` alle.
  1. Sofort im Chat beantworten. 2. Beantwortet das Handbuch sie schon: Zeile in `.agents/handbuch/fragen.txt`
  (`Frage | id des Abschnitts`). 3. Sonst (auch bei einem Fehler im Handbuch) mit dem Skill notizen in
  `Notizen/Alle-NOTIZEN.md`: Kurztitel `Handbuch-Frage:` bzw. `Handbuch-Fehler:`, die Frage wörtlich, Unterpunkt mit id
  und Antwortvorschlag. 4. Mit "Werkzeug-Verantwortliche: ja" gleich den Abschnitt ergänzen, Zeile in `fragen.txt`
  schreiben und offene Einträge so erledigen und abhaken.

## Automatisch, nie von Hand ändern
"Was ist neu" und die Zahl der Lernpakete (aus den Themenordnern in `Unterricht/`, deren `index.html` eine Version trägt), Skill-Liste (ohne Helfer), Häufige Fragen, Seitenleiste,
Kennzahlen und Stand: `python .agents/handbuch/handbuch.py` (auch über `pruefen.py --erneuern` und auf GitHub nach jedem
Push). Es prüft Fragen, Links und Pakete im Arbeitsstand.

## Stil: so wenig wie möglich
Geschrieben für Kolleg/innen ohne Technikkenntnis, nach Aufgaben gegliedert, kurze Schritte. Das Lehrkraft-Passwort steht nie im Handbuch.
- **Sichtbar nur Schritte** und was alle brauchen; Hintergründe und Sonderfälle in `<details class="mehr">`.
- **Nicht ins Handbuch, was die KI selbst weiß oder tut** (Ablage, Dateinamen, Helfer, Git, Aufbau von `.agents/`).
- Jedes Kapitel trägt `data-weg` (`nutzen`, `korrigieren`, `erstellen`, `immer`); Neues einem Weg zuordnen.
- **Im Handbuch heißt es "die KI", nie ein Produktname** (auch in `neuigkeiten.txt` und `fragen.txt`, `handbuch.py`
  prüft das). Der Hinweis auf das nötige bezahlte Abo (Pro oder Plus) bleibt im Schritt zur Einrichtung. Keine Dateinamen.
- **Keine Paketliste im Handbuch**, nur Links mit `data-linkseite` zur Linkseite. Deren Adresse (mit Schlüssel) steht nur
  im Handbuch (Entscheidung vom 12.11.2026, Repo privat), nie sonst im Repo, im Chat oder in einer Ausgabe; vor einer
  Veröffentlichung des Repos muss sie raus.
- Das Kapitel "Warum wir so arbeiten" (eine Fassung für alle, keine parallelen Versionen) und der Kasten "Warum mit
  Link" unter "Paket per Link einbinden" bleiben sichtbar, nicht in einen Aufklappkasten verschieben.
- Häufige Fragen stehen unsichtbar (nur über die Suche). "Was ist neu" zeigt die neuesten Lernpaket-Änderungen,
  `neuigkeiten.txt` eingeklappt darunter.

## Prüfen
`python .agents/handbuch/handbuch.test.py`, dann von Hand und einmal im Headless-Browser (auch für Seiten ohne die
Vorlagen, z. B. Übungs-Apps): `<!doctype html>` bis `</html>`; `<section`, `<div`, `<table`, `<ol`, `<ul` so oft wie ihr
schließendes Tag; keine Platzhalter (`[Titel]`, `TODO`), kein Markdown (`**`, `##`); kein `http` in `src=` oder `<link`;
kein roter Fehlerkasten.

## Selbsttest des Werkzeugs
Ändert sich `AGENTS.md`, `.agents/`, `.claude/` oder `.gemini/`, prüft `pruefen.py` auch Köpfe der Skills und Helfer
(`name` wie Ordner bzw. Datei, `description` ohne ": "), Verweise und unveränderte Vorlagen. Gewollte Änderung an
`<style>`/`<script>` einer Vorlage: `pruefen.py --vorlage-bestaetigen` (schreibt `vorlagen-hash.txt`, mit committen).
Rückfall: Git-Tag `werkzeug-stabil`. Nach jedem Werkzeug-Push laufen alle Tests auf GitHub (Werkzeug-Commits bündeln: `werkzeuge.md`). Umbau ohne Wirkung auf Lernpakete
und Kurse: vorher und nachher `python .agents/gemeinsam/scripts/referenz.py` (muss "alles gleich" melden; Minuten).
**Schul- und plattformneutral:** Werkzeugdateien enthalten nie Namen, Kürzel, Farben, Teams, Konten, Plattformnamen oder
Seitenpfade der eigenen Schule; Schulspezifisches kommt aus `schule.txt` (einen Spiegel baut `pruefen.py` zur Kontrolle mit).

## Testfälle für Skills
Skills mit `testfaelle/` (je Fall `<nr>-<kurzname>.md`: Auftrag, Dialog-Antworten, Eingaben aus `eingaben/`, Prüflisten
"Muss" und "Augenschein"): Wer SKILL.md oder eine Teildatei ändert, lässt alle Fälle parallel mit dem Helfer
`skill-tester` laufen, Ergebnis in die Commit-Nachricht ("Testfälle 4/4"); `pruefen.py` erinnert daran. **Kleine
Ergänzung** (Ablauf gleich): Jeder Fall ist teuer, darum nur die berührten Fälle vorschlagen und das Ja der Lehrkraft
abwarten; sie darf alle abwählen ("Testfälle: nicht gelaufen (Wunsch der Lehrkraft)"). Bestanden = alle Muss-Punkte ja;
fällt ein Fall zweimal durch, ist es ein Fehler. Eingaben nur selbst erstellt, Klasse nur `MUSTER10` (Sprache: "sprachlich
schwach"), je unter 5 MB, Dateien, die keine Texte sind, in HERKUNFT.md des Spiegels.
