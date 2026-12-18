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
  python .agents/gemeinsam/scripts/bausteine.py --bestand [--anlegen] [--json] [<Pfad> ...]
  python .agents/gemeinsam/scripts/bausteine.py --lehrplan [--json] [<Pfad> ...]
  python .agents/gemeinsam/scripts/bausteine.py --einbetten <Seite> [...]
  python .agents/gemeinsam/scripts/bausteine.py --rueckmeldung <Seite> --urteil super|ok|hakte --ziel 2.1 [--satz "…"]
  python .agents/gemeinsam/scripts/bausteine.py --stufen [--json] [<Pfad> ...]

Bestand (Plan Bausteine auswertbar, E0): Muster und Lernziele bestehender Seiten stehen in <Kapitel>/quellen/bausteine.txt
(nie im Lernpaket). --bestand prüft jede Datei gegen ihre Seite (Kennung wie felder.py, Titel, Lernziele, Katalog
muster.txt); --anlegen schreibt fehlende Dateien als Gerüst (Kennung und Titel je Aufgabe, Lernziele aus p.goal).
--einbetten <Seite> zieht die Einträge als Attribute ins HTML (p.goal: data-lz, data-lehrplan; Aufgabe: data-muster,
data-lz) und löscht die Datei: beim ersten Bearbeiten einer Bestandsseite (kein Mischbetrieb, E1). Setzt nie eine id.
Neue Seiten tragen die Attribute selbst; --bestand prüft auch sie. Sonst ändert das Skript nie eine index.html. Die Zuordnungen fließen in --suche (--muster) und --statistik ein. Lehrplankürzel prüft
--bestand gegen .agents/gemeinsam/data/lehrplan/<lehrplan>.txt; --lehrplan zeigt je Kompetenzerwartung, wie viele
Lernziele auf sie verweisen und wie viele Aufgaben diese Lernziele prüfen.

Rückmeldungen der Lehrkraft (E4): <Kapitel>/quellen/rueckmeldung.txt (nie im Lernpaket), je Zeile
"Monat | Version | super/ok/hakte | Ziel | Satz"; Ziel ist die Kennung einer Aufgabe oder ein Muster-Kürzel.
--rueckmeldung trägt eine Zeile ein (Monat und Version der Seite von selbst, Personendaten verweigert), --bestand
prüft die Dateien mit, --stufen zeigt je Muster neu/erprobt/bewährt und die Aufgaben, die hakten.

Nur Python-Standardbibliothek (Windows, Mac und Linux, ab Python 3.9).
Wegweiser (mit grep -n "^def <name>" springen, nur den Abschnitt lesen):
  Seiten finden: seiten_finden, ist_aktivitaets_anleitung  ·  Normieren der Werte: _norm_* , parse_datum_stand
  Seite lesen: _kopf_daten, _kapitel_titel, _baue_baustein, lese_seite, lese_bausteine
  Suchen und Auswerten: filtere_bausteine und folgende (Suche, Statistik, Stand)  ·  Aufruf: main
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
    __slots__ = ('tag', 'attrs', 'klassen', 'zeile', 'spalte', 'kinder', 'task_nr')

    def __init__(self, tag, attrs, zeile):
        self.tag = tag
        self.attrs = attrs
        kl = attrs.get('class', '')
        self.klassen = frozenset(kl.split()) if kl else frozenset()
        self.zeile = zeile
        self.spalte = 0
        self.kinder = []   # _Knoten oder str
        self.task_nr = None   # Index unter allen .task der Seite (wie $$('.task') in der Vorlage)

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
        self.task_ids = []   # id jeder .task der ganzen Seite in Dokumentreihenfolge, auch in Lösungen (felder.py)

    def _zaehle_task(self, attrs):
        a = dict((k.lower(), v or '') for k, v in attrs)
        if 'task' not in a.get('class', '').split():
            return None
        self.task_ids.append(a.get('id', ''))
        return len(self.task_ids) - 1

    def handle_starttag(self, tag, attrs):
        t = tag.lower()
        nr = self._zaehle_task(attrs)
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
        zeile, spalte = self.getpos()
        knoten = _Knoten(t, attr_dict, zeile)
        knoten.spalte = spalte
        knoten.task_nr = nr
        self._stapel[-1].kinder.append(knoten)
        if t not in VOID_TAGS:
            self._stapel.append(knoten)

    def handle_startendtag(self, tag, attrs):
        t = tag.lower()
        nr = self._zaehle_task(attrs)
        if self._ignoriert_tiefe > 0:
            return
        attr_dict = {k.lower(): (v if v is not None else '') for k, v in attrs}
        kl = frozenset(attr_dict.get('class', '').split())
        if _ist_gesperrt_oder_ignoriert(t, kl):
            return
        zeile, spalte = self.getpos()
        knoten = _Knoten(t, attr_dict, zeile)
        knoten.spalte = spalte
        knoten.task_nr = nr
        self._stapel[-1].kinder.append(knoten)

    def kennungen(self):
        """Kennung je .task wie die Vorlage (95-speichern.js, felder.py): vorhandene id, sonst a1, a2, … in der
        Reihenfolge der Aufgaben ohne id."""
        out, n = [], 0
        for tid in self.task_ids:
            if tid:
                out.append(tid)
            else:
                n += 1
                out.append('a%d' % n)
        return out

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

    kennung = ''
    if mkl == 'task' and knoten.task_nr is not None and knoten.task_nr < len(kontext['kennungen']):
        kennung = kontext['kennungen'][knoten.task_nr]
    return {
        'pfad': kontext['pfad'],
        'klasse': kontext['klasse'],
        'fach': kontext['fach'],
        'zeile': knoten.zeile,
        'spalte': getattr(knoten, 'spalte', 0),
        'element': mkl,
        'kennung': kennung,
        'muster': knoten.attr('data-muster').strip().lower() if mkl == 'task' else '',
        'lz': knoten.attr('data-lz').split() if mkl == 'task' else [],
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
        'kennungen': parser.kennungen(),
    }
    durchlaufe_kinder(start_knoten, start_kontext)
    goal_knoten = start_knoten.finde_alle(lambda k: k.tag == 'p' and 'goal' in k.klassen)
    lernziele = [_ws(k.text()) for k in goal_knoten]
    lernziele_html = [{'lz': k.attr('data-lz').strip(), 'lehrplan': k.attr('data-lehrplan').split(),
                       'text': _ws(k.text()), 'zeile': k.zeile,
                       'spalte': getattr(k, 'spalte', 0)} for k in goal_knoten]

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
        'lernziele': lernziele,
        'lernziele_html': lernziele_html,
    }


def lese_bausteine(html_text, pfad=''):
    """Parst HTML-Text direkt und gibt die Liste der Baustein-Dictionaries zurück."""
    return lese_seite(pfad, html_text=html_text)['bausteine']


# ---------------------------------------------------------------------------
# Bestand: <Kapitel>/quellen/bausteine.txt (Plan Bausteine auswertbar, E0)
# Muster und Lernziele bestehender Seiten stehen außerhalb des HTML, damit sich keine index.html und kein Lernpaket
# ändert. Zeilen: "lz1 | <lehrplan>:<Kürzel> … | Wortlaut" (Lernziele, oben) und "<Kennung> | Titel | muster | lz1 lz2"
# (Aufgaben). Kennung wie die Vorlage: vorhandene id, sonst a1, a2, … (felder.py). '#' beginnt einen Kommentar.

BESTAND_DATEI = os.path.join('quellen', 'bausteine.txt')
MUSTER_DATEI = os.path.join(ROOT, '.agents', 'gemeinsam', 'data', 'muster.txt')
LEHRPLAN_ORDNER = os.path.join(ROOT, '.agents', 'gemeinsam', 'data', 'lehrplan')
_RX_LZ = re.compile(r'^lz\d+$')
_KOPF_BESTAND = (
    '# Bausteine dieser Seite (Bestand, nie im Lernpaket). Schreibt und prüft: bausteine.py --bestand\n'
    '# Lernziele: lz | Lehrplankürzel (<lehrplan>:<Kürzel>, mehrere mit Leerzeichen) | Wortlaut aus p.goal\n'
    '# Aufgaben:  Kennung | Titel (zur Kontrolle) | Muster aus muster.txt (leer: keines passt) | Lernziele\n'
)


def bestand_pfad(seite_pfad):
    """<Kapitel>/quellen/bausteine.txt zur Seite <Kapitel>/index.html; jede weitere Seite des Kapitels
    (z. B. Simulation-Stromkreis.html) bekommt <Kapitel>/quellen/bausteine-<Seitenname>.txt."""
    pfad = os.path.abspath(seite_pfad)
    name = os.path.basename(pfad)
    if name == 'index.html':
        return os.path.join(os.path.dirname(pfad), BESTAND_DATEI)
    kapitel = os.path.dirname(pfad)
    if os.path.basename(kapitel) == 'quellen':
        kapitel = os.path.dirname(kapitel)
    stamm = name[:-5] if name.endswith('.html') else name
    return os.path.join(kapitel, 'quellen', 'bausteine-%s.txt' % stamm)


def _feld(text):
    return _ws(text).replace('|', '/')


def lese_bestand(pfad):
    """{'lernziele': [{lz, lehrplan, text}], 'aufgaben': [{kennung, titel, muster, lz, zeile}], 'fehler': [...]}"""
    daten = {'lernziele': [], 'aufgaben': [], 'fehler': []}
    with open(pfad, encoding='utf-8-sig') as f:
        for nr, roh in enumerate(f, 1):
            zeile = roh.strip()
            if not zeile or zeile.startswith('#'):
                continue
            teile = [t.strip() for t in zeile.split('|')]
            if len(teile) == 3 and _RX_LZ.match(teile[0]):
                daten['lernziele'].append({'lz': teile[0], 'lehrplan': teile[1].split(), 'text': teile[2], 'zeile': nr})
            elif len(teile) == 4:
                daten['aufgaben'].append({'kennung': teile[0], 'titel': teile[1], 'muster': teile[2].lower(),
                                          'lz': teile[3].split(), 'zeile': nr})
            else:
                daten['fehler'].append('Zeile %d: erwartet "lz1 | Lehrplankürzel | Wortlaut" oder '
                                       '"Kennung | Titel | Muster | Lernziele"' % nr)
    return daten


def schreibe_bestand(pfad, daten):
    os.makedirs(os.path.dirname(pfad), exist_ok=True)
    zeilen = [_KOPF_BESTAND.rstrip('\n')]
    for z in daten['lernziele']:
        zeilen.append('%s | %s | %s' % (z['lz'], ' '.join(z['lehrplan']), _feld(z['text'])))
    for a in daten['aufgaben']:
        zeilen.append('%s | %s | %s | %s' % (a['kennung'], _feld(a['titel']), a['muster'], ' '.join(a['lz'])))
    with open(pfad, 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(z.rstrip() for z in zeilen) + '\n')


def geruest_bestand(seite):
    """Bestandsdaten aus einer gelesenen Seite: Lernziele aus p.goal, je Aufgabe Kennung und Titel, Rest leer."""
    return {
        'lernziele': [{'lz': 'lz%d' % i, 'lehrplan': [], 'text': t} for i, t in enumerate(seite['lernziele'], 1)],
        'aufgaben': [{'kennung': b['kennung'], 'titel': b['titel'], 'muster': '', 'lz': []}
                     for b in seite['bausteine'] if b['element'] == 'task'],
    }


def lese_muster_katalog(pfad=None):
    """Kürzel aus muster.txt (erste Spalte) oder None, wenn es den Katalog nicht gibt."""
    pfad = pfad or MUSTER_DATEI
    if not os.path.isfile(pfad):
        return None
    out = []
    with open(pfad, encoding='utf-8-sig') as f:
        for roh in f:
            z = roh.strip()
            if z and not z.startswith('#'):
                out.append(z.split('|')[0].strip().lower())
    return out


def lese_lehrplaene(ordner=None):
    """{lehrplan: {'titel': {LF: Titel}, 'eintraege': [(Kürzel, Wortlaut)]}} aus data/lehrplan/<lehrplan>.txt."""
    ordner = ordner or LEHRPLAN_ORDNER
    out = {}
    if not os.path.isdir(ordner):
        return out
    for name in sorted(os.listdir(ordner)):
        if not name.endswith('.txt'):
            continue
        plan = {'titel': {}, 'eintraege': []}
        with open(os.path.join(ordner, name), encoding='utf-8-sig') as f:
            for roh in f:
                z = roh.strip()
                m = re.match(r'^#\s*(\S+)\s*\|\s*([^|]+)', z)
                if m and re.match(r'^[A-Za-z][A-Za-z0-9]*\d[A-Za-z]{0,2}$', m.group(1)):   # LF5, LF5L, LF9KI, J10LB2, MLB1
                    plan['titel'][m.group(1)] = m.group(2).strip()
                elif z and not z.startswith('#') and '|' in z:
                    k, w = z.split('|', 1)
                    plan['eintraege'].append((k.strip(), w.strip()))
        out[name[:-4]] = plan
    return out


def pruefe_bestand(seite, daten, katalog=None, lehrplaene=None):
    """[Fehler] einer bausteine.txt gegen die Seite: jede Zeile trifft genau eine Aufgabe mit gleichem Titel, jede
    Aufgabe hat eine Zeile, Lernziele passen zu p.goal, Muster stehen im Katalog, Lernziele der Aufgaben gibt es."""
    fehler = list(daten.get('fehler', ()))
    aufgaben = {}
    for b in seite['bausteine']:
        if b['element'] == 'task':
            aufgaben.setdefault(b['kennung'], []).append(b)
    gesehen = set()
    for a in daten['aufgaben']:
        k = a['kennung']
        treffer = aufgaben.get(k, [])
        if k in gesehen:
            fehler.append('Aufgabe %s steht doppelt' % k)
        gesehen.add(k)
        if len(treffer) != 1:
            fehler.append('Aufgabe %s: %s' % (k, 'gibt es in der Seite nicht' if not treffer else
                                               'trifft %d Aufgaben' % len(treffer)))
        elif _feld(treffer[0]['titel']) != a['titel']:
            fehler.append('Aufgabe %s: Titel geändert ("%s" statt "%s"), Zuordnung prüfen'
                          % (k, _feld(treffer[0]['titel']), a['titel']))
        if katalog is not None and a['muster'] and a['muster'] not in katalog:
            fehler.append('Aufgabe %s: Muster "%s" steht nicht in muster.txt' % (k, a['muster']))
    for k in aufgaben:
        if k not in gesehen:
            fehler.append('Aufgabe %s fehlt in bausteine.txt' % k)
    ziele = [_feld(t) for t in seite['lernziele']]
    stehen = [z['text'] for z in daten['lernziele']]
    if ziele != stehen:
        fehler.append('Lernziele passen nicht zu p.goal der Seite (%d in der Seite, %d in bausteine.txt)'
                      % (len(ziele), len(stehen)))
    return fehler + pruefe_inhalt(daten, katalog, lehrplaene, mit_muster=False)


def pruefe_inhalt(daten, katalog=None, lehrplaene=None, mit_muster=True):
    """[Fehler] in Lernzielen und Zuordnungen, gleich ob aus bausteine.txt oder aus dem HTML: Kürzel stehen in
    data/lehrplan/, Muster im Katalog, Lernziele der Aufgaben gibt es."""
    fehler = []
    if mit_muster and katalog is not None:
        for a in daten['aufgaben']:
            if a['muster'] and a['muster'] not in katalog:
                fehler.append('Aufgabe %s: Muster "%s" steht nicht in muster.txt' % (a['kennung'], a['muster']))
    if lehrplaene is not None:
        for z in daten['lernziele']:
            for lp in z['lehrplan']:
                plan, _, kuerzel = lp.partition(':')
                if plan not in lehrplaene:
                    fehler.append('Lernziel %s: Lehrplan "%s" gibt es nicht in data/lehrplan/' % (z['lz'], plan))
                elif kuerzel not in {k for k, _ in lehrplaene[plan]['eintraege']}:
                    fehler.append('Lernziel %s: Kürzel "%s" steht nicht in %s.txt' % (z['lz'], kuerzel, plan))
    lz_namen = {z['lz'] for z in daten['lernziele']}
    for a in daten['aufgaben']:
        for lz in a['lz']:
            if lz not in lz_namen:
                fehler.append('Aufgabe %s: Lernziel %s gibt es nicht' % (a['kennung'], lz))
    return fehler


def html_zuordnung(seite):
    """Lernziele und Zuordnungen aus den Attributen der Seite (wie lese_bestand) oder None, wenn die Seite keine trägt."""
    aufgaben = [b for b in seite['bausteine'] if b['element'] == 'task']
    if not any(z['lz'] or z['lehrplan'] for z in seite.get('lernziele_html', ())) and \
            not any(b['muster'] or b['lz'] for b in aufgaben):
        return None
    return {
        'lernziele': [z for z in seite['lernziele_html'] if z['lz']],
        'aufgaben': [{'kennung': b['kennung'], 'titel': _feld(b['titel']), 'muster': b['muster'], 'lz': list(b['lz'])}
                     for b in aufgaben],
        'fehler': [],
    }


def pruefe_html(seite, katalog=None, lehrplaene=None):
    """[Fehler] einer Seite mit Attributen: jedes p.goal hat ein data-lz (lz1, lz2, …, keins doppelt), dazu pruefe_inhalt."""
    daten = html_zuordnung(seite)
    if daten is None:
        return []
    fehler, gesehen = [], set()
    for z in seite['lernziele_html']:
        if not z['lz']:
            fehler.append('Lernziel ohne data-lz (Zeile %d): "%s"' % (z['zeile'], z['text'][:60]))
        elif not _RX_LZ.match(z['lz']):
            fehler.append('Lernziel data-lz="%s" (Zeile %d): erwartet lz1, lz2, …' % (z['lz'], z['zeile']))
        elif z['lz'] in gesehen:
            fehler.append('Lernziel %s steht doppelt' % z['lz'])
        gesehen.add(z['lz'])
    return fehler + pruefe_inhalt(daten, katalog, lehrplaene)


def lehrplan_abdeckung(seiten, lehrplaene):
    """{lehrplan: [(Kürzel, Wortlaut, Lernziele, Aufgaben)]} für jeden Lehrplan, auf den eine Seite verweist."""
    zahl = {}   # (plan, kürzel) -> [Lernziele, Aufgaben]
    for s in seiten:
        bestand = s.get('bestand')
        if not bestand:
            continue
        je_lz = {}
        for b in s['bausteine']:
            for lz in b.get('lz', ()):
                je_lz[lz] = je_lz.get(lz, 0) + 1
        for z in bestand['lernziele']:
            for lp in z['lehrplan']:
                plan, _, k = lp.partition(':')
                e = zahl.setdefault((plan, k), [0, 0])
                e[0] += 1
                e[1] += je_lz.get(z['lz'], 0)
    out = {}
    for plan in sorted({p for p, _ in zahl}):
        if plan in lehrplaene:
            out[plan] = [(k, w) + tuple(zahl.get((plan, k), (0, 0))) for k, w in lehrplaene[plan]['eintraege']]
    return out


def bestand_einlesen(seite, pfad):
    """Muster und Lernziele aus quellen/bausteine.txt an die Bausteine der Seite hängen (falls vorhanden)."""
    bp = bestand_pfad(pfad)
    html = html_zuordnung(seite)
    seite['bestand'] = html
    seite['bestand_quelle'] = 'html' if html else ''
    seite['mischbetrieb'] = bool(html) and os.path.isfile(bp)
    if not os.path.isfile(bp):
        return seite
    seite['bestand_quelle'] = 'datei'
    daten = lese_bestand(bp)
    seite['bestand'] = daten
    je_kennung = {a['kennung']: a for a in daten['aufgaben']}
    for b in seite['bausteine']:
        a = je_kennung.get(b['kennung']) if b['element'] == 'task' else None
        if a:
            b['muster'] = a['muster']
            b['lz'] = list(a['lz'])
    return seite


def _offset(text, zeile, spalte):
    """Zeichenposition zu (Zeile ab 1, Spalte ab 0) wie HTMLParser.getpos()."""
    pos = 0
    for _ in range(zeile - 1):
        pos = text.index('\n', pos) + 1
    return pos + spalte


def einbetten(pfad, katalog=None, lehrplaene=None):
    """Zieht quellen/bausteine.txt als Attribute in die Seite und löscht die Datei. Liefert [Fehler] (leer: erledigt).
    p.goal bekommt data-lz (und data-lehrplan), jede Aufgabe mit Eintrag data-muster und data-lz. Setzt nie eine id."""
    bp = bestand_pfad(pfad)
    if not os.path.isfile(bp):
        return ['keine %s zur Seite' % os.path.relpath(bp, ROOT)]
    with open(pfad, encoding='utf-8', newline='') as f:
        text = f.read()
    seite = lese_seite(pfad, html_text=text)
    if html_zuordnung(seite):
        return ['Seite trägt schon Attribute (data-lz, data-lehrplan oder data-muster): kein Mischbetrieb, erst klären']
    daten = lese_bestand(bp)
    fe = [x for x in pruefe_bestand(seite, daten, katalog, lehrplaene) if 'Titel geändert' not in x]
    if fe:
        return fe
    einfuegen = []   # (Position, Attribut-Text, erwartete Klasse)
    for z, h in zip(daten['lernziele'], seite['lernziele_html']):
        attr = ' data-lz="%s"' % z['lz'] + (' data-lehrplan="%s"' % ' '.join(z['lehrplan']) if z['lehrplan'] else '')
        einfuegen.append((_offset(text, h['zeile'], h['spalte']), attr, 'goal'))
    je_kennung = {b['kennung']: b for b in seite['bausteine'] if b['element'] == 'task'}
    for a in daten['aufgaben']:
        attr = (' data-muster="%s"' % a['muster'] if a['muster'] else '') + \
               (' data-lz="%s"' % ' '.join(a['lz']) if a['lz'] else '')
        if attr:
            b = je_kennung[a['kennung']]
            einfuegen.append((_offset(text, b['zeile'], b['spalte']), attr, 'task'))
    neu = text
    for pos, attr, klasse in sorted(einfuegen, reverse=True):
        m = re.match(r'<[A-Za-z][A-Za-z0-9]*', neu[pos:])
        tag = re.match(r'<[^>]*>', neu[pos:])
        if not m or not tag or not re.search(r'class\s*=\s*"[^"]*\b%s\b' % klasse, tag.group(0)):
            return ['Stelle für %s nicht gefunden (Zeichen %d), nichts geändert' % (klasse, pos)]
        ende = pos + tag.end() - (2 if tag.group(0).endswith('/>') else 1)   # ans Ende des Tags: class bleibt vorn
        neu = neu[:ende].rstrip(' ') + attr + neu[ende:]
    probe = html_zuordnung(lese_seite(pfad, html_text=neu)) or {'lernziele': [], 'aufgaben': []}
    soll_lz = [(z['lz'], z['lehrplan']) for z in daten['lernziele']]
    ist_lz = [(z['lz'], z['lehrplan']) for z in probe['lernziele']]
    soll_a = {a['kennung']: (a['muster'], a['lz']) for a in daten['aufgaben']}
    ist_a = {a['kennung']: (a['muster'], a['lz']) for a in probe['aufgaben']}
    if soll_lz != ist_lz or soll_a != ist_a:
        return ['Probe nach dem Einbetten stimmt nicht mit bausteine.txt überein, nichts geändert']
    with open(pfad, 'w', encoding='utf-8', newline='') as f:
        f.write(neu)
    os.remove(bp)
    return []


# ---------------------------------------------------------------------------
# Rückmeldungen der Lehrkraft (Plan Bausteine auswertbar, E4)

URTEILE = {'super': 2, 'ok': 1, 'hakte': -2}   # Punkte je Urteil für die Stufe eines Musters
ALT_GEWICHT = 0.5                             # Rückmeldung zu einer älteren Hauptversion der Seite
BEWAEHRT = {'mind_rueckmeldungen': 3, 'mind_seiten': 2, 'mind_schnitt': 1.0}
_KOPF_RUECK = (
    '# Rückmeldungen der Lehrkraft zu dieser Seite (nie im Lernpaket, nie Namen). Schreibt: bausteine.py --rueckmeldung\n'
    '# Monat | Version der Seite | super/ok/hakte | Kennung der Aufgabe oder Muster | ein Satz\n'
)


def rueck_pfad(seite_pfad):
    """<Kapitel>/quellen/rueckmeldung.txt (weitere Seiten des Kapitels: rueckmeldung-<Seitenname>.txt)."""
    bp = bestand_pfad(seite_pfad)
    return os.path.join(os.path.dirname(bp), os.path.basename(bp).replace('bausteine', 'rueckmeldung', 1))


def lese_rueckmeldungen(pfad):
    """{'eintraege': [{monat, version, urteil, ziel, satz, zeile}], 'fehler': [...]}"""
    out = {'eintraege': [], 'fehler': []}
    if not os.path.isfile(pfad):
        return out
    with open(pfad, encoding='utf-8-sig') as f:
        for nr, roh in enumerate(f, 1):
            z = roh.strip()
            if not z or z.startswith('#'):
                continue
            t = [x.strip() for x in z.split('|', 4)]
            if len(t) < 4 or not re.match(r'^\d{4}-\d{2}$', t[0]) or not re.match(r'^[vV]\d+\.\d+$|^-$', t[1]) \
                    or t[2].lower() not in URTEILE or not t[3]:
                out['fehler'].append('Zeile %d: erwartet "JJJJ-MM | v1.3 | super/ok/hakte | a2-1 | Satz"' % nr)
                continue
            out['eintraege'].append({'monat': t[0], 'version': t[1].lower(), 'urteil': t[2].lower(), 'ziel': t[3],
                                     'satz': t[4] if len(t) > 4 else '', 'zeile': nr})
    return out


def _hauptversion(v):
    m = re.match(r'^v?(\d+)\.', v or '')
    return int(m.group(1)) if m else None


def seiten_version(pfad):
    """Version der Seite aus ihrer Änderungsliste (v3.12) oder '-'."""
    try:
        spec = importlib.util.spec_from_file_location(
            'version', os.path.join(ROOT, '.agents', 'skills', 'baue-lernpaket', 'scripts', 'version.py'))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        st = mod.lesen_stand(pfad)
    except Exception:
        st = None
    return 'v' + st['Version'] if st else '-'


def ziel_aufloesen(seite, ziel, katalog=None):
    """Kennung, Nummer ("2.1" aus "Aufgabe 2.1 - …") oder Muster-Kürzel zu (art, wert); art 'aufgabe', 'muster' oder ''."""
    aufgaben = [b for b in seite['bausteine'] if b['element'] == 'task']
    if any(b['kennung'] == ziel for b in aufgaben):
        return 'aufgabe', ziel
    if katalog and ziel.lower() in katalog:
        return 'muster', ziel.lower()
    nr = [b['kennung'] for b in aufgaben if re.match(r'^Aufgabe\s+%s\b(?![.\d])' % re.escape(ziel), b['titel'])]
    if len(nr) == 1:
        return 'aufgabe', nr[0]
    return '', ''


def pruefe_rueckmeldungen(seite, daten, katalog=None):
    fehler = list(daten['fehler'])
    for e in daten['eintraege']:
        art, _ = ziel_aufloesen(seite, e['ziel'], katalog)
        if not art or (art == 'aufgabe' and e['ziel'] not in {b['kennung'] for b in seite['bausteine']}):
            fehler.append('Rückmeldung Zeile %d: "%s" ist weder Kennung einer Aufgabe noch Muster aus muster.txt'
                          % (e['zeile'], e['ziel']))
    return fehler


def rueckmeldung_eintragen(pfad, urteil, ziel, satz='', monat=None, katalog=None):
    """Schreibt eine Zeile in quellen/rueckmeldung.txt. Liefert (Zeile, [Fehler])."""
    urteil = (urteil or '').lower()
    if urteil not in URTEILE:
        return '', ['Urteil "%s": erlaubt sind super, ok, hakte' % urteil]
    seite = bestand_einlesen(lese_seite(pfad), pfad)
    art, wert = ziel_aufloesen(seite, ziel.strip(), katalog)
    if not art:
        return '', ['Ziel "%s": keine Aufgabe (Kennung oder Nummer wie 2.1) und kein Muster aus muster.txt' % ziel]
    satz = _feld(satz)
    try:
        spec = importlib.util.spec_from_file_location('personendaten', os.path.join(HIER, 'personendaten.py'))
        pd = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(pd)
        pd_fehler, pd_warn = pd.text_funde(satz)
    except Exception:
        pd_fehler, pd_warn = [], []
    if pd_fehler or pd_warn:
        return '', ['Personendaten im Satz (datenschutz.md), nichts eingetragen: ' + '; '.join(pd_fehler + pd_warn)]
    zeile = '%s | %s | %s | %s | %s' % (monat or datetime.date.today().strftime('%Y-%m'), seiten_version(pfad),
                                        urteil, wert, satz)
    rp = rueck_pfad(pfad)
    os.makedirs(os.path.dirname(rp), exist_ok=True)
    neu = not os.path.isfile(rp)
    with open(rp, 'a', encoding='utf-8', newline='\n') as f:
        if neu:
            f.write(_KOPF_RUECK)
        f.write(zeile.rstrip() + '\n')
    return zeile, []


def muster_stufen(seiten, katalog=None):
    """Je Muster: Rückmeldungen, Seiten, Schnitt und Stufe (neu/erprobt/bewährt); dazu die Aufgaben, die hakten."""
    je_muster = {m: {'n': 0, 'gewicht': 0.0, 'punkte': 0.0, 'seiten': set()} for m in (katalog or [])}
    hakte = []
    for s in seiten:
        rp = rueck_pfad(s['pfad'] if os.path.isabs(s['pfad']) else os.path.join(ROOT, s['pfad']))
        daten = lese_rueckmeldungen(rp)
        if not daten['eintraege']:
            continue
        aktuell = _hauptversion(seiten_version(os.path.join(ROOT, s['pfad'])))
        muster_von = {b['kennung']: b.get('muster', '') for b in s['bausteine'] if b['element'] == 'task'}
        titel_von = {b['kennung']: b['titel'] for b in s['bausteine'] if b['element'] == 'task'}
        for e in daten['eintraege']:
            art, wert = ziel_aufloesen(s, e['ziel'], katalog)
            muster = wert if art == 'muster' else muster_von.get(wert, '')
            hv = _hauptversion(e['version'])
            gew = ALT_GEWICHT if (aktuell is not None and hv is not None and hv < aktuell) else 1.0
            if art == 'aufgabe' and e['urteil'] == 'hakte':
                hakte.append({'pfad': s['pfad'], 'kennung': wert, 'titel': titel_von.get(wert, ''), 'monat': e['monat'],
                              'version': e['version'], 'satz': e['satz'], 'alt': gew < 1})
            if not muster:
                continue
            m = je_muster.setdefault(muster, {'n': 0, 'gewicht': 0.0, 'punkte': 0.0, 'seiten': set()})
            m['n'] += 1
            m['gewicht'] += gew
            m['punkte'] += gew * URTEILE[e['urteil']]
            m['seiten'].add(s['pfad'])
    out = {}
    for name, m in je_muster.items():
        schnitt = m['punkte'] / m['gewicht'] if m['gewicht'] else None
        if not m['n']:
            stufe = 'neu'
        elif (m['n'] >= BEWAEHRT['mind_rueckmeldungen'] and len(m['seiten']) >= BEWAEHRT['mind_seiten']
              and schnitt >= BEWAEHRT['mind_schnitt']):
            stufe = 'bewährt'
        else:
            stufe = 'erprobt'
        out[name] = {'stufe': stufe, 'rueckmeldungen': m['n'], 'seiten': len(m['seiten']),
                     'schnitt': round(schnitt, 2) if schnitt is not None else None}
    return {'muster': out, 'hakte': hakte}


# ---------------------------------------------------------------------------
# Modi: --suche, --stand, --statistik

def filtere_bausteine(seiten, fach=None, klasse=None, rolle=None, typ=None, form=None,
                      niveau=None, ort=None, afb=None, wertung=None, thema=None,
                      text=None, max_min=None, muster=None):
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
    f_muster = muster.strip().lower() if muster else None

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
            if f_muster and b.get('muster', '') != f_muster:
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
    if b.get('muster'):
        merkmale.append('Muster: %s' % b['muster'])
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
        'muster': {},
        'aufgaben_mit_zuordnung': 0,
        'aufgaben_ohne_lernziel': 0,
        'lernziele_ohne_aufgabe': [],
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

    bestand = s.get('bestand')
    if bestand:
        genutzt = set()
        for b in s['bausteine']:
            if b['element'] != 'task':
                continue
            st['aufgaben_mit_zuordnung'] += 1
            m = b.get('muster') or '(keines)'
            st['muster'][m] = st['muster'].get(m, 0) + 1
            genutzt.update(b.get('lz', ()))
            if not b.get('lz'):
                st['aufgaben_ohne_lernziel'] += 1
        st['lernziele_ohne_aufgabe'] = ['%s %s' % (s['pfad'], z['lz']) for z in bestand['lernziele']
                                        if z['lz'] not in genutzt]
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
        for k, v in st['muster'].items():
            ges['muster'][k] = ges['muster'].get(k, 0) + v
        ges['aufgaben_mit_zuordnung'] += st['aufgaben_mit_zuordnung']
        ges['aufgaben_ohne_lernziel'] += st['aufgaben_ohne_lernziel']
        ges['lernziele_ohne_aufgabe'].extend(st['lernziele_ohne_aufgabe'])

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
    if st['aufgaben_mit_zuordnung']:
        teile = ['%s: %d' % (k, v) for k, v in sorted(st['muster'].items(), key=lambda kv: (-kv[1], kv[0]))]
        print('  Muster (bausteine.txt, %d Aufgaben): %s' % (st['aufgaben_mit_zuordnung'], ', '.join(teile)))
        print('  Aufgaben ohne Lernziel: %d · Lernziele ohne Aufgabe: %d' % (
            st['aufgaben_ohne_lernziel'], len(st['lernziele_ohne_aufgabe'])))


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
    modus.add_argument('--bestand', action='store_true', help='quellen/bausteine.txt gegen die Seiten prüfen (E0)')
    modus.add_argument('--lehrplan', action='store_true', help='Abdeckung der Kompetenzerwartungen je Lehrplan (aus bausteine.txt)')
    modus.add_argument('--rueckmeldung', action='store_true',
                       help='Rückmeldung der Lehrkraft zu einer Seite eintragen (mit --urteil, --ziel, --satz; E4)')
    modus.add_argument('--stufen', action='store_true', help='Stufe je Muster aus den Rückmeldungen und Aufgaben, die hakten')
    ap.add_argument('--urteil', help='mit --rueckmeldung: super, ok oder hakte')
    ap.add_argument('--ziel', help='mit --rueckmeldung: Aufgabe (2.1 oder Kennung a2-1) oder Muster-Kürzel')
    ap.add_argument('--satz', default='', help='mit --rueckmeldung: ein Satz, nie Namen')
    modus.add_argument('--einbetten', action='store_true',
                       help='bausteine.txt der genannten Seiten als Attribute ins HTML ziehen und die Datei löschen (E1)')
    ap.add_argument('--anlegen', action='store_true', help='mit --bestand: fehlende quellen/bausteine.txt als Gerüst schreiben')
    ap.add_argument('--muster', help='Filter nach Aufgabenmuster aus muster.txt (z. B. fehlersuche)')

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

    if a.anlegen and not a.bestand:
        print('FEHLER: --anlegen nur zusammen mit --bestand.', file=sys.stderr)
        return 2

    if a.rueckmeldung:
        if len(dateien) != 1 or not a.urteil or not a.ziel:
            print('FEHLER: --rueckmeldung braucht genau eine Seite, --urteil und --ziel', file=sys.stderr)
            return 2
        zeile, fe = rueckmeldung_eintragen(dateien[0], a.urteil, a.ziel, a.satz, katalog=lese_muster_katalog())
        for x in fe:
            print('FEHLER: ' + x, file=sys.stderr)
        if not fe:
            print('eingetragen in %s:\n  %s' % (_norm_pfad(rueck_pfad(dateien[0])), zeile))
        return 1 if fe else 0

    if a.einbetten:
        if not a.pfade:
            print('FEHLER: --einbetten braucht die Seite(n), z. B. Unterricht/<…>/index.html', file=sys.stderr)
            return 2
        katalog, lehrplaene, rc = lese_muster_katalog(), lese_lehrplaene(), 0
        for p in dateien:
            fe = einbetten(p, katalog, lehrplaene)
            rc = rc or (1 if fe else 0)
            print('%-8s %s' % ('FEHLER' if fe else 'ok', _norm_pfad(p)))
            for x in fe:
                print('         %s' % x)
        return rc

    seiten = [bestand_einlesen(lese_seite(p), p) for p in dateien]

    if a.bestand:
        katalog = lese_muster_katalog()
        lehrplaene = lese_lehrplaene()
        bericht, rc = [], 0
        for p, st in zip(dateien, seiten):
            if os.path.basename(os.path.dirname(os.path.abspath(p))) == 'quellen':
                continue   # Quellmaterial im Kapitel (z. B. quellen/lpDim.svg.html), keine Seite
            bp = bestand_pfad(p)
            if st.get('mischbetrieb'):
                rc = 1
                bericht.append({'pfad': st['pfad'], 'status': 'FEHLER', 'fehler': [
                    'Mischbetrieb: Seite trägt Attribute und hat %s; mit --einbetten zusammenführen' % os.path.basename(bp)]})
                continue
            fe_r = pruefe_rueckmeldungen(st, lese_rueckmeldungen(rueck_pfad(p)), katalog)
            if st['bestand_quelle'] == 'html':
                fe = pruefe_html(st, katalog, lehrplaene) + fe_r
                rc = rc or (1 if fe else 0)
                bericht.append({'pfad': st['pfad'], 'status': 'FEHLER' if fe else 'html', 'fehler': fe})
                continue
            if st['bestand'] is None:
                if a.anlegen:
                    schreibe_bestand(bp, geruest_bestand(st))
                    bericht.append({'pfad': st['pfad'], 'status': 'angelegt', 'fehler': []})
                else:
                    bericht.append({'pfad': st['pfad'], 'status': 'fehlt', 'fehler': []})
                continue
            fe = pruefe_bestand(st, st['bestand'], katalog, lehrplaene) + fe_r
            rc = rc or (1 if fe else 0)
            bericht.append({'pfad': st['pfad'], 'status': 'FEHLER' if fe else 'ok', 'fehler': fe})
        if a.json:
            print(json.dumps(bericht, ensure_ascii=False, indent=2))
            return rc
        for e in bericht:
            print('%-8s %s' % (e['status'], e['pfad']))
            for x in e['fehler']:
                print('         %s' % x)
        if katalog is None:
            print('Hinweis: muster.txt fehlt noch, Muster werden nicht gegen den Katalog geprüft.')
        return rc

    if a.stufen:
        st = muster_stufen(seiten, lese_muster_katalog())
        if a.json:
            print(json.dumps(st, ensure_ascii=False, indent=2))
            return 0
        print('Muster (Stufe aus Rückmeldungen; bewährt: mind. %d Rückmeldungen von %d Seiten, Schnitt ab "ok"):'
              % (BEWAEHRT['mind_rueckmeldungen'], BEWAEHRT['mind_seiten']))
        for name, m in sorted(st['muster'].items(), key=lambda x: (x[1]['stufe'] != 'bewährt', -x[1]['rueckmeldungen'], x[0])):
            print('  %-24s %-8s %2d Rückm. %d Seiten%s' % (name, m['stufe'], m['rueckmeldungen'], m['seiten'],
                  '' if m['schnitt'] is None else ', Schnitt %+.1f' % m['schnitt']))
        if st['hakte']:
            print('Aufgaben, die hakten:')
            for h in st['hakte']:
                print('  %s %s %s (%s %s%s): %s' % (h['pfad'], h['kennung'], h['titel'], h['monat'], h['version'],
                      ', ältere Fassung' if h['alt'] else '', h['satz']))
        return 0

    if a.lehrplan:
        abd = lehrplan_abdeckung(seiten, lese_lehrplaene())
        if a.json:
            print(json.dumps(abd, ensure_ascii=False, indent=2))
            return 0
        if not abd:
            print('Keine Seite verweist auf einen Lehrplan (quellen/bausteine.txt, Spalte Lehrplankürzel).')
            return 0
        for plan, zeilen in abd.items():
            gedeckt = sum(1 for z in zeilen if z[2])
            print('%s: %d von %d Kompetenzerwartungen mit Lernziel, %d davon mit prüfender Aufgabe' % (
                plan, gedeckt, len(zeilen), sum(1 for z in zeilen if z[3])))
            for k, w, n_lz, n_auf in zeilen:
                marke = 'fehlt ' if not n_lz else ('o. Aufg' if not n_auf else '%2d LZ %2d A' % (n_lz, n_auf))
                print('  %-10s %-10s %s' % (k, marke, w[:90] + ('…' if len(w) > 90 else '')))
        return 0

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
        muster=a.muster,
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
