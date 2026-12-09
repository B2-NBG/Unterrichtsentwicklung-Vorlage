# baue-e-learning – Schritt 4: Bausteine der Vorlage

Teil des Skills baue-e-learning (Ablauf in `SKILL.md`). Papierfassungen für den Leerdruck: `druckfassung.md`. Module und Grafiken: `module-grafiken.md`.

## Schritt 4 – Umbau in Bausteine der Vorlage
| Im Material | In der Vorlage |
|---|---|
| Kapitel / Themenblock | `<section class="ch">` mit `chnum`, `h2`, Lernziel als `p.goal` |
| Unterrichtsphase (Methode, Sozialform, Zeit); bei Lernschritten siehe Schritt 4c | `<section class="phase">` mit `div.phasehead` (`phnum`, `h2`, `div.phmeta` mit `span.chip s-einzel\|s-partner\|s-gruppe\|s-plenum`, `chip m`, `chip z`, `p.phauftrag`). Enthält die Niveau-Blöcke und Aufgaben. Aufeinanderfolgende Phasen wechseln Methode oder Sozialform. Lehrkraft-Hinweis: `<div class="box sol-only">`. Aufbau im Kommentar der Vorlage. |
| Niveau | `<section class="level foundation\|core\|challenge">` mit `h2` |
| Aufgabe | `<div class="task"><span class="tt">Aufgabe 1.1 - Titel</span> ...</div>` |
| Freitext, Begründung, Rechenweg | `<textarea>` in der Aufgabe. Schreiblinien im leeren Arbeitsblatt: `data-zeilen="4"` (sonst `rows`, mindestens 3, ohne Angabe 5). So viele Linien setzen, wie die Antwort auf Papier braucht. |
| Interaktive Aufgabe (Zuordnen per Klick, 3D, Spiel, Regler; Reihenfolge: Kern, "Reihenfolge-Aufgaben") | Bildschirmteil mit `class="screen-only"`, dazu eine Papierfassung `<div class="print-alt">` nach `druckfassung.md` |
| Kurzantwort, Zahl, Einheit | `<input type="text">` bzw. `type="number"` |
| Lückentext | Satz mit `<input type="text">` oder `<select>` an der Lücke |
| Auswahl (Multiple Choice) | `<label><input type="radio" name="...">` (Mehrfachauswahl: `checkbox`) |
| Zuordnen | je Zeile ein `<select>` |
| Tabelle zum Ausfüllen | `<table>` mit Eingabefeldern in den Zellen |
| Merksatz, Info | `<div class="merke">`, Warnung `<div class="warn">`, Wortspeicher `<div class="box">` |
| Aufgabe nur auf Papier (Skizze zeichnen) | `<div class="lines"></div>` ohne Eingabefeld |
| Aufgabe braucht Papier/Material (Arbeitsblatt, Ausdruck, Zeichenblatt) | direkt nach dem Aufgabentitel `<div class="paper"><b>Auf Papier:</b> Du brauchst [Material]. Melde dich bei deiner Lehrkraft und hol es dir ab.</div>`. Nicht bei mündlichen Aufgaben oder Aufgaben am Computer. |
| Ergebnis eines Spiels/Zusatzmoduls ("6 von 8") | `<input type="text" readonly data-score>` (oder `data-score="richtig"`, wenn der Text "x von y richtig" lautet): zählt als Punkte, nicht nur als bearbeitet |
| Lösungsvorschlag zu einer Aufgabe | `<details class="sol"><summary>Lösungsvorschlag</summary>...</details>` **innerhalb** der Aufgabe |
| Richtige Antwort für die automatische Bewertung (aus der Musterlösung) | `data-ok` an der richtigen Radio-/Checkbox-Option oder `<option>`; `data-ok="A\|B"` am Textfeld; `data-ok="12,5" data-tol="0,1"` bei Zahlen; `data-keys="Begriff; Begriff\|Synonym"` an der `<textarea>` (Schlüsselbegriffe aus der Musterlösung, 3 bis 6); Einheit exakt: `data-einheit="N/mm²"` am Textfeld mit Zahl oder an der `<textarea>` (Abschnitt "Einheiten") |
| Punkte einer Aufgabe im Original (z. B. "4 P.") oder Wunsch der Lehrkraft, eine Aufgabe stärker zu gewichten | `data-gewicht="4"` an `<div class="task">` (Komma erlaubt). Es ist das Gewicht innerhalb des Niveaus: Die Seite rechnet die Punkte auf 100 um (Niveau 25/50/25 aus dem Schulprofil) und zeigt sie an der Aufgabe. Ohne Angabe zählen alle Aufgaben eines Niveaus gleich. |
| Gesamtlösung, Bewertungsraster | `<section class="answers">` am Ende |

Regeln:
- **Jedes `<select>` hat als erste Option eine leere** (`<option value="">-</option>`), sonst zählt die Aufgabe immer als bearbeitet.
- **Lösungen stehen ausschließlich** in `details.sol`, `section.answers` oder Elementen mit Klasse `sol-only`. Nirgends sonst (nicht im Aufgabentext, nicht als Vorgabewert, nicht in `placeholder` oder `title`). Einzige Ausnahme: die Bewertungsangaben `data-ok`, `data-tol`, `data-keys` an den Feldern (nicht sichtbar, nur für die Punkte).
- **Lösungsvorschläge:** Jede inhaltliche Aufgabe bekommt einen `<details class="sol">` (`<summary>Lösungsvorschlag</summary>`, unabhängig davon, ob er aus einer Musterlösung stammt oder recherchiert ist). Die Schülerinnen und Schüler sehen ihn nach der Abgabe, auch im PDF. Ausgenommen sind reine Organisationsaufgaben (Gruppe finden, Rollen verteilen, Checkliste zur Präsentation).
  - **Kurz:** nur der Kern, keine Ausschmückung, keine Wiederholung des Aufgabentexts.
  - **Fachquellen:** Hat das Fach eine Fachregel (`faecher.md`), nennt sie die Quellen und ihren Vorrang (z. B. Technisches Zeichnen).
  - **Nur Aussagen mit Quelle, bei eigener Meinung nur Vergleichskriterien:** Regel in `seite.md` (Lösungsvorschläge). Als Quelle zählen auch Lehrkraft-Hinweise, Lösungstabellen und Vorschläge im Original; eine Fundstelle steht in Klammern (Werk, Stelle, Jahr).
  - Was die Schülerinnen und Schüler auch nach der Abgabe nicht sehen sollen (Beobachtungstipps, Ablauf), gehört in `.teacher.sol-only` bzw. `.sol-only` oder `section.answers`.
- **Bewertung hinterlegen:** Wo die Musterlösung eindeutig ist (Auswahl, Zuordnung, Zahl, Fachbegriff), immer `data-ok` setzen. Bei Freitext `data-keys` mit den tragenden Fachbegriffen der Musterlösung. Bei offenen Aufgaben ohne eindeutige Lösung (Meinung, Skizze) nichts setzen: Sie zählen dann nur als bearbeitet. Im Bericht nennen, welche Aufgaben automatisch bewertet werden und welche nicht.
- **Einheiten:** Verlangt eine Aufgabe eine Größe mit Einheit, steht die Einheit in `data-einheit` (nicht in `data-ok`
  oder `data-keys`), z. B. `<input type="text" data-ok="235" data-einheit="N/mm²">`. Sie muss genau stimmen: Groß- und
  Kleinschreibung, `²` (nicht `2`), keine Tippfehler, keine andere Schreibweise; ein Leerzeichen zur Zahl ist frei,
  `kN/mm²` trifft `N/mm²` nicht. Fehlt sie, gibt das Feld halbe Punkte und der Prüfen-Knopf nennt am Feld die richtige
  Einheit („Einheit: N/mm²“). An der `<textarea>` zählt jede Einheit wie ein Schlüsselbegriff. Mehrere Pflicht-Einheiten
  mit `;` (`data-einheit="J; °C"`), gleichwertige mit `|`. Nur an `type="text"` (in ein Zahlenfeld passt keine Einheit),
  `seite-pruefen.py` prüft das. Ob eine Seite Einheiten so streng wertet, entscheidet die Lehrkraft oder der Skill
  eines Teams; ohne `data-einheit` gilt weiter: Einheit hinter der Zahl ist erlaubt, aber nicht verlangt.
- **Punkte:** Nennt das Original Punkte je Aufgabe, als `data-gewicht` übernehmen (nur wenn sie sich innerhalb eines Niveaus unterscheiden). Im Bericht an die Lehrkraft die Punkte je Aufgabe auflisten, wie die Seite sie anzeigt.
- **Aufgabentitel** beginnen mit der Nummer bis zum Gedankenstrich (`Aufgabe 1.1 - Titel`, `Lerntheke 3 - Titel`): Daraus entsteht die Kennung der Aufgabe in den Moodle-Berichten (`Aufgabe-1.1_Einsteiger_10P`).
- Die Antwortfelder immer **leer** lassen.
- Eingabefelder nur **innerhalb** von `.task` (sonst werden sie weder gezählt noch gespeichert).
- **Speicherschlüssel:** Jedes Eingabefeld bekommt `data-k="<Aufgabe>-<Nr.>"`, fortlaufend je Aufgabe (z. B. `a3-1`, `a3-2`; jede Radio-/Checkbox-Option einen eigenen). Unter diesem Schlüssel speichert das SCORM-Paket die Eingabe, so bleibt der Fortschritt der Lernenden auch nach einer Änderung der Seite erhalten. Beim Ändern einer bestehenden Seite vergebene Schlüssel nie ändern oder wiederverwenden, neue Felder bekommen neue Schlüssel. Felder ohne `data-k` bekommen ihren Schlüssel zur Laufzeit aus Aufgabe und Reihenfolge.
- Aufgabennummern und Reihenfolge des Originals beibehalten. Texte nicht umformulieren, außer offensichtliche Tippfehler (dann melden). Kürzen nur, wenn die Lehrkraft es will. Teilaufgaben (a, b, c) bekommen je ein eigenes Eingabefeld, der Text bleibt wörtlich ("eine Aufgabe pro Schritt" aus `seite.md` gilt für neues Unterrichtsmaterial).
- **Abbildungen:** Grafiken und Zeichnungen aus altem Material kommen neu gezeichnet oder geputzt in die Seite (Schritt 4d in `module-grafiken.md`). Eigene neue Skizzen ohne alte Vorlage dürfen Inline-SVG sein (mit `currentColor`, dann passen sie sich dem Dunkelmodus an). Fehlt die Vorlage einer Abbildung: Platzhalter `<div class="box">Abbildung fehlt: ...</div>` mit Beschreibung und die fehlenden Bilder am Ende der Lehrkraft auflisten. Bilder einbetten nach `seite.md`; liegen große Medien als Datei daneben, das im Bericht sagen.
- **Formeln:** als lesbarer Text mit Unicode (z. B. `v = s / t`, `m²`, `·`), keine Bibliotheken.
- Bei Arbeitsweise B: Interaktive Module des Originals (3D-Ansicht, Animationen, Simulationen, Spiele) bleiben **erhalten**, siehe Schritt 4a. Nur Teile, die zur alten Seitenhülle gehören (eigene Navigation, Namensabfrage, Passwortfenster, Abgabe-/PDF-Bereich, Hell/Dunkel-Schalter), entfallen, weil die Vorlage sie ersetzt. Nenne diese Teile im Bericht. Felder für Mitschüler/innen (z. B. "Meine Gruppenmitglieder") bleiben erhalten: Die Schülerinnen und Schüler tragen die Namen selbst ein, gespeichert wird in der Lernplattform (mit der Lehrkraft so abgesprochen). Nur das eigene Namensfeld entfällt.


## Schritt 4e – Modul-Attribute, Reiter und Sprunglinks (beide Vorlagen)
Die Attribute sind unsichtbar. Daraus entstehen Sozialform-Symbole, Lehrkraft-Cockpit, Auswahl beim Leerdruck und die Suche mit `python .agents/gemeinsam/scripts/bausteine.py` (`--suche`, `--statistik`, `--stand`). `seite-pruefen.py` lässt nur diese Werte zu:

| Attribut | An | Werte und Bedeutung |
|---|---|---|
| `data-rolle` | Aufgabe, Karte | Aufgabe: `aufgabe`, `streitfrage`, `uebung`, `sicherung`, `pruefung`, `einstiegs-check` (0 Punkte, Knopf „Auswerten“ empfiehlt ab `data-profi-ab` Prozent, Standard 75, den Profi-Pfad, sonst den Einsteiger-Pfad; nur auf Wunsch, `punkte.md` im Skill baue-lernpaket). Karte (`.card`, `.box`, `.merke`, `.warn`): `einstieg`, `info`, `material`, `fakt`, `position`, `quelle`, `warnung`, `uebung`, `sicherung` |
| `data-typ` | Aufgabe | `auswahl`, `zuordnung`, `lueckentext`, `rechnung`, `freitext`, `markieren`, `skizze`, `simulation` (`markieren` und `simulation` brauchen eine Papierfassung) |
| `data-form` | Phase, Aufgabe | `einzel`, `partner`, `gruppe`, `plenum`, `wahl`. Eine Aufgabe erbt die Form ihrer Phase (`.phasebar` davor oder `section.phase`), ohne Phase steht sie an der Aufgabe |
| `data-methode` | `.phasebar` | Methode in wenigen Wörtern, erscheint statt der Sozialform in der Leiste (das Symbol bleibt) |
| `data-min` | Phase, Aufgabe, Karte | Minuten, Zahl größer 0. Haben Aufgaben oder Karten einer Phase eigene Minuten, zählt deren Summe statt der Phase: Sie soll gleich sein (Lesezeit an die Infokarte) |
| `data-afb` | Aufgabe | Anforderungsbereich `1`, `2`, `3` |
| `data-niveau` | Aufgabe | `einsteiger`, `pruefung`, `profi`, nur ohne umgebendes `section.level` |
| `data-gewicht` | Aufgabe | Punkte-Gewicht, wie in Schritt 4 |
| `data-wertung` | Aufgabe | `wissen` (Standard), `bearbeitet`, `meinung`, `uebung` (Wirkung: `punkte.md` im Skill baue-lernpaket) |
| `data-pfad` | Aufgabe, Block | `gruppe:zweig`, mindestens zwei Zweige je Gruppe, die Lernenden wählen einen Zweig |
| `data-material` | Aufgabe, Karte | Hilfsmittel mit Komma, passend zum Schriftfeld |
| `data-thema` | Aufgabe, Karte | Stichwörter für die Suche |
| `data-stand` | Karte | `JJJJ-MM`, Pflicht bei Gesetzen, Normen, Tarifen und Kennzahlen. Nur den Monat eintragen, in dem der Inhalt wirklich geprüft oder erstellt wurde |
| `data-ort` | Phase, Aufgabe | `klassenzimmer`, `pc`, `werkstatt`, `hausaufgabe` |
| `data-reiter` | `section.ch` | kurzer Reitertitel, höchstens 34 Zeichen |

- **Kapitel-Reiter (`Standardvorlage.html`):** entstehen ab zwei `section.ch` direkt in `<main>`, der letzte Reiter „Übersicht & Abgabe“ kommt von selbst. `section.level` steht im Kapitel, `section.answers` außerhalb. Eigene Module rechnen ihre Größe erst, wenn sie sichtbar sind: Beim Wechsel des Reiters kommt ein `resize` auf `window`, Zoom und Canvas dort neu berechnen.
- **Sprunglinks:** vorhandene Wörter im Aufgabentext verlinken, `<a class="sprung-link" href="#mat-plan" data-ziel="sel:#mat-plan">Wartungsplan</a>`. Ziele: `sel:#id`, `schritt:3`, `kapitel:2`, `task:4.2`. Der Knopf „Zurück“ erscheint von selbst. Nie in Text setzen, den ein Script der Seite ersetzt.
- **Prüfen-Knopf (`.btn-pruefen`) und „Kapitel zurücksetzen“ (`.btn-zurueck`):** setzt die Vorlage an jede Aufgabe mit hinterlegter Lösung (`data-ok`, auch Freitext mit `data-keys`), außer bei `data-wertung="meinung"` und `"bearbeitet"`. Prüfen rechnet genau wie die Punkte: „✓ richtig“ erst bei allen Schlüsselbegriffen, sonst „◐ teilweise“; Tippfehler zählen als richtig („Schreibweise prüfen“), Gegenbegriffe der Seite nicht. Einheiten mit `data-einheit` zählen nur exakt („Einheit: N/mm²“ am Feld). Prüfversuche je Aufgabe (und Teilabschnitt) nach der Regel in `dialog-niveaus.md` („Prüfversuche“): **3** bei Freitext oder Textfeld mit `data-ok`, sonst **1**, vom Kern ohne Angabe. Zurücksetzen gibt es nur je Kapitel: Ein Knopf am Ende jedes Kapitels (`section.ch`, bei Lernschritten `section.step`, mit weniger als zwei davon einer am Ende der Seite: „Alles zurücksetzen“) leert alle Aufgaben mit Prüfknopf darin, auch richtige, und gibt alle Prüfversuche darin zurück. So wird blindes Durchprobieren teuer. Aufgaben mit `meinung`, `bearbeitet` oder `data-no-pruef` bleiben stehen. Hat das Kapitel zusammen nur eine Prüfeinheit (eine Auswahl, ein Feld), fehlt der Knopf. Interaktive Aufgaben bekommen dabei weiter `kern-zuruecksetzen` an der Aufgabe. Andere Zahl an der Aufgabe: `data-pruefen="1"` oder `"frei"`. Bei mehreren Versuchen gestufte Tipps (unten). Soll es keine sofortige Rückmeldung geben (Test, Prüfungsblock), bekommt die Aufgabe `data-no-pruef`.
- **Eigene Attribute** von Modulen heißen nie wie diese (`data-rolle`, `data-ort` und so weiter), sonst meldet `seite-pruefen.py` einen Fehler.
- Beim Nachrüsten bleiben Wortlaut, `data-k`, `data-ok`, `data-gewicht` und die Zahl der Aufgaben und Felder gleich (sonst Hauptversion). Unter diesen Schlüsseln liegen gespeicherte Eingaben: Felder ohne `data-k` heißen nach Aufgabe und Position (`a3-2`), eine neue Aufgabe ohne `id` davor verschiebt sie. `seite-pruefen.py` vergleicht die Felder mit `origin/main` (`felder.py`) und meldet fehlende Felder, geänderte Art und kürzere Auswahl als Fehler; gewollt entfernte Felder (Hauptversion) stehen in `<meta name="felder-entfernt" content="…">`.

## Schritt 4f – Einstellungen der Seite (`<meta>`-Schalter)
Neue Verhaltensweisen haben im Kern einen Standard. Abweichungen setzt der Bau (Skill eines Teams, Vorlage eines Teams oder auf
Wunsch der Lehrkraft) als `<meta>` im Kopf, nie am Gerät. `seite-pruefen.py` kennt die erlaubten Werte (`SCHALTER`) und meldet Tippfehler.

| Einstellung | Standard | Schalter | Werte |
|---|---|---|---|
| Knopf „Leeres Arbeitsblatt“ | für alle sichtbar | `<meta name="leerdruck">` | `alle`, `lehrkraft` (nur im Lehrkraft-Modus) |
| Bewertung | an | `<meta name="bewertung">` | `an`, `aus` (keine Punkte, kein Abgeben; nur ohne Lernpaket, z. B. analoges Arbeitsblatt) |
| Schrift fürs Zeichnen | Systemschrift | `<meta name="schrift">` | `zeichnen` (Schrift fürs Zeichnen aus dem Schulprofil) |
| Kopfbereich | Schriftfeld | `<meta name="kopf">` | `schriftfeld`, `band` (dunkles Kopfband mit Schullogo, bisher Layout „Lernschritte“) |
| Rückmeldung beim Prüfen | je Feld | `<meta name="pruefen">` | `felder`, `anzahl` (nur „X von Y richtig“, keine Markierung am Feld) |
| Prüfversuche je Aufgabe | 3 bei Freitext/Zahlenfeld, sonst 1 | `<meta name="pruefen-versuche">` (gilt dann für alle Aufgaben) | Zahl, `0` (kein Prüfen-Knopf), `frei`; je Aufgabe `data-pruefen` |
| Tippfehler-Toleranz | an | `<meta name="freitext-toleranz">` | `an`, `aus` (nur exakte Begriffe, Umlaute als ae/oe/ue/ss gelten weiter) |
| Rechtschreibhinweise nach der Abgabe | an | `<meta name="rechtschreibung">` | `an`, `aus`: unter jedem Freitext die falsch geschriebenen Wörter mit richtiger Schreibweise (Unterrichtsprinzip Deutsch; nur Wörter, die die Seite kennt, und häufige Fehler; keine Punkte; nur deutsche Seiten) |
| Seitenaufbau | automatisch | HTML-Aufbau | `section.ch` (ab 2) gibt Kapitel-Reiter, `section.step` gibt die Schritt-Leiste |
| Einstiegs-Check | aus | Baustein `data-rolle="einstiegs-check"` | einsetzen oder nicht |
| Farbe im Druck | nur wo nötig (schwarz-weiß) | Druckregeln im Kern | Vorlage eines Teams darf ergänzen |

**Ein Prüfen-Knopf je Aufgabe, nur aus dem Kern:** Seiten und Vorlagen bauen keinen eigenen Prüfen-Knopf (keine Doppelung,
der Prüfversuch gilt). Hinweis bei Fehlern: `data-hint="…"` an der Aufgabe (nie die Lösung).

**Gestufte Tipps** (Aufgaben mit mehr als 1 Prüfversuch, aus dem Kern, kein eigenes Script): Beim 1. Prüfen zeigt der Kern
`data-hint` der Aufgabe, ab dem 2. Prüfen je noch nicht richtiger Stelle deren Tipp der Stufe (`data-tipp2`, `data-tipp3`;
gibt es mehr Versuche als Stufen, wiederholt sich die höchste). Die Tipps stehen am Feld oder am umgebenden `li`/`tr`:
- **Stufe 1** (`data-hint`, Aufgabe): worum es geht und wo es steht (Infotext, Bild, Tabelle).
- **Stufe 2** (`data-tipp2`): Leitfrage zu genau dieser Stelle. **Stufe 3** (`data-tipp3`): sehr konkrete Ablesehilfe oder
  Denkschritt. Nie die Lösung, nie den gesuchten Begriff selbst.
- **Freitext mit `data-keys`:** je Schlüsselgruppe ein Tipp, mit ` || ` getrennt, in derselben Reihenfolge wie die Gruppen;
  der Kern zeigt nur die Tipps der noch fehlenden Begriffe. Optional `data-tipp-regel="Richtig ist deine Antwort, wenn …"`.
  Steht eine Gruppe als "mindestens k von n" (Begriffe in mehreren `;`-Gruppen), zählt jede Begriffsliste mit gleicher
  Zugehörigkeit als ein Punkt.
- Der Name der Stelle im Tipp kommt aus `data-tipp-name`, sonst "Nr. n" (Listenpunkt) oder der ersten Zelle der Zeile.
- Bei `<meta name="pruefen" content="anzahl">` zeigt der Kern nur `data-hint` (Tipps je Stelle verrieten, was falsch ist).

**Reihenfolge-Aufgaben immer zum Schieben (aus dem Kern, kein eigenes Sortier-Modul):** Arbeitsschritte, Abläufe und
Rangfolgen als Tabelle (oder Liste), in der jede Zeile ein Auswahlfeld mit genau den Nummern 1 bis n hat (n = Zahl der
Zeilen, ab 3; richtige Nummer mit `data-ok`, bei „sinnvoller Reihenfolge“ auch mehrere; jedes Feld mit `data-k`). Der
Kern zeigt dann am Bildschirm statt der Tabelle Bausteine (Karten wie im Leitbild-E-Learning), die man mit der Maus
zieht (am Handy am Griff ⠿) oder mit ▲ ▼ schiebt, dazu einen Bedienhinweis; die Tabelle bleibt für Punkte, Prüfen,
Speichern, Lösung und Druck. Die Zeilen stehen gemischt in der Startreihenfolge. Den
Aufgabentext neutral halten („Bringe die Arbeitsschritte in die richtige Reihenfolge (1 = zuerst).“), nicht „Schreibe die
Zahlen davor“. Reihenfolge-Aufgaben haben 1 Prüfversuch. Erkannt wird die Aufgabe, wenn ihr Text ein Wort wie
Reihenfolge, Rangfolge, Ablauf, nacheinander, zuerst oder sortieren enthält; sonst `data-sortieren="ja"` an der Aufgabe,
und wenn es ausdrücklich kein Sortieren sein soll, `data-sortieren="nein"`. Weitere Formen: Zeilen „1.“, „2.“ … (oder
„Schritt 1“) mit gleichen Auswahllisten, in denen man den Schritt wählt (Plätze statt Nummern). Mehrere richtige
Reihenfolgen über Voraussetzungen: `data-vor="<data-k> <data-k>"` an der Auswahl (leer = keine Voraussetzung); ein
Schritt zählt, wenn alle genannten davor stehen, `data-ok` ist dann nur die Musterlösung („z. B.“). Rangfolge ohne
richtig und falsch (`data-wertung="meinung"`): ohne `data-ok`. Ein Eingabefeld in einer Zeile (z. B. „Mein eigener
Wert“) wandert in den Baustein. Die Startreihenfolge der Zeilen soll möglichst falsch sein.

**Interaktive Aufgaben**
(Kreise antippen, Einfärben, Sortieren ohne Feld): Jedes prüfbare Element bekommt `data-pruef-soll="7"` (mehrere richtige
mit `|`), das Script der Seite schreibt die Wahl in `data-pruef-ist` und meldet sie mit `change` (bubbles). Legt das Script
die Elemente erst an, braucht die Aufgabe `data-pruefpunkte`. Der Kern meldet `kern-geprueft` (detail: ok, teil, falsch, n)
und `kern-zuruecksetzen` an der Aufgabe, nach dem Laden `kern-wiederhergestellt` am Dokument. Punkte und Stand hält das
Ergebnisfeld (`data-score="richtig"`, z. B. versteckt `"17 von 24 richtig · Wahl je Element"`), bei jeder Änderung neu
geschrieben, damit die Punkte wie beim Prüfen rechnen. Muster: eine Aufgabe mit
`data-pruefpunkte` und eigenem Script auf einer eigenen Seite.

Nicht einstellbar (Haus-Invarianten, `faecher.md`): Gewichtung und Bestehensgrenze aus dem Schulprofil, gesperrte Lösungen,
einheitlicher `loesung-hash`, Pflichtprüfungen.

## Schritt 4c – Nur bei Lernschritten (`<meta name="kopf" content="band">`)
Zusätzlich zu Schritt 4 (Aufgaben, Niveaus, Lösungen, Bewertung bleiben gleich). Kopf: `<small>` über dem Titel ist die
Augenbraue (z. B. "Ethik · 10. Klasse · Musterschule", `<span class="ver"></span>` bleibt darin), allgemeinbildende Fächer
mit Kurzkopf `<div class="tb kurz">` (nur Titel und Name). Das Logo setzt `sync-vorlage.py` ein, `#stepnav` der Kern.

| Im Material | Auf der Seite |
|---|---|
| Zeitplan, Arbeitsformen, Gesprächsregeln | erster Schritt "Überblick": Zeitplan-Tabelle in einer `div.card` und Legende `div.lg` mit `span.pf pfx-einzel\|partner\|gruppe\|plenum\|wahl` (Muster: erster Schritt der Beispielseite Die ethische Brille) |
| Abschnitt einer Stunde, der auf eine Bildschirmseite passt (eine bis drei zusammengehörige Phasen) | `<section class="step" data-lesson="Stunde 1 von 3">` mit `<h2>2 · Titel</h2>` und `<p class="lead">` |
| Phase (Sozialform, Zeit) | `<div class="phasebar" data-form="einzel\|partner\|gruppe\|plenum\|wahl" data-min="12">Titel der Phase</div>`, Methode als `data-methode` (ältere Seiten: `data-label`; statt `section.phase` des Schriftfeld-Layouts) |
| Arbeitsauftrag, Fallbeispiel, Material | `<div class="card"><span class="tag">Einzelarbeit · Freitext</span> ... </div>`, die Aufgaben (`div.task`) stehen in der Karte |
| Hinweise für die Lehrkraft | `<div class="teacher sol-only"><b>Lehrkraft: ...</b> ... </div>`, Überschrift nie als `<h3>` (stünde sonst im PDF) |
| Wahlaufgaben, Hausaufgabe | eigener Schritt mit `data-form="wahl"` |
| Ergebnis, Abgabe am Ende | letzter Schritt `section.step.result` aus der Vorlage; nur Nummer und `data-lesson` anpassen |
| Eigenes Namensfeld, Lehrkraft-Knopf, Ergebnisanzeige, Speichern/Sicherung, Druckknopf des Originals | entfallen: Name aus der Lernplattform, Lehrkraft-Modus, Ergebnis-Seite, Speichern über SCORM, PDF-Export der Vorlage. Im Bericht nennen. Felder für Gruppenmitglieder bleiben (Schritt 4). |

Regeln:
- Niveau-Blöcke (`section.level`) stehen innerhalb eines Schritts.
- Schritte fortlaufend nummerieren (`1 · Überblick`, `2 · ...`); die Leiste oben zählt selbst, die Überschrift muss dazu passen.
- Die Minuten der Phasen einer Stunde ergeben höchstens 45. Passt das Original nicht dazu, nichts ändern, sondern im Bericht melden.
