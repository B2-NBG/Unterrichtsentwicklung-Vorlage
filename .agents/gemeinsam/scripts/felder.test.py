"""
felder.test.py - prüft felder.py: Schlüssel wie fieldKeys() im Script der Vorlage (data-k, doppelte data-k, Aufgaben mit
und ohne id, Felder in Lösungen und Notizen), Vergleich mit einem früheren Stand (fehlende Felder, geänderte Art,
kürzere Auswahl, felder-entfernt, neue Felder) und den Vergleich mit Git.
Aufruf im Projektordner (am Mac python3 statt python):  python .agents/gemeinsam/scripts/felder.test.py
Ändert nichts im Projekt.
"""
import glob
import importlib.util
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
FEHLER = []


def modul():
    sys.dont_write_bytecode = True
    spec = importlib.util.spec_from_file_location('felder_test', os.path.join(HERE, 'felder.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def pruefe(ok, text, info=''):
    print(('  ok      ' if ok else '  FEHLER  ') + text + ('' if ok or not info else '  -> %s' % str(info)[:600]))
    if not ok:
        FEHLER.append(text)


SEITE = '''<!doctype html><html><body><input data-k="ausserhalb"><main>
<div class="task" id="t1"><input data-k="name1"><input><input data-k="name1">
  <details class="sol"><input data-k="loes"></details><textarea class="note-in"></textarea></div>
<div class="task"><select data-k="w"><option></option><option>a</option><option>b</option></select>
  <input type="checkbox"><input type="button" value="Prüfen"><textarea></textarea></div>
<div class="task"><input type="radio" name="r"><span class="sol-only"><input></span></div>
<input>
</main></body></html>'''


def main():
    fe = modul()
    print('Schlüssel wie im Script der Vorlage')
    k = fe.schluessel(SEITE)
    pruefe([x[0] for x in k] == ['name1', 't1-1', 't1-2', 'w', 'a1-1', 'a1-2', 'a2-1', 'x-1'],
           'data-k, doppeltes data-k, Aufgaben mit und ohne id, Feld ohne Aufgabe', k)
    pruefe([x[1] for x in k] == ['text', 'text', 'text', 'auswahl', 'ankreuzen', 'text', 'ankreuzen', 'text'],
           'Art je Feld (Text, Auswahl, Ankreuzen)', k)
    pruefe(k[3][2] == 3, 'Auswahl zählt ihre Einträge', k[3])
    pruefe(not any(x[0] in ('loes', 'ausserhalb') for x in k), 'Felder in Lösungen und außerhalb von <main> zählen nicht', k)

    print('Vergleich mit einem früheren Stand')
    f, h = fe.vergleich(SEITE, SEITE)
    pruefe(not f and not h, 'gleiche Seite: nichts zu melden', (f, h))
    neu = SEITE.replace('<div class="task" id="t1">', '<div class="task" id="t0"><input data-k="neu"></div><div class="task" id="t1">')
    f, h = fe.vergleich(SEITE, neu)
    pruefe(not f and len(h) == 1 and 'neu' in h[0], 'neue Aufgabe mit eigener id davor: nur ein Hinweis auf das neue Feld', (f, h))
    neu = SEITE.replace('<div class="task"><select', '<div class="task"></div><div class="task"><select')
    f, _ = fe.vergleich(SEITE, neu)
    pruefe(f and 'a1-1' in f[0], 'neue Aufgabe ohne id davor verschiebt a1 -> fehlende Schlüssel', f)
    f, _ = fe.vergleich(SEITE, SEITE.replace('<input data-k="name1"><input>', '<input data-k="name1">', 1))
    pruefe(len(f) == 1 and 't1-2' in f[0], 'entferntes Feld ohne data-k: Fehler mit Schlüssel', f)
    f, _ = fe.vergleich(SEITE, SEITE.replace('<input type="checkbox">', '<input>'))
    pruefe(any('a1-1' in x and 'Art' in x for x in f), 'Ankreuzen -> Text: Fehler', f)
    f, _ = fe.vergleich(SEITE, SEITE.replace('<option>b</option>', ''))
    pruefe(any('Feld w' in x and '2 statt 3' in x for x in f), 'Auswahl mit weniger Einträgen: Fehler', f)
    f, _ = fe.vergleich(SEITE, SEITE.replace('<option>b</option>', '<option>b</option><option>c</option>'))
    pruefe(not f, 'Auswahl mit mehr Einträgen: erlaubt', f)
    weg = SEITE.replace('<input type="radio" name="r">', '').replace('<html>', '<html><meta name="felder-entfernt" content="a2-1">')
    f, h = fe.vergleich(SEITE, weg)
    pruefe(not f and any('a2-1' in x for x in h), 'gewollt entfernt (felder-entfernt): nur Hinweis', (f, h))

    print('Mit Git')
    pruefe(fe.pruefen('/nirgends/index.html', SEITE) == ([], []), 'Seite außerhalb des Projekts: nichts zu vergleichen')
    seiten = sorted(glob.glob(os.path.join(ROOT, 'Unterricht', '*', '*', '*', '*', 'index.html')))
    if seiten and fe.frueher(seiten[0], 'HEAD') is not None:
        with open(seiten[0], encoding='utf-8-sig') as f_:
            text = f_.read()
        f, _ = fe.pruefen(seiten[0], text.replace('data-k="', 'data-k="umbenannt-', 1) if 'data-k="' in text else text, 'HEAD')
        pruefe(not ('data-k="' in text) or f, 'umbenanntes data-k in einer echten Seite: Fehler gegen HEAD', f)
    else:
        print('  (übersprungen: keine Seite in Git)')

    print('%s: %d Fehler' % ('BESTANDEN' if not FEHLER else 'NICHT BESTANDEN', len(FEHLER)))
    return 1 if FEHLER else 0


if __name__ == '__main__':
    sys.exit(main())
