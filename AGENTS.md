# Mein Unterrichtsprojekt

Hier steht nur, was immer gilt. Alles Weitere steht genau einmal in `.agents/gemeinsam/regeln/` (Wegweiser).

## Über mich <!-- AUTO:ich (aus schule.txt, nicht von Hand ändern: pruefen.py --erneuern) -->
- Ich unterrichte an einer Berufsschule in Bayern (Lehrplan: Bayerischer LehrplanPLUS, https://www.lehrplanplus.bayern.de).
- Klasse, Beruf, Fach und Einheit (Blockwoche, Lernsituation, Modul) wechseln: Sie kommen jedes Mal aus dem Auswahldialog, nie raten. Unsere Lernplattform: Moodle der Schule (eigene Moodle-Instanz der Schule).<!-- /AUTO:ich -->

## Wegweiser: erst lesen, dann arbeiten
Regeldateien werden nur mit Namen genannt (`seite.md`), Skills nennen ihre. Rulesets, Secrets, Flow, Workflow, Freigabe: `schutz-admin.md`, `einrichtung-admin.md` (nur auf Nachfrage). Ohne Skill gilt:

| Wenn du … | lies zuerst |
|---|---|
| Material oder Rückmeldungen anlegst, ablegst oder umbenennst | `ablage.md` |
| Klasse, Beruf, Fach, Einheit, Vorlage oder Niveaus brauchst | `dialog.md` |
| eine Seite (`.html`) oder Vorlage eines Teams baust oder änderst | `seite.md` |
| Unterrichtsmaterial baust oder `Anpassungen/<Teamname>/` nutzt oder änderst | `faecher.md` |
| Text für Schülerinnen und Schüler schreibst | `sprache.md` (<!-- AUTO:sprache -->Pflicht in BVJ, BIK und BFS, sonst Richtschnur<!-- /AUTO:sprache -->) |
| eine Seite fertig meldest, ein Paket baust oder committen willst | `abschluss.md` |
| Skills, Vorlagen, Skripte, Regeln, Einstellungen, diese Datei oder das Handbuch änderst | `handbuch.md` |
| wissen musst, wer was ändern darf, oder GitHub einen Push abweist | `schutz.md` |
| Auswahldialog, Helfer, PDFs, Arbeitsordner oder Co-Authored-By brauchst | `werkzeuge.md` |
| mit Gebautem (`<SYNC>/`), Teamordner, Download-Links oder Zustellung zu tun hast | `zustellung.md` |
| "Teamordner … nicht gefunden" siehst, die Passwortdatei fehlt, ein Rechner neu ist oder in einer Cloud-Sitzung | `einrichtung.md` |

## Wie ich Unterrichtsmaterialien möchte
- Deutsch, kurze klare Anweisungen. **Immer "Schülerinnen und Schüler"** (richtig gebeugt), wo die lange Form stört "Lernende"; nie "Schüler" allein, nie "Schüler/innen", auch in deinen Antworten (`pruefen.py` prüft). Zusammensetzungen ("Schülersicht") und wörtliche Zitate aus Leitbild und Qualitätszielen ("Schüler*innen") bleiben.
- <!-- AUTO:bewertung (aus schule.txt, nicht von Hand ändern: pruefen.py --erneuern) -->Standard sind drei Niveaus: **Einsteigerniveau** blau, **Prüfungsniveau** rot, **Profiniveau** schwarz. Ohne Niveaus ist in jedem Fach erlaubt, aber nie von selbst: bei neuem Unterrichtsmaterial und beim Umbau im Auswahldialog fragen, außer ich habe es schon gesagt.
- Bewertete Pakete: Einsteigerniveau 25 %, Prüfungsniveau 50 %, Profiniveau 25 % der Punkte. Bestehensgrenze 70 %, auch ohne Niveaus. Zwei Lernpfade bestehen: Einsteigerniveau + Prüfungsniveau oder Prüfungsniveau + Profiniveau (je 75 %).
- Am Ende eine Lösung für die Lehrkraft, deutlich abgetrennt. Fragen für die Lernplattform werden immer als Test gebaut, es gibt keine Quizze.<!-- /AUTO:bewertung -->

## Was immer gilt
- **Unterrichtsmaterial ist immer EINE Webseite (`.html`)** aus `Standardvorlage.html` (neu mit `neue-seite.py`, `seite.md`) oder einer Vorlage eines Teams, per Doppelklick zu öffnen. Nie Markdown. Ausnahmen zum Importieren: `.xml`, `.ics`, `.zip`, `.mbz`; interne Arbeitsdateien `.md`; analoges Arbeitsblatt mit Lösungsblatt nur in `NurLokal/Arbeitsblaetter/`.
- **Ablage:** `Unterricht/<Klasse>/<Fach>/<Einheit>/<Kapitel>/index.html`, Namen nie abtippen (`unterrichtsmaterial.py`, `ablage.md`). In Git nur Quellen; Lernpakete und Kurssicherungen baut **nur GitHub** nach dem Push (`zustellung.md`).
- **Blöcke und `kern/` nie anfassen**, `<style>`/`<script>` der Vorlage bleiben. Beim bloßen Umbau nie von dir aus neuen interaktiven Code.
- **Keine externen Ressourcen** (Bilder, Skripte, Stylesheets, Schriften), Links nach außen erlaubt. Fremde Texte, Bilder, Aufgaben nur nach der Ampel in `quellen.md`; jede neue Seite bekommt `<Kapitel>/quellen/herkunft.txt`.
- **Lösungen bleiben gesperrt:** nur in `<details class="sol">` oder `<section class="answers">` mit dem einen Hash aus `.agents/gemeinsam/data/solution-password.txt` (Ausnahme: Lösungsblatt des analogen Arbeitsblatts). Nie ein Passwort im Klartext, im Chat oder im Handbuch. **Der Schülername wird nie eingetippt** (kommt aus der Lernplattform).
- **Fertig heißt geprüft:** `seite-pruefen.py <Seite>` besteht, dann öffnen und berichten (`abschluss.md`). Vor jedem Commit besteht `python .agents/gemeinsam/scripts/pruefen.py --erneuern`.
- **Mitdokumentieren:** Änderungen am Werkzeug mit einer Zeile in `.agents/handbuch/neuigkeiten.txt` im selben Commit (nur intern: `--intern` und "[intern]").
- **Werkzeug ändern nur Werkzeug-Verantwortliche** (alles außerhalb von `Unterricht/`, `Notizen/`, `Anpassungen/<Teamname>/`; Liste `schutz.txt`), nur wenn `pruefen.py --rechte` "Werkzeug-Verantwortliche: ja" meldet (`schutz.md`). Sonst Wunsch weitergeben. `unterricht.werkzeug` setzt nie die KI.
- **Kein PowerShell:** keine `.ps1`, Skripte sind Python 3 oder `sh`. Am Mac `python3` statt `python`.

## Git: direkt auf `main` arbeiten
- Mehrere arbeiten an diesem Repo: direkt auf `main` committen und pushen, kein eigener Branch, kein Pull Request (außer ich bitte darum), auch in Cloud-Sitzungen.
- Zu Beginn jeder Anfrage und vor jedem Commit `git pull --rebase` (mit offenen Änderungen `--autostash`); meldet ein Hook einen Hinweis, sag mir warum. Bei Konflikt, Push-Abweisung ("repository rule violations") oder **"Veralteter Klon"** sofort anhalten, nichts erzwingen, nichts committen: `abschluss.md`, `einrichtung.md`. Lässt die Cloud-Sitzung den Push auf `main` nicht zu: sagen, Branch der Sitzung nutzen, am Ende ans Zusammenführen erinnern.
- **Wann fragen:** Meldet `pruefen.py` "Lernpaket betroffen: ja", erst fragen und mein Ja abwarten. Alles andere nach bestandener Prüfung selbst committen, pushen und kurz sagen, was gepusht ist (`abschluss.md`).

## Datenschutz (immer)
- Nie nach Namen, Noten oder anderen personenbezogenen Daten von Schülerinnen und Schülern fragen oder sie speichern. Ein Name in einer Schülerarbeit wird "Schülerin oder Schüler A" (mich erinnern); bei Betrieb, Ort, Foto, Handschrift anhalten und um eine bereinigte Fassung bitten. Alles Weitere (Sperre `personendaten.py`: beheben, nie umgehen; Notfall): `datenschutz.md`.
- Nichts auf externe Dienste hochladen. Ausnahmen: Websuchen, um die ich bitte, Belegsuchen für Lösungsvorschläge (nur Fachbegriffe), `git push` auf `main` und die Zustellung durch GitHub an den Teamordner.

## Hilfreiche Kontextdateien
`.agents/gemeinsam/data/erscheinungsbild/` (Logo, Schriften, Folienmaster), `#Handbuch.html` (für Kolleg/innen), `Notizen/` (lesen, wenn ich nach Offenem oder einem Thema daraus frage; schreiben nur mit dem Skill `notizen`).
