"""
neue-seite.py - legt eine neue Seite aus Standardvorlage.html an, ohne dass jemand die große Vorlage lesen muss (seite.md).

Aufruf im Projektordner (am Mac python3 statt python):
  python .agents/gemeinsam/scripts/neue-seite.py "Unterricht/<Klasse>/<Fach>/<Abschnitt>/<Thema>" [--kopf band]
         [--zeichnen] [--arbeitsblatt] [--ueberschreiben]
Schritte: Vorlage ohne TEMPLATE-Kommentar kopieren, <meta>-Schalter vor <title> setzen (kopf=band, schrift=zeichnen,
bei --arbeitsblatt bewertung=aus), loesung-hash aus solution-password.txt, dann unterrichtsmaterial.py --schreiben
(Steckbrief, nur unter Unterricht/), sync-vorlage.py --datei, bauen.py --auslagern (nicht bei --arbeitsblatt, dort bleibt
der Kern in der Seite) und herkunft.py --anlegen. Bricht ab, wenn index.html schon da ist (außer --ueberschreiben).
Nur Python-Standardbibliothek.
"""
import argparse
import os
import re
import subprocess
import sys

HIER = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HIER)))
VORLAGE = os.path.join(ROOT, '.agents', 'gemeinsam', 'templates', 'Standardvorlage.html')
PW = os.path.join(ROOT, '.agents', 'gemeinsam', 'data', 'solution-password.txt')


def lesen(p):
    with open(p, encoding='utf-8-sig', newline='') as f:
        return f.read()


def passwort_hash(pw_datei=PW):
    if not os.path.exists(pw_datei):
        return ''
    m = re.search(r'^hash=(\S+)', lesen(pw_datei), re.M)
    return m.group(1) if m else ''


def geruest(vorlage, hash_='', kopf='', zeichnen=False, bewertung_aus=False):
    """Text der Vorlage -> Grundgerüst der neuen Seite (ohne TEMPLATE-Kommentar, mit Schaltern und Hash)."""
    s = vorlage.replace('\r\n', '\n')
    s = re.sub(r'\A(<!doctype html>\n)<!--\s*TEMPLATE.*?-->\n', r'\1', s, count=1, flags=re.S | re.I)
    if 'TEMPLATE für jedes Dokument' in s:
        raise SystemExit('TEMPLATE-Kommentar nicht gefunden.')
    if hash_:
        alt = '<meta name="loesung-hash" content="">'
        if s.count(alt) != 1:
            raise SystemExit('Leeres <meta name="loesung-hash"> nicht genau einmal in der Vorlage.')
        s = s.replace(alt, '<meta name="loesung-hash" content="%s">' % hash_, 1)
    metas = []
    if kopf:
        metas.append('<meta name="kopf" content="%s">' % kopf)
    if zeichnen:
        metas.append('<meta name="schrift" content="zeichnen">')
    if bewertung_aus:
        metas.append('<meta name="bewertung" content="aus">')
    if metas:
        if '\n<title>' not in s:
            raise SystemExit('<title> nicht in der Vorlage gefunden.')
        s = s.replace('\n<title>', '\n' + '\n'.join(metas) + '\n<title>', 1)
    return s


def lauf(*args):
    r = subprocess.run([sys.executable] + list(args), cwd=ROOT, capture_output=True, text=True, encoding='utf-8')
    if r.returncode:
        sys.stdout.write(r.stdout[-1500:] + r.stderr[-1500:])
        raise SystemExit('Fehler bei: %s' % os.path.basename(args[0]))


def main(argv=None):
    sys.path.insert(0, HIER)
    import profil
    profil.utf8_ausgabe()
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('ordner')
    ap.add_argument('--kopf', choices=['band', 'schriftfeld'], default='')
    ap.add_argument('--zeichnen', action='store_true')
    ap.add_argument('--arbeitsblatt', action='store_true')
    ap.add_argument('--ueberschreiben', action='store_true')
    o = ap.parse_args(argv)
    ordner = os.path.abspath(o.ordner)
    rel = os.path.relpath(ordner, ROOT).replace(os.sep, '/')
    oben = 'NurLokal/Arbeitsblaetter/' if o.arbeitsblatt else 'Unterricht/'
    if not rel.startswith(oben) or rel.count('/') != oben.count('/') + 3:
        raise SystemExit('Ordner muss %s<Klasse>/<Fach>/<Abschnitt>/<Thema> sein: %s' % (oben, rel))
    seite = os.path.join(ordner, 'index.html')
    if os.path.exists(seite) and not o.ueberschreiben:
        raise SystemExit('Gibt es schon: %s (nichts überschrieben, sonst --ueberschreiben).' % rel)
    sk = os.path.join(HIER, '%s.py')
    if not o.arbeitsblatt:
        lauf(sk % 'unterrichtsmaterial', ordner)  # Namen prüfen, bevor etwas angelegt wird
    h = passwort_hash()
    if not h:
        print('Hinweis: solution-password.txt fehlt, der Hash bleibt leer (Lehrkraft führt pw-hash.py selbst aus, einrichtung.md).')
    s = geruest(lesen(VORLAGE), h, 'band' if o.kopf == 'band' else '', o.zeichnen, o.arbeitsblatt)
    os.makedirs(ordner, exist_ok=True)
    with open(seite, 'w', encoding='utf-8', newline='') as f:
        f.write(s)
    if not o.arbeitsblatt:
        lauf(sk % 'unterrichtsmaterial', ordner, '--schreiben')
    lauf(sk % 'sync-vorlage', '--datei', seite, '--schreiben')
    if not o.arbeitsblatt:
        lauf(sk % 'bauen', '--auslagern', seite, '--schreiben')
    if not os.path.exists(os.path.join(ordner, 'quellen', 'herkunft.txt')):
        lauf(sk % 'herkunft', '--anlegen', ordner)
    print('Angelegt: %s/index.html (%d KB). Jetzt <title>, Schriftfeld und <main> füllen (bausteine.md).'
          % (rel, os.path.getsize(seite) // 1024))


if __name__ == '__main__':
    main()
