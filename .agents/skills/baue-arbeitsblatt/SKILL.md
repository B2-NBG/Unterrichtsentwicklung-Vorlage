---
name: baue-arbeitsblatt
description: Erstellt schnell ein Arbeitsblatt zum Ausdrucken und analogen Bearbeiten (drei Niveaus oder ohne) mit eigenem Lösungsblatt, als Seite und PDF nur in NurLokal. Verwenden bei Arbeitsblatt, Übungsblatt oder Aufgaben zum Drucken. Ein E-Learning daraus baut nur auf ausdrücklichen Wunsch baue-e-learning.
---

# Analoges Arbeitsblatt

Du hilfst einer Lehrkraft, schnell ein Arbeitsblatt **für Papier** zu erstellen: Die Schülerinnen und Schüler bearbeiten
es ausgedruckt, die Lehrkraft bekommt das Blatt und ein eigenes Lösungsblatt als PDF. Alles liegt **nur in `NurLokal/`**
auf diesem Rechner: kein Commit, kein Push, kein Lernpaket, keine Bewertung am Bildschirm. Ein E-Learning wird daraus
nur, wenn die Lehrkraft es ausdrücklich will (Schritt 5).

## Schritt 1 – Angaben klären (nur was fehlt)
- **Thema:** fehlt es, im Chat fragen.
- **Klasse, Beruf, Fach und Abschnitt:** per Auswahldialog nach `dialog.md` (nur was fehlt, nie raten). Sie füllen das
  Schriftfeld und bestimmen, ob `sprache.md` Pflicht ist.
- **Niveaus:** im selben Auswahldialog (`dialog-niveaus.md`, Fall A).
- **Sprachhilfen:** nach `dialog-niveaus.md`. Geschrieben wird nach `sprache.md` (Pflicht in BVJ, BIK und BFS, sonst
  Richtschnur). Danach Fach- und Abteilungsregeln (`faecher.md`) beachten.
- **Vorlage der Lehrkraft** (Buchseite, PDF, Webseite): Herkunft nach `quellen.md` (nur fragen, wenn nicht klar).
  Verlagsaufgaben neu schreiben, nichts wörtlich und kein Scan. Ein gelber Auszug darf auf das gedruckte Blatt (nur die
  eigene Klasse, Quelle angeben), aber nie in ein E-Learning daraus.
Sonst nicht fragen, sondern starten.

## Schritt 2 – Planen (der Lehrkraft in 3–5 Zeilen zeigen)
- Lernziel in einem Satz ("Die Schülerinnen und Schüler können ...").
- Bei drei Niveaus: Was sich zwischen den Niveaus ändert: Unterstützung, Komplexität, Selbstständigkeit (nicht nur
  "mehr Aufgaben").

## Schritt 3 – Bauen
**Ordner:** `NurLokal/Arbeitsblaetter/<Klasse>/<Fach>/<Abschnitt>/<Thema>/`, also derselbe Pfad wie später in
`Unterricht/` (Schreibweise des Themas nach `ablage.md`, "Schreibweise von Ordner- und Dateinamen"). Darin entstehen
zwei Seiten, beide als Kopie von `.agents/gemeinsam/templates/Standardvorlage.html`, danach je
`python .agents/gemeinsam/scripts/sync-vorlage.py --datei <Seite> --schreiben`. **Nicht** `bauen.py --auslagern` oder
`--bilder`: Jede Seite bleibt eine eigenständige Datei (Bilder als `data:`), die auch auf einem Stick oder in einer Mail
funktioniert. Kopf nach `seite.md` füllen, in beiden Seiten mit dem Passwort-Hash (die Prüfung verlangt ihn, der
Lehrkraft-Modus mit "Mit Lösungsvorschlag" in der A4-Vorschau braucht ihn).

**`index.html` (Arbeitsblatt):** Im Kopf zu den anderen `<meta>` der Schalter `<meta name="bewertung" content="aus">`
(auf Papier gibt es keine Bewertung): keine Punkte an den Aufgaben und auf den Blättern, kein Abgeben.


```html
<section class="ch"><span class="chnum">Arbeitsblatt</span><h2>[Thema]</h2>
  <p class="goal">Du kannst ...</p>

  <section class="level foundation"><h2>Einsteigerniveau ★</h2>
    <div class="box">Wortspeicher / Satzanfänge / Lösungsbeispiel</div>
    <div class="task" data-rolle="aufgabe" data-typ="freitext" data-form="einzel" data-min="5" data-afb="1"><span class="tt">Aufgabe 1 - Titel</span>
      <p>Anweisung ...</p>
      <textarea data-k="a1-1" data-zeilen="4"></textarea>
    </div>
    ... 4–5 Aufgaben
  </section>
  <section class="level core"><h2>Prüfungsniveau ★★</h2> ... 4–5 Aufgaben ...</section>
  <section class="level challenge"><h2>Profiniveau ★★★</h2> ... 3–4 Aufgaben ...</section>
</section>
```

**`loesung.html` (Lösungsblatt für die Lehrkraft)**, Titel "Lösung: [Thema]", ohne Aufgabenfelder:

```html
<section class="ch"><span class="chnum">Lösung</span><h2>[Thema]</h2>
  <p>Bewertungshinweise ...</p>
  <h3>Einsteigerniveau ★</h3>
  <div class="box"><b>Aufgabe 1 - Titel</b><p>Lösung ...</p></div>
  ... je Aufgabe ein Kasten, nach Niveau gruppiert ...
</section>
```

Regeln:
- Auf jedem Niveau dasselbe Thema und Ziel, damit die Klasse die Ergebnisse gemeinsam besprechen kann.
- Jede Aufgabe nummerieren. Pro Aufgabe eine Anweisung. Operatoren verwenden (nennen, erklären, vergleichen, beurteilen).
- **Für Papier bauen:** Felder nur, damit der Leerdruck Linien zeichnet: `<textarea>` mit `data-zeilen` (so viele
  Linien, wie die Antwort braucht), kurze Antworten `<input type="text">`, Ankreuzen mit Checkbox oder Radio, jedes
  `<select>` mit leerer erster Option (Darstellung im Druck: `druckfassung.md` im Skill baue-e-learning). Skizzen und
  Rechnungen ohne Feld: `<div class="lines"></div>`. Jedes Feld hat einen eigenen `data-k`.
- **Nicht bauen:** keine Bewertungsangaben (`data-keys`, `data-ok`, `data-tol`), kein `details.sol`, kein
  `section.answers`, kein interaktiver Code, kein Namensfeld (die Name-Zeile druckt die Vorlage).
- Modul-Attribute an jeder Aufgabe wie im Muster (Werte: `bausteine.md` im Skill baue-e-learning, Schritt 4e); aus
  `data-min` zeigt das Druckfenster die Richtzeit.
- **Lösungsblatt:** Lösungen nur mit Quelle (Regel Lösungsvorschläge in `seite.md`). Normale Kästen (`.box`), **nie**
  `class="sol"` oder `class="answers"`: Das Lösungsblatt hat keine Sperre, das ist nur hier erlaubt, weil `NurLokal/`
  nie hochgeladen wird (`AGENTS.md`).
- Bei "Ohne Niveaus" gibt es keine Niveau-Blöcke, die Aufgaben stehen direkt in `section.ch`.
- Die Sprache der Unterrichtsmaterialien aus `AGENTS.md` verwenden.

## Schritt 4 – Prüfen (Pflicht), PDFs und Abschluss
- Prüfen, **je Seite ein eigener Lauf mit eigenem Arbeitsordner** (die Dateinamen kommen aus dem Ordnernamen, beide
  Seiten würden sich sonst überschreiben):
  `python .agents/gemeinsam/scripts/seite-pruefen.py <Ordner>/index.html --arbeitsordner <absoluter Pfad zum Ordner>/pruefen/arbeitsblatt`
  und dasselbe für `loesung.html` mit `…/pruefen/loesung`. Besteht eine Prüfung nicht: korrigieren, wiederholen.
- PDFs: **beide aus dem Leerdruck** (`*-leerdruck.pdf`; der PDF-Export enthält nur Einträge, keine Kästen):
  aus `pruefen/arbeitsblatt/` als `<Thema>-Arbeitsblatt.pdf`, aus `pruefen/loesung/` als `<Thema>-Loesung.pdf` in den
  Themenordner kopieren, dann `pruefen/` löschen. Beide PDFs mit dem Lesewerkzeug ansehen (`werkzeuge.md`).
- Die Seite einmal erneut lesen: Jede Aufgabe hat ein Feld oder Schreiblinien und steht mit Lösung im Lösungsblatt; die
  Niveaus (falls gewählt) unterscheiden sich deutlich.
- **Kein Commit, kein Push** (es ändert sich nichts in Git). Das PDF zur Kontrolle öffnen (`code -r "<Pfad>.pdf"`).
- Bericht (statt des Standardsatzes aus `abschluss.md`): "Zum Drucken: `<Ordner>/<Thema>-Arbeitsblatt.pdf`, Lösung:
  `<Ordner>/<Thema>-Loesung.pdf`. Einzelne Niveaus druckst du so: `index.html` öffnen, Lehrkraft-Modus, 'Leeres
  Arbeitsblatt drucken', Niveaus wählen. Alles liegt nur auf diesem Rechner und wird nicht gesichert." Dazu offene
  Punkte und Annahmen nennen (z. B. Aufgaben ohne belegte Lösung).
- Danach anbieten: "Soll daraus ein E-Learning werden (/baue-e-learning)? Dann landet es in Unterricht/ und ist für das Team da."

## Schritt 5 – Nur auf ausdrücklichen Wunsch: E-Learning daraus
Sagt die Lehrkraft ausdrücklich Ja, übernimmt der Skill **baue-e-learning** (Arbeitsweise B, Abschnitt "Quelle ist ein
Arbeitsblatt aus baue-arbeitsblatt"). Nie von selbst und nie ohne dieses Ja.
