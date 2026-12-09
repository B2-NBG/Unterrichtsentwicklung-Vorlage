"""
personendaten.test.py - prüft die Sperre gegen personenbezogene Daten (personendaten.py): Mail-Adressen, Telefonnummern,
Geburtsdaten, Bild-Metadaten (EXIF, XMP, IPTC, PNG-Text) und das Bereinigen von Bildern.
Aufruf im Projektordner (am Mac python3 statt python):  python .agents/gemeinsam/scripts/personendaten.test.py
Arbeitet nur in einem temporären Ordner, im Projekt wird nichts geändert.
"""
import base64
import importlib.util
import os
import shutil
import struct
import sys
import tempfile
import zlib

HERE = os.path.dirname(os.path.abspath(__file__))
FEHLER = []
AT = '@'   # Adressen und Telefonnummern werden zusammengesetzt: Die Leck-Prüfung des öffentlichen Spiegels sucht danach
TEL = 'Tel'


def modul():
    sys.dont_write_bytecode = True
    spec = importlib.util.spec_from_file_location('personendaten_test', os.path.join(HERE, 'personendaten.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def pruefe(ok, text, info=''):
    print(('  ok      ' if ok else '  FEHLER  ') + text + ('' if ok or not info else '  -> %s' % str(info)[:600]))
    if not ok:
        FEHLER.append(text)


def png(*bloecke):
    def chunk(art, d):
        return struct.pack('>I', len(d)) + art + d + struct.pack('>I', zlib.crc32(art + d))
    kopf = chunk(b'IHDR', struct.pack('>IIBBBBB', 1, 1, 8, 2, 0, 0, 0))
    return (b'\x89PNG\r\n\x1a\n' + kopf + b''.join(chunk(a, d) for a, d in bloecke)
            + chunk(b'IDAT', zlib.compress(b'\x00\x00\x00\x00')) + chunk(b'IEND', b''))


def tiff(eintraege):
    """Kleiner TIFF-Block (Little Endian) mit IFD0: [(Tag, Typ, Daten)]."""
    n = len(eintraege)
    daten_start = 8 + 2 + 12 * n + 4
    ifd, extra = b'', b''
    for tag, typ, d in eintraege:
        if len(d) <= 4:
            ifd += struct.pack('<HHI', tag, typ, len(d)) + d.ljust(4, b'\x00')
        else:
            ifd += struct.pack('<HHII', tag, typ, len(d), daten_start + len(extra))
            extra += d
    return b'II*\x00' + struct.pack('<I', 8) + struct.pack('<H', n) + ifd + b'\x00\x00\x00\x00' + extra


def jpeg(*segmente):
    out = b'\xff\xd8'
    for marke, d in segmente:
        out += bytes([0xFF, marke]) + struct.pack('>H', len(d) + 2) + d
    return out + b'\xff\xda\x00\x02' + b'\x00' * 8 + b'\xff\xd9'


def main():
    pd = modul()
    print('Mail-Adressen')
    f, _ = pd.text_funde('Von: Lea <lea' + AT + 'firma-xy.de>')
    pruefe(len(f) == 1, 'erfundene Firmenadresse ohne example-Domain ist ein Fehler', f)
    for ok in ('kai' + AT + 'example.org', 'name.vorname' + AT + 'schule.de', 'noreply' + AT + 'github.com',
               'x' + AT + 'betrieb.example', 'a' + AT + 'b.invalid'):
        f, _ = pd.text_funde('Kontakt: ' + ok)
        pruefe(not f, 'erlaubt: %s' % ok, f)
    f, _ = pd.text_funde('"Copyright (c) 2017, Chris <chris' + AT + 'mail.com>"')
    pruefe(not f, 'Lizenzvermerk davor: erlaubt', f)
    f, _ = pd.text_funde('"text": ["AJ <aj' + AT + 'cool.com>"], "license": "Apache 2.0"')
    pruefe(not f, 'Lizenzvermerk danach: erlaubt', f)

    print('Telefon und Geburtsdatum (Warnungen)')
    f, w = pd.text_funde(TEL + '. 0911 4711-22, geb. am 03.04.2008')
    pruefe(not f and len(w) == 2, 'echte Telefonnummer und Geburtsdatum sind Warnungen, keine Fehler', (f, w))
    _, w = pd.text_funde(TEL + '.: 0000 000000, ' + TEL + 'efon 0123 456789, Geburtsdatum: TT.MM.JJJJ')
    pruefe(not w, 'Platzhalter sind keine Treffer', w)

    print('Bilder')
    pruefe(pd.bild_funde(png()) == [], 'PNG ohne Metadaten: sauber')
    pruefe(pd.bild_funde(png((b'tEXt', b'Software\x00Inkscape'))) == [], 'PNG mit Software-Angabe: sauber')
    pruefe(any('Max Muster' in x for x in pd.bild_funde(png((b'tEXt', b'Author\x00Max Muster')))), 'PNG-Text mit Autor: Fund')
    xmp_prog = b'XML:com.adobe.xmp\x00\x00\x00\x00\x00<dc:creator><rdf:Seq><rdf:li>Autodesk Inventor Professional 2025' \
               b'</rdf:li></rdf:Seq></dc:creator>'
    pruefe(pd.bild_funde(png((b'iTXt', xmp_prog))) == [], 'XMP mit Programm als dc:creator: sauber')
    xmp_name = xmp_prog.replace(b'Autodesk Inventor Professional 2025', b'Erika Beispiel')
    pruefe(any('Erika Beispiel' in x for x in pd.bild_funde(png((b'iTXt', xmp_name)))), 'XMP mit Personenname: Fund')
    exif_gps = b'Exif\x00\x00' + tiff([(0x8825, 4, struct.pack('<I', 0))])
    pruefe('GPS-Daten' in pd.bild_funde(jpeg((0xE1, exif_gps))), 'JPEG mit GPS: Fund')
    exif_artist = b'Exif\x00\x00' + tiff([(0x013B, 2, b'Max Muster\x00')])
    pruefe(any('Max Muster' in x for x in pd.bild_funde(jpeg((0xE1, exif_artist)))), 'JPEG mit Artist: Fund')
    exif_prog = b'Exif\x00\x00' + tiff([(0x013B, 2, b'Microsoft Windows\x00')])
    pruefe(pd.bild_funde(jpeg((0xE1, exif_prog))) == [], 'JPEG mit Programm als Artist: sauber')
    iptc = b'Photoshop 3.0\x008BIM\x04\x04\x00\x00\x00\x00\x00\x10' + b'\x1c\x02\x50' + struct.pack('>H', 9) + b'Max Huber'
    pruefe(any('Max Huber' in x for x in pd.bild_funde(jpeg((0xED, iptc)))), 'JPEG mit IPTC By-line: Fund')
    eingebettet = 'data:image/png;base64,' + base64.b64encode(png((b'tEXt', b'Author\x00Max Muster'))).decode()
    f, _ = pd.text_funde('<img src="%s" alt="x">' % eingebettet)
    pruefe(len(f) == 1, 'eingebettetes Bild mit Autor in einer Seite: Fehler', f)
    f, _ = pd.text_funde('data:image/png;base64,iVBOR')
    pruefe(not f, 'Bruchstück einer Bildadresse: kein Fehler', f)

    print('Bereinigen und pruefen()')
    tmp = tempfile.mkdtemp(prefix='personendaten-test-')
    try:
        os.makedirs(os.path.join(tmp, 'Unterricht', 'bilder'))
        rel_j, rel_p = 'Unterricht/bilder/foto.jpg', 'Unterricht/bilder/bild.png'
        icc = (0xE2, b'ICC_PROFILE\x00\x01\x01' + b'\x00' * 20)
        with open(os.path.join(tmp, rel_j), 'wb') as fh:
            fh.write(jpeg(icc, (0xE1, exif_gps), (0xED, iptc), (0xFE, b'Kommentar')))
        with open(os.path.join(tmp, rel_p), 'wb') as fh:
            fh.write(png((b'tEXt', b'Author\x00Max Muster'), (b'tIME', b'\x07\xea\x0c\x05\x0c\x00\x00')))
        with open(os.path.join(tmp, 'Unterricht', 'index.html'), 'w', encoding='utf-8') as fh:
            fh.write('<p>Schreibe an lea' + AT + 'firma-xy.de. ' + TEL + '. 0911 4711-22</p>')
        f, w = pd.pruefen(tmp, [rel_j, rel_p, 'Unterricht/index.html', 'fehlt.html'])
        pruefe(len([x for x in f if x.startswith(rel_j)]) == 2 and any(x.startswith(rel_p) for x in f)
               and any(x.startswith('Unterricht/index.html') for x in f) and len(w) == 1,
               'pruefen(): Fehler für Bilder und Seite, Warnung für die Telefonnummer, fehlende Datei ohne Meldung', (f, w))
        pruefe(all('datenschutz.md' in x for x in f + w), 'jede Meldung verweist auf datenschutz.md')
        pruefe(pd.bereinigen(os.path.join(tmp, rel_j)) and pd.bereinigen(os.path.join(tmp, rel_p)), 'bereinigen ändert beide Bilder')
        with open(os.path.join(tmp, rel_j), 'rb') as fh:
            j = fh.read()
        pruefe(pd.bild_funde(j) == [] and b'ICC_PROFILE' in j and b'Kommentar' not in j and j.endswith(b'\xff\xd9'),
               'JPEG danach sauber, Farbprofil und Bilddaten erhalten')
        with open(os.path.join(tmp, rel_p), 'rb') as fh:
            p = fh.read()
        pruefe(pd.bild_funde(p) == [] and b'tIME' not in p and b'IDAT' in p, 'PNG danach sauber, Bilddaten erhalten')
        pruefe(not pd.bereinigen(os.path.join(tmp, rel_p)), 'zweites Bereinigen ändert nichts')
        f, _ = pd.pruefen(tmp, ['.agents/spiegel/sperrliste.txt', '.agents/gemeinsam/scripts/personendaten.test.py'])
        pruefe(f == [], 'Sperrliste des Spiegels und dieser Test werden nicht geprüft', f)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    print('%s: %d Fehler' % ('BESTANDEN' if not FEHLER else 'NICHT BESTANDEN', len(FEHLER)))
    return 1 if FEHLER else 0


if __name__ == '__main__':
    sys.exit(main())
