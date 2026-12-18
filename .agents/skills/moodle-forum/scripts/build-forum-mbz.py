#!/usr/bin/env python3
"""Baut aus einer Forum-XML eine Forum-Aktivität (.mbz) für die Lernplattform und die Anleitung index.html.

  python .agents/skills/moodle-forum/scripts/build-forum-mbz.py <Forum-Thema>/Forum-<Thema>.xml [--abschnitt <Nummer>]
         [--out <datei.mbz>] [--vorlage <Vorlage.mbz>] [--keine-anleitung]
  python .agents/skills/moodle-forum/scripts/build-forum-mbz.py --pruefen <datei.mbz>

Legt Forum-<Thema>.mbz und index.html (Vorlage ../templates/forum-anleitung.html) in den Ordner der XML.
Die Lehrkraft stellt die .mbz im Kurs per "Wiederherstellen" her: Es entsteht das Forum "Forum - <Thema>", verborgen,
mit der Beschreibung für die Lernenden. Eine Sicherung ohne Nutzerdaten hat keine Beiträge: Die Frage stellt die
Lehrkraft nach dem Wiederherstellen als erstes Thema (Kopierfelder in der Anleitung) und schaltet das Forum dann frei.

Alle Einstellungen stammen aus ../templates/Forum-Vorlage.mbz (Aktivitätssicherung aus der Lernplattform, Moodle 5.2.6):
keine Bewertung, Abonnement deaktiviert (keine Mails an die Klasse), keine Anhänge. Gesetzt werden nur Forumtyp, Name,
Beschreibung (intro, mit dem Datenschutz-Hinweis HINWEIS am Ende), "Beschreibung im Kurs zeigen", verborgen und der Abschnitt.

Aufbau der Forum-XML (Absätze durch Leerzeilen, Zeilen mit "- " werden in der Beschreibung zur Liste, **fett**):
  <forum>
    <typ>qanda|eachuser|general</typ> <thema>…</thema> <quelle>Unterricht/…/<Kapitel> (optional)</quelle>
    <beschreibung>…</beschreibung>
    <frage_betreff>…</frage_betreff> <frage>…</frage>   (Pflicht bei qanda, sonst optional: das erste Thema der Lehrkraft)
  </forum>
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
import personendaten  # noqa: E402  (Mail-Adressen, Telefonnummern, Geburtsdaten in Texten für Lernende)
from mbz import Archiv, IdGen, aus_profil, jetzt as zeit_jetzt  # noqa: E402

sys.stdout.reconfigure(encoding="utf-8")

SKILL = Path(__file__).resolve().parent.parent
VORLAGE_STANDARD = SKILL / "templates" / "Forum-Vorlage.mbz"
ANLEITUNG = SKILL / "templates" / "forum-anleitung.html"

# Forumtyp in der XML -> (Name in der Lernplattform, Erklärung für die Anleitung). Nicht erlaubt: "single" (Diskussion zu
# einem Thema, laut Hilfetext der Lernplattform nicht mit getrennten Gruppen) und "blog" (blog-ähnliche Anzeige).
TYPEN = {
    "qanda": ("Frage-Antwort-Forum",
              "Du stellst eine Frage. Die Lernenden sehen die Antworten der anderen erst, wenn sie selbst geantwortet haben."),
    "eachuser": ("Jede Person darf genau ein Thema anlegen",
                 "Jede Schülerin und jeder Schüler legt genau ein Thema an. Auf jedes Thema dürfen alle antworten."),
    "general": ("Standardforum zur allgemeinen Nutzung", "Alle dürfen Themen anlegen und auf jedes Thema antworten."),
}
HINWEIS = "**Deine Klasse liest mit.** Schreib keine Namen, Adressen oder anderen persönlichen Daten."
# Feste Einstellungen (aus der Vorlage, hier nur geprüft): Abonnement deaktiviert, keine Anhänge, keine Bewertung
FEST = {"forcesubscribe": "3", "maxattachments": "0", "assessed": "0", "grade_forum": "0"}
NULL = "$@NULL@$"
NICHT_ZIFFER = r"(?<![0-9A-Za-z])", r"(?![0-9A-Za-z])"   # IDs nie in längeren Zahlen oder Hex-Werten ersetzen


class Fehler(Exception):
    pass


# ---------------------------------------------------------------------------
# Forum lesen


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


def lies_forum(pfad: Path) -> dict:
    try:
        wurzel = ET.parse(pfad).getroot()
    except ET.ParseError as e:
        raise Fehler(f"{pfad.name}: kein gültiges XML ({e}). Zeichen wie & und < im Text als &amp; und &lt; schreiben.")
    if wurzel.tag != "forum":
        raise Fehler(f"{pfad.name}: Wurzel muss <forum> sein.")
    felder = ("typ", "thema", "quelle", "beschreibung", "frage_betreff", "frage")
    f = {k: _text(wurzel, k) for k in felder}
    unbekannt = sorted({x.tag for x in wurzel} - set(felder))
    if unbekannt:
        raise Fehler(f"{pfad.name}: unbekannte Felder {', '.join('<' + k + '>' for k in unbekannt)}.")
    fehlt = [k for k in ("typ", "thema", "beschreibung") if not f[k]]
    if f["typ"] == "qanda":
        fehlt += [k for k in ("frage_betreff", "frage") if not f[k]]
    if fehlt:
        raise Fehler(f"{pfad.name}: leer oder fehlt: {', '.join('<' + k + '>' for k in fehlt)}"
                     + (" (ein Frage-Antwort-Forum braucht die Frage)" if f["typ"] == "qanda" else ""))
    if f["typ"] not in TYPEN:
        raise Fehler(f"{pfad.name}: <typ> ist \"{f['typ']}\", erlaubt: {', '.join(TYPEN)}.")
    if bool(f["frage_betreff"]) != bool(f["frage"]):
        raise Fehler(f"{pfad.name}: <frage_betreff> und <frage> nur zusammen.")
    if len(f["frage_betreff"]) > 255:
        raise Fehler(f"{pfad.name}: <frage_betreff> höchstens 255 Zeichen (Betreff in der Lernplattform).")
    if "persönlichen Daten" in f["beschreibung"] and "liest mit" in f["beschreibung"]:
        raise Fehler(f"{pfad.name}: Den Datenschutz-Hinweis hängt das Skript selbst an, nicht in <beschreibung> schreiben.")
    texte = "\n".join(f[k] for k in ("thema", "beschreibung", "frage_betreff", "frage"))
    if re.search(r"\{\{[A-Z_]+\}\}", texte):
        raise Fehler(f"{pfad.name}: Platzhalter {{{{…}}}} im Text.")
    funde, warnungen = personendaten.text_funde(texte)
    if funde:
        raise Fehler(f"{pfad.name}: Personendaten (datenschutz.md): {'; '.join(funde[:3])}")
    f["warnungen"] = warnungen
    f["typname"], f["typ_erklaerung"] = TYPEN[f["typ"]]
    f["name"] = f"Forum - {f['thema']}"
    f["beschreibung_voll"] = f["beschreibung"].rstrip() + "\n\n" + HINWEIS
    return f


def ordnername(f: dict) -> str:
    return f"Forum-{unterrichtsmaterial.namensteil(f['thema'])}"


def pruefe_ordner(xml: Path, f: dict):
    """Ordner und Datei heißen Forum-<Thema als Ordnername> bzw. Forum-<Thema als Ordnername>.xml."""
    soll = ordnername(f)
    ordner = xml.resolve().parent
    texte = []
    if ordner.name != soll:
        texte.append(f'Der Ordner heißt "{ordner.name}", zum Thema gehört "{soll}".')
    if xml.name != soll + ".xml":
        texte.append(f'Die Datei heißt "{xml.name}", richtig ist "{soll}.xml".')
    if not texte:
        return
    try:
        unterrichtsmaterial.aus_pfad(str(ordner))
    except unterrichtsmaterial.UnterrichtsmaterialFehler:
        print("Hinweis: " + " ".join(texte))
        return
    raise Fehler(" ".join(texte) + " Mit git mv umbenennen oder <thema> anpassen.")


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
    fett = lambda s: re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", html.escape(s, quote=False))
    for block in re.split(r"\n\s*\n", text.strip()):
        zeilen = [z.strip() for z in block.split("\n") if z.strip()]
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
        kandidaten = [n for n in self.dateien if re.fullmatch(r"activities/forum_\d+/forum\.xml", n)]
        if len(kandidaten) != 1:
            raise Fehler("Vorlage: keine oder mehrere Foren (activities/forum_*/forum.xml).")
        self.ordner = kandidaten[0].rsplit("/", 1)[0]
        lies = lambda n: self.dateien[n].decode("utf-8")
        self.forum, self.modul, self.manifest = lies(kandidaten[0]), lies(f"{self.ordner}/module.xml"), lies("moodle_backup.xml")
        a = re.search(r'<activity id="(\d+)" moduleid="(\d+)" modulename="forum" contextid="(\d+)"', self.forum)
        s = re.search(r"<sectionid>(\d+)</sectionid>", self.modul)
        if not a or not s:
            raise Fehler("Vorlage: IDs in forum.xml oder module.xml nicht gefunden.")
        self.forum_id, self.modul_id, self.ctx_id = a.groups()
        self.sektion_id = s.group(1)
        bewertung = self.dateien.get(f"{self.ordner}/grading.xml", b"").decode("utf-8")
        self.bereich_ids = re.findall(r'<area id="(\d+)">', bewertung)
        self.abschnitt = re.search(r"<sectionnumber>(\d+)</sectionnumber>", self.modul).group(1)
        alt = lambda k: (re.search(rf"<{k}>([^<]*)</{k}>", self.manifest) or [None, ""])[1]
        self.wwwroot = aus_profil("Moodle-Adresse", alt("original_wwwroot"))   # Schulprofil, nur wenn leer die Vorlage
        self.site_hash = aus_profil("Moodle-Site-Hash", alt("original_site_identifier_hash"))
        self.release = alt("moodle_release")
        self.einst = {k: (re.search(rf"<{k}>([^<]*)</{k}>", self.forum) or [None, ""])[1]
                      for k in ("forcesubscribe", "maxattachments", "assessed", "trackingtype", "blockafter",
                                "completiondiscussions", "completionreplies", "completionposts")}
        self.einst.update({k: (re.search(rf"<{k}>([^<]*)</{k}>", self.modul) or [None, ""])[1]
                           for k in ("groupmode", "completion", "availability")})


def baue(f: dict, ziel: Path, vorlage_pfad: Path, abschnitt: int | None) -> dict:
    v = Vorlage(vorlage_pfad)
    jetzt = zeit_jetzt()
    ids = IdGen()
    alt_neu = {alt: str(ids.neu()) for alt in (v.forum_id, v.modul_id, v.ctx_id, v.sektion_id, *v.bereich_ids)}
    modul_id = alt_neu[v.modul_id]

    forum = ids_tauschen(v.forum, alt_neu)
    forum = setze(forum, "type", f["typ"])
    forum = setze(forum, "name", t(f["name"]))
    forum = setze(forum, "intro", t(beschreibung_html(f["beschreibung_voll"])))
    forum = setze(forum, "introformat", "1")
    forum = setze(forum, "timemodified", str(jetzt))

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
    manifest = setze(manifest, "title", t(f["name"]))
    manifest = setze(manifest, "original_wwwroot", t(v.wwwroot))
    manifest = setze(manifest, "original_site_identifier_hash", t(v.site_hash))
    manifest = re.sub(r'backup_id="[0-9a-f]+"', f'backup_id="{hashlib.md5(f"{jetzt}{f["name"]}".encode()).hexdigest()}"', manifest)

    neuer_ordner = f"activities/forum_{modul_id}"
    arch = Archiv(jetzt)
    for pfad, inhalt in v.dateien.items():
        if pfad == ".ARCHIVE_INDEX":
            continue
        if pfad.startswith(v.ordner + "/"):
            pfad = neuer_ordner + pfad[len(v.ordner):]
            inhalt = ids_tauschen(inhalt.decode("utf-8"), alt_neu).encode("utf-8") if pfad.endswith(".xml") else inhalt
        arch.datei(pfad, inhalt)
    arch.datei(f"{neuer_ordner}/forum.xml", forum)
    arch.datei(f"{neuer_ordner}/module.xml", modul)
    arch.datei("moodle_backup.xml", manifest)
    arch.datei("moodle_backup.log", "")
    arch.schreibe(ziel)
    return {"abschnitt": abschnitt if abschnitt is not None else v.abschnitt, "vorlage": v, "mbz": ziel.name, "jetzt": jetzt}


# ---------------------------------------------------------------------------
# Anleitung (index.html)


def schreibe_anleitung(ziel: Path, f: dict, info: dict, xml_name: str):
    v: Vorlage = info["vorlage"]
    h = lambda x: html.escape(str(x), quote=False)
    zeile = lambda lab, val: f'      <div class="row"><span class="lab">{h(lab)}</span><span class="val">{val}</span></div>\n'
    e = v.einst
    abo = {"0": "Optional", "1": "Verpflichtend", "2": "Automatisch", "3": "Deaktiviert (keine Mails an die Klasse)"}
    abschluss = {"0": "Keine", "1": "Teilnehmer/innen markieren die Aktivität manuell als erledigt", "2": "Bedingungen"}
    einst = "".join([
        zeile("Forumsname", h(f["name"])),
        zeile("Forumstyp", h(f["typname"])),
        zeile("Beschreibung im Kurs zeigen", "ja"),
        zeile("Abonnement", h(abo.get(e["forcesubscribe"], e["forcesubscribe"]))),
        zeile("Maximale Anzahl an Anhängen", h(e["maxattachments"])),
        zeile("Bewertung", "keine" if e["assessed"] == "0" else "aus der Vorlage"),
        zeile("Gruppenmodus", "wie im Kurs (unsere Kurse: getrennte Gruppen, erzwungen)"),
        zeile("Voraussetzungen", "Keine" if e["availability"] in ("", NULL) else "aus der Vorlage"),
        zeile("Abschlussbedingungen", h(abschluss.get(e["completion"], e["completion"]))),
        zeile("Verfügbarkeit", "Auf der Kursseite verbergen (schaltest du frei, wenn die Frage steht)"),
        zeile("Kursabschnitt", h(info["abschnitt"])),
    ])
    if f["frage_betreff"]:
        frage = (FRAGE_FELDER.replace("{{FRAGE_BETREFF}}", h(f["frage_betreff"]))
                 .replace("{{FRAGE_TEXT}}", h(f["frage"])))
        frage_schritt = ("Das erste Thema stellt die Frage. Ohne sie ist das Frage-Antwort-Forum leer."
                         if f["typ"] == "qanda" else "Mit diesem ersten Thema weiß die Klasse, worum es geht.")
    else:
        frage = ""
        frage_schritt = "Hier legt jede Person ihr Thema selbst an. Ein erstes Thema von dir ist nicht nötig."
    quelle = f" Gehört zu: <code>{h(f['quelle'])}</code>." if f["quelle"] else ""
    werte = {
        "NAME": h(f["name"]), "TYP": h(f["typname"]), "MBZ": h(info["mbz"]), "XML": h(xml_name),
        "ABSCHNITT": h(info["abschnitt"]), "BESCHREIBUNG": "        " + beschreibung_html(f["beschreibung_voll"]),
        "TYP_ERKLAERUNG": h(f["typ_erklaerung"]), "QUELLE": quelle, "FRAGE_SCHRITT": h(frage_schritt),
        "FRAGE": frage.rstrip("\n"), "EINSTELLUNGEN": einst.rstrip("\n"), "RELEASE": h(v.release or "5.2"),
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
    with open(ziel, "w", encoding="utf-8", newline="\n") as fd:
        fd.write(seite)


FRAGE_FELDER = """    <div class="form">
      <div class="kopf">Neues Thema</div>
      <div class="feld">
        <div class="lab">Betreff</div>
        <div><textarea id="f-betreff" rows="1" readonly>{{FRAGE_BETREFF}}</textarea>
          <div class="zeile"><button type="button" class="btn" data-kopiere="f-betreff">Kopieren</button><span class="kopiert" aria-live="polite">Kopiert</span></div></div>
      </div>
      <div class="feld">
        <div class="lab">Mitteilung</div>
        <div><textarea id="f-text" rows="9" readonly>{{FRAGE_TEXT}}</textarea>
          <div class="zeile"><button type="button" class="btn" data-kopiere="f-text">Kopieren</button><span class="kopiert" aria-live="polite">Kopiert</span></div></div>
      </div>
    </div>
"""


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
    kandidaten = [n for n in baeume if re.fullmatch(r"activities/forum_\d+/forum\.xml", n)]
    if len(kandidaten) != 1:
        return ["keine oder mehrere forum.xml"]
    ordner = kandidaten[0].rsplit("/", 1)[0]
    akt = baeume[kandidaten[0]]
    modul = baeume.get(f"{ordner}/module.xml")
    if modul is None:
        return ["module.xml fehlt"]
    if akt.get("moduleid") != modul.get("id") or ordner != f"activities/forum_{modul.get('id')}":
        probleme.append("IDs von Aktivität, Modul und Ordner passen nicht zusammen")
    if modul.findtext("modulename") != "forum":
        probleme.append("module.xml: modulename ist nicht forum")
    name = akt.findtext("forum/name") or ""
    if not re.fullmatch(r"Forum - .+", name):
        probleme.append(f'Name "{name}" folgt nicht dem Muster "Forum - <Thema>"')
    if akt.findtext("forum/type") not in TYPEN:
        probleme.append(f"Forumtyp \"{akt.findtext('forum/type')}\" ist nicht erlaubt ({', '.join(TYPEN)})")
    if not (akt.findtext("forum/intro") or "").strip():
        probleme.append("Beschreibung (intro) ist leer")
    for k, soll in FEST.items():
        if akt.findtext(f"forum/{k}") != soll:
            probleme.append(f"forum.xml: <{k}> ist {akt.findtext(f'forum/{k}')}, fest ist {soll} "
                            "(Abonnement deaktiviert, keine Anhänge, keine Bewertung)")
    if akt.find("forum/discussions/discussion") is not None:
        probleme.append("Sicherung enthält Beiträge (nur ohne Nutzerdaten sichern)")
    if modul.findtext("visible") != "0" or modul.findtext("visibleold") != "0":
        probleme.append("Forum ist nicht verborgen (visible/visibleold müssen 0 sein)")
    if modul.findtext("showdescription") != "1":
        probleme.append("Beschreibung wird im Kurs nicht gezeigt (showdescription muss 1 sein)")
    m = baeume["moodle_backup.xml"]
    if m.findtext("information/contents/activities/activity/title") != name:
        probleme.append("moodle_backup.xml: Titel passt nicht zum Namen")
    if m.findtext("information/contents/activities/activity/directory") != ordner:
        probleme.append("moodle_backup.xml: Ordner der Aktivität passt nicht")
    if m.findtext("information/contents/activities/activity/modulename") != "forum":
        probleme.append("moodle_backup.xml: modulename ist nicht forum")
    for s in m.iterfind("information/settings/setting"):
        if s.findtext("name") in ("users", "role_assignments") and s.findtext("value") != "0":
            probleme.append(f"moodle_backup.xml: Sicherung mit Nutzerdaten ({s.findtext('name')} = {s.findtext('value')})")
    return probleme


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("xml", nargs="?", type=Path, help="Forum-XML (Forum-<Thema>/Forum-<Thema>.xml)")
    ap.add_argument("--abschnitt", type=int, help="Kursabschnitt (Nummer), in den das Forum kommt (sonst wie in der Vorlage)")
    ap.add_argument("--out", type=Path, help="Zieldatei (Standard: Forum-<Thema>.mbz neben der XML)")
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
            ap.error("Forum-XML ist nötig.")
        f = lies_forum(a.xml)
        pruefe_ordner(a.xml, f)
        ziel = a.out or a.xml.parent / f"{ordnername(f)}.mbz"
        info = baue(f, ziel, a.vorlage, a.abschnitt)
        if not a.keine_anleitung:
            schreibe_anleitung(ziel.parent / "index.html", f, info, a.xml.name)
    except Fehler as e:
        print(f"Fehler: {e}")
        sys.exit(2)
    print(f"Gebaut: {ziel}")
    if not a.keine_anleitung:
        print(f"Anleitung: {ziel.parent / 'index.html'}")
    print(f'Forum "{f["name"]}": {f["typname"]}, verborgen, Kursabschnitt {info["abschnitt"]}, '
          f'{"mit Frage als erstem Thema" if f["frage_betreff"] else "ohne erstes Thema"}')
    for w in f["warnungen"]:
        print("Hinweis (datenschutz.md, nur erfundene erlaubt):", w)
    probleme = pruefen(ziel)
    for x in probleme:
        print("FEHLER:", x)
    print("Prüfung bestanden." if not probleme else f"{len(probleme)} Problem(e).")
    sys.exit(1 if probleme else 0)


if __name__ == "__main__":
    main()
