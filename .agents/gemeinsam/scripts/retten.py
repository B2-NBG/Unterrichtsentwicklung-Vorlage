"""
retten.py - Notfall-Rettung für festgefahrene Git-Stände (abgewiesener Push GH013, hängender Rebase oder Merge).

Aufruf über pruefen.py:
  python .agents/gemeinsam/scripts/pruefen.py --retten

Ablauf (ohne Datenverlust):
  1. Sichert alle im Arbeitsbaum geänderten, unversionierten und in lokalen Commits (origin/main..HEAD) berührten
     Dateien samt Patch und Commit-Übersicht vollständig nach NurLokal/rettung-<JJJJMMTT-HHMMSS>/.
     Schlägt das Sichern fehl, wird am Git-Stand NICHTS verändert.
  2. Bricht einen laufenden Rebase, Merge oder Cherry-Pick sauber ab, aktualisiert origin/main (git fetch) und
     setzt den lokalen main auf origin/main zurück.
  3. Spielt genau die gesicherten Dateien in den Arbeitsbaum zurück, die laut schutz.py und Dateigrößen-Regeln
     geändert werden dürfen. Gesperrte Dateien bleiben sicher im Rettungsordner (mit bericht.txt zur Weitergabe).
Veralteter Klon (Neubeginn der Git-Geschichte, neubeginn.py): Dann wird NICHT zurückgesetzt. alte_arbeit_sichern
legt nur die eigene Arbeit (Arbeitsbaum und Commits, die nie auf GitHub waren) nach NurLokal/alte-arbeit-<Zeit>/,
danach wird neu geklont (einrichtung.md, "Neu klonen nach einem Neubeginn").
Nur Python-Standardbibliothek (Windows und Mac).
"""
import datetime
import importlib.util
import os
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))


def _modul(name, pfad):
    sys.dont_write_bytecode = True
    spec = importlib.util.spec_from_file_location(name, pfad)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def _git(root, *args):
    r = subprocess.run(['git', '-c', 'core.quotePath=false'] + list(args),
                       cwd=root, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    aus = r.stdout.decode('utf-8', 'replace')
    err = r.stderr.decode('utf-8', 'replace')
    return r.returncode, ([z for z in aus.split('\0') if z] if '-z' in args else aus), err


def _git_dir(root):
    code, pfad, _ = _git(root, 'rev-parse', '--git-dir')
    if code != 0 or not pfad.strip():
        return os.path.join(root, '.git')
    p = pfad.strip()
    return p if os.path.isabs(p) else os.path.join(root, p)


def _ziel_ref(root):
    """Remote-Referenz für den sauberen Hauptzweig (origin/main, sonst @{u}). '' wenn keine existiert."""
    for ref in ('origin/main', '@{u}'):
        if _git(root, 'rev-parse', '--verify', '-q', ref)[0] == 0:
            return ref
    return ''


def _status_pfade(root):
    """(alle berührten Pfade im Arbeitsbaum, unversionierte Pfade)."""
    code, eintraege, _ = _git(root, 'status', '--porcelain', '-z', '--untracked-files=all')
    if code != 0:
        return set(), set()
    beruehrt, unversioniert = set(), set()
    i = 0
    while i < len(eintraege):
        e = eintraege[i]
        i += 1
        if len(e) < 4:
            continue
        art, pfad = e[:2], e[3:]
        beruehrt.add(pfad)
        if art == '??':
            unversioniert.add(pfad)
        if 'R' in art or 'C' in art:
            if i < len(eintraege):
                beruehrt.add(eintraege[i])
                i += 1
    return beruehrt, unversioniert


def _sperrgrund(pruefen_mod, schutz_mod, regeln, recht, meine, ich, rel, voll):
    """Grund, warum rel nicht zurück in den Arbeitsbaum darf, oder '' wenn erlaubt."""
    # 1. Dateigröße und verbotene Endungen (Ruleset "Schutz: Dateigröße" und Grenzen für quellen/ und Anpassungen/)
    alt_root = pruefen_mod.ROOT
    try:
        pruefen_mod.ROOT = os.path.dirname(os.path.abspath(os.path.join(voll, *(['..'] * len(rel.split('/'))))))
    except Exception:
        pass
    pruefen_mod.ROOT = schutz_mod.ROOT
    try:
        groessen_fehler = pruefen_mod.dateigroessen([rel])
    finally:
        pruefen_mod.ROOT = alt_root
    if groessen_fehler:
        return groessen_fehler[0]
    if not schutz_mod.schutz_an('HEAD') or recht:
        return ''
    if rel == '#Handbuch.html':
        hb = pruefen_mod._modul('handbuch', os.path.join(schutz_mod.ROOT, '.agents', 'handbuch', 'handbuch.py'))
        # Kopie kurz prüfen: automatische Teile erzeugt --erneuern selbst, Hand-Änderungen sind Werkzeug
        try:
            with open(voll, encoding='utf-8') as f:
                neu_text = f.read()
            code, alt_text = schutz_mod.git('show', 'HEAD:' + rel)
            if code == 0 and hb.ohne_stand(hb.erneuern(alt_text)[0]) == hb.ohne_stand(hb.erneuern(neu_text)[0]):
                return 'automatische Handbuch-Teile (werden bei pruefen.py --erneuern frisch erzeugt)'
        except Exception:
            pass
        return 'Werkzeug (#Handbuch.html von Hand geändert)'
    if regeln.ist_werkzeug(rel):
        return 'Werkzeug (nur Werkzeug-Verantwortliche)'
    if rel.startswith('Unterricht/') and rel.endswith('/Vorschau.html'):
        tv = regeln.team_vorschau(rel)
        if tv and meine is not None and tv not in meine:
            return 'Vorschau des Teams "%s"' % tv
    team = regeln.team(rel)
    if team and meine is not None and team not in meine:
        return '%s des Teams "%s"' % (schutz_mod.bereich([rel]), team)
    return ''


def alte_arbeit_sichern(root, art, eintrag):
    """Im veralteten Klon: eigene Arbeit sichern, am Git-Stand nichts ändern. Eigene Commits = von HEAD erreichbar,
    aber von keinem früheren Stand von origin/main (Reflog) und nicht vom neuen origin/main. Rückgabe 0 oder 1."""
    nb = _modul('neubeginn_retten', os.path.join(HERE, 'neubeginn.py'))
    wt_pfade, _ = _status_pfade(root)
    # Jede Zeile im Reflog von origin/main: "<alter Stand> <neuer Stand> …"; beide Spalten zählen (der alte Stand vor
    # dem erzwungenen Abruf steht nur links, wenn seit dem Klonen nie abgerufen wurde)
    _, log_pfad, _ = _git(root, 'rev-parse', '--git-path', 'logs/refs/remotes/origin/main')
    log_pfad = log_pfad.strip()
    alte = set()
    try:
        with open(log_pfad if os.path.isabs(log_pfad) else os.path.join(root, log_pfad), encoding='utf-8', errors='replace') as f:
            for z in f:
                alte |= {t for t in z.split()[:2] if len(t) >= 40 and t.strip('0')}
    except OSError:
        pass
    ausschluss = sorted(alte | {'origin/main'})
    _, eigene, _ = _git(root, 'rev-list', 'HEAD', '--not', *ausschluss)
    eigene = [c for c in eigene.split() if c]
    hinweis = ''
    if len(eigene) > 200:   # Reflog fehlt (z. B. abgelaufen): die alte Geschichte wäre sonst "eigene Arbeit"
        hinweis = ('%d Commits ließen sich nicht als eigene erkennen (früherer Stand von GitHub unbekannt) und wurden '
                   'nicht gesichert, nur der Arbeitsbaum.' % len(eigene))
        eigene = []
    commit_pfade = set()
    for c in eigene:
        _, liste, _ = _git(root, 'diff-tree', '--no-commit-id', '--name-only', '-r', '-z', '--root', c)
        commit_pfade |= set(liste)
    pfade = sorted(p for p in (wt_pfade | commit_pfade) if not p.startswith('NurLokal/'))
    zeit = datetime.datetime.now().strftime('%Y%m%d-%H%M%S')
    ordner = os.path.join(root, 'NurLokal', 'alte-arbeit-' + zeit)
    gesichert, fehlt = [], []
    try:
        os.makedirs(os.path.join(ordner, 'dateien'), exist_ok=True)
        for rel in pfade:
            quelle = os.path.join(root, *rel.split('/'))
            if os.path.isfile(quelle):
                ziel = os.path.join(ordner, 'dateien', *rel.split('/'))
                os.makedirs(os.path.dirname(ziel), exist_ok=True)
                shutil.copy2(quelle, ziel)
                gesichert.append(rel)
            else:
                fehlt.append(rel)
        _, patch, _ = _git(root, 'log', '-p', '--no-renames', *eigene, '--not', *ausschluss) if eigene else (0, '', '')
        _, diff, _ = _git(root, 'diff', 'HEAD')
        with open(os.path.join(ordner, 'eigene-commits.patch'), 'w', encoding='utf-8', newline='\n') as f:
            f.write('# Eigene Commits (nie auf GitHub):\n%s\n\n# Nicht committete Änderungen:\n%s\n' % (patch, diff))
        with open(os.path.join(ordner, 'bericht.txt'), 'w', encoding='utf-8', newline='\n') as f:
            f.write('\n'.join(['Eigene Arbeit aus einem veralteten Klon (%s)' % zeit, '',
                               'Gesichert (%d), im neuen Klon an dieselbe Stelle kopieren:' % len(gesichert)]
                              + ['  - ' + p for p in gesichert] + ['', 'Im Klon gelöscht (im neuen Klon ebenfalls löschen):']
                              + ['  - ' + p for p in fehlt] + ([hinweis] if hinweis else [])) + '\n')
    except OSError as e:
        print('FEHLER: Sicherung nach %s fehlgeschlagen (%s). Am Git-Stand wurde nichts geändert.' % (ordner, e))
        return 1
    rel_ordner = os.path.relpath(ordner, root).replace(os.sep, '/')
    print(nb.meldung(art, eintrag)[0])
    print('Eigene Arbeit gesichert in %s (%d Datei(en)%s). Am Git-Stand wurde nichts geändert.'
          % (rel_ordner, len(gesichert), ', %d eigene Commits' % len(eigene) if eigene else ''))
    if hinweis:
        print('  Achtung: ' + hinweis)
    print('  Jetzt: diesen Ordner umbenennen (z. B. mit "-alt" am Ende), neu klonen und die Dateien aus %s/dateien/ '
          'in den neuen Klon kopieren. Anleitung: %s.' % (rel_ordner, nb.DOKU))
    return 0


def retten(root=None):
    """Führt die Notfall-Rettung in root (Standard: Projektordner) aus. Rückgabe: 0 bei Erfolg, 1 bei Abbruch."""
    root = os.path.abspath(root or ROOT)
    pruefen_mod = _modul('pruefen_retten', os.path.join(HERE, 'pruefen.py'))
    schutz_mod = pruefen_mod.schutz
    schutz_mod.ROOT = root
    pruefen_mod.ROOT = root

    # Zuerst versuchen, origin/main zu aktualisieren, damit der Zielstand stimmt (offline: lokales origin/main nutzen)
    if _git(root, 'remote', 'get-url', 'origin')[0] == 0:
        _git(root, 'fetch', '--quiet', 'origin', 'main')
    ziel_ref = _ziel_ref(root)
    if not ziel_ref:
        print('FEHLER: Keine Remote-Referenz (origin/main) gefunden. Ohne Vergleichsstand wird nichts zurückgesetzt.')
        return 1
    nb = _modul('neubeginn_retten', os.path.join(HERE, 'neubeginn.py'))
    art, eintrag = nb.befund(root, 'HEAD', 'origin/main')
    if art:   # veralteter Klon: nie zurücksetzen und nichts wieder einspielen, nur sichern
        return alte_arbeit_sichern(root, art, eintrag)

    git_dir = _git_dir(root)
    in_rebase = os.path.isdir(os.path.join(git_dir, 'rebase-merge')) or os.path.isdir(os.path.join(git_dir, 'rebase-apply'))
    in_merge = os.path.isfile(os.path.join(git_dir, 'MERGE_HEAD'))
    in_cherry = os.path.isfile(os.path.join(git_dir, 'CHERRY_PICK_HEAD'))

    wt_pfade, unversioniert = _status_pfade(root)
    commit_pfade = set()
    for start_ref in ('HEAD', 'ORIG_HEAD', 'REBASE_HEAD'):
        if _git(root, 'rev-parse', '--verify', '-q', start_ref)[0] == 0:
            code, liste, _ = _git(root, 'diff', '--name-only', '-z', '--no-renames', ziel_ref, start_ref)
            if code == 0:
                commit_pfade |= set(liste)

    alle_pfade = sorted((wt_pfade | commit_pfade) - {'NurLokal/.gitkeep'})
    alle_pfade = [p for p in alle_pfade if not p.startswith('NurLokal/')]
    if not (alle_pfade or in_rebase or in_merge or in_cherry):
        code, mb, _ = _git(root, 'merge-base', 'HEAD', ziel_ref)
        _, kopf, _ = _git(root, 'rev-parse', 'HEAD')
        _, ziel_sha, _ = _git(root, 'rev-parse', ziel_ref)
        if code == 0 and kopf.strip() == ziel_sha.strip():
            print('Alles sauber: Der Arbeitsbaum ist leer und main stimmt bereits mit %s überein.' % ziel_ref)
            return 0

    zeit = datetime.datetime.now().strftime('%Y%m%d-%H%M%S')
    rettung = os.path.join(root, 'NurLokal', 'rettung-' + zeit)
    ablage = os.path.join(rettung, 'dateien')
    geloescht = set()
    try:
        os.makedirs(ablage, exist_ok=True)
        for rel in alle_pfade:
            quelle = os.path.join(root, *rel.split('/'))
            ziel = os.path.join(ablage, *rel.split('/'))
            if os.path.isfile(quelle):
                os.makedirs(os.path.dirname(ziel), exist_ok=True)
                shutil.copy2(quelle, ziel)
            else:
                # In lokalem Commit vorhanden oder gelöscht: aus HEAD/ORIG_HEAD sichern, falls dort eine Datei lag
                gesichert = False
                for ref in ('HEAD', 'ORIG_HEAD', 'REBASE_HEAD'):
                    r = subprocess.run(['git', 'show', '%s:%s' % (ref, rel)], cwd=root,
                                       stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
                    if r.returncode == 0:
                        os.makedirs(os.path.dirname(ziel + '.aus-commit'), exist_ok=True)
                        with open(ziel + '.aus-commit', 'wb') as f:
                            f.write(r.stdout)
                        gesichert = True
                        break
                if not gesichert or not os.path.exists(quelle):
                    geloescht.add(rel)
        _, log_txt, _ = _git(root, 'log', '--stat', '%s..HEAD' % ziel_ref)
        _, patch_txt, _ = _git(root, 'diff', ziel_ref)
        with open(os.path.join(rettung, 'git-stand.patch'), 'w', encoding='utf-8', newline='\n') as f:
            f.write('# Lokale Commits (%s..HEAD):\n%s\n\n# Diff gegen %s:\n%s\n' % (ziel_ref, log_txt, ziel_ref, patch_txt))
    except OSError as e:
        print('FEHLER: Sicherung nach %s fehlgeschlagen (%s). Am Git-Stand wurde nichts geändert.' % (rettung, e))
        return 1

    # 2. Laufende Git-Operationen sauber abbrechen und main auf ziel_ref setzen
    if in_rebase:
        _git(root, 'rebase', '--abort')
    if in_merge:
        _git(root, 'merge', '--abort')
    if in_cherry:
        _git(root, 'cherry-pick', '--abort')
    # Falls wir durch einen Rebase im losgelösten HEAD waren: zurück auf main
    _, zweig, _ = _git(root, 'symbolic-ref', '-q', '--short', 'HEAD')
    if zweig.strip() != 'main' and _git(root, 'show-ref', '--verify', '-q', 'refs/heads/main')[0] == 0:
        _git(root, 'checkout', '-q', '-f', 'main')
    code, _, err = _git(root, 'reset', '--hard', ziel_ref)
    if code != 0:
        print('FEHLER: git reset --hard %s fehlgeschlagen (%s). Alle Dateien liegen gesichert in %s.' % (ziel_ref, err.strip(), rettung))
        return 1
    for rel in sorted(unversioniert):
        if rel.startswith('NurLokal/'):
            continue
        p = os.path.join(root, *rel.split('/'))
        if os.path.isfile(p):
            os.remove(p)
            try:
                os.removedirs(os.path.dirname(p))
            except OSError:
                pass

    # 3. Nur erlaubte Dateien wieder in den Arbeitsbaum zurückspielen
    regeln = schutz_mod.schutzregeln('HEAD')
    recht, _, meine, _ = schutz_mod.rechte()
    login = schutz_mod.mein_login()
    ich = schutz_mod.Ich({schutz_mod._name(schutz_mod.git('config', '--get', 'user.name')[1])}, {login} if login else None)

    wiederhergestellt, zurueckgehalten = [], []
    for rel in alle_pfade:
        gesichert = os.path.join(ablage, *rel.split('/'))
        ziel = os.path.join(root, *rel.split('/'))
        if rel in geloescht and not os.path.isfile(gesichert):
            # Gelöschte Datei: nur übernehmen, wenn die Person sie löschen darf
            grund = _sperrgrund(pruefen_mod, schutz_mod, regeln, recht, meine, ich, rel, ziel)
            if not grund and schutz_mod.ist_frei_liste(rel) and schutz_mod.schutz_an('HEAD') and not recht:
                grund = 'Frei-Liste darf ohne Werkzeugrecht nicht gelöscht werden'
            if not grund and rel.lower() == schutz_mod.ALLE.lower() and schutz_mod.schutz_an('HEAD') and not recht:
                grund = 'Gemeinsames Notizbuch darf ohne Werkzeugrecht nicht gelöscht werden'
            if grund:
                zurueckgehalten.append((rel, grund))
            elif os.path.isfile(ziel):
                os.remove(ziel)
                wiederhergestellt.append(rel + ' (gelöscht)')
            continue
        if not os.path.isfile(gesichert):
            continue
        grund = _sperrgrund(pruefen_mod, schutz_mod, regeln, recht, meine, ich, rel, gesichert)
        if grund:
            zurueckgehalten.append((rel, grund))
            continue
        # Vorläufig kopieren und Inhaltsregeln (Frei-Listen, Notizschutz) gegen HEAD prüfen
        hatte_original = os.path.isfile(ziel)
        original_bytes = open(ziel, 'rb').read() if hatte_original else None
        os.makedirs(os.path.dirname(ziel), exist_ok=True)
        shutil.copy2(gesichert, ziel)
        inhalt_fehler = ''
        if schutz_mod.schutz_an('HEAD') and not recht:
            if schutz_mod.ist_frei_liste(rel):
                inhalt_fehler = schutz_mod.frei_listen_fehler(rel, 'HEAD') or ''
            elif rel in schutz_mod.notizschutz_pfade(regeln, [rel]):
                tf = schutz_mod.todo_fehler([rel], 'HEAD', ich)
                inhalt_fehler = tf[0] if tf else ''
        if inhalt_fehler:
            if hatte_original:
                with open(ziel, 'wb') as f:
                    f.write(original_bytes)
            else:
                os.remove(ziel)
            zurueckgehalten.append((rel, inhalt_fehler))
        else:
            wiederhergestellt.append(rel)

    bericht = os.path.join(rettung, 'bericht.txt')
    rel_rettung = os.path.relpath(rettung, root).replace(os.sep, '/')
    zeilen = [
        'Notfall-Rettung (%s)' % zeit,
        'Zurückgesetzt auf: %s' % ziel_ref,
        'Vollständige Sicherung: %s' % rel_rettung,
        '',
        'Im Arbeitsbaum wiederhergestellt (%d):' % len(wiederhergestellt),
    ] + (['  - ' + p for p in wiederhergestellt] or ['  (keine)']) + [
        '',
        'Im Rettungsordner belassen, weil gesperrt (%d):' % len(zurueckgehalten),
    ] + (['  - %s: %s' % (p, g) for p, g in zurueckgehalten] or ['  (keine)'])
    with open(bericht, 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(zeilen) + '\n')

    print('Rettung abgeschlossen. Vollständige Sicherung liegt in: %s' % rel_rettung)
    print('  Im Arbeitsbaum wiederhergestellt: %d Datei(en)' % len(wiederhergestellt))
    for p in wiederhergestellt[:10]:
        print('    + ' + p)
    if zurueckgehalten:
        print('  Nicht übernommen (gesperrt, sicher aufgehoben unter %s/dateien/): %d Datei(en)' % (rel_rettung, len(zurueckgehalten)))
        for p, g in zurueckgehalten[:10]:
            print('    ! %s -> %s' % (p, g))
        print('  Tipp: Gesperrte Änderungen kannst du aus %s an das zuständige Team oder die Werkzeug-Verantwortlichen weitergeben.' % rel_rettung)
    print('  Nächster Schritt: python .agents/gemeinsam/scripts/pruefen.py --erneuern')
    return 0


if __name__ == '__main__':
    sys.path.insert(0, HERE)
    import profil
    profil.utf8_ausgabe()
    sys.exit(retten())
