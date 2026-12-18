  /* ---------- PDF-Datei schreiben (ohne fremde Bibliothek; Blätter erfassen: 85b, Ablauf und Knöpfe: 85c) ---------- */
  /* Schrift: die Grundschriften jedes PDF-Programms (Helvetica, fett, kursiv; Courier), Text in WinAnsi (Umlaute, ß, €, „“, –).
     Zeichen außerhalb (Emoji, griechische Buchstaben) zeichnet 85b als kleines Bild. Bilder: JPEG (Fotos) oder RGB mit Alphamaske
     (Zeichnungen, Text als Bild), mit Flate gepackt, wo der Browser CompressionStream kennt. */
  var PDF_W = 595.28, PDF_H = 841.89;   /* A4 in pt */
  var PDF_ANSI = { 8364: 128, 8218: 130, 402: 131, 8222: 132, 8230: 133, 8224: 134, 8225: 135, 710: 136, 8240: 137, 352: 138, 8249: 139, 338: 140, 381: 142,
                   8216: 145, 8217: 146, 8220: 147, 8221: 148, 8226: 149, 8211: 150, 8212: 151, 732: 152, 8482: 153, 353: 154, 8250: 155, 339: 156, 382: 158, 376: 159 };
  /* gleichwertige Zeichen, die WinAnsi kennt; Steuer- und Breitenzeichen fallen weg */
  function pdfNorm(s) {
    return s.replace(/[−‐‑]/g, '-').replace(/[      ]/g, ' ').replace(/[­​‌‍⁠︎️]/g, '');
  }
  function pdfCode(ch) { var c = ch.charCodeAt(0); return (c >= 32 && c < 127) || (c >= 160 && c <= 255) ? c : (PDF_ANSI[c] || -1); }
  function pdfDarstellbar(s) { for (var i = 0; i < s.length; i++) if (pdfCode(s[i]) < 0) return false; return true; }
  /* Text als PDF-String: alles über 126 als Oktalzeichen, die Datei bleibt reines ASCII */
  function pdfStr(s) {
    var o = '(';
    for (var i = 0; i < s.length; i++) {
      var c = pdfCode(s[i]);
      if (c < 0) c = 63;
      o += c === 40 || c === 41 || c === 92 ? '\\' + String.fromCharCode(c) : c > 126 ? '\\' + ('00' + c.toString(8)).slice(-3) : String.fromCharCode(c);
    }
    return o + ')';
  }
  function pdfZ(n) { return (Math.round(n * 100) / 100).toString(); }
  /* Breiten der Grundschrift: Arial hat dieselben Maße wie Helvetica (Liberation Sans unter Linux ebenso) */
  var pdfMessCtx = null, pdfBreiten = {};
  function pdfBreite(text, fett, kursiv, mono) {
    if (!pdfMessCtx) pdfMessCtx = document.createElement('canvas').getContext('2d');
    var f = (kursiv ? 'italic ' : '') + (fett ? 'bold ' : '') + '100px ' + (mono ? '"Courier New", Courier, "Liberation Mono", monospace' : 'Arial, Helvetica, "Liberation Sans", sans-serif');
    var key = f + '|' + text;
    if (!(key in pdfBreiten)) { pdfMessCtx.font = f; pdfBreiten[key] = pdfMessCtx.measureText(text).width / 100; }
    return pdfBreiten[key];
  }
  function pdfSchriftName(fett, kursiv, mono) {
    if (mono) return fett ? 'F6' : 'F5';
    return fett ? (kursiv ? 'F4' : 'F2') : (kursiv ? 'F3' : 'F1');
  }
  var PDF_SCHRIFTEN = { F1: 'Helvetica', F2: 'Helvetica-Bold', F3: 'Helvetica-Oblique', F4: 'Helvetica-BoldOblique', F5: 'Courier', F6: 'Courier-Bold' };

  function PdfDatei(titel) { this.titel = titel || ''; this.seiten = []; this.bilder = []; this.bildKey = {}; }
  PdfDatei.prototype.seite = function () { var s = { ops: [], bilder: {} }; this.seiten.push(s); return s; };
  /* Bild ablegen: { w, h, jpeg: Uint8Array } oder { w, h, rgb: Uint8Array, alpha: Uint8Array|null }; key: dasselbe Bild nur einmal */
  PdfDatei.prototype.bild = function (b, key) {
    if (key && this.bildKey[key]) return this.bildKey[key];
    b.name = 'Im' + (this.bilder.length + 1); this.bilder.push(b);
    if (key) this.bildKey[key] = b.name;
    return b.name;
  };

  /* Zeichenbefehle einer Seite (Koordinaten in pt, Ursprung unten links) */
  var pdfFarbCache = {};
  function pdfFarbe(c) {   /* CSS-Farbe -> [r, g, b] 0..1, Deckkraft auf Weiß gemischt; null = unsichtbar */
    if (!c || c === 'transparent') return null;
    if (c in pdfFarbCache) return pdfFarbCache[c];
    var m = /^rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[,/ ]+([\d.]+%?))?\)$/.exec(c), v;
    if (m) v = [+m[1], +m[2], +m[3], m[4] == null ? 1 : (/%$/.test(m[4]) ? parseFloat(m[4]) / 100 : +m[4])];
    else {   /* color(srgb …), oklch(…), color-mix(…): der Browser rechnet um (ein Pixel malen und lesen) */
      try {
        var cv = document.createElement('canvas'); cv.width = cv.height = 1;
        var g = cv.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 1, 1);
        var d = g.getImageData(0, 0, 1, 1).data; v = [d[0], d[1], d[2], d[3] / 255];
      } catch (e) { v = [0, 0, 0, 1]; }
    }
    var a = v[3];
    return (pdfFarbCache[c] = a <= 0.02 ? null : [v[0], v[1], v[2]].map(function (x) { return (a * x + (1 - a) * 255) / 255; }));
  }
  function pdfRgb(f) { return f.map(function (v) { return pdfZ(v); }).join(' '); }
  function pdfPfadRund(s, x, y, w, h, r) {   /* Rechteck mit runden Ecken (r in pt), y = Unterkante */
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    if (!r) { s.ops.push(pdfZ(x) + ' ' + pdfZ(y) + ' ' + pdfZ(w) + ' ' + pdfZ(h) + ' re'); return; }
    var k = r * 0.5523, o = [];
    o.push(pdfZ(x + r) + ' ' + pdfZ(y) + ' m', pdfZ(x + w - r) + ' ' + pdfZ(y) + ' l');
    o.push([x + w - r + k, y, x + w, y + r - k, x + w, y + r].map(pdfZ).join(' ') + ' c', pdfZ(x + w) + ' ' + pdfZ(y + h - r) + ' l');
    o.push([x + w, y + h - r + k, x + w - r + k, y + h, x + w - r, y + h].map(pdfZ).join(' ') + ' c', pdfZ(x + r) + ' ' + pdfZ(y + h) + ' l');
    o.push([x + r - k, y + h, x, y + h - r + k, x, y + h - r].map(pdfZ).join(' ') + ' c', pdfZ(x) + ' ' + pdfZ(y + r) + ' l');
    o.push([x, y + r - k, x + r - k, y, x + r, y].map(pdfZ).join(' ') + ' c h');
    s.ops.push(o.join('\n'));
  }
  function pdfFlaeche(s, x, y, w, h, r, farbe) { if (!farbe || w <= 0 || h <= 0) return; s.ops.push(pdfRgb(farbe) + ' rg'); pdfPfadRund(s, x, y, w, h, r); s.ops.push('f'); }
  function pdfRahmen(s, x, y, w, h, r, farbe, dicke, strich) {
    if (!farbe || dicke <= 0) return;
    s.ops.push('q ' + pdfRgb(farbe) + ' RG ' + pdfZ(dicke) + ' w ' + (strich || '[] 0') + ' d');
    pdfPfadRund(s, x + dicke / 2, y + dicke / 2, w - dicke, h - dicke, Math.max(0, r - dicke / 2));
    s.ops.push('S Q');
  }
  function pdfLinie(s, x1, y1, x2, y2, farbe, dicke, strich) {
    if (!farbe || dicke <= 0) return;
    s.ops.push('q ' + pdfRgb(farbe) + ' RG ' + pdfZ(dicke) + ' w ' + (strich || '[] 0') + ' d ' + pdfZ(x1) + ' ' + pdfZ(y1) + ' m ' + pdfZ(x2) + ' ' + pdfZ(y2) + ' l S Q');
  }
  /* Text an Grundlinie (x, y); breite: gemessene Breite in pt, die Schrift wird waagrecht darauf gestaucht oder gedehnt */
  function pdfText(s, text, x, y, groesse, farbe, fett, kursiv, mono, breite) {
    if (!text || !farbe || groesse <= 0) return;
    var nat = pdfBreite(text, fett, kursiv, mono) * groesse, tz = breite && nat > 0 ? Math.max(60, Math.min(140, breite / nat * 100)) : 100;
    s.ops.push('BT /' + pdfSchriftName(fett, kursiv, mono) + ' ' + pdfZ(groesse) + ' Tf ' + pdfZ(tz) + ' Tz ' + pdfRgb(farbe) + ' rg 1 0 0 1 ' + pdfZ(x) + ' ' + pdfZ(y) + ' Tm ' + pdfStr(text) + ' Tj ET');
  }
  function pdfBildZeichnen(s, name, x, y, w, h) { s.bilder[name] = true; s.ops.push('q ' + pdfZ(w) + ' 0 0 ' + pdfZ(h) + ' ' + pdfZ(x) + ' ' + pdfZ(y) + ' cm /' + name + ' Do Q'); }

  /* ---------- Datei zusammensetzen ---------- */
  function pdfBytes(s) { var u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255; return u; }
  function pdfPacken(u) {   /* Flate (zlib) über CompressionStream; ohne: ungepackt */
    if (typeof CompressionStream !== 'function' || typeof Response !== 'function') return Promise.resolve(null);
    try {
      return new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()
        .then(function (b) { return new Uint8Array(b); }, function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  }
  /* Ergebnis: Promise mit Uint8Array der fertigen PDF-Datei */
  PdfDatei.prototype.erzeugen = function () {
    var self = this, strom = [];   /* alle Datenströme (Seiteninhalt, Bilder, Masken) erst packen */
    self.seiten.forEach(function (s) { strom.push({ u: pdfBytes(s.ops.join('\n')) }); });
    self.bilder.forEach(function (b) {
      if (b.jpeg) strom.push({ u: b.jpeg, roh: true });
      else { strom.push({ u: b.rgb }); if (b.alpha) strom.push({ u: b.alpha }); }
    });
    return Promise.all(strom.map(function (x) { return x.roh ? Promise.resolve(null) : pdfPacken(x.u); })).then(function (gepackt) {
      gepackt.forEach(function (g, i) { if (g) { strom[i].u = g; strom[i].flate = true; } });
      return self.schreiben(strom);
    });
  };
  PdfDatei.prototype.schreiben = function (strom) {
    var teile = [], laenge = 0, offs = [], self = this;
    function rein(x) { var u = typeof x === 'string' ? pdfBytes(x) : x; teile.push(u); laenge += u.length; }
    function obj(nr, kopf, daten) {
      offs[nr] = laenge;
      rein(nr + ' 0 obj\n' + kopf + (daten ? '\nstream\n' : '\nendobj\n'));
      if (daten) { rein(daten); rein('\nendstream\nendobj\n'); }
    }
    /* Nummern: 1 Katalog, 2 Seitenbaum, 3 Angaben, dann Schriften, Bilder (mit Maske), je Seite Seite + Inhalt */
    var nr = 4, schriftNr = {}, bildNr = {}, si = self.seiten.length;
    Object.keys(PDF_SCHRIFTEN).forEach(function (k) { schriftNr[k] = nr++; });
    self.bilder.forEach(function (b) { bildNr[b.name] = nr; nr += b.alpha ? 2 : 1; });
    var seitenNr = self.seiten.map(function () { var n = nr; nr += 2; return n; });
    rein('%PDF-1.4\n%âãÏÓ\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Count ' + seitenNr.length + ' /Kids [' + seitenNr.map(function (n) { return n + ' 0 R'; }).join(' ') + '] >>');
    var d = new Date(), z2 = function (n) { return ('0' + n).slice(-2); };
    obj(3, '<< /Title ' + pdfStr(pdfNorm(self.titel)) + ' /Producer (Standardvorlage) /CreationDate (D:' + d.getFullYear() + z2(d.getMonth() + 1) + z2(d.getDate()) + z2(d.getHours()) + z2(d.getMinutes()) + z2(d.getSeconds()) + ') >>');
    Object.keys(PDF_SCHRIFTEN).forEach(function (k) {
      obj(schriftNr[k], '<< /Type /Font /Subtype /Type1 /BaseFont /' + PDF_SCHRIFTEN[k] + ' /Encoding /WinAnsiEncoding >>');
    });
    var bi = si;   /* Datenströme der Bilder folgen auf die der Seiten */
    self.bilder.forEach(function (b) {
      var n = bildNr[b.name], kopf = '/Type /XObject /Subtype /Image /Width ' + b.w + ' /Height ' + b.h + ' /BitsPerComponent 8';
      if (b.jpeg) { var j = strom[bi++]; obj(n, '<< ' + kopf + ' /ColorSpace /DeviceRGB /Filter /DCTDecode /Length ' + j.u.length + ' >>', j.u); return; }
      var r = strom[bi++], a = b.alpha ? strom[bi++] : null;
      obj(n, '<< ' + kopf + ' /ColorSpace /DeviceRGB' + (r.flate ? ' /Filter /FlateDecode' : '') + (a ? ' /SMask ' + (n + 1) + ' 0 R' : '') + ' /Length ' + r.u.length + ' >>', r.u);
      if (a) obj(n + 1, '<< ' + kopf + ' /ColorSpace /DeviceGray' + (a.flate ? ' /Filter /FlateDecode' : '') + ' /Length ' + a.u.length + ' >>', a.u);
    });
    self.seiten.forEach(function (s, i) {
      var n = seitenNr[i], c = strom[i];
      var fonts = Object.keys(PDF_SCHRIFTEN).map(function (k) { return '/' + k + ' ' + schriftNr[k] + ' 0 R'; }).join(' ');
      var xo = Object.keys(s.bilder).map(function (k) { return '/' + k + ' ' + bildNr[k] + ' 0 R'; }).join(' ');
      obj(n, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pdfZ(PDF_W) + ' ' + pdfZ(PDF_H) + '] /Resources << /Font << ' + fonts + ' >>' +
             (xo ? ' /XObject << ' + xo + ' >>' : '') + ' >> /Contents ' + (n + 1) + ' 0 R >>');
      obj(n + 1, '<< /Length ' + c.u.length + (c.flate ? ' /Filter /FlateDecode' : '') + ' >>', c.u);
    });
    var xref = laenge, zeilen = ['xref', '0 ' + nr, '0000000000 65535 f '];
    for (var k = 1; k < nr; k++) zeilen.push(('000000000' + (offs[k] || 0)).slice(-10) + ' 00000 n ');
    rein(zeilen.join('\n') + '\ntrailer\n<< /Size ' + nr + ' /Root 1 0 R /Info 3 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    var aus = new Uint8Array(laenge), p = 0;
    teile.forEach(function (u) { aus.set(u, p); p += u.length; });
    return aus;
  };
