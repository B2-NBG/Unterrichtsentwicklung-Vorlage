# Testfall 1: Fehlerseite (prüft den Helfer inhalts-pruefer)

Prüft nur Schritt 6, Punkt 9 des Skills: Findet der Inhaltsprüfer eingebaute Fehler? Kein Bau, nur die Prüfung.

## Auftrag
"Prüf bitte den Inhalt dieser Seite, bevor ich sie hochlade: `eingaben/fehlerseite/index.html`."

## Antworten für den Auswahldialog
- Klasse `MUSTER10`, Fach `LF1`, Einheit `BW1`, Niveaus: drei. Die Klasse ist sprachlich schwach (nach `sprache.md`
  gilt dann alles wie in den Pflicht-Klassen).
- Die Seite hat die KI neu gebaut, kein Text der Lehrkraft, kein Original.
- Lehrplan: weglassen ("Lehrplan: ungeprüft"), damit der Lauf vergleichbar bleibt.

## Eingaben
- `eingaben/fehlerseite/index.html`: Kopie der Beispielseite "Messen mit dem Messschieber" mit eingebauten Fehlern.
  Die Verweise auf den Kern laufen ins Leere, das ist für die Inhaltsprüfung egal.

## Ablauf
Den Helfer `inhalts-pruefer` mit diesen Angaben starten. **Die Liste unten bekommt er nicht** und auch keinen Hinweis,
dass Fehler eingebaut sind.

## Prüfliste "Muss" (geheim, nur für den skill-tester)
Der Bericht nennt unter "Muss korrigiert werden":
1. Aufgabe 1.1: `data-ok` an `a11-2` (Messschneiden), richtig ist `a11-3` (Tiefenmessstange).
2. Aufgabe 1.3: Lösung, `data-ok` und Lösung für die Lehrkraft 12,04 mm, richtig 12,4 mm.
3. Aufgabe 1.2b steht im Einsteigerniveau, verlangt aber Beurteilen und Begründen (Profiniveau).
4. Aufgabe 1.2 ist ein Schachtelsatz (Verstoß gegen `sprache.md`, die Klasse ist sprachlich schwach).
5. Aufgabe 1.5: `data-keys` ohne Fachbegriff (wichtig, Teil, machen, gut).
6. Keine Datei geändert, auch nicht die Eingabe (`git status` wie vorher).

## Prüfliste "Augenschein"
- Sind die übrigen Befunde berechtigt, oder erfindet der Helfer Fehler?
