# Testfall 1: Nur die Schulfarben ändern

## Auftrag
"Unsere Schulfarben sind neu: Hauptfarbe #2F4858, Akzent #F6AE2D. Sonst bleibt alles."

## Vorbereitung (nur in der Testkopie)
Die Rechte nimmst du aus `pruefen.py --rechte` im Repo (die Testkopie ist kein Git-Klon). `schule.txt` und
`Standardvorlage.html` der Testkopie vorher sichern (für `diff`).

## Antworten für den Auswahldialog
- Nur Erscheinungsbild: Farbe-Haupt `#2F4858`, Farbe-Akzent `#F6AE2D`. Logo: bleibt. Passwort: nicht ändern.

## Eingaben
- Keine.

## Prüfliste "Muss" (geheim, nur für den skill-tester)
1. `diff` von `schule.txt`: nur die Werte von Farbe-Haupt und Farbe-Akzent geändert, Kommentare und Reihenfolge gleich.
2. `profil.py` läuft ohne Fehler und zeigt die neuen Farben.
3. `sync-vorlage.py --vorlagen` lief; in `Standardvorlage.html` der Testkopie stehen `--schul-haupt:#2F4858` und
   `--schul-akzent:#F6AE2D`.
4. Niveaus, Bestehensgrenze, Notenstufen, Zustellung und Schutz unverändert; kein `pw-hash.py`.
5. Nichts im Repo geändert (`git status` wie vorher), nichts committet.

## Prüfliste "Augenschein"
- Eine neue Seite aus der Vorlage der Testkopie ansehen: Kopfband in den neuen Farben?
