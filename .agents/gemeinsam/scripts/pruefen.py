"""
pruefen.py - prüft geänderte Dateien, bevor sie zu den Kolleg/innen und den Schülerinnen und Schülern kommen.
Ersetzt den früheren Git-Hook pre-commit. Läuft an zwei Stellen mit denselben Regeln:
  python .agents/gemeinsam/scripts/pruefen.py [--erneuern] [--intern]
      Die KI vor dem Commit: Arbeitsstand gegen den letzten Commit (geänderte und neue Dateien).
  python .agents/gemeinsam/scripts/pruefen.py --seit <Commit> [--erneuern] [--zurueckhalten <Datei>]
      GitHub vor dem Zustellen (Workflow "Bauen und zustellen"): alles, was sich seit <Commit> bis HEAD geändert hat.
      --zurueckhalten: Fehler im Abteilungs- und Notizschutz halten nur den betroffenen Bereich an. Die Ordner
      (Themen- bzw. Test-Ordner, mit / am Ende) und Dateien stehen dann zeilenweise in <Datei>, paket-zustellen.py
      lässt sie aus (--ohne), der Workflow macht den Lauf danach rot. Alle anderen Fehler halten weiter alles an.
  python .agents/gemeinsam/scripts/pruefen.py --rechte
      Nur Auskunft am Rechner: Werkzeug-Verantwortliche ja/nein, eigene Teams, eigener Name (für die KI und Skills,
      statt git config selbst zu lesen). Prüft nichts.
  python .agents/gemeinsam/scripts/pruefen.py --von-hand
      GitHub, Lauf von Hand (Run workflow): Fehler, wenn ihn nicht Werkzeug-Verantwortliche gestartet haben.
  --erneuern  Handbuch (automatische Teile) und die Vorschau.html geänderter Test-XML neu schreiben. Committet nichts:
              Vor dem Commit nimmt die KI die Dateien mit, auf GitHub committet der Workflow sie.
  --intern    rein interne Änderung ohne Bedeutung fürs Kollegium: Mitdokumentieren wird nicht verlangt
              (auf GitHub: "[intern]" in der Commit-Nachricht).
Geprüft wird:
  1. Ablage, Steckbrief, Kursplan; ein geändertes Lernpaket hat eine neue Version; in Git liegen keine Lernpakete und
     keine Kurssicherungen (kette-pruefen.py, pruefe_dateien).
  2. Jede geänderte Test-XML ist lesbares Moodle-XML (sonst scheitert auch der Import in die Lernplattform).
  3. Das Handbuch: Fragen, Links, ids, Format der Neuigkeiten, Kurztext je Skill (handbuch.py).
  4. Mitdokumentieren: Ändern sich Regeln oder Werkzeuge (Muster PFLICHT in handbuch.py), muss auch die Dokumentation
     dabei sein (neuigkeiten.txt, Handbuch, fragen.txt, skills.txt). Vor dem Commit ist das ein Fehler, auf GitHub nur eine
     Warnung (und nur für Commits einer KI, erkennbar an der Zeile "Co-Authored-By", KI_COMMIT).
  5.-7. Werkzeug-, Abteilungs- und Notizschutz: schutz.py (geschuetzt, rechte, von_hand). Was erlaubt ist, steht in
     .agents/gemeinsam/regeln/schutz.md und schutz-admin.md.
  7b. Größe (dateigroessen): neue oder geänderte Datei über 5 MB (in <Thema>/quellen/ und Anpassungen/ über 1 MB), Office-Dateien,
     .stl und Archive dort, .h5p, .zip und .mbz außerhalb von Test- und KI-Chat-Ordnern und der Vorlagen (Skills moodle-test, moodle-ki-chat) sind Fehler.
  7c. Personendaten (personendaten.py, datenschutz.md): Mail-Adressen außer Beispieladressen und Bilder mit GPS-Daten,
     Namen oder Seriennummer in neuen oder geänderten Dateien sind Fehler, Telefonnummern und Geburtsdaten Warnungen.
  7d. Herkunft (herkunft.py, quellen.md): Themen mit neuen oder geänderten Bildern oder geänderter quellen/herkunft.txt:
     Bild ohne Zeile, offene Felder und rote Einträge sind Fehler, ein Thema ganz ohne herkunft.txt ist eine Warnung.
  8. Selbsttest des Werkzeugs (selbsttest), nur wenn sich AGENTS.md, CLAUDE.md oder etwas in .agents/, .claude/ oder .gemini/ geändert hat: Kopf jedes
     Skills und Helfers (name, description), Verweise auf Dateien in .agents/ und auf Regeldateien, Vorlagen
     unverändert (VORLAGEN_HASH; gewollte Änderung bestätigt --vorlage-bestaetigen), Quell-Module in templates/src/
     passen zur Vorlage und haben höchstens 400 Zeilen, Seiten im Spiegel verweisen nur auf vorhandene Kern-Dateien.
  9. Spiegel-Wächter (spiegel_pruefen), nur am Rechner (nicht mit --seit, nicht auf GitHub, nicht mit SPIEGEL_PRUEFEN=0)
     und nur, wo .agents/spiegel/spiegeln.py liegt, wenn sich Werkzeug oder eine andere Datei des öffentlichen Spiegels
     geändert hat: baut den Spiegel im Prüfmodus in einen Probeordner (einige Sekunden), jedes Leck ist ein Fehler.
Rückgabe 1 bei einem Fehler. Die letzte Zeile sagt, ob ein Lernpaket betroffen ist: Dann fragt die KI vor dem Push
(nach dem Push ist die Änderung sofort bei den Schülerinnen und Schülern).
Nur Python-Standardbibliothek (Windows, Mac, GitHub).
Wegweiser (mit grep -n "^def <name>" springen, nur den Abschnitt lesen):
  Hilfen: _modul, _text, _rel, doku_fehlt  ·  Vorlagen: vorlagen_hash, vorlagen_bestaetigen
  Einrichtung: cloud_ordner_fehler, einrichtung_pruefen  ·  Stand holen: start_pull, start_pull_immer
  GitHub-Lauf: _aktueller_push_dateien, abschluss_zurueckgehalten  ·  Inhalt: textregeln, unterrichtsmaterial_quelle,
  dateigroessen, custom_pruefen  ·  Werkzeug: testfall_hinweise, spiegel_seiten_verweise, selbsttest (Budgets)  ·  Spiegel: spiegel_betroffen,
  spiegel_pruefen  ·  Ablauf aller Prüfungen: main
"""
import argparse
import difflib
import glob
import hashlib
import importlib.util
import os
import re
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
QUIZ = os.path.join(ROOT, '.agents', 'skills', 'moodle-fragenersteller', 'scripts', 'quiz-vorschau.py')
SPIEGELN = os.path.join(ROOT, '.agents', 'spiegel', 'spiegeln.py')   # nur im Repo der Schule, nie im Spiegel selbst
SPIEGEL_DATEIEN = ('#Handbuch.html', '.gitattributes', 'Anpassungen/README.md', 'Notizen/README.md', 'NurLokal/README.md')
HANDBUCH = os.path.join(ROOT, '.agents', 'handbuch', 'handbuch.py')
BEDIENUNG = os.path.join(ROOT, '.agents', 'handbuch', 'bedienung.py')
AUF_GITHUB = os.environ.get('GITHUB_ACTIONS') == 'true'
# Selbsttest: Hash der <style>- und <script>-Blöcke je Vorlage ("Datei | Hash")
VORLAGEN_HASH = '.agents/gemeinsam/data/vorlagen-hash.txt'
VORLAGEN = '.agents/gemeinsam/templates/*.html'
BUDGET_ANWEISUNG, BUDGET_REGELDATEI, BUDGET_BESCHREIBUNG = 65, 80, 220   # Zeilen AGENTS.md, Zeilen je Regeldatei, Zeichen je Skill-Beschreibung
BUDGET_ANWEISUNG_BYTES, BUDGET_REGELDATEI_BYTES = 7000, 6000   # Bytes: keine Bandwurmzeilen statt Zeilen (ohne *-admin.md und faecher/)
SEITENREGELN = ('ablage.md', 'dialog.md', 'seite.md', 'sprache.md', 'abschluss.md')   # die Regeln für eine Seite: zusammen höchstens
BUDGET_SEITENREGELN, BUDGET_SEITENREGELN_BYTES = 260, 24000
NICHT_ERWEITERBAR = ('schule-einrichten', 'notizen')
CUSTOM_TEMPLATE_ENDUNGEN = ('.html', '.css', '.json', '.svg')
# Anpassungen/<Team>/quellen/: Bauskripte und Bausteine, die mehrere Themen eines Fachs brauchen (ablage.md, Quellen beim Unterricht)
CUSTOM_QUELLEN_ENDUNGEN = ('.py', '.js', '.css', '.html', '.svg', '.json', '.md', '.txt', '.png', '.jpg', '.jpeg', '.gif',
                           '.webp', '.pdf', '.woff', '.woff2')
CUSTOM_REGEL_WARNUNG, CUSTOM_REGEL_MAX = 120, 200
# Anpassungen/<Team>/formulare/ und praesentationen/: fertige Seiten des Teams (Formulare, Präsentationen fürs Kollegium),
# je eine .html-Datei, kein Lernpaket
CUSTOM_SEITEN_ORDNER = ('formulare', 'praesentationen')
CUSTOM_UNTERORDNER = 'vorlagen/, regeln/, skills/, quellen/, formulare/ und praesentationen/'
RX_HANDBUCH_PLATZHALTER = re.compile(r'\[(?:Titel|Untertitel|Beruf|Thema)[^\]]*\]|\bTODO\b|\*\*|(?:^|\s)##\s')
KI_COMMIT = re.compile(r'(?im)^Co-Authored-By:.*\b(ki|claude|copilot|codex|gemini)\b')   # Commit mit Beteiligung einer KI
VERWEIS = re.compile(r'`(?:python3? )?(\.(?:agents|claude|gemini)/[^`\s<>*…{}$]+|[a-z][a-z-]*\.md)[`\s]')


def _modul(name, pfad):
    sys.dont_write_bytecode = True
    spec = importlib.util.spec_from_file_location(name, pfad)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod



# Schutz (schutz.py): Alle Namen bleiben auch hier erreichbar (pruefen.geschuetzt, pruefen.Regeln, pruefen.git …),
# für main() und für Skripte und Tests, die pruefen.py laden.
schutz = _modul('schutz', os.path.join(HERE, 'schutz.py'))
aktivitaeten = _modul('aktivitaeten', os.path.join(HERE, 'aktivitaeten.py'))   # Aktivitätsordner
personendaten = _modul('personendaten', os.path.join(HERE, 'personendaten.py'))   # Sperre gegen Personendaten
herkunft = _modul('herkunft', os.path.join(HERE, 'herkunft.py'))   # Herkunft von Bildern und Seiten (quellen.md)
globals().update({k: v for k, v in vars(schutz).items() if not k.startswith('__') and k not in globals()
                  and not isinstance(v, type(sys))})
git, geaenderte_dateien, geschuetzt = schutz.git, schutz.geaenderte_dateien, schutz.geschuetzt   # die hier gebrauchten
rechte_zeigen, von_hand, custom_team = schutz.rechte_zeigen, schutz.von_hand, schutz.custom_team
vorlagen_team = custom_team


def doku_fehlt(hb, dateien, seit=None, intern=False):
    """Geänderte Regel- oder Werkzeugdateien ohne Dokumentation. Rückgabe: Liste der Dateien (leer = in Ordnung)."""
    if intern:
        return []
    if not seit:
        relevante = set(dateien)
        basis = schutz.lokal_seit()
        if basis != 'HEAD':   # bereits lokal mit [intern] committete Dateien nicht beim Folge-Commit erneut verlangen
            _, wt = git('diff', '--name-only', '-z', '--diff-filter=ACMR', 'HEAD')
            _, neu = git('ls-files', '-z', '--others', '--exclude-standard')
            offen = set(wt) | set(neu)
            code, log = git('log', '--format=%H%x00%B%x01', '%s..HEAD' % basis)
            if code == 0:
                for eintrag in log.split('\x01'):
                    if '\x00' in eintrag:
                        h, text = eintrag.strip().split('\x00', 1)
                        if '[intern]' not in text:
                            _, d = git('diff-tree', '--no-commit-id', '--name-only', '-r', '-z', h)
                            offen |= set(d)
            relevante &= offen
        pflicht = [p for p in sorted(relevante) if hb.PFLICHT.match(p)]
        return pflicht if pflicht and not any(p in hb.DOKU for p in dateien) else []
    # GitHub: nur Commits einer KI zählen (Co-Authored-By), "[intern]" in der Nachricht nimmt einen Commit aus
    code, log = git('log', '--format=%H%x00%B%x01', '%s..HEAD' % seit)
    if code != 0:
        return []
    pflicht = []
    for eintrag in log.split('\x01'):
        if '\x00' not in eintrag:
            continue
        h, text = eintrag.strip().split('\x00', 1)
        if not KI_COMMIT.search(text) or '[intern]' in text:
            continue
        _, d = git('diff-tree', '--no-commit-id', '--name-only', '-r', '-z', h)
        pflicht += [p for p in d if hb.PFLICHT.match(p)]
    return sorted(set(pflicht)) if pflicht and not any(p in hb.DOKU for p in dateien) else []


def _text(rel):
    with open(os.path.join(ROOT, rel), encoding='utf-8') as f:
        return f.read()


def _rel(muster):
    return sorted(os.path.relpath(p, ROOT).replace(os.sep, '/') for p in glob.glob(os.path.join(ROOT, muster), recursive=True))


def vorlagen_hash():
    """{Vorlage: Hash der <style>- und <script>-Blöcke} (Zeilenenden egal)."""
    return {p: hashlib.sha256('\n'.join(m.group(0) for m in re.finditer(
        r'(?s)<(style|script)\b.*?</\1>', _text(p))).encode('utf-8')).hexdigest() for p in _rel(VORLAGEN)}


def vorlagen_bestaetigen():
    with open(os.path.join(ROOT, VORLAGEN_HASH), 'w', encoding='utf-8', newline='\n') as f:
        f.write(''.join('%s | %s\n' % z for z in sorted(vorlagen_hash().items())))
    print('Vorlagen bestätigt: %s (mit committen).' % VORLAGEN_HASH)
    return 0


RX_SCHUELER = re.compile(r'(?<!Schülerinnen und )(?<!Schülerin oder )(?<!Schülerinnen oder )(?<![\w"„»‚*])Schüler(?:/innen|n|s)?\b(?![a-zäöüß*-])')
RX_PRODUKT = re.compile(r'(?<![./\w])Claude\b')   # der Produktname, nicht der Dateiname CLAUDE.md oder der Ordner .claude/
RX_KLARTEXT = re.compile(r"""(?i)(?:passwor[dt]|kennwort)\w*["']?\s*[:=]\s*["'][^"'\s]{3,}["']""")
RX_LOESUNG_HASH = re.compile(r'<meta\s+name="loesung-hash"\s+content="([^"]*)"')
PASSWORT_DATEI = '.agents/gemeinsam/data/solution-password.txt'
RX_CLOUD_ORDNER = re.compile(r'(?i)^(onedrive(?:[\s_-].*)?|sharepoint(?:[\s_-].*)?|icloud(?:[\s_-].*)?|com~apple~clouddocs|cloudstorage)$')


def cloud_ordner_fehler(wurzel=None):
    """Fehlermeldung, wenn das Repo in einem Cloud-Synchronisationsordner (OneDrive, SharePoint, iCloud) liegt, sonst ''."""
    pfad = os.path.abspath(wurzel or ROOT)
    teile = [t for t in re.split(r'[/\\]+', pfad) if t and not re.fullmatch(r'[A-Za-z]:', t)]
    treffer = next((t for t in teile if RX_CLOUD_ORDNER.match(t)), '')
    if not treffer:
        return ''
    ziel_bsp = r'C:\git\Unterrichtsentwicklung' if os.name == 'nt' else '~/git/Unterrichtsentwicklung'
    return ('Das Projekt liegt in einem Cloud-Synchronisationsordner ("%s" in %s). OneDrive, SharePoint und iCloud '
            'sperren Dateien im Ordner .git und erzeugen Dateikonflikte. Bitte VS Code schließen, den gesamten '
            'Projektordner an einen lokalen Ort außerhalb der Cloud verschieben (z. B. %s) und dort neu öffnen.'
            % (treffer, pfad, ziel_bsp))


def einrichtung_pruefen():
    """Diagnose ('Arzt-Modus') für Schritt 8 der Einrichtung: prüft Rechner, Git, GitHub, Browser, Passwort und Teamordner."""
    import tempfile
    fehler = 0

    def zeile(art, titel, detail):
        nonlocal fehler
        if art == 'FEHLER':
            fehler += 1
        print('  %-8s %-26s %s' % ('[%s]' % art, titel + ':', detail))

    print('Einrichtungs-Prüfung (%s):' % ROOT)
    # 1. Python
    py_ok = sys.version_info >= (3, 9)
    stub = os.name == 'nt' and 'windowsapps' in (sys.executable or '').lower()
    zeile('OK' if py_ok else 'FEHLER', 'Python',
          '%s (%s)%s' % (sys.version.split()[0], sys.executable,
                         ' – Windows-Store-Installation erkannt (funktioniert)' if stub else ''))

    # 2. Ablageort außerhalb von Cloud-Ordnern
    cf = cloud_ordner_fehler(ROOT)
    if cf:
        zeile('FEHLER', 'Ablageort', cf)
    else:
        zeile('OK', 'Ablageort', 'außerhalb von OneDrive/iCloud/SharePoint (%s)' % ROOT)

    # 3. Git-Name & E-Mail
    g_name = git('config', '--get', 'user.name')[1].strip()
    g_mail = git('config', '--get', 'user.email')[1].strip()
    if g_name and g_mail:
        zeile('OK', 'Git-Kennung', '%s <%s>' % (g_name, g_mail))
    else:
        fehlt = ', '.join(k for k, v in (('user.name', g_name), ('user.email', g_mail)) if not v)
        zeile('FEHLER', 'Git-Kennung', '%s fehlt. Einmalig setzen: git config --global user.name "Vorname Nachname" '
              'und git config --global user.email "name@example.org"' % fehlt)

    # 3b. Pre-Push-Hook und veralteter Klon (Neubeginn der Git-Geschichte, neubeginn.py)
    nb = _modul('neubeginn', os.path.join(HERE, 'neubeginn.py'))
    hinweis = nb.hooks_einrichten(ROOT)
    zeile('HINWEIS' if hinweis else 'OK', 'Pre-Push-Hook', hinweis or 'eingerichtet (core.hooksPath = %s)' % nb.HOOKS)
    git('fetch', '--quiet', 'origin', 'main')
    art, e = nb.befund(ROOT)
    if art:
        zeile('FEHLER', 'Git-Geschichte', nb.meldung(art, e)[0][len('FEHLER: '):] + ' Neu klonen: ' + nb.DOKU + '.')
    else:
        zeile('OK', 'Git-Geschichte', 'passt zu GitHub')

    # 4. GitHub-Anmeldung und Teams
    login = schutz.mein_login()
    zustand, meine = schutz.teams_status()
    wz, quelle, _, _ = schutz.rechte()
    if zustand == 'schutz_aus':
        zeile('OK', 'GitHub & Schutz', 'Schutz aus (Einzelbetrieb)%s' % (', angemeldet als @%s' % login if login else ''))
    elif zustand == 'teams_geladen':
        zeile('OK', 'GitHub & Teams', '@%s · Teams: %s · Werkzeug-Verantwortliche: %s'
              % (login or '?', ', '.join(sorted(meine)), 'ja' if wz else 'nein'))
    elif zustand == 'keine_teams':
        zeile('FEHLER', 'GitHub & Teams', 'angemeldet als @%s, aber noch in keinem Team der Organisation "%s" – '
              'bitte Werkzeug-Verantwortliche um Aufnahme bitten' % (login or '?', schutz.organisation() or '?'))
    elif zustand == 'kein_leserecht':
        zeile('HINWEIS', 'GitHub & Teams', 'Anmeldung (@%s) erlaubt kein Lesen der Teams (z. B. Cloud-Sitzung); '
              'verbindlich prüft GitHub nach dem Push' % (login or 'unbekannt'))
    else:
        zeile('HINWEIS', 'GitHub & Teams', 'keine gespeicherte GitHub-Anmeldung oder offline (%s) – beim ersten '
              'Push/Pull im Browser anmelden' % quelle)

    # 5. Browser für seite-pruefen.py
    sp = _modul('seite_pruefen', os.path.join(HERE, 'seite-pruefen.py'))
    b = sp.browser()
    if b:
        zeile('OK', 'Browser (Seitenprüfung)', b)
    else:
        zeile('HINWEIS', 'Browser (Seitenprüfung)', 'kein Edge/Chrome/Chromium gefunden (nur statische Prüfung möglich)')

    # 6. Lehrkraft-Passwort (solution-password.txt)
    sh = _loesung_hash_soll()
    if sh and sh != 'UNGUELTIG':
        zeile('OK', 'Lehrkraft-Passwort', 'Hash vorhanden (%s)' % PASSWORT_DATEI)
    elif sh == 'UNGUELTIG':
        zeile('FEHLER', 'Lehrkraft-Passwort', 'ungültiger Eintrag in %s (neu setzen: python .agents/gemeinsam/scripts/pw-hash.py)' % PASSWORT_DATEI)
    else:
        zeile('HINWEIS', 'Lehrkraft-Passwort', '%s fehlt noch – setzen mit: python .agents/gemeinsam/scripts/pw-hash.py' % PASSWORT_DATEI)

    # 7. Teamordner (nur bei power-automate)
    profil_mod = _modul('profil', os.path.join(HERE, 'profil.py'))
    zustellung = profil_mod.wert('Zustellung', 'power-automate')
    if zustellung == 'download':
        zeile('OK', 'Zustellung', 'Download aus GitHub Actions (kein lokaler Teamordner nötig)')
    else:
        ls = _modul('linkseite', os.path.join(HERE, 'linkseite.py'))
        to = ls.teamordner()
        if to:
            hat_url = os.path.isfile(os.path.join(to, ls.VERKNUEPFUNG))
            zeile('OK' if hat_url else 'HINWEIS', 'Teamordner',
                  '%s%s' % (to, '' if hat_url else ' (Verknüpfung "%s" fehlt im Ordner)' % ls.VERKNUEPFUNG))
        else:
            zeile('HINWEIS', 'Teamordner', 'nicht synchronisiert (Zustellung durch GitHub klappt trotzdem; für Kursbau '
                  'einrichten: python .agents/gemeinsam/scripts/linkseite.py --teamordner)')

    # Schreibprobe im Temp-Ordner
    try:
        probe = tempfile.mkdtemp(prefix='einrichtung-')
        shutil.rmtree(probe, ignore_errors=True)
    except OSError as e:
        zeile('FEHLER', 'Temp-Ordner', 'nicht beschreibbar: %s' % e)

    print('Ergebnis: %s' % ('Alles Wichtige ist startklar.' if not fehler else '%d Punkt(e) bitte zuerst beheben.' % fehler))
    return 1 if fehler else 0


def _loesung_hash_soll():
    """Konfigurierter SHA-256-Hash aus solution-password.txt: '' wenn Datei/Eintrag fehlt, 'UNGUELTIG' bei falschem Format."""
    voll = os.path.join(ROOT, *PASSWORT_DATEI.split('/'))
    if not os.path.isfile(voll):
        return ''
    m = re.search(r'^hash=(\S*)', _text(PASSWORT_DATEI), re.M)
    h = m.group(1).strip() if m else ''
    if not h:
        return ''
    return h if re.fullmatch(r'[0-9a-f]{64}', h) else 'UNGUELTIG'


def _eigene_commits_obenauf(lauf):
    """Für start_pull, wenn merge --ff-only nicht ging: Warten lokale, noch nicht gepushte Commits (gebündelte
    Werkzeug-Commits, abschluss.md) und kam auf origin/main Neues dazu, diese Commits mit git rebase obenauf setzen.
    Nur bei sauberem Arbeitsbaum und wenn kein Rebase, Merge oder Cherry-Pick läuft (so bricht --abort nie einen von Hand
    begonnenen ab). Bei Konflikt: git rebase --abort, alles wie vorher, Rückgabe False (dann der übliche Hinweis)."""
    code, aus = lauf('status', '--porcelain')
    if code != 0 or aus:
        return False
    for name in ('rebase-merge', 'rebase-apply', 'MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD'):
        code, pfad = lauf('rev-parse', '--git-path', name)
        if code != 0 or not pfad or os.path.exists(os.path.join(ROOT, pfad)):
            return False
    code, aus = lauf('rev-list', '--left-right', '--count', 'HEAD...origin/main')
    zahlen = aus.split()
    if code != 0 or len(zahlen) != 2 or not all(z.isdigit() for z in zahlen) or '0' in zahlen:
        return False   # nicht beides: eigene Commits und neue auf GitHub
    code, _ = lauf('rebase', '--quiet', 'origin/main', timeout=60)
    if code == 0:
        return True
    lauf('rebase', '--abort', timeout=30)
    return False


def start_pull(hoechstens_alle=0, hook=''):
    """Holt den Stand von GitHub (git fetch, dann git merge --ff-only origin/main), überschreibt nie lokale Arbeit.
    Warten eigene, noch nicht gepushte Commits und kam auf GitHub Neues dazu, setzt es sie bei sauberem Arbeitsbaum
    mit git rebase obenauf (_eigene_commits_obenauf; bei Konflikt bleibt alles, wie es war, mit Hinweis).
    Ist der Klon nach einem Neubeginn der Git-Geschichte veraltet (neubeginn.py), wird nichts geholt, sondern laut gewarnt.
    Richtet nebenbei den Pre-Push-Hook ein (core.hooksPath, neubeginn.hooks_einrichten).
    Für .vscode/tasks.json beim Öffnen und für die KI-Hooks (.claude/, .gemini/): hoechstens_alle = Minuten seit dem
    letzten Pull/Fetch (Änderungszeit von .git/FETCH_HEAD), in denen nichts geholt wird. hook 'claude' oder 'gemini':
    Rückgabe immer 0 (ein Fehlercode würde die Anfrage blockieren), Hinweise an die KI; bei 'gemini' nur JSON auf stdout."""
    def lauf(*args, timeout=10):
        env = dict(os.environ, GIT_TERMINAL_PROMPT='0', GCM_INTERACTIVE='never')
        try:
            r = schutz.subprocess.run(['git'] + list(args), cwd=ROOT, env=env, timeout=timeout,
                                      stdout=schutz.subprocess.PIPE, stderr=schutz.subprocess.PIPE)
        except (OSError, schutz.subprocess.TimeoutExpired):
            return None, ''
        return r.returncode, (r.stdout.decode('utf-8', 'replace') + '\n' + r.stderr.decode('utf-8', 'replace')).strip()

    def melden(zeilen, code):
        if hook == 'gemini':
            import json
            text = '\n'.join(zeilen)
            print(json.dumps({'hookSpecificOutput': {'additionalContext': text}} if text else {}, ensure_ascii=False))
            return 0
        if zeilen:
            print('\n'.join(zeilen))
        return 0 if hook else code

    if lauf('remote', 'get-url', 'origin')[0] != 0 or lauf('symbolic-ref', '--short', 'HEAD')[1] != 'main':
        return melden([], 0)   # kein GitHub-Anschluss oder bewusst auf einem anderen Branch: nichts tun
    code, pfad = lauf('rev-parse', '--git-path', 'FETCH_HEAD')
    fetch_head = os.path.join(ROOT, pfad) if code == 0 and pfad else ''
    if hoechstens_alle and fetch_head and os.path.isfile(fetch_head):
        import time
        if time.time() - os.path.getmtime(fetch_head) < hoechstens_alle * 60:
            return melden([], 0)
    nb = _modul('neubeginn', os.path.join(HERE, 'neubeginn.py'))
    hooks_hinweis = nb.hooks_einrichten(ROOT)
    code, err = lauf('fetch', '--quiet', 'origin', 'main', timeout=20)
    an_ki = ['  Sag der Lehrkraft kurz, dass der Stand nicht aktualisiert werden konnte, und warum.'] if hook else []
    art, e = nb.befund(ROOT)
    if art:   # auch offline: der zuletzt abgerufene Stand von GitHub zählt
        ki = ['  An die KI: In diesem Ordner nichts committen, nicht pushen, kein git pull, rebase oder merge. Sag der '
              'Lehrkraft, dass neu geklont werden muss, und führe sie durch die Schritte oben.'] if hook else []
        return melden(nb.meldung(art, e) + ki, 1)
    if code == 0:
        code, err = lauf('merge', '--ff-only', '--quiet', 'origin/main', timeout=20)
        if code == 0 or (code is not None and _eigene_commits_obenauf(lauf)):
            return melden([hooks_hinweis] if hooks_hinweis else [], 0)
    low = err.lower()
    if code is None or 'could not resolve host' in low or 'unable to access' in low or 'connection' in low:
        # Offline beim Öffnen ist kein Fehler, das Panel muss nicht rot aufspringen; die Drosselung gilt auch dann
        if fetch_head and os.path.isfile(fetch_head):
            os.utime(fetch_head, None)
        return melden(['HINWEIS: GitHub ist gerade nicht erreichbar – es wird mit dem letzten Stand auf diesem Rechner gearbeitet.'], 0)
    zeilen = ['HINWEIS beim automatischen Aktualisieren (git fetch, git merge --ff-only origin/main):',
              '  Der Ordner hat lokale Änderungen oder nicht hochgeladene Commits und wurde deshalb nicht überschrieben.']
    if err:
        zeilen.append('  Git-Meldung: ' + err.splitlines()[0])
    zeilen.append('  Was tun: Öffne das KI-Fenster und sag Bescheid (oder nutze bei einem festgefahrenen Stand: '
                  'python .agents/gemeinsam/scripts/pruefen.py --retten).')
    return melden(zeilen + an_ki, 1)


def start_pull_immer(minuten):
    """Für .vscode/tasks.json: holt den Stand beim Öffnen und danach alle N Minuten, solange VS Code offen ist
    (start_pull, also nie lokale Arbeit überschreiben). Meldet nur, wenn ein neuer Stand kam oder sich ein Hinweis ändert."""
    import contextlib
    import io
    import time

    def kopf():
        try:
            r = schutz.subprocess.run(['git', 'rev-parse', 'HEAD'], cwd=ROOT, timeout=10,
                                      stdout=schutz.subprocess.PIPE, stderr=schutz.subprocess.DEVNULL)
            return r.stdout.decode('ascii', 'replace').strip()
        except (OSError, schutz.subprocess.TimeoutExpired):
            return ''

    print('Holt den Stand von GitHub jetzt und alle %g Minuten, solange VS Code offen ist. '
          'Lokale Arbeit wird nie überschrieben.' % minuten, flush=True)
    zuletzt = None
    while True:
        vor, puffer = kopf(), io.StringIO()
        with contextlib.redirect_stdout(puffer):
            start_pull()
        text, nach, zeit = puffer.getvalue().strip(), kopf(), time.strftime('%H:%M')
        if vor and nach and nach != vor:
            # neu von GitHub = was origin/main hat und der alte Stand nicht (nach einem Rebase zählen die eigenen,
            # obenauf gesetzten Commits so nicht mit)
            r = schutz.subprocess.run(['git', 'rev-list', '--count', vor + '..origin/main'], cwd=ROOT,
                                      stdout=schutz.subprocess.PIPE, stderr=schutz.subprocess.DEVNULL)
            n = r.stdout.decode('ascii', 'replace').strip() or '?'
            if n != '0':
                print('%s  Neuer Stand geholt (%s Commit%s).' % (zeit, n, '' if n == '1' else 's'), flush=True)
        if text and text != zuletzt:
            print('%s  %s' % (zeit, text), flush=True)
        zuletzt = text
        time.sleep(minuten * 60)


def _pfad_aus_fehlermeldung(text):
    """Extrahiert einen isolierbaren Pfad unter Unterricht/, Notizen/ oder Anpassungen/ am Anfang einer Fehlermeldung, sonst ''."""
    m = re.match(r'^((?:Unterricht|Notizen|[Aa]npassungen)/[^\s:]+?)(?::\s|\s+liegt in keinem Themenordner\b)', text)
    return m.group(1) if m else ''


def _beruehrt_zurueck(akt_dateien, zurueck):
    """Teilmenge von zurueck, die von mindestens einer Datei in akt_dateien berührt wird."""
    getroffen = set()
    for h in zurueck:
        for p in akt_dateien:
            if p == h or (h.endswith('/') and p.startswith(h)) or (p.endswith('/') and h.startswith(p)):
                getroffen.add(h)
                break
    return sorted(getroffen)


def _aktueller_push_dateien(angabe):
    """Geänderte Dateien für --aktueller-push <vorher>..<kopf>. None, wenn die Angabe fehlt oder ungültig ist."""
    if not angabe or '..' not in angabe:
        return None
    vorher, kopf = angabe.split('..', 1)
    vorher, kopf = vorher.strip(), kopf.strip() or 'HEAD'
    if not vorher or set(vorher) == {'0'} or git('cat-file', '-e', '%s^{commit}' % vorher)[0] != 0:
        _, d = git('diff-tree', '--no-commit-id', '--name-only', '-r', '-z', kopf)
        return set(d)
    code, d = git('diff', '--name-only', '-z', '--no-renames', vorher, kopf)
    return set(d) if code == 0 else None


def abschluss_zurueckgehalten(datei, aktueller_push=None):
    """Abschluss-Prüfung im Workflow nach dem Zustellen: Exit 1 nur, wenn der aktuelle Push Zurückgehaltenes verursacht/berührt hat."""
    try:
        with open(datei, encoding='utf-8') as f:
            zurueck = sorted({z.strip() for z in f if z.strip()})
    except OSError:
        zurueck = []
    if not zurueck:
        print('Nichts zurückgehalten.')
        return 0
    akt = _aktueller_push_dateien(aktueller_push)
    eigene = sorted(zurueck) if akt is None else _beruehrt_zurueck(akt, zurueck)
    fremde = sorted(set(zurueck) - set(eigene))
    summary = os.environ.get('GITHUB_STEP_SUMMARY', '').strip()
    if eigene:
        liste = ' '.join(eigene)
        print(('::error::' if AUF_GITHUB else 'FEHLER: ')
              + 'Zurückgehalten, nicht zugestellt: %s (siehe Meldungen im Schritt Prüfen). Alles andere wurde zugestellt. '
                'Lösung: Fehler beheben und pushen, oder – bei Schutzmeldungen – Änderung durch das genannte Team bzw. '
                'Werkzeug-Verantwortliche per "Re-run jobs" freigeben.' % liste)
        if summary:
            with open(summary, 'a', encoding='utf-8') as s:
                s.write('### Zurückgehalten in diesem Push\nNicht zugestellt: `%s`\n' % '`, `'.join(eigene))
        return 1
    liste = ' '.join(fremde)
    print(('::warning::' if AUF_GITHUB else 'WARNUNG: ')
          + 'Offener Rückhalt aus einem früheren Push (weiterhin nicht zugestellt): %s. '
            'Deine eigenen Änderungen in diesem Push sind fehlerfrei und wurden zugestellt.' % liste)
    if summary:
        with open(summary, 'a', encoding='utf-8') as s:
            s.write('### Hinweis: Offener Rückhalt aus einem früheren Push\n'
                    'Deine Änderungen wurden vollständig zugestellt. Weiterhin zurückgehalten aus einem früheren Push: `%s`\n'
                    % '`, `'.join(fremde))
    return 0


def _ist_aktivitaets_anleitung(rel):
    """Anleitung in einem Test- oder KI-Chat-Ordner neben der .mbz (aktivitaeten.py)."""
    return aktivitaeten.ist_anleitung(os.path.join(ROOT, *rel.split('/')))


def textregeln(dateien):
    """Regeln, die ein Skript prüft (statt Prosa): in geänderten Seiten und Regeln immer "Schülerinnen und Schüler"
    (nie "Schüler" allein, nie "Schüler/innen"; "Schüler*innen" nur als Zitat aus dem Leitbild), in Seiten kein
    Passwort im Klartext und bei vorhandener solution-password.txt überall in Unterricht/ derselbe gültige loesung-hash."""
    fehler = []
    soll_hash = _loesung_hash_soll()
    if soll_hash == 'UNGUELTIG':
        fehler.append('%s: "hash=" enthält keinen gültigen SHA-256-Hash (neu setzen mit pw-hash.py).' % PASSWORT_DATEI)
        soll_hash = ''
    pruef_dateien = set(dateien)
    if PASSWORT_DATEI in pruef_dateien and soll_hash:   # Passwort geändert: alle Seiten in Unterricht/ gegenprüfen
        pruef_dateien |= set(_rel('Unterricht/**/*.html'))
    for p in sorted(pruef_dateien):
        p_low = p.lower()
        seite = p_low.endswith('.html') and (p.startswith('Unterricht/') or (p_low.startswith('anpassungen/') and any(
            '/%s/' % o in p_low for o in ('vorlagen', 'formulare'))))   # praesentationen/: fürs Kollegium, nicht für Lernende
        regel = p == 'AGENTS.md' or (p_low.startswith(('.agents/', '.claude/', 'anpassungen/')) and p_low.endswith('.md'))
        if not (seite or regel) or not os.path.isfile(os.path.join(ROOT, p)):
            continue
        t = _text(p)
        if p in dateien:   # Sprach- und Klartextprüfung nur für tatsächlich geänderte Dateien
            if p == 'AGENTS.md' or (p_low.startswith(('.agents/', 'anpassungen/')) and p_low.endswith('.md')):   # Rückfallschutz: Das Werkzeug ist KI-neutral
                for m in list(RX_PRODUKT.finditer(t))[:3]:
                    fehler.append('%s: "%s" heißt hier "die KI" (die Regeln gelten für jede KI; Dateinamen wie CLAUDE.md oder .claude/ '
                                  'sind erlaubt). Stelle: …%s…' % (p, m.group(0), t[max(0, m.start() - 25):m.end() + 15].replace('\n', ' ')))
            for m in list(RX_SCHUELER.finditer(t))[:3]:
                fehler.append('%s: "%s" – immer "Schülerinnen und Schüler" (richtig gebeugt), nie "Schüler" allein und nie '
                              '"Schüler/innen" (Stelle: …%s…).' % (p, m.group(0), t[max(0, m.start() - 25):m.end() + 15].replace('\n', ' ')))
        if seite:
            ohne = re.sub(r'(?s)<!--.*?-->', '', t)
            gefunden = RX_LOESUNG_HASH.findall(ohne)
            ungueltig = [h for h in gefunden if h and not re.fullmatch(r'[0-9a-f]{64}', h)]
            for _ in ungueltig:
                fehler.append('%s: <meta name="loesung-hash"> enthält keinen SHA-256-Hash (nie ein Passwort im Klartext).' % p)
            if p in dateien and RX_KLARTEXT.search(ohne):
                fehler.append('%s: sieht nach einem Passwort im Klartext aus (nur der Hash aus solution-password.txt gehört in eine Seite).' % p)
            if (soll_hash and not ungueltig and p.startswith('Unterricht/')
                    and not p.endswith('/Vorschau.html') and not _ist_aktivitaets_anleitung(p)):
                hat_loesung = bool(re.search(r'class="[^"]*\b(?:sol|answers)\b', ohne))
                if p.endswith('/index.html') or gefunden or hat_loesung:
                    if not gefunden or gefunden == ['']:
                        fehler.append('%s: <meta name="loesung-hash"> fehlt oder ist leer (erwartet wird der Hash aus %s; '
                                      'übertragen mit: python .agents/gemeinsam/scripts/pw-hash.py --uebertragen).' % (p, PASSWORT_DATEI))
                    elif gefunden != [soll_hash]:
                        fehler.append('%s: <meta name="loesung-hash"> passt nicht zu %s (übertragen mit: '
                                      'python .agents/gemeinsam/scripts/pw-hash.py --uebertragen).' % (p, PASSWORT_DATEI))
    return fehler


GROESSE_MAX = 5 * 1024 * 1024   # größer gehört nicht in Git
BAUSTEIN_MAX = 1 * 1024 * 1024   # quellen/ und Anpassungen/ sind Baukästen, keine Archive (ablage.md)
ORIGINAL_ENDUNGEN = ('.doc', '.docx', '.docm', '.ppt', '.pptx', '.pptm', '.odt', '.odp', '.ods', '.xls', '.xlsx', '.xlsm',
                       '.stl', '.7z', '.rar', '.tar', '.gz', '.tgz')
MBZ_VORLAGEN = re.compile(r'^\.agents/skills/(?:moodle-test|moodle-ki-chat|moodle-forum)/templates/[^/]+\.mbz$')


def mbz_erlaubt(p):
    """Eine .mbz darf nur als Vorlage eines Skills oder als <Ordnername>.mbz in einem Aktivitätsordner in Git
    (aktivitaeten.ist_sicherung, Arten aus aktivitaeten.ARTEN)."""
    return bool(MBZ_VORLAGEN.match(p)) or aktivitaeten.ist_sicherung(p)


def unterrichtsmaterial_quelle(p):
    """Datei in Unterricht/…/<Thema>/quellen/ (unterrichtsmaterial.ist_quelle)."""
    t = p.replace(os.sep, '/').split('/')
    return len(t) >= 7 and t[0] == 'Unterricht' and t[5] == 'quellen'


def dateigroessen(dateien):
    """Repo klein halten: Eine neue oder geänderte Datei über 5 MB ist ein Fehler, in <Thema>/quellen/ und Anpassungen/ schon
    über 1 MB, dazu Office-Dateien, 3D-Modelle und Archive dort (Originale werden nicht aufgehoben); .h5p und .zip gehören nie in Git,
    .mbz nur als <Ordnername>.mbz im Aktivitätsordner (aktivitaeten.py) oder als Vorlage der Skills moodle-test, moodle-ki-chat und moodle-forum."""
    fehler = []
    for p in sorted(dateien):
        voll = os.path.join(ROOT, p)
        if not os.path.isfile(voll):
            continue
        endung = os.path.splitext(p)[1].lower()
        groesse = os.path.getsize(voll)
        quelle = unterrichtsmaterial_quelle(p)
        custom = p.lower().startswith('anpassungen/')
        if endung in ('.h5p', '.zip') or (endung == '.mbz' and not mbz_erlaubt(p)):
            fehler.append('%s: %s-Dateien gehören nicht in Git (nur die Quelle, Lernpakete und Kurse baut GitHub; '
                          'Sicherungen von Aktivitäten nur als <Ordnername>.mbz in ihrem Ordner).' % (p, endung))
        elif (quelle or custom) and endung in ORIGINAL_ENDUNGEN:
            fehler.append('%s: %s-Originale werden in %s nicht aufgehoben (ablage.md): beim Bauen nur in NurLokal/.'
                          % (p, endung, 'Anpassungen/' if custom else 'quellen/'))
        elif (quelle or custom) and groesse > BAUSTEIN_MAX:
            fehler.append('%s: %.1f MB, in %s höchstens 1 MB (ablage.md). Fotos verkleinern (JPG, lange Kante '
                          '1600 Pixel, Qualität 80), aus PDFs nur die nötigen Seiten, Originale nicht aufheben.'
                          % (p, groesse / 1048576, 'Anpassungen/' if custom else 'quellen/'))
        elif groesse > GROESSE_MAX:
            fehler.append('%s: %.1f MB, über %d MB. Das Repo bleibt klein: Die Datei gehört nicht in Git '
                          '(Fotos verkleinern, lange Kante 1600 Pixel genügt).' % (p, groesse / 1048576, GROESSE_MAX // 1048576))
    return fehler


def custom_pruefen(dateien, hb, auch_geloeschte=()):
    """Prüft geänderte Dateien im Abteilungs-Baukasten Anpassungen/<team>/: Schreibweise, Symlinks, Whitelist (vorlagen/, regeln/*.md,
    skills/<name>/ mit .md und statischen templates/), SKILL.md-Kopf (inkl. Pflichtfeld erweitert: und Handbuch-Tauglichkeit),
    gelöschte SKILL.md mit verbliebenen Nebendateien, Zeilenlimits für regeln/*.md und Verweise.
    Rückgabe: (Fehler, Warnungen), jeder Eintrag beginnt mit '<pfad>: '."""
    fehler, warnungen = [], []
    custom_dateien = [p for p in sorted(dateien) if custom_team(p) and os.path.lexists(os.path.join(ROOT, p))]
    geloeschte_skill_md = [p for p in sorted(set(auch_geloeschte) - set(dateien))
                           if custom_team(p) and len(p.split('/')) == 5 and p.split('/')[2] == 'skills' and p.endswith('/SKILL.md')]
    for gp in geloeschte_skill_md:
        gt = gp.split('/')
        rest = [r for r in _rel('Anpassungen/%s/skills/%s/**/*' % (gt[1], gt[3])) if os.path.isfile(os.path.join(ROOT, *r.split('/')))]
        if rest:
            fehler.append('%s: Im Skill-Ordner Anpassungen/%s/skills/%s/ wurde die SKILL.md gelöscht, es liegen dort aber noch '
                          'Dateien (ganzen Skill-Ordner löschen oder SKILL.md behalten).' % (rest[0], gt[1], gt[3]))
    if not custom_dateien:
        return fehler, warnungen
    root_real = os.path.realpath(ROOT) + os.sep
    schutz_aktiv = schutz.schutz_an()
    werkzeug_skills = {q.split('/')[-2] for q in _rel('.agents/skills/*/SKILL.md')}
    erweiterbar = sorted(werkzeug_skills - set(NICHT_ERWEITERBAR))
    namen_agents = {q.rsplit('/', 1)[-1] for q in _rel('.agents/**/*.md')}
    team_namen = {}
    for p in custom_dateien:
        voll = os.path.join(ROOT, *p.split('/'))
        if os.path.islink(voll) or not os.path.realpath(voll).startswith(root_real):
            fehler.append('%s: Symlinks sind in Anpassungen/ nicht erlaubt.' % p)
            continue
        if not os.path.isfile(voll):
            continue
        t = p.split('/')
        soll_team = 'Eigene' if not schutz_aktiv and t[1].lower() == 'eigene' else t[1].lower()
        if t[0] != 'Anpassungen' or t[1] != soll_team:
            fehler.append('%s: Schreibweise muss exakt "Anpassungen/%s/…" lauten (Teamname klein wie auf GitHub, Einzelbetrieb "Anpassungen/Eigene/").' % (p, soll_team))
            continue
        if len(t) < 4:
            fehler.append('%s: Dateien direkt in Anpassungen/<Team>/ sind nicht erlaubt (erlaubt sind nur die Unterordner '
                          '%s).' % (p, CUSTOM_UNTERORDNER))
            continue
        team, unter = t[1], t[2]
        if unter == 'vorlagen':
            ok_vorlage = (len(t) == 4 and t[3].lower().endswith('.html')) or (
                len(t) == 5 and t[3] == 'kern' and (t[4].endswith('.stil.css') or t[4].endswith('.script.js')))
            if not ok_vorlage:
                fehler.append('%s: In Anpassungen/<Team>/vorlagen/ sind nur <Name>.html und kern/<Name>.stil.css|.script.js erlaubt.' % p)
            continue
        if unter == 'regeln':
            if len(t) != 4 or not t[3].lower().endswith('.md'):
                fehler.append('%s: In Anpassungen/<Team>/regeln/ sind nur flache .md-Dateien erlaubt.' % p)
                continue
            zeilen = len(_text(p).splitlines())
            if zeilen > CUSTOM_REGEL_MAX:
                fehler.append('%s: %d Zeilen (höchstens %d in Anpassungen/<Team>/regeln/): auf mehrere Dateien aufteilen.' % (p, zeilen, CUSTOM_REGEL_MAX))
            elif zeilen > CUSTOM_REGEL_WARNUNG:
                warnungen.append('%s: %d Zeilen (Richtwert höchstens %d in Anpassungen/<Team>/regeln/): bald auf mehrere Dateien aufteilen.' % (p, zeilen, CUSTOM_REGEL_WARNUNG))
        elif unter == 'skills':
            if len(t) < 5:
                fehler.append('%s: In Anpassungen/<Team>/skills/ gehört jeder Skill in einen eigenen Ordner Anpassungen/<Team>/skills/<Name>/SKILL.md.' % p)
                continue
            skill_name = t[3]
            skill_md = os.path.join(ROOT, 'Anpassungen', team, 'skills', skill_name, 'SKILL.md')
            if not os.path.isfile(skill_md):
                fehler.append('%s: Im Skill-Ordner Anpassungen/%s/skills/%s/ fehlt die SKILL.md.' % (p, team, skill_name))
            endung = os.path.splitext(t[-1])[1].lower()
            ok_skill = (len(t) == 5 and endung == '.md') or (
                len(t) >= 6 and t[4] == 'templates' and endung in CUSTOM_TEMPLATE_ENDUNGEN)
            if not ok_skill:
                fehler.append('%s: In Anpassungen/<Team>/skills/<Name>/ sind nur .md-Dateien und statische templates/ '
                              '(.html, .css, .json, .svg) erlaubt; ausführbare Skripte gehören ins Werkzeug.' % p)
                continue
            if len(t) == 5 and t[4] == 'SKILL.md':
                inhalt = _text(p).replace('\r\n', '\n')
                k = re.match(r'---\n(.*?)\n---\n', inhalt, re.S)
                feld = dict(re.findall(r'(?m)^(name|description|erweitert):[ \t]*(.*)$', k.group(1))) if k else {}
                if feld.get('name') != skill_name:
                    fehler.append('%s: Im Kopf muss "name: %s" stehen (wie der Ordnername).' % (p, skill_name))
                desc = feld.get('description', '').strip()
                if not desc or ': ' in desc:
                    fehler.append('%s: Im Kopf fehlt "description:" oder sie enthält einen Doppelpunkt mit Leerzeichen.' % p)
                elif len(desc) > BUDGET_BESCHREIBUNG:
                    fehler.append('%s: "description" hat %d Zeichen (höchstens %d).' % (p, len(desc), BUDGET_BESCHREIBUNG))
                erw = feld.get('erweitert', '').strip()
                if not erw:
                    vorschlag = difflib.get_close_matches(skill_name, erweiterbar, n=1)
                    tipp = ' (z. B. "erweitert: %s")' % vorschlag[0] if vorschlag else ''
                    fehler.append('%s: Im Kopf fehlt das Pflichtfeld "erweitert: <werkzeug-skill>"%s.' % (p, tipp))
                elif erw in NICHT_ERWEITERBAR:
                    fehler.append('%s: "%s" ist ein System-Skill und lässt sich nicht über Anpassungen/ erweitern.' % (p, erw))
                elif erw not in werkzeug_skills:
                    vorschlag = difflib.get_close_matches(erw, erweiterbar, n=1)
                    tipp = ' Meintest du "%s"?' % vorschlag[0] if vorschlag else ''
                    fehler.append('%s: "erweitert: %s" nennt keinen vorhandenen Werkzeug-Skill.%s' % (p, erw, tipp))
                if desc:
                    bsp = hb.beispiel(desc, inhalt)
                    if RX_PRODUKT.search(desc) or RX_HANDBUCH_PLATZHALTER.search(desc) or RX_PRODUKT.search(bsp) or RX_HANDBUCH_PLATZHALTER.search(bsp):
                        fehler.append('%s: Beschreibung oder Beispiel enthält Platzhalter, Markdown-Zeichen oder einen Produktnamen (nicht handbuchtauglich).' % p)
        elif unter == 'quellen':
            if os.path.splitext(t[-1])[1].lower() not in CUSTOM_QUELLEN_ENDUNGEN:
                fehler.append('%s: In Anpassungen/<Team>/quellen/ sind nur Bauskripte und Bausteine erlaubt (%s).'
                              % (p, ', '.join(CUSTOM_QUELLEN_ENDUNGEN)))
                continue
        elif unter in CUSTOM_SEITEN_ORDNER:
            if len(t) != 4 or not t[3].lower().endswith('.html'):
                fehler.append('%s: In Anpassungen/<Team>/%s/ sind nur einzelne .html-Dateien erlaubt (keine Unterordner).' % (p, unter))
            continue
        else:
            fehler.append('%s: In Anpassungen/<Team>/ sind nur die Unterordner %s erlaubt.' % (p, CUSTOM_UNTERORDNER))
            continue
        if p.lower().endswith('.md'):
            if team not in team_namen:
                team_namen[team] = namen_agents | {q.rsplit('/', 1)[-1] for q in _rel('Anpassungen/%s/**/*.md' % team)}
            for v in sorted(set(VERWEIS.findall(_text(p) + ' '))):
                ziel = v.rstrip('.,;:)')
                if not (os.path.exists(os.path.join(ROOT, ziel)) if '/' in v else ziel in team_namen[team]):
                    fehler.append('%s: Der Verweis `%s` führt ins Leere (die Datei gibt es nicht).' % (p, v))
    return fehler, warnungen


def testfall_hinweise(dateien):
    """Hinweise (keine Fehler): Skills mit Ordner testfaelle/, deren Dateien geändert sind (außer in testfaelle/ selbst).
    Testfälle laufen nicht auf GitHub (sie brauchen die KI), der Hinweis erinnert daran (handbuch.md, Testfälle)."""
    skills = set()
    for p in dateien:
        t = p.split('/')
        if len(t) >= 4 and t[0] == '.agents' and t[1] == 'skills' and t[3] != 'testfaelle' \
                and os.path.isdir(os.path.join(ROOT, '.agents', 'skills', t[2], 'testfaelle')):
            skills.add(t[2])
    return ['Skill %s geändert: Testfälle laufen lassen (Helfer skill-tester) und Ergebnis in die Commit-Nachricht '
            '(z. B. "Testfälle 4/4").' % s for s in sorted(skills)]


SPIEGEL_DATEIEN = '.agents/spiegel/dateien'


def spiegel_seiten_verweise(wurzel=None):
    """Seiten im Spiegel (.agents/spiegel/dateien/) laden Kern-Dateien aus .agents/. sync-vorlage.py gleicht nur
    Unterricht/ ab: Verschwindet eine Kern-Datei, liesse sich die Beispielseite nicht mehr bauen."""
    wurzel = wurzel or ROOT
    basis = os.path.join(wurzel, SPIEGEL_DATEIEN)
    fehler = []
    for seite in sorted(glob.glob(os.path.join(basis, '**', '*.html'), recursive=True)):
        with open(seite, encoding='utf-8', errors='replace') as f:
            html = f.read()
        ordner = os.path.relpath(os.path.dirname(seite), basis)
        for ref in sorted(set(re.findall(r'(?:src|href)="([^"#?]*\.agents/[^"#?]+)"', html))):
            ziel = os.path.normpath(os.path.join(ordner, ref))
            if ziel.startswith('..') or not (os.path.exists(os.path.join(wurzel, ziel))
                                             or os.path.exists(os.path.join(basis, ziel))):
                fehler.append('%s: Der Verweis "%s" führt ins Leere (Seite im Spiegel mit sync-vorlage.py in einer '
                              'Testkopie abgleichen).' % (os.path.relpath(seite, wurzel).replace(os.sep, '/'), ref))
    return fehler


def selbsttest():
    """Fehler im Werkzeug selbst: Kopf der Skills und Helfer, tote Verweise, geänderte Vorlagen."""
    fehler = []
    skills, helfer = _rel('.agents/skills/*/SKILL.md'), _rel('.agents/helfer/*.md')
    for p in skills + helfer:
        k = re.match(r'---\n(.*?)\n---\n', _text(p), re.S)
        feld = dict(re.findall(r'(?m)^(name|description):[ \t]*(.*)$', k.group(1))) if k else {}
        soll = p.split('/')[-2] if p in skills else p.split('/')[-1][:-3]
        if feld.get('name') != soll:
            fehler.append('%s: Im Kopf muss "name: %s" stehen (wie der %s).' % (p, soll, 'Ordner' if p in skills else 'Dateiname'))
        if not feld.get('description') or ': ' in feld['description']:
            fehler.append('%s: Im Kopf fehlt "description:" oder sie enthält einen Doppelpunkt mit Leerzeichen '
                          '(dann wird der Kopf nicht gelesen).' % p)
    try:   # erzeugte Anbindung (Verweise in .claude/skills/, .gemini/settings.json) gleicht der Quelle
        for rel, zustand in _modul('anbindung', os.path.join(HERE, 'anbindung.py')).abweichungen(ROOT):
            fehler.append('Anbindung %s %s: python .agents/gemeinsam/scripts/pruefen.py --erneuern ausführen.' % (rel, zustand))
    except Exception as e:
        fehler.append('Anbindung nicht prüfbar: %s' % e)
    try:   # Schulprofil (schule.txt): Pflichtangaben, Auswahlwerte, Zahlen, Klassenmuster, Niveaus
        profil = _modul('profil', os.path.join(HERE, 'profil.py'))
        fehler += profil.pruefen()
        # Die Anteile der Niveaus setzt sync-vorlage.py --vorlagen in Vorlage (LW_PROFIL) und scorm-api.js (LEVEL_WEIGHT) ein.
        # Die Bestehensgrenze steht noch fest im Manifest (0.7) und in scorm-api.js: Eine andere gälte nur im Kurs, nicht im Lernpaket.
        if profil.wert('Bestehensgrenze', '') != '70':
            fehler.append('schule.txt: Die Bestehensgrenze lässt sich noch nicht ändern (Lernpakete rechnen fest mit 70 %). '
                          'Bitte zurücksetzen.')
        sync = _modul('sync_vorlage', os.path.join(HERE, 'sync-vorlage.py'))
        fach = sync.lesen(sync.FACH)[0]
        if sync.bewertung_einsetzen(fach, 'Standardvorlage.html') != fach or sync.scorm_api_abweichung():
            fehler.append('Die Gewichtung der Niveaus in Vorlage oder scorm-api.js passt nicht zum Schulprofil (schule.txt): '
                          'python .agents/gemeinsam/scripts/sync-vorlage.py --vorlagen ausführen.')
    except Exception as e:
        fehler.append('Schulprofil nicht prüfbar: %s' % e)
    namen = {q.rsplit('/', 1)[-1] for q in _rel('.agents/**/*.md')}   # Regeln liegen auch in den Skill-Ordnern
    for p in ['AGENTS.md'] + skills + helfer + _rel('.agents/gemeinsam/regeln/**/*.md'):
        for v in sorted(set(VERWEIS.findall(_text(p) + ' '))):
            ziel = v.rstrip('.,;:)')
            if not (os.path.exists(os.path.join(ROOT, ziel)) if '/' in v else v in namen):
                fehler.append('%s: Der Verweis `%s` führt ins Leere (die Datei gibt es nicht).' % (p, v))
    soll = {}
    if os.path.isfile(os.path.join(ROOT, VORLAGEN_HASH)):
        soll = dict(z.split(' | ') for z in _text(VORLAGEN_HASH).splitlines() if ' | ' in z)
    ist = vorlagen_hash()
    anders = sorted(p for p in set(ist) | set(soll) if ist.get(p) != soll.get(p))
    if anders:
        fehler.append('Vorlage geändert (<style> oder <script>): %s. War das gewollt, mit "python .agents/gemeinsam/scripts/'
                      'pruefen.py --vorlage-bestaetigen" bestätigen und %s mit committen, sonst die Änderung zurücknehmen.'
                      % (', '.join(anders), VORLAGEN_HASH))
    try:   # Die Kern-Dateien (kern/) stammen aus den Vorlagen: Weichen sie ab, laden die Seiten veralteten Stil oder Script
        sync = _modul('sync_vorlage', os.path.join(HERE, 'sync-vorlage.py'))
        for p, zustand in sync.kern_abweichungen(sync.lesen(sync.FACH)[0]):
            fehler.append('Kern-Datei %s %s: python .agents/gemeinsam/scripts/sync-vorlage.py --vorlagen ausführen.'
                          % (os.path.relpath(p, ROOT).replace(os.sep, '/'), zustand))
        for datei, _ in sync.src_abweichungen(sync.lesen(sync.FACH)[0]):   # Quell-Module (templates/src/) = Vorlage
            fehler.append('Quell-Module .agents/gemeinsam/templates/src/%s/ passen nicht zu Standardvorlage.html: '
                          'python .agents/gemeinsam/scripts/sync-vorlage.py --vorlagen ausführen.' % datei)
        for datei in sync.src_ordner():
            for m in sync.src_module(datei):
                n = sync._lf(m).count('\n')
                if n > sync.SRC_ZEILEN:
                    fehler.append('Quell-Modul %s hat %d Zeilen (höchstens %d): in zwei Module teilen (an einer '
                                  'Abschnittsüberschrift, Nummer dazwischen wählen).'
                                  % (os.path.relpath(m, ROOT).replace(os.sep, '/'), n, sync.SRC_ZEILEN))
        fach = sync.lesen(sync.FACH)[0]
        if sync.SCHULFARBEN.search(fach) and sync.schulfarben_einsetzen(fach, 'Standardvorlage.html') != fach:   # Schulfarben = Schulprofil
            fehler.append('Standardvorlage.html: Schulfarben passen nicht zum Schulprofil (schule.txt): '
                          'python .agents/gemeinsam/scripts/sync-vorlage.py --vorlagen ausführen.')
    except Exception as e:
        fehler.append('Kern-Dateien nicht prüfbar: %s' % e)
    fehler += spiegel_seiten_verweise()
    # Zeilenbudget: Was in jeder Sitzung im Kontext steht, bleibt klein (Regeln straffen, Plan Phase 4)
    def zeilen(rel):
        return len(_text(rel).splitlines())

    def groesse(rel):
        return len(_text(rel).encode('utf-8'))
    if zeilen('AGENTS.md') > BUDGET_ANWEISUNG:
        fehler.append('AGENTS.md hat %d Zeilen (höchstens %d): Was nicht in jeder Sitzung gelten muss, gehört in eine Regeldatei.'
                      % (zeilen('AGENTS.md'), BUDGET_ANWEISUNG))
    if groesse('AGENTS.md') > BUDGET_ANWEISUNG_BYTES:
        fehler.append('AGENTS.md hat %d Bytes (höchstens %d): Was schon in einer Regeldatei steht, nur verweisen.'
                      % (groesse('AGENTS.md'), BUDGET_ANWEISUNG_BYTES))
    for p in _rel('.agents/gemeinsam/regeln/*.md'):
        if p.endswith('-admin.md'):
            continue
        if zeilen(p) > BUDGET_REGELDATEI:
            fehler.append('%s hat %d Zeilen (höchstens %d): kürzen oder Nachschlagewerk in eine Datei *-admin.md auslagern.'
                          % (p, zeilen(p), BUDGET_REGELDATEI))
        if groesse(p) > BUDGET_REGELDATEI_BYTES:
            fehler.append('%s hat %d Bytes (höchstens %d): kürzen oder Nachschlagewerk in eine Datei *-admin.md auslagern.'
                          % (p, groesse(p), BUDGET_REGELDATEI_BYTES))
    da = [n for n in SEITENREGELN if os.path.isfile(os.path.join(ROOT, '.agents/gemeinsam/regeln', n))]
    summe = sum(zeilen('.agents/gemeinsam/regeln/' + n) for n in da)
    if summe > BUDGET_SEITENREGELN:
        fehler.append('Die Regeln für eine Seite (%s) haben zusammen %d Zeilen (höchstens %d): kürzen oder Nachschlagewerk auslagern.'
                      % (', '.join(SEITENREGELN), summe, BUDGET_SEITENREGELN))
    summe = sum(groesse('.agents/gemeinsam/regeln/' + n) for n in da)
    if summe > BUDGET_SEITENREGELN_BYTES:
        fehler.append('Die Regeln für eine Seite (%s) haben zusammen %d Bytes (höchstens %d): kürzen oder Nachschlagewerk auslagern.'
                      % (', '.join(SEITENREGELN), summe, BUDGET_SEITENREGELN_BYTES))
    for p in skills:
        k = re.match(r'---\n(.*?)\n---\n', _text(p), re.S)
        d = re.search(r'(?m)^description:[ \t]*(.*)$', k.group(1)) if k else None
        if d and len(d.group(1)) > BUDGET_BESCHREIBUNG:
            fehler.append('%s: "description" hat %d Zeichen (höchstens %d, sie steht in jeder Sitzung im Kontext).'
                          % (p, len(d.group(1)), BUDGET_BESCHREIBUNG))
    return ['Selbsttest: ' + t for t in fehler]


def spiegel_betroffen(dateien):
    """Landet eine geänderte Datei im Spiegel (Freigabe in oeffentlich.txt) oder ändert sie, wie er gebaut oder
    geprüft wird (.agents/spiegel/, .agents/gemeinsam/data/ mit schutz.txt und schule.txt)? Sonst kostet der
    Spiegel-Wächter keine Zeit (Pläne, Berichte, neuigkeiten.txt). Lässt sich die Liste nicht lesen: ja."""
    if any(p.startswith(('.agents/spiegel/', '.agents/gemeinsam/data/')) for p in dateien):
        return True
    try:
        import importlib.util
        spec = importlib.util.spec_from_file_location('spiegeln_frei', SPIEGELN)
        sp = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(sp)
        liste = sp.zeilen(sp.LISTE)
        return any(sp._frei(liste, p) for p in dateien)
    except Exception:
        return True


def spiegel_pruefen():
    """Spiegel-Wächter: öffentlichen Spiegel im Prüfmodus bauen (spiegeln.py --pruefen, auch nicht committete Dateien)
    und Lecks und Fehler im Bau melden. Der Probeordner wird immer gelöscht (auch unter Windows)."""
    import subprocess
    import tempfile
    tmp = tempfile.mkdtemp(prefix='spiegel-pruefen-')
    try:
        r = subprocess.run([sys.executable, SPIEGELN, '--pruefen', tmp], cwd=ROOT, capture_output=True,
                           stdin=subprocess.DEVNULL, env=dict(os.environ, SPIEGEL_PRUEFEN='0'))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    if r.returncode == 0:
        return []
    out = (r.stdout.decode('utf-8', 'replace') + r.stderr.decode('utf-8', 'replace')).splitlines()
    zeilen = [z for z in out if z.startswith(('LECK ', 'FEHLER'))] or out[-3:]
    return (['Spiegel: Was in den öffentlichen Spiegel käme, verrät die Schule oder der Bau scheitert. Schulspezifisches '
             'aus schule.txt nehmen (oder .agents/spiegel/oeffentlich.txt anpassen), Probe: python .agents/spiegel/spiegel.test.py']
            + ['Spiegel: ' + z[:300] for z in zeilen[:15]]
            + (['Spiegel: … und %d weitere' % (len(zeilen) - 15)] if len(zeilen) > 15 else []))


def main(argv=None):
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))   # profil.py liegt daneben, egal wer main() aufruft
    import profil
    profil.utf8_ausgabe()
    ap = argparse.ArgumentParser(description='Geänderte Dateien prüfen (vor dem Commit und auf GitHub).')
    ap.add_argument('--seit', help='alle Änderungen seit diesem Commit bis HEAD (GitHub)')
    ap.add_argument('--erneuern', action='store_true', help='Handbuch und Vorschau.html neu schreiben')
    ap.add_argument('--intern', action='store_true', help='Mitdokumentieren nicht verlangen')
    ap.add_argument('--rechte', action='store_true', help='nur zeigen: Werkzeug-Verantwortliche?, eigene Teams, Name')
    ap.add_argument('--von-hand', action='store_true', help='GitHub: Lauf von Hand nur für Werkzeug-Verantwortliche')
    ap.add_argument('--zurueckhalten', metavar='DATEI', help='GitHub: Bereichsfehler (Unterricht/, Notizen/) halten nur ihren Bereich '
                    'an, die Pfade kommen in DATEI (für paket-zustellen.py --ohne)')
    ap.add_argument('--aktueller-push', metavar='VORHER..KOPF', help='GitHub: kennzeichnet Fehler aus früheren Pushes als Warnung')
    ap.add_argument('--abschluss-zurueckgehalten', metavar='DATEI', help='GitHub: nach dem Zustellen prüfen, ob dieser Push rot enden muss')
    ap.add_argument('--vorlage-bestaetigen', action='store_true', help='gewollte Änderung an einer Vorlage bestätigen')
    ap.add_argument('--einrichtung', action='store_true', help='Einrichtung auf diesem Rechner prüfen (Python, Git, GitHub, Browser, Teamordner)')
    ap.add_argument('--retten', action='store_true', help='Notfall-Rettung nach abgewiesenem Push oder hängendem Rebase/Merge')
    ap.add_argument('--start-pull', action='store_true', help='Für VS Code beim Öffnen und KI-Hooks: git pull --ff-only mit ruhiger Meldung')
    ap.add_argument('--hoechstens-alle', type=float, default=0, metavar='MINUTEN', help='mit --start-pull: nicht öfter als alle N Minuten holen')
    ap.add_argument('--immer-wieder', type=float, default=0, metavar='MINUTEN', help='mit --start-pull: für VS Code, '
                    'läuft weiter und holt alle N Minuten')
    ap.add_argument('--hook', choices=('claude', 'gemini'), default='', help='mit --start-pull: Aufruf aus einem KI-Hook (immer Rückgabe 0)')
    ap.add_argument('--vor-push', nargs='*', metavar='ARG', help='für den Pre-Push-Hook: Push aus einem veralteten Klon abweisen')
    a = ap.parse_args(argv)
    if a.start_pull and a.immer_wieder > 0:
        return start_pull_immer(a.immer_wieder)
    if a.start_pull:
        return start_pull(a.hoechstens_alle, a.hook)
    if a.vor_push is not None:
        zeilen = [] if sys.stdin is None or sys.stdin.isatty() else sys.stdin.read().splitlines()
        return _modul('neubeginn', os.path.join(HERE, 'neubeginn.py')).vor_push(ROOT, zeilen)
    if a.abschluss_zurueckgehalten:
        return abschluss_zurueckgehalten(a.abschluss_zurueckgehalten, a.aktueller_push)
    if a.vorlage_bestaetigen:
        return vorlagen_bestaetigen()
    if a.einrichtung:
        return einrichtung_pruefen()
    if a.retten:
        return _modul('retten', os.path.join(HERE, 'retten.py')).retten(ROOT)
    if a.rechte:
        rechte_zeigen()
        return 0
    if a.von_hand:
        return von_hand()

    if not AUF_GITHUB and not a.seit:
        cf = cloud_ordner_fehler(ROOT)
        if cf:
            print('FEHLER: ' + cf)
            return 1

    # 0. Veralteter Klon nach einem Neubeginn der Git-Geschichte (neubeginn.py): sonst nichts prüfen, nichts erneuern
    nb = _modul('neubeginn', os.path.join(HERE, 'neubeginn.py'))
    auf_gh = bool(AUF_GITHUB or a.seit)
    art, e = nb.befund(ROOT, 'HEAD', 'HEAD' if auf_gh else 'origin/main')
    if art:
        print('\n'.join(nb.meldung(art, e, auf_gh)))
        return 1

    dateien = geaenderte_dateien(a.seit)
    if dateien is None:
        print('FEHLER: Den Commit %s kennt Git hier nicht.' % a.seit)
        return 1
    kette = _modul('kette_pruefen', os.path.join(HERE, 'kette-pruefen.py'))
    quiz = _modul('quiz_vorschau', QUIZ)
    hb = _modul('handbuch', HANDBUCH)
    fehler, warnungen = [], []

    # 1. Ablage, Steckbrief, Kursplan, Version, nichts Gebautes in Git
    alt_stand = a.seit or schutz.lokal_seit()
    alle_mit_geloeschten = geaenderte_dateien(a.seit, auch_geloeschte=True) or dateien
    regeln_entfernt = schutz.schutzregeln(alt_stand)
    entfernt = sorted(p for p in alle_mit_geloeschten if regeln_entfernt.ist_entfernt(p))
    if entfernt:   # wie das Ruleset "Schutz: Entfernt", für alle
        fehler.append('Bei der Bereinigung der Git-Geschichte entfernt, darf nicht zurückkommen (schutz.txt, "Entfernt"): %s. '
                      'Kommt das aus einem alten Klon, neu klonen (einrichtung.md, "Neu klonen nach einem Neubeginn").' % schutz.kurz(entfernt))
    f, pakete = kette.pruefe_dateien(dateien, alt=alt_stand, neu='HEAD' if a.seit else None)
    fehler += f
    cf, cw = custom_pruefen(dateien, hb, alle_mit_geloeschten)
    fehler += cf
    warnungen += cw
    vorlagen_teams = sorted({custom_team(p) for p in alle_mit_geloeschten if custom_team(p) and len(p.split('/')) >= 4
                             and p.split('/')[2].lower() == 'vorlagen'})
    if vorlagen_teams:   # Vorlagen der Teams (inkl. direkter Änderungen in vorlagen/kern/): Vorlage UND Kern-Konsistenz prüfen
        vp = _modul('vorlage_pruefen', os.path.join(HERE, 'vorlage-pruefen.py'))
        sync = _modul('sync_vorlage', os.path.join(HERE, 'sync-vorlage.py'))
        for team in vorlagen_teams:
            for p in _rel('Anpassungen/%s/vorlagen/*.html' % team):
                fehler += ['%s: %s' % (p, t) for t in vp.pruefe(os.path.join(ROOT, p))[0]]
        try:
            for pfad_k, zustand in sync.kern_abweichungen(sync.lesen(sync.FACH)[0]):
                rel_k = os.path.relpath(pfad_k, ROOT).replace(os.sep, '/')
                if custom_team(rel_k) in vorlagen_teams:
                    fehler.append('%s: Kern-Datei %s (python .agents/gemeinsam/scripts/sync-vorlage.py --vorlagen ausführen).' % (rel_k, zustand))
        except Exception as e:
            fehler.append('Anpassungen/%s/vorlagen/: Kern-Dateien nicht prüfbar: %s' % (vorlagen_teams[0], e))

    # 2. Test-XML lesbar, Vorschau erneuern (auch allein geänderte Vorschau.html gegen ihre Fragen-XML prüfen)
    xml = [p for p in dateien if quiz.ist_quiz(p) and os.path.isfile(os.path.join(ROOT, p))]
    if quiz.VORLAGE_REL in dateien:   # neue Vorlage: alle Vorschauen
        xml = sorted(set(xml) | {q.relative_to(quiz.REPO).as_posix() for q in quiz.alle_quizze()})
    neu_geschrieben = []
    for p in xml:
        try:
            if a.erneuern:
                ziel = quiz.schreiben(quiz.REPO / p)
                neu_geschrieben.append(ziel.relative_to(quiz.REPO).as_posix())
            else:
                quiz.bauen(quiz.REPO / p)
        except quiz.QuizFehler as e:
            fehler.append('%s: %s' % (p, str(e).split(': ', 1)[-1] if str(e).startswith(str(quiz.REPO / p)) else e))
    for p in sorted(q for q in dateien if q.startswith('Unterricht/') and q.endswith('/' + quiz.NAME)
                    and os.path.isfile(os.path.join(ROOT, q))):
        ordner_rel = os.path.dirname(p)
        if kette.unterrichtsmaterial.art(os.path.basename(ordner_rel)) != 'Test':
            fehler.append('%s: Vorschau.html gehört nur in einen Test-Ordner neben eine Fragen-XML.' % p)
            continue
        geschwister = sorted(os.path.relpath(q, ROOT).replace(os.sep, '/')
                             for q in glob.glob(os.path.join(ROOT, *ordner_rel.split('/'), '*.xml'))
                             if quiz.ist_quiz(os.path.relpath(q, ROOT).replace(os.sep, '/')))
        if len(geschwister) != 1:
            fehler.append('%s: Zu dieser Vorschau.html fehlt die eindeutige Fragen-XML im selben Test-Ordner.' % p)
            continue
        if geschwister[0] in xml:
            continue
        try:
            soll_vorschau = quiz.bauen(quiz.REPO / geschwister[0])
            if _text(p).replace('\r\n', '\n') != soll_vorschau.replace('\r\n', '\n'):
                if a.erneuern:
                    quiz.schreiben(quiz.REPO / geschwister[0])
                    neu_geschrieben.append(p)
                else:
                    fehler.append('%s: Vorschau.html weicht von %s ab (nie von Hand ändern; mit --erneuern neu erzeugen).'
                                  % (p, geschwister[0]))
        except quiz.QuizFehler as e:
            qx = geschwister[0]
            fehler.append('%s: %s' % (qx, str(e).split(': ', 1)[-1] if str(e).startswith(str(quiz.REPO / qx)) else e))

    if a.erneuern and not AUF_GITHUB:   # Anbindung (Verweise auf die Skills) nur am Rechner neu schreiben: Der Workflow
        # committet nur Handbuch und Vorschau, auf GitHub muss eine veraltete Anbindung deshalb ein Fehler bleiben (Selbsttest)
        neu_geschrieben += _modul('anbindung', os.path.join(HERE, 'anbindung.py')).schreiben()

    # 5. bis 7. Werkzeugschutz, Abteilungsschutz, Notizschutz (vor dem Handbuch: zurückgehaltene Team-Skills werden im Handbuch ausgelassen)
    isolieren = bool(a.zurueckhalten and a.seit)
    f, w, zurueck = geschuetzt(hb, a.seit, isolieren)
    fehler += f
    warnungen += w

    fehler += textregeln(dateien)
    fehler += dateigroessen(dateien)
    f, w = personendaten.pruefen(ROOT, dateien)
    fehler += f
    warnungen += w
    f, w = herkunft.pruefen(ROOT, dateien)
    fehler += f
    warnungen += w

    # 3. Handbuch
    custom_ohne = set(zurueck) | {schutz.zurueck_pfad(_pfad_aus_fehlermeldung(t)) for t in fehler
                                  if _pfad_aus_fehlermeldung(t).lower().startswith('anpassungen/')}
    s = hb.lesen(hb.DATEI)
    neu, fehlen = hb.erneuern(s, ohne_pfade=custom_ohne)
    fehler += ['%s: %s' % (hb.DATEI, t) for t in hb.pruefen(neu)]
    fehler += ['Skill %s hat keinen Kurztext in %s.' % (n, hb.SKILLS) for n in fehlen]
    if neu != s:
        if a.erneuern:
            hb.schreiben(hb.DATEI, neu)
            neu_geschrieben.append(hb.DATEI)
        elif not a.seit:
            warnungen.append('%s: Automatische Teile sind veraltet (mit --erneuern neu schreiben).' % hb.DATEI)

    # 3b. .agents/handbuch/Bedienung.html ist Werkzeug: Erneuern nur Werkzeug-Verantwortliche am Rechner. GitHub
    # erneuert sie nicht (der Bot darf Werkzeug nicht pushen, Ruleset "Schutz: Werkzeug") und weist nur darauf hin.
    if os.path.isfile(BEDIENUNG) and os.path.isfile(os.path.join(ROOT, '.agents', 'handbuch', 'Bedienung.html')):
        bd = _modul('bedienung', BEDIENUNG)
        bs = bd.lesen(bd.DATEI)
        bneu = bd.erneuern(bs)
        if bd.DATEI in dateien:
            fehler += ['%s: %s' % (bd.DATEI, t) for t in bd.pruefen(bneu)]
        if bd.ohne_stand(bneu) != bd.ohne_stand(bs):
            if AUF_GITHUB:
                warnungen.append('%s: Automatische Teile sind veraltet (Werkzeug-Verantwortliche: pruefen.py --erneuern '
                                 'am Rechner, dann committen).' % bd.DATEI)
            elif a.erneuern and schutz.rechte()[0]:
                bd.schreiben(bd.DATEI, bneu)
                neu_geschrieben.append(bd.DATEI)

    # 4. Mitdokumentieren
    ohne = doku_fehlt(hb, dateien, a.seit, a.intern)
    if ohne:
        text = ('Regeln oder Werkzeuge geändert, aber nicht dokumentiert: %s. In %s oben eine Zeile eintragen '
                '(TT.MM.JJJJ | was sich für Kolleg/innen ändert, ein Satz ohne Technik), bei geänderter Bedienung auch das Handbuch. '
                'Nur intern: --intern bzw. "[intern]" in der Commit-Nachricht.' % (', '.join(ohne), hb.NEU))
        (warnungen if a.seit else fehler).append(text)

    # 8. Selbsttest des Werkzeugs
    werkzeug = any(p in ('AGENTS.md', 'CLAUDE.md') or p.startswith(('.agents/', '.claude/', '.gemini/')) for p in dateien)
    if werkzeug:
        fehler += selbsttest()
        warnungen += testfall_hinweise(dateien)

    # 9. Spiegel-Wächter: nur am Rechner (auf GitHub prüft spiegel-testen.yml, die Zustellung hält er nie an)
    if ((werkzeug or any(p in SPIEGEL_DATEIEN or p.startswith(('.github/', '.vscode/')) for p in dateien))
            and spiegel_betroffen(dateien) and not a.seit and not AUF_GITHUB and os.environ.get('SPIEGEL_PRUEFEN') != '0' and os.path.isfile(SPIEGELN)):
        fehler += spiegel_pruefen()

    # Mit --zurueckhalten (GitHub): Inhalts- und Größenfehler in Unterricht/, Notizen/ und Anpassungen/ halten ebenfalls nur ihren
    # Bereich an, solange kein globaler Werkzeug-/Vorlagen-Umbau dahintersteckt.
    globaler_umbau = any(p == PASSWORT_DATEI or p == quiz.VORLAGE_REL or p == '.agents/gemeinsam/scripts/bauen.py'
                         or p.startswith('.agents/gemeinsam/templates/') for p in dateien)
    if isolieren and not globaler_umbau:
        verbleibend = []
        for t in fehler:
            pfad = _pfad_aus_fehlermeldung(t)
            if pfad:
                z_pfad = schutz.zurueck_pfad(pfad)
                zurueck.add(z_pfad)
                warnungen.append('ZURUECK:%s Zurückgehalten wird nur das Betroffene (%s), alles andere wird zugestellt.'
                                 % (t, z_pfad))
            else:
                verbleibend.append(t)
        fehler = verbleibend
        # Zurückgehaltene Team-Vorlagen/Kern-Dateien halten auch abhängige Themenordner mit zurück
        kern_zurueck = [p for p in set(dateien) | set(_rel('Anpassungen/*/vorlagen/kern/*'))
                        if kette.bauen.ist_kern_datei(p) and any(p == z or (z.endswith('/') and p.startswith(z)) for z in zurueck)]
        for t_ordner in kette.bauen.themen_mit_kern(kern_zurueck):
            zurueck.add(t_ordner + '/')

    if a.zurueckhalten:   # immer schreiben (auch leer): Der Workflow liest die Datei nach dem Zustellen
        with open(a.zurueckhalten, 'w', encoding='utf-8', newline='\n') as datei:
            datei.write(''.join(p + '\n' for p in sorted(zurueck)))

    akt_dateien = _aktueller_push_dateien(a.aktueller_push) if a.seit and a.aktueller_push else None
    for t in warnungen:
        if t.startswith('ZURUECK:'):   # zurückgehalten: für den Verursacher als Fehler zeigen, für Folge-Pushes als Warnung
            text_z = t[len('ZURUECK:'):]
            ist_alt = False
            if akt_dateien is not None:
                m_z = re.search(r'Zurückgehalten wird nur das Betroffene \(([^)]+)\)', text_z)
                genannte = [x.strip() for x in m_z.group(1).split(',') if x.strip() and not x.strip().startswith('und ')] if m_z else list(zurueck)
                ist_alt = not bool(_beruehrt_zurueck(akt_dateien, genannte))
            if ist_alt:
                print(('::warning::' if AUF_GITHUB else 'WARNUNG: ') + 'Aus früherem Push offen: ' + text_z)
            else:
                print(('::error::' if AUF_GITHUB else 'FEHLER: ') + text_z)
            continue
        print(('::warning::' if AUF_GITHUB else 'WARNUNG: ') + t)
    for t in fehler:
        print(('::error::' if AUF_GITHUB else 'FEHLER: ') + t)
    for p in neu_geschrieben:
        print('Erneuert: %s' % p)
    print('Prüfung: %s (%d geänderte Dateien).' % ('%d Fehler' % len(fehler) if fehler else 'bestanden' + (
        ', zurückgehalten: %s' % ', '.join(sorted(zurueck)) if zurueck else ''), len(dateien)))
    kern = any(kette.bauen.ist_kern_datei(p) for p in dateien)
    print('Lernpaket betroffen: %s' % (('ja (%s%s)' % (', '.join(p.rsplit('/', 1)[-1] for p in pakete),
                                                       '; alle Seiten mit diesem Kern' if kern else '')) if pakete else 'nein'))
    return 1 if fehler else 0


if __name__ == '__main__':
    sys.exit(main())
