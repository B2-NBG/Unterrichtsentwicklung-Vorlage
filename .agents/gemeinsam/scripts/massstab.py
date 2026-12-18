"""Maßstabsgetreue Zeichnungen prüfen (data-massstab, Kern 84b-a4-massstab.js). Wird von seite-pruefen.py geladen.

Vorlage, auf der auf Papier gezeichnet, gemessen oder von der übertragen wird:
    <svg viewBox="0 0 600 600" data-massstab="1:1" data-einheiten-je-mm="4" …>
Geprüft wird in der Quelle:
- data-massstab ist "ohne" oder ein Maßstab wie 1:1, 2:1, 1:2; data-einheiten-je-mm ist eine Zahl > 0.
- Nennt aria-label oder alt einen Maßstab ("Maßstab 2:1"), stimmt er mit data-massstab überein.
- Inline-SVG mit Maßzahlen: Maßzahl und Länge der Maßlinie passen zu data-einheiten-je-mm (höchstens 3 % Abweichung).
- Zeichenaufgabe (data-typ="skizze") mit Abbildung ohne data-massstab: Hinweis (Vorlage mit Maßen oder bewusst "ohne").
Die Druckbreite selbst misst seite-pruefen.py in der A4-Vorschau.
"""
import re
import statistics
from html.parser import HTMLParser

VOID = frozenset(('area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'))


class Knoten:
    """Eigener kleiner Baum: anders als bausteine._BaumParser auch mit .print-alt (wird gedruckt) und Lösungen."""
    __slots__ = ('tag', 'attrs', 'klassen', 'zeile', 'kinder')

    def __init__(self, tag, attrs, zeile):
        self.tag, self.attrs, self.zeile, self.kinder = tag, attrs, zeile, []
        self.klassen = frozenset((attrs.get('class') or '').split())

    def attr(self, name, standard=''):
        v = self.attrs.get(name)
        return v if v is not None else standard

    def text(self):
        return re.sub(r'\s+', ' ', ''.join(c if isinstance(c, str) else c.text() for c in self.kinder)).strip()


class BaumParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.wurzel = Knoten('document', {}, 1)
        self._stapel = [self.wurzel]
        self._roh = 0

    def handle_starttag(self, tag, attrs):
        if self._roh:
            return
        k = Knoten(tag, {a: (v or '') for a, v in attrs}, self.getpos()[0])
        self._stapel[-1].kinder.append(k)
        if tag in ('script', 'style'):
            self._roh = 1
        elif tag not in VOID:
            self._stapel.append(k)

    def handle_startendtag(self, tag, attrs):
        if not self._roh:
            self._stapel[-1].kinder.append(Knoten(tag, {a: (v or '') for a, v in attrs}, self.getpos()[0]))

    def handle_endtag(self, tag):
        if self._roh:
            if tag in ('script', 'style'):
                self._roh = 0
            return
        for i in range(len(self._stapel) - 1, 0, -1):
            if self._stapel[i].tag == tag:
                del self._stapel[i:]
                return

    def handle_data(self, d):
        if not self._roh:
            self._stapel[-1].kinder.append(d)


def baum(s):
    p = BaumParser()
    p.feed(s)
    p.close()
    return p.wurzel


RX_MST = re.compile(r'^\s*(\d+(?:[.,]\d+)?)\s*:\s*(\d+(?:[.,]\d+)?)\s*$')
RX_GENANNT = re.compile(r'Maßstab\s*\(?\s*(\d+(?:,\d+)?)\s*:\s*(\d+(?:,\d+)?)')
RX_ZAHL = re.compile(r'^\s*[⌀Ø]?\s*(\d+(?:,\d+)?)\s*$')
OHNE_KLASSEN = frozenset(('sol', 'sol-only', 'answers', 'feld-loes', 'screen-only'))


def _zahl(s):
    try:
        return float(str(s).replace(',', '.'))
    except ValueError:
        return None


def _mst(s):
    m = RX_MST.match(s or '')
    return (_zahl(m.group(1)), _zahl(m.group(2))) if m else None


def _knoten(k):
    return not isinstance(k, str)


def _alle(k):
    yield k
    for c in k.kinder:
        if _knoten(c):
            yield from _alle(c)


def einheiten_schaetzen(svg):
    """Einheiten je Maßeinheit aus Maßzahl und Maßlinie darunter (waagrecht) oder links daneben (gedreht).
    Gibt (Median, Anzahl passend, Anzahl gefunden) oder None."""
    linien = []
    for k in _alle(svg):
        if k.tag == 'line':
            w = [_zahl(k.attr(a, '0')) for a in ('x1', 'y1', 'x2', 'y2')]
            if None not in w:
                linien.append(w)
    werte = []
    for k in _alle(svg):
        if k.tag != 'text':
            continue
        m = RX_ZAHL.match(k.text())
        x, y = _zahl(k.attr('x', '')), _zahl(k.attr('y', ''))
        if not m or x is None or y is None:
            continue
        v = _zahl(m.group(1))
        if not v:
            continue
        senkrecht = 'rotate(-90' in k.attr('transform')
        best = None
        for x1, y1, x2, y2 in linien:
            if not senkrecht and abs(y1 - y2) < 0.01:
                lang, mitte, abst = abs(x2 - x1), (x1 + x2) / 2, y1 - y
                ok = lang > 2 and abs(mitte - x) < lang / 2 + 1 and 0 < abst < 14
            elif senkrecht and abs(x1 - x2) < 0.01:
                lang, mitte, abst = abs(y2 - y1), (y1 + y2) / 2, x1 - x
                ok = lang > 2 and abs(mitte - y) < lang / 2 + 1 and 0 < abst < 14
            else:
                ok = False
            if ok and (best is None or abst < best[0]):
                best = (abst, lang)
        if best:
            werte.append(best[1] / v)
    if not werte:
        return None
    med = statistics.median(werte)
    return med, sum(1 for r in werte if abs(r - med) / med < 0.03), len(werte)


def pruefen(wurzel):
    """wurzel: Baum aus bausteine._BaumParser. Gibt (fehler, hinweise)."""
    fehler, hinweise, ohne_mst = [], [], {}

    def gang(k, task, versteckt):
        if k.tag == 'div' and 'task' in k.klassen and task is None:
            task = k
        if (k.tag == 'details' and 'sol' in k.klassen) or (k.klassen & OHNE_KLASSEN):
            versteckt = True
        if k.tag in ('svg', 'img'):
            pruefe_bild(k, task, versteckt)
            if k.tag == 'svg':
                return   # verschachtelte <svg> gehören zur Zeichnung
        for c in k.kinder:
            if _knoten(c):
                gang(c, task, versteckt)

    def pruefe_bild(k, task, versteckt):
        wert = k.attrs.get('data-massstab')
        name = '<%s> Zeile %d' % (k.tag, k.zeile)
        if wert is None:
            vb = (k.attr('viewbox') or '').split()
            gross = k.tag == 'img' or (len(vb) == 4 and (_zahl(vb[2]) or 0) >= 100)
            if task is not None and task.attr('data-typ') == 'skizze' and not versteckt and gross:
                ohne_mst.setdefault(id(task), (task, []))[1].append(k.zeile)
            return
        if wert.strip().lower() == 'ohne':
            return
        mst = _mst(wert)
        if not mst or not mst[0] or not mst[1]:
            fehler.append('Maßstab: data-massstab="%s" ist kein Maßstab wie 1:1 oder 2:1 (%s)' % (wert, name))
            return
        e = _zahl(k.attr('data-einheiten-je-mm', '1'))
        if not e or e <= 0:
            fehler.append('Maßstab: data-einheiten-je-mm="%s" ist keine Zahl > 0 (%s)' % (k.attr('data-einheiten-je-mm'), name))
            return
        if k.tag == 'svg' and len((k.attr('viewbox') or '').split()) != 4 and not k.attr('width'):
            fehler.append('Maßstab: <svg> ohne viewBox, die Druckbreite lässt sich nicht berechnen (%s)' % name)
        beschr = k.attr('aria-label') or k.attr('alt')
        g = RX_GENANNT.search(beschr)
        if g and (abs(_zahl(g.group(1)) / _zahl(g.group(2)) - mst[0] / mst[1]) > 1e-6):
            fehler.append('Maßstab: Beschreibung nennt %s:%s, data-massstab ist %s (%s)' % (g.group(1), g.group(2), wert, name))
        if k.tag == 'svg':
            sch = einheiten_schaetzen(k)
            if sch and sch[1] >= 3 and sch[1] >= 0.6 * sch[2] and abs(sch[0] - e) / e > 0.03:
                fehler.append('Maßstab: Maßzahlen und Maßlinien ergeben %.2f Einheiten je mm, data-einheiten-je-mm ist %g (%s)'
                              % (sch[0], e, name))

    gang(wurzel, None, False)
    for task, zeilen in ohne_mst.values():
        tt = next((c for c in _alle(task) if 'tt' in c.klassen), None)
        hinweise.append('Maßstab: %s (Zeile %d) ist eine Zeichenaufgabe mit Abbildung ohne data-massstab (Zeile %s). Vorlage mit Maßen: '
                        'data-massstab und data-einheiten-je-mm setzen, sonst data-massstab="ohne" (bausteine.md)'
                        % (tt.text()[:50] if tt else 'Aufgabe', task.zeile, ', '.join(str(z) for z in zeilen[:4])))
    return fehler, hinweise
