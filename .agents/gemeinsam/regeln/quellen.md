# Quellen und Urheberrecht (Ampel)

Gilt für alles, was ins Projekt, in ein Paket oder auf die Lernplattform kommt: Text, Bilder, Aufgaben, Tabellen, Code.
Keine Rechtsberatung. Im Zweifel als gelb behandeln, offene Grundsatzfragen klärt die Schulleitung.

## Die Ampel
**Grün: darf überall hin** (auch in Pakete, die über einen Link zugestellt werden):
- Selbst erstellt: eigener Text, eigene Zeichnung, eigenes Foto ohne erkennbare Personen und ohne Firmenlogos, auch mit
  KI neu erstellt.
- Neu geschrieben oder neu gezeichnet nach einer Vorlage: eigene Werte, eigener Zusammenhang, eigene Gestaltung. Fakten,
  Formeln, Normwerte, Fachbegriffe und Lernziele sind frei, die Gestaltung eines Buchs ist es nicht.
- Gemeinfrei: Gesetze, Verordnungen und amtliche Erlasse (§ 5 UrhG), Werke von Personen, die vor über 70 Jahren
  gestorben sind.
- CC0 und CC BY oder CC BY-SA, mit **sichtbarer Angabe auf der Seite** (Titel, Urheberin oder Urheber, Lizenz mit Link,
  Fundort; Änderungen nennen, z. B. "zugeschnitten"). BY-SA: Bearbeitungen unter derselben Lizenz. -NC ist für den
  Unterricht in Ordnung, -ND nur unverändert.
- Kurze wörtliche Zitate als Beleg für eigene Ausführungen, mit Quelle (§ 51 UrhG).
- Freie Software und Bibliotheken (MIT, Apache, GPL) mit ihrem Lizenzvermerk.

**Gelb: nur für die eigene Klasse** (§ 60a UrhG), mit Quelle (Autorin oder Autor, Titel, Verlag, Jahr, Seite). Nie
öffentlich, nie im Spiegel. Jedes Lernpaket bekommt einen geteilten Link, den jede Person mit dem Link laden kann
(`zustellung.md`): **Gelbes gehört darum nicht in Seiten unter `Unterricht/`** (Prüfung: Fehler), sondern nur auf ein
gedrucktes Arbeitsblatt oder als Datei direkt in den Kurs der Klasse auf der Lernplattform.
- Auszüge aus Fachbüchern, Zeitschriften und Herstellerunterlagen bis 15 % eines Werks; einzelne Abbildungen und kleine
  Werke ganz.
- Schulbücher nur nach dem Gesamtvertrag Schulen (derzeit bis 15 %, höchstens 20 Seiten je Werk, Schuljahr und Klasse;
  aktuellen Stand prüfen).
- Fremde Fotos und Grafiken, deren Lizenz unklar ist, bis sie geklärt oder ersetzt sind.

**Rot: nie**:
- Arbeitsblätter, Aufgaben oder Kapitel aus Verlagsmaterial abschreiben oder eng nachbauen (gleiche Aufgaben, gleiche
  Werte, gleiche Abbildung, gleiche Reihenfolge), auch nicht über die KI.
- Scans und Fotos aus Schulbüchern über der Grenze; Kopierschutz umgehen.
- Bilder aus der Bildersuche, aus sozialen Netzwerken oder von Webseiten ohne Lizenzangabe; Stockfotos ohne eigene Lizenz;
  Bilder mit Wasserzeichen.
- Logos, Marken und Figuren ohne Erlaubnis (sachlich im Text nennen ist erlaubt).
- Fotos, auf denen Personen zu erkennen sind, ohne Einwilligung (`datenschutz.md`).
- Videos und Musik herunterladen oder einbetten, auch kein Player, der erst beim Klick lädt (per Doppelklick sperrt
  YouTube ihn, Fehler 153). Erlaubt: ein Link (`youtube.com/watch?v=…`), gern als Knopf.

## Was die KI tut
- **Vor dem Bau aus fremden Unterlagen** (PDF, Buchseite, Foto, Webseite) einmal fragen, wenn es nicht schon gesagt ist:
  "Woher stammt die Vorlage? eigenes Material / Verlag oder Schulbuch / frei lizenziert (mit Quelle) / aus dem Netz."
  Ohne Antwort gilt: wie Verlagsmaterial behandeln.
- **Verlag, Schulbuch, Netz:** Lernziel und Fachinhalt übernehmen, Aufgaben neu schreiben (andere Werte, anderer Betrieb,
  anderer Zusammenhang), Abbildungen neu zeichnen (SVG, Bauskript in `<Thema>/quellen/`), keine Sätze wörtlich übernehmen,
  Tabellen nicht abbilden, sondern auf die Fundstelle verweisen ("Tabellenbuch, Kapitel Passungen").
- Will die Lehrkraft einen Auszug ausdrücklich unverändert: Er ist gelb und kommt nicht in die Seite. Die Seite verweist
  darauf ("Auszug im Kurs: …"), die Lehrkraft lädt ihn selbst in den Kurs ihrer Klasse.
- Die KI lädt keine Bilder aus dem Netz, um sie einzubauen (Websuche nur für Fakten). Freie Bilder bringt die Lehrkraft mit
  Fundort und Lizenz mit.
- KI-Bildgeneratoren: Ampel genauso. Nichts erzeugen, das ein bekanntes Werk, eine Figur, eine Marke oder eine reale
  Person nachahmt.
- Rot gefunden: anhalten, der Lehrkraft sagen, was und warum, und Ersatz anbieten (neu zeichnen, freies Bild, weglassen).

## Herkunft festhalten: `<Thema>/quellen/herkunft.txt`
Eine Zeile je Inhalt, `Datei | Quelle | Lizenz | Ampel` (kommt nie ins Paket). `Seite` steht für den Text, Dateinamen
beziehen sich auf `bilder/`, `*` fasst mehrere zusammen. Was mit KI entstand, steht so in der Quelle:
```
Seite | Aufgabenblatt der Lehrkraft (eigenes Material), mit KI neu formuliert | eigenes Werk | grün
abb-*.svg | mit KI neu gezeichnet (Bauskript quellen/zeichnungen.py) | eigenes Werk | grün
fraese.jpg | Wikimedia Commons, "Fräsmaschine", Erika Beispiel, https://commons.wikimedia.org/… | CC BY-SA 4.0 | grün
```
- Pflicht für jede neue Seite, vor "fertig". Anlegen: `python .agents/gemeinsam/scripts/herkunft.py --anlegen "<Thema>"`,
  dann die `?` ausfüllen. Prüfen: `herkunft.py "<Thema>"`.
- `seite-pruefen.py` und `pruefen.py` prüfen mit: neue Seite ohne `herkunft.txt`, Bild ohne Zeile, offene Felder, rote
  und gelbe Einträge und CC BY ohne Angabe auf der Seite sind Fehler. Bestand ohne `herkunft.txt` ist ein Hinweis.
- **Bestand:** Wer ein Thema überarbeitet, trägt die Herkunft nach. Einmal im Schuljahr lassen Werkzeug-Verantwortliche
  `herkunft.py --inventur` laufen (Bilder ohne Herkunft, doppelte Bilder, Copyright in Metadaten, Verlagshinweise im
  Text) und vermerken das Ergebnis im Notizbuch; Auffälliges klären die Teams zuerst.

## Meldet sich eine Rechteinhaberin oder ein Rechteinhaber
Zustellung stoppen, Datei entfernen und den Stand bereinigen wie im Notfallplan von `datenschutz.md` (Schritte 3 bis 5),
Schulleitung sofort informieren. Nichts unterschreiben (Unterlassungserklärung) und nichts zahlen ohne die Schulleitung.
