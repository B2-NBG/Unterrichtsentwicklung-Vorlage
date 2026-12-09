"""
felder.py - schützt gespeicherte Eingaben der Schülerinnen und Schüler: vergleicht die Felder einer Seite mit einem
früheren Stand (Plan Umbau-E-Learnings F1, bausteine.md: data-k, Aufgaben und Felder bleiben gleich).

Die Seite speichert jede Eingabe unter einem Schlüssel (Script der Vorlage, fieldKeys() in templates/src/
Standardvorlage.scripts-2.js/95-speichern.js): data-k des Feldes; fehlt es oder ist es doppelt, "<Aufgabe>-<Nr>" aus der
id der Aufgabe (sonst a1, a2, … in der Reihenfolge der Aufgaben ohne id) und der Position in der Aufgabe. Dieses Skript
bildet das nach und meldet als Fehler:
  - ein Schlüssel des früheren Stands fehlt (gespeicherte Eingabe ginge verloren),
  - die Art des Feldes hat sich geändert (Auswahl, Ankreuzen, Text),
  - eine Auswahl hat weniger Einträge als vorher (gespeicherte Auswahl passt nicht mehr).
Neue Felder sind erlaubt. Gewollt entfernte Felder (Hauptversion) stehen in der Seite in
<meta name="felder-entfernt" content="<Schlüssel> <Schlüssel> …">, sie sind dann nur ein Hinweis.

Aufruf im Projektordner (am Mac python3 statt python):
  python .agents/gemeinsam/scripts/felder.py <Seite> [--gegen <Commit>]
Standard für --gegen: origin/main (was die Schülerinnen und Schüler haben), ohne origin/main HEAD. Gibt es die Seite im
früheren Stand nicht, ist sie neu und es gibt nichts zu vergleichen. Auch in seite-pruefen.py (Option --gegen).
Nur Python-Standardbibliothek.
"""
import argparse
import os
import re
import subprocess
import sys
from html.parser import HTMLParser

HIER = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HIER)))
LEER = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'}
LOESUNG = ('sol-only', 'sol-note', 'feld-loes')   # mit details.sol: Felder darin speichert die Seite nicht
OHNE_TYP = ('button', 'submit', 'hidden')
RX_ENTFERNT = re.compile(r'<meta\s+name="felder-entfernt"\s+content="([^"]*)"', re.I)


class _Leser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stapel = []      # [(Tag, Aufgabe (Index) oder None, in einer Lösung, in main)]
        self.aufgaben = []    # id je Aufgabe (.task) in der Reihenfolge des Dokuments
        self.felder = []      # [dict(k, art, optionen, aufgabe)]
        self.auswahl = None

    def _oben(self):
        return self.stapel[-1] if self.stapel else (None, None, False, False)

    def handle_starttag(self, tag, attrs):
        a = dict((k, v or '') for k, v in attrs)
        klassen = a.get('class', '').split()
        _, aufgabe, loesung, in_main = self._oben()
        if 'task' in klassen:
            aufgabe = len(self.aufgaben)
            self.aufgaben.append(a.get('id', ''))
        loesung = loesung or (tag == 'details' and 'sol' in klassen) or any(c in klassen for c in LOESUNG)
        in_main = in_main or tag == 'main'
        if tag == 'option' and self.auswahl is not None:
            self.auswahl['optionen'] += 1
        feld = None
        if in_main and not loesung:
            if tag == 'input' and a.get('type', 'text').lower() not in OHNE_TYP:
                feld = 'ankreuzen' if a.get('type', '').lower() in ('checkbox', 'radio') else 'text'
            elif tag == 'textarea' and 'note-in' not in klassen:
                feld = 'text'
            elif tag == 'select':
                feld = 'auswahl'
        if feld:
            self.felder.append({'k': a.get('data-k', ''), 'art': feld, 'optionen': 0, 'aufgabe': aufgabe})
            if tag == 'select':
                self.auswahl = self.felder[-1]
        if tag not in LEER:
            self.stapel.append((tag, aufgabe, loesung, in_main))

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in LEER and self.stapel and self.stapel[-1][0] == tag:
            self.stapel.pop()

    def handle_endtag(self, tag):
        if tag == 'select':
            self.auswahl = None
        for i in range(len(self.stapel) - 1, -1, -1):   # tolerant: bis zum passenden Tag schließen
            if self.stapel[i][0] == tag:
                del self.stapel[i:]
                break


def schluessel(html):
    """[(Schlüssel, Art, Zahl der Einträge einer Auswahl)] wie fieldKeys() im Script der Vorlage."""
    leser = _Leser()
    leser.feed(html)
    leser.close()
    tno, n = {}, 0
    for i, tid in enumerate(leser.aufgaben):
        if not tid:
            n += 1
            tno[i] = 'a%d' % n
    eigene = {f['k'] for f in leser.felder if f['k']}
    benutzt, pos, out = set(), {}, []
    for f in leser.felder:
        k = f['k']
        if not k or k in benutzt:
            i = f['aufgabe']
            tid = 'x' if i is None else (leser.aufgaben[i] or tno[i])
            while True:
                pos[tid] = pos.get(tid, 0) + 1
                k = '%s-%d' % (tid, pos[tid])
                if k not in eigene and k not in benutzt:
                    break
        benutzt.add(k)
        out.append((k, f['art'], f['optionen']))
    return out


def vergleich(alt, neu):
    """([Fehler], [Hinweise]) zwischen dem HTML eines früheren Stands und dem neuen."""
    a = {k: (art, n) for k, art, n in schluessel(alt)}
    b = {k: (art, n) for k, art, n in schluessel(neu)}
    m = RX_ENTFERNT.search(neu)
    entfernt = set(m.group(1).split()) if m else set()
    fehler, hinweise = [], []
    fehlen = [k for k in a if k not in b]
    gewollt = [k for k in fehlen if k in entfernt]
    fehlen = [k for k in fehlen if k not in entfernt]
    if fehlen:
        fehler.append('%d Feld(er) des früheren Stands fehlen, gespeicherte Eingaben gingen verloren: %s. Felder und data-k '
                      'nie umbenennen oder umnummerieren; gewollt entfernt (Hauptversion): <meta name="felder-entfernt" '
                      'content="…">' % (len(fehlen), ', '.join(fehlen[:12]) + (' …' if len(fehlen) > 12 else '')))
    if gewollt:
        hinweise.append('gewollt entfernte Felder (felder-entfernt): %s' % ', '.join(gewollt[:12]))
    for k in a:
        if k in b and a[k][0] != b[k][0]:
            fehler.append('Feld %s: Art geändert (%s statt %s), die gespeicherte Eingabe passt nicht mehr' % (k, b[k][0], a[k][0]))
        elif k in b and a[k][0] == 'auswahl' and b[k][1] < a[k][1]:
            fehler.append('Feld %s: Auswahl mit %d statt %d Einträgen, eine gespeicherte Auswahl passt nicht mehr'
                          % (k, b[k][1], a[k][1]))
    neue = [k for k in b if k not in a]
    if neue:
        hinweise.append('%d neue(s) Feld(er): %s' % (len(neue), ', '.join(neue[:8]) + (' …' if len(neue) > 8 else '')))
    return fehler, hinweise


def _git(*args):
    try:
        r = subprocess.run(('git', '-C', ROOT) + args, capture_output=True, timeout=60)
        return r.returncode, r.stdout
    except (OSError, subprocess.SubprocessError):
        return 1, b''


def standard_gegen():
    """origin/main, wenn es das gibt, sonst HEAD."""
    return 'origin/main' if _git('rev-parse', '--verify', '-q', 'origin/main^{commit}')[0] == 0 else 'HEAD'


def frueher(pfad, gegen=None):
    """Text der Seite im früheren Stand oder None (neue Seite, außerhalb des Repos, ohne Git)."""
    rel = os.path.relpath(os.path.abspath(pfad), ROOT).replace(os.sep, '/')
    if rel.startswith('../'):
        return None
    code, out = _git('show', '%s:%s' % (gegen or standard_gegen(), rel))
    return out.decode('utf-8-sig', 'replace') if code == 0 else None


def pruefen(pfad, text, gegen=None):
    """([Fehler], [Hinweise]) für eine Seite gegen ihren früheren Stand (leer, wenn es keinen gibt)."""
    alt = frueher(pfad, gegen)
    if alt is None or alt == text:
        return [], []
    return vergleich(alt, text)


def main(argv=None):
    for strom in (sys.stdout, sys.stderr):
        try:
            strom.reconfigure(encoding='utf-8')
        except (AttributeError, ValueError):
            pass
    ap = argparse.ArgumentParser(description='Felder einer Seite mit einem früheren Stand vergleichen (gespeicherte Eingaben).')
    ap.add_argument('seiten', nargs='+')
    ap.add_argument('--gegen', default=None, help='Commit oder Branch (Standard: origin/main, sonst HEAD)')
    a = ap.parse_args(argv)
    rc = 0
    for p in a.seiten:
        with open(p, encoding='utf-8-sig') as f:
            f_, h = pruefen(p, f.read(), a.gegen)
        for x in f_:
            print('FEHLER  %s' % x)
        for x in h:
            print('Hinweis %s' % x)
        print('%s: %s' % (p, 'FEHLER (%d)' % len(f_) if f_ else 'BESTANDEN'))
        rc = rc or (1 if f_ else 0)
    return rc


if __name__ == '__main__':
    sys.exit(main())
