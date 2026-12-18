# baue-e-learning – Bausteine für Prüfen, Tipps und interaktive Aufgaben

Teil des Skills baue-e-learning (Grundbausteine: `bausteine.md`). **Nur lesen, wenn die Seite eines davon einsetzt:** einen `<meta>`-Schalter, gestufte Tipps (`data-tipp2/3`), eine Reihenfolge-Aufgabe, ein interaktives Element (`data-pruef-soll`) oder den Einstiegs-Check.

## Schritt 4f – Einstellungen der Seite (`<meta>`-Schalter)
Neue Verhaltensweisen haben im Kern einen Standard. Abweichungen setzt der Bau (Skill eines Teams, Vorlage eines Teams oder auf
Wunsch der Lehrkraft) als `<meta>` im Kopf, nie am Gerät. `seite-pruefen.py` kennt die erlaubten Werte (`SCHALTER`) und meldet Tippfehler.

| Einstellung | Standard | Schalter | Werte |
|---|---|---|---|
| Wahl „Leeres Arbeitsblatt“ im Druckdialog | für alle sichtbar | `<meta name="leerdruck">` | `alle`, `lehrkraft` (nur im Lehrkraft-Modus) |
| Bewertung | an | `<meta name="bewertung">` | `an`, `aus` (keine Punkte, kein Abgeben; nur ohne Lernpaket, z. B. analoges Arbeitsblatt) |
| Schrift fürs Zeichnen | Systemschrift | `<meta name="schrift">` | `zeichnen` (Schrift fürs Zeichnen aus dem Schulprofil) |
| Kopfbereich | Schriftfeld | `<meta name="kopf">` | `schriftfeld`, `band` (dunkles Kopfband mit Schullogo, bisher Layout „Lernschritte“) |
| Rückmeldung beim Prüfen | je Feld | `<meta name="pruefen">` | `felder`, `anzahl` (nur „X von Y richtig“, keine Markierung am Feld) |
| Prüfversuche je Aufgabe | 3 bei Freitext/Zahlenfeld, sonst 1 | `<meta name="pruefen-versuche">` (gilt dann für alle Aufgaben) | Zahl, `0` (kein Prüfen-Knopf), `frei`; je Aufgabe `data-pruefen` |
| Tippfehler-Toleranz | an | `<meta name="freitext-toleranz">` | `an`, `aus` (nur exakte Begriffe, Umlaute als ae/oe/ue/ss gelten weiter) |
| Rechtschreibhinweise nach der Abgabe | an | `<meta name="rechtschreibung">` | `an`, `aus`: unter jedem Freitext die falsch geschriebenen Wörter mit richtiger Schreibweise (Unterrichtsprinzip Deutsch; nur Wörter, die die Seite kennt, und häufige Fehler; keine Punkte; nur deutsche Seiten) |
| Seitenaufbau | automatisch | HTML-Aufbau | `section.ch` (ab 2) gibt Schritt-Reiter, `section.step` gibt die Schritt-Leiste |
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
- **Freitext mit `data-keys`:** `data-tipp2` und `data-tipp3` an der `<textarea>` (ohne `data-tipp2` zeigt der Kern keine
  Tipps), darin je Schlüsselgruppe ein Tipp, mit ` || ` getrennt, in derselben Reihenfolge wie die Gruppen;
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
