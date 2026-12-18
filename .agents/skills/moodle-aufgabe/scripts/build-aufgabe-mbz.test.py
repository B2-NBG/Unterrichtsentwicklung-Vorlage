"""
build-aufgabe-mbz.test.py - prüft build-aufgabe-mbz.py (XML-Validierung, .mbz-Bau mit Rubric, --pruefen, index.html).
Aufruf: python .agents/skills/moodle-aufgabe/scripts/build-aufgabe-mbz.test.py
Arbeitet nur in einem temporären Ordner.
"""
import importlib.util
import os
import shutil
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
FEHLER = []

BEISPIEL_RUBRIC = '''<?xml version="1.0" encoding="UTF-8"?>
<aufgabe>
  <thema>Werkstattbericht Drehen</thema>
  <abschnitt>2</abschnitt>
  <beschreibung><![CDATA[<p>Erstelle deinen Werkstattbericht als PDF.</p>]]></beschreibung>
  <abgabe dateien="1" dateitypen=".pdf" max_mb="20" texteingabe="0" team="0"/>
  <bewertung methode="rubric" bestehen="70"/>
  <raster name="Bewertungsraster Werkstattbericht">
    <kriterium name="Fachliche Richtigkeit">
      <stufe punkte="0">Fehlt oder falsch.</stufe>
      <stufe punkte="3">Teilweise korrekt.</stufe>
      <stufe punkte="6">Vollständig und korrekt.</stufe>
    </kriterium>
    <kriterium name="Darstellung">
      <stufe punkte="0">Unleserlich.</stufe>
      <stufe punkte="2">Nachvollziehbar.</stufe>
      <stufe punkte="4">Übersichtlich und normgerecht.</stufe>
    </kriterium>
  </raster>
</aufgabe>
'''

BEISPIEL_SIMPLE = '''<?xml version="1.0" encoding="UTF-8"?>
<aufgabe>
  <thema>Kurzprotokoll</thema>
  <beschreibung><![CDATA[<p>Fasse die Ergebnisse in fünf Sätzen zusammen.</p>]]></beschreibung>
  <abgabe dateien="0" texteingabe="1"/>
  <bewertung methode="simple" punkte="10" bestehen="50"/>
</aufgabe>
'''


def lade_modul():
    sys.dont_write_bytecode = True
    spec = importlib.util.spec_from_file_location('build_aufgabe', os.path.join(HERE, 'build-aufgabe-mbz.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def pruefe(ok, text):
    print(('  ok      ' if ok else '  FEHLER  ') + text)
    if not ok:
        FEHLER.append(text)


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    ba = lade_modul()
    tmp = tempfile.mkdtemp(prefix='moodle-aufgabe-test-')
    try:
        # 1. Rubric-Aufgabe
        xml1 = os.path.join(tmp, 'Aufgabe-Werkstattbericht-Drehen.xml')
        with open(xml1, 'w', encoding='utf-8') as f:
            f.write(BEISPIEL_RUBRIC)
        d1, f1 = ba.pruefe_xml(xml1)
        pruefe(not f1 and d1['punkte'] == 10 and d1['bestehen_punkte'] == 7.0, 'Rubric-XML geparst (10 Punkte, Bestehen 7.0)')

        mbz1 = os.path.join(tmp, 'Aufgabe-Werkstattbericht-Drehen.mbz')
        ba.baue_mbz(d1, mbz1)
        pruefe(not ba.pruefe_mbz(mbz1), 'Rubric-.mbz besteht Selbstprüfung')

        html1 = ba.baue_anleitung(xml1, mbz1, d1)
        with open(html1, encoding='utf-8') as f:
            ht = f.read()
        pruefe('Aufgabe - Werkstattbericht Drehen' in ht and 'Fachliche Richtigkeit' in ht, 'Anleitung enthält Titel und Raster')
        pruefe('{{' not in ht, 'Keine offenen Platzhalter in index.html')

        # 2. Einfache Bewertung
        xml2 = os.path.join(tmp, 'Aufgabe-Kurzprotokoll.xml')
        with open(xml2, 'w', encoding='utf-8') as f:
            f.write(BEISPIEL_SIMPLE)
        d2, f2 = ba.pruefe_xml(xml2)
        pruefe(not f2 and d2['methode'] == 'simple' and d2['punkte'] == 10, 'Einfache Bewertung geparst')
        mbz2 = os.path.join(tmp, 'Aufgabe-Kurzprotokoll.mbz')
        ba.baue_mbz(d2, mbz2)
        pruefe(not ba.pruefe_mbz(mbz2), 'Simple-.mbz besteht Selbstprüfung')
        import re
        import tarfile

        def kennungen(pfad):
            with tarfile.open(pfad, 'r:gz') as tf:
                return {int(z) for n in tf.getnames() if n.endswith('.xml')
                        for z in re.findall(r'id="(\d+)"', tf.extractfile(n).read().decode('utf-8'))}
        k1, k2 = kennungen(mbz1), kennungen(mbz2)
        pruefe(min(k1) >= 10000 and not (k1 & k2),
               'Kennungen zufällig und je Aufgabe verschieden (zwei Aufgaben in einem Kurs, baue-kurs)')

        # 3. Fehlerhafte Stufenreihenfolge wird erkannt
        kaputt = os.path.join(tmp, 'kaputt.xml')
        with open(kaputt, 'w', encoding='utf-8') as f:
            f.write(BEISPIEL_RUBRIC.replace('punkte="6"', 'punkte="2"'))
        _, fk = ba.pruefe_xml(kaputt)
        pruefe(bool(fk), 'Nicht aufsteigende Stufenpunkte werden erkannt')
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    print('%d Fehler.' % len(FEHLER) if FEHLER else 'Alle Prüfungen bestanden.')
    return 1 if FEHLER else 0


if __name__ == '__main__':
    sys.exit(main())
