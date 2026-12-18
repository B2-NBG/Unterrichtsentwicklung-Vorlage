"""
seite-pruefen.py - HTML-Prüfung aus AGENTS.md für eine Seite, plus Test im Headless-Browser.

Aufruf (im Projektordner, am Mac python3 statt python):
  python .agents/gemeinsam/scripts/seite-pruefen.py Unterricht/.../index.html [weitere Seiten]
      [--arbeitsordner <Ordner>]   wohin Screenshot, Leerdruck-PDF und PDF-Export kommen (Standard: Temp-Ordner)
      [--ohne-browser]             nur die statischen Prüfungen
      [--schnell]                  Zwischenprüfung beim Bauen: statisch + ein Browser-Start (roter Fehlerkasten), ohne
                                   Screenshot, Leerdruck und PDF-Export. Vor "fertig" einmal ohne --schnell (abschluss.md).

Geprüft wird die GEBAUTE Fassung (bauen.py: Kern aus kern/ und Bilder aus bilder/ eingebettet, das ist die Seite, die ins
Lernpaket kommt). Eine Seite in alter Form (alles eingebettet) ist ihre eigene gebaute Fassung. Dazu die Quelle selbst:
<link> und <script src> zeigen nur auf Dateien in kern/ (oder bilder/), die es gibt, und die Quelle lädt im Browser
ohne Fehlerkasten.
Statisch: Anfang <!doctype html>, Ende </html>, Tag-Paare, Platzhalter/TODO/TEMPLATE-Kommentar/Markdown-Zeichen,
keine externen src/link, Personendaten (personendaten.py: Mail-Adressen, Bild-Metadaten als Fehler, Telefon und
Geburtsdatum als Hinweis), Herkunft (herkunft.py, quellen.md: neue Seite ohne quellen/herkunft.txt, Bild ohne Zeile,
rote Einträge, CC BY ohne Angabe auf der Seite als Fehler, Bestand ohne Herkunft und gelbe Einträge als Hinweis), doppelte data-k, Bilder ohne alt-Text (Fehler), Sprünge in der Überschriftenfolge (Hinweis),
Felder in .print-alt, Ergebnis einer interaktiven Aufgabe (data-score) ohne Papierfassung,
Schriften fürs Zeichnen gefüllt und alle Zeichen der Seite in den Schriften vorhanden, Vorlagenblöcke aktuell (sync-vorlage.py).
Zeichnungen im Maßstab (massstab.py): data-massstab und data-einheiten-je-mm gültig, Maßstab wie in der Beschreibung, Maßzahlen passen
zu den Maßlinien (Fehler); Zeichenaufgabe (data-typ="skizze") mit Abbildung ohne data-massstab (Hinweis).
Felder (felder.py): Gegen den früheren Stand (--gegen, Standard origin/main) fehlt kein Feld, keines hat die Art oder
weniger Auswahl-Einträge, sonst gingen gespeicherte Eingaben verloren (Fehler; gewollt: <meta name="felder-entfernt">).
Seiten aus einer Vorlage eines Teams (<meta name="vorlage" content="<team>/<Name>.html">): Die Vorlage gibt es.
Seiten aus einer freien Vorlage (<meta name="vorlage-art" content="frei">): Lösungen stehen hinter dem Hash; Vorlagenblöcke, Leerdruck und PDF-Export werden nicht geprüft (keine Bewertung).
Anleitungen zu einem Test (Skill moodle-test, index.html in Test-<…>/ neben Test-<…>.mbz): keine {{…}}-Platzhalter
übrig; Leerdruck und PDF-Export werden nicht geprüft (nur für Lehrkräfte, kein PDF-Knopf, gedruckt wird mit "Drucken").
Browser (Edge oder Chrome, headless, auf KOPIEN im Arbeitsordner, die Seite selbst bleibt unverändert):
  1. Seite laden: kein roter Fehlerkasten (auch keine unbehandelte Promise-Ablehnung), Screenshot <name>-ansicht.png
  2. Leeres Arbeitsblatt (Wahl im Druckdialog, unsichtbarer Knopf #blankBtn, ohne Lehrkraft-Modus, A4-Vorschau) als <name>-leerdruck.pdf.
     In den A4-Blättern: nie Lösungen, Lehrkraft-Teile oder Eingaben (Fehler), nichts breiter als das Blatt (Fehler),
     Blätter, deren Inhalt nach unten überläuft (Hinweis), Zeichnungen im Maßstab auf 0,5 mm genau und ganz im Druckbereich (Fehler).
  3. "PDF / Drucken" (A4-Vorschau ausgefüllt, druckfertig) als <name>-export.pdf, mit Zahl der Blätter
Die PDFs und das Bild danach mit dem Lesewerkzeug der KI ansehen (`werkzeuge.md`).
Exitcode 0 = alles bestanden, 1 = Fehler gefunden. Nur Python-Standardbibliothek.
Wegweiser (mit grep -n "^def <name>" springen, nur den Abschnitt lesen):
  Nachbar-Skripte: bausteine, sync, bauen, personendaten, felder, herkunft, massstab  ·  Schriften: woff_tabellen, schrift_zeichen
  Statisch: modul_pruefen, statisch, vorlage_pruefen  ·  Browser: browser, kopie, lauf, im_browser (--schnell)  ·  Aufruf: main
"""
import argparse
import base64
import html
import json
import os
import re
import shutil
import struct
import subprocess
import sys
import tempfile
import zlib

HIER = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HIER)))
BROWSER = (
    r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
    r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
    r'C:\Program Files\Google\Chrome\Application\chrome.exe',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
)
BLANK_ALT = 'try { window.print(); } finally { endBlank(); }'   # Leerdruck vor der A4-Vorschau (Seiten mit eingebautem Script)
BLANK_A4 = 'function a4DruckBereit()'                           # A4-Vorschau im Kern (Umbau E-Learnings, Paket C)
PASSWORT_DATEI = '.agents/gemeinsam/data/solution-password.txt'
_SYNC = []
_BAUEN = []
_BAUSTEINE = []

ENUM_WERTE = {
    'data-rolle': frozenset({'einstieg', 'info', 'material', 'fakt', 'position', 'quelle', 'uebung', 'aufgabe',
                             'streitfrage', 'sicherung', 'pruefung', 'warnung', 'fall', 'merke', 'warn',
                             'einstiegs-check'}),
    'data-typ': frozenset({'auswahl', 'zuordnung', 'lueckentext', 'rechnung', 'freitext', 'markieren', 'skizze', 'simulation'}),
    'data-form': frozenset({'einzel', 'partner', 'gruppe', 'plenum', 'wahl'}),
    'data-wertung': frozenset({'wissen', 'bearbeitet', 'meinung', 'uebung'}),
    'data-niveau': frozenset({'einsteiger', 'pruefung', 'profi', 'foundation', 'core', 'challenge'}),
    'data-afb': frozenset({'1', '2', '3', 'i', 'ii', 'iii'}),
    'data-ort': frozenset({'klassenzimmer', 'pc', 'werkstatt', 'hausaufgabe'}),
}


VORLAGEN_FARBEN = ('accent', 'paper', 'panel', 'ink', 'ink2', 'line', 'band', 'amber', 'blue', 'blueSoft', 'red', 'green', 'yellow', 'teal')


def zusatz_stil_hinweise(s):
    """Zusätzliche <style>-Blöcke (Module, eigene Interaktivität) dürfen die Farben der Vorlage nicht umstellen:
    keine Seitenvariablen auf :root, keine Regel für alle Knöpfe (button, main button). Liefert Hinweise."""
    if 'Standardvorlage.html:tools' not in s:   # nur Seiten aus der Standardvorlage
        return []
    rest = re.sub(r'<!-- (Standardvorlage\.html:[\w-]+) -->.*?<!-- /\1 -->', '', s, flags=re.S)
    aus = []
    for m in re.finditer(r'<style\b([^>]*)>(.*?)</style>', rest, re.S):
        if 'zeichen-schriften' in m.group(1):
            continue
        css = re.sub(r'/\*.*?\*/', '', m.group(2), flags=re.S)
        for sel, inhalt in re.findall(r'([^{}]+)\{([^{}]*)\}', css):
            sel = sel.strip()
            if sel.startswith('@'):
                continue
            teile = [t.strip() for t in sel.split(',')]
            if any(re.fullmatch(r':root(?:\[[^\]]*\]|:[\w-]+(?:\([^)]*\))?)*', t) for t in teile):   # nur die Seite selbst, nicht :root .modul
                v = sorted(set(re.findall(r'--(%s)\s*:' % '|'.join(VORLAGEN_FARBEN), inhalt)))
                if v:
                    aus.append('Zusatz-Stil ändert Farben der Vorlage auf :root (--%s): eigene Variablen mit eigenem Namen nehmen (baue-e-learning, module-grafiken.md)' % ', --'.join(v))
            if any(re.fullmatch(r'(?:main\s+)?button(?::[\w-]+(?:\([^)]*\))?)*', t) for t in teile):
                aus.append('Zusatz-Stil gestaltet alle Knöpfe (%s): nur die eigenen Knöpfe des Moduls (Klasse oder ID), sonst sehen Prüfen und Tipps anders aus (module-grafiken.md)' % sel[:40])
    return list(dict.fromkeys(aus))

def _aktivitaeten():
    """aktivitaeten.py (liegt daneben): die eine Stelle für Test- und KI-Chat-Ordner."""
    import importlib.util
    spec = importlib.util.spec_from_file_location('aktivitaeten', os.path.join(HIER, 'aktivitaeten.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def massstab():
    """massstab.py (liegt daneben): maßstabsgetreue Zeichnungen (data-massstab) in der Quelle prüfen."""
    import importlib.util
    spec = importlib.util.spec_from_file_location('massstab', os.path.join(HIER, 'massstab.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


aktivitaeten = _aktivitaeten()


def bausteine():
    """bausteine.py als Modul (DOM-Parser und Datumshilfe)."""
    if not _BAUSTEINE:
        import importlib.util
        sys.dont_write_bytecode = True
        spec = importlib.util.spec_from_file_location('bausteine', os.path.join(HIER, 'bausteine.py'))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        _BAUSTEINE.append(mod)
    return _BAUSTEINE[0]


def sync():
    """sync-vorlage.py als Modul (Vorlagen der Teams: ist_frei, vorlage_von)."""
    if not _SYNC:
        import importlib.util
        sys.dont_write_bytecode = True
        spec = importlib.util.spec_from_file_location('sync_vorlage', os.path.join(HIER, 'sync-vorlage.py'))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        _SYNC.append(mod)
    return _SYNC[0]


def bauen():
    """bauen.py als Modul (gebaut: die Seite mit eingebettetem Kern und Bildern)."""
    if not _BAUEN:
        import importlib.util
        sys.dont_write_bytecode = True
        spec = importlib.util.spec_from_file_location('bauen', os.path.join(HIER, 'bauen.py'))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        _BAUEN.append(mod)
    return _BAUEN[0]


_PERSONENDATEN = []
_HERKUNFT = []
_FELDER = []


def personendaten():
    """personendaten.py als Modul (Sperre gegen Personendaten, datenschutz.md)."""
    if not _PERSONENDATEN:
        import importlib.util
        sys.dont_write_bytecode = True
        spec = importlib.util.spec_from_file_location('personendaten', os.path.join(HIER, 'personendaten.py'))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        _PERSONENDATEN.append(mod)
    return _PERSONENDATEN[0]


def felder():
    """felder.py als Modul (gespeicherte Eingaben: Felder gegen einen früheren Stand, Plan Umbau-E-Learnings F1)."""
    if not _FELDER:
        import importlib.util
        sys.dont_write_bytecode = True
        spec = importlib.util.spec_from_file_location('felder', os.path.join(HIER, 'felder.py'))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        _FELDER.append(mod)
    return _FELDER[0]


def herkunft():
    """herkunft.py als Modul (Herkunft von Seite und Bildern, quellen.md)."""
    if not _HERKUNFT:
        import importlib.util
        sys.dont_write_bytecode = True
        spec = importlib.util.spec_from_file_location('herkunft', os.path.join(HIER, 'herkunft.py'))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        _HERKUNFT.append(mod)
    return _HERKUNFT[0]


def hat_zeichenschrift(s):
    kopf = s[:s.find('</head>')] if '</head>' in s else s
    return re.search(r'<meta\s+name="schrift"\s+content="zeichnen"', re.sub(r'(?s)<!--.*?-->', '', kopf)) is not None


def ist_aktivitaets_anleitung(p):
    """Anleitung in einem Aktivitätsordner (Skills moodle-test, moodle-ki-chat): index.html in Test-<…>/ oder KI-<Typ>-<…>/
    neben <Ordner>.mbz (aktivitaeten.py, wie mbz_erlaubt in pruefen.py). Nur für Lehrkräfte, ohne Lehrkraft-Modus und PDF-Knopf."""
    return aktivitaeten.ist_anleitung(p)


def anleitung_art(p):
    """(Art, Bauskript) für die Meldungen, z. B. ('KI-Chat', 'build-ki-chat-mbz.py')."""
    art = aktivitaeten.art(os.path.basename(os.path.dirname(os.path.abspath(p))))
    return (art, {'KI-Chat': 'build-ki-chat-mbz.py', 'Aufgabe': 'build-aufgabe-mbz.py', 'Forum': 'build-forum-mbz.py',
                  'Feedback': 'build-feedback.py'}.get(art, 'build-test-mbz.py'))


def ist_uebungs_app(s):
    """Übungs-App (Skill uebungs-app): eigene kleine Seite mit den Einträgen als JSON, ohne Leerdruck und PDF-Export."""
    return '<script id="app-data" type="application/json">' in s


def lesen(p):
    with open(p, 'rb') as f:
        return f.read().decode('utf-8-sig')


def loesung_hash_soll():
    """Konfigurierter SHA-256-Hash aus solution-password.txt, '' wenn Datei oder Eintrag fehlt."""
    voll = os.path.join(ROOT, *PASSWORT_DATEI.split('/'))
    if not os.path.isfile(voll):
        return ''
    m = re.search(r'^hash=(\S*)', lesen(voll), re.M)
    h = m.group(1).strip() if m else ''
    return h if re.fullmatch(r'[0-9a-f]{64}', h) else ''


# ---------- WOFF: Zeichen in der Schrift (cmap) ----------

def woff_tabellen(data):
    if data[:4] != b'wOFF':
        raise ValueError('keine WOFF-Datei')
    num = struct.unpack('>H', data[12:14])[0]
    tabs = {}
    for i in range(num):
        tag, off, clen, olen, _ = struct.unpack('>4sIIII', data[44 + 20 * i:64 + 20 * i])
        raw = data[off:off + clen]
        tabs[tag.decode('latin-1')] = zlib.decompress(raw) if clen < olen else raw
    return tabs


def cmap_zeichen(cmap):
    n = struct.unpack('>H', cmap[2:4])[0]
    zeichen = set()
    for i in range(n):
        pid, eid, off = struct.unpack('>HHI', cmap[4 + 8 * i:12 + 8 * i])
        fmt = struct.unpack('>H', cmap[off:off + 2])[0]
        if fmt == 4:
            segx2 = struct.unpack('>H', cmap[off + 6:off + 8])[0]
            ends = struct.unpack('>%dH' % (segx2 // 2), cmap[off + 14:off + 14 + segx2])
            starts = struct.unpack('>%dH' % (segx2 // 2), cmap[off + 16 + segx2:off + 16 + 2 * segx2])
            for a, e in zip(starts, ends):
                if a != 0xFFFF:
                    zeichen.update(range(a, e + 1))
        elif fmt == 12:
            ngr = struct.unpack('>I', cmap[off + 12:off + 16])[0]
            for g in range(ngr):
                a, e, _ = struct.unpack('>III', cmap[off + 16 + 12 * g:off + 28 + 12 * g])
                zeichen.update(range(a, e + 1))
    return zeichen


def schrift_zeichen(s):
    """Zeichen je Familie aus dem eingebetteten <style id="zeichen-schriften">."""
    fam = {}
    for m in re.finditer(r'@font-face\{font-family:"([^"]+)";[^}]*?base64,([A-Za-z0-9+/=]+)', s):
        try:
            z = cmap_zeichen(woff_tabellen(base64.b64decode(m.group(2)))['cmap'])
        except Exception:
            continue
        fam.setdefault(m.group(1), set()).update(z)
    return fam


def sichtbarer_text(s):
    t = re.sub(r'(?is)<(script|style)\b.*?</\1>', ' ', s)
    t = re.sub(r'(?s)<!--.*?-->', ' ', t)
    svg = ' '.join(re.findall(r'(?is)<text\b[^>]*>(.*?)</text>', t))
    t = re.sub(r'<[^>]+>', ' ', t)
    return html.unescape(t), html.unescape(re.sub(r'<[^>]+>', ' ', svg))


# ---------- statische Prüfungen ----------

def modul_pruefen(s, ohne):
    """Prüft modulare data-*-Attribute, Lernpfade, Sprunglinks und didaktische Kennzahlen in E-Learnings."""
    import datetime
    fehler, hinweise = [], []
    bs = bausteine()
    parser = bs._BaumParser()
    parser.feed(s)
    parser.close()
    wurzel = parser.wurzel
    haupt = wurzel.finde_erste(lambda k: k.tag == 'main') or wurzel.finde_erste(lambda k: k.tag == 'body') or wurzel

    # Alle IDs und Klassennamen in der gesamten Seite (ohne script/Kommentare) für Verweis-Prüfung
    alle_ids = set(re.findall(r'\bid\s*=\s*"([^"]+)"', ohne))
    alle_klassen = set()
    for m in re.finditer(r'\bclass\s*=\s*"([^"]+)"', ohne):
        alle_klassen.update(m.group(1).split())

    # Kapitel, Schritte, Aufgaben und Hilfsmittel im Schriftfeld sammeln
    schritte = [k for k in haupt.kinder if isinstance(k, bs._Knoten) and k.tag == 'section' and 'step' in k.klassen]
    kapitel = [k for k in haupt.kinder if isinstance(k, bs._Knoten) and k.tag == 'section' and 'ch' in k.klassen]
    alle_tasks = haupt.finde_alle(lambda k: 'task' in k.klassen)
    task_nummern = []
    for tk in alle_tasks:
        tt_k = tk.finde_erste(lambda k: 'tt' in k.klassen)
        if tt_k is not None:
            task_nummern.append(tt_k.text())

    hilfsmittel_text = None
    tb_voll = wurzel.finde_erste(lambda k: 'tb' in k.klassen and 'kurz' not in k.klassen)
    if tb_voll is not None:
        for zelle in tb_voll.kinder:
            if not isinstance(zelle, bs._Knoten):
                continue
            sm = zelle.finde_erste(lambda k: k.tag == 'small')
            if sm is not None and 'hilfsmittel' in sm.text().lower():
                hilfsmittel_text = zelle.text().lower()
                break

    pfad_gruppen = {}
    heute = datetime.date.today()
    gemeldete_mat = set()

    # Alle Knoten in <main> prüfen
    for kn in haupt.finde_alle(lambda _: True):
        for attr, erlaubt in ENUM_WERTE.items():
            if attr in kn.attrs:
                w = kn.attr(attr).strip()
                if not w or w.lower() not in erlaubt:
                    fehler.append('ungültiger Wert %s="%s" (Zeile %d)' % (attr, w, kn.zeile))
        if 'data-min' in kn.attrs:
            w = kn.attr('data-min').strip()
            z = bs._zahl(w, als_float=True)
            if z is None or z <= 0:
                fehler.append('ungültige Zeitangabe data-min="%s" (muss Zahl > 0 sein, Zeile %d)' % (w, kn.zeile))
        if 'data-stand' in kn.attrs:
            st = kn.attr('data-stand').strip()
            parsed = bs.parse_datum_stand(st)
            if parsed is None:
                fehler.append('ungültiges Datum data-stand="%s" (erwartet JJJJ-MM oder JJJJ-MM-TT, Zeile %d)' % (st, kn.zeile))
            else:
                monate = (heute.year - parsed[0]) * 12 + (heute.month - parsed[1])
                if monate > 6:
                    hinweise.append('Aktualität prüfen: data-stand="%s" ist älter als 6 Monate (Zeile %d)' % (st, kn.zeile))
        if 'data-pfad' in kn.attrs:
            pf = kn.attr('data-pfad').strip()
            if ':' not in pf:
                fehler.append('ungültiger Lernpfad data-pfad="%s" (erwartet <gruppe>:<zweig>, Zeile %d)' % (pf, kn.zeile))
            else:
                grp, zw = [x.strip() for x in pf.split(':', 1)]
                if not grp or not zw:
                    fehler.append('ungültiger Lernpfad data-pfad="%s" (erwartet <gruppe>:<zweig>, Zeile %d)' % (pf, kn.zeile))
                else:
                    pfad_gruppen.setdefault(grp, set()).add(zw)
        if 'data-bezug' in kn.attrs:
            for ref in bs._liste_komma(kn.attr('data-bezug')):
                roh_id = ref.split(':', 1)[0].strip()
                ziel_id = roh_id[1:].strip() if roh_id.startswith('#') else roh_id
                if not ziel_id or ziel_id not in alle_ids:
                    fehler.append('toter Verweis in data-bezug="%s": Ziel #%s existiert nicht (Zeile %d)'
                                  % (kn.attr('data-bezug'), ziel_id, kn.zeile))
        if kn.tag == 'a' and 'sprung-link' in kn.klassen:
            dz = kn.attr('data-ziel').strip()
            href = kn.attr('href').strip()
            if dz:
                art, wert = (dz.split(':', 1) if ':' in dz else ('sel', dz))
                art, wert = art.strip(), wert.strip()
                if art == 'schritt':
                    nr = int(wert) if wert.isdigit() else 0
                    if nr < 1 or nr > len(schritte):
                        fehler.append('toter Sprunglink data-ziel="%s": Schritt %s existiert nicht (Zeile %d)' % (dz, wert, kn.zeile))
                elif art == 'kapitel':
                    nr = int(wert) if wert.isdigit() else 0
                    if nr < 1 or nr > len(kapitel):
                        fehler.append('toter Sprunglink data-ziel="%s": Kapitel %s existiert nicht (Zeile %d)' % (dz, wert, kn.zeile))
                elif art == 'task':
                    if wert not in alle_ids and not any(('Aufgabe ' + wert) in t for t in task_nummern):
                        fehler.append('toter Sprunglink data-ziel="%s": Aufgabe %s existiert nicht (Zeile %d)' % (dz, wert, kn.zeile))
                elif art == 'sel':
                    if wert.startswith('#'):
                        if wert[1:] not in alle_ids:
                            fehler.append('toter Sprunglink data-ziel="%s": ID %s existiert nicht (Zeile %d)' % (dz, wert, kn.zeile))
                    elif wert.startswith('.'):
                        kl_name = re.split(r'[\s>+~:\[.]', wert[1:], 1)[0]
                        if kl_name and kl_name not in alle_klassen:
                            fehler.append('toter Sprunglink data-ziel="%s": Klasse .%s existiert nicht (Zeile %d)' % (dz, kl_name, kn.zeile))
                    elif not wert:
                        fehler.append('leerer Sprunglink data-ziel="" (Zeile %d)' % kn.zeile)
                else:
                    fehler.append('unbekannte Sprunglink-Art data-ziel="%s" (Zeile %d)' % (dz, kn.zeile))
            elif href.startswith('#') and len(href) > 1:
                if href[1:] not in alle_ids:
                    fehler.append('toter Sprunglink href="%s": ID existiert nicht (Zeile %d)' % (href, kn.zeile))
            else:
                fehler.append('Sprunglink ohne gültiges Ziel (data-ziel oder href="#id", Zeile %d)' % kn.zeile)
        if hilfsmittel_text is not None and 'data-material' in kn.attrs:
            for mat in bs._liste_komma(kn.attr('data-material')):
                if mat in gemeldete_mat:
                    continue
                woerter = [w.lower() for w in re.findall(r'[A-Za-zÄÖÜäöüß]{4,}', mat)]
                if woerter and not any(w in hilfsmittel_text for w in woerter):
                    gemeldete_mat.add(mat)
                    hinweise.append('Material aus data-material fehlt im Schriftfeld (Hilfsmittel): ' + mat)

    for grp, zweige in sorted(pfad_gruppen.items()):
        if len(zweige) < 2:
            fehler.append('data-pfad-Gruppe "%s" hat nur einen Zweig (%s) – Wahlpfade brauchen mindestens 2 Zweige'
                          % (grp, ', '.join(sorted(zweige))))

    # Interaktive Aufgaben (data-typ=simulation|markieren) ohne .print-alt (im ungefilterten HTML prüfen, da _BaumParser .print-alt auslässt)
    for m in re.finditer(r'<div\b[^>]*class="[^"]*\btask\b[^"]*"[^>]*>', ohne):
        tag_str = m.group(0)
        tm = re.search(r'\bdata-typ\s*=\s*"(simulation|markieren)"', tag_str, re.I)
        if not tm:
            continue
        e = ohne.find('<div class="task', m.end())
        teil = ohne[m.start():e if e > 0 else len(ohne)]
        if 'print-alt' not in teil and 'data-score' not in teil:
            tt = re.search(r'class="tt">([^<]*)', teil)
            hinweise.append('Interaktive Aufgabe (data-typ="%s") ohne Papierfassung (.print-alt) für den Leerdruck: %s'
                            % (tm.group(1).lower(), tt.group(1) if tt else '?'))

    # Stundenbudget (> 45 min je data-lesson) und Methodenmonotonie (>= 3 gleiche Phasen hintereinander)
    lesson_min = {}
    lesson_reihenfolge = []
    for st in schritte:
        lesson = bs._ws(st.attr('data-lesson'))
        if not lesson or re.search(r'überblick|ergebnis', lesson, re.I):
            continue
        st_daten = bs.lese_seite('', html_text='<main>' + _knoten_html_zeit(st) + '</main>')
        if st_daten['dauer_min']:
            if lesson not in lesson_min:
                lesson_reihenfolge.append(lesson)
                lesson_min[lesson] = 0
            lesson_min[lesson] += st_daten['dauer_min']
    for lesson in lesson_reihenfolge:
        if lesson_min[lesson] > 45:
            hinweise.append('Stundenbudget > 45 min (%s: %s min)' % (lesson, bs._fmt_zahl(lesson_min[lesson])))

    seiten_daten = bs.lese_seite('', html_text=s)
    lauf_key, lauf_len = None, 0
    for ph in seiten_daten['phasen']:
        if not ph['form']:
            lauf_key, lauf_len = None, 0
            continue
        key = (ph['form'], (ph['methode'] or '').lower())
        if key == lauf_key:
            lauf_len += 1
            if lauf_len == 3:
                hinweise.append('Methodenwechsel prüfen: 3 Phasen hintereinander mit gleicher Sozialform/Methode (%s%s)'
                                % (ph['form'], ', ' + ph['methode'] if ph['methode'] else ''))
        else:
            lauf_key, lauf_len = key, 1

    return fehler, hinweise


def _knoten_html_zeit(kn):
    """Minimale Rekonstruktion eines Schritt-Knotens für die Phasendauer-Berechnung in bausteine.lese_seite."""
    attrs = ' '.join('%s="%s"' % (k, html.escape(v, quote=True)) for k, v in kn.attrs.items())
    if kn.tag in bausteine().VOID_TAGS:
        return '<%s%s>' % (kn.tag, (' ' + attrs if attrs else ''))
    inner = ''.join(html.escape(c) if isinstance(c, str) else _knoten_html_zeit(c) for c in kn.kinder)
    return '<%s%s>%s</%s>' % (kn.tag, (' ' + attrs if attrs else ''), inner, kn.tag)


# Einstellungen einer Seite als <meta>-Schalter und ihre erlaubten Werte (Tabelle: baue-e-learning/bausteine.md, Schritt 4f)
SCHALTER = {'leerdruck': ('alle', 'lehrkraft'), 'bewertung': ('an', 'aus'), 'schrift': ('zeichnen',), 'kopf': ('schriftfeld', 'band'),
            'pruefen': ('felder', 'anzahl'), 'freitext-toleranz': ('an', 'aus'), 'pruefen-versuche': ('frei', 'Zahl'),
            'rechtschreibung': ('an', 'aus'), 'zeichenfeld': ('rechenaufgaben', 'alle', 'aus')}


def zuordnung_pruefen(p, text):
    """Lernziele, Lehrplankürzel und Muster (Plan Bausteine auswertbar, E1): aus dem HTML oder aus quellen/bausteine.txt,
    nie beides. Liefert (fehler, hinweise)."""
    bs = bausteine()
    fehler, hinweise = [], []
    seite = bs.bestand_einlesen(bs.lese_seite(p, html_text=text), p)
    katalog, lehrplaene = bs.lese_muster_katalog(), bs.lese_lehrplaene()
    vor = 'Bausteine (seite.md, Lernziele und Muster): '
    if seite.get('mischbetrieb'):
        return [vor + 'Seite trägt data-lz/data-lehrplan/data-muster und hat quellen/bausteine.txt: '
                'nur eins von beiden (bausteine.py --einbetten nach Klärung)'], []
    if seite['bestand_quelle'] == 'datei':
        fehler += [vor + 'quellen/bausteine.txt passt nicht: ' + t
                   for t in bs.pruefe_bestand(seite, seite['bestand'], katalog, lehrplaene)]
        rel = os.path.relpath(os.path.abspath(p), ROOT).replace(os.sep, '/')
        geaendert = subprocess.run(['git', 'diff', '--quiet', 'HEAD', '--', rel], cwd=ROOT,
                                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode == 1
        if geaendert and not fehler:
            hinweise.append(vor + 'Bestandsseite geändert: Lernziele und Muster ins HTML holen mit '
                            'python .agents/gemeinsam/scripts/bausteine.py --einbetten "%s"' % rel)
        return fehler, hinweise
    if seite['bestand_quelle'] == 'html':
        fehler += [vor + t for t in bs.pruefe_html(seite, katalog, lehrplaene)]
        daten = seite['bestand']
        ohne_lz = [a['kennung'] for a in daten['aufgaben'] if not a['lz']]
        if ohne_lz:
            hinweise.append(vor + '%d Aufgaben ohne Lernziel (data-lz): %s' % (len(ohne_lz), ', '.join(ohne_lz[:8])))
        genutzt = {lz for a in daten['aufgaben'] for lz in a['lz']}
        leer = [z['lz'] for z in daten['lernziele'] if z['lz'] not in genutzt]
        if leer:
            hinweise.append(vor + 'Lernziele ohne Aufgabe: ' + ', '.join(leer))
        ohne_lp = [z['lz'] for z in daten['lernziele'] if not z['lehrplan']]
        if ohne_lp:
            hinweise.append(vor + 'Lernziele ohne Lehrplankürzel (data-lehrplan): ' + ', '.join(ohne_lp))
        return fehler, hinweise
    if seite['lernziele'] and any(b['element'] == 'task' for b in seite['bausteine']):
        hinweise.append(vor + 'Lernziele ohne data-lz und data-lehrplan, Aufgaben ohne data-lz (baue-e-learning, bausteine.md)')
    return fehler, hinweise


def statisch(p, s, quelle=None):
    """s: gebaute Fassung, quelle: Text der Seite im Projektordner (None: wie s)."""
    fehler, hinweise = [], []
    if quelle is not None and quelle != s:
        fehler += ['Quelle: ' + t for t in bauen().quelle_fehler(quelle, os.path.dirname(os.path.abspath(p)))]
    if not s.lstrip().lower().startswith('<!doctype html>'):
        fehler.append('1. Zeile ist nicht <!doctype html>')
    if not s.rstrip().endswith('</html>'):
        fehler.append('Datei endet nicht mit </html> (abgeschnitten?)')
    ohne = re.sub(r'(?is)<script\b.*?</script>', '', s)
    ohne = re.sub(r'(?s)<!--.*?-->', '', ohne)
    for tag in ('section', 'div', 'table', 'ol', 'ul'):
        a = len(re.findall(r'<%s\b' % tag, ohne))
        b = len(re.findall(r'</%s>' % tag, ohne))
        if a != b:
            fehler.append('<%s> %d-mal geöffnet, %d-mal geschlossen' % (tag, a, b))
    sichtbar = re.sub(r'(?is)<(script|style)\b.*?</\1>', '', s)
    sichtbar = re.sub(r'(?s)<!--.*?-->', '', sichtbar)
    for ph in ('[Titel]', '[Untertitel', '[Beruf]', '[Thema]', '[1. Jahr]', '[LF · B]', '[Hilfsmittel]', 'TODO'):
        if ph in sichtbar:
            fehler.append('Platzhalter übrig: ' + ph)
    if re.search(r'<!--\s*\n\s*TEMPLATE', s):
        fehler.append('TEMPLATE-Kommentar der Vorlage nicht entfernt')
    for name, wert in re.findall(r'<meta\s+name="([a-z-]+)"\s+content="([^"]*)"', sichtbar):   # Einstellungen (bausteine.md, 4f)
        w = wert.strip().lower()
        if name in SCHALTER and w not in SCHALTER[name] and not ('Zahl' in SCHALTER[name] and w.isdigit()):
            fehler.append('<meta name="%s" content="%s">: erlaubt %s' % (name, wert, ', '.join('"%s"' % x for x in SCHALTER[name])))
    for v in sorted(set(re.findall(r'data-pruefen="([^"]*)"', sichtbar))):   # Prüfversuche an der Aufgabe
        if not (v.strip().isdigit() or v.strip().lower() == 'frei'):
            fehler.append('data-pruefen="%s": erlaubt eine Zahl oder "frei"' % v)
    for teil in re.split(r'(?=<div\s+class="task[\s"])', sichtbar)[1:]:   # mehrere Prüfversuche: gestufte Tipps, nur bei Freitext/Zahl (bausteine.md)
        kopf = teil[:teil.find('>') + 1]
        v = re.search(r'\bdata-pruefen="([^"]*)"', kopf)
        if not v or v.group(1).strip() in ('0', '1'):
            continue
        teil = re.split(r'<details\s+class="sol"', teil)[0]
        tid = (re.search(r'\bid="([^"]*)"', kopf) or re.search(r'()', '')).group(1) or kopf[:60]
        if 'data-tipp2=' not in teil:
            hinweise.append('Aufgabe %s: %s Prüfversuche, aber keine gestuften Tipps (data-tipp2, bausteine.md)' % (tid, v.group(1)))
        if not re.search(r'<textarea\b[^>]*\bdata-keys=|<input\b[^>]*\btype="(?:text|number)"[^>]*\bdata-ok=|<input\b[^>]*\bdata-ok=[^>]*\btype="(?:text|number)"', teil):
            hinweise.append('Aufgabe %s: %s Prüfversuche, aber nur Auswahlfelder (lädt zum Durchprobieren ein, dialog-niveaus.md)' % (tid, v.group(1)))
    for tag in re.findall(r'<(?:input|select)\b[^>]*\bdata-einheit="[^"]*"[^>]*>', sichtbar):   # Einheit exakt (bausteine.md)
        if re.search(r'\btype="number"', tag) or tag.startswith('<select'):
            fehler.append('data-einheit nur an <input type="text"> oder <textarea>: in einem Zahlenfeld kann keine Einheit stehen (%s)' % tag[:80])
        elif not re.search(r'\bdata-ok="', tag):
            fehler.append('data-einheit an einem Textfeld ohne data-ok (Zahl): %s' % tag[:80])
    for teil in re.split(r'(?=<div\s+class="task[\s"])', sichtbar)[1:]:   # Auswahlliste ohne richtige Antwort (data-ok)
        kopf = teil[:teil.find('>') + 1]
        if re.search(r'data-wertung="(?:meinung|bearbeitet|uebung)"', kopf) or 'data-score' in teil:
            continue
        teil = re.sub(r'<details\s+class="sol".*?</details>', '', teil, flags=re.S)
        offen = [s for s in re.findall(r'<select\b[^>]*>.*?</select>', teil, flags=re.S)
                if 'data-k=' in s[:s.find('>')] and 'data-ok' not in s and 'data-vor=' not in s[:s.find('>')]]
        if offen:
            tt = re.search(r'<span class="tt">(.*?)</span>', teil, flags=re.S)
            tid = 'Aufgabe ' + (re.search(r'\bid="([^"]*)"', kopf) or re.search(r'()', '')).group(1) if re.search(r'\bid="', kopf) else \
                (re.sub(r'<[^>]+>', '', tt.group(1)).strip()[:60] if tt else kopf[:60])
            rest = re.sub(r'<select\b[^>]*>.*?</select>', '', teil, flags=re.S)
            wertet = re.search(r'\bdata-(?:ok|keys)=', rest) or any('data-ok' in s for s in re.findall(r'<select\b.*?</select>', teil, flags=re.S))
            hinweise.append('%s: %d Auswahlliste(n) ohne richtige Antwort (data-ok an der Option): %s. Gewollt '
                            '(Meinung, Selbsteinschätzung): data-wertung="meinung" an die Aufgabe (bausteine.md)'
                            % (tid, len(offen), 'zählen nicht für die Punkte' if wertet else
                               'die Aufgabe gibt für jede Wahl volle Punkte'))
    m = re.search(r'<meta\s+name="bewertung"\s+content="([^"]*)"', sichtbar)   # ohne Script, Stil und Kommentare
    if m:   # Schalter für Seiten ohne Punkte (analoges Arbeitsblatt)
        w = m.group(1).strip().lower()
        if w == 'aus' and os.path.relpath(os.path.abspath(p), ROOT).replace(os.sep, '/').startswith('Unterricht/'):
            fehler.append('<meta name="bewertung" content="aus"> nur für Seiten ohne Lernpaket (analoges Arbeitsblatt in NurLokal/): '
                          'ohne Abgeben meldet das Lernpaket kein Ergebnis')
        elif w == 'aus':
            hinweise.append('Seite ohne Bewertung (<meta name="bewertung" content="aus">): keine Punkte, kein Abgeben')
    if ist_aktivitaets_anleitung(p):
        # Kopierfelder der Anleitung (z. B. der Prompt eines KI-Chats) enthalten gewollt Markdown
        sichtbar = re.sub(r'(?is)<textarea\b.*?</textarea>', '', sichtbar)
    txt = re.sub(r'<[^>]+>', ' ', sichtbar)
    if re.search(r'\*\*\S|^\s*##', txt, re.M):
        fehler.append('Markdown-Zeichen (** oder ##) im Text')
    for m in re.finditer(r'<(?:img|script|iframe|source|video|audio)\b[^>]*\ssrc\s*=\s*["\']?(https?:)', s):
        fehler.append('externe Quelle in src= (nicht offline): ' + s[m.start():m.start() + 80])
    for m in re.finditer(r'<link\b[^>]*href\s*=\s*["\']?https?:', s):
        fehler.append('externes <link>: ' + s[m.start():m.start() + 80])
    # Videoplayer in der Seite, auch erst per Skript beim Klick angelegt: quellen.md erlaubt nur einen Link,
    # und per Doppelklick geöffnet sperrt YouTube eingebettete Videos (Fehler 153)
    for m in re.finditer(r'(?:youtube(?:-nocookie)?\.com/(?:embed|v)/|player\.vimeo\.com/|dailymotion\.com/embed)', s, re.I):
        fehler.append('eingebetteter Videoplayer (quellen.md: Videos nur verlinken, z. B. '
                      'https://www.youtube.com/watch?v=…): ' + s[max(0, m.start() - 20):m.start() + 60])
        break
    pd = personendaten()
    pd_fehler, pd_warnungen = pd.text_funde(s, pd.ausnahmen(os.path.relpath(os.path.abspath(p), ROOT)))   # gebaute Fassung: auch eingebettete Bilder
    fehler += ['Personendaten (datenschutz.md): ' + t for t in pd_fehler[:5]]
    hinweise += ['Personendaten, nur erfundene erlaubt (datenschutz.md): ' + t for t in pd_warnungen[:5]]
    rel = os.path.relpath(os.path.abspath(p), ROOT).replace(os.sep, '/')
    if rel.count('/') == 5 and rel.endswith('/index.html') and herkunft().thema_von(rel) and not ist_aktivitaets_anleitung(p):
        hk = herkunft()   # Unterrichtsmaterial: Herkunft von Text und Bildern, Pflicht für neue Seiten
        hk_fehler, hk_hinweise = hk.thema_funde(os.path.dirname(os.path.abspath(p)), neu=not hk.committet(p), seitentext=txt)
        fehler += ['Herkunft (quellen.md): ' + t for t in hk_fehler]
        hinweise += ['Herkunft (quellen.md): ' + t for t in hk_hinweise]
    if rel.startswith('Unterricht/') and not ist_aktivitaets_anleitung(p) and os.path.basename(p) != 'Vorschau.html':
        f_bs, h_bs = zuordnung_pruefen(p, quelle if quelle is not None else s)
        fehler += f_bs
        hinweise += h_bs
    keys = re.findall(r'<(?:input|select|textarea)\b[^>]*?\sdata-k="([^"$]+)"', ohne)
    dup = sorted(set(k for k in keys if keys.count(k) > 1))
    if dup:
        fehler.append('doppelte data-k: ' + ', '.join(dup[:10]))
    for m in re.finditer(r'<img\b[^>]*>', ohne):   # Bildbeschreibung für Vorlesehilfen; alt="" nur für reinen Schmuck
        if not re.search(r'\salt\s*=', m.group(0)):
            fehler.append('Bild ohne alt-Text (Bildbeschreibung): ' + m.group(0)[:90])
    for z in zusatz_stil_hinweise(s):   # Farben der Vorlage (baue-e-learning, module-grafiken.md)
        hinweise.append(z)
    stufe = 0
    for m in re.finditer(r'<h([1-6])\b[^>]*>(.*?)</h\1>', ohne, re.S):   # Gliederung für Vorlesehilfen
        neu = int(m.group(1))
        if stufe and neu > stufe + 1:
            hinweise.append('Überschrift springt von h%d auf h%d: %s' % (stufe, neu, re.sub(r'<[^>]+>|\s+', ' ', m.group(2)).strip()[:60]))
        stufe = neu
    for t in re.findall(r'<table\b.*?</table>', ohne, re.S):   # Tabellen, die auf A4 passen (druckfassung.md)
        if not re.search(r'<(?:input|select|textarea)\b', t):
            continue
        spalten = max((len(re.findall(r'<t[hd]\b', z)) for z in re.findall(r'<tr\b.*?</tr>', t, re.S)), default=0)
        kopf = re.sub(r'<[^>]+>|&shy;|\s+', ' ', (re.findall(r'<t[hd]\b[^>]*>(.*?)</t[hd]>', t, re.S) or [''])[0]).strip()[:40]
        if spalten > 9:
            hinweise.append('Tabelle mit %d Spalten und Eingabefeldern passt nicht sicher auf A4 (höchstens 9, druckfassung.md): %s' % (spalten, kopf))
        if re.search(r'<td\b[^>]*>(?:(?!</td>).)*white-space:\s*nowrap[^>]*>(?:(?!</td>).)*<input\b', t, re.S):
            hinweise.append('Feld in einer Tabellenzelle ohne Zeilenumbruch (white-space:nowrap), ragt im Druck über den Rand: Einheit in eine eigene Spalte (druckfassung.md): ' + kopf)
    for m in re.finditer(r'<(\w+)[^>]*class="[^"]*\bprint-alt\b[^"]*"', s):
        tag = m.group(1)
        e = s.find('</%s>' % tag, m.end())
        if re.search(r'<(input|select|textarea)\b', s[m.end():e if e > 0 else m.end() + 4000]):
            fehler.append('Eingabefeld in .print-alt (zählt nicht, verschiebt Schlüssel): ' + s[m.start():m.start() + 70])
    for m in re.finditer(r'<div class="task\b', s):
        e = s.find('<div class="task', m.end())
        teil = s[m.start():e if e > 0 else len(s)]
        if 'data-score' in teil and 'print-alt' not in teil:
            tt = re.search(r'class="tt">([^<]*)', teil)
            hinweise.append('Ergebnis einer interaktiven Aufgabe ohne Papierfassung (.print-alt) für den Leerdruck: ' + (tt.group(1) if tt else '?'))
    vorlage, frei = sync().vorlage_von(s), sync().ist_frei(s)
    if vorlage:
        vt = vorlage.split('/')
        v_pfad = os.path.join(ROOT, 'Anpassungen', vt[0], 'vorlagen', *vt[1:]) if len(vt) >= 2 else ''
        if not v_pfad or not os.path.isfile(v_pfad):
            fehler.append('Vorlage Anpassungen/%s/vorlagen/%s (aus <meta name="vorlage">) gibt es nicht'
                          % (vt[0] if vt else '?', '/'.join(vt[1:])))
    if not ist_aktivitaets_anleitung(p) and os.path.basename(p) != 'Vorschau.html':
        hashes = re.findall(r'<meta\s+name="loesung-hash"\s+content="([^"]*)"', ohne)
        ungueltig = [h for h in hashes if h and not re.fullmatch(r'[0-9a-f]{64}', h)]
        if ungueltig:
            fehler.append('<meta name="loesung-hash"> enthält keinen SHA-256-Hash (nie ein Passwort im Klartext)')
        else:
            soll_hash = loesung_hash_soll()
            hat_loesung = bool(re.search(r'class="[^"]*\b(?:sol|answers)\b', ohne))
            if soll_hash and (os.path.basename(p) == 'index.html' or hashes or hat_loesung):
                if not hashes or hashes == ['']:
                    fehler.append('<meta name="loesung-hash"> fehlt oder ist leer (erwartet wird der Hash aus %s)' % PASSWORT_DATEI)
                elif hashes != [soll_hash]:
                    fehler.append('<meta name="loesung-hash"> passt nicht zu %s (pw-hash.py --uebertragen)' % PASSWORT_DATEI)
    if frei:
        if not vorlage:
            fehler.append('Seite aus einer freien Vorlage ohne <meta name="vorlage" content="<team>/<Name>.html">')
        if not loesung_hash_soll() and re.search(r'class="[^"]*\b(?:sol|answers)\b', s) and not re.search(
                r'<meta\s+name="loesung-hash"\s+content="[0-9a-f]{64}"', s):
            fehler.append('Lösungen ohne Lösungssperre: <meta name="loesung-hash"> ist leer (seite.md)')
        hinweise.append('Seite aus einer freien Vorlage: ohne Bewertung, Vorlagenblöcke, Leerdruck und PDF-Export nicht geprüft')
    if ist_aktivitaets_anleitung(p):
        art, skript = anleitung_art(p)
        for ph in sorted(set(re.findall(r'\{\{[A-Z_]+\}\}', re.sub(r'(?s)<!--.*?-->', '', s)))):
            fehler.append('Platzhalter der Anleitung übrig: %s (%s neu ausführen)' % (ph, skript))
        hinweise.append('Anleitung zu einer Aktivität (%s): Leerdruck und PDF-Export nicht geprüft' % art)
    if ist_uebungs_app(s):
        m = re.search(r'<script id="app-data" type="application/json">(.*?)</script>', s, re.S)
        try:
            if not m:
                raise ValueError('der Block endet nicht mit </script> (Datei abgeschnitten?)')
            json.loads(m.group(1))
        except ValueError as e:
            fehler.append('Übungs-App: Die Einträge (JSON in app-data) sind kaputt: %s' % e)
        hinweise.append('Übungs-App (Skill uebungs-app): Leerdruck und PDF-Export gibt es dort nicht, nicht geprüft')
    if not frei and not ist_aktivitaets_anleitung(p) and not ist_uebungs_app(s):
        f_mod, h_mod = modul_pruefen(s, ohne)
        fehler += f_mod
        hinweise += h_mod
        ms = massstab()
        f_mst, h_mst = ms.pruefen(ms.baum(s))   # Zeichnungen im Maßstab (84b-a4-massstab.js)
        fehler += f_mst
        hinweise += h_mst
    if hat_zeichenschrift(s):
        if '@font-face{font-family:"Zeichenschrift"' not in s:
            fehler.append('Schriften fürs Zeichnen fehlen: sync-vorlage.py --datei <Seite> --schreiben ausführen')
        else:
            fam = schrift_zeichen(s)
            text, svgtext = sichtbarer_text(s)
            for name, quelle in (('Zeichenschrift', text), ('Zeichenschrift Norm', svgtext)):
                vorhanden = fam.get(name, set())
                fehlt = sorted(set(c for c in quelle if ord(c) > 32 and ord(c) not in vorhanden and not c.isspace()
                                   and not 0x1F000 <= ord(c) <= 0x1FFFF))
                if fehlt:
                    hinweise.append('%s: Zeichen fehlen in der Schrift (Ersatzschrift): %s' % (name, ' '.join(fehlt[:40])))
    code, ausgabe = vorlage_pruefen(p)
    if code == 1:
        hinweise.append('Vorlagenblöcke nicht aktuell: sync-vorlage.py --datei <Seite> --schreiben')
    elif code == 2:
        zeilen = [z for z in ausgabe.splitlines() if 'FEHLER' in z] or ausgabe.strip().splitlines() or ['(keine Ausgabe)']
        fehler.append('sync-vorlage.py findet die Vorlagenblöcke nicht: ' + zeilen[0][:200])
    elif code != 0:   # fail-closed: Ob die Seite zur Vorlage passt, ist dann nicht geprüft
        fehler.append('sync-vorlage.py ist abgestürzt, die Vorlagenblöcke sind nicht geprüft: ' + ausgabe[:300])
    return fehler, hinweise


def vorlage_pruefen(p):
    """sync-vorlage.py --datei <p> --pruefen im selben Prozess (das Modul ist schon geladen, kein neuer Python-Start).
    Rückgabe (Code, Ausgabe): 0 aktuell, 1 weicht ab, 2 Blöcke nicht gefunden, 3 abgestürzt (Ausgabe = Fehlermeldung)."""
    import contextlib
    import io
    puffer = io.StringIO()
    try:
        with contextlib.redirect_stdout(puffer):
            code = sync().main(['--datei', p, '--pruefen'])
    except SystemExit as e:   # argparse oder sys.exit im Modul
        code = e.code if isinstance(e.code, int) else 3
    except Exception as e:   # absichtlich breit: jeder Absturz wird zum Fehler der Prüfung, nie zum Hinweis
        return 3, '%s: %s' % (type(e).__name__, e)
    return (code if code in (0, 1, 2) else 3), puffer.getvalue()


# ---------- Browser ----------

INJEKT_FEHLER = """<script>
window.addEventListener('unhandledrejection', function (e) {
  var b = document.getElementById('page-error');
  if (b) { b.style.display = 'block'; b.textContent = 'Etwas ist schiefgelaufen (Promise): ' + (e.reason && e.reason.message || e.reason); }
});
</script>"""

INJEKT_PDF = """<script>
window.print = function () {};
window.addEventListener('load', function () { setTimeout(function () { var k = document.getElementById('pdfBtn'); if (k) k.click(); }, 800);
  setTimeout(function () {
    var c = document.getElementById('a4vCanvas'), t = document.getElementById('a4vT'), out = document.createElement('pre');
    out.id = '__pdf__'; out.hidden = true;
    out.textContent = JSON.stringify({ blaetter: c ? c.querySelectorAll('.a4-page').length : 0, aus: !!c && !!c.querySelector('.a4-page.ausgefuellt'),
      bereit: document.body.classList.contains('a4-printing') });
    document.body.appendChild(out);
  }, 6000);
});
</script>"""

# Leerdruck über die A4-Vorschau, bewusst ohne Lehrkraft-Modus (Knopf auch für Schülerinnen und Schüler): Ein Klick ohne Person
# öffnet die Vorschau und stellt sie gleich druckfertig (body.a4-printing). Danach misst ein Script die Blätter.
INJEKT_A4 = """<script>
window.print = function () {};
window.addEventListener('load', function () { setTimeout(function () { document.getElementById('blankBtn').click(); }, 800);
  setTimeout(function () {
    var c = document.getElementById('a4vCanvas'), out = document.createElement('pre'), r = { blaetter: 0, unten: [], breit: [], ueber: [], loes: 0, werte: 0, namen: 0, zf: 0, zfdoppelt: 0 };
    out.id = '__a4__'; out.hidden = true;
    if (c) {
      var bl = c.querySelectorAll('.a4-page'), z = (c.querySelector('.a4-page') || {}).style;
      r.blaetter = bl.length;
      [].forEach.call(bl, function (p, i) {
        var b = p.querySelector('.a4-body'), w = b.getBoundingClientRect().width;
        if (b.scrollHeight > b.clientHeight + 2) r.unten.push(i + 1);
        [].forEach.call(b.querySelectorAll('table, img, svg, canvas, figure, pre'), function (e) {
          if (e.tagName === 'TABLE' && e.scrollWidth > e.offsetWidth + 2 && r.ueber.indexOf(i + 1) < 0) r.ueber.push(i + 1);   /* Inhalt ragt über den Tabellenrand */
          if (e.getBoundingClientRect().width > w + 2 && r.breit.length < 5) r.breit.push('Blatt ' + (i + 1) + ': ' + e.tagName.toLowerCase() + (e.className && e.className.baseVal === undefined && e.className ? '.' + String(e.className).split(' ')[0] : ''));
        });
      });
      if (bl[0]) r.namen = [].filter.call(bl[0].querySelectorAll('.a4-head span, .pmeta span'), function (e) { return /^\\s*Name\\b/.test(e.textContent); }).length + bl[0].querySelectorAll('.who').length;
      r.loes = c.querySelectorAll('details.sol, .answers, .sol-only, .feld-loes, .teacher, .lk-cockpit, .lk-meta, .sol-note').length;
      r.zf = [].filter.call(c.querySelectorAll('.gn-bar, .gn-pop, .zf-cv-live, .zf-auf'), function (e) { return e.getClientRects().length > 0; }).length;   /* Stiftleiste im Leerdruck */
      r.zfdoppelt = [].filter.call(c.querySelectorAll('.zf-stage'), function (st) { return [].filter.call(st.querySelectorAll('canvas, svg'), function (e) { return e.getClientRects().length > 0; }).length > 1; }).length;
      r.werte = [].filter.call(c.querySelectorAll('input'), function (i) { return (i.type === 'checkbox' || i.type === 'radio') ? i.checked : (['hidden', 'range', 'color', 'button', 'submit'].indexOf(i.type) < 0 && i.value);   /* Schieberegler haben immer einen Wert */ }).length;
      /* Zeichnungen im Maßstab (data-massstab, 84b): Breite auf 0,5 mm genau, ganz im Druckbereich; Blätter mit schmalem Rand */
      r.mst = []; r.mstn = 0; r.schmal = [];
      [].forEach.call(bl, function (p, i) {
        var f = 210 / p.getBoundingClientRect().width, bb = p.querySelector('.a4-body').getBoundingClientRect();
        if (p.classList.contains('a4-schmal')) r.schmal.push(i + 1);
        [].forEach.call(p.querySelectorAll('.mst'), function (e) {
          var q = e.getBoundingClientRect(), soll = parseFloat(e.style.getPropertyValue('--mst-b')), ist = q.width * f;
          r.mstn++;
          if (Math.abs(ist - soll) > 0.5) r.mst.push('Blatt ' + (i + 1) + ': ' + ist.toFixed(1) + ' statt ' + soll.toFixed(1) + ' mm breit');
          else if (soll > 190.5) r.mst.push('Blatt ' + (i + 1) + ': ' + soll.toFixed(0) + ' mm breit, höchstens 190 mm passen auf A4 hoch');
          else if (q.left < bb.left - 1 || q.right > bb.right + 1 || q.top < bb.top - 1 || q.bottom > bb.bottom + 1) r.mst.push('Blatt ' + (i + 1) + ': ragt aus dem Druckbereich (' + soll.toFixed(0) + ' x ' + (q.height * f).toFixed(0) + ' mm)');
        });
      });
      var rb = [].filter.call(bl, function (p) { return !p.classList.contains('a4-schmal'); })[0];
      if (rb) {   /* Lochrand links und rechts in mm (Layout-Pixel vor dem Zoom), Blätter mit schmalem Rand ausgenommen */
        var cs = getComputedStyle(rb), mm = 25.4 / 96;
        r.rand = [Math.round(parseFloat(cs.paddingLeft) * mm * 10) / 10, Math.round(parseFloat(cs.paddingRight) * mm * 10) / 10];
      }
      /* Druckfenster (a4Drucken): Ersatzfenster liefert ein Objekt, damit body.a4-printing für --print-to-pdf bleibt */
      r.druck = [];
      var knopf = document.getElementById('a4vPrintBtn'), zwei = document.querySelector('#a4Preview input[data-a4="zwei"]'), altOpen = window.open;
      var drucke = function () {
        var text = '';
        window.open = function () { return { document: { open: function () {}, write: function (t) { text += t; }, close: function () {} },
          addEventListener: function () {}, focus: function () {}, print: function () {} }; };
        try { knopf.click(); } finally { window.open = altOpen; }
        return new DOMParser().parseFromString(text, 'text/html');
      };
      var seite = function (d) { return [].map.call(d.querySelectorAll('style'), function (s) { return s.textContent; }).filter(function (t) { return /@page/.test(t); }).join(' '); };
      var inline = function (d, wo) {
        if ([].some.call(d.querySelectorAll('.a4-shell'), function (sh) { return sh.style.width || sh.style.height; })) r.druck.push(wo + ': Blatt mit Zoom-Maßen der Vorschau');
      };
      if (!knopf) r.druck.push('Knopf zum Drucken fehlt');
      else {
        var d1 = drucke();
        if (!d1.querySelector('body.a4-druck') || d1.querySelectorAll('.a4-shell').length !== bl.length) r.druck.push('1 Seite pro Blatt: Blätter fehlen');
        inline(d1, '1 Seite pro Blatt');
        if ([].some.call(d1.querySelectorAll('.a4-page'), function (pg) { return pg.style.transform || !pg.style.fontSize; })) r.druck.push('1 Seite pro Blatt: Blatt verkleinert oder ohne Schriftgröße');
        if (seite(d1).indexOf('A4 portrait') < 0) r.druck.push('1 Seite pro Blatt: nicht A4 hoch');
        if (!zwei) r.druck.push('Schalter 2 Seiten pro Blatt fehlt');
        else {
          zwei.click();
          try {
            var d2 = drucke();
            if (!d2.querySelector('body.a4-druck.zwei-auf') || d2.querySelectorAll('.a4-paar').length !== Math.ceil(bl.length / 2)) r.druck.push('2 Seiten pro Blatt: Blattpaare fehlen');
            inline(d2, '2 Seiten pro Blatt');
            if (seite(d2).indexOf('A4 landscape') < 0) r.druck.push('2 Seiten pro Blatt: nicht A4 quer');
          } finally { zwei.click(); }   /* zurück auf 1 Seite pro Blatt für das PDF */
        }
      }
    }
    out.textContent = JSON.stringify(r); document.body.appendChild(out);
  }, 6000);
});
</script>"""

INJEKT_LEER = """<script>
window.print = function () {};
window.addEventListener('load', function () { setTimeout(function () {
  document.body.classList.add('solOpen'); document.getElementById('blankBtn').click();
  window.dispatchEvent(new Event('beforeprint'));
}, 800); });
</script>"""


def _liefert(b):
    """Kurztest: Der Browser muss eine winzige Seite wirklich ausgeben (Edge liefert nach manchen Updates nichts)."""
    try:
        prof = tempfile.mkdtemp(prefix='bt-')
        r = subprocess.run([b, '--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + prof,
                            '--dump-dom', 'data:text/html,<p>ok</p>'], capture_output=True, timeout=30)
        shutil.rmtree(prof, ignore_errors=True)
        return b'ok' in r.stdout
    except Exception:
        return False


def browser():
    kandidaten = [b for b in BROWSER if os.path.exists(b)]
    kandidaten += [w for w in (shutil.which('msedge'), shutil.which('google-chrome'), shutil.which('chromium')) if w]
    for b in kandidaten:
        if _liefert(b):
            return b
    return kandidaten[0] if kandidaten else None


def kopie(src_text, ziel, injekt, ersetze=None):
    t = src_text
    if ersetze:
        t = t.replace(*ersetze)
    i = t.rfind('</body>')
    t = t[:i] + injekt + '\n' + t[i:] if i >= 0 else t + injekt
    with open(ziel, 'wb') as f:
        f.write(t.encode('utf-8'))


def lauf(b, prof, args, url, timeout=120):
    cmd = [b, '--headless=new', '--disable-gpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
           '--no-first-run', '--no-default-browser-check', '--allow-file-access-from-files',
           '--user-data-dir=' + prof] + args + [url]
    r = subprocess.run(cmd, capture_output=True, timeout=timeout)
    return r.stdout.decode('utf-8', 'replace')


def url_von(p):
    return 'file:///' + os.path.abspath(p).replace('\\', '/').lstrip('/')


def leerdruck_pdf(s, ordner, name, b=None, prof=None):
    """Leeres Arbeitsblatt (A4-Vorschau ohne Lehrkraft-Modus, sonst alter Leerdruck) als <ordner>/<name>-leerdruck.pdf.
    s: gebaute Fassung der Seite. Die Kopie liegt in ordner: Liegt dort die Seite selbst (entpacktes Lernpaket), findet der
    Browser auch ihre Bilder. Gibt den Pfad des PDFs zurück, None ohne Browser, ohne Leerdruck oder wenn nichts entstand.
    Auch für paket-zustellen.py (leere PDFs im Teamordner unter PDFs/)."""
    b = b or browser()
    if not b:
        return None
    prof = prof or os.path.join(ordner, 'browser-profil')
    k2 = os.path.join(ordner, name + '-leerdruck.html')
    if BLANK_A4 in s:
        kopie(s, k2, INJEKT_A4)
        zeit = 15000
    elif BLANK_ALT in s:
        kopie(s, k2, INJEKT_LEER, (BLANK_ALT, 'window.print();'))
        zeit = 6000
    else:
        return None
    pdf = os.path.join(ordner, name + '-leerdruck.pdf')
    if os.path.exists(pdf):
        os.remove(pdf)
    lauf(b, prof, ['--virtual-time-budget=%d' % zeit, '--no-pdf-header-footer', '--print-to-pdf=' + pdf], url_von(k2))
    return pdf if os.path.exists(pdf) and os.path.getsize(pdf) > 0 else None


def im_browser(p, s, ordner, name, quelle=None, schnell=False):
    """s: gebaute Fassung (Kopien im Arbeitsordner), quelle: Text der Seite im Projektordner (None: wie s).
    schnell: nur die gebaute Fassung einmal laden (roter Fehlerkasten), kein Screenshot, kein Leerdruck, kein PDF."""
    fehler, hinweise, dateien = [], [], []
    b = browser()
    if not b:
        hinweise.append('Kein Edge/Chrome gefunden: Browser-Test übersprungen')
        return fehler, hinweise, dateien
    if quelle is not None and quelle != s and not schnell:   # die Quelle selbst, am Ort, damit kern/ und bilder/ gefunden werden
        dom = lauf(b, os.path.join(ordner, 'browser-profil'), ['--virtual-time-budget=6000', '--dump-dom'], url_von(p))
        m = re.search(r'<div id="page-error"([^>]*)>(.*?)</div>', dom, re.S)
        if not dom.strip():
            fehler.append('Quelle: Browser lieferte keine Seite (Absturz?)')
        elif m and ('display: block' in m.group(1) or m.group(2).strip()):
            fehler.append('Quelle: Roter Fehlerkasten beim Laden aus dem Projektordner: '
                          + html.unescape(re.sub(r'<[^>]+>', '', m.group(2)))[:300])
    seite_dir = os.path.dirname(os.path.abspath(p))
    prof = os.path.join(ordner, 'browser-profil')
    # Kopien neben die Seite legen wäre nötig für Medien-Dateien; Kopien kommen in den Arbeitsordner,
    # große Medien (Video, 3D-Datei) werden dort nicht gefunden - das ist für diese Prüfung in Ordnung.
    k1 = os.path.join(ordner, name + '-ansicht.html')
    kopie(s, k1, INJEKT_FEHLER)
    dom = lauf(b, prof, ['--virtual-time-budget=6000', '--dump-dom'], url_von(k1))
    m = re.search(r'<div id="page-error"([^>]*)>(.*?)</div>', dom, re.S)
    if not dom.strip():
        fehler.append('Browser lieferte keine Seite (Absturz?)')
    elif m and ('display: block' in m.group(1) or m.group(2).strip()):
        fehler.append('Roter Fehlerkasten: ' + html.unescape(re.sub(r'<[^>]+>', '', m.group(2)))[:300])
    if schnell:
        return fehler, hinweise, dateien
    png = os.path.join(ordner, name + '-ansicht.png')
    lauf(b, prof, ['--virtual-time-budget=6000', '--hide-scrollbars', '--window-size=1200,1800', '--screenshot=' + png], url_von(k1))
    if os.path.exists(png):
        dateien.append(png)
    if sync().ist_frei(s) or ist_aktivitaets_anleitung(p) or ist_uebungs_app(s):   # freie Vorlage, Anleitung einer Aktivität oder
        return fehler, hinweise, dateien   # Übungs-App: kein gemeinsamer Kern, also kein Leerdruck und kein PDF-Export
    # Leerdruck
    if BLANK_A4 in s:
        k2 = os.path.join(ordner, name + '-leerdruck.html')
        kopie(s, k2, INJEKT_A4)
        dom = lauf(b, prof, ['--virtual-time-budget=15000', '--dump-dom'], url_von(k2))
        m = re.search(r'<pre id="__a4__"[^>]*>(.*?)</pre>', dom, re.S)
        r = None
        try:
            r = json.loads(html.unescape(m.group(1))) if m else None
        except ValueError:
            r = None
        if not r or not r.get('blaetter'):
            fehler.append('Leeres Arbeitsblatt: Die A4-Vorschau hat keine Blätter gebaut')
        else:
            if r['loes']:
                fehler.append('Leeres Arbeitsblatt: %d Lösungs- oder Lehrkraft-Teile in den Blättern (ohne Lehrkraft-Modus)' % r['loes'])
            if r['werte']:
                fehler.append('Leeres Arbeitsblatt: %d Felder sind nicht leer' % r['werte'])
            if r.get('namen', 0) > 1:
                fehler.append('Leeres Arbeitsblatt: %d Namensfelder auf Blatt 1 (erlaubt ist eines)' % r['namen'])
            if r.get('zf'):
                fehler.append('Leeres Arbeitsblatt: %d Teile der Stiftleiste sichtbar (Rechenblatt)' % r['zf'])
            if r.get('zfdoppelt'):
                fehler.append('Leeres Arbeitsblatt: %d Rechenblätter mit mehr als einer Zeichenfläche' % r['zfdoppelt'])
            if r.get('druck'):
                fehler.append('Leeres Arbeitsblatt (Druckfenster): ' + ', '.join(r['druck']))
            if r.get('rand') and min(r['rand']) < 19.5:
                fehler.append('Leeres Arbeitsblatt: Lochrand unter 20 mm (links %.1f mm, rechts %.1f mm)' % (r['rand'][0], r['rand'][1]))
            if r.get('mst'):
                fehler.append('Leeres Arbeitsblatt: Zeichnung nicht im Maßstab (data-massstab): ' + '; '.join(r['mst'][:6]))
            elif r.get('mstn'):
                hinweise.append('Leeres Arbeitsblatt: %d Zeichnungen im Maßstab, Breite auf 0,5 mm genau' % r['mstn'])
            if r.get('schmal'):
                hinweise.append('Leeres Arbeitsblatt: 10 mm Rand (breite Zeichnung im Maßstab) auf Blatt ' + ', '.join(str(x) for x in r['schmal'][:8]))
            if r['breit']:
                fehler.append('Leeres Arbeitsblatt: breiter als das A4-Blatt (rechts abgeschnitten): ' + ', '.join(r['breit']))
            if r.get('ueber'):
                hinweise.append('Leeres Arbeitsblatt: Tabelleninhalt ragt über den Tabellenrand auf Blatt ' + ', '.join(str(x) for x in r['ueber'][:8]))
            if r['unten']:
                hinweise.append('Leeres Arbeitsblatt: Inhalt läuft unten über auf Blatt ' + ', '.join(str(x) for x in r['unten'][:8]))
            hinweise.append('Leeres Arbeitsblatt: %d Blätter A4' % r['blaetter'])
    elif BLANK_ALT not in s:
        hinweise.append('Leerdruck nicht getestet (weder A4-Vorschau noch alter Leerdruck gefunden)')
    if BLANK_A4 in s or BLANK_ALT in s:
        pdf = leerdruck_pdf(s, ordner, name, b, prof)
        if pdf:
            dateien.append(pdf)
        else:
            fehler.append('Leerdruck-PDF wurde nicht erzeugt')
    # "PDF / Drucken": A4-Vorschau ausgefüllt, ohne Klick einer Person gleich druckfertig (wie beim Leeren Arbeitsblatt)
    k3 = os.path.join(ordner, name + '-export.html')
    kopie(s, k3, INJEKT_PDF)
    dom = lauf(b, prof, ['--virtual-time-budget=15000', '--dump-dom'], url_von(k3))
    m = re.search(r'<pre id="__pdf__"[^>]*>(.*?)</pre>', dom, re.S)
    try:
        r = json.loads(html.unescape(m.group(1))) if m else None
    except ValueError:
        r = None
    if not r or not r.get('blaetter'):
        fehler.append('"PDF / Drucken" hat kein PDF erzeugt (A4-Vorschau ohne Blätter)')
    else:
        if not r.get('aus'):
            fehler.append('"PDF / Drucken" öffnet nicht die ausgefüllte A4-Vorschau ("Meine Bearbeitung")')
        pdf = os.path.join(ordner, name + '-export.pdf')
        lauf(b, prof, ['--virtual-time-budget=15000', '--no-pdf-header-footer', '--print-to-pdf=' + pdf], url_von(k3))
        if not os.path.exists(pdf):
            fehler.append('"PDF / Drucken" hat kein PDF erzeugt')
        else:
            dateien.append(pdf)
            with open(pdf, 'rb') as f:
                data = f.read()
            fonts = sorted(set(f.decode() for f in re.findall(rb'/BaseFont\s*/(?:[A-Z]{6}\+)?([A-Za-z0-9-]+)', data)))
            hinweise.append('PDF-Export (A4-Vorschau ausgefüllt): %d Blätter, %d KB, Schriften: %s' % (r['blaetter'], len(data) // 1024, ', '.join(fonts)))
            ersatz = re.compile(r'(Liberation|DejaVu|Arial|Helvetica|Times|Noto|Symbol|Segoe|Calibri)', re.I)   # Schriften des Browsers
            if hat_zeichenschrift(s) and all(ersatz.match(f) for f in fonts):
                hinweise.append('PDF-Export ohne Schrift fürs Zeichnen (Seite fürs Technische Zeichnen): PDF ansehen')
    return fehler, hinweise, dateien


def main(argv=None):
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))   # profil.py liegt daneben, egal wer main() aufruft
    import profil
    profil.utf8_ausgabe()
    ap = argparse.ArgumentParser(description='HTML-Prüfung (AGENTS.md) und Browser-Test für Seiten.')
    ap.add_argument('seiten', nargs='+')
    ap.add_argument('--arbeitsordner', default=os.path.join(tempfile.gettempdir(), 'seite-pruefen'))
    ap.add_argument('--ohne-browser', action='store_true')
    ap.add_argument('--schnell', action='store_true', help='Zwischenprüfung: ein Browser-Start, ohne Leerdruck und PDF')
    ap.add_argument('--gegen', default=None, help='früherer Stand für den Vergleich der Felder (Standard: origin/main, sonst HEAD)')
    a = ap.parse_args(argv)
    os.makedirs(a.arbeitsordner, exist_ok=True)
    gesamt = 0
    for p in a.seiten:
        quelle = lesen(p)
        rel = os.path.relpath(os.path.abspath(p), ROOT)
        name = re.sub(r'[^A-Za-z0-9-]+', '-', os.path.basename(os.path.dirname(os.path.abspath(p))) or 'seite')[:60]
        try:
            s = bauen().gebaut(p)
        except bauen().BauFehler as e:
            print('%s: FEHLER (1)\n  FEHLER  Seite lässt sich nicht bauen: %s' % (rel, e))
            gesamt += 1
            continue
        fehler, hinweise = statisch(p, s, quelle)
        if not ist_aktivitaets_anleitung(p):   # gespeicherte Eingaben: kein Feld des früheren Stands darf fehlen
            ff, fh = felder().pruefen(p, quelle, a.gegen)
            fehler += ['Felder (gespeicherte Eingaben): ' + t for t in ff]
            hinweise += ['Felder: ' + t for t in fh]
        dateien = []
        if not a.ohne_browser:
            f2, h2, dateien = im_browser(p, s, a.arbeitsordner, name, quelle, a.schnell)
            fehler += f2
            hinweise += h2
        print('%s: %s' % (rel, ('BESTANDEN' if not fehler else 'FEHLER (%d)' % len(fehler))
                             + (' (Schnellprüfung, vor "fertig" einmal ohne --schnell)' if a.schnell else '')))
        for f in fehler:
            print('  FEHLER  ' + f)
        for h in (hinweise[:5] if a.schnell else hinweise):
            print('  Hinweis ' + h)
        if a.schnell and len(hinweise) > 5:
            print('  Hinweis … (+%d weitere, volle Liste ohne --schnell)' % (len(hinweise) - 5))
        for d in dateien:
            print('  Datei   ' + d)
        gesamt += len(fehler)
    return 1 if gesamt else 0


if __name__ == '__main__':
    sys.exit(main())
