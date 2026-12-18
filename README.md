# Unterrichtsentwicklung mit KI: Vorlage für Moodle-Schulen

Ein Werkzeug, mit dem Lehrkräfte zusammen mit einer KI im Editor Unterrichtsmaterial bauen: E-Learnings als eine
HTML-Seite (mit drei Niveaus, Lösungssperre, PDF-Export und leerem Arbeitsblatt), Lernpakete (SCORM) mit Punkten für
Moodle, fertige Moodle-Tests und ganze Kurssicherungen. Alle Regeln stehen in `AGENTS.md` und `.agents/`, die KI liest
sie in jeder Sitzung. Prüfungen vor dem Commit und auf GitHub sorgen dafür, dass nur Fertiges bei den Lernenden
ankommt.

Allein nutzbar, gedacht für ein **Kollegium**: Teams, Schutz für Werkzeug und Unterricht der Abteilungen, gemeinsame
Notizbücher und eine Zustellung aller Pakete nach jedem Push.

> **Euer eigenes Repo muss privat sein.** Lösungen und Bewertungen stehen im Quelltext der Seiten und Pakete, und die
> Downloads eines öffentlichen Repos kann jede Person mit GitHub-Konto laden. Öffentlich ist nur diese Vorlage.

## Was ihr braucht
- ein GitHub-Konto (im Kollegium: eine GitHub-Organisation der Schule),
- Visual Studio Code mit einer KI-Erweiterung (von Anthropic, OpenAI, GitHub oder Google) und einem bezahlten Abo des
  Anbieters. **Tipp:** Verifizierte Lehrkräfte bekommen über [GitHub Education](https://github.com/education/teachers)
  kostenlos GitHub Copilot Pro und für die Schule den Tarif GitHub Team (Bedingungen und aktuellen Stand dort prüfen;
  Antrag unter GitHub → Settings → Education benefits),
- Python 3 (am Mac `python3`) und Edge oder Chrome für die Seitenprüfung,
- eine Moodle-Lernplattform (eigene Instanz der Schule oder die Plattform eures Landes).

## Allein in fünf Schritten
1. **Eigenes Repo anlegen:** oben auf „Use this template“ → „Create a new repository“, Sichtbarkeit **Private**. Unter
   **Settings → Actions → General → Workflow permissions** einmalig **Read and write permissions** wählen und speichern
   (damit GitHub das Handbuch automatisch aktualisieren darf).
2. **Holen und öffnen:** In VS Code „Repository klonen“, einen Ordner außerhalb von OneDrive wählen, öffnen und ihm
   vertrauen.
3. **Schulprofil einrichten:** Der KI sagen: „Richte mein Schulprofil ein.“ Sie fragt im Dialog nach Schulart
   (Beispiele in `Beispiele/Profile/`), Name, Schulfarben, Logo, Lernplattform und ob ihr allein oder im Kollegium
   arbeitet, schreibt `.agents/gemeinsam/data/schule.txt` und setzt alles in Vorlagen und Handbuch ein.
4. **Lehrkraft-Passwort setzen:** gehört zum selben Gespräch. Die KI öffnet ein verdecktes Fenster, das Passwort kommt
   nie in den Chat. Gespeichert wird nur ein Hash in `.agents/gemeinsam/data/solution-password.txt`, der mit committet
   wird. Damit sperrt jede Seite ihre Lösungen. (Von Hand: `python .agents/gemeinsam/scripts/pw-hash.py`.)
5. **Erste Seite bauen:** Die KI bitten, z. B. „Erstelle ein Arbeitsblatt zu …“ oder „Baue ein E-Learning aus diesen
   PDFs“. Fragt sie „Committen und pushen?“, mit Ja antworten. Etwa eine Minute später liegen die Lernpakete auf GitHub
   unter Actions → Lauf → Artifacts zum Herunterladen.

In `Unterricht/` liegen Beispielseiten, ein Beispieltest und ein Beispielkurs (Lehrkraft-Passwort dort: `demo`). Ihr
könnt sie ansehen, behalten oder löschen. Die Kolleginnen und Kollegen finden alles Weitere in `#Handbuch.html`.

> **Immer „Use this template“, diese Vorlage nie direkt klonen oder forken.** Die Vorlage hat keine Git-Geschichte:
> Jede neue Fassung ersetzt die alte als einziger Commit. Ein direkter Klon hat danach nichts mehr mit GitHub gemein,
> `pruefen.py` meldet „Veralteter Klon“ und hält Commit und Push an. Euer eigenes Repo aus „Use this template“ ist davon
> nicht betroffen.

## Im Kollegium
Werkzeug-Verantwortliche richten einmal ein (Anleitung für die KI: `.agents/gemeinsam/regeln/einrichtung-admin.md` und
`schutz-admin.md`):
- **Organisation und Teams:** ein Team der Werkzeug-Verantwortlichen (`schule.txt`, `Team-Werkzeug`), Teams je Abteilung
  oder Fachbereich, ihre Klassen und Fächer in `.agents/gemeinsam/data/schutz.txt`, `Schutz | teams`.
- **Rulesets:** `python .agents/gemeinsam/scripts/schutz-github.py --anwenden` setzt die Regeln, mit denen GitHub
  verbotene Pushes abweist. Das kann auch die KI in VS Code für euch ausführen, wenn ihr Admin am Repo seid (sie nutzt
  eure gespeicherte GitHub-Anmeldung, aus einer Cloud-Sitzung im Browser geht es nicht). Für diese Rulesets in einem
  privaten Repo braucht die Organisation den Tarif GitHub Team. Verifizierte Lehrkräfte bekommen ihn über
  [GitHub Education](https://github.com/education/teachers) kostenlos.
- **Teams lesen:** eine GitHub-App mit Leserecht auf die Mitglieder, ihre Daten als Secrets im Environment `zustellung`.
- **Zustellung:** `download` (Pakete im Lauf auf GitHub) oder `power-automate` (ein Flow legt alle Pakete in einen
  Teamordner, jedes Paket behält seinen Download-Link). Der Teamordner kann jeder Ordner sein, der öffentliche
  Freigabelinks erlaubt (z. B. in OneDrive, SharePoint oder Nextcloud). Anleitung für den Flow:
  `einrichtung-admin.md`.

## Haftung und Verantwortung
Dieses Werkzeug wird kostenlos und ohne jede Gewährleistung bereitgestellt (GNU GPL, Abschnitte 15 und 16). Die Haftung
ist auf Vorsatz und grobe Fahrlässigkeit beschränkt, soweit das Gesetz das zulässt.

- **Ihr verantwortet, was ihr baut.** Die KI macht Fehler. Prüft jede Seite, jede Lösung und jeden Test fachlich, bevor
  Schülerinnen und Schüler damit arbeiten.
- **Urheberrecht:** Gebt der KI nur Material, das ihr nutzen dürft. Fremde Texte und Bilder übernehmt ihr nur mit
  passender Lizenz (z. B. CC0, CC BY mit Angabe) oder im Rahmen von § 60a UrhG, also nur für eure Klasse und nicht
  öffentlich. Lasst Aufgaben aus Verlagsmaterial neu formulieren und Abbildungen neu zeichnen, statt sie zu übernehmen.
- **Datenschutz:** Gebt nie Namen oder andere personenbezogene Daten von Schülerinnen und Schülern in die KI oder ins
  Repo. Was ihr im Chat eingebt, geht an den Anbieter der KI. Klärt mit eurer Schule und ihrer oder ihrem
  Datenschutzbeauftragten, welcher Anbieter erlaubt ist.
- **Euer Repo muss privat sein** (siehe oben).

Moodle ist eine eingetragene Marke von Moodle Pty Ltd. Dieses Projekt ist nicht mit Moodle, GitHub, Microsoft,
Anthropic, OpenAI oder Google verbunden. Alle genannten Marken gehören ihren Inhabern. Herkunft und Lizenz der Bilder,
Beispiele und Vorlagen in diesem Repo: `HERKUNFT.md`.

## Lizenz und Beiträge
Copyright (C) 2026 @gretl3000. Freie Software unter der GNU General Public License, Version 3 oder später, mit einer
Ausnahme für gebautes Unterrichtsmaterial (Seiten, Lernpakete, Tests, Kurse): Was ihr mit dem Werkzeug baut, dürft ihr
unter einer Lizenz eurer Wahl weitergeben. Änderungen am Werkzeug selbst bleiben GPL. Einzelheiten: `LICENSE` und
`LIZENZ-AUSNAHME.md`.

Diese Vorlage entsteht aus einem privaten Repo und wird von dort aus erneuert, darum nimmt sie **keine Pull Requests**
an. Fehler und Wünsche gern als Issue, ohne Daten von Schülerinnen und Schülern, ohne Passwörter und ohne fremdes
Unterrichtsmaterial: Issues sind öffentlich.
