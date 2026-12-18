# baue-e-learning – Druckfassung: das leere Arbeitsblatt

Teil des Skills baue-e-learning (Ablauf in `SKILL.md`). Vorbild sind die Druckfassungen der Skripte fürs Technische Zeichnen (Fachregel, `faecher.md`; Werkzeuge dort `mkpdf_tz1.mjs`, `printdom.js`, `tz3/printdom_tz3.js`): Jede Aufgabe muss sich auf Papier lösen lassen, nicht nur am Bildschirm.

Der Knopf **„PDF / Drucken“** öffnet die **A4-Druckvorschau** (Teil der Vorlage). Oben wählt man **„Meine Bearbeitung“** oder **„Leeres Arbeitsblatt“**: millimetergenaue A4-Blätter ohne Einträge und ohne Lösungen. Die Wahl „Leeres Arbeitsblatt“ sehen auch Schülerinnen und Schüler; nur für Lehrkräfte mit `<meta name="leerdruck" content="lehrkraft">`. Ohne Lehrkraft-Modus stehen in den Blättern nie Lösungen, `section.answers`, Lehrkraft-Streifen oder Cockpit (`seite-pruefen.py` prüft das).
- **Auswahl** links: Umfang (alles, nur Aufgaben, nur Infomaterial), nur Hausaufgaben (`data-ort="hausaufgabe"`), Schritte, Niveaus, Lernpfade. Layout: jeder Schritt auf neuer Seite (Standard), 2 Seiten pro Blatt, Schrift 9/10/11 pt, im Lehrkraft-Modus „Mit Lösungsvorschlag“. Oben: Blätter, Aufgaben, Richtzeit (Summe der `data-min`), Punkte.
- **Umbruch:** Blöcke bleiben ganz, Überschrift, Niveau und Phasenkopf bleiben bei ihrem Inhalt. Ist ein Block höher als ein Blatt (oder auf dem Blatt ist noch viel Platz), wird er geteilt: Tabellen an Zeilen mit wiederholter Kopfzeile, sonst an seinen Teilen, weiter mit „Fortsetzung“. Knapp zu hohe Blöcke und Zeichnungen werden leicht verkleinert, zu breite Tabellen bekommen kleinere Schrift. Eigene Umbrüche: „✂ Neue Seite ab hier“.
- **Kopfzeile** ab Blatt 2: Schullogo (aus dem Schulprofil, `Logo` in `schule.txt`), Titel, „Name:“. Auf Blatt 1 steht statt der Kopfzeile nur das flache Schriftfeld (schwarz-weiß, ohne Logo): links Titel, Untertitel, Version; rechts Name, darunter Klasse und Datum; unten die Angaben (Beruf, Jahr, Lernfeld · Blockwoche) und die Zusatzzeile (Hilfsmittel, weitere Felder). Es trägt das eine Namensfeld, bei „Meine Bearbeitung“ ausgefüllt.
- **Drucken / Als PDF speichern** öffnet ein eigenes Fenster nur mit den Blättern (nichts wird im Rahmen der Lernplattform abgeschnitten).
- **„Meine Bearbeitung“** zeigt dieselbe Vorschau **ausgefüllt**: Aufgaben mit den Eingaben der Person, nach der Abgabe mit Punkten je Aufgabe und Lösungsvorschlag.
- **Schwarz-weiß:** Niveau als ● / ●● / ●●● und Rahmenstärke, Sozialform als Symbol, Kästen als Rahmen (Infokarte gestrichelt). Farbe bleibt nur in Bildern und Zeichnungen. Darum nie eine Information nur über Farbe geben („die rote Linie“): Beschriftung oder Muster dazu.

Im Lehrkraft-Modus zeigt das **Cockpit** (`#lkCockpit`, unter dem Schriftfeld) Richtzeit, Sozialformen, Anforderungsbereiche, Material, Lernorte und Hinweise (Stunde über 45 Minuten, alter `data-stand`). Beides liest nur die Modul-Attribute (`bausteine.md`, Schritt 4e).

## 1. Was die Vorlage automatisch macht
Dafür musst du nichts tun:

| Am Bildschirm | Im leeren Arbeitsblatt |
|---|---|
| Name-Zelle im Schriftfeld | Schreiblinie, darunter die Zeile **Name / Klasse / Datum** mit Linien; „Name: ___“ oben rechts auf jeder Seite |
| `<select>` mit kurzer Auswahl (zusammen höchstens 30 Zeichen) | Linie + „(a / b / c)“ dahinter |
| mindestens 3 `<select>` mit gleicher Auswahl in einer Aufgabe, oder gleiche Auswahl in Tabellenzellen | Linien, und unter dem Aufgabentitel **ein** Kasten „Auswahl: a · b · c“ |
| sonstige `<select>` | Linie mit Nummer ①, ② … und am Ende der Aufgabe der Kasten „Auswahl für die nummerierten Lücken“ (je Nummer die Optionen alphabetisch) |
| `<select style="position:absolute">` über einem Bild | leerer Kasten an derselben Stelle, nummeriert |
| Checkbox / Radio | leeres Kästchen bzw. leerer Kreis |
| `<textarea>` | Schreiblinien: `data-zeilen="n"`, sonst `rows` (mindestens 3), ohne Angabe 5 |
| `<textarea class="rechenweg">` (Rechenblatt), `<div class="karo">` | 5-mm-Karopapier als Vektorgrafik (druckt auch ohne "Hintergrundgrafiken"): `data-karo="n"` Kästchenreihen, beim Rechenblatt sonst nach dem Lösungsweg der Aufgabe (2 Reihen je Zeile, mindestens je Ergebnisfeld eine, plus 4, 6 bis 16), sonst `data-zeilen="n"` = 2n Reihen, ohne Angabe 10; ohne Stiftleiste. Mit Stift Geschriebenes druckt die A4-Vorschau gestochen scharf mit |
| `<input type="text">` | Linie |
| `<input readonly data-score>` (Ergebnis einer interaktiven Aufgabe) | fehlt |
| `details.sol`, `section.answers`, `.sol-only` | fehlen |

Die Breite einer Linie richtet sich nach der längsten Option (16–60 mm).

### Tabellen, die auf A4 passen
Auf A4 bleiben zwischen den Lochrändern 17 cm. Die Vorlage verkleinert breite Tabellen, aber nur bis zu einer Grenze. Darum gleich so bauen:
- **Höchstens 9 Spalten** in einer Tabelle mit Eingabefeldern.
  - Keine eigene Spalte „Nr.“: Die Nummer steht fett vor der Beschriftung (`<b>1</b>&nbsp;Werkstücklänge 156`).
  - Reicht das nicht, die Aufgabe in zwei Tabellen teilen, die sich die erste Spalte teilen.
  - Bei bestehenden Seiten ohne `data-k` erst Schlüssel setzen. Sonst ändert sich die Reihenfolge der Felder, und gespeicherte Antworten landen im falschen Feld.
- **Auswahlfelder in Tabellen mit kurzen Optionen** („A“, „F“, „I“) und der Erklärung in einem Kasten über der Tabelle (`A = Allgemeintoleranz, …`).
  - Die Werte und `data-ok` bleiben gleich, das `aria-label` bleibt vollständig.
- **Lange Wörter im Tabellenkopf trennbar** machen: `Toleranz&shy;art`, `Mindest&shy;maß`, `Prüf&shy;mittel`.
- **Einheiten in eine eigene Spalte.** Für Rechenergebnisse eine Wertetabelle **Größe | Ergebnis | Einheit**, je Zeile ein Wert. Nie eine Tabelle nur fürs Nebeneinander von `I₁ = [Feld] A`.
- **In Tabellenzellen** kein `white-space:nowrap` um Felder und keine feste Breite am Feld (`style="width:…"`), die Breite kommt aus der Vorlage.

`seite-pruefen.py` gibt einen Hinweis bei mehr als 9 Spalten mit Feldern und bei Feldern ohne Umbruch in Zellen. Im Browser-Test meldet es Tabelleninhalt, der über den Rand ragt.

## 2.–5. Interaktive Aufgaben auf Papier (nur bei Bedarf)
Papierfassung (`div.print-alt`, `screen-only`, Ereignis `leerdruck`), Katalog Bildschirm → Papier, Bausteine zum Kopieren
und Standbilder aus 3D oder Animation: **`druckfassung-interaktiv.md`**. Nur lesen, wenn die Seite interaktive Aufgaben,
3D, Simulationen oder Spiele hat, die nicht schon der Kern druckt.

## 6. Prüfen
`python .agents/gemeinsam/scripts/seite-pruefen.py <Seite>` legt `<name>-leerdruck.pdf` im Arbeitsordner ab. Seiten ansehen: im Arbeitsordner mit pypdfium2 (venv) oder `pdftoppm -png -r 100 <pdf> <name>` (Poppler) in Bilder umwandeln und mit Read öffnen. Achte auf:
- Name/Klasse/Datum vorhanden.
- Keine Lösung zu sehen.
- Jede Aufgabe auf Papier lösbar, also keine leere Spielfläche und kein „Tippe …“.
- Auswahlkästen vollständig.
- Genug Schreiblinien.
- Keine Aufgabe zerrissen.
- Tabellen vollständig: letzte Spalte und Einheiten ganz zu sehen (Abschnitt „Tabellen, die auf A4 passen“).

Hinweise „Ergebnis einer interaktiven Aufgabe ohne Papierfassung“ beheben oder im Bericht begründen.
