# baue-e-learning – Schritt 4: Bausteine der Vorlage

Teil des Skills baue-e-learning (Ablauf in `SKILL.md`). Papierfassungen für den Leerdruck: `druckfassung.md`. Module und Grafiken: `module-grafiken.md`.

## Schritt 4 – Umbau in Bausteine der Vorlage
| Im Material | In der Vorlage |
|---|---|
| Schritt (Reiter) / Themenblock | `<section class="ch">` mit `chnum` („Schritt 1“, nie „Kapitel“ oder „Abschnitt“: Kapitel ist das ganze E-Learning), `h2`, Lernziel als `p.goal` mit `data-lz` und `data-lehrplan` (Schritt 4g) |
| Unterrichtsphase (Methode, Sozialform, Zeit); bei Lernschritten siehe Schritt 4c | `<section class="phase">` mit `div.phasehead` (`phnum`, `h2`, `div.phmeta` mit `span.chip s-einzel\|s-partner\|s-gruppe\|s-plenum`, `chip m`, `chip z`, `p.phauftrag`). Enthält die Niveau-Blöcke und Aufgaben. Aufeinanderfolgende Phasen wechseln Methode oder Sozialform. Lehrkraft-Hinweis: `<div class="box sol-only">`. Aufbau im Kommentar der Vorlage. |
| Niveau | `<section class="level foundation\|core\|challenge">` mit `h2` |
| Aufgabe | `<div class="task"><span class="tt">Aufgabe 1.1 - Titel</span> ...</div>` |
| Rechenaufgabe (`data-typ="rechnung"`) | Ergebnis per Tastatur in ein prüfbares Feld (`<input type="text" inputmode="decimal" data-ok="…">`), darunter das Rechenblatt `<textarea class="rechenweg" data-k="…">` für den Rechenweg (Abschnitt "Rechenblatt") |
| Freitext, Begründung | `<textarea>` in der Aufgabe. Schreiblinien im leeren Arbeitsblatt: `data-zeilen="4"` (sonst `rows`, mindestens 3, ohne Angabe 5). So viele Linien setzen, wie die Antwort auf Papier braucht. |
| Interaktive Aufgabe (Zuordnen per Klick, 3D, Spiel, Regler; Reihenfolge: Kern, "Reihenfolge-Aufgaben") | Bildschirmteil mit `class="screen-only"`, dazu eine Papierfassung `<div class="print-alt">` nach `druckfassung.md` |
| Kurzantwort, Zahl, Einheit | `<input type="text">` bzw. `type="number"` |
| Lückentext | Satz mit `<input type="text">` oder `<select>` an der Lücke |
| Auswahl (Multiple Choice) | `<label><input type="radio" name="...">` (Mehrfachauswahl: `checkbox`) |
| Zuordnen | je Zeile ein `<select>` |
| Tabelle zum Ausfüllen | `<table>` mit Eingabefeldern in den Zellen, so gebaut, dass sie auf A4 passt (`druckfassung.md`, „Tabellen, die auf A4 passen“) |
| Merksatz, Info | `<div class="merke">`, Warnung `<div class="warn">`, Wortspeicher `<div class="box">` |
| Aufgabe nur auf Papier (Skizze zeichnen) | `<div class="lines"></div>` ohne Eingabefeld |
| Rechnung nur auf Papier | `<div class="karo" data-karo="10"></div>` (5-mm-Karo, Zahl = Kästchenreihen, Standard 10) ohne Eingabefeld |
| Aufgabe braucht Papier/Material (Arbeitsblatt, Ausdruck, Zeichenblatt) | direkt nach dem Aufgabentitel `<div class="paper"><b>Auf Papier:</b> Du brauchst [Material]. Melde dich bei deiner Lehrkraft und hol es dir ab.</div>`. Nicht bei mündlichen Aufgaben oder Aufgaben am Computer. Den Link "Diese Aufgabe als Arbeitsblatt drucken (A4)" setzt der Kern selbst, nie von Hand einbauen. |
| Zeichenvorlage, die auf Papier maßstäblich gedruckt werden muss | am `<svg>`/`<img>`: `data-massstab="1:1"` (oder `2:1`, `1:2` …) und `data-einheiten-je-mm="4"` (Einheiten der viewBox je Zeichnungs-mm, fzlib: 4). Die A4-Vorschau druckt dann in wahrer Größe (bis 190 mm Breite, sonst Fehler in `seite-pruefen.py`). Bilder ohne Maßstab: `data-massstab="ohne"`. `massstab.py` prüft Angabe gegen Maßzahlen. |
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
- **Rechenblatt (Rechenaufgaben):** Bewertet wird nur das Ergebnis, immer per Tastatur in eigenen Feldern mit `data-ok`
  (`data-tol`, `data-einheit`; je gesuchte Größe ein Feld). Den Rechenweg (Gegeben/Gesucht, Formel, Umstellen,
  Nebenrechnung) schreiben die Lernenden auf das Rechenblatt `<textarea class="rechenweg" data-k="…">`: unbewertet, also
  nie `data-ok` oder `data-keys` daran. Mit Stift oder Touch startet es aufgeklappt mit Karo, sonst eingeklappt, ein
  Knopf wechselt auf Tastatur; im leeren Arbeitsblatt 5-mm-Karo, so hoch wie der Lösungsweg im `details.sol` der Aufgabe
  (2 Reihen je Zeile, mindestens je Ergebnisfeld eine, plus 4, 6 bis 16), `data-karo` (Kästchenreihen) nur, wenn das
  nicht passt. Nur Stift ohne Ergebnis zählt nicht als bearbeitet. Normale Freitexte (`data-keys`) bleiben reine
  Tastatur-`<textarea>`; ein Zeichenfeld außerhalb von Rechnungen nur für verlangte Handskizzen (`<textarea
  class="stiftfeld">`). Abweichung je Seite: `<meta name="zeichenfeld" content="rechenaufgaben|alle|aus">` (Standard
  `rechenaufgaben`). Die Vorlage legt die Datenfelder (`<data-k>-z`) selbst an; nie von Hand schreiben, kein `.lines`
  zusätzlich zum Rechenblatt.
- **Punkte:** Nennt das Original Punkte je Aufgabe, als `data-gewicht` übernehmen (nur wenn sie sich innerhalb eines Niveaus unterscheiden). Im Bericht an die Lehrkraft die Punkte je Aufgabe auflisten, wie die Seite sie anzeigt.
- **Aufgabentitel** beginnen mit der Nummer bis zum Gedankenstrich (`Aufgabe 1.1 - Titel`, `Lerntheke 3 - Titel`): Daraus entsteht die Kennung der Aufgabe in den Moodle-Berichten (`Aufgabe-1.1_Einsteiger_10P`).
- Die Antwortfelder immer **leer** lassen.
- Eingabefelder nur **innerhalb** von `.task` (sonst werden sie weder gezählt noch gespeichert).
- **Speicherschlüssel:** Jedes Eingabefeld bekommt `data-k="<Aufgabe>-<Nr.>"`, fortlaufend je Aufgabe (z. B. `a3-1`, `a3-2`; jede Radio-/Checkbox-Option einen eigenen). Unter diesem Schlüssel speichert das SCORM-Paket die Eingabe, so bleibt der Fortschritt der Lernenden auch nach einer Änderung der Seite erhalten. Beim Ändern einer bestehenden Seite vergebene Schlüssel nie ändern oder wiederverwenden, neue Felder bekommen neue Schlüssel. Felder ohne `data-k` bekommen ihren Schlüssel zur Laufzeit aus Aufgabe und Reihenfolge.
- Aufgabennummern und Reihenfolge des Originals beibehalten. Mischt das Original die Niveaus, darf ein Niveau-Block mehrmals vorkommen (z. B. Einsteigerniveau, Prüfungsniveau, wieder Einsteigerniveau), statt Aufgaben umzustellen. Texte nicht umformulieren, außer offensichtliche Tippfehler (dann melden). Kürzen nur, wenn die Lehrkraft es will. Teilaufgaben (a, b, c) bekommen je ein eigenes Eingabefeld, der Text bleibt wörtlich ("eine Aufgabe pro Schritt" aus `seite.md` gilt für neues Unterrichtsmaterial).
- **Abbildungen:** Grafiken und Zeichnungen aus altem Material kommen neu gezeichnet oder geputzt in die Seite (Schritt 4d in `module-grafiken.md`). Eigene neue Skizzen ohne alte Vorlage dürfen Inline-SVG sein (mit `currentColor`, dann passen sie sich dem Dunkelmodus an). Fehlt die Vorlage einer Abbildung: Platzhalter `<div class="box">Abbildung fehlt: ...</div>` mit Beschreibung und die fehlenden Bilder am Ende der Lehrkraft auflisten. Bilder einbetten nach `seite.md`; liegen große Medien als Datei daneben, das im Bericht sagen.
- **Formeln:** als lesbarer Text mit Unicode (`m²`, `·`, `F₁`), keine Bibliotheken (kein MathJax/KaTeX). **Brüche** in Formeln, Rechenwegen, Aufgaben, Infokarten, Merksätzen und Lösungsvorschlägen stehen mit waagrechtem Bruchstrich statt `/` oder `:`, mit dem Baustein `.fr` aus der Vorlage (kein eigenes CSS): `v = <span class="fr"><span>s</span><span>t</span></span>`, `<span class="fr"><span>F<sub>R</sub></span><span>µ · g</span></span>`. Das gilt für E-Learnings, analoge Arbeitsblätter und Testvorbereitungen. Beim Umbau ist das Darstellung, keine Änderung am Wortlaut (die Regel "Texte nicht umformulieren" bleibt unberührt).
  - **`/` bleibt** bei zusammengesetzten Einheiten (`m/s²`, `N/mm²`, `km/h`, `U/min`), Norm-, Passungs-, Gewinde- und Senkangaben (`⌀40 H7/g6`, `M10×15/20`), Paarungen (`Stahl / Stahl`, `Soll / Ist`), Kennungen, Pfaden und Schuljahren (`2026/27`).
  - **`:` bleibt** bei Verhältnissen und Maßstäben als Zahlenverhältnis (`i = 3 : 1`, Maßstab `1 : 50`, Mischung `1 : 20`; die Berechnungsformel selbst, z. B. `i` aus `n₁` und `n₂`, steht als `.fr`), bei Uhrzeiten (`10:30`) und nach Beschriftungen (`Gegeben:`).
  - **Technisch kein `.fr`, `/` ist erlaubt:** in `<option>` von Auswahllisten (Browser verwerfen dort HTML; für eine Formel-Auswahl lieber `<label class="opt">` mit Radio-Buttons nehmen), in Text-Attributen (`data-ok`, `data-keys`, `data-hint`, `data-tipp2`, `data-tipp3`, `title`, `aria-label`), in Aufgabentiteln (`span.tt`) und Überschriften (`h2`, `summary`; der Kern liest dort nur den Text für Kennung und Ergebnisliste), in Übungs-Apps (Skill uebungs-app, Texte per `textContent`) und in Testfragen als Moodle-XML (Skill moodle-fragenersteller, Fragetext ohne HTML).
  - In Inline-SVGs einer Seite die Klasse `fr` nicht für etwas anderes vergeben.
- Bei Arbeitsweise B: Interaktive Module des Originals (3D-Ansicht, Animationen, Simulationen, Spiele) bleiben **erhalten**, siehe Schritt 4a. Nur Teile, die zur alten Seitenhülle gehören (eigene Navigation, Namensabfrage, Passwortfenster, Abgabe-/PDF-Bereich, Hell/Dunkel-Schalter), entfallen, weil die Vorlage sie ersetzt. Nenne diese Teile im Bericht. Felder für Mitschülerinnen und Mitschüler (z. B. "Meine Gruppenmitglieder") bleiben erhalten: Die Schülerinnen und Schüler tragen die Namen selbst ein, gespeichert wird in der Lernplattform (mit der Lehrkraft so abgesprochen). Nur das eigene Namensfeld entfällt.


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
| `data-pfad` | Aufgabe, Block | `gruppe:zweig`, mindestens zwei Zweige je Gruppe, die Lernenden wählen einen Zweig; Name des Zweigs mit `data-pfad-titel="Fall A"` (sonst "Pfad A") |
| `data-material` | Aufgabe, Karte | Hilfsmittel mit Komma, passend zum Schriftfeld |
| `data-thema` | Aufgabe, Karte | Stichwörter für die Suche |
| `data-stand` | Karte | `JJJJ-MM`, Pflicht bei Gesetzen, Normen, Tarifen und Kennzahlen. Nur den Monat eintragen, in dem der Inhalt wirklich geprüft oder erstellt wurde |
| `data-ort` | Phase, Aufgabe | `klassenzimmer`, `pc`, `werkstatt`, `hausaufgabe` |
| `data-reiter` | `section.ch` | kurzer Reitertitel, höchstens 34 Zeichen |

- **Schritt-Reiter (`Standardvorlage.html`):** entstehen ab zwei `section.ch` direkt in `<main>`, der letzte Reiter „Übersicht & Abgabe“ kommt von selbst. Für Lernende heißen Reiter und Lernschritte (`section.step`) gleich: **Schritt**, nie „Abschnitt“ oder „Kapitel“, auch in Text, Tipps und Lösung („in Schritt 2“, „Schrittübersicht“). „Kapitel“ heißt nur das ganze E-Learning, ein anderes E-Learning der Reihe („Denke an Kapitel 13“) oder ein Buch- oder Skriptkapitel. Unter jedem Schritt setzt der Kern nur die Knöpfe **„Zurück“ und „Weiter“**, nie mit dem Titel oder der Nummer des Nachbarschritts; Seiten bauen keine eigenen Weiter-Knöpfe; ein Hinweis im Text nennt nur „Weiter“. `section.level` steht im Schritt, `section.answers` außerhalb. Eigene Module rechnen ihre Größe erst, wenn sie sichtbar sind: Beim Wechsel des Reiters kommt ein `resize` auf `window`, Zoom und Canvas dort neu berechnen.
- **Sprunglinks:** vorhandene Wörter im Aufgabentext verlinken, `<a class="sprung-link" href="#mat-plan" data-ziel="sel:#mat-plan">Wartungsplan</a>`. Ziele: `sel:#id`, `schritt:3`, `kapitel:2`, `task:4.2`. Der Knopf „Zurück“ erscheint von selbst. Nie in Text setzen, den ein Script der Seite ersetzt.
- **Prüfen-Knopf (`.btn-pruefen`) und „Schritt zurücksetzen“ (`.btn-zurueck`):** setzt die Vorlage an jede Aufgabe mit hinterlegter Lösung (`data-ok`, auch Freitext mit `data-keys`), außer bei `data-wertung="meinung"` und `"bearbeitet"`. Prüfen rechnet genau wie die Punkte: „✓ richtig“ erst bei allen Schlüsselbegriffen, sonst „◐ teilweise“; Tippfehler zählen als richtig („Schreibweise prüfen“), Gegenbegriffe der Seite nicht. Einheiten mit `data-einheit` zählen nur exakt („Einheit: N/mm²“ am Feld). Prüfversuche je Aufgabe (und Teilabschnitt, Knopf „Teil prüfen“) nach der Regel in `dialog-niveaus.md` („Prüfversuche“): **3** bei Freitext oder Textfeld mit `data-ok`, sonst **1**, vom Kern ohne Angabe. Zurücksetzen gibt es nur je Schritt: Ein Knopf am Ende jedes Schritts (`section.ch`, bei Lernschritten `section.step`, mit weniger als zwei davon einer am Ende der Seite: „Alles zurücksetzen“) leert alle Aufgaben mit Prüfknopf darin, auch richtige, und gibt alle Prüfversuche darin zurück. So wird blindes Durchprobieren teuer. Aufgaben mit `meinung`, `bearbeitet` oder `data-no-pruef` bleiben stehen. Hat der Schritt zusammen nur eine Prüfeinheit (eine Auswahl, ein Feld), fehlt der Knopf. Interaktive Aufgaben bekommen dabei weiter `kern-zuruecksetzen` an der Aufgabe. Andere Zahl an der Aufgabe: `data-pruefen="1"` oder `"frei"`. Bei mehreren Versuchen gestufte Tipps (unten). Soll es keine sofortige Rückmeldung geben (Test, Prüfungsblock), bekommt die Aufgabe `data-no-pruef`.
- **Eigene Attribute** von Modulen heißen nie wie diese (`data-rolle`, `data-ort` und so weiter), sonst meldet `seite-pruefen.py` einen Fehler.
- Beim Nachrüsten bleiben Wortlaut, `data-k`, `data-ok`, `data-gewicht` und die Zahl der Aufgaben und Felder gleich (sonst Hauptversion). Unter diesen Schlüsseln liegen gespeicherte Eingaben: Felder ohne `data-k` heißen nach Aufgabe und Position (`a3-2`), eine neue Aufgabe ohne `id` davor verschiebt sie. `seite-pruefen.py` vergleicht die Felder mit `origin/main` (`felder.py`) und meldet fehlende Felder, geänderte Art und kürzere Auswahl als Fehler; gewollt entfernte Felder (Hauptversion) stehen in `<meta name="felder-entfernt" content="…">`.

## Schritt 4g – Lernziel, Lehrplan und Muster (beide Vorlagen)
- Jedes `p.goal` trägt `data-lz="lz1"` (lz1, lz2, … je Seite, keins doppelt) und `data-lehrplan="<lehrplan>:<Kürzel>"`,
  mehrere mit Leerzeichen. Kürzel nur aus `.agents/gemeinsam/data/lehrplan/<lehrplan>.txt` (aus `einheit-planen`
  übernehmen oder dort nachschlagen); es zählt, was das Lernziel inhaltlich verlangt. Ohne passenden Lehrplan (z. B.
  Leitbild) nur `data-lz`.
- Jede Aufgabe trägt `data-lz="lz1 lz2"`: das Lernziel ihres Schritts, weitere nur, wenn sie es wirklich prüft.
  Organisatorisches (Gruppe finden, Abgabetermin) bleibt ohne.
- `data-muster="<Kürzel>"` nur aus `.agents/gemeinsam/data/muster.txt`, die Spalte „Abgrenzung“ entscheidet; passt
  keines (reine Wissensfrage), weglassen. Nie ein Kürzel erfinden.
- Beispiel: `<p class="goal" data-lz="lz1" data-lehrplan="metall-grundbildung:LF1.7">Du liest den Messschieber ab.</p>` und
  `<div class="task" data-rolle="aufgabe" … data-lz="lz1" data-muster="pruefentscheid">`.
- Hat die Seite `quellen/bausteine.txt` (Bestand), vor der ersten Änderung `python .agents/gemeinsam/scripts/bausteine.py
  --einbetten <Seite>`: zieht die Einträge ins HTML und löscht die Datei. Nie beides. `seite-pruefen.py` prüft Kürzel,
  Muster und Verweise (Fehler) und zeigt Aufgaben ohne Lernziel und Lernziele ohne Aufgabe (Hinweis).

## Weitere Bausteine (nur bei Bedarf lesen)
- **`bausteine-interaktiv.md`:** `<meta>`-Schalter der Seite (Schritt 4f), gestufte Tipps (`data-tipp2/3`), Reihenfolge-Aufgaben
  (Arbeitsschritte, Abläufe, Rangfolgen: immer zum Schieben), interaktive Elemente (`data-pruef-soll`), Einstiegs-Check.
  Lesen, sobald die Seite eines davon braucht; Reihenfolge-Aufgaben kommen oft vor.
- **`lernschritte.md`:** Schritt 4c, nur bei `<meta name="kopf" content="band">`.
- **`bestand.md`:** Muster, Lernziele und Lehrplanbezug bestehender Seiten in `quellen/bausteine.txt` (Bestandsaufnahme).
- **Reihe im Kopf:** Gehört das E-Learning zu einer Reihe, steht im Untertitel „Kapitel X von Y“, Y = alle Kapitel der Reihe über alle Einheiten (Kegelrollenbahn „Kapitel 7 von 24“, nicht je Block neu); nie „Teil“ oder „Schritt“ (Schritt ist der Reiter).
- **Kopf und Sonderfälle der Vorlage:** zusätzliche Zelle im Schriftfeld `<div class="wide"><small>Bezeichnung</small>Wert</div>`
  nach der Name-Zelle, Kurzkopf `<div class="tb kurz">`. Live-Rückmeldungen eigener Module bekommen `class="no-pdf"`.
  Das Ergebnis einer interaktiven Aufgabe darf in einem `readonly`-`<input type="text">` in der Aufgabe stehen (zählt als bearbeitet).
