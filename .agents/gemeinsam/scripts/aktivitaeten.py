"""
aktivitaeten.py - die eine Stelle für Aktivitätsordner: Ordner in Unterricht/, deren Inhalt (Sicherung .mbz, Anleitung
index.html, Quelle .xml) unverändert in Git liegt, in die Lernplattform wiederhergestellt wird und nach dem Push so, wie er
in Git liegt, in den Teamordner kommt (Bereich im Ordner für Gebautes, profil.sync_ordner()).

  Test-<Thema>/                   Test-Aktivität (Skills moodle-fragenersteller, moodle-test)      -> Tests/<Pfad wie unter Unterricht/>
  KI-<Typ>-<Thema>/               KI-Chat-Aktivität mit Persona (Skill moodle-ki-chat)           -> KI-Chats/<Pfad wie unter Unterricht/>
                                  Typ: Tutor, Pruefungstrainer, Feedback, Rollenspiel
  Feedback-<Thema>/               Feedback-Bogen als Moodle-XML (Skill moodle-feedback)          -> Feedbacks/<Pfad wie unter Unterricht/>
  Aufgabe-<Thema>/                Aufgaben-Aktivität mit Raster (Skill moodle-aufgabe)           -> Aufgaben/<Pfad wie unter Unterricht/>
  Forum-<Thema>/                  Forum-Aktivität (Skill moodle-forum)                           -> Foren/<Pfad wie unter Unterricht/>

Die Sicherung heißt <Ordnername>.mbz und liegt direkt im Ordner (Feedback: nur <Ordnername>.xml, keine Sicherung); nur dort
darf eine .mbz in Git (pruefen.py, ist_sicherung). Die Anleitung index.html neben <Ordnername>.mbz ist für Lehrkräfte: kein E-Learning, kein Lösungs-Hash, kein Leerdruck.
Ein Ordner wie "KI-im-Betrieb" (E-Learning über KI) ist kein Aktivitätsordner: Bei KI-Chats zählt nur ein bekannter Typ.
Genutzt von pruefen.py, seite-pruefen.py, bausteine.py, pw-hash.py, unterrichtsmaterial.py, kette-pruefen.py und
paket-zustellen.py. Nur Python-Standardbibliothek, ohne Abhängigkeiten (Windows und Mac, ab Python 3.9).
"""
import os

# (Anfang des Ordnernamens, Art, Bereich im Teamordner)
ARTEN = (
    ('Test-', 'Test', 'Tests'),
    ('KI-Tutor-', 'KI-Chat', 'KI-Chats'),
    ('KI-Pruefungstrainer-', 'KI-Chat', 'KI-Chats'),
    ('KI-Feedback-', 'KI-Chat', 'KI-Chats'),
    ('KI-Rollenspiel-', 'KI-Chat', 'KI-Chats'),
    ('Feedback-', 'Feedback', 'Feedbacks'),
    ('Aufgabe-', 'Aufgabe', 'Aufgaben'),
    ('Forum-', 'Forum', 'Foren'),
)
BEREICHE = tuple(sorted({b for _, _, b in ARTEN}))
OHNE_SICHERUNG = ('Feedback',)   # Arten, die als Moodle-XML importiert werden, nicht als .mbz


def _eintrag(name):
    for anfang, art, bereich in ARTEN:
        if name.startswith(anfang) and len(name) > len(anfang):
            return anfang, art, bereich
    return None


def ist_aktivitaetsordner(name):
    """True für den Namen eines Aktivitätsordners (nur der letzte Teil des Pfads, z. B. "Test-Reibung")."""
    return _eintrag(name) is not None


def art(name):
    """'Test', 'KI-Chat' oder None."""
    e = _eintrag(name)
    return e[1] if e else None


def bereich(name):
    """Ordner im Teamordner: 'Tests', 'KI-Chats' oder None."""
    e = _eintrag(name)
    return e[2] if e else None


def bereich_im_pfad(teile):
    """Bereich des ersten Aktivitätsordners in einer Liste von Pfadteilen (ohne Dateinamen), sonst None."""
    for t in teile:
        b = bereich(t)
        if b:
            return b
    return None


def git_muster(wurzel='Unterricht'):
    """Pathspecs für git ls-files: alle Dateien in Aktivitätsordnern unter der Wurzel."""
    return [':(glob)%s/**/%s*/**' % (wurzel, anfang) for anfang, _, _ in ARTEN]


def ist_sicherung(pfad):
    """True für <Ordnername>.mbz direkt in einem Aktivitätsordner unter Unterricht/ (Pfad relativ zum Projekt, / oder
    os.sep), z. B. "Unterricht/MGF10/LF1-FT/BW2/Aufgabe-X/Aufgabe-X.mbz". Nicht bei Arten ohne Sicherung (Feedback)."""
    t = pfad.replace(os.sep, '/').split('/')
    if len(t) < 3 or t[0] != 'Unterricht':
        return False
    ordner = t[-2]
    return ist_aktivitaetsordner(ordner) and art(ordner) not in OHNE_SICHERUNG and t[-1] == ordner + '.mbz'


def ist_anleitung(pfad):
    """index.html in einem Aktivitätsordner neben <Ordnername>.mbz (oder bei Feedback neben <Ordnername>.xml).
    Nimmt einen absoluten oder relativen Pfad; relative Pfade gelten ab dem aktuellen Ordner."""
    voll = os.path.abspath(pfad)
    ordner = os.path.dirname(voll)
    name = os.path.basename(ordner)
    if os.path.basename(voll) != 'index.html' or not ist_aktivitaetsordner(name):
        return False
    if os.path.isfile(os.path.join(ordner, name + '.mbz')):
        return True
    return art(name) == 'Feedback' and os.path.isfile(os.path.join(ordner, name + '.xml'))
