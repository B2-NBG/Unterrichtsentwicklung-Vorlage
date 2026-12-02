---
name: kurs-umgestalten
description: Gestaltet einen gewachsenen Reiterkurs der Lernplattform aus seiner Sicherung neu (Blockplan je Klasse, Farbschema-Baukasten, Kursbild, passender Kursbeginn) mit farbiger Anleitung zum Wiederherstellen. Verwenden bei "Kurs umgestalten", "Blockplan in den Kurs", "Farbschema für den Kurs".
---

# Kurs umgestalten (Sicherung → neue Fassung)

Für Kurse, die in der Lernplattform gewachsen sind (Format Onetopic mit Reitern, Unterreitern, Unterabschnitten, eigenen
Aktivitäten). Inhalte bleiben, wie sie sind. Geändert werden nur Freigaben (Blockplan), Icons, Kopfbänder, Reiterfarben,
Abschnittsflächen, Kursbild, Kursbeginn und Name. Neue Kurse aus `Unterricht/` baut der Skill **baue-kurs**.

Skripte in `.agents/skills/kurs-umgestalten/scripts/` (nur Standardbibliothek, am Mac `python3`). Kursbild und
Baukasten brauchen Chrome oder Edge. Fach- und Abteilungsregeln (`faecher.md`) beachten.

**Ablage:** Baukasten, neue Fassungen und Anleitungen nur lokal im Temp-Ordner unter `kurssicherungen/` (sie
enthalten Fragen und Lösungen, nie ins Repo). In Git liegt nur der Kursplan `Unterricht/<Klasse>/<Fach>/Kursumbau-<Kurs>.json`
(neben dem Kursplan von baue-kurs, das Team des Kurses darf ihn ändern; Vorbild: MGF10). Blockpläne liegen nie im
Projekt: Die Schulwochen holt bei jedem Bau der Helfer `schuldaten-agent` aktuell von der Schule.

## Schritt 1 – Sicherung und Überblick
1. Die Lehrkraft sichert den Kurs in der Lernplattform **ohne Nutzerdaten** und nennt den Pfad der heruntergeladenen
   `.mbz` (meist im Download-Ordner).
2. `uebersicht.py --sicherung <mbz> [--plan <Kursplan>]` zeigt Kursbeginn, Reiter, Unterabschnitte, Inhalte und was im
   Kursplan oder Blockplan fehlt.

## Schritt 2 – Kursplan (nur was fehlt)
- Gibt es keinen: `uebersicht.py --sicherung <mbz> --entwurf Unterricht/<Klasse>/<Fach>/Kursumbau-<Kurs>.json`, dann ergänzen:
  je Reiter `icon`, bei Hauptreitern `bereich` (A Allgemein, F/B/I die drei farbigen Bereiche, T Tests; Unterreiter erben,
  Test-Unterreiter dürfen F/B/I tragen), `satz` (ein Satz „Darum geht's“ für das Kopfband, Lernende lesen ihn: `sprache.md`),
  optional `titel`. Dazu `bereiche` (Icon + Name), `unterabschnitte` (Name → Icon), `kurs.kopfzeile`, `kursbild`.
  Den Entwurf als kurze Liste zeigen und bestätigen lassen.
- Reiter werden **ohne Icon** verglichen. Heißt ein Reiter in der Lernplattform inzwischen anders: Eintrag umbenennen, nie raten.
- **Blockplan** (falls Reiter je Klasse aufgehen sollen): Im Kursplan steht unter `blockplan` nur die Zuordnung des
  Kurses: `klasse` (z. B. `MGF10`), `gruppenname` wie die Klassengruppen im Kurs (`K - {klasse} (6082)`), optional
  `gruppen_entfernen`, und `abschnitte` (Reiter → Nummer der Schulwoche; die Zuordnung fragen). Ohne Blockplan:
  `"blockplan": null`.

## Schritt 3 – Farbschema
`baukasten.py --plan <Kursplan> --sicherung <mbz>` und die Datei öffnen. Der Baukasten zeigt den echten Kurs. Die
Lehrkraft wählt Farben und Stil und gibt den **Gestaltungscode**. Ihn unter `gestaltungscode` eintragen. Bei
Kursbild „Foto-Banner“ (`bf`) braucht `kursbild.banner` Titel, Stufe, Untertitel und ein Foto aus dem Fotovorrat
`.agents/skills/kursbanner/fotos/`.

## Schritt 4 – Kursbeginn erfragen (Pflicht, nie raten)
Lehrkräfte können den Kursbeginn in der Lernplattform meist **nicht ändern** (Schloss-Symbol, so in der Lernplattform). Moodle verschiebt beim Wiederherstellen
alle Termine um den Abstand zwischen dem Kursbeginn der Sicherung und dem des Zielkurses. Darum fragen: „Welcher
Kursbeginn steht im Zielkurs unter Einstellungen?“ Bei einem neuen Kurs: erst anlegen lassen, dann ablesen.

## Schritt 5 – Bauen und prüfen
Hat der Kursplan einen Blockplan: den Helfer `schuldaten-agent` (Auftrag Blockplan) mit Klasse, Schuljahr und dem
Ausgabepfad `<Temp>/kurssicherungen/Schulwochen-<Klasse>-<Schuljahr>.json` fragen (`werkzeuge.md`). Die Tabelle der
Schulwochen der Lehrkraft kurz zeigen, dann:
```
python .agents/skills/kurs-umgestalten/scripts/umgestalten.py --plan <Kursplan> --sicherung <mbz> --kursbeginn TT.MM.JJJJ [--schulwochen <json>]
```
Setzt Blockplan, Kursbild, Gestaltung, Kursbeginn und die nächste freie Fassung `V<n>` (Datei-, Kurz- und Vollname; die
Lernplattform lehnt vergebene Namen ab) und prüft mit `build-mbz.py --pruefen`. Meldungen, die schon die Sicherung aus der Lernplattform hat
(z. B. Fragenkategorien), zählen nicht. Exitcode 0 = keine neuen Fehler. Dann die **Anleitung**
`Anleitung-<Kurzname>-V<n>.html` öffnen und der Lehrkraft nennen: Sie enthält Kursbeginn und die Soll-Termine zum
Nachsehen. `--kursbild-behalten` lässt das Kursbild der Sicherung stehen.

## Schritt 6 – Abschluss
- Pfade von `.mbz` und Anleitung nennen. Den Kursplan nach `abschluss.md` committen und pushen, nie eine `.mbz` und
  nie die Schulwochen.
- Wiederherstellen macht die Lehrkraft nach der Anleitung. Danach nachfragen, ob die Termine stimmen.

## Grenzen und Hilfe
- Nur Format Onetopic. Icons aus (`jn`) ist nicht umgesetzt. Abschnitt 0 lässt sich nicht sperren.
- Termine verschoben → Kursbeginn passte nicht: neue Fassung mit dem richtigen `--kursbeginn`.
- Fehlermeldung beim Wiederherstellen: Wortlaut anfordern, dann `.agents/skills/baue-kurs/umfang.md`.
- Nur ein Teil gewünscht: `blockplan-einsetzen.py --plan <Kursplan> --schulwochen <json>` (nur Freigaben), `kursbild.py` (nur Bild).
