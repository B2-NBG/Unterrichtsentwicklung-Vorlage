# Eine Seite bauen oder ändern

Gilt für jede `.html`-Seite in `Unterricht/` (E-Learning, Unterrichtsplan, Feedback, Testvorbereitung) und für das analoge
Arbeitsblatt in `NurLokal/Arbeitsblaetter/` mit den Ausnahmen im Skill baue-arbeitsblatt (Lösungsblatt ohne Sperre, Kern
nicht ausgelagert). Übungs-Apps und Test-Anleitungen haben eine eigene Vorlage, der Rest gilt auch für sie.

## Vorlage
- Jede Seite ist EINE `.html`-Datei aus `.agents/gemeinsam/templates/Standardvorlage.html`: Schriftfeld oder mit
  `<meta name="kopf" content="band">` Layout "Lernschritte" (Schritt-Leiste aus `section.step`, Phasen mit
  Timer). Welches, klärt der Auswahldialog (`dialog.md`).
- **Modular:** Ab zwei `section.ch` gibt es Schritt-Reiter (Niveaus in den Schritt, `section.answers` nie). Jede Aufgabe trägt
  `data-rolle`, `data-typ`, `data-form`, `data-min`, `data-afb` (Werte: `bausteine.md` im Skill baue-e-learning); Bausteine
  finden: `python .agents/gemeinsam/scripts/bausteine.py`. Lernziele (`p.goal`) tragen `data-lz` und `data-lehrplan`,
  Aufgaben `data-lz` und, wenn eines passt, `data-muster` (`bausteine.md`, Schritt 4g). Bestandsseite mit
  `quellen/bausteine.txt`: vor dem ersten Ändern `bausteine.py --einbetten <Seite>` (nie beides).
- **Vorlagen der Teams** (`Anpassungen/<Teamname>/vorlagen/<Name>.html`, Anleitung `Anpassungen/README.md`): Eine
  Layout-Vorlage hat die Blöcke aus `Standardvorlage.html` und eigenen Stil und Script in `<Teamname>/<Name>.html:stil|script`.
  Eine **freie Vorlage** (`<meta name="vorlage-art" content="frei">`) hat keinen Kern, keine Bewertung, keinen Leerdruck,
  keinen PDF-Export: Das im Bericht offen sagen.
- **Neue Seite:** `python .agents/gemeinsam/scripts/neue-seite.py "<Thema-Ordner>" [--kopf band] [--zeichnen]
  [--arbeitsblatt]` legt das fertige Gerüst an (ohne TEMPLATE-Kommentar, Steckbrief, Hash, `sync-vorlage.py`, Kern
  ausgelagert, `quellen/herkunft.txt`). **`Standardvorlage.html` und `kern/*` beim Seitenbau nie mit dem Lesewerkzeug
  öffnen**; alle Bausteine stehen in `bausteine.md`. Vorlage eines Teams: kopieren, dann
  `sync-vorlage.py --datei <Seite> --schreiben` und `bauen.py --auslagern <Seite> --schreiben`. Eingebettete Bilder legt
  `bauen.py --bilder <Seite> --schreiben` in `<Thema>/bilder/` ab.
- **Quelle und gebaute Fassung:** `index.html` ist die Quelle (nur im Projektordner vollständig). Eine Datei zum
  Weitergeben erzeugt `bauen.py <Seite>`; Lernpaket, Kurs und Lernende bekommen die gebaute Fassung.
- Stil und Script der Vorlage ändert man nur in `.agents/gemeinsam/templates/src/`. Schulfarben, Logo und Schrift fürs Zeichnen kommen aus dem Schulprofil. Ändert sich eine Vorlage, ein Modul oder
  `schule.txt`: `sync-vorlage.py --vorlagen`, dann Probelauf und `--schreiben`.

## Schriftfeld in `<header>`
Titel, Untertitel, Beruf, Ausbildungsjahr, Lernfeld · Blockwoche, Hilfsmittel.
- Angaben und Zelle "Lernfeld · Blockwoche": `dialog.md`. Zusätzliche Zelle aus dem Original: `<div class="wide">`
  nach der Name-Zelle.
- **Kurzkopf** `<div class="tb kurz">` bei allgemeinbildenden Fächern (Ethik, Politik und Gesellschaft, Deutsch, Englisch,
  Religion, Sport) und bei Dokumenten nur für die Lehrkraft (Feedback, Unterrichtsplan).
- **Name-Zelle** und `<span class="ver">` bleiben unverändert (Name aus der Lernplattform, Version und Kommentar
  `VERSIONEN` trägt baue-lernpaket ein). Druck und PDF sind schwarz-weiß: nie eine Information nur über Farbe.

## Lösungssperre und Passwort
- `<meta name="loesung-hash">` = Wert `hash=` aus `.agents/gemeinsam/data/solution-password.txt` (`neue-seite.py` setzt
  ihn; fehlt die Datei: `einrichtung.md`). **Überall derselbe Hash**, auch in übernommenen Dateien, Zusatzmodulen und
  Übungs-Apps; ein eigenes Passwort im Original auf den Hash umstellen (`module-grafiken.md`).
- Ändert die Lehrkraft das Passwort: neuen Hash in alle E-Learnings in `Unterricht/`, Pakete neu bauen.

## Aufgaben und Lösungen
- Kurze, klare Anweisungen, bei neuem Material eine Aufgabe pro nummeriertem Schritt. Beim Umbau bleibt der Originaltext
  wörtlich, Teilaufgaben bekommen je ein Feld. Brüche mit `.fr`, Rechenaufgaben mit Rechenblatt `textarea.rechenweg`
  (`bausteine.md`). Schreibfelder (`<select>` mit leerer erster Option) stehen INNERHALB von `div.task`.
- **Lösungen:** `details.sol` je Aufgabe, `section.answers` nur für Lehrkräfte. Nach "Abgeben" (ein Versuch) sehen die Lernenden Bewertung und `details.sol`, nie `section.answers` und `.sol-only`.
- **Lösungsvorschläge:** Jede inhaltliche Aufgabe bekommt einen kurzen Vorschlag, nur mit Aussagen mit Quelle
  (Musterlösung, Material der Lehrkraft oder belegte Fundstelle). Für eine Fundstelle darf ohne Rückfrage im Web gesucht
  werden (nur Fachbegriffe, keine Schülerdaten). Ohne Quelle kein Vorschlag, die Aufgabe im Bericht nennen. Bei eigener
  Meinung nur Vergleichskriterien ("Eigene Meinung, keine Musterlösung. Vergleiche: …"). Organisationsaufgaben brauchen keinen.

## Ressourcen und eigener Code
- Externe Ressourcen: `seite-pruefen.py` prüft die gebaute Fassung; in der Quelle nur relative Verweise auf `kern/` und `bilder/`.
- **Bilder** als Dateien in `<Thema>/bilder/`, eingebunden als `src="bilder/…"`, jedes `<img>` mit `alt` (`alt=""` nur für
  Schmuck); `data:`-Adressen in CSS und Script-Texten bleiben. Große Medien (Video, 3D-Modell) in den Themenordner, die Seite geht dann nur als SCORM-Paket.
- **Module aus einer Datei der Lehrkraft** (3D, Simulationen, Spiele) unverändert in zusätzliche `<style>`/`<script>` NACH
  den Blöcken (`module-grafiken.md`). **Beim bloßen Umbau** nie neuen interaktiven Code. Bei **neuem E-Learning aus PDFs**
  und **Testvorbereitung** sind eigenes CSS und reines JavaScript erlaubt (Ereignisse `leerdruck` und `abgabe` auf
  `document` mit `detail.an`), nach den Vorlagenblöcken, offline, ohne Bibliotheken.
