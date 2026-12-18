#!/usr/bin/env python3
"""Legt neben eine Moodle-XML-Quizdatei eine Vorschau.html (Moodle-Look, offline, per Doppelklick).

Die Vorschau zeigt das Quiz ohne Upload: Schülersicht (beantworten, "Prüfen", Rückmeldung, Punkte)
und Review-Sicht (alle Lösungen, Rückmeldungen, Hinweise auf typische Fehler).
Grundlage ist die Vorlage ../templates/quiz-vorschau.html; die XML wird darin eingebettet (Base64).
Vorschau.html nie von Hand ändern, sondern neu erzeugen.

Aufruf (am Mac python3):
  python .agents/skills/moodle-fragenersteller/scripts/quiz-vorschau.py <Quiz.xml> [...]   Vorschau.html daneben schreiben
  python .agents/skills/moodle-fragenersteller/scripts/quiz-vorschau.py <Quiz.xml> --ziel <Datei.html>   woanders hin schreiben
  python .agents/skills/moodle-fragenersteller/scripts/quiz-vorschau.py --alle      alle Unterricht/**/Test-*/*.xml
  python .agents/skills/moodle-fragenersteller/scripts/quiz-vorschau.py --pruefen   nur prüfen, ob jede Vorschau aktuell ist
  python .agents/skills/moodle-fragenersteller/scripts/quiz-vorschau.py <Quiz.xml> --hinweise   Review-Sicht ohne Bildschirm:
      öffnet die Vorschau headless (Edge/Chrome wie seite-pruefen.py), gibt Überblick und alle Hinweise als Text aus,
      schreibt nichts; Rückgabe 1, wenn es Hinweise oder einen Fehlerkasten gibt
  Nach jedem Push erneuert GitHub die Vorschau zu jeder geänderten Quiz-XML (bei geänderter Vorlage alle) und committet sie
  (.agents/gemeinsam/scripts/pruefen.py --erneuern, Workflow "Bauen und zustellen"). Vor dem Commit macht die KI dasselbe.

Die allgemeine Vorschau für jede beliebige XML: die Vorlage selbst per Doppelklick öffnen und die Datei hineinziehen.
"""
from __future__ import annotations
import base64
import html
import importlib.util
import json
import re
import shutil
import tempfile
import subprocess
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

HIER = Path(__file__).resolve().parent
REPO = HIER.parents[3]
VORLAGE = HIER.parent / "templates" / "quiz-vorschau.html"
VORLAGE_REL = VORLAGE.relative_to(REPO).as_posix()
NAME = "Vorschau.html"
sys.dont_write_bytecode = True
sys.path.insert(0, str(REPO / ".agents" / "gemeinsam" / "scripts"))
import unterrichtsmaterial  # noqa: E402  (Namensregel: welche Ordner Test-Ordner sind)

DATEN = re.compile(r'<script type="text/plain" id="quizdaten" data-datei="[^"]*">.*?</script>', re.S)


class QuizFehler(Exception):
    pass


def ist_quiz(rel: str) -> bool:
    """Fragen-XML im Test-Ordner: Unterricht/.../Test-<Thema>/<Datei>.xml"""
    p = Path(rel)
    return rel.startswith("Unterricht/") and p.suffix.lower() == ".xml" and unterrichtsmaterial.art(p.parent.name) == "Test"


def bauen(xml_datei: Path) -> str:
    daten = xml_datei.read_bytes().replace(b"\r\n", b"\n")  # gleiche Vorschau unter Windows und macOS
    try:
        wurzel = ET.fromstring(daten)
    except ET.ParseError as e:
        zeile = e.position[0] if hasattr(e, "position") else "?"
        raise QuizFehler(f"{xml_datei}: XML fehlerhaft (Zeile {zeile}): {e}. So scheitert auch der Import in die Lernplattform.")
    if wurzel.tag != "quiz":
        raise QuizFehler(f"{xml_datei}: keine Moodle-XML-Quizdatei (Wurzelelement <{wurzel.tag}> statt <quiz>).")
    vorlage = VORLAGE.read_text(encoding="utf-8")
    b64 = base64.b64encode(daten).decode("ascii")
    zeilen = "\n".join(b64[i:i + 120] for i in range(0, len(b64), 120))
    block = (f'<script type="text/plain" id="quizdaten" data-datei="{html.escape(xml_datei.name)}">\n'
             f'{zeilen}\n</script>')
    seite, n = DATEN.subn(lambda _m: block, vorlage, count=1)
    if n != 1:
        raise QuizFehler(f"{VORLAGE}: Platzhalter <script id=\"quizdaten\"> nicht gefunden.")
    titel = html.escape("Vorschau " + xml_datei.stem)
    return seite.replace("<title>Quiz-Vorschau</title>", f"<title>{titel}</title>", 1)


def schreiben(xml_datei: Path, ziel: Path | None = None) -> Path:
    ziel = ziel or xml_datei.with_name(NAME)
    neu = bauen(xml_datei)
    if not ziel.exists() or ziel.read_text(encoding="utf-8") != neu:
        with open(ziel, "w", encoding="utf-8", newline="") as f:   # write_text(newline=) gibt es erst ab Python 3.10 (Mac: 3.9)
            f.write(neu)
    return ziel


def alle_quizze() -> list[Path]:
    return sorted(p for p in (REPO / "Unterricht").rglob("*.xml") if ist_quiz(p.relative_to(REPO).as_posix()))


# Review-Sicht headless: auf "Review-Sicht" klicken, dann Überblick, Hinweise je Frage und Fehlerkasten als JSON ablegen
INJEKT_HINWEISE = """<script>
window.addEventListener('load', function () {
  setTimeout(function () { var b = document.querySelector('[data-ansicht="review"]'); if (b) b.click(); }, 500);
  setTimeout(function () {
    var r = { fehler: '', ueberblick: '', fragen: [] }, f = document.getElementById('fehler');
    if (f && !f.hidden) r.fehler = f.textContent.trim();
    r.ueberblick = [].map.call(document.querySelectorAll('.rv-summary .kpi'), function (k) { var z = k.querySelector('b'); return z ? z.textContent + ' ' + k.textContent.slice(z.textContent.length).trim() : k.textContent; }).join(', ');
    [].forEach.call(document.querySelectorAll('.que.review'), function (q) {
      var h = [].map.call(q.querySelectorAll('.warnliste li'), function (li) { return li.textContent.trim(); });
      if (h.length) r.fragen.push({ nr: (q.querySelector('.qno') || {}).textContent, name: (q.querySelector('.qname') || {}).textContent, hinweise: h });
    });
    var o = document.createElement('pre'); o.id = '__hinweise__'; o.hidden = true; o.textContent = JSON.stringify(r); document.body.appendChild(o);
  }, 2500);
});
</script>"""


def _seite_pruefen():
    spec = importlib.util.spec_from_file_location("seite_pruefen", REPO / ".agents" / "gemeinsam" / "scripts" / "seite-pruefen.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def hinweise(xml_datei: Path) -> int:
    """Review-Sicht der Vorschau headless lesen und als Text ausgeben (für die KI ohne Bildschirm)."""
    sp = _seite_pruefen()
    b = sp.browser()
    if not b:
        print("FEHLER: Kein Browser gefunden (Edge oder Chrome).", file=sys.stderr)
        return 2
    tmp = tempfile.mkdtemp(prefix="quiz-hinweise-")
    try:
        k = Path(tmp) / NAME
        sp.kopie(bauen(xml_datei), str(k), INJEKT_HINWEISE)
        dom = sp.lauf(b, str(Path(tmp) / "profil"), ["--virtual-time-budget=8000", "--dump-dom"], sp.url_von(str(k)))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    m = re.search(r'<pre id="__hinweise__"[^>]*>(.*?)</pre>', dom, re.S)
    if not m:
        print(f"FEHLER: {xml_datei}: Die Vorschau hat keine Review-Sicht geliefert.", file=sys.stderr)
        return 2
    r = json.loads(html.unescape(m.group(1)))
    print(f"Review-Sicht {xml_datei}: {r['ueberblick'] or '(kein Überblick)'}")
    if r["fehler"]:
        print(f"  FEHLERKASTEN: {r['fehler']}")
    for q in r["fragen"]:
        for h in q["hinweise"]:
            print(f"  Frage {q['nr']} ({q['name']}): {h}")
    if not r["fragen"] and not r["fehler"]:
        print("  Keine Hinweise: Die Fragen sind vollständig.")
    return 1 if r["fragen"] or r["fehler"] else 0


def git(*args: str) -> list[str]:
    r = subprocess.run(["git", "-c", "core.quotePath=false", *args], cwd=REPO, capture_output=True, text=True, encoding="utf-8")
    return [z for z in r.stdout.split("\0") if z] if "-z" in args else [z for z in r.stdout.splitlines() if z]


def main(argv: list[str]) -> int:
    ziel = None
    if "--ziel" in argv:
        i = argv.index("--ziel")
        if i + 1 >= len(argv):
            print("Nach --ziel fehlt der Dateiname.", file=sys.stderr)
            return 2
        ziel = Path(argv[i + 1])
        del argv[i:i + 2]
    pruefen = "--pruefen" in argv
    if "--hinweise" in argv:
        dateien = [Path(a) for a in argv if not a.startswith("--")]
        if not dateien:
            print("Nach --hinweise fehlt die XML-Datei.", file=sys.stderr)
            return 2
        try:
            return max(hinweise(x) for x in dateien)
        except QuizFehler as e:
            print(f"FEHLER: {e}", file=sys.stderr)
            return 1
    if "--alle" in argv or pruefen:
        dateien = alle_quizze()
    else:
        dateien = [Path(a) for a in argv if not a.startswith("--")]
    if not dateien:
        print(__doc__)
        return 2
    if ziel and len(dateien) != 1:
        print("--ziel geht nur mit genau einer XML-Datei.", file=sys.stderr)
        return 2
    fehler = 0
    for x in dateien:
        try:
            if pruefen:
                v = x.with_name(NAME)
                if not v.exists() or v.read_text(encoding="utf-8") != bauen(x):
                    print(f"VERALTET oder fehlt: {v}")
                    fehler += 1
                continue
            v = schreiben(x, ziel)
            print(f"Doppelklick auf {v} zum Öffnen.")
        except (QuizFehler, OSError) as e:
            print(f"FEHLER: {e}", file=sys.stderr)
            fehler += 1
    if pruefen and not fehler:
        print(f"Alle {len(dateien)} Vorschau-Dateien sind aktuell.")
    return 1 if fehler else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
