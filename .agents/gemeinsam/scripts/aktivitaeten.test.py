"""
aktivitaeten.test.py - prüft die Erkennung der Aktivitätsordner (aktivitaeten.py: Test-Ordner und KI-Chat-Ordner).
Aufruf im Projektordner (am Mac python3 statt python):  python .agents/gemeinsam/scripts/aktivitaeten.test.py
Arbeitet nur in einem temporären Ordner, im Projekt wird nichts geändert.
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


def anlegen(basis, ordner, mbz=True):
    o = os.path.join(basis, 'Unterricht', 'MGF10', 'LF1-FT', 'BW2', ordner)
    os.makedirs(o, exist_ok=True)
    with open(os.path.join(o, 'index.html'), 'w', encoding='utf-8') as f:
        f.write('<!doctype html><html></html>')
    if mbz:
        with open(os.path.join(o, ordner + '.mbz'), 'wb') as f:
            f.write(b'mbz')
    return os.path.join(o, 'index.html')


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    a = modul('aktivitaeten')

    print('Namen')
    pruefe(a.ist_aktivitaetsordner('Test-Reibung') and a.art('Test-Reibung') == 'Test', 'Test-Ordner')
    for typ in ('Tutor', 'Pruefungstrainer', 'Feedback', 'Rollenspiel'):
        n = 'KI-%s-Toleranzen' % typ
        pruefe(a.art(n) == 'KI-Chat' and a.bereich(n) == 'KI-Chats', 'KI-Chat-Ordner %s' % n)
    pruefe(not a.ist_aktivitaetsordner('KI-im-Betrieb'), 'E-Learning über KI ist kein KI-Chat-Ordner')
    pruefe(not a.ist_aktivitaetsordner('KI-Tutor-'), 'ohne Thema kein Aktivitätsordner')
    pruefe(not a.ist_aktivitaetsordner('Toleranzen-6-Testvorbereitung'), 'Testvorbereitung ist kein Test-Ordner')
    pruefe(a.bereich('Test-Reibung') == 'Tests' and a.bereich('Reibung') is None, 'Bereich im Teamordner')
    pruefe(a.bereich_im_pfad(['MGF10', 'LF1-FT', 'BW2', 'KI-Tutor-Toleranzen']) == 'KI-Chats', 'Bereich aus Pfadteilen')
    pruefe(a.art('Feedback-Blockwoche-1') == 'Feedback' and a.bereich('Feedback-Blockwoche-1') == 'Feedbacks', 'Feedback-Ordner')
    pruefe(a.art('Aufgabe-Werkstattbericht') == 'Aufgabe' and a.bereich('Aufgabe-Werkstattbericht') == 'Aufgaben', 'Aufgabe-Ordner')
    pruefe(a.art('Forum-Definitionen-von-Stress') == 'Forum' and a.bereich('Forum-Definitionen-von-Stress') == 'Foren', 'Forum-Ordner')
    pruefe(a.BEREICHE == ('Aufgaben', 'Feedbacks', 'Foren', 'KI-Chats', 'Tests'), 'alle Bereiche')
    pruefe(':(glob)Unterricht/**/KI-Tutor-*/**' in a.git_muster() and ':(glob)Unterricht/**/Test-*/**' in a.git_muster(),
           'Git-Muster für alle Arten')

    print('Sicherung in Git')
    for rel, soll in (('Unterricht/MGF10/LF1-FT/BW2/Aufgabe-X/Aufgabe-X.mbz', True),
                      ('Unterricht/MGF10/LF1-FT/BW2/Test-X/Test-X.mbz', True),
                      ('Unterricht/MGF10/LF1-FT/BW2/Forum-X/Forum-X.mbz', True),
                      ('Unterricht\\MGF10\\LF1-FT\\BW2\\KI-Tutor-X\\KI-Tutor-X.mbz', os.sep == '\\'),
                      ('Unterricht/MGF10/LF1-FT/BW2/Aufgabe-X/anderes.mbz', False),
                      ('Unterricht/MGF10/LF1-FT/BW2/Aufgabe-X/sub/Aufgabe-X.mbz', False),
                      ('Unterricht/MGF10/LF1-FT/BW2/Feedback-X/Feedback-X.mbz', False),
                      ('Unterricht/MGF10/LF1-FT/BW2/KI-im-Betrieb/KI-im-Betrieb.mbz', False),
                      ('Unterricht/MGF10/LF1-FT/BW2/Reibung/Reibung.mbz', False),
                      ('NurLokal/Aufgabe-X/Aufgabe-X.mbz', False)):
        pruefe(a.ist_sicherung(rel) == soll, '%s: %s' % (rel, 'erlaubt' if soll else 'abgelehnt'))

    print('Anleitung')
    tmp = tempfile.mkdtemp(prefix='aktivitaeten-test-')
    try:
        pruefe(a.ist_anleitung(anlegen(tmp, 'Test-Reibung')), 'Test-Anleitung neben .mbz')
        pruefe(a.ist_anleitung(anlegen(tmp, 'KI-Tutor-Toleranzen')), 'KI-Chat-Anleitung neben .mbz')
        pruefe(a.ist_anleitung(anlegen(tmp, 'Aufgabe-Werkstattbericht')), 'Aufgabe-Anleitung neben .mbz')
        fb_idx = anlegen(tmp, 'Feedback-Blockwoche-1', mbz=False)
        with open(os.path.join(os.path.dirname(fb_idx), 'Feedback-Blockwoche-1.xml'), 'w', encoding='utf-8') as f:
            f.write('<FEEDBACK/>')
        pruefe(a.ist_anleitung(fb_idx), 'Feedback-Anleitung neben .xml')
        pruefe(not a.ist_anleitung(anlegen(tmp, 'KI-Tutor-Ohne', mbz=False)), 'ohne .mbz keine Anleitung')
        pruefe(not a.ist_anleitung(anlegen(tmp, 'KI-im-Betrieb')), 'unbekannter Typ: keine Anleitung')
        andere = os.path.join(os.path.dirname(anlegen(tmp, 'KI-Feedback-Bericht')), 'Vorschau.html')
        pruefe(not a.ist_anleitung(andere), 'andere Datei im Ordner ist keine Anleitung')
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    print('%d Fehler.' % len(FEHLER) if FEHLER else 'Alle Prüfungen bestanden.')
    return 1 if FEHLER else 0


if __name__ == '__main__':
    sys.exit(main())
