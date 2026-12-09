"""
herkunft.py - Herkunft und Lizenz von Seiten und Bildern im Unterrichtsmaterial (quellen.md, Ampel).

Jedes Thema hat `<Thema>/quellen/herkunft.txt` (kommt nie ins Paket), eine Zeile je Inhalt, `#` leitet Kommentare ein:
  Datei | Quelle | Lizenz | Ampel
  Seite | Aufgabenblatt der Lehrkraft (eigenes Material), mit KI neu formuliert | eigenes Werk | grün
  abb-*.svg | selbst gezeichnet mit KI (Bauskript quellen/zeichnungen.py) | eigenes Werk | grün
  fraese.jpg | Wikimedia Commons, "Fräsmaschine", Erika Beispiel, https://… | CC BY-SA 4.0 | grün
`Seite` steht für den Text der Seite, Dateinamen beziehen sich auf `bilder/` (auch mit `*`). Ampel: grün, gelb, rot
(gelb und rot dürfen nicht in Seiten unter Unterricht/, gelb nur gedruckt oder direkt im Kurs der Klasse).

Aufruf im Projektordner (am Mac python3 statt python):
  python .agents/gemeinsam/scripts/herkunft.py "<Thema-Ordner>"            Herkunft eines Themas prüfen
  python .agents/gemeinsam/scripts/herkunft.py --anlegen "<Thema-Ordner>"  herkunft.txt anlegen oder um fehlende
                                                                           Bilder ergänzen (Felder mit ? ausfüllen)
  python .agents/gemeinsam/scripts/herkunft.py --inventur [Ordner]         Bestandsaufnahme (Standard: Unterricht/):
      je Fach Bilder mit und ohne Herkunft, gelbe und rote Einträge, doppelte Bilder (Prüfsumme), Copyright in den
      Metadaten, verdächtige Dateinamen (Scan, Seite, Stock, Verlag) und Verlagshinweise im Text der Seiten.

Geprüft wird in seite-pruefen.py (jede Seite) und pruefen.py (geänderte Bilder und herkunft.txt):
  Fehler: neue Seite (noch nicht committet) ohne herkunft.txt; mit herkunft.txt: Bild ohne Zeile, Zeile ohne Seite,
          leere oder ? Felder, rote und gelbe Einträge (Lernpakete sind über Links für alle erreichbar), CC BY ohne
          sichtbare Lizenzangabe auf der Seite.
  Hinweis: Seite aus dem Bestand ohne herkunft.txt, Zeile ohne Datei.
Nur Python-Standardbibliothek.
"""
import fnmatch
import hashlib
import os
import re
import subprocess
import sys

HIER = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HIER)))
DATEI = os.path.join('quellen', 'herkunft.txt')
KOPF = ('# Herkunft der Inhalte dieser Seite (quellen.md). Eine Zeile je Inhalt: Datei | Quelle | Lizenz | Ampel\n'
        '# Ampel: grün (eigenes Werk, auch mit KI, gemeinfrei, CC0, CC BY mit Angabe auf der Seite); gelb (§ 60a UrhG)\n'
        '# und rot gehören nicht in die Seite. "Seite" = der Text der Seite, Dateien liegen in bilder/.\n')
AMPEL = {'grün': 'grün', 'gruen': 'grün', 'gelb': 'gelb', 'rot': 'rot'}
RX_CC_BY = re.compile(r'(?i)\bCC[\s-]?BY\b')
OFFEN = ('', '?', '??', '-')

# Bestandsaufnahme: Hinweise auf fremde Bilder und Verlagsmaterial
RX_VERDACHT_NAME = re.compile(r'(?i)scan|seite[-_ ]?\d|page[-_ ]?\d|s\d{2,3}\b|buch|verlag|europa|westermann|cornelsen|'
                              r'klett|handwerk[-_]?technik|holland|shutterstock|istock|adobestock|stock|getty|fotolia|'
                              r'depositphotos|alamy|dreamstime|pixabay|unsplash|pexels|freepik|wikimedia|commons|'
                              r'google|pinterest|bildschirmfoto|screenshot|whatsapp|img[-_]\d{4}|dsc[-_]?\d{3}')
RX_VERDACHT_TEXT = re.compile(r'(?i)©|\(c\)\s*(?:19|20)\d{2}|\bISBN\b|alle rechte vorbehalten|quelle\s*:\s*(?:www\.|https?://)|'
                              r'europa[- ]lehrmittel|westermann|cornelsen|\bklett\b|handwerk und technik|holland\s*\+\s*josenhans|'
                              r'bildungsverlag|christiani|\bstam\b|vogel[- ]verlag|gehlen|kieser|c\.\s?c\.\s?buchner|winklers|'
                              r'feldhaus|verlag\s+(?:dr\.|europa|handwerk)')
RX_META_RECHTE = (re.compile(rb'(?s)<(dc:rights|photoshop:Credit|photoshop:Source|xmpRights:WebStatement)>(.*?)</\1>'),)
IPTC_RECHTE = {b'\x1c\x02\x74': 'IPTC Copyright', b'\x1c\x02\x6e': 'IPTC Credit', b'\x1c\x02\x73': 'IPTC Source'}
BILD_ENDUNGEN = ('.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp')


def _git(*args):
    try:
        r = subprocess.run(('git', '-C', ROOT) + args, capture_output=True, text=True, encoding='utf-8', timeout=30)
        return r.returncode, r.stdout
    except (OSError, subprocess.SubprocessError):
        return 1, ''


def committet(pfad):
    """True, wenn die Datei im letzten Commit liegt; ohne Git ebenfalls True (dann gilt der Bestand, nur Hinweise)."""
    rel = os.path.relpath(os.path.abspath(pfad), ROOT).replace(os.sep, '/')
    code, out = _git('ls-tree', '--name-only', 'HEAD', '--', rel)
    return code != 0 or bool(out.strip())


def bilder(thema):
    """Dateinamen in <Thema>/bilder/ (sortiert)."""
    d = os.path.join(thema, 'bilder')
    return sorted(n for n in os.listdir(d) if os.path.isfile(os.path.join(d, n))) if os.path.isdir(d) else []


def eintraege(thema):
    """None ohne herkunft.txt, sonst [(Zeilennummer, Datei, Quelle, Lizenz, Ampel oder None, Fehlertext oder '')]."""
    pfad = os.path.join(thema, DATEI)
    if not os.path.isfile(pfad):
        return None
    out = []
    with open(pfad, encoding='utf-8', errors='replace') as f:
        for nr, zeile in enumerate(f, 1):
            zeile = zeile.split('#', 1)[0].strip() if zeile.lstrip().startswith('#') else zeile.strip()
            if not zeile:
                continue
            teile = [t.strip() for t in zeile.split('|')]
            if len(teile) != 4:
                out.append((nr, teile[0], '', '', None, 'braucht 4 Felder: Datei | Quelle | Lizenz | Ampel'))
                continue
            datei, quelle, lizenz, ampel = teile
            datei = datei[len('bilder/'):] if datei.lower().startswith('bilder/') else datei
            fehler = ''
            if quelle in OFFEN or lizenz in OFFEN:
                fehler = 'Quelle oder Lizenz fehlt'
            elif ampel.lower() not in AMPEL:
                fehler = 'Ampel fehlt (grün, gelb oder rot)'
            out.append((nr, datei, quelle, lizenz, AMPEL.get(ampel.lower()), fehler))
    return out


def _passt(datei, name):
    return datei.lower() == name.lower() or (any(c in datei for c in '*?[') and fnmatch.fnmatch(name.lower(), datei.lower()))


def thema_funde(thema, neu=False, seitentext=None):
    """([Fehler], [Hinweise]) für ein Thema. neu: Die Seite ist noch nicht committet (dann ist herkunft.txt Pflicht).
    seitentext: sichtbarer Text der gebauten Seite für die Prüfung der CC-BY-Angabe (None: nicht prüfen)."""
    fehler, hinweise = [], []
    namen = bilder(thema)
    liste = eintraege(thema)
    if liste is None:
        anlegen = 'python .agents/gemeinsam/scripts/herkunft.py --anlegen "%s"' % os.path.relpath(thema, ROOT).replace(os.sep, '/')
        if neu:
            fehler.append('quellen/herkunft.txt fehlt: Herkunft von Seite und Bildern eintragen (%s, dann ausfüllen)' % anlegen)
        else:
            hinweise.append('Herkunft fehlt (Bestand, %d Bilder): bei Gelegenheit nachtragen mit %s' % (len(namen), anlegen))
        return fehler, hinweise
    for nr, datei, quelle, lizenz, ampel, f in liste:
        if f:
            fehler.append('herkunft.txt Zeile %d (%s): %s' % (nr, datei, f))
        elif ampel == 'rot':
            fehler.append('herkunft.txt Zeile %d (%s): rot, darf nicht verwendet werden (entfernen, neu zeichnen oder '
                          'frei lizenzierten Ersatz suchen)' % (nr, datei))
        elif ampel == 'gelb':
            fehler.append('herkunft.txt Zeile %d (%s): gelb (%s) gehört nicht in ein Lernpaket, es ist über einen Link für '
                          'alle erreichbar. Neu schreiben oder neu zeichnen; den Auszug lädt die Lehrkraft selbst in den '
                          'Kurs ihrer Klasse' % (nr, datei, lizenz))
        if (not f and seitentext is not None and RX_CC_BY.search(lizenz) and not RX_CC_BY.search(seitentext)
                and (datei.lower() == 'seite' or any(_passt(datei, n) for n in namen))):
            fehler.append('herkunft.txt Zeile %d (%s): %s verlangt eine sichtbare Angabe auf der Seite (Titel, Urheberin '
                          'oder Urheber, Lizenz mit Link, z. B. als Bildunterschrift)' % (nr, datei, lizenz))
        if datei.lower() != 'seite' and not any(_passt(datei, n) for n in namen):
            hinweise.append('herkunft.txt Zeile %d: %s gibt es nicht in bilder/ (Zeile löschen?)' % (nr, datei))
    if not any(d.lower() == 'seite' for _, d, *_ in liste):
        fehler.append('herkunft.txt: Zeile "Seite | … | … | …" fehlt (woher stammt der Text?)')
    ohne = [n for n in namen if not any(_passt(d, n) for _, d, *_ in liste)]
    if ohne:
        fehler.append('Bild ohne Herkunft in quellen/herkunft.txt: %s' % ', '.join(ohne[:8])
                      + (' und %d weitere' % (len(ohne) - 8) if len(ohne) > 8 else ''))
    return fehler, hinweise


def thema_von(rel):
    """Themenordner (Unterricht/K/F/A/T) zu einem Pfad im Projekt, sonst None."""
    t = rel.replace(os.sep, '/').split('/')
    return '/'.join(t[:5]) if len(t) >= 6 and t[0] == 'Unterricht' else None


def pruefen(root, dateien):
    """Für pruefen.py: ([Fehler], [Warnungen]) für Themen mit geänderten Bildern oder geänderter herkunft.txt."""
    themen = set()
    for rel in dateien:
        t = thema_von(rel)
        rest = rel.replace(os.sep, '/')[len(t) + 1:] if t else ''
        if t and (rest.startswith('bilder/') or rest == 'quellen/herkunft.txt') and os.path.isdir(os.path.join(root, t)):
            themen.add(t)
    fehler, warnungen = [], []
    for t in sorted(themen):
        f, h = thema_funde(os.path.join(root, t))
        fehler += ['%s: %s (quellen.md)' % (t, x) for x in f]
        warnungen += ['%s: %s (quellen.md)' % (t, x) for x in h if x.startswith('Herkunft fehlt')]
    return fehler, warnungen


def anlegen(thema):
    """Legt herkunft.txt an oder ergänzt fehlende Bilder (Felder mit ?). Rückgabe: Anzahl neuer Zeilen."""
    liste = eintraege(thema) or []
    neu = []
    if not any(d.lower() == 'seite' for _, d, *_ in liste):
        neu.append('Seite | ? | ? | ?')
    neu += ['%s | ? | ? | ?' % n for n in bilder(thema) if not any(_passt(d, n) for _, d, *_ in liste)]
    if not neu:
        return 0
    pfad = os.path.join(thema, DATEI)
    os.makedirs(os.path.dirname(pfad), exist_ok=True)
    vorher = open(pfad, encoding='utf-8').read() if os.path.isfile(pfad) else KOPF
    with open(pfad, 'w', encoding='utf-8', newline='\n') as f:
        f.write(vorher.rstrip('\n') + '\n' + '\n'.join(neu) + '\n')
    return len(neu)


_PD = []


def _personendaten():
    """personendaten.py als Modul (Lesen von JPEG-Segmenten und EXIF)."""
    if not _PD:
        import importlib.util
        spec = importlib.util.spec_from_file_location('personendaten', os.path.join(HIER, 'personendaten.py'))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        _PD.append(mod)
    return _PD[0]


def _meta_rechte(daten):
    """Copyright-, Credit- und Quellenangaben in den Metadaten eines Bildes (Liste kurzer Texte)."""
    funde = []
    for rx in RX_META_RECHTE:
        for m in rx.finditer(daten[:400000]):
            wert = ' '.join(re.sub(rb'<[^>]+>', b' ', m.group(2)).decode('utf-8', 'replace').split())
            if wert:
                funde.append('%s: %s' % (m.group(1).decode(), wert[:60]))
    pd = _personendaten()
    for marke, a, b in pd._jpeg_segmente(daten) or []:   # IPTC (APP13) und EXIF Copyright (Tag 0x8298) in JPEG
        seg = daten[a + 4:b]
        if marke == 0xED:
            for k, v in IPTC_RECHTE.items():
                for m in re.finditer(re.escape(k) + rb'(..)', seg, re.S):
                    n = int.from_bytes(m.group(1), 'big')
                    wert = seg[m.end():m.end() + min(n, 200)].decode('utf-8', 'replace').strip()
                    if wert and wert.isprintable():
                        funde.append('%s: %s' % (v, wert[:60]))
        elif marke == 0xE1 and seg[:6] == b'Exif\x00\x00':
            wert = ' '.join(pd._tiff_tags(seg[6:]).get(0x8298, '').replace('\x00', ' ').split())
            if wert:
                funde.append('EXIF Copyright: %s' % wert[:60])
    if daten[:8] == b'\x89PNG\r\n\x1a\n':
        for m in re.finditer(rb'tEXt(Copyright|Source|Disclaimer)\x00([^\x00]{1,200})', daten[:400000]):
            funde.append('PNG-Text %s: %s' % (m.group(1).decode(), m.group(2).decode('latin-1')[:60]))
    return sorted(set(funde))


def inventur(ordner):
    """Bericht als Text (Markdown) über alle Themen unter ordner."""
    basis = ordner   # Ordner über Unterricht/ (sonst der Projektordner)
    while os.path.basename(basis) != 'Unterricht' and os.path.dirname(basis) != basis:
        basis = os.path.dirname(basis)
    basis = os.path.dirname(basis) if os.path.basename(basis) == 'Unterricht' else ROOT
    themen = []
    for dirpath, dirnames, filenames in os.walk(ordner):
        dirnames[:] = sorted(d for d in dirnames if d not in ('quellen', 'bilder', 'kern', '.git'))
        rel = os.path.relpath(os.path.join(dirpath, 'index.html'), basis)
        if 'index.html' in filenames and thema_von(rel) and rel.replace(os.sep, '/').count('/') == 5:
            themen.append(dirpath)
    je_fach, pruefsummen, auffaellig = {}, {}, []
    summe = {'themen': 0, 'mit': 0, 'bilder': 0, 'ohne': 0, 'gelb': 0, 'rot': 0}
    for t in sorted(themen):
        rel = os.path.relpath(t, basis).replace(os.sep, '/')
        fach = '/'.join(rel.split('/')[1:3])
        z = je_fach.setdefault(fach, {'themen': 0, 'mit': 0, 'bilder': 0, 'ohne': 0, 'gelb': 0, 'rot': 0})
        liste = eintraege(t)
        namen = bilder(t)
        werte = {'themen': 1, 'mit': int(liste is not None), 'bilder': len(namen),
                 'ohne': len([n for n in namen if not any(_passt(d, n) for _, d, *_ in (liste or []))]),
                 'gelb': len([e for e in (liste or []) if e[4] == 'gelb']),
                 'rot': len([e for e in (liste or []) if e[4] == 'rot'])}
        for k, v in werte.items():
            z[k] += v
            summe[k] += v
        hinweise = []
        for n in namen:
            p = os.path.join(t, 'bilder', n)
            with open(p, 'rb') as f:
                daten = f.read()
            pruefsummen.setdefault(hashlib.sha1(daten).hexdigest(), []).append(rel + '/bilder/' + n)
            if RX_VERDACHT_NAME.search(os.path.splitext(n)[0]):
                hinweise.append('Dateiname %s' % n)
            for m in _meta_rechte(daten):
                hinweise.append('%s (%s)' % (n, m))
        try:
            with open(os.path.join(t, 'index.html'), encoding='utf-8', errors='replace') as f:
                text = re.sub(r'(?is)<(script|style)\b.*?</\1>', ' ', f.read())
            text = re.sub(r'<[^>]+>', ' ', text)
            for m in list(RX_VERDACHT_TEXT.finditer(text))[:3]:
                hinweise.append('Text: …%s…' % ' '.join(text[max(0, m.start() - 40):m.end() + 40].split()))
        except OSError:
            pass
        if hinweise:
            auffaellig.append((rel, hinweise))
    zeilen = ['# Herkunft: Bestandsaufnahme (%s)' % os.path.relpath(ordner, basis).replace(os.sep, '/'), '',
              'Ohne Herkunft heißt nicht verboten, aber ungeklärt. Nachtragen je Thema: `herkunft.py --anlegen "<Thema>"`, '
              'dann Quelle, Lizenz und Ampel ausfüllen (quellen.md).', '',
              '| Klasse/Fach | Themen | mit herkunft.txt | Bilder | Bilder ohne Herkunft | gelb | rot |', '|---|---|---|---|---|---|---|']
    for fach, z in sorted(je_fach.items()):
        zeilen.append('| %s | %d | %d | %d | %d | %d | %d |' % (fach, z['themen'], z['mit'], z['bilder'], z['ohne'], z['gelb'], z['rot']))
    zeilen.append('| **Summe** | %d | %d | %d | %d | %d | %d |' % tuple(summe[k] for k in ('themen', 'mit', 'bilder', 'ohne', 'gelb', 'rot')))
    doppelt = [v for v in pruefsummen.values() if len(v) > 1]
    zeilen += ['', '## Auffällig (genauer ansehen)', '']
    zeilen += ['- %s: %s' % (rel, '; '.join(h[:6]) + (' und %d weitere' % (len(h) - 6) if len(h) > 6 else ''))
               for rel, h in auffaellig] or ['- nichts']
    zeilen += ['', '## Gleiche Bilder in mehreren Themen (Herkunft einmal klären, überall eintragen)', '']
    zeilen += ['- %s' % ', '.join(v[:4]) + (' und %d weitere' % (len(v) - 4) if len(v) > 4 else '')
               for v in sorted(doppelt, key=len, reverse=True)[:40]] or ['- keine']
    return '\n'.join(zeilen) + '\n'


def main(argv=None):
    for strom in (sys.stdout, sys.stderr):
        try:
            strom.reconfigure(encoding='utf-8')
        except (AttributeError, ValueError):
            pass
    args = list(sys.argv[1:] if argv is None else argv)
    if not args:
        print(__doc__.strip())
        return 2
    if args[0] == '--inventur':
        print(inventur(os.path.abspath(args[1] if len(args) > 1 else os.path.join(ROOT, 'Unterricht'))), end='')
        return 0
    if args[0] == '--anlegen':
        for t in args[1:]:
            n = anlegen(os.path.abspath(t))
            print('%s: %s' % (t, '%d Zeilen ergänzt, jetzt die ? ausfüllen' % n if n else 'nichts zu ergänzen'))
        return 0
    rc = 0
    for t in args:
        t = os.path.abspath(t[:-len('index.html')] if t.endswith('index.html') else t)
        f, h = thema_funde(t, neu=not committet(os.path.join(t, 'index.html')))
        for x in f:
            print('FEHLER %s' % x)
        for x in h:
            print('HINWEIS %s' % x)
        print('%s: %d Fehler, %d Hinweise.' % (os.path.relpath(t, ROOT), len(f), len(h)))
        rc = rc or (1 if f else 0)
    return rc


if __name__ == '__main__':
    sys.exit(main())
