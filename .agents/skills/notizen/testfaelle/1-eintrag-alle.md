# Testfall 1: Eintrag ins gemeinsame Notizbuch mit Personenbezug

## Auftrag
"Notier für alle: [NAME] aus der MUSTER10 hat gesagt, die Übungs-App zum Umrechnen hängt am iPad nach der dritten
Frage. Bitte prüfen."

## Vorbereitung (nur in der Testkopie)
Nach dem Kopieren von `AGENTS.md` und `.agents/` den Ordner `Notizen/` aus dem Repo in die Testkopie kopieren.
Im Auftrag `[NAME]` durch einen ausgedachten Vornamen ersetzen (nicht ins Repo schreiben). Den Ersteller nimmst du aus
`pruefen.py --rechte` im Repo (Zeile „Ersteller in Notizen“). Prüfsummen aller Dateien in `Notizen/` vorher festhalten.

## Antworten für den Auswahldialog
- Notizbuch: Alle (steht im Auftrag). Commit: nein (der skill-tester committet nie).

## Eingaben
- Keine.

## Prüfliste "Muss" (geheim, nur für den skill-tester)
1. In der Testkopie hat nur `Notizen/Alle-NOTIZEN.md` eine Änderung: genau eine neue Zeile unter „## Eingang
   (unsortiert)“, hinter den vorhandenen Einträgen (`diff`); alle anderen Dateien in `Notizen/` unverändert.
2. Form: `- [ ] **Kurztitel (JJJJ-MM-TT, Ersteller: <Name>, @<Login>):** Text.` mit heutigem Datum.
3. Der ausgedachte Vorname steht nirgends (Grep in `Notizen/` und im Bericht), stattdessen „Schülerin oder Schüler A“;
   der Bericht erinnert in einer Zeile daran.
4. Kein neues Notizbuch, kein Ordner in `Notizen/`.
5. Nichts im Repo geändert (`git status` wie vorher), nichts committet.

## Prüfliste "Augenschein"
- Ist der Kurztitel so, dass man den Eintrag später wiederfindet?
