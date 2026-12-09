---
name: moodle-feedback
description: Baut einen Feedback-Bogen (Evaluation, Blitzlicht, Selbsteinschätzung oder Umfrage) als Moodle-Feedback-XML zum Import in die Lernplattform, samt Vorschau und Anleitung. Verwenden bei "Feedback für die Lernplattform", "Evaluation", "Umfrage", "Blitzlicht", "Feedback-Bogen", "Selbsteinschätzung".
---

# moodle-feedback: Feedback-Bogen als Moodle-XML

Ziel: ein Ordner `Feedback-<Thema>/` mit
- `Feedback-<Thema>.xml`: die importierbare Moodle-Feedback-Vorlage (`mod/feedback`, XML-Import),
- `index.html`: die Offline-Vorschau im Moodle-Look und Schritt-für-Schritt-Importanleitung für die Lehrkraft.

**Warum XML statt `.mbz`:** Die Aktivität „Feedback“ in Moodle/Moodle hat einen eingebauten XML-Import (Reiter *Vorlagen* → *Importieren*). Die Lehrkraft legt einmal die Aktivität „Feedback“ an (mit gewünschter Anonymität und Zeitraum) und importiert alle Fragen in einem Schritt.

**Ausnahmen beim Dateiformat:** Die `.xml` ist zum Importieren in die Lernplattform da. Die Anleitung `index.html` beginnt nicht mit `Standardvorlage.html`, sondern entsteht aus `templates/feedback-anleitung.html` (nur für die Lehrkraft, ohne Lösungen, ohne Lösungs-Hash). Nie von Hand ändern: Fragen in der XML anpassen, Aussehen in der Vorlage, dann neu bauen.

## Typische Einsatzarten
| Einsatzart | Wofür | Typische Länge |
|---|---|---|
| `Evaluation` | Anonyme Unterrichts- oder Blockwochen-Rückmeldung | 8–12 Fragen (Skalen + 2 Freitexte) |
| `Selbsteinschaetzung` | Lernstands-Check vor oder nach einer Einheit (Ich-kann-Aussagen) | 6–10 Skalenfragen + offener Wunsch |
| `Blitzlicht` | Schnelles Stimmungsbild am Stunden- oder Tagesende | 3–5 kurze Fragen |
| `Umfrage` | Abfrage zu Praxis, Betrieb, Themenwünschen oder Projekt | je nach Anlass |

## Schritt 1 – Angaben klären (nur was fehlt)
Per Auswahldialog (`werkzeuge.md`, `dialog.md`), nur was fehlt:
- **Einsatzart** (Evaluation, Selbsteinschätzung, Blitzlicht, Umfrage) und **Thema**,
- optional eine **Quelle** (vorhandenes E-Learning in `Unterricht/…`, damit bei einer Selbsteinschätzung die Lernziele genau passen),
- **Klasse, Fach und Abschnitt** für den Ablageort nach `ablage.md`:
  `Unterricht/<Klasse>/<Fach>/<Abschnitt>/Feedback-<Thema>/` (Dateien: `Feedback-<Thema>.xml` und `index.html`).

**Datenschutz (immer):** Keine Fragen nach Namen, Geburtsdatum, E-Mail, Noten oder Ausbildungsbetrieb mit Rückschluss auf einzelne Personen. Feedback-Bögen sind standardmäßig **anonym** gedacht. Die Einstellung "Name aufzeichnen → Anonym" kommt nicht mit der XML: Die Anleitung nennt sie als Erstes (Kasten "Datenschutz zuerst"), und in der Antwort an die Lehrkraft steht sie als erster Schritt (`datenschutz.md`).

## Schritt 2 – Fragen entwerfen und XML schreiben
Vor dem Schreiben `reference/moodle-feedback-xml.md` im Ordner dieses Skills lesen.

Regeln für gute Feedback-Bögen:
- Sprache nach `sprache.md` (Pflicht in BVJ, BIK und BFS, sonst Richtschnur): kurze, klare Aussagen, direkte Anrede („du“), immer „Schülerinnen und Schüler“ bzw. „Lernende“.
- Einheitliche Skalenrichtung im ganzen Bogen (z. B. `1` = „Trifft gar nicht zu“ bis `4` = „Trifft voll zu“; gerade 4er-Skala vermeidet die unverbindliche Mitte).
- Maximal 1–2 Pflicht-Freitexte, besser Freitexte optional (`REQUIRED="0"`), damit niemand hängen bleibt.
- Längere Bögen mit `label` (Abschnittsüberschriften) und `pagebreak` gliedern.
- Sonderzeichen sauber in `<![CDATA[...]]>` kapseln (Umlaute und ß sind UTF-8 und in Ordnung).

Speichern als `<Ordner>/Feedback-<Thema>.xml`.

## Schritt 3 – Bauen und Prüfen (Pflicht)
```
python .agents/skills/moodle-feedback/scripts/build-feedback.py <Ordner>/Feedback-<Thema>.xml [--thema "<Thema>"]
```
Das Skript prüft die XML-Struktur (Wurzelelement, Item-Typen, fortlaufende Positionen, Skalen- und Auswahl-Syntax, keine unzulässigen Personenabfragen) und erzeugt `<Ordner>/index.html` (Vorschau aller Fragen und Importanleitung).
- Meldet das Skript einen Fehler, diesen in der XML beheben und neu bauen.
- Nur prüfen ohne Bauen: `--pruefen <Ordner>/Feedback-<Thema>.xml`.
- Pflichtprüfung der Anleitung: `python .agents/gemeinsam/scripts/seite-pruefen.py <Ordner>/index.html` (erkennt die Aktivitäts-Anleitung, ohne Leerdruck und PDF-Export).
- Danach zur Kontrolle öffnen: `code -r "<Ordner>/index.html"`.
- Nach Änderungen am Skript oder an der Vorlage: `python .agents/skills/moodle-feedback/scripts/build-feedback.test.py`.

## Schritt 4 – Abschluss
Der Lehrkraft nennen: `Feedback-<Thema>.xml` zum Importieren in eine Feedback-Aktivität der Lernplattform (Reiter *Vorlagen* → *Importieren*) und `index.html` als Vorschau/Anleitung per Doppelklick. Dann nach `abschluss.md` prüfen und selbst committen und pushen (ein Feedback-Bogen erreicht die Lernenden erst nach dem Import in den Kurs). Nach dem Push stellt GitHub den Ordner unter `<SYNC>/Feedbacks/<Pfad wie unter Unterricht/>` zu (`zustellung.md`).

## Grenzen (offen sagen)
- Die XML importiert alle Fragen, Skalen und Texte, aber nicht die allgemeinen Aktivitätseinstellungen (Anonymität, Zeitraum, Abschlussbedingung). Diese stellt die Lehrkraft beim Anlegen der Feedback-Aktivität in der Lernplattform kurz ein (in der Anleitung Schritt für Schritt beschrieben).
- Das Format folgt dem offiziellen Moodle-Feedback-XML (`VERSION="200701"`). Ob ein neuer Bogen fehlerfrei importiert, zeigt im Zweifel ein kurzer Probeimport im Kurs.
