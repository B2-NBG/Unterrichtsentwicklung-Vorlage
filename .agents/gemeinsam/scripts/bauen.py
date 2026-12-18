"""
bauen.py - setzt aus einer Quellseite (kleine index.html mit verlinktem Kern) die eine eigenständige Seite zusammen.

Die Quelle liegt in Git und lässt sich per Doppelklick im Projektordner öffnen: Stil und Script der Vorlage stehen
einmal in einem Ordner kern/ (.agents/gemeinsam/templates/kern/ und Anpassungen/<Teamname>/vorlagen/kern/) und werden mit
relativen Adressen geladen. Nur die gebaute Fassung (Kern eingebettet, Bilder aus bilder/ als data:-Adresse) geht ins
Lernpaket und zu den Schülerinnen und Schülern. Eine Seite ohne solche Verweise kommt unverändert zurück.
Die Schrift fürs Technische Zeichnen liegt ebenso einmal in kern/schrift-zeichnen.css (sync-vorlage.py schreibt sie aus
dem Schulprofil): Die Quelle trägt <link rel="stylesheet" href="…/kern/schrift-zeichnen.css" id="zeichen-schriften">, die
gebaute Seite wieder <style id="zeichen-schriften">…</style> (das Script der Vorlage liest die Schrift daraus fürs PDF).

Aufruf (im Projektordner, am Mac python3 statt python):
  python .agents/gemeinsam/scripts/bauen.py <Seite> [--nach <Ordner>]   gebaute Seite in den Temp-Ordner (oder --nach)
  python .agents/gemeinsam/scripts/bauen.py --auslagern [<Seite> ...]   Probelauf: Kern auslagern (ohne Seite: alle in Unterricht/)
  ... --auslagern ... --schreiben                                       wirklich schreiben, nur wenn gebaut(neu) == alt
  python .agents/gemeinsam/scripts/bauen.py --bilder [<Seite> ...]      Probelauf: Bilder nach bilder/ auslagern (mit --schreiben wirklich)
  python .agents/gemeinsam/scripts/bauen.py --zusammensetzen <bauplan.json> [--schreiben]
                                                                        mehrteilige Quelle (HTML/CSS/JS in quellen/) aus Vorlage
                                                                        und Bauplan zur fertigen Quellseite zusammensetzen

Als Modul: bauen.gebaut(pfad) liefert den Text der eigenständigen Seite (Text ohne BOM), bauen.gebaut_bytes(pfad) die
Bytes, bauen.zusammensetzen(plan_oder_pfad, basis_ordner, schreiben) baut eine Seite aus Teilquellen. Fehler: BauFehler.
Nur Python-Standardbibliothek (Windows und Mac).
Wegweiser (mit grep -n "^def <name>" springen, nur den Abschnitt lesen):
  Kern: kern_ordner, stuecke, kern_text  ·  Gebaute Fassung: _block_aufloesen, _bilder_aufloesen, gebaut_text, gebaut
  Auslagern: auslagern_block, auslagern_text, auslagern, kern_verweise, quelle_fehler  ·  Bilder: bilder_auslagern_text,
  bilder_auslagern, alle_seiten  ·  Zusammensetzen (Vorlagen der Teams, Logo, Hash): zusammensetzen_text  ·  Aufruf: main
"""
import argparse
import base64
import glob
import html
import json
import os
import re
import sys
import tempfile

HIER = os.path.dirname(os.path.abspath(__file__))
SKILL = os.path.dirname(HIER)
ROOT = os.path.dirname(os.path.dirname(SKILL))
TPL = os.path.join(SKILL, 'templates')
KERN_TPL = os.path.join(TPL, 'kern')
CUSTOM = os.path.join(ROOT, 'Anpassungen')
FACH_NAME = 'Standardvorlage.html'
ALT_NAMEN = ('Fachunterricht.html', 'Allgemeinbildung.html')   # bis 06.12.2026; im Bauplan: Standardvorlage.html (Allgemeinbildung = mit Kopfband)
KOPF_BAND = '<meta name="kopf" content="band">'

# <!-- <Vorlage>:<Block> --> ... <!-- /<Vorlage>:<Block> -->
REGION = re.compile(r'<!-- ([^\s>]+):(head|tools|modals|scripts|stil|script) -->(.*?)<!-- /\1:\2 -->', re.S)
STYLE = re.compile(r'<style>(.*?)</style>', re.S)
SCRIPT = re.compile(r'<script>(.*?)</script>', re.S)
LINK = re.compile(r'<link rel="stylesheet" href="([^"]+)">')
LINK_ID = re.compile(r'<link rel="stylesheet" href="([^"]+)" id="([\w-]+)">')   # wird zu <style id="…">
SCHRIFT_ID, SCHRIFT_DATEI = 'zeichen-schriften', 'schrift-zeichnen.css'
SCHRIFT_STIL = re.compile(r'<style id="%s">(.+?)</style>' % SCHRIFT_ID, re.S)   # leerer Platzhalter: nichts auszulagern
SCRIPT_SRC = re.compile(r'<script src="([^"]+)"></script>')
BILD = re.compile(r'\b(src|href)="(bilder/[^"]+)"')
MIME = {'.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
        '.svg': 'image/svg+xml', '.webp': 'image/webp'}


class BauFehler(Exception):
    pass


def eol_von(s):
    return '\r\n' if '\r\n' in s else '\n'


def norm(s, eol):
    return re.sub(r'\r?\n', eol, s)


def lesen(path):
    """(Text, BOM?) mit unveränderten Zeilenenden."""
    with open(path, 'rb') as f:
        raw = f.read()
    return raw.decode('utf-8-sig'), raw.startswith(b'\xef\xbb\xbf')


# ---------- Kern: welcher Block liefert welche Dateien ----------

def kern_ordner(kennung):
    """Ordner kern/ zu einer Vorlage ("Standardvorlage.html" oder "<team>/<Name>.html")."""
    if kennung == FACH_NAME:
        return KERN_TPL
    team = kennung.split('/')[0]
    if '/' not in kennung or team in ('', '.', '..'):
        raise BauFehler('Unbekannte Vorlage in der Markierung: ' + kennung)
    return os.path.join(CUSTOM, team, 'vorlagen', 'kern')


def stuecke(block, kennung, name):
    """Die auslagerbaren Elemente eines Blocks: [(Anfang, Ende, Tag, Dateiname, Inhalt)] (Stellen im Blocktext).
    Standardvorlage:head das <style> ohne Attribut und die gefüllte Schrift fürs Zeichnen (<style id="zeichen-schriften">,
    Tag 'style-id'), :scripts beide <script>, bei eigenen Blöcken (stil, script) das eine Element. Was nicht genau so
    aussieht, wird nicht ausgelagert (leere Liste)."""
    base = os.path.basename(kennung)[:-5] if kennung.endswith('.html') else os.path.basename(kennung)
    if name in ('head', 'stil'):
        treffer = list(STYLE.finditer(block))
        if len(treffer) != 1:
            return []
        suffix = 'head.css' if name == 'head' else 'stil.css'
        out = [(treffer[0].start(), treffer[0].end(), 'style', '%s.%s' % (base, suffix), treffer[0].group(1))]
        schrift = list(SCHRIFT_STIL.finditer(block)) if name == 'head' and kennung == FACH_NAME else []
        if len(schrift) == 1:
            out.append((schrift[0].start(), schrift[0].end(), 'style-id', SCHRIFT_DATEI, schrift[0].group(1)))
        return sorted(out)
    if name in ('scripts', 'script'):
        treffer = list(SCRIPT.finditer(block))
        if name == 'script' and len(treffer) != 1 or not treffer:
            return []
        out = []
        for i, m in enumerate(treffer, 1):
            datei = '%s.script.js' % base if name == 'script' else '%s.scripts-%d.js' % (base, i)
            out.append((m.start(), m.end(), 'script', datei, m.group(1)))
        return out
    return []


def kern_text(inhalt):
    """So liegt der Text in der Kern-Datei: Zeilenende \\n."""
    return norm(inhalt, '\n')


# ---------- gebaut ----------

_cache = {}


def _datei_text(abs_pfad):
    if abs_pfad not in _cache:
        with open(abs_pfad, 'rb') as f:
            _cache[abs_pfad] = f.read().decode('utf-8-sig')
    return _cache[abs_pfad]


def _im_projekt(abs_pfad):
    rel = os.path.relpath(abs_pfad, ROOT)
    return not (rel == '..' or rel.startswith('..' + os.sep) or os.path.isabs(rel))


# Übergang nach dem Umzug von .claude/ nach .agents/ (22.11.2026): Seiten, die noch auf den alten Kern-Pfad zeigen
ALT_KERN = '.claude/gemeinsam/templates/kern/'
ALT_KERN_HINWEIS = ('Verweis auf den alten Kern-Pfad (%s, das Werkzeug liegt jetzt in .agents/): '
                    'python .agents/gemeinsam/scripts/sync-vorlage.py --datei <Seite> --schreiben ausführen')


def _ziel(seitenordner, adresse, nur_kern):
    """Absoluter Pfad eines relativen Verweises. Fehler bei Adresse nach außen, fremdem Ordner oder fehlender Datei."""
    if re.match(r'^[a-zA-Z][a-zA-Z0-9+.-]*:', adresse) or adresse.startswith('/') or '\\' in adresse:
        raise BauFehler('Verweis ist keine relative Adresse: ' + adresse)
    p = os.path.normpath(os.path.join(seitenordner, adresse.replace('/', os.sep)))
    if not _im_projekt(p):
        raise BauFehler('Verweis führt aus dem Projektordner hinaus: ' + adresse)
    if nur_kern and os.path.basename(os.path.dirname(p)) != 'kern':
        raise BauFehler('Verweis zeigt nicht in einen Ordner kern/: ' + adresse)
    if ALT_KERN in adresse:
        raise BauFehler(ALT_KERN_HINWEIS % adresse)
    if not os.path.isfile(p):
        raise BauFehler('Datei fehlt: %s (Verweis %s)' % (os.path.relpath(p, ROOT), adresse))
    return p


def _block_aufloesen(inner, seitenordner, eol):
    def stil(m):
        return '<style>' + norm(_datei_text(_ziel(seitenordner, m.group(1), True)), eol) + '</style>'

    def stil_id(m):
        return '<style id="%s">' % m.group(2) + norm(_datei_text(_ziel(seitenordner, m.group(1), True)), eol) + '</style>'

    def skript(m):
        return '<script>' + norm(_datei_text(_ziel(seitenordner, m.group(1), True)), eol) + '</script>'
    return SCRIPT_SRC.sub(skript, LINK_ID.sub(stil_id, LINK.sub(stil, inner)))


def _bilder_aufloesen(teil, seitenordner):
    def bild(m):
        p = _ziel(seitenordner, m.group(2), False)
        if not p.startswith(os.path.join(os.path.normpath(seitenordner), 'bilder') + os.sep):
            raise BauFehler('Bild liegt nicht in bilder/ des Themenordners: ' + m.group(2))
        mime = MIME.get(os.path.splitext(p)[1].lower())
        if not mime:
            raise BauFehler('Unbekannte Bildart: ' + m.group(2))
        with open(p, 'rb') as f:
            b64 = base64.b64encode(f.read()).decode('ascii')
        return '%s="data:%s;base64,%s"' % (m.group(1), mime, b64)
    return BILD.sub(bild, teil)


def gebaut_text(s, seitenordner):
    """Text der eigenständigen Seite aus dem Text der Quelle (seitenordner: Ordner, in dem die Quelle liegt)."""
    eol = eol_von(s)
    out, pos = [], 0
    for m in REGION.finditer(s):
        out.append(_bilder_aufloesen(s[pos:m.start(3)], seitenordner))
        out.append(_block_aufloesen(m.group(3), seitenordner, eol))
        pos = m.end(3)
    out.append(_bilder_aufloesen(s[pos:], seitenordner))
    return ''.join(out)


def gebaut(pfad):
    """Text der eigenständigen Seite (ohne BOM). Seiten ohne Verweise kommen unverändert zurück."""
    s, _ = lesen(pfad)
    return gebaut_text(s, os.path.dirname(os.path.abspath(pfad)))


def gebaut_bytes(pfad):
    s, bom = lesen(pfad)
    return (b'\xef\xbb\xbf' if bom else b'') + gebaut_text(s, os.path.dirname(os.path.abspath(pfad))).encode('utf-8')


# ---------- auslagern ----------

def auslagern_block(inner, kennung, name, seitenordner):
    """(neuer Blocktext, Zahl der ersetzten Elemente): ersetzt in einem Block Stil und Script durch Verweise.
    Wo keine Kern-Dateien dazu gehören (fremde Markierung, nichts Auslagerbares), kommt der Block unverändert zurück."""
    if kennung != FACH_NAME and '/' not in kennung:
        return inner, 0   # fremde Markierung (z. B. Testvorbereitung): nicht Sache des Kerns
    teile = stuecke(inner, kennung, name)
    if not teile:
        return inner, 0
    neu, p = [], 0
    for a, e, tag, datei, _ in teile:
        ziel = os.path.join(kern_ordner(kennung), datei)
        if not os.path.isfile(ziel):
            raise BauFehler('Kern-Datei fehlt: %s (sync-vorlage.py --vorlagen)' % os.path.relpath(ziel, ROOT))
        rel = os.path.relpath(ziel, seitenordner).replace(os.sep, '/')
        neu.append(inner[p:a])
        neu.append('<link rel="stylesheet" href="%s">' % rel if tag == 'style'
                   else '<link rel="stylesheet" href="%s" id="%s">' % (rel, SCHRIFT_ID) if tag == 'style-id'
                   else '<script src="%s"></script>' % rel)
        p = e
    neu.append(inner[p:])
    return ''.join(neu), len(teile)


def auslagern_text(s, seitenordner):
    """(neuer Text, Zahl der ersetzten Elemente). Ersetzt in den markierten Blöcken Stil und Script durch Verweise."""
    out, pos, n = [], 0, 0
    for m in REGION.finditer(s):
        neu, k = auslagern_block(m.group(3), m.group(1), m.group(2), seitenordner)
        out.append(s[pos:m.start(3)])
        out.append(neu)
        pos = m.end(3)
        n += k
    out.append(s[pos:])
    return ''.join(out), n


# ---------- Kern: wer nutzt welche Datei, was ist in der Quelle erlaubt ----------

def _norm(p):
    return os.path.normcase(os.path.normpath(p))


def ist_kern_datei(rel):
    """True für eine Datei in einem Ordner kern/ (.agents/gemeinsam/templates/kern/ oder Anpassungen/<Teamname>/vorlagen/kern/)."""
    t = rel.replace('\\', '/').split('/')
    return (t[:4] == ['.agents', 'gemeinsam', 'templates', 'kern'] and len(t) == 5) or (
        t[0] == 'Anpassungen' and len(t) == 5 and t[2] == 'vorlagen' and t[3] == 'kern')


def kern_verweise(s, seitenordner):
    """Absolute Pfade aller Kern-Dateien, auf die der Text einer Quellseite verweist (ohne zu prüfen, ob es sie gibt)."""
    out = []
    for m in REGION.finditer(s):
        for rx in (LINK, LINK_ID, SCRIPT_SRC):
            for v in rx.finditer(m.group(3)):
                a = v.group(1)
                if not (re.match(r'^[a-zA-Z][a-zA-Z0-9+.-]*:', a) or a.startswith('/') or '\\' in a):
                    out.append(os.path.normpath(os.path.join(seitenordner, a.replace('/', os.sep))))
    return out


def kern_dateien(pfad):
    """Wie kern_verweise, für eine Seite im Dateisystem."""
    s, _ = lesen(pfad)
    return kern_verweise(s, os.path.dirname(os.path.abspath(pfad)))


def themen_mit_kern(dateien):
    """Themenordner (ab Projektordner, mit /), deren Seite eine der geänderten Kern-Dateien (Pfade ab Projektordner) nutzt."""
    kern = {_norm(os.path.join(ROOT, *d.replace('\\', '/').split('/'))) for d in dateien if ist_kern_datei(d)}
    if not kern:
        return []
    out = []
    for seite in alle_seiten():
        try:
            if kern & {_norm(p) for p in kern_dateien(seite)}:
                out.append(os.path.relpath(os.path.dirname(seite), ROOT).replace(os.sep, '/'))
        except (OSError, UnicodeDecodeError):
            continue
    return out


BAUSKRIPT = '.agents/gemeinsam/scripts/bauen.py'


def themen_mit_bauskript(dateien, alt_ref):
    """Ist bauen.py selbst geändert: Themenordner (ab Projektordner), deren gebaute Seite mit bauen.py aus alt_ref
    (Commit) anders aussieht als mit dem jetzigen. Seiten, die sich mit einer Fassung nicht bauen lassen, zählen mit."""
    if BAUSKRIPT not in [d.replace('\\', '/') for d in dateien]:
        return []
    import subprocess
    import types
    r = subprocess.run(['git', 'show', '%s:%s' % (alt_ref, BAUSKRIPT)], cwd=ROOT, stdout=subprocess.PIPE,
                       stderr=subprocess.DEVNULL)
    if r.returncode != 0:
        return []   # bauen.py ist neu: vorher gab es keine gebauten Seiten
    alt = types.ModuleType('bauen_alt')
    alt.__file__ = os.path.join(HIER, 'bauen.py')
    try:
        exec(compile(r.stdout.decode('utf-8-sig'), alt.__file__, 'exec'), alt.__dict__)
    except Exception:
        alt = None   # alte Fassung nicht lesbar: alle Seiten mit Verweisen zählen
    out = []
    for seite in alle_seiten():
        try:
            jetzt = gebaut_bytes(seite)
            with open(seite, 'rb') as f:
                quelle = f.read()
        except (BauFehler, OSError, UnicodeDecodeError):
            jetzt, quelle = None, b''
        try:
            vorher = alt.gebaut_bytes(seite) if alt else None
        except Exception:
            vorher = None
        if (jetzt != quelle) if alt is None else (jetzt != vorher):
            out.append(os.path.relpath(os.path.dirname(seite), ROOT).replace(os.sep, '/'))
    return out


RX_LADEN = re.compile(r'''<link\b[^>]*\shref\s*=\s*["']?([^"'\s>]+)|<script\b[^>]*\ssrc\s*=\s*["']?([^"'\s>]+)''', re.I)


def quelle_fehler(s, seitenordner):
    """Regel "nichts von außen" für eine Quellseite: <link> und <script src> zeigen nur auf relative Kern-Dateien,
    die es gibt (Bilder aus bilder/ prüft gebaut_text). Rückgabe: Liste von Fehlern. Externe Adressen und data: bleiben
    Sache der Prüfung der gebauten Seite (seite-pruefen.py)."""
    fehler = []
    # Verweise auf kern/ wirken nur in den markierten Blöcken (nur dort setzt gebaut den Kern ein)
    bloecke = [(m.start(3), m.end(3)) for m in REGION.finditer(s)]
    for rx in (LINK, LINK_ID, SCRIPT_SRC):
        for m in rx.finditer(s):
            if 'kern/' in m.group(1) and not any(a <= m.start() < e for a, e in bloecke):
                fehler.append('Verweis auf kern/ außerhalb der Vorlagenblöcke (wird nicht eingebettet): ' + m.group(1))
    # bilder/ kommt nicht ins Lernpaket: Jeder Verweis darauf muss so stehen, dass gebaut ihn einbettet
    rest = BILD.sub('', s)
    for m in re.finditer(r'(?<![\w-])bilder/', rest):
        fehler.append('Verweis auf bilder/, der nicht eingebettet wird (nur src="bilder/…" oder href="bilder/…"): '
                      + rest[max(0, m.start() - 40):m.end() + 30].replace('\n', ' '))
    ohne = re.sub(r'(?s)<!--.*?-->', '', s)
    for m in RX_LADEN.finditer(ohne):
        a = m.group(1) or m.group(2)
        if re.match(r'^(https?:)?//', a, re.I) or a.startswith('data:') or a.startswith('#'):
            continue   # extern oder eingebettet: Sache der Prüfung der gebauten Seite
        if re.match(r'^[a-zA-Z][a-zA-Z0-9+.-]*:', a) or a.startswith('/') or '\\' in a:
            fehler.append('Verweis ist keine relative Adresse: ' + a)
            continue
        p = os.path.normpath(os.path.join(seitenordner, a.replace('/', os.sep)))
        if os.path.basename(a) == 'scorm-api.js':
            continue   # setzt der Bau ein
        if a.startswith('bilder/'):
            if not os.path.isfile(p):
                fehler.append('Bild fehlt: ' + a)
        elif ALT_KERN in a:
            fehler.append(ALT_KERN_HINWEIS % a)
        elif not ist_kern_datei(os.path.relpath(p, ROOT)):
            fehler.append('Verweis zeigt nicht auf eine Datei in kern/ oder bilder/: ' + a)
        elif not os.path.isfile(p):
            fehler.append('Kern-Datei fehlt: ' + a)
    return fehler


def erste_abweichung(a, b):
    """Beschreibung der ersten Stelle, an der zwei Texte abweichen."""
    i = next((k for k, (x, y) in enumerate(zip(a, b)) if x != y), min(len(a), len(b)))
    zeile = a.count('\n', 0, i) + 1
    return 'Zeile %d, Zeichen %d: Quelle "%s" gebaut "%s"' % (
        zeile, i, a[i:i + 40].replace('\n', '\\n'), b[i:i + 40].replace('\n', '\\n'))


def auslagern(pfad, schreiben=False):
    """(Status, Text). Status: 'ausgelagert', 'schon ausgelagert', 'ohne Kern', 'unverändert (Abweichung: ...)'."""
    s, bom = lesen(pfad)
    ordner = os.path.dirname(os.path.abspath(pfad))
    if not REGION.search(s):
        return 'ohne Kern', 'keine Vorlagenmarkierungen'
    neu, n = auslagern_text(s, ordner)
    if n == 0:
        if 'kern/' in s and (LINK.search(s) or LINK_ID.search(s) or SCRIPT_SRC.search(s)):
            return 'schon ausgelagert', ''
        return 'ohne Kern', 'nichts Auslagerbares'
    try:
        zurueck = gebaut_text(neu, ordner)
    except BauFehler as e:
        return 'Fehler', str(e)
    if zurueck != s:
        return 'Fehler', 'Rückbau weicht ab: ' + erste_abweichung(s, zurueck)
    if schreiben:
        data = (b'\xef\xbb\xbf' if bom else b'') + neu.encode('utf-8')
        tmp = pfad + '.__bauen__'
        with open(tmp, 'wb') as f:
            f.write(data)
        os.replace(tmp, pfad)
    return 'ausgelagert', '%d Elemente, %d KB -> %d KB' % (n, len(s.encode('utf-8')) // 1024, len(neu.encode('utf-8')) // 1024)


# ---------- Bilder auslagern ----------

DATA_BILD = re.compile(r'\b(src|href)="data:(image/[a-z+.-]+);base64,([A-Za-z0-9+/=]*)"')
ENDUNG = {'image/png': '.png', 'image/jpeg': '.jpg', 'image/gif': '.gif', 'image/svg+xml': '.svg', 'image/webp': '.webp'}


def _ausserhalb_von_script_und_stil(teil):
    """[(Anfang, Ende)] der Stellen eines Textes außerhalb von <script> und <style> (dort bleibt data: unangetastet)."""
    out, pos = [], 0
    for m in re.finditer(r'(?is)<(script|style)\b.*?</\1\s*>', teil):
        out.append((pos, m.start()))
        pos = m.end()
    out.append((pos, len(teil)))
    return out


def bilder_auslagern_text(s, seitenordner):
    """(neuer Text, [(Dateiname, Bytes)], Zahl der Bilder, Zahl der eingebettet gebliebenen).
    Jede data:-Adresse in src= und href= außerhalb der Vorlagenblöcke, von Script und Stil wird zu bilder/bild-NN.<Endung>
    (gleiche Bilder nur einmal). Bleibt eingebettet, wenn sie sich nicht Byte für Byte zurückbauen lässt."""
    dateien, nummern, geblieben = [], {}, [0]
    belegt = set(os.listdir(os.path.join(seitenordner, 'bilder'))) if os.path.isdir(os.path.join(seitenordner, 'bilder')) else set()

    def bild(m):
        mime, b64 = m.group(2), m.group(3)
        endung = ENDUNG.get(mime)
        try:
            roh = base64.b64decode(b64, validate=True)
        except ValueError:
            roh = None
        if (not endung or roh is None or not roh or MIME.get(endung) != mime
                or base64.b64encode(roh).decode('ascii') != b64):
            geblieben[0] += 1
            return m.group(0)
        schluessel = (mime, roh)
        if schluessel not in nummern:
            n = len(nummern) + 1
            while 'bild-%02d%s' % (n, endung) in belegt:
                n += 1
            name = 'bild-%02d%s' % (n, endung)
            belegt.add(name)
            nummern[schluessel] = name
            dateien.append((name, roh))
        return '%s="bilder/%s"' % (m.group(1), nummern[schluessel])

    def teil_bearbeiten(teil):
        out, pos = [], 0
        for a, e in _ausserhalb_von_script_und_stil(teil):
            out.append(teil[pos:a])
            out.append(DATA_BILD.sub(bild, teil[a:e]))
            pos = e
        out.append(teil[pos:])
        return ''.join(out)

    out, pos = [], 0
    for m in REGION.finditer(s):
        out.append(teil_bearbeiten(s[pos:m.start(3)]))
        out.append(m.group(3))
        pos = m.end(3)
    out.append(teil_bearbeiten(s[pos:]))
    return ''.join(out), dateien, sum(1 for _ in DATA_BILD.finditer(s)) - geblieben[0], geblieben[0]


def bilder_auslagern(pfad, schreiben=False):
    """(Status, Text). Status: 'ausgelagert', 'keine Bilder', 'Fehler'. Schreibt nur, wenn gebaut(neu) == alt Byte für Byte."""
    s, bom = lesen(pfad)
    ordner = os.path.dirname(os.path.abspath(pfad))
    neu, dateien, n, geblieben = bilder_auslagern_text(s, ordner)
    if not dateien:
        return 'keine Bilder', ('%d bleiben eingebettet' % geblieben) if geblieben else ''
    info = '%d Bilder in %d Dateien, %d KB -> %d KB' % (n, len(dateien), len(s.encode('utf-8')) // 1024, len(neu.encode('utf-8')) // 1024)
    if geblieben:
        info += ', %d bleiben eingebettet' % geblieben
    if not schreiben:
        return 'ausgelagert', info
    bilder = os.path.join(ordner, 'bilder')
    angelegt = []
    try:
        os.makedirs(bilder, exist_ok=True)
        for name, roh in dateien:
            ziel = os.path.join(bilder, name)
            with open(ziel, 'wb') as f:
                f.write(roh)
            angelegt.append(ziel)
        soll = gebaut_text(s, ordner)   # die Quelle selbst darf schon einen verlinkten Kern haben
        zurueck = gebaut_text(neu, ordner)
        if zurueck != soll:
            raise BauFehler('Rückbau weicht ab: ' + erste_abweichung(soll, zurueck))
        data = (b'\xef\xbb\xbf' if bom else b'') + neu.encode('utf-8')
        tmp = pfad + '.__bauen__'
        with open(tmp, 'wb') as f:
            f.write(data)
        os.replace(tmp, pfad)
    except (BauFehler, OSError) as e:
        for z in angelegt:
            try:
                os.remove(z)
            except OSError:
                pass
        try:
            os.rmdir(bilder)
        except OSError:
            pass
        return 'Fehler', str(e)
    return 'ausgelagert', info


def alle_seiten():
    return sorted(glob.glob(os.path.join(ROOT, 'Unterricht', '**', 'index.html'), recursive=True))


# ---------- Mehrteilige Quellen zusammensetzen (quellen/bauplan.json) ----------

EINBINDEN = re.compile(r'<!--\s*einbinden:\s*([^\s>]+)\s*-->')
SCHRIFT_META = '<meta name="schrift" content="zeichnen">'
PASSWORT_DATEI = '.agents/gemeinsam/data/solution-password.txt'


def _liste(wert):
    if wert is None or wert == '':
        return []
    if isinstance(wert, str):
        return [wert]
    if isinstance(wert, (list, tuple)):
        return list(wert)
    raise BauFehler('Liste oder Dateiname erwartet, nicht %s' % type(wert).__name__)


def _lokaler_pfad(basis, rel, muss_existieren=True):
    """Löst einen Pfad relativ zu basis (oder ab ROOT bei Unterricht/ bzw. Anpassungen/) sicher innerhalb des Projekts auf."""
    if not isinstance(rel, str) or not rel.strip():
        raise BauFehler('Leerer Pfad im Bauplan')
    rel_s = rel.strip()
    if re.match(r'^[a-zA-Z][a-zA-Z0-9+.-]*:', rel_s) or os.path.isabs(rel_s) or rel_s.startswith(('/', '\\')):
        raise BauFehler('Pfad im Bauplan muss relativ sein: ' + rel_s)
    anker = ROOT if rel_s.replace('\\', '/').startswith(('Unterricht/', 'Anpassungen/')) else basis
    p = os.path.normpath(os.path.join(anker, rel_s.replace('/', os.sep)))
    if not _im_projekt(p):
        raise BauFehler('Pfad führt aus dem Projektordner hinaus: ' + rel_s)
    if muss_existieren and not os.path.isfile(p):
        raise BauFehler('Teilquelle fehlt: %s (%s)' % (os.path.relpath(p, ROOT), rel_s))
    return p


def _loesung_hash():
    p = os.path.join(ROOT, *PASSWORT_DATEI.split('/'))
    if not os.path.isfile(p):
        return ''
    s, _ = lesen(p)
    m = re.search(r'^hash=(\S+)', s, re.M)
    h = m.group(1).strip() if m else ''
    return h if re.fullmatch(r'[0-9a-f]{64}', h) else ''


def _teil_laden(pfad, kette=()):
    """Liest ein HTML-Teilstück und löst <!-- einbinden: datei.html --> relativ zur Teildatei auf (mit Zyklusschutz)."""
    norm_p = _norm(pfad)
    if norm_p in kette:
        raise BauFehler('Zyklisches Einbinden bei %s' % os.path.relpath(pfad, ROOT))
    s, _ = lesen(pfad)
    ordner = os.path.dirname(pfad)

    def ersatz(m):
        kind = _lokaler_pfad(ordner, m.group(1), muss_existieren=True)
        return _teil_laden(kind, kette + (norm_p,))

    return EINBINDEN.sub(ersatz, s)


def _vorlage_pfad(vorlage):
    tpl_dir = os.path.dirname(KERN_TPL)
    if vorlage == FACH_NAME:
        p = os.path.join(tpl_dir, vorlage)
    elif '/' in vorlage:
        team, vname = vorlage.split('/', 1)
        if team in ('', '.', '..') or '/' in vname or '\\' in vname:
            raise BauFehler('Ungültige Team-Vorlage: ' + vorlage)
        p = os.path.join(CUSTOM, team, 'vorlagen', vname)
    else:
        raise BauFehler('Unbekannte Vorlage: ' + vorlage)
    if not _im_projekt(p) or not os.path.isfile(p):
        raise BauFehler('Vorlage fehlt: ' + vorlage)
    return p


def _schullogo():
    """Logo der Schule als data:-Adresse aus dem Schulprofil oder ''."""
    try:
        sys.path.insert(0, HIER)
        import profil
        return profil.logo_data() if profil.wert('Logo', '') else ''
    except Exception:
        return ''


def zusammensetzen_text(plan, basis_ordner, ziel_pfad=None):
    """Baut aus einem Bauplan-Dict und den Teilquellen den Quelltext der Seite (vor Auslagern von Kern/Bildern)."""
    if not isinstance(plan, dict):
        raise BauFehler('Bauplan muss ein JSON-Objekt sein')
    vorlage = (plan.get('vorlage') or FACH_NAME).strip()
    band = bool(plan.get('kopfband')) or vorlage == 'Allgemeinbildung.html'   # Layout "Lernschritte": dunkles Kopfband
    if vorlage in ALT_NAMEN:
        vorlage = FACH_NAME
    tpl_pfad = _vorlage_pfad(vorlage)
    t, _ = lesen(tpl_pfad)
    eol = '\n'
    t = norm(t, eol)
    if band:   # Kopfband: Schalter im Kopf und Logo der Schule in der Namenszelle (Augenbraue statt "Benennung")
        t = t.replace('<title>[Titel]</title>', KOPF_BAND + '\n<title>[Titel]</title>', 1)
        logo = _schullogo()
        t = t.replace('<div class="name"><small>Benennung', '<div class="name">' + (
            '<img class="logo" src="%s" alt="Logo der Schule">' % logo if logo else '<img class="logo" alt="">') + '<small>Benennung', 1)
    # TEMPLATE-Kommentar am Dateianfang entfernen
    t = re.sub(r'^(<!doctype html>\n)<!--.*?-->\n+', r'\1', t, count=1, flags=re.S | re.I)

    # Titel, Schrift und Lösungssperre
    titel = str(plan.get('titel') or '').strip()
    if not titel:
        raise BauFehler('Im Bauplan fehlt "titel"')
    if '<title>[Titel]</title>' not in t:
        raise BauFehler('Platzhalter <title>[Titel]</title> in Vorlage %s nicht gefunden' % vorlage)
    schrift = plan.get('schrift')
    if schrift:
        meta_s = SCHRIFT_META if schrift is True else '<meta name="schrift" content="%s">' % html.escape(str(schrift), True)
        t = t.replace('<title>[Titel]</title>', meta_s + '\n<title>[Titel]</title>', 1)
    t = t.replace('<title>[Titel]</title>', '<title>%s</title>' % html.escape(titel), 1)
    h = str(plan.get('loesung_hash') if 'loesung_hash' in plan else _loesung_hash()).strip()
    t = re.sub(r'<meta\s+name="loesung-hash"\s+content="[^"]*">',
               '<meta name="loesung-hash" content="%s">' % html.escape(h, True), t, count=1)

    # Schriftfeld im <header> (nur wenn die Vorlage das Standard-Schriftfeld .tb trägt)
    kopf = plan.get('kopf') or {}
    if not isinstance(kopf, dict):
        raise BauFehler('"kopf" im Bauplan muss ein Objekt sein')
    if '<div class="tb">' in t:
        kurz = bool(kopf.get('kurz'))
        h1 = str(kopf.get('h1') or titel).strip()
        unter = str(kopf.get('untertitel') or '').strip()
        if kurz:
            t = t.replace('<div class="tb">', '<div class="tb kurz">', 1)
        m_logo = re.search(r'<div class="name">(\s*<img class="logo"[^>]*>)?\s*<small>.*?<span class="ver"></span></small><h1>\[Titel\]</h1><p>\[Untertitel[^\]]*\]</p></div>', t, flags=re.S)
        if not m_logo:
            raise BauFehler('Namenszelle im Schriftfeld der Vorlage %s nicht erkannt' % vorlage)
        logo = m_logo.group(1) or ''
        if logo == '<img class="logo" alt="">':   # Kopfband ohne Logo im Schulprofil
            logo = ''
        if band or logo:
            auge = str(kopf.get('augenbraue') or '').strip()
            if not auge:
                raise BauFehler('%s braucht "kopf.augenbraue" (Zeile über dem Titel)' % ('Kopfband' if band else 'Vorlage ' + vorlage))
            klein = '%s<span class="ver"></span>' % html.escape(auge)
        else:
            klein = 'Benennung<span class="ver"></span>'
        name_zelle = '<div class="name">%s<small>%s</small><h1>%s</h1><p>%s</p></div>' % (
            logo, klein, html.escape(h1), html.escape(unter))
        t = t[:m_logo.start()] + name_zelle + t[m_logo.end():]
        zellen_rx = (r'\n\s*<div><small>Beruf</small>\[Beruf\]</div>'
                     r'\s*<div><small>Ausbildungsjahr</small>\[1\. Jahr\]</div>'
                     r'\s*<div><small>Lernfeld · Blockwoche</small>\[LF · B\]</div>'
                     r'\s*<div><small>Hilfsmittel</small>\[Hilfsmittel\]</div>')
        if kurz:
            t, nz = re.subn(zellen_rx, '', t, count=1)
        else:
            pflicht = ('beruf', 'jahr', 'lernfeld', 'hilfsmittel')
            fehlt = [f for f in pflicht if not str(kopf.get(f) or '').strip()]
            if fehlt:
                raise BauFehler('Im Schriftfeld fehlen Angaben (%s) oder "kurz": true setzen' % ', '.join(fehlt))
            ers = ('\n    <div><small>Beruf</small>%s</div>'
                   '\n    <div><small>Ausbildungsjahr</small>%s</div>'
                   '\n    <div><small>Lernfeld · Blockwoche</small>%s</div>'
                   '\n    <div><small>Hilfsmittel</small>%s</div>') % tuple(html.escape(str(kopf[f]).strip()) for f in pflicht)
            t, nz = re.subn(zellen_rx, lambda _: ers, t, count=1)
        if nz != 1:
            raise BauFehler('Pflichtzellen im Schriftfeld der Vorlage %s nicht gefunden' % vorlage)
        zusatz = kopf.get('zusatz') or []
        if zusatz:
            if not isinstance(zusatz, list):
                raise BauFehler('"kopf.zusatz" muss eine Liste aus {"bezeichnung": ..., "wert": ...} sein')
            wide = ''.join('\n    <div class="wide"><small>%s</small>%s</div>' % (
                html.escape(str(z.get('bezeichnung') or z.get('label') or '').strip()),
                html.escape(str(z.get('wert') or '').strip())) for z in zusatz)
            t = re.sub(r'(<div class="who">.*?</div>)', lambda m: m.group(1) + wide, t, count=1)

    # Hauptinhalt (<main>) aus einer oder mehreren HTML-Teildateien zusammensetzen
    main_dateien = _liste(plan.get('main'))
    if not main_dateien:
        raise BauFehler('Im Bauplan fehlt "main" (mindestens eine HTML-Teildatei)')
    teile = [norm(_teil_laden(_lokaler_pfad(basis_ordner, rel)), eol).strip() for rel in main_dateien]
    main_html = '\n\n'.join(x for x in teile if x)
    if not re.match(r'(?is)^<main\b', main_html):
        main_html = '<main class="wrap">\n' + main_html + '\n</main>'
    t, nm = re.subn(r'<main class="wrap">.*?</main>', lambda _: main_html, t, count=1, flags=re.S)
    if nm != 1:
        raise BauFehler('<main class="wrap"> in Vorlage %s nicht gefunden' % vorlage)

    # Zusatz-CSS (nach den Vorlagen-Stilblöcken) und Zusatz-JS (vor </body>)
    css_bloecke = []
    for rel in _liste(plan.get('css')):
        inhalt = norm(lesen(_lokaler_pfad(basis_ordner, rel))[0], eol).strip()
        if inhalt:
            css_bloecke.append(inhalt if re.match(r'(?is)^<style\b', inhalt) else '<style>\n' + inhalt + '\n</style>')
    if css_bloecke:
        css_text = '\n'.join(css_bloecke)
        stil_anker = list(re.finditer(r'<!-- /[^\s>]+:(?:stil|head) -->', t))
        if stil_anker:
            ende = stil_anker[-1].end()
            t = t[:ende] + '\n' + css_text + t[ende:]
        else:
            t = t.replace('</head>', css_text + '\n</head>', 1)

    js_bloecke = []
    for rel in _liste(plan.get('js')):
        inhalt = norm(lesen(_lokaler_pfad(basis_ordner, rel))[0], eol).strip()
        if inhalt:
            js_bloecke.append(inhalt if re.match(r'(?is)^<script\b', inhalt) else '<script>\n' + inhalt + '\n</script>')
    if js_bloecke:
        t = t.replace('</body>', '\n'.join(js_bloecke) + '\n</body>', 1)

    # Vorhandene Version, Änderungsliste und Steckbrief aus bestehender Zieldatei übernehmen
    if ziel_pfad and os.path.isfile(ziel_pfad):
        alt, _ = lesen(ziel_pfad)
        alt = norm(alt, eol)
        v = re.search(r'\n<!-- VERSIONEN\b.*?-->', alt, flags=re.S)
        if v:
            t = t.replace('</title>', '</title>' + v.group(0), 1)
        sp = re.search(r'<span class="ver"[^>]*>[^<]*</span>', alt)
        if sp:
            t = t.replace('<span class="ver"></span>', sp.group(0), 1)
        steck = re.findall(r'<meta\s+name="(?:klasse|fach|abschnitt|thema)"\s+content="[^"]*">', alt)
        if steck and not re.search(r'<meta\s+name="klasse"', t):
            t = re.sub(r'(<meta\s+name="loesung-hash"\s+content="[^"]*">)',
                       lambda m: m.group(1) + '\n' + '\n'.join(steck), t, count=1)
    return t


def zusammensetzen(plan_oder_pfad, basis_ordner=None, schreiben=False):
    """Baut eine Seite aus Bauplan (Pfad zu bauplan.json, Ordner mit bauplan.json oder Dict).
    Mit schreiben=True werden zusätzlich Vorlagenblöcke/Schrift synchronisiert, Kern verlinkt, Bilder nach bilder/
    ausgelagert und in Unterricht/ der Steckbrief gepflegt. Rückgabe: (Status, Info)."""
    if isinstance(plan_oder_pfad, dict):
        plan = plan_oder_pfad
        basis = os.path.abspath(basis_ordner or ROOT)
    else:
        p = os.path.abspath(plan_oder_pfad)
        if os.path.isdir(p):
            p = os.path.join(p, 'bauplan.json')
        if not _im_projekt(p) or not os.path.isfile(p):
            raise BauFehler('Bauplan nicht gefunden: ' + str(plan_oder_pfad))
        basis = os.path.dirname(p)
        try:
            plan = json.loads(lesen(p)[0])
        except ValueError as e:
            raise BauFehler('Ungültiges JSON in %s: %s' % (os.path.relpath(p, ROOT), e))
    ziel_rel = plan.get('ziel') or '../index.html'
    ziel = _lokaler_pfad(basis, ziel_rel, muss_existieren=False)
    roh = zusammensetzen_text(plan, basis, ziel)
    n_teile = len(_liste(plan.get('main'))) + len(_liste(plan.get('css'))) + len(_liste(plan.get('js')))
    info = '-> %s (%d Teilquellen, %d KB)' % (os.path.relpath(ziel, ROOT), n_teile, len(roh.encode('utf-8')) // 1024)
    if not schreiben:
        return 'zusammengesetzt', info

    os.makedirs(os.path.dirname(ziel), exist_ok=True)
    tmp = ziel + '.__bauen__'
    with open(tmp, 'wb') as f:
        f.write(roh.encode('utf-8'))
    os.replace(tmp, ziel)

    # Vorlagenblöcke & Zeichenschrift synchronisieren (wenn sync-vorlage.py vorhanden ist)
    sync_pfad = os.path.join(HIER, 'sync-vorlage.py')
    if os.path.isfile(sync_pfad) and os.path.isfile(os.path.join(os.path.dirname(KERN_TPL), FACH_NAME)):
        import contextlib
        import importlib.util
        import io
        sys.dont_write_bytecode = True
        spec = importlib.util.spec_from_file_location('sync_vorlage', sync_pfad)
        sv = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(sv)
        sv.ROOT, sv.TPL, sv.CUSTOM = ROOT, os.path.dirname(KERN_TPL), CUSTOM
        sv.FACH = os.path.join(sv.TPL, FACH_NAME)
        puffer = io.StringIO()
        with contextlib.redirect_stdout(puffer):
            rc = sv.main(['--datei', ziel, '--schreiben'])
        if rc != 0:
            raise BauFehler('sync-vorlage fehlgeschlagen: ' + puffer.getvalue().strip())

    st_k, err_k = auslagern(ziel, schreiben=True)
    if st_k == 'Fehler':
        raise BauFehler(err_k)
    st_b, err_b = bilder_auslagern(ziel, schreiben=True)
    if st_b == 'Fehler':
        raise BauFehler(err_b)

    # Steckbrief schreiben, wenn das Ziel ein regulärer Themenordner unter Unterricht/ ist
    um_pfad = os.path.join(HIER, 'unterrichtsmaterial.py')
    rel_ziel = os.path.relpath(ziel, ROOT).replace(os.sep, '/')
    if os.path.isfile(um_pfad) and rel_ziel.startswith('Unterricht/') and os.path.basename(ziel) == 'index.html':
        import importlib.util
        sys.dont_write_bytecode = True
        spec = importlib.util.spec_from_file_location('unterrichtsmaterial', um_pfad)
        um = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(um)
        if um.ROOT == ROOT:
            try:
                sb = um.aus_pfad(os.path.dirname(ziel))
                if not um.pruefen(sb):
                    um.schreibe_steckbrief(os.path.dirname(ziel), 'index.html')
            except um.UnterrichtsmaterialFehler:
                pass

    end_kb = os.path.getsize(ziel) // 1024
    return 'zusammengesetzt', '-> %s (%d Teilquellen, Quelle %d KB)' % (os.path.relpath(ziel, ROOT), n_teile, end_kb)


def main(argv=None):
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))   # profil.py liegt daneben, egal wer main() aufruft
    import profil
    profil.utf8_ausgabe()
    ap = argparse.ArgumentParser(description='Quellseite zur eigenständigen Seite zusammensetzen; Kern auslagern.')
    ap.add_argument('seiten', nargs='*', help='Seite(n) (index.html) oder Bauplan (mit --zusammensetzen)')
    ap.add_argument('--nach', help='Ordner für die gebaute Seite (Standard: Temp-Ordner)')
    ap.add_argument('--auslagern', action='store_true', help='Kern auslagern (ohne --schreiben nur Probelauf)')
    ap.add_argument('--bilder', action='store_true', help='Bilder (data:-Adressen) nach bilder/ auslagern (ohne --schreiben nur Probelauf)')
    ap.add_argument('--zusammensetzen', action='store_true', help='Seite aus Bauplan (bauplan.json) und Teilquellen zusammensetzen')
    ap.add_argument('--schreiben', action='store_true', help='mit --auslagern, --bilder oder --zusammensetzen: Seite wirklich schreiben')
    a = ap.parse_args(argv)

    if a.zusammensetzen:
        if not a.seiten:
            ap.error('mit --zusammensetzen mindestens einen Bauplan (bauplan.json oder Ordner) angeben')
        fehler = 0
        for p in a.seiten:
            try:
                status, text = zusammensetzen(p, schreiben=a.schreiben)
                print('%-18s %s %s' % (status, os.path.relpath(os.path.abspath(p), ROOT), text))
            except BauFehler as e:
                fehler += 1
                print('%-18s %s %s' % ('Fehler', p, e))
        print()
        print(('%d Fehler' % fehler if fehler else '%d zusammengesetzt' % len(a.seiten)) +
              ('' if a.schreiben else ' (Probelauf, mit --schreiben übernehmen)'))
        return 1 if fehler else 0

    if a.auslagern or a.bilder:
        seiten = [os.path.abspath(p) for p in a.seiten] or alle_seiten()
        zaehler = {}
        for p in seiten:
            status, text = auslagern(p, a.schreiben) if a.auslagern else bilder_auslagern(p, a.schreiben)
            zaehler[status] = zaehler.get(status, 0) + 1
            print('%-18s %s %s' % (status, os.path.relpath(p, ROOT), text))
        print()
        print(', '.join('%d %s' % (v, k) for k, v in sorted(zaehler.items())) +
              ('' if a.schreiben else ' (Probelauf, mit --schreiben übernehmen)'))
        return 1 if zaehler.get('Fehler') else 0

    if len(a.seiten) != 1:
        ap.error('genau eine Seite angeben (oder --auslagern, --bilder)')
    quelle = os.path.abspath(a.seiten[0])
    try:
        data = gebaut_bytes(quelle)
    except BauFehler as e:
        print('FEHLER: %s' % e)
        return 2
    ziel_ordner = a.nach or os.path.join(tempfile.gettempdir(), 'pakete-gebaut', os.path.basename(os.path.dirname(quelle)))
    os.makedirs(ziel_ordner, exist_ok=True)
    ziel = os.path.join(ziel_ordner, os.path.basename(quelle))
    with open(ziel, 'wb') as f:
        f.write(data)
    print('Gebaut: %s (%d KB)' % (ziel, len(data) // 1024))
    return 0


if __name__ == '__main__':
    sys.exit(main())
