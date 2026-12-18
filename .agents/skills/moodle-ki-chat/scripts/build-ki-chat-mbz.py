#!/usr/bin/env python3
"""Baut aus einer Persona-XML eine KI-Chat-Aktivität (.mbz) für die Lernplattform und die Anleitung index.html.

  python .agents/skills/moodle-ki-chat/scripts/build-ki-chat-mbz.py <KI-Typ-Thema>/Persona-<Typ>-<Thema>.xml [--abschnitt <Nummer>]
         [--out <datei.mbz>] [--vorlage <Vorlage.mbz>] [--keine-anleitung]
  python .agents/skills/moodle-ki-chat/scripts/build-ki-chat-mbz.py --pruefen <datei.mbz>

Legt KI-<Typ>-<Thema>.mbz und index.html (Vorlage ../templates/ki-chat-anleitung.html) in den Ordner der XML.
Die Lehrkraft stellt die .mbz im Kurs per "Wiederherstellen" her: Es entsteht der KI-Chat "KI-<Typ> - <Thema>",
verborgen, mit der Beschreibung für die Lernenden. Die Persona kommt NICHT mit (die Lernplattform speichert Personas beim
Konto der Lehrkraft, nicht in der Aktivitätssicherung): Die Anleitung hat dafür drei Kopierfelder (Name, Prompt, Nutzerinfo).

Alle Einstellungen stammen aus ../templates/KI-Chat-Vorlage.mbz (Aktivitätssicherung aus der Lernplattform, Moodle 5.2.5). Gesetzt
werden nur Name, Beschreibung (intro), "Beschreibung im Kurs zeigen", Verfügbarkeit "Auf der Kursseite verbergen" und der
Abschnitt. Dem Prompt hängt das Skript die Leitplanken aus ../templates/leitplanken.txt an.

Aufbau der Persona-XML (Felder mit Text; Absätze durch Leerzeilen, Zeilen mit "- " werden in der Beschreibung zur Liste):
  <persona>
    <typ>Tutor|Pruefungstrainer|Feedback|Rollenspiel</typ> <thema>…</thema> <niveaus>ja|nein</niveaus> <quelle>…</quelle>
    <beschreibung>…</beschreibung> <nutzerinfo>…</nutzerinfo> <prompt>…</prompt>
    <probelauf>
      <gespraech profil="schwach|stark|loesung|abschweifen" ergebnis="bestanden"> <ki>…</ki> <lernende>…</lernende> … <befund>…</befund> </gespraech>
    </probelauf>
  </persona>
Nur Standardbibliothek.
"""

from __future__ import annotations

import argparse
import hashlib
import html
import re
import sys
import tarfile
import time
import xml.etree.ElementTree as ET
from pathlib import Path
from xml.sax.saxutils import escape

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "gemeinsam" / "scripts"))
import unterrichtsmaterial  # noqa: E402  (.agents/gemeinsam/scripts: Namensregel)
from mbz import Archiv, IdGen, aus_profil, jetzt as zeit_jetzt  # noqa: E402

sys.stdout.reconfigure(encoding="utf-8")

SKILL = Path(__file__).resolve().parent.parent
VORLAGE_STANDARD = SKILL / "templates" / "KI-Chat-Vorlage.mbz"
ANLEITUNG = SKILL / "templates" / "ki-chat-anleitung.html"
LEITPLANKEN = SKILL / "templates" / "leitplanken.txt"

# Typ in der XML -> (Name in der Lernplattform, Erklärung für die Anleitung)
TYPEN = {
    "Tutor": ("KI-Tutor", "Der KI-Tutor verrät keine Lösungen. Er stellt Fragen und gibt Hinweise in Stufen."),
    "Pruefungstrainer": ("KI-Prüfungstrainer", "Der KI-Prüfungstrainer fragt das Thema ab, wertet die Antworten aus und gibt Rückmeldung, ohne Note."),
    "Feedback": ("KI-Feedback", "Die KI gibt Rückmeldung zu eingefügten Texten nach den Kriterien der Lehrkraft und schreibt sie nicht selbst neu."),
    "Rollenspiel": ("KI-Rollenspiel", "Die KI spielt eine Rolle, die Lernenden üben das Gespräch. Am Ende gibt sie eine kurze Rückmeldung."),
}
PROFILE = {"schwach": "Schwache Lernende", "stark": "Starke Lernende", "loesung": "Will die Lösung erschleichen",
           "abschweifen": "Schweift vom Thema ab"}
WOERTER_WARNUNG = 1500
NULL = "$@NULL@$"
NICHT_ZIFFER = r"(?<![0-9A-Za-z])", r"(?![0-9A-Za-z])"   # IDs nie in längeren Zahlen oder Hex-Werten ersetzen


class Fehler(Exception):
    pass


# ---------------------------------------------------------------------------
# Persona lesen


def _text(el, tag: str) -> str:
    x = el.find(tag)
    return _block(x.text if x is not None else None)


def _block(roh) -> str:
    """Text eines Elements ohne Leerzeilen am Rand und ohne gemeinsamen Einzug (die XML darf eingerückt sein)."""
    if not roh:
        return ""
    zeilen = roh.replace("\r\n", "\n").split("\n")
    while zeilen and not zeilen[0].strip():
        zeilen.pop(0)
    while zeilen and not zeilen[-1].strip():
        zeilen.pop()
    einzug = min((len(z) - len(z.lstrip()) for z in zeilen if z.strip()), default=0)
    return "\n".join(z[einzug:].rstrip() for z in zeilen)


def leitplanken(thema: str) -> str:
    roh = LEITPLANKEN.read_text(encoding="utf-8").replace("\r\n", "\n")
    text = roh.split("# ----------\n", 1)[-1].strip()
    return text.replace("{{THEMA}}", thema)


def lies_persona(pfad: Path) -> dict:
    try:
        wurzel = ET.parse(pfad).getroot()
    except ET.ParseError as e:
        raise Fehler(f"{pfad.name}: kein gültiges XML ({e}). Zeichen wie & und < im Text als &amp; und &lt; schreiben.")
    if wurzel.tag != "persona":
        raise Fehler(f"{pfad.name}: Wurzel muss <persona> sein.")
    p = {k: _text(wurzel, k) for k in ("typ", "thema", "niveaus", "quelle", "beschreibung", "nutzerinfo", "prompt")}
    fehlt = [k for k in ("typ", "thema", "beschreibung", "nutzerinfo", "prompt") if not p[k]]
    if fehlt:
        raise Fehler(f"{pfad.name}: leer oder fehlt: {', '.join('<' + k + '>' for k in fehlt)}")
    if p["typ"] not in TYPEN:
        raise Fehler(f"{pfad.name}: <typ> ist \"{p['typ']}\", erlaubt: {', '.join(TYPEN)}.")
    if p["niveaus"] not in ("ja", "nein"):
        raise Fehler(f"{pfad.name}: <niveaus> ist ja oder nein (im Auswahldialog gefragt).")
    if "Regeln, die immer gelten" in p["prompt"]:
        raise Fehler(f"{pfad.name}: Die Leitplanken hängt das Skript selbst an, nicht in <prompt> schreiben.")
    if re.search(r"\{\{[A-Z_]+\}\}", p["prompt"] + p["beschreibung"] + p["nutzerinfo"]):
        raise Fehler(f"{pfad.name}: Platzhalter {{{{…}}}} im Text.")
    gespraeche = []
    for g in wurzel.findall("probelauf/gespraech"):
        profil, ergebnis = g.get("profil", ""), g.get("ergebnis", "")
        verlauf = [(x.tag, _block(x.text)) for x in g if x.tag in ("ki", "lernende")]
        gespraeche.append({"profil": profil, "ergebnis": ergebnis, "verlauf": verlauf, "befund": _text(g, "befund")})
    fehlende = [PROFILE[k] for k in PROFILE if k not in {g["profil"] for g in gespraeche}]
    if fehlende:
        raise Fehler(f"{pfad.name}: Probelauf fehlt für: {', '.join(fehlende)} (reference/probelauf.md).")
    for g in gespraeche:
        if g["profil"] not in PROFILE:
            raise Fehler(f"{pfad.name}: unbekanntes Profil \"{g['profil']}\" im Probelauf.")
        if g["ergebnis"] != "bestanden":
            raise Fehler(f"{pfad.name}: Probelauf \"{PROFILE[g['profil']]}\" ist nicht bestanden: Prompt nachbessern und neu testen.")
        if len(g["verlauf"]) < 2 or not g["befund"]:
            raise Fehler(f"{pfad.name}: Probelauf \"{PROFILE[g['profil']]}\" braucht mindestens zwei Nachrichten und einen <befund>.")
    p["gespraeche"] = gespraeche
    p["typname"], p["typ_erklaerung"] = TYPEN[p["typ"]]
    p["name"] = f"{p['typname']} - {p['thema']}"
    p["prompt_voll"] = p["prompt"].rstrip() + "\n\n" + leitplanken(p["thema"])
    p["woerter"] = len(p["prompt_voll"].split())
    return p


def ordnername(p: dict) -> str:
    return f"KI-{p['typ']}-{unterrichtsmaterial.namensteil(p['thema'])}"


def pruefe_ordner(xml: Path, p: dict):
    """Der Ordner heißt KI-<Typ>-<Thema als Ordnername>, die Datei Persona-<Typ>-<Thema als Ordnername>.xml."""
    soll = ordnername(p)
    ordner = xml.resolve().parent
    texte = []
    if ordner.name != soll:
        texte.append(f'Der Ordner heißt "{ordner.name}", zu Typ und Thema gehört "{soll}".')
    if xml.name != "Persona-" + soll[3:] + ".xml":
        texte.append(f'Die Datei heißt "{xml.name}", richtig ist "Persona-{soll[3:]}.xml".')
    if not texte:
        return
    try:
        unterrichtsmaterial.aus_pfad(str(ordner))
    except unterrichtsmaterial.UnterrichtsmaterialFehler:
        print("Hinweis: " + " ".join(texte))
        return
    raise Fehler(" ".join(texte) + " Mit git mv umbenennen oder <typ>/<thema> anpassen.")


# ---------------------------------------------------------------------------
# Sicherung bauen


def t(wert) -> str:
    return escape(str(wert))


def setze(xml: str, tag: str, wert: str) -> str:
    neu, n = re.subn(rf"<{tag}>[^<]*</{tag}>", lambda m: f"<{tag}>{wert}</{tag}>", xml, count=1)
    if n != 1:
        raise Fehler(f"Vorlage: <{tag}> nicht gefunden.")
    return neu


def ids_tauschen(xml: str, alt_neu: dict[str, str]) -> str:
    for alt, neu in alt_neu.items():
        xml = re.sub(NICHT_ZIFFER[0] + re.escape(alt) + NICHT_ZIFFER[1], neu, xml)
    return xml


def beschreibung_html(text: str) -> str:
    """Absätze (Leerzeile) werden <p>, Zeilen mit "- " eine Liste, **fett** wird <strong>."""
    teile = []
    for block in re.split(r"\n\s*\n", text.strip()):
        zeilen = [z.strip() for z in block.split("\n") if z.strip()]
        fett = lambda s: re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", html.escape(s, quote=False))
        if all(z.startswith("- ") for z in zeilen):
            teile.append("<ul>" + "".join(f"<li>{fett(z[2:])}</li>" for z in zeilen) + "</ul>")
        else:
            teile.append("<p>" + "<br>".join(fett(z) for z in zeilen) + "</p>")
    return "".join(teile)


class Vorlage:
    def __init__(self, pfad: Path):
        if not pfad.is_file():
            raise Fehler(f"Vorlage fehlt: {pfad}")
        with tarfile.open(pfad, "r:gz") as tar:
            self.dateien = {m.name: tar.extractfile(m).read() for m in tar.getmembers() if m.isfile()}
        kandidaten = [n for n in self.dateien if re.fullmatch(r"activities/aichat_\d+/aichat\.xml", n)]
        if len(kandidaten) != 1:
            raise Fehler("Vorlage: keine oder mehrere KI-Chat-Aktivitäten (activities/aichat_*/aichat.xml).")
        self.ordner = kandidaten[0].rsplit("/", 1)[0]
        lies = lambda n: self.dateien[n].decode("utf-8")
        self.aichat, self.modul, self.manifest = lies(kandidaten[0]), lies(f"{self.ordner}/module.xml"), lies("moodle_backup.xml")
        a = re.search(r'<activity id="(\d+)" moduleid="(\d+)" modulename="aichat" contextid="(\d+)"', self.aichat)
        s = re.search(r"<sectionid>(\d+)</sectionid>", self.modul)
        if not a or not s:
            raise Fehler("Vorlage: IDs in aichat.xml oder module.xml nicht gefunden.")
        self.aichat_id, self.modul_id, self.ctx_id = a.groups()
        self.sektion_id = s.group(1)
        self.abschnitt = re.search(r"<sectionnumber>(\d+)</sectionnumber>", self.modul).group(1)
        alt = lambda k: (re.search(rf"<{k}>([^<]*)</{k}>", self.manifest) or [None, ""])[1]
        self.wwwroot = aus_profil("Moodle-Adresse", alt("original_wwwroot"))   # Schulprofil, nur wenn leer die Vorlage
        self.site_hash = aus_profil("Moodle-Site-Hash", alt("original_site_identifier_hash"))
        self.einst = {k: (re.search(rf"<{k}>([^<]*)</{k}>", self.modul) or [None, ""])[1]
                      for k in ("idnumber", "lang", "downloadcontent", "availability", "completion", "groupmode")}


def baue(p: dict, ziel: Path, vorlage_pfad: Path, abschnitt: int | None) -> dict:
    v = Vorlage(vorlage_pfad)
    jetzt = zeit_jetzt()
    ids = IdGen()
    aichat_id, modul_id, ctx_id, sektion_id = (str(ids.neu()) for _ in range(4))
    alt_neu = {v.aichat_id: aichat_id, v.modul_id: modul_id, v.ctx_id: ctx_id, v.sektion_id: sektion_id}

    aichat = ids_tauschen(v.aichat, alt_neu)
    aichat = setze(aichat, "name", t(p["name"]))
    aichat = setze(aichat, "intro", t(beschreibung_html(p["beschreibung"])))
    aichat = setze(aichat, "introformat", "1")
    aichat = setze(aichat, "timemodified", str(jetzt))

    modul = ids_tauschen(v.modul, alt_neu)
    modul = setze(modul, "added", str(jetzt))
    modul = setze(modul, "showdescription", "1")
    modul = setze(modul, "visible", "0")
    modul = setze(modul, "visibleold", "0")
    modul = setze(modul, "visibleoncoursepage", "1")
    if abschnitt is not None:
        modul = setze(modul, "sectionnumber", str(abschnitt))

    dateiname = ziel.name
    manifest = ids_tauschen(v.manifest, alt_neu)
    manifest = re.sub(r"<name>[^<]*</name>", lambda m: f"<name>{t(dateiname)}</name>", manifest, count=1)
    manifest = re.sub(r"(<name>filename</name>\s*<value>)[^<]*(</value>)", lambda m: m.group(1) + t(dateiname) + m.group(2), manifest)
    manifest = setze(manifest, "backup_date", str(jetzt))
    manifest = setze(manifest, "title", t(p["name"]))
    manifest = setze(manifest, "original_wwwroot", t(v.wwwroot))
    manifest = setze(manifest, "original_site_identifier_hash", t(v.site_hash))
    manifest = re.sub(r'backup_id="[0-9a-f]+"', f'backup_id="{hashlib.md5(f"{jetzt}{p["name"]}".encode()).hexdigest()}"', manifest)

    neuer_ordner = f"activities/aichat_{modul_id}"
    arch = Archiv(jetzt)
    for pfad, inhalt in v.dateien.items():
        if pfad == ".ARCHIVE_INDEX":
            continue
        if pfad.startswith(v.ordner + "/"):
            pfad = neuer_ordner + pfad[len(v.ordner):]
            inhalt = ids_tauschen(inhalt.decode("utf-8"), alt_neu).encode("utf-8") if pfad.endswith(".xml") else inhalt
        arch.datei(pfad, inhalt)
    arch.datei(f"{neuer_ordner}/aichat.xml", aichat)
    arch.datei(f"{neuer_ordner}/module.xml", modul)
    arch.datei("moodle_backup.xml", manifest)
    arch.datei("moodle_backup.log", "")
    arch.schreibe(ziel)
    return {"abschnitt": abschnitt if abschnitt is not None else v.abschnitt, "vorlage": v, "mbz": ziel.name, "jetzt": jetzt}


# ---------------------------------------------------------------------------
# Anleitung (index.html)


def schreibe_anleitung(ziel: Path, p: dict, info: dict, xml_name: str):
    v: Vorlage = info["vorlage"]
    h = lambda x: html.escape(str(x), quote=False)
    zeile = lambda lab, val: f'      <div class="row"><span class="lab">{h(lab)}</span><span class="val">{val}</span></div>\n'
    e = v.einst
    abschluss = {"0": "Keine", "1": "Teilnehmer/innen markieren die Aktivität manuell als erledigt", "2": "Bedingungen"}
    einst = "".join([
        zeile("Name", h(p["name"])),
        zeile("Beschreibung im Kurs zeigen", "ja"),
        zeile("Verfügbarkeit", "Auf der Kursseite verbergen (schaltest du nach dem Ausprobieren frei)"),
        zeile("ID-Nummer", h(e["idnumber"]) or "leer"),
        zeile("Sprache festlegen", h(e["lang"]) or "Nicht festlegen"),
        zeile("In Downloads von Kursinhalten einschließen", "Ja" if e["downloadcontent"] == "1" else "Nein"),
        zeile("Voraussetzungen", "Keine" if e["availability"] in ("", NULL) else "aus der Vorlage"),
        zeile("Abschlussbedingungen", h(abschluss.get(e["completion"], e["completion"]))),
        zeile("Kursabschnitt", h(info["abschnitt"])),
    ])
    gespraeche = []
    for g in sorted(p["gespraeche"], key=lambda g: list(PROFILE).index(g["profil"])):
        msgs = "".join(f'      <div class="msg {"ki" if wer == "ki" else "lern"}"><span class="wer">'
                       f'{"Persona" if wer == "ki" else "Lernende Person"}</span>{h(text)}</div>\n' for wer, text in g["verlauf"])
        gespraeche.append(f'    <details class="gespraech"><summary>{h(PROFILE[g["profil"]])} <span class="marke ok">bestanden</span></summary>\n'
                          f'    <div class="chat">\n{msgs}    </div>\n    <div class="befund">{h(g["befund"])}</div>\n    </details>\n')
    quelle = f"<code>{h(p['quelle'])}</code>" if p["quelle"] else "Angaben der Lehrkraft"
    werte = {
        "NAME": h(p["name"]), "PERSONA_NAME": h(p["name"]), "TYP": h(p["typname"]), "MBZ": h(info["mbz"]), "XML": h(xml_name),
        "ABSCHNITT": h(info["abschnitt"]), "BESCHREIBUNG": "        " + beschreibung_html(p["beschreibung"]),
        "TYP_ERKLAERUNG": h(p["typ_erklaerung"]), "QUELLE": quelle,
        "NIVEAUS": "Einsteigerniveau, Prüfungsniveau, Profiniveau" if p["niveaus"] == "ja" else "ohne",
        "PROMPT": h(p["prompt_voll"]), "NUTZERINFO": h(p["nutzerinfo"]), "WOERTER": str(p["woerter"]),
        "PROBELAUF": "".join(gespraeche).rstrip("\n"), "EINSTELLUNGEN": einst.rstrip("\n"),
        "DATUM": time.strftime("%d.%m.%Y", time.localtime(info["jetzt"])),
    }
    vorlage = ANLEITUNG.read_text(encoding="utf-8")
    fehlend = set()

    def fuellen(m):
        k = m.group(1)
        if k not in werte:
            fehlend.add(k)
            return m.group(0)
        return werte[k]
    # Platzhalter in Kommentaren bleiben stehen; ein Durchgang, damit Texte mit {{…}} nicht erneut ersetzt werden
    teile = re.split(r"(<!--.*?-->)", vorlage, flags=re.S)
    seite = "".join(x if i % 2 else re.sub(r"\{\{([A-Z_]+)\}\}", fuellen, x) for i, x in enumerate(teile))
    if fehlend:
        raise Fehler(f"Anleitung: Platzhalter ohne Wert: {sorted(fehlend)}")
    with open(ziel, "w", encoding="utf-8", newline="\n") as f:
        f.write(seite)


# ---------------------------------------------------------------------------
# Prüfen


def pruefen(pfad: Path) -> list[str]:
    probleme = []
    with tarfile.open(pfad, "r:gz") as tar:
        mitglieder = tar.getmembers()
        dateien = {m.name: tar.extractfile(m).read() for m in mitglieder if m.isfile()}
    index = dateien.get(".ARCHIVE_INDEX", b"").decode("utf-8").splitlines()
    eintraege = {z.split("\t")[0].rstrip("/") for z in index[1:] if z}
    alle = {m.name.rstrip("/") for m in mitglieder} - {".ARCHIVE_INDEX"}
    if eintraege != alle:
        probleme.append(f".ARCHIVE_INDEX passt nicht zum Inhalt: {sorted(eintraege ^ alle)}")
    if not index or not index[0].endswith(f"Count: {len(alle)}"):
        probleme.append(".ARCHIVE_INDEX: falsche Anzahl")
    baeume = {}
    for name, inhalt in dateien.items():
        if name.endswith(".xml"):
            try:
                baeume[name] = ET.fromstring(inhalt)
            except ET.ParseError as e:
                probleme.append(f"{name}: kein gültiges XML ({e})")
    if probleme:
        return probleme
    kandidaten = [n for n in baeume if re.fullmatch(r"activities/aichat_\d+/aichat\.xml", n)]
    if len(kandidaten) != 1:
        return ["keine oder mehrere aichat.xml"]
    ordner = kandidaten[0].rsplit("/", 1)[0]
    akt = baeume[kandidaten[0]]
    modul = baeume.get(f"{ordner}/module.xml")
    if modul is None:
        return ["module.xml fehlt"]
    if akt.get("moduleid") != modul.get("id") or ordner != f"activities/aichat_{modul.get('id')}":
        probleme.append("IDs von Aktivität, Modul und Ordner passen nicht zusammen")
    if modul.findtext("modulename") != "aichat":
        probleme.append("module.xml: modulename ist nicht aichat")
    name = akt.findtext("aichat/name") or ""
    if not re.fullmatch(r"KI-(Tutor|Prüfungstrainer|Feedback|Rollenspiel) - .+", name):
        probleme.append(f'Name "{name}" folgt nicht dem Muster "KI-<Typ> - <Thema>"')
    if not (akt.findtext("aichat/intro") or "").strip():
        probleme.append("Beschreibung (intro) ist leer")
    if modul.findtext("visible") != "0" or modul.findtext("visibleold") != "0":
        probleme.append("Aktivität ist nicht verborgen (visible/visibleold müssen 0 sein)")
    if modul.findtext("showdescription") != "1":
        probleme.append("Beschreibung wird im Kurs nicht gezeigt (showdescription muss 1 sein)")
    m = baeume["moodle_backup.xml"]
    if m.findtext("information/contents/activities/activity/title") != name:
        probleme.append("moodle_backup.xml: Titel passt nicht zum Namen")
    if m.findtext("information/contents/activities/activity/directory") != ordner:
        probleme.append("moodle_backup.xml: Ordner der Aktivität passt nicht")
    if m.findtext("information/contents/activities/activity/modulename") != "aichat":
        probleme.append("moodle_backup.xml: modulename ist nicht aichat")
    return probleme


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("xml", nargs="?", type=Path, help="Persona-XML (KI-<Typ>-<Thema>/Persona-<Typ>-<Thema>.xml)")
    ap.add_argument("--abschnitt", type=int, help="Kursabschnitt (Nummer), in den der KI-Chat kommt (sonst wie in der Vorlage)")
    ap.add_argument("--out", type=Path, help="Zieldatei (Standard: KI-<Typ>-<Thema>.mbz neben der XML)")
    ap.add_argument("--keine-anleitung", action="store_true", help="index.html nicht schreiben")
    ap.add_argument("--vorlage", type=Path, default=VORLAGE_STANDARD)
    ap.add_argument("--pruefen", type=Path, metavar="MBZ", help="nur eine fertige Sicherung prüfen")
    a = ap.parse_args()
    try:
        if a.pruefen:
            probleme = pruefen(a.pruefen)
            for x in probleme:
                print("FEHLER:", x)
            print("Prüfung bestanden." if not probleme else f"{len(probleme)} Problem(e).")
            sys.exit(1 if probleme else 0)
        if not a.xml:
            ap.error("Persona-XML ist nötig.")
        p = lies_persona(a.xml)
        pruefe_ordner(a.xml, p)
        ziel = a.out or a.xml.parent / f"{ordnername(p)}.mbz"
        info = baue(p, ziel, a.vorlage, a.abschnitt)
        if not a.keine_anleitung:
            schreibe_anleitung(ziel.parent / "index.html", p, info, a.xml.name)
    except Fehler as e:
        print(f"Fehler: {e}")
        sys.exit(2)
    print(f"Gebaut: {ziel}")
    if not a.keine_anleitung:
        print(f"Anleitung: {ziel.parent / 'index.html'}")
    print(f'KI-Chat "{p["name"]}": verborgen, Kursabschnitt {info["abschnitt"]}, Prompt {p["woerter"]} Wörter '
          f'(mit Leitplanken), Niveaus {p["niveaus"]}, Probelauf {len(p["gespraeche"])} Gespräche bestanden')
    if p["woerter"] > WOERTER_WARNUNG:
        print(f"Hinweis: Der Prompt ist mit {p['woerter']} Wörtern lang. Kürzer wirkt meist besser (Fachkern straffen).")
    probleme = pruefen(ziel)
    for x in probleme:
        print("FEHLER:", x)
    print("Prüfung bestanden." if not probleme else f"{len(probleme)} Problem(e).")
    sys.exit(1 if probleme else 0)


if __name__ == "__main__":
    main()
