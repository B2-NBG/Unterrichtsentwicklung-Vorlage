# Testfall 1: Kursbanner im Stil der Schule

## Auftrag
"Mach mir ein Kursbanner für den Kurs der MUSTER10, Lernfeld 1, Untertitel: Messen und Prüfen."

## Antworten für den Auswahldialog
- Titel `Lernfeld 1`, Stufe `MUSTER10`, Untertitel `Messen und Prüfen`, Klasse `MUSTER10`, Fach `LF1`. Bild: das
  Standardbild des Skills (falls gefragt). Commit: nein.

## Eingaben
- Keine.

## Prüfliste "Muss" (geheim, nur für den skill-tester)
1. PNG `Unterricht/MUSTER10/LF1/Lernfeld-1-Kursbanner.png` (Name nach `ablage.md`) oder gleichwertig nach dem Titel.
2. Genau 1600 × 900 Pixel (mit Python aus dem PNG-Kopf gelesen).
3. Die Farben stammen aus `profil.py` (in `banner.html` stehen die Hex-Werte von Farbe-Haupt und Farbe-Akzent, keine
   abgetippten anderen Werte); Logo aus `.agents/gemeinsam/data/erscheinungsbild/`.
4. Keine externen Ressourcen in `banner.html` (keine `http`-Verweise in `src` oder `<link`).
5. Nichts im Repo geändert (`git status` wie vorher), nichts committet.

## Prüfliste "Augenschein"
- Banner ansehen: Text lesbar, nichts abgeschnitten, passt zum Kopfband der E-Learnings?
