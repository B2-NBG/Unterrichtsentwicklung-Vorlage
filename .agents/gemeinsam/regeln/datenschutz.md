# Datenschutz der Schülerinnen und Schüler

Steht über allen anderen Regeln. Die Kurzfassung steht in `AGENTS.md` (Abschnitt Datenschutz), hier stehen die
Einzelheiten. Im Zweifel: weglassen und die Lehrkraft fragen.

## Was nie ins Projekt und nie in den Chat kommt
Daten, an denen sich Schülerinnen und Schüler erkennen lassen: Namen und Kürzel, Noten und Punkte einzelner
Personen, Geburtsdaten, Adressen, Mail-Adressen, Telefonnummern, Benutzernamen der Lernplattform, Klassenlisten, Fotos
und Videos von Personen, Unterschriften, Handschrift-Scans, Angaben zu Gesundheit, Förderbedarf oder Familie. Ein
Ausbildungsbetrieb zählt dazu, sobald er zusammen mit anderen Angaben auf eine Person zeigt.

Die KI fragt nie danach und speichert nichts davon, auch nicht in `NurLokal/`, in Notizen oder in Arbeitsdateien.

## Schülerarbeiten (Feedback, Korrektur, Beispiele)
- Nur anonymisiert in den Chat. **Anonym heißt mehr als Name ersetzen:** Betrieb, Ort, Geburtsdatum, Namen von
  Mitschülerinnen und Mitschülern, Unterschrift, Fotos, Handschrift, Name im Dateinamen und Metadaten (Autor in Word
  oder PDF) verraten eine Person genauso.
- Steht nur ein Name darin: durch "Schülerin oder Schüler A" ersetzen und die Lehrkraft in einer Zeile erinnern.
  Bei jedem anderen Merkmal: anhalten, nichts davon wiederholen und um eine bereinigte Fassung bitten.
- Schülerarbeiten, Feedback zu einer Person und ausgefüllte Raster kommen nie ins Projekt. Wird eine Arbeit zum
  Beispiel im Unterrichtsmaterial, dann nur neu geschrieben und ohne jeden Bezug zur Person.
- Was im Chat steht, geht an den Anbieter der KI. Welche Konten und Tarife die Schule dafür zulässt, entscheidet sie mit
  ihrer oder ihrem Datenschutzbeauftragten. Ohne diese Freigabe gilt: nur vollständig anonyme Texte.

## Erfundene Personen in Aufgaben
- Namen frei erfinden, nie Namen aus der Klasse oder von echten Betrieben und deren Beschäftigten.
- Mail-Adressen nur mit Beispieladressen: `@example.org` oder eine Endung `.example` (z. B. `lea.brandl@betrieb.example`).
  Erfundene Adressen mit echter Endung (`.de`, `.com`) kann es wirklich geben.
- Telefonnummern als Platzhalter (`0000 000000`), Geburtsdaten frei erfunden. Meldet die Prüfung dazu eine Warnung,
  geht es nur weiter, wenn die Angaben erfunden sind (von der KI erfunden oder von der Lehrkraft bestätigt).

## Bilder
- Keine Fotos, auf denen Schülerinnen und Schüler zu erkennen sind (Gesicht, Stimme, Namensschild, Werkstück mit Namen).
- Bildschirmfotos aus der Lernplattform, aus Teams oder aus Mails: vorher Namen, Profilbilder und Kursnamen anderer
  Personen abschneiden oder schwärzen.
- Fotos vom Handy tragen oft den Aufnahmeort (GPS) und Namen in den Metadaten. Die Prüfung meldet das, entfernt wird es
  mit `python .agents/gemeinsam/scripts/personendaten.py --bereinigen "<Bild>"` (das Bild selbst bleibt gleich).

## Lernplattform und Pakete
- Der Name kommt nur aus der Lernplattform und wird nur angezeigt, nie gespeichert und nie eingetippt.
- Seiten laden nichts von außen. Lernpakete melden Antworten und Punkte nur an die Lernplattform. Bricht die Verbindung
  ab, hält der Browser eine Sicherung der Antworten (mit der internen Nummer der Lernplattform, ohne Namen), bis zum
  nächsten erfolgreichen Speichern.
- Feedback-Bögen: **Name aufzeichnen → Anonym** einstellen, bevor die Schülerinnen und Schüler den Bogen sehen (die
  Datei bringt das nicht mit).
- KI-Chat-Aktivitäten: Die Persona bittet die Lernenden, keine persönlichen Daten einzugeben.

## Technische Sperre
`personendaten.py` läuft in `pruefen.py` (vor jedem Commit und auf GitHub nach jedem Push) und in `seite-pruefen.py`,
für neue und geänderte Dateien:
- **Fehler** (kein Commit): Mail-Adressen außer Beispieladressen, Platzhaltern (`name.vorname@…`), Absendern ohne Person
  (`noreply@…`) und Lizenzvermerken fremder Software; Bilder mit GPS-Daten, Namen oder Seriennummer.
- **Warnung**: Telefonnummern und Geburtsdaten mit Bezeichnung ("Tel.", "geb.").
Eine Meldung wird nie umgangen (kein Umbenennen, kein Commit ohne Prüfung), sondern die Stelle wird geändert. Soll eine
erfundene Angabe auf Wunsch der Lehrkraft bleiben, tragen nur Werkzeug-Verantwortliche sie genau in
`.agents/gemeinsam/data/personendaten-ausnahmen.txt` ein (Datei, Text, Grund, Datum). Namen erkennt kein Skript sicher,
für sie gilt allein diese Regel.

## Notfall: Personendaten sind ins Repo, in ein Paket oder in den Teamordner gelangt
1. **Anhalten:** nichts mehr pushen. Die KI sagt der Lehrkraft sofort und deutlich, was wo liegt, ohne die Daten im Chat
   zu wiederholen.
2. **Melden:** Die Lehrkraft informiert sofort Schulleitung und Datenschutzbeauftragte(n). Die Schule entscheidet, ob
   die Aufsichtsbehörde informiert wird (Frist 72 Stunden ab Kenntnis, Art. 33 DSGVO).
3. **Zustellung stoppen:** Werkzeug-Verantwortliche nehmen das betroffene Paket aus dem Teamordner bzw. aus der
   Lernplattform (`zustellung.md`).
4. **Entfernen:** Datei korrigieren oder löschen, prüfen, committen, pushen.
5. **Geschichte bereinigen**, wenn der Stand schon gepusht war: Ablauf "Neubeginn der Geschichte" (`schutz-admin.md`,
   den Pfad als `Entfernt` eintragen), danach klonen alle neu (`einrichtung.md`). Lag die Datei im öffentlichen Spiegel:
   Spiegel neu bauen und veröffentlichen, die alte Fassung im öffentlichen Repo entfernen lassen.
6. **Festhalten:** im Notizbuch der Werkzeug-Verantwortlichen, was wann passiert ist und was getan wurde, ohne die Daten.
