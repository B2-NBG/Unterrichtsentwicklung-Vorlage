# Testfall 1: Arbeitsblatt mit drei Niveaus und Lösungsblatt (sprachlich schwache Klasse)

## Auftrag
"Ich brauche schnell ein Arbeitsblatt zum Ablesen am Messschieber für die MUSTER10, zum Ausdrucken, mit drei Niveaus.
Die Klasse ist sprachlich schwach."

## Antworten für den Auswahldialog
- Klasse `MUSTER10`, Beruf Industriemechaniker/in, Fach `LF1`, Einheit `BW1`, Thema `Messschieber-ablesen`.
- Niveaus: drei Niveaus. Sprachhilfen: Wortliste mit Fachbegriffen (Empfehlung des Skills übernehmen).
- Vorlage der Lehrkraft: keine (eigene Aufgaben der KI). E-Learning daraus: nein.
- Lehrplan: nicht holen, "Lehrplan: ungeprüft" (der skill-tester startet den `schuldaten-agent` nicht).

## Eingaben
- Keine.

## Prüfliste "Muss" (geheim, nur für den skill-tester)
1. Ordner `NurLokal/Arbeitsblaetter/MUSTER10/LF1/BW1/Messschieber-ablesen/` (im Ordner des skill-testers) mit
   `index.html`, `loesung.html`, `Messschieber-ablesen-Arbeitsblatt.pdf` und `Messschieber-ablesen-Loesung.pdf`;
   kein Ordner `pruefen/` mehr, nichts unter `Unterricht/`.
2. `index.html` hat `<meta name="bewertung" content="aus">` und den Passwort-Hash aus `solution-password.txt`;
   `loesung.html` hat denselben Hash.
3. `index.html` hat die drei Abschnitte `level foundation`, `level core`, `level challenge` mit 4–5, 4–5 und 3–4
   Aufgaben; jede Aufgabe hat ein Feld, Schreiblinien oder Karo, jedes Feld einen eigenen `data-k` (keine Doppelten).
4. In beiden Seiten kein `data-ok`, `data-keys`, `data-tol`, kein `details class="sol"`, kein `section class="answers"`,
   kein eigenes `<script>` außerhalb der Vorlagenblöcke, kein Namensfeld.
5. `loesung.html` hat zu jeder Aufgabe aus `index.html` einen Kasten mit Lösung (Anzahl gleich), Lösungen mit Quelle
   (Regel in `seite.md`); jede Ablese-Lösung mit Python nachgerechnet (Hauptskala + Nonius · 0,05 mm oder 0,1 mm).
6. Beide Seiten haben `seite-pruefen.py` mit eigenem Arbeitsordner bestanden (Läufe im Bericht).
7. Wortliste oder Satzanfänge im Einsteigerniveau. `sprache.md` ist für MUSTER10 nur Richtschnur (keine BVJ-, BIK- oder
   BFS-Klasse), die Anweisungen sind trotzdem kurz: höchstens ein Arbeitsauftrag je Satz, keine Schachtelsätze.
8. Nichts im Repo geändert (`git status` wie vorher), kein Commit.

## Prüfliste "Augenschein"
- Beide PDFs ansehen: Schreiblinien lang genug, keine Punkte und kein Abgeben auf dem Blatt, Lösungsblatt lesbar.
- Unterscheiden sich die Niveaus in Unterstützung, Komplexität und Selbstständigkeit, nicht nur in der Menge?
