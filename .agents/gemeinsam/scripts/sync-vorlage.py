"""
sync-vorlage.py - überträgt die Vorlagenblöcke (Stil, Knopfleiste, Dialoge, Script) aus templates/Standardvorlage.html
in die Layout-Vorlagen der Teams (Anpassungen/<team>/vorlagen/<Name>.html) und in alle Seiten in Unterricht/. So funktionieren Bewertung, Abgabe, SCORM, PDF-Export, Leerdruck, Hell/Dunkel und Lösungssperre
überall gleich.

Aufruf (im Projektordner, am Mac python3 statt python):
  python .agents/gemeinsam/scripts/sync-vorlage.py               Probelauf: zeigt, was sich ändern würde
  python .agents/gemeinsam/scripts/sync-vorlage.py --schreiben   Seiten in Unterricht/ aktualisieren
  ... --datei Unterricht/.../index.html [--datei ...]                              nur diese Seiten (auch eine neue Seite)
  ... --diff                                                                   Unterschiede je Block zeigen
  ... --pruefen                                                                Exitcode 1, wenn eine Seite abweicht
  ... --vorlagen                                                               Standardvorlage.html -> Layout-Vorlagen
                                                                               der Teams, dazu die Kern-Dateien und die
                                                                               Quell-Module (siehe unten)
Nach JEDER Änderung an Standardvorlage.html: erst --vorlagen, dann --schreiben (und die SCORM-Pakete neu bauen).
Nach dem Kopieren einer Vorlage für eine neue Seite: --datei <neue Seite> --schreiben (setzt u. a. die Schriften ein).

Blöcke:
  Standardvorlage.html:head|tools|modals|scripts   aus Standardvorlage.html (in jeder Seite)
  <team>/<Name>.html:stil|script                  aus Anpassungen/<team>/vorlagen/<Name>.html (Layout-Vorlage eines Teams): nur
                                                  Seiten, die diese Markierung tragen (also aus der Vorlage kopiert sind)
Team-Vorlagen (layouts): Eine Layout-Vorlage enthält die vier Blöcke aus Standardvorlage.html (markiert) und höchstens
je einen eigenen, markierten Block stil und script. Freie Vorlagen (<meta name="vorlage-art" content="frei">)
und Seiten daraus werden hier übersprungen. Prüfen: vorlage-pruefen.py.
Seiten ohne Markierungen bekommen sie beim ersten Lauf (Blöcke über feste Ankertexte gefunden, sonst Abbruch für diese Seite).
Altlasten (bis 06.12.2026 hieß die Vorlage Fachunterricht.html, Lernschritte kamen aus Allgemeinbildung.html): Eine Seite mit den
alten Markierungen oder Kern-Pfaden bekommt die neuen; trägt sie noch die Blöcke Allgemeinbildung.html:stil|script, fallen sie
weg und die Seite bekommt <meta name="kopf" content="band"> (Kopfband und Schritt-Leiste kommen aus dem Kern).
Alles außerhalb der Blöcke bleibt Byte für Byte erhalten.

Kern (kern/): --vorlagen schreibt zusätzlich Stil und Script der Vorlagen als Dateien: .agents/gemeinsam/templates/kern/
(Standardvorlage.head.css, Standardvorlage.scripts-1.js) und Anpassungen/<team>/vorlagen/kern/<Name>.stil.css|.script.js. Inhalt ist genau der Text zwischen den
Tags, Zeilenende \n (bauen.py passt es beim Bauen an die Seite an). --pruefen (ohne --datei) meldet, wenn eine
Kern-Datei nicht zur Vorlage passt. bauen.py setzt Seiten mit verlinktem Kern wieder zusammen.

Quell-Module (templates/src/, Plan Umbau-E-Learnings D8): Stil und Script von Standardvorlage.html liegen zusätzlich
in kleinen Dateien templates/src/<Kern-Datei>/<Nr>-<Name>.css|.js; aneinandergehängt (nach Namen sortiert) ergeben sie
genau den Inhalt der Kern-Datei. --vorlagen gleicht in beide Richtungen ab, mit der Kern-Datei als letztem Stand:
Module geändert -> in Standardvorlage.html übernehmen; Standardvorlage.html direkt geändert -> die Änderung in die Module
verteilen (difflib, nach Zeilen). Sind beide geändert, bricht --vorlagen ab, ohne etwas zu schreiben.

Schrift fürs Zeichnen (Fachunterricht Technisches Zeichnen): Seiten mit <meta name="schrift" content="zeichnen"> bekommen
im Platzhalter <style id="zeichen-schriften"></style> die Schriften aus dem Ordner im Schulprofil (schule.txt,
Schrift-Zeichnen, base64) und die Schriftzuweisung. --vorlagen schreibt sie einmal nach kern/schrift-zeichnen.css, eine
Seite mit ausgelagertem Kern verweist darauf (bauen.py setzt sie beim Bauen wieder als <style id="zeichen-schriften"> ein).
Im Ordner sagt schriften.txt, welche WOFF-Datei welcher Schnitt ist (Zeilen "Schnitt | <Datei> | <Familie> | <Gewicht> |
<Stil>", Familien: Zeichenschrift, Zeichenschrift Condensed, Zeichenschrift Norm) und was als Herkunft und Lizenz vor den
Schriften steht ("Hinweis | …"). Ist Schrift-Zeichnen leer, gibt es keine Datei, und die Seiten nehmen die Systemschrift.
In allen anderen Seiten und in den Vorlagen bleibt der Platzhalter leer.

Erscheinungsbild: --vorlagen setzt in Standardvorlage.html die Schulfarben aus dem Schulprofil (Zeile :root { --schul-… }
zwischen /* Erscheinungsbild: … */ und /* /Erscheinungsbild */, profil.schul_css()). Der Stil nutzt nur var(--schul-…), keine
festen Schulfarben. Seiten mit <meta name="kopf" content="band"> (dunkles Kopfband) bekommen das Logo aus dem Profil in
<div class="name">, wenn es dort fehlt; vorhandene Logos (bilder/) bleiben.
Das Logo für die Kopfzeile der A4-Blätter (var SCHUL_LOGO zwischen /* Schullogo: … */ und /* /Schullogo */) setzt
--vorlagen in Standardvorlage.html und das Quell-Modul ein; es kommt so über kern/ in alle Seiten.
Nur Python-Standardbibliothek (Windows und Mac).
Wegweiser (mit grep -n "^def <name>" springen, nur den Abschnitt lesen):
  Text-Hilfen: lesen, finde, genau_einmal  ·  Markierungen: markierung, bereich_markiert, bloecke_aus
  Schulprofil: schrift_css, schulfarben_einsetzen, bewertung_einsetzen, schullogo_einsetzen
  Vorlagen und Layouts: ist_frei, vorlage_von, team_vorlagen, layouts, sollbloecke  ·  Seite erneuern: aktualisiere, schreiben
  Kern-Dateien: kern_sollen, kern_abweichungen, kern_schreiben  ·  Module in src/: src_module, src_aufteilen, src_abgleich
  Aufruf: vorlagen_sync, main
"""
import argparse
import base64
import difflib
import glob
import importlib.util
import os
import re
import sys

HIER = os.path.dirname(os.path.abspath(__file__))
SKILL = os.path.dirname(HIER)
ROOT = os.path.dirname(os.path.dirname(SKILL))
TPL = os.path.join(SKILL, 'templates')
SRC = os.path.join(TPL, 'src')   # Quell-Module des Kerns: src/<Kern-Datei>/<Nr>-<Name>.css|.js
SRC_ZEILEN = 400                  # höchstens so viele Zeilen je Modul (pruefen.py: Fehler darüber)
FACH = os.path.join(TPL, 'Standardvorlage.html')
sys.path.insert(0, HIER)   # profil.py liegt daneben
import profil  # noqa: E402
_SCHRIFT = profil.wert('Schrift-Zeichnen', '')   # Ordner mit den WOFF-Teilmengen, leer = Systemschrift
SCHRIFTEN = os.path.join(ROOT, *_SCHRIFT.replace('\\', '/').split('/')) if _SCHRIFT else ''
CUSTOM = os.path.join(ROOT, 'Anpassungen')   # Vorlagen der Teams: Anpassungen/<team>/vorlagen/<Name>.html
FREI = re.compile(r'<meta\s+name="vorlage-art"\s+content="frei"\s*/?>', re.I)

F_BLOECKE = ('head', 'tools', 'modals', 'scripts')
A_BLOECKE = ('stil', 'script')   # eigene Blöcke einer Layout-Vorlage eines Teams
SCHRIFT_ID = 'zeichen-schriften'
PLATZHALTER = '<style id="%s"></style>' % SCHRIFT_ID
SCHRIFT_META = re.compile(r'<meta\s+name="schrift"\s+content="zeichnen"\s*/?>')

# Familien der Schrift fürs Zeichnen (schriften.txt im Ordner aus dem Schulprofil ordnet ihnen die WOFF-Dateien zu)
FAMILIEN = ('Zeichenschrift', 'Zeichenschrift Condensed', 'Zeichenschrift Norm')
ZUWEISUNG = (
    'body{font-family:"Zeichenschrift",Arial,sans-serif}',
    'h1,h2,h3,table,.tb{font-family:"Zeichenschrift Condensed","Zeichenschrift",Arial,sans-serif}',
    '.chnum,.phnum,.score{font-family:"Zeichenschrift Condensed","Zeichenschrift",sans-serif}',
    'main svg text{font-family:"Zeichenschrift Norm","Zeichenschrift",sans-serif}',
    'main svg.text-normal text{font-family:inherit}',
    '@page{@bottom-right{font-family:"Zeichenschrift",Arial,sans-serif}}',
)


class Fehler(Exception):
    pass


def lesen(path):
    with open(path, 'rb') as f:
        raw = f.read()
    bom = raw.startswith(b'\xef\xbb\xbf')
    return raw.decode('utf-8-sig'), bom


def eol_von(s):
    return '\r\n' if '\r\n' in s else '\n'


def norm(s, eol):
    return re.sub(r'\r?\n', eol, s)


def finde(s, what, start=0, name='', vor=False):
    i = s.find(what, start)
    if i < 0:
        raise Fehler('Ankertext für "%s" nicht gefunden: %s' % (name, what[:50]))
    return i


def genau_einmal(s, what, name):
    n = s.count(what)
    if n != 1:
        raise Fehler('Ankertext für "%s" steht %d-mal statt einmal: %s' % (name, n, what[:50]))
    return s.find(what)


def div_ende(s, start):
    """Ende (Index nach '</div>') des <div>, das bei start beginnt (verschachtelte divs mitgezählt)."""
    tief = 0
    for m in re.compile(r'<div\b|</div>').finditer(s, start):
        tief += 1 if m.group(0) != '</div>' else -1
        if tief == 0:
            return m.end()
    raise Fehler('Schließendes </div> nicht gefunden')


# ---------- Blöcke über Markierungen ----------

def markierung(datei, name):
    return '<!-- %s:%s -->' % (datei, name), '<!-- /%s:%s -->' % (datei, name)


def bereich_markiert(s, datei, name):
    """(Anfang, Ende) des Inhalts zwischen den Markierungen oder None."""
    op, cl = markierung(datei, name)
    i = s.find(op)
    if i < 0:
        return None
    j = s.find(cl, i)
    if j < 0 or s.find(op, i + 1) >= 0 or s.find(cl, j + 1) >= 0:
        raise Fehler('Markierung %s fehlt oder steht doppelt' % op)
    a = i + len(op)
    a += 2 if s.startswith('\r\n', a) else (1 if s.startswith('\n', a) else 0)
    e = j
    if s.endswith('\r\n', 0, e):
        e -= 2
    elif s.endswith('\n', 0, e):
        e -= 1
    return a, e


# ---------- Blöcke über Ankertexte (Seiten ohne Markierungen) ----------

def bereich_anker(s, name):
    if name == 'head':
        k = genau_einmal(s, "window.addEventListener('error'", 'head')
        a = s.rfind('<script>', 0, k)
        r = finde(s, ':root { --paper:', k, 'head')
        e = finde(s, '</style>', r, 'head') + len('</style>')
        if s.find('<style id="%s">' % SCHRIFT_ID, a, e + 200) >= 0:   # Platzhalter direkt danach gehört dazu
            p = s.find('<style id="%s">' % SCHRIFT_ID, a)
            e = finde(s, '</style>', p, 'head') + len('</style>')
        blk = s[a:e]
        if '@page' not in blk or 'Lösungssperre' not in blk and 'loesung' not in blk.lower():
            raise Fehler('Kopfblock sieht nicht wie die Vorlage aus')
        return a, e
    if name == 'tools':
        a = genau_einmal(s, '<div class="tools">', 'tools')
        e = finde(s, '</div>', a, 'tools') + len('</div>')
        if 'id="pdfBtn"' not in s[a:e]:
            raise Fehler('Knopfleiste ohne "PDF / Drucken" (id="pdfBtn")')
        return a, e
    if name == 'modals':
        dlg = '<dialog class="modal" id="pwModal"' in s   # seit dem Umbau <dialog>, ältere Seiten <div class="modal">
        tag = 'dialog' if dlg else 'div'
        m = genau_einmal(s, '<%s class="modal" id="pwModal"' % tag, 'modals')
        a = s.rfind('<!--', 0, m)
        if a < 0 or s[a:m].count('-->') != 1 or len(s[a:m].strip()) > 200:
            a = m
        sm = genau_einmal(s, '<%s class="modal" id="subModal"' % tag, 'modals')
        e = finde(s, '</dialog>', sm, 'modals') + len('</dialog>') if dlg else div_ende(s, sm)
        if 'subCancel' not in s[a:e] and 'subOk' not in s[a:e] and 'subModal' not in s[a:e]:
            raise Fehler('Dialoge unvollständig')
        return a, e
    if name == 'scripts':
        k = genau_einmal(s, '/* Minimaler PDF-Writer', 'scripts')
        a = s.rfind('<script>', 0, k)
        e1 = finde(s, '</script>', k, 'scripts') + len('</script>')
        m = re.compile(r'\s*<script>').match(s, e1)
        if not m:
            raise Fehler('Hauptscript folgt nicht direkt auf den PDF-Writer')
        e = finde(s, '</script>', m.end(), 'scripts') + len('</script>')
        blk = s[a:e]
        if ('function printBlank' not in blk and 'function leerVorbereiten' not in blk) or 'function makePdf' not in blk:
            raise Fehler('Hauptscript ohne Leerdruck (leerVorbereiten/printBlank) oder makePdf')
        return a, e
    if name == 'stil':
        k = genau_einmal(s, '/* Layout "Lernschritte": überschreibt', 'stil')
        a = s.rfind('<style>', 0, k)
        return a, finde(s, '</style>', k, 'stil') + len('</style>')
    if name == 'script':
        k = genau_einmal(s, '/* Layout "Lernschritte": Schritt-Leiste', 'script')
        a = s.rfind('<script>', 0, k)
        return a, finde(s, '</script>', k, 'script') + len('</script>')
    raise Fehler('Unbekannter Block ' + name)


def bloecke_aus(s, datei, namen):
    """Inhalt der Blöcke einer Vorlage (über Markierungen, sonst Ankertexte)."""
    out = {}
    for n in namen:
        b = bereich_markiert(s, datei, n)
        if b is None:
            b = bereich_anker(s, n)
        out[n] = s[b[0]:b[1]]
    return out


# ---------- Schriften ----------

_schrift_css = None


def schnitte():
    """(Hinweis, [(Datei, Familie, Gewicht, Stil)]) aus schriften.txt im Ordner der Schrift fürs Zeichnen."""
    liste = os.path.join(SCHRIFTEN, 'schriften.txt')
    if not os.path.exists(liste):
        raise Fehler('schriften.txt fehlt im Ordner der Schrift fürs Zeichnen (%s): sync-vorlage.py beschreibt das Format' % _SCHRIFT)
    hinweis, out = '', []
    for z in open(liste, encoding='utf-8-sig').read().splitlines():
        teile = [t.strip() for t in z.split('|')]
        if not z.strip() or z.lstrip().startswith('#'):
            continue
        if teile[0] == 'Hinweis' and len(teile) == 2:
            hinweis = teile[1]
        elif teile[0] == 'Schnitt' and len(teile) == 5 and teile[2] in FAMILIEN and teile[3].isdigit() \
                and teile[4] in ('normal', 'italic'):
            out.append((teile[1], teile[2], int(teile[3]), teile[4]))
        else:
            raise Fehler('schriften.txt: Zeile nicht verstanden (Schnitt | <Datei> | %s | <Gewicht> | normal/italic): %s'
                         % ('/'.join(FAMILIEN), z))
    if not out:
        raise Fehler('schriften.txt nennt keinen Schnitt: ' + liste)
    return hinweis, out


def schrift_css():
    global _schrift_css
    if _schrift_css is None:
        hinweis, liste = schnitte()
        zeilen = ['<style id="%s">' % SCHRIFT_ID,
                  '/* %sEingesetzt von sync-vorlage.py aus %s, Lizenztexte: %s/lizenzen */'
                  % (hinweis + ' ' if hinweis else '', _SCHRIFT, _SCHRIFT)]
        for datei, fam, w, st in liste:
            p = os.path.join(SCHRIFTEN, datei)
            if not os.path.exists(p):
                raise Fehler('Schriftdatei fehlt: ' + p)
            with open(p, 'rb') as f:
                b64 = base64.b64encode(f.read()).decode('ascii')
            zeilen.append('@font-face{font-family:"%s";font-weight:%d;font-style:%s;font-display:swap;'
                          'src:url(data:font/woff;base64,%s) format("woff")}' % (fam, w, st, b64))
        zeilen.extend(ZUWEISUNG)
        zeilen.append('</style>')
        _schrift_css = '\n'.join(zeilen)
    return _schrift_css


def will_zeichenschrift(s):
    kopf = s[:s.find('</head>')] if '</head>' in s else s
    return SCHRIFT_META.search(ohne_kommentare(kopf)) is not None


# ---------- Erscheinungsbild (Schulfarben und Logo aus dem Schulprofil) ----------

SCHULFARBEN = re.compile(r'(/\* Erscheinungsbild: (?:Haus|Schul)farben[^\n]*\*/\r?\n)([^\n]*?)(\r?\n[ \t]*/\* /Erscheinungsbild \*/)')
LOGO = re.compile(r'(<img class="logo" src=")(data:image/[a-z]+;base64,[A-Za-z0-9+/=]*)(" alt="Logo der Schule">)')


def schulfarben_einsetzen(s, dateiname):
    """Vorlagentext mit Schulfarben aus dem Schulprofil (ein Abschnitt /* Erscheinungsbild: … */)."""
    if len(SCHULFARBEN.findall(s)) != 1:
        raise Fehler('%s: Abschnitt /* Erscheinungsbild: … */ fehlt oder steht mehrmals im Stil' % dateiname)
    try:
        css = profil.schul_css()
    except profil.ProfilFehler as e:
        raise Fehler(str(e))
    return SCHULFARBEN.sub(lambda m: m.group(1) + '  ' + css + m.group(3), s)


# ---------- Bewertung (Anteile der Niveaus aus dem Schulprofil) ----------

BEWERTUNG = re.compile(r'(/\* Bewertung: [^\n]*\*/\r?\n)([ \t]*var (LW_PROFIL|LEVEL_WEIGHT) = )\{[^}\n]*\}(;[^\n]*\r?\n[ \t]*/\* /Bewertung \*/)')
SCORM_API = os.path.join(ROOT, '.agents', 'skills', 'baue-lernpaket', 'templates', 'scorm-api.js')


def bewertung_einsetzen(s, dateiname):
    """Text mit den Anteilen der Niveaus aus dem Schulprofil (ein Abschnitt /* Bewertung: … */ mit var LW_PROFIL bzw.
    var LEVEL_WEIGHT). Ohne Abschnitt unverändert."""
    if not BEWERTUNG.search(s):
        return s
    if len(BEWERTUNG.findall(s)) != 1:
        raise Fehler('%s: Abschnitt /* Bewertung: … */ steht mehrmals im Script' % dateiname)
    try:
        js = profil.gewichtung_js()
    except profil.ProfilFehler as e:
        raise Fehler(str(e))
    return BEWERTUNG.sub(lambda m: m.group(1) + m.group(2) + js + m.group(4), s)


SCHULLOGO = re.compile(r"(/\* Schullogo: [^\n]*\*/\r?\n[ \t]*var SCHUL_LOGO = )'[^'\n]*'(;\r?\n[ \t]*/\* /Schullogo \*/)")


def schullogo_einsetzen(s, dateiname):
    """Text mit dem Logo aus dem Schulprofil als data:-Adresse (ein Abschnitt /* Schullogo: … */ mit var SCHUL_LOGO,
    Kopfzeile der A4-Blätter). Ohne Abschnitt unverändert, ohne Logo im Profil leer."""
    if not SCHULLOGO.search(s):
        return s
    if len(SCHULLOGO.findall(s)) != 1:
        raise Fehler('%s: Abschnitt /* Schullogo: … */ steht mehrmals im Script' % dateiname)
    try:
        logo = profil.logo_data() if profil.wert('Logo', '') else ''
    except profil.ProfilFehler as e:
        raise Fehler(str(e))
    return SCHULLOGO.sub(lambda m: m.group(1) + "'" + logo + "'" + m.group(2), s)


def scorm_api_abweichung(schreibe=False):
    """scorm-api.js (LEVEL_WEIGHT) = Schulprofil? True, wenn sie abweicht (mit schreibe wird sie angepasst)."""
    alt, bom = lesen(SCORM_API)
    neu = bewertung_einsetzen(alt, 'scorm-api.js')
    if neu == alt:
        return False
    if schreibe:
        schreiben(SCORM_API, neu, bom)
    return True


# ---------- Vorlagen der Teams ----------

def ohne_kommentare(s):
    """Text ohne HTML-Kommentare und ohne Inhalt von <style> und <script>: Erkennungen von <meta …> sollen nur echte
    Tags treffen, nicht Erklärungen in CSS- oder JS-Kommentaren der Vorlage (solange der Stil noch in der Seite steht
    und nicht nach kern/ ausgelagert ist)."""
    s = re.sub(r'(?s)<!--.*?-->', '', s)
    return re.sub(r'(?is)(<(style|script)\b[^>]*>).*?(</\2\s*>)', r'\1\3', s)


def ist_frei(s):
    """Freie Vorlage oder Seite daraus: <meta name="vorlage-art" content="frei"> im Kopf."""
    kopf = s[:s.find('</head>')] if '</head>' in s else s
    return FREI.search(ohne_kommentare(kopf)) is not None


def vorlage_von(s):
    """Inhalt von <meta name="vorlage" content="<team>/<Name>.html"> im Kopf oder ''."""
    kopf = s[:s.find('</head>')] if '</head>' in s else s
    m = re.search(r'<meta\s+name="vorlage"\s+content="([^"]*)"\s*/?>', ohne_kommentare(kopf), re.I)
    return m.group(1).strip() if m else ''


def kennung(pfad):
    """Anpassungen/<team>/vorlagen/<Name>.html -> "<team>/<Name>.html" (so heißen die Markierungen der eigenen Blöcke)."""
    return '%s/%s' % (os.path.basename(os.path.dirname(os.path.dirname(pfad))), os.path.basename(pfad))


def team_vorlagen():
    """[(Kennung, Pfad, Text, BOM, frei?)] aller Vorlagen der Teams."""
    liste = []
    for p in sorted(glob.glob(os.path.join(CUSTOM, '*', 'vorlagen', '*.html'))):
        s, bom = lesen(p)
        liste.append((kennung(p), p, s, bom, ist_frei(s)))
    return liste


def eigene_bloecke(s, datei):
    """Die markierten eigenen Blöcke einer Layout-Vorlage: {'stil': Text, 'script': Text} (nur die vorhandenen)."""
    out = {}
    for n in A_BLOECKE:
        b = bereich_markiert(s, datei, n)
        if b is not None:
            out[n] = s[b[0]:b[1]]
    return out


def layouts():
    """{Kennung: {Block: Text}} für die Layout-Vorlagen der Teams (ohne die freien)."""
    lay = {}
    for k, _, s, _, frei in team_vorlagen():
        if not frei:
            lay[k] = eigene_bloecke(s, k)
    return lay


# ---------- Seite aktualisieren ----------

ALT_BLOCK = re.compile(r'[ \t]*<!-- Allgemeinbildung\.html:(stil|script) -->.*?<!-- /Allgemeinbildung\.html:\1 -->[ \t]*\r?\n?', re.S)


def altlasten(s):
    """Seite aus der Zeit vor Standardvorlage.html (neuer Text): Markierungen und Kern-Pfade von Fachunterricht.html
    umbenennen; Blöcke von Allgemeinbildung.html entfernen und dafür <meta name="kopf" content="band"> setzen."""
    for alt in ('Seite.html', 'Fachunterricht.html'):
        s = s.replace('<!-- %s:' % alt, '<!-- Standardvorlage.html:').replace('<!-- /%s:' % alt, '<!-- /Standardvorlage.html:')
    s = re.sub(r'(<(?:link rel="stylesheet" href|script src)="[^"]*kern/)Fachunterricht\.', r'\1Standardvorlage.', s)
    s, n = ALT_BLOCK.subn('', s)
    if n and not re.search(r'<meta\s+name="kopf"', ohne_kommentare(s)):
        eol = eol_von(s)
        m = re.search(r'<meta name="thema" content="[^"]*">\r?\n', s)
        i = m.end() if m else s.find('<title>')
        if i >= 0:
            s = s[:i] + '<meta name="kopf" content="band">' + eol + s[i:]
    return s


def ist_kopfband(s):
    return re.search(r'<meta\s+name="kopf"\s+content="band"', ohne_kommentare(s)) is not None


def layout_von(s, lay):
    """Kennungen der Layout-Vorlagen der Teams, deren Blöcke die Seite trägt."""
    return [k for k in sorted(lay) if any(markierung(k, n)[0] in s for n in lay[k])]


def sollbloecke(fach, lay, seite):
    """({(Datei, Block): Text}, [(Datei, Block)]) für eine Seite: die vier Blöcke aus Standardvorlage.html und die
    eigenen Blöcke ihres Layouts."""
    soll = {('Standardvorlage.html', n): fach[n] for n in F_BLOECKE}
    if will_zeichenschrift(seite) and SCHRIFTEN:
        if PLATZHALTER not in fach['head']:
            raise Fehler('Platzhalter für die Schrift fürs Zeichnen fehlt in Standardvorlage.html')
        soll[('Standardvorlage.html', 'head')] = fach['head'].replace(PLATZHALTER, schrift_css())
    for k in layout_von(seite, lay):
        for n in A_BLOECKE:
            if n in lay[k] and markierung(k, n)[0] in seite:
                soll[(k, n)] = lay[k][n]
    return soll, list(soll)


def ist_ausgelagert(block):
    """True, wenn der Block statt Stil und Script Verweise auf Dateien in kern/ trägt (bauen.py --auslagern)."""
    return re.search(r'<link rel="stylesheet" href="[^"]*kern/|<script src="[^"]*kern/', block) is not None


def aktualisiere(s, fach, lay, ordner=None):
    """Neuer Text und Bericht je Block. lay: layouts(). ordner: Ordner der Seite. Ausgelagerte Blöcke (Verweise auf kern/)
    bleiben ausgelagert: Stil und Script stehen dann in den Kern-Dateien, der Block wird mit den Verweisen verglichen
    (richtige Datei, richtige Tiefe), nur tools, modals, das Fehler-Script und die Schrift fürs Zeichnen werden gleichgehalten."""
    s = altlasten(s)
    eol = eol_von(s)
    soll, namen = sollbloecke(fach, lay, s)
    stellen = []
    for datei, n in namen:
        b = bereich_markiert(s, datei, n)
        neu_markiert = b is None
        if b is None:
            b = bereich_anker(s, n)
        stellen.append((b[0], b[1], datei, n, neu_markiert))
    stellen.sort()
    for x, y in zip(stellen, stellen[1:]):
        if x[1] > y[0]:
            raise Fehler('Blöcke %s und %s überlappen' % (x[3], y[3]))
    out, pos, bericht = [], 0, []
    for a, e, datei, n, neu_markiert in stellen:
        alt = s[a:e]
        neu = norm(soll[(datei, n)], eol)
        if ordner and not neu_markiert and ist_ausgelagert(alt):
            b = _bauen()
            try:
                neu = b.auslagern_block(neu, datei, n, ordner)[0]
            except b.BauFehler as e:
                raise Fehler(str(e))
        out.append(s[pos:a])
        if neu_markiert:
            op, cl = markierung(datei, n)
            out.append(op + eol + neu + eol + cl)
        else:
            out.append(neu)
        pos = e
        if alt == neu:
            st = 'gleich' + (', Markierung ergänzt' if neu_markiert else '')
        else:
            al, nl = alt.splitlines(), neu.splitlines()
            plus = sum(1 for l in difflib.ndiff(al, nl) if l.startswith('+ '))
            minus = sum(1 for l in difflib.ndiff(al, nl) if l.startswith('- ')) if len(al) + len(nl) < 6000 else 0
            st = 'aktualisiert (+%d/-%d Zeilen)' % (plus, minus) + (', Markierung ergänzt' if neu_markiert else '')
        bericht.append((n, st, alt, neu))
    out.append(s[pos:])
    neu_s, st = band_logo(''.join(out))
    if st:
        bericht.append(('logo', st, '', ''))
    return neu_s, bericht


def band_logo(s):
    """Seite mit <meta name="kopf" content="band"> (dunkles Kopfband): fehlt in <div class="name"> das Logo, kommt das
    Logo aus dem Schulprofil hinein (bauen.py --bilder lagert es wie gewohnt nach bilder/ aus). (Text, Bericht oder '')."""
    if not ist_kopfband(s):
        return s, ''
    m = re.search(r'<div class="name">', s)
    if not m or s.count('<div class="name">') != 1:
        return s, ''
    if re.match(r'\s*<img class="logo"', s[m.end():]):
        return s, ''
    try:
        logo = profil.logo_data() if profil.wert('Logo', '') else ''
    except profil.ProfilFehler as e:
        raise Fehler(str(e))
    if not logo:
        return s, ''
    return s[:m.end()] + '<img class="logo" src="' + logo + '" alt="Logo der Schule">' + s[m.end():], 'Logo der Schule ergänzt (Kopfband)'


def pruefe_ergebnis(alt, neu, zeichenschrift):
    if not neu.lstrip('﻿').lower().startswith('<!doctype html>'):
        raise Fehler('Erste Zeile ist nicht <!doctype html>')
    if not neu.rstrip().endswith('</html>'):
        raise Fehler('Datei endet nicht mit </html>')
    for tag in ('<script', '<style'):
        d = neu.count(tag) - alt.count(tag)
        erlaubt = (0, 1) if tag == '<style' else (0,)
        if d not in erlaubt:
            raise Fehler('Anzahl %s ändert sich um %d' % (tag, d))
    for t in ('function leerVorbereiten', 'id="pwModal"', 'id="pdfBtn"'):
        if neu.count(t) != 1:
            raise Fehler('%s steht %d-mal in der Seite' % (t, neu.count(t)))
    if zeichenschrift and SCHRIFTEN and '@font-face{font-family:"Zeichenschrift"' not in neu:
        raise Fehler('Schrift fürs Zeichnen wurde nicht eingesetzt')


def schreiben(path, text, bom):
    data = (b'\xef\xbb\xbf' if bom else b'') + text.encode('utf-8')
    tmp = path + '.__sync__'
    with open(tmp, 'wb') as f:
        f.write(data)
    os.replace(tmp, path)


def kurz(zeile):
    if 'base64,' in zeile and len(zeile) > 200:
        return re.sub(r'base64,[A-Za-z0-9+/=]{40,}', 'base64,[…]', zeile)[:200]
    return zeile[:200]


_BAUEN = []


def _bauen():
    """bauen.py als Modul, einmal geladen (sein Zwischenspeicher für die Kern-Dateien bleibt erhalten)."""
    if not _BAUEN:
        spec = importlib.util.spec_from_file_location('bauen', os.path.join(HIER, 'bauen.py'))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        _BAUEN.append(mod)
    return _BAUEN[0]


def kern_sollen(fach_s):
    """{Pfad: Text} aller Kern-Dateien, die sich aus den Vorlagen ergeben (Zeilenende LF)."""
    b = _bauen()
    soll = {}

    def aufnehmen(kennung, bloecke):
        for name, text in bloecke.items():
            for _, _, _, datei, inhalt in b.stuecke(text, kennung, name):
                soll[os.path.join(b.kern_ordner(kennung), datei)] = b.kern_text(inhalt)
    aufnehmen('Standardvorlage.html', bloecke_aus(fach_s, 'Standardvorlage.html', F_BLOECKE))
    if SCHRIFTEN:   # Schrift fürs Zeichnen: der Inhalt von <style id="zeichen-schriften">, einmal für alle Seiten
        css = schrift_css()
        soll[os.path.join(b.KERN_TPL, b.SCHRIFT_DATEI)] = b.kern_text(css[css.index('>') + 1:css.rindex('</style>')])
    for k, _, s, _, frei in team_vorlagen():
        if not frei:
            aufnehmen(k, eigene_bloecke(s, k))
    return soll


def kern_abweichungen(fach_s):
    """[(Pfad, Zustand)] der Kern-Dateien, die fehlen, abweichen oder überzählig sind."""
    b = _bauen()
    soll = kern_sollen(fach_s)
    out = []
    for p, text in sorted(soll.items()):
        if not os.path.isfile(p):
            out.append((p, 'fehlt'))
        elif open(p, 'rb').read().decode('utf-8').replace('\r\n', '\n') != text:
            out.append((p, 'weicht ab'))
    ordner = {b.KERN_TPL}
    if os.path.isdir(CUSTOM):
        ordner |= {os.path.join(CUSTOM, d, 'vorlagen', 'kern') for d in os.listdir(CUSTOM)
                   if os.path.isdir(os.path.join(CUSTOM, d, 'vorlagen'))}
    for o in sorted(ordner):
        for p in sorted(glob.glob(os.path.join(o, '*'))):
            if os.path.isfile(p) and p not in soll:
                out.append((p, 'überzählig'))
    return out


def kern_schreiben(fach_s, schreibe=True):
    """Kern-Dateien schreiben (mit schreibe=False nur zählen). Rückgabe: Zahl der abweichenden Dateien."""
    soll = kern_sollen(fach_s)
    abw = kern_abweichungen(fach_s)
    for p, zustand in abw:
        rel = os.path.relpath(p, ROOT).replace(os.sep, '/')
        if schreibe:
            if zustand == 'überzählig':
                os.remove(p)
            else:
                os.makedirs(os.path.dirname(p), exist_ok=True)
                with open(p, 'wb') as f:
                    f.write(soll[p].encode('utf-8'))
        print('%s %s.' % (rel, {'fehlt': 'geschrieben', 'weicht ab': 'aktualisiert', 'überzählig': 'entfernt'}[zustand]
                          if schreibe else zustand + ' (sync-vorlage.py --vorlagen)'))
    if not abw:
        print('Kern-Dateien (%d) sind aktuell.' % len(soll))
    return len(abw)


# ---------- Quell-Module (templates/src/) ----------

def _lf(pfad):
    with open(pfad, 'rb') as f:
        return f.read().decode('utf-8').replace('\r\n', '\n')


def src_ordner():
    """Kern-Dateien von Standardvorlage.html, für die es Quell-Module gibt (Namen der Ordner in templates/src/)."""
    if not os.path.isdir(SRC):
        return []
    return sorted(d for d in os.listdir(SRC) if d.startswith('Standardvorlage.') and os.path.isdir(os.path.join(SRC, d)))


def src_module(datei):
    """Pfade der Module einer Kern-Datei in der Reihenfolge, in der sie aneinandergehängt werden."""
    o = os.path.join(SRC, datei)
    return [os.path.join(o, n) for n in sorted(os.listdir(o)) if not n.startswith('.') and os.path.isfile(os.path.join(o, n))]


def src_text(datei):
    """Die Module einer Kern-Datei aneinandergehängt (Zeilenende LF)."""
    return ''.join(_lf(p) for p in src_module(datei))


def vorlage_stuecke(fach_s):
    """{Kern-Datei: (Anfang, Ende)} des Inhalts der auslagerbaren Elemente im ganzen Text von Standardvorlage.html."""
    b = _bauen()
    out = {}
    for n in F_BLOECKE:
        ber = bereich_markiert(fach_s, 'Standardvorlage.html', n) or bereich_anker(fach_s, n)
        block = fach_s[ber[0]:ber[1]]
        for a, e, _, datei, inhalt in b.stuecke(block, 'Standardvorlage.html', n):
            i = ber[0] + a + block[a:e].index('>') + 1
            out[datei] = (i, i + len(inhalt))
    return out


def src_aufteilen(alte, neu):
    """Verteilt den neuen Text (LF) zeilenweise auf die Module, deren bisherige Texte alte sind: Unveränderte Zeilen
    bleiben in ihrem Modul, geänderte kommen in das Modul der ersten ersetzten Zeile, neue Zeilen an einer Modulgrenze
    ans Ende des vorderen Moduls. Rückgabe: neue Texte in derselben Reihenfolge."""
    alt_z, besitzer = [], []
    for i, t in enumerate(alte):
        z = t.splitlines(True)
        alt_z += z
        besitzer += [i] * len(z)
    neu_z = neu.splitlines(True)
    out = [[] for _ in alte]
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, alt_z, neu_z, autojunk=False).get_opcodes():
        if tag == 'equal':
            for k in range(i2 - i1):
                out[besitzer[i1 + k]].append(neu_z[j1 + k])
        elif j2 > j1:
            if not besitzer:
                ziel = 0
            elif i1 >= len(besitzer):
                ziel = besitzer[-1]
            elif tag == 'replace' or i1 == 0 or besitzer[i1 - 1] == besitzer[i1]:
                ziel = besitzer[i1]
            else:
                ziel = besitzer[i1 - 1]
            out[ziel] += neu_z[j1:j2]
    return [''.join(z) for z in out]


def src_schreiben(datei, text):
    """Den Text einer Kern-Datei auf ihre Module verteilen und geänderte Module schreiben (LF)."""
    pfade = src_module(datei)
    for p, t in zip(pfade, src_aufteilen([_lf(p) for p in pfade], text)):
        if _lf(p) != t:
            with open(p, 'wb') as f:
                f.write(t.encode('utf-8'))


def src_abweichungen(fach_s):
    """[(Kern-Datei, Text aus der Vorlage)] der Quell-Module, die nicht zu Standardvorlage.html passen."""
    b = _bauen()
    stuecke = vorlage_stuecke(fach_s)
    out = []
    for datei in src_ordner():
        if datei not in stuecke:
            raise Fehler('templates/src/%s/: Standardvorlage.html hat kein Element für diese Kern-Datei' % datei)
        t = b.kern_text(fach_s[stuecke[datei][0]:stuecke[datei][1]])
        if src_text(datei) != t:
            out.append((datei, t))
    return out


def src_abgleich(fach_s, schreibe=True):
    """Quell-Module und Standardvorlage.html abgleichen (Richtung über die Kern-Datei als letzten Stand, siehe oben).
    Rückgabe: (Text von Standardvorlage.html, Zahl der Abweichungen). Schreibt nur die Module, die Vorlage schreibt der
    Aufrufer."""
    b = _bauen()
    stuecke = vorlage_stuecke(fach_s)
    eol = eol_von(fach_s)
    abw = src_abweichungen(fach_s)
    aenderungen = []
    for datei, t in abw:
        s = src_text(datei)
        kp = os.path.join(b.KERN_TPL, datei)
        k = _lf(kp) if os.path.isfile(kp) else None
        rel = 'templates/src/%s/' % datei
        if k == t:   # Vorlage seit dem letzten Lauf unverändert: Die Module sind neuer
            aenderungen.append((stuecke[datei], norm(s, eol)))
            print('%s -> Standardvorlage.html %s.' % (rel, 'übernommen' if schreibe else 'weicht ab (sync-vorlage.py --vorlagen)'))
        elif k == s:   # Vorlage direkt geändert: in die Module verteilen
            if schreibe:
                src_schreiben(datei, t)
            print('Standardvorlage.html -> %s %s.' % (rel, 'übernommen' if schreibe else 'weicht ab (sync-vorlage.py --vorlagen)'))
        else:
            raise Fehler('%s und Standardvorlage.html sind beide geändert (%s ist der letzte gemeinsame Stand). Eine der '
                         'beiden Änderungen zurücknehmen (git diff zeigt sie), dann erneut --vorlagen.'
                         % (rel, os.path.relpath(kp, ROOT).replace(os.sep, '/')))
    for (a, e), neu in sorted(aenderungen, reverse=True):   # von hinten, damit die Stellen gültig bleiben
        fach_s = fach_s[:a] + neu + fach_s[e:]
    return fach_s, len(abw)


def kern_einsetzen(s, fach, name):
    """Die vier Blöcke aus Standardvorlage.html in eine Vorlage einsetzen (über die Markierungen). Neuer Text."""
    eol = eol_von(s)
    for n in F_BLOECKE:
        b = bereich_markiert(s, 'Standardvorlage.html', n)
        if b is None:
            raise Fehler('%s: Markierung Standardvorlage.html:%s fehlt' % (name, n))
        s = s[:b[0]] + norm(fach[n], eol) + s[b[1]:]
    return s


def vorlagen_sync(fach_s, schreibe=True):
    """Standardvorlage.html -> Layout-Vorlagen der Teams und Kern. Rückgabe: Zahl der Vorlagen und Dateien, die
    abweichen (mit schreibe werden sie aktualisiert)."""
    _, fach_bom = lesen(FACH)
    fach_alt = fach_s
    fach_s, abweichend = src_abgleich(fach_s, schreibe)   # Quell-Module (templates/src/) <-> Vorlage
    fach_neu = schulfarben_einsetzen(fach_s, 'Standardvorlage.html') if SCHULFARBEN.search(fach_s) else fach_s
    fach_neu = bewertung_einsetzen(fach_neu, 'Standardvorlage.html')   # Anteile der Niveaus aus dem Profil
    fach_neu = schullogo_einsetzen(fach_neu, 'Standardvorlage.html')   # Logo für die A4-Blätter aus dem Profil
    if scorm_api_abweichung(schreibe):
        abweichend += 1
        print('scorm-api.js %s.' % ('Gewichtung aus dem Schulprofil übernommen' if schreibe else 'weicht vom Schulprofil ab (sync-vorlage.py --vorlagen)'))
    if fach_neu != fach_s:
        abweichend += 1
    if fach_neu != fach_alt:
        if schreibe:
            schreiben(FACH, fach_neu, fach_bom)
        print('Standardvorlage.html %s.' % ('aktualisiert' if schreibe else 'weicht ab (sync-vorlage.py --vorlagen)'))
        fach_s = fach_neu
    if schreibe:   # Schulfarben, Gewichtung und Logo aus dem Profil stehen auch in den Quell-Modulen
        for datei, t in src_abweichungen(fach_s):
            src_schreiben(datei, t)
    fach = bloecke_aus(fach_s, 'Standardvorlage.html', F_BLOECKE)
    for n in F_BLOECKE:
        print('%-8s %7d Zeichen aus Standardvorlage.html' % (n, len(fach[n])))
    liste = []
    for k, p, s, b, frei in team_vorlagen():
        anzeige = 'Anpassungen/%s/vorlagen/%s' % tuple(k.split('/', 1))
        if frei:
            print('%s: freie Vorlage (übersprungen)' % anzeige)
            continue
        liste.append((anzeige, p, s, kern_einsetzen(s, fach, anzeige), b))
    for name, p, alt, neu, bom in liste:
        if neu == alt:
            print('%s ist aktuell.' % name)
            continue
        abweichend += 1
        if schreibe:
            schreiben(p, neu, bom)
        print('%s %s.' % (name, 'aktualisiert' if schreibe else 'weicht ab (sync-vorlage.py --vorlagen)'))
    abweichend += kern_schreiben(fach_s, schreibe)
    return abweichend


def main(argv=None):
    profil.utf8_ausgabe()
    ap = argparse.ArgumentParser(description='Vorlagenblöcke aus Standardvorlage.html in die Layout-Vorlagen der Teams '
                                 'und die Seiten in Unterricht/ übertragen.')
    ap.add_argument('--schreiben', action='store_true', help='Seiten wirklich ändern (sonst Probelauf)')
    ap.add_argument('--datei', action='append', default=[], help='nur diese Seite(n)')
    ap.add_argument('--diff', action='store_true', help='Unterschiede je Block zeigen')
    ap.add_argument('--pruefen', action='store_true', help='Exitcode 1, wenn eine Seite von der Vorlage abweicht')
    ap.add_argument('--vorlagen', action='store_true', help='nur Standardvorlage.html -> Quell-Module, Kern und '
                    'Layout-Vorlagen der Teams (mit --pruefen: nichts schreiben, Exitcode 1 bei Abweichung)')
    a = ap.parse_args(argv)

    fach_s, _ = lesen(FACH)
    if a.vorlagen:
        try:
            abweichend = vorlagen_sync(fach_s, schreibe=not a.pruefen)
        except Fehler as e:
            print('FEHLER: ' + str(e))
            return 2
        return 1 if a.pruefen and abweichend else 0

    try:
        fach = bloecke_aus(fach_s, 'Standardvorlage.html', F_BLOECKE)
        lay = layouts()
    except Fehler as e:
        print('FEHLER: ' + str(e))
        return 2

    if a.datei:
        seiten = [os.path.abspath(p) for p in a.datei]
    else:
        seiten = sorted(glob.glob(os.path.join(ROOT, 'Unterricht', '**', '*.html'), recursive=True))
    abweichend, fehler, geaendert, ausgelagert = 0, 0, 0, False
    for p in seiten:
        rel = os.path.relpath(p, ROOT)
        s, bom = lesen(p)
        ausgelagert = ausgelagert or ist_ausgelagert(s)
        if ('/* Minimaler PDF-Writer' not in s and markierung('Standardvorlage.html', 'scripts')[0] not in s
                and markierung('Fachunterricht.html', 'scripts')[0] not in s) or ist_frei(s):
            if a.datei:
                print('%s: %s (übersprungen)' % (rel, 'Seite aus einer freien Vorlage' if ist_frei(s)
                                                 else 'keine Seite aus der Vorlage'))
            continue
        try:
            ordner = os.path.dirname(p)
            neu, bericht = aktualisiere(s, fach, lay, ordner)
            b = _bauen()
            try:   # geprüft wird die gebaute Fassung (bei ausgelagertem Kern liegen Stil und Script in kern/)
                neu_gebaut = b.gebaut_text(neu, ordner)
            except b.BauFehler as e:
                raise Fehler(str(e))
            try:
                alt_gebaut = b.gebaut_text(s, ordner)
            except b.BauFehler:
                alt_gebaut = neu_gebaut   # alte Verweise kaputt (falsche Datei oder Tiefe): die neuen ersetzen sie
            pruefe_ergebnis(alt_gebaut, neu_gebaut, will_zeichenschrift(s))
        except Fehler as e:
            fehler += 1
            print('FEHLER %s: %s (Seite nicht geändert)' % (rel, e))
            continue
        layout = ', '.join(layout_von(s, lay)) or ('Kopfband' if ist_kopfband(altlasten(s)) else 'Schriftfeld')
        print('%s  [%s%s]' % (rel, layout, ', Schrift fürs Zeichnen' if will_zeichenschrift(s) else ''))
        for n, st, alt, nn in bericht:
            print('    %-8s %s' % (n, st))
            if a.diff and alt != nn:
                for z in difflib.unified_diff(alt.splitlines(), nn.splitlines(), 'Seite', 'Vorlage', n=1, lineterm=''):
                    print('      ' + kurz(z))
        if neu != s:
            abweichend += 1
            if a.schreiben:
                schreiben(p, neu, bom)
                geaendert += 1
                print('    -> geschrieben (%d KB)' % (len(neu.encode('utf-8')) // 1024))
    print()
    kern_fehler = 0
    if a.pruefen and (not a.datei or ausgelagert):   # ausgelagerte Seite: Sie lädt Stil und Script aus kern/
        kern_fehler = kern_schreiben(fach_s, schreibe=False)
    print('%d Seiten weichen ab, %d geschrieben, %d Fehler.%s' % (
        abweichend, geaendert, fehler, '' if a.schreiben or not abweichend else ' Probelauf: mit --schreiben übernehmen.'))
    if fehler:
        return 2
    if a.pruefen and (abweichend or kern_fehler):
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
