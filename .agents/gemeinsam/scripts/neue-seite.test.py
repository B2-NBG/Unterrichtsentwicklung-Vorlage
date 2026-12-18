"""
neue-seite.test.py - prüft neue-seite.py: Gerüst ohne TEMPLATE-Kommentar, Hash, <meta>-Schalter vor <title>,
falscher Ordner und vorhandene Seite brechen ab. Ändert nichts im Projekt.
Aufruf im Projektordner (am Mac python3 statt python):  python .agents/gemeinsam/scripts/neue-seite.test.py
"""
import importlib.util
import os
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
FEHLER = []


def pruefe(ok, text):
    print(('  ok      ' if ok else '  FEHLER  ') + text)
    if not ok:
        FEHLER.append(text)


def modul():
    sys.dont_write_bytecode = True
    spec = importlib.util.spec_from_file_location('neue_seite_test', os.path.join(HERE, 'neue-seite.py'))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def bricht_ab(f):
    try:
        f()
    except SystemExit as e:
        return bool(e.code) and e.code != 0
    return False


def main():
    m = modul()
    v = m.lesen(m.VORLAGE)
    s = m.geruest(v, 'abc123', 'band', True, True)
    pruefe('TEMPLATE für jedes Dokument' not in s, 'TEMPLATE-Kommentar entfernt')
    pruefe(s.startswith('<!doctype html>'), 'beginnt mit <!doctype html>')
    pruefe('<meta name="loesung-hash" content="abc123">' in s, 'Hash eingesetzt')
    kopf = s[:s.index('\n<title>')]
    for meta in ('<meta name="kopf" content="band">', '<meta name="schrift" content="zeichnen">',
                 '<meta name="bewertung" content="aus">'):
        pruefe(meta in kopf, 'Schalter vor <title>: ' + meta)
    pruefe('<meta name="kopf"' not in m.geruest(v)[:m.geruest(v).index('\n<title>')], 'ohne Schalter kein <meta> eingefügt')
    pruefe(bricht_ab(lambda: m.main(['Unterricht/nur/zwei'])), 'falsche Ordnertiefe bricht ab')
    with tempfile.TemporaryDirectory() as t:
        alt = m.ROOT
        m.ROOT = t
        ordner = os.path.join(t, 'Unterricht', 'K', 'F', 'BW1', 'Thema')
        os.makedirs(ordner)
        open(os.path.join(ordner, 'index.html'), 'w').close()
        pruefe(bricht_ab(lambda: m.main([ordner])), 'vorhandene index.html wird nicht überschrieben')
        pruefe(os.path.getsize(os.path.join(ordner, 'index.html')) == 0, 'vorhandene index.html unverändert')
        m.ROOT = alt
    print('neue-seite.test.py: %s' % ('alles ok' if not FEHLER else '%d FEHLER' % len(FEHLER)))
    sys.exit(1 if FEHLER else 0)


if __name__ == '__main__':
    main()
