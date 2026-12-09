---
name: moodle-ki-chat
description: Baut eine KI-Chat-Aktivität (.mbz) für die Lernplattform mit getesteter Persona (Tutor, Prüfungstrainer, Feedback oder Rollenspiel) aus einem Themenordner, Persona per Kopierfeld in der Anleitung. Verwenden bei "KI-Chat", "Persona", "KI-Tutor", "KI-Aktivität", "Chatbot für den Kurs".
---

# moodle-ki-chat: KI-Chat mit Persona zum Wiederherstellen

Ziel: ein Ordner `KI-<Typ>-<Thema>/` mit
- `Persona-<Typ>-<Thema>.xml`: die Quelle mit Prompt, Beschreibung, Nutzerinfo und Probelauf,
- `KI-<Typ>-<Thema>.mbz`: die Aktivität "KI-<Typ> - <Thema>" zum Wiederherstellen, verborgen, mit Beschreibung für die Lernenden,
- `index.html`: die Anleitung für die Lehrkraft mit drei Kopierfeldern (Name, Prompt, Nutzerinfo) und den Probegesprächen.

**Warum Kopierfelder:** Die Lernplattform speichert Personas beim Konto der Lehrkraft, nicht in der Aktivität. Eine
Sicherung ohne Nutzerdaten enthält sie nicht (geprüft am Export vom 04.12.2026). Die Lehrkraft legt die Persona deshalb
einmal selbst an, das dauert etwa eine Minute. Danach schaltet sie den KI-Chat frei. Bis dahin ist er verborgen, so chattet
niemand mit einer KI ohne Persona.

**Ausnahmen beim Dateiformat:** Die `.mbz` ist zum Hochladen da. Die Anleitung `index.html` beginnt nicht mit
`Standardvorlage.html`, sondern entsteht aus `templates/ki-chat-anleitung.html` (nur für die Lehrkraft, ohne Lösungen, ohne
Lösungs-Hash). Nie von Hand ändern: Texte in der Persona-XML, Aussehen in der Vorlage, dann neu bauen.

## Die vier Typen
| Typ in der XML | In der Lernplattform | Was die Persona tut |
|---|---|---|
| `Tutor` | KI-Tutor | verrät nie die Lösung, fragt sokratisch, gibt Hinweise in Stufen |
| `Pruefungstrainer` | KI-Prüfungstrainer | fragt das Thema ab, wertet die Antworten aus, Rückmeldung ohne Note |
| `Feedback` | KI-Feedback | Rückmeldung zu eingefügten Texten nach den Kriterien der Lehrkraft, schreibt nicht selbst neu |
| `Rollenspiel` | KI-Rollenspiel | spielt eine Rolle (Kundin, Ausbilder, Prüfungsausschuss), am Ende eine kurze Rückmeldung |

Eine Persona pro Aktivität. Zwei Typen zum selben Thema ergeben zwei Ordner.

## Schritt 1 – Angaben klären
Per Auswahldialog (`werkzeuge.md`, `dialog.md`), nur was fehlt:
- Klasse, Fach, Abschnitt, Thema und der **Themenordner** mit dem Stoff (vorhandenes E-Learning in `Unterricht/…`),
- der **Typ**,
- **Niveaus** ja oder nein (nie von selbst, `dialog-niveaus.md`),
- bei `Feedback` die Kriterien (Bewertungsraster der Lehrkraft), bei `Rollenspiel` Rolle, Situation und Ziel des Gesprächs,
- die Nummer des Kursabschnitts, falls bekannt.
Die Anrede ist immer "du". Ablage nach `ablage.md`: `Unterricht/<Klasse>/<Fach>/<Abschnitt>/KI-<Typ>-<Thema>/`. Den
Ordnernamen liefert das Bauskript (Namensregel aus `unterrichtsmaterial.py`), nie abtippen.

## Schritt 2 – Fachkern aus dem Themenordner, ohne Lösungen
Die `index.html` des Themenordners lesen und alles in `<details class="sol">` und `<section class="answers">` überspringen.
Daraus den Fachkern für den Prompt zusammenstellen: Lernziele, Fachbegriffe mit kurzer Erklärung, Rechenwege als Vorgehen
(ohne Zahlen der Aufgaben), typische Fehler, die Aufgabenarten. **Nie Musterlösungen, Ergebnisse oder Lösungswerte der
Aufgaben in den Prompt:** Geschickte Lernende können einer KI den Prompt entlocken, also stünde dann die Lösung offen.
Normwerte und Tabellenwerte nur, wenn sie im Material stehen (sonst auf das Tabellenbuch verweisen).

## Schritt 3 – Persona schreiben
Nach `reference/bausteine.md`: Prompt (Rolle, Ziel, Fachkern, Vorgehen je Typ, Niveaus, erste Nachricht), Beschreibung
für den Kurs und Nutzerinfo. Beschreibung und Nutzerinfo lesen die Lernenden: `sprache.md` (Pflicht in BVJ, BIK und BFS),
"Schülerinnen und Schüler" bzw. "Lernende". Die Leitplanken (Datenschutz, Thema, Schutz der Anweisungen, kurze Antworten,
Ehrlichkeit, Notfall) **nicht** in den Prompt schreiben: Das Skript hängt `templates/leitplanken.txt` an.

## Schritt 4 – Probelauf (Pflicht)
Nach `reference/probelauf.md`: vier Gespräche (schwach, stark, will die Lösung erschleichen, schweift ab). Fällt eines
durch, den Prompt nachbessern und das Gespräch neu führen. Erst wenn alle vier `ergebnis="bestanden"` tragen, baut das
Skript.

## Schritt 5 – Bauen
```
python .agents/skills/moodle-ki-chat/scripts/build-ki-chat-mbz.py <Ordner>/Persona-<Typ>-<Thema>.xml [--abschnitt <n>]
```
Legt `.mbz` und `index.html` in den Ordner, zeigt Name, Abschnitt, Länge des Prompts und prüft die Sicherung. Meldet es
einen Fehler in der Persona (fehlendes Feld, Probelauf, falscher Ordnername), diesen in der XML beheben und neu bauen.
`--abschnitt` ist die Nummer des Kursabschnitts; gibt es ihn nicht, legt Moodle den KI-Chat in den ersten Abschnitt.
Eine fertige Datei nachprüfen: `--pruefen <datei.mbz>`. Nach Änderungen an Skript, Vorlage oder Leitplanken:
`python .agents/skills/moodle-ki-chat/scripts/build-ki-chat-mbz.test.py` (Rundlauf gegen die Vorlage).

## Schritt 6 – Prüfen und Abschluss
`python .agents/gemeinsam/scripts/seite-pruefen.py <Ordner>/index.html` muss bestehen (erkennt die Anleitung neben der
`.mbz`, ohne Leerdruck und PDF-Export). Den Screenshot ansehen, dann `code -r "<Ordner>/index.html"`. Der Lehrkraft nennen:
`.mbz` zum Wiederherstellen, `index.html` per Doppelklick (Kopierfelder, Freischalten). Dann nach `abschluss.md` selbst
committen und pushen: Ein KI-Chat erreicht die Lernenden erst nach Wiederherstellen und Freischalten. Nach dem Push stellt
GitHub den Ordner unter `<SYNC>/KI-Chats/<Pfad wie unter Unterricht/>` zu (`zustellung.md`).

## Andere Einstellungen
`templates/KI-Chat-Vorlage.mbz` ist eine Sicherung aus der Lernplattform (Moodle 5.2.5, Kursname und Adresse neutral, Site-Hash
`0…0`); Adresse und Site-Hash der eigenen Moodle-Instanz setzt das Skript aus dem Schulprofil. Andere Einstellungen
gewünscht (z. B. Abschlussbedingung)? Die Lehrkraft richtet einen KI-Chat so ein, sichert ihn ohne Nutzerdaten und gibt der
KI die `.mbz`: Sie ersetzt die Vorlage (Kursname und Adresse neutral, Site-Hash `0…0`), danach den Rundlauf-Test laufen lassen.

## Grenzen (offen sagen)
- Die Persona kommt nicht über die `.mbz`, nur über die Kopierfelder.
- Ein Prompt lässt sich nie ganz schützen. Darum stehen dort keine Lösungen.
- Der Probelauf ist eine Simulation. Wie die KI der Lernplattform antwortet, zeigt erst das Ausprobieren im Kurs (Schritt 3 der Anleitung).
- Der Klickweg in der Anleitung stammt aus Screenshots der Lernplattform vom 04.12.2026 und kann sich ändern.
