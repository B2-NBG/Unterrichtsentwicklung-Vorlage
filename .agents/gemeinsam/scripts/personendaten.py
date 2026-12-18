"""
personendaten.py - technische Sperre gegen personenbezogene Daten in Seiten, Regeln, Notizen und Bildern (datenschutz.md).

Aufruf im Projektordner (am Mac python3 statt python):
  python .agents/gemeinsam/scripts/personendaten.py <Datei> [weitere]     Dateien prüfen (Rückgabe 1 bei einem Fehler)
  python .agents/gemeinsam/scripts/personendaten.py --bereinigen <Bild>   Metadaten aus Bildern entfernen (PNG, JPEG)

Fehler (sperren den Commit über pruefen.py, auch auf GitHub):
  - Mail-Adressen. Erlaubt: Beispieladressen (example.org/.com/.net, Endungen .example, .invalid, .test), Platzhalter
    (name.vorname@…, max.mustermann@…), Absender ohne Person (noreply@…), Adressen in Lizenzvermerken fremder Software
    (Copyright, License, Author kurz davor oder danach). Erfundene Personen und Firmen in Aufgaben bekommen @example.org.
  - Bilder mit GPS-Daten, Namen von Autorin, Autor oder Besitzer, Seriennummer der Kamera (EXIF, XMP, IPTC, PNG-Text).
    Abhilfe: --bereinigen (entfernt alle Metadaten außer dem Farbprofil, das Bild bleibt gleich).
Warnungen (sperren nicht, die KI fragt nach, ob die Angaben erfunden sind):
  - Telefonnummern und Geburtsdaten mit Bezeichnung ("Tel.", "geb.", "Geburtsdatum"). Platzhalter wie 0000 000000,
    123456 oder TT.MM.JJJJ sind keine Treffer.
Ausnahmen: Nur Werkzeug-Verantwortliche tragen eine Fundstelle, die bewusst bleiben soll, in
.agents/gemeinsam/data/personendaten-ausnahmen.txt ein (Datei | genauer Text | Grund und Datum), sonst nie umgehen.
Namen erkennt kein Skript sicher: Sie bleiben Sache der Regel (datenschutz.md). Nur Python-Standardbibliothek.
"""
import base64
import binascii
import os
import re
import struct
import sys

TEXT_ENDUNGEN = ('.html', '.htm', '.md', '.txt', '.xml', '.json', '.js', '.css', '.csv', '.ics', '.py', '.yml', '.yaml',
                 '.svg', '.tex')
BILD_ENDUNGEN = ('.png', '.jpg', '.jpeg', '.webp')
AUSNAHMEN = '.agents/gemeinsam/data/personendaten-ausnahmen.txt'
OHNE = ('.agents/gemeinsam/scripts/personendaten.py', '.agents/gemeinsam/scripts/personendaten.test.py',
        '.agents/spiegel/', AUSNAHMEN)   # enthalten Beispielmuster, die Sperrliste des Spiegels bzw. die Ausnahmen
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

RX_MAIL = re.compile(r'(?i)(?<![\w.%+-])([\w.%+-]+)@([a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,})\b')
RX_BEISPIEL_DOMAIN = re.compile(r'(?i)(?:^|\.)(?:example\.(?:org|com|net)|example|invalid|test|localhost)$')
PLATZHALTER = {'name', 'vorname', 'nachname', 'name.vorname', 'vorname.nachname', 'nachname.vorname', 'v.nachname',
               'max.mustermann', 'erika.mustermann', 'mustermann', 'muster', 'beispiel', 'user', 'benutzer', 'git'}
RX_ABSENDER = re.compile(r'(?i)^(?:no-?reply|do-?not-?reply)\b')
RX_LIZENZ = re.compile(r'(?i)copyright|\(c\)|©|licen[cs]|lizenz|author|maintainer|contributor')
RX_TEL = re.compile(r'(?i)\b(?:tel|telefon|fon|mobil|handy|fax)\b\.?:?\s*(\+?\d[\d /()-]{5,}\d)')
RX_TEL_PLATZHALTER = re.compile(r'0000|123456|(\d)\1{5}')
RX_GEB = re.compile(r'(?i)(?:\bgeb\.|\bgeboren|\bgeburtsdatum|\bgeburtstag)\s*:?\s*(?:am\s+)?'
                    r'(\d{1,2}\.\s?\d{1,2}\.\s?(?:19|20)\d{2})')
RX_DATA_BILD = re.compile(r'data:image/(?:png|jpe?g|webp);base64,([A-Za-z0-9+/=]+)')

# Metadaten, die eine Person, einen Ort oder ein Gerät verraten. Namensfelder zählen nur, wenn darin kein Programm steht
# (CAD- und Grafikprogramme tragen sich oft als "Artist" oder "dc:creator" ein).
EXIF_GERAET = {0x8825: 'GPS-Daten', 0xA430: 'Besitzer der Kamera', 0xA431: 'Seriennummer der Kamera'}
EXIF_NAME = {0x013B: 'Artist', 0x9C9D: 'XPAuthor'}
XMP_GERAET = {b'exif:GPSLatitude': 'GPS-Daten', b'exif:GPSLongitude': 'GPS-Daten',
              b'Iptc4xmpCore:CreatorContactInfo': 'Kontakt des Fotografen', b'aux:SerialNumber': 'Seriennummer der Kamera',
              b'exifEX:BodySerialNumber': 'Seriennummer der Kamera'}
RX_XMP_NAME = re.compile(rb'(?s)<(dc:creator|photoshop:AuthorsPosition)>(.*?)</\1>')
IPTC_NAME = {b'\x1c\x02\x50': 'IPTC By-line', b'\x1c\x02\x7a': 'IPTC Writer', b'\x1c\x02\x76': 'IPTC Contact'}
PNG_TEXT_PERSON = ('author', 'artist', 'owner', 'creator', 'gps')
RX_PROGRAMM = re.compile(r'(?i)autodesk|inventor|solidworks|fusion|catia|creo|freecad|adobe|photoshop|illustrator|inkscape|'
                         r'gimp|affinity|canva|microsoft|windows|paint|office|powerpoint|word|excel|libreoffice|matplotlib|'
                         r'python|pillow|chrome|edge|firefox|screenshot|snipping|google|apple|iphone|android|samsung|'
                         r'camera|kamera|scanner|\b(?:19|20)\d{2}\b|\d+\.\d+')


def _name_fund(feld, wert):
    """Fund für ein Namensfeld oder None, wenn es leer ist oder ein Programm nennt."""
    wert = re.sub(r'<[^>]+>', ' ', wert).replace('\x00', ' ')
    wert = ' '.join(wert.split())
    if not wert or RX_PROGRAMM.search(wert):
        return None
    return 'Name im Bild (%s: %s)' % (feld, wert[:60])


def _stelle(text, m, rand=30):
    return text[max(0, m.start() - rand):m.end() + rand].replace('\n', ' ').strip()


def mail_erlaubt(lokal, domain, umfeld=''):
    return bool(RX_BEISPIEL_DOMAIN.search(domain) or lokal.lower() in PLATZHALTER or RX_ABSENDER.match(lokal)
                or domain.lower().endswith('users.noreply.github.com') or RX_LIZENZ.search(umfeld))


def ausnahmen(rel, root=None):
    """Genehmigte Fundstellen für eine Datei aus AUSNAHMEN (Menge genauer Texte, meist Mail-Adressen)."""
    pfad = os.path.join(root or ROOT, AUSNAHMEN)
    rel = rel.replace(os.sep, '/')
    out = set()
    if os.path.isfile(pfad):
        with open(pfad, encoding='utf-8') as f:
            for zeile in f:
                teile = [t.strip() for t in zeile.split('|')]
                if not zeile.lstrip().startswith('#') and len(teile) >= 3 and teile[0] == rel and teile[1]:
                    out.add(teile[1])
    return out


def text_funde(text, erlaubt=()):
    """([Fehler], [Warnungen]) für einen Text: je Fund eine kurze Beschreibung mit Stelle. erlaubt: genehmigte
    Fundstellen dieser Datei (ausnahmen())."""
    fehler, warnungen = [], []
    for m in RX_MAIL.finditer(text):
        if m.group(0) in erlaubt:
            continue
        if not mail_erlaubt(m.group(1), m.group(2), text[max(0, m.start() - 150):m.end() + 150]):
            fehler.append('Mail-Adresse %s (erfundene Adressen mit @example.org, echte Adressen nie in eine Seite): …%s…'
                          % (m.group(0), _stelle(text, m)))
    for m in RX_TEL.finditer(text):
        if not RX_TEL_PLATZHALTER.search(re.sub(r'\D', '', m.group(1))):
            warnungen.append('Telefonnummer, nur erfundene erlaubt (Platzhalter 0000 000000): …%s…' % _stelle(text, m))
    for m in RX_GEB.finditer(text):
        warnungen.append('Geburtsdatum, nur erfundene erlaubt (Platzhalter TT.MM.JJJJ): …%s…' % _stelle(text, m))
    for m in RX_DATA_BILD.finditer(text):
        b64 = m.group(1)
        try:   # Bruchstücke (z. B. in Tests) zeigt kein Browser an, sie tragen keine Metadaten
            daten = base64.b64decode(b64 + '=' * (-len(b64) % 4))
        except (binascii.Error, ValueError):
            continue
        for f in bild_funde(daten):
            fehler.append('eingebettetes Bild mit %s (Bild bereinigen: personendaten.py --bereinigen, dann neu bauen)' % f)
    return fehler, warnungen


def _tiff_tags(tiff):
    """{Tag: Text} aus IFD0 und dem EXIF-Unterverzeichnis eines TIFF-Blocks (EXIF in JPEG und PNG). Text nur für ASCII-
    und Byte-Felder (Artist, XPAuthor), sonst leer."""
    tags = {}
    try:
        e = '<' if tiff[:2] == b'II' else '>'

        def ifd(off, tiefe=0):
            n = struct.unpack(e + 'H', tiff[off:off + 2])[0]
            for i in range(min(n, 500)):
                p = off + 2 + 12 * i
                t, typ, anzahl, wert = struct.unpack(e + 'HHII', tiff[p:p + 12])
                roh = tiff[p + 8:p + 8 + anzahl] if anzahl <= 4 else tiff[wert:wert + anzahl]
                text = ''
                if t == 0x9C9D:
                    text = roh.decode('utf-16-le', 'replace')
                elif typ == 2:
                    text = roh.decode('latin-1')
                tags[t] = text
                if t == 0x8769 and tiefe == 0 and wert < len(tiff):   # EXIF-Unterverzeichnis
                    ifd(wert, 1)
        ifd(struct.unpack(e + 'I', tiff[4:8])[0])
    except (struct.error, IndexError):
        pass
    return tags


def _jpeg_segmente(daten):
    """[(Marke, Start, Ende)] der Segmente vor den Bilddaten, None, wenn kein JPEG."""
    if daten[:2] != b'\xff\xd8':
        return None
    out, i = [], 2
    while i + 4 <= len(daten) and daten[i] == 0xFF:
        marke = daten[i + 1]
        if marke == 0xDA:
            break
        n = struct.unpack('>H', daten[i + 2:i + 4])[0]
        out.append((marke, i, i + 2 + n))
        i += 2 + n
    return out


def _png_bloecke(daten):
    if daten[:8] != b'\x89PNG\r\n\x1a\n':
        return None
    out, i = [], 8
    while i + 8 <= len(daten):
        n, art = struct.unpack('>I4s', daten[i:i + 8])
        out.append((art, i, i + 12 + n))
        i += 12 + n
    return out


def bild_funde(daten):
    """Liste der verräterischen Metadaten eines Bildes (leer = sauber)."""
    funde = []

    def tiff(t):
        tags = _tiff_tags(t)
        funde.extend(v for k, v in EXIF_GERAET.items() if k in tags)
        funde.extend(_name_fund(v, tags[k]) for k, v in EXIF_NAME.items() if k in tags)

    def xmp(x):
        funde.extend(v for k, v in XMP_GERAET.items() if k in x)
        funde.extend(_name_fund(m.group(1).decode(), m.group(2).decode('utf-8', 'replace')) for m in RX_XMP_NAME.finditer(x))
    jpeg = _jpeg_segmente(daten)
    png = _png_bloecke(daten) if jpeg is None else None
    if jpeg is not None:
        for marke, a, b in jpeg:
            seg = daten[a + 4:b]
            if marke == 0xE1 and seg[:6] == b'Exif\x00\x00':
                tiff(seg[6:])
            elif marke == 0xE1:
                xmp(seg)
            elif marke == 0xED:
                for k, v in IPTC_NAME.items():
                    for m in re.finditer(re.escape(k) + rb'(..)', seg, re.S):
                        n = struct.unpack('>H', m.group(1))[0]
                        funde.append(_name_fund(v, seg[m.end():m.end() + n].decode('utf-8', 'replace')))
    elif png is not None:
        for art, a, b in png:
            inhalt = daten[a + 8:b - 4]
            if art == b'eXIf':
                tiff(inhalt)
            elif art in (b'tEXt', b'iTXt', b'zTXt'):
                schluessel, _, wert = inhalt.partition(b'\x00')
                schluessel = schluessel.decode('latin-1').lower()
                if schluessel.startswith('xml:com.adobe.xmp'):
                    xmp(inhalt)
                elif any(w in schluessel for w in PNG_TEXT_PERSON):
                    if art == b'zTXt':
                        import zlib
                        try:
                            wert = zlib.decompress(wert[1:])
                        except zlib.error:
                            wert = b'?'
                    funde.append(_name_fund('PNG-Text ' + schluessel, wert.decode('utf-8', 'replace').lstrip('\x00')) or
                                 (None if 'gps' not in schluessel else 'GPS-Daten'))
    elif daten[:4] == b'RIFF' and daten[8:12] == b'WEBP' and (b'EXIF' in daten[12:] or b'XMP ' in daten[12:]):
        funde.append('Metadaten im WebP (als PNG oder JPG speichern)')
    return sorted(set(f for f in funde if f))


def bereinigen(pfad):
    """Entfernt EXIF, XMP, IPTC, Kommentare und PNG-Text aus einem Bild (Farbprofil und Bilddaten bleiben).
    Rückgabe: True, wenn sich die Datei geändert hat."""
    with open(pfad, 'rb') as f:
        daten = f.read()
    jpeg = _jpeg_segmente(daten)
    if jpeg is not None:
        raus = [(a, b) for marke, a, b in jpeg if marke in (0xE1, 0xED, 0xFE)]
    else:
        png = _png_bloecke(daten)
        if png is None:
            raise ValueError('%s: nur PNG und JPEG lassen sich bereinigen' % pfad)
        raus = [(a, b) for art, a, b in png if art in (b'tEXt', b'iTXt', b'zTXt', b'eXIf', b'tIME')]
    if not raus:
        return False
    neu, pos = bytearray(), 0
    for a, b in raus:
        neu += daten[pos:a]
        pos = b
    neu += daten[pos:]
    with open(pfad, 'wb') as f:
        f.write(bytes(neu))
    return True


def datei_funde(pfad, rel=None, root=None):
    """([Fehler], [Warnungen]) für eine Datei (Text oder Bild), andere Dateien: nichts."""
    rel = (rel or pfad).replace(os.sep, '/')
    endung = os.path.splitext(rel)[1].lower()
    if any(rel == o or (o.endswith('/') and rel.startswith(o)) for o in OHNE) or not os.path.isfile(pfad):
        return [], []
    with open(pfad, 'rb') as f:
        daten = f.read()
    if endung in BILD_ENDUNGEN:
        return ['Bild mit %s (entfernen mit: python .agents/gemeinsam/scripts/personendaten.py --bereinigen "%s")'
                % (fund, rel) for fund in bild_funde(daten)], []
    if endung in TEXT_ENDUNGEN or os.path.basename(rel) in ('AGENTS.md', 'CLAUDE.md', 'GEMINI.md'):
        return text_funde(daten.decode('utf-8', 'replace'), ausnahmen(rel, root))
    return [], []


def pruefen(root, dateien):
    """Für pruefen.py: ([Fehler], [Warnungen]) mit Dateinamen für die geänderten Dateien."""
    fehler, warnungen = [], []
    for rel in sorted(dateien):
        f, w = datei_funde(os.path.join(root, rel), rel, root)
        fehler += ['%s: %s (datenschutz.md)' % (rel, t) for t in f[:5]]
        warnungen += ['%s: %s (datenschutz.md)' % (rel, t) for t in w[:5]]
    return fehler, warnungen


def main(argv=None):
    for strom in (sys.stdout, sys.stderr):
        try:
            strom.reconfigure(encoding='utf-8')
        except (AttributeError, ValueError):
            pass
    args = list(sys.argv[1:] if argv is None else argv)
    if not args:
        print(__doc__.strip())
        return 2
    if args[0] == '--bereinigen':
        for p in args[1:]:
            print('%s: %s' % (p, 'Metadaten entfernt' if bereinigen(p) else 'keine Metadaten'))
        return 0
    fehler = warnungen = 0
    for p in args:
        f, w = datei_funde(p, os.path.relpath(os.path.abspath(p), ROOT))
        for t in f:
            print('FEHLER %s: %s' % (p, t))
        for t in w:
            print('WARNUNG %s: %s' % (p, t))
        fehler += len(f)
        warnungen += len(w)
    print('Personendaten: %d Fehler, %d Warnungen.' % (fehler, warnungen))
    return 1 if fehler else 0


if __name__ == '__main__':
    sys.exit(main())
