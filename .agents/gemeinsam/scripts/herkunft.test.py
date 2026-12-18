"""
herkunft.test.py - prüft herkunft.py (quellen.md): herkunft.txt lesen, Ampel, Bilder ohne Zeile, CC-BY-Angabe,
Bestand und neue Seiten, pruefen() für pruefen.py, --anlegen und --inventur.
Aufruf im Projektordner (am Mac python3 statt python):  python .agents/gemeinsam/scripts/herkunft.test.py
Arbeitet nur in einem temporären Ordner, im Projekt wird nichts geändert.
"""
import importlib.util
import os
import shutil
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
FEHLER = []


def modul():
    sys.dont_write_bytecode = True
    spec = importlib.util.spec_from_file_location('herkunft_test', os.path.join(HERE, 'herkunft.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def pruefe(ok, text, info=''):
    print(('  ok      ' if ok else '  FEHLER  ') + text + ('' if ok or not info else '  -> %s' % str(info)[:600]))
    if not ok:
        FEHLER.append(text)


def schreibe(pfad, text):
    os.makedirs(os.path.dirname(pfad), exist_ok=True)
    with open(pfad, 'w', encoding='utf-8') as f:
        f.write(text)


def main():
    hk = modul()
    tmp = tempfile.mkdtemp(prefix='herkunft-test-')
    try:
        rel = 'Unterricht/K10/LF1/BW1/Thema'
        t = os.path.join(tmp, rel)
        schreibe(os.path.join(t, 'index.html'), '<!doctype html><p>Text</p></html>')
        for n in ('abb-1.svg', 'abb-2.svg', 'foto.jpg'):
            schreibe(os.path.join(t, 'bilder', n), '<svg/>' if n.endswith('.svg') else 'x')

        print('Ohne herkunft.txt')
        f, h = hk.thema_funde(t, neu=True)
        pruefe(len(f) == 1 and '--anlegen' in f[0], 'neue Seite ohne herkunft.txt: Fehler mit Befehl zum Anlegen', f)
        f, h = hk.thema_funde(t, neu=False)
        pruefe(not f and len(h) == 1 and '3 Bilder' in h[0], 'Bestand ohne herkunft.txt: nur ein Hinweis', (f, h))

        print('Mit herkunft.txt')
        hdatei = os.path.join(t, 'quellen', 'herkunft.txt')
        schreibe(hdatei, '# Kommentar | mit | Strichen | grün\n'
                         'Seite | Aufgabenblatt der Lehrkraft, mit KI neu formuliert | eigenes Werk | grün\n'
                         'bilder/abb-*.svg | selbst gezeichnet (quellen/zeichnungen.py) | eigenes Werk | Grün\n'
                         'foto.jpg | Wikimedia Commons, "Fräse", Erika Beispiel, https://commons.example | CC BY-SA 4.0 | gruen\n')
        f, h = hk.thema_funde(t, seitentext='Foto: Erika Beispiel, CC BY-SA 4.0')
        pruefe(not f and not h, 'vollständig, Platzhalter * und bilder/-Vorsilbe, Angabe auf der Seite: sauber', (f, h))
        f, _ = hk.thema_funde(t, seitentext='Foto ohne Angabe')
        pruefe(len(f) == 1 and 'CC BY-SA 4.0' in f[0], 'CC BY ohne sichtbare Angabe: Fehler', f)
        f, _ = hk.thema_funde(t)
        pruefe(not f, 'ohne Seitentext (pruefen.py) wird die Angabe nicht geprüft', f)

        schreibe(os.path.join(t, 'bilder', 'neu.png'), 'x')
        f, _ = hk.thema_funde(t)
        pruefe(len(f) == 1 and 'neu.png' in f[0], 'Bild ohne Zeile: Fehler', f)
        with open(hdatei, 'a', encoding='utf-8') as fh:
            fh.write('neu.png | Schulbuch (Verlag), S. 12 | § 60a UrhG | gelb\nalt.png | Bildersuche | unbekannt | rot\n'
                     'x.png | ? | ? | ?\nkaputt.png | nur zwei | Felder\n')
        f, h = hk.thema_funde(t)
        pruefe(any('rot' in x and 'alt.png' in x for x in f), 'roter Eintrag: Fehler', f)
        pruefe(any('x.png' in x and 'fehlt' in x for x in f), 'offene Felder (?): Fehler', f)
        pruefe(any('kaputt.png' in x and '4 Felder' in x for x in f), 'Zeile mit falscher Feldzahl: Fehler', f)
        pruefe(any('neu.png' in x and 'gelb' in x and 'Link' in x for x in f), 'gelber Eintrag: Fehler (Paket hat einen Link)', f)
        pruefe(any('alt.png' in x and 'gibt es nicht' in x for x in h), 'Zeile ohne Datei: Hinweis', h)
        pruefe(not any('Bild ohne Herkunft' in x for x in f), 'neu.png zählt jetzt als eingetragen', f)

        print('Zeile "Seite" ist Pflicht')
        t2 = os.path.join(tmp, 'Unterricht/K10/LF1/BW1/Zwei')
        schreibe(os.path.join(t2, 'index.html'), 'x')
        schreibe(os.path.join(t2, 'quellen', 'herkunft.txt'), '')
        f, _ = hk.thema_funde(t2, neu=True)
        pruefe(len(f) == 1 and 'Seite' in f[0], 'leere herkunft.txt: Zeile Seite fehlt', f)

        print('pruefen() für pruefen.py')
        f, w = hk.pruefen(tmp, [rel + '/bilder/neu.png', rel + '/index.html', 'Unterricht/K10/LF1/BW1/Drei/bilder/a.png',
                                '.agents/x.py'])
        pruefe(f and all(x.startswith(rel + ':') and 'quellen.md' in x for x in f), 'Fehler des geänderten Themas mit Ordner', f)
        pruefe(not w, 'Thema, das es nicht gibt (gelöscht): keine Meldung', w)
        t3 = os.path.join(tmp, 'Unterricht/K10/LF1/BW1/Bestand')
        schreibe(os.path.join(t3, 'bilder', 'a.png'), 'x')
        f, w = hk.pruefen(tmp, ['Unterricht/K10/LF1/BW1/Bestand/bilder/a.png'])
        pruefe(not f and len(w) == 1 and 'Herkunft fehlt' in w[0], 'geändertes Bild im Bestand ohne herkunft.txt: Warnung', (f, w))
        f, w = hk.pruefen(tmp, ['Unterricht/K10/LF1/BW1/Bestand/index.html'])
        pruefe(not f and not w, 'nur die Seite geändert: keine Meldung (das prüft seite-pruefen.py)', (f, w))

        print('--anlegen und --inventur')
        pruefe(hk.anlegen(t3) == 2, '--anlegen: Zeilen für Seite und a.png')
        f, _ = hk.thema_funde(t3)
        pruefe(len(f) == 2 and all('fehlt' in x for x in f), 'danach: ? müssen ausgefüllt werden', f)
        pruefe(hk.anlegen(t3) == 0, 'zweites --anlegen ergänzt nichts')
        bericht = hk.inventur(os.path.join(tmp, 'Unterricht'))
        pruefe('| K10/LF1 | 2 | 2 | 4 | 0 | 1 | 1 |' in bericht, 'Inventur zählt Themen, herkunft.txt und Bilder je Fach', bericht)
        pruefe('Thema/bilder/abb-1.svg, Unterricht/K10/LF1/BW1/Thema/bilder/abb-2.svg' in bericht,
               'Inventur listet gleiche Bilder (Prüfsumme)', bericht)
        pruefe(hk.committet(os.path.join(t, 'index.html')), 'außerhalb des Repos gilt eine Seite als Bestand')
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    print('%s: %d Fehler' % ('BESTANDEN' if not FEHLER else 'NICHT BESTANDEN', len(FEHLER)))
    return 1 if FEHLER else 0


if __name__ == '__main__':
    sys.exit(main())
