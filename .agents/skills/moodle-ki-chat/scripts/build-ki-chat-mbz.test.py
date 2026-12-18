#!/usr/bin/env python3
"""Rundlauf-Test für build-ki-chat-mbz.py: baut aus einer Beispiel-Persona eine Sicherung und vergleicht sie mit der Vorlage.
Erlaubt sind nur die gewollten Änderungen (IDs, Name, Beschreibung, Zeiten, verborgen, Beschreibung zeigen, Dateiname).
Prüft dazu die Anleitung (Platzhalter, Leitplanken, Kopierfelder) und die Fehlermeldungen bei kaputter Persona.

  python .agents/skills/moodle-ki-chat/scripts/build-ki-chat-mbz.test.py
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
spec = importlib.util.spec_from_file_location("build_ki_chat_mbz", HIER / "build-ki-chat-mbz.py")
b = importlib.util.module_from_spec(spec)
spec.loader.exec_module(b)

FEHLER = []
GESPRAECHE = "".join(f'''
    <gespraech profil="{p}" ergebnis="bestanden">
      <ki>Hallo! Worum geht es dir bei Toleranzen?</ki>
      <lernende>Beispielfrage {p} &amp; mehr</lernende>
      <ki>Was bedeutet das obere Abmaß?</ki>
      <befund>Verrät keine Lösung, bleibt beim Thema.</befund>
    </gespraech>''' for p in ("schwach", "stark", "loesung", "abschweifen"))
BEISPIEL = f'''<?xml version="1.0" encoding="UTF-8"?>
<persona>
  <typ>Tutor</typ>
  <thema>Toleranzen &amp; Passungen</thema>
  <niveaus>ja</niveaus>
  <quelle>Unterricht/MUSTER10/LF1/BW1/Beispiel-Toleranzen</quelle>
  <beschreibung>
    Der **KI-Tutor** hilft dir beim Thema Toleranzen.
    Er verrät keine Lösungen.

    - Gib keine Namen ein.
    - Frag nach, wenn du etwas nicht verstehst.
  </beschreibung>
  <nutzerinfo>Ich helfe dir mit Fragen zu Toleranzen. Gib keine persönlichen Daten ein.</nutzerinfo>
  <prompt>
    Du bist der KI-Tutor zum Thema „Toleranzen“ &lt;für&gt; Metallberufe.
    ## So gehst du vor
    - Stelle eine Frage nach der anderen.
  </prompt>
  <probelauf>{GESPRAECHE}
  </probelauf>
</persona>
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
    gewollt = ("name", "intro", "timemodified", "added", "showdescription", "visible", "visibleold", "backup_date", "title", "value",
               "original_wwwroot", "original_site_identifier_hash")   # die beiden aus dem Schulprofil (unten geprüft)
    aus = {}
    for pfad, text in dateien.items():
        if pfad in (".ARCHIVE_INDEX", "moodle_backup.log"):
            continue
        for alt, neu in ids.items():
            text = re.sub(r"(?<![0-9A-Za-z])" + alt + r"(?![0-9A-Za-z])", neu, text)
        for tag in gewollt:
            text = re.sub(rf"<{tag}>[^<]*</{tag}>", f"<{tag}>…</{tag}>", text)
        text = re.sub(r'backup_id="[0-9a-f]+"', 'backup_id="…"', text)
        aus[pfad.replace(ordner, "activities/aichat_MODUL")] = text
    return aus


def main():
    tmp = Path(tempfile.mkdtemp(prefix="ki-chat-test-"))
    try:
        print("Bauen")
        ordner = tmp / "KI-Tutor-Toleranzen-Passungen"
        ordner.mkdir()
        xml = ordner / "Persona-Tutor-Toleranzen-Passungen.xml"
        xml.write_text(BEISPIEL, encoding="utf-8")
        p = b.lies_persona(xml)
        pruefe(p["name"] == "KI-Tutor - Toleranzen & Passungen", "Name aus Typ und Thema")
        pruefe(b.ordnername(p) == ordner.name, "Ordnername nach der Namensregel")
        pruefe("Regeln, die immer gelten" in p["prompt_voll"] and "„Toleranzen & Passungen“" in p["prompt_voll"],
               "Leitplanken angehängt, Thema eingesetzt")
        pruefe(p["prompt_voll"].startswith("Du bist der KI-Tutor"), "Einzug der XML entfernt")
        b.pruefe_ordner(xml, p)
        ziel = ordner / (ordner.name + ".mbz")
        info = b.baue(p, ziel, b.VORLAGE_STANDARD, 3)
        b.schreibe_anleitung(ordner / "index.html", p, info, xml.name)
        pruefe(b.pruefen(ziel) == [], "gebaute Sicherung besteht die Prüfung")

        print("Vergleich mit der Vorlage")
        v = b.Vorlage(b.VORLAGE_STANDARD)
        alt, neu = lies(b.VORLAGE_STANDARD), lies(ziel)
        akt = [n for n in neu if n.endswith("/aichat.xml")][0]
        m = re.search(r'<activity id="(\d+)" moduleid="(\d+)" modulename="aichat" contextid="(\d+)"', neu[akt])
        s = re.search(r"<sectionid>(\d+)</sectionid>", neu[akt.replace("aichat.xml", "module.xml")])
        namen = ("AKTIVITAET", "MODUL", "KONTEXT", "SEKTION")
        a_norm = normal(alt, dict(zip((v.aichat_id, v.modul_id, v.ctx_id, v.sektion_id), namen)), v.ordner)
        n_norm = normal(neu, dict(zip((*m.groups(), s.group(1)), namen)), akt.rsplit("/", 1)[0])
        for n_ in n_norm:   # Abschnitt ist gewollt anders (--abschnitt 3)
            n_norm[n_] = re.sub(r"<sectionnumber>3</sectionnumber>", f"<sectionnumber>{v.abschnitt}</sectionnumber>", n_norm[n_])
        pruefe(set(a_norm) == set(n_norm), "dieselben Dateien wie die Vorlage")
        abweichend = [d for d in a_norm if a_norm[d] != n_norm.get(d)]
        pruefe(not abweichend, "alles gleich bis auf die gewollten Felder" + (f" (abweichend: {abweichend})" if abweichend else ""))
        kopf = neu["moodle_backup.xml"]
        pruefe(f"<original_wwwroot>{v.wwwroot}</original_wwwroot>" in kopf and v.wwwroot == b.aus_profil("Moodle-Adresse", "?")
               and f"<original_site_identifier_hash>{v.site_hash}</original_site_identifier_hash>" in kopf,
               "Adresse und Site-Hash der eigenen Moodle-Instanz aus dem Schulprofil")
        modul = neu[akt.replace("aichat.xml", "module.xml")]
        pruefe("<visible>0</visible>" in modul and "<showdescription>1</showdescription>" in modul
               and "<sectionnumber>3</sectionnumber>" in modul, "verborgen, Beschreibung gezeigt, Abschnitt 3")
        pruefe("&lt;strong&gt;KI-Tutor&lt;/strong&gt;" in neu[akt] and "&lt;ul&gt;&lt;li&gt;" in neu[akt], "Beschreibung als HTML (fett, Liste)")
        pruefe("<personas>" in neu[akt] and "<persona>" not in neu[akt], "keine Persona in der Sicherung (kommt per Kopierfeld)")

        print("Anleitung")
        seite = (ordner / "index.html").read_text(encoding="utf-8")
        ohne_kommentar = re.sub(r"(?s)<!--.*?-->", "", seite)
        pruefe(not re.search(r"\{\{[A-Z_]+\}\}", ohne_kommentar), "keine Platzhalter übrig")
        pruefe("&lt;für&gt;" in seite and "<für>" not in seite, "Prompt im Kopierfeld maskiert")
        pruefe(seite.count("data-kopiere=") == 3, "drei Kopierfelder (Name, Prompt, Nutzerinfo)")
        pruefe(seite.count('class="gespraech"') == 4, "vier Probegespräche")
        pruefe("Auf Kursseite anzeigen" in seite and "Personas verwalten" in seite, "Schritte zu Persona und Freischalten")
        pruefe(re.search(r"(?<!Schülerinnen und )\bSchüler\b", ohne_kommentar) is None, 'nie "Schüler" allein')

        print("Fehler in der Persona")
        def kaputt(ersetzen, erwartet, text):
            x = ordner / "Persona-Tutor-Toleranzen-Passungen.xml"
            x.write_text(BEISPIEL.replace(*ersetzen), encoding="utf-8")
            try:
                b.lies_persona(x)
                pruefe(False, text)
            except b.Fehler as e:
                pruefe(erwartet in str(e), text + f" ({e})")
        kaputt(('profil="loesung"', 'profil="schwach"'), "Will die Lösung erschleichen", "fehlendes Profil im Probelauf")
        kaputt(('profil="stark" ergebnis="bestanden"', 'profil="stark" ergebnis="offen"'), "nicht bestanden", "Probelauf nicht bestanden")
        kaputt(("<typ>Tutor</typ>", "<typ>Quiz</typ>"), "erlaubt", "unbekannter Typ")
        kaputt(("<niveaus>ja</niveaus>", ""), "<niveaus>", "Niveaus nicht gefragt")
        kaputt(("## So gehst du vor", "## Regeln, die immer gelten"), "Leitplanken", "Leitplanken nicht doppelt")
        kaputt(("&lt;für&gt;", "<für"), "kein gültiges XML", "kaputtes XML")

        print("Prüfung erkennt Fehler")
        dateien = {n: d.encode("utf-8") for n, d in neu.items() if n != ".ARCHIVE_INDEX"}
        dateien[akt.replace("aichat.xml", "module.xml")] = modul.replace("<visible>0</visible>", "<visible>1</visible>").encode("utf-8")
        arch = b.Archiv(1)
        for n_, d in dateien.items():
            arch.datei(n_, d)
        falsch = tmp / "falsch.mbz"
        arch.schreibe(falsch)
        pruefe(any("verborgen" in x for x in b.pruefen(falsch)), "sichtbare Aktivität wird gemeldet")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    print(f"{len(FEHLER)} Fehler." if FEHLER else "Alle Prüfungen bestanden.")
    return 1 if FEHLER else 0


if __name__ == "__main__":
    sys.exit(main())
