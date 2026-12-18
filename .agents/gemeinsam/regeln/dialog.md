# Auswahldialog: Angaben klären (nur was fehlt)

Ein Ablauf für alle Skills. Jeder Skill fragt nur, was er braucht: die Vorlage nur baue-e-learning, Beruf und Hilfsmittel
nur, wo das Schriftfeld sie führt (nicht bei einheit-planen, raster-feedback, moodle-fragenersteller, moodle-test).

## Ablauf
**Auswahldialog:** Fehlen die Pfade zu Aufgaben-PDF und Musterlösungs-PDF (oder zur HTML-Datei), erst im Chat danach fragen. Vorlage, Klasse, Beruf, Fach und Einheit per **Auswahldialog** abfragen (`werkzeuge.md`) (EIN Aufruf, Auswahl per
Klick, unter "Other" tippt die Lehrkraft frei). Was die Lehrkraft schon genannt hat, wird nicht gefragt. Nie raten. Ein
Aufruf hat höchstens vier Fragen: Wären es fünf, kommt "Hilfsmittel" in den zweiten Dialog (mit der Niveau-Bestätigung).
**Allgemeinbildende Fächer** (Liste beim Kurzkopf, `seite.md`): Beruf und Hilfsmittel nicht fragen; Klasse, Fach und Einheit schon (`Unterricht/ALLE10/Eth/BW1/`).

**Nach dem Dialog:** Steht Klasse oder Fach fest, `faecher.md` lesen. Steht die Klasse fest, gilt `sprache.md` (<!-- AUTO:sprache -->Pflicht in BVJ, BIK und BFS, sonst Richtschnur<!-- /AUTO:sprache -->). Vor dem Dialog lesen: `dialog-niveaus.md`, `.agents/gemeinsam/data/berufe.txt` und die Ausgabe von
`python .agents/gemeinsam/scripts/unterrichtsmaterial.py --liste` (Fächer mit Kürzel aus `faecher.txt` nach Abteilung,
Klasse, Kürzel; bekannte Klassen; vorhandene Einheiten je Klasse und Fach).

Fragen im Dialog:
1. **Vorlage** (Header "Vorlage"): nur baue-e-learning und nur, wenn nicht genannt. Dann `dialog-vorlage.md` lesen.
2. **Klasse** (Header "Klasse"): Klassenkürzel in Großbuchstaben (`MGF10`, `BFS11`) oder Sammelname für Material mehrerer
   Klassen (`ALLE10` = alle 10. Klassen, `ALLE11`, `ALLE` = alle Jahrgänge, z. B. Schulleitbild). Optionen: höchstens vier,
   die bekannten Klassen aus `--liste`, die zum Material passen, dazu der Sammelname; Nennt das Material eine Klasse,
   steht sie als erste mit "(empfohlen)". Das **Ausbildungsjahr wird nicht gefragt**, es folgt aus der Klasse (`unterrichtsmaterial.py`).
3. **Beruf** (Header "Beruf"): bis zu vier Einträge aus `berufe.txt`, die zum Material passen (sonst die ersten vier).
4. **Fach · Einheit** (Header "Fach"): je Fach aus `faecher.txt` (nur die zur Klasse passenden, in Listenreihenfolge)
   die **nächste freie Einheit** (höchste `BW<n>` + 1) und die **letzte vorhandene** (für weitere Kapitel desselben
   Blocks), höchstens vier Optionen (Label `<Fach voller Name> · Blockwoche 3`, Beschreibung `MGF10, neue Blockwoche (BW1 und
   BW2 vorhanden)`). Die erste Option bekommt
   "(empfohlen)". Arten von Einheit (`BW<n>` Block, `LS<n>` Lernsituation, `M-<Name>` Modul): `ablage.md`. Sagt das Material nicht, welche Art es ist, und gibt es noch keine
   Einheit, fragen.
5. **Hilfsmittel** (Header "Hilfsmittel"), nur wenn das Material keine nennt: die Hilfsmittel aus der Fachregel des Fachs
   (`faecher.md`), sonst `Taschenrechner`, `Formelsammlung`, `Keine`.

Nach der Antwort:
- **Vorlage** für Schritt 4 und 5 merken, im Bericht nennen. **Listen fortschreiben:** Neuen Beruf in `berufe.txt`, neues Fach in `faecher.txt` eintragen (Kürzel und Sortierung
  nach dem Kopf der Datei, Zahlen natürlich: LF1, LF3, LF10; sonst kurz wie `Eth`, `PuG`), im Bericht nennen.
- **Schriftfeld:** Zelle "Lernfeld · Blockwoche" mit dem vollen Namen des Fachs: `<voller Name> · Blockwoche <n>` (bei
  `LS<n>`: `· Lernsituation <n>`, bei `M-`: `· <Name>`). **Ablageort:** nach `ablage.md` (`<Fach>` ist das Kürzel).
- Bricht die Lehrkraft ab oder bleibt eine Angabe offen: alles andere fertig bauen, in der Zelle "offen" eintragen,
  nur in `NurLokal/Offen/<Kapitel>/` speichern und die offenen Angaben als Erstes im Bericht nennen. Nach `Unterricht/` erst mit allen Angaben (kein `Unterricht/Offen/`).
- **Titel und Untertitel** aus dem Material übernehmen (nur wenn keiner erkennbar ist, fragen).

## Niveaus, Sprachhilfen und Prüfversuche
Bei neuem Material und beim Umbau per Auswahldialog fragen (Header "Niveaus", "Sprachhilfen", "Prüfversuche"): `dialog-niveaus.md` (nicht lesen, wenn der Auftrag der Lehrkraft Niveaus, Sprachhilfen und Prüfversuche schon festlegt).
