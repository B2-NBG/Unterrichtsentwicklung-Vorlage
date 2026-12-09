"""
build-feedback.test.py - prüft build-feedback.py (Validierung + Erzeugung von index.html).
Aufruf: python .agents/skills/moodle-feedback/scripts/build-feedback.test.py
Arbeitet nur in einem temporären Ordner.
"""
import importlib.util
import os
import shutil
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
FEHLER = []

GUELTIGES_XML = '''<?xml version="1.0" encoding="UTF-8" ?>
<FEEDBACK VERSION="200701" COMMENT="XML-Importfile for mod/feedback">
  <ITEMS>
    <ITEM TYPE="label" REQUIRED="0">
      <ITEMID><![CDATA[1]]></ITEMID>
      <ITEMTEXT><![CDATA[]]></ITEMTEXT>
      <ITEMLABEL><![CDATA[]]></ITEMLABEL>
      <PRESENTATION><![CDATA[<h3>Teil 1: Blockwoche</h3><p>Bitte ehrlich antworten.</p>]]></PRESENTATION>
      <OPTIONS><![CDATA[]]></OPTIONS>
      <DEPENDITEM><![CDATA[0]]></DEPENDITEM>
      <DEPENDVALUE><![CDATA[]]></DEPENDVALUE>
    </ITEM>
    <ITEM TYPE="multichoicerated" REQUIRED="1">
      <ITEMID><![CDATA[2]]></ITEMID>
      <ITEMTEXT><![CDATA[Die Aufgaben waren klar formuliert.]]></ITEMTEXT>
      <ITEMLABEL><![CDATA[klarheit]]></ITEMLABEL>
      <PRESENTATION><![CDATA[r>>>>>1####Trifft gar nicht zu|2####Trifft eher nicht zu|3####Trifft eher zu|4####Trifft voll zu<<<<<1]]></PRESENTATION>
      <OPTIONS><![CDATA[h]]></OPTIONS>
      <DEPENDITEM><![CDATA[0]]></DEPENDITEM>
      <DEPENDVALUE><![CDATA[]]></DEPENDVALUE>
    </ITEM>
    <ITEM TYPE="multichoice" REQUIRED="1">
      <ITEMID><![CDATA[3]]></ITEMID>
      <ITEMTEXT><![CDATA[Welche Hilfen hast du genutzt?]]></ITEMTEXT>
      <ITEMLABEL><![CDATA[hilfen]]></ITEMLABEL>
      <PRESENTATION><![CDATA[c>>>>>Tabellenbuch|Lernpaket|Partnerarbeit]]></PRESENTATION>
      <OPTIONS><![CDATA[h]]></OPTIONS>
      <DEPENDITEM><![CDATA[0]]></DEPENDITEM>
      <DEPENDVALUE><![CDATA[]]></DEPENDVALUE>
    </ITEM>
    <ITEM TYPE="pagebreak" REQUIRED="0">
      <ITEMID><![CDATA[4]]></ITEMID>
      <ITEMTEXT><![CDATA[]]></ITEMTEXT>
      <ITEMLABEL><![CDATA[]]></ITEMLABEL>
      <PRESENTATION><![CDATA[]]></PRESENTATION>
      <OPTIONS><![CDATA[]]></OPTIONS>
      <DEPENDITEM><![CDATA[0]]></DEPENDITEM>
      <DEPENDVALUE><![CDATA[]]></DEPENDVALUE>
    </ITEM>
    <ITEM TYPE="textarea" REQUIRED="0">
      <ITEMID><![CDATA[5]]></ITEMID>
      <ITEMTEXT><![CDATA[Was sollen wir beim nächsten Mal verbessern?]]></ITEMTEXT>
      <ITEMLABEL><![CDATA[verbessern]]></ITEMLABEL>
      <PRESENTATION><![CDATA[60|5]]></PRESENTATION>
      <OPTIONS><![CDATA[]]></OPTIONS>
      <DEPENDITEM><![CDATA[0]]></DEPENDITEM>
      <DEPENDVALUE><![CDATA[]]></DEPENDVALUE>
    </ITEM>
  </ITEMS>
</FEEDBACK>
'''


def lade_modul():
    sys.dont_write_bytecode = True
    spec = importlib.util.spec_from_file_location('build_feedback', os.path.join(HERE, 'build-feedback.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def pruefe(ok, text):
    print(('  ok      ' if ok else '  FEHLER  ') + text)
    if not ok:
        FEHLER.append(text)


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    bf = lade_modul()
    tmp = tempfile.mkdtemp(prefix='moodle-feedback-test-')
    try:
        pfad = os.path.join(tmp, 'Feedback-Blockwoche-1.xml')
        with open(pfad, 'w', encoding='utf-8') as f:
            f.write(GUELTIGES_XML)

        items, fehler = bf.pruefe_xml(pfad)
        pruefe(not fehler and len(items) == 5, 'Gültige XML ohne Fehler geparst')

        ziel, anz = bf.baue_anleitung(pfad, items, thema='Blockwoche 1')
        pruefe(anz == 3 and os.path.isfile(ziel), 'index.html mit 3 Fragen erzeugt')
        with open(ziel, encoding='utf-8') as f:
            html_text = f.read()
        pruefe('Feedback - Blockwoche 1' in html_text, 'Titel steht in index.html')
        pruefe('Trifft voll zu' in html_text and 'Seitenumbruch' in html_text, 'Optionen und Seitenumbruch gerendert')
        pruefe('{{' not in html_text, 'Keine offenen Platzhalter in index.html')

        # Fehlerhafte Skala
        kaputt = os.path.join(tmp, 'kaputt.xml')
        with open(kaputt, 'w', encoding='utf-8') as f:
            f.write(GUELTIGES_XML.replace('1####Trifft gar nicht zu', 'Trifft gar nicht zu'))
        _, f_skala = bf.pruefe_xml(kaputt)
        pruefe(bool(f_skala), 'Fehlender Skalenwert wird erkannt')

        # Datenschutz-Prüfung
        daten = os.path.join(tmp, 'daten.xml')
        with open(daten, 'w', encoding='utf-8') as f:
            f.write(GUELTIGES_XML.replace('Was sollen wir beim nächsten Mal verbessern?', 'Bitte gib deinen Vorname ein'))
        _, f_dat = bf.pruefe_xml(daten)
        pruefe(bool(f_dat), 'Abfrage personenbezogener Daten wird abgewiesen')
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    print('%d Fehler.' % len(FEHLER) if FEHLER else 'Alle Prüfungen bestanden.')
    return 1 if FEHLER else 0


if __name__ == '__main__':
    sys.exit(main())
