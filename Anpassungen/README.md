# Abteilungs-Baukasten der Teams (`Anpassungen/`)

Hier legt jede Abteilung und jeder Fachbereich eigene Vorlagen, Regeln und Skill-Erweiterungen ab:
`Anpassungen/<Teamname>/` (Teamname wie auf GitHub, z. B. `Anpassungen/kfz/` oder `Anpassungen/pug/`). Ändern dürfen den Ordner nur
das jeweilige Team und die Werkzeug-Verantwortlichen. Diese Datei und alles direkt in `Anpassungen/` ist Werkzeug. Regeln:
`.agents/gemeinsam/regeln/seite.md`, `faecher.md` und `schutz.md`.
Arbeitet eine Lehrkraft allein (`Schutz | aus` im Schulprofil), gibt es keine Teams: Eigene Dateien liegen dann in
`Anpassungen/Eigene/`, sonst gilt alles hier genauso.

## Aufbau je Team

```text
Anpassungen/<Teamname>/
  vorlagen/<Name>.html           Layout- oder freie Vorlage (mit vorlagen/kern/)
  regeln/<thema>.md              skill-übergreifende Vorgaben des Teams
  skills/<name>/SKILL.md         Erweiterung eines Werkzeug-Skills oder benannte Spezialvariante
  skills/<name>/<zusatz>.md      optionale Checklisten, Bewertungsraster, Bausteinkataloge
  skills/<name>/templates/...    optionale statische Vorlagen (.html, .css, .json, .svg)
  quellen/<Name>/...             Bauskripte und Bausteine, die mehrere Themen des Fachs brauchen (ablage.md)
  formulare/<Name>.html          fertige Formulare des Teams (z. B. Notenspiegel, Choice Board), kein Lernpaket
  praesentationen/<Name>.html    Präsentationen des Teams fürs Kollegium (Fortbildungen, Treffen), kein Lernpaket
```

- **Was erlaubt ist:** höchstens **1 MB** je Datei, keine Symlinks, keine Office-/Archiv-Originale und **keine
  ausführbaren Skripte** (`.py`, `.sh`, `.ps1`, `.bat`, `.exe`). Bewährt sich ein Skript-Wunsch, übernehmen ihn die
  Werkzeug-Verantwortlichen geprüft nach `.agents/`. Ausnahme: Bauskripte (`.py`, `.js`) in `quellen/`, aus denen
  Seiten des Teams gebaut werden; die KI führt sie nur beim Bauen dieser Seiten aus.
- **2-Schichten-Regel (Haus-Invarianten gehen immer vor):** Ablageschema, Vorlagen-Kern, Offline-Pflicht, Gewichtung aus dem Schulprofil,
  70 %-Bestehensgrenze, einheitlicher `loesung-hash`, Datenschutz, „Schülerinnen und Schüler“ und die Pflichtprüfungen
  (`seite-pruefen.py`, `pruefen.py`) lassen sich über `Anpassungen/` nie abschalten. Frei anpassbar sind die weichen
  Grundeinstellungen: Standard-Vorlage, Anrede im Material (Du/Sie), Niveau-Voreinstellung, Methodik, Operatoren,
  erlaubte/verbotene Fragetypen, Hilfsmittel, Fachquellen und Bewertungsraster. Dazu die `<meta>`-Schalter einer Seite
  (Tabelle: `.agents/skills/baue-e-learning/bausteine-interaktiv.md`, Schritt 4f), die Skills und Vorlagen der Teams beim Bau setzen.

## 1. Vorlagen (`Anpassungen/<Teamname>/vorlagen/`)

### Layout-Vorlage (Normalfall): eigenes Aussehen, gemeinsamer Kern
Bewertung, Abgabe, Punkte für die Lernplattform, PDF-Export, Leerdruck, Hell/Dunkel und Lösungssperre kommen aus
`Standardvorlage.html` und bleiben überall gleich. Das Team gestaltet Kopf, Seitenaufbau und Aussehen.

1. `.agents/gemeinsam/templates/Standardvorlage.html` nach
   `Anpassungen/<Teamname>/vorlagen/<Name>.html` kopieren.
2. Den TEMPLATE-Kommentar am Anfang behalten und anpassen: Er beschreibt die Bausteine der Vorlage.
3. Die vier markierten Bereiche `<!-- Standardvorlage.html:head|tools|modals|scripts -->` nie ändern.
4. Eigener Stil kommt in **einen** Block direkt nach `<!-- /Standardvorlage.html:head -->`, eigenes Script in
   **einen** Block direkt nach `<!-- /Standardvorlage.html:scripts -->`:
   ```html
   <!-- <Teamname>/<Name>.html:stil -->
   <style> … </style>
   <!-- /<Teamname>/<Name>.html:stil -->
   ```
   (für das Script genauso mit `:script` und `<script>`). Außerhalb dieser Blöcke steht kein `<style>` und kein
   `<script>`. Der eigene Stil überschreibt nur das Aussehen, das eigene Script macht nur Navigation und Anzeige.
5. Kopfband und Schritt-Leiste wie bei den Lernschritten: `<meta name="kopf" content="band">` in den Kopf, kein eigener
   Stil dafür nötig (`Allgemeinbildung.html` gibt es seit 06.12.2026 nicht mehr).
6. Keine externen Ressourcen, die Name-Zelle (`id="nameOut"`) bleibt, `<meta name="loesung-hash" content="">` bleibt leer.
7. Prüfen: `python .agents/gemeinsam/scripts/vorlage-pruefen.py Anpassungen/<Teamname>/vorlagen/<Name>.html`.

Stil und Script der Vorlage liegen zusätzlich als Dateien in `Anpassungen/<Teamname>/vorlagen/kern/`
(`sync-vorlage.py --vorlagen` erzeugt sie, nie von Hand ändern); Seiten laden sie nach
`bauen.py --auslagern <Seite> --schreiben` über relative Adressen.

Ändert sich später der eigene Stil oder das eigene Script: `python .agents/gemeinsam/scripts/sync-vorlage.py --vorlagen`,
dann `sync-vorlage.py` (Probelauf) und `--schreiben`. Alle Seiten aus dieser Vorlage bekommen die neue Fassung, danach die
Lernpakete neu bauen. Ändert sich `Standardvorlage.html`, bringen die Werkzeug-Verantwortlichen mit
`sync-vorlage.py --vorlagen` auch die Vorlagen der Teams auf den neuen Stand.

### Freie Vorlage (Ausnahme): alles selbst gebaut
Ohne den gemeinsamen Kern. Seiten daraus haben **keine Bewertung** (das Lernpaket meldet nur „bearbeitet“), keinen
Leerdruck und keinen PDF-Export aus der Vorlage, und sie werden nur auf die Grundregeln geprüft.

1. Im Kopf stehen `<meta name="vorlage-art" content="frei">`,
   `<meta name="vorlage" content="<Teamname>/<Name>.html">` und `<meta name="loesung-hash" content="">`.
   Beide `vorlage`-Zeilen bleiben in jeder Seite aus der Vorlage stehen.
2. Die Grundregeln gelten weiter: eine Datei, offline (keine externen Ressourcen), Lösungen nur hinter dem
   Passwort-Hash, kein Feld für den Namen der Lernenden.
3. Eine Freigabe braucht es nicht. Prüfen:
   `python .agents/gemeinsam/scripts/vorlage-pruefen.py Anpassungen/<Teamname>/vorlagen/<Name>.html`.

## 2. Regeln (`Anpassungen/<Teamname>/regeln/<thema>.md`)
Hier stehen Vorgaben des Teams, die für alle Material-Skills gelten (z. B. Fachquellen, typische Hilfsmittel,
verbotene Fragetypen, Anrede, Qualitätskriterien). `pruefen.py` gibt ab 121 Zeilen eine Warnung und ab 201 Zeilen
einen Fehler aus – längere Vorgaben auf mehrere thematische Dateien aufteilen.

## 3. Skill-Erweiterungen (`Anpassungen/<Teamname>/skills/<name>/SKILL.md`)
Jeder Team-Skill baut auf einem vorhandenen Werkzeug-Skill auf (`erweitert:` ist Pflicht; nicht erweiterbar sind
`schule-einrichten` und `notizen`):

- **Automatische Erweiterung:** Der Ordner heißt genauso wie der Werkzeug-Skill (z. B.
  `Anpassungen/kfz/skills/baue-e-learning/SKILL.md` mit `erweitert: baue-e-learning`). Die KI liest sie automatisch mit,
  sobald dieser Skill im Bereich des Teams läuft.
- **Benannte Spezialvariante:** Der Ordner trägt einen eigenen Namen (z. B.
  `Anpassungen/kfz/skills/werkstattauftrag/SKILL.md` mit `erweitert: baue-e-learning`). Aufruf im Chat („Nutze unsere
  Variante werkstattauftrag“); intern läuft trotzdem vollständig die Bau- und Prüfkette des Basis-Skills.

Muster für den Kopf von `SKILL.md` (`description` höchstens 300 Zeichen, ohne Doppelpunkt mit Leerzeichen):

```markdown
---
name: baue-e-learning
erweitert: baue-e-learning
description: Kfz-Zusatzregeln für E-Learnings mit Werkstattauftrag, Schaltplanbezug und Diagnose-Checkliste.
---

# Kfz-Erweiterung für E-Learnings
- Einstieg immer über einen konkreten Kunden- oder Werkstattauftrag.
- Standard-Hilfsmittel im Dialog zuerst anbieten: Tabellenbuch Kfz, Schaltplan, Multimeter.
- Am Ende eine kurze Sicherheits- und Prüffrage zur Fehlerdiagnose.
```

## 4. Mehrteilige Quellen zusammensetzen (`quellen/bauplan.json`)
Umfangreiche E-Learnings lassen sich in Teilquellen zerlegen (`<Thema>/quellen/` oder `Anpassungen/<Teamname>/quellen/<Name>/`), ohne dafür ein eigenes Python-Bauskript schreiben zu müssen. Vorhandene Bauskripte bleiben unverändert; neue mehrteilige Seiten nutzen `bauen.py --zusammensetzen`:

```json
{
  "vorlage": "Standardvorlage.html",
  "ziel": "../index.html",
  "titel": "Werkstück 4 – Formelemente und Bemaßung",
  "kopf": {
    "h1": "Formelemente und Bemaßung",
    "untertitel": "Lernfeld 1, Blockwoche 2",
    "beruf": "Metallbauer/in",
    "jahr": "1. Jahr",
    "lernfeld": "LF1 · BW2",
    "hilfsmittel": "Tabellenbuch, Taschenrechner"
  },
  "main": ["kapitel-1.html", "kapitel-2.html"],
  "css": ["zusatz.css"],
  "js": ["simulator.js"]
}
```

- **Unterteile einbinden:** Innerhalb jeder HTML-Teildatei lädt `<!-- einbinden: aufgabe-1.html -->` weitere Bausteine aus demselben Ordner nach.
- **Kurzkopf & Kopfband:** `"kopfband": true` baut das Layout Lernschritte (Kopfband mit Logo, `<meta name="kopf" content="band">`); dann ergänzt `"augenbraue": "Ethik · 10. Klasse"` in `"kopf"` die Zeile über dem Titel. `"kurz": true` lässt die vier Berufszellen weg. Alte Baupläne mit `"vorlage": "Allgemeinbildung.html"` bauen weiter (als Kopfband).
- **Aufruf:** `python .agents/gemeinsam/scripts/bauen.py --zusammensetzen <Ordner-oder-bauplan.json> --schreiben` setzt die Vorlage, den Lösungs-Hash, vorhandene Versionsstände (`VERSIONEN`), den ausgelagerten Kern (`kern/`), Bilder (`bilder/`) und den Steckbrief in einem Schritt zusammen.
