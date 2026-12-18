# Spickzettel: `Aufgabe-<Thema>.xml`

Die XML-Datei ist die gut lesbare Quelle für `build-aufgabe-mbz.py`. Daraus entstehen `Aufgabe-<Thema>.mbz` (für die Lernplattform) und `index.html` (Anleitung und Bewertungsraster).

## Aufbau
```xml
<?xml version="1.0" encoding="UTF-8"?>
<aufgabe>
  <thema>Werkstattbericht Drehen</thema>
  <abschnitt>2</abschnitt>
  <beschreibung><![CDATA[
    <p>Erstelle einen kurzen Werkstattbericht zu deinem Drehteil (1 bis 2 Seiten als PDF).</p>
    <ul>
      <li>Skizze mit Hauptmaßen und Toleranzen</li>
      <li>Arbeitsfolge mit Schnittdaten (Drehzahl, Vorschub)</li>
      <li>Prüfprotokoll der gemessenen Ist-Maße</li>
    </ul>
  ]]></beschreibung>
  <abgabe dateien="1" dateitypen=".pdf" max_mb="20" texteingabe="0" team="0"/>
  <bewertung methode="rubric" bestehen="70"/>
  <raster name="Bewertungsraster Werkstattbericht">
    <kriterium name="Fachliche Richtigkeit (Schnittdaten &amp; Arbeitsfolge)">
      <stufe punkte="0">Arbeitsfolge oder Schnittdaten fehlen oder sind fachlich falsch.</stufe>
      <stufe punkte="2">Grundlegende Schritte vorhanden, einzelne Werte oder Reihenfolgen ungenau.</stufe>
      <stufe punkte="4">Arbeitsfolge und Schnittdaten sind fachlich korrekt und nachvollziehbar.</stufe>
      <stufe punkte="6">Alle Schritte, Werkzeuge und Schnittdaten sind vollständig, korrekt und begründet.</stufe>
    </kriterium>
    <kriterium name="Prüfprotokoll und Toleranzen">
      <stufe punkte="0">Kein Prüfprotokoll oder keine Toleranzprüfung enthalten.</stufe>
      <stufe punkte="2">Einzelne Maße eingetragen, Bewertung gut/Ausschuss fehlt teilweise.</stufe>
      <stufe punkte="4">Alle Hauptmaße vollständig gemessen und korrekt gegen Toleranzen bewertet.</stufe>
    </kriterium>
    <kriterium name="Darstellung und Sprache">
      <stufe punkte="0">Unübersichtlich, Skizze fehlt oder kaum lesbar.</stufe>
      <stufe punkte="2">Struktur erkennbar, einzelne Fachbegriffe oder Beschriftungen fehlen.</stufe>
      <stufe punkte="4">Saubere Gliederung, klare Skizze, sichere Verwendung der Fachsprache.</stufe>
    </kriterium>
  </raster>
</aufgabe>
```

## Felder im Überblick
- `<thema>` *(Pflicht)*: Titel mit Umlauten und Leerzeichen. In der Lernplattform heißt die Aktivität `Aufgabe - <Thema>`.
- `<abschnitt>` *(optional)*: Nummer des Kursabschnitts (z. B. `2`). Leer oder weglassen → Kursabschnitt `0`.
- `<beschreibung>` *(Pflicht)*: Aufgabenstellung für die Lernenden als einfaches HTML (`<p>`, `<ul>`, `<ol>`, `<li>`, `<strong>`, `<em>`, `<h3>`, `<br>`). Keine externen Bilder/Skripte, keine Musterlösungen.
- `<abgabe>`:
  - `dateien`: maximale Dateianzahl (`0` = keine Dateiabgabe, sonst `1` bis `20`).
  - `dateitypen`: erlaubte Endungen kommagetrennt (z. B. `.pdf`, `.pdf,.jpg,.png`, `.docx,.pdf`, leer = alle).
  - `max_mb`: maximale Dateigröße in MB (Standard `20`).
  - `texteingabe`: `1` = Online-Textfeld aktiv, `0` = aus. Mindestens `dateien > 0` oder `texteingabe="1"`.
  - `team`: `1` = Gruppenabgabe, `0` = Einzelabgabe (Standard).
- `<bewertung>`:
  - `methode`: `rubric` (Bewertungsraster, Standard) oder `simple` (einfache direkte Bewertung).
  - `punkte`: bei `simple` Pflicht (z. B. `20`); bei `rubric` optional – wird automatisch als Summe der höchsten Stufe je Kriterium berechnet.
  - `bestehen`: Bestehensgrenze in Prozent (z. B. `70`, Standard `50`; wird automatisch in Punkte umgerechnet).
- `<raster>` *(Pflicht bei `methode="rubric"`)*:
  - Mindestens 1 `<kriterium name="...">` (empfohlen: 3–6).
  - Je Kriterium mindestens 2 `<stufe punkte="...">Beschreibung</stufe>` mit streng aufsteigenden Punkten (ganze Zahlen ab `0`).
