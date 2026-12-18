"""
version.test.py - prüft version.py (Versionsnummer, Anzeige im Benennungsfeld, Änderungsliste, Commit nachtragen).
Aufruf im Projektordner (am Mac python3 statt python):
  python .agents/skills/baue-lernpaket/tests/version.test.py
Ablauf: legt in einem Temp-Ordner ein Test-Repo mit einer Seite aus Standardvorlage.html an und spielt den Lebenslauf einer Version durch
(bauen, erneut bauen, committen, ändern, Bewertung ändern, --major, alte Seite ohne Anzeige). Exit-Code 0 = alles bestanden.
"""
import importlib.util
import os
import re
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(HERE))))
sys.dont_write_bytecode = True   # kein __pycache__ im Skill-Ordner
spec = importlib.util.spec_from_file_location('version', os.path.join(ROOT, '.agents', 'skills', 'baue-lernpaket', 'scripts', 'version.py'))
version = importlib.util.module_from_spec(spec)
spec.loader.exec_module(version)
TPL = os.path.join(ROOT, '.agents', 'gemeinsam', 'templates', 'Standardvorlage.html')

for s in (sys.stdout, sys.stderr):
    try:
        s.reconfigure(encoding='utf-8', errors='replace')
    except Exception:
        pass

os.environ.pop('GITHUB_REPOSITORY', None)   # auf GitHub gesetzt: der Test prüft den Verlaufslink aus origin
repo = tempfile.mkdtemp(prefix='vertest_')
d = os.path.join(repo, 'Unterricht', '10', 'Test', 'BW1', 'Thema')
os.makedirs(d)
page = os.path.join(d, 'index.html')
ok = bad = 0
UE = 'ü'
DASH = '–'


def check(what, cond):
    global ok, bad
    if cond:
        ok += 1
        print('   ok    ' + what)
    else:
        bad += 1
        print('   FEHLER ' + what)


class GitFehler(Exception):
    pass


def run_git(*args):
    """Git im Test-Repo; bricht mit GitFehler ab, statt still weiterzulaufen (sonst kippen alle Folgeprüfungen)."""
    r = subprocess.run(['git', '-C', repo] + list(args), stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if r.returncode != 0:
        raise GitFehler('git %s fehlgeschlagen (Code %d): %s'
                        % (' '.join(args), r.returncode, r.stderr.decode('utf-8', 'replace').strip()))
    return r.stdout.decode('utf-8', 'replace').strip()


def commit(msg):
    run_git('add', '-A')
    # Signatur-Vorgaben und Hooks der Umgebung gelten nicht für das Wegwerf-Repo
    run_git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false',
            'commit', '-q', '--no-verify', '-m', msg)
    h = run_git('log', '-1', '--format=%h')
    if not h:
        raise GitFehler('git log -1 lieferte keinen Commit nach "%s"' % msg)
    return h


def html():
    with open(page, 'rb') as f:
        return f.read().decode('utf-8')


def write(text):
    with open(page, 'wb') as f:
        f.write(text.encode('utf-8'))


def put(old, new):
    write(html().replace(old, new))


def ver(aenderung='', major=False):
    return version.pflegen(page, aenderung, major)


def ver_fehler(aenderung=''):
    try:
        ver(aenderung)
    except version.VersionFehler as e:
        return str(e)
    return ''


try:
    main = ('<main class="wrap"><section class="level foundation"><h2>Einsteigerniveau</h2>'
            '<div class="task"><span class="tt">Aufgabe 1 - Bauteil</span><p>Name: <input type="text" data-k="a1-1" data-ok="Passfeder"></p></div></section></main>')
    with open(TPL, 'rb') as f:
        h = f.read().decode('utf-8-sig')
    h = re.sub(r'<main class="wrap">.*?</main>', lambda _: main, h, count=1, flags=re.S)
    write(h)
    run_git('init', '-q')

    print('Erster Bau')
    r = ver('Erste Fassung')
    check('V1.0, Commit folgt, neu', r['Version'] == '1.0' and r['Commit'] == 'folgt' and r['Neu'] and not r['Haupt'])
    check('Anzeige V1.0 mit Datum im Benennungsfeld', re.search(r'<small>Benennung<span class="ver" data-datum="\d\d\.\d\d\.\d{4}">V1\.0</span></small>', html()))
    check('Änderungsliste nach <title>, mit Uhrzeit', re.search(r'</title>\r?\n<!-- VERSIONEN:[^\n]*\n(V1\.0 \| \d\d\.\d\d\.\d{4} \d\d:\d\d \| Commit folgt \| Erste Fassung)\r?\n-->', html()))
    check('Uhrzeit im Ergebnis', re.fullmatch(r'\d\d:\d\d', r['Zeit'] or ''))
    check('ohne GitHub-Repo: kein Verlaufslink', not re.search(r'<!-- VERSIONEN:[^\n]*Verlauf:', html()))
    run_git('remote', 'add', 'origin', 'https://github.com/musterschule/unterricht.git')
    ver()
    check('mit GitHub-Repo: Verlaufslink der Datei in der Kopfzeile',   # Zeilenende wie die Vorlage (Windows CRLF, sonst LF)
          re.search(re.escape('<!-- VERSIONEN: neueste oben. Im Dokument nur im Lehrkraft-Modus sichtbar. Pflegt build-scorm.py (Skill baue-lernpaket), nicht von Hand ändern.'
                              ' Verlauf: https://github.com/musterschule/unterricht/commits/main/Unterricht/10/Test/BW1/Thema/index.html') + r'\r?\n', html()))

    print('Erneut bauen vor dem Commit')
    r = ver('Tippfehler -- Aufgabe 1')
    check('bleibt V1.0, Text angehängt, -- ersetzt', r['Version'] == '1.0' and not r['Neu'] and r['Text'] == 'Erste Fassung; Tippfehler ' + DASH + ' Aufgabe 1')
    check('Kommentar ohne -- im Text', 'Tippfehler --' not in html())
    r = ver('Tippfehler -- Aufgabe 1')
    check('gleicher Text wird nicht doppelt angehängt', r['Text'] == 'Erste Fassung; Tippfehler ' + DASH + ' Aufgabe 1' and not r['Geschrieben'])

    print('Committen, dann bauen')
    c1 = commit('V1.0')
    r = ver()
    check('Commit nachgetragen (%s)' % c1, r['Commit'] == c1 and r['Version'] == '1.0' and not r['Neu'] and r['Geschrieben'])
    r = ver()
    check('nochmal bauen ohne Änderung: nichts geschrieben', not r['Geschrieben'] and r['Version'] == '1.0')
    commit('Commit eingetragen')

    print('Text ändern (Korrektur)')
    put('Name: <input', 'Bezeichnung (' + UE + 'bersicht): <input')
    check('ohne --aenderung: Fehler mit Hinweis', '--aenderung' in ver_fehler())
    r = ver('Aufgabentext gek' + UE + 'rzt')
    check('V1.1, Nebenversion', r['Version'] == '1.1' and r['Neu'] and not r['Haupt'] and r['Commit'] == 'folgt')
    check('Umlaut im Text erhalten', r['Text'] == 'Aufgabentext gek' + UE + 'rzt')
    check('alte Zeile mit Commit darunter', re.search(r'V1\.1 \| [\d.]+ [\d:]+ \| Commit folgt \| [^\n]+\r?\nV1\.0 \| [\d.]+ [\d:]+ \| Commit ' + c1 + r' \|', html()))
    check('Anzeige V1.1', '>V1.1</span>' in html())

    print('Bewertung ändern vor dem Commit')
    put('data-ok="Passfeder"', 'data-ok="Passfeder|Feder"')
    r = ver('Antwort Feder zugelassen')
    check('wird V2.0 (Hauptversion)', r['Version'] == '2.0' and r['Haupt'] and 'Feder zugelassen' in r['Text'])
    c2 = commit('V2.0')
    r = ver()
    check('Commit von V2.0 nachgetragen', r['Commit'] == c2 and r['Version'] == '2.0')
    commit('Commit eingetragen')

    print('Neue Aufgabe, --major, neues Bild')
    put('</section></main>', '<div class="task"><span class="tt">Aufgabe 2</span><textarea data-k="a2-1"></textarea></div></section></main>')
    r = ver('Aufgabe 2 neu')
    check('neue Aufgabe: V3.0', r['Version'] == '3.0' and r['Haupt'])
    commit('V3.0'); ver(); commit('Commit eingetragen')
    r = ver('Nur neu gebaut', major=True)
    check('--major ohne Inhaltsänderung: V4.0', r['Version'] == '4.0' and r['Haupt'])
    commit('V4.0'); ver(); commit('Commit eingetragen')
    with open(os.path.join(d, 'bild.png'), 'wb') as f:
        f.write(bytes([1, 2, 3]))
    check('neue Datei im Ordner zählt als Änderung', '--aenderung' in ver_fehler())
    r = ver('Bild ergänzt')
    check('V4.1', r['Version'] == '4.1' and not r['Haupt'])

    print('Alte Zeilen ohne Uhrzeit (Format vor Dezember 2026)')
    commit('V4.1'); ver(); commit('Commit eingetragen')
    heute = version.datetime.date.today().strftime('%d.%m.%Y')
    alt = re.search(r'V4\.0 \| ' + re.escape(heute) + r' (\d\d:\d\d) \| Commit (\w+) \|', html())
    vor = re.search(r'V3\.0 \| [\d.]+ [\d:]+ \| Commit (\w+) \|', html())
    check('Zeilen V4.0 und V3.0 vorhanden', bool(alt and vor))
    if alt and vor:
        put('V4.0 | %s %s | Commit %s' % (heute, alt.group(1), alt.group(2)), 'V4.0 | %s | Commit %s' % (heute, alt.group(2)))
        put(re.search(r'V3\.0 \| [\d.]+ [\d:]+ \|', html()).group(0), 'V3.0 | 01.01.2020 |')   # Commit an einem anderen Tag
        h0 = html()
        check('alte Zeile ohne Uhrzeit wird gelesen', version.lesen_stand(page)['Version'] == '4.1')
        r = ver()
        z = run_git('log', '-1', '--format=%ad', '--date=format:%H:%M', alt.group(2))
        check('Uhrzeit aus dem Commit nachgetragen (gleicher Tag)', 'V4.0 | %s %s | Commit %s' % (heute, z, alt.group(2)) in html())
        check('anderer Tag: Datum bleibt, keine Uhrzeit', 'V3.0 | 01.01.2020 | Commit ' + vor.group(1) + ' |' in html())
        check('nur nachgetragen, keine neue Version', not r['Neu'] and r['Version'] == '4.1' and html() != h0)

    print('Version erst beim Zusammenführen eingetragen (Merge-Commit)')
    commit('Uhrzeit nachgetragen')
    haupt_zweig = run_git('rev-parse', '--abbrev-ref', 'HEAD')
    run_git('checkout', '-q', '-b', 'zweig')
    put('Aufgabe 1 - Bauteil', 'Aufgabe 1 - Bauteil (Zweig)')
    commit('Zweig ohne neue Version')
    run_git('checkout', '-q', haupt_zweig)
    run_git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'merge', '-q', '--no-ff', '--no-commit', 'zweig')
    r = ver('Im Merge gebaut')
    check('neue Version im Merge: V4.2', r['Version'] == '4.2' and r['Neu'])
    cm = commit('Merge zweig')
    r = ver()
    check('Commit des Merges nachgetragen (%s)' % cm, r['Commit'] == cm and r['Version'] == '4.2')
    commit('Commit eingetragen')

    print('Alte Seite ohne Anzeige im Kopf')
    h = re.sub(r'<span class="ver"[^>]*>[^<]*</span>', '', html())
    h = re.sub(r'\r?\n<!-- VERSIONEN:.*?-->', '', h, count=1, flags=re.S)
    write(h)
    r = ver('Erste Fassung mit Versionsnummer')
    check('Anzeige eingefügt, V1.0', r['Version'] == '1.0' and re.search(r'<small>Benennung<span class="ver" data-datum="[\d.]+">V1\.0</span></small>', html()))
    check('beginnt weiter mit <!doctype html>, endet mit </html>', html().startswith('<!doctype html>') and html().rstrip().endswith('</html>'))

    print('Kern in kern/: Eine Änderung dort ist eine Änderung der Seite')
    d2 = os.path.join(repo, 'Unterricht', '10', 'Test', 'BW1', 'Thema2')   # eigener Ordner: eigene Geschichte der Seite
    os.makedirs(d2)
    page2 = os.path.join(d2, 'index.html')
    kern = os.path.join(repo, 'kern', 'x.js')
    os.makedirs(os.path.dirname(kern))

    def kern_schreiben(text):
        with open(kern, 'w', encoding='utf-8', newline='') as f:
            f.write(text)

    def seite2():
        with open(page2, 'rb') as f:
            return f.read().decode('utf-8')

    def ver2(aenderung=''):
        return version.pflegen(page2, aenderung)

    def ver2_fehler():
        try:
            ver2()
        except version.VersionFehler as e:
            return str(e)
        return ''
    h = re.sub(r'<span class="ver"[^>]*>[^<]*</span>', '', html())
    h = re.sub(r'\r?\n<!-- VERSIONEN:.*?-->', '', h, count=1, flags=re.S)
    kern_schreiben('var a = 1;\n')
    with open(page2, 'wb') as f:
        f.write(h.replace('</body>', '<!-- Standardvorlage.html:scripts -->\n<script src="../../../../../kern/x.js"></script>\n'
                          '<!-- /Standardvorlage.html:scripts -->\n</body>').encode('utf-8'))
    r = ver2('Erste Fassung')
    check('neue Seite mit Kern: V1.0', r['Version'] == '1.0' and r['Neu'])
    commit('Seite mit Kern'); ver2(); commit('Commit eingetragen')
    check('nichts geändert: keine neue Version', not ver2()['Neu'])
    kern_schreiben('var a = 2;\n')
    check('nur die Kern-Datei geändert: Version verlangt', '--aenderung' in ver2_fehler())
    r = ver2('Kern geändert')
    check('Kern geändert: V1.1, keine Hauptversion', r['Version'] == '1.1' and r['Neu'] and not r['Haupt'])
    commit('Kern geändert'); ver2(); commit('Commit eingetragen')
    check('Kern unverändert: keine neue Version', not ver2()['Neu'])

    print('Ordner-Umbenennung (z. B. LF1 -> LF1-FT)')
    d2_neu = os.path.join(repo, 'Unterricht', '10', 'LF1-FT', 'BW1', 'Thema2')
    os.makedirs(os.path.dirname(d2_neu), exist_ok=True)
    run_git('mv', d2, d2_neu)
    commit('Ordner umbenannt')
    page2 = os.path.join(d2_neu, 'index.html')
    check('reine Ordner-Umbenennung ohne Inhaltsänderung: keine neue Version', not ver2()['Neu'])
    inhalt_neu = seite2().replace('Aufgabe 1 - Bauteil', 'Aufgabe 1 - Bauteil (aktualisiert)')
    with open(page2, 'wb') as f:
        f.write(inhalt_neu.encode('utf-8'))
    r = ver2('Steckbrief nach Ordner-Umbenennung')
    check('nach Ordner-Umbenennung Nebenversion V1.2 (nicht fälschlich Hauptversion)', r['Version'] == '1.2' and r['Neu'] and not r['Haupt'])

    print('Umbenennung, solange die letzte Zeile noch "Commit folgt" hat')
    cv = commit('V1.2 eingecheckt')   # Zeile "V1.2 | … | Commit folgt" ist jetzt im Repo, aber noch nicht nachgetragen
    d2_neu2 = os.path.join(repo, 'Unterricht', '10', 'LF1-FT', 'BW1', 'Thema2-neu')
    run_git('mv', d2_neu, d2_neu2)
    commit('Ordner noch einmal umbenannt')
    page2 = os.path.join(d2_neu2, 'index.html')
    r = ver2()
    check('"Commit folgt" bekommt den Commit vor der Umbenennung (%s), nicht die Umbenennung (%s)' % (cv, r['Commit']),
          r['Version'] == '1.2' and not r['Neu'] and r['Commit'] == cv)
except GitFehler as e:
    bad += 1
    print('   FEHLER Test abgebrochen, Git im Test-Repo: %s' % e)
finally:
    def _rw(func, path, _):   # Git legt schreibgeschützte Dateien an (Windows)
        os.chmod(path, 0o700)
        func(path)
    if sys.version_info >= (3, 12):
        shutil.rmtree(repo, onexc=_rw)
    else:
        shutil.rmtree(repo, onerror=_rw)

print('')
print('%d von %d Prüfungen bestanden.' % (ok, ok + bad))
sys.exit(1 if bad else 0)
