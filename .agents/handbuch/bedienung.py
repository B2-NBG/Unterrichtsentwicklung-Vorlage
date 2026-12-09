"""
bedienung.py - hält .agents/handbuch/Bedienung.html (VS-Code-Bedienungsanleitung, verlinkt oben im #Handbuch.html) aktuell und prüft sie.
Aufruf im Projektordner (am Mac python3 statt python):
  python .agents/handbuch/bedienung.py            automatische Teile erneuern und prüfen
  python .agents/handbuch/bedienung.py --pruefen  nur prüfen, nichts schreiben (Rückgabe 1 bei Fehlern)

Automatische Teile in Bedienung.html (zwischen <!-- AUTO:name --> und <!-- /AUTO:name -->, nie von Hand ändern):
  erscheinungsbild   Schulfarben als CSS-Variablen aus schule.txt
  kurzname           Kurzname der Schule aus schule.txt
  stand              Datum der letzten Änderung an Bedienung.html
  daten              JSON mit aktueller Projektstruktur (Ordner, Klassen, Teams, Notizbücher, Skills, .vscode/settings.json)

Nur Python-Standardbibliothek (Windows, Mac, GitHub).
"""
import argparse
import datetime
import glob
import html
import importlib.util
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATEI = '.agents/handbuch/Bedienung.html'

# Kurzbeschreibungen für bekannte Einträge im Hauptverzeichnis (unbekannte werden automatisch mit Standardtext aufgenommen)
BESCHREIBUNG = {
    'Unterricht': ('Schreibrecht (Team)', 'Dein Unterrichtsmaterial: Klassen, Fächer, Blockwochen, E-Learnings, Tests und Kurspläne (inkl. bilder/ und quellen/).', 'Abteilungs- bzw. Fachbereichs-Team (Klasse oder Fach ohne Team: nur Werkzeug-Verantwortliche)'),
    'Notizen': ('Schreibrecht (Team)', 'Notizbücher des Kollegiums für offene Punkte, Ideen, Bitten an andere Teams und Fehler (kein Unterrichtsmaterial).', 'Team-Notizbuch: eigenes Team · Alle-NOTIZEN.md: alle (neue & eigene Einträge)'),
    'Anpassungen': ('Schreibrecht (Team)', 'Abteilungs-Baukasten: eigene Vorlagen, Fachregeln, Skill-Erweiterungen, gemeinsame Fachbausteine, Formulare und Präsentationen je Team.', 'Anpassungen/<Teamname>/: nur das eigene Team'),
    'NurLokal': ('Privat (Nur lokal)', 'Dein privater Arbeitsordner auf diesem Rechner für Original-PDFs, Word/PowerPoint, Entwürfe und Sicherungen. Wird nie hochgeladen.', 'Nur auf deinem Rechner (in Git ignoriert)'),
    '.agents': ('Nur Lesen (Punkt-Ordner)', 'Punkt-Ordner des Systems: Skills, Regeln, E-Learning-Vorlagen, Prüfskripte und Handbuch-Quellen.', 'Kein Schreibrecht für Autorinnen und Autoren (alle Punkt-Ordner sind Werkzeug)'),
    '.vscode': ('Nur Lesen (Punkt-Ordner)', 'Punkt-Ordner für VS-Code-Voreinstellungen (Integrierter Browser für *.html, Markdown-Editor für *.md, Auto-Fetch).', 'Kein Schreibrecht für Autorinnen und Autoren'),
    '.github': ('Nur Lesen (Punkt-Ordner)', 'Punkt-Ordner für GitHub-Workflows: automatische Prüfung, Bau der SCORM-Lernpakete & Kurse und Zustellung nach {sync}.', 'Kein Schreibrecht für Autorinnen und Autoren'),
    '.claude': ('Nur Lesen (Punkt-Ordner)', 'Punkt-Ordner für die Anbindung von Claude Code (wird automatisch erzeugt).', 'Kein Schreibrecht für Autorinnen und Autoren'),
    '.gemini': ('Nur Lesen (Punkt-Ordner)', 'Punkt-Ordner für die Anbindung von Google Antigravity / Gemini.', 'Kein Schreibrecht für Autorinnen und Autoren'),
    '#Handbuch.html': ('Nur Lesen', 'Startseite und Nachschlagewerk für das gesamte Kollegium (öffnet sich automatisch im Integrierten Browser).', 'Text: nur Werkzeug-Verantwortliche · Automatik-Teile: automatisch'),
    'AGENTS.md': ('Nur Lesen', 'Die Grundregeln für jede KI in diesem Projekt (wird bei jeder Sitzung automatisch gelesen).', 'Kein Schreibrecht für Autorinnen und Autoren'),
    'README.md': ('Nur Lesen', 'Kurze Übersicht über das Repository, Ordner und Rechte.', 'Kein Schreibrecht für Autorinnen und Autoren'),
    '.gitignore': ('Nur Lesen (Punkt-Datei)', 'Punkt-Datei: legt fest, welche Ordner (z. B. NurLokal, .venv) nie auf GitHub landen.', 'Kein Schreibrecht für Autorinnen und Autoren'),
    '.gitattributes': ('Nur Lesen (Punkt-Datei)', 'Punkt-Datei: Git-Einstellungen für Zeilenenden und Dateibehandlung.', 'Kein Schreibrecht für Autorinnen und Autoren'),
}

VOLLNAME_OHNE = 'eure-schule/Unterrichtsentwicklung'   # ohne GitHub-Repo im Profil (so steht es auch im statischen HTML)

# Einträge, die rein lokal/technisch sind und im Strukturbaum nicht oder nur als ignoriertes Beispiel erscheinen
AUSBLENDEN = {'.git', '.venv', 'CLAUDE.md', 'node_modules', '__pycache__', '.DS_Store', 'Thumbs.db'}


def _modul(name, rel):
    sys.dont_write_bytecode = True
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, *rel.split('/')))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def lesen(rel):
    with open(os.path.join(ROOT, rel), 'rb') as f:
        return f.read().decode('utf-8-sig')


def schreiben(rel, text):
    with open(os.path.join(ROOT, rel), 'wb') as f:
        f.write(text.encode('utf-8'))


def git(*args):
    try:
        r = subprocess.run(['git', '-c', 'core.quotePath=false'] + list(args), cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    except OSError:
        return -1, ''
    return r.returncode, r.stdout.decode('utf-8', 'replace')


def _ordner_kinder(rel, nur_ordner=False, max_anzahl=20):
    pfad = os.path.join(ROOT, *rel.split('/'))
    if not os.path.isdir(pfad):
        return []
    ergebnis = []
    for name in sorted(os.listdir(pfad), key=lambda x: x.lower()):
        if name.startswith('.') or name in ('__pycache__',):
            continue
        voll = os.path.join(pfad, name)
        if nur_ordner and not os.path.isdir(voll):
            continue
        ergebnis.append(name)
    return ergebnis[:max_anzahl]


def _vscode_einstellungen():
    pfad = os.path.join(ROOT, '.vscode', 'settings.json')
    if not os.path.isfile(pfad):
        return {'html': 'workbench.editor.browser', 'md': 'vscode.markdown.editor', 'autofetch': True}
    try:
        roh = json.loads(lesen('.vscode/settings.json'))
    except Exception:
        roh = {}
    assoc = roh.get('workbench.editorAssociations') or {}
    return {
        'html': assoc.get('*.html', 'workbench.editor.browser'),
        'md': assoc.get('*.md', 'vscode.markdown.editor'),
        'autofetch': bool(roh.get('git.autofetch', False)),
    }


def _beispiel_elearning():
    """Findet ein echtes E-Learning im Repo als realistisches Beispiel für den Integrierten Browser."""
    for p in sorted(glob.glob(os.path.join(ROOT, 'Unterricht', '*', '*', '*', '*', 'index.html'))):
        rel = os.path.relpath(p, ROOT).replace(os.sep, '/')
        if '/MGF10/' in rel and 'Schnittdarstellung' in rel:
            return rel
    alle = sorted(glob.glob(os.path.join(ROOT, 'Unterricht', '*', '*', '*', '*', 'index.html')))
    if alle:
        return os.path.relpath(alle[0], ROOT).replace(os.sep, '/')
    return 'Unterricht/MGF10/LF1-FT/BW3/Beispiel/index.html'


def repo_name():
    """Name des Repos aus der GitHub-Adresse (origin), nicht aus dem Namen des lokalen Ordners: Sonst weicht die Seite
    bei jedem anders benannten Klon ab. Ohne origin: der Ordnername."""
    code, url = git('remote', 'get-url', 'origin')
    name = url.strip().rstrip('/').rsplit('/', 1)[-1].rsplit(':', 1)[-1] if code == 0 else ''
    if name.endswith('.git'):
        name = name[:-4]
    return name or os.path.basename(ROOT)


def struktur_daten(pr=None):
    """Liest die aktuelle Projektstruktur aus dem Arbeitsstand (nur in Git verfolgte Einträge + NurLokal)."""
    code, ls_out = git('ls-files')
    verfolgt_top = set()
    if code == 0:
        for zeile in ls_out.splitlines():
            # nur, was es im Arbeitsstand noch gibt: gelöscht, aber noch nicht vorgemerkt, steht sonst weiter im Index
            if zeile and os.path.exists(os.path.join(ROOT, zeile)):
                verfolgt_top.add(zeile.split('/', 1)[0])
    # Fallback falls git nicht verfügbar
    if not verfolgt_top:
        verfolgt_top = {n for n in os.listdir(ROOT) if n not in AUSBLENDEN}
    verfolgt_top.add('NurLokal')

    ordner_liste, datei_liste = [], []
    for name in sorted(verfolgt_top, key=lambda x: (not x.startswith('.'), x.lower())):
        if name in AUSBLENDEN:
            continue
        voll = os.path.join(ROOT, name)
        ist_ordner = os.path.isdir(voll) or name in ('Unterricht', 'Notizen', 'Anpassungen', 'NurLokal', '.agents', '.vscode', '.github', '.claude', '.gemini')
        rolle, kurz, recht = BESCHREIBUNG.get(
            name,
            ('Werkzeug', 'Ordner im Hauptverzeichnis.' if ist_ordner else 'Datei im Hauptverzeichnis.', 'Nur Werkzeug-Verantwortliche')
        )
        eintrag = {
            'name': name,
            'typ': 'dir' if ist_ordner else 'file',
            'rolle': rolle,
            'kurz': kurz.replace('{sync}', pr.sync_ordner() if pr else 'FREIGABE-SYNC'),
            'recht': recht,
            'ignoriert': name == 'NurLokal',
        }
        if name == 'Unterricht':
            alle_klassen = _ordner_kinder('Unterricht', nur_ordner=True, max_anzahl=200)
            eintrag['anzahl'] = len(alle_klassen)
            eintrag['kinder'] = alle_klassen[:12]
        elif name == 'Anpassungen':
            teams = _ordner_kinder('Anpassungen', nur_ordner=True, max_anzahl=50)
            eintrag['anzahl'] = len(teams)
            eintrag['kinder'] = teams
        elif name == 'Notizen':
            notizen = [n for n in _ordner_kinder('Notizen', max_anzahl=50) if n.endswith('.md')]
            eintrag['anzahl'] = len(notizen)
            eintrag['kinder'] = notizen
        elif name == '.agents':
            skills = sorted(os.path.basename(os.path.dirname(w)) for w in glob.glob(os.path.join(ROOT, '.agents', 'skills', '*', 'SKILL.md')))
            eintrag['anzahl'] = len(skills)
            eintrag['kinder'] = ['skills (%d)' % len(skills), 'gemeinsam/regeln', 'gemeinsam/templates', 'handbuch']
        elif name == '.vscode':
            eintrag['kinder'] = _ordner_kinder('.vscode', max_anzahl=10)
        elif name == '.github':
            eintrag['kinder'] = _ordner_kinder('.github', max_anzahl=10)
        elif name == 'NurLokal':
            eintrag['kinder'] = ['README.md', '(deine PDFs & Entwürfe)']
        if ist_ordner:
            ordner_liste.append(eintrag)
        else:
            datei_liste.append(eintrag)

    # Sortierung wie in VS Code Explorer: Ordner alphabetisch (Punktordner zuerst), dann Dateien (Punktdateien zuerst)
    ordner_liste.sort(key=lambda e: (not e['name'].startswith('.'), e['name'].lower()))
    datei_liste.sort(key=lambda e: (not e['name'].startswith('.'), e['name'].lower()))

    hb = _modul('handbuch', '.agents/handbuch/handbuch.py')
    pakete = hb.lernpakete()
    n_skills = len(glob.glob(os.path.join(ROOT, '.agents', 'skills', '*', 'SKILL.md')))
    n_klassen = len(_ordner_kinder('Unterricht', nur_ordner=True, max_anzahl=200))
    n_teams = len(_ordner_kinder('Anpassungen', nur_ordner=True, max_anzahl=50))
    n_notizen = len([n for n in _ordner_kinder('Notizen', max_anzahl=50) if n.endswith('-NOTIZEN.md')])

    return {
        'repo': repo_name(),
        'eintraege': ordner_liste + datei_liste,
        'zahlen': {
            'pakete': len(pakete),
            'skills': n_skills,
            'klassen': n_klassen,
            'teams': n_teams,
            'notizbuecher': n_notizen,
        },
        'vscode': _vscode_einstellungen(),
        'beispielHtml': _beispiel_elearning(),
    }


def ersetze(s, name, inhalt):
    a, b = '<!-- AUTO:%s -->' % name, '<!-- /AUTO:%s -->' % name
    i, j = s.find(a), s.find(b)
    if i < 0 or j < i:
        raise SystemExit('FEHLER: %s: Markierung AUTO:%s fehlt.' % (DATEI, name))
    return s[:i + len(a)] + inhalt + s[j:]


def ohne_stand(s):
    return re.sub(r'(<!-- AUTO:stand -->).*?(<!-- /AUTO:stand -->)', r'\1\2', s.replace('\r\n', '\n'), flags=re.S)


def erneuern(s):
    pr = _modul('profil', '.agents/gemeinsam/scripts/profil.py')
    daten = struktur_daten(pr)
    repo = pr.wert('GitHub-Repo', '').strip().strip('/')
    gueltig = re.fullmatch(r'[\w.-]+/[\w.-]+', repo)
    daten['vollname'] = repo if gueltig else VOLLNAME_OHNE
    daten['orgText'] = 'in %s' % repo.split('/')[0] if gueltig else 'in der Organisation eurer Schule'
    daten_json = json.dumps(daten, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    neu = ersetze(s, 'erscheinungsbild', '<style id="erscheinungsbild">%s</style>' % pr.schul_css())
    neu = ersetze(neu, 'kurzname', html.escape(pr.wert('Kurzname'), quote=False))
    neu = ersetze(neu, 'daten', '<script id="repo-daten" type="application/json">%s</script>' % daten_json)
    code, alt = git('show', 'HEAD:' + DATEI)
    if code == 0 and ohne_stand(alt) == ohne_stand(neu):
        m = re.search(r'<!-- AUTO:stand -->(.*?)<!-- /AUTO:stand -->', alt, re.S)
        heute = m.group(1) if m else datetime.date.today().strftime('%d.%m.%Y')
    else:
        heute = datetime.date.today().strftime('%d.%m.%Y')
    return ersetze(neu, 'stand', heute)


def pruefen(s):
    f = []
    if not s.startswith('<!doctype html>'):
        f.append('Die erste Zeile ist nicht <!doctype html>.')
    if not s.rstrip().endswith('</html>'):
        f.append('Die Seite endet nicht mit </html>.')
    body = re.sub(r'<!--.*?-->|<script\b.*?</script>|<style\b.*?</style>', '', s, flags=re.S)
    for t in ('section', 'div', 'table', 'ol', 'ul', 'details', 'article', 'nav', 'aside', 'main'):
        a, b = len(re.findall(r'<%s[\s>]' % t, body)), len(re.findall(r'</%s>' % t, body))
        if a != b:
            f.append('Tags nicht geschlossen: <%s> %d-mal, </%s> %d-mal.' % (t, a, t, b))
    m = re.search(r'\[(?:Titel|Untertitel|Beruf|Thema)[^\]]*\]|\bTODO\b|\*\*|(?:^|\s)##\s', body)
    if m:
        f.append('Platzhalter oder Markdown-Zeichen im Text: %s' % m.group(0).strip())
    if re.search(r'''(?:\bsrc=|<link\b[^>]*\bhref=)["']https?:''', body):
        f.append('Externe Ressource in src= oder <link>: Die Seite muss offline laufen.')
    if re.search(r'\bSchüler/innen\b', body):
        f.append('Bitte "Schülerinnen und Schüler" statt "Schüler/innen" verwenden.')
    alle = re.findall(r'\bid="([^"]+)"', body)
    for i in sorted(set(alle)):
        if alle.count(i) > 1:
            f.append('id doppelt vergeben: %s' % i)
    return f


def main(argv=None):
    for st in (sys.stdout, sys.stderr):
        try:
            st.reconfigure(encoding='utf-8', errors='replace')
        except Exception:
            pass
    ap = argparse.ArgumentParser(description='Bedienung.html erneuern und prüfen.')
    ap.add_argument('--pruefen', action='store_true', help='nur prüfen, nichts schreiben')
    a = ap.parse_args(argv)
    if not os.path.isfile(os.path.join(ROOT, DATEI)):
        print('FEHLER: %s nicht gefunden.' % DATEI)
        return 1
    s = lesen(DATEI)
    neu = erneuern(s)
    fehler = pruefen(neu)
    for t in fehler:
        print('ACHTUNG %s: %s' % (DATEI, t))
    if a.pruefen:
        if neu != s:
            print('ACHTUNG %s: Automatische Teile sind veraltet: python .agents/handbuch/bedienung.py ausführen.' % DATEI)
            fehler.append('veraltet')
    elif neu != s:
        schreiben(DATEI, neu)
        print('%s: automatische Teile erneuert.' % DATEI)
    if not fehler:
        print('%s: alle Prüfungen bestanden.' % DATEI)
    return 1 if fehler else 0


if __name__ == '__main__':
    sys.exit(main())
