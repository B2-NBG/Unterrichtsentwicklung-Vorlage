"""
linkseite.py - holt die Download-Links der Lernpakete von der Linkseite (Power Automate).

Jedes Lernpaket im Teamordner bekommt von selbst einen geteilten Download-Link. Die Linkseite listet sie je Dateiname.
Der Kursbau (build-mbz.py) fragt hier nach, niemand tippt oder kopiert Links. Kurse und Tests haben keinen Link:
Sie werden direkt aus dem Teamordner in die Lernplattform hochgeladen.

Die Adresse der Linkseite enthält einen Schlüssel. Sie steht nur an einer Stelle im Repo: im Handbuch (#Handbuch.html, Knopf
"Linkseite öffnen", Entscheidung vom 12.11.2026, das Repo ist privat). Sonst nirgends eintragen und nie ausgeben. Die Skripte lesen sie aus
  1. der Umgebung UNTERRICHT_LINKSEITE   (GitHub: Secret, der Workflow baut damit die Kurse)
  2. git config unterricht.linkseite   (nur wenn von Hand gesetzt)
  3. der Verknüpfung "# <Plattform-Kurz>-Links.url" im Teamordner (schule.txt; liegt dort für alle Kolleg/innen)
Die Linkseite verlangt außerdem ein Passwort (seit 13.11.2026). Auf GitHub steht es in der Adresse im Secret (…&pw=…). Am Rechner
fragt das Skript einmal in einem Fenster danach und merkt es im Anmeldespeicher von Git (git credential), nie in .git/config, nie im Repo, nie im Chat.

Aufruf im Projektordner (am Mac python3 statt python):
  python .agents/gemeinsam/scripts/linkseite.py             Abgleich: welches Paket hat einen Link, welches nicht
  python .agents/gemeinsam/scripts/linkseite.py <Paket>     den Link eines Pakets ausgeben (Dateiname oder Pfad)
  python .agents/gemeinsam/scripts/linkseite.py --teamordner   zeigen, ob und wo der Teamordner auf diesem Rechner liegt
                                                               (sonst die Anleitung zum Einrichten)
Nur Python-Standardbibliothek (Windows und Mac, ab Python 3.9).
"""
import datetime
import glob
import html
import os
import re
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))


def _profil():   # Schulprofil (schule.txt) über den Pfad laden: dieses Modul laden auch Skripte aus anderen Ordnern
    import importlib.util
    spec = importlib.util.spec_from_file_location('profil', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'profil.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


PROFIL = _profil()
VERKNUEPFUNG = '# %s-Links.url' % PROFIL.wert('Plattform-Kurz', 'Lernplattform')   # liegt im Teamordner
# Teamordner (schule.txt): Team, Bibliothek und Ordner in OneDrive/SharePoint; Link: der Ordner im Web, dort "..." > "Synchronisieren"
# Ohne Teamordner (Zustellung "download") bleiben die Angaben leer: Dann gibt es keinen Teamordner und keine Linkseite.
TEAM, BIB = (PROFIL.felder('Teamordner', []) + ['', ''])[:2]
SYNC = PROFIL.sync_ordner()
LINK = PROFIL.wert('Teamordner-Link', '')
ANLEITUNG = """Teamordner "%s - %s/%s" nicht gefunden. Zugestellt wird trotzdem alles (GitHub nach dem Push);
ohne Teamordner fehlen auf diesem Rechner nur die Download-Links für den Kursbau und die Dateien zum Hochladen in die %s.
So richtest du ihn ein:
  1. Diesen Link im Browser öffnen und mit dem Schulkonto (%s) anmelden:
     %s
     Oben in der Leiste auf "..." klicken und "Synchronisieren" wählen (fehlt es: "Verknüpfung zu Meine Dateien hinzufügen",
     dann liegt der Ordner woanders: der KI Bescheid sagen). "OneDrive öffnen?" bestätigen und warten, bis der Ordner erscheint.
  2. Nur am Mac: Systemeinstellungen > Datenschutz & Sicherheit > Festplattenvollzugriff, dort Visual Studio Code einschalten,
     dann VS Code ganz beenden (Cmd+Q) und neu öffnen. Sonst meldet der Mac "Operation not permitted".
  3. der KI Bescheid geben ("fertig"). Liegt der Ordner an einer ungewöhnlichen Stelle:
     git config unterricht.ziel "<Pfad zum Ordner %s>"
""" % (TEAM, BIB, SYNC, PROFIL.wert('Plattform-Kurz', 'Lernplattform'), PROFIL.wert('Schulkonto', ''), LINK, SYNC)
BIBLIOTHEK = '%s - %s' % (TEAM, BIB)
ORDNER = '%s - %s' % (TEAM, SYNC)           # so heißt der Ordner, wenn nur SYNC synchronisiert wird
# Zwei Aufbauten der Linkseite: alt <tr>…value="Link"…12/31/2026 1:05 PM, neu (ab 12.11.2026) <tr data-p="Pakete/…">…
# data-link="Link"…31.12.2026 mit Ordnerpfad in der Namensspalte. Beide werden gelesen.
RX_ZEILE = re.compile(r'<tr\b[^>]*>(.*?)</tr>', re.S)
RX_NAME = re.compile(r'<td>([^<]*_scorm\.zip)\s*</td>')
RX_LINK = re.compile(r'(?:value|data-link)="(https://[^"]+)"')
RX_DATUM = re.compile(r'<td>(\d{1,2}/\d{1,2}/\d{4} \d{1,2}:\d{2} [AP]M|\d{1,2}\.\d{1,2}\.\d{4}(?: \d{1,2}:\d{2})?)</td>')   # Spalte "Geändert"
DATUMSFORMATE = ('%m/%d/%Y %I:%M %p', '%d.%m.%Y %H:%M', '%d.%m.%Y')
LOGIN = 'data-login'                             # daran ist die Anmeldeseite der Linkseite zu erkennen (statt der Tabelle)
PASSWORT = 'unterricht.linkpasswort'                   # git config, nur in .git/config dieses Rechners, nie im Repo
DOPPELT = []                                   # Namen, die die Linkseite beim letzten Abruf mehrfach nannte


class LinkFehler(Exception):
    pass


def _git_config(name):
    try:
        r = subprocess.run(['git', 'config', '--get', name], cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    except OSError:
        return ''
    return r.stdout.decode('utf-8', 'replace').strip()


def teamordner():
    """Pfad des Teamordners (SYNC) auf diesem Rechner, '' wenn er nicht synchronisiert ist."""
    if not SYNC:
        return ''
    z = _git_config('unterricht.ziel')
    if z:
        m = re.match(r'/([A-Za-z])/(.*)$', z) if os.name == 'nt' else None   # Git-Bash-Pfad /c/Users/...
        z = '%s:/%s' % (m.group(1), m.group(2)) if m else z
        return z if os.path.isdir(z) else ''
    basis = glob.escape(os.path.expanduser('~'))
    for muster in ('*/%s/%s' % (BIBLIOTHEK, SYNC), 'Library/CloudStorage/*/%s/%s' % (BIBLIOTHEK, SYNC),
                   '*/%s' % ORDNER, 'Library/CloudStorage/*/%s' % ORDNER):
        for z in sorted(glob.glob(os.path.join(basis, *muster.split('/')))):
            if os.path.isdir(z):
                return z
    # "Verknüpfung zu Meine Dateien hinzufügen" in OneDrive legt <SYNC> direkt im eigenen OneDrive-Ordner an
    for muster in ('OneDrive*/%s' % SYNC, 'Library/CloudStorage/OneDrive*/%s' % SYNC):
        for z in sorted(glob.glob(os.path.join(basis, *muster.split('/')))):
            if os.path.isdir(z) and (os.path.isfile(os.path.join(z, VERKNUEPFUNG)) or os.path.isdir(os.path.join(z, 'Pakete'))):
                return z
    return ''


def adresse():
    a = os.environ.get('UNTERRICHT_LINKSEITE', '').strip() or _git_config('unterricht.linkseite')   # GitHub: Secret UNTERRICHT_LINKSEITE
    if a:
        return a
    t = teamordner()
    if not t:
        raise LinkFehler(ANLEITUNG)
    p = os.path.join(t, VERKNUEPFUNG)
    if not os.path.isfile(p):
        raise LinkFehler('Die Verknüpfung "%s" fehlt im Teamordner (%s).' % (VERKNUEPFUNG, t))
    with open(p, 'rb') as f:
        m = re.search(r'^URL=(\S+)', f.read().decode('utf-8-sig', 'replace'), re.M)
    if not m or not m.group(1).startswith('https://'):
        raise LinkFehler('In "%s" steht keine https-Adresse.' % VERKNUEPFUNG)
    return m.group(1)


def aus_seite(text):
    """Links aus dem HTML der Linkseite: {Dateiname: Link}.

    Steht ein Name mehrfach da (alte Datei noch im Teamordner), gilt die Datei unter Pakete/ (die neue Seite nennt den Ordner),
    sonst die zuletzt geänderte: Die Zustellung (GitHub, Power Automate) aktualisiert nur die Datei unter Pakete/. Unklar: Fehler.
    """
    funde = {}
    for z in RX_ZEILE.findall(text):
        n, l, d = RX_NAME.search(z), RX_LINK.search(z), RX_DATUM.search(z)
        if not n or not l:
            continue
        pfad = html.unescape(n.group(1)).strip().replace(chr(92), '/')
        name = pfad.split('/')[-1]
        datum = None
        for fmt in DATUMSFORMATE if d else ():
            try:
                datum = datetime.datetime.strptime(d.group(1), fmt)
                break
            except ValueError:
                pass
        funde.setdefault(name, {})[html.unescape(l.group(1))] = (datum, pfad.startswith('Pakete/'))
    links, unklar = {}, []
    del DOPPELT[:]
    for name, f in funde.items():
        if len(f) > 1:
            DOPPELT.append(name)
            unter_pakete = [k for k, (_, p) in f.items() if p]   # nennt die Seite den Ordner: die Datei unter Pakete/ gilt
            if len(unter_pakete) == 1:
                links[name] = unter_pakete[0]
                continue
        f = {k: d for k, (d, p) in f.items() if p or not any(q for _, q in f.values())}
        if len(f) > 1:
            daten = sorted((d for d in f.values() if d), reverse=True)
            if len(daten) < len(f) or daten[0] == daten[1]:
                unklar.append(name)
                continue
        links[name] = max(f, key=lambda k: f[k] or datetime.datetime.min)
    if unklar:
        raise LinkFehler('Die Linkseite nennt diese Pakete mehrfach und gleich alt, der richtige Link ist nicht erkennbar '
                         '(alte Datei im Teamordner löschen): ' + ', '.join(sorted(unklar)))
    return links


def _abruf(a):
    try:
        with urllib.request.urlopen(urllib.request.Request(a, headers={'User-Agent': 'Mozilla/5.0'}), timeout=120) as r:
            return r.read().decode('utf-8', 'replace')
    except (urllib.error.URLError, OSError) as e:
        raise LinkFehler('Die Linkseite ist nicht erreichbar (%s).' % getattr(e, 'reason', e))   # nie die Adresse ausgeben


def _mit_passwort(a, pw):
    return a + ('&' if '?' in a else '?') + 'pw=' + urllib.parse.quote(pw, safe='')


def _cred_host(a):
    u = urllib.parse.urlsplit(a)
    return (u.scheme or 'https'), (u.netloc or 'linkseite.local')


def _cred_lesen(a):
    """Liest das gemerkte Passwort der Linkseite aus dem Anmeldespeicher von Git (migriert Alt-Eintrag aus .git/config)."""
    alt = _git_config(PASSWORT)
    if alt:
        _cred_speichern(a, alt)
        subprocess.run(['git', 'config', '--local', '--unset-all', PASSWORT],
                       cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        return alt
    if os.environ.get('GITHUB_ACTIONS') or os.environ.get('CI'):
        return ''
    prot, host = _cred_host(a)
    umgebung = dict(os.environ, GIT_TERMINAL_PROMPT='0', GCM_INTERACTIVE='never')
    try:
        eingabe = ('protocol=%s\nhost=%s\nusername=linkseite\n\n' % (prot, host)).encode('utf-8')
        r = subprocess.run(['git', 'credential', 'fill'], cwd=ROOT, input=eingabe,
                           env=umgebung, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=15)
        if r.returncode != 0:
            return ''
        werte = dict(z.split('=', 1) for z in r.stdout.decode('utf-8', 'replace').splitlines() if '=' in z)
        return werte.get('password', '')
    except (OSError, subprocess.SubprocessError):
        return ''


def _cred_speichern(a, pw):
    """Merkt das Passwort der Linkseite im Anmeldespeicher des Betriebssystems (git credential approve)."""
    if os.environ.get('GITHUB_ACTIONS') or os.environ.get('CI') or not pw:
        return
    prot, host = _cred_host(a)
    try:
        eingabe = ('protocol=%s\nhost=%s\nusername=linkseite\npassword=%s\n\n' % (prot, host, pw)).encode('utf-8')
        subprocess.run(['git', 'credential', 'approve'], cwd=ROOT, input=eingabe,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=15)
    except (OSError, subprocess.SubprocessError):
        pass


def _cred_verwerfen(a):
    if os.environ.get('GITHUB_ACTIONS') or os.environ.get('CI'):
        return
    prot, host = _cred_host(a)
    try:
        eingabe = ('protocol=%s\nhost=%s\nusername=linkseite\n\n' % (prot, host)).encode('utf-8')
        subprocess.run(['git', 'credential', 'reject'], cwd=ROOT, input=eingabe,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=15)
    except (OSError, subprocess.SubprocessError):
        pass


def _fragen(falsch):
    """Fragt die Lehrkraft nach dem Passwort der Linkseite: Fenster (am Mac auch osascript), sonst Terminal.

    Das Fenster erscheint auch, wenn die KI das Skript startet. So kommt das Passwort nie in den Chat."""
    if os.environ.get('GITHUB_ACTIONS') or os.environ.get('CI'):
        return None
    text = ('Das Passwort war falsch. ' if falsch else '') + 'Passwort der Linkseite (wird auf diesem Rechner gemerkt):'
    try:
        import tkinter
        from tkinter import simpledialog
        w = tkinter.Tk()
        w.withdraw()
        w.attributes('-topmost', True)
        w.lift()
        w.focus_force()
        try:
            return simpledialog.askstring('Linkseite', text, show='*', parent=w) or None
        finally:
            w.destroy()
    except Exception:                                # kein tkinter oder kein Bildschirm
        pass
    if sys.platform == 'darwin':
        try:
            skript = 'text returned of (display dialog %s default answer "" with hidden answer with title "Linkseite")' % (
                '"' + text.replace('\\', '\\\\').replace('"', '\\"') + '"')
            r = subprocess.run(['osascript', '-e', skript], capture_output=True, text=True, timeout=120)
            if r.returncode == 0:
                return r.stdout.rstrip('\r\n') or None
        except Exception:
            pass
    if sys.stdin and sys.stdin.isatty():
        import getpass
        try:
            return getpass.getpass(text + ' ') or None
        except (EOFError, KeyboardInterrupt):
            return None
    return None


def _anmelden(a):
    """Die Linkseite verlangt ein Passwort: gemerktes nehmen (Umgebung UNTERRICHT_LINKPASSWORT, Anmeldespeicher von Git),
    sonst fragen und im Anmeldespeicher dieses Rechners merken. Gibt den Text der Seite zurück."""
    if re.search(r'[?&]pw=', a):
        raise LinkFehler('Das Passwort in der gespeicherten Adresse der Linkseite stimmt nicht mehr '
                         '(GitHub: Secret UNTERRICHT_LINKSEITE, am Rechner: git config unterricht.linkseite).')
    aus_umgebung = os.environ.get('UNTERRICHT_LINKPASSWORT', '').strip()
    gemerkt = '' if aus_umgebung else _cred_lesen(a)
    pw = aus_umgebung or gemerkt
    falsch = False
    for _ in range(4):
        if pw:
            text = _abruf(_mit_passwort(a, pw))
            if LOGIN not in text:
                if not aus_umgebung and pw != gemerkt:
                    _cred_speichern(a, pw)
                return text
            if gemerkt and pw == gemerkt:
                _cred_verwerfen(a)
                gemerkt = ''
            falsch = True
        pw = _fragen(falsch)
        if not pw:
            break
    raise LinkFehler(('Das Passwort der Linkseite ist falsch.' if falsch else 'Die Linkseite verlangt ein Passwort.')
                     + ' Einmal im eigenen Terminal aufrufen (fragt verdeckt ab, nie im Chat): '
                       'python .agents/gemeinsam/scripts/linkseite.py. '
                       'Kurse baut auch GitHub nach dem Push, dafür braucht es das nicht.')


def holen():
    """Alle Links von der Linkseite: {Dateiname des Pakets: Download-Link}."""
    a = adresse()
    text = _abruf(a)
    if LOGIN in text:                                # seit 13.11.2026 hat die Linkseite eine Passwortabfrage
        text = _anmelden(a)
    links = aus_seite(text)
    if not links:
        raise LinkFehler('Die Linkseite nennt kein Lernpaket (Aufbau geändert?).')
    return links


def link(paket, links=None):
    """Download-Link eines Pakets (Dateiname oder Pfad). Fehler, wenn die Linkseite es nicht kennt."""
    name = os.path.basename(paket.replace('\\', '/'))
    links = holen() if links is None else links
    if name not in links:
        raise LinkFehler('%s hat noch keinen Download-Link. Liegt das Paket schon im Teamordner (gepusht, GitHub-Lauf grün)? '
                         'Der Link entsteht kurz danach von selbst.' % name)
    return links[name]


def _pakete():   # Namen aller Lernpakete: aus den Themenordnern in Unterricht/ (die ZIPs liegen nicht in Git)
    import importlib.util
    spec = importlib.util.spec_from_file_location('unterrichtsmaterial', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'unterrichtsmaterial.py'))
    unterrichtsmaterial = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(unterrichtsmaterial)
    return sorted(unterrichtsmaterial.paketname(unterrichtsmaterial.aus_pfad(os.path.join(ROOT, *o.split('/')))) for o in unterrichtsmaterial.lernpakete())


def main(argv=None):
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))   # profil.py liegt daneben, egal wer main() aufruft
    import profil
    profil.utf8_ausgabe()
    argv = list(sys.argv[1:] if argv is None else argv)
    if '--teamordner' in argv:
        t = teamordner()
        print('Teamordner gefunden: %s' % t if t else ANLEITUNG)
        return 0 if t else 1
    try:
        links = holen()
        if argv:
            for a in argv:
                print(link(a, links))
            return 0
    except LinkFehler as e:
        print('FEHLER: %s' % e)
        return 1
    pakete = _pakete()
    ohne = [p for p in pakete if p not in links]
    fremd = sorted(n for n in links if n not in pakete)
    print('Linkseite: %d Links, %d Lernpakete in Unterricht/, davon %d mit Link.' % (len(links), len(pakete), len(pakete) - len(ohne)))
    for p in ohne:
        print('  ohne Link: ' + p)
    if DOPPELT:
        print('  %d Pakete stehen doppelt auf der Linkseite (alte Datei noch im Teamordner). Genommen ist der Link der neueren Datei.' % len(DOPPELT))
    for n in fremd:
        print('  Link ohne Paket im Repo (alte Datei im Teamordner?): ' + n)
    return 1 if ohne else 0


if __name__ == '__main__':
    sys.exit(main())
