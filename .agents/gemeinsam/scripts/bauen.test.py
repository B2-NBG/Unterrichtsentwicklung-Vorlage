"""
bauen.test.py - prüft bauen.py (verlinkter Kern, Bilder, Auslagern) und dass die Kern-Dateien zu den Vorlagen passen.
Aufruf im Projektordner (am Mac python3 statt python):  python .agents/gemeinsam/scripts/bauen.test.py
Arbeitet nur in einem temporären Ordner und liest das Projekt; im Projekt wird nichts geändert.
"""
import importlib.util
import os
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
FEHLER = []
KERN = '../../../../.agents/gemeinsam/templates/kern/'
DATA = 'src="data:image/png;base64,iVBORw0KGgp4eXo="'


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


def wirft(f, *a):
    try:
        f(*a)
    except Exception as e:
        return type(e).__name__ == 'BauFehler'
    return False


def schreibe(pfad, text, eol='\n'):
    os.makedirs(os.path.dirname(pfad), exist_ok=True)
    with open(pfad, 'wb') as f:
        f.write(text.replace('\n', eol).encode('utf-8'))


def lies(pfad):
    with open(pfad, 'rb') as f:
        return f.read()


def main():
    b = modul('bauen')
    tmp = tempfile.mkdtemp(prefix='bauen-test-')
    try:
        b.ROOT = tmp
        b.KERN_TPL = os.path.join(tmp, '.agents', 'gemeinsam', 'templates', 'kern')
        b.CUSTOM = os.path.join(tmp, 'Anpassungen')
        css, js1, js2 = 'body { color: red; }\n.a { b: c }', 'var a = 1;\nvar x = "</b>";', 'function printBlank() {\n  return 2;\n}'
        schreibe(os.path.join(b.KERN_TPL, 'Fachunterricht.head.css'), '\n' + css + '\n')
        schreibe(os.path.join(b.KERN_TPL, 'Fachunterricht.scripts-1.js'), '\n' + js1 + '\n')
        schreibe(os.path.join(b.KERN_TPL, 'Fachunterricht.scripts-2.js'), '\n' + js2 + '\n')
        schreibe(os.path.join(tmp, 'Anpassungen', 'team', 'vorlagen', 'kern', 'Name.stil.css'), '\n.t { u: v }\n')
        fehler_script = '<script>\n  window.addEventListener("error", function(){});\n</script>'
        quelle = ('<!doctype html>\n<html><head><title>T</title>\n<!-- Fachunterricht.html:head -->\n' + fehler_script +
                  '\n<style>\n' + css + '\n</style>\n<style id="zeichen-schriften"></style>\n<!-- /Fachunterricht.html:head -->\n'
                  '</head><body>\n<img ' + DATA + '>\n<!-- Fachunterricht.html:tools -->\n<div class="tools"></div>\n'
                  '<!-- /Fachunterricht.html:tools -->\n<!-- Fachunterricht.html:scripts -->\n<script>\n' + js1 +
                  '\n</script>\n<script>\n' + js2 + '\n</script>\n<!-- /Fachunterricht.html:scripts -->\n'
                  '<!-- team/Name.html:stil -->\n<style>\n.t { u: v }\n</style>\n<!-- /team/Name.html:stil -->\n'
                  '</body></html>\n')
        seitenordner = os.path.join(tmp, 'Unterricht', 'A', 'B', 'T')
        seite = os.path.join(seitenordner, 'index.html')
        png = b'\x89PNG\r\n\x1a\nxyz'

        print('Seite ohne Verweise kommt unverändert zurück')
        einfach = '<!doctype html>\n<html><body><p>Hallo</p></body></html>\n'
        schreibe(seite, einfach)
        pruefe(b.gebaut(seite) == einfach, 'unverändert')

        for eol, name in (('\n', 'LF'), ('\r\n', 'CRLF')):
            print('Auslagern und Rückbau (%s)' % name)
            schreibe(seite, quelle, eol)
            os.makedirs(os.path.join(seitenordner, 'bilder'), exist_ok=True)
            with open(os.path.join(seitenordner, 'bilder', 'b.png'), 'wb') as f:
                f.write(png)
            alt = lies(seite)
            status, _ = b.auslagern(seite, schreiben=False)
            pruefe(status == 'ausgelagert' and lies(seite) == alt, 'Probelauf ändert nichts')
            status, _ = b.auslagern(seite, schreiben=True)
            neu = lies(seite).decode('utf-8')
            pruefe(status == 'ausgelagert', 'Status ausgelagert: ' + status)
            pruefe('<link rel="stylesheet" href="%sFachunterricht.head.css">' % KERN in neu, 'Stil als relativer Verweis')
            pruefe('<script src="%sFachunterricht.scripts-2.js"></script>' % KERN in neu, 'Script als relativer Verweis')
            pruefe('href="../../../../Anpassungen/team/vorlagen/kern/Name.stil.css"' in neu, 'Kern der Team-Vorlage')
            pruefe('window.addEventListener' in neu and 'zeichen-schriften' in neu, 'Fehler-Script und Platzhalter der Schrift fürs Zeichnen bleiben')
            pruefe(b.auslagern(seite)[0] == 'schon ausgelagert', 'zweiter Lauf: schon ausgelagert')
            gebaut = b.gebaut(seite)
            pruefe(gebaut == alt.decode('utf-8'), 'gebaut gleicht der alten Seite Zeichen für Zeichen')
            pruefe(b.gebaut_bytes(seite) == alt, 'gebaut_bytes gleicht den alten Bytes')
            bild = neu.replace(DATA, 'src="bilder/b.png"')
            pruefe(b.gebaut_text(bild, seitenordner) == gebaut, 'Bild aus bilder/ wird zur data:-Adresse')

        for eol, name in (('\n', 'LF'), ('\r\n', 'CRLF')):
            print('Schrift fürs Zeichnen: einmal in kern/, gebaut wieder <style id="zeichen-schriften"> (%s)' % name)
            schrift = '\n/* Schrift */\n@font-face{font-family:"X";src:url(data:font/woff;base64,AAAA) format("woff")}\n'
            schreibe(os.path.join(b.KERN_TPL, b.SCHRIFT_DATEI), schrift)
            mit = quelle.replace('<style id="zeichen-schriften"></style>', '<style id="zeichen-schriften">' + schrift + '</style>')
            schreibe(seite, mit, eol)
            alt = lies(seite)
            status, _ = b.auslagern(seite, schreiben=True)
            neu = lies(seite).decode('utf-8')
            pruefe(status == 'ausgelagert' and '<link rel="stylesheet" href="%s%s" id="zeichen-schriften">' % (KERN, b.SCHRIFT_DATEI)
                   in neu and '@font-face' not in neu, 'Schrift als Verweis mit id, nicht mehr in der Quelle')
            pruefe(b.gebaut_bytes(seite) == alt, 'gebaut gleicht den alten Bytes (Schrift wieder eingebettet)')
            pruefe(os.path.join(b.KERN_TPL, b.SCHRIFT_DATEI) in b.kern_dateien(seite) and b.quelle_fehler(neu, seitenordner) == [],
                   'Verweis zählt als Kern-Datei und ist in der Quelle erlaubt')
        leer = b.stuecke('<style>\na\n</style>\n<style id="zeichen-schriften"></style>', b.FACH_NAME, 'head')
        pruefe([t[2] for t in leer] == ['style'], 'leerer Platzhalter wird nicht ausgelagert')

        print('Fehlerfälle')
        schreibe(seite, quelle)
        b.auslagern(seite, schreiben=True)
        gut = lies(seite).decode('utf-8')
        kopf = KERN + 'Fachunterricht.head.css'
        for was, ersatz in ((kopf, KERN + 'Gibtsnicht.css'), ('../../../../.agents', '../../../../../../..'),
                            (kopf, 'https://example.org/kern/x.css'), (kopf, 'bilder/b.png')):
            pruefe(wirft(b.gebaut_text, gut.replace(was, ersatz, 1), seitenordner), 'Fehler bei Verweis "%s"' % ersatz)
        alt_kern = gut.replace(KERN, KERN.replace('.agents', '.claude'))
        try:
            b.gebaut_text(alt_kern, seitenordner)
            meldung = ''
        except b.BauFehler as e:
            meldung = str(e)
        pruefe('sync-vorlage.py --datei' in meldung, 'Alter Kern-Pfad (.claude/): Bau nennt die Reparatur: ' + meldung[:60])
        pruefe(any('sync-vorlage.py --datei' in f for f in b.quelle_fehler(alt_kern, seitenordner)),
               'Alter Kern-Pfad (.claude/): Prüfung der Quelle nennt die Reparatur')
        pruefe(wirft(b.gebaut_text, gut.replace(DATA, 'src="bilder/fehlt.png"'), seitenordner), 'Fehler bei fehlendem Bild')
        pruefe(wirft(b.gebaut_text, gut.replace(DATA, 'src="bilder/../../x.png"'), seitenordner),
               'Fehler bei Bild außerhalb von bilder/')

        print('Veralteter Kern: nichts wird geschrieben')
        schreibe(seite, quelle.replace('var a = 1;', 'var a = 2;'))
        alt = lies(seite)
        status, text = b.auslagern(seite, schreiben=True)
        pruefe(status == 'Fehler' and lies(seite) == alt and 'Zeile' in text, 'Fehler mit Stelle: ' + text[:60])

        print('Seite ohne Markierungen')
        schreibe(seite, einfach)
        pruefe(b.auslagern(seite)[0] == 'ohne Kern', 'ohne Kern')

        print('Wer nutzt den Kern, was ist in der Quelle erlaubt')
        schreibe(seite, quelle)
        b.auslagern(seite, schreiben=True)
        pruefe(b.ist_kern_datei('.agents/gemeinsam/templates/kern/Fachunterricht.head.css')
               and b.ist_kern_datei('Anpassungen/team/vorlagen/kern/Name.stil.css')
               and not b.ist_kern_datei('.agents/gemeinsam/templates/Fachunterricht.html')
               and not b.ist_kern_datei('Unterricht/A/B/C/T/index.html'), 'ist_kern_datei')
        pruefe(len(b.kern_dateien(seite)) == 4, 'kern_dateien: vier Verweise (Stil, zwei Scripte, Team-Stil)')
        pruefe(b.themen_mit_kern(['.agents/gemeinsam/templates/kern/Fachunterricht.scripts-2.js']) == ['Unterricht/A/B/T'],
               'themen_mit_kern findet die Seite')
        pruefe(b.themen_mit_kern(['Anpassungen/team/vorlagen/kern/Name.stil.css']) == ['Unterricht/A/B/T'], 'themen_mit_kern: Kern der Team-Vorlage')
        pruefe(b.themen_mit_kern(['Anpassungen/team/vorlagen/kern/Andere.stil.css', 'Unterricht/A/B/T/index.html']) == [],
               'themen_mit_kern: andere Kern-Datei und Seite selbst zählen nicht')
        pruefe(b.quelle_fehler(lies(seite).decode('utf-8'), seitenordner) == [], 'Quelle mit Verweisen auf kern/ ist in Ordnung')
        gut = lies(seite).decode('utf-8')
        for was, ersatz, wort in ((KERN + 'Fachunterricht.head.css', KERN + 'Gibtsnicht.css', 'fehlt'),
                                  (KERN + 'Fachunterricht.head.css', 'stil.css', 'kern/'),
                                  (KERN + 'Fachunterricht.head.css', '/etc/x.css', 'relative'),
                                  (KERN + 'Fachunterricht.head.css', 'file:///x.css', 'relative')):
            f = b.quelle_fehler(gut.replace(was, ersatz, 1), seitenordner)
            pruefe(len(f) == 1 and wort in f[0], 'Quelle: Fehler bei "%s": %s' % (ersatz, f))
        pruefe(b.quelle_fehler(gut.replace(KERN + 'Fachunterricht.head.css', 'https://example.org/x.css', 1), seitenordner) == [],
               'Quelle: Externes meldet seite-pruefen.py an der gebauten Fassung, nicht hier')
        schreibe(os.path.join(seitenordner, 'bilder', 'b.svg'), '<svg/>')
        pruefe(b.quelle_fehler('<link rel="icon" href="bilder/b.svg">', seitenordner) == [], 'Quelle: Verweis auf bilder/ mit Datei')
        pruefe(len(b.quelle_fehler('<link rel="icon" href="bilder/fehlt.svg">', seitenordner)) == 1, 'Quelle: Verweis auf bilder/ ohne Datei')
        draussen = gut.replace('</body>', '<link rel="stylesheet" href="%sFachunterricht.head.css"></body>' % KERN)
        f = b.quelle_fehler(draussen, seitenordner)
        pruefe(len(f) == 1 and 'außerhalb der Vorlagenblöcke' in f[0], 'Quelle: Verweis auf kern/ außerhalb der Blöcke: %s' % f)
        for text in ('<img srcset="bilder/b.svg 2x">', "<img src='bilder/b.svg'>", '<div style="background:url(bilder/b.svg)">'):
            f = b.quelle_fehler(gut.replace('</body>', text + '</body>'), seitenordner)
            pruefe(len(f) == 1 and 'nicht eingebettet' in f[0], 'Quelle: %s wird nicht eingebettet: %s' % (text, f))
        pruefe(b.quelle_fehler(gut.replace('</body>', '<img src="bilder/b.svg"></body>'), seitenordner) == [],
               'Quelle: src="bilder/…" wird eingebettet')
        pruefe(b.quelle_fehler('<p>Ausbilder/in</p>', seitenordner) == [], 'Quelle: "Ausbilder/in" ist kein Verweis auf bilder/')
        pruefe(b.themen_mit_bauskript(['Unterricht/x.html'], 'HEAD') == [], 'themen_mit_bauskript: bauen.py nicht geändert')

        print('Bilder auslagern')
        import base64
        b1 = base64.b64encode(b'\x89PNG\r\n\x1a\nAAA').decode()
        b2 = base64.b64encode(b'\xff\xd8\xffBBB').decode()
        for eol, name in (('\n', 'LF'), ('\r\n', 'CRLF')):
            shutil.rmtree(os.path.join(seitenordner, 'bilder'), ignore_errors=True)
            bq = quelle.replace(DATA, 'src="data:image/png;base64,%s"' % b1).replace(
                '</body>', '<img src="data:image/png;base64,%s"><a href="data:image/jpeg;base64,%s">x</a>'
                '<img src="data:image/png;base64,%s==">'
                '<script>var i = new Image(); i.src="data:image/png;base64,%s";</script>'
                '<style>.k { background: url(data:image/png;base64,%s) }</style></body>' % (b1, b2, b1, b1, b1))
            schreibe(seite, bq, eol)
            alt = lies(seite)
            status, text = b.bilder_auslagern(seite, schreiben=False)
            pruefe(status == 'ausgelagert' and lies(seite) == alt and not os.path.isdir(os.path.join(seitenordner, 'bilder')),
                   'Probelauf (%s) ändert nichts: %s' % (name, text))
            status, text = b.bilder_auslagern(seite, schreiben=True)
            neu = lies(seite).decode('utf-8')
            pruefe(status == 'ausgelagert', 'Status ausgelagert: ' + status + ' ' + text)
            pruefe(sorted(os.listdir(os.path.join(seitenordner, 'bilder'))) == ['bild-01.png', 'bild-02.jpg'],
                   'gleiche Bilder nur einmal, Nummer in Reihenfolge')
            pruefe(neu.count('src="bilder/bild-01.png"') == 2 and 'href="bilder/bild-02.jpg"' in neu, 'relative Adressen gesetzt')
            pruefe('base64,%s==' % b1 in neu, 'unsauberes base64 bleibt eingebettet')
            pruefe('i.src="data:image/png' in neu and 'url(data:image/png' in neu, 'Script und CSS bleiben unberührt')
            pruefe(b.gebaut_bytes(seite) == alt, 'gebaut gleicht der alten Seite Byte für Byte')
            pruefe(b.bilder_auslagern(seite)[0] == 'keine Bilder', 'zweiter Lauf findet nichts Neues')
            schreibe(seite, bq, eol)
            alt = lies(seite)
            shutil.rmtree(os.path.join(seitenordner, 'bilder'), ignore_errors=True)
            b.auslagern(seite, schreiben=True)
            status, text = b.bilder_auslagern(seite, schreiben=True)
            pruefe(status == 'ausgelagert' and b.gebaut_bytes(seite) == alt, 'erst Kern, dann Bilder (%s): gebaut gleicht alt: %s' % (name, text))
        shutil.rmtree(os.path.join(seitenordner, 'bilder'), ignore_errors=True)

        print('Mehrteilige Quellen zusammensetzen (bauplan.json)')
        import json
        tpl_dir = os.path.dirname(b.KERN_TPL)
        fach_tpl = (
            '<!doctype html>\n<!--\n  TEMPLATE Test\n-->\n<html lang="de"><head>\n'
            '<meta charset="utf-8">\n<meta name="loesung-hash" content="">\n<title>[Titel]</title>\n'
            '<!-- Fachunterricht.html:head -->\n' + fehler_script + '\n<style>\n' + css +
            '\n</style>\n<style id="zeichen-schriften"></style>\n<!-- /Fachunterricht.html:head -->\n</head><body>\n'
            '<header class="titleblock">\n  <div class="tb">\n'
            '    <div class="name"><small>Benennung<span class="ver"></span></small><h1>[Titel]</h1><p>[Untertitel: Thema, Lernfeld, Blockwoche]</p></div>\n'
            '    <div><small>Beruf</small>[Beruf]</div>\n    <div><small>Ausbildungsjahr</small>[1. Jahr]</div>\n'
            '    <div><small>Lernfeld · Blockwoche</small>[LF · B]</div>\n    <div><small>Hilfsmittel</small>[Hilfsmittel]</div>\n'
            '    <div class="who"><small>Name</small><b id="nameOut">–</b></div>\n  </div>\n'
            '<!-- Fachunterricht.html:tools -->\n<div class="tools"><button id="pdfBtn"></button></div>\n<!-- /Fachunterricht.html:tools -->\n</header>\n'
            '<main class="wrap">\n  <!-- content -->\n</main>\n'
            '<!-- Fachunterricht.html:modals -->\n<div class="modal" id="pwModal"></div>\n<!-- /Fachunterricht.html:modals -->\n'
            '<!-- Fachunterricht.html:scripts -->\n<script>\n' + js1 + '\n</script>\n<script>\n' + js2 +
            '\n</script>\n<!-- /Fachunterricht.html:scripts -->\n</body></html>\n'
        )
        allg_tpl = fach_tpl.replace(
            '<div class="name"><small>Benennung<span class="ver"></span></small>',
            '<div class="name"><img class="logo" src="data:image/png;base64,AA==" alt="Logo der Schule"><small>[Fach] · [10]. Klasse<span class="ver"></span></small>'
        ).replace('</head>', '<!-- Allgemeinbildung.html:stil -->\n<style>\n.step { display:block; }\n</style>\n<!-- /Allgemeinbildung.html:stil -->\n</head>').replace(
            '</body>', '<!-- Allgemeinbildung.html:script -->\n<script>\nvar s = 1;\n</script>\n<!-- /Allgemeinbildung.html:script -->\n</body>'
        )
        schreibe(os.path.join(tpl_dir, b.FACH_NAME), fach_tpl)
        schreibe(os.path.join(tpl_dir, b.ALLG_NAME), allg_tpl)
        schreibe(os.path.join(b.KERN_TPL, 'Allgemeinbildung.stil.css'), '\n.step { display:block; }\n')
        schreibe(os.path.join(b.KERN_TPL, 'Allgemeinbildung.script.js'), '\nvar s = 1;\n')
        pw_hash = 'a' * 64
        schreibe(os.path.join(tmp, '.agents', 'gemeinsam', 'data', 'solution-password.txt'), 'hash=' + pw_hash + '\n')

        q_dir = os.path.join(seitenordner, 'quellen')
        schreibe(os.path.join(q_dir, 'unter.html'), '<div class="task"><span class="tt">Aufgabe 1.1</span></div>')
        schreibe(os.path.join(q_dir, 'teil1.html'), '<section class="ch"><h2>Kapitel 1</h2>\n<!-- einbinden: unter.html -->\n</section>')
        schreibe(os.path.join(q_dir, 'teil2.html'), '<section class="ch"><h2>Kapitel 2</h2><img src="data:image/png;base64,%s" alt="Test"></section>' % b1)
        schreibe(os.path.join(q_dir, 'zusatz.css'), '.mein-modul { padding: 4px; }')
        schreibe(os.path.join(q_dir, 'zusatz.js'), 'var modulAktiv = true;')
        # Vorhandene Zieldatei mit Version & Steckbrief: muss beim Neu-Zusammensetzen erhalten bleiben
        vorher_ver = ('<!doctype html><html><head><meta name="loesung-hash" content="' + pw_hash + '">\n'
                      '<meta name="klasse" content="A">\n<meta name="fach" content="B">\n'
                      '<title>Alt</title>\n<!-- VERSIONEN\nV1.2 | 01.12.2026 | Commit abc1234 | Korrektur\n-->\n</head>'
                      '<body><span class="ver" data-datum="01.12.2026">V1.2</span></body></html>')
        schreibe(seite, vorher_ver)
        plan = {
            'vorlage': 'Fachunterricht.html',
            'ziel': '../index.html',
            'titel': 'Thema Eins – Grundlagen',
            'kopf': {
                'h1': 'Grundlagen',
                'untertitel': 'Lernfeld 1, Blockwoche 2',
                'beruf': 'Metallbauer/in',
                'jahr': '1. Jahr',
                'lernfeld': 'LF1 · BW2',
                'hilfsmittel': 'Tabellenbuch, Taschenrechner',
                'zusatz': [{'bezeichnung': 'Allgemeintoleranz', 'wert': 'ISO 2768-mK'}]
            },
            'main': ['teil1.html', 'teil2.html'],
            'css': 'zusatz.css',
            'js': ['zusatz.js']
        }
        plan_pfad = os.path.join(q_dir, 'bauplan.json')
        schreibe(plan_pfad, json.dumps(plan, ensure_ascii=False, indent=2))
        st_probe, _ = b.zusammensetzen(plan_pfad, schreiben=False)
        pruefe(st_probe == 'zusammengesetzt' and lies(seite).decode('utf-8') == vorher_ver, 'Probelauf ändert Zieldatei nicht')
        st_schreib, _ = b.zusammensetzen(q_dir, schreiben=True)
        fertig = lies(seite).decode('utf-8')
        pruefe(st_schreib == 'zusammengesetzt', 'zusammensetzen mit Ordnerpfad und schreiben=True')
        pruefe('TEMPLATE Test' not in fertig and '[Titel]' not in fertig and '[Beruf]' not in fertig, 'TEMPLATE-Kommentar und Platzhalter entfernt')
        pruefe(('content="' + pw_hash + '"') in fertig, 'Lösungs-Hash aus solution-password.txt eingesetzt')
        pruefe('Aufgabe 1.1' in fertig and 'Kapitel 2' in fertig, 'Teildateien und <!-- einbinden: ... --> aufgelöst')
        pruefe('Allgemeintoleranz' in fertig and 'ISO 2768-mK' in fertig, 'Zusatzzelle (.wide) im Schriftfeld eingesetzt')
        pruefe('<!-- VERSIONEN\nV1.2' in fertig and '>V1.2</span>' in fertig and 'name="klasse" content="A"' in fertig,
               'Version, Änderungsliste und Steckbrief aus bestehender Seite übernommen')
        pruefe('.mein-modul' in fertig and 'var modulAktiv = true;' in fertig, 'Zusatz-CSS und Zusatz-JS eingebunden')
        pruefe('Fachunterricht.head.css' in fertig and 'src="bilder/bild-01.png"' in fertig, 'Kern verlinkt und eingebettetes Bild nach bilder/ ausgelagert')
        pruefe(b.quelle_fehler(fertig, seitenordner) == [], 'Erzeugte Quellseite besteht quelle_fehler()')

        # Allgemeinbildung mit Kurzkopf
        plan_kurz = {
            'vorlage': 'Allgemeinbildung.html',
            'ziel': '../index.html',
            'titel': 'Ethik – Verantwortung',
            'kopf': {'kurz': True, 'augenbraue': 'Ethik · 10. Klasse', 'h1': 'Verantwortung', 'untertitel': 'Blockwoche 1'},
            'main': 'teil1.html'
        }
        roh_kurz = b.zusammensetzen_text(plan_kurz, q_dir)
        pruefe('<div class="tb kurz">' in roh_kurz and 'Ethik · 10. Klasse<span class="ver"></span>' in roh_kurz
               and 'Ausbildungsjahr' not in roh_kurz, 'Allgemeinbildung mit Kurzkopf und Augenbraue')

        # Fehlerfälle beim Zusammensetzen: fehlende Pflichtfelder, Ausbruch aus Projekt, Zyklus
        pruefe(wirft(b.zusammensetzen_text, {'titel': 'X', 'kopf': {}, 'main': 'teil1.html'}, q_dir), 'Fehler bei fehlenden Schriftfeld-Pflichtangaben')
        pruefe(wirft(b.zusammensetzen_text, {'vorlage': 'Allgemeinbildung.html', 'titel': 'X', 'kopf': {'kurz': True}, 'main': 'teil1.html'}, q_dir),
               'Fehler bei fehlender Augenbraue in Allgemeinbildung')
        pruefe(wirft(b.zusammensetzen_text, {'titel': 'X', 'kopf': {'kurz': True}, 'main': '../../../../etc/passwd'}, q_dir),
               'Fehler bei Pfad außerhalb des Projekts')
        schreibe(os.path.join(q_dir, 'zyklus_a.html'), '<!-- einbinden: zyklus_b.html -->')
        schreibe(os.path.join(q_dir, 'zyklus_b.html'), '<!-- einbinden: zyklus_a.html -->')
        pruefe(wirft(b.zusammensetzen_text, {'titel': 'X', 'kopf': {'kurz': True}, 'main': 'zyklus_a.html'}, q_dir),
               'Fehler bei zyklischem Einbinden')
        shutil.rmtree(q_dir, ignore_errors=True)
        shutil.rmtree(os.path.join(seitenordner, 'bilder'), ignore_errors=True)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    print('Das Projekt selbst')
    b = modul('bauen')
    r = subprocess.run([sys.executable, '-B', os.path.join(HERE, 'sync-vorlage.py'), '--vorlagen', '--pruefen'],
                       capture_output=True)
    pruefe(r.returncode == 0, 'Kern-Dateien passen zu den Vorlagen (sync-vorlage.py --vorlagen --pruefen)')
    zahl = 0
    for p in b.alle_seiten():
        status, text = b.auslagern(p, schreiben=False)
        if status == 'ohne Kern':
            continue
        zahl += 1
        if status not in ('ausgelagert', 'schon ausgelagert'):
            pruefe(False, '%s: %s %s' % (os.path.relpath(p, b.ROOT), status, text[:80]))
    pruefe(zahl > 0, '%d Seiten im Projekt lassen sich verlustfrei auslagern' % zahl)
    print()
    print('%d Fehler.' % len(FEHLER) if FEHLER else 'Alles bestanden.')
    return 1 if FEHLER else 0


if __name__ == '__main__':
    sys.exit(main())
