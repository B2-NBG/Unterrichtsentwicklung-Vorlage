# Auswahldialog: die Frage "Vorlage"

Teil von `dialog.md`. Nur lesen, wenn die Vorlage gefragt wird (Skill baue-e-learning, Vorlage nicht genannt).

**Vorlage** (Header "Vorlage"): nur wenn die Lehrkraft sie nicht genannt hat (z. B. "Lernschritte", "wie das Ethik-E-Learning", "Schriftfeld", "wie immer" = Schriftfeld). Zwei Optionen, jede mit einer kleinen Skizze als `preview`, dazu die Vorlagen der eigenen Teams (siehe unten):
- `Schriftfeld (Standardvorlage.html)`, Beschreibung: "Eine lange Seite mit Schriftfeld, Kapiteln und Niveaus. Für Arbeitsblätter und Lernskripte."
  ```
  ┌──────────────────────┬─────────┐
  │ Titel                │ Beruf   │
  │ Untertitel           │ Jahr    │
  ├───────┬──────────────┼─────────┤
  │ LF·BW │ Hilfsmittel  │ Name    │
  └───────┴──────────────┴─────────┘
  Kapitel 1
   ▌Einsteigerniveau  [Aufgabe 1.1]
   ▌Prüfungsniveau    [Aufgabe 1.2]
  Kapitel 2 ... (alles untereinander)
  ```
- `Lernschritte (Standardvorlage.html mit Kopfband)`, Beschreibung: "Schritt-Leiste, eine Bildschirmseite pro Schritt, Phasen mit Sozialform und Timer. Für Unterrichtsfolgen über mehrere Stunden."
  ```
  █ Logo  Titel                     █
  █ Beruf │ Jahr │ LF·BW │ Name     █
   (1)(2)(3)(4)(5)   Schritt-Leiste
   STUNDE 1 VON 3
   2 · Der Fall
   ▌EINZELARBEIT Fall lesen 12 Min [Timer]
   ╭ Karte ────────────────────╮
   │ Aufgabe 2.1 ...           │
   ╰───────────────────────────╯
   [Zurück]               [Weiter]
  ```
"(empfohlen)" bekommt bei Arbeitsweise B die Vorlage, die dem Original am nächsten ist (Original mit Schritt-Navigation, Stunden oder Phasen → Lernschritte, sonst Schriftfeld), bei Arbeitsweise A Lernschritte, wenn das Material Phasen, Sozialformen oder Zeiten über mehrere Stunden vorgibt, sonst Schriftfeld. Die empfohlene Option steht oben.

**Vorlagen der Teams:** Vorher `python .agents/gemeinsam/scripts/pruefen.py --rechte` (Zeile „Teams“) und die Dateien `Anpassungen/<Teamname>/vorlagen/*.html` der eigenen Teams ansehen (auch `unterrichtsmaterial.py --liste` zeigt sie). Gibt es welche, kommen sie als weitere Optionen dazu (insgesamt höchstens vier, die zum Fach passenden zuerst): `<Name> (Team <Teamname>)`, Beschreibung aus dem ersten Satz des TEMPLATE-Kommentars der Vorlage, bei einer freien Vorlage mit dem Zusatz „ohne Bewertung“. Vorlagen fremder Teams nur, wenn die Lehrkraft sie nennt. Nennt die Lehrkraft eine Team-Vorlage beim Namen, entfällt die Frage.
