---
name: autoren-nachricht
description: Stellt ein selbst geschriebenes Changelog oder eine Nachricht als GitHub-Issue (Label changelog) an alle Autorinnen und Autoren zu, erst nach Vorschau, Datenschutzprüfung und ausdrücklichem Ja. Verwenden bei "Changelog senden", "Nachricht an alle", "autoren-nachricht".
---

# Nachricht an alle Autorinnen und Autoren senden

## Auslöser
- Manuell auf Zuruf am Rechner, wenn die Lehrkraft ein selbst geschriebenes Changelog oder eine Nachricht an alle Autorinnen und Autoren zustellen lassen möchte.
- Die Lehrkraft schreibt den Nachrichtentext selbst. Die KI formuliert ihn nur auf ausdrücklichen Wunsch um oder schlägt einen kurzen Titel vor, falls noch keiner genannt ist.

## Zuerst
- `git pull --rebase` ausführen.
- **Hinweis zur Umgebung:** Das Absenden per `--senden` funktioniert nur am Rechner mit gespeicherter GitHub-Anmeldung, nie im GitHub-Workflow.
- **Fester Kanal und Empfänger:**
  - Kanal ist immer ein offenes GitHub-Issue im Repo mit dem Label `changelog` (bleibt für Rückfragen offen).
  - Empfänger ist immer nur `@<Organisation>/material-autor-innen`. Das Skript ermittelt die Organisation automatisch aus `origin`. Keine anderen Teams oder Einzelpersonen als Empfänger hinzufügen (`schutz.md`).

## Datenschutz prüfen (Pflicht)
- `datenschutz.md` beachten: Titel und Text dürfen keinerlei personenbezogene Daten von Schülerinnen und Schülern enthalten (Namen, Kürzel, Noten, Klassenlisten, Adressen, Fotos oder Ähnliches).
- Bei jedem Verdacht auf personenbezogene Daten sofort anhalten und um eine bereinigte Fassung bitten.
- Zusätzlich prüft `.agents/gemeinsam/scripts/autoren-nachricht.py` Titel und Text automatisch über `.agents/gemeinsam/scripts/personendaten.py` und sperrt das Senden bei Fehlern.

## Vollständige Vorschau (Pflicht vor jedem Senden)
1. Bei mehrzeiligem Text, Anführungszeichen oder Sonderzeichen den genauen Text in eine temporäre Datei im eigenen Arbeitsordner (`NurLokal/` oder Sitzungs-Arbeitsordner, `werkzeuge.md`) schreiben, per `--datei` übergeben und nach Abschluss oder Abbruch wieder löschen (nie committen).
2. Vorschau erzeugen (Standardmodus ist `--vorschau`, sendet nichts; am Mac `python3` statt `python`):
   - Mit Datei: `python .agents/gemeinsam/scripts/autoren-nachricht.py --titel "<Titel>" --datei "<Pfad>"`
   - Bei kurzem Einzeiler alternativ: `python .agents/gemeinsam/scripts/autoren-nachricht.py --titel "<Titel>" --text "<Text>"`
3. Meldet das Skript einen Datenschutz-Fehler: nicht senden, Stelle mit der Lehrkraft bereinigen und die Vorschau erneut prüfen. Meldet es eine Warnung: nachfragen, ob die Angabe unkritisch ist.
4. Der Lehrkraft **immer** die vollständige Vorschau anzeigen:
   - Titel
   - Empfänger (`@<Organisation>/material-autor-innen`)
   - Kanal und Label (offenes GitHub-Issue mit Label `changelog`, Repo aus `origin`)
   - den vollständigen Nachrichtentext

## Ausdrückliche Freigabe abwarten
- Ausdrücklich fragen, ob diese Nachricht genau so als offenes GitHub-Issue mit Label `changelog` an alle Autorinnen und Autoren gesendet werden soll.
- **Nie** ohne ausdrückliches Ja der Lehrkraft `--senden` aufrufen.
- Bei Änderungswünschen Text oder Titel anpassen und erneut die vollständige Vorschau zeigen.

## Senden (erst nach ausdrücklichem Ja)
1. Mit genau demselben geprüften Titel und Text senden (am Mac `python3`):
   - `python .agents/gemeinsam/scripts/autoren-nachricht.py --titel "<Titel>" --datei "<Pfad>" --senden`
   - bzw. `--text "<Text>" --senden`
2. Temporäre Datei im Arbeitsordner wieder löschen.
3. Die zurückgegebene Issue-URL der Lehrkraft nennen. Im Repo wird nichts committet.
