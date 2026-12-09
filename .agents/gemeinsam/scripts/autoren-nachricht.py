"""
autoren-nachricht.py - stellt ein selbst geschriebenes Changelog oder eine Nachricht als GitHub-Issue an alle
Autorinnen und Autoren zu (Team material-autor-innen der GitHub-Organisation aus origin, Label "changelog").

Aufruf im Projektordner (am Mac python3 statt python):
  python .agents/gemeinsam/scripts/autoren-nachricht.py --titel "<Titel>" --text "<Text>"
  python .agents/gemeinsam/scripts/autoren-nachricht.py --titel "<Titel>" --datei "<Pfad>"
      Zeigt die vollständige Vorschau (Repo, Empfänger, Label, Titel, Text) und prüft Datenschutz über personendaten.py.
      Sendet nichts (Standard: --vorschau).
  python .agents/gemeinsam/scripts/autoren-nachricht.py --titel "<Titel>" --datei "<Pfad>" --senden
      Legt nach erneuter Datenschutzprüfung das offene GitHub-Issue mit Label "changelog" per REST-API an und gibt
      die Issue-URL aus. Erst nach ausdrücklichem Ja der Lehrkraft aufrufen.
  --datei -             Text von der Standardeingabe lesen.
  --repo <owner/name>   anderes Repo (Probe), sonst das Repo aus origin.

Nur Python-Standardbibliothek (Windows, Mac). Nutzt GitHub-Anmeldung und Repo-Ermittlung wie schutz.py und
schutz-github.py; Zugangsdaten werden nie ausgegeben oder gespeichert.
"""
import argparse
import importlib.util
import json
import os
import re
import sys
import urllib.error
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
TEAM_EMPFAENGER = 'material-autor-innen'
LABEL = 'changelog'
TITEL_MAX = 256
RX_REPO = re.compile(r'[\w.-]+/[\w.-]+')
RX_ORIGIN = re.compile(r'github\.com[:/]+([^/\s]+/[^/\s]+?)(?:\.git)?/?\s*$', re.I)


class Fehler(Exception):
    pass


def _modul(name, pfad):
    sys.dont_write_bytecode = True
    spec = importlib.util.spec_from_file_location(name, pfad)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


schutz = _modul('schutz', os.path.join(HERE, 'schutz.py'))
personendaten = _modul('personendaten', os.path.join(HERE, 'personendaten.py'))


def repo_name(angabe=None):
    """owner/name: aus --repo, auf GitHub aus der Umgebung, sonst aus der Adresse von origin."""
    name = (angabe or os.environ.get('GITHUB_REPOSITORY', '')).strip()
    if not name:
        m = RX_ORIGIN.search(schutz.git('remote', 'get-url', 'origin')[1])
        name = m.group(1) if m else ''
    if not RX_REPO.fullmatch(name):
        raise Fehler('Das Repo auf GitHub ist nicht zu erkennen (--repo <owner/name> angeben).')
    return name


def organisation(repo):
    """GitHub-Organisation bzw. Eigentümer aus owner/name."""
    return repo.split('/', 1)[0]


def empfaenger(repo):
    """Fester Empfänger: immer nur das Team material-autor-innen der Organisation."""
    return '@%s/%s' % (organisation(repo), TEAM_EMPFAENGER)


def zugang():
    """Gespeicherte GitHub-Anmeldung vom Rechner (wie schutz.py). '' wenn keine da ist; wird nie ausgegeben."""
    return schutz._anmeldung()


def nachricht_bauen(titel, text, repo):
    """Prüft Titel und Text und stellt bei Bedarf die Team-Erwähnung voran. Rückgabe: (Titel, Body, Empfänger)."""
    if '\n' in titel or '\r' in titel:
        raise Fehler('Der Titel darf nur eine Zeile haben.')
    titel = titel.strip()
    if not titel:
        raise Fehler('Der Titel ist leer.')
    if len(titel) > TITEL_MAX:
        raise Fehler('Der Titel ist zu lang (%d Zeichen, höchstens %d).' % (len(titel), TITEL_MAX))
    text = text.replace('\r\n', '\n').replace('\r', '\n').strip()
    if not text:
        raise Fehler('Der Nachrichtentext ist leer.')
    ziel = empfaenger(repo)
    rx_ziel = re.compile(r'(?i)(?<![\w.%+-])' + re.escape(ziel) + r'(?![\w-])')
    body = text if rx_ziel.search(text) else 'An %s\n\n%s' % (ziel, text)
    return titel, body, ziel


def datenschutz_pruefen(titel, text):
    """Prüft Titel und Text über personendaten.py: ([Fehler], [Warnungen])."""
    fehler, warnungen = [], []
    for bereich, inhalt in (('Titel', titel), ('Text', text)):
        f, w = personendaten.text_funde(inhalt)
        fehler.extend('%s: %s' % (bereich, x) for x in f)
        warnungen.extend('%s: %s' % (bereich, x) for x in w)
    return fehler, warnungen


def api(methode, pfad, token, daten=None):
    """Anfrage an die GitHub-API: (Status, Antwort). Status 0 = keine Verbindung. Der Zugang wird nie ausgegeben."""
    koepfe = {
        'Authorization': 'Bearer ' + token,
        'Accept': 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'autoren-nachricht.py',
    }
    nutzlast = None
    if daten is not None:
        nutzlast = json.dumps(daten).encode('utf-8')
        koepfe['Content-Type'] = 'application/json; charset=utf-8'
    anfrage = urllib.request.Request('https://api.github.com' + pfad, method=methode, data=nutzlast, headers=koepfe)
    try:
        with urllib.request.urlopen(anfrage, timeout=30) as r:
            text = r.read().decode('utf-8', 'replace')
            return r.status, json.loads(text) if text.strip() else None
    except urllib.error.HTTPError as e:
        try:
            return e.code, json.loads(e.read().decode('utf-8', 'replace'))
        except (OSError, ValueError):
            return e.code, None
    except (OSError, ValueError):
        return 0, None


def meldung(status, antwort):
    """Fehlertext von GitHub, kurz."""
    if status == 0:
        return 'keine Verbindung zu GitHub'
    if status == 410:
        return 'Issues sind in diesem Repo deaktiviert (Status 410)'
    text = str(antwort.get('message', '')) if isinstance(antwort, dict) else ''
    mehr = antwort.get('errors') if isinstance(antwort, dict) else None
    return ('Status %d %s %s' % (status, text, json.dumps(mehr, ensure_ascii=False) if mehr else '')).strip()


def text_lesen(a):
    """Liest den Nachrichtentext aus --text, --datei (<Pfad> oder -) oder Standardeingabe."""
    if a.text is not None:
        return a.text
    if a.datei == '-':
        return sys.stdin.read()
    if a.datei:
        try:
            with open(a.datei, 'rb') as f:
                return f.read().decode('utf-8-sig')
        except OSError as e:
            raise Fehler('Datei %s nicht lesbar: %s' % (a.datei, e))
    if sys.stdin is not None and not sys.stdin.isatty():
        return sys.stdin.read()
    raise Fehler('Bitte den Nachrichtentext über --text, --datei oder Standardeingabe angeben.')


def vorschau_ausgeben(repo, ziel, titel, body, fehler, warnungen):
    """Gibt die vollständige Vorschau aus; Rückgabe 1 bei Datenschutz-Fehlern, sonst 0."""
    print('=== VORSCHAU (noch nicht gesendet) ===')
    print('Repo:      %s' % repo)
    print('Kanal:     GitHub-Issue (bleibt für Rückfragen offen)')
    print('Label:     %s' % LABEL)
    print('Empfänger: %s' % ziel)
    print('Titel:     %s' % titel)
    print('--- Text ---')
    print(body)
    print('--- Ende ---')
    for w in warnungen:
        print('WARNUNG: %s (datenschutz.md)' % w)
    for f in fehler:
        print('FEHLER: %s (datenschutz.md)' % f)
    if fehler:
        print('Datenschutz (personendaten.py): %d Fehler – Senden gesperrt.' % len(fehler))
        return 1
    print('Datenschutz (personendaten.py): in Ordnung (0 Fehler, %d Warnung(en)).' % len(warnungen))
    print('Zum Absenden erst nach ausdrücklichem Ja mit --senden aufrufen.')
    return 0


def senden(repo, titel, body):
    """Legt das GitHub-Issue mit Label changelog an und gibt die Issue-URL aus."""
    if schutz.AUF_GITHUB:
        raise Fehler('--senden läuft nur am Rechner, nie im Workflow.')
    token = zugang()
    if not token:
        raise Fehler('Keine gespeicherte Git-Anmeldung für github.com gefunden.')
    status, antwort = api('POST', '/repos/%s/issues' % repo, token,
                          {'title': titel, 'body': body, 'labels': [LABEL]})
    if status != 201 or not isinstance(antwort, dict) or not antwort.get('html_url'):
        raise Fehler('Issue konnte in %s nicht angelegt werden (%s).' % (repo, meldung(status, antwort)))
    print('Issue-URL: %s' % antwort['html_url'])
    labels = antwort.get('labels')
    if isinstance(labels, list) and not any(
            isinstance(l, dict) and str(l.get('name', '')).lower() == LABEL for l in labels):
        print('HINWEIS: Label "%s" wurde von GitHub nicht gesetzt (Schreibrecht im Repo prüfen).' % LABEL)
    return 0


def main(argv=None):
    _modul('profil', os.path.join(HERE, 'profil.py')).utf8_ausgabe()
    ap = argparse.ArgumentParser(
        description='Changelog oder Nachricht als GitHub-Issue (Label changelog) an alle Autorinnen und Autoren senden.')
    ap.add_argument('--titel', required=True, help='Titel des GitHub-Issues (einzeilig)')
    quelle = ap.add_mutually_exclusive_group()
    quelle.add_argument('--text', help='Nachrichtentext direkt als Argument')
    quelle.add_argument('--datei', help='Datei mit dem Nachrichtentext ("-" für Standardeingabe)')
    modus = ap.add_mutually_exclusive_group()
    modus.add_argument('--vorschau', action='store_true', help='nur vollständige Vorschau und Datenschutzprüfung (Standard)')
    modus.add_argument('--senden', action='store_true', help='Issue auf GitHub anlegen (erst nach ausdrücklichem Ja)')
    ap.add_argument('--repo', help='owner/name (Probe), sonst das Repo aus origin')
    a = ap.parse_args(argv)
    try:
        repo = repo_name(a.repo)
        roh = text_lesen(a)
        titel, body, ziel = nachricht_bauen(a.titel, roh, repo)
        fehler, warnungen = datenschutz_pruefen(titel, roh)
        if not a.senden:
            return vorschau_ausgeben(repo, ziel, titel, body, fehler, warnungen)
        for w in warnungen:
            print('WARNUNG: %s (datenschutz.md)' % w)
        if fehler:
            for f in fehler:
                print('FEHLER: %s (datenschutz.md)' % f)
            print('FEHLER: Senden wegen Datenschutz-Befund gesperrt.')
            return 1
        return senden(repo, titel, body)
    except Fehler as e:
        print('FEHLER: %s' % e)
        return 1


if __name__ == '__main__':
    sys.exit(main())
