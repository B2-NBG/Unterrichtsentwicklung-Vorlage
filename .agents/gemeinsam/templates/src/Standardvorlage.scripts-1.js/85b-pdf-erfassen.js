  /* ---------- PDF: ein A4-Blatt der Druckvorschau erfassen (Text bleibt Text, dazu Flächen, Rahmen, Bilder) ---------- */
  /* Gelesen wird, was der Browser schon gesetzt hat: Lage jedes Worts (Range), Farben, Rahmen. Die Datei sieht darum aus wie die
     Druckvorschau, ohne eigene Satzregeln. ::before/::after (Punkte, Niveau-Punkte, Hinweise) werden vorher zu echten Elementen,
     Listenpunkte zeichnet pdfMarke. Grafiken (SVG, Canvas) und Zeichen ohne WinAnsi werden Bilder mit etwa 200 dpi. */
  var PDF_WEG = '.a4-cut, script, style, template, noscript, .pdf-weg';
  var PDF_FLATE = typeof CompressionStream === 'function';
  var PDF_SVG_STIL = ['fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-dashoffset', 'stroke-linecap',
                      'stroke-linejoin', 'opacity', 'font-family', 'font-size', 'font-weight', 'font-style', 'text-anchor', 'dominant-baseline', 'visibility', 'display', 'color'];
  var pdfProben = {};
  var PDF_KREUZ = [[1.3, 2, 3.5, 3, 5.2, 6.4, 8.8, 8.9], [7.3, 1.5, 7.8, 1.1, 8.5, 1, 8.6, 1.5, 6.9, 3.6, 4.2, 6.3, 1.6, 9]];   /* angekreuzt: X wie von Hand (Start, dann je 2 Stützpunkte und Ende) */
  /* Maße der Schrift bei 100 px: Höhe des Textkastens je px Schriftgröße und Lage der Grundlinie darin */
  function pdfMetrik(cs) {
    var key = cs.fontFamily + '|' + cs.fontWeight + '|' + cs.fontStyle;
    if (pdfProben[key]) return pdfProben[key];
    var d = document.createElement('div'), t = document.createElement('span'), b = document.createElement('span');
    d.style.cssText = 'position:absolute;left:-9999px;top:0;line-height:normal;white-space:nowrap;font-size:100px';
    d.style.fontFamily = cs.fontFamily; d.style.fontWeight = cs.fontWeight; d.style.fontStyle = cs.fontStyle;
    t.textContent = 'Hxg'; b.style.cssText = 'display:inline-block;width:1px;height:0;vertical-align:baseline';
    d.appendChild(t); d.appendChild(b); document.body.appendChild(d);
    var rt = t.getBoundingClientRect(), rb = b.getBoundingClientRect(), h = Math.max(1, rt.height);
    d.parentNode.removeChild(d);
    return (pdfProben[key] = { asc: (rb.bottom - rt.top) / h, hoehe: h / 100 });
  }
  function pdfStil(cs) {
    return { fett: parseInt(cs.fontWeight, 10) >= 600 || cs.fontWeight === 'bold', kursiv: /italic|oblique/.test(cs.fontStyle), mono: /mono|courier|consolas/i.test(cs.fontFamily) };
  }
  function pdfMass(el, r) { return el.offsetWidth ? r.width / el.offsetWidth : 1; }   /* CSS-px -> sichtbare px (Zoom der Vorschau, zoom der Blöcke) */
  function pdfB64(b64) { var s = atob(b64), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }

  /* Canvas als Bild ablegen: Fotos als JPEG, sonst RGB mit Alphamaske (gepackt), ohne Packen auch Grafiken als JPEG */
  function pdfRaster(ctx, c, art, key) {
    var b;
    if (art === 'foto' || (art !== 'text' && !PDF_FLATE)) {
      b = { w: c.width, h: c.height, jpeg: pdfB64(c.toDataURL('image/jpeg', 0.88).split(',')[1]) };
    } else {
      var d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, n = c.width * c.height, rgb = new Uint8Array(n * 3), a = new Uint8Array(n), voll = true;
      for (var i = 0; i < n; i++) { rgb[i * 3] = d[i * 4]; rgb[i * 3 + 1] = d[i * 4 + 1]; rgb[i * 3 + 2] = d[i * 4 + 2]; a[i] = d[i * 4 + 3]; if (a[i] !== 255) voll = false; }
      b = { w: c.width, h: c.height, rgb: rgb, alpha: voll ? null : a };
    }
    return ctx.doc.bild(b, key);
  }
  function pdfLeinwand(w, h, weiss) {
    var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
    var g = c.getContext('2d'); if (weiss) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
    return c;
  }
  function pdfBildSetzen(ctx, name, r, platz) {
    var op = 'q ' + pdfZ(r.width * ctx.k) + ' 0 0 ' + pdfZ(r.height * ctx.k) + ' ' + pdfZ(ctx.X(r.left)) + ' ' + pdfZ(ctx.Y(r.bottom)) + ' cm /' + name + ' Do Q';
    ctx.s.bilder[name] = true;
    if (platz == null) ctx.s.ops.push(op); else ctx.s.ops[platz] = op;
  }
  /* Text mit Zeichen außerhalb von WinAnsi (Emoji, Formelzeichen) als Bild in der Lage des Worts */
  function pdfTextBild(ctx, t, r, cs, m) {
    var z = ctx.dpp, c = pdfLeinwand(r.width * z + 2, r.height * z + 2, false), g = c.getContext('2d');
    g.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + (r.height / m.hoehe * z) + 'px ' + cs.fontFamily;
    g.fillStyle = cs.color; g.textBaseline = 'alphabetic';
    g.fillText(t, 1, 1 + m.asc * r.height * z);
    pdfBildSetzen(ctx, pdfRaster(ctx, c, 'text'), { left: r.left - 1 / z, top: r.top - 1 / z, width: c.width / z, height: c.height / z, bottom: r.top - 1 / z + c.height / z });
  }
  function pdfWort(ctx, text, r, cs, st, m, farbe) {
    var tf = cs.textTransform, t = tf === 'uppercase' ? text.toUpperCase() : tf === 'lowercase' ? text.toLowerCase() : tf === 'capitalize' ? text.charAt(0).toUpperCase() + text.slice(1) : text;
    t = pdfNorm(t);
    if (!t || r.width < 0.3 || r.height < 0.3 || r.bottom < ctx.oben || r.top > ctx.unten) return;
    if (!pdfDarstellbar(t)) { pdfTextBild(ctx, t, r, cs, m); return; }
    pdfText(ctx.s, t, ctx.X(r.left), ctx.Y(r.top + m.asc * r.height), r.height / m.hoehe * ctx.k, farbe, st.fett, st.kursiv, st.mono, r.width * ctx.k);
    if (/underline/.test(cs.textDecorationLine || cs.textDecoration)) pdfLinie(ctx.s, ctx.X(r.left), ctx.Y(r.bottom - r.height * 0.12), ctx.X(r.right), ctx.Y(r.bottom - r.height * 0.12), farbe, Math.max(0.4, r.height * ctx.k * 0.06));
  }
  function pdfTextKnoten(ctx, n) {
    var el = n.parentElement, cs = getComputedStyle(el), farbe = pdfFarbe(cs.color);
    if (cs.visibility !== 'visible' || !farbe || !/\S/.test(n.data)) return;
    var st = pdfStil(cs), m = pdfMetrik(cs), rx = /\S+/g, w, rg = document.createRange();
    while ((w = rx.exec(n.data))) {
      rg.setStart(n, w.index); rg.setEnd(n, w.index + w[0].length);
      var rs = rg.getClientRects();
      if (rs.length === 1) { pdfWort(ctx, w[0], rs[0], cs, st, m, farbe); continue; }
      if (!rs.length) continue;
      /* Wort über zwei Zeilen (Silbentrennung, Umbruch in langen Wörtern): Zeichen nach Zeilen sammeln */
      var stueck = '', box = null;
      for (var i = 0; i < w[0].length; i++) {
        rg.setStart(n, w.index + i); rg.setEnd(n, w.index + i + 1);
        var rc = rg.getClientRects()[0];
        if (!rc) continue;
        if (box && Math.abs(rc.top - box.top) > rc.height / 2) { pdfWort(ctx, stueck, box, cs, st, m, farbe); stueck = ''; box = null; }
        stueck += w[0][i];
        box = box ? { left: box.left, top: box.top, right: rc.right, bottom: Math.max(box.bottom, rc.bottom), width: rc.right - box.left, height: box.height } :
                    { left: rc.left, top: rc.top, right: rc.right, bottom: rc.bottom, width: rc.width, height: rc.height };
      }
      if (box) pdfWort(ctx, stueck, box, cs, st, m, farbe);
    }
  }

  /* Fläche und Rahmen eines Elements */
  function pdfKasten(ctx, el, cs, r) {
    if (r.width < 0.3 || r.height < 0.3) return;
    var q = pdfMass(el, r) * ctx.k, x = ctx.X(r.left), y = ctx.Y(r.bottom), w = r.width * ctx.k, h = r.height * ctx.k;
    var rad = /%$/.test(cs.borderTopLeftRadius) ? Math.min(w, h) * parseFloat(cs.borderTopLeftRadius) / 100 : (parseFloat(cs.borderTopLeftRadius) || 0) * q;
    var maske = /url\("((?:[^"\\]|\\.)*)"\)/.exec(cs.webkitMaskImage || cs.maskImage || '');
    if (maske) pdfMaske(ctx, r, maske[1].replace(/\\(.)/g, '$1'), pdfFarbe(cs.backgroundColor));   /* Symbol: Fläche in Form der Maske */
    else pdfFlaeche(ctx.s, x, y, w, h, rad, pdfFarbe(cs.backgroundColor));
    var seiten = ['Top', 'Right', 'Bottom', 'Left'].map(function (S) {
      var st = cs['border' + S + 'Style'], bw = (parseFloat(cs['border' + S + 'Width']) || 0) * q;
      return { b: st === 'none' || st === 'hidden' ? 0 : bw, f: pdfFarbe(cs['border' + S + 'Color']), st: st, key: st + bw.toFixed(2) + cs['border' + S + 'Color'] };
    });
    var strich = function (sd) { return sd.st === 'dashed' ? '[' + pdfZ(sd.b * 3) + ' ' + pdfZ(sd.b * 2) + '] 0' : sd.st === 'dotted' ? '[' + pdfZ(sd.b) + ' ' + pdfZ(sd.b * 1.5) + '] 0' : null; };
    if (seiten.every(function (sd) { return sd.key === seiten[0].key; })) {
      if (seiten[0].b > 0) pdfRahmen(ctx.s, x, y, w, h, rad, seiten[0].f, seiten[0].b, strich(seiten[0]));
      return;
    }
    var o = seiten[0], re = seiten[1], u = seiten[2], li = seiten[3];
    if (o.b > 0) pdfLinie(ctx.s, x, y + h - o.b / 2, x + w, y + h - o.b / 2, o.f, o.b, strich(o));
    if (u.b > 0) pdfLinie(ctx.s, x, y + u.b / 2, x + w, y + u.b / 2, u.f, u.b, strich(u));
    if (li.b > 0) pdfLinie(ctx.s, x + li.b / 2, y, x + li.b / 2, y + h, li.f, li.b, strich(li));
    if (re.b > 0) pdfLinie(ctx.s, x + w - re.b / 2, y, x + w - re.b / 2, y + h, re.f, re.b, strich(re));
  }
  /* Symbol mit CSS-Maske (mask: url(…) center/contain): Maskenbild einpassen und in der Hintergrundfarbe füllen */
  function pdfMaske(ctx, r, url, farbe) {
    if (!farbe || r.width < 0.5 || r.height < 0.5) return;
    var platz = ctx.s.ops.push('') - 1, box = { left: r.left, top: r.top, width: r.width, height: r.height, bottom: r.bottom }, rgb = farbe.map(function (v) { return Math.round(v * 255); });
    var vb = /viewBox=['"]?\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(/^data:/.test(url) ? decodeURIComponent(url) : '');
    ctx.warten.push(new Promise(function (fertig) {
      var im = new Image();
      im.onload = function () {
        try {
          var c = pdfLeinwand(box.width * ctx.dpp, box.height * ctx.dpp, false), g = c.getContext('2d');
          var iw = vb ? +vb[1] : (im.naturalWidth || 1), ih = vb ? +vb[2] : (im.naturalHeight || 1), f = Math.min(c.width / iw, c.height / ih);
          g.drawImage(im, (c.width - iw * f) / 2, (c.height - ih * f) / 2, iw * f, ih * f);
          g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgb(' + rgb.join(',') + ')'; g.fillRect(0, 0, c.width, c.height);
          pdfBildSetzen(ctx, pdfRaster(ctx, c, 'text', url + '|' + rgb.join(',') + '|' + c.width + 'x' + c.height), box, platz);
        } catch (e) { /* Symbol fehlt, Rest bleibt */ }
        fertig();
      };
      im.onerror = function () { fertig(); };
      im.src = url;
    }));
  }
  /* Bild oder Canvas; ein fremdes Bild (gesperrter Canvas) wird ein grauer Kasten */
  function pdfBild(ctx, el, r) {
    if (el.tagName === 'IMG' && (!el.complete || !el.naturalWidth)) return;
    var nw = el.tagName === 'IMG' ? el.naturalWidth : el.width;
    var src = el.tagName === 'IMG' ? (el.currentSrc || el.src) : '', foto = /\.jpe?g(\?|#|$)|^data:image\/jpe?g/i.test(src);
    var z = Math.min(ctx.dpp, Math.max(1, nw / Math.max(1, r.width))), c = pdfLeinwand(r.width * z, r.height * z, foto || !PDF_FLATE);
    try {
      c.getContext('2d').drawImage(el, 0, 0, c.width, c.height);
      pdfBildSetzen(ctx, pdfRaster(ctx, c, foto ? 'foto' : 'grafik', src ? src + '|' + c.width + 'x' + c.height : null), r);
    } catch (e) {
      pdfFlaeche(ctx.s, ctx.X(r.left), ctx.Y(r.bottom), r.width * ctx.k, r.height * ctx.k, 0, [0.93, 0.93, 0.93]);
    }
  }
  /* Inline-SVG: Stile aus der Seite übernehmen, als Bild laden und rastern (Platz in der Zeichenfolge wird freigehalten) */
  function pdfSvg(ctx, el, r) {
    if (r.width < 0.5 || r.height < 0.5) return;
    var k = el.cloneNode(true), orig = [el].concat($$('*', el)), kop = [k].concat($$('*', k));
    orig.forEach(function (o, i) { var cs = getComputedStyle(o), s = kop[i].style; PDF_SVG_STIL.forEach(function (p) { s.setProperty(p, cs.getPropertyValue(p)); }); });
    var cw = el.clientWidth || r.width, ch = el.clientHeight || r.height;
    k.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); k.setAttribute('width', cw); k.setAttribute('height', ch);
    if (!k.getAttribute('viewBox')) k.setAttribute('viewBox', '0 0 ' + cw + ' ' + ch);
    k.style.removeProperty('display');
    var platz = ctx.s.ops.push('') - 1, box = { left: r.left, top: r.top, width: r.width, height: r.height, bottom: r.bottom };
    ctx.warten.push(new Promise(function (fertig) {
      var im = new Image();
      im.onload = function () {
        try {
          var c = pdfLeinwand(box.width * ctx.dpp, box.height * ctx.dpp, !PDF_FLATE);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          pdfBildSetzen(ctx, pdfRaster(ctx, c, 'grafik'), box, platz);
        } catch (e) { /* Grafik fehlt, Rest bleibt */ }
        fertig();
      };
      im.onerror = function () { fertig(); };
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(k));
    }));
  }
  /* Eingabefeld: Wert in der Schrift des Felds; Kästchen und Optionsfeld gezeichnet */
  function pdfFeld(ctx, el, cs, r) {
    var t = (el.type || 'text').toLowerCase(), q = pdfMass(el, r), s = ctx.s;
    if (t === 'checkbox' || t === 'radio') {
      if (cs.appearance === 'none' || cs.webkitAppearance === 'none') {   /* eigene Gestaltung: Rahmen zeichnet pdfKasten, angekreuzt ein Kreuz darin (55-a4-vorschau.css) */
        if (el.checked) {   /* X wie von Hand: dieselben zwei Bézier-Striche wie das SVG in 55-a4-vorschau.css (Feld 10 x 10, Kreis auf 80 %) */
          var f = t === 'radio' ? 0.8 : 1, kw = r.width * ctx.k, kh = r.height * ctx.k, x0 = ctx.X(r.left) + kw * (1 - f) / 2, y0 = ctx.Y(r.top) - kh * (1 - f) / 2;
          var P = function (u, v) { return pdfZ(x0 + u * kw * f / 10) + ' ' + pdfZ(y0 - v * kh * f / 10); };
          s.ops.push('q 0 0 0 RG ' + pdfZ(Math.max(0.45, kw * f * 0.105)) + ' w 1 J 1 j ' + PDF_KREUZ.map(function (k) {
            for (var o = P(k[0], k[1]) + ' m', i = 2; i < k.length; i += 6) o += ' ' + P(k[i], k[i + 1]) + ' ' + P(k[i + 2], k[i + 3]) + ' ' + P(k[i + 4], k[i + 5]) + ' c';
            return o + ' S'; }).join(' ') + ' Q');
        }
        return;
      }
      var x = ctx.X(r.left), y = ctx.Y(r.bottom), w = r.width * ctx.k, h = r.height * ctx.k, rund = t === 'radio' ? w / 2 : w * 0.18;
      var akz = pdfFarbe(cs.accentColor && cs.accentColor !== 'auto' ? cs.accentColor : 'rgb(37, 99, 235)');
      if (!el.checked) { pdfFlaeche(s, x, y, w, h, rund, [1, 1, 1]); pdfRahmen(s, x, y, w, h, rund, [0.45, 0.45, 0.45], Math.max(0.6, w * 0.08)); return; }
      pdfFlaeche(s, x, y, w, h, rund, akz);
      if (t === 'radio') { pdfFlaeche(s, x + w * 0.3, y + h * 0.3, w * 0.4, h * 0.4, w * 0.2, [1, 1, 1]); return; }
      s.ops.push('q 1 1 1 RG ' + pdfZ(w * 0.14) + ' w 1 J 1 j ' + pdfZ(x + w * 0.22) + ' ' + pdfZ(y + h * 0.5) + ' m ' + pdfZ(x + w * 0.42) + ' ' + pdfZ(y + h * 0.28) + ' l ' +
                  pdfZ(x + w * 0.78) + ' ' + pdfZ(y + h * 0.72) + ' l S Q');
      return;
    }
    if (/^(hidden|button|submit|reset|range|color|file|image)$/.test(t)) return;
    pdfFeldText(ctx, el.value, cs, r, q);
  }
  function pdfFeldText(ctx, wert, cs, r, q) {
    var farbe = pdfFarbe(cs.color), v = pdfNorm(String(wert || '').replace(/\s+/g, ' ').trim());
    if (!v || !farbe) return;
    var m = pdfMetrik(cs), st = pdfStil(cs), px = parseFloat(cs.fontSize) * q, th = px * m.hoehe;
    var l = r.left + ((parseFloat(cs.borderLeftWidth) || 0) + (parseFloat(cs.paddingLeft) || 0)) * q, rr = r.right - ((parseFloat(cs.borderRightWidth) || 0) + (parseFloat(cs.paddingRight) || 0)) * q;
    var oben = r.top + (r.height - th) / 2, gr = px * ctx.k, breite = pdfBreite(v, st.fett, st.kursiv, st.mono) * gr / ctx.k;
    var x = cs.textAlign === 'center' ? (l + rr - breite) / 2 : /right|end/.test(cs.textAlign) ? rr - breite : l;
    ctx.s.ops.push('q ' + pdfZ(ctx.X(r.left)) + ' ' + pdfZ(ctx.Y(r.bottom)) + ' ' + pdfZ(r.width * ctx.k) + ' ' + pdfZ(r.height * ctx.k) + ' re W n');
    if (pdfDarstellbar(v)) pdfText(ctx.s, v, ctx.X(x), ctx.Y(oben + m.asc * th), gr, farbe, st.fett, st.kursiv, st.mono);
    else pdfTextBild(ctx, v, { left: x, top: oben, width: Math.min(rr - x, breite * 1.3), height: th, right: x + breite, bottom: oben + th }, cs, m);
    ctx.s.ops.push('Q');
  }
  /* Listenpunkt bzw. Nummer links neben der ersten Zeile */
  function pdfMarke(ctx, li, cs, r) {
    var typ = cs.listStyleType, nr = 1, txt;
    if (cs.listStylePosition === 'inside' || typ === 'none') return;
    for (var v = li.previousElementSibling; v; v = v.previousElementSibling) if (v.tagName === 'LI') nr++;
    if (li.parentElement && li.parentElement.tagName === 'OL' && li.parentElement.hasAttribute('start')) nr += (+li.parentElement.getAttribute('start') || 1) - 1;
    if (/^(disc|circle|square)$/.test(typ)) txt = typ === 'circle' ? 'o' : '•';
    else if (/alpha|latin/.test(typ)) txt = String.fromCharCode((/upper/.test(typ) ? 64 : 96) + ((nr - 1) % 26) + 1) + '.';
    else if (/roman/.test(typ)) { txt = ''; [[10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']].forEach(function (p) { while (nr >= p[0]) { txt += p[1]; nr -= p[0]; } }); txt = (/upper/.test(typ) ? txt.toUpperCase() : txt) + '.'; }
    else txt = nr + '.';
    var tw = document.createTreeWalker(li, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { return /\S/.test(n.data) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP; } });
    var n = tw.nextNode(), m = pdfMetrik(cs), st = pdfStil(cs), farbe = pdfFarbe(cs.color), zr = null;
    if (n) { var rg = document.createRange(), i0 = n.data.search(/\S/); rg.setStart(n, i0); rg.setEnd(n, i0 + 1); zr = rg.getClientRects()[0]; }
    var h = zr ? zr.height : parseFloat(cs.fontSize) * pdfMass(li, r) * m.hoehe, oben = zr ? zr.top : r.top, gr = h / m.hoehe * ctx.k;
    var bx = ctx.X(r.left) - pdfBreite(txt, st.fett, st.kursiv, st.mono) * gr - gr * 0.45;
    pdfText(ctx.s, txt, bx, ctx.Y(oben + m.asc * h), gr, farbe, st.fett, st.kursiv, st.mono);
  }

  /* ::before und ::after mit Inhalt zu echten Elementen machen (erst alles lesen, dann ändern) */
  function pdfInhalt(el, wert) {
    if (!wert || wert === 'none' || wert === 'normal') return null;
    var out = '', m, rx = /"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|attr\(\s*([\w-]+)\s*\)|counter\(\s*([\w-]+)[^)]*\)|(open|close)-quote/g;
    while ((m = rx.exec(wert))) {
      if (m[1] != null || m[2] != null) out += (m[1] != null ? m[1] : m[2]).replace(/\\([0-9a-fA-F]{1,6}) ?|\\(.)/g, function (x, hex, c) { return hex ? String.fromCodePoint(parseInt(hex, 16)) : c; });
      else if (m[3]) out += el.getAttribute(m[3]) || '';
      else if (m[4]) { var nr = 1; for (var v = el.previousElementSibling; v; v = v.previousElementSibling) if (v.tagName === el.tagName) nr++; out += nr; }
      else out += m[5] === 'open' ? '„' : '“';
    }
    return out;
  }
  function pdfPseudos(root) {
    var plan = [];
    [root].concat($$('*', root)).forEach(function (el) {
      if (el.namespaceURI !== 'http://www.w3.org/1999/xhtml' || /^(INPUT|IMG|SELECT|TEXTAREA|BR|HR|CANVAS|IFRAME)$/.test(el.tagName) || el.closest(PDF_WEG)) return;
      ['::before', '::after'].forEach(function (p) {
        var ps = getComputedStyle(el, p);
        if (ps.display === 'none') return;
        var t = pdfInhalt(el, ps.content);
        if (t === null) return;
        var st = [];
        for (var i = 0; i < ps.length; i++) if (ps[i] !== 'content') st.push([ps[i], ps.getPropertyValue(ps[i])]);
        plan.push({ el: el, vor: p === '::before', text: t, st: st });
      });
    });
    plan.forEach(function (x) {
      var sp = document.createElement('span');
      sp.className = 'pdf-pseudo';
      x.st.forEach(function (p) { sp.style.setProperty(p[0], p[1]); });
      sp.textContent = x.text;
      if (x.vor) x.el.insertBefore(sp, x.el.firstChild); else x.el.appendChild(sp);
      x.el.classList.add(x.vor ? 'pdf-ohne-vor' : 'pdf-ohne-nach');
    });
  }

  function pdfGehe(ctx, el) {
    if (el.matches(PDF_WEG)) return;
    var cs = getComputedStyle(el), tag = el.tagName.toUpperCase();
    if (cs.display === 'none' || parseFloat(cs.opacity) < 0.05) return;
    var r = el.getBoundingClientRect(), sicht = cs.visibility === 'visible';
    if (sicht) pdfKasten(ctx, el, cs, r);
    if (tag === 'IMG' || tag === 'CANVAS') { if (sicht) pdfBild(ctx, el, r); return; }
    if (tag === 'SVG') { if (sicht) pdfSvg(ctx, el, r); return; }
    if (tag === 'INPUT') { if (sicht) pdfFeld(ctx, el, cs, r); return; }
    if (tag === 'SELECT') { if (sicht && el.selectedIndex >= 0 && el.value !== '') pdfFeldText(ctx, el.options[el.selectedIndex].text, cs, r, pdfMass(el, r)); return; }
    if (tag === 'TEXTAREA' || tag === 'IFRAME' || tag === 'VIDEO' || tag === 'AUDIO' || tag === 'OBJECT') return;
    if (tag === 'LI' && cs.display === 'list-item' && sicht) pdfMarke(ctx, el, cs, r);
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) pdfTextKnoten(ctx, n);
      else if (n.nodeType === 1) pdfGehe(ctx, n);
    }
  }
  /* Ein Blatt (.a4-page) als PDF-Seite; Ergebnis: Promise (wartet auf die Grafiken) */
  function pdfBlatt(doc, blatt) {
    pdfPseudos(blatt);
    var r = blatt.getBoundingClientRect(), k = PDF_W / r.width, s = doc.seite();
    var ctx = { doc: doc, s: s, k: k, dpp: k * 2.8, oben: r.top, unten: r.bottom, warten: [],
                X: function (x) { return (x - r.left) * k; }, Y: function (y) { return PDF_H - (y - r.top) * k; } };
    s.ops.push('q 0 0 ' + pdfZ(PDF_W) + ' ' + pdfZ(PDF_H) + ' re W n');
    pdfGehe(ctx, blatt);
    s.ops.push('Q');
    return Promise.all(ctx.warten);
  }
