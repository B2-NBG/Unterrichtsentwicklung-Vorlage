"""
version.py - pflegt Versionsnummer und unsichtbare Änderungsliste eines E-Learnings. build-scorm.py ruft es bei jedem Bau auf;
für Seiten ohne SCORM-Paket (z. B. ein Arbeitsblatt) geht es auch direkt (im Projektordner, am Mac python3 statt python):
  python .agents/skills/baue-lernpaket/scripts/version.py --file "Unterricht/.../index.html" --aenderung "Tippfehler in Aufgabe 2 korrigiert"
Schreibt in die Datei:
  - im Benennungsfeld: <span class="ver" data-datum="28.10.2026">V1.3</span> (sichtbar "V1.3", Datum und Uhrzeit als Flyover,
    das Datum im Druck und im PDF)
  - nach <title> den Kommentar VERSIONEN (neueste Zeile oben, im Dokument nur im Lehrkraft-Modus als Änderungsliste am Fuß):
      <!-- VERSIONEN: neueste oben. … Verlauf: https://github.com/<owner>/<repo>/commits/main/<pfad>/index.html
      V1.3 | 28.10.2026 14:05 | Commit folgt | Tippfehler in Aufgabe 2 korrigiert
      V1.2 | 21.10.2026 09:12 | Commit 9f8e7d6 | Lösungsvorschlag Aufgabe 4 ergänzt
    Die Uhrzeit ist die des Baus. Alten Zeilen ohne Uhrzeit trägt der nächste Bau die Uhrzeit ihres Commits nach, wenn der
    Commit am selben Tag war (sonst bleibt sie leer). Das Datum ändert sich nie nachträglich. Der Verlaufslink kommt aus
    origin (bzw. GITHUB_REPOSITORY) und wird bei jedem Bau neu geschrieben; ohne GitHub-Repo fehlt er.
Regeln:
  - Eine neue Version entsteht nur, wenn die letzte schon committet ist und sich das E-Learning seitdem geändert hat
    (die Änderungsliste selbst zählt nicht; dazu gehören auch die Kern-Dateien in kern/, die die Seite lädt) oder --aenderung etwas Neues beschreibt (z. B. neue scorm-api.js). Dann ist --aenderung Pflicht.
    Ist die letzte Version noch nicht committet ("Commit folgt"), bleibt es bei ihr: Datum von heute, --aenderung wird angehängt.
  - Hauptnummer (V2.0), wenn sich Aufgaben oder Bewertung geändert haben (Aufgaben, Niveaus, Felder, data-k, data-ok, data-keys,
    data-tol, data-score, data-gewicht, data-einheit; in der Übungs-App Einträge und Antworten) oder mit --major. Sonst Nebennummer (V1.3).
  - Ein Commit kann seine eigene Nummer nicht enthalten: "Commit folgt" ersetzt der nächste Bau durch den Commit (kurz),
    mit dem die Zeile eingecheckt wurde.
Rückgabe von pflegen(): dict mit Version ("1.3"), Datum, Commit, Text, Neu (neue Version angelegt), Haupt (Hauptversion), Geschrieben.
Nur Python-Standardbibliothek (Windows und Mac).
"""
import argparse
import datetime
import os
import re
import shutil
import subprocess
import sys


class VersionFehler(Exception):
    pass


RX_LOG = re.compile(r'<!-- VERSIONEN:[^\r\n]*\r?\n(.*?)-->', re.S)
RX_LINE = re.compile(r'^V(\d+)\.(\d+) \| (\d{2}\.\d{2}\.\d{4})(?: (\d{2}:\d{2}))? \| Commit (\S+) \| (.*)$')
RX_SPAN = re.compile(r'<span class="ver"[^>]*>[^<]*</span>')
RX_ORIGIN = re.compile(r'github\.com[:/]+([^/\s]+/[^/\s]+?)(?:\.git)?/?\s*$', re.I)   # wie autoren-nachricht.py
RX_REPO = re.compile(r'[\w.-]+/[\w.-]+')
KOPF = 'VERSIONEN: neueste oben. Im Dokument nur im Lehrkraft-Modus sichtbar. Pflegt build-scorm.py (Skill baue-lernpaket), nicht von Hand ändern.'


def _verlauf(d, leaf):
    """Adresse des Verlaufs der Datei auf GitHub (Branch main), '' ohne GitHub-Repo."""
    from urllib.parse import quote
    name = os.environ.get('GITHUB_REPOSITORY', '').strip()
    if not name:
        code, out = _git(d, ['remote', 'get-url', 'origin'])
        m = RX_ORIGIN.search(out) if code == 0 else None
        name = m.group(1) if m else ''
    code, prefix = _git(d, ['rev-parse', '--show-prefix'])
    if not RX_REPO.fullmatch(name) or code != 0:
        return ''
    return 'https://github.com/%s/commits/main/%s' % (name, quote((prefix.strip() + leaf).replace('\\', '/'), safe='/'))


def _datum_zeit(e):
    return e['Datum'] + (' ' + e['Zeit'] if e.get('Zeit') else '')


def _bauen():   # bauen.py (Kern auslagern, Seite bauen) als Modul
    import importlib.util
    sys.dont_write_bytecode = True
    spec = importlib.util.spec_from_file_location('bauen', os.path.join(os.path.dirname(os.path.abspath(__file__)),
                                                  '..', '..', '..', 'gemeinsam', 'scripts', 'bauen.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def _kern_geaendert(html, d, commit):
    """True, wenn sich eine Kern-Datei, die die Seite lädt (kern/), seit dem Commit geändert hat oder neu ist.
    Sie liegt außerhalb des Themenordners: Ohne diese Prüfung bliebe eine Änderung am Kern unbemerkt."""
    try:
        dateien = _bauen().kern_verweise(html, d)
    except Exception as e:   # lieber anhalten als eine Änderung am Kern übersehen
        raise VersionFehler('bauen.py lässt sich nicht laden (%s): Ob sich der Kern geändert hat, ist nicht prüfbar.' % e)
    if not dateien:
        return False
    dc, _ = _git(d, ['diff', '--quiet', commit, '--'] + dateien)
    _, uo = _git(d, ['ls-files', '--others', '--exclude-standard', '--'] + dateien)
    return dc != 0 or bool(uo.strip())   # auch ein Git-Fehler zählt als Änderung


def _git(cwd, args):   # Ausgabe als UTF-8 lesen; ohne git oder außerhalb eines Repos: Code -1
    if not shutil.which('git'):
        return -1, ''
    try:
        r = subprocess.run(['git', '-C', cwd] + args, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    except OSError:
        return -1, ''
    out = r.stdout.decode('utf-8', 'replace').replace('\r\n', '\n')
    if out.endswith('\n'):
        out = out[:-1]
    return r.returncode, out


def _clean(s):   # Text für eine Zeile der Änderungsliste: einzeilig, ohne | und ohne -- (würde den Kommentar beenden)
    s = re.sub(r'\s+', ' ', s).replace('|', '/').strip()
    while '--' in s:
        s = s.replace('--', '–')
    return s


def _strip(s):   # Vergleich ohne Änderungsliste und Zeilenende-Unterschiede
    return RX_LOG.sub('', s.replace('\r\n', '\n'), count=1).rstrip()


def _struct(s):   # Fingerabdruck von Aufgaben und Bewertung: ändert er sich, ist es eine Hauptversion
    s = s.replace('\r\n', '\n')
    app = re.search(r'<script id="app-data" type="application/json">(.*?)</script>', s, re.S)
    m = re.search(r'<main\b.*?</main>', s, re.S)
    if m:
        s = m.group(0)
    s = re.sub(r'<!--.*?-->|<script\b.*?</script>|<style\b.*?</style>', '', s, flags=re.S)
    p = ['Aufgaben %d' % len(re.findall(r'class="task[\s"]', s)),
         'Felder %d' % len(re.findall(r'<(?:input|textarea|select)\b', s))]
    for lv in ('foundation', 'core', 'challenge'):
        p.append('%s %d' % (lv, len(re.findall(r'class="level ' + lv + r'[\s"]', s))))
    p.append(' '.join(m.group(0).strip() for m in re.finditer(r'\sdata-(?:k|ok|keys|tol|score|gewicht|einheit)(?:="[^"]*")?(?=[\s>/])', s)))
    if app:   # Übungs-App: Zahl der Einträge, Antworten, Gruppen und Niveaus
        j = app.group(1)
        p.append('Eintraege %d' % len(re.findall(r'"(?:question|front|left|text)"\s*:', j)))
        p.append(' '.join(re.sub(r'\s+', '', m.group(0)) for m in
                          re.finditer(r'"(?:type|answer|group|groups|level)"\s*:\s*(?:"[^"]*"|\d+|\[[^\]]*\])', j)))
    return '; '.join(p)


def _lesen(path):
    with open(path, 'rb') as f:
        return f.read().decode('utf-8-sig')   # ohne BOM, Zeilenenden bleiben


def _schreiben(path, text):
    with open(path, 'wb') as f:
        f.write(text.encode('utf-8'))   # UTF-8 ohne BOM


def lesen_stand(file):
    """Neueste Zeile der Änderungsliste, ohne etwas zu schreiben (Bau mit --nur-packen). None, wenn es keine gibt."""
    lm = RX_LOG.search(_lesen(os.path.abspath(file)))
    for ln in re.split(r'\r?\n', lm.group(1) if lm else ''):
        e = RX_LINE.match(ln.strip())
        if e:
            return {'Version': '%d.%d' % (int(e.group(1)), int(e.group(2))), 'Datum': e.group(3), 'Zeit': e.group(4) or '',
                    'Commit': e.group(5), 'Text': e.group(6).strip(), 'Neu': False, 'Haupt': False, 'Geschrieben': False}
    return None


def pflegen(file, aenderung='', major=False):
    path = os.path.abspath(file)
    if not os.path.isfile(path):
        raise VersionFehler('Datei nicht gefunden: %s' % file)
    d = os.path.dirname(path)
    leaf = os.path.basename(path)
    html = _lesen(path)
    orig = html
    nl = '\r\n' if '\r\n' in html else '\n'
    jetzt = datetime.datetime.now()
    today, uhrzeit = jetzt.strftime('%d.%m.%Y'), jetzt.strftime('%H:%M')

    # 1. Änderungsliste lesen
    entries = []
    lm = RX_LOG.search(html)
    if lm:
        for ln in re.split(r'\r?\n', lm.group(1)):
            e = RX_LINE.match(ln.strip())
            if e:
                entries.append({'Ma': int(e.group(1)), 'Mi': int(e.group(2)), 'Datum': e.group(3), 'Zeit': e.group(4) or '',
                                'Commit': e.group(5), 'Text': e.group(6).strip()})

    # 2. "Commit folgt" nachtragen: der Commit, der die Zeile so eingecheckt hat (ältester Treffer, auch über Ordner-Umbenennung)
    for e in entries:
        if e['Commit'] != 'folgt':
            continue
        such = 'V%d.%d | %s | Commit folgt' % (e['Ma'], e['Mi'], _datum_zeit(e))
        # zuerst mit --follow: Ohne folgt zählt eine Ordner-Umbenennung als "Zeile eingeführt" (die Datei ist unter dem
        # neuen Pfad neu), und die Zeile bekäme den Commit der Umbenennung statt des Commits, der sie eingecheckt hat
        # Den neuesten Treffer nehmen: Eine Umbenennung selbst ist kein Treffer (Zeile unverändert), der neueste ist also der
        # Commit, der die Zeile eingecheckt hat. Ältere Treffer stammen aus einer ähnlichen Seite, in deren Geschichte --follow
        # hineinläuft (neue Seite als Kopie, gleiche Zeile durch gemeinsame Nebenversion), und wären falsch.
        code, out = _git(d, ['log', '--follow', '--format=%h', '-S', such, '--', leaf])
        if code == 0 and out.strip():
            e['Commit'] = out.strip().split('\n')[0].strip()
        else:
            code, out = _git(d, ['log', '--reverse', '--format=%h', '-S', such, '--', leaf])
            if code == 0 and out.strip():
                e['Commit'] = out.strip().split('\n')[0].strip()
            else:   # erst beim Zusammenführen eingetragen: -S übergeht Merge-Commits ohne -m
                code, out = _git(d, ['log', '-m', '--first-parent', '--reverse', '--format=%h', '-S', such, '--', leaf])
                if code == 0 and out.strip():
                    e['Commit'] = out.strip().split('\n')[0].strip()

    # 2b. Alte Zeilen ohne Uhrzeit: Uhrzeit des Commits, wenn er am selben Tag war (das Datum bleibt immer)
    for e in entries:
        if e['Zeit'] or e['Commit'] == 'folgt':
            continue
        code, out = _git(d, ['log', '-1', '--format=%ad', '--date=format:%d.%m.%Y %H:%M', e['Commit']])
        m = re.match(r'(\d{2}\.\d{2}\.\d{4}) (\d{2}:\d{2})$', out.strip()) if code == 0 else None
        if m and m.group(1) == e['Datum']:
            e['Zeit'] = m.group(2)

    # 3. Stand bestimmen: neu (noch keine Liste), offen (neueste Zeile noch nicht committet) oder fertig (committet)
    top = entries[0] if entries else None
    base = None
    if top and top['Commit'] == 'folgt':
        if len(entries) > 1:
            base = entries[1]
    elif top:
        base = top
    base_html = None
    base_alt_dir = None
    if base and base['Commit'] != 'folgt':
        code, out = _git(d, ['show', base['Commit'] + ':./' + leaf])
        if code != 0:   # Themenordner umbenannt (z. B. LF1 -> LF1-FT): historische Pfade über --follow prüfen
            rc_top, repo_root = _git(d, ['rev-parse', '--show-toplevel'])
            rc_p, pfad_liste = _git(d, ['log', '--follow', '--format=', '--name-only', '--', leaf])
            if rc_top == 0 and rc_p == 0 and repo_root.strip() and pfad_liste.strip():
                gesehen = set()
                for kandidat in pfad_liste.splitlines():
                    kandidat = kandidat.strip()
                    if not kandidat or kandidat in gesehen:
                        continue
                    gesehen.add(kandidat)
                    c_k, o_k = _git(repo_root.strip(), ['show', base['Commit'] + ':' + kandidat])
                    if c_k == 0:
                        code, out = 0, o_k
                        base_alt_dir = (repo_root.strip(), os.path.dirname(kandidat).replace('\\', '/'))
                        break
        if code == 0:
            base_html = out.lstrip('﻿')
    haupt = bool(major)
    if base_html is not None and _struct(html) != _struct(base_html):
        haupt = True
    text = _clean(aenderung or '')
    neu = False

    def naechste(b):
        return (b['Ma'] + 1, 0) if haupt else (b['Ma'], b['Mi'] + 1)

    if not top:
        entries = [{'Ma': 1, 'Mi': 0, 'Datum': today, 'Zeit': uhrzeit, 'Commit': 'folgt', 'Text': text or 'Erste Fassung'}]
        neu = True
        haupt = False
    elif top['Commit'] == 'folgt':
        if base:
            top['Ma'], top['Mi'] = naechste(base)
        else:
            haupt = False
        if top['Datum'] != today or not top['Zeit']:   # bloßes Neubauen am selben Tag ändert die Uhrzeit nicht
            top['Datum'], top['Zeit'] = today, uhrzeit
        if text and text not in top['Text']:
            top['Text'] = top['Text'] + '; ' + text
            top['Zeit'] = uhrzeit
    else:
        changed = base_html is None or _strip(html) != _strip(base_html)
        if not changed:
            if base_alt_dir:
                repo_root, alt_dir = base_alt_dir
                akt_dir = os.path.relpath(d, repo_root).replace('\\', '/')
                dc_t, _ = _git(repo_root, ['diff', '--quiet', top['Commit'] + ':' + alt_dir, 'HEAD:' + akt_dir, '--', ':(exclude)' + leaf])
                dc_w, _ = _git(d, ['diff', '--quiet', 'HEAD', '--', '.', ':(exclude)' + leaf])
                dc = 1 if (dc_t == 1 or dc_w == 1) else 0
            else:
                dc, _ = _git(d, ['diff', '--quiet', top['Commit'], '--', '.', ':(exclude)' + leaf])
            _, uo = _git(d, ['ls-files', '--others', '--exclude-standard', '--', '.'])
            changed = dc == 1 or bool(uo.strip()) or _kern_geaendert(html, d, top['Commit'])
        if text and text not in top['Text']:
            changed = True
        if changed:
            if not text:
                raise VersionFehler('Das E-Learning hat sich seit V%d.%d (Commit %s) geändert. Bitte mit --aenderung "<was geändert wurde>" aufrufen.'
                                    % (top['Ma'], top['Mi'], top['Commit']))
            ma, mi = naechste(top)
            entries = [{'Ma': ma, 'Mi': mi, 'Datum': today, 'Zeit': uhrzeit, 'Commit': 'folgt', 'Text': text}] + entries
            neu = True
        else:
            haupt = False
    top = entries[0]

    # 4. Änderungsliste und Anzeige im Benennungsfeld schreiben
    lines = ['V%d.%d | %s | Commit %s | %s' % (e['Ma'], e['Mi'], _datum_zeit(e), e['Commit'], e['Text']) for e in entries]
    verlauf = _verlauf(d, leaf)
    block = ('<!-- ' + KOPF + (' Verlauf: ' + verlauf if verlauf else '')
             + nl + nl.join(lines) + nl + '-->')
    if lm:
        html = html[:lm.start()] + block + html[lm.end():]
    else:
        t = re.search(r'</title>', html, re.I) or re.search(r'<head[^>]*>', html, re.I)
        if not t:
            raise VersionFehler('Startdatei hat weder <title> noch <head>: Änderungsliste kann nicht eingetragen werden.')
        html = html[:t.end()] + nl + block + html[t.end():]
    span = '<span class="ver" data-datum="%s">V%d.%d</span>' % (top['Datum'], top['Ma'], top['Mi'])
    n = html.find('<div class="name"')   # erst ab dem Benennungsfeld suchen (nicht im Vorlagen-Kommentar)
    sm = RX_SPAN.search(html, n) if n >= 0 else RX_SPAN.search(html)
    if sm:
        html = html[:sm.start()] + span + html[sm.end():]
    else:
        s = html.find('</small>', n) if n >= 0 else -1
        if s >= 0:
            html = html[:s] + span + html[s:]
        else:
            print('WARNUNG: Kein Benennungsfeld (div.name mit small) gefunden: Die Version steht nur in der Änderungsliste.')
    written = html != orig
    if written:
        _schreiben(path, html)

    return {'Version': '%d.%d' % (top['Ma'], top['Mi']), 'Datum': top['Datum'], 'Zeit': top['Zeit'], 'Commit': top['Commit'],
            'Text': top['Text'], 'Neu': neu, 'Haupt': haupt, 'Geschrieben': written}


def main(argv=None):
    for s in (sys.stdout, sys.stderr):
        try:
            s.reconfigure(encoding='utf-8', errors='replace')
        except Exception:
            pass
    ap = argparse.ArgumentParser(description='Version und Änderungsliste eines E-Learnings pflegen.')
    ap.add_argument('--file', required=True, help='Startdatei des E-Learnings (z. B. Unterricht/.../index.html)')
    ap.add_argument('--aenderung', default='', help='was sich geändert hat (Pflicht, sobald sich das E-Learning geändert hat)')
    ap.add_argument('--major', action='store_true', help='Hauptversion erzwingen')
    a = ap.parse_args(argv)
    try:
        r = pflegen(a.file, a.aenderung, a.major)
    except VersionFehler as e:
        print('FEHLER: %s' % e)
        return 1
    print('V%s vom %s, Commit %s%s: %s' % (r['Version'], r['Datum'], r['Commit'],
                                           (' (neue Hauptversion)' if r['Haupt'] else ' (neue Version)') if r['Neu'] else '', r['Text']))
    print('Datei geändert.' if r['Geschrieben'] else 'Datei unverändert.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
