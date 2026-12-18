---
name: moodle-forum
description: Baut ein Forum (.mbz) zu einem E-Learning mit Frage für das erste Thema und Anleitung, ohne Mails und Anhänge. Verwenden bei "Forum", "Diskussion im Kurs", "Frage an die Klasse", "Themenspeicher".
---

# moodle-forum: Forum zum Wiederherstellen

Ziel: ein Ordner `Forum-<Thema>/` mit
- `Forum-<Thema>.xml`: die Quelle mit Forumstyp, Beschreibung für die Lernenden und Frage,
- `Forum-<Thema>.mbz`: das Forum "Forum - <Thema>" zum Wiederherstellen, verborgen, mit Beschreibung,
- `index.html`: die Anleitung für die Lehrkraft mit Kopierfeldern für die Frage (Betreff, Mitteilung).

**Warum eine Frage zum Kopieren:** Eine Sicherung ohne Nutzerdaten enthält keine Beiträge. Die Lehrkraft stellt die
Frage nach dem Wiederherstellen als erstes Thema (bei getrennten Gruppen als Kopie an alle Gruppen) und schaltet das
Forum dann frei. Bis dahin ist es verborgen, so steht niemand vor einem leeren Frage-Antwort-Forum.

**Ausnahmen beim Dateiformat:** Die `.mbz` ist zum Hochladen da. Die Anleitung `index.html` beginnt nicht mit
`Standardvorlage.html`, sondern entsteht aus `templates/forum-anleitung.html` (nur für die Lehrkraft, ohne Lösungen, ohne
Lösungs-Hash). Nie von Hand ändern: Texte in der Forum-XML, Aussehen in der Vorlage, dann neu bauen.

## Die drei Forumstypen
| Typ in der XML | In der Lernplattform | Wofür |
|---|---|---|
| `qanda` (Standard) | Frage-Antwort-Forum | Eine Frage an die Klasse; jede Person antwortet erst selbst, dann sieht sie die anderen Antworten |
| `eachuser` | Jede Person darf genau ein Thema anlegen | Themenspeicher, Vorstellungsrunde, je ein eigener Beitrag zum Kommentieren |
| `general` | Standardforum zur allgemeinen Nutzung | offener Austausch, Fragen an die Lehrkraft |

Nicht anbieten: "Diskussion zu einem Thema" (funktioniert laut Hilfetext der Lernplattform nicht mit getrennten Gruppen,
unsere Kurse erzwingen sie) und die blog-ähnliche Anzeige. Ein Forum gehört zu einem E-Learning; zwei Fragen ergeben
zwei Ordner.

## Schritt 1 – Angaben klären
Per Auswahldialog (`werkzeuge.md`, `dialog.md`), nur was fehlt:
- Klasse, Fach, Einheit, Thema und, falls vorhanden, der **Kapitelordner** des E-Learnings, zu dem das Forum gehört,
- der **Forumstyp** (Empfehlung `qanda`),
- bei `qanda` die Frage (Betreff und Text), bei `eachuser` und `general` optional ein erstes Thema der Lehrkraft,
- die Nummer des Kursabschnitts, falls bekannt.
Die Anrede ist immer "du". Ablage nach `ablage.md`: `Unterricht/<Klasse>/<Fach>/<Einheit>/Forum-<Thema>/`. Der
Ordner heißt `Forum-` plus Thema nach der Namensregel (`unterrichtsmaterial.namensteil`), die XML genauso. Passt der Name
nicht, bricht das Bauskript ab und nennt den richtigen: dann umbenennen, nie raten.

## Schritt 2 – Forum-XML schreiben
```xml
<forum>
  <typ>qanda</typ>
  <thema>Definitionen von Stress</thema>
  <quelle>Unterricht/ALLE11/D/M-Stress/Stress-Sachtexte</quelle>
  <beschreibung>Ein, zwei Sätze: worum es geht und was die Lernenden tun.

- Zeilen mit "- " werden eine Liste, **fett** wird fett.</beschreibung>
  <frage_betreff>Was ist Stress?</frage_betreff>
  <frage>Erkläre mit eigenen Worten …</frage>
</forum>
```
Beschreibung und Frage lesen die Lernenden: `sprache.md` (Pflicht in BVJ, BIK und BFS), kurze Sätze,
"Schülerinnen und Schüler" bzw. "Lernende". Die Frage verlangt eine eigene Antwort (erklären, Beispiel nennen, begründen), keine Lösung zum
Abschreiben. Keine Namen, Betriebe oder Orte echter Personen. Den Datenschutz-Hinweis ("Deine Klasse liest mit …")
**nicht** schreiben: Das Skript hängt ihn an jede Beschreibung. Bei persönlichen Themen (Partnerschaft, Stress, Gesundheit)
die Frage so stellen, dass niemand von sich erzählen muss ("Was macht eine gute Partnerschaft aus?", nicht "Wie ist deine?").
Einstellungen gibt es in der XML nicht, sie kommen aus der Vorlage.

## Schritt 3 – Bauen
```
python .agents/skills/moodle-forum/scripts/build-forum-mbz.py <Ordner>/Forum-<Thema>.xml [--abschnitt <n>]
```
Legt `.mbz` und `index.html` in den Ordner, zeigt Name, Typ und Kursabschnitt und prüft die Sicherung. Meldet es einen
Fehler (fehlendes Feld, falscher Typ, Personendaten, falscher Ordnername), diesen in der XML beheben und neu bauen.
`--abschnitt` ist die Nummer des Kursabschnitts; gibt es ihn nicht, legt Moodle das Forum in den ersten Kursabschnitt.
Eine fertige Datei nachprüfen: `--pruefen <datei.mbz>`. Nach Änderungen an Skript oder Vorlage:
`python .agents/skills/moodle-forum/scripts/build-forum-mbz.test.py` (Rundlauf gegen die Vorlage).

## Schritt 4 – Prüfen und Abschluss
`python .agents/gemeinsam/scripts/seite-pruefen.py <Ordner>/index.html` muss bestehen (erkennt die Anleitung neben der
`.mbz`, ohne Leerdruck und PDF-Export). Den Screenshot ansehen, dann `code -r "<Ordner>/index.html"`. Der Lehrkraft nennen:
`.mbz` zum Wiederherstellen, `index.html` per Doppelklick (Frage stellen, Kopie an alle Gruppen, Freischalten). Ins
Kursplan-Format (Skill baue-kurs) kommt das Forum mit `{"typ": "aktivitaet", "datei": "<Ordner>/Forum-<Thema>.mbz"}`. Dann
nach `abschluss.md` selbst committen und pushen. Nach dem Push stellt GitHub den Ordner unter
`<SYNC>/Foren/<Pfad wie unter Unterricht/>` zu (`zustellung.md`).

## Andere Einstellungen
`templates/Forum-Vorlage.mbz` ist eine Forum-Sicherung aus der Lernplattform (Moodle 5.2.6, Kursname und Adresse neutral,
Site-Hash `0…0`): keine Bewertung, Abonnement deaktiviert (keine Mails an die Klasse), keine Anhänge, verborgen. Adresse und
Site-Hash der eigenen Moodle-Instanz setzt das Skript aus dem Schulprofil. Andere Einstellungen gewünscht (z. B.
Abschlussbedingung "einen Beitrag schreiben")? Die Lehrkraft richtet ein Forum so ein, sichert es ohne Nutzerdaten und gibt
der KI die `.mbz`: Sie ersetzt die Vorlage (Kursname und Adresse neutral, Site-Hash `0…0`), passt `FEST` im Skript an,
falls sich eine feste Einstellung ändert, und lässt den Rundlauf-Test laufen.

## Grenzen (offen sagen)
- Die Frage kommt nicht über die `.mbz`, nur über die Kopierfelder.
- Wiederherstellen klappt (einzeln und im Kurs, Testkurs vom 18.12.2026). In der Rolle der Lernenden ohne Gruppe zeigt die
  Lernplattform bei getrennten Gruppen: Beschreibung mit Datenschutz-Hinweis, "Da Sie keiner Gruppe angehören, können Sie
  kein neues Thema beginnen" und den Frage-Antwort-Hinweis. Antworten aus zwei Gruppen (Kopie an alle Gruppen) sind nicht
  erprobt, die Lehrkraft lässt es so (18.12.2026). Darum: alle Lernenden ihrer Klassengruppe zuweisen, vor allem bei `eachuser`.
- Die Vorlage stammt aus einem Testforum vom 18.12.2026; Abonnement und Anhänge sind darin nachträglich auf die festen Werte
  gesetzt. Die Lernplattform hat sie übernommen: Die Kurssicherung des Testkurses (Lehrkraft, 18.12.2026) gibt das Forum
  mit genau diesen Werten wieder aus (Abonnement 3, Anhänge 0, keine Bewertung).
- Was das Feld `showimmediately` der Lernplattform bewirkt, ist offen; es steht im Testforum der Lehrkraft und in der
  Kurssicherung auf 1 und bleibt so. Der Frage-Antwort-Hinweis erscheint damit wie erwartet.
