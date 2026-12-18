"""
handbuch.test.py - prüft das automatische Mitdokumentieren und die Prüfung vor dem Commit und auf GitHub
(handbuch.py, .agents/gemeinsam/scripts/pruefen.py). Git-Hooks gibt es nicht mehr.
Aufruf im Projektordner (am Mac python3 statt python):
  python .agents/handbuch/handbuch.test.py
Ablauf: ein Wegwerf-Klon des Repos mit dem aktuellen Arbeitsstand (auch noch nicht committete Änderungen).
Das Repo und der Teamordner werden nicht berührt. Rückgabe: 0 = alles bestanden.
"""
import os
import re
import shutil
import stat
import subprocess
import sys
import tempfile
import zipfile

HIER = os.path.dirname(os.path.abspath(__file__))
os.environ['SPIEGEL_PRUEFEN'] = '0'   # pruefen.py in Test-Repos baut nie den öffentlichen Spiegel
ROOT = os.path.dirname(os.path.dirname(HIER))
DATEI = '#Handbuch.html'
NEU = '.agents/handbuch/neuigkeiten.txt'
FRAGEN = '.agents/handbuch/fragen.txt'
PRUEFEN = '.agents/gemeinsam/scripts/pruefen.py'
SCHUTZ_GITHUB = '.agents/gemeinsam/scripts/schutz-github.py'
CLAUDE = '\n\nCo-Authored-By: Claude Test <noreply@anthropic.com>'
ergebnisse = []


def pruefe(ok, text, mehr=''):
    ergebnisse.append(bool(ok))
    print('   %s %s%s' % ('ok   ' if ok else 'FEHLT', text, '' if ok else '  -> ' + str(mehr)[-500:]))


def sync_ordner(repo):
    """Ordner für Gebautes (profil.sync_ordner()) nach dem Schulprofil des Repos."""
    import importlib.util
    spec = importlib.util.spec_from_file_location('profil_test', os.path.join(ROOT, '.agents/gemeinsam/scripts/profil.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.sync_ordner(pfad=os.path.join(repo, '.agents/gemeinsam/data/schule.txt'))


def arbeitsstand(ziel):
    """Überträgt geänderte, neue und gelöschte Dateien des Arbeitsstands in den Klon."""
    r = subprocess.run(['git', '-c', 'core.quotePath=false', 'status', '--porcelain', '-z', '--untracked-files=all'],
                       cwd=ROOT, stdout=subprocess.PIPE)
    eintraege = r.stdout.decode('utf-8').split('\0')
    i = 0
    while i < len(eintraege):
        e = eintraege[i]
        i += 1
        if len(e) < 4:
            continue
        art, pfad = e[:2], e[3:]
        if 'R' in art:   # umbenannt: der alte Name folgt als eigener Eintrag
            alt = eintraege[i]
            i += 1
            if os.path.exists(os.path.join(ziel, alt)):
                if pfad.endswith('solution-password.txt'):   # nicht kopieren, aber mit umziehen (Fassung des Klons)
                    os.makedirs(os.path.dirname(os.path.join(ziel, pfad)), exist_ok=True)
                    os.replace(os.path.join(ziel, alt), os.path.join(ziel, pfad))
                    continue
                os.remove(os.path.join(ziel, alt))
                try:   # leere alte Ordner entfernen (Windows: sonst bleibt ihre alte Schreibweise stehen)
                    os.removedirs(os.path.dirname(os.path.join(ziel, alt)))
                except OSError:
                    pass
        q, z = os.path.join(ROOT, pfad), os.path.join(ziel, pfad)
        if 'D' in art or not os.path.exists(q):
            if os.path.isfile(z):
                os.remove(z)
            continue
        if pfad.endswith('solution-password.txt') or '__pycache__' in pfad or os.path.isdir(q):
            continue
        os.makedirs(os.path.dirname(z), exist_ok=True)
        shutil.copy2(q, z)


def zustellweg():
    """Blöcke aus dem Profil (handbuch.bloecke_profil) mit Power Automate und mit Download, an einer Probe-Seite mit
    erfundener Adresse (die echte Adresse der Linkseite kommt in keinem Test vor)."""
    import importlib.util
    sys.dont_write_bytecode = True
    spec = importlib.util.spec_from_file_location('handbuch', os.path.join(HIER, 'handbuch.py'))
    hb = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(hb)

    class Profil:
        def __init__(self, **d):
            self.d = {k.replace('_', '-'): v for k, v in d.items()}

        def felder(self, k, standard=None):
            return self.d.get(k, standard)

        def wert(self, k, standard=None):
            return (self.d.get(k) or [standard])[0]
    adresse = 'https://links.invalid/seite?a=1&amp;sig=probe'
    seite = ('<!-- AUTO:linkseite-kopf -->alt<!-- /AUTO:linkseite-kopf -->\n'
             '<!-- AUTO:linkseite-einbinden --><p><a class="knopf" href="%s" data-linkseite>Linkseite</a></p>'
             '<!-- /AUTO:linkseite-einbinden -->\n<ol><!-- AUTO:teamordner-sync -->alt<!-- /AUTO:teamordner-sync --></ol>\n'
             '<code><!-- AUTO:klonen-url -->alt<!-- /AUTO:klonen-url --></code>\n'
             'in der Organisation <!-- AUTO:organisation -->alt<!-- /AUTO:organisation --> unter' % adresse)
    flow = Profil(Zustellung=['power-automate'], Teamordner=['Kollegium', 'Dokumente', 'SYNC'], Plattform_Kurz=['Moodle'],
                  Teamordner_Link=['https://ordner.invalid/x?id=1&listurl=2'], GitHub_Repo=['probe-schule/Werkzeug'])
    a = hb.bloecke_profil(seite, flow)
    pruefe(a.count('href="%s"' % adresse) == 2 and 'id="linkseite-hilfe"' in a and '<code>Kollegium - Dokumente/SYNC</code>' in a
           and '# Moodle-Links' in a, 'Power Automate: Adresse der Linkseite aus dem Knopf in beide Knöpfe, Hilfe mit Teamordner', a)
    pruefe('href="https://ordner.invalid/x?id=1&amp;listurl=2"' in a and 'Ordner SYNC im Browser' in a,
           'Power Automate: Teamordner-Link maskiert im Schritt "Teamordner synchronisieren"', a)
    pruefe('https://github.com/probe-schule/Werkzeug.git' in a and 'Organisation <!-- AUTO:organisation -->probe-schule<' in a,
           'GitHub-Repo: Adresse zum Klonen und Organisation', a)
    pruefe(hb.bloecke_profil(a, flow) == a, 'Power Automate: ein zweiter Lauf ändert nichts (Adresse bleibt erhalten)')
    d = hb.bloecke_profil(a, Profil(Zustellung=['download'], GitHub_Repo=['']))
    pruefe('data-linkseite' not in d and 'links.invalid' not in d and 'ordner.invalid' not in d and 'linkseite-hilfe' not in d
           and '<!-- AUTO:linkseite-kopf --><!-- /AUTO:linkseite-kopf -->' in d and 'je nach Zustellweg' in d,
           'Download: keine Linkseite, kein Teamordner, neutraler Hinweis', d)
    pruefe('github.com/&lt;Organisation&gt;/&lt;Repo&gt;.git' in d and 'Organisation <!-- AUTO:organisation -->eurer Schule<' in d,
           'ohne GitHub-Repo: Platzhalter', d)
    ohne = hb.bloecke_profil(d, flow)
    pruefe('data-linkseite' not in ohne and 'je nach Zustellweg' in ohne and hb.linkseite(ohne) == '',
           'Power Automate ohne Adresse im Handbuch: neutraler Hinweis, nichts erfunden', ohne)


def main():
    for s in (sys.stdout, sys.stderr):
        try:
            s.reconfigure(encoding='utf-8', errors='replace')
        except Exception:
            pass
    print('Zustellweg im Handbuch (Blöcke aus dem Profil)')
    zustellweg()
    tmp = tempfile.mkdtemp(prefix='handbuch-test-')
    repo = os.path.join(tmp, 'repo')
    # Sauber wie am Rechner, auch im Workflow "Werkzeug testen": keine Angaben des echten Laufs (GITHUB_ACTOR,
    # GITHUB_REPOSITORY_OWNER, Zugänge …), die Tests setzen selbst, was sie brauchen.
    env = {k: v for k, v in os.environ.items()
           if k not in ('CLAUDECODE', 'CI', 'TEAM_TOKEN', 'SCHUTZ_TOKEN')
           and not k.startswith(('GIT_', 'GITHUB_', 'RUNNER_', 'ACTIONS_'))}
    env['UNTERRICHT_ICH'] = '-'   # nie die echte Git-Anmeldung fragen (meine_teams in pruefen.py): "GitHub nicht erreichbar"

    def git(*args):
        r = subprocess.run(['git', '-c', 'core.safecrlf=false'] + list(args), cwd=repo, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        if r.returncode == 0 and len(args) == 4 and args[:3] == ('reset', '-q', '--hard'):
            subprocess.run(['git', 'update-ref', 'refs/remotes/origin/main', args[3]], cwd=repo, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        return r.returncode, r.stdout.decode('utf-8', 'replace')

    def lies(rel):
        with open(os.path.join(repo, rel), encoding='utf-8', newline='') as f:
            return f.read()

    def schreibe(rel, text, anhaengen=False):
        p = os.path.join(repo, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, 'a' if anhaengen else 'w', encoding='utf-8', newline='') as f:
            f.write(text)

    def commit(text, gepusht=True):
        git('add', '-A')
        rc, out = git('commit', '-q', '-m', text)
        if gepusht:   # simuliert einen Stand, der bereits auf origin/main liegt (lokal_seit in schutz.py)
            git('update-ref', 'refs/remotes/origin/main', 'HEAD')
        return rc, out

    def pruefen(*args):
        r = subprocess.run([sys.executable, PRUEFEN] + list(args), cwd=repo, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        return r.returncode, r.stdout.decode('utf-8', 'replace')

    def reset_basis(ziel_commit):
        git('reset', '-q', '--hard', ziel_commit)

    def kopf():
        return git('rev-parse', 'HEAD')[1].strip()

    def aendere_skill(n):
        schreibe('.agents/skills/baue-arbeitsblatt/SKILL.md', '\n<!-- Test %d -->\n' % n, True)

    try:
        subprocess.run(['git', 'clone', '-q', '--no-hardlinks', ROOT, repo], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
        git('config', 'user.name', 'Vorbereitung')
        git('config', 'user.email', 'vorbereitung@example.org')
        git('config', 'unterricht.werkzeug', 'ja')   # der Test ändert Werkzeug: wie am Rechner von Werkzeug-Verantwortlichen
        arbeitsstand(repo)
        # Ausgangslage unabhängig von der Schule: Schutz mit Teams und Testteams in schutz.txt (die öffentliche Fassung
        # kommt für eine Lehrkraft allein, ohne Teams). In einem Repo, das das schon hat, ändert sich nichts.
        p_profil, p_schutz = '.agents/gemeinsam/data/schule.txt', '.agents/gemeinsam/data/schutz.txt'
        t = re.sub(r'(?m)^Schutz \|[^\r\n]*', 'Schutz | teams', lies(p_profil))
        if not re.search(r'(?m)^Team-Werkzeug \|', t):
            t += 'Team-Werkzeug | werkzeug-verantwortliche\n'
        if t != lies(p_profil):
            schreibe(p_profil, t)
            subprocess.run([sys.executable, '-c', 'import sys; sys.dont_write_bytecode = True; '
                            'sys.path.insert(0, ".agents/gemeinsam/scripts"); import anbindung; anbindung.schreiben()'],
                           cwd=repo, env=env, check=True)
        if not re.search(r'(?m)^(Klasse|Fach) \|', lies(p_schutz)):
            schreibe(p_schutz, lies(p_schutz) + '\nKlasse | MGF10 | grundstufe\nFach | Eth | ethik\nFach | PuG | pug\n')
        p_faecher = '.agents/gemeinsam/data/faecher.txt'   # im Spiegel nur Beispielfächer: das Lernfeld der Tests ergänzen
        if not re.search(r'(?m)^LF1-FT \|[^\r\n]*\bMGF10\b', lies(p_faecher)):
            schreibe(p_faecher, lies(p_faecher).rstrip('\r\n') + '\nLF1-FT | Lernfeld 1 (Test) | MGF10\n')
        code, aus = commit('Arbeitsstand [intern]')
        pruefe(code == 0 or 'nothing to commit' in aus, 'Ausgangsstand committet', aus)
        code, aus = pruefen('--erneuern', '--intern')
        commit('Handbuch erneuert [intern]')
        pruefe(code == 0, 'Ausgangsstand besteht die Prüfung', aus)
        git('config', 'user.name', 'Test')
        git('config', 'user.email', 'test@example.org')

        print('Rulesets auf GitHub aus schutz.txt (schutz-github.py)')
        import importlib.util
        import json
        sys.dont_write_bytecode = True
        spec = importlib.util.spec_from_file_location('schutz_github', os.path.join(repo, SCHUTZ_GITHUB))
        sg = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(sg)

        def wirft(m):
            try:
                sg.muster(m)
            except sg.Fehler:
                return True
            return False

        pruefe(sg.muster('.claude/') == '.claude/**/*' and sg.muster('.agents/') == '.agents/**/*' and sg.muster('AGENTS.md') == 'AGENTS.md'
               and sg.muster('Unterricht/*/Vorschau.html') == 'Unterricht/**/Vorschau.html' and sg.muster('a/*') == 'a/**/*',
               'Muster: Ordner, Pfad, * als Ordnername')
        pruefe(wirft('a/b*.txt') and wirft('a/[x]') and wirft('a/' + 'x' * 200),
               'Muster, das sich nicht sicher umsetzen lässt oder zu lang ist: Abbruch')
        regeln = sg.p.Regeln('Werkzeug | AGENTS.md\nWerkzeug | CLAUDE.md\nWerkzeug | .agents/\nWerkzeug | .claude/\nWerkzeug | .gemini/\nWerkzeug | #Handbuch.html\n'
                             'Frei | .agents/handbuch/fragen.txt\nFrei | Unterricht/*/Vorschau.html\n'
                             'Klasse | MGF10 | grundstufe\nKlasse | BFS10 | grundstufe\nFach | Eth | ethik\nFach | PuG | pug\n'
                             'Fach | Werken | grundstufe\n')
        soll = sg.soll_rulesets(regeln)
        nach = {r['name']: r for r in soll}
        pruefe(sorted(nach) == ['Schutz: Dateigröße', 'Schutz: Unterricht ohne Zuordnung', 'Schutz: Werkzeug',
                                'Schutz: Werkzeug in Arbeitsordnern', 'Schutz: ethik', 'Schutz: grundstufe', 'Schutz: main', 'Schutz: pug'],
               'ein Ruleset für das Werkzeug (und eines für Werkzeug in Arbeitsordnern), eines für Unterricht ohne Zuordnung, '
               'eines je Team, eines für main, eines für die Dateigröße', sorted(nach))
        o = nach['Schutz: Unterricht ohne Zuordnung']
        pruefe(o['gesperrt'] == ['Unterricht/*', 'Unterricht/**/*'] and o['vorbei'] == ['OrganizationAdmin', 'werkzeug-verantwortliche']
               and {'Unterricht/MGF10/**/*', 'Unterricht/*/Eth/**/*', 'Unterricht/**/Vorschau.html'} <= set(o['ausnahmen']),
               'Unterricht ohne Zuordnung: alles gesperrt außer Klassen und Fächern mit Team, vorbei nur Werkzeug-Verantwortliche', o)
        d = sg.fuer_github(nach['Schutz: Dateigröße'], {})
        pruefe(d['rules'] == [{'type': 'file_extension_restriction', 'parameters': {'restricted_file_extensions': ['*.h5p', '*.zip']}},
                              {'type': 'max_file_size', 'parameters': {'max_file_size': 5}}]
               and d['bypass_actors'] == [{'actor_id': 1, 'actor_type': 'OrganizationAdmin', 'bypass_mode': 'always'}],
               'Dateigröße: über 5 MB und .h5p/.zip abgewiesen, vorbei nur Owner der Organisation', d)
        pruefe('Notizen/grundstufe-NOTIZEN.md' in nach['Schutz: grundstufe']['gesperrt']
               and 'Anpassungen/grundstufe/**/*' in nach['Schutz: grundstufe']['gesperrt']
               and nach['Schutz: Werkzeug in Arbeitsordnern']['gesperrt'] == [
                   'Anpassungen/*', 'Anpassungen/werkzeug-verantwortliche/**/*', 'Notizen/werkzeug-verantwortliche-NOTIZEN.md'],
               'Notizbuch und Anpassungsbereich je Team gesperrt, die der Werkzeug-Verantwortlichen als Werkzeug',
               nach['Schutz: Werkzeug in Arbeitsordnern']['gesperrt'])
        pruefe(all({'.agents/handbuch/fragen.txt', 'Unterricht/**/Vorschau.html'} <= set(r['ausnahmen'])
                   for r in soll if 'file_path_restriction' in r['regeln']), 'Frei-Muster sind in jedem Pfad-Ruleset ausgenommen')
        pruefe('#Handbuch.html' not in nach['Schutz: Werkzeug']['gesperrt'] and {'.agents/**/*', '.claude/**/*', '.gemini/**/*'} <= set(nach['Schutz: Werkzeug']['gesperrt']),
               'Werkzeug gesperrt, das Handbuch nicht (automatische Teile, Bot)')
        g = nach['Schutz: grundstufe']
        pruefe({'Unterricht/MGF10/Eth/**/*', 'Unterricht/BFS10/PuG/**/*'} <= set(g['ausnahmen'])
               and not any('Werken' in m for m in g['ausnahmen']) and 'Unterricht/*/Werken/**/*' in g['gesperrt'],
               'Fachbereich vor Abteilung: fremde Fächer in den eigenen Klassen ausgenommen, eigene nicht', g)
        pruefe(g['vorbei'] == ['OrganizationAdmin', 'grundstufe', 'werkzeug-verantwortliche'] and nach['Schutz: main']['vorbei'] == []
               and nach['Schutz: main']['regeln'] == ['deletion', 'non_fast_forward'],
               'vorbei dürfen das Team und die Werkzeug-Verantwortlichen, bei main niemand', g['vorbei'])

        def trifft(pfad, muster_liste):   # wie GitHub: ohne Groß/Klein, * bleibt im Ordner, **/ = beliebig viele Ordner
            for m in muster_liste:
                teile = m.split('/')
                rx = ''.join('(?:[^/]+/)*' if t == '**' else re.escape(t).replace(r'\*', '[^/]*') + ('' if i == len(teile) - 1 else '/')
                             for i, t in enumerate(teile))
                if re.fullmatch(rx, pfad, re.I):
                    return True
            return False

        def gesperrt_fuer(pfad, liste):
            # 'Werkzeug in Arbeitsordnern' (z. B. die Platzhalter .gitkeep) zählt wie 'Werkzeug'
            return sorted({'Werkzeug' if r['name'].startswith('Schutz: Werkzeug') else r['name'][len('Schutz: '):]
                           for r in liste if r['target'] == 'push'
                           and trifft(pfad, r['gesperrt']) and not trifft(pfad, r['ausnahmen'])})

        echt = sg.p.schutzregeln('HEAD')
        for name, rg in (('Testregeln', regeln), ('schutz.txt', echt)):
            liste, falsch = sg.soll_rulesets(rg), []
            for pfad in ('AGENTS.md', 'agents.md', 'CLAUDE.md', '.agents/skills/x/SKILL.md', '.claude/skills/x/SKILL.md', '.claude/a/.b/c', '.gemini/settings.json', '.agents/handbuch/fragen.txt',
                         '.agents/handbuch/neuigkeiten.txt', '.github/workflows/a.yml', '.gitignore', 'README.md',
                         'Neu-ganz-oben.txt', 'Neuer-Ordner/a/b.txt', '.vscode/settings.json',
                         'Notizen/Alle-NOTIZEN.md', 'Notizen/grundstufe-NOTIZEN.md', 'notizen/PuG-notizen.md', 'Notizen/Ordner/x.md',
                         'Notizen/werkzeug-verantwortliche-NOTIZEN.md', 'Notizen/grundstufe-NOTIZEN.md.txt', 'Unterricht/x.txt',
                         'Anpassungen/README.md', 'Anpassungen/grundstufe/vorlagen/Probe.html', 'anpassungen/PuG/regeln/a.md',
                         'Anpassungen/werkzeug-verantwortliche/x.html', 'Unterricht/MGF10/LF1-FT/t/index.html', 'Unterricht/MGF10/Kurs.md',
                         'Unterricht/MGF10/Eth/t/index.html', 'Unterricht/MGF10/Eth', 'Unterricht/mgf10/eth/t/x.html',
                         'Unterricht/ALLE10/PuG/t/index.html', 'Unterricht/ALLE10/LF/t/index.html', 'Unterricht/ALLE10/Eth/x',
                         'Unterricht/Offen/x/y.html', 'Unterricht/MGF10/LF1-FT/t/Vorschau.html', 'Unterricht/BFS10/BerHan/a/b.html',
                         'Unterricht/BFS10/Werken/a/b.html', 'Unterricht/BFS11/LF5-FT/a.html', 'Unterricht/MGF10/.gitkeep',
                         'Unterricht/MGF10/LF2-FT/.gitkeep', 'Unterricht/MGF10/LF1-FT/BW1/Thema/.gitkeep',
                         '.agents/gemeinsam/templates/kern/Standardvorlage.head.css', 'Anpassungen/grundstufe/vorlagen/kern/Name.stil.css',
                         'Unterricht/MGF10/LF1-FT/BW1/Thema/bilder/bild-01.png', 'Unterricht/ALLE10/PuG/BW1/Thema/bilder/b.jpg',
                         'Unterricht/MGF10/LF1-FT/BW1/Thema/quellen/bauen.py', 'Anpassungen/pug/quellen/Bauteile/x.py', 'README.html', 'SECURITY-REVIEW.txt',
                         'tmp/x.txt', 'Material/a/b.pdf', 'ToDo/Alle-TODO.md'):
                wie = pfad if pfad != 'agents.md' else 'AGENTS.md'   # Regeln.ist_werkzeug unterscheidet Groß/Klein, GitHub nicht
                erwartet = ((['Werkzeug'] if rg.ist_werkzeug(wie) else []) + ([rg.team(pfad)] if rg.team(pfad) else [])
                            + (['Entfernt'] if rg.ist_entfernt(pfad) else [])
                            + (['Unterricht ohne Zuordnung'] if rg.ohne_zuordnung([pfad]) else []))
                if gesperrt_fuer(pfad, liste) != sorted(erwartet):
                    falsch.append('%s: Rulesets %s, pruefen.py %s' % (pfad, gesperrt_fuer(pfad, liste), erwartet))
            pruefe(not falsch, '%s: Die Rulesets sperren dieselben Pfade für dieselben Teams wie pruefen.py' % name, falsch)

        # Kern und Bilder: Der Kern der Vorlagen ist Werkzeug, der Kern einer Team-Vorlage gehört dem Team, bilder/ dem Themenordner
        kern_falsch = []
        for pfad, werkzeug, team in (('.agents/gemeinsam/templates/kern/Standardvorlage.head.css', True, None),
                                     ('Anpassungen/grundstufe/vorlagen/kern/Name.stil.css', False, 'grundstufe'),
                                     ('Unterricht/MGF10/LF1-FT/BW1/Thema/bilder/bild-01.png', False, 'grundstufe'),
                                     ('Unterricht/ALLE10/PuG/BW1/Thema/bilder/b.jpg', False, 'pug')):
            if echt.ist_werkzeug(pfad) != werkzeug or (echt.team(pfad) or None) != team:
                kern_falsch.append('%s: Werkzeug %s, Team %s' % (pfad, echt.ist_werkzeug(pfad), echt.team(pfad)))
        pruefe(not kern_falsch, 'schutz.txt: kern/ der Vorlagen ist Werkzeug, kern/ und bilder/ der Teams gehören den Teams', kern_falsch)

        nr = {t: 100 + i for i, t in enumerate(sorted({t for r in sg.soll_rulesets(echt) for t in r['vorbei'] if t != sg.ADMIN}))}
        gut = [dict(sg.fuer_github(r, nr), id=i) for i, r in enumerate(sg.soll_rulesets(echt))]
        antwort = os.path.join(tmp, 'rulesets.json')

        def schutz(rulesets, *args):
            if rulesets is None:
                if os.path.exists(antwort):
                    os.remove(antwort)
            else:
                with open(antwort, 'w', encoding='utf-8') as f:
                    json.dump({'rulesets': rulesets, 'teams': nr}, f)
            r = subprocess.run([sys.executable, SCHUTZ_GITHUB] + list(args or ['--pruefen', '--repo', 'test/test']), cwd=repo,
                               env=dict(env, UNTERRICHT_RULESETS_TEST=antwort), stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
            return r.returncode, r.stdout.decode('utf-8', 'replace')

        def kopie():
            return json.loads(json.dumps(gut))

        code, aus = schutz(gut)
        pruefe(code == 0 and 'passen zu schutz.txt' in aus and 'nicht geprüft' not in aus, '--pruefen: GitHub wie schutz.txt: besteht', aus)
        ohne = [{k: v for k, v in r.items() if k != 'bypass_actors'} for r in kopie()]
        code, aus = schutz(ohne)
        pruefe(code == 0 and 'nicht geprüft' in aus, '--pruefen ohne Admin-Recht (GitHub zeigt nicht, wer vorbei darf): besteht mit Hinweis', aus)
        anders = kopie()
        anders[0]['rules'][0]['parameters']['restricted_file_paths'].remove('.claude/**/*')
        code, aus = schutz(anders)
        pruefe(code == 1 and 'Schutz: Werkzeug' in aus and '.claude/**/*' in aus, '--pruefen: gesperrter Pfad fehlt: Fehler', aus)
        anders = kopie()
        groesse = next(r for r in anders if r['name'] == 'Schutz: Dateigröße')
        groesse['rules'] = [{'type': 'file_extension_restriction', 'parameters': {'restricted_file_extensions': ['*.zip']}},
                            {'type': 'max_file_size', 'parameters': {'max_file_size': 50}}]
        code, aus = schutz(anders)
        pruefe(code == 1 and 'Dateigröße' in aus and '50 MB' in aus and '.h5p' in aus,
               '--pruefen: andere Größe oder fehlende Endung bei Dateigröße: Fehler', aus)
        anders = kopie()
        anders[1]['bypass_actors'].append({'actor_id': 5, 'actor_type': 'RepositoryRole', 'bypass_mode': 'always'})
        code, aus = schutz(anders)
        pruefe(code == 1 and 'vorbei dürfen' in aus, '--pruefen: jemand darf zusätzlich vorbei: Fehler', aus)
        anders = kopie()
        for a in next(r for r in anders if r['name'] == 'Schutz: Dateigröße')['bypass_actors']:
            a['bypass_mode'] = 'pull_request'
        code, aus = schutz(anders)
        pruefe(code == 1 and 'Dateigröße' in aus and 'pull_request' in aus,
               '--pruefen: Owner nur noch bei Pull Requests vorbei: Fehler', aus)
        anders = kopie()
        anders[0]['enforcement'] = 'disabled'
        code, aus = schutz(anders)
        pruefe(code == 1 and 'nicht aktiv' in aus, '--pruefen: Ruleset abgeschaltet: Fehler', aus)
        code, aus = schutz(kopie()[1:])
        pruefe(code == 1 and 'fehlt auf GitHub' in aus, '--pruefen: Ruleset fehlt: Fehler', aus)
        code, aus = schutz(kopie() + [dict(kopie()[1], name='Schutz: gibt-es-nicht-mehr', id=99)])
        pruefe(code == 1 and 'gibt-es-nicht-mehr' in aus, '--pruefen: Ruleset zu viel: Fehler', aus)
        code, aus = schutz(kopie() + [dict(kopie()[1], name='Anderes Ruleset', id=98)])
        pruefe(code == 0, '--pruefen: Rulesets mit anderem Namen stören nicht', aus)
        code, aus = schutz(None)
        pruefe(code == 1 and 'nicht lesen' in aus, '--pruefen: GitHub lässt nicht lesen: Fehler', aus)
        code, aus = schutz(gut, '--zeigen')
        pruefe(code == 0 and '"Schutz: Werkzeug"' in aus, '--zeigen gibt die Rulesets aus', aus)

        print('Vor dem Commit: Regeln oder Werkzeuge geändert')
        aendere_skill(1)
        code, aus = pruefen('--erneuern')
        pruefe(code == 1 and 'nicht dokumentiert' in aus and 'arbeitsblatt/SKILL.md' in aus, 'ohne Dokumentation: Fehler, Datei genannt', aus)
        code, aus = pruefen('--intern')
        pruefe(code == 0, '--intern: rein interne Änderung besteht', aus)
        schreibe(NEU, '31.12.2099 | Testneuigkeit für das Kollegium.\n', True)
        code, aus = pruefen('--erneuern')
        pruefe(code == 0 and 'Testneuigkeit' in lies(DATEI), 'mit Zeile in neuigkeiten.txt: besteht, Neuigkeit steht im Handbuch', aus)
        pruefe('Lernpaket betroffen: nein' in aus, 'meldet: kein Lernpaket betroffen', aus)
        commit('Skill mit Doku' + CLAUDE)

        print('Auf GitHub (--seit): Mitdokumentieren nur als Warnung, nur für Commits von Claude')
        basis = kopf()
        aendere_skill(2)
        commit('Skill ohne Doku' + CLAUDE)
        code, aus = pruefen('--seit', basis)
        pruefe(code == 0 and 'WARNUNG' in aus and 'nicht dokumentiert' in aus, 'Commit von Claude ohne Doku: Warnung, kein Fehler', aus)
        basis = kopf()
        aendere_skill(3)
        commit('von Hand')
        code, aus = pruefen('--seit', basis)
        pruefe(code == 0 and 'nicht dokumentiert' not in aus, 'Commit von Hand: keine Warnung', aus)
        basis = kopf()
        aendere_skill(4)
        commit('intern [intern]' + CLAUDE)
        code, aus = pruefen('--seit', basis)
        pruefe(code == 0 and 'nicht dokumentiert' not in aus, '"[intern]" in der Nachricht: keine Warnung', aus)
        code, aus = pruefen('--seit', 'gibtesnicht')
        pruefe(code == 1 and 'kennt Git hier nicht' in aus, 'unbekannter Commit: Fehler', aus)

        print('Werkzeugschutz: Werkzeug ändern nur Werkzeug-Verantwortliche')
        # Eine Teams-Datei statt GitHub (UNTERRICHT_TEAMS_TEST in pruefen.py), für den Lauf und mit UNTERRICHT_ICH für den Rechner
        teams = os.path.join(tmp, 'teams.txt')
        with open(teams, 'w', encoding='utf-8') as f:
            f.write('werkzeug-verantwortliche: chefin\nethik: ethikerin\npug: politiker, chefin, beides\n'
                    'grundstufe: metaller, beides\n')
        env['UNTERRICHT_TEAMS_TEST'] = teams
        zurueck = os.path.join(tmp, 'zurueck.txt')   # pruefen.py --zurueckhalten schreibt hier hinein

        def zurueckgehalten():
            with open(zurueck, encoding='utf-8') as f:
                return f.read().split()

        env['GITHUB_RUN_ATTEMPT'] = '2'   # GITHUB_TRIGGERING_ACTOR steht ab hier für "hat den Lauf wiederholt"
        git('config', '--unset', 'unterricht.werkzeug')

        print('Lauf von Hand (Run workflow): nur Werkzeug-Verantwortliche')
        env['GITHUB_TRIGGERING_ACTOR'] = 'Autorin'
        code, aus = pruefen('--von-hand')
        pruefe(code == 1 and 'nur Werkzeug-Verantwortliche' in aus and 'autorin' in aus, 'von Unberechtigten gestartet: Fehler', aus)
        env['GITHUB_TRIGGERING_ACTOR'] = 'chefin'
        code, aus = pruefen('--von-hand')
        pruefe(code == 0 and 'chefin' in aus, 'von Werkzeug-Verantwortlichen gestartet: besteht', aus)
        del env['GITHUB_TRIGGERING_ACTOR']
        code, aus = pruefen('--von-hand')
        pruefe(code == 1 and 'nur auf GitHub' in aus, 'ohne GitHub: Fehler', aus)

        aendere_skill(5)
        code, aus = pruefen('--intern')
        pruefe(code == 1 and 'ändern nur Werkzeug-Verantwortliche' in aus and 'arbeitsblatt/SKILL.md' in aus, 'Rechner nicht eingerichtet: geänderter Skill ist ein Fehler', aus)
        git('checkout', '--', '.agents/skills/baue-arbeitsblatt/SKILL.md')
        schreibe('.agents/gemeinsam/data/berufe.txt', 'Testberuf\n', True)
        code, aus = pruefen('--intern')
        pruefe(code == 0, 'fortgeschriebene Listen (berufe.txt) bleiben erlaubt', aus)
        berufe_alt = lies('.agents/gemeinsam/data/berufe.txt')
        erste_zeile = next(z for z in berufe_alt.splitlines() if z.strip() and not z.startswith('#'))
        schreibe('.agents/gemeinsam/data/berufe.txt', re.sub(r'(?m)^' + re.escape(erste_zeile) + r'\r?\n', '', berufe_alt, count=1))
        code, aus = pruefen('--intern')
        pruefe(code == 1 and 'Bestehende Zeilen geändert oder gelöscht' in aus,
               'Frei-Liste (berufe.txt): bestehende Zeile ohne Werkzeugrecht löschen ist ein Fehler', aus)
        git('checkout', '--', '.agents/gemeinsam/data/berufe.txt')

        # Lokal bereits committete, noch nicht gepushte Änderung (origin/main..HEAD) wird vor dem Push mitgeprüft
        vor_lokal = kopf()
        aendere_skill(55)
        commit('Lokal verboten [intern]', gepusht=False)
        code, aus = pruefen('--intern')
        pruefe(code == 1 and 'ändern nur Werkzeug-Verantwortliche' in aus and 'arbeitsblatt/SKILL.md' in aus,
               'bereits lokal committete Werkzeugänderung (origin/main..HEAD) wird vor dem Push gemeldet', aus)
        reset_basis(vor_lokal)
        schreibe('Notizen/Notiz-Test/Material.md', 'x')
        schreibe('Notizen/Notiz-Test.txt', 'x')
        code, aus = pruefen('--intern')
        pruefe(code == 1 and 'Notizschutz' in aus and 'liegen nur Notizbücher' in aus and 'Notiz-Test/Material.md' in aus
               and 'Notiz-Test.txt' in aus, 'andere Datei oder Ordner in Notizen/ ohne Werkzeugrecht: Fehler', aus)
        shutil.rmtree(os.path.join(repo, 'Notizen', 'Notiz-Test'))
        os.remove(os.path.join(repo, 'Notizen', 'Notiz-Test.txt'))
        git('checkout', '--', '.agents/gemeinsam/data/berufe.txt')
        schreibe('Neu-ganz-oben.txt', 'x')
        schreibe('Neuer-Ordner/x.txt', 'x')
        code, aus = pruefen('--intern')
        pruefe(code == 1 and 'ändern nur Werkzeug-Verantwortliche' in aus and 'Neu-ganz-oben.txt' in aus
               and 'Neuer-Ordner/x.txt' in aus,
               'Neue Datei und neuer Ordner ganz oben im Repo ohne Werkzeugrecht: Fehler', aus)
        os.remove(os.path.join(repo, 'Neu-ganz-oben.txt'))
        shutil.rmtree(os.path.join(repo, 'Neuer-Ordner'))
        schreibe(NEU, '31.12.2099 | Neuigkeit von Autor/innen.\n', True)
        schreibe(FRAGEN, 'Frage von Autor/innen? | einbinden\n', True)
        code, aus = pruefen('--erneuern', '--intern')
        pruefe(code == 0 and 'Neuigkeit von Autor/innen' in lies(DATEI) and 'Frage von Autor/innen?' in lies(DATEI),
               'Handbuch: Neuigkeiten, Fragen und die automatischen Teile dürfen sich bei allen ändern', aus)
        s = lies(DATEI)
        schreibe(DATEI, s.replace('</main>', '<p>Von Hand ergänzt.</p></main>'))
        code, aus = pruefen('--erneuern', '--intern')
        pruefe(code == 1 and 'ändern nur Werkzeug-Verantwortliche' in aus and DATEI in aus, 'Handbuch von Hand geändert: Fehler', aus)
        git('checkout', '--', DATEI, NEU, FRAGEN)
        basis = kopf()
        aendere_skill(6)
        commit('Skill von Unberechtigten [intern]')
        env['GITHUB_ACTOR'] = 'Autorin'
        code, aus = pruefen('--seit', basis)
        pruefe(code == 1 and 'nichts zugestellt' in aus and 'autorin' in aus, 'auf GitHub: Push von Unberechtigten ist ein Fehler', aus)
        code, aus = pruefen('--seit', basis, '--zurueckhalten', zurueck)
        pruefe(code == 1 and 'nichts zugestellt' in aus and zurueckgehalten() == [],
               'Werkzeug mit --zurueckhalten: hält weiter alles an', aus)
        env['GITHUB_TRIGGERING_ACTOR'] = 'Chefin'
        code, aus = pruefen('--seit', basis)
        pruefe(code == 0, 'Werkzeug-Verantwortliche wiederholen den Lauf: besteht', aus)
        del env['GITHUB_TRIGGERING_ACTOR']
        git('revert', '--no-edit', 'HEAD')
        code, aus = pruefen('--seit', basis)
        pruefe(code == 0, 'Änderung zurückgenommen: besteht', aus)
        env['GITHUB_ACTOR'] = 'chefin'
        aendere_skill(7)
        commit('Skill von Berechtigten [intern]')
        code, aus = pruefen('--seit', basis)
        pruefe(code == 0, 'Push von Werkzeug-Verantwortlichen: besteht', aus)

        print('Schutzregeln (schutz.txt): auf GitHub in der Fassung des letzten grünen Laufs')
        basis = kopf()
        schutz = '.agents/gemeinsam/data/schutz.txt'
        schreibe(schutz, re.sub(r'Werkzeug \| \.agents/\r?\n', '', lies(schutz)))
        aendere_skill(10)
        commit('Regel gestrichen und Skill geändert [intern]')
        env['GITHUB_ACTOR'] = 'Autorin'
        code, aus = pruefen('--seit', basis)
        pruefe(code == 1 and 'schutz.txt' in aus and 'arbeitsblatt/SKILL.md' in aus,
               'Werkzeug-Regel gestrichen: wirkt noch nicht, Skill und schutz.txt sind Fehler', aus)
        git('reset', '-q', '--hard', basis)
        env['GITHUB_ACTOR'] = 'chefin'

        print('Abteilungsschutz: Unterricht ändern nur das zuständige Team oder Werkzeug-Verantwortliche')
        xml = '<?xml version="1.0" encoding="UTF-8"?>\n<quiz></quiz>\n'
        basis = kopf()
        schreibe('Unterricht/ALLE10/Eth/BW7/Test-Schutz/Fragen-Schutz.xml', xml)
        commit('Ethik von Fremden [intern]')
        env['GITHUB_ACTOR'] = 'Metaller'
        code, aus = pruefen('--seit', basis)
        pruefe(code == 1 and 'Teams "ethik"' in aus and 'nichts zugestellt' in aus and 'metaller' in aus, 'fremder Fachbereich: Fehler, Team genannt', aus)
        env['GITHUB_TRIGGERING_ACTOR'] = 'Ethikerin'
        code, aus = pruefen('--seit', basis)
        pruefe(code == 0, 'Mitglied des Teams wiederholt den Lauf: besteht', aus)
        env['GITHUB_TRIGGERING_ACTOR'] = 'chefin'
        code, aus = pruefen('--seit', basis)
        pruefe(code == 0, 'Werkzeug-Verantwortliche wiederholen den Lauf: besteht', aus)
        env['GITHUB_RUN_ATTEMPT'] = '1'
        code, aus = pruefen('--seit', basis)
        pruefe(code == 1 and 'Teams "ethik"' in aus, 'erster Versuch: wer den Lauf auslöst, gibt nichts frei', aus)
        env['GITHUB_RUN_ATTEMPT'] = '2'
        del env['GITHUB_TRIGGERING_ACTOR']

        print('Jeder Push zählt für sich (UNTERRICHT_PUSHES)')
        ethik_push = kopf()
        schreibe('Unterricht/MGF10/LF1-FT/BW7/Frei/Test-Schutz.txt', 'x')
        commit('Später etwas anderes [intern]')
        env['UNTERRICHT_PUSHES'] = '%s:metaller' % ethik_push
        env['GITHUB_ACTOR'] = 'chefin'
        code, aus = pruefen('--seit', basis)
        pruefe(code == 1 and 'metaller (Unterricht/ALLE10/Eth' in aus and 'chefin' not in aus,
               'späterer Push von Werkzeug-Verantwortlichen gibt die fremde Änderung nicht frei', aus)
        env['GITHUB_TRIGGERING_ACTOR'] = 'chefin'
        code, aus = pruefen('--seit', basis)
        pruefe(code == 0, 'Werkzeug-Verantwortliche wiederholen den Lauf: besteht', aus)
        del env['GITHUB_TRIGGERING_ACTOR']
        env['UNTERRICHT_PUSHES'] = '%s:ethikerin' % ethik_push
        env['GITHUB_ACTOR'] = 'metaller'
        code, aus = pruefen('--seit', basis)
        pruefe(code == 0, 'Ethik gepusht von ethikerin, danach anderes von metaller: besteht', aus)
        aendere_skill(9)
        commit('Skill von Werkzeug-Verantwortlichen [intern]')
        env['UNTERRICHT_PUSHES'] = '%s:metaller %s:chefin' % (ethik_push, kopf())
        schreibe('Unterricht/ALLE10/PuG/BW7/Frei/Test-Schutz.txt', 'y')
        commit('Noch etwas anderes [intern]')
        env['GITHUB_ACTOR'] = 'politiker'
        code, aus = pruefen('--seit', basis)
        pruefe(code == 1 and 'Teams "ethik"' in aus and 'Werkzeug geändert' not in aus and 'Test-Schutz.txt' not in aus,
               'drei Pushes: nur der fremde Ethik-Push ist ein Fehler, der Skill von Werkzeug-Verantwortlichen nicht', aus)
        code, aus = pruefen('--seit', basis, '--zurueckhalten', zurueck)
        pruefe(code == 0 and zurueckgehalten() == ['Unterricht/ALLE10/Eth/BW7/Test-Schutz/'] and 'alles andere wird zugestellt' in aus
               and 'zurückgehalten: Unterricht/ALLE10/Eth/BW7/Test-Schutz/' in aus,
               'mit --zurueckhalten: nur der Ethik-Test-Ordner wird angehalten, der Rest darf zugestellt werden', aus)
        env['GITHUB_TRIGGERING_ACTOR'] = 'ethikerin'
        code, aus = pruefen('--seit', basis, '--zurueckhalten', zurueck)
        pruefe(code == 0 and zurueckgehalten() == [], 'Mitglied des Teams wiederholt den Lauf: nichts mehr zurückgehalten', aus)
        del env['GITHUB_TRIGGERING_ACTOR']
        del env['UNTERRICHT_PUSHES']
        env['GITHUB_ACTOR'] = 'metaller'
        git('reset', '-q', '--hard', basis)
        schreibe('Unterricht/Offen/Entwurf/Fragen-Schutz.xml', xml)
        commit('Unterricht ohne Zuordnung [intern]')
        code, aus = pruefen('--seit', basis)
        pruefe(code == 1 and 'Unterricht ohne Zuordnung' in aus and 'metaller' in aus,
               'Unterricht ohne Zuordnung (z. B. Unterricht/Offen/): nur Werkzeug-Verantwortliche, sonst Fehler', aus)
        git('reset', '-q', '--hard', basis)
        schreibe('Unterricht/MGF10/LF1-FT/BW1/Test-Schutz/Fragen-Schutz.xml', xml)
        commit('Lernfeld der eigenen Abteilung [intern]')
        code, aus = pruefen('--seit', basis)
        pruefe(code == 0, 'Lernfeld in der Klasse der eigenen Abteilung: besteht', aus)
        schreibe('Unterricht/MGF10/PuG/BW1/Test-Schutz/Fragen-Schutz.xml', xml)
        commit('PuG in der eigenen Klasse [intern]')
        code, aus = pruefen('--seit', basis)
        pruefe(code == 1 and 'Teams "pug"' in aus and 'Teams "grundstufe"' not in aus, 'Fach mit Fachbereich in der eigenen Klasse: Fachbereich gewinnt, Fehler', aus)
        git('reset', '-q', '--hard', basis)
        git('update-ref', 'refs/remotes/origin/main', basis)
        # Vorschau.html: Bot-Commit nach Fragen-XML bleibt frei, menschliche Änderung in fremdem Fach ist gesperrt
        schreibe('Unterricht/ALLE10/Eth/BW7/Test-Schutz/Fragen-Schutz.xml', xml)
        commit('Fragen von Ethik [intern]')
        eth_xml_basis = kopf()
        pruefen('--erneuern', '--intern')
        git('config', 'user.name', 'github-actions[bot]')
        git('config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com')
        commit('Automatisch: Handbuch und Vorschau erneuert [intern]')
        git('config', 'user.name', 'Test')
        git('config', 'user.email', 'test@example.org')
        schreibe('Notizen/grundstufe-NOTIZEN.md', '# Notizbuch grundstufe\n\n## Eingang (unsortiert)\n- [ ] Ohne Form.\n')
        commit('Notiz nach Bot-Vorschau [intern]')
        code, aus = pruefen('--seit', eth_xml_basis)
        pruefe(code == 0, 'Vorschau vom Bot (github-actions[bot]) und neues Notizbuch des eigenen Teams: besteht', aus)
        schreibe('Unterricht/ALLE10/Eth/BW7/Test-Schutz/Vorschau.html', '<html><body>Manipuliert</body></html>')
        commit('Vorschau von Fremden geändert [intern]')
        code, aus = pruefen('--seit', eth_xml_basis)
        pruefe(code == 1 and 'Teams "ethik"' in aus and 'weicht von' in aus,
               'menschliche Änderung an fremder Vorschau.html: Abteilungsschutz- und Inhaltsfehler', aus)
        reset_basis(basis)
        schreibe('Unterricht/ALLE10/Eth/BW7/Test-Schutz/Fragen-Schutz.xml', xml)
        commit('Ethik vom Team [intern]')
        env['GITHUB_ACTOR'] = 'ethikerin'
        del env['UNTERRICHT_TEAMS_TEST']
        code, aus = pruefen('--seit', basis)
        pruefe(code == 1 and 'nicht lesen' in aus and 'TEAM_APP_KEY' in aus, 'GitHub kann die Teams nicht lesen: Fehler, es wird nichts zugestellt', aus)
        git('reset', '-q', '--hard', basis)

        print('Abteilungsschutz am Rechner: GitHub fragen, sonst die Git-Geschichte')
        env['UNTERRICHT_TEAMS_TEST'] = teams
        ethik = 'Unterricht/ALLE10/Eth/BW7/Test-Schutz/Fragen-Schutz.xml'
        schreibe(ethik, xml)
        env['UNTERRICHT_ICH'] = 'ethikerin'
        code, aus = pruefen('--intern')
        pruefe(code == 0 and 'laut GitHub' not in aus, 'im zuständigen Team: besteht', aus)
        env['UNTERRICHT_ICH'] = 'beides'
        code, aus = pruefen('--intern')
        pruefe(code == 1 and 'Teams "ethik"' in aus and 'laut GitHub' in aus, 'fremdes Team: Fehler, Team genannt', aus)
        env['UNTERRICHT_ICH'] = 'chefin'
        code, aus = pruefen('--intern')
        pruefe(code == 0 and 'laut GitHub' not in aus, 'Werkzeug-Verantwortliche laut GitHub: besteht', aus)
        env['UNTERRICHT_ICH'] = '-'
        code, aus = pruefen('--intern')
        pruefe(code == 0 and 'nicht erreichbar' in aus and 'Teams "ethik"' in aus,
               'GitHub nicht erreichbar, noch nichts im Bereich: nur Warnung', aus)
        env['UNTERRICHT_ICH'] = 'niemand'   # Zugang ohne read:org (Cloud-Sitzung): GitHub liefert keine Teams
        code, aus = pruefen('--intern')
        pruefe(code == 0 and 'nicht erreichbar' in aus and 'Teams "ethik"' in aus and 'laut GitHub' not in aus,
               'GitHub liefert keine Teams (Zugang ohne read:org): wie nicht erreichbar, nur Warnung', aus)
        code, aus = pruefen('--rechte')
        pruefe(code == 0 and 'Teams: unbekannt' in aus and 'Teams: keine' not in aus,
               'GitHub liefert keine Teams: --rechte meldet Teams unbekannt', aus)
        # Mit read:org, aber Person ist in KEINEM Team der Organisation -> harter Fehler vor dem Commit!
        env['SCHUTZ_SCOPES_TEST'] = 'repo, read:org'
        code, aus = pruefen('--intern')
        pruefe(code == 1 and 'in keinem Team der Organisation' in aus and 'Teams "ethik"' in aus,
               'Mit read:org in keinem Team: harter Fehler vor dem Commit statt stiller Warnung', aus)
        code, aus = pruefen('--rechte')
        pruefe(code == 0 and 'Teams: keine' in aus, 'Mit read:org in keinem Team: --rechte meldet Teams: keine', aus)
        del env['SCHUTZ_SCOPES_TEST']

        # Governance für schutz.txt: ohne Repo-Admin Fehler, mit Repo-Admin Erinnerung an schutz-github.py --anwenden
        env['UNTERRICHT_ICH'] = 'chefin'
        schreibe('.agents/gemeinsam/data/schutz.txt', lies('.agents/gemeinsam/data/schutz.txt') + '# Kommentar\n')
        env['SCHUTZ_ADMIN_TEST'] = 'nein'
        code, aus = pruefen('--intern')
        pruefe(code == 1 and 'kein Admin-Recht am Repo' in aus,
               'schutz.txt ohne Repo-Admin geändert: Fehler vor dem Commit', aus)
        env['SCHUTZ_ADMIN_TEST'] = 'ja'
        code, aus = pruefen('--intern')
        pruefe(code == 0 and 'schutz-github.py --anwenden' in aus,
               'schutz.txt mit Repo-Admin geändert: besteht mit Erinnerung an --anwenden', aus)
        del env['SCHUTZ_ADMIN_TEST']
        git('checkout', '--', '.agents/gemeinsam/data/schutz.txt')

        # Notfall-Rettung (pruefen.py --retten) und Diagnose (pruefen.py --einrichtung)
        vor_rettung = kopf()
        origin_alt = git('remote', 'get-url', 'origin')[1].strip()
        origin_rettung = os.path.join(tmp, 'origin-rettung.git')
        subprocess.run(['git', 'clone', '-q', '--bare', repo, origin_rettung], env=env, check=True)
        git('remote', 'set-url', 'origin', origin_rettung)
        git('fetch', '-q', 'origin', 'main')
        os.remove(os.path.join(repo, ethik))
        env['UNTERRICHT_ICH'] = 'ethikerin'
        schreibe(ethik, xml)   # erlaubt (eigenes Team ethik)
        aendere_skill(77)      # gesperrt (Werkzeug)
        commit('Gemischter Fehl-Commit [intern]', gepusht=False)   # origin/main bleibt auf vor_rettung
        code, aus = pruefen('--retten')
        git('remote', 'set-url', 'origin', origin_alt)
        shutil.rmtree(origin_rettung, ignore_errors=True)
        pruefe(code == 0 and 'Rettung abgeschlossen' in aus and os.path.isfile(os.path.join(repo, ethik))
               and 'Test 77' not in lies('.agents/skills/baue-arbeitsblatt/SKILL.md') and kopf() == vor_rettung,
               '--retten: setzt main auf origin/main zurück, behält eigene Datei und parkt gesperrtes Werkzeug in NurLokal/rettung-*', aus)
        for r_ordner in os.listdir(os.path.join(repo, 'NurLokal')):
            if r_ordner.startswith('rettung-'):
                shutil.rmtree(os.path.join(repo, 'NurLokal', r_ordner), ignore_errors=True)
        os.remove(os.path.join(repo, ethik))
        code, aus = pruefen('--einrichtung')
        pruefe(code == 0 and '[OK]' in aus and 'GitHub & Teams' in aus, '--einrichtung: meldet eingerichteten Stand als OK', aus)
        schreibe(ethik, xml)
        env['UNTERRICHT_ICH'] = '-'
        commit('Ethik früher [intern]')
        schreibe(ethik, xml.replace('<quiz>', '<quiz><!-- später -->'))
        code, aus = pruefen('--intern')
        pruefe(code == 0 and 'nicht erreichbar' not in aus, 'GitHub nicht erreichbar, früher schon im Bereich: keine Warnung', aus)
        git('reset', '-q', '--hard', basis)
        schreibe(ethik, xml)
        git('config', 'unterricht.werkzeug', 'ja')
        code, aus = pruefen('--intern')
        pruefe(code == 0 and 'laut GitHub' not in aus and 'nicht erreichbar' not in aus,
               'GitHub nicht erreichbar, unterricht.werkzeug ja: keine Prüfung', aus)
        env['UNTERRICHT_ICH'] = 'metaller'
        code, aus = pruefen('--intern')
        pruefe(code == 1 and 'Teams "ethik"' in aus and 'unterricht.werkzeug "ja"' in aus,
               'unterricht.werkzeug ja, laut GitHub aber nicht Werkzeug-Verantwortliche: GitHub geht vor, Fehler', aus)
        git('config', '--unset', 'unterricht.werkzeug')
        env['UNTERRICHT_ICH'] = '-'
        os.remove(os.path.join(repo, ethik))

        print('Werkzeug-Verantwortliche am Rechner: GitHub geht vor, sonst unterricht.werkzeug')
        aendere_skill(8)
        env['UNTERRICHT_ICH'] = 'chefin'
        code, aus = pruefen('--intern')
        pruefe(code == 0, 'laut GitHub Werkzeug-Verantwortliche, ohne unterricht.werkzeug: Skill ändern besteht', aus)
        env['UNTERRICHT_ICH'] = 'ethikerin'
        git('config', 'unterricht.werkzeug', 'ja')
        code, aus = pruefen('--intern')
        pruefe(code == 1 and 'ändern nur Werkzeug-Verantwortliche' in aus and 'unterricht.werkzeug "ja"' in aus,
               'unterricht.werkzeug ja, laut GitHub nicht im Team: Skill ändern ist ein Fehler', aus)
        git('config', '--unset', 'unterricht.werkzeug')
        env['UNTERRICHT_ICH'] = '-'
        git('checkout', '--', '.agents/skills/baue-arbeitsblatt/SKILL.md')

        print('Auskunft --rechte: dieselbe Entscheidung wie die Prüfung')
        env['UNTERRICHT_ICH'] = 'chefin'
        code, aus = pruefen('--rechte')
        pruefe(code == 0 and 'Werkzeug-Verantwortliche: ja (laut GitHub)' in aus and 'pug' in aus and 'Name: Test' in aus
               and 'Login: @chefin' in aus and '"Ersteller: Test, @chefin"' in aus,
               'laut GitHub im Team: ja, Teams und Name', aus)
        env['UNTERRICHT_ICH'] = 'ethikerin'
        git('config', 'unterricht.werkzeug', 'ja')
        code, aus = pruefen('--rechte')
        pruefe(code == 0 and 'Werkzeug-Verantwortliche: nein (laut GitHub)' in aus and 'WARNUNG' in aus,
               'unterricht.werkzeug ja, laut GitHub nicht im Team: nein, mit Warnung', aus)
        env['UNTERRICHT_ICH'] = '-'
        code, aus = pruefen('--rechte')
        pruefe(code == 0 and 'Werkzeug-Verantwortliche: ja (GitHub nicht erreichbar' in aus and 'Teams: unbekannt' in aus,
               'GitHub nicht erreichbar: unterricht.werkzeug entscheidet', aus)
        git('config', '--unset', 'unterricht.werkzeug')
        code, aus = pruefen('--rechte')
        pruefe(code == 0 and 'Werkzeug-Verantwortliche: nein' in aus, 'ohne GitHub und ohne unterricht.werkzeug: nein', aus)

        print('Notizschutz: Im gemeinsamen Notizbuch prüft die Prüfung, was sich geändert hat')
        env['UNTERRICHT_TEAMS_TEST'] = teams
        notizen = 'Notizen/Alle-NOTIZEN.md'
        fremd = '- [ ] **Fremd (2026-11-01, Ersteller: Autor B):** Text.\n  - Unterpunkt.\n'
        eigen = '- [ ] **Eigen (2026-11-14, Ersteller: Autorin A, @autorin):** Text.\n'
        erledigt = '## Erledigt\n- [x] 2026-11-01 Alt.\n'

        def zettel(eingang, thema='- [ ] **Fremd im Thema (2026-11-01, Ersteller: Autor B):** Text.\n', fertig=''):
            schreibe(notizen, '# Notizzettel\n\nKopf.\n\n## Eingang (unsortiert)\n%s\nText im Eingang.\n\n## Thema\n\n%s\n%s%s'
                     % (eingang, thema, erledigt, fertig))

        zettel(fremd)
        commit('Testzettel [intern]')
        git('config', 'user.name', 'Autorin A')
        basis = kopf()

        def lauf(text, als='Autorin', extra=()):
            commit(text + ' [intern]')
            env['GITHUB_ACTOR'] = als
            return pruefen('--seit', basis, *extra)

        zettel(fremd + eigen)
        code, aus = lauf('Eintrag im Eingang')
        pruefe(code == 0, 'neuer Eintrag im Eingang mit eigenem Namen: besteht', aus)
        basis = kopf()   # später: eigener Eintrag liegt schon auf main
        zettel(fremd, fertig='- [x] 2026-11-15 **Eigen (2026-11-14, Ersteller: Autorin A, @autorin):** Text.\n')
        code, aus = lauf('Eigenen abhaken')
        pruefe(code == 0, 'eigenen Eintrag abhaken und nach "Erledigt": besteht', aus)
        git('reset', '-q', '--hard', basis)
        zettel(fremd)
        code, aus = lauf('Eigenen löschen')
        pruefe(code == 1 and 'Eigener Eintrag gelöscht' in aus, 'eigenen Eintrag löschen: Fehler (abhaken statt löschen)', aus)
        git('reset', '-q', '--hard', basis)
        zettel(fremd + eigen.replace('Autorin A, @autorin', 'Autor B, @autorb') + eigen)
        code, aus = lauf('Fremder Ersteller')
        pruefe(code == 1 and 'fremdem Ersteller' in aus, 'neuer Eintrag mit fremdem Namen und Login: Fehler', aus)
        git('reset', '-q', '--hard', basis)
        zettel(fremd + eigen + '- [ ] **Fremder Login (2026-11-14, Ersteller: Autorin A, @chefin):** Text.\n')
        code, aus = lauf('Fremder Login')
        pruefe(code == 1 and 'fremdem Ersteller' in aus, 'eigener Name, aber fremder Login: Fehler (der Login zählt)', aus)
        git('reset', '-q', '--hard', basis)
        zettel(fremd + eigen + '- [ ] **Ohne Login (2026-11-14, Ersteller: Autorin A):** Text.\n')
        code, aus = lauf('Ohne Login')
        pruefe(code == 1 and 'ohne GitHub-Login' in aus, 'neuer Eintrag nur mit Namen: auf GitHub ein Fehler', aus)
        git('reset', '-q', '--hard', basis)
        git('config', 'user.name', 'Autor B')
        zettel(fremd.replace('Text.', 'Text ergänzt.') + eigen)
        code, aus = lauf('Alter eigener Eintrag', als='autorb')
        pruefe(code == 0, 'älterer Eintrag nur mit Namen: der Ersteller darf ihn weiter ändern (Übergang)', aus)
        git('reset', '-q', '--hard', basis)
        zettel(fremd.replace('Autor B)', 'Autor B, @autorb)') + eigen)
        code, aus = lauf('Login nachgetragen', als='autorb')
        pruefe(code == 0, 'eigenen älteren Eintrag um den Login ergänzen: besteht', aus)
        git('config', 'user.name', 'Autorin A')
        git('reset', '-q', '--hard', basis)
        zettel(fremd + eigen + '- [ ] **Ohne Angaben:** Text.\n')
        code, aus = lauf('Ohne Ersteller')
        pruefe(code == 1 and 'ohne Datum oder Ersteller' in aus, 'neuer Eintrag ohne Ersteller: Fehler', aus)
        git('reset', '-q', '--hard', basis)
        zettel(eigen)
        code, aus = lauf('Fremden löschen')
        pruefe(code == 1 and 'Fremde Einträge' in aus and 'nichts zugestellt' in aus and 'autorin' in aus,
               'fremden Eintrag löschen: Fehler, es wird nichts zugestellt', aus)
        code, aus = pruefen('--seit', basis, '--zurueckhalten', zurueck)
        pruefe(code == 0 and zurueckgehalten() == ['Notizen/Alle-NOTIZEN.md'] and 'Fremde Einträge' in aus,
               'mit --zurueckhalten: Notizschutz hält nur Notizen/ an (Lauf wird trotzdem rot)', aus)
        git('reset', '-q', '--hard', basis)
        zettel(fremd.replace('- [ ]', '- [x]') + eigen)
        code, aus = lauf('Fremden abhaken')
        pruefe(code == 1 and 'Fremde Einträge' in aus, 'fremden Eintrag abhaken: Fehler', aus)
        git('reset', '-q', '--hard', basis)
        zettel(fremd + eigen, thema='- [ ] **Neu im Thema (2026-11-14, Ersteller: Autorin A):** Text.\n'
               '- [ ] **Fremd im Thema (2026-11-01, Ersteller: Autor B):** Text.\n')
        code, aus = lauf('Neu im Thema')
        pruefe(code == 1 and 'Neue Einträge kommen unter' in aus, 'neuer Eintrag in einem Themenabschnitt: Fehler', aus)
        git('reset', '-q', '--hard', basis)
        schreibe(notizen, lies(notizen).replace('Kopf.', 'Kopf geändert.'))
        code, aus = lauf('Kopf geändert')
        pruefe(code == 1 and 'außerhalb der Einträge' in aus, 'Text außerhalb der Einträge ändern: Fehler', aus)
        git('reset', '-q', '--hard', basis)
        schreibe('Notizen/Test-Thema/Uebergabe.md', '# Übergabe\n\nErsteller: Autorin A, @autorin\n')
        code, aus = lauf('Themenordner')
        pruefe(code == 1 and 'liegen nur Notizbücher' in aus and 'Notizen/Test-Thema/Uebergabe.md' in aus,
               'Themenordner in Notizen/: Fehler (gibt es nicht mehr)', aus)
        git('reset', '-q', '--hard', basis)
        git('update-ref', 'refs/remotes/origin/main', basis)
        # Notizschutz je Push: Sortierung durch Werkzeug-Verantwortliche blockiert nachfolgende Lehrkraft nicht
        zettel('', thema='- [ ] **Fremd (2026-11-01, Ersteller: Autor B):** Text.\n  - Unterpunkt.\n'
               '- [ ] **Fremd im Thema (2026-11-01, Ersteller: Autor B):** Text.\n')
        commit('Sortiert von Chefin [intern]')
        sortiert_push = kopf()
        schreibe(notizen, lies(notizen).replace('## Eingang (unsortiert)\n', '## Eingang (unsortiert)\n' + eigen))
        commit('Neuer Eintrag nach Sortierung [intern]')
        env['UNTERRICHT_PUSHES'] = '%s:chefin' % sortiert_push
        env['GITHUB_ACTOR'] = 'autorin'
        code, aus = pruefen('--seit', basis)
        pruefe(code == 0, 'Notizschutz je Push: Sortierung durch Chefin blockiert nachfolgenden Eintrag von Autorin nicht', aus)
        # Zwei Nicht-Admins im selben Fenster dürfen ihre Einträge gegenseitig nicht löschen
        reset_basis(basis)
        zettel(fremd + eigen)
        commit('Eintrag von Autorin [intern]')
        autorin_push = kopf()
        zettel(fremd)   # Politiker löscht den Eintrag von Autorin
        commit('Politiker löscht Autorin [intern]')
        env['UNTERRICHT_PUSHES'] = '%s:autorin' % autorin_push
        env['GITHUB_ACTOR'] = 'politiker'
        code, aus = pruefen('--seit', basis)
        pruefe(code == 1 and 'Fremde Einträge' in aus and 'politiker' in aus,
               'Notizschutz je Push: zweiter Nicht-Admin kann Eintrag des ersten nicht löschen', aus)
        del env['UNTERRICHT_PUSHES']
        reset_basis(basis)

        print('Notizbücher der Teams: schreiben nur das Team und Werkzeug-Verantwortliche')
        buch = '# Notizbuch pug\n\n## Eingang (unsortiert)\n- [ ] **Neu (2026-11-16, Ersteller: Politiker P, @politiker):** Text.\n\n## Erledigt\n'
        schreibe('Notizen/pug-NOTIZEN.md', buch)
        code, aus = lauf('Notizbuch vom Team', als='politiker')
        pruefe(code == 0, 'Notizbuch des eigenen Teams anlegen: besteht', aus)
        basis = kopf()
        schreibe('Notizen/pug-NOTIZEN.md', '# Notizbuch pug\n\nUmsortiert.\n\n## Thema\n- [x] Alles anders.\n')
        code, aus = lauf('Notizbuch vom Team frei geändert', als='beides')
        pruefe(code == 0, 'im Notizbuch des eigenen Teams ist alles erlaubt (auch fremde Einträge, Sortieren)', aus)
        git('reset', '-q', '--hard', basis)
        schreibe('Notizen/pug-NOTIZEN.md', buch + '- [ ] Fremd.\n')
        code, aus = lauf('Fremdes Notizbuch', als='Metaller')
        pruefe(code == 1 and 'Notizbuch des Teams "pug"' in aus and 'metaller' in aus and 'nichts zugestellt' in aus,
               'Notizbuch eines fremden Teams ändern: Fehler, Team genannt', aus)
        code, aus = pruefen('--seit', basis, '--zurueckhalten', zurueck)
        pruefe(code == 0 and zurueckgehalten() == ['Notizen/pug-NOTIZEN.md'], 'mit --zurueckhalten: nur das Notizbuch wird angehalten', aus)
        env['GITHUB_TRIGGERING_ACTOR'] = 'politiker'
        code, aus = pruefen('--seit', basis)
        pruefe(code == 0, 'Mitglied des Teams wiederholt den Lauf: besteht', aus)
        del env['GITHUB_TRIGGERING_ACTOR']
        git('reset', '-q', '--hard', basis)

        print('Abteilungs-Baukasten Anpassungen/<team>/ (Vorlagen, Regeln, Skills): ändert nur das Team')
        schreibe('Anpassungen/pug/regeln/Probe.md', '# Probe\nNur ein kurzer Hinweis für Lernende.\n')
        code, aus = lauf('Regel vom Team', als='politiker')
        pruefe(code == 0, 'Regeldatei im Anpassungsordner des eigenen Teams: besteht', aus)
        git('reset', '-q', '--hard', basis)
        schreibe('Anpassungen/pug/regeln/Probe.md', '# Probe\nText.\n')
        code, aus = lauf('Fremde Regel', als='Metaller')
        pruefe(code == 1 and 'Regeln des Teams "pug"' in aus and 'metaller' in aus, 'Team-Regel eines fremden Teams ändern: Fehler', aus)
        git('reset', '-q', '--hard', basis)
        schreibe('Anpassungen/Neu.md', 'x')
        code, aus = lauf('Datei direkt in Anpassungen', als='politiker')
        pruefe(code == 1 and 'Werkzeug geändert' in aus and 'Anpassungen/Neu.md' in aus, 'Datei direkt in Anpassungen/: Werkzeug, Fehler', aus)
        git('reset', '-q', '--hard', basis)
        schreibe('Anpassungen/pug/lose.txt', 'x')
        code, aus = lauf('Lose Datei im Team-Ordner', als='politiker')
        pruefe(code == 1 and 'Dateien direkt in Anpassungen/<Team>/' in aus, 'Datei direkt in Anpassungen/<Team>/: Fehler', aus)
        git('reset', '-q', '--hard', basis)
        frei = ('<!doctype html>\n<html lang="de">\n<head>\n<meta charset="utf-8">\n<meta name="vorlage-art" content="frei">\n'
                '<meta name="vorlage" content="pug/Frei.html">\n<meta name="loesung-hash" content="">\n<title>Frei</title>\n'
                '</head>\n<body>\n<p>Text</p>\n</body>\n</html>\n')
        schreibe('Anpassungen/pug/vorlagen/Frei.html', frei)
        code, aus = lauf('Freie Vorlage', als='politiker')
        pruefe(code == 0, 'freie Vorlage vom eigenen Team, ohne Freigabe: besteht', aus)
        git('reset', '-q', '--hard', basis)
        schreibe('Anpassungen/pug/vorlagen/Frei.html', frei.replace('pug/Frei.html', 'pug/Andere.html'))
        code, aus = lauf('Freie Vorlage mit falschem Namen', als='politiker')
        pruefe(code == 1 and 'nennt eine andere Datei' in aus, 'freie Vorlage, die sich anders nennt: Fehler', aus)
        git('reset', '-q', '--hard', basis)
        kern = lies('.agents/gemeinsam/templates/Standardvorlage.html')
        schreibe('Anpassungen/pug/vorlagen/Layout.html', kern)
        code, aus = lauf('Layout-Vorlage', als='politiker')
        pruefe(code == 0, 'Layout-Vorlage mit den Blöcken aus Standardvorlage.html: besteht', aus)
        git('reset', '-q', '--hard', basis)
        # den größten Script-Block des Kerns verändern (ohne feste Code-Zeile, die beim nächsten Umbau verschwinden kann)
        bloecke = list(re.finditer(r'<script>((?:(?!<script>).)*?)</script>', kern, re.S))
        block = max(bloecke, key=lambda m: len(m.group(1))) if bloecke else None
        geaendert = kern[:block.start(1)] + '/* verändert */' + kern[block.start(1):] if block else kern
        pruefe(geaendert != kern, 'Testaufbau: der Script-Block des Kerns steht in der Vorlage', 'kein <script>-Block in Standardvorlage.html')
        schreibe('Anpassungen/pug/vorlagen/Layout.html', geaendert)
        code, aus = lauf('Layout-Vorlage mit geändertem Kern', als='politiker')
        pruefe(code == 1 and 'nicht aktuell' in aus, 'Layout-Vorlage mit verändertem Kern: Fehler', aus)
        git('reset', '-q', '--hard', basis)
        schreibe('Anpassungen/pug/vorlagen/Layout.html', kern.replace('</body>', '<script>var x = 1;</script>\n</body>'))
        code, aus = lauf('Layout-Vorlage mit Script außerhalb', als='politiker')
        pruefe(code == 1 and 'außerhalb der markierten Blöcke' in aus, 'eigenes Script ohne Markierung: Fehler', aus)
        git('reset', '-q', '--hard', basis)
        schreibe('Anpassungen/pug/vorlagen/kern/Layout.stil.css', 'body { color: red; }\n')
        code, aus = lauf('Manuelle Kern-Datei ohne Vorlage', als='politiker')
        pruefe(code == 1 and 'Kern-Datei' in aus, 'direkte Änderung in vorlagen/kern/ ohne .agents/-Änderung: Fehler', aus)
        git('reset', '-q', '--hard', basis)

        skill_ok = ('---\nname: baue-e-learning\nerweitert: baue-e-learning\n'
                    'description: PuG-Zusatzregeln für E-Learnings mit Handlungssituation und Streitfrage.\n---\n\n# PuG-Erweiterung\n')
        schreibe('Anpassungen/pug/skills/baue-e-learning/SKILL.md', skill_ok)
        skill_var = ('---\nname: streitgespraech\nerweitert: baue-e-learning\n'
                     'description: PuG-Spezialvariante für Streitgespräche mit Rollentausch.\n---\n\n# Streitgespräch\n')
        schreibe('Anpassungen/pug/skills/streitgespraech/SKILL.md', skill_var)
        code, aus = lauf('Team-Skills vom Team', als='politiker', extra=('--erneuern',))
        hb_neu = lies(DATEI)
        pruefe(code == 0 and 'Skills und Erweiterungen der Abteilungen' in hb_neu
               and 'pug · /baue-e-learning' in hb_neu and 'pug · streitgespraech (erweitert /baue-e-learning)' in hb_neu,
               'gültige Team-Skill-Erweiterung + Spezialvariante bestehen und erscheinen im Handbuch', aus)
        git('reset', '-q', '--hard', basis)
        schreibe('Anpassungen/pug/skills/baue-e-learning/SKILL.md', skill_ok.replace('erweitert: baue-e-learning\n', ''))
        code, aus = lauf('Skill ohne erweitert', als='politiker')
        pruefe(code == 1 and 'Pflichtfeld "erweitert:' in aus, 'Team-Skill ohne erweitert:: Fehler', aus)
        git('reset', '-q', '--hard', basis)
        schreibe('Anpassungen/pug/skills/baue-e-learning/SKILL.md', skill_ok.replace('erweitert: baue-e-learning', 'erweitert: baue-elearning'))
        code, aus = lauf('Skill mit Tippfehler', als='politiker')
        pruefe(code == 1 and 'Meintest du "baue-e-learning"?' in aus, 'Team-Skill mit Tippfehler in erweitert:: Fehler mit Tipp', aus)
        git('reset', '-q', '--hard', basis)
        schreibe('Anpassungen/pug/skills/notizen/SKILL.md', skill_ok.replace('baue-e-learning', 'notizen'))
        code, aus = lauf('System-Skill erweitern', als='politiker')
        pruefe(code == 1 and 'System-Skill' in aus, 'System-Skill notizen lässt sich nicht erweitern: Fehler', aus)
        git('reset', '-q', '--hard', basis)
        schreibe('Anpassungen/pug/skills/baue-e-learning/SKILL.md', skill_ok)
        schreibe('Anpassungen/pug/skills/baue-e-learning/scripts/x.py', 'print(1)\n')
        code, aus = lauf('Verbotenes Skript in Anpassungen', als='politiker')
        pruefe(code == 1 and 'ausführbare Skripte gehören ins Werkzeug' in aus, 'Python-Skript in Anpassungen/<Team>/skills/: Fehler', aus)
        git('reset', '-q', '--hard', basis)
        schreibe('Anpassungen/pug/regeln/lang.md', '\n'.join('Zeile %d' % i for i in range(130)) + '\n')
        code, aus = lauf('Regel 130 Zeilen', als='politiker')
        pruefe(code == 0 and 'WARNUNG' in aus and '130 Zeilen' in aus, 'Team-Regel mit 130 Zeilen: Warnung, besteht', aus)
        git('reset', '-q', '--hard', basis)
        schreibe('Anpassungen/pug/regeln/lang.md', '\n'.join('Zeile %d' % i for i in range(205)) + '\n')
        code, aus = lauf('Regel 205 Zeilen', als='politiker')
        pruefe(code == 1 and '205 Zeilen' in aus, 'Team-Regel mit 205 Zeilen: Fehler', aus)
        git('reset', '-q', '--hard', basis)
        z_datei = os.path.join(tmp, 'zurueck-custom.txt')
        schreibe('Anpassungen/pug/skills/kaputt/SKILL.md', '---\nname: kaputt\nerweitert: baue-e-learning\ndescription: TODO [Thema] kaputt\n---\n')
        code, aus = lauf('Fehlerhafter Team-Skill isoliert', als='politiker', extra=('--erneuern', '--zurueckhalten', z_datei))
        z_inhalt = open(z_datei, encoding='utf-8').read() if os.path.isfile(z_datei) else ''
        pruefe(code == 0 and 'Anpassungen/pug/skills/kaputt/' in z_inhalt and 'pug · kaputt' not in lies(DATEI),
               'GitHub --zurueckhalten: fehlerhafter Team-Skill wird isoliert und bricht Handbuch nicht', aus + ' | ' + z_inhalt)
        git('reset', '-q', '--hard', basis)
        schreibe('Anpassungen/Ethik/regeln/gross.md', '# Probe\nDie Schüler lesen.\n')
        code, aus = lauf('Falsche Großschreibung + Sprachfehler in Anpassungen', als='ethikerin')
        pruefe(code == 1 and 'Anpassungen/ethik/' in aus and 'Schülerinnen und Schüler' in aus,
               'abweichende Groß-/Kleinschreibung in Anpassungen/ wird abgewiesen und umgeht textregeln() nicht', aus)
        git('reset', '-q', '--hard', basis)
        shutil.rmtree(os.path.join(repo, 'Anpassungen', 'Ethik'), ignore_errors=True)
        schreibe('Anpassungen/pug/skills/baue-e-learning/SKILL.md', skill_ok)
        schreibe('Anpassungen/pug/skills/baue-e-learning/zusatz.md', '# Zusatz\n')
        commit('Skill mit Zusatz [intern]')
        zwischen = kopf()
        os.remove(os.path.join(repo, 'Anpassungen', 'pug', 'skills', 'baue-e-learning', 'SKILL.md'))
        commit('Nur SKILL.md gelöscht [intern]')
        env['GITHUB_ACTOR'] = 'politiker'
        code, aus = pruefen('--seit', zwischen)
        pruefe(code == 1 and 'SKILL.md gelöscht' in aus, 'gelöschte SKILL.md bei verbliebener Nebendatei: Fehler', aus)
        git('reset', '-q', '--hard', basis)

        schreibe('Notizen/gibtsnicht-NOTIZEN.md', buch)
        code, aus = lauf('Notizbuch ohne Team', als='Metaller')
        pruefe(code == 1 and 'nicht lesen' in aus and 'gibtsnicht' in aus, 'Notizbuch für ein Team, das es nicht gibt: Fehler', aus)
        git('reset', '-q', '--hard', basis)
        git('config', 'user.name', 'Test')
        schreibe('Notizen/werkzeug-verantwortliche-NOTIZEN.md', buch)
        code, aus = lauf('Notizbuch der Werkzeug-Verantwortlichen', als='Andere')
        pruefe(code == 1 and 'Werkzeug geändert' in aus and 'werkzeug-verantwortliche-NOTIZEN.md' in aus,
               'Notizbuch der Werkzeug-Verantwortlichen ändern: Fehler (Werkzeug)', aus)
        env['GITHUB_TRIGGERING_ACTOR'] = 'chefin'
        code, aus = pruefen('--seit', basis)
        pruefe(code == 0, 'Werkzeug-Verantwortliche wiederholen den Lauf: besteht', aus)
        del env['GITHUB_TRIGGERING_ACTOR']
        git('reset', '-q', '--hard', basis)
        del env['GITHUB_ACTOR']
        git('config', '--unset', 'unterricht.werkzeug')
        zettel(fremd.replace('Text.', 'Anderer Text.'))
        code, aus = pruefen('--intern')
        pruefe(code == 1 and 'Notizschutz' in aus and 'Fremde Einträge' in aus, 'am Rechner ohne Werkzeugrecht: fremden Eintrag ändern ist ein Fehler', aus)
        env['UNTERRICHT_ICH'] = 'politiker'   # am Rechner mit Verbindung: der eigene Login kommt von GitHub
        git('config', 'user.name', 'Politiker P')
        zettel(fremd + eigen + '- [ ] **Am Rechner (2026-11-14, Ersteller: Politiker P, @politiker):** Text.\n')
        code, aus = pruefen('--intern')
        pruefe(code == 0, 'am Rechner: neuer Eintrag mit eigenem Login besteht', aus)
        zettel(fremd + eigen + '- [ ] **Am Rechner (2026-11-14, Ersteller: Politiker P, @chefin):** Text.\n')
        code, aus = pruefen('--intern')
        pruefe(code == 1 and 'fremdem Ersteller' in aus, 'am Rechner: fremder Login ist ein Fehler', aus)
        zettel(fremd + eigen + '- [ ] **Am Rechner (2026-11-14, Ersteller: Politiker P):** Text.\n')
        code, aus = pruefen('--intern')
        pruefe(code == 1 and 'ohne GitHub-Login' in aus, 'am Rechner mit Verbindung: Login fehlt ist ein Fehler', aus)
        env['UNTERRICHT_ICH'] = '-'
        code, aus = pruefen('--intern')
        pruefe(code == 0, 'am Rechner ohne Verbindung: Name genügt vorerst (GitHub prüft den Login)', aus)
        git('config', 'user.name', 'Test')
        zettel(fremd.replace('Text.', 'Anderer Text.'))
        git('config', 'unterricht.werkzeug', 'ja')
        code, aus = pruefen('--intern')
        pruefe(code == 0, 'am Rechner von Werkzeug-Verantwortlichen: besteht', aus)
        git('reset', '-q', '--hard', basis)
        git('config', 'unterricht.werkzeug', 'ja')

        print('Neues Lernpaket')
        zahl = int(re.search(r'<b>(\d+)</b> Lernpakete', lies(DATEI)).group(1))
        pw_datei = os.path.join(repo, '.agents', 'gemeinsam', 'data', 'solution-password.txt')
        pw_m = re.search(r'^hash=([0-9a-f]{64})', lies('.agents/gemeinsam/data/solution-password.txt'), re.M) if os.path.isfile(pw_datei) else None
        pw_hash = pw_m.group(1) if pw_m else 'a' * 64
        seite = ('<html><head>\n<meta name="klasse" content="ALLE10">\n<meta name="fach" content="Eth">\n<meta name="abschnitt" content="BW7">\n'
                 '<meta name="thema" content="Testpaket">\n<meta name="loesung-hash" content="%s">\n<title>Testpaket Zwei</title>\n'
                 '<!-- VERSIONEN: neueste oben\nV1.2 | 31.12.2099 | Commit folgt | Tippfehler in Aufgabe 3 korrigiert\n-->\n</head></html>\n') % pw_hash
        schreibe('Unterricht/ALLE10/Eth/BW7/Testpaket/index.html', seite)   # Lernpaket = Themenordner, dessen index.html eine Version trägt
        code, aus = pruefen('--erneuern')
        s = lies(DATEI)
        pruefe(code == 0, 'neues Lernpaket besteht', aus)
        pruefe('Lernpaket betroffen: ja (Testpaket)' in aus, 'meldet: Lernpaket betroffen (dann fragt Claude vor dem Push)', aus)
        pruefe('<b>%d</b> Lernpakete' % (zahl + 1) in s and 'Testpaket Zwei' in s, 'auch noch nicht committet: Paket unter "Alle Lernpakete", Zahl erhöht')
        pruefe('Testpaket Zwei V1.2:</b> Tippfehler in Aufgabe 3 korrigiert' in s, 'Änderungstext unter "Was ist neu"')
        commit('Paket' + CLAUDE)
        sync = sync_ordner(repo)   # Ordner für Gebautes aus dem Schulprofil des Test-Repos
        z = os.path.join(repo, sync, 'Pakete', 'ALLE10', 'Eth', 'ALLE10_Eth_BW7_Testpaket_scorm.zip')
        os.makedirs(os.path.dirname(z), exist_ok=True)
        with zipfile.ZipFile(z, 'w') as a:
            a.writestr('index.html', seite)
        git('add', '-f', '--', os.path.relpath(z, repo))
        code, aus = pruefen()
        pruefe(code == 1 and 'gehört nicht in Git' in aus, 'Paket trotzdem in Git: Fehler', aus)
        git('rm', '-q', '--cached', '--', os.path.relpath(z, repo))
        schreibe(sync + '/Kurse/Kurs-Probe.mbz', 'x')
        git('add', '-f', '--', sync + '/Kurse/Kurs-Probe.mbz')
        code, aus = pruefen()
        pruefe(code == 1 and 'Kurs-Probe.mbz' in aus, 'Kurssicherung in Git: Fehler', aus)
        git('rm', '-q', '--cached', '--', sync + '/Kurse/Kurs-Probe.mbz')
        code, aus = pruefen()
        pruefe(code == 1 and 'liegt im Projektordner' in aus, 'Ordner für Gebautes im Projektordner: Fehler (Pakete nur über GitHub)', aus)
        shutil.rmtree(os.path.join(repo, sync))

        basis = kopf()
        schreibe('Unterricht/ALLE10/Eth/BW7/Testpaket/index.html', seite.replace('</html>', '<p>neu</p></html>'))
        code, aus = pruefen()
        pruefe(code == 1 and 'nicht neu gebaut' in aus, 'Lernpaket geändert, Version nicht hochgezählt: Fehler vor dem Commit', aus)
        commit('Paket geändert, nicht gebaut (von Hand)')
        code, aus = pruefen('--seit', basis)
        pruefe(code == 1 and 'nicht neu gebaut' in aus, 'dasselbe auf GitHub: Fehler, es wird nichts zugestellt', aus)
        paket_push = kopf()
        code, aus = pruefen('--seit', basis, '--zurueckhalten', zurueck, '--aktueller-push', '%s..%s' % (basis, paket_push))
        pruefe(code == 0 and zurueckgehalten() == ['Unterricht/ALLE10/Eth/BW7/Testpaket/'],
               'mit --zurueckhalten: vergessene Paket-Version hält nur diesen Themenordner an', aus)
        code, aus = pruefen('--abschluss-zurueckgehalten', zurueck, '--aktueller-push', '%s..%s' % (basis, paket_push))
        pruefe(code == 1 and 'Zurückgehalten, nicht zugestellt' in aus,
               'Abschluss-Prüfung für den Verursacher-Push: Lauf endet rot (Exit 1)', aus)
        schreibe('Unterricht/ALLE10/PuG/BW7/Frei/Unbeteiligt.txt', 'ok\n')
        commit('Unbeteiligter Folge-Push [intern]')
        folge_push = kopf()
        code, aus = pruefen('--seit', basis, '--zurueckhalten', zurueck, '--aktueller-push', '%s..%s' % (paket_push, folge_push))
        pruefe(code == 0 and 'Aus früherem Push offen' in aus and zurueckgehalten() == ['Unterricht/ALLE10/Eth/BW7/Testpaket/'],
               'Folge-Push einer anderen Person: alter Rückhalt erscheint nur als Warnung', aus)
        code, aus = pruefen('--abschluss-zurueckgehalten', zurueck, '--aktueller-push', '%s..%s' % (paket_push, folge_push))
        pruefe(code == 0 and 'Offener Rückhalt aus einem früheren Push' in aus,
               'Abschluss-Prüfung für unbeteiligten Folge-Push: Lauf bleibt grün (Exit 0)', aus)
        os.remove(os.path.join(repo, 'Unterricht', 'ALLE10', 'PuG', 'BW7', 'Frei', 'Unbeteiligt.txt'))
        commit('Unbeteiligt aufgeräumt [intern]')
        schreibe('Unterricht/ALLE10/Eth/BW7/Testpaket/index.html', seite.replace('</html>', '<p>neu</p></html>').replace(
            'V1.2 | 31.12.2099 | Commit folgt | Tippfehler', 'V1.3 | 31.12.2099 | Commit folgt | Absatz ergänzt\nV1.2 | 31.12.2099 | Commit abc1234 | Tippfehler'))
        code, aus = pruefen('--erneuern')
        pruefe(code == 0 and 'Testpaket Zwei V1.3:</b> Absatz ergänzt' in lies(DATEI), 'mit neuer Version: besteht, Änderung unter "Was ist neu"', aus)
        commit('Paket gebaut' + CLAUDE)
        code, aus = pruefen('--seit', basis)
        pruefe(code == 0, 'auf GitHub nach dem Nachbau: besteht (der rote Lauf wird nachgeholt)', aus)

        print('Kursplan')
        schreibe('Unterricht/ALLE10/Kurs-ALLE10.json', '{"kurs": {"vollname": "Probe", "kurzname": "Probe-Kurs", "startdatum": "2099-01-01"},'
                 ' "abschnitte": [{"dateien": [{"typ": "test", "datei": "gibt/es/nicht.mbz", "passwort": "geheim"}]}]}')
        code, aus = pruefen()
        pruefe(code == 1 and 'nicht.mbz' in aus and 'Kennwort' in aus, 'Kursplan mit fehlender Datei und Kennwort: Fehler', aus)
        os.remove(os.path.join(repo, 'Unterricht', 'ALLE10', 'Kurs-ALLE10.json'))

        print('Test-XML')
        ordner = 'Unterricht/ALLE10/Eth/BW7/Test-Probe'
        schreibe(ordner + '/Fragen-Probe.xml', '<quiz><question type="truefalse">')
        code, aus = pruefen()
        pruefe(code == 1 and 'XML fehlerhaft' in aus, 'kaputte Test-XML: Fehler', aus)
        schreibe(ordner + '/Fragen-Probe.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<quiz></quiz>\n')
        code, aus = pruefen('--erneuern', '--intern')
        pruefe(code == 0 and os.path.isfile(os.path.join(repo, ordner, 'Vorschau.html')), 'gültige Test-XML: Vorschau.html entsteht', aus)
        shutil.rmtree(os.path.join(repo, *ordner.split('/')))

        print('Neuer Skill und Fragen')
        schreibe('.agents/skills/Test-Skill/SKILL.md', '---\nname: Test-Skill\ndescription: Macht etwas Neues. Use when the teacher says "Mach etwas Neues".\n---\n')
        schreibe(NEU, '31.12.2099 | Neuer Skill.\n', True)
        code, aus = pruefen('--erneuern')
        pruefe(code == 1 and 'Test-Skill' in aus, 'neuer Skill ohne Kurztext: Fehler', aus)
        schreibe('.agents/handbuch/skills.txt', 'Test-Skill | Macht etwas Neues | Mach etwas Neues\n', True)
        code, aus = pruefen('--erneuern')
        pruefe(code == 0 and '/Test-Skill' in lies(DATEI), 'mit Kurztext: Skill steht im Handbuch', aus)
        schreibe(FRAGEN, 'Frage ohne Antwort? | gibt-es-nicht\n', True)
        code, aus = pruefen('--erneuern')
        pruefe(code == 1 and 'gibt-es-nicht' in aus, 'Frage ohne Abschnitt: Fehler', aus)
        schreibe(FRAGEN, lies(FRAGEN).replace('Frage ohne Antwort? | gibt-es-nicht\n', 'Testfrage? | einbinden\n'))
        code, aus = pruefen('--erneuern')
        pruefe(code == 0 and 'Testfrage?' in lies(DATEI), 'neue Frage steht automatisch im Handbuch', aus)
        s = lies(DATEI)
        schreibe(DATEI, s.replace('</main>', '<section><h2 id="neu-test">Neues Kapitel</h2></section></main>'))
        code, aus = pruefen('--erneuern')
        pruefe(code == 0 and 'href="#neu-test"' in lies(DATEI), 'neue Überschrift erscheint in der Seitenleiste', aus)
        commit('Skill, Frage, Kapitel' + CLAUDE)

        print('Eine Lehrkraft allein (schule.txt: "Schutz | aus")')
        profil_datei = '.agents/gemeinsam/data/schule.txt'
        env.pop('GITHUB_TRIGGERING_ACTOR', None)
        env['GITHUB_RUN_ATTEMPT'] = '1'
        vorher = kopf()
        def schutz_setzen(w):   # Zeile "Schutz | …" ersetzen, egal ob der Klon CRLF oder LF auscheckt
            schreibe(profil_datei, re.sub(r'(?m)^Schutz \|[^\r\n]*', 'Schutz | ' + w, lies(profil_datei)))
            # wie am Rechner (pruefen.py --erneuern): die erzeugten Blöcke in Regeln und Skills mit dem Profil erneuern
            subprocess.run([sys.executable, '-c', 'import sys; sys.dont_write_bytecode = True; '
                            'sys.path.insert(0, ".agents/gemeinsam/scripts"); import anbindung; anbindung.schreiben()'],
                           cwd=repo, env=env, check=True)
            return re.search(r'(?m)^Schutz \| %s\r?$' % w, lies(profil_datei)) is not None
        pruefe(schutz_setzen('aus'), 'Testprofil: Schutz aus gesetzt')
        aendere_skill(8)
        commit('Schutz aus von Unberechtigten [intern]')
        env['GITHUB_ACTOR'] = 'Autorin'
        code, aus = pruefen('--seit', vorher)
        pruefe(code == 1 and 'nichts zugestellt' in aus and 'autorin' in aus,
               'Push, der selbst "Schutz | aus" setzt: gilt erst nach dem grünen Lauf, also Fehler', aus)
        env['GITHUB_ACTOR'] = 'chefin'
        code, aus = pruefen('--seit', vorher)
        pruefe(code == 0, 'derselbe Push von Werkzeug-Verantwortlichen: besteht', aus)
        aus_basis = kopf()
        aendere_skill(9)
        commit('Skill nach Schutz aus [intern]')
        env['GITHUB_ACTOR'] = 'Autorin'
        code, aus = pruefen('--seit', aus_basis)
        pruefe(code == 0, 'nach dem grünen Lauf mit "Schutz | aus": Werkzeug ändern darf jede Person', aus)
        env['GITHUB_TRIGGERING_ACTOR'] = 'Autorin'
        code, aus = pruefen('--von-hand')
        pruefe(code == 0 and 'Schutz aus' in aus, 'Schutz aus: Lauf von Hand darf jede Person starten', aus)
        del env['GITHUB_TRIGGERING_ACTOR']
        code, aus = pruefen('--rechte')
        pruefe(code == 0 and 'Werkzeug-Verantwortliche: ja (Schutz aus laut schule.txt)' in aus, 'Schutz aus: --rechte meldet ja', aus)
        r = subprocess.run([sys.executable, SCHUTZ_GITHUB, '--pruefen'], cwd=repo, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        pruefe(r.returncode == 0 and 'nicht nötig' in r.stdout.decode('utf-8', 'replace'), 'Schutz aus: schutz-github.py --pruefen fragt GitHub nicht',
               r.stdout.decode('utf-8', 'replace'))
        pruefe(schutz_setzen('vielleicht'), 'Testprofil: Schutz vielleicht gesetzt')
        commit('Schutz unklar [intern]')
        unklar = kopf()
        aendere_skill(10)
        commit('Skill bei unklarem Schutz [intern]')
        code, aus = pruefen('--seit', unklar)
        pruefe(code == 1 and 'nichts zugestellt' in aus, 'unklarer Wert ("vielleicht"): der Schutz gilt', aus)
        git('reset', '-q', '--hard', vorher)
        env['GITHUB_ACTOR'] = 'chefin'

        print('Nur prüfen')
        pruefe(git('status', '--short')[1].strip() == '', 'Arbeitsordner sauber', git('status', '--short')[1])
        schreibe(NEU, '31.12.2099 | Noch eine.\n', True)
        r = subprocess.run([sys.executable, '.agents/handbuch/handbuch.py', '--pruefen'], cwd=repo, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        pruefe(r.returncode == 1, 'handbuch.py --pruefen meldet veraltete Teile (neue Neuigkeit noch nicht eingetragen)', r.stdout)
        subprocess.run([sys.executable, '.agents/handbuch/handbuch.py'], cwd=repo, env=env, stdout=subprocess.DEVNULL)
        r = subprocess.run([sys.executable, '.agents/handbuch/handbuch.py', '--pruefen'], cwd=repo, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        pruefe(r.returncode == 0, 'danach: alle Prüfungen bestanden', r.stdout)
    finally:
        def frei(f, p, _):
            os.chmod(p, stat.S_IWRITE)
            f(p)
        shutil.rmtree(tmp, onerror=frei)
    bad = ergebnisse.count(False)
    print('\n%d von %d Prüfungen bestanden.' % (len(ergebnisse) - bad, len(ergebnisse)))
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
