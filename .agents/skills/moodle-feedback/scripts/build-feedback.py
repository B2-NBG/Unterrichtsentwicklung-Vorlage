"""
build-feedback.py - prüft eine Moodle-Feedback-XML (mod/feedback, VERSION="200701") und erzeugt die
Offline-Vorschau und Importanleitung index.html aus templates/feedback-anleitung.html.

Aufruf:
  python .agents/skills/moodle-feedback/scripts/build-feedback.py <Ordner>/Feedback-<Thema>.xml [--thema "<Thema>"]
  python .agents/skills/moodle-feedback/scripts/build-feedback.py --pruefen <Ordner>/Feedback-<Thema>.xml

Nur Python-Standardbibliothek (Windows und Mac, ab Python 3.9).
"""
import argparse
import html
import os
import re
import sys
import xml.etree.ElementTree as ET

HERE = os.path.dirname(os.path.abspath(__file__))
TEMPLATE = os.path.join(os.path.dirname(HERE), 'templates', 'feedback-anleitung.html')

ERLAUBTE_TYPEN = {
    'label': 'Hinweistext',
    'multichoicerated': 'Skalenfrage (bewertet)',
    'multichoice': 'Auswahlfrage',
    'textfield': 'Kurze Textantwort',
    'textarea': 'Freitext',
    'numeric': 'Zahlenwert',
    'info': 'Info-Feld',
    'pagebreak': 'Seitenumbruch',
}

VERBOTENE_PERSONENDATEN = re.compile(
    r'\b(vorname|nachname|familienname|geburtsdatum|e-?mail-?adresse|telefonnummer|handynummer|matrikelnummer)\b',
    re.I,
)


def _text(el, tag):
    kind = el.find(tag)
    return (kind.text or '') if kind is not None else ''


def _parse_choice_presentation(pres, rated=False):
    """Zerlegt Moodle-Feedback-PRESENTATION für multichoice / multichoicerated.
    Rückgabe: (modus, waagerecht, [(wert_oder_None, label), ...], fehler_liste)."""
    fehler = []
    s = pres.strip()
    m = re.match(r'^([rcd])>>>>>(.*)$', s, re.S)
    if not m:
        return 'r', False, [], ['PRESENTATION muss mit r>>>>>, c>>>>> oder d>>>>> beginnen.']
    modus, rest = m.group(1), m.group(2)
    waagerecht = False
    if rest.endswith('<<<<<1'):
        waagerecht = True
        rest = rest[:-6]
    roh_optionen = [o.strip() for o in rest.split('|') if o.strip()]
    if len(roh_optionen) < 2:
        fehler.append('Mindestens zwei Antwortoptionen nötig.')
    optionen = []
    for opt in roh_optionen:
        if rated:
            if '####' not in opt:
                fehler.append('Option "%s" braucht "<Wert>####<Text>" bei multichoicerated.' % opt)
                continue
            wert, label = opt.split('####', 1)
            wert, label = wert.strip(), label.strip()
            if not re.match(r'^-?\d+$', wert):
                fehler.append('Skalenwert "%s" muss eine ganze Zahl sein.' % wert)
            if not label:
                fehler.append('Skalenoption mit Wert "%s" hat keinen Text.' % wert)
            optionen.append((wert, label))
        else:
            optionen.append((None, opt))
    return modus, waagerecht, optionen, fehler


def pruefe_xml(xml_pfad):
    """Liest und prüft eine Moodle-Feedback-XML. Rückgabe: (items, fehler)."""
    fehler = []
    if not os.path.isfile(xml_pfad):
        return [], ['Datei nicht gefunden: %s' % xml_pfad]
    try:
        tree = ET.parse(xml_pfad)
    except ET.ParseError as e:
        return [], ['XML-Fehler: %s' % e]
    root = tree.getroot()
    if root.tag != 'FEEDBACK':
        return [], ['Wurzelelement muss <FEEDBACK> sein (gefunden: <%s>).' % root.tag]
    if root.attrib.get('VERSION', '').strip() != '200701':
        fehler.append('Attribut VERSION sollte "200701" sein (gefunden: "%s").' % root.attrib.get('VERSION', ''))
    items_el = root.find('ITEMS')
    if items_el is None:
        return [], fehler + ['Element <ITEMS> fehlt.']

    items = []
    gesehene_labels = set()
    for idx, el in enumerate(items_el.findall('ITEM'), 1):
        typ = (el.attrib.get('TYPE') or '').strip()
        req = (el.attrib.get('REQUIRED') or '0').strip()
        if typ not in ERLAUBTE_TYPEN:
            fehler.append('Element %d: unbekannter TYPE "%s".' % (idx, typ))
            continue
        if req not in ('0', '1'):
            fehler.append('Element %d: REQUIRED muss "0" oder "1" sein.' % idx)
        itemtext = _text(el, 'ITEMTEXT').strip()
        itemlabel = _text(el, 'ITEMLABEL').strip()
        pres = _text(el, 'PRESENTATION').strip()

        if typ not in ('label', 'pagebreak') and not itemtext:
            fehler.append('Element %d (%s): ITEMTEXT darf nicht leer sein.' % (idx, typ))
        if typ == 'label' and not pres:
            fehler.append('Element %d (label): PRESENTATION darf nicht leer sein.' % idx)

        prueftext = itemtext + ' ' + pres
        m_dat = VERBOTENE_PERSONENDATEN.search(prueftext)
        if m_dat:
            fehler.append('Element %d: mögliche Abfrage personenbezogener Daten ("%s") – Feedback-Bögen bleiben anonym.' % (idx, m_dat.group(0)))
        if re.search(r'https?://', pres, re.I) and re.search(r'<img|<script|<link', pres, re.I):
            fehler.append('Element %d: keine externen Bilder/Skripte in PRESENTATION.' % idx)

        if itemlabel:
            if itemlabel in gesehene_labels:
                fehler.append('Element %d: ITEMLABEL "%s" ist doppelt.' % (idx, itemlabel))
            gesehene_labels.add(itemlabel)

        parsed = {'typ': typ, 'required': req == '1', 'text': itemtext, 'label': itemlabel, 'pres': pres}
        if typ in ('multichoice', 'multichoicerated'):
            modus, waag, opts, f = _parse_choice_presentation(pres, rated=(typ == 'multichoicerated'))
            fehler.extend('Element %d: %s' % (idx, x) for x in f)
            parsed.update({'modus': modus, 'waagerecht': waag, 'optionen': opts})
        elif typ in ('textfield', 'textarea'):
            if not re.match(r'^\d+\|\d+$', pres):
                fehler.append('Element %d (%s): PRESENTATION muss "<Zahl>|<Zahl>" sein (gefunden: "%s").' % (idx, typ, pres))
        elif typ == 'numeric':
            if not re.match(r'^-?\d*\|-?\d*$', pres):
                fehler.append('Element %d (numeric): PRESENTATION muss "<Min>|<Max>" sein (gefunden: "%s").' % (idx, pres))

        items.append(parsed)

    fragen = [it for it in items if it['typ'] not in ('label', 'pagebreak')]
    if not fragen:
        fehler.append('Die Datei enthält keine Fragen.')
    return items, fehler


def _render_item(it, nr):
    typ = it['typ']
    if typ == 'pagebreak':
        return '<div class="pagebreak">Seitenumbruch</div>'
    if typ == 'label':
        # Einfaches sicheres HTML (h3, p, strong, em, br) beibehalten, sonst escapen
        sicher = re.sub(r'<(?!/?(?:h3|h4|p|strong|em|br|ul|ol|li)\b)[^>]+>', '', it['pres'])
        return '<div class="q q-label">%s</div>' % sicher

    req_html = '<span class="req" title="Pflichtfrage">*</span>' if it['required'] else ''
    head = (
        '<div class="q-head">'
        '<span class="q-nr">Frage %d</span>'
        '<span class="q-text">%s%s</span>'
        '<span class="q-typ">%s</span>'
        '</div>'
    ) % (nr, html.escape(it['text']), req_html, html.escape(ERLAUBTE_TYPEN[typ]))

    body = ''
    if typ in ('multichoice', 'multichoicerated'):
        modus = it.get('modus', 'r')
        opts = it.get('optionen', [])
        if modus == 'd':
            opt_tags = ''.join('<option>%s</option>' % html.escape(lbl) for _, lbl in opts)
            body = '<select class="mock-input" disabled><option>Bitte wählen …</option>%s</select>' % opt_tags
        else:
            itype = 'checkbox' if modus == 'c' else 'radio'
            cls = 'opts horiz' if it.get('waagerecht') else 'opts'
            teile = []
            for wert, lbl in opts:
                w_html = '<span class="val">%s</span>' % html.escape(wert) if wert is not None else ''
                teile.append('<label class="opt"><input type="%s" disabled> %s%s</label>' % (itype, w_html, html.escape(lbl)))
            body = '<div class="%s">%s</div>' % (cls, ''.join(teile))
    elif typ == 'textfield':
        body = '<input type="text" class="mock-input" placeholder="Kurze Antwort …" disabled>'
    elif typ == 'textarea':
        body = '<textarea class="mock-area" placeholder="Freitext-Antwort …" disabled></textarea>'
    elif typ == 'numeric':
        body = '<input type="number" class="mock-input" placeholder="Zahl (%s)" disabled>' % html.escape(it['pres'].replace('|', ' bis '))
    else:
        body = '<div class="opt">(%s)</div>' % html.escape(it['pres'] or typ)

    return '<div class="q">%s%s</div>' % (head, body)


def thema_aus_pfad(xml_pfad):
    base = os.path.splitext(os.path.basename(xml_pfad))[0]
    if base.startswith('Feedback-'):
        base = base[len('Feedback-'):]
    return base.replace('-', ' ')


def baue_anleitung(xml_pfad, items, thema=None):
    with open(TEMPLATE, encoding='utf-8') as f:
        tpl = f.read()
    name = 'Feedback - %s' % (thema or thema_aus_pfad(xml_pfad))
    xml_name = os.path.basename(xml_pfad)

    fragen_html = []
    frage_nr = 0
    pflicht = 0
    skalen = 0
    freitexte = 0
    seiten = 1
    for it in items:
        if it['typ'] == 'pagebreak':
            seiten += 1
            fragen_html.append(_render_item(it, 0))
        elif it['typ'] == 'label':
            fragen_html.append(_render_item(it, 0))
        else:
            frage_nr += 1
            if it['required']:
                pflicht += 1
            if it['typ'] == 'multichoicerated':
                skalen += 1
            if it['typ'] in ('textfield', 'textarea'):
                freitexte += 1
            fragen_html.append(_render_item(it, frage_nr))

    stats = ''.join([
        '<div class="stat"><strong>%d</strong> Fragen (%d Pflicht)</div>' % (frage_nr, pflicht),
        '<div class="stat"><strong>%d</strong> Skalenfragen</div>' % skalen,
        '<div class="stat"><strong>%d</strong> Freitextfelder</div>' % freitexte,
        '<div class="stat"><strong>%d</strong> Seite(n)</div>' % seiten,
    ])

    seite = (
        tpl.replace('{{NAME}}', html.escape(name))
        .replace('{{XML}}', html.escape(xml_name))
        .replace('{{ANZAHL_FRAGEN}}', str(frage_nr))
        .replace('{{STATS}}', stats)
        .replace('{{FRAGEN}}', '\n    '.join(fragen_html))
    )
    ziel = os.path.join(os.path.dirname(os.path.abspath(xml_pfad)), 'index.html')
    with open(ziel, 'w', encoding='utf-8', newline='\n') as f:
        f.write(seite)
    return ziel, frage_nr


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    ap = argparse.ArgumentParser(description='Prüft Moodle-Feedback-XML und erzeugt Vorschau/Anleitung index.html.')
    ap.add_argument('xml', nargs='?', help='Pfad zur Feedback-<Thema>.xml')
    ap.add_argument('--thema', help='Titel des Feedback-Bogens (mit Umlauten und Leerzeichen)')
    ap.add_argument('--pruefen', metavar='XML', help='Nur prüfen, keine index.html schreiben')
    args = ap.parse_args()

    pfad = args.pruefen or args.xml
    if not pfad:
        ap.error('Bitte eine XML-Datei angeben.')

    items, fehler = pruefe_xml(pfad)
    if fehler:
        print('FEHLER in %s:' % pfad)
        for f in fehler:
            print('  - %s' % f)
        return 1

    if args.pruefen:
        anz = sum(1 for it in items if it['typ'] not in ('label', 'pagebreak'))
        print('OK: %s (%d Fragen, %d Elemente gesamt).' % (pfad, anz, len(items)))
        return 0

    ziel, anz = baue_anleitung(pfad, items, thema=args.thema)
    print('OK: %s geprüft (%d Fragen) -> %s erzeugt.' % (pfad, anz, ziel))
    return 0


if __name__ == '__main__':
    sys.exit(main())
