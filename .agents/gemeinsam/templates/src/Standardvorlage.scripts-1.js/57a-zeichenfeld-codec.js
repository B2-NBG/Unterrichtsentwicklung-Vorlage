  /* ---------- Zeichenfeld: Einstellungen, Speicherformat Z4 (eigener Bereich, Variablen bleiben unter sich) ---------- */
  (function () {
  'use strict';
  if (!ZF.felder.length) return;
  var LOG_W = 760, HOEHEN = [240, 370, 520], SCALE = 1.75, GRID = 20, ZEILE = 28;
  var MIN_DIST = 0.35;   /* Sofortiges Ansprechen ab 0,35 px, direkte 1:1-Stiftpunkte ohne Glättungs-Nachziehen */
  var PEN_IDS = ['k', 'f', 'p'];
  var FARBEN = [
    { id: 0, name: 'Tiefschwarz', hex: '#111827' },
    { id: 1, name: 'Graphit', hex: '#475569' },
    { id: 2, name: 'Füllerblau', hex: '#1d4ed8' },
    { id: 3, name: 'Himmelblau', hex: '#0284c7' },
    { id: 4, name: 'Türkis', hex: '#0d9488' },
    { id: 5, name: 'Tannengrün', hex: '#15803d' },
    { id: 6, name: 'Rot', hex: '#dc2626' },
    { id: 7, name: 'Koralle', hex: '#f43f5e' },
    { id: 8, name: 'Orange', hex: '#ea580c' },
    { id: 9, name: 'Violett', hex: '#7c3aed' },
    { id: 10, name: 'Pink', hex: '#db2777' },
    { id: 11, name: 'Textmarker-Gelb', hex: '#facc15' }
  ];
  var TOOLS = {
    f: { id: 'f', label: 'Füller',         sizes: [1.9, 2.9, 4.4], a: 1 },
    k: { id: 'k', label: 'Kugelschreiber', sizes: [1.3, 2.1, 3.2], a: 1 },
    p: { id: 'p', label: 'Bleistift',      sizes: [1.8, 2.7, 4.2], a: 0.78 },
    h: { id: 'h', label: 'Marker',         sizes: [11, 16, 22],    a: 0.34 },
    e: { id: 'e', label: 'Radierer',       sizes: [5, 10, 17],     a: 1 },
    l: { id: 'l', label: 'Lasso',          sizes: [2, 2, 2],       a: 1 }
  };
  var DRAW_OK = { f: 1, k: 1, p: 1, h: 1 };
  var BGS = [
    { id: 'k', label: 'Karo' },
    { id: 'l', label: 'Liniert' },
    { id: 'p', label: 'Punkte' },
    { id: 'b', label: 'Blanko' }
  ];
  var BG_OK = { k: 1, l: 1, p: 1, b: 1 };
  var SVG = {
    f: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.6 7.6"/><circle cx="11" cy="11" r="1.4" fill="currentColor"/></svg>',
    k: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>',
    p: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21.2 6.8a2.5 2.5 0 0 0-3.5-3.5L5 16l-2 5 5-2Z"/><path d="m14.5 6.5 3 3"/><path d="m6 15 3 3"/></svg>',
    h: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/></svg>',
    e: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/></svg>',
    l: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="10" rx="8.5" ry="6.2" stroke-dasharray="3.2 2.6"/><circle cx="7.5" cy="15.8" r="1.9"/><path d="M7.5 17.7c.2 2 1.8 3.3 4 3.3"/></svg>',
    calc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2.5" width="16" height="19" rx="2.5"/><path d="M8 6.5h8"/><path d="M8 11h.01M12 11h.01M16 11h.01M8 14.5h.01M12 14.5h.01M16 14.5h.01M8 18h.01M12 18h.01M16 18h.01"/></svg>',
    key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 13h.01M10 13h.01M14 13h.01M18 13h.01M7 16h10"/></svg>',
    undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>',
    redo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/></svg>',
    palm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M18 11V6a2 2 0 0 0-4 0v4"/><path d="M14 10V4a2 2 0 0 0-4 0v6"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.5 0-4.3-.8-5.7-2.2L3.5 17a2 2 0 0 1 2.8-2.8L8 16"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>',
    exp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 15 5 5 5-5"/><path d="m7 9 5-5 5 5"/></svg>',
    erPix: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="7" stroke-dasharray="3 2"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/></svg>',
    erStr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 18C8 10 14 14 20 6"/><path d="M9 6l6 12" stroke="#dc2626" stroke-width="2.2"/></svg>'
  };

  var instanzen = [];
  var penOnlyGlobal = true;   /* Standard: Finger verschiebt/scrollt die Seite vertikal, Apple Pencil / Stift / Maus zeichnet */
  var gesperrt = document.body.classList.contains('submitted');
  var imLeerdruck = false, druckKontrast = false;
  /* Touch oder Stift am Gerät: Rechenblätter offen. Sonst (PC ohne Touch) leer eingeklappt; ein Stift klappt alle auf. */
  var HAT_TOUCH = (navigator.maxTouchPoints || 0) > 0 || !!(window.matchMedia && window.matchMedia('(any-pointer: coarse)').matches);
  var globalAktivCount = 0, lastPenActivityMs = 0, globalSaveTimer = 0;
  var aktiveLiveInst = null, hatOffenesPop = false;

  /* Verhindert, dass Moodles synchrones SCORM-Commit (blockierender XHR!) jemals mitten im Schreiben feuert:
     gespeichert wird erst nach echter Schreibpause (>= 2,2 s Ruhe und kein Stift auf dem Display) – oder sofort beim Verlassen/Abgeben/PDF */
  function planeGlobalSave() {
    clearTimeout(globalSaveTimer);
    globalSaveTimer = setTimeout(function pruefeRuhe() {
      globalSaveTimer = 0;
      var ruhe = performance.now() - lastPenActivityMs;
      if (globalAktivCount > 0 || ruhe < 2100) {
        globalSaveTimer = setTimeout(pruefeRuhe, Math.max(600, 2200 - ruhe));
        return;
      }
      instanzen.forEach(function (x) { x.flush(); });
    }, 2200);
  }

  function vereinfache(pts, tol) {
    if (pts.length <= 2) return pts;
    var out = [pts[0]], maxD = 0, idx = 0;
    var a = pts[0], b = pts[pts.length - 1];
    var dx = b[0] - a[0], dy = b[1] - a[1], len2 = dx * dx + dy * dy;
    for (var i = 1; i < pts.length - 1; i++) {
      var p = pts[i], t = len2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2)) : 0;
      var d = Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > tol) {
      var l = vereinfache(pts.slice(0, idx + 1), tol);
      var r = vereinfache(pts.slice(idx), tol);
      return l.slice(0, -1).concat(r);
    }
    out.push(b);
    return out;
  }

  var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  function encVar(v) {
    var n = v < 0 ? ((-v << 1) - 1) : (v << 1), out = '';
    while (n >= 32) { out += B64.charAt((n & 31) | 32); n >>= 5; }
    return out + B64.charAt(n);
  }
  function decVars(str) {
    var out = [], i = 0, len = str.length;
    while (i < len) {
      var res = 0, shift = 0, b;
      do {
        b = B64.indexOf(str.charAt(i++));
        if (b < 0) return out;
        res |= (b & 31) << shift;
        shift += 5;
      } while (b >= 32 && i < len);
      out.push((res & 1) ? -((res >> 1) + 1) : (res >> 1));
    }
    return out;
  }

  /* Speicherplatz schützen (SCORM 2004: 64.000 Zeichen suspend_data für die ganze Seite), in drei Stufen:
     1) jeder Strich mit 0,4 px Toleranz (unsichtbar), 2) ab 44.000 Zeichen Gesamtstand alle Felder mit 1,2 px, ab 52.000
     mit 2,2 px nachglätten (einmal ein Hinweis), 3) ab 58.500 keine neuen Striche (Radieren geht): 5.500 Zeichen bleiben
     immer frei für Ergebnisse, Prüfversuche, Abgabe und Notizen. */
  var TOL = [0.4, 1.2, 2.2], STUFE_AB = [44000, 52000], SPEICHER_VOLL = 58500;
  var tolStufe = 0, speicherVoll = false, speicherWarn = false;
  function seitenGroesse() {
    var zf = 0;
    ZF.felder.forEach(function (p) { zf += p.inp.value.length; });
    try { if (fkeys) return JSON.stringify(snapshot()).length + JSON.stringify(notesSnapshot() || {}).length + 1500; } catch (e) { /* vor dem Speichern-Modul */ }
    return zf + 1500;
  }
  function pruefeSpeicher(toast) {
    var g = seitenGroesse(), neu = g >= STUFE_AB[1] ? 2 : g >= STUFE_AB[0] ? 1 : 0;
    if (neu > tolStufe) {
      tolStufe = neu;
      instanzen.forEach(function (x) { x.neuCodieren(); });
      g = seitenGroesse();
      if (tolStufe === 2 && !speicherWarn && toast) { speicherWarn = true; toast('Viel geschrieben – bitte zwischendurch als PDF sichern'); }
    }
    speicherVoll = g >= SPEICHER_VOLL;
    return g;
  }

  function codiere(striche, h, bg, extraTol) {
    if (!striche.length) return '';
    var teile = striche.map(function (st) {
      var p = st.p;
      if (!p || !p.length) return '';
      if (extraTol && p.length > 3) p = vereinfache(p, extraTol);
      var x0 = Math.round(p[0][0]), y0 = Math.round(p[0][1]);
      var buf = encVar(x0) + encVar(y0), lx = x0, ly = y0;
      for (var i = 1; i < p.length; i++) {
        var x = Math.round(p[i][0]), y = Math.round(p[i][1]);
        if (x === lx && y === ly) continue;
        buf += encVar(x - lx) + encVar(y - ly);
        lx = x; ly = y;
      }
      var t = DRAW_OK[st.t] ? st.t : 'f';
      var c36 = (st.c >= 0 && st.c < FARBEN.length ? st.c : 0).toString(36);
      var si = st.s === 0 || st.s === 2 ? st.s : 1;
      return t + c36 + si + ':' + buf;
    }).filter(Boolean);
    return teile.length ? ('Z4|' + h + '|' + (BG_OK[bg] ? bg : 'k') + '|' + teile.join(';')) : '';
  }

  function decodiere(raw, defBg) {
    var leer = { h: HOEHEN[0], bg: defBg, s: [] };
    if (!raw) return leer;
    var v = raw.indexOf('Z4|') === 0 ? 4 : raw.indexOf('Z3|') === 0 ? 3 : raw.indexOf('Z2|') === 0 ? 2 : raw.indexOf('Z1|') === 0 ? 1 : 0;
    if (!v) return leer;
    var p1 = raw.indexOf('|', 3);
    if (p1 < 0) return leer;
    var h = parseInt(raw.slice(3, p1), 10);
    if (HOEHEN.indexOf(h) < 0) h = HOEHEN[0];
    var bg = defBg, rest = '';
    if (v >= 2) {
      var p2 = raw.indexOf('|', p1 + 1);
      if (p2 < 0) return leer;
      var bgRaw = raw.slice(p1 + 1, p2);
      if (BG_OK[bgRaw]) bg = bgRaw;
      rest = raw.slice(p2 + 1);
    } else {
      rest = raw.slice(p1 + 1);
    }
    var s = [];
    if (!rest) return { h: h, bg: bg, s: s };
    var v2FarbMap = [0, 1, 2, 3, 6, 5, 8, 9, 10, 11];
    rest.split(';').forEach(function (tok) {
      var dp = tok.indexOf(':');
      if (dp < 1) return;
      var head = tok.slice(0, dp), t = 'f', c = 0, si = 1;
      if (v >= 3 && head.length >= 3) {
        t = DRAW_OK[head.charAt(0)] ? head.charAt(0) : 'f';
        c = parseInt(head.charAt(1), 36);
        si = parseInt(head.charAt(2), 10);
      } else if (v === 2) {
        var ht = head.charAt(0);
        t = ht === 'h' ? 'h' : ht === 'm' ? 'f' : 'k';
        si = ht === 'm' ? 2 : 1;
        var oc = parseInt(head.slice(1), 10);
        c = v2FarbMap[oc] != null ? v2FarbMap[oc] : 0;
      } else {
        var oc1 = parseInt(head, 10);
        c = oc1 === 1 ? 2 : oc1 === 2 ? 6 : 0;
      }
      if (!(c >= 0 && c < FARBEN.length)) c = 0;
      if (!(si >= 0 && si <= 2)) si = 1;
      var pts = [], lx = 0, ly = 0;
      if (v === 4) {
        var nums = decVars(tok.slice(dp + 1).trim());
        for (var vi = 0; vi + 1 < nums.length; vi += 2) {
          if (vi === 0) { lx = nums[0]; ly = nums[1]; } else { lx += nums[vi]; ly += nums[vi + 1]; }
          pts.push([lx, ly, 0.5, (vi >> 1) * 14]);
        }
      } else {
        var coords = tok.slice(dp + 1).trim().split(' ');
        coords.forEach(function (pair, idx) {
          var xy = pair.split(',');
          if (xy.length !== 2) return;
          var a = parseInt(xy[0], 10), b = parseInt(xy[1], 10);
          if (isNaN(a) || isNaN(b)) return;
          if (idx === 0) { lx = a; ly = b; } else { lx += a; ly += b; }
          pts.push([lx, ly, 0.5, idx * 14]);
        });
      }
      if (pts.length) s.push({ t: t, c: c, s: si, p: pts });
    });
    return { h: h, bg: bg, s: s };
  }

