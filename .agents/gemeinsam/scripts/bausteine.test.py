"""
bausteine.test.py - Selbsttest für bausteine.py (Parser, Vererbung, Filter, --stand, --statistik, Unterricht/-Lauf).
Aufruf im Projektordner (am Mac python3 statt python):
  python .agents/gemeinsam/scripts/bausteine.test.py
Arbeitet ausschließlich im Speicher und in einem temporären Ordner; im Projekt wird nichts geändert.
"""
import contextlib
import importlib.util
import io
import json
import os
import shutil
import sys
import tempfile

sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
FEHLER = []


def modul(name):
    spec = importlib.util.spec_from_file_location(name.replace('-', '_'), os.path.join(HERE, name + '.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def pruefe(ok, text):
    print(('  ok      ' if ok else '  FEHLER  ') + text)
    if not ok:
        FEHLER.append(text)


def cli_lauf(bs, args):
    out = io.StringIO()
    err = io.StringIO()
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
        try:
            code = bs.main(list(args))
        except SystemExit as e:
            code = e.code if isinstance(e.code, int) else 1
    return code, out.getvalue(), err.getvalue()


def schreibe(pfad, inhalt):
    os.makedirs(os.path.dirname(pfad), exist_ok=True)
    with open(pfad, 'w', encoding='utf-8', newline='\n') as f:
        f.write(inhalt)
    return pfad


SEITE_ALLGEMEIN = """<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="klasse" content="ALLE10">
<meta name="fach" content="PuG">
<meta name="abschnitt" content="BW1">
<meta name="thema" content="Vertragsrecht-Grundlagen">
<title>Vertragsrecht im Alltag der Lernenden</title>
<!-- <div class="task"><span class="tt">Kommentar-Aufgabe darf nicht zählen</span></div> -->
<style>.task { border: 1px solid #000; }</style>
<script>var html = '<div class="task"><span class="tt">Script-Aufgabe darf nicht zählen</span></div>';</script>
</head>
<body>
<main class="wrap">
  <section class="step" data-lesson="Stunde 1 von 2">
    <h2>1 · Einstieg in den Fall</h2>
    <div class="phasebar" data-form="einzel" data-label="Stillarbeit" data-ort="klassenzimmer" data-min="10" data-material="Fallblatt, Textmarker">Fall lesen</div>
    <div class="card" data-rolle="fall" data-stand="2026-09" data-thema="PuG 10.1, Kaufvertrag">
      <span class="tag">Fallbeispiel</span>
      <h3>Das defekte Smartphone</h3>
      <p>Eine Auszubildende kauft ein Gerät.</p>
    </div>
    <div class="card">
      <span class="tag">Einzelarbeit · Auswahl</span>
      <div class="task" data-afb="1" data-pfad="akten:a" data-thema="Willenserklärung; BGB">
        <span class="tt">Aufgabe 1.1 - Antrag und Annahme</span>
        <label><input type="radio" name="q1" data-ok><span>Zwei übereinstimmende Willenserklärungen</span></label>
        <label><input type="radio" name="q1"><span>Nur mündliche Absprache</span></label>
        <details class="sol"><summary>Lösungsvorschlag</summary>
          <div class="task"><span class="tt">Versteckte Lösung darf nicht zählen</span></div>
        </details>
        <div class="print-alt"><div class="task"><span class="tt">Druckfassung darf nicht zählen</span></div></div>
      </div>
    </div>
    <div class="phasebar" data-form="partner" data-methode="Murmelgruppe" data-min="12,5">Zu zweit prüfen</div>
    <section class="level core">
      <h2>Prüfungsniveau</h2>
      <div class="task" data-gewicht="2,5" data-afb="2" data-ort="pc" data-stand="2025-02" data-material="Gesetzestext BGB">
        <span class="tt">Aufgabe 1.2 - Frist berechnen</span>
        <input type="text" data-ok="14" data-tol="0">
      </div>
    </section>
    <div class="teacher sol-only"><div class="box" data-rolle="info">Lehrkraft-Hinweis darf nicht zählen</div></div>
  </section>

  <section class="step" data-lesson="Stunde 2 von 2">
    <h2>2 · Vertiefung ohne neue Phase am Anfang</h2>
    <div class="merke" data-stand="2026-05-15"><b>Merke:</b> Verträge gelten grundsätzlich formfrei.</div>
    <section class="level challenge">
      <h2>Profiniveau</h2>
      <div class="task" data-form="gruppe" data-methode="Debatte" data-niveau="foundation" data-wertung="meinung" data-afb="III" data-min="7,5" data-stand="ungueltig-2026">
        <span class="tt">Aufgabe 2.1 - Stellungnahme formulieren</span>
        <textarea rows="4"></textarea>
      </div>
      <div class="task" data-typ="simulation" data-wertung="uebung" data-min="5">
        <span class="tt">Aufgabe 2.2 - Vertrags-Simulator</span>
        <textarea rows="2"></textarea>
      </div>
    </section>
  </section>

  <section class="step result">
    <div class="h2">3 · Ergebnis</div>
    <div class="card" id="stepResult"><span class="tag">Ergebnis</span></div>
  </section>
</main>
<section class="answers">
  <div class="task"><span class="tt">Gesamtlösung darf nicht zählen</span></div>
</section>
</body>
</html>
"""


SEITE_FACH = """<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="klasse" content="MGF10">
<meta name="fach" content="LF1">
<meta name="abschnitt" content="BW2">
<meta name="thema" content="Toleranzen-Berechnen">
<title>Toleranzen in der Fertigung</title>
</head>
<body>
<main class="wrap">
  <section class="ch">
    <span class="chnum">Kapitel 1</span>
    <h2>Grundbegriffe der Maßtoleranzen</h2>
    <section class="phase" id="p1" data-ort="werkstatt">
      <div class="phasehead">
        <span class="phnum">Phase 1</span><h2>Einführung an Werkstücken</h2>
        <div class="phmeta">
          <span class="chip s-gruppe">Gruppenarbeit</span>
          <span class="chip m">Methode: Stationenlernen</span>
          <span class="chip z">20 min</span>
        </div>
      </div>
      <div class="warn" data-rolle="warnung" data-material="Messschieber, Schutzbrille">
        <b>Achtung:</b> Messflächen vor dem Messen reinigen.
      </div>
      <section class="level foundation">
        <h2>Einsteigerniveau</h2>
        <div class="task" data-afb="1" data-thema="ISO 286, Passungen">
          <span class="tt">Aufgabe 1.1 - Begriffe zuordnen</span>
          <table><tbody>
            <tr><td>Höchstmaß</td><td><select><option value="">-</option><option data-ok>Größtes zulässiges Maß</option></select></td></tr>
            <tr><td>Mindestmaß</td><td><select><option value="">-</option><option data-ok>Kleinstes zulässiges Maß</option></select></td></tr>
          </tbody></table>
        </div>
      </section>
      <section class="level challenge">
        <h2>Profiniveau</h2>
        <div class="task" data-wertung="bearbeitet" data-afb="3">
          <span class="tt">Aufgabe 1.2 - Handskizze Toleranzfeld</span>
          <div class="lines"></div>
        </div>
      </section>
    </section>

    <section class="phase" id="p2" data-form="einzel" data-methode="Übungsphase" data-min="30">
      <div class="phasehead"><span class="phnum">Phase 2</span><h2>Üben mit Einzelzeiten</h2></div>
      <div class="task" data-min="6" data-afb="2">
        <span class="tt">Aufgabe 1.3 - Lückentext Toleranz</span>
        <p class="lt">Die Toleranz T ist die Differenz aus <select><option value="">-</option><option data-ok>Höchstmaß</option></select> und Mindestmaß.</p>
      </div>
      <div class="task" data-min="8" data-afb="2">
        <span class="tt">Aufgabe 1.4 - Sätze markieren</span>
        <div class="marktools"></div>
        <p><span class="sent">Satz eins.</span></p>
      </div>
    </section>
    <div class="card" id="chResult"><span class="tag">Kapitelergebnis</span></div>
  </section>
</main>
</body>
</html>
"""


def main():
    sys.path.insert(0, HERE)
    import profil
    profil.utf8_ausgabe()
    bs = modul('bausteine')
    pr = modul('pruefen')

    print('1. Sprach- und Projektregeln in den neuen Skriptdateien')
    for datei in ('bausteine.py', 'bausteine.test.py'):
        inhalt = bs.lesen(os.path.join(HERE, datei))
        pruefe(pr.RX_SCHUELER.search(inhalt) is None, '%s: keine unzulässige Kurzform (RX_SCHUELER)' % datei)
        pruefe(pr.RX_PRODUKT.search(inhalt) is None, '%s: KI-neutral (RX_PRODUKT)' % datei)

    print('2. HTML-Parser, Vererbung, Überschreibung und Typableitung')
    tmp = tempfile.mkdtemp(prefix='bausteine-test-')
    try:
        p_allg = schreibe(os.path.join(tmp, 'Unterricht', 'ALLE10', 'PuG', 'BW1', 'Vertragsrecht-Grundlagen', 'index.html'), SEITE_ALLGEMEIN)
        p_fach = schreibe(os.path.join(tmp, 'Unterricht', 'MGF10', 'LF1', 'BW2', 'Toleranzen-Berechnen', 'index.html'), SEITE_FACH)
        # Zu ignorierende Dateien anlegen
        p_test = schreibe(os.path.join(tmp, 'Unterricht', 'ALLE10', 'PuG', 'BW1', 'Test-Vertrag', 'index.html'), SEITE_ALLGEMEIN)
        schreibe(os.path.join(tmp, 'Unterricht', 'ALLE10', 'PuG', 'BW1', 'Test-Vertrag', 'Test-Vertrag.mbz'), 'mbz')
        schreibe(os.path.join(tmp, 'Unterricht', 'ALLE10', 'PuG', 'BW1', 'Test-Vertrag', 'Vorschau.html'), SEITE_ALLGEMEIN)
        schreibe(os.path.join(tmp, 'Unterricht', 'Offen', 'Entwurf', 'index.html'), SEITE_ALLGEMEIN)

        gefunden = bs.seiten_finden([os.path.join(tmp, 'Unterricht')], wurzel=tmp)
        pruefe(len(gefunden) == 2 and p_test not in gefunden,
               'seiten_finden ignoriert Test-*/index.html neben .mbz, Vorschau.html und Unterricht/Offen/')

        s_allg = bs.lese_seite(p_allg)
        b_allg = s_allg['bausteine']
        pruefe(len(b_allg) == 6,
               'Kommentare, <script>, <style>, details.sol, .sol-only, .print-alt, section.answers, #stepResult und leere Kartenhülle ignoriert (6 Bausteine)')

        # Baustein 0: Fallkarte in Schritt 1, Phasebar 1
        b0 = b_allg[0]
        pruefe(b0['element'] == 'card' and b0['rolle'] == 'fall' and 'Das defekte Smartphone' in b0['titel'],
               'Fallkarte erkannt mit Titel und expliziter data-rolle')
        pruefe(b0['form'] == 'einzel' and b0['methode'] == 'Stillarbeit' and b0['ort'] == 'klassenzimmer',
               'Vererbung von div.phasebar (data-form, Fallback data-label -> methode, data-ort)')
        pruefe(b0['min'] is None and b0['phase_min'] == 10,
               'Phasen-Minuten bleiben von Baustein-Minuten getrennt')
        pruefe(b0['thema'] == ['PuG 10.1', 'Kaufvertrag'] and b0['stand'] == '2026-09',
               'data-thema als Liste und data-stand gelesen')

        # Baustein 1: Aufgabe 1.1 (in Hüll-Karte ohne data-*, erbt weiter von Phasebar 1)
        b1 = b_allg[1]
        pruefe(b1['element'] == 'task' and b1['rolle'] == 'aufgabe' and b1['typ'] == 'auswahl' and not b1['typ_explizit'],
               'Aufgabe 1.1: Typ automatisch als auswahl erkannt (typ_explizit=False)')
        pruefe(b1['form'] == 'einzel' and b1['ort'] == 'klassenzimmer' and b1['gewicht'] == 1.0 and b1['wertung'] == 'wissen',
               'Aufgabe 1.1: Default gewicht=1.0, wertung=wissen und Phasen-Vererbung durch Hüll-Karte')
        pruefe(b1['lernpfad'] == 'akten:a' and b1['afb'] == '1' and b1['thema'] == ['Willenserklärung', 'BGB'],
               'Aufgabe 1.1: data-pfad -> lernpfad, data-afb und Semikolon-getrenntes data-thema')

        # Baustein 2: Aufgabe 1.2 nach zweiter Phasebar und in section.level.core
        b2 = b_allg[2]
        pruefe(b2['form'] == 'partner' and b2['methode'] == 'Murmelgruppe' and b2['ort'] == 'pc',
               'Aufgabe 1.2: neue phasebar löst alte ab, data-ort="pc" am Baustein überschreibt Phase')
        pruefe(b2['niveau'] == 'pruefung' and b2['gewicht'] == 2.5 and b2['typ'] == 'rechnung',
               'Aufgabe 1.2: Niveau core -> pruefung geerbt, Kommazahl data-gewicht="2,5" -> 2.5, Typ rechnung aus data-tol')
        pruefe(b2['material'] == ['Gesetzestext BGB'] and b2['phase_min'] == 12.5,
               'Aufgabe 1.2: data-material als Liste und Kommazahl data-min="12,5" an Phasebar')

        # Baustein 3: Merke-Kasten am Anfang von Schritt 2 (keine Phasebar aus Schritt 1 vererbt!)
        b3 = b_allg[3]
        pruefe(b3['element'] == 'merke' and b3['rolle'] == 'info' and b3['form'] == '' and b3['methode'] == '',
               'Merke-Kasten in neuem Schritt erbt keine Phase aus dem vorherigen Schritt')

        # Baustein 4: Aufgabe 2.1 überschreibt section.level.challenge mit data-niveau="foundation"
        b4 = b_allg[4]
        pruefe(b4['niveau'] == 'einsteiger' and b4['form'] == 'gruppe' and b4['methode'] == 'Debatte',
               'Aufgabe 2.1: data-niveau="foundation" überschreibt section.level.challenge und normiert auf einsteiger')
        pruefe(b4['afb'] == '3' and b4['wertung'] == 'meinung' and b4['min'] == 7.5 and b4['typ'] == 'freitext',
               'Aufgabe 2.1: AFB III -> 3, Kommazahl data-min="7,5", Wertung meinung, Typ freitext')

        # Baustein 5: Übungsaufgabe mit explizitem Typ und ohne Punktegewicht
        b5 = b_allg[5]
        pruefe(b5['typ'] == 'simulation' and b5['typ_explizit'] is True and b5['wertung'] == 'uebung' and b5['gewicht'] is None,
               'Aufgabe 2.2: expliziter data-typ="simulation" (typ_explizit=True), wertung=uebung hat kein Punktegewicht')

        # Dauer-Berechnung Seite 1: Phase 1 (10) + Phase 2 (12.5) + Baustein 4 (7.5) + Baustein 5 (5) = 35
        pruefe(s_allg['phasen_min'] == 22.5 and s_allg['bausteine_min'] == 12.5 and s_allg['dauer_min'] == 35,
               'Dauer Seite 1: Phasen ohne Baustein-Zeiten (22,5) + eigene Baustein-Zeiten (12,5) = 35 min')

        # Seite 2: Fachunterricht mit section.ch und section.phase + Chips
        s_fach = bs.lese_seite(p_fach)
        b_fach = s_fach['bausteine']
        pruefe(len(b_fach) == 5, 'Fachunterricht-Seite: 5 Bausteine erkannt (#chResult ignoriert)')
        pruefe(b_fach[0]['kapitel'] == 'Kapitel 1: Grundbegriffe der Maßtoleranzen',
               'Kapitelname aus .chnum und h2 zusammengesetzt')
        pruefe(b_fach[1]['form'] == 'gruppe' and b_fach[1]['methode'] == 'Stationenlernen' and b_fach[1]['ort'] == 'werkstatt',
               'section.phase vererbt Sozialform und Methode aus .chip sowie data-ort an Kinder')
        pruefe(b_fach[1]['typ'] == 'zuordnung' and b_fach[2]['typ'] == 'skizze'
               and b_fach[3]['typ'] == 'lueckentext' and b_fach[4]['typ'] == 'markieren',
               'Automatische Typableitung für zuordnung, skizze, lueckentext und markieren')
        # Dauer Seite 2: Phase 1 hat 20 min (Kinder ohne data-min -> 20); Phase 2 hat 30 min, Kinder haben 6 + 8 = 14 min -> 14 statt 30!
        pruefe(s_fach['phasen_min'] == 20 and s_fach['bausteine_min'] == 14 and s_fach['dauer_min'] == 34,
               'Dauer Seite 2: Phase 1 zählt Phasen-Zeit (20), Phase 2 zählt Kinder-Zeiten (6+8=14 statt 30) -> Summe 34 min')

        # Direktaufruf lese_bausteine(html_text)
        direkt = bs.lese_bausteine(SEITE_FACH, pfad='probe.html')
        pruefe(len(direkt) == 5 and all(x['pfad'] == 'probe.html' for x in direkt),
               'lese_bausteine(html_text, pfad) liefert direkt die Baustein-Liste')

        print('3. Kommandozeile --suche (alle Filter und --json)')
        u_pfad = os.path.join(tmp, 'Unterricht')
        rc, out, _ = cli_lauf(bs, ['--suche', '--fach', 'pug', '--json', u_pfad])
        j = json.loads(out)
        pruefe(rc == 0 and len(j) == 6, '--fach pug findet alle 6 Bausteine der PuG-Seite')

        rc, out, _ = cli_lauf(bs, ['--klasse', 'MGF10', '--typ', 'zuordnung', '--json', u_pfad])
        j = json.loads(out)
        pruefe(rc == 0 and len(j) == 1 and 'Aufgabe 1.1 - Begriffe zuordnen' in j[0]['titel'],
               '--klasse MGF10 --typ zuordnung (Standardmodus ohne --suche)')

        rc, out, _ = cli_lauf(bs, ['--rolle', 'warnung', '--ort', 'werkstatt', '--json', u_pfad])
        j = json.loads(out)
        pruefe(rc == 0 and len(j) == 1 and j[0]['element'] == 'warn', '--rolle warnung --ort werkstatt')

        rc, out, _ = cli_lauf(bs, ['--form', 'gruppe', '--niveau', 'profi', '--afb', '3', '--wertung', 'bearbeitet', '--json', u_pfad])
        j = json.loads(out)
        pruefe(rc == 0 and len(j) == 1 and 'Handskizze' in j[0]['titel'],
               '--form gruppe --niveau profi --afb 3 --wertung bearbeitet')

        rc, out, _ = cli_lauf(bs, ['--thema', 'bgb', '--json', u_pfad])
        j = json.loads(out)
        pruefe(rc == 0 and len(j) == 1 and j[0]['lernpfad'] == 'akten:a', '--thema (Teilstring, case-insensitive)')

        rc, out, _ = cli_lauf(bs, ['--text', 'passungen', '--json', u_pfad])
        j1 = json.loads(out)
        rc2, out2, _ = cli_lauf(bs, ['--text', 'stellungnahme', '--json', u_pfad])
        j2 = json.loads(out2)
        pruefe(rc == 0 and len(j1) == 1 and rc2 == 0 and len(j2) == 1, '--text sucht sowohl in Titel als auch in data-thema')

        rc, out, _ = cli_lauf(bs, ['--max-min', '7,5', u_pfad])
        zeilen = [z for z in out.strip().splitlines() if z.strip()]
        pruefe(rc == 0 and len(zeilen) == 3 and all(' | [' in z for z in zeilen),
               '--max-min 7,5 findet genau die 3 Bausteine mit 5, 6 und 7,5 min im Zeilenformat')

        print('4. Kommandozeile --stand (Fristen, Datumsformate, Exitcode)')
        rc, out, _ = cli_lauf(bs, ['--stand', '--heute', '2026-11', '--monate', '6', '--json', u_pfad])
        st_j = json.loads(out)
        pruefe(rc == 0 and st_j['geprueft'] == 4, '--stand prüft alle 4 Bausteine mit data-stand und gibt Exitcode 0 zurück')
        pruefe(len(st_j['aktuell']) == 2 and {e['stand'] for e in st_j['aktuell']} == {'2026-09', '2026-05-15'},
               '--stand erkennt 2026-09 (2 Mon.) und Grenzfall 2026-05-15 bei Stichtag 2026-11 (6 Mon.) als aktuell')
        pruefe(len(st_j['abgelaufen']) == 1 and st_j['abgelaufen'][0]['stand'] == '2025-02'
               and st_j['abgelaufen'][0]['alter_monate'] == 21,
               '--stand meldet 2025-02 mit 21 Monaten als abgelaufen')
        pruefe(len(st_j['ungueltig']) == 1 and st_j['ungueltig'][0]['stand'] == 'ungueltig-2026',
               '--stand meldet ungültiges Datumsformat')

        # Taggenauer Stichtag: 2026-05-15 ist gegenüber 2026-11-20 älter als 6 Monate
        rc, out_t, _ = cli_lauf(bs, ['--stand', '--heute', '2026-11-20', '--monate', '6', u_pfad])
        pruefe(rc == 0 and 'ABGELAUFEN:' in out_t and '2026-05-15' in out_t and 'UNGÜLTIG:' in out_t,
               '--stand Textausgabe und taggenauer Vergleich (2026-05-15 gegen 2026-11-20 ist abgelaufen)')

        rc_bad, _, err_bad = cli_lauf(bs, ['--stand', '--heute', '2026-13', u_pfad])
        pruefe(rc_bad == 2 and 'FEHLER' in err_bad, 'kaputtes --heute liefert Exitcode 2')

        print('5. Kommandozeile --statistik (Text und JSON)')
        rc, out, _ = cli_lauf(bs, ['--statistik', '--json', u_pfad])
        stat_j = json.loads(out)
        ges = stat_j['gesamt']
        pruefe(rc == 0 and stat_j['seiten_anzahl'] == 2, '--statistik fasst 2 Seiten zusammen')
        pruefe(ges['kapitel_anzahl'] == 4 and ges['aufgaben_gesamt'] == 8 and ges['dauer_min'] == 69,
               '--statistik zählt Kapitel/Schritte (4), Aufgaben (8) und Gesamtdauer (35+34=69 min)')
        pruefe(ges['aufgaben_nach_niveau'] == {'einsteiger': 2, 'pruefung': 1, 'profi': 2, 'ohne': 3},
               '--statistik schlüsselt Aufgaben nach Niveau auf')
        pruefe(ges['aufgaben_nach_wertung'] == {'wissen': 5, 'bearbeitet': 1, 'meinung': 1, 'uebung': 1},
               '--statistik schlüsselt Aufgaben nach Wertungsart auf')
        pruefe(ges['afb'] == {'1': 2, '2': 3, '3': 2}, '--statistik zählt AFB I/II/III')
        pruefe(set(ges['material']) == {'Fallblatt', 'Textmarker', 'Gesetzestext BGB', 'Messschieber', 'Schutzbrille'},
               '--statistik sammelt benötigte Materialien aus Phasen und Bausteinen ohne Duplikate')
        pruefe(set(ges['stand']) == {'2026-09', '2025-02', '2026-05-15', 'ungueltig-2026'},
               '--statistik listet vorhandene data-stand-Angaben auf')

        rc_txt, out_txt, _ = cli_lauf(bs, ['--statistik', u_pfad])
        pruefe(rc_txt == 0 and 'Gesamt (2 Seiten)' in out_txt and 'AFB: I: 2, II: 3, III: 2' in out_txt,
               '--statistik Textausgabe enthält Einzel- und Gesamtübersicht')
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    print('6. Echtlauf über das Projektverzeichnis Unterricht/')
    echt_unterricht = os.path.join(ROOT, 'Unterricht')
    if os.path.isdir(echt_unterricht):
        echte_seiten = bs.seiten_finden([echt_unterricht])
        pruefe(len(echte_seiten) > 0, 'echte Seiten unter Unterricht/ gefunden (%d Dateien)' % len(echte_seiten))
        pruefe(all(os.path.basename(p) != 'Vorschau.html' and not bs.ist_test_anleitung(p) for p in echte_seiten),
               'keine Vorschau.html und keine Test-Anleitung im Echtlauf enthalten')
        rc1, out1, _ = cli_lauf(bs, ['--statistik', '--json'])
        stat_echt = json.loads(out1)
        rc2, _, _ = cli_lauf(bs, ['--stand', '--json'])
        rc3, _, _ = cli_lauf(bs, ['--suche', '--rolle', 'aufgabe', '--json'])
        pruefe(rc1 == 0 and rc2 == 0 and rc3 == 0 and stat_echt['gesamt']['aufgaben_gesamt'] > 0,
               'alle drei Modi laufen absturzfrei über ganz Unterricht/ (%d Aufgaben erkannt)'
               % stat_echt['gesamt']['aufgaben_gesamt'])
    else:
        pruefe(True, 'kein Ordner Unterricht/ vorhanden (übersprungen)')

    if FEHLER:
        print('\n%d Fehler in bausteine.test.py:' % len(FEHLER))
        for f in FEHLER:
            print('  - ' + f)
        return 1
    print('\nbausteine.test.py: alle Prüfungen bestanden.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
