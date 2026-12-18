"""
seite-pruefen.test.py - prüft, dass ein Absturz von sync-vorlage.py ein Fehler ist (nie nur ein Hinweis), und wie
seite-pruefen.py Anleitungen zu einem Test (Skill moodle-test) behandelt:
Sie bestehen ohne Leerdruck und PDF-Export, übrige {{…}}-Platzhalter sind ein Fehler, und die Ausnahme gilt nur für
index.html in einem Ordner Test-<…> neben Test-<…>.mbz.
Aufruf im Projektordner (am Mac python3 statt python):  python .agents/gemeinsam/scripts/seite-pruefen.test.py
Arbeitet nur in einem temporären Ordner (baut dort eine Anleitung mit build-test-mbz.py); im Projekt wird nichts geändert.
Ohne Edge/Chrome laufen nur die statischen Teile.
"""
import importlib.util
import os
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
PRUEFEN = os.path.join(HERE, 'seite-pruefen.py')
BAUEN_TEST = os.path.join(ROOT, '.agents', 'skills', 'moodle-test', 'scripts', 'build-test-mbz.py')
QUIZ = os.path.join(ROOT, 'Unterricht', 'ALLE', 'BerHan', 'M-3D-Druck', 'Test-Praxismodul-3D-Druck',
                    'Fragen-Praxismodul-3D-Druck.xml')
if not os.path.isfile(QUIZ):   # öffentliche Fassung: ohne diesen Test, dafür ein Beispieltest in Unterricht/
    import glob
    QUIZ = (sorted(glob.glob(os.path.join(ROOT, 'Unterricht', '**', 'Test-*', 'Fragen-*.xml'), recursive=True)) or [QUIZ])[0]
NAME = os.path.basename(QUIZ)[len('Fragen-'):-len('.xml')]   # Thema im Dateinamen, z. B. Praxismodul-3D-Druck
FEHLER = []


def modul():
    sys.dont_write_bytecode = True
    spec = importlib.util.spec_from_file_location('seite_pruefen', PRUEFEN)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def pruefe(ok, text):
    print(('  ok      ' if ok else '  FEHLER  ') + text)
    if not ok:
        FEHLER.append(text)


def anlegen(tmp, ordner, mbz=True, text=None):
    """<tmp>/<ordner>/index.html (Text der gebauten Anleitung), auf Wunsch mit <ordner>.mbz daneben."""
    o = os.path.join(tmp, ordner)
    os.makedirs(o, exist_ok=True)
    with open(os.path.join(o, 'index.html'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)
    if mbz:
        open(os.path.join(o, ordner + '.mbz'), 'wb').close()
    return os.path.join(o, 'index.html')


def lauf(seite, arb, browser):
    r = subprocess.run([sys.executable, PRUEFEN, seite, '--arbeitsordner', arb] + ([] if browser else ['--ohne-browser']),
                       capture_output=True, text=True, encoding='utf-8', errors='replace')
    return r.returncode, r.stdout + r.stderr


def main():
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))   # profil.py liegt daneben, egal wer main() aufruft
    import profil
    profil.utf8_ausgabe()
    sp = modul()
    browser = bool(sp.browser())
    print('seite-pruefen.test.py (Browser: %s)' % ('ja' if browser else 'nein, nur statisch'))
    tmp = tempfile.mkdtemp(prefix='seite-pruefen-test-')
    try:
        # Eine echte Anleitung bauen, so wie der Skill moodle-test sie anlegt
        o = os.path.join(tmp, 'Test-' + NAME)
        os.makedirs(o)
        shutil.copy(QUIZ, o)
        r = subprocess.run([sys.executable, BAUEN_TEST, os.path.join(o, os.path.basename(QUIZ)),
                            '--thema', NAME.replace('-', ' '), '--zeit', '20'],
                           capture_output=True, text=True, encoding='utf-8', errors='replace')
        seite = os.path.join(o, 'index.html')
        pruefe(r.returncode == 0 and os.path.isfile(seite), 'build-test-mbz.py baut Anleitung und .mbz')
        if not os.path.isfile(seite):
            print(r.stdout + r.stderr)
            return 1
        with open(seite, encoding='utf-8') as f:
            text = f.read()
        arb = os.path.join(tmp, 'arbeit')

        # Erkennung: nur index.html im Ordner Test-<…> neben Test-<…>.mbz
        pruefe(sp.ist_aktivitaets_anleitung(seite), 'Anleitung neben der .mbz wird erkannt')
        ohne_mbz = anlegen(tmp, 'Test-Ohne-mbz', mbz=False, text=text)
        pruefe(not sp.ist_aktivitaets_anleitung(ohne_mbz), 'ohne .mbz keine Test-Anleitung')
        anders = anlegen(tmp, 'Anleitung', text=text)
        pruefe(not sp.ist_aktivitaets_anleitung(anders), 'Ordner ohne "Test-" ist keine Test-Anleitung')
        andere_datei = os.path.join(o, 'andere.html')
        shutil.copy(seite, andere_datei)
        pruefe(not sp.ist_aktivitaets_anleitung(andere_datei), 'andere Datei im Test-Ordner ist keine Test-Anleitung')

        # Die gebaute Anleitung besteht, ohne Leerdruck und PDF-Export
        rc, aus = lauf(seite, arb, browser)
        pruefe(rc == 0 and 'BESTANDEN' in aus, 'gebaute Anleitung besteht')
        pruefe('Anleitung zu einer Aktivität (Test)' in aus and 'PDF speichern' not in aus and 'printBlank' not in aus,
               'Hinweis auf die Anleitung, kein PDF-Export und kein Leerdruck')
        if rc != 0:
            print(aus)

        # Übrige Platzhalter sind ein Fehler (Kommentar der Vorlage mit {{...}} zählt nicht)
        kaputt = anlegen(tmp, 'Test-Platzhalter', text=text.replace('</footer>', ' {{SUMME}}</footer>', 1))
        rc, aus = lauf(kaputt, arb, False)
        pruefe(rc == 1 and 'Platzhalter der Anleitung übrig: {{SUMME}}' in aus, 'übriger Platzhalter ist ein Fehler')
        pruefe('{{...}}' not in aus, 'Platzhalter im Kommentar zählt nicht')

        # Vorlagenblöcke (sync-vorlage.py im selben Prozess): Ein Absturz ist ein Fehler, nie nur ein Hinweis (fail-closed)
        echt = sp.sync()

        class Ersatz:   # wie sync-vorlage.py, nur main() ist ersetzt
            def __getattr__(self, name):
                return getattr(echt, name)

        class Kaputt(Ersatz):
            def main(self, argv):
                raise RuntimeError('Testabsturz')

        class Rueckgabe(Ersatz):
            def __init__(self, code, text=''):
                self.code, self.text = code, text

            def main(self, argv):
                print(self.text)
                return self.code
        try:
            for ersatz, code, erwartet, art, name in (
                    (Kaputt(), 3, 'sync-vorlage.py ist abgestürzt', 'fehler', 'Absturz ist ein Fehler'),
                    (Rueckgabe(7), 3, 'sync-vorlage.py ist abgestürzt', 'fehler', 'unbekannter Rückgabewert ist ein Fehler'),
                    (Rueckgabe(2, 'Blöcke\nFEHLER: Markierung fehlt'), 2, 'FEHLER: Markierung fehlt', 'fehler',
                     'Blöcke nicht gefunden: Fehler mit der FEHLER-Zeile'),
                    (Rueckgabe(1), 1, 'Vorlagenblöcke nicht aktuell', 'hinweise', 'Abweichung bleibt ein Hinweis'),
                    (Rueckgabe(0), 0, None, None, 'aktuelle Seite: nichts gemeldet')):
                sp._SYNC[:] = [ersatz]
                pruefe(sp.vorlage_pruefen(seite)[0] == code, 'vorlage_pruefen: %s (Code %d)' % (name, code))
                fehler, hinweise = sp.statisch(seite, text)
                meldungen = {'fehler': fehler, 'hinweise': hinweise}
                if erwartet:
                    pruefe(any(erwartet in t for t in meldungen[art]), 'statisch: ' + name)
                else:
                    pruefe(not [t for t in fehler + hinweise if 'sync-vorlage' in t or 'Vorlagenblöcke' in t],
                           'statisch: ' + name)
        finally:
            sp._SYNC[:] = [echt]
        pruefe(sp.vorlage_pruefen(seite)[0] in (0, 1, 2), 'echtes sync-vorlage.py läuft im selben Prozess')

        # Bilder ohne alt-Text sind ein Fehler (alt="" für Schmuck nicht), Sprünge in den Überschriften ein Hinweis
        def meldungen(zusatz):
            f, h = sp.statisch(seite, text.replace('</footer>', zusatz + '</footer>', 1))
            return [t for t in f if 'alt-Text' in t], [t for t in h if 'springt' in t]
        pruefe(meldungen('<img src="bilder/x.png">')[0], 'Bild ohne alt ist ein Fehler')
        pruefe(not meldungen('<img src="bilder/x.png" alt="">')[0], 'alt="" (Schmuck) ist erlaubt')
        pruefe(not meldungen('<img alt="Messschieber" src="bilder/x.png">')[0], 'Bild mit alt besteht')
        pruefe(not meldungen('<script>var i = "<img src=x>";</script>')[0], 'Bild in einem Script zählt nicht')

        # Videos nur als Link: ein Player in der Seite ist ein Fehler, auch wenn ein Skript ihn erst beim Klick anlegt
        def video(zusatz):
            f, _ = sp.statisch(seite, text.replace('</footer>', zusatz + '</footer>', 1))
            return [t for t in f if 'Videoplayer' in t]
        pruefe(video("<script>f.src = 'https://www.youtube-nocookie.com/embed/' + id;</script>"),
               'YouTube-Player per Skript ist ein Fehler')
        pruefe(video('<iframe src="https://player.vimeo.com/video/1"></iframe>'), 'Vimeo-Player ist ein Fehler')
        pruefe(not video('<a href="https://www.youtube.com/watch?v=abc" target="_blank" rel="noopener">Video</a>'),
               'Link auf YouTube ist erlaubt')
        pruefe(meldungen('<h2>A</h2><h4>B</h4>')[1], 'Sprung von h2 auf h4 ist ein Hinweis')
        pruefe(not meldungen('<h2>A</h2><h3>B</h3><h2>C</h2>')[1], 'Folge h2, h3, h2 ohne Hinweis')

        # Tabellen, die auf A4 passen: mehr als 9 Spalten mit Feldern oder Feld + Einheit ohne Umbruch ist ein Hinweis
        def tabelle(zusatz):
            _, h = sp.statisch(seite, text.replace('</footer>', zusatz + '</footer>', 1))
            return [t for t in h if 'Tabelle mit' in t or 'ohne Zeilenumbruch' in t]
        zeile = lambda n: '<table><tr>' + '<td><input type="text"></td>' * n + '</tr></table>'
        pruefe(tabelle(zeile(10)), '10 Spalten mit Feldern sind ein Hinweis')
        pruefe(not tabelle(zeile(9)), '9 Spalten mit Feldern ohne Hinweis')
        pruefe(not tabelle('<table><tr>' + '<td>x</td>' * 12 + '</tr></table>'), 'breite Tabelle ohne Felder ohne Hinweis')
        pruefe(tabelle('<table><tr><td>I = <span style="white-space:nowrap"><input type="text"> A</span></td></tr></table>'),
               'Feld mit Einheit ohne Umbruch in einer Zelle ist ein Hinweis')
        pruefe(not tabelle('<table><tr><td>I</td><td><input type="text"></td><td>A</td></tr></table>'), 'Einheit in eigener Spalte besteht')

        # data-einheit nur an Textfeld mit data-ok oder an Freitext, nie an einem Zahlenfeld
        def einheit(zusatz):
            f, _ = sp.statisch(seite, text.replace('</footer>', zusatz + '</footer>', 1))
            return [t for t in f if 'data-einheit' in t]
        pruefe(einheit('<input type="number" data-ok="235" data-einheit="N/mm²">'), 'data-einheit am Zahlenfeld ist ein Fehler')
        pruefe(einheit('<input type="text" data-einheit="N/mm²">'), 'data-einheit ohne data-ok ist ein Fehler')
        pruefe(not einheit('<input type="text" data-ok="235" data-einheit="N/mm²">'), 'data-einheit am Textfeld mit Zahl besteht')
        pruefe(not einheit('<textarea data-keys="Re" data-einheit="N/mm²"></textarea>'), 'data-einheit am Freitext besteht')

        # Auswahlliste ohne richtige Antwort (data-ok) ist ein Hinweis, ausser bei Meinung/Selbsteinschätzung
        def auswahl(zusatz):
            _, h = sp.statisch(seite, text.replace('</footer>', zusatz + '</footer>', 1))
            return [t for t in h if 'ohne richtige Antwort' in t]
        sel = '<select data-k="z1"><option value="">-</option><option%s>Nonius</option><option>Skala</option></select>'
        pruefe(any('volle Punkte' in t for t in auswahl('<div class="task" id="z1">%s</div>' % (sel % ''))),
               'Auswahl ohne data-ok: Hinweis "volle Punkte"')
        pruefe(any('zählen nicht' in t for t in auswahl('<div class="task" id="z2">%s<input type="text" data-k="z2" data-ok="3"></div>'
                                                       % (sel % ''))), 'mit weiterem bewertetem Feld: Hinweis "zählen nicht"')
        pruefe(not auswahl('<div class="task" id="z3">%s</div>' % (sel % ' data-ok')), 'Auswahl mit data-ok besteht')
        pruefe(not auswahl('<div class="task" id="z4" data-wertung="meinung">%s</div>' % (sel % '')), 'Meinung besteht')

        # Markdown ist nur im Kopierfeld (<textarea>) einer Aktivitäts-Anleitung erlaubt, z. B. im Prompt eines KI-Chats
        def markdown(pfad, zusatz):
            f, _ = sp.statisch(pfad, text.replace('</footer>', zusatz + '</footer>', 1))
            return [t for t in f if 'Markdown' in t]
        feld = '<textarea readonly>## Ziel\n**fett**</textarea>'
        pruefe(not markdown(seite, feld), 'Markdown im Kopierfeld einer Anleitung ist erlaubt')
        pruefe(markdown(seite, '<p>**fett**</p>'), 'Markdown außerhalb des Kopierfelds bleibt ein Fehler')
        pruefe(markdown(andere_datei, feld), 'Kopierfeld auf einer anderen Seite: Markdown bleibt ein Fehler')

        # loesung-hash gegen solution-password.txt (für alle Seiten außer Test-Anleitungen und Vorschau.html)
        alt_root = sp.ROOT
        try:
            sp.ROOT = tmp
            pw_datei = os.path.join(tmp, '.agents', 'gemeinsam', 'data', 'solution-password.txt')
            os.makedirs(os.path.dirname(pw_datei), exist_ok=True)
            soll_h = 'c' * 64
            with open(pw_datei, 'w', encoding='ascii') as f:
                f.write('salt=bs-lernpaket|\nhash=%s\n' % soll_h)
            sp._SYNC[:] = [Rueckgabe(0)]
            probe_ordner = os.path.join(tmp, 'Thema-Probe')
            os.makedirs(probe_ordner, exist_ok=True)
            probe_seite = os.path.join(probe_ordner, 'index.html')
            basis_html = '<!doctype html><html><head><meta name="loesung-hash" content="%s"></head><body><h1>T</h1></body></html>'
            with open(probe_seite, 'w', encoding='utf-8') as f:
                f.write(basis_html % '')
            f_leer, _ = sp.statisch(probe_seite, basis_html % '')
            pruefe(any('fehlt oder ist leer' in t for t in f_leer), 'seite-pruefen: leerer loesung-hash bei gesetztem Passwort ist Fehler')
            f_falsch, _ = sp.statisch(probe_seite, basis_html % ('d' * 64))
            pruefe(any('passt nicht zu' in t for t in f_falsch), 'seite-pruefen: abweichender loesung-hash ist Fehler')
            f_gut, _ = sp.statisch(probe_seite, basis_html % soll_h)
            pruefe(not [t for t in f_gut if 'loesung-hash' in t], 'seite-pruefen: passender loesung-hash besteht')
            f_anl, _ = sp.statisch(seite, text)
            pruefe(not [t for t in f_anl if 'loesung-hash' in t], 'seite-pruefen: Test-Anleitung bleibt von loesung-hash ausgenommen')

            # Modulare Eigenschaften und Verweise in statisch()
            def mod_check(body_inner):
                h = ('<!doctype html><html><head><meta name="loesung-hash" content="%s"></head>'
                     '<body>%s</body></html>') % (soll_h, body_inner)
                return sp.statisch(probe_seite, h)

            # 1. Gültige Modul-Attribute & Sprunglinks bestehen ohne Fehler
            import datetime
            aktueller_stand = datetime.date.today().strftime('%Y-%m')
            f_ok, h_ok = mod_check(
                '<header class="titleblock"><div class="tb"><div class="name"><h1>T</h1></div>'
                '<div><small>Hilfsmittel</small>Tabellenbuch, Taschenrechner</div></div></header>'
                '<main>'
                '<section class="ch"><h2>1 · Eins</h2>'
                '<div class="card" id="m1" data-rolle="material" data-stand="%s"><span class="tag">Material</span>Text</div>'
                '<div class="task" id="t1" data-pfad="fall:a" data-rolle="aufgabe" data-typ="rechnung" data-form="einzel" '
                'data-min="8" data-niveau="einsteiger" data-wertung="wissen" data-afb="2" data-ort="klassenzimmer" '
                'data-material="Tabellenbuch" data-bezug="#m1"><span class="tt">Aufgabe 1.1 - A</span>'
                '<a class="sprung-link" href="#m1">Material</a> '
                '<a class="sprung-link" data-ziel="kapitel:2" href="#">Kapitel 2</a>'
                '<input type="text" data-k="k1"></div>'
                '<div class="task" id="t2" data-pfad="fall:b"><span class="tt">Aufgabe 1.1 - B</span><input type="text" data-k="k2"></div>'
                '</section>'
                '<section class="ch"><h2>2 · Zwei</h2><p>Inhalt</p></section>'
                '</main>' % aktueller_stand
            )
            pruefe(not f_ok and not h_ok, 'Modulare Seite mit gültigen Attributen und Verweisen besteht ohne Meldung: %s / %s' % (f_ok, h_ok))

            # 2. Ungültige Enum-Werte, data-min, data-stand, data-pfad und tote Sprunglinks sind Fehler
            f_enum, _ = mod_check(
                '<main>'
                '<div class="card" data-rolle="quatsch" data-stand="2026-13"><span class="tag">Info</span>X</div>'
                '<div class="task" data-typ="raten" data-form="chaos" data-wertung="egal" data-niveau="hoch" '
                'data-afb="4" data-ort="mond" data-min="-5" data-pfad="ohneDoppelpunkt">'
                '<span class="tt">Aufgabe 1</span><input type="text" data-k="e1"></div>'
                '<div class="task" data-pfad="einzeln:a"><span class="tt">Aufgabe 2</span><input type="text" data-k="e2"></div>'
                '<a class="sprung-link" href="#fehlt">Tot 1</a>'
                '<a class="sprung-link" data-ziel="kapitel:5" href="#">Tot 2</a>'
                '<div class="task" data-bezug="#gibtsnicht"><span class="tt">Aufgabe 3</span><input type="text" data-k="e3"></div>'
                '</main>'
            )
            for erw in ('data-rolle="quatsch"', 'data-stand="2026-13"', 'data-typ="raten"', 'data-form="chaos"',
                        'data-wertung="egal"', 'data-niveau="hoch"', 'data-afb="4"', 'data-ort="mond"',
                        'data-min="-5"', 'data-pfad="ohneDoppelpunkt"', 'data-pfad-Gruppe "einzeln"',
                        '#fehlt', 'kapitel:5', '#gibtsnicht'):
                pruefe(any(erw in x for x in f_enum), 'Modul-Fehler erkannt: ' + erw)

            # 3. Didaktische Hinweise: Stundenbudget > 45 min, 3x gleiche Phase, fehlendes Hilfsmittel, alter data-stand, Simulation ohne .print-alt
            f_hin, h_hin = mod_check(
                '<header class="titleblock"><div class="tb"><div class="name"><h1>T</h1></div>'
                '<div><small>Hilfsmittel</small>Taschenrechner</div></div></header>'
                '<main>'
                '<section class="step" data-lesson="Stunde 1"><h2>1 · Start</h2>'
                '<div class="phasebar" data-form="einzel" data-methode="Stillarbeit" data-min="20">P1</div>'
                '<div class="phasebar" data-form="einzel" data-methode="Stillarbeit" data-min="20">P2</div>'
                '<div class="phasebar" data-form="einzel" data-methode="Stillarbeit" data-min="15">P3</div>'
                '<div class="card" data-stand="2021-01"><span class="tag">Fakt</span>Alt</div>'
                '<div class="task" data-typ="simulation" data-material="Messschieber"><span class="tt">Aufgabe 1</span>'
                '<input type="text" data-k="s1"></div>'
                '</section>'
                '</main>'
            )
            pruefe(not f_hin, 'Didaktische Auffälligkeiten erzeugen keine harten Fehler: %s' % f_hin)
            for erw in ('Stundenbudget > 45 min', 'Methodenwechsel', 'Hilfsmittel', '2021-01', 'simulation'):
                pruefe(any(erw in x for x in h_hin), 'Didaktischer Hinweis erkannt: ' + erw)
        finally:
            sp.ROOT = alt_root
            sp._SYNC[:] = [echt]

        # Zusatz-Stil: Farben der Vorlage bleiben (module-grafiken.md)
        T = '<!-- Standardvorlage.html:tools --><!-- /Standardvorlage.html:tools -->'
        h = sp.zusatz_stil_hinweise(T + '<style>:root { --accent:red; } main button { color:red; }</style>')
        pruefe(len(h) == 2 and '--accent' in h[0] and 'main button' in h[1], 'Zusatz-Stil: :root-Farbe und alle Knöpfe gemeldet')
        h = sp.zusatz_stil_hinweise(T + '<style>:root { --sqa:red; } :root .modul { --accent:red; } main #stepNext, main button.sec { color:red; }</style>')
        pruefe(h == [], 'Zusatz-Stil: eigene Variablen und eigene Knöpfe erlaubt')
        # Ohne .mbz gilt die volle Prüfung (dann fehlt der PDF-Knopf)
        if browser:
            rc, aus = lauf(ohne_mbz, arb, True)
            pruefe(rc == 1 and '"PDF / Drucken" hat kein PDF erzeugt' in aus, 'ohne .mbz: PDF-Export wird geprüft')
            # --schnell: ein Browser-Start, kein Leerdruck und kein PDF-Export (derselbe Fall besteht dann)
            r = subprocess.run([sys.executable, PRUEFEN, ohne_mbz, '--arbeitsordner', arb, '--schnell'],
                               capture_output=True, text=True, encoding='utf-8')
            aus = r.stdout + r.stderr
            pruefe('Schnellprüfung' in aus and 'PDF' not in aus.replace('ohne --schnell', ''),
                   '--schnell: ohne Leerdruck und PDF-Export, mit Hinweis auf die volle Prüfung')
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    print('Ergebnis: %s' % ('alles bestanden' if not FEHLER else '%d Fehler' % len(FEHLER)))
    return 1 if FEHLER else 0


if __name__ == '__main__':
    sys.exit(main())
