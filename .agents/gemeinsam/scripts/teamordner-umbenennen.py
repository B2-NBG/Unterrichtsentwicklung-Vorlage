"""
teamordner-umbenennen.py - benennt Fachordner und Paketdateien im synchronisierten OneDrive-Teamordner (FREIGABE-SYNC)
passend zu faecher.txt um. ACHTUNG: Die Paket-Links hängen nicht an diesem Ordner, sondern an der Kopie (Spiegel) im
OneDrive des Dienstkontos. Der Spiegel muss zuerst umbenannt sein, sonst legt Flow A neue Dateien mit neuen Links an und
Flow B löscht die alten (so geschehen am 30.11.2026, siehe Notizbuch der Werkzeug-Verantwortlichen, "Spiegel-Flows").

Hintergrund:
  SharePoint/OneDrive bindet Freigabelinks an die interne Datei-ID, nicht an Ordnerpfad oder Dateiname.
  Das gilt auch im Spiegel: Wird dort eine Datei umbenannt, bleiben Datei-ID und Link. Flow A sucht die Datei im Spiegel
  über ihren Pfad und aktualisiert sie an Ort und Stelle, nur unter einem unbekannten Pfad legt er sie neu an.

Aufruf im Projektordner (am Mac python3 statt python):
  python .agents/gemeinsam/scripts/teamordner-umbenennen.py                     Probelauf: zeigt alle geplanten Umbenennungen
  python .agents/gemeinsam/scripts/teamordner-umbenennen.py --anwenden --spiegel-umbenannt   führt sie im Teamordner aus
  python .agents/gemeinsam/scripts/teamordner-umbenennen.py --ziel <Ordner>     anderen FREIGABE-SYNC-Ordner prüfen/umbenennen
Nur Python-Standardbibliothek (Windows und Mac).
"""
import argparse
import importlib.util
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))

# Sonderumzüge, bei denen sich nicht nur das Suffix hinter LF<Nr> ergänzt hat (Klasse, altes Kürzel) -> neues Kürzel
# BFS11/IH steht bewusst nicht hier: Die Links von BFS11/LF9 bleiben (Entscheidung der Lehrkraft, 30.11.2026), der alte Satz
# unter IH bleibt unverändert liegen.
SONDER_UMZUEGE = {}


def _modul(name):
    sys.dont_write_bytecode = True
    spec = importlib.util.spec_from_file_location(name.replace('-', '_'), os.path.join(HERE, name + '.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def zuordnung_aus_faechern(um=None):
    """Map {(klasse, alt_fach): neu_fach} aus faecher.txt und SONDER_UMZUEGE."""
    um = um or _modul('unterrichtsmaterial')
    karte = dict(SONDER_UMZUEGE)
    for f in um.faecher():
        kuerzel = f['kuerzel']
        m = re.match(r'^(LF[1-9]\d?)-[A-Z]{2,4}$', kuerzel)
        if not m:
            continue
        alt = m.group(1)
        for kl in f['klassen']:
            karte[(kl, alt)] = kuerzel
    return karte


def plane_umbenennungen(basis, karte=None):
    """Ermittelt alle nötigen Datei- und Ordner-Umbenennungen unter basis (FREIGABE-SYNC).
    Rückgabe: (schritte, konflikte), wobei schritte = [(alt_abs, neu_abs, anzeige_alt, anzeige_neu)] in Ausführungsreihenfolge."""
    karte = karte if karte is not None else zuordnung_aus_faechern()
    schritte = []
    konflikte = []
    for bereich in ('Pakete', 'Kurse', 'Tests'):
        b_dir = os.path.join(basis, bereich)
        if not os.path.isdir(b_dir):
            continue
        for klasse in sorted(os.listdir(b_dir)):
            k_dir = os.path.join(b_dir, klasse)
            if not os.path.isdir(k_dir) or klasse == '_Pilot':
                continue
            for alt_fach in sorted(os.listdir(k_dir)):
                neu_fach = karte.get((klasse, alt_fach))
                if not neu_fach or neu_fach == alt_fach:
                    continue
                alt_dir = os.path.join(k_dir, alt_fach)
                neu_dir = os.path.join(k_dir, neu_fach)
                if not os.path.isdir(alt_dir):
                    continue
                # 1. Dateien im alten Ordner zuerst umbenennen (solange der Ordner noch alt_fach heißt)
                for eintrag in sorted(os.listdir(alt_dir)):
                    alt_p = os.path.join(alt_dir, eintrag)
                    if not os.path.isfile(alt_p):
                        continue
                    neu_name = None
                    praefix_zip = '%s_%s_' % (klasse, alt_fach)
                    if bereich == 'Pakete' and eintrag.startswith(praefix_zip) and eintrag.endswith('_scorm.zip'):
                        neu_name = '%s_%s_%s' % (klasse, neu_fach, eintrag[len(praefix_zip):])
                    elif bereich == 'Kurse' and eintrag.endswith('.mbz'):
                        soll_alt = 'Kurs-%s-%s' % (klasse, alt_fach)
                        if eintrag == soll_alt + '.mbz' or eintrag.startswith(soll_alt + '-'):
                            neu_name = 'Kurs-%s-%s%s' % (klasse, neu_fach, eintrag[len(soll_alt):])
                    if neu_name and neu_name != eintrag:
                        ziel_ordner = neu_dir if os.path.exists(neu_dir) else alt_dir
                        neu_p = os.path.join(ziel_ordner, neu_name)
                        rel_a = os.path.relpath(alt_p, basis).replace(os.sep, '/')
                        rel_n = os.path.relpath(neu_p, basis).replace(os.sep, '/')
                        if os.path.exists(neu_p):
                            konflikte.append('Zieldatei existiert bereits (nicht überschrieben, Linkschutz): %s' % rel_n)
                        else:
                            schritte.append((alt_p, neu_p, rel_a, rel_n))
                    elif os.path.exists(neu_dir):
                        neu_p = os.path.join(neu_dir, eintrag)
                        rel_a = os.path.relpath(alt_p, basis).replace(os.sep, '/')
                        rel_n = os.path.relpath(neu_p, basis).replace(os.sep, '/')
                        if os.path.exists(neu_p):
                            konflikte.append('Zieldatei existiert bereits (nicht überschrieben): %s' % rel_n)
                        else:
                            schritte.append((alt_p, neu_p, rel_a, rel_n))
                # 2. Ganzen Fachordner umbenennen, wenn der Zielordner noch nicht existiert
                if os.path.exists(neu_dir):
                    # Unterordner (z. B. unter Tests/<Klasse>/<Fach>/<Abschnitt>/...) verschieben, falls Ziel noch frei
                    for eintrag in sorted(os.listdir(alt_dir)):
                        alt_sub = os.path.join(alt_dir, eintrag)
                        if not os.path.isdir(alt_sub):
                            continue
                        neu_sub = os.path.join(neu_dir, eintrag)
                        rel_a = os.path.relpath(alt_sub, basis).replace(os.sep, '/')
                        rel_n = os.path.relpath(neu_sub, basis).replace(os.sep, '/')
                        if os.path.exists(neu_sub):
                            konflikte.append('Zielordner existiert bereits (bitte prüfen): %s' % rel_n)
                        else:
                            schritte.append((alt_sub, neu_sub, rel_a, rel_n))
                else:
                    rel_a = os.path.relpath(alt_dir, basis).replace(os.sep, '/') + '/'
                    rel_n = os.path.relpath(neu_dir, basis).replace(os.sep, '/') + '/'
                    schritte.append((alt_dir, neu_dir, rel_a, rel_n))
    # Zwei Quellen mit demselben Ziel (z. B. IH und LF9 -> LF9-IH): Welche ihre Links behält, entscheidet die Lehrkraft
    quellen = {}
    for _, _, rel_a, rel_n in schritte:
        quellen.setdefault(rel_n, []).append(rel_a)
    for rel_n, alle in quellen.items():
        if len(alle) > 1:
            konflikte.append('Mehrere Quellen für dasselbe Ziel %s: %s (erst klären, welche Links bleiben)' % (rel_n, ', '.join(alle)))
    return schritte, konflikte


def ausfuehren(schritte):
    """Führt geplante Umbenennungen mit os.rename() aus (behält OneDrive-/SharePoint-Element-IDs und Links)."""
    for alt_p, neu_p, rel_a, rel_n in schritte:
        if os.path.exists(neu_p):
            raise FileExistsError('Ziel existiert bereits, Abbruch zum Schutz der Links: %s' % rel_n)
        os.rename(alt_p, neu_p)


def main(argv=None):
    sys.path.insert(0, HERE)
    import profil
    profil.utf8_ausgabe()
    ap = argparse.ArgumentParser(description='Teamordner FREIGABE-SYNC ohne Linkverlust auf LF<Nr>-<Fach> umbenennen.')
    ap.add_argument('--ziel', help='Pfad zum Ordner FREIGABE-SYNC (Standard: automatisch über linkseite.py)')
    ap.add_argument('--anwenden', action='store_true', help='Umbenennungen wirklich ausführen (ohne Schalter nur Probelauf)')
    ap.add_argument('--spiegel-umbenannt', action='store_true', help='bestätigt: im Spiegel (OneDrive des Dienstkontos) ist schon umbenannt, Flow B ist aus')
    a = ap.parse_args(argv)
    if a.anwenden and not a.spiegel_umbenannt:
        print('FEHLER: Erst im Spiegel (OneDrive des Dienstkontos) umbenennen und Flow B ausschalten, sonst gehen die Paket-Links verloren '
              '(Notizbuch der Werkzeug-Verantwortlichen, "Spiegel-Flows"). Danach mit --anwenden --spiegel-umbenannt aufrufen.')
        return 1

    basis = a.ziel
    if not basis:
        ls = _modul('linkseite')
        basis = ls.teamordner()
        if not basis:
            print(ls.ANLEITUNG)
            return 1
    basis = os.path.abspath(basis)
    if not os.path.isdir(basis):
        print('FEHLER: Ordner nicht gefunden: %s' % basis)
        return 1

    schritte, konflikte = plane_umbenennungen(basis)
    for k in konflikte:
        print('KONFLIKT: ' + k)
    if not schritte and not konflikte:
        print('Teamordner (%s): Alles hat bereits die neuen Ordner- und Dateinamen.' % basis)
        return 0
    modus = 'Ausgeführt' if a.anwenden and not konflikte else 'Probelauf (nichts geändert)'
    print('Teamordner (%s) – %s, %d Umbenennung(en):' % (basis, modus, len(schritte)))
    for _, _, rel_a, rel_n in schritte:
        print('  %s  ->  %s' % (rel_a, rel_n))
    if konflikte:
        print('FEHLER: %d Konflikt(e) gefunden – es wurde nichts geändert.' % len(konflikte))
        return 1
    if a.anwenden:
        ausfuehren(schritte)
        print('Fertig: Alle Dateien und Ordner wurden vor Ort umbenannt. Bitte warten, bis OneDrive "Aktuell" meldet, erst danach auf main pushen.')
    else:
        print('Zum Ausführen erst den Spiegel umbenennen, dann mit --anwenden --spiegel-umbenannt aufrufen.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
