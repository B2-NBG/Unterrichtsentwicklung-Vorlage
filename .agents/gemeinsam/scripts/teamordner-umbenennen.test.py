"""
teamordner-umbenennen.test.py - prüft die link-erhaltende Umbenennung im Teamordner FREIGABE-SYNC.
Arbeitet ausschließlich in einem temporären Ordner.
"""
import importlib.util
import os
import shutil
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
FEHLER = []


def modul(name):
    sys.dont_write_bytecode = True
    spec = importlib.util.spec_from_file_location(name.replace('-', '_'), os.path.join(HERE, name + '.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def pruefe(ok, text):
    print(('  ok      ' if ok else '  FEHLER  ') + text)
    if not ok:
        FEHLER.append(text)


def main():
    sys.path.insert(0, HERE)
    import profil
    profil.utf8_ausgabe()
    tu = modul('teamordner-umbenennen')

    class Faecher:   # feste Fächer wie in faecher.txt der Schule: Der Test hängt nicht an den Daten (auch im Spiegel)
        @staticmethod
        def faecher():
            return [{'kuerzel': k, 'klassen': [kl]} for k, kl in (
                ('LF1-FT', 'MGF10'), ('LF4-IH', 'MGF10'), ('LF5-FT', 'BFS11'), ('LF9-IH', 'BFS11'),
                ('LF1-SV', 'MGK10'), ('LF1-BS', 'EIB10'), ('PuG', 'ALLE10'))]
    echt = tu.zuordnung_aus_faechern
    tu.zuordnung_aus_faechern = lambda um=None: echt(um or Faecher)

    pruefe(('BFS11', 'IH') not in tu.zuordnung_aus_faechern(), 'BFS11 IH bleibt liegen (die Links von LF9 bleiben)')
    tu.SONDER_UMZUEGE = {('BFS11', 'IH'): 'LF9-IH'}   # ab hier: Sonderumzüge allgemein prüfen
    karte = tu.zuordnung_aus_faechern()
    pruefe(karte.get(('MGF10', 'LF1')) == 'LF1-FT', 'MGF10 LF1 -> LF1-FT erkannt')
    pruefe(karte.get(('MGF10', 'LF4')) == 'LF4-IH', 'MGF10 LF4 -> LF4-IH erkannt')
    pruefe(karte.get(('BFS11', 'IH')) == 'LF9-IH', 'Sonderumzug BFS11 IH -> LF9-IH erkannt')
    pruefe(karte.get(('BFS11', 'LF5')) == 'LF5-FT', 'BFS11 LF5 -> LF5-FT erkannt')
    pruefe(karte.get(('MGK10', 'LF1')) == 'LF1-SV', 'KfZ MGK10 LF1 -> LF1-SV erkannt')
    pruefe(karte.get(('EIB10', 'LF1')) == 'LF1-BS', 'Verkehr EIB10 LF1 -> LF1-BS erkannt')

    tmp = tempfile.mkdtemp(prefix='teamordner-test-')
    try:
        # Lege beispielhaften Teamordner-Baum an
        dateien = {
            'Pakete/MGF10/LF4/MGF10_LF4_BW1_Grundlagen-der-Elektrotechnik_scorm.zip': b'zip-mgf',
            'Pakete/BFS11/IH/BFS11_IH_LS2_Lerntheke-Schmierstoffe_scorm.zip': b'zip-ih',
            'Pakete/ALLE10/PuG/ALLE10_PuG_BW1_Duale-Ausbildung_scorm.zip': b'zip-pug',
            'Kurse/BFS11/IH/Kurs-BFS11-IH.mbz': b'mbz-ih',
            'Tests/BFS11/IH/LS2/Test-Schmierstoffe/Test-Schmierstoffe.mbz': b'test-ih',
        }
        inodes_vorher = {}
        for rel, inhalt in dateien.items():
            voll = os.path.join(tmp, *rel.split('/'))
            os.makedirs(os.path.dirname(voll), exist_ok=True)
            with open(voll, 'wb') as f:
                f.write(inhalt)
            inodes_vorher[rel] = os.stat(voll).st_ino

        # 1. Probelauf ändert nichts
        code = tu.main(['--ziel', tmp])
        pruefe(code == 0 and os.path.isdir(os.path.join(tmp, 'Pakete', 'MGF10', 'LF4')), 'Probelauf lässt Dateien unberührt')

        pruefe(tu.main(['--ziel', tmp, '--anwenden']) == 1 and os.path.isdir(os.path.join(tmp, 'Pakete', 'MGF10', 'LF4')), 'ohne --spiegel-umbenannt wird nichts umbenannt')

        # 2. Anwenden benennt Dateien und Ordner in-place um (gleiche Inode / Datei-ID)
        code = tu.main(['--ziel', tmp, '--anwenden', '--spiegel-umbenannt'])
        pruefe(code == 0, '--anwenden läuft fehlerfrei durch')
        z1 = os.path.join(tmp, 'Pakete', 'MGF10', 'LF4-IH', 'MGF10_LF4-IH_BW1_Grundlagen-der-Elektrotechnik_scorm.zip')
        z2 = os.path.join(tmp, 'Pakete', 'BFS11', 'LF9-IH', 'BFS11_LF9-IH_LS2_Lerntheke-Schmierstoffe_scorm.zip')
        z3 = os.path.join(tmp, 'Pakete', 'ALLE10', 'PuG', 'ALLE10_PuG_BW1_Duale-Ausbildung_scorm.zip')
        k1 = os.path.join(tmp, 'Kurse', 'BFS11', 'LF9-IH', 'Kurs-BFS11-LF9-IH.mbz')
        t1 = os.path.join(tmp, 'Tests', 'BFS11', 'LF9-IH', 'LS2', 'Test-Schmierstoffe', 'Test-Schmierstoffe.mbz')
        pruefe(os.path.isfile(z1) and not os.path.exists(os.path.join(tmp, 'Pakete', 'MGF10', 'LF4')), 'MGF10 LF4 -> LF4-IH samt ZIP umbenannt')
        pruefe(os.path.isfile(z2) and not os.path.exists(os.path.join(tmp, 'Pakete', 'BFS11', 'IH')), 'BFS11 IH -> LF9-IH samt ZIP umbenannt')
        pruefe(os.path.isfile(z3), 'Allgemeinbildendes Fach PuG bleibt unberührt')
        pruefe(os.path.isfile(k1) and os.path.isfile(t1), 'Kurse und Tests unter BFS11/IH mit umgezogen')
        if inodes_vorher['Pakete/MGF10/LF4/MGF10_LF4_BW1_Grundlagen-der-Elektrotechnik_scorm.zip']:
            pruefe(os.stat(z1).st_ino == inodes_vorher['Pakete/MGF10/LF4/MGF10_LF4_BW1_Grundlagen-der-Elektrotechnik_scorm.zip'],
                   'os.rename behält dieselbe Datei-Identität (SharePoint-Link bleibt erhalten)')

        # 3. Zweiter Lauf ist idempotent
        schritte2, konflikte2 = tu.plane_umbenennungen(tmp)
        pruefe(schritte2 == [] and konflikte2 == [], 'zweiter Lauf erkennt: nichts mehr zu tun')

        # 4. Konfliktschutz: existiert Zieldatei schon, wird nichts überschrieben
        alt_k = os.path.join(tmp, 'Pakete', 'MGF10', 'LF4', 'MGF10_LF4_BW1_Grundlagen-der-Elektrotechnik_scorm.zip')
        os.makedirs(os.path.dirname(alt_k), exist_ok=True)
        with open(alt_k, 'wb') as f:
            f.write(b'duplikat')
        code_k = tu.main(['--ziel', tmp, '--anwenden', '--spiegel-umbenannt'])
        pruefe(code_k == 1 and open(z1, 'rb').read() == b'zip-mgf', 'Konflikt wird gemeldet und bestehende Datei geschützt')

        # 5. Zwei Quellen mit demselben Ziel (IH und LF9 -> LF9-IH): Konflikt schon im Probelauf, nichts wird angefasst
        doppel = os.path.join(tmp, 'doppelt')
        for alt in ('IH', 'LF9'):
            os.makedirs(os.path.join(doppel, 'Pakete', 'BFS11', alt))
            with open(os.path.join(doppel, 'Pakete', 'BFS11', alt, 'BFS11_%s_LS2_Thema_scorm.zip' % alt), 'wb') as f:
                f.write(alt.encode())
        code_d = tu.main(['--ziel', doppel, '--anwenden', '--spiegel-umbenannt'])
        pruefe(code_d == 1 and sorted(os.listdir(os.path.join(doppel, 'Pakete', 'BFS11'))) == ['IH', 'LF9']
               and os.path.isfile(os.path.join(doppel, 'Pakete', 'BFS11', 'IH', 'BFS11_IH_LS2_Thema_scorm.zip')),
               'zwei Quellen mit demselben Ziel: Konflikt gemeldet, nichts umbenannt')
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    print('%d Fehler.' % len(FEHLER) if FEHLER else 'Alle Prüfungen bestanden.')
    return 1 if FEHLER else 0


if __name__ == '__main__':
    sys.exit(main())
