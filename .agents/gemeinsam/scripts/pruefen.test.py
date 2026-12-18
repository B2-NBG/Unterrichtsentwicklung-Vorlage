"""
pruefen.test.py - prüft die Textregeln (Schülerinnen und Schüler, Passwort im Klartext) und das Zeilenbudget in pruefen.py.
Aufruf im Projektordner (am Mac python3 statt python):  python .agents/gemeinsam/scripts/pruefen.test.py
Arbeitet nur in einem temporären Ordner, im Projekt wird nichts geändert.
"""
import importlib.util
import os
import shutil
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
os.environ['SPIEGEL_PRUEFEN'] = '0'   # pruefen.py in Test-Repos baut nie den öffentlichen Spiegel
FEHLER = []


def modul(name):
    sys.dont_write_bytecode = True
    spec = importlib.util.spec_from_file_location(name.replace('-', '_'), os.path.join(HERE, name + '.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def pruefe(ok, text):
    print(('  ok      ' if ok else '  FEHLER  ') + text)
    if not ok:
        FEHLER.append(text)


def schreibe(root, rel, text):
    p = os.path.join(root, *rel.split('/'))
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8', newline='') as f:
        f.write(text)


def start_pull_testen():
    """--start-pull: holt neue Commits, drosselt, überschreibt nie lokale Arbeit, KI-Hooks enden immer mit 0."""
    import contextlib
    import io
    import json
    import subprocess
    print('Automatisch aktualisieren (--start-pull)')
    m = modul('pruefen')
    tmp = tempfile.mkdtemp(prefix='pruefen-pull-')

    def g(cwd, *args):
        return subprocess.run(['git', '-c', 'user.name=T', '-c', 'user.email=t@invalid'] + list(args), cwd=cwd,
                              stdout=subprocess.PIPE, stderr=subprocess.PIPE).returncode

    def lauf(**kw):
        aus = io.StringIO()
        with contextlib.redirect_stdout(aus):
            code = m.start_pull(**kw)
        return code, aus.getvalue()

    def neuer_commit(text):
        schreibe(quelle, 'a.txt', text)
        g(quelle, 'commit', '-qam', text)
        g(quelle, 'push', '-q', 'origin', 'main')

    try:
        nackt, quelle, ziel = (os.path.join(tmp, n) for n in ('nackt.git', 'quelle', 'ziel'))
        g(tmp, 'init', '-q', '--bare', '-b', 'main', nackt)
        g(tmp, 'clone', '-q', nackt, quelle)
        g(quelle, 'checkout', '-q', '-b', 'main')
        schreibe(quelle, 'a.txt', 'eins\n')
        g(quelle, 'add', 'a.txt')
        g(quelle, 'commit', '-qm', 'eins')
        g(quelle, 'push', '-q', 'origin', 'main')
        g(tmp, 'clone', '-q', nackt, ziel)
        m.ROOT = ziel
        lesen = lambda: open(os.path.join(ziel, 'a.txt'), encoding='utf-8').read()

        neuer_commit('zwei\n')
        pruefe(lauf() == (0, '') and lesen() == 'zwei\n', 'neuer Commit wird still geholt')
        neuer_commit('drei\n')
        pruefe(lauf(hoechstens_alle=5) == (0, '') and lesen() == 'zwei\n', 'innerhalb der Drosselung wird nichts geholt')
        fh = os.path.join(ziel, '.git', 'FETCH_HEAD')
        os.utime(fh, (os.path.getmtime(fh) - 600,) * 2)
        pruefe(lauf(hoechstens_alle=5)[0] == 0 and lesen() == 'drei\n', 'nach Ablauf der Drosselung wird geholt')

        neuer_commit('vier\n')
        schreibe(ziel, 'a.txt', 'meine Arbeit\n')
        code, aus = lauf()
        pruefe(code == 1 and 'HINWEIS' in aus and lesen() == 'meine Arbeit\n', 'lokale Arbeit wird nie überschrieben')
        code, aus = lauf(hook='claude')
        pruefe(code == 0 and 'Sag der Lehrkraft' in aus, 'Hook claude: Rückgabe 0 und Hinweis an die KI')
        code, aus = lauf(hook='gemini')
        daten = json.loads(aus)
        pruefe(code == 0 and 'Sag der Lehrkraft' in daten['hookSpecificOutput']['additionalContext'],
               'Hook gemini: Rückgabe 0 und nur JSON')
        g(ziel, 'checkout', '-q', '--', 'a.txt')
        pruefe(lauf()[0] == 0 and lesen() == 'vier\n', 'nach dem Aufräumen wird wieder geholt')

        # gebündelte Werkzeug-Commits: eigene, nicht gepushte Commits werden obenauf gesetzt (Rebase)
        g(ziel, 'config', 'user.name', 'T')
        g(ziel, 'config', 'user.email', 't@invalid')
        schreibe(ziel, 'b.txt', 'mein Werkzeug\n')
        g(ziel, 'add', 'b.txt')
        g(ziel, 'commit', '-qm', 'eigener Commit')
        neuer_commit('fünf\n')
        code, aus = lauf()
        log = subprocess.run(['git', 'log', '--format=%s', '-3'], cwd=ziel, stdout=subprocess.PIPE).stdout.decode()
        pruefe(code == 0 and aus == '' and lesen() == 'fünf\n' and log.split('\n')[:2] == ['eigener Commit', 'fünf'],
               'eigene Commits werden still auf den neuen Stand gesetzt')
        # Konflikt: eigener Commit und GitHub ändern dieselbe Zeile -> nichts angefasst, Hinweis
        schreibe(ziel, 'a.txt', 'meins\n')
        g(ziel, 'commit', '-qam', 'eigener Konflikt')
        vorher = subprocess.run(['git', 'rev-parse', 'HEAD'], cwd=ziel, stdout=subprocess.PIPE).stdout
        neuer_commit('sechs\n')
        code, aus = lauf()
        nachher = subprocess.run(['git', 'rev-parse', 'HEAD'], cwd=ziel, stdout=subprocess.PIPE).stdout
        laeuft = os.path.exists(os.path.join(ziel, '.git', 'rebase-merge')) or os.path.exists(os.path.join(ziel, '.git', 'rebase-apply'))
        pruefe(code == 1 and 'HINWEIS' in aus and vorher == nachher and lesen() == 'meins\n' and not laeuft,
               'Konflikt beim Rebase: abgebrochen, alles wie vorher')
        # ein von Hand begonnener Rebase wird nie angefasst
        g(ziel, 'rebase', 'origin/main')   # bleibt im Konflikt stehen
        code, aus = lauf()
        laeuft = os.path.exists(os.path.join(ziel, '.git', 'rebase-merge')) or os.path.exists(os.path.join(ziel, '.git', 'rebase-apply'))
        pruefe(laeuft, 'laufender Rebase von Hand bleibt stehen')
        g(ziel, 'rebase', '--abort')
        g(ziel, 'reset', '-q', '--hard', 'origin/main')

        g(ziel, 'checkout', '-q', '-b', 'versuch')
        pruefe(lauf(hook='gemini') == (0, '{}\n') and lesen() == 'sechs\n', 'auf einem anderen Branch wird nichts geholt')
        g(ziel, 'checkout', '-q', 'main')
        g(ziel, 'remote', 'set-url', 'origin', 'https://gibt-es-nicht.invalid/repo.git')
        code, aus = lauf()
        pruefe(code == 0 and 'nicht erreichbar' in aus, 'nicht erreichbares GitHub ist kein Fehler')
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def main():
    m = modul('pruefen')
    print('Schreibweise "Schülerinnen und Schüler"')
    for text, anzahl in (('Schülerinnen und Schüler', 0), ('Schülerinnen und Schülern', 0), ('Schüler sollen', 1),
                         ('die Schüler/innen', 1), ('„Schüler/innen“', 0), ('unseren Schüler*innen', 0),
                         ('Schülersicht', 0), ('Schülerin oder Schüler A', 0), ('Die Schüler lesen', 1), ('Schülers Heft', 1)):
        pruefe(len(m.RX_SCHUELER.findall(text)) == anzahl, '"%s": %d Fund(e)' % (text, anzahl))
    print('Passwort im Klartext')
    for text, anzahl in (('var passwort = "abc123";', 1), ('password: "geheim"', 1), ('const hash = "x"', 0),
                         ('Passwort eingeben', 0)):
        pruefe(len(m.RX_KLARTEXT.findall(text)) == anzahl, '"%s": %d Fund(e)' % (text, anzahl))

    print('Commit einer KI (Co-Authored-By)')
    for text, ok in (('Text\n\nCo-Authored-By: Claude Sonnet <noreply@anthropic.com>', True),
                     ('Text\n\nco-authored-by: KI (Codex) <noreply@invalid>', True),
                     ('Text\n\nCo-Authored-By: Copilot <noreply@github.com>', True),
                     ('Text\n\nCo-Authored-By: Gemini <noreply@google.com>', True),
                     ('Text\n\nCo-Authored-By: Kai Meier <kai@example.org>', False),
                     ('Text ohne Zeile, aber Claude erwähnt', False)):
        pruefe(bool(m.KI_COMMIT.search(text)) == ok, '%s: %s' % (text.split('\n')[-1][:45], 'KI' if ok else 'kein KI-Commit'))

    print('textregeln an Dateien')
    tmp = tempfile.mkdtemp(prefix='pruefen-test-')
    try:
        m.ROOT = tmp
        gut = '<html><meta name="loesung-hash" content="%s"><p>Schülerinnen und Schüler</p></html>' % ('a' * 64)
        schreibe(tmp, 'Unterricht/A/B/C/T/index.html', gut)
        pruefe(m.textregeln(['Unterricht/A/B/C/T/index.html']) == [], 'gute Seite besteht')
        schreibe(tmp, 'Unterricht/A/B/C/T/index.html', gut.replace('Schülerinnen und Schüler', 'Schüler'))
        pruefe(len(m.textregeln(['Unterricht/A/B/C/T/index.html'])) == 1, 'Schüler allein in einer Seite wird gemeldet')
        schreibe(tmp, 'Unterricht/A/B/C/T/index.html', gut.replace('a' * 64, 'geheim'))
        pruefe(len(m.textregeln(['Unterricht/A/B/C/T/index.html'])) == 1, 'Klartext statt Hash in loesung-hash wird gemeldet')
        schreibe(tmp, 'Unterricht/A/B/C/T/index.html', gut + '<script>var passwort = "abc123";</script>')
        pruefe(len(m.textregeln(['Unterricht/A/B/C/T/index.html'])) == 1, 'Klartext-Passwort im Script wird gemeldet')
        schreibe(tmp, 'Unterricht/A/B/C/T/index.html', gut + '<!-- passwort = "abc123" -->')
        pruefe(m.textregeln(['Unterricht/A/B/C/T/index.html']) == [], 'Kommentare zählen nicht')
        schreibe(tmp, '.agents/gemeinsam/regeln/x.md', 'Die Schüler/innen lesen.')
        pruefe(len(m.textregeln(['.agents/gemeinsam/regeln/x.md'])) == 1, 'Schüler/innen in einer Regel wird gemeldet')
        pruefe(m.textregeln(['gibt/es/nicht.html', 'Anpassungen/pug/praesentationen/x.html']) == [], 'fehlende und fremde Dateien werden übergangen')

        print('Cloud-Ordner-Schutz')
        pruefe('OneDrive' in m.cloud_ordner_fehler(r'C:\Users\Lehrkraft\OneDrive - Schule\Unterrichtsentwicklung'),
               'Klon in OneDrive wird als Fehler erkannt')
        pruefe('iCloud' in m.cloud_ordner_fehler('/Users/lehrkraft/Library/Mobile Documents/com~apple~CloudDocs/Projekt')
               or 'com~apple~CloudDocs' in m.cloud_ordner_fehler('/Users/lehrkraft/Library/Mobile Documents/com~apple~CloudDocs/Projekt'),
               'Klon in iCloud wird als Fehler erkannt')
        pruefe(m.cloud_ordner_fehler(r'C:\git\Unterrichtsentwicklung') == '', 'Pfad C:\\git besteht')
        pruefe(m.cloud_ordner_fehler('/Users/lehrkraft/git/Unterrichtsentwicklung') == '', 'Pfad ~/git besteht')

        print('loesung-hash gegen solution-password.txt und pw-hash.py --uebertragen')
        pw_rel = '.agents/gemeinsam/data/solution-password.txt'
        soll_h = 'b' * 64
        schreibe(tmp, pw_rel, 'salt=bs-lernpaket|\nhash=%s\n' % soll_h)
        schreibe(tmp, 'Unterricht/A/B/C/T/index.html', gut)   # trägt noch 'a' * 64
        pruefe(any('passt nicht zu' in t for t in m.textregeln(['Unterricht/A/B/C/T/index.html'])),
               'abweichender loesung-hash in geänderter Seite wird gemeldet')
        schreibe(tmp, 'Unterricht/A/B/C/T/index.html', '<html><meta name="loesung-hash" content=""><p>Text</p></html>')
        pruefe(any('fehlt oder ist leer' in t for t in m.textregeln(['Unterricht/A/B/C/T/index.html'])),
               'leerer loesung-hash in index.html wird gemeldet')
        schreibe(tmp, 'Unterricht/A/B/C/T/Simulation.html', '<html><p>Ohne Lösung</p></html>')
        pruefe(m.textregeln(['Unterricht/A/B/C/T/Simulation.html']) == [],
               'Hilfsseite ohne Lösung und ohne Meta-Tag bleibt erlaubt')
        schreibe(tmp, 'Unterricht/A/B/C/Test-X/Test-X.mbz', 'x')
        schreibe(tmp, 'Unterricht/A/B/C/Test-X/index.html', '<html><p>Anleitung</p></html>')
        schreibe(tmp, 'Unterricht/A/B/C/Test-X/Vorschau.html', '<html><p>Vorschau</p></html>')
        pruefe(m.textregeln(['Unterricht/A/B/C/Test-X/index.html', 'Unterricht/A/B/C/Test-X/Vorschau.html']) == [],
               'Test-Anleitung und Vorschau.html brauchen keinen loesung-hash')
        # Ändert sich solution-password.txt selbst, werden alle Seiten in Unterricht/ geprüft
        pruefe(any('Unterricht/A/B/C/T/index.html' in t for t in m.textregeln([pw_rel])),
               'geänderte solution-password.txt prüft alle bestehenden Seiten in Unterricht/')
        pwh = modul('pw-hash')
        pwh.ROOT = tmp
        pruefe(pwh.main(['geheim123']) == 1, 'pw-hash.py weist Passwort als Argument ab')
        Abw = pwh.abweichende_seiten(tmp, soll_h)
        pruefe(len(Abw) == 1 and Abw[0].replace('\\', '/').endswith('Unterricht/A/B/C/T/index.html'),
               'pw-hash.py erkennt genau die Seite mit leerem/altem Hash')
        pwh.hash_uebertragen(Abw, soll_h)
        pruefe(m.textregeln([pw_rel, 'Unterricht/A/B/C/T/index.html']) == [],
               'nach Übertragen des Hashes bestehen solution-password.txt und Seite')
        os.remove(os.path.join(tmp, *pw_rel.split('/')))

        print('Größe neuer Dateien')
        schreibe(tmp, 'Unterricht/A/B/C/T/bilder/klein.jpg', 'x')
        pruefe(m.dateigroessen(['Unterricht/A/B/C/T/bilder/klein.jpg']) == [], 'kleine Datei besteht')
        with open(os.path.join(tmp, 'Unterricht/A/B/C/T/bilder/gross.jpg'), 'wb') as f:
            f.write(b'0' * (m.GROESSE_MAX + 1))
        pruefe(len(m.dateigroessen(['Unterricht/A/B/C/T/bilder/gross.jpg'])) == 1, 'Datei über 5 MB wird gemeldet')
        for rel in ('Anpassungen/pug/quellen/Bau/mittel.jpg', 'Unterricht/A/B/C/T/bilder/mittel.jpg'):
            os.makedirs(os.path.dirname(os.path.join(tmp, rel)), exist_ok=True)
            with open(os.path.join(tmp, rel), 'wb') as f:
                f.write(b'0' * (m.BAUSTEIN_MAX + 1))
        pruefe(len(m.dateigroessen(['Anpassungen/pug/quellen/Bau/mittel.jpg'])) == 1, 'Datei über 1 MB in Anpassungen/ wird gemeldet')
        pruefe(m.dateigroessen(['Unterricht/A/B/C/T/bilder/mittel.jpg']) == [], 'Datei über 1 MB in bilder/ besteht')
        schreibe(tmp, 'Unterricht/A/B/C/T/quellen/gross.pdf', '0' * (m.BAUSTEIN_MAX + 1))
        pruefe(len(m.dateigroessen(['Unterricht/A/B/C/T/quellen/gross.pdf'])) == 1, 'Datei über 1 MB in <Thema>/quellen/ wird gemeldet')
        for rel, anzahl in (('Unterricht/A/B/C/T/quellen/x.pptx', 1), ('Unterricht/A/B/C/T/quellen/x.stl', 1),
                            ('Unterricht/A/B/C/T/quellen/x.pdf', 0), ('Anpassungen/pug/quellen/Bau/x.7z', 1),
                            ('Anpassungen/pug/quellen/Bau/x.xlsm', 1), ('Notizen/x.h5p', 1), ('Unterricht/A/B/C/T/x.zip', 1),
                            ('Unterricht/A/B/C/T/x.mbz', 1),
                            ('Unterricht/A/B/C/Test-X/Test-X.mbz', 0), ('.agents/skills/moodle-test/templates/V.mbz', 0),
                            ('Unterricht/A/B/C/Aufgabe-X/Aufgabe-X.mbz', 0), ('Unterricht/A/B/C/Aufgabe-X/anderes.mbz', 1),
                            ('Unterricht/A/B/C/KI-Rollenspiel-X/KI-Rollenspiel-X.mbz', 0), ('Unterricht/A/B/C/KI-im-Betrieb/KI-im-Betrieb.mbz', 1),
                            ('Unterricht/A/B/C/Feedback-X/Feedback-X.mbz', 1), ('Notizen/Aufgabe-X/Aufgabe-X.mbz', 1),
                            ('Unterricht/A/B/C/T/quellen/x.docx', 1), ('Unterricht/A/B/C/T/quellen/bauen.py', 0),
                            ('Anpassungen/pug/quellen/Baukasten/x.pptx', 1)):
            schreibe(tmp, rel, 'x')
            pruefe(len(m.dateigroessen([rel])) == anzahl, '%s: %d Fehler' % (rel, anzahl))

        print('Anbindung im Selbsttest')
        schreibe(tmp, 'AGENTS.md', 'Regeln\n')
        schreibe(tmp, '.agents/skills/eins/SKILL.md', '---\nname: eins\ndescription: Macht eins\n---\n')
        fehler = [t for t in m.selbsttest() if 'Anbindung' in t]
        pruefe(any('.claude/skills/eins/SKILL.md fehlt' in t for t in fehler), 'fehlende Verweisdatei wird gemeldet')
        ang = modul('anbindung')
        ang.schreiben(tmp)
        pruefe(not [t for t in m.selbsttest() if 'Anbindung' in t and 'eins' in t], 'erzeugte Verweisdatei besteht')
        schreibe(tmp, '.claude/skills/eins/SKILL.md', 'alt\n')
        pruefe(any('weicht ab' in t for t in m.selbsttest() if 'Anbindung' in t), 'veraltete Verweisdatei wird gemeldet')
        ang.schreiben(tmp)

        print('Hinweis auf Testfälle')
        schreibe(tmp, '.agents/skills/mit/SKILL.md', '---\nname: mit\ndescription: Mit Testfällen\n---\n')
        schreibe(tmp, '.agents/skills/mit/teil.md', 'Teil\n')
        schreibe(tmp, '.agents/skills/mit/testfaelle/1-fall.md', '# Fall\n')
        schreibe(tmp, '.agents/skills/ohne/SKILL.md', '---\nname: ohne\ndescription: Ohne Testfälle\n---\n')
        h = m.testfall_hinweise(['.agents/skills/mit/SKILL.md', '.agents/skills/mit/teil.md'])
        pruefe(len(h) == 1 and 'Skill mit geändert' in h[0], 'geänderter Skill mit testfaelle/ gibt einen Hinweis')
        pruefe(m.testfall_hinweise(['.agents/skills/ohne/SKILL.md']) == [], 'Skill ohne testfaelle/ gibt keinen Hinweis')
        pruefe(m.testfall_hinweise(['.agents/skills/mit/testfaelle/1-fall.md']) == [],
               'Änderung nur in testfaelle/ gibt keinen Hinweis')
        pruefe(m.testfall_hinweise(['.agents/helfer/x.md', 'Unterricht/A/B/C/T/index.html']) == [],
               'andere Dateien geben keinen Hinweis')

        print('Spiegel-Wächter nur bei Dateien für den Spiegel')
        if os.path.isfile(m.SPIEGELN):
            pruefe(not m.spiegel_betroffen(['.agents/plans/x.md', '.agents/handbuch/neuigkeiten.txt', 'Notizen/A-NOTIZEN.md']),
                   'Plan, neuigkeiten.txt, Notizen: Spiegel-Wächter läuft nicht')
            pruefe(m.spiegel_betroffen(['.agents/gemeinsam/regeln/seite.md']), 'freigegebene Regeldatei: er läuft')
            pruefe(m.spiegel_betroffen(['.agents/spiegel/oeffentlich.txt']), '.agents/spiegel/: er läuft')
            pruefe(m.spiegel_betroffen(['.agents/gemeinsam/data/schutz.txt']), 'schutz.txt: er läuft')

        print('Seiten im Spiegel verweisen nur auf vorhandene Kern-Dateien')
        seite = '.agents/spiegel/dateien/Unterricht/K/F/A/T/index.html'
        kern = '../../../../../.agents/gemeinsam/templates/kern/'
        schreibe(tmp, '.agents/gemeinsam/templates/kern/da.js', '//\n')
        schreibe(tmp, seite, '<script src="%sda.js"></script><a href="#x">x</a>' % kern)
        pruefe(m.spiegel_seiten_verweise(tmp) == [], 'vorhandene Kern-Datei: kein Fehler')
        schreibe(tmp, seite, '<script src="%sweg.js"></script>' % kern)
        f = m.spiegel_seiten_verweise(tmp)
        pruefe(len(f) == 1 and 'weg.js' in f[0], 'gelöschte Kern-Datei wird gemeldet')
        os.remove(os.path.join(tmp, *seite.split('/')))

        print('Zeilenbudget im Selbsttest')
        for rel, text in (('AGENTS.md', 'x\n' * (m.BUDGET_ANWEISUNG + 1)),
                          ('.agents/gemeinsam/regeln/lang.md', 'x\n' * (m.BUDGET_REGELDATEI + 1)),
                          ('.agents/gemeinsam/regeln/lang-admin.md', 'x\n' * (m.BUDGET_REGELDATEI + 50)),
                          ('.agents/skills/S/SKILL.md', '---\nname: S\ndescription: %s\n---\n' % ('y' * (m.BUDGET_BESCHREIBUNG + 1)))):
            schreibe(tmp, rel, text)
        fehler = [t for t in m.selbsttest() if 'Zeilen' in t or 'Zeichen' in t]
        pruefe(any('AGENTS.md hat' in t for t in fehler), 'AGENTS.md über dem Budget wird gemeldet')
        pruefe(any('lang.md hat' in t for t in fehler), 'Regeldatei über dem Budget wird gemeldet')
        pruefe(not any('lang-admin.md' in t for t in fehler), 'Dateien *-admin.md sind ausgenommen')
        pruefe(any('description' in t for t in fehler), 'zu lange Skill-Beschreibung wird gemeldet')
        for n in m.SEITENREGELN:
            schreibe(tmp, '.agents/gemeinsam/regeln/' + n, 'x\n' * (m.BUDGET_SEITENREGELN // len(m.SEITENREGELN) + 1))
        fehler = [x for x in m.selbsttest() if 'zusammen' in x]
        pruefe(len(fehler) == 1, 'Seitenregeln zusammen über dem Budget werden gemeldet')
        print('Bytebudget im Selbsttest (Bandwurmzeilen)')
        lang = 'y' * 400 + '\n'
        schreibe(tmp, 'AGENTS.md', lang * (m.BUDGET_ANWEISUNG_BYTES // 400 + 1))
        schreibe(tmp, '.agents/gemeinsam/regeln/lang.md', lang * (m.BUDGET_REGELDATEI_BYTES // 400 + 1))
        schreibe(tmp, '.agents/gemeinsam/regeln/lang-admin.md', lang * (m.BUDGET_REGELDATEI_BYTES // 100))
        for n in m.SEITENREGELN:
            schreibe(tmp, '.agents/gemeinsam/regeln/' + n, lang * (m.BUDGET_SEITENREGELN_BYTES // 400 // len(m.SEITENREGELN) + 1))
        fehler = [x for x in m.selbsttest() if 'Bytes' in x]
        pruefe(any('AGENTS.md hat' in x for x in fehler), 'AGENTS.md mit langen Zeilen über dem Bytebudget wird gemeldet')
        pruefe(any('lang.md hat' in x for x in fehler), 'Regeldatei mit langen Zeilen wird gemeldet')
        pruefe(not any('lang-admin.md' in x for x in fehler), 'Dateien *-admin.md sind beim Bytebudget ausgenommen')
        pruefe(any('zusammen' in x for x in fehler), 'Seitenregeln zusammen über dem Bytebudget werden gemeldet')
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    start_pull_testen()
    print()
    print('%d Fehler.' % len(FEHLER) if FEHLER else 'Alles bestanden.')
    return 1 if FEHLER else 0


if __name__ == '__main__':
    sys.exit(main())
