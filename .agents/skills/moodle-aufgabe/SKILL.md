---
name: moodle-aufgabe
description: Baut eine Aufgaben-Aktivität (.mbz) für die Lernplattform mit Aufgabenstellung, Abgabe-Einstellungen und Bewertungsraster (Rubric) samt druckbarer Anleitung. Verwenden bei "Aufgabe für die Lernplattform", "Abgabe mit Bewertungsraster", "Rubric für Moodle", "mbz für Aufgabe", "Moodle-Aufgabe".
---

# moodle-aufgabe: Aufgaben-Aktivität mit Bewertungsraster (.mbz)

Ziel: ein Ordner `Aufgabe-<Thema>/` mit
- `Aufgabe-<Thema>.xml`: die bearbeitbare Quelle (Titel, Aufgabenstellung, Abgabeformat, Punkte, Bewertungsraster),
- `Aufgabe-<Thema>.mbz`: die Aktivität „Aufgabe - <Thema>“ zum Wiederherstellen in der Lernplattform (inkl. Bewertungsraster/Rubric),
- `index.html`: die Anleitung für die Lehrkraft mit Aufgabenstellung, Einstellungen und druckbarem Bewertungsraster.

**Ausnahmen beim Dateiformat:** Die `.mbz` ist zum Hochladen in die Lernplattform da. Die Anleitung `index.html` beginnt nicht mit `Fachunterricht.html`, sondern entsteht aus `templates/aufgabe-anleitung.html` (nur für die Lehrkraft, ohne Lösungen, ohne Lösungs-Hash). Nie von Hand ändern: Inhalte in `Aufgabe-<Thema>.xml` anpassen, Aussehen in der Vorlage, dann neu bauen.

## Schritt 1 – Angaben klären (nur was fehlt)
Per Auswahldialog (`werkzeuge.md`, `dialog.md`), nur was fehlt:
- **Thema** und (optional) eine **Quelle** (vorhandenes E-Learning in `Unterricht/…`, Arbeitsauftrag oder Bewertungsraster),
- **Abgabeformat:** Dateiabgabe (z. B. `.pdf`, `.jpg,.png,.pdf`, `.docx,.pdf`, Anzahl Dateien) und/oder Texteingabe online,
- **Bewertung:** mit **Bewertungsraster (Rubric)** (Standard, empfohlen – harmoniert direkt mit dem Skill `raster-feedback`) oder **Einfache direkte Bewertung** (nur Gesamtpunktzahl),
- **Klasse, Fach, Abschnitt** und optional **Kursabschnitt-Nummer** für den Ablageort nach `ablage.md`:
  `Unterricht/<Klasse>/<Fach>/<Abschnitt>/Aufgabe-<Thema>/`.

## Schritt 2 – Aufgabenstellung und Raster als XML schreiben
Vor dem Schreiben `reference/aufgabe-xml.md` im Ordner dieses Skills lesen.

Regeln:
- Sprache der Aufgabenstellung nach `sprache.md` (Pflicht in BVJ, BIK und BFS, sonst Richtschnur): klare Arbeitsaufträge, konkrete Abgabeanforderungen, immer „Schülerinnen und Schüler“ bzw. „Lernende“.
- **Keine Musterlösungen** in der Aufgabenstellung.
- Bei einem Bewertungsraster (`methode="rubric"`):
  - 3 bis 6 beobachtbare Kriterien (z. B. Fachliche Richtigkeit, Vollständigkeit, Darstellung/Normgerechtigkeit, Sprache/Fachbegriffe).
  - Je Kriterium 3 bis 4 klar unterscheidbare Stufen mit aufsteigenden Punkten ab `0` (z. B. `0`, `2`, `4`, `6`).
  - Die Höchstpunktzahl der Aufgabe ergibt sich automatisch aus der Summe der höchsten Stufe je Kriterium.

Speichern als `<Ordner>/Aufgabe-<Thema>.xml`.

## Schritt 3 – Bauen und Prüfen (Pflicht)
```
python .agents/skills/moodle-aufgabe/scripts/build-aufgabe-mbz.py <Ordner>/Aufgabe-<Thema>.xml [--abschnitt <n>]
```
Das Skript prüft die XML (Pflichtfelder, Abgabeart, Stufen und Punktesumme des Rasters), baut `Aufgabe-<Thema>.mbz` (Moodle-5.2-Aktivitätssicherung inkl. `grading.xml` mit Rubric) und erzeugt `<Ordner>/index.html`.
- Meldet das Skript einen Fehler, diesen in der XML beheben und neu bauen.
- Eine fertige `.mbz` nachprüfen: `--pruefen <Ordner>/Aufgabe-<Thema>.mbz`.
- Pflichtprüfung der Anleitung: `python .agents/gemeinsam/scripts/seite-pruefen.py <Ordner>/index.html` (erkennt die Aktivitäts-Anleitung neben der `.mbz`, ohne Leerdruck und PDF-Export).
- Danach zur Kontrolle öffnen: `code -r "<Ordner>/index.html"`.
- Nach Änderungen am Skript oder an der Vorlage: `python .agents/skills/moodle-aufgabe/scripts/build-aufgabe-mbz.test.py`.

## Schritt 4 – Abschluss
Der Lehrkraft nennen: `Aufgabe-<Thema>.mbz` zum Wiederherstellen in der Lernplattform (danach ggf. Fälligkeitsdatum setzen und sichtbar schalten) und `index.html` per Doppelklick (Anleitung und druckbares Bewertungsraster). Dann nach `abschluss.md` prüfen und selbst committen und pushen (eine Aufgabe erreicht die Lernenden erst nach der Wiederherstellung). Nach dem Push stellt GitHub den Ordner unter `FREIGABE-SYNC/Aufgaben/<Pfad wie unter Unterricht/>` zu (`zustellung.md`).

## Grenzen (offen sagen)
- Die `.mbz` folgt dem Moodle-5.2-Sicherungsformat der Lernplattform (`mod/assign` + `gradingform_rubric`), ist aber ohne eigene Export-Vorlage gebaut. Ob eine neue Sicherung fehlerfrei einspielt, vor dem ersten Einsatz einmal im Testkurs prüfen.
- Abgabe- und Fälligkeitsdaten werden bewusst nicht fest eingebacken: Die Lehrkraft setzt sie nach dem Wiederherstellen passend zum aktuellen Unterrichtsblock.
- Die Aufgabe startet **verborgen** (`visible=0`), damit sie vor dem Setzen der Termine noch nicht sichtbar ist.
