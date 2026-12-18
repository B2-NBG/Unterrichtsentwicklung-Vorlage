"""
handbuch.py - hält das Handbuch für Kolleg/innen (#Handbuch.html) aktuell und prüft es.
Aufruf im Projektordner (am Mac python3 statt python):
  python .agents/handbuch/handbuch.py            automatische Teile erneuern und prüfen
  python .agents/handbuch/handbuch.py --pruefen  nur prüfen, nichts schreiben (Rückgabe 1 bei Fehlern)
  Auf GitHub erneuert der Workflow "Bauen und zustellen" das Handbuch nach jedem Push (pruefen.py --erneuern) und committet es.
Automatische Teile im Handbuch (zwischen <!-- AUTO:name --> und <!-- /AUTO:name -->, nie von Hand ändern):
  stand   Datum der letzten Änderung am Handbuch
  zahlen  Zahl der Lernpakete und Skills im Kopf (eine Paketliste gibt es nicht mehr: Die Links stehen auf der Linkseite)
  navi    Seitenleiste aus den Überschriften (h2, h3 mit id; kurzer Name in data-nav), je Gruppe mit dem data-weg des Kapitels
  neu     "Was ist neu": sichtbar die neuesten Änderungen an Lernpaketen, eingeklappt alles Ältere und die Neuigkeiten
          zum Werkzeug aus .agents/handbuch/neuigkeiten.txt
  fragen  "Häufige Fragen" aus .agents/handbuch/fragen.txt mit Link auf den Abschnitt, der sie beantwortet (unsichtbar, nur für die Suche)
  skills  alle Skills: Kurztexte aus .agents/handbuch/skills.txt, sonst Beschreibung und Auslöser aus der SKILL.md (Helfer stehen nicht im Handbuch)
  bedienung  das VS-Code-Tutorial (.agents/handbuch/Bedienung.html, frisch erneuert durch bedienung.py) gzip-gepackt als
          base64 in <script id="bedienung-quelle">: Der Knopf "VS-Code-Tutorial starten" öffnet es im Vollbild, auch dort,
          wo das Handbuch ohne den Ordner .agents liegt (Teamordner, Download)
  erscheinungsbild, logo, kurzname   aus dem Schulprofil (schule.txt): Schulfarben als CSS-Variablen (der Stil nutzt nur
          var(--schul-…)), Logo als data:-Adresse, Kurzname der Schule im Kopf
  linkseite-kopf, linkseite-einbinden   Knöpfe zur Linkseite, nur bei Zustellung "power-automate": Die Adresse (mit
          Schlüssel) steht nur im Knopf in linkseite-einbinden und wird von dort übernommen; sonst ein neutraler Hinweis
  teamordner-sync, klonen-url, organisation   aus Teamordner, Teamordner-Link und GitHub-Repo im Schulprofil
Prüfungen: jede Frage und jeder interne Link hat ein Ziel, ids sind eindeutig, Anfang und Ende der Seite, Tags geschlossen,
keine Platzhalter und Markdown-Zeichen, keine externen Ressourcen, "die KI" statt Produktname.
Mitdokumentieren prüft .agents/gemeinsam/scripts/pruefen.py (Muster PFLICHT und DOKU stehen hier).
Nur Python-Standardbibliothek (Windows und Mac).
"""
import argparse
import base64
import datetime
import glob
import gzip
import html
import importlib.util
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATEI = '#Handbuch.html'
FRAGEN = '.agents/handbuch/fragen.txt'
SKILLS = '.agents/handbuch/skills.txt'
NEU = '.agents/handbuch/neuigkeiten.txt'
BEDIENUNG = '.agents/handbuch/Bedienung.html'
DOKU = (DATEI, FRAGEN, SKILLS, NEU)
# Ändert sich davon etwas, muss es dokumentiert werden
PFLICHT = re.compile(r'^(AGENTS\.md$|CLAUDE\.md$|\.claude/|\.gemini/|\.agents/helfer/|\.agents/skills/[^/]+/[^/]+\.md$'
                     r'|\.agents/skills/[^/]+/templates/|\.agents/skills/[^/]+/scripts/|\.agents/gemeinsam/|\.github/)')
OFFEN_NEU = 3      # so viele Einträge in "Was ist neu" sind sichtbar, der Rest ist eingeklappt
MAX_NEU = 60
SAMMEL = 5         # gleiche Änderung an so vielen Paketen: Sammeländerung (technisch), steht nur unter "Ältere Änderungen"


def _unterrichtsmaterial():   # Namensregel und Fächer: .agents/gemeinsam/scripts/unterrichtsmaterial.py
    sys.dont_write_bytecode = True
    spec = importlib.util.spec_from_file_location('unterrichtsmaterial', os.path.join(ROOT, '.agents', 'gemeinsam', 'scripts', 'unterrichtsmaterial.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


unterrichtsmaterial = _unterrichtsmaterial()


def lesen(rel):
    with open(os.path.join(ROOT, rel), 'rb') as f:
        return f.read().decode('utf-8-sig')


def schreiben(rel, text):
    with open(os.path.join(ROOT, rel), 'wb') as f:
        f.write(text.encode('utf-8'))


def git_roh(*args):   # (Rückgabecode, Ausgabe als Bytes)
    try:
        r = subprocess.run(['git', '-c', 'core.quotePath=false'] + list(args), cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    except OSError:
        return -1, b''
    return r.returncode, r.stdout


def git(*args):   # (Rückgabecode, Ausgabe als UTF-8)
    code, aus = git_roh(*args)
    return code, aus.decode('utf-8', 'replace')


def zeilen(rel):   # Zeilen ohne Kommentare und Leerzeilen, an | getrennt
    return [[t.strip() for t in z.split('|')] for z in lesen(rel).splitlines() if z.strip() and not z.lstrip().startswith('#')]


def kopf(rel):   # Felder name und description aus dem Kopf (frontmatter), dazu der ganze Text
    s = lesen(rel).replace('\r\n', '\n')
    m = re.match(r'---\n(.*?)\n---', s, re.S)
    k = {}
    for z in (m.group(1).split('\n') if m else []):
        if ':' in z:
            a, b = z.split(':', 1)
            k[a.strip()] = b.strip()
    return k, s


def wofuer(desc):   # erster Satz der Beschreibung, ohne Klammern und ohne "Use when ..."
    t = re.split(r'\s(?:Use when|Verwenden)\b', desc)[0]
    t = re.sub(r'\s*\([^()]*\)', '', t).strip()
    m = re.match(r'(.+?[.!?])(?:\s|$)', t)
    return m.group(1) if m else t


def beispiel(desc, text):   # erster Satz in Anführungszeichen aus "## Auslöser" oder "Use when ..."
    m = re.search(r'^## Auslöser\n((?:- .*\n?)+)', text, re.M)
    teil = m.group(1) if m else (desc.split('Use when', 1)[1] if 'Use when' in desc else '')
    q = re.findall(r'"([^"]+)"', teil)
    return q[0].rstrip(' .') if q else ''


def bloecke_skills(ohne_pfade=()):
    kurz = {z[0]: z for z in zeilen(SKILLS) if len(z) >= 3}
    alle = {}
    for w in sorted(glob.glob(os.path.join(ROOT, '.agents', 'skills', '*', 'SKILL.md'))):
        k, s = kopf(os.path.relpath(w, ROOT).replace(os.sep, '/'))
        alle[k.get('name') or os.path.basename(os.path.dirname(w))] = (k.get('description', ''), s)
    namen = [n for n in kurz if n in alle] + sorted(n for n in alle if n not in kurz)
    teile = ['<div class="karten">']
    for n in namen:
        d, s = alle[n]
        was = kurz[n][1] if n in kurz else wofuer(d)
        bsp = kurz[n][2] if n in kurz else (beispiel(d, s) or '/' + n)
        teile.append('<div class="karte"><code class="name">/%s</code><p>%s</p><p class="prompt">%s</p></div>' % (html.escape(n), html.escape(was), html.escape(bsp)))
    teile.append('</div>')
    custom_karten = []
    rx_verboten = re.compile(r'\bClaude\b|\[(?:Titel|Untertitel|Beruf|Thema)[^\]]*\]|\bTODO\b|\*\*|(?:^|\s)##\s')
    for w in sorted(glob.glob(os.path.join(ROOT, 'Anpassungen', '*', 'skills', '*', 'SKILL.md'))):
        if os.path.islink(w):
            continue
        rel = os.path.relpath(w, ROOT).replace(os.sep, '/')
        if any(rel == h or (h.endswith('/') and rel.startswith(h)) for h in ohne_pfade):
            continue
        t = rel.split('/')
        team, sname = t[1], t[3]
        if team.lower() == 'werkzeug-verantwortliche':
            continue
        k, s = kopf(rel)
        erw, desc = k.get('erweitert', '').strip(), k.get('description', '').strip()
        if k.get('name') != sname or not desc or not erw:
            continue
        was = wofuer(desc)
        bsp = beispiel(desc, s) or (('/' + erw) if sname == erw else ('Nutze unsere Variante ' + sname))
        if rx_verboten.search(was) or rx_verboten.search(bsp):
            continue
        titel = '%s · /%s' % (team, sname) if sname == erw else '%s · %s (erweitert /%s)' % (team, sname, erw)
        custom_karten.append('<div class="karte"><code class="name">%s</code><p>%s</p><p class="prompt">%s</p></div>' % (
            html.escape(titel), html.escape(was), html.escape(bsp)))
    if custom_karten:
        teile += ['<details class="aelter"><summary>Skills und Erweiterungen der Abteilungen</summary><div class="karten">'] + custom_karten + ['</div></details>']
    return '\n'.join(teile), len(alle), [n for n in alle if n not in kurz]


def liste_fragen():
    teile = ['<ul class="fragen">']
    for z in zeilen(FRAGEN):
        teile.append('<li><a href="#%s">%s</a></li>' % (html.escape(z[1] if len(z) > 1 else ''), html.escape(z[0])))
    return '\n'.join(teile + ['</ul>'])


def slug(t):
    for a, b in (('ä', 'ae'), ('ö', 'oe'), ('ü', 'ue'), ('Ä', 'Ae'), ('Ö', 'Oe'), ('Ü', 'Ue'), ('ß', 'ss')):
        t = t.replace(a, b)
    return re.sub(r'[^A-Za-z0-9]+', '-', t).strip('-').lower()


def tag_nr(datum):   # 29.10.2026 -> 20261029 zum Sortieren
    m = re.match(r'(\d{2})\.(\d{2})\.(\d{4})$', datum)
    return int(m.group(3) + m.group(2) + m.group(1)) if m else 0


def natuerlich(t):   # Kapitel 2 vor Kapitel 10
    return [(0, int(x)) if x.isdigit() else (1, x.lower()) for x in re.split(r'(\d+)', t) if x]


def lernpakete():   # aus den Themenordnern in Unterricht/ mit Version: Seiten in Git oder neu (nicht ignoriert), im Arbeitsstand
    _, liste = git('ls-files', '--cached', '--others', '--exclude-standard', '--', unterrichtsmaterial.ORDNER)
    pakete = []
    for p in sorted(set(liste.splitlines())):
        t = p.split('/')
        if len(t) != 6 or t[5] != 'index.html':
            continue
        try:
            seite = unterrichtsmaterial.lesen(os.path.join(ROOT, p))
        except OSError:
            continue
        if not unterrichtsmaterial.stand(seite):   # noch nie als Lernpaket gebaut
            continue
        sb = dict(zip(unterrichtsmaterial.FELDER, t[1:5]))
        versionen = []
        lm = unterrichtsmaterial.RX_VERSIONEN.search(seite)
        for z in re.split(r'\r?\n', lm.group(1) if lm else ''):
            e = re.match(r'V(\d+\.\d+) \| (\d{2}\.\d{2}\.\d{4})(?: \d{2}:\d{2})? \| Commit \S+ \| (.*)$', z.strip())
            if e:
                versionen.append({'v': e.group(1), 'datum': e.group(2), 'text': e.group(3).strip()})
        lernfeld = unterrichtsmaterial.fachname(sb['fach'], sb['klasse']) or sb['fach']
        klasse = unterrichtsmaterial.klassenname(sb['klasse'])
        pakete.append({'stufe': sb['klasse'], 'klasse': klasse, 'lernfeld': lernfeld, 'bw': sb['abschnitt'],
                       'titel': unterrichtsmaterial.titel(seite) or sb['thema'].replace('-', ' '),
                       'datei': unterrichtsmaterial.paketname(sb), 'versionen': versionen})
    pakete.sort(key=lambda x: (x['stufe'], x['lernfeld'], natuerlich(x['bw']), natuerlich(x['titel'])))
    return pakete


def zaehle_gleiche(pakete):   # (Datum, Text) -> Pakete mit genau dieser Änderung
    gleich = {}
    for p in pakete:
        for v in p['versionen']:
            gleich.setdefault((v['datum'], v['text']), []).append('%s V%s' % (p['titel'], v['v']))
    return gleich


def block_neu(pakete):
    liste = []   # (Tag, Vorrang, Datum, Art, Wer, Text, Sammeländerung); eine Änderung an vielen Paketen wird zu einer Zeile
    for z in zeilen(NEU):
        if len(z) >= 2:
            liste.append((tag_nr(z[0]), 1, z[0], 'System', '', ' | '.join(z[1:]), False))
    for (datum, text), wer in zaehle_gleiche(pakete).items():
        liste.append((tag_nr(datum), 0, datum, 'Lernpaket', wer[0] if len(wer) == 1 else '%d Lernpakete' % len(wer), text, len(wer) >= SAMMEL))
    liste.sort(key=lambda e: (-e[0], -e[1]))
    liste = liste[:MAX_NEU]
    sichtbar = [e for e in liste if e[3] == 'Lernpaket' and not e[6]][:OFFEN_NEU]   # Neuigkeiten zum Werkzeug stehen eingeklappt
    aelter = [e for e in liste if e not in sichtbar]

    def zeile(e):
        art = 'neu-system' if e[3] == 'System' else 'neu-paket'
        wer = '<b>%s:</b> ' % html.escape(e[4]) if e[4] else ''
        return '<li class="%s"><time>%s</time><span class="art">%s</span><p>%s%s</p></li>' % (art, html.escape(e[2]), e[3], wer, html.escape(e[5]))
    teile = ['<ol class="zeitleiste">'] + [zeile(e) for e in sichtbar] + ['</ol>']
    if aelter:
        teile += ['<details class="aelter"><summary>Ältere Änderungen und Neues am Werkzeug</summary><ol class="zeitleiste">'] + [zeile(e) for e in aelter] + ['</ol></details>']
    return '\n'.join(teile)


def block_navi(s):   # aus den Überschriften mit id: h2 = Gruppe (mit dem data-weg des Kapitels), h3 = Eintrag
    teile, offen, weg = [], False, ''
    ohne = s[s.find('<main'):]
    for m in re.finditer(r'<section\b([^>]*)>|<h([23])\b([^>]*)>(.*?)</h\2>', ohne, re.S):
        if m.group(2) is None:
            w = re.search(r'\bdata-weg="([^"]+)"', m.group(1))
            weg = w.group(1) if w else ''
            continue
        i = re.search(r'\bid="([^"]+)"', m.group(3))
        if not i:
            continue
        kurz = re.search(r'\bdata-nav="([^"]+)"', m.group(3))
        nr = re.search(r'<span class="nr">(.*?)</span>', m.group(4))
        text = kurz.group(1) if kurz else re.sub(r'<[^>]+>', '', m.group(4)).strip()
        if m.group(2) == '2':
            if offen:
                teile.append('</div>')
            teile.append('<div class="navgruppe"%s><a class="navkopf" href="#%s">%s</a>' % (' data-weg="%s"' % weg if weg else '', i.group(1), text))
            offen = True
        else:
            teile.append('<a href="#%s">%s%s</a>' % (i.group(1), '<span>%s</span> ' % nr.group(1) if nr else '', text))
    if offen:
        teile.append('</div>')
    return '\n'.join(teile)


def _profil():
    """profil.py (Schulprofil) aus .agents/gemeinsam/scripts/."""
    spec = importlib.util.spec_from_file_location('profil', os.path.join(ROOT, '.agents', 'gemeinsam', 'scripts', 'profil.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def block_bedienung():
    """Das Tutorial, wie bedienung.py es gerade erneuern würde, gzip-gepackt (ohne Zeitstempel, also gleichbleibend) als base64.
    None, wenn es fehlt oder sich nicht erneuern lässt: Dann bleibt der Block, wie er ist."""
    if not os.path.isfile(os.path.join(ROOT, *BEDIENUNG.split('/'))):
        return None
    try:
        sys.dont_write_bytecode = True
        spec = importlib.util.spec_from_file_location('bedienung', os.path.join(ROOT, '.agents', 'handbuch', 'bedienung.py'))
        bd = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(bd)
        text = bd.erneuern(bd.lesen(bd.DATEI))
    except Exception:
        return None
    daten = base64.b64encode(gzip.compress(text.replace('\r\n', '\n').encode('utf-8'), 9, mtime=0)).decode('ascii')
    zeilen = [daten[i:i + 120] for i in range(0, len(daten), 120)]
    return '<script type="application/gzip-base64" id="bedienung-quelle">\n%s\n</script>' % '\n'.join(zeilen)


LINKSEITE_OHNE = ('<p>Den Download-Link eines Pakets gibt es je nach Zustellweg der Schule: bei Power Automate auf der '
                  'Linkseite, sonst lädst du das Paket als ZIP aus dem Lauf auf GitHub herunter und lädst es in die '
                  'Lernplattform hoch.</p>')
RX_LINKSEITE = re.compile(r'<!-- AUTO:linkseite-einbinden -->(?:(?!<!-- /AUTO).)*?<a [^>]*?\bhref="([^"]+)"[^>]*\bdata-linkseite\b',
                          re.S)


def linkseite(s):
    """Adresse der Linkseite (mit Schlüssel, schon HTML-maskiert) aus dem Knopf im Block AUTO:linkseite-einbinden, sonst ''.
    Sie steht nur im Handbuch: handbuch.py liest sie nur hier und schreibt sie nur hierher, nie in eine andere Datei."""
    m = RX_LINKSEITE.search(s)
    return m.group(1) if m else ''


def bloecke_profil(s, pr):
    """Blöcke aus dem Schulprofil, die vom Zustellweg und vom Repo der Schule abhängen: Linkseite (nur bei Power Automate
    und vorhandener Adresse), Teamordner synchronisieren, Adresse zum Klonen, Organisation auf GitHub."""
    def e(t):
        return html.escape(t, quote=False)
    flow = pr.wert('Zustellung', '') == 'power-automate'
    adresse = linkseite(s) if flow else ''
    team = pr.felder('Teamordner', [])
    if adresse:
        kopf = ('<p class="wegwahl"><span>Du kennst den Ablauf bereits und brauchst nur den Link zu einem fertigen '
                'Lernpaket?</span><a href="%s" target="_blank" rel="noopener" data-linkseite>Linkseite öffnen</a></p>' % adresse)
        knopf = ('<p><a class="knopf" href="%s" target="_blank" rel="noopener" data-linkseite>Linkseite mit allen '
                 'Lernpaketen öffnen</a></p>' % adresse)
        if len(team) == 3:
            knopf += ('\n        <p class="klein" id="linkseite-hilfe">Öffnet sich die Linkseite nicht? Dann im synchronisierten '
                      'Teamordner (<code>%s - %s/%s</code>) auf <code># %s-Links</code> doppelklicken.</p>'
                      % (e(team[0]), e(team[1]), e(team[2]), e(pr.wert('Plattform-Kurz', '') or 'Paket')))
    else:
        kopf, knopf = '', LINKSEITE_OHNE
    link = pr.wert('Teamordner-Link', '') if flow else ''
    if link and len(team) == 3:
        sync = ('<li><b>Teamordner synchronisieren:</b> <a href="%s">Ordner %s im Browser öffnen</a>, oben auf „…“ klicken '
                'und <b>Synchronisieren</b> wählen.</li>' % (html.escape(link), e(team[2])))
    else:
        sync = ('<li><b>Teamordner synchronisieren</b> (nur bei Zustellung über Power Automate): den Ordner im Browser '
                'öffnen, oben auf „…“ klicken und <b>Synchronisieren</b> wählen.</li>')
    repo = pr.wert('GitHub-Repo', '').strip().strip('/')
    gueltig = re.fullmatch(r'[\w.-]+/[\w.-]+', repo)
    neu = ersetze(s, 'linkseite-kopf', kopf)
    neu = ersetze(neu, 'linkseite-einbinden', knopf)
    neu = ersetze(neu, 'teamordner-sync', sync)
    neu = ersetze(neu, 'klonen-url', 'https://github.com/%s.git' % (e(repo) if gueltig else '&lt;Organisation&gt;/&lt;Repo&gt;'))
    return ersetze(neu, 'organisation', e(repo.split('/')[0]) if gueltig else 'eurer Schule')


def ersetze(s, name, inhalt):
    a, b = '<!-- AUTO:%s -->' % name, '<!-- /AUTO:%s -->' % name
    i, j = s.find(a), s.find(b)
    if i < 0 or j < i:
        raise SystemExit('FEHLER: %s: Markierung AUTO:%s fehlt.' % (DATEI, name))
    return s[:i + len(a)] + inhalt + s[j:]


def ohne_stand(s):   # Vergleich ohne Datum und ohne Unterschiede im Zeilenende
    return re.sub(r'(<!-- AUTO:stand -->).*?(<!-- /AUTO:stand -->)', r'\1\2', s.replace('\r\n', '\n'), flags=re.S)


def erneuern(s, ohne_pfade=()):
    nl = '\r\n' if '\r\n' in s else '\n'

    def block(t):
        return nl + t.replace('\n', nl) + nl
    skills, n_skills, fehlen = bloecke_skills(ohne_pfade)
    pakete = lernpakete()
    neu = ersetze(s, 'fragen', block(liste_fragen()))
    neu = ersetze(neu, 'skills', block(skills))
    neu = ersetze(neu, 'neu', block(block_neu(pakete)))
    neu = ersetze(neu, 'zahlen', '<b>%d</b> Lernpakete · <b>%d</b> Skills' % (len(pakete), n_skills))
    neu = ersetze(neu, 'navi', block(block_navi(neu)))
    pr = _profil()
    neu = ersetze(neu, 'erscheinungsbild', '<style id="erscheinungsbild">%s</style>' % pr.schul_css())
    neu = ersetze(neu, 'logo', '<img src="%s" alt="Logo der Schule">' % pr.logo_data())
    neu = ersetze(neu, 'kurzname', html.escape(pr.wert('Kurzname'), quote=False))
    neu = bloecke_profil(neu, pr)
    tutorial = block_bedienung() if '<!-- AUTO:bedienung -->' in neu else None
    if tutorial:
        neu = ersetze(neu, 'bedienung', block(tutorial))
    code, alt = git('show', 'HEAD:' + DATEI)
    if code == 0 and ohne_stand(alt) == ohne_stand(neu):   # nichts geändert: Stand bleibt
        m = re.search(r'<!-- AUTO:stand -->(.*?)<!-- /AUTO:stand -->', alt, re.S)
        heute = m.group(1) if m else ''
    else:
        heute = datetime.date.today().strftime('%d.%m.%Y')
    return ersetze(neu, 'stand', heute), fehlen


def pruefen(s):
    f = []
    if not s.startswith('<!doctype html>'):
        f.append('Die erste Zeile ist nicht <!doctype html>.')
    if not s.rstrip().endswith('</html>'):
        f.append('Die Seite endet nicht mit </html>: abgeschnitten?')
    body = re.sub(r'<!--.*?-->|<script\b.*?</script>|<style\b.*?</style>', '', s, flags=re.S)
    for t in ('section', 'div', 'table', 'ol', 'ul', 'details', 'article'):
        a, b = len(re.findall(r'<%s[\s>]' % t, body)), len(re.findall(r'</%s>' % t, body))
        if a != b:
            f.append('Tags nicht geschlossen: <%s> %d-mal, </%s> %d-mal.' % (t, a, t, b))
    m = re.search(r'\[(?:Titel|Untertitel|Beruf|Thema)[^\]]*\]|\bTODO\b|\*\*|(?:^|\s)##\s', body)
    if m:
        f.append('Platzhalter oder Markdown-Zeichen im Text: %s' % m.group(0).strip())
    m = re.search(r'\bClaude\b', body)
    if m:
        f.append('Im Handbuch heißt es "die KI", nicht "Claude" (auch in %s): …%s…' % (NEU, body[max(0, m.start() - 40):m.end() + 20].replace('\n', ' ')))
    if re.search(r'''(?:\bsrc=|<link\b[^>]*\bhref=)["']https?:''', body):
        f.append('Externe Ressource in src= oder <link>: Die Seite muss offline laufen.')
    alle = re.findall(r'\bid="([^"]+)"', body)
    ids = set(alle)
    for i in sorted(ids):
        if alle.count(i) > 1:
            f.append('id doppelt vergeben: %s' % i)
    for z in zeilen(FRAGEN):
        if len(z) < 2 or z[1] not in ids:
            f.append('Frage ohne Abschnitt im Handbuch: "%s" -> %s' % (z[0], z[1] if len(z) > 1 else '(keine id)'))
    for z in sorted(set(re.findall(r'href="#([^"]*)"', body))):
        if z not in ids:
            f.append('Link ohne Ziel: #%s' % z)
    for z in zeilen(NEU):
        if len(z) < 2 or not tag_nr(z[0]):
            f.append('Zeile in %s nicht im Format "TT.MM.JJJJ | Text": %s' % (NEU, ' | '.join(z)))
    return f


def main(argv=None):
    for st in (sys.stdout, sys.stderr):
        try:
            st.reconfigure(encoding='utf-8', errors='replace')
        except Exception:
            pass
    ap = argparse.ArgumentParser(description='Handbuch erneuern und prüfen.')
    ap.add_argument('--pruefen', action='store_true', help='nur prüfen, nichts schreiben')
    a = ap.parse_args(argv)
    if not os.path.isfile(os.path.join(ROOT, DATEI)):
        print('FEHLER: %s nicht gefunden.' % DATEI)
        return 1
    s = lesen(DATEI)
    neu, fehlen = erneuern(s)
    fehler = pruefen(neu)
    for n in fehlen:
        print('Hinweis: Skill %s hat keinen Kurztext in %s.' % (n, SKILLS))
    if _profil().wert('Zustellung', '') == 'power-automate' and not linkseite(neu):
        print('Hinweis: Zustellung über Power Automate, aber im Handbuch fehlt der Knopf zur Linkseite: einmal '
              '<a class="knopf" href="…" data-linkseite> in den Block AUTO:linkseite-einbinden setzen (einrichtung-admin.md).')
    for t in fehler:
        print('ACHTUNG %s: %s' % (DATEI, t))
    if a.pruefen:
        if neu != s:
            print('ACHTUNG %s: Automatische Teile sind veraltet: python .agents/handbuch/handbuch.py ausführen.' % DATEI)
            fehler.append('veraltet')
    elif neu != s:
        schreiben(DATEI, neu)
        print('%s: automatische Teile erneuert.' % DATEI)
    if not fehler:
        print('%s: alle Prüfungen bestanden.' % DATEI)
    return 1 if fehler else 0


if __name__ == '__main__':
    sys.exit(main())
