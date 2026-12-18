# Was die Kurssicherung enthält, was nicht, und ihre Grenzen

Teil des Skills baue-kurs (Ablauf in `SKILL.md`). Lesen bei Fragen zum Umfang, zu Kurseinstellungen und Notenskala, oder wenn die Wiederherstellung scheitert.

## Enthält und enthält nicht
**Enthält:**
- Kursname, Kurzname, Startdatum, Kursbeschreibung, Kursbild (Banner aus dem Skill kursbanner)
- Kursabschnitt 0 für Allgemeines, danach je Einheit (z. B. Block) ein Kursabschnitt, jeweils mit gestaltetem Kursabschnittstext (HTML)
- Aktivitäten:
  - **Datei** (Ressource), z. B. PDF oder E-Learning-HTML, auf Wunsch für Schülerinnen und Schüler verborgen und mit Beschreibung
  - **SCORM-Paket** aus dem Skill baue-lernpaket (ein Lernobjekt je Paket). Einstellungen wie im Skill baue-lernpaket verlangt und wie im Ethikkurs: 1 Versuch, kein neuer Versuch erzwungen, nicht gesperrt, Höchstnote, maximal 100, bestanden ab 70, Anzeige in neuem Fenster.
    - **Mit Download-Link (Standard, wie im Ethikkurs):** Moodle holt das Paket bei jedem Start neu vom geteilten Link im Teamordner (Automatisch aktualisieren: jedes Mal). Eine Korrektur, die GitHub nach dem Push in den Teamordner zustellt, kommt so ohne neue Wiederherstellung bei den Schülerinnen und Schülern an. Das ZIP kommt trotzdem in die Sicherung (Startdatei, Lernobjekt, Prüfsumme): Lernpakete liegen nicht in Git, `build-mbz.py` baut jedes im Plan genannte Paket vor dem Kursbau frisch aus seinem Kapitelordner (der Pfad im Plan bleibt `<SYNC>/Pakete/…`).
    - **Ohne Link:** Das ZIP wird mitgeliefert, spätere Korrekturen müssen von Hand in die Lernplattform.
  - **Test** (Moodle-Quiz) aus dem Skill moodle-test: Die fertige `Test-<Thema>.mbz` wird mit Fragen, Einstellungen und Notenstufen in den Kurs übernommen (Kennwort: Platzhalter, siehe `SKILL.md`).
  - **KI-Chat** aus dem Skill moodle-ki-chat: Die fertige `KI-<Typ>-<Thema>.mbz` kommt mit Name, Beschreibung und Einstellungen in den Kurs. Die Persona nicht (sie liegt beim Konto der Lehrkraft): Sie trägt sie nach der Anleitung im Ordner ein.
  - **Aufgabe** (Abgabe mit Bewertungsraster) aus dem Skill moodle-aufgabe: Die fertige `Aufgabe-<Thema>.mbz` kommt mit Einstellungen, Bewertung und Raster in den Kurs, die Bewertung in die Kategorie des Kurses. Abgabetermine setzt die Lehrkraft.
  - **Forum** aus dem Skill moodle-forum: Die fertige `Forum-<Thema>.mbz` kommt verborgen mit Typ, Beschreibung und Einstellungen in den Kurs (keine Bewertung, kein Abonnement, keine Anhänge). Die Frage stellt die Lehrkraft nach der Anleitung als erstes Thema.
- Abschluss bei SCORM: „abgeschlossen“ (= abgegeben) oder „bestanden“
- Voraussetzung: Eine Aktivität öffnet sich erst, wenn eine andere abgeschlossen ist
- die Blöcke KI-Chat und KI-Steuerung und die Kategorie der Beispielsicherung (Werte in `VORLAGE` im Skript)
- Kurseinstellungen der Lehrkraft: Gruppenmodus „Getrennte Gruppen“ (erzwungen), Abschlussbedingungen auf der Kursseite nicht anzeigen
- Notenskala im Kurs: Note 1 ab 92 %, 2 ab 81 %, 3 ab 67 %, 4 ab 50 %, 5 ab 30 %, 6 darunter; Anzeige „Note (Prozent)“, Bereich ohne Nachkommastellen. Die Bewertungen der Lernpakete sind in den Bewertungen verborgen, Tests bleiben sichtbar. Tests aus dem Skill moodle-test haben dieselben Grenzen als Notenstufen.
- Ändert die Lehrkraft solche Einstellungen in der Lernplattform, ihre neue Kurssicherung geben lassen, im Arbeitsordner entpacken, mit der gebauten Sicherung vergleichen und die Werte in `VORLAGE` übernehmen. Die Sicherung danach nicht im Projekt aufbewahren.

**Enthält nicht** (bewusst):
- Benutzerdaten, Abgaben, Noten und Einschreibungen
- Kurspasswörter: die Einschreibung legt die Lehrkraft in der Lernplattform selbst fest
- Seiten, Datumsbedingungen
- Tests, KI-Chats, Aufgaben und Foren, die nicht als `<Ordner>.mbz` in ihrem Aktivitätsordner in `Unterricht/` liegen (ein Test darf mit `"typ": "test"` auch von woanders kommen)
- Die Lernplattform-Erweiterung "Lizenzinfo" aus dem Beispiel

## Grenzen (offen sagen)
- **Erprobt in der Lernplattform** sind Lernpakete über Link und Tests (unten). Dateien, Kursabschnitte und Bewertungselemente folgen der Beispielsicherung und bestehen die eigene Prüfung des Skripts.
- **SCORM:** Lernpakete mit Link folgen den Moodle-Sicherungen (Ethikkurs, Modul 3D-Druck), die Prüfung des Skripts hat beide Sicherungen bestanden (`--pruefen`), und der gebaute Kurs stimmt mit der Sicherung nach der Wiederherstellung in der Lernplattform überein. Mitgelieferte ZIPs ohne Link folgen nur dem Sicherungsformat von Moodle und sind in der Lernplattform nicht erprobt. Notlösung: die ZIPs von Hand als SCORM-Aktivität hochladen (Einstellungen siehe baue-lernpaket).
- **Tests, KI-Chats, Aufgaben und Foren:** Die Aktivität kommt unverändert aus ihrer `.mbz` (angepasst werden nur Kursabschnitt, Sichtbarkeit, Voraussetzung, Name, Beschreibung und bei Test und Aufgabe die Bewertungskategorie). Ein Kurs mit Forum, Test, zwei Aufgaben und KI-Chat ließ sich am 18.12.2026 in der Lernplattform fehlerfrei wiederherstellen; wie Foren mit getrennten Gruppen arbeiten, ist noch nicht erprobt (Skill moodle-forum, Grenzen). Aufgaben, die vor dem 18.12.2026 gebaut wurden, neu bauen (sie hatten feste Kennungen und vertragen sich nicht mit einer zweiten Aufgabe im Kurs). Ihre Einstellungen entsprechen dem Test im Moodle-Kurs "Modul 3D-Druck BVJ/BIK". Die oberste Notengrenze (z. B. 25,3 statt 24 bei 23 Punkten) setzt Moodle beim nächsten Speichern selbst neu, sie wirkt gleich.
- Die Lernplattform kann beim Anzeigen einzelne Inline-Stile entfernen (z. B. runde Ecken). Farben und Schrift bleiben in der Regel erhalten.
- Schlägt die Wiederherstellung fehl: Die Fehlermeldung der Lehrkraft Wort für Wort anfordern und die Ursache beheben. Häufig eine andere Moodle-Version. Dann die Werte in `VORLAGE` (Skript) mit einer frischen Sicherung der Lernplattform vergleichen (Werte der Instanz: Schulprofil, `Moodle-…`).
- `VORLAGE` (Version, Kategorie, Eigentümer-Kennung, Blöcke) stammt aus der Beispielsicherung. Für eine andere Schule dort anpassen.
