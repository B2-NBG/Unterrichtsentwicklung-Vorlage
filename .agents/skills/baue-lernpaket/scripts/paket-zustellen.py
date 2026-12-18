"""
paket-zustellen.py - baut, was abgeleitet ist, und schickt alles, was in den Teamordner (schule.txt, Teamordner) gehört, an den Flow
(Power Automate), der es dort ablegt. In Git liegen nur die Quellen:
  - Lernpakete: aus dem Themenordner gebaut (build-scorm.py --nur-packen)       -> Pakete/<Klasse>/<Fach>/…_scorm.zip
    dazu ihr leeres Arbeitsblatt (Leerdruck aus dem gebauten Paket, seite-pruefen.py) -> PDFs/<Klasse>/<Fach>/<gleicher Name>.pdf
  - Kurse: aus Unterricht/<Klasse>[/<Fach>]/Kurs-….json gebaut (build-mbz.py)       -> Kurse/<Klasse>[/<Fach>]/Kurs-….mbz
  - Test-Ordner (Unterricht/**/Test-<Thema>/: Test-.mbz, Fragen-XML, Anleitung, Vorschau.html, so wie in Git)
                                                                              -> Tests/<gleicher Pfad wie unter Unterricht/>
  - KI-Chat-Ordner (Unterricht/**/KI-<Typ>-<Thema>/: .mbz, Persona-XML, Anleitung, so wie in Git)
                                                                              -> KI-Chats/<gleicher Pfad wie unter Unterricht/>
  - das Handbuch (#Handbuch.html, so wie in Git)                              -> ganz oben
Läuft auf GitHub nach jedem Push auf main (.github/workflows/paket-zustellen.yml, "Bauen und zustellen"). Kein Rechner
kopiert selbst in den Teamordner.
Aufruf (im Projektordner, am Mac python3 statt python):
  python .agents/skills/baue-lernpaket/scripts/paket-zustellen.py <Was> [weitere …]
      <Was>: Themenordner "Unterricht/<Klasse>/<Fach>/<Abschnitt>/<Thema>", Test-Ordner "Unterricht/…/Test-<Thema>",
             KI-Chat-Ordner "Unterricht/…/KI-<Typ>-<Thema>",
             Kurs (Pfad des Kursplans oder sein Name wie Kurs-ALLE10-PuG, "Kurse" für alle Kurse), "Handbuch", oder "alle"
             "PDFs": nur die leeren PDFs aller Lernpakete (ohne die Pakete), z. B. zum ersten Befüllen oder Nachholen
  --seit <Commit>   alles, was sich seit diesem Commit geändert hat (so ruft es der Workflow auf)
  --ohne <Datei>    zurückgehaltene Ordner und Dateien (aus pruefen.py --zurueckhalten) auslassen, dazu jeden Kurs,
                    der etwas davon mitliefert
  --alle      alle Lernpakete, Kurse, Test- und KI-Chat-Ordner und das Handbuch (z. B. nach einer Änderung an scorm-api.js)
  --probe     legt alles unter <Bereich>/_Pilot/… ab statt am echten Ort (nichts in der Lernplattform wird berührt; Handbuch: Pakete/_Pilot/)
  --trocken   nur bauen und zeigen, was geschickt würde
  --ausgabe <Ordner>   statt an den Flow in diesen Ordner schreiben (Zustellung "download" in schule.txt: der Workflow
                    bietet den Ordner danach als Download des Laufs an), Unterordner wie im Teamordner
Reihenfolge: Lernpakete, dann Kurse (ein Kurs braucht den Download-Link eines neuen Pakets: Der entsteht erst, wenn das
Paket im Teamordner liegt, deshalb wird bis zu 5 Minuten nachgefragt), dann Tests, KI-Chats und Handbuch.
Ändert sich eine Datei in einem Ordner kern/ (Stil und Script der Vorlagen), werden alle Lernpakete neu gebaut, deren Seite
sie lädt, ändert sich bauen.py, alle, deren gebaute Seite dadurch anders wird (und die Kurse mit diesen Paketen).
Ein Kurs wird neu gebaut, wenn sich sein Kursplan geändert hat, eine Datei, die er ohne Link nennt (Banner, Test-.mbz,
Dateien, mitgelieferte Lernpakete), oder das Bauskript. Lernpakete mit Link holt Moodle selbst: kein Neubau.
Adresse und Schlüssel des Flows kommen aus der Umgebung (FLOW_URL, FLOW_SCHLUESSEL: GitHub-Secrets), die Linkseite aus
UNTERRICHT_LINKSEITE; nie aus dem Repo und nie in die Ausgabe. Der Flow nimmt in Pakete/, Kurse/, Tests/ und KI-Chats/ (samt Unterordnern)
nur .html, .mbz, .xml und _scorm.zip an, in PDFs/ nur .pdf, ganz oben nur das Handbuch, und ersetzt eine vorhandene Datei an Ort und Stelle
(der Download-Link bleibt gleich). Der Flow löscht nie: Was im Repo gelöscht oder umbenannt wird, bleibt im Teamordner
liegen, bis es dort jemand löscht.
Nur Python-Standardbibliothek.
"""
import argparse
import base64
import contextlib
import hashlib
import importlib.util
import io
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
KURSBAU = os.path.join(HERE, '..', '..', 'baue-kurs', 'scripts', 'build-mbz.py')
KOPF = 'X-Flow-Schluessel'   # Kopf mit dem Schlüssel des Flows; main() setzt ihn aus dem Schulprofil (schule.txt, Flow-Kopf)
PROBE = '_Pilot'
BEREICHE = ('Pakete', 'Kurse')  # so heißen die Ordner im Teamordner, dazu die der Aktivitäten (aktivitaeten.BEREICHE)
ENDUNGEN = ('.html', '.mbz', '.xml', '_scorm.zip')   # nur das nimmt der Flow an
PDFS = 'PDFs'   # leere Arbeitsblätter der Lernpakete im Teamordner, dort nur .pdf
SEITE_PRUEFEN = os.path.join(HERE, '..', '..', '..', 'gemeinsam', 'scripts', 'seite-pruefen.py')
HANDBUCH = '#Handbuch.html'
KURSBAU_REL = '.agents/skills/baue-kurs/scripts/build-mbz.py'
LINK_WARTEN = 5   # Minuten, die ein Kurs auf den Download-Link eines neuen Pakets wartet


def _modul(name, pfad):
    sys.dont_write_bytecode = True
    spec = importlib.util.spec_from_file_location(name, pfad)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def _aktivitaeten():
    """aktivitaeten.py (.agents/gemeinsam/scripts): Test- und KI-Chat-Ordner, einmal geladen."""
    if not _AKTIVITAETEN:
        _AKTIVITAETEN.append(_modul('aktivitaeten', os.path.join(HERE, '..', '..', '..', 'gemeinsam', 'scripts', 'aktivitaeten.py')))
    return _AKTIVITAETEN[0]


_AKTIVITAETEN = []


def _sync():
    """Ordner im Teamordner für Gebautes (profil.sync_ordner(), schule.txt), einmal geladen."""
    if not _SYNC:
        _SYNC.append(_modul('profil', os.path.join(HERE, '..', '..', '..', 'gemeinsam', 'scripts', 'profil.py')).sync_ordner())
    return _SYNC[0]


_SYNC = []


def _git(unterrichtsmaterial, *args):
    """Einträge einer git-Ausgabe mit -z. None, wenn Git scheitert (z. B. unbekannter Commit)."""
    r = subprocess.run(['git', '-c', 'core.quotePath=false'] + list(args), cwd=unterrichtsmaterial.ROOT, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if r.returncode != 0:
        return None
    return [p for p in r.stdout.decode('utf-8', 'replace').split('\0') if p]


def geaendert(unterrichtsmaterial, seit):
    """Alle seit dem Commit geänderten oder neuen Dateien. None, wenn Git den Commit nicht kennt."""
    return _git(unterrichtsmaterial, 'diff', '--name-only', '-z', '--diff-filter=ACMR', seit, 'HEAD')


def mit_kern(liste, seit):
    """Ändert sich eine Datei in einem Ordner kern/, ist jede Seite betroffen, die sie lädt, ändert sich bauen.py, jede
    Seite, deren gebaute Fassung anders wird: Deren index.html kommt in die Liste, als wäre sie geändert (Lernpaket neu
    bauen, Kurse mit diesem Paket neu bauen)."""
    bauen = _modul('bauen', os.path.join(HERE, '..', '..', '..', 'gemeinsam', 'scripts', 'bauen.py'))
    themen = bauen.themen_mit_kern(liste) + bauen.themen_mit_bauskript(liste, seit)
    return list(dict.fromkeys(list(liste) + [t + '/index.html' for t in themen]))


def lernpakete_geaendert(unterrichtsmaterial, liste):
    """Themenordner mit Lernpaket, in denen sich etwas geändert hat."""
    ordner = {'/'.join(p.split('/')[:5]) for p in liste if p.startswith(unterrichtsmaterial.ORDNER + '/') and len(p.split('/')) > 5
              and not unterrichtsmaterial.ist_quelle(p)}   # quellen/ kommt nie ins Paket
    return sorted(ordner & set(unterrichtsmaterial.lernpakete()))


def kursplaene(unterrichtsmaterial):
    return unterrichtsmaterial.kursplaene()


def kurs_quellen(unterrichtsmaterial, kurs):
    """Dateien und Themenordner, von denen ein Kurs abhängt (Pfade ab Projektordner, Ordner mit / am Ende)."""
    plan = json.loads(unterrichtsmaterial.lesen(os.path.join(unterrichtsmaterial.ROOT, *kurs.split('/'))))
    quellen = {kurs}
    eintraege = list(plan.get('allgemein', [])) + [e for a in plan.get('abschnitte', []) for e in a.get('dateien', [])]
    banner = (plan.get('kurs') or {}).get('banner')
    for d, mit_link in [(banner, False)] + [(e.get('datei', ''), bool(e.get('link'))) for e in eintraege]:
        d = (d or '').replace('\\', '/')
        if not d:
            continue
        if d.startswith(unterrichtsmaterial.SYNC + '/Pakete/'):
            q = unterrichtsmaterial.paket_quelle(d)
            if q and not mit_link:   # mitgeliefertes Paket: steckt im Kurs, Änderung braucht Neubau
                quellen.add(q + '/')
        else:
            quellen.add(d)
    return quellen


def kurse_geaendert(unterrichtsmaterial, liste):
    """Kurse (Pfad des Kursplans), die neu gebaut werden müssen, weil sich eine ihrer Quellen geändert hat."""
    alle = KURSBAU_REL in liste
    kurse = []
    for kurs in kursplaene(unterrichtsmaterial):
        try:
            quellen = kurs_quellen(unterrichtsmaterial, kurs)
        except (OSError, ValueError):
            kurse.append(kurs)   # kaputter Plan: der Bau meldet den Fehler
            continue
        if alle or any(p in quellen or any(q.endswith('/') and p.startswith(q) for q in quellen) for p in liste):
            kurse.append(kurs)
    return kurse


def freigegebene_aus_liste(unterrichtsmaterial, vorher_zurueck, aktuell_zurueck):
    """Pfade, die im vorigen Lauf zurückgehalten waren, jetzt aber freigegeben/repariert sind, als geänderte Dateien."""
    frei = sorted(set(vorher_zurueck) - set(aktuell_zurueck))
    dateien = []
    for p in frei:
        voll = os.path.join(unterrichtsmaterial.ROOT, *p.strip('/').split('/'))
        if p.endswith('/'):
            if os.path.isdir(voll):
                for wurzel, _, fs in os.walk(voll):
                    for n in fs:
                        dateien.append(os.path.relpath(os.path.join(wurzel, n), unterrichtsmaterial.ROOT).replace(os.sep, '/'))
        elif os.path.isfile(voll):
            dateien.append(p)
    return sorted(set(dateien))


def gehalten(p, zurueck):
    """True, wenn die Datei oder der Ordner p (mit / am Ende) zurückgehalten ist oder Zurückgehaltenes enthält."""
    return any(p == h or (h.endswith('/') and p.startswith(h)) or (p.endswith('/') and h.startswith(p)) for h in zurueck)


def ohne_zurueckgehaltene(unterrichtsmaterial, themen, kurse, dateien, zurueck):
    """(themen, kurse, dateien, ausgelassen) ohne Zurückgehaltenes. Ein Kurs bleibt weg, wenn eine seiner Quellen
    (Kursplan, Banner, mitgelieferte Pakete, Dateien) zurückgehalten ist: Er würde sie sonst mit ausliefern."""
    if not zurueck:
        return themen, kurse, dateien, []

    def kurs_gehalten(kurs):
        try:
            return any(gehalten(q, zurueck) for q in kurs_quellen(unterrichtsmaterial, kurs))
        except (OSError, ValueError):
            return gehalten(kurs, zurueck)

    weg = [t for t in themen if gehalten(t.strip().strip('/') + '/', zurueck)]
    weg += [k for k in kurse if kurs_gehalten(k)]
    weg += [p for p in dateien if gehalten(p, zurueck)]
    return ([t for t in themen if t not in weg], [k for k in kurse if k not in weg],
            [p for p in dateien if p not in weg], weg)


def ziel(zip_pfad, probe=False):
    """(pfad, datei) für den Flow aus dem Ort des Pakets: …/<SYNC>/Pakete/<Klasse>/<Fach>/<Name>_scorm.zip."""
    teile = os.path.abspath(zip_pfad).replace('\\', '/').split('/')
    klasse, fach, datei = teile[-3:]
    if teile[-5:-3] != [_sync(), 'Pakete'] or not datei.endswith('_scorm.zip'):
        raise ValueError('Kein Lernpaket unter %s/Pakete/<Klasse>/<Fach>/: %s' % (_sync(), zip_pfad))
    return '/'.join(['Pakete'] + ([PROBE] if probe else []) + [klasse, fach]), datei


def ziel_pdf(zip_pfad, probe=False):
    """(pfad, datei) für das leere PDF eines Pakets: PDFs/<Klasse>/<Fach>/<Name ohne _scorm>.pdf."""
    pfad, datei = ziel(zip_pfad, probe)
    return PDFS + pfad[len('Pakete'):], datei[:-len('_scorm.zip')] + '.pdf'


def leeres_pdf(zip_pfad):
    """Leeres Arbeitsblatt aus dem gebauten Paket: entpacken, Leerdruck im Headless-Browser (seite-pruefen.py).
    Gibt (Inhalt, None) oder (None, Meldung) zurück."""
    import tempfile
    import zipfile
    sp = _modul('seite_pruefen', os.path.abspath(SEITE_PRUEFEN))
    with tempfile.TemporaryDirectory(prefix='leerdruck-') as tmp:
        seite = os.path.join(tmp, 'paket')
        with zipfile.ZipFile(zip_pfad) as zf:
            zf.extractall(seite)
        if not os.path.isfile(os.path.join(seite, 'index.html')):
            return None, 'Im Paket fehlt index.html'
        with open(os.path.join(seite, 'index.html'), encoding='utf-8') as f:
            s = f.read()
        if sp.BLANK_A4 not in s and sp.BLANK_ALT not in s:
            return None, 'Die Seite hat keinen Leerdruck'
        b = sp.browser()
        if not b:
            return None, 'Kein Chrome/Edge gefunden'
        pdf = sp.leerdruck_pdf(s, seite, 'index', b, os.path.join(tmp, 'profil'))
        if not pdf:
            return None, 'Der Browser hat kein PDF erzeugt'
        with open(pdf, 'rb') as f:
            return f.read(), None


def ziel_kurs(unterrichtsmaterial, kurs, probe=False):
    """(pfad, datei) für den Flow aus dem Kursplan: Kurse/<Klasse>[/<Fach>]/Kurs-….mbz, wie der Ort unter Unterricht/."""
    teile = unterrichtsmaterial.kursdatei(kurs).split('/')[1:]   # ohne den Ordner für Gebautes (SYNC)
    if probe:
        teile.insert(1, PROBE)
    return '/'.join(teile[:-1]), teile[-1]


def ziel_datei(rel, probe=False, wurzel='Unterricht'):
    """(pfad, datei) für eine Datei aus Git (Test- oder KI-Chat-Ordner, Handbuch). None, wenn sie nicht in den Teamordner gehört."""
    teile = rel.split('/')
    if rel == HANDBUCH:
        return ('Pakete/' + PROBE if probe else ''), HANDBUCH
    bereich = _aktivitaeten().bereich_im_pfad(teile[1:-1])
    if teile[0] == wurzel and bereich:
        ordner = [bereich] + teile[1:-1]
        if probe:
            ordner.insert(1, PROBE)
        return '/'.join(ordner), teile[-1]
    return None


def erlaubt(pfad, datei):
    """Dieselben Regeln wie im Flow, damit ein Fehler schon hier und mit Namen gemeldet wird."""
    if '..' in pfad or '\\' in pfad or '/' in datei or '\\' in datei or '..' in datei:
        return False
    if not pfad:
        return datei.endswith('Handbuch.html')
    if pfad.split('/')[0] == PDFS:
        return datei.endswith('.pdf')
    return pfad.split('/')[0] in BEREICHE + _aktivitaeten().BEREICHE and datei.endswith(ENDUNGEN)


def git_dateien(unterrichtsmaterial, liste=None, wuensche=None):
    """Dateien aus Git für den Teamordner (Test- und KI-Chat-Ordner, Handbuch): aus der Liste geänderter Dateien oder aus Git."""
    if liste is None:
        liste = _git(unterrichtsmaterial, 'ls-files', '-z', '--', *(wuensche or [HANDBUCH] + _aktivitaeten().git_muster(unterrichtsmaterial.ORDNER))) or []
    return sorted(p for p in liste if ziel_datei(p, wurzel=unterrichtsmaterial.ORDNER))


def einordnen(unterrichtsmaterial, wunsch):
    """('kurs'|'datei'|'thema', Pfad) für einen Eintrag von Hand."""
    w = wunsch.strip().replace('\\', '/').strip('/')
    if w.lower() in ('handbuch', 'handbuch.html', HANDBUCH.lower()):
        return 'datei', HANDBUCH
    kurse = kursplaene(unterrichtsmaterial)
    if w.lower() in ('kurse', unterrichtsmaterial.SYNC.lower() + '/kurse', unterrichtsmaterial.ORDNER.lower() + '/kurse'):
        return 'kurse', ''
    for k in kurse:
        if w in (k, k.rsplit('/', 1)[-1], unterrichtsmaterial.kursname(k)):
            return 'kurs', k
    if _aktivitaeten().bereich_im_pfad(w.split('/')):
        return 'datei', w
    return 'thema', w


def schicken(url, schluessel, pfad, datei, inhalt):
    daten = json.dumps({'pfad': pfad, 'datei': datei, 'inhalt': base64.b64encode(inhalt).decode('ascii')}).encode('utf-8')
    req = urllib.request.Request(url, data=daten, method='POST',
                                 headers={'Content-Type': 'application/json', KOPF: schluessel})
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            return r.status, r.read(500).decode('utf-8', 'replace')
    except urllib.error.HTTPError as e:
        return e.code, e.read(500).decode('utf-8', 'replace')
    except urllib.error.URLError as e:   # die Adresse nie ausgeben
        return 0, 'Flow nicht erreichbar (%s)' % type(e.reason).__name__


def kurs_bauen(kursbau, kurs, warten):
    """Baut einen Kurs und prüft ihn. Fehlt ein Download-Link (neues Paket), bis zu LINK_WARTEN Minuten nachfragen.
    Rückgabe: (Pfad der .mbz oder None, Meldung)."""
    for versuch in range(LINK_WARTEN + 1 if warten else 1):
        aus = io.StringIO()
        try:
            with contextlib.redirect_stdout(aus):
                mbz = kursbau.bauen_aus_plan(kurs)
                ok = kursbau.pruefen(mbz) == 0
        except SystemExit as e:
            text = str(e.code)
            if 'noch keinen Download-Link' in text and versuch < LINK_WARTEN and warten:
                print('Warte auf den Download-Link eines neuen Pakets (%d/%d Minuten) …' % (versuch + 1, LINK_WARTEN))
                time.sleep(60)
                continue
            if 'noch keinen Download-Link' in text:
                text += ' Den Lauf in etwa 10 Minuten wiederholen (Re-run jobs).'
            return None, text
        if not ok:
            return None, 'Die Prüfung der Kurssicherung ist nicht bestanden:\n' + aus.getvalue()
        return mbz, aus.getvalue().strip().splitlines()[0] if aus.getvalue().strip() else ''
    return None, 'unerwartet'


def main(argv=None):
    for s in (sys.stdout, sys.stderr):
        try:
            s.reconfigure(encoding='utf-8', errors='replace')
        except Exception:
            pass
    ap = argparse.ArgumentParser(description='Lernpakete und Kurse bauen und mit Test- und KI-Chat-Ordnern und Handbuch an den Flow für den Teamordner schicken.')
    ap.add_argument('was', nargs='*', help='Themenordner, Test- oder KI-Chat-Ordner, Kurs (Name wie Kurs-ALLE10-PuG), Kurse, Handbuch, PDFs oder alle')
    ap.add_argument('--seit', help='alles, was sich seit diesem Commit geändert hat')
    ap.add_argument('--alle', action='store_true', help='alle Lernpakete, Kurse, Test- und KI-Chat-Ordner und das Handbuch')
    ap.add_argument('--probe', action='store_true', help='unter <Bereich>/%s/ ablegen statt am echten Ort' % PROBE)
    ap.add_argument('--trocken', action='store_true', help='nur bauen, nichts schicken')
    ap.add_argument('--ohne', metavar='DATEI', help='zurückgehaltene Pfade auslassen (aus pruefen.py --zurueckhalten)')
    ap.add_argument('--vorher-zurueck', metavar='DATEI', help='im vorigen Lauf zurückgehaltene Pfade (Freigegebenes daraus wird nachgeholt)')
    ap.add_argument('--ausgabe', metavar='ORDNER', help='in diesen Ordner schreiben statt an den Flow schicken')
    a = ap.parse_args(argv)

    url = os.environ.get('FLOW_URL', '').strip()
    schluessel = os.environ.get('FLOW_SCHLUESSEL', '').strip()
    if not a.trocken and not a.ausgabe and not (url and schluessel):
        print('FEHLER: FLOW_URL oder FLOW_SCHLUESSEL fehlt (GitHub: Settings > Environments > zustellung).')
        return 1

    bau = _modul('build_scorm', os.path.join(HERE, 'build-scorm.py'))
    unterrichtsmaterial = bau.unterrichtsmaterial
    global KOPF
    KOPF = unterrichtsmaterial.PROFIL.wert('Flow-Kopf', KOPF)
    nur_pdfs = any(w.strip().strip('/').lower() == PDFS.lower() for w in a.was)
    wuensche = [w for w in a.was if w.lower() != 'alle' and w.strip().strip('/').lower() != PDFS.lower()]
    if nur_pdfs and (wuensche or a.alle or a.seit or len(a.was) > 1):
        print('FEHLER: "PDFs" steht allein (baut die leeren PDFs aller Lernpakete, sonst nichts).')
        return 1
    if nur_pdfs:
        themen, kurse, dateien = unterrichtsmaterial.lernpakete(), [], []
    elif a.alle or len(wuensche) < len(a.was):
        themen, kurse, dateien = unterrichtsmaterial.lernpakete(), kursplaene(unterrichtsmaterial), git_dateien(unterrichtsmaterial)
    elif a.seit:
        liste = geaendert(unterrichtsmaterial, a.seit)
        if liste is None:
            print('FEHLER: Den Commit %s kennt Git hier nicht (z. B. nach einem erzwungenen Push). '
                  'Das Geänderte von Hand zustellen (Werkzeug-Verantwortliche): Actions > "Bauen und zustellen" > Run workflow.' % a.seit)
            return 1
        if a.vorher_zurueck and os.path.isfile(a.vorher_zurueck):
            with open(a.vorher_zurueck, encoding='utf-8') as f:
                vorher_z = {z.strip() for z in f if z.strip()}
            jetzt_z = set()
            if a.ohne and os.path.isfile(a.ohne):
                with open(a.ohne, encoding='utf-8') as f:
                    jetzt_z = {z.strip() for z in f if z.strip()}
            nachholen = freigegebene_aus_liste(unterrichtsmaterial, vorher_z, jetzt_z)
            if nachholen:
                print('Freigegeben/repariert seit dem vorigen Lauf (wird nachgeholt): %s' % ', '.join(sorted(vorher_z - jetzt_z)))
                liste = sorted(set(liste) | set(nachholen))
        liste = mit_kern(liste, a.seit)
        themen, kurse, dateien = lernpakete_geaendert(unterrichtsmaterial, liste), kurse_geaendert(unterrichtsmaterial, liste), git_dateien(unterrichtsmaterial, liste)
    else:
        themen, kurse, dateien = [], [], []
        for w in wuensche:
            art, p = einordnen(unterrichtsmaterial, w)
            if art == 'kurse':
                kurse += kursplaene(unterrichtsmaterial)
            elif art == 'kurs':
                kurse.append(p)
            elif art == 'datei':
                gefunden = git_dateien(unterrichtsmaterial, wuensche=[p])
                if not gefunden:
                    print('FEHLER: Unter "%s" liegt in Git nichts für den Teamordner (Test- oder KI-Chat-Ordner, Handbuch).' % p)
                    return 1
                dateien += gefunden
            else:
                themen.append(p)
        kurse = sorted(set(kurse))
    if a.ohne:
        try:
            with open(a.ohne, encoding='utf-8') as f:
                zurueck = {z.strip() for z in f if z.strip()}
        except OSError:
            zurueck = set()
        themen, kurse, dateien, weg = ohne_zurueckgehaltene(unterrichtsmaterial, themen, kurse, dateien, zurueck)
        if weg:
            print('Zurückgehalten (pruefen.py, nicht zugestellt): %s' % ', '.join(weg))
    if not (themen or kurse or dateien):
        print('Nichts für den Teamordner geändert: nichts zuzustellen.')
        return 0
    fehler = 0

    def zustellen(pfad, datei, inhalt):
        """Schickt eine Datei. Gibt 1 bei einem Fehler zurück, sonst 0."""
        print('Ziel: %s (%d Bytes, SHA-256 %s)' % ('/'.join(t for t in (pfad, datei) if t), len(inhalt), hashlib.sha256(inhalt).hexdigest()))
        if not erlaubt(pfad, datei):
            print('FEHLER: Das nimmt der Flow nicht an (nur .html, .mbz, .xml und _scorm.zip in Pakete/, Kurse/, Tests/ und KI-Chats/, .pdf in PDFs/).')
            return 1
        if a.trocken:
            print('Trocken: nichts geschickt.')
            return 0
        if a.ausgabe:
            ziel_pfad = os.path.join(a.ausgabe, *[t for t in pfad.split('/') if t], datei)
            os.makedirs(os.path.dirname(ziel_pfad), exist_ok=True)
            with open(ziel_pfad, 'wb') as f:
                f.write(inhalt)
            print('Abgelegt für den Download: %s' % '/'.join(t for t in (pfad, datei) if t))
            return 0
        status, antwort = schicken(url, schluessel, pfad, datei, inhalt)
        if status == 200:
            print('Zugestellt (Antwort 200).')
            return 0
        print('FEHLER: Der Flow antwortet mit %s: %s' % (status or 'keiner Verbindung', antwort.strip()))
        return 1

    if themen:
        print('%d Lernpaket(e): %s' % (len(themen), ', '.join(t.strip().strip('/').rsplit('/', 1)[-1] for t in themen)))
    for ordner in themen:
        ordner = ordner.strip().strip('/')
        print('== %s' % ordner)
        try:
            zip_pfad = bau.bauen(os.path.join(unterrichtsmaterial.ROOT, *ordner.split('/')), nur_packen=True)
            pfad, datei = ziel(zip_pfad, a.probe)
        except (bau.BauFehler, ValueError) as e:
            print('FEHLER: %s' % e)
            fehler += 1
            continue
        if not nur_pdfs:
            with open(zip_pfad, 'rb') as f:
                fehler += zustellen(pfad, datei, f.read())
        inhalt, meldung = leeres_pdf(zip_pfad)   # leeres Arbeitsblatt nach PDFs/, Ordner und Name wie das Paket
        if inhalt is None:
            print('FEHLER: Leeres PDF nicht erzeugt: %s' % meldung)
            fehler += 1
        else:
            fehler += zustellen(*ziel_pdf(zip_pfad, a.probe), inhalt)

    if kurse:
        print('%d Kurs(e): %s' % (len(kurse), ', '.join(unterrichtsmaterial.kursname(k) for k in kurse)))
        kursbau = _modul('build_mbz', os.path.abspath(KURSBAU))
    for kurs in kurse:
        print('== %s' % kurs)
        mbz, meldung = kurs_bauen(kursbau, kurs, warten=bool(themen) and not a.trocken)
        if mbz is None:
            print('FEHLER: %s' % meldung)
            fehler += 1
            continue
        print(meldung)
        with open(mbz, 'rb') as f:
            fehler += zustellen(*ziel_kurs(unterrichtsmaterial, kurs, a.probe), f.read())

    if dateien:
        print('%d Datei(en) aus Git (Tests, KI-Chats, Handbuch)' % len(dateien))
    for rel in dateien:
        print('== %s' % rel)
        pfad, datei = ziel_datei(rel, a.probe, unterrichtsmaterial.ORDNER)
        if not datei.endswith(ENDUNGEN):   # z. B. ein Bild im Test-Ordner: kein Fehler, aber sagen
            print('HINWEIS: nicht zugestellt, diese Endung nimmt der Flow nicht an.')
            continue
        try:
            with open(os.path.join(unterrichtsmaterial.ROOT, *rel.split('/')), 'rb') as f:
                inhalt = f.read()
        except OSError as e:
            print('FEHLER: %s' % e)
            fehler += 1
            continue
        fehler += zustellen(pfad, datei, inhalt)
    return 1 if fehler else 0


if __name__ == '__main__':
    sys.exit(main())
