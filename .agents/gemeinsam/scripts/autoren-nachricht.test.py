"""
autoren-nachricht.test.py - prüft autoren-nachricht.py ohne echte GitHub-Anfrage und ohne gespeicherte Zugangsdaten:
Repo- und Empfänger-Ermittlung, Titel-/Text-Validierung, Datenschutz über personendaten.py, Vorschau als Standard,
Eingabe über --text/--datei/stdin sowie Senden und Fehlerfälle mit Mock-API.
Aufruf im Projektordner (am Mac python3 statt python):  python .agents/gemeinsam/scripts/autoren-nachricht.test.py
Arbeitet nur im Speicher und in einem temporären Ordner, im Projekt wird nichts geändert.
"""
import contextlib
import importlib.util
import io
import json
import os
import shutil
import sys
import tempfile
import urllib.error
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
FEHLER = []
AT = '@'   # Adressen und Telefonnummern werden zusammengesetzt (personendaten.py / Spiegel-Leckprüfung)
TEL = 'Tel'


def modul():
    sys.dont_write_bytecode = True
    spec = importlib.util.spec_from_file_location('autoren_nachricht_test', os.path.join(HERE, 'autoren-nachricht.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def pruefe(ok, text, info=''):
    print(('  ok      ' if ok else '  FEHLER  ') + text + ('' if ok or not info else '  -> %s' % str(info)[:600]))
    if not ok:
        FEHLER.append(text)


def lauf(fn, *args, stdin_text=None, stdin_tty=True, **kwargs):
    aus, err = io.StringIO(), io.StringIO()
    alt_stdin = sys.stdin

    class StdinMock(io.StringIO):
        def isatty(self):
            return stdin_tty

    try:
        if stdin_text is not None or not stdin_tty:
            sys.stdin = StdinMock(stdin_text or '')
        with contextlib.redirect_stdout(aus), contextlib.redirect_stderr(err):
            code = fn(*args, **kwargs)
    finally:
        sys.stdin = alt_stdin
    return code, aus.getvalue(), err.getvalue()


def main():
    m = modul()
    alt_git = m.schutz.git
    alt_zugang = m.zugang
    alt_api = m.api
    alt_auf_gh = m.schutz.AUF_GITHUB
    alt_urlopen = urllib.request.urlopen
    alt_gh_repo = os.environ.get('GITHUB_REPOSITORY')

    def env_repo(wert=None):
        if wert is None:
            os.environ.pop('GITHUB_REPOSITORY', None)
        else:
            os.environ['GITHUB_REPOSITORY'] = wert

    def sperre_netz(*_a, **_kw):
        raise AssertionError('Im Offline-Test darf kein echter Netzwerkzugriff passieren')

    urllib.request.urlopen = sperre_netz
    m.schutz.AUF_GITHUB = False

    try:
        print('Repo und Empfänger')
        env_repo(None)
        m.schutz.git = lambda *args: (0, 'https://github.com/musterschule/unterricht.git\n')
        r = m.repo_name()
        pruefe(r == 'musterschule/unterricht' and m.empfaenger(r) == '@musterschule/material-autor-innen',
               'HTTPS origin ergibt Organisation und festes Team', r)

        m.schutz.git = lambda *args: (0, 'git' + AT + 'github.com:beispiel-org/werkzeug-repo.git\n')
        r = m.repo_name()
        pruefe(r == 'beispiel-org/werkzeug-repo' and m.empfaenger(r) == '@beispiel-org/material-autor-innen',
               'SSH origin ergibt Organisation und festes Team', r)

        m.schutz.git = lambda *args: (0, 'ssh://git' + AT + 'github.com/schule-a/kurs/\n')
        pruefe(m.repo_name() == 'schule-a/kurs', 'SSH-URL mit Schrägstrich am Ende erkannt')

        env_repo('umgebung-org/repo')
        pruefe(m.repo_name() == 'umgebung-org/repo', 'GITHUB_REPOSITORY greift ohne --repo')
        pruefe(m.repo_name('probe-org/ziel') == 'probe-org/ziel', '--repo überschreibt origin und Umgebung')

        env_repo(None)
        for url in ('https://example.invalid/org/repo.git', '', 'kaputt'):
            m.schutz.git = lambda *args, u=url: (0, u)
            try:
                m.repo_name()
                pruefe(False, 'ungültiges origin muss Fehler auslösen: %r' % url)
            except m.Fehler:
                pruefe(True, 'ungültiges origin abgewiesen: %r' % url)

        try:
            m.repo_name('nur-ein-teil')
            pruefe(False, 'ungültiges --repo muss Fehler auslösen')
        except m.Fehler:
            pruefe(True, 'ungültiges --repo abgewiesen')

        print('Nachricht bauen und validieren')
        titel, body, ziel = m.nachricht_bauen('  Neues im Lernfeld 1  ', 'Erster Satz.\r\nZweiter Satz.\r\n', 'musterschule/unterricht')
        pruefe(titel == 'Neues im Lernfeld 1' and ziel == '@musterschule/material-autor-innen'
               and body == 'An @musterschule/material-autor-innen\n\nErster Satz.\nZweiter Satz.',
               'Team-Erwähnung wird vorangestellt und Zeilenenden normalisiert', body)

        _, body_schon, _ = m.nachricht_bauen('Hinweis', 'Hallo @MusterSchule/Material-Autor-Innen,\nalles neu.', 'musterschule/unterricht')
        pruefe(body_schon.lower().count('material-autor-innen') == 1 and not body_schon.startswith('An @'),
               'vorhandene Team-Erwähnung (auch groß/klein) wird nicht verdoppelt', body_schon)

        _, body_teil, _ = m.nachricht_bauen('Hinweis', 'Siehe @musterschule/material-autor-innen-archiv', 'musterschule/unterricht')
        pruefe(body_teil.startswith('An @musterschule/material-autor-innen\n\n'),
               'ähnlicher Name zählt nicht als vorhandene Erwähnung', body_teil)

        for bad_titel, bad_text, label in (
                ('', 'Text', 'leerer Titel'),
                ('   ', 'Text', 'Titel nur Leerzeichen'),
                ('Zeile 1\nZeile 2', 'Text', 'mehrzeiliger Titel (LF)'),
                ('Zeile 1\rZeile 2', 'Text', 'mehrzeiliger Titel (CR)'),
                ('X' * 257, 'Text', 'zu langer Titel (> 256 Zeichen)'),
                ('Titel', '   \n\t ', 'leerer Text')):
            try:
                m.nachricht_bauen(bad_titel, bad_text, 'musterschule/unterricht')
                pruefe(False, 'erwarteter Fehler bei: ' + label)
            except m.Fehler:
                pruefe(True, 'abgewiesen: ' + label)

        print('Datenschutz über personendaten.py')
        f, w = m.datenschutz_pruefen('Update Block 2', 'An @musterschule/material-autor-innen\n\nBeispiel: lea' + AT + 'example.org')
        pruefe(not f and not w, 'sauberer Text mit Team-Erwähnung und example.org ohne Befund', (f, w))

        f, _ = m.datenschutz_pruefen('Update', 'Bitte an max' + AT + 'echte-schule.de schreiben.')
        pruefe(len(f) == 1 and f[0].startswith('Text: '), 'Mail-Adresse im Text ist Datenschutz-Fehler', f)

        f, _ = m.datenschutz_pruefen('Frage von max' + AT + 'echte-schule.de', 'Kurzer Hinweis.')
        pruefe(len(f) == 1 and f[0].startswith('Titel: '), 'Mail-Adresse im Titel ist Datenschutz-Fehler', f)

        _, w = m.datenschutz_pruefen('Hinweis', 'Rückruf unter ' + TEL + '. 0911 4711-22')
        pruefe(len(w) == 1 and w[0].startswith('Text: '), 'Telefonnummer erzeugt Warnung', w)

        print('Standardmodus --vorschau und Eingabequellen')
        m.schutz.git = lambda *args: (0, 'https://github.com/musterschule/unterricht.git\n')
        aufrufe = []
        m.zugang = lambda: (aufrufe.append('zugang') or 'geheim-token-123')
        m.api = lambda *a, **kw: (aufrufe.append(('api', a)) or (201, {}))

        code, aus, err = lauf(m.main, ['--titel', 'Neuer Baustein', '--text', 'Drei Übungen ergänzt.'])
        pruefe(code == 0 and not aufrufe and '=== VORSCHAU (noch nicht gesendet) ===' in aus
               and 'Repo:      musterschule/unterricht' in aus
               and 'Label:     changelog' in aus
               and 'Empfänger: @musterschule/material-autor-innen' in aus
               and 'Titel:     Neuer Baustein' in aus
               and 'An @musterschule/material-autor-innen\n\nDrei Übungen ergänzt.' in aus,
               'Standardaufruf ohne --senden zeigt vollständige Vorschau und ruft weder zugang noch api auf', (code, aus, aufrufe))

        code, aus, _ = lauf(m.main, ['--titel', 'Telefon-Hinweis', '--text', TEL + '. 0911 4711-22', '--vorschau'])
        pruefe(code == 0 and 'WARNUNG:' in aus and not aufrufe, '--vorschau meldet Warnung und beendet mit 0', (code, aus))

        code, aus, _ = lauf(m.main, ['--titel', 'Leck', '--text', 'Kontakt: lea' + AT + 'firma-xy.de'])
        pruefe(code == 1 and 'FEHLER:' in aus and 'Senden gesperrt' in aus and not aufrufe,
               '--vorschau sperrt bei Datenschutz-Fehler (Exit 1)', (code, aus))

        tmp = tempfile.mkdtemp(prefix='autoren-nachricht-test-')
        try:
            datei = os.path.join(tmp, 'nachricht.txt')
            with open(datei, 'wb') as fh:
                fh.write(('\ufeffZeile 1: Übung\r\nZeile 2: für äöüß\n').encode('utf-8'))
            code, aus, _ = lauf(m.main, ['--titel', 'Aus Datei', '--datei', datei])
            pruefe(code == 0 and 'Zeile 1: Übung\nZeile 2: für äöüß' in aus and '\ufeff' not in aus,
                   '--datei liest UTF-8 mit BOM und Umlauten sauber', (code, aus))
        finally:
            shutil.rmtree(tmp, ignore_errors=True)

        code, aus, _ = lauf(m.main, ['--titel', 'Per Stdin', '--datei', '-'], stdin_text='Text über Pipe\n')
        pruefe(code == 0 and 'Text über Pipe' in aus, '--datei - liest von Standardeingabe', (code, aus))

        code, aus, _ = lauf(m.main, ['--titel', 'Auto Stdin'], stdin_text='Direkt gepipet\n', stdin_tty=False)
        pruefe(code == 0 and 'Direkt gepipet' in aus, 'Standardeingabe ohne Flag greift bei Pipe', (code, aus))

        code, aus, _ = lauf(m.main, ['--titel', 'Ohne Text'], stdin_tty=True)
        pruefe(code == 1 and 'FEHLER:' in aus, 'fehlender Text wird sauber abgewiesen', (code, aus))

        print('Senden (Mock-API)')
        geheim = 'ghp_SUPER_GEHEIM_TOKEN_NICHT_AUSGEBEN'
        aufrufe.clear()
        code, aus, err = lauf(m.main, ['--titel', 'Datenschutz', '--text', 'Mail: lea' + AT + 'firma-xy.de', '--senden'])
        pruefe(code == 1 and not aufrufe and 'Senden wegen Datenschutz-Befund gesperrt' in aus,
               '--senden bricht bei Datenschutz-Fehler vor zugang() und api() ab', (code, aus, aufrufe))

        m.zugang = lambda: geheim

        def fake_api(methode, pfad, token, daten=None):
            aufrufe.append((methode, pfad, token, daten))
            return 201, {'html_url': 'https://github.com/musterschule/unterricht/issues/42', 'labels': [{'name': 'changelog'}]}

        m.api = fake_api
        code, aus, err = lauf(m.main, ['--titel', 'Release 12', '--text', 'Zwei neue Lernpakete.', '--senden'])
        pruefe(code == 0 and len(aufrufe) == 1
               and aufrufe[0][:3] == ('POST', '/repos/musterschule/unterricht/issues', geheim)
               and aufrufe[0][3] == {'title': 'Release 12', 'body': 'An @musterschule/material-autor-innen\n\nZwei neue Lernpakete.', 'labels': ['changelog']}
               and 'state' not in aufrufe[0][3]
               and 'https://github.com/musterschule/unterricht/issues/42' in aus
               and geheim not in aus and geheim not in err,
               '--senden legt offenes Issue mit Label changelog an, gibt URL aus und verbirgt Token', (code, aufrufe, aus))

        m.api = lambda *a, **kw: (201, {'html_url': 'https://github.com/musterschule/unterricht/issues/43', 'labels': []})
        code, aus, _ = lauf(m.main, ['--titel', 'Ohne Label', '--text', 'Text.', '--senden'])
        pruefe(code == 0 and 'issues/43' in aus and 'Label "changelog" wurde von GitHub nicht gesetzt' in aus,
               'fehlende Label-Bestätigung von GitHub erzeugt klaren Hinweis', (code, aus))

        for status, antwort, erwartet in (
                (403, {'message': 'Forbidden'}, 'Status 403 Forbidden'),
                (410, {'message': 'Issues are disabled'}, 'Issues sind in diesem Repo deaktiviert'),
                (0, None, 'keine Verbindung zu GitHub')):
            m.api = lambda *a, s=status, r=antwort, **kw: (s, r)
            code, aus, err = lauf(m.main, ['--titel', 'Fehlerfall', '--text', 'Text.', '--senden'])
            pruefe(code == 1 and erwartet in aus and geheim not in aus and geheim not in err,
                   'API-Fehler %s wird sauber gemeldet ohne Token zu zeigen' % status, (code, aus))

        m.zugang = lambda: ''
        code, aus, _ = lauf(m.main, ['--titel', 'Ohne Token', '--text', 'Text.', '--senden'])
        pruefe(code == 1 and 'Keine gespeicherte Git-Anmeldung' in aus, 'fehlender Zugang wird gemeldet', (code, aus))

        m.schutz.AUF_GITHUB = True
        aufrufe.clear()
        m.zugang = lambda: (aufrufe.append('zugang') or geheim)
        code, aus, _ = lauf(m.main, ['--titel', 'Im Workflow', '--text', 'Text.', '--senden'])
        pruefe(code == 1 and not aufrufe and 'nur am Rechner' in aus, '--senden im Workflow verweigert', (code, aus))
        m.schutz.AUF_GITHUB = False

        print('API-Hilfsfunktion (Mock urlopen)')
        m.api = alt_api
        anfragen = []

        class FakeResp:
            status = 201

            def __enter__(self):
                return self

            def __exit__(self, *a):
                return False

            def read(self):
                return json.dumps({'html_url': 'https://github.com/a/b/issues/1'}).encode('utf-8')

        def fake_urlopen(req, timeout=0):
            anfragen.append((req.full_url, req.get_method(), {k.lower(): v for k, v in req.header_items()}, req.data))
            return FakeResp()

        urllib.request.urlopen = fake_urlopen
        st, ans = m.api('POST', '/repos/a/b/issues', geheim, {'title': 'T', 'body': 'B', 'labels': ['changelog']})
        pruefe(st == 201 and ans == {'html_url': 'https://github.com/a/b/issues/1'}
               and anfragen[0][0] == 'https://api.github.com/repos/a/b/issues'
               and anfragen[0][1] == 'POST'
               and anfragen[0][2].get('authorization') == 'Bearer ' + geheim
               and anfragen[0][2].get('accept') == 'application/vnd.github+json'
               and 'application/json' in anfragen[0][2].get('content-type', '')
               and json.loads(anfragen[0][3].decode('utf-8'))['labels'] == ['changelog'],
               'api() sendet korrekte URL, Header und JSON-Nutzlast', (st, ans, anfragen))

        def fake_http_err(req, timeout=0):
            raise urllib.error.HTTPError(
                req.full_url, 422, 'Unprocessable', {},
                io.BytesIO(json.dumps({'message': 'Validation Failed'}).encode('utf-8')))

        urllib.request.urlopen = fake_http_err
        st, ans = m.api('POST', '/repos/a/b/issues', geheim, {'title': 'T'})
        pruefe(st == 422 and ans == {'message': 'Validation Failed'}, 'api() liest JSON bei HTTPError', (st, ans))

        def fake_net_err(req, timeout=0):
            raise OSError('offline')

        urllib.request.urlopen = fake_net_err
        pruefe(m.api('POST', '/repos/a/b/issues', geheim, {'title': 'T'}) == (0, None), 'api() liefert (0, None) bei Netzfehler')
    finally:
        m.schutz.git = alt_git
        m.zugang = alt_zugang
        m.api = alt_api
        m.schutz.AUF_GITHUB = alt_auf_gh
        urllib.request.urlopen = alt_urlopen
        env_repo(alt_gh_repo)

    print('%s: %d Fehler' % ('BESTANDEN' if not FEHLER else 'NICHT BESTANDEN', len(FEHLER)))
    return 1 if FEHLER else 0


if __name__ == '__main__':
    sys.exit(main())
