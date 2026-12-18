"""
neubeginn.py - erkennt einen veralteten Klon nach einem Neubeginn der Git-Geschichte (Bereinigung mit git filter-repo
und Force-Push durch Werkzeug-Verantwortliche, schutz-admin.md "Neubeginn der Geschichte").

Die Markierung steht in .agents/gemeinsam/data/neubeginn.txt, Zeilen "Neubeginn | <Commit> | <TT.MM.JJJJ> | <Grund>".
<Commit> ist der Kopf, der nach der Bereinigung mit Zwang gepusht wurde: Jeder neue Klon enthält ihn, kein alter.
Gelesen wird immer die Fassung auf GitHub (origin/main nach dem Abruf), nie die im eigenen Ordner: So erkennt auch ein
alter Klon den Neubeginn, sobald er abgerufen hat.

Befunde (befund):
  'veraltet'     Der Neubeginn-Commit fehlt in der eigenen Geschichte: Klon von vor dem Neubeginn.
  'eingemischt'  Der Neubeginn-Commit ist da, aber auch Commits, die nicht von ihm abstammen (alte Geschichte nach
                 git pull, merge oder --allow-unrelated-histories hereingeholt).
  'fremd'        Ohne Markierung: eigene Geschichte und GitHub haben keinen gemeinsamen Vorfahren.
Genutzt von pruefen.py (vor dem Commit, auf GitHub, --start-pull, --vor-push für den Pre-Push-Hook) und retten.py.
Nur Python-Standardbibliothek (Windows, Mac, GitHub).
"""
import os
import subprocess

DATEI = '.agents/gemeinsam/data/neubeginn.txt'
HOOKS = '.agents/gemeinsam/hooks'   # core.hooksPath: pre-push ruft pruefen.py --vor-push
DOKU = '.agents/gemeinsam/regeln/einrichtung.md, Abschnitt "Neu klonen nach einem Neubeginn"'


def _git(root, *args, timeout=60):
    try:
        r = subprocess.run(['git', '-c', 'core.quotePath=false'] + list(args), cwd=root, timeout=timeout,
                           stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                           env=dict(os.environ, GIT_TERMINAL_PROMPT='0', GCM_INTERACTIVE='never'))
    except (OSError, subprocess.TimeoutExpired):
        return None, ''
    return r.returncode, r.stdout.decode('utf-8', 'replace').strip()


def eintraege(text):
    """[(Commit, Datum, Grund)] aus dem Text von neubeginn.txt, ältester zuerst."""
    liste = []
    for z in text.splitlines():
        t = [x.strip() for x in z.split('|')]
        if not z.lstrip().startswith('#') and len(t) >= 2 and t[0].lower() == 'neubeginn' and t[1]:
            liste.append((t[1], t[2] if len(t) > 2 else '', ' | '.join(t[3:]) if len(t) > 3 else ''))
    return liste


def eintrag(root, ref):
    """Neuester Eintrag (Commit, Datum, Grund) in der Fassung von ref, sonst None."""
    code, text = _git(root, 'show', '%s:%s' % (ref, DATEI))
    liste = eintraege(text) if code == 0 else []
    return liste[-1] if liste else None


def _vorhanden(root, ref):
    return _git(root, 'rev-parse', '--verify', '-q', ref + '^{commit}')[0] == 0


def befund(root, kopf='HEAD', ref='origin/main'):
    """(Befund, Eintrag): Befund '' (in Ordnung), 'veraltet', 'eingemischt' oder 'fremd'; Eintrag aus eintrag() oder None.
    kopf: der eigene Stand; ref: der Stand auf GitHub (auf GitHub selbst: ref = kopf)."""
    if not _vorhanden(root, kopf) or not _vorhanden(root, ref):
        return '', None
    e = eintrag(root, ref)
    if e:
        commit = e[0]
        if not _vorhanden(root, commit):   # flacher Klon oder Tippfehler in der Markierung: nicht entscheidbar
            return ('veraltet', e) if ref != kopf and _git(root, 'merge-base', kopf, ref)[0] != 0 else ('', e)
        if _git(root, 'merge-base', '--is-ancestor', commit, kopf)[0] != 0:
            return 'veraltet', e
        _, alle = _git(root, 'rev-list', '%s..%s' % (commit, kopf))
        _, neu = _git(root, 'rev-list', '--ancestry-path', '%s..%s' % (commit, kopf))
        if set(alle.split()) - set(neu.split()):
            return 'eingemischt', e
        return '', e
    if ref != kopf and _git(root, 'merge-base', kopf, ref)[0] != 0:
        return 'fremd', None
    return '', None


def meldung(art, e, auf_github=False):
    """Zeilen für Lehrkraft und KI zu einem Befund ('' -> [])."""
    if not art:
        return []
    wann = ('am %s' % e[1] if e and e[1] else '') + (' (%s)' % e[2] if e and e[2] else '')
    if auf_github:
        return ['FEHLER: Dieser Push bringt Commits aus der alten Git-Geschichte zurück (vor dem Neubeginn %s). '
                'Es wird nichts zugestellt. Werkzeug-Verantwortliche: main auf den letzten Stand vor diesem Push '
                'zurücksetzen (schutz-admin.md, "Neubeginn der Geschichte") und die Person bitten, neu zu klonen.' % wann.strip()]
    grund = {'veraltet': 'Die Git-Geschichte auf GitHub wurde neu aufgesetzt (Neubeginn %s), dieser Ordner ist ein '
                         'Klon von vorher.' % wann.strip(),
             'eingemischt': 'Dieser Ordner enthält Commits aus der alten Git-Geschichte (vor dem Neubeginn %s), '
                            'z. B. nach git pull oder git merge.' % wann.strip(),
             'fremd': 'Die Git-Geschichte dieses Ordners und die auf GitHub haben nichts gemeinsam (vermutlich wurde '
                      'die Geschichte auf GitHub neu aufgesetzt).'}[art]
    return ['FEHLER: Veralteter Klon. ' + grund,
            '  Nicht committen, nicht pushen, kein git pull, rebase oder merge: Sonst kämen gelöschte Dateien zurück.',
            '  Was tun: 1. Eigene Arbeit sichern: python .agents/gemeinsam/scripts/pruefen.py --retten',
            '  (legt sie nach NurLokal/alte-arbeit-…/, ändert am Git-Stand nichts). 2. Den Ordner umbenennen und neu klonen.',
            '  3. Die gesicherten Dateien in den neuen Klon kopieren und die KI prüfen und committen lassen.',
            '  Anleitung: ' + DOKU + '.']


def hooks_einrichten(root):
    """Setzt core.hooksPath auf HOOKS (Pre-Push-Hook), wenn es noch nicht gesetzt ist. Rückgabe: Hinweis oder ''.
    Ein anders gesetztes core.hooksPath wird nie überschrieben."""
    if not os.path.isfile(os.path.join(root, *HOOKS.split('/'), 'pre-push')):
        return ''
    code, wert = _git(root, 'config', '--local', '--get', 'core.hooksPath')
    if code == 0 and wert.replace('\\', '/').rstrip('/') == HOOKS:
        return ''
    if code == 0 and wert:
        return ('Hinweis: core.hooksPath ist auf "%s" gesetzt, der Pre-Push-Hook des Projekts (%s/pre-push) läuft '
                'deshalb nicht.' % (wert, HOOKS))
    if _git(root, 'config', '--local', 'core.hooksPath', HOOKS)[0] != 0:
        return 'Hinweis: Der Pre-Push-Hook des Projekts ließ sich nicht einrichten (git config core.hooksPath).'
    return ''


def vor_push(root, zeilen_stdin):
    """Für den Pre-Push-Hook: ruft den Stand von GitHub ab und weist den Push aus einem veralteten Klon ab.
    zeilen_stdin: die Zeilen, die Git dem Hook übergibt ("<lokaler Ref> <SHA> <entfernter Ref> <SHA>").
    Rückgabe 1 = Push abweisen. Offline: Prüfung mit dem zuletzt abgerufenen Stand."""
    _git(root, 'fetch', '--quiet', 'origin', 'main', timeout=20)
    koepfe = []
    for z in zeilen_stdin:
        t = z.split()
        if len(t) >= 2 and t[1].strip('0'):
            koepfe.append(t[1])
    for kopf in koepfe or ['HEAD']:
        art, e = befund(root, kopf)
        if art:
            print('\n'.join(meldung(art, e) + ['  Der Push wurde abgebrochen (Pre-Push-Hook des Projekts).']))
            return 1
    return 0
