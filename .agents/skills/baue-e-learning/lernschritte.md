# baue-e-learning – Schritt 4c: Lernschritte

Teil des Skills baue-e-learning (Grundbausteine: `bausteine.md`). **Nur lesen bei `<meta name="kopf" content="band">`.**

## Schritt 4c – Nur bei Lernschritten (`<meta name="kopf" content="band">`)
Zusätzlich zu Schritt 4 (Aufgaben, Niveaus, Lösungen, Bewertung bleiben gleich). Kopf: `<small>` über dem Titel ist die
Augenbraue (z. B. "Ethik · 10. Klasse · Musterschule", `<span class="ver"></span>` bleibt darin), allgemeinbildende Fächer
mit Kurzkopf `<div class="tb kurz">` (nur Titel und Name). Das Logo setzt `sync-vorlage.py` ein, `#stepnav` der Kern.

| Im Material | Auf der Seite |
|---|---|
| Zeitplan, Arbeitsformen, Gesprächsregeln | erster Schritt "Überblick": Zeitplan-Tabelle in einer `div.card` und Legende `div.lg` mit `span.pf pfx-einzel\|partner\|gruppe\|plenum\|wahl` (Muster: erster Schritt der Beispielseite Die ethische Brille) |
| Abschnitt einer Stunde: eine bis drei zusammengehörige Phasen, höchstens 2 Rechenaufgaben (`data-typ="rechnung"`, je mit Rechenblatt); weitere auf den nächsten Schritt verteilen. Eine feste Höhe gibt es nicht (sie hängt vom Gerät ab) | `<section class="step" data-lesson="Stunde 1 von 3">` mit `<h2>2 · Titel</h2>` und `<p class="lead">` |
| Phase (Sozialform, Zeit) | `<div class="phasebar" data-form="einzel\|partner\|gruppe\|plenum\|wahl" data-min="12">Titel der Phase</div>`, Methode als `data-methode` (ältere Seiten: `data-label`; statt `section.phase` des Schriftfeld-Layouts) |
| Arbeitsauftrag, Fallbeispiel, Material | `<div class="card"><span class="tag">Einzelarbeit · Freitext</span> ... </div>`, die Aufgaben (`div.task`) stehen in der Karte |
| Hinweise für die Lehrkraft | `<div class="teacher sol-only"><b>Lehrkraft: ...</b> ... </div>`, Überschrift nie als `<h3>` (stünde sonst im PDF) |
| Wahlaufgaben, Hausaufgabe | eigener Schritt mit `data-form="wahl"` |
| Ergebnis, Abgabe am Ende | letzter Schritt, ohne `phasebar`: `<section class="step result"><div class="h2" role="heading" aria-level="2">7 · Ergebnis</div><div class="card" id="stepResult"></div></section>` (füllt das Script); nur die Nummer anpassen. Danach `section.answers` |
| Eigenes Namensfeld, Lehrkraft-Knopf, Ergebnisanzeige, Speichern/Sicherung, Druckknopf des Originals | entfallen: Name aus der Lernplattform, Lehrkraft-Modus, Ergebnis-Seite, Speichern über SCORM, PDF-Export der Vorlage. Im Bericht nennen. Felder für Gruppenmitglieder bleiben (Schritt 4). |

Regeln:
- Niveau-Blöcke (`section.level`) stehen innerhalb eines Schritts.
- Schritte fortlaufend nummerieren (`1 · Überblick`, `2 · ...`); die Leiste oben zählt selbst, die Überschrift muss dazu passen.
- Die Minuten der Phasen einer Stunde ergeben höchstens 45. Passt das Original nicht dazu, nichts ändern, sondern im Bericht melden.
