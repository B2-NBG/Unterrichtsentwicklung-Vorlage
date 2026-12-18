"""
neubeginn.test.py - prüft die Erkennung eines veralteten Klons nach einem Neubeginn der Git-Geschichte (neubeginn.py)
und was pruefen.py (--start-pull, --vor-push, Prüfung vor dem Commit) und retten.py daraus machen.
Aufruf im Projektordner (am Mac python3 statt python):  python .agents/gemeinsam/scripts/neubeginn.test.py
Arbeitet nur in einem temporären Ordner mit eigenen Git-Repos, im Projekt wird nichts geändert.
"""
import contextlib
import importlib.util
import io
import os
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
os.environ['SPIEGEL_PRUEFEN'] = '0'   # pruefen.py in Test-Repos baut nie den öffentlichen Spiegel
FEHLER = []


def modul(name):
    sys.dont_write_bytecode = True
    spec = importlib.util.spec_from_file_location(name.replace('-', '_') + '_test', os.path.join(HERE, name + '.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def pruefe(ok, text, info=''):
    print(('  ok      ' if ok else '  FEHLER  ') + text + ('' if ok or not info else '  -> %s' % str(info)[:600]))
    if not ok:
        FEHLER.append(text)


def g(cwd, *args):
    r = subprocess.run(['git', '-c', 'user.name=T', '-c', 'user.email=t@invalid', '-c', 'init.defaultBranch=main']
                       + list(args), cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    return r.returncode, r.stdout.decode('utf-8', 'replace').strip()


def schreibe(root, rel, text):
    p = os.path.join(root, *rel.split('/'))
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8', newline='') as f:
        f.write(text)


def still(fn, *args, **kw):
    aus = io.StringIO()
    with contextlib.redirect_stdout(aus):
        code = fn(*args, **kw)
    return code, aus.getvalue()


def main():
    nb = modul('neubeginn')
    pr = modul('pruefen')
    tmp = tempfile.mkdtemp(prefix='neubeginn-test-')
    try:
        nackt, wv, alt, neu = (os.path.join(tmp, n) for n in ('nackt.git', 'wv', 'alt', 'neu'))
        g(tmp, 'init', '-q', '--bare', '-b', 'main', nackt)
        g(tmp, 'clone', '-q', nackt, wv)
        g(wv, 'checkout', '-q', '-b', 'main')
        for i in range(3):
            schreibe(wv, 'a.txt', 'Stand %d\n' % i)
            schreibe(wv, 'gross/original-%d.pdf' % i, 'groß\n')
            g(wv, 'add', '-A')
            g(wv, 'commit', '-qm', 'alt %d' % i)
        g(wv, 'push', '-q', 'origin', 'main')
        g(tmp, 'clone', '-q', nackt, alt)

        print('Vor dem Neubeginn')
        pruefe(nb.befund(alt) == ('', None), 'gleiche Geschichte, keine Markierung: in Ordnung')
        pruefe(nb.eintraege('# Kommentar\nNeubeginn | abc | 01.01.2027 | Grund | mit Strich\n') ==
               [('abc', '01.01.2027', 'Grund | mit Strich')], 'Markierung wird gelesen, Kommentare nicht')

        print('Neubeginn ohne Markierung (neue Geschichte ohne gemeinsamen Vorfahren)')
        g(wv, 'checkout', '-q', '--orphan', 'neu')
        g(wv, 'rm', '-rq', '--cached', 'gross')
        shutil.rmtree(os.path.join(wv, 'gross'))
        g(wv, 'commit', '-qm', 'bereinigt')
        g(wv, 'branch', '-qM', 'main')
        g(wv, 'push', '-qf', 'origin', 'main')
        g(alt, 'fetch', '-q', 'origin', 'main')
        art, _ = nb.befund(alt)
        pruefe(art == 'fremd', 'alter Klon ohne gemeinsamen Vorfahren: fremd', art)

        print('Neubeginn mit Markierung')
        _, kopf = g(wv, 'rev-parse', 'HEAD')
        schreibe(wv, nb.DATEI, '# Kopf\nNeubeginn | %s | 15.01.2027 | Geschichte bereinigt\n' % kopf)
        g(wv, 'add', '-A')
        g(wv, 'commit', '-qm', 'Markierung')
        g(wv, 'push', '-q', 'origin', 'main')
        g(alt, 'fetch', '-q', 'origin', 'main')
        art, e = nb.befund(alt)
        pruefe(art == 'veraltet' and e[1] == '15.01.2027', 'alter Klon: veraltet', (art, e))
        zeilen = nb.meldung(art, e)
        pruefe('15.01.2027' in zeilen[0] and any('--retten' in z for z in zeilen) and any('nicht pushen' in z for z in zeilen),
               'Meldung nennt Datum, nicht pushen und --retten', zeilen)
        g(tmp, 'clone', '-q', nackt, neu)
        pruefe(nb.befund(neu)[0] == '', 'neuer Klon: in Ordnung')
        schreibe(neu, 'b.txt', 'neu\n')
        g(neu, 'add', '-A')
        g(neu, 'commit', '-qm', 'Arbeit im neuen Klon')
        pruefe(nb.befund(neu)[0] == '' and nb.befund(neu, 'HEAD', 'HEAD')[0] == '',
               'neuer Klon mit eigenem Commit: in Ordnung, auch aus Sicht von GitHub')

        print('Pre-Push-Hook (--vor-push)')
        _, alt_kopf = g(alt, 'rev-parse', 'HEAD')
        code, aus = still(nb.vor_push, alt, ['refs/heads/main %s refs/heads/main %s' % (alt_kopf, '0' * 40)])
        pruefe(code == 1 and 'abgebrochen' in aus, 'Push aus dem alten Klon wird abgewiesen', aus)
        _, neu_kopf = g(neu, 'rev-parse', 'HEAD')
        code, aus = still(nb.vor_push, neu, ['refs/heads/main %s refs/heads/main %s' % (neu_kopf, '0' * 40)])
        pruefe(code == 0 and aus == '', 'Push aus dem neuen Klon geht durch', aus)
        code, _ = still(nb.vor_push, neu, ['(delete) %s refs/heads/x %s' % ('0' * 40, neu_kopf)])
        pruefe(code == 0, 'Löschen eines Branches (SHA 000…) prüft nur HEAD')

        print('Alte Geschichte eingemischt')
        g(alt, 'merge', '-q', '--allow-unrelated-histories', '-m', 'zusammen', 'origin/main')
        art, _ = nb.befund(alt)
        pruefe(art == 'eingemischt', 'nach Merge mit --allow-unrelated-histories: eingemischt', art)
        art, _ = nb.befund(alt, 'HEAD', 'HEAD')
        pruefe(art == 'eingemischt', 'so sieht es auch GitHub nach dem Push', art)
        meldung_gh = nb.meldung(art, None, auf_github=True)
        pruefe('nichts zugestellt' in meldung_gh[0] and 'Werkzeug-Verantwortliche' in meldung_gh[0], 'Meldung auf GitHub', meldung_gh)
        g(alt, 'reset', '-q', '--hard', alt_kopf)

        print('--start-pull im alten Klon')
        pr.ROOT = alt
        schreibe(alt, 'a.txt', 'Stand 2\n')
        code, aus = still(pr.start_pull, hook='claude')
        pruefe(code == 0 and 'Veralteter Klon' in aus and 'An die KI' in aus and g(alt, 'rev-parse', 'HEAD')[1] == alt_kopf,
               'Hook: nichts geholt, Warnung an Lehrkraft und KI, Rückgabe 0', aus)
        code, aus = still(pr.start_pull)
        pruefe(code == 1 and 'Veralteter Klon' in aus, 'VS Code beim Öffnen: Rückgabe 1 mit Warnung', aus)
        pr.ROOT = neu
        code, aus = still(pr.start_pull, hook='claude')
        pruefe(code == 0 and 'Veralteter Klon' not in aus, 'neuer Klon: --start-pull wie immer', aus)

        print('Pre-Push-Hook einrichten')
        schreibe(neu, nb.HOOKS + '/pre-push', '#!/bin/sh\nexit 0\n')
        pruefe(nb.hooks_einrichten(neu) == '' and g(neu, 'config', '--get', 'core.hooksPath')[1] == nb.HOOKS,
               'core.hooksPath wird gesetzt')
        g(neu, 'config', 'core.hooksPath', 'eigene-hooks')
        pruefe('eigene-hooks' in nb.hooks_einrichten(neu) and g(neu, 'config', '--get', 'core.hooksPath')[1] == 'eigene-hooks',
               'ein eigenes core.hooksPath wird nie überschrieben')

        print('--retten im alten Klon: nur sichern, nichts zurücksetzen')
        schreibe(alt, 'eigen/Entwurf.md', 'meine Arbeit\n')
        g(alt, 'add', '-A')
        g(alt, 'commit', '-qm', 'eigener Commit, nie gepusht')
        _, eigener_kopf = g(alt, 'rev-parse', 'HEAD')
        schreibe(alt, 'a.txt', 'nicht committet\n')
        rt = modul('retten')
        code, aus = still(rt.retten, alt)
        ordner = [d for d in os.listdir(os.path.join(alt, 'NurLokal')) if d.startswith('alte-arbeit-')] \
            if os.path.isdir(os.path.join(alt, 'NurLokal')) else []
        dateien = os.path.join(alt, 'NurLokal', ordner[0], 'dateien') if ordner else ''
        pruefe(code == 0 and ordner and os.path.isfile(os.path.join(dateien, 'eigen', 'Entwurf.md'))
               and os.path.isfile(os.path.join(dateien, 'a.txt')) and not os.path.exists(os.path.join(dateien, 'gross')),
               'eigener Commit und nicht Committetes gesichert, die alte Geschichte nicht', aus)
        pruefe(g(alt, 'rev-parse', 'HEAD')[1] == eigener_kopf and open(os.path.join(alt, 'a.txt'), encoding='utf-8').read() == 'nicht committet\n',
               'am Git-Stand und im Arbeitsbaum wird nichts geändert')
        pruefe('neu klonen' in aus, 'Hinweis: neu klonen', aus)

        print('Teilweise Bereinigung (gemeinsamer Anfang bleibt)')
        nackt2, wv2, alt2 = (os.path.join(tmp, n) for n in ('nackt2.git', 'wv2', 'alt2'))
        g(tmp, 'init', '-q', '--bare', '-b', 'main', nackt2)
        g(tmp, 'clone', '-q', nackt2, wv2)
        g(wv2, 'checkout', '-q', '-b', 'main')
        schreibe(wv2, 'a.txt', 'Anfang\n')
        g(wv2, 'add', '-A')
        g(wv2, 'commit', '-qm', 'Anfang')
        _, anfang = g(wv2, 'rev-parse', 'HEAD')
        schreibe(wv2, 'gross.pdf', 'groß\n')
        g(wv2, 'add', '-A')
        g(wv2, 'commit', '-qm', 'groß')
        g(wv2, 'push', '-q', 'origin', 'main')
        g(tmp, 'clone', '-q', nackt2, alt2)
        g(wv2, 'reset', '-q', '--hard', anfang)
        schreibe(wv2, 'c.txt', 'ohne groß\n')
        g(wv2, 'add', '-A')
        g(wv2, 'commit', '-qm', 'bereinigt')
        _, kopf2 = g(wv2, 'rev-parse', 'HEAD')
        schreibe(wv2, nb.DATEI, 'Neubeginn | %s | 16.01.2027 | Probe\n' % kopf2)
        g(wv2, 'add', '-A')
        g(wv2, 'commit', '-qm', 'Markierung')
        g(wv2, 'push', '-qf', 'origin', 'main')
        g(alt2, 'fetch', '-q', 'origin', 'main')
        pruefe(nb.befund(alt2)[0] == 'veraltet', 'gemeinsamer Anfang, aber Neubeginn fehlt: veraltet')
        g(alt2, 'rebase', '-q', 'origin/main')
        art, _ = nb.befund(alt2)
        pruefe(art == '', 'nach git pull --rebase sieht die Geschichte gültig aus (das fängt das Ruleset "Schutz: Entfernt")', art)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    print()
    if FEHLER:
        print('%d Prüfung(en) fehlgeschlagen.' % len(FEHLER))
        return 1
    print('Alles bestanden.')
    return 0


if __name__ == '__main__':
    sys.path.insert(0, HERE)
    import profil
    profil.utf8_ausgabe()
    sys.exit(main())
