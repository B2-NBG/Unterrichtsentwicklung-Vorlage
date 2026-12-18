  /* ---------- Zeichenfeld: Stifte zeichnen, Radierer, Lasso, Druck als Vektorgrafik ---------- */
  function pfadLaenge(pts) {
    var l = 0;
    for (var i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return l;
  }

  /* Direkte, eckentreue Pfad-Ausgabe für Kugelschreiber & Bleistift (100 % unverfälschte Handschrift,
     extrem schnell in einem einzigen Canvas-Pass, runde Kappen & saubere spitze Ecken) */
  function pfadDirekt(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  }

  function fuellerBreite(pts, i, baseSize, prevW) {
    var p = pts[i], pr = p[2] != null ? p[2] : 0.5;
    var pCurve = Math.sqrt(Math.max(0.06, Math.min(1, pr)));
    var dist = i > 0 ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0;
    var dt = i > 0 ? Math.max(1, (p[3] || 0) - (pts[i - 1][3] || 0)) : 14;
    var vel = Math.min(2.6, dist / dt);
    var targetW = Math.max(1.4, baseSize * (0.72 + pCurve * 0.54) * Math.max(0.84, 1.06 - vel * 0.10));
    return prevW == null ? targetW : (prevW * 0.5 + targetW * 0.5);
  }

  /* Überschneidungsfreies Variable-Width-Rendering für Füller (direkte 1:1-Segmente ohne Ecken-Verrundung) */
  function renderFueller(ctx, pts, col, baseSize, alpha) {
    var n = pts.length;
    if (!n) return;
    ctx.fillStyle = col; ctx.strokeStyle = col; ctx.globalAlpha = alpha;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (n === 1 || pfadLaenge(pts) < 2.2) {
      ctx.beginPath(); ctx.arc(pts[0][0], pts[0][1], Math.max(1.2, baseSize * 0.58), 0, Math.PI * 2); ctx.fill();
      return;
    }
    var prevW = fuellerBreite(pts, 0, baseSize, null);
    for (var i = 1; i < n; i++) {
      var nextW = fuellerBreite(pts, i, baseSize, prevW);
      ctx.lineWidth = (prevW + nextW) * 0.5;
      ctx.beginPath();
      ctx.moveTo(pts[i - 1][0], pts[i - 1][1]);
      ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();
      prevW = nextW;
    }
  }

  function renderStrich(ctx, st) {
    var pts = st.p;
    if (!pts || !pts.length) return;
    var cfg = TOOLS[st.t] || TOOLS.k;
    var col = (FARBEN[st.c] || FARBEN[0]).hex;
    var baseSize = cfg.sizes[st.s != null ? st.s : 1] || cfg.sizes[1];
    ctx.save();
    if (st.t === 'h') {
      ctx.globalAlpha = cfg.a;
      ctx.globalCompositeOperation = 'multiply';
      ctx.strokeStyle = col; ctx.lineWidth = baseSize; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      pfadDirekt(ctx, pts);
      if (pts.length === 1) ctx.lineTo(pts[0][0] + 0.1, pts[0][1]);
      ctx.stroke(); ctx.restore(); return;
    }
    if (st.t === 'p') {
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = col; ctx.fillStyle = col;
      if (pts.length === 1 || pfadLaenge(pts) < 2.2) {
        ctx.globalAlpha = 0.72;
        ctx.beginPath(); ctx.arc(pts[0][0], pts[0][1], Math.max(1.2, baseSize * 0.54), 0, Math.PI * 2); ctx.fill();
        ctx.restore(); return;
      }
      pfadDirekt(ctx, pts);
      ctx.globalAlpha = 0.24; ctx.lineWidth = baseSize * 1.45; ctx.stroke();
      ctx.globalAlpha = 0.70; ctx.lineWidth = baseSize * 0.88; ctx.stroke();
      ctx.restore(); return;
    }
    if (st.t === 'f') {
      renderFueller(ctx, pts, col, baseSize, cfg.a);
      ctx.restore(); return;
    }
    /* Kugelschreiber (Standard): rasend schneller Einzel-Pass, gestochen scharf, null Glättungsverlust */
    ctx.fillStyle = col; ctx.strokeStyle = col; ctx.globalAlpha = cfg.a;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (pts.length === 1 || pfadLaenge(pts) < 2.2) {
      ctx.beginPath(); ctx.arc(pts[0][0], pts[0][1], Math.max(1.15, baseSize * 0.55), 0, Math.PI * 2); ctx.fill();
      ctx.restore(); return;
    }
    ctx.lineWidth = baseSize;
    pfadDirekt(ctx, pts);
    ctx.stroke();
    ctx.restore();
  }

  function distSeg(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    var t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }
  function trifftStrich(st, x, y, rad) {
    var p = st.p, w = (TOOLS[st.t] || TOOLS.f).sizes[st.s != null ? st.s : 1] || 2.5, r = rad + w * 0.45;
    if (p.length === 1) return Math.hypot(x - p[0][0], y - p[0][1]) <= r;
    for (var i = 1; i < p.length; i++) if (distSeg(x, y, p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]) <= r) return true;
    return false;
  }
  function teileStrichPixel(st, ax, ay, bx, by, rad) {
    var p = st.p, w = (TOOLS[st.t] || TOOLS.f).sizes[st.s != null ? st.s : 1] || 2.5, r = rad + w * 0.35;
    var mx = (ax + bx) * 0.5, my = (ay + by) * 0.5, span = Math.hypot(bx - ax, by - ay) * 0.5;
    if (!trifftStrich(st, mx, my, rad + span + 3)) return { changed: false, parts: [st] };
    var dense = [p[0]];
    for (var i = 1; i < p.length; i++) {
      var a = p[i - 1], b = p[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      var steps = d > 3 ? Math.min(28, Math.ceil(d / 2.8)) : 1;
      for (var k = 1; k <= steps; k++) {
        var f = k / steps;
        dense.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, (a[2] != null && b[2] != null) ? a[2] + (b[2] - a[2]) * f : 0.5, (a[3] || 0) + ((b[3] || 0) - (a[3] || 0)) * f]);
      }
    }
    var parts = [], cur = [], removed = false;
    for (var j = 0; j < dense.length; j++) {
      if (distSeg(dense[j][0], dense[j][1], ax, ay, bx, by) <= r) {
        removed = true;
        if (cur.length >= 2 && pfadLaenge(cur) >= 3.5) parts.push({ t: st.t, c: st.c, s: st.s, p: cur });
        cur = [];
      } else cur.push(dense[j]);
    }
    if (cur.length >= 2 && pfadLaenge(cur) >= 3.5) parts.push({ t: st.t, c: st.c, s: st.s, p: cur });
    return { changed: removed, parts: parts };
  }

  function punktInPoly(x, y, poly) {
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }
  function strichInPoly(st, poly) {
    var p = st.p;
    if (!p || !p.length || poly.length < 3) return false;
    var drin = 0;
    for (var i = 0; i < p.length; i++) if (punktInPoly(p[i][0], p[i][1], poly)) drin++;
    if (p.length <= 2) return drin >= 1;
    if (drin >= Math.max(1, Math.ceil(p.length * 0.35))) return true;
    var mid = p[p.length >> 1];
    return punktInPoly(mid[0], mid[1], poly);
  }
  function berechneSelBox(striche, idxs, maxH) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    idxs.forEach(function (idx) {
      var st = striche[idx];
      if (!st || !st.p) return;
      var pad = ((TOOLS[st.t] || TOOLS.f).sizes[st.s != null ? st.s : 1] || 3) * 0.6 + 6;
      st.p.forEach(function (pt) {
        if (pt[0] - pad < x0) x0 = pt[0] - pad;
        if (pt[1] - pad < y0) y0 = pt[1] - pad;
        if (pt[0] + pad > x1) x1 = pt[0] + pad;
        if (pt[1] + pad > y1) y1 = pt[1] + pad;
      });
    });
    return x1 > x0 ? { x0: Math.max(2, x0), y0: Math.max(2, y0), x1: Math.min(LOG_W - 2, x1), y1: Math.min((maxH || 9999) - 2, y1) } : null;
  }

  /* Druck: alle Striche als Vektorgrafik (gestochen scharf, klein, unabhängig von "Hintergrundgrafiken"). Hintergrund mit
     druckfestem Kontrast, Marker halbtransparent unter den Stiften, sehr helles Gelb als Stiftfarbe abgedunkelt. */
  function svgPunkte(pts) { return pts.map(function (p) { return Math.round(p[0] * 10) / 10 + ',' + Math.round(p[1] * 10) / 10; }).join(' '); }
  function svgStrich(st) {
    var pts = st.p, cfg = TOOLS[st.t] || TOOLS.k, base = cfg.sizes[st.s != null ? st.s : 1] || cfg.sizes[1];
    var col = (FARBEN[st.c] || FARBEN[0]).hex, rund = ' fill="none" stroke-linecap="round" stroke-linejoin="round"';
    if (!pts || !pts.length) return '';
    if (st.t !== 'h' && st.c === 11) col = '#a16207';
    if (st.t === 'h') return '<polyline points="' + svgPunkte(pts.length > 1 ? pts : [pts[0], [pts[0][0] + 0.1, pts[0][1]]]) + '" stroke="' + col + '" stroke-width="' + base + '" opacity="0.34"' + rund + '/>';
    if (pts.length === 1 || pfadLaenge(pts) < 2.2) return '<circle cx="' + pts[0][0] + '" cy="' + pts[0][1] + '" r="' + Math.max(1.2, base * 0.55) + '" fill="' + col + '"/>';
    if (st.t === 'p') return '<polyline points="' + svgPunkte(pts) + '" stroke="' + col + '" stroke-width="' + (base * 1.45) + '" opacity="0.24"' + rund + '/>' +
                             '<polyline points="' + svgPunkte(pts) + '" stroke="' + col + '" stroke-width="' + (base * 0.88) + '" opacity="0.7"' + rund + '/>';
    if (st.t !== 'f') return '<polyline points="' + svgPunkte(pts) + '" stroke="' + col + '" stroke-width="' + base + '"' + rund + '/>';
    var out = '', w0 = fuellerBreite(pts, 0, base, null);
    for (var i = 1; i < pts.length; i++) {
      var w1 = fuellerBreite(pts, i, base, w0);
      out += '<line x1="' + pts[i - 1][0] + '" y1="' + pts[i - 1][1] + '" x2="' + pts[i][0] + '" y2="' + pts[i][1] + '" stroke-width="' + Math.round((w0 + w1) * 50) / 100 + '"/>';
      w0 = w1;
    }
    return '<g stroke="' + col + '" stroke-linecap="round">' + out + '</g>';
  }
  function svgFuer(striche, h, art) {
    var bgSvg = '', i, l = ' stroke="#94a3b8" stroke-width="0.8"';
    if (art === 'k') { for (i = GRID; i < LOG_W; i += GRID) bgSvg += 'M' + i + ' 0V' + h; for (i = GRID; i < h; i += GRID) bgSvg += 'M0 ' + i + 'H' + LOG_W; }
    else if (art === 'l') { for (i = ZEILE; i < h; i += ZEILE) bgSvg += 'M0 ' + i + 'H' + LOG_W; }
    bgSvg = bgSvg ? '<path d="' + bgSvg + '" fill="none"' + l + '/>' : '';
    if (art === 'p') { var dots = ''; for (var y = GRID; y < h; y += GRID) for (var x = GRID; x < LOG_W; x += GRID) dots += 'M' + x + ' ' + y + 'h0.01'; bgSvg = '<path d="' + dots + '" stroke="#64748b" stroke-width="2" stroke-linecap="round"/>'; }
    var unten = striche.filter(function (s) { return s.t === 'h'; }), oben = striche.filter(function (s) { return s.t !== 'h'; });
    return '<svg class="zf-svg"viewBox="0 0 ' + LOG_W + ' ' + h + '" width="100%" style="display:block;width:100%;height:auto" aria-hidden="true">' +
      '<rect width="' + LOG_W + '" height="' + h + '" fill="#fff"/>' + bgSvg + unten.concat(oben).map(svgStrich).join('') + '</svg>';
  }
