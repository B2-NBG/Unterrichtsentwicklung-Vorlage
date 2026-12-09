"""
bausteine.py - Lese- und Auswertungsskript für die modularen E-Learnings in Unterricht/.

Liest HTML-Seiten (ohne etwas zu ändern), erkennt Kapitel/Schritte, Phasen, Niveaus, Aufgaben und
Inhalts-/Übungsbausteine samt Vererbung und allen Modul-Eigenschaften (data-rolle, data-typ, data-form,
data-methode, data-min, data-niveau, data-gewicht, data-wertung, data-pfad, data-material, data-afb,
data-thema, data-stand, data-ort). Ignoriert Anleitungen in Aktivitätsordnern (Test-*/ und KI-<Typ>-*/index.html neben .mbz,
aktivitaeten.py) und Vorschau.html.

Aufruf im Projektordner (am Mac python3 statt python):
  python .agents/gemeinsam/scripts/bausteine.py [--suche] [--fach PuG] [--niveau pruefung] [--max-min 10] [<Pfad> ...]
  python .agents/gemeinsam/scripts/bausteine.py --stand [--heute JJJJ-MM] [--monate 6] [--json] [<Pfad> ...]
  python .agents/gemeinsam/scripts/bausteine.py --statistik [--json] [<Pfad> ...]

Nur Python-Standardbibliothek (Windows, Mac und Linux, ab Python 3.9).
"""
import argparse
import datetime
from html.parser import HTMLParser
import importlib.util
import json
import os
import re
import sys

HIER = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HIER)))
ORDNER = 'Unterricht'


def _aktivitaeten():
    """aktivitaeten.py (liegt daneben): die eine Stelle für Test- und KI-Chat-Ordner."""
    import importlib.util
    spec = importlib.util.spec_from_file_location('aktivitaeten', os.path.join(HIER, 'aktivitaeten.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


aktivitaeten = _aktivitaeten()

VOID_TAGS = frozenset({
    'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
    'link', 'meta', 'param', 'source', 'track', 'wbr',
})
STRUKTUR_TAGS = frozenset({'html', 'head', 'body', 'main', 'section', 'div', 'details', 'table', 'ol', 'ul'})

MODUL_KLASSEN = ('task', 'merke', 'warn', 'box', 'card')
MODUL_DATA_ATTRS = frozenset({
    'data-rolle', 'data-typ', 'data-form', 'data-methode', 'data-min',
    'data-niveau', 'data-gewicht', 'data-wertung', 'data-pfad', 'data-lernpfad',
    'data-material', 'data-afb', 'data-thema', 'data-stand', 'data-ort',
    'data-titel', 'data-title',
})
ERGEBNIS_IDS = frozenset({'stepResult', 'chResult'})

NIVEAU_MAP = {
    'foundation': 'einsteiger',
    'einsteiger': 'einsteiger',
    'einsteigerniveau': 'einsteiger',
    'core': 'pruefung',
    'pruefung': 'pruefung',
    'prüfung': 'pruefung',
    'pruefungsniveau': 'pruefung',
    'prüfungsniveau': 'pruefung',
    'challenge': 'profi',
    'profi': 'profi',
    'profiniveau': 'profi',
}
FORM_MAP = {
    'einzel': 'einzel',
    'einzelarbeit': 'einzel',
    'partner': 'partner',
    'partnerarbeit': 'partner',
    'gruppe': 'gruppe',
    'gruppenarbeit': 'gruppe',
    'plenum': 'plenum',
    'wahl': 'wahl',
    'wahlaufgabe': 'wahl',
    'wahlaufgaben': 'wahl',
}
ORT_MAP = {
    'klassenzimmer': 'klassenzimmer',
    'pc': 'pc',
    'computer': 'pc',
    'edv': 'pc',
    'werkstatt': 'werkstatt',
    'fachraum': 'werkstatt',
    'hausaufgabe': 'hausaufgabe',
    'zuhause': 'hausaufgabe',
}
AFB_MAP = {
    '1': '1', 'i': '1',
    '2': '2', 'ii': '2',
    '3': '3', 'iii': '3',
}
TYP_MAP = {
    'auswahl': 'auswahl',
    'zuordnung': 'zuordnung',
    'lueckentext': 'lueckentext',
    'lückentext': 'lueckentext',
    'rechnung': 'rechnung',
    'freitext': 'freitext',
    'markieren': 'markieren',
    'skizze': 'skizze',
    'simulation': 'simulation',
}
WERTUNG_MAP = {
    'wissen': 'wissen',
    'bearbeitet': 'bearbeitet',
    'meinung': 'meinung',
    'uebung': 'uebung',
    'übung': 'uebung',
}
ROLLE_MAP = {
    'aufgabe': 'aufgabe',
    'info': 'info',
    'merke': 'info',
    'warn': 'warnung',
    'warnung': 'warnung',
    'uebung': 'uebung',
    'übung': 'uebung',
    'einstiegs-check': 'einstiegs-check',
}


def _profil():
    """profil.py nebenan über den Pfad laden."""
    spec = importlib.util.spec_from_file_location('profil', os.path.join(HIER, 'profil.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def lesen(pfad):
    with open(pfad, 'rb') as f:
        return f.read().decode('utf-8-sig')


def _norm_pfad(pfad, wurzel=None):
    if not pfad:
        return ''
    basis = os.path.abspath(wurzel or ROOT)
    voll = os.path.abspath(pfad)
    try:
        rel = os.path.relpath(voll, basis)
        if rel != '.' and not rel.startswith('..'):
            return rel.replace(os.sep, '/')
    except ValueError:
        pass
    return pfad.replace('\\', '/')


def ist_aktivitaets_anleitung(pfad):
    """index.html in einem Aktivitätsordner (Test, KI-Chat) neben <Ordner>.mbz: Anleitung für Lehrkräfte, kein E-Learning."""
    return aktivitaeten.ist_anleitung(pfad)


def ist_ignoriert(pfad):
    """Prüft, ob eine HTML-Datei übersprungen wird (Anleitung in einem Aktivitätsordner, Vorschau.html)."""
    return os.path.basename(pfad) == 'Vorschau.html' or ist_aktivitaets_anleitung(pfad)


def seiten_finden(pfade=None, wurzel=None):
    """Alle relevanten HTML-Seiten unter den angegebenen Pfaden (Standard: Unterricht/ im Projekt)."""
    basis = os.path.abspath(wurzel or ROOT)
    ziele = list(pfade) if pfade else [os.path.join(basis, ORDNER)]
    gefunden = []
    gesehen = set()
    for z in ziele:
        voll = z if os.path.isabs(z) else os.path.join(os.getcwd(), z)
        if not os.path.exists(voll) and not os.path.isabs(z):
            alt = os.path.join(basis, z)
            if os.path.exists(alt):
                voll = alt
        voll = os.path.abspath(voll)
        if os.path.isfile(voll):
            if voll.lower().endswith('.html') and not ist_ignoriert(voll) and voll not in gesehen:
                gesehen.add(voll)
                gefunden.append(voll)
        elif os.path.isdir(voll):
            for ordner, unter, dateien in os.walk(voll):
                unter[:] = sorted(
                    u for u in unter
                    if not u.startswith('.')
                )
                for d in sorted(dateien):
                    if d.lower().endswith('.html'):
                        p = os.path.join(ordner, d)
                        if not ist_ignoriert(p) and p not in gesehen:
                            gesehen.add(p)
                            gefunden.append(p)
        else:
            raise FileNotFoundError('Pfad nicht gefunden: %s' % z)
    return gefunden


# ---------------------------------------------------------------------------
# Hilfsfunktionen für Werte, Zahlen und Datumsangaben

def _ws(text):
    return re.sub(r'\s+', ' ', text or '').strip()


def _zahl(wert, als_float=False):
    """Zahl mit Punkt oder Komma lesen ('12' -> 12, '2,5' -> 2.5). Ungültig/leer -> None."""
    if wert is None:
        return None
    s = str(wert).strip().replace(',', '.')
    if not s:
        return None
    try:
        v = float(s)
    except ValueError:
        return None
    if als_float:
        return v
    return int(v) if v.is_integer() else v


def _fmt_zahl(z):
    if z is None:
        return ''
    if isinstance(z, int) or (isinstance(z, float) and z.is_integer()):
        return str(int(z))
    return ('%g' % z).replace('.', ',')


def _liste_komma(roh, trenner=r','):
    if not roh:
        return []
    return [x.strip() for x in re.split(trenner, roh) if x.strip()]


def _norm_niveau(roh):
    if not roh:
        return ''
    s = roh.strip().lower()
    return NIVEAU_MAP.get(s, s)


def _norm_form(roh):
    if not roh:
        return ''
    s = roh.strip().lower()
    return FORM_MAP.get(s, s)


def _norm_ort(roh):
    if not roh:
        return ''
    s = roh.strip().lower()
    return ORT_MAP.get(s, s)


def _norm_afb(roh):
    if not roh:
        return ''
    s = roh.strip().lower()
    return AFB_MAP.get(s, s)


def _norm_typ(roh):
    if not roh:
        return ''
    s = roh.strip().lower()
    return TYP_MAP.get(s, s)


def _norm_wertung(roh):
    if not roh:
        return ''
    s = roh.strip().lower()
    return WERTUNG_MAP.get(s, s)


def parse_datum_stand(angabe):
    """Liest JJJJ-MM oder JJJJ-MM-TT -> (jahr, monat, tag_oder_None) oder None bei ungültigem Format."""
    if not angabe or not isinstance(angabe, str):
        return None
    s = angabe.strip()
    m = re.fullmatch(r'(\d{4})-(\d{2})(?:-(\d{2}))?', s)
    if not m:
        return None
    jahr, monat = int(m.group(1)), int(m.group(2))
    if not (1 <= monat <= 12):
        return None
    if m.group(3) is not None:
        tag = int(m.group(3))
        try:
            datetime.date(jahr, monat, tag)
        except ValueError:
            return None
        return (jahr, monat, tag)
    return (jahr, monat, None)


# ---------------------------------------------------------------------------
# Leichtgewichtiger HTML-DOM-Parser (ignoriert Kommentare, script, style, Lösungen)

class _Knoten:
    __slots__ = ('tag', 'attrs', 'klassen', 'zeile', 'kinder')

    def __init__(self, tag, attrs, zeile):
        self.tag = tag
        self.attrs = attrs
        kl = attrs.get('class', '')
        self.klassen = frozenset(kl.split()) if kl else frozenset()
        self.zeile = zeile
        self.kinder = []   # _Knoten oder str

    def attr(self, name, standard=''):
        v = self.attrs.get(name)
        return v if v is not None else standard

    def text(self, ohne_tags=frozenset(), ohne_klassen=frozenset()):
        teile = []
        self._sammle_text(teile, ohne_tags, ohne_klassen)
        return _ws(''.join(teile))

    def _sammle_text(self, teile, ohne_tags, ohne_klassen):
        for k in self.kinder:
            if isinstance(k, str):
                teile.append(k)
            else:
                if k.tag in ohne_tags or (ohne_klassen and (k.klassen & ohne_klassen)):
                    continue
                if k.tag == 'br':
                    teile.append(' ')
                    continue
                k._sammle_text(teile, ohne_tags, ohne_klassen)

    def finde_erste(self, pruefung, stopp=None):
        for k in self.kinder:
            if isinstance(k, _Knoten):
                if stopp and stopp(k):
                    continue
                if pruefung(k):
                    return k
                gef = k.finde_erste(pruefung, stopp)
                if gef is not None:
                    return gef
        return None

    def finde_alle(self, pruefung, stopp=None):
        erg = []
        self._sammle_knoten(erg, pruefung, stopp)
        return erg

    def _sammle_knoten(self, erg, pruefung, stopp):
        for k in self.kinder:
            if isinstance(k, _Knoten):
                if stopp and stopp(k):
                    continue
                if pruefung(k):
                    erg.append(k)
                k._sammle_knoten(erg, pruefung, stopp)


def _ist_gesperrt_oder_ignoriert(tag, klassen):
    if tag in ('script', 'style'):
        return True
    if tag == 'details' and 'sol' in klassen:
        return True
    if 'answers' in klassen or 'sol-only' in klassen or 'print-alt' in klassen:
        return True
    return False


class _BaumParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.wurzel = _Knoten('document', {}, 1)
        self._stapel = [self.wurzel]
        self._ignoriert_tiefe = 0
        self._ignoriert_tags = []

    def handle_starttag(self, tag, attrs):
        t = tag.lower()
        if self._ignoriert_tiefe > 0:
            if t not in VOID_TAGS:
                self._ignoriert_tiefe += 1
                self._ignoriert_tags.append(t)
            return
        attr_dict = {k.lower(): (v if v is not None else '') for k, v in attrs}
        kl = frozenset(attr_dict.get('class', '').split())
        if _ist_gesperrt_oder_ignoriert(t, kl):
            if t not in VOID_TAGS:
                self._ignoriert_tiefe = 1
                self._ignoriert_tags = [t]
            return
        zeile, _ = self.getpos()
        knoten = _Knoten(t, attr_dict, zeile)
        self._stapel[-1].kinder.append(knoten)
        if t not in VOID_TAGS:
            self._stapel.append(knoten)

    def handle_startendtag(self, tag, attrs):
        t = tag.lower()
        if self._ignoriert_tiefe > 0:
            return
        attr_dict = {k.lower(): (v if v is not None else '') for k, v in attrs}
        kl = frozenset(attr_dict.get('class', '').split())
        if _ist_gesperrt_oder_ignoriert(t, kl):
            return
        zeile, _ = self.getpos()
        self._stapel[-1].kinder.append(_Knoten(t, attr_dict, zeile))

    def handle_endtag(self, tag):
        t = tag.lower()
        if t in VOID_TAGS:
            return
        if self._ignoriert_tiefe > 0:
            # Rückwärts auf dem Ignoriert-Stapel suchen
            for i in range(len(self._ignoriert_tags) - 1, -1, -1):
                if self._ignoriert_tags[i] == t:
                    del self._ignoriert_tags[i:]
                    self._ignoriert_tiefe = len(self._ignoriert_tags)
                    return
            return
        for i in range(len(self._stapel) - 1, 0, -1):
            offen = self._stapel[i].tag
            if offen == t:
                del self._stapel[i:]
                return
            if t not in STRUKTUR_TAGS and offen in STRUKTUR_TAGS:
                return

    def handle_data(self, data):
        if self._ignoriert_tiefe == 0 and data:
            self._stapel[-1].kinder.append(data)

    def handle_comment(self, data):
        pass


# ---------------------------------------------------------------------------
# Auswertung des DOM-Baums

def _steckbrief_aus_pfad(pfad):
    """Fallback für Klasse/Fach/Abschnitt/Thema aus .../Unterricht/<Klasse>/<Fach>/<Abschnitt>/<Thema>/..."""
    if not pfad:
        return {}
    teile = pfad.replace('\\', '/').split('/')
    for i, teil in enumerate(teile):
        if teil == ORDNER and len(teile) >= i + 5:
            return {
                'klasse': teile[i + 1],
                'fach': teile[i + 2],
                'abschnitt': teile[i + 3],
                'thema': teile[i + 4],
            }
    return {}


def _kopf_daten(wurzel, pfad):
    meta = _steckbrief_aus_pfad(pfad)
    titel = ''
    head = wurzel.finde_erste(lambda k: k.tag == 'head')
    suchraum = head if head is not None else wurzel
    tk = suchraum.finde_erste(lambda k: k.tag == 'title')
    if tk is not None:
        titel = tk.text()
    for mk in suchraum.finde_alle(lambda k: k.tag == 'meta'):
        name = mk.attr('name').strip().lower()
        if name in ('klasse', 'fach', 'abschnitt', 'thema') and mk.attr('content').strip():
            meta[name] = mk.attr('content').strip()
    return titel, meta


def _kapitel_titel(sektion):
    expl = _ws(sektion.attr('data-title') or sektion.attr('data-titel'))
    chnum_k = sektion.finde_erste(lambda k: 'chnum' in k.klassen, stopp=lambda k: k.tag == 'section')
    h2_k = sektion.finde_erste(lambda k: k.tag == 'h2' or 'h2' in k.klassen, stopp=lambda k: k.tag == 'section')
    chnum = chnum_k.text() if chnum_k is not None else ''
    h2 = h2_k.text() if h2_k is not None else expl
    if chnum and h2 and not h2.lower().startswith(chnum.lower()):
        return '%s: %s' % (chnum, h2)
    return h2 or chnum or expl


def _level_niveau(sektion):
    if sektion.attr('data-niveau'):
        return _norm_niveau(sektion.attr('data-niveau'))
    for kl in ('foundation', 'core', 'challenge', 'einsteiger', 'pruefung', 'profi'):
        if kl in sektion.klassen:
            return _norm_niveau(kl)
    return ''


def _lese_phasebar(knoten, nr):
    form = _norm_form(knoten.attr('data-form'))
    if not form:
        for kl in knoten.klassen:
            if kl.startswith('ph-') and kl[3:] in FORM_MAP:
                form = FORM_MAP[kl[3:]]
                break
    methode = _ws(knoten.attr('data-methode') or knoten.attr('data-label'))
    ort = _norm_ort(knoten.attr('data-ort'))
    dauer = _zahl(knoten.attr('data-min'))
    return {
        'nr': nr,
        'art': 'phasebar',
        'zeile': knoten.zeile,
        'titel': knoten.text(),
        'form': form,
        'methode': methode,
        'ort': ort,
        'min': dauer,
        'material': _liste_komma(knoten.attr('data-material')),
        'kinder_min': [],
    }


def _lese_section_phase(sektion, nr):
    form = _norm_form(sektion.attr('data-form'))
    methode = _ws(sektion.attr('data-methode') or sektion.attr('data-label'))
    ort = _norm_ort(sektion.attr('data-ort'))
    dauer = _zahl(sektion.attr('data-min'))
    kopf = sektion.finde_erste(lambda k: 'phasehead' in k.klassen, stopp=lambda k: k.tag == 'section')
    chips_raum = kopf if kopf is not None else sektion
    for chip in chips_raum.finde_alle(
        lambda k: 'chip' in k.klassen,
        stopp=lambda k: k.tag == 'section' or bool(k.klassen & set(MODUL_KLASSEN)),
    ):
        ctext = chip.text()
        clow = ctext.lower()
        ist_form_chip = False
        for kl in chip.klassen:
            if kl.startswith('s-') and kl[2:] in FORM_MAP:
                ist_form_chip = True
                if not form:
                    form = FORM_MAP[kl[2:]]
            elif kl.startswith('o-') and kl[2:] in ORT_MAP and not ort:
                ort = ORT_MAP[kl[2:]]
        if not ist_form_chip and clow in FORM_MAP:
            ist_form_chip = True
            if not form:
                form = FORM_MAP[clow]
        ist_zeit_chip = 'z' in chip.klassen or bool(re.fullmatch(r'\d+(?:[.,]\d+)?\s*(?:min|minuten)\.?', clow))
        if ist_zeit_chip:
            if dauer is None:
                mz = re.search(r'(\d+(?:[.,]\d+)?)\s*(?:min|minuten)\b', clow)
                if mz:
                    dauer = _zahl(mz.group(1))
            continue
        if 'm' in chip.klassen and not methode:
            methode = re.sub(r'(?i)^methode\s*:\s*', '', ctext).strip()
        elif not ist_form_chip and not methode and ctext:
            if clow.startswith('ort:'):
                if not ort:
                    ort = _norm_ort(ctext.split(':', 1)[1])
            else:
                methode = re.sub(r'(?i)^methode\s*:\s*', '', ctext).strip()
    h2 = (kopf or sektion).finde_erste(lambda k: k.tag == 'h2', stopp=lambda k: k.tag == 'section')
    phnum = (kopf or sektion).finde_erste(lambda k: 'phnum' in k.klassen, stopp=lambda k: k.tag == 'section')
    t_h2 = h2.text() if h2 is not None else ''
    t_nr = phnum.text() if phnum is not None else ''
    titel = ('%s: %s' % (t_nr, t_h2) if t_nr and t_h2 else t_h2 or t_nr)
    return {
        'nr': nr,
        'art': 'phase',
        'zeile': sektion.zeile,
        'titel': titel,
        'form': form,
        'methode': methode,
        'ort': ort,
        'min': dauer,
        'material': _liste_komma(sektion.attr('data-material')),
        'kinder_min': [],
    }


def _modul_klasse(knoten):
    if knoten.attr('id') in ERGEBNIS_IDS:
        return ''
    for kl in MODUL_KLASSEN:
        if kl in knoten.klassen:
            return kl
    return ''


def _hat_modul_data(knoten):
    return bool(MODUL_DATA_ATTRS.intersection(knoten.attrs.keys()))


def _ist_innerer_baustein(k):
    return bool(_modul_klasse(k))


def _eigenes_tag_span(knoten):
    return knoten.finde_erste(
        lambda k: k.tag == 'span' and 'tag' in k.klassen,
        stopp=_ist_innerer_baustein,
    )


def _eigenes_merke_b(knoten):
    return knoten.finde_erste(
        lambda k: k.tag in ('b', 'strong') and bool(re.match(r'^merke\b', k.text(), re.I)),
        stopp=_ist_innerer_baustein,
    )


def _ist_reine_aufgaben_huelle(knoten):
    """Prüft, ob ein div.card ohne eigene Modul-data-*-Attribute lediglich als optische Karte um .task dient."""
    if 'card' not in knoten.klassen or _hat_modul_data(knoten):
        return False
    hat_task = knoten.finde_erste(lambda k: 'task' in k.klassen) is not None
    if not hat_task:
        return False
    eigener_text = knoten.text(ohne_klassen=frozenset({'tag', 'task', 'level'}))
    hat_medien = knoten.finde_erste(
        lambda k: k.tag in ('img', 'svg', 'table', 'video', 'audio'),
        stopp=lambda k: 'task' in k.klassen or 'level' in k.klassen,
    ) is not None
    return not eigener_text and not hat_medien


def _ist_baustein(knoten, in_aufgabe=False):
    mkl = _modul_klasse(knoten)
    if not mkl:
        return False
    if mkl == 'task':
        return True
    if in_aufgabe and not _hat_modul_data(knoten):
        return False
    if _hat_modul_data(knoten):
        return True
    if _ist_reine_aufgaben_huelle(knoten):
        return False
    return _eigenes_tag_span(knoten) is not None or _eigenes_merke_b(knoten) is not None


def _rolle_aus_tag(tag_text):
    low = (tag_text or '').lower()
    if any(w in low for w in ('übung', 'uebung', 'lernkarte', 'selbsttest', 'training')):
        return 'uebung'
    if any(w in low for w in ('warnung', 'achtung', 'gefahr', 'sicherheit')):
        return 'warnung'
    if 'fall' in low or 'szenario' in low:
        return 'fall'
    if any(w in low for w in ('material', 'gesetz', 'quelle', 'video')):
        return 'material'
    return 'info'


def _baustein_rolle(knoten, mkl):
    roh = knoten.attr('data-rolle').strip().lower()
    if roh:
        return ROLLE_MAP.get(roh, roh)
    if mkl == 'task':
        return 'aufgabe'
    if mkl == 'warn':
        return 'warnung'
    if mkl in ('merke', 'box'):
        return 'info'
    tag_k = _eigenes_tag_span(knoten)
    if tag_k is not None:
        return _rolle_aus_tag(tag_k.text())
    return 'info'


def _leite_task_typ_ab(knoten):
    """Leitet den Aufgabentyp aus den Eingabefeldern und interaktiven Elementen von .task ab."""
    stopp_notiz = lambda k: 'sol-note' in k.klassen
    if knoten.finde_erste(lambda k: 'marktools' in k.klassen or (k.tag == 'span' and 'sent' in k.klassen), stopp=stopp_notiz):
        return 'markieren'
    if knoten.finde_erste(lambda k: bool(k.klassen & {'zu', 'pool', 'bucket', 'order', 'sort'}), stopp=stopp_notiz):
        return 'zuordnung'
    hat_canvas = knoten.finde_erste(lambda k: k.tag == 'canvas' or 'v3d' in k.klassen, stopp=stopp_notiz) is not None
    inputs = [
        k for k in knoten.finde_alle(lambda k: k.tag == 'input', stopp=stopp_notiz)
        if k.attr('type', 'text').lower() not in ('hidden', 'button', 'submit', 'reset')
        and 'note-in' not in k.klassen
    ]
    selects = knoten.finde_alle(lambda k: k.tag == 'select', stopp=stopp_notiz)
    textareas = [
        k for k in knoten.finde_alle(lambda k: k.tag == 'textarea', stopp=stopp_notiz)
        if 'note-in' not in k.klassen
    ]
    if any('data-tol' in i.attrs or i.attr('type', 'text').lower() == 'number' for i in inputs):
        return 'rechnung'
    if selects:
        ist_luecke = (
            knoten.finde_erste(
                lambda k: bool(k.klassen & {'lt', 'dd-text', 'merksatz'}) or k.attr('id') == 'gapText',
                stopp=stopp_notiz,
            ) is not None
            or any('gap' in s.klassen for s in selects)
            or knoten.finde_erste(
                lambda k: k.tag == 'p' and k.finde_erste(lambda c: c.tag == 'select') is not None,
                stopp=stopp_notiz,
            ) is not None
        )
        if ist_luecke:
            return 'lueckentext'
        return 'zuordnung' if len(selects) >= 2 else 'auswahl'
    radios_checks = [i for i in inputs if i.attr('type', 'text').lower() in ('radio', 'checkbox')]
    if radios_checks:
        return 'auswahl'
    score_in = [i for i in inputs if 'data-score' in i.attrs]
    text_in = [i for i in inputs if i.attr('type', 'text').lower() == 'text' and 'data-score' not in i.attrs]
    if text_in and not textareas:
        if any(re.fullmatch(r'-?\d+(?:[.,]\d+)?', i.attr('data-ok').strip()) for i in text_in if i.attr('data-ok').strip()):
            return 'rechnung'
        return 'lueckentext'
    if textareas:
        return 'freitext'
    if hat_canvas or score_in:
        return 'simulation'
    if knoten.finde_erste(lambda k: 'lines' in k.klassen or 'paper' in k.klassen, stopp=stopp_notiz) is not None:
        return 'skizze'
    return ''


def _baustein_titel(knoten, mkl):
    expl = _ws(knoten.attr('data-titel') or knoten.attr('data-title'))
    if expl:
        return expl
    if mkl == 'task':
        tt = knoten.finde_erste(lambda k: 'tt' in k.klassen)
        if tt is not None and tt.text():
            return tt.text()
    tag_k = _eigenes_tag_span(knoten)
    ueb_k = knoten.finde_erste(lambda k: k.tag in ('h2', 'h3', 'h4'), stopp=_ist_innerer_baustein)
    t_tag = tag_k.text() if tag_k is not None else ''
    t_ueb = ueb_k.text() if ueb_k is not None else ''
    if t_tag and t_ueb:
        return t_ueb if t_tag.lower() in t_ueb.lower() else '%s: %s' % (t_tag, t_ueb)
    if t_ueb:
        return t_ueb
    if t_tag:
        return t_tag
    fett = knoten.finde_erste(lambda k: k.tag in ('b', 'strong'), stopp=_ist_innerer_baustein)
    if fett is not None:
        ft = fett.text().rstrip(':').strip()
        if ft and ft.lower() != 'merke':
            return ft
    voll = knoten.text(ohne_klassen=frozenset(MODUL_KLASSEN))
    return (voll[:77] + '...') if len(voll) > 80 else voll


def _baue_baustein(knoten, mkl, kontext):
    phase = kontext['phase']
    huelle = kontext['huelle']

    def _attr_kette(name):
        if knoten.attr(name).strip():
            return knoten.attr(name).strip()
        if huelle is not None and huelle.attr(name).strip():
            return huelle.attr(name).strip()
        return ''

    rolle = _baustein_rolle(knoten, mkl)
    roh_typ = _attr_kette('data-typ')
    if roh_typ:
        typ = _norm_typ(roh_typ)
        typ_explizit = True
    else:
        typ_explizit = False
        typ = _leite_task_typ_ab(knoten) if mkl == 'task' else ''

    roh_form = _attr_kette('data-form')
    form = _norm_form(roh_form) if roh_form else (phase['form'] if phase else '')

    roh_methode = _attr_kette('data-methode')
    methode = _ws(roh_methode) if roh_methode else (phase['methode'] if phase else '')

    roh_ort = _attr_kette('data-ort')
    ort = _norm_ort(roh_ort) if roh_ort else (phase['ort'] if phase else '')

    roh_niveau = _attr_kette('data-niveau')
    niveau = _norm_niveau(roh_niveau) if roh_niveau else kontext['niveau']

    eigene_min = _zahl(_attr_kette('data-min'))
    phase_min = phase['min'] if phase else None
    if eigene_min is not None and phase is not None and not kontext['in_zeit_baustein']:
        phase['kinder_min'].append(eigene_min)

    roh_wertung = _attr_kette('data-wertung')
    if rolle == 'einstiegs-check':   # zählt selbst und empfiehlt einen Lernpfad, immer 0 Punkte (wie die Vorlage)
        wertung = 'uebung'
    elif roh_wertung:
        wertung = _norm_wertung(roh_wertung)
    elif mkl == 'task':
        wertung = 'wissen'
    elif rolle == 'uebung':
        wertung = 'uebung'
    else:
        wertung = ''

    roh_gewicht = _attr_kette('data-gewicht')
    if roh_gewicht:
        gewicht = _zahl(roh_gewicht, als_float=True)
    elif (mkl == 'task' or rolle == 'aufgabe') and wertung != 'uebung':
        gewicht = 1.0
    else:
        gewicht = None

    lernpfad = _attr_kette('data-pfad') or _attr_kette('data-lernpfad') or kontext['lernpfad']
    material = _liste_komma(_attr_kette('data-material'))
    afb = _norm_afb(_attr_kette('data-afb'))
    thema = _liste_komma(_attr_kette('data-thema'), trenner=r'[,;]')
    stand = _attr_kette('data-stand')

    return {
        'pfad': kontext['pfad'],
        'klasse': kontext['klasse'],
        'fach': kontext['fach'],
        'zeile': knoten.zeile,
        'element': mkl,
        'titel': _baustein_titel(knoten, mkl),
        'kapitel': kontext['kapitel'],
        'rolle': rolle,
        'typ': typ,
        'typ_explizit': typ_explizit,
        'form': form,
        'methode': methode,
        'min': eigene_min,
        'phase_min': phase_min,
        'niveau': niveau,
        'gewicht': gewicht,
        'wertung': wertung,
        'lernpfad': lernpfad,
        'material': material,
        'afb': afb,
        'thema': thema,
        'stand': stand,
        'ort': ort,
    }


def lese_seite(pfad, html_text=None):
    """Parst eine HTML-Seite und liefert Seiten-Metadaten, Kapitel, Phasen, Bausteine und Dauer."""
    text = lesen(pfad) if html_text is None else html_text
    norm_p = _norm_pfad(pfad) if pfad else ''
    parser = _BaumParser()
    parser.feed(text)
    parser.close()
    wurzel = parser.wurzel
    titel, meta = _kopf_daten(wurzel, norm_p or pfad)

    kapitel = []
    phasen = []
    bausteine = []
    freie_baustein_min = []

    haupt = wurzel.finde_erste(lambda k: k.tag == 'main')
    start_knoten = haupt if haupt is not None else (wurzel.finde_erste(lambda k: k.tag == 'body') or wurzel)

    def durchlaufe_kinder(eltern, kontext):
        akt_phase = kontext['phase']
        for kind in eltern.kinder:
            if not isinstance(kind, _Knoten):
                continue
            if kind.tag in ('head', 'nav', 'header', 'footer') or 'modal' in kind.klassen:
                continue
            if kind.tag == 'div' and 'phasebar' in kind.klassen:
                akt_phase = _lese_phasebar(kind, len(phasen) + 1)
                phasen.append(akt_phase)
                continue
            k_kontext = dict(kontext, phase=akt_phase)
            eig_pfad = _ws(kind.attr('data-pfad') or kind.attr('data-lernpfad'))
            if eig_pfad and not _ist_baustein(kind, kontext['in_aufgabe']):
                k_kontext['lernpfad'] = eig_pfad
            verarbeite(kind, k_kontext)

    def verarbeite(knoten, kontext):
        if knoten.tag == 'section' and ('ch' in knoten.klassen or 'step' in knoten.klassen):
            art = 'step' if 'step' in knoten.klassen else 'ch'
            ktitel = _kapitel_titel(knoten)
            kapitel.append({
                'titel': ktitel,
                'zeile': knoten.zeile,
                'art': art,
                'lesson': _ws(knoten.attr('data-lesson')),
                'ist_ergebnis': 'result' in knoten.klassen,
            })
            durchlaufe_kinder(knoten, dict(kontext, kapitel=ktitel, phase=None, huelle=None))
            return

        if knoten.tag == 'section' and 'phase' in knoten.klassen:
            ph = _lese_section_phase(knoten, len(phasen) + 1)
            phasen.append(ph)
            durchlaufe_kinder(knoten, dict(kontext, phase=ph, huelle=None))
            return

        if knoten.tag == 'section' and 'level' in knoten.klassen:
            niv = _level_niveau(knoten) or kontext['niveau']
            durchlaufe_kinder(knoten, dict(kontext, niveau=niv))
            return

        if _ist_reine_aufgaben_huelle(knoten):
            durchlaufe_kinder(knoten, dict(kontext, huelle=knoten))
            return

        if _ist_baustein(knoten, kontext['in_aufgabe']):
            mkl = _modul_klasse(knoten)
            b = _baue_baustein(knoten, mkl, kontext)
            bausteine.append(b)
            if b['min'] is not None and kontext['phase'] is None and not kontext['in_zeit_baustein']:
                freie_baustein_min.append(b['min'])
            unter_kontext = dict(
                kontext,
                huelle=None,
                in_aufgabe=kontext['in_aufgabe'] or (mkl == 'task'),
                in_zeit_baustein=kontext['in_zeit_baustein'] or (b['min'] is not None),
                lernpfad=b['lernpfad'] or kontext['lernpfad'],
            )
            durchlaufe_kinder(knoten, unter_kontext)
            return

        durchlaufe_kinder(knoten, kontext)

    start_kontext = {
        'pfad': norm_p,
        'klasse': meta.get('klasse', ''),
        'fach': meta.get('fach', ''),
        'kapitel': '',
        'phase': None,
        'niveau': '',
        'lernpfad': _ws(start_knoten.attr('data-pfad') or start_knoten.attr('data-lernpfad')),
        'huelle': None,
        'in_aufgabe': False,
        'in_zeit_baustein': False,
    }
    durchlaufe_kinder(start_knoten, start_kontext)

    # Phasen-Minuten vs. Baustein-Minuten sauber trennen und summieren:
    # Hat eine Phase data-min und ihre Kinder keine eigenen data-min, zählt die Phasen-Zeit;
    # haben Bausteine eigene data-min, zählen diese Baustein-Minuten.
    phasen_min = 0
    bausteine_min = sum(freie_baustein_min)
    for ph in phasen:
        if ph['kinder_min']:
            s_kind = sum(ph['kinder_min'])
            ph['effektiv_min'] = s_kind
            bausteine_min += s_kind
        else:
            p_min = ph['min'] if ph['min'] is not None else 0
            ph['effektiv_min'] = p_min
            phasen_min += p_min
    dauer_min = phasen_min + bausteine_min
    if isinstance(dauer_min, float) and dauer_min.is_integer():
        dauer_min = int(dauer_min)
    if isinstance(phasen_min, float) and phasen_min.is_integer():
        phasen_min = int(phasen_min)
    if isinstance(bausteine_min, float) and bausteine_min.is_integer():
        bausteine_min = int(bausteine_min)

    return {
        'pfad': norm_p,
        'titel': titel,
        'klasse': meta.get('klasse', ''),
        'fach': meta.get('fach', ''),
        'abschnitt': meta.get('abschnitt', ''),
        'thema': meta.get('thema', ''),
        'kapitel': kapitel,
        'phasen': phasen,
        'bausteine': bausteine,
        'dauer_min': dauer_min,
        'phasen_min': phasen_min,
        'bausteine_min': bausteine_min,
    }


def lese_bausteine(html_text, pfad=''):
    """Parst HTML-Text direkt und gibt die Liste der Baustein-Dictionaries zurück."""
    return lese_seite(pfad, html_text=html_text)['bausteine']


# ---------------------------------------------------------------------------
# Modi: --suche, --stand, --statistik

def filtere_bausteine(seiten, fach=None, klasse=None, rolle=None, typ=None, form=None,
                      niveau=None, ort=None, afb=None, wertung=None, thema=None,
                      text=None, max_min=None):
    f_fach = fach.strip().lower() if fach else None
    f_klasse = klasse.strip().lower() if klasse else None
    f_rolle = ROLLE_MAP.get(rolle.strip().lower(), rolle.strip().lower()) if rolle else None
    f_typ = _norm_typ(typ) if typ else None
    f_form = _norm_form(form) if form else None
    f_niveau = _norm_niveau(niveau) if niveau else None
    f_ort = _norm_ort(ort) if ort else None
    f_afb = _norm_afb(afb) if afb else None
    f_wertung = _norm_wertung(wertung) if wertung else None
    f_thema = thema.strip().lower() if thema else None
    f_text = text.strip().lower() if text else None

    treffer = []
    for s in seiten:
        if f_fach and s['fach'].lower() != f_fach:
            continue
        if f_klasse and s['klasse'].lower() != f_klasse:
            continue
        for b in s['bausteine']:
            if f_rolle and b['rolle'].lower() != f_rolle:
                continue
            if f_typ and b['typ'].lower() != f_typ:
                continue
            if f_form and b['form'].lower() != f_form:
                continue
            if f_niveau and b['niveau'].lower() != f_niveau:
                continue
            if f_ort and b['ort'].lower() != f_ort:
                continue
            if f_afb and b['afb'] != f_afb:
                continue
            if f_wertung and b['wertung'].lower() != f_wertung:
                continue
            thema_str = ', '.join(b['thema']).lower()
            if f_thema and f_thema not in thema_str:
                continue
            if f_text and f_text not in b['titel'].lower() and f_text not in thema_str:
                continue
            if max_min is not None and (b['min'] is None or b['min'] > max_min):
                continue
            treffer.append(b)
    return treffer


def formatiere_trefferzeile(b):
    kopf = '%s/%s' % (b['rolle'], b['typ']) if b['typ'] else b['rolle']
    merkmale = [kopf]
    if b['niveau']:
        merkmale.append(b['niveau'])
    if b['form']:
        merkmale.append(b['form'])
    if b['min'] is not None:
        merkmale.append('%s min' % _fmt_zahl(b['min']))
    ort_pfad = '%s:%d' % (b['pfad'] or '<speicher>', b['zeile'])
    return '%s | [%s] %s' % (ort_pfad, ', '.join(merkmale), b['titel'])


def pruefe_stand(seiten, heute=None, monate=6):
    """Prüft alle data-stand-Angaben gegen heute (Tupel (jahr, monat, tag_oder_None)) und monate."""
    if heute is None:
        d = datetime.date.today()
        heute_tup = (d.year, d.month, d.day)
        heute_str = d.strftime('%Y-%m-%d')
    elif isinstance(heute, str):
        heute_tup = parse_datum_stand(heute)
        if heute_tup is None:
            raise ValueError('Ungültiges Datum für --heute: "%s" (erwartet JJJJ-MM oder JJJJ-MM-TT).' % heute)
        heute_str = heute.strip()
    else:
        heute_tup = (heute.year, heute.month, getattr(heute, 'day', None))
        heute_str = '%04d-%02d' % (heute_tup[0], heute_tup[1])

    aktuell, abgelaufen, ungueltig = [], [], []
    hy, hm, hd = heute_tup

    for s in seiten:
        for b in s['bausteine']:
            roh = b['stand']
            if not roh:
                continue
            parsed = parse_datum_stand(roh)
            basis = {
                'pfad': b['pfad'],
                'zeile': b['zeile'],
                'titel': b['titel'],
                'stand': roh,
            }
            if parsed is None:
                ungueltig.append(dict(basis, status='ungueltig', alter_monate=None))
                continue
            sy, sm, sd = parsed
            diff = (hy - sy) * 12 + (hm - sm)
            if hd is not None and sd is not None:
                ist_alt = (diff > monate) or (diff == monate and hd > sd)
                alter = diff - 1 if (diff > 0 and hd < sd) else diff
            else:
                ist_alt = diff > monate
                alter = diff
            status = 'abgelaufen' if ist_alt else 'aktuell'
            eintrag = dict(basis, status=status, alter_monate=alter)
            if ist_alt:
                abgelaufen.append(eintrag)
            else:
                aktuell.append(eintrag)

    return {
        'heute': heute_str,
        'monate': monate,
        'geprueft': len(aktuell) + len(abgelaufen) + len(ungueltig),
        'aktuell': aktuell,
        'abgelaufen': abgelaufen,
        'ungueltig': ungueltig,
    }


def _leere_zaehler():
    return {
        'kapitel_anzahl': 0,
        'phasen_anzahl': 0,
        'bausteine_gesamt': 0,
        'aufgaben_gesamt': 0,
        'aufgaben_nach_niveau': {'einsteiger': 0, 'pruefung': 0, 'profi': 0, 'ohne': 0},
        'aufgaben_nach_wertung': {'wissen': 0, 'bearbeitet': 0, 'meinung': 0, 'uebung': 0},
        'dauer_min': 0,
        'phasen_min': 0,
        'bausteine_min': 0,
        'sozialformen': {},
        'afb': {'1': 0, '2': 0, '3': 0},
        'material': [],
        'stand': [],
    }


def seite_statistik(s):
    st = _leere_zaehler()
    st['pfad'] = s['pfad']
    st['titel'] = s['titel']
    st['klasse'] = s['klasse']
    st['fach'] = s['fach']
    st['kapitel_anzahl'] = len(s['kapitel'])
    st['phasen_anzahl'] = len(s['phasen'])
    st['bausteine_gesamt'] = len(s['bausteine'])
    st['dauer_min'] = s['dauer_min']
    st['phasen_min'] = s['phasen_min']
    st['bausteine_min'] = s['bausteine_min']

    mat_gesehen = set()
    stand_gesehen = set()

    for ph in s['phasen']:
        for m in ph.get('material', ()):
            if m.lower() not in mat_gesehen:
                mat_gesehen.add(m.lower())
                st['material'].append(m)

    for b in s['bausteine']:
        ist_aufgabe = b['element'] == 'task' or b['rolle'] == 'aufgabe'
        if ist_aufgabe:
            st['aufgaben_gesamt'] += 1
            niv = b['niveau'] if b['niveau'] in ('einsteiger', 'pruefung', 'profi') else 'ohne'
            st['aufgaben_nach_niveau'][niv] = st['aufgaben_nach_niveau'].get(niv, 0) + 1
            wert = b['wertung'] or 'wissen'
            st['aufgaben_nach_wertung'][wert] = st['aufgaben_nach_wertung'].get(wert, 0) + 1
        if b['form']:
            st['sozialformen'][b['form']] = st['sozialformen'].get(b['form'], 0) + 1
        if b['afb'] in ('1', '2', '3'):
            st['afb'][b['afb']] += 1
        for m in b['material']:
            if m.lower() not in mat_gesehen:
                mat_gesehen.add(m.lower())
                st['material'].append(m)
        if b['stand'] and b['stand'] not in stand_gesehen:
            stand_gesehen.add(b['stand'])
            st['stand'].append(b['stand'])

    return st


def berechne_statistik(seiten):
    einzeln = [seite_statistik(s) for s in seiten]
    ges = _leere_zaehler()
    mat_gesehen = set()
    stand_gesehen = set()

    for st in einzeln:
        ges['kapitel_anzahl'] += st['kapitel_anzahl']
        ges['phasen_anzahl'] += st['phasen_anzahl']
        ges['bausteine_gesamt'] += st['bausteine_gesamt']
        ges['aufgaben_gesamt'] += st['aufgaben_gesamt']
        ges['dauer_min'] += st['dauer_min']
        ges['phasen_min'] += st['phasen_min']
        ges['bausteine_min'] += st['bausteine_min']
        for k, v in st['aufgaben_nach_niveau'].items():
            ges['aufgaben_nach_niveau'][k] = ges['aufgaben_nach_niveau'].get(k, 0) + v
        for k, v in st['aufgaben_nach_wertung'].items():
            ges['aufgaben_nach_wertung'][k] = ges['aufgaben_nach_wertung'].get(k, 0) + v
        for k, v in st['sozialformen'].items():
            ges['sozialformen'][k] = ges['sozialformen'].get(k, 0) + v
        for k, v in st['afb'].items():
            ges['afb'][k] = ges['afb'].get(k, 0) + v
        for m in st['material']:
            if m.lower() not in mat_gesehen:
                mat_gesehen.add(m.lower())
                ges['material'].append(m)
        for sd in st['stand']:
            if sd not in stand_gesehen:
                stand_gesehen.add(sd)
                ges['stand'].append(sd)

    for k in ('dauer_min', 'phasen_min', 'bausteine_min'):
        if isinstance(ges[k], float) and ges[k].is_integer():
            ges[k] = int(ges[k])

    return {
        'seiten_anzahl': len(einzeln),
        'gesamt': ges,
        'seiten': einzeln,
    }


def _drucke_statistik_block(kopf, st):
    print(kopf)
    print('  Kapitel/Schritte: %d · Phasen: %d · Bausteine: %d · Dauer: %s min (Phasen: %s min, Bausteine: %s min)' % (
        st['kapitel_anzahl'], st['phasen_anzahl'], st['bausteine_gesamt'],
        _fmt_zahl(st['dauer_min']), _fmt_zahl(st['phasen_min']), _fmt_zahl(st['bausteine_min']),
    ))
    niv = st['aufgaben_nach_niveau']
    wert_teile = ['%s: %d' % (k, v) for k, v in st['aufgaben_nach_wertung'].items() if v > 0]
    print('  Aufgaben: %d (Einsteiger: %d, Prüfung: %d, Profi: %d, ohne Niveau: %d%s)' % (
        st['aufgaben_gesamt'], niv.get('einsteiger', 0), niv.get('pruefung', 0),
        niv.get('profi', 0), niv.get('ohne', 0),
        ' | Wertung: ' + ', '.join(wert_teile) if wert_teile else '',
    ))
    soz_teile = ['%s: %d' % (k, st['sozialformen'][k]) for k in sorted(st['sozialformen']) if st['sozialformen'][k] > 0]
    print('  Sozialformen: %s' % (', '.join(soz_teile) if soz_teile else 'keine Angabe'))
    afb = st['afb']
    print('  AFB: I: %d, II: %d, III: %d' % (afb.get('1', 0), afb.get('2', 0), afb.get('3', 0)))
    print('  Material: %s' % (', '.join(st['material']) if st['material'] else 'keines angegeben'))
    print('  Stand: %s' % (', '.join(st['stand']) if st['stand'] else 'keiner angegeben'))


# ---------------------------------------------------------------------------
# Kommandozeile

def main(argv=None):
    sys.path.insert(0, HIER)
    _profil().utf8_ausgabe()

    ap = argparse.ArgumentParser(
        description='Liest und durchsucht modulare Bausteine in den HTML-Seiten unter Unterricht/.'
    )
    modus = ap.add_mutually_exclusive_group()
    modus.add_argument('--suche', action='store_true', help='Bausteine suchen und filtern (Standardmodus)')
    modus.add_argument('--stand', action='store_true', help='data-stand-Angaben auf Aktualität und Format prüfen')
    modus.add_argument('--statistik', action='store_true', help='Didaktik-Übersicht je Seite und gesammelt ausgeben')

    ap.add_argument('--fach', help='Filter nach Fachkürzel (z. B. PuG, Eth, LF1)')
    ap.add_argument('--klasse', help='Filter nach Klasse (z. B. ALLE10, MGF10)')
    ap.add_argument('--rolle', help='Filter nach Rolle (z. B. aufgabe, info, uebung, warnung, fall)')
    ap.add_argument('--typ', help='Filter nach Aufgabentyp (auswahl, zuordnung, lueckentext, rechnung, freitext, markieren, skizze, simulation)')
    ap.add_argument('--form', help='Filter nach Sozialform (einzel, partner, gruppe, plenum, wahl)')
    ap.add_argument('--niveau', help='Filter nach Niveau (einsteiger, pruefung, profi)')
    ap.add_argument('--ort', help='Filter nach Lernort (klassenzimmer, pc, werkstatt, hausaufgabe)')
    ap.add_argument('--afb', help='Filter nach Anforderungsbereich (1, 2, 3 bzw. I, II, III)')
    ap.add_argument('--wertung', help='Filter nach Wertungsart (wissen, bearbeitet, meinung, uebung)')
    ap.add_argument('--thema', help='Teilstring-Filter in data-thema (Groß-/Kleinschreibung egal)')
    ap.add_argument('--text', help='Teilstring-Suche in Titel und data-thema (Groß-/Kleinschreibung egal)')
    ap.add_argument('--max-min', dest='max_min', help='Höchstdauer eines Bausteins in Minuten (z. B. 10 oder 7,5)')

    ap.add_argument('--heute', help='Vergleichsdatum für --stand (JJJJ-MM oder JJJJ-MM-TT, Standard: heute)')
    ap.add_argument('--monate', type=int, default=6, help='Maximales Alter in Monaten für --stand (Standard: 6)')
    ap.add_argument('--json', action='store_true', help='Ausgabe als JSON')
    ap.add_argument('pfade', nargs='*', help='Optionale Dateien oder Ordner (Standard: Unterricht/)')

    a = ap.parse_args(argv)

    max_min = None
    if a.max_min is not None:
        max_min = _zahl(a.max_min, als_float=True)
        if max_min is None or max_min < 0:
            print('FEHLER: --max-min erwartet eine nichtnegative Zahl, erhalten: %s' % a.max_min, file=sys.stderr)
            return 2

    if a.monate < 0:
        print('FEHLER: --monate darf nicht negativ sein: %d' % a.monate, file=sys.stderr)
        return 2

    if a.stand and a.heute is not None and parse_datum_stand(a.heute) is None:
        print('FEHLER: Ungültiges Datum für --heute: "%s" (erwartet JJJJ-MM oder JJJJ-MM-TT).' % a.heute, file=sys.stderr)
        return 2

    try:
        dateien = seiten_finden(a.pfade or None)
    except FileNotFoundError as e:
        print('FEHLER: %s' % e, file=sys.stderr)
        return 2

    seiten = [lese_seite(p) for p in dateien]

    if a.stand:
        bericht = pruefe_stand(seiten, heute=a.heute, monate=a.monate)
        if a.json:
            print(json.dumps(bericht, ensure_ascii=False, indent=2))
            return 0
        print('Stand-Prüfung (Stichtag: %s, Frist: %d Monate): %d geprüft, %d aktuell, %d abgelaufen, %d ungültig' % (
            bericht['heute'], bericht['monate'], bericht['geprueft'],
            len(bericht['aktuell']), len(bericht['abgelaufen']), len(bericht['ungueltig']),
        ))
        for e in bericht['abgelaufen']:
            print('  ABGELAUFEN: %s:%d | data-stand="%s" (%d Monate alt) | %s' % (
                e['pfad'] or '<speicher>', e['zeile'], e['stand'], e['alter_monate'], e['titel'],
            ))
        for e in bericht['ungueltig']:
            print('  UNGÜLTIG:   %s:%d | data-stand="%s" (erwartet JJJJ-MM oder JJJJ-MM-TT) | %s' % (
                e['pfad'] or '<speicher>', e['zeile'], e['stand'], e['titel'],
            ))
        return 0

    if a.statistik:
        stat = berechne_statistik(seiten)
        if a.json:
            print(json.dumps(stat, ensure_ascii=False, indent=2))
            return 0
        if not stat['seiten']:
            print('Keine Seiten gefunden.')
            return 0
        for st in stat['seiten']:
            kopf = '%s – %s' % (st['pfad'], st['titel']) if st['titel'] else st['pfad']
            _drucke_statistik_block(kopf, st)
        if len(stat['seiten']) > 1:
            _drucke_statistik_block('Gesamt (%d Seiten)' % stat['seiten_anzahl'], stat['gesamt'])
        return 0

    treffer = filtere_bausteine(
        seiten,
        fach=a.fach,
        klasse=a.klasse,
        rolle=a.rolle,
        typ=a.typ,
        form=a.form,
        niveau=a.niveau,
        ort=a.ort,
        afb=a.afb,
        wertung=a.wertung,
        thema=a.thema,
        text=a.text,
        max_min=max_min,
    )
    if a.json:
        print(json.dumps(treffer, ensure_ascii=False, indent=2))
        return 0
    if not treffer:
        print('Keine passenden Bausteine gefunden.')
        return 0
    for b in treffer:
        print(formatiere_trefferzeile(b))
    return 0


if __name__ == '__main__':
    sys.exit(main())
