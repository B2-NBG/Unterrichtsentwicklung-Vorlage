#!/usr/bin/env python3
"""Rundlauf-Test für build-forum-mbz.py: baut aus einem Beispiel-Forum eine Sicherung und vergleicht sie mit der Vorlage.
Erlaubt sind nur die gewollten Änderungen (IDs, Forumtyp, Name, Beschreibung, Zeiten, verborgen, Beschreibung zeigen,
Dateiname). Prüft dazu die Vorlage selbst, die Anleitung und die Fehlermeldungen bei kaputter Forum-XML.

  python .agents/skills/moodle-forum/scripts/build-forum-mbz.test.py
Arbeitet nur in einem temporären Ordner, im Projekt wird nichts geändert.
"""
import importlib.util
import re
import shutil
import sys
import tarfile
import tempfile
from pathlib import Path

sys.dont_write_bytecode = True
HIER = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("build_forum_mbz", HIER / "build-forum-mbz.py")
b = importlib.util.module_from_spec(spec)
spec.loader.exec_module(b)

FEHLER = []
BEISPIEL = '''<?xml version="1.0" encoding="UTF-8"?>
<forum>
  <typ>qanda</typ>
  <thema>Definitionen von Stress &amp; Druck</thema>
  <quelle>Unterricht/MUSTER10/LF1/BW1/Beispiel-Stress</quelle>
  <beschreibung>
    Hier sammelt ihr, was **Stress** bedeutet.

    - Lies zuerst den Text im E-Learning.
    - Antworte in zwei bis drei Sätzen.
  </beschreibung>
  <frage_betreff>Was ist Stress?</frage_betreff>
  <frage>
    Erkläre mit eigenen Worten, was Stress ist.
    Nenne ein Beispiel &lt;aus der Schule&gt;.
  </frage>
</forum>
'''


def pruefe(ok, text):
    print(("  ok      " if ok else "  FEHLER  ") + text)
    if not ok:
        FEHLER.append(text)


def lies(pfad):
    with tarfile.open(pfad, "r:gz") as tar:
        return {m.name: tar.extractfile(m).read().decode("utf-8") for m in tar.getmembers() if m.isfile()}


def normal(dateien, ids, ordner):
    """IDs durch Namen ersetzen, den Aktivitätsordner vereinheitlichen, gewollt geänderte Felder leeren."""
    gewollt = ("type", "name", "intro", "timemodified", "added", "showdescription", "visible", "visibleold", "backup_date",
               "title", "value", "original_wwwroot", "original_site_identifier_hash")   # die beiden aus dem Schulprofil (unten geprüft)
    aus = {}
    for pfad, text in dateien.items():
        if pfad in (".ARCHIVE_INDEX", "moodle_backup.log"):
            continue
        for alt, neu in ids.items():
            text = re.sub(r"(?<![0-9A-Za-z])" + alt + r"(?![0-9A-Za-z])", neu, text)
        for tag in gewollt:
            text = re.sub(rf"<{tag}>[^<]*</{tag}>", f"<{tag}>…</{tag}>", text)
        text = re.sub(r'backup_id="[0-9a-f]+"', 'backup_id="…"', text)
        aus[pfad.replace(ordner, "activities/forum_MODUL")] = text
    return aus


def main():
    tmp = Path(tempfile.mkdtemp(prefix="forum-test-"))
    try:
        print("Vorlage")
        v = b.Vorlage(b.VORLAGE_STANDARD)
        alt = lies(b.VORLAGE_STANDARD)
        kopf = alt["moodle_backup.xml"]
        pruefe("<original_site_identifier_hash>" + "0" * 32 in kopf and "musterschule.example" in kopf
               and "<original_course_fullname>Beispielkurs<" in kopf, "Vorlage neutral (Adresse, Site-Hash, Kursname)")
        pruefe(all(v.einst[k] == s for k, s in b.FEST.items() if k in v.einst), "feste Einstellungen in der Vorlage")
        rest = [x for x in b.pruefen(b.VORLAGE_STANDARD) if not re.search(r"^Name |intro|showdescription", x)]
        pruefe(not rest, "Vorlage besteht die Prüfung bis auf Name und Beschreibung (setzt das Skript)" + (f": {rest}" if rest else ""))

        print("Bauen")
        ordner = tmp / "Forum-Definitionen-von-Stress-Druck"
        ordner.mkdir()
        xml = ordner / "Forum-Definitionen-von-Stress-Druck.xml"
        xml.write_text(BEISPIEL, encoding="utf-8")
        f = b.lies_forum(xml)
        pruefe(f["name"] == "Forum - Definitionen von Stress & Druck", "Name aus dem Thema")
        pruefe(b.ordnername(f) == ordner.name, "Ordnername nach der Namensregel")
        pruefe(f["frage"].startswith("Erkläre") and "\n" in f["frage"], "Einzug der XML entfernt, Zeilen bleiben")
        pruefe(f["beschreibung_voll"].endswith(b.HINWEIS), "Datenschutz-Hinweis angehängt")
        b.pruefe_ordner(xml, f)
        ziel = ordner / (ordner.name + ".mbz")
        info = b.baue(f, ziel, b.VORLAGE_STANDARD, 3)
        b.schreibe_anleitung(ordner / "index.html", f, info, xml.name)
        pruefe(b.pruefen(ziel) == [], "gebaute Sicherung besteht die Prüfung")

        print("Vergleich mit der Vorlage")
        neu = lies(ziel)
        akt = [n for n in neu if n.endswith("/forum.xml")][0]
        m = re.search(r'<activity id="(\d+)" moduleid="(\d+)" modulename="forum" contextid="(\d+)"', neu[akt])
        s = re.search(r"<sectionid>(\d+)</sectionid>", neu[akt.replace("forum.xml", "module.xml")])
        bereich = re.findall(r'<area id="(\d+)">', neu[akt.replace("forum.xml", "grading.xml")])
        namen = ("AKTIVITAET", "MODUL", "KONTEXT", "SEKTION", "BEREICH")
        a_norm = normal(alt, dict(zip((v.forum_id, v.modul_id, v.ctx_id, v.sektion_id, *v.bereich_ids), namen)), v.ordner)
        n_norm = normal(neu, dict(zip((*m.groups(), s.group(1), *bereich), namen)), akt.rsplit("/", 1)[0])
        for n_ in n_norm:   # Abschnitt ist gewollt anders (--abschnitt 3)
            n_norm[n_] = re.sub(r"<sectionnumber>3</sectionnumber>", f"<sectionnumber>{v.abschnitt}</sectionnumber>", n_norm[n_])
        pruefe(set(a_norm) == set(n_norm), "dieselben Dateien wie die Vorlage")
        abweichend = [d for d in a_norm if a_norm[d] != n_norm.get(d)]
        pruefe(not abweichend, "alles gleich bis auf die gewollten Felder" + (f" (abweichend: {abweichend})" if abweichend else ""))
        neue_ids = {*m.groups(), s.group(1), *bereich}
        pruefe(not neue_ids & {v.forum_id, v.modul_id, v.ctx_id, v.sektion_id, *v.bereich_ids}, "alle Kennungen neu")
        kopf = neu["moodle_backup.xml"]
        pruefe(f"<original_wwwroot>{v.wwwroot}</original_wwwroot>" in kopf and v.wwwroot == b.aus_profil("Moodle-Adresse", "?")
               and f"<original_site_identifier_hash>{v.site_hash}</original_site_identifier_hash>" in kopf,
               "Adresse und Site-Hash der eigenen Moodle-Instanz aus dem Schulprofil")
        modul = neu[akt.replace("forum.xml", "module.xml")]
        pruefe("<visible>0</visible>" in modul and "<showdescription>1</showdescription>" in modul
               and "<sectionnumber>3</sectionnumber>" in modul, "verborgen, Beschreibung gezeigt, Abschnitt 3")
        pruefe("<type>qanda</type>" in neu[akt], "Forumtyp gesetzt")
        pruefe("&lt;strong&gt;Stress&lt;/strong&gt;" in neu[akt] and "&lt;ul&gt;&lt;li&gt;" in neu[akt]
               and "liest mit" in neu[akt], "Beschreibung als HTML (fett, Liste, Hinweis)")

        print("Anleitung")
        seite = (ordner / "index.html").read_text(encoding="utf-8")
        ohne_kommentar = re.sub(r"(?s)<!--.*?-->", "", seite)
        pruefe(not re.search(r"\{\{[A-Z_]+\}\}", ohne_kommentar), "keine Platzhalter übrig")
        pruefe("&lt;aus der Schule&gt;" in seite and "<aus der Schule>" not in seite, "Frage im Kopierfeld maskiert")
        pruefe(seite.count("data-kopiere=") == 2, "zwei Kopierfelder (Betreff, Mitteilung)")
        pruefe("Kopie an alle Gruppen senden" in seite and "Auf Kursseite anzeigen" in seite, "Schritte zu Gruppen und Freischalten")
        pruefe(re.search(r"(?<!Schülerinnen und )\bSchüler\b(?!/in)", ohne_kommentar) is None, 'nie "Schüler" allein')
        ohne = ordner / "ohne"
        ohne.mkdir()
        x2 = ohne / "Forum-Themenspeicher.xml"
        x2.write_text(BEISPIEL.replace("<typ>qanda</typ>", "<typ>eachuser</typ>").replace("Definitionen von Stress &amp; Druck", "Themenspeicher")
                      .replace("<frage_betreff>Was ist Stress?</frage_betreff>", "").split("<frage>")[0] + "</forum>\n", encoding="utf-8")
        f2 = b.lies_forum(x2)
        info2 = b.baue(f2, ohne / "Forum-Themenspeicher.mbz", b.VORLAGE_STANDARD, None)
        b.schreibe_anleitung(ohne / "index.html", f2, info2, x2.name)
        s2 = (ohne / "index.html").read_text(encoding="utf-8")
        pruefe(b.pruefen(ohne / "Forum-Themenspeicher.mbz") == [] and "data-kopiere=" not in s2
               and "selbst an" in s2, "eachuser ohne erstes Thema: ohne Kopierfelder")

        print("Fehler in der Forum-XML")
        def kaputt(ersetzen, erwartet, text):
            x = ordner / "kaputt.xml"
            x.write_text(BEISPIEL.replace(*ersetzen), encoding="utf-8")
            try:
                b.lies_forum(x)
                pruefe(False, text)
            except b.Fehler as e:
                pruefe(erwartet in str(e), text + f" ({e})")
        kaputt(("<typ>qanda</typ>", "<typ>single</typ>"), "erlaubt", "Diskussion zu einem Thema nicht erlaubt")
        kaputt(("<frage_betreff>Was ist Stress?</frage_betreff>", ""), "<frage_betreff>", "Frage-Antwort-Forum ohne Frage")
        kaputt(("<quelle>", "<abo>ja</abo><quelle>"), "unbekannte Felder", "unbekanntes Feld (Einstellungen nur aus der Vorlage)")
        kaputt(("Lies zuerst", "Schreib an max.muster" + "@" + "gmail.com, lies zuerst"), "Personendaten", "Mail-Adresse wird abgelehnt")
        kaputt(("&lt;aus der Schule&gt;", "<aus der Schule"), "kein gültiges XML", "kaputtes XML")

        print("Prüfung erkennt Fehler")
        dateien = {n: d.encode("utf-8") for n, d in neu.items() if n != ".ARCHIVE_INDEX"}
        dateien[akt] = neu[akt].replace("<forcesubscribe>3</forcesubscribe>", "<forcesubscribe>0</forcesubscribe>").encode("utf-8")
        arch = b.Archiv(1)
        for n_, d in dateien.items():
            arch.datei(n_, d)
        falsch = tmp / "falsch.mbz"
        arch.schreibe(falsch)
        pruefe(any("forcesubscribe" in x for x in b.pruefen(falsch)), "Abonnement eingeschaltet wird gemeldet")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    print(f"{len(FEHLER)} Fehler." if FEHLER else "Alle Prüfungen bestanden.")
    return 1 if FEHLER else 0


if __name__ == "__main__":
    sys.exit(main())
