# baue-e-learning – Bestand: Muster und Lernziele bestehender Seiten (nur bei Bedarf lesen)

Lesen, wenn die Lehrkraft für vorhandene Seiten Aufgabenmuster, Lernziele oder Lehrplanbezug zuordnen lässt
(Bestandsaufnahme) oder wenn eine Seite schon `quellen/bausteine.txt` hat. Plan: `.agents/plans/Bausteine-auswertbar.md`.

## Wo es steht
- Bestehende Seiten bekommen keine neuen Attribute: Zuordnungen stehen in `<Kapitel>/quellen/bausteine.txt` (nie im
  Lernpaket, keine neue Paketversion). Nie zugleich Attribute im HTML und diese Datei. Wird die Seite ohnehin
  geändert: zuerst `bausteine.py --einbetten <Seite>` (Attribute ins HTML, Datei weg; Schritt 4g in `bausteine.md`).
- Hat ein Kapitel mehrere Seiten, bekommt jede weitere `quellen/bausteine-<Seitenname>.txt`.
- Gerüst anlegen: `python .agents/gemeinsam/scripts/bausteine.py --bestand --anlegen <Ordner>`. Prüfen:
  `bausteine.py --bestand <Ordner>` (muss bei jeder Seite `ok` melden).
- Zeilen: oben `lz1 | <lehrplan>:<Kürzel> … | Wortlaut aus p.goal`, darunter je Aufgabe
  `<Kennung> | Titel | Muster | lz1 lz2`.

## Rückmeldungen der Lehrkraft (E4)
- Sagt die Lehrkraft nach dem Unterricht, wie eine Aufgabe oder ein Muster lief („2.1 hakte, weil …“, „Fehlersuche lief
  super“): `python .agents/gemeinsam/scripts/bausteine.py --rueckmeldung <Seite> --urteil super|ok|hakte --ziel <2.1,
  Kennung oder Muster> --satz "…"`. Schreibt `quellen/rueckmeldung.txt` mit Monat und Version, nie ins Lernpaket.
- Der Satz beschreibt die Aufgabe, nie einzelne Schülerinnen oder Schüler: keine Namen, Noten, Klassenbezüge.
- Auswertung: `bausteine.py --stufen` (Stufe je Muster, Aufgaben, die hakten).

## Regeln
- **Kennung nie ändern, nie eine `id` setzen.** Die Kennung ist die vorhandene `id`, sonst `a1`, `a2`, … wie die Vorlage
  sie zählt; sie steckt in den Speicherschlüsseln der Schülerinnen und Schüler. Der Titel dient nur zur Kontrolle.
- **Muster nur aus `.agents/gemeinsam/data/muster.txt`.** Die Spalte „Abgrenzung“ entscheidet bei zwei Kandidaten.
  Passt keines, bleibt die Spalte leer (reine Wissensabfrage ist kein Muster, das sagt schon `data-typ`).
  Nie ein neues Kürzel erfinden.
- **Lernziel:** Jede Aufgabe bekommt das Lernziel ihres Schritts (`p.goal` davor), weitere nur, wenn die Aufgabe sie
  wirklich prüft.
- **Lehrplankürzel** nur aus `.agents/gemeinsam/data/lehrplan/<lehrplan>.txt`. Es zählt, was das Lernziel inhaltlich
  verlangt, nicht das Lernfeld der Ablage. Fehlt der Lehrplan, die Spalte leer lassen und es sagen.
- **Ablauf:** je Einheit ein Durchgang. Die KI schlägt vor und zeigt die Zuordnung knapp (Muster je Aufgabe,
  Kürzel je Lernziel), das Team bestätigt, erst dann committen. Danach zeigen `bausteine.py --statistik` und
  `bausteine.py --lehrplan` die Auswertung.
