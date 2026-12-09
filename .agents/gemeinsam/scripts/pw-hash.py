"""
pw-hash.py - erzeugt den Hash für das Lehrkraft-Passwort (Lösungssperre in .agents/gemeinsam/templates/Standardvorlage.html).
Aufruf (im Projektordner, am Mac python3 statt python):
  python .agents/gemeinsam/scripts/pw-hash.py                 neues Passwort abfragen, Hash speichern und auf Wunsch übertragen
  python .agents/gemeinsam/scripts/pw-hash.py --uebertragen   gespeicherten Hash in alle Seiten unter Unterricht/ übertragen
Das Passwort wird verdeckt abgefragt (Fenster, sonst Terminal) und NICHT gespeichert. Nie als Argument (stünde in der
Befehlsgeschichte). Gespeichert wird nur der Hash in .agents/gemeinsam/data/solution-password.txt (wird mit committet).
Das Fenster erscheint auch, wenn die KI das Skript startet (Skill schule-einrichten): Das Passwort kommt nie in den Chat.
Groß-/Kleinschreibung ist egal, nur ASCII-Zeichen (keine Umlaute).
Nur Python-Standardbibliothek (Windows und Mac).
"""
import getpass
import glob
import hashlib
import os
import re
import subprocess
import sys

SALT = 'bs-lernpaket|'
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
RX_META = re.compile(r'<meta\s+name="loesung-hash"\s+content="([^"]*)"\s*/?>')


def make_hash(password):
    p = password.strip().upper()
    if len(p) < 4:
        raise ValueError('Passwort zu kurz (mindestens 4 Zeichen).')
    if re.search(r'[^\x20-\x7E]', p):
        raise ValueError('Bitte nur ASCII-Zeichen verwenden (keine Umlaute).')
    return hashlib.sha256((SALT + p).encode('ascii')).hexdigest()


def fragen(text):
    """Verdeckt fragen: Fenster (tkinter, am Mac sonst osascript), sonst Terminal. None: abgebrochen oder unmöglich."""
    if not (os.environ.get('GITHUB_ACTIONS') or os.environ.get('CI')):
        try:
            import tkinter
            from tkinter import simpledialog
            w = tkinter.Tk()
            w.withdraw()
            w.attributes('-topmost', True)
            w.lift()
            w.focus_force()
            try:
                return simpledialog.askstring('Lehrkraft-Passwort', text, show='*', parent=w)
            finally:
                w.destroy()
        except Exception:   # kein tkinter oder kein Bildschirm
            pass
        if sys.platform == 'darwin':
            try:
                skript = 'text returned of (display dialog %s default answer "" with hidden answer with title "Lehrkraft-Passwort")' % (
                    '"' + text.replace('\\', '\\\\').replace('"', '\\"') + '"')
                r = subprocess.run(['osascript', '-e', skript], capture_output=True, text=True, timeout=120)
                if r.returncode == 0:
                    return r.stdout.rstrip('\r\n')
            except Exception:
                pass
    if sys.stdin and sys.stdin.isatty():
        try:
            return getpass.getpass(text + ' ')
        except (EOFError, KeyboardInterrupt):
            return None
    return None


def ja_nein(text):
    """Rückfrage Ja/Nein für das Übertragen in bestehende Seiten."""
    if not (os.environ.get('GITHUB_ACTIONS') or os.environ.get('CI')):
        try:
            import tkinter
            from tkinter import messagebox
            w = tkinter.Tk()
            w.withdraw()
            w.attributes('-topmost', True)
            w.lift()
            w.focus_force()
            try:
                return bool(messagebox.askyesno('Lehrkraft-Passwort übertragen', text, parent=w))
            finally:
                w.destroy()
        except Exception:
            pass
        if sys.platform == 'darwin':
            try:
                skript = 'button returned of (display dialog %s buttons {"Später", "Übertragen"} default button "Übertragen" with title "Lehrkraft-Passwort")' % (
                    '"' + text.replace('\\', '\\\\').replace('"', '\\"') + '"')
                r = subprocess.run(['osascript', '-e', skript], capture_output=True, text=True, timeout=120)
                if r.returncode == 0:
                    return 'Übertragen' in r.stdout
            except Exception:
                pass
    if sys.stdin and sys.stdin.isatty():
        try:
            return input(text + ' [J/n] ').strip().lower() in ('', 'j', 'ja', 'y', 'yes')
        except (EOFError, KeyboardInterrupt):
            return False
    return False


def _ist_aktivitaets_anleitung(voll):
    """Anleitung in einem Test- oder KI-Chat-Ordner neben der .mbz (aktivitaeten.py): ohne Lösungen, ohne Hash."""
    import importlib.util
    spec = importlib.util.spec_from_file_location('aktivitaeten', os.path.join(HERE, 'aktivitaeten.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.ist_anleitung(voll)


def abweichende_seiten(root, soll_hash):
    """Alle Seiten unter Unterricht/ (ohne Vorschau.html und Anleitungen in Test- und KI-Chat-Ordnern), deren loesung-hash fehlt oder abweicht."""
    seiten = []
    for p in sorted(glob.glob(os.path.join(root, 'Unterricht', '**', '*.html'), recursive=True)):
        if os.path.basename(p) == 'Vorschau.html' or _ist_aktivitaets_anleitung(p):
            continue
        with open(p, encoding='utf-8') as f:
            t = f.read()
        ohne = re.sub(r'(?s)<!--.*?-->', '', t)
        gefunden = RX_META.findall(ohne)
        hat_loesung = bool(re.search(r'class="[^"]*\b(?:sol|answers)\b', ohne))
        if (os.path.basename(p) == 'index.html' or gefunden or hat_loesung) and gefunden != [soll_hash]:
            seiten.append(p)
    return seiten


def hash_uebertragen(seiten, soll_hash):
    """Schreibt soll_hash in <meta name="loesung-hash"> der übergebenen Seiten. Rückgabe: Liste betroffener Lernpakete."""
    pakete = []
    ersatz = '<meta name="loesung-hash" content="%s">' % soll_hash
    for p in seiten:
        with open(p, encoding='utf-8', newline='') as f:
            t = f.read()
        if RX_META.search(t):
            neu = RX_META.sub(ersatz, t)
        elif '</head>' in t:
            nl = '\r\n' if '\r\n' in t else '\n'
            neu = t.replace('</head>', ersatz + nl + '</head>', 1)
        else:
            neu = ersatz + '\n' + t
        if neu != t:
            with open(p, 'w', encoding='utf-8', newline='') as f:
                f.write(neu)
        if '<!-- VERSIONEN:' in neu:
            pakete.append(os.path.dirname(p))
    return pakete


def gespeicherter_hash(path):
    if not os.path.isfile(path):
        return ''
    with open(path, encoding='utf-8') as f:
        m = re.search(r'^hash=(\S*)', f.read(), re.M)
    h = m.group(1).strip() if m else ''
    return h if re.fullmatch(r'[0-9a-f]{64}', h) else ''


def main(argv=None):
    sys.path.insert(0, HERE)
    import profil
    profil.utf8_ausgabe()
    args = list(sys.argv[1:] if argv is None else argv)
    if args in (['-h'], ['--help']):
        print(__doc__.strip())
        return 0
    uebertragen = args == ['--uebertragen']
    if args and not uebertragen:
        print('FEHLER: Das Passwort nie als Argument angeben, es stünde sonst in der Befehlsgeschichte. Ohne Argument '
              '(oder nur mit --uebertragen) aufrufen, das Passwort wird verdeckt abgefragt.')
        return 1
    data_dir = os.path.join(os.path.dirname(HERE), 'data')
    os.makedirs(data_dir, exist_ok=True)
    path = os.path.join(data_dir, 'solution-password.txt')
    h = gespeicherter_hash(path) if uebertragen else ''
    if not h:
        password = fragen('Lehrkraft-Passwort für die Lösungen (mindestens 4 Zeichen, keine Umlaute):')
        if password is None:
            print('FEHLER: Kein Passwort eingegeben (abgebrochen, oder hier geht weder ein Fenster noch eine Eingabe im Terminal).')
            return 1
        if fragen('Zur Kontrolle das Passwort noch einmal:') != password:
            print('FEHLER: Die beiden Eingaben sind verschieden. Nichts gespeichert, bitte noch einmal.')
            return 1
        try:
            h = make_hash(password)
        except ValueError as e:
            print('FEHLER: %s' % e)
            return 1
        with open(path, 'w', encoding='ascii') as f:
            f.write('salt=%s\nhash=%s\n' % (SALT, h))
        print('Gespeichert in ' + path)
        print('hash=' + h)
    seiten = abweichende_seiten(ROOT, h)
    if not seiten:
        if uebertragen:
            print('Alle Seiten unter Unterricht/ tragen bereits den aktuellen Hash.')
        return 0
    machen = uebertragen or ja_nein(
        '%d Seite(n) unter Unterricht/ haben noch einen leeren oder anderen Hash. Jetzt überall eintragen?' % len(seiten))
    if machen:
        pakete = hash_uebertragen(seiten, h)
        print('Hash in %d Seite(n) unter Unterricht/ eingetragen.' % len(seiten))
        if pakete:
            print('WICHTIG: %d Lernpaket(e) betroffen – bitte vor dem Commit neu bauen (Nebenversion, Skill baue-lernpaket).'
                  % len(pakete))
    else:
        print('HINWEIS: %d Seite(n) unter Unterricht/ tragen noch einen anderen oder leeren Hash. '
              'Vor dem Commit übertragen mit: python .agents/gemeinsam/scripts/pw-hash.py --uebertragen' % len(seiten))
    return 0


if __name__ == '__main__':
    sys.exit(main())
