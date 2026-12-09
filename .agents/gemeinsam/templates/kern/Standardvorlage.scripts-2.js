
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
  var root = document.documentElement;
  var tasks = $$('.task');
  var lms = window.ScormReport || null;   /* kommt aus scorm-api.js, nur im SCORM-Paket vorhanden */
  var completeSent = false;

  /* ---------- Phasen, Sozialformen, Timer & Modul-Vererbung ---------- */
  var FORMS = { einzel: 'Einzelarbeit', partner: 'Partnerarbeit', gruppe: 'Gruppenarbeit', plenum: 'Plenum', wahl: 'Wahlaufgabe' };
  var SF_E = {
    einzel: '<g class="p"><circle cx="24" cy="10" r="6"/><path d="M12 34c0-8 5-12 12-12s12 4 12 12z"/></g>',
    partner: '<g class="p"><circle cx="15" cy="10" r="5.5"/><path d="M4 34c0-7 5-11 11-11s11 4 11 11z"/></g><g class="p"><circle cx="33" cy="10" r="5.5"/><path d="M22 34c0-7 5-11 11-11s11 4 11 11z"/></g>',
    gruppe: '<g class="p"><circle cx="9" cy="12" r="5"/><path d="M0 34c0-6 4-10 9-10s9 4 9 10z"/></g><g class="p"><circle cx="24" cy="8" r="5.5"/><path d="M13 34c0-7 5-11 11-11s11 4 11 11z"/></g><g class="p"><circle cx="39" cy="12" r="5"/><path d="M30 34c0-6 4-10 9-10s9 4 9 10z"/></g>',
    plenum: '<g class="p"><circle cx="24" cy="6" r="4.5"/><path d="M16 18c0-4.5 3.5-7.5 8-7.5s8 3 8 7.5z"/></g><g class="p"><circle cx="6" cy="25" r="4"/><path d="M0 36c0-4 2.6-6.5 6-6.5s6 2.5 6 6.5z"/></g><g class="p"><circle cx="18" cy="28" r="4"/><path d="M11 36c0-3.5 3-5.5 7-5.5s7 2 7 5.5z"/></g><g class="p"><circle cx="30" cy="28" r="4"/><path d="M23 36c0-3.5 3-5.5 7-5.5s7 2 7 5.5z"/></g><g class="p"><circle cx="42" cy="25" r="4"/><path d="M36 36c0-4 2.6-6.5 6-6.5s6 2.5 6 6.5z"/></g>'
  };
  var SF_D = {
    einzel: '<path class="sz-lampe" d="M52 8l-12 26h24z" fill="#F2C14E"/><path d="M52 2v6M48 8h8" stroke="#8a97a6" stroke-width="2"/><rect x="6" y="34" width="64" height="4" rx="2" fill="#b9a57d"/><path d="M12 38v12M64 38v12" stroke="#b9a57d" stroke-width="3"/><circle cx="24" cy="14" r="6" fill="currentColor"/><path d="M14 34c0-8 4.5-12 10-12s10 4 10 12z" fill="currentColor"/><rect x="34" y="28" width="16" height="6" rx="1" fill="#fff" stroke="#999"/><g class="sz-stift"><path d="M36 30l6-4 1 1-6 4z" fill="currentColor"/></g>',
    partner: '<rect x="8" y="34" width="60" height="4" rx="2" fill="#b9a57d"/><path d="M14 38v12M62 38v12" stroke="#b9a57d" stroke-width="3"/><circle cx="16" cy="14" r="6" fill="currentColor"/><path d="M6 34c0-8 4.5-12 10-12s10 4 10 12z" fill="currentColor"/><circle cx="60" cy="14" r="6" fill="currentColor"/><path d="M50 34c0-8 4.5-12 10-12s10 4 10 12z" fill="currentColor"/><g class="sz-zettel"><rect x="24" y="26" width="12" height="8" rx="1" fill="#fff" stroke="#999"/><path d="M26 29h8M26 31h6" stroke="#bbb"/></g>',
    gruppe: '<ellipse cx="37.5" cy="38" rx="28" ry="7" fill="#b9a57d"/><circle cx="14" cy="20" r="5.5" fill="currentColor"/><path d="M5 37c0-7 4-10.5 9-10.5s9 3.5 9 10.5z" fill="currentColor"/><circle cx="37.5" cy="12" r="6" fill="currentColor"/><path d="M28 32c0-7 4.3-11 9.5-11s9.5 4 9.5 11z" fill="currentColor"/><circle cx="61" cy="20" r="5.5" fill="currentColor"/><path d="M52 37c0-7 4-10.5 9-10.5s9 3.5 9 10.5z" fill="currentColor"/><rect x="31" y="34" width="13" height="5" rx="1" fill="#fff" stroke="#999"/><g class="sz-blase"><path d="M4 2h16v9h-8l-4 4v-4H4z" fill="#fff" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><text x="12" y="9.5" text-anchor="middle" font-size="7.5" font-weight="800" fill="currentColor">?</text></g><g class="sz-blase sz-b2"><path d="M29.5 -9h16v9h-4l-4 4-4-4h-4z" fill="#fff" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M37.5 -7.5a2.6 2.6 0 0 0-1.5 4.7v1h3v-1a2.6 2.6 0 0 0-1.5-4.7zM36.5 -1h2" fill="#F2C14E" stroke="currentColor" stroke-width=".8"/></g><g class="sz-blase sz-b3"><path d="M55 2h16v9h-4v4l-4-4h-8z" fill="#fff" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><text x="63" y="9.5" text-anchor="middle" font-size="7.5" font-weight="800" fill="currentColor">!</text></g>',
    plenum: '<rect x="4" y="2" width="34" height="20" rx="2" fill="#fff" stroke="#8a97a6" stroke-width="1.5"/><path d="M8 8h20M8 13h26M8 18h14" stroke="#bbb" stroke-width="1.5"/><circle cx="50" cy="8" r="5" fill="currentColor"/><path d="M42 26c0-6 3.6-9.5 8-9.5s8 3.5 8 9.5z" fill="currentColor"/><g class="sz-zeiger"><path d="M44 18l-8-6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></g><g class="sz-nicken"><circle cx="10" cy="38" r="4" fill="currentColor"/><path d="M3 50c0-5 3-7.5 7-7.5s7 2.5 7 7.5z" fill="currentColor"/></g><g class="sz-nicken sz-n2"><circle cx="28" cy="40" r="4" fill="currentColor"/><path d="M21 50c0-4 3-6 7-6s7 2 7 6z" fill="currentColor"/></g><g class="sz-nicken sz-n3"><circle cx="46" cy="40" r="4" fill="currentColor"/><path d="M39 50c0-4 3-6 7-6s7 2 7 6z" fill="currentColor"/></g><g class="sz-nicken sz-n4"><circle cx="64" cy="38" r="4" fill="currentColor"/><path d="M57 50c0-5 3-7.5 7-7.5s7 2.5 7 7.5z" fill="currentColor"/></g>'
  };
  var SF_N = {
    einzel: 'Einzelarbeit: allein am eigenen Platz',
    partner: 'Partnerarbeit: zu zweit am Tisch',
    gruppe: 'Gruppenarbeit: am Gruppentisch gemeinsam zur Lösung',
    plenum: 'Plenum: vorne präsentieren, alle hören zu'
  };
  var phTimer = null;
  function phBeep() {
    try {
      var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      var a = new C();
      [0, .35, .7].forEach(function (t) { var o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; g.gain.value = .15; o.connect(g); g.connect(a.destination); o.start(a.currentTime + t); o.stop(a.currentTime + t + .2); });
    } catch (e) { /* ohne Ton weiter */ }
  }
  function stopPhTimer() { if (!phTimer) return; clearInterval(phTimer.id); phTimer.btn.textContent = 'Timer starten'; phTimer.disp.textContent = ''; phTimer.p.classList.remove('run', 'over'); phTimer = null; }
  function tickPhTimer() {
    if (!phTimer) return;
    var r = Math.max(0, Math.round((phTimer.end - Date.now()) / 1000)), m = Math.floor(r / 60), s = r % 60;
    phTimer.disp.textContent = (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
    if (r <= 0) { clearInterval(phTimer.id); phTimer.p.classList.remove('run'); phTimer.p.classList.add('over'); phTimer.disp.textContent = 'Zeit ist um'; phTimer.btn.textContent = 'Timer starten'; phTimer = null; phBeep(); }
  }
  function parseMin(v) { var n = parseFloat(String(v || '').replace(',', '.')); return n > 0 ? n : 0; }
  function phaseFor(el) {
    var sp = el.closest('section.phase');
    if (sp) {
      var cf = sp.getAttribute('data-form') || '', cm = sp.getAttribute('data-methode') || '', co = sp.getAttribute('data-ort') || '', cmin = parseMin(sp.getAttribute('data-min'));
      if (!cf) { var sc = sp.querySelector('.chip[class*="s-"]'); if (sc) { var mm = sc.className.match(/s-(einzel|partner|gruppe|plenum|wahl)/); if (mm) cf = mm[1]; } }
      if (!cm) { var mc = sp.querySelector('.chip.m'); if (mc) cm = mc.textContent.replace(/^Methode:\s*/i, '').trim(); }
      if (!cmin) { var zc = sp.querySelector('.chip.z'); if (zc) cmin = parseMin(zc.textContent); }
      return { el: sp, form: cf, methode: cm, ort: co, min: cmin };
    }
    /* Nächstgelegene vorangehende .phasebar im selben Schritt/Kapitel */
    var cur = el;
    while (cur && cur.parentNode && cur.tagName !== 'MAIN') {
      var sib = cur.previousElementSibling;
      while (sib) {
        if (sib.classList && sib.classList.contains('phasebar')) {
          return { el: sib, form: (sib.getAttribute('data-form') || '').toLowerCase(), methode: sib.getAttribute('data-methode') || sib.getAttribute('data-label') || '', ort: sib.getAttribute('data-ort') || '', min: parseMin(sib.getAttribute('data-min')) };
        }
        sib = sib.previousElementSibling;
      }
      if (cur.matches && cur.matches('section.step, section.ch, .ch-pane')) break;
      cur = cur.parentNode;
    }
    return { el: null, form: '', methode: '', ort: '', min: 0 };
  }
  function initPhasebars() {
    $$('main .phasebar').forEach(function (p) {
      if (p.querySelector('.pf')) return;   /* schon aufgebaut */
      var f = (p.getAttribute('data-form') || 'einzel').toLowerCase(), min = parseMin(p.getAttribute('data-min')), title = p.textContent.trim();
      if (!min) {   /* ohne data-min an der Phase: Summe der Einzel-Minuten der Bausteine dieser Phase */
        var s = p.nextElementSibling, sum = 0;
        while (s && !(s.classList && s.classList.contains('phasebar'))) {
          if (s.hasAttribute && s.hasAttribute('data-min')) sum += parseMin(s.getAttribute('data-min'));
          $$('[data-min]', s).forEach(function (x) { sum += parseMin(x.getAttribute('data-min')); });
          s = s.nextElementSibling;
        }
        if (sum > 0) { min = sum; p.setAttribute('data-min-auto', String(sum)); }
      }
      var lbl = p.getAttribute('data-methode') || p.getAttribute('data-label') || FORMS[f] || f;
      p.classList.add('ph-' + f);
      var plopp = SF_E[f] ? '<svg class="sf-plopp" viewBox="0 0 48 36" aria-hidden="true">' + SF_E[f] + '</svg>' : '';
      var sz = SF_D[f] ? '<svg class="sf-szene screen-only no-pdf sf-' + f + '" viewBox="' + (f === 'gruppe' ? '0 -10 75 60' : '0 0 75 50') + '" role="img" aria-label="' + esc(SF_N[f] || lbl) + '">' + SF_D[f] + '</svg>' : '';
      p.innerHTML = '<span class="pf">' + plopp + esc(lbl) + '</span><span class="pt">' + esc(title) + '</span>' + sz +
                    (min ? '<span class="pm">' + String(min).replace('.', ',') + ' Min</span>' : '');
      if (!min) return;
      var disp = document.createElement('span'), btn = document.createElement('button');
      disp.className = 'ph-time'; disp.setAttribute('aria-live', 'off');
      btn.type = 'button'; btn.className = 'btn alt ph-btn'; btn.textContent = 'Timer starten';
      btn.addEventListener('click', function () {
        if (phTimer && phTimer.btn === btn) { stopPhTimer(); return; }
        stopPhTimer(); p.classList.remove('over');
        phTimer = { id: setInterval(tickPhTimer, 250), btn: btn, disp: disp, p: p, end: Date.now() + min * 60000 };
        btn.textContent = 'Timer stoppen'; p.classList.add('run'); tickPhTimer();
      });
      p.appendChild(btn); p.appendChild(disp);
    });
  }
  initPhasebars();

  /* ---------- Name, Niveaus, Wertungsart, Lernpfade und Punkte ---------- */
  function levelOf(t) {
    var nv = (t.getAttribute('data-niveau') || '').trim().toLowerCase();
    if (nv === 'einsteiger' || nv === 'foundation') return 'foundation';
    if (nv === 'profi' || nv === 'challenge') return 'challenge';
    if (nv === 'pruefung' || nv === 'core') return 'core';
    var l = t.closest('.level');
    return l && l.classList.contains('foundation') ? 'foundation' : (l && l.classList.contains('challenge') ? 'challenge' : 'core');
  }
  function weightOf(t) { var v = parseFloat(String(t.getAttribute('data-gewicht') || '').replace(',', '.')); return v > 0 ? v : 1; }
  function istEinstiegsCheck(t) { return (t.getAttribute('data-rolle') || '').trim().toLowerCase() === 'einstiegs-check'; }
  function wertungOf(t) {
    if (istEinstiegsCheck(t)) return 'uebung';   /* Einstiegs-Check: zählt selbst und empfiehlt einen Lernpfad, 0 Punkte */
    var w = (t.getAttribute('data-wertung') || '').trim().toLowerCase();
    return (w === 'uebung' || w === 'meinung' || w === 'bearbeitet' || w === 'wissen') ? w : 'wissen';
  }
  function pfadOf(el) {
    var node = el.hasAttribute && el.hasAttribute('data-pfad') ? el : (el.closest ? el.closest('[data-pfad]') : null);
    if (!node) return null;
    var raw = (node.getAttribute('data-pfad') || '').trim(), idx = raw.indexOf(':');
    if (idx < 1 || idx >= raw.length - 1) return null;
    var g = raw.slice(0, idx).trim(), z = raw.slice(idx + 1).trim();
    return { g: g, z: z, node: node, titel: node.getAttribute('data-pfad-titel') || ('Pfad ' + z.toUpperCase()) };
  }
  function taskLabel(t, i) {
    var tt = t.querySelector('.tt'), raw = '';
    if (tt) {
      var cl = tt.cloneNode(true);
      $$('.sf-mini', cl).forEach(function (n) { n.remove(); });
      raw = cl.textContent || '';
    }
    var s = raw.replace(/\s+/g, ' ').trim().split(/ [-–—] |: /)[0];
    s = s.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss')
         .replace(/[^A-Za-z0-9.,_-]+/g, '-').replace(/-{2,}/g, '-').replace(/^[-.,]+|[-.,]+$/g, '').slice(0, 40);
    return s || 'Aufgabe-' + (i + 1);
  }
  function pText(x) { return String(Math.round(x * 10) / 10).replace('.', ','); }
  /* Bewertung: Anteile der Niveaus in Prozent aus dem Schulprofil (schule.txt), sync-vorlage.py --vorlagen setzt sie ein */
  var LW_PROFIL = { foundation: 25, core: 50, challenge: 25 };
  /* /Bewertung */
  /* Abgegebene Versuche bleiben eingefroren: Sie rechnen mit der Gewichtung, die beim Abgeben galt (w in suspend_data).
     Abgaben vor der Hauptversion 25/50/25 haben kein w und rechnen weiter mit 40/40/20 (Kompatibilitätsmodus). */
  var LW_ALT = { foundation: 40, core: 40, challenge: 20 };
  var LW = LW_PROFIL, lvCount = { foundation: 0, core: 0, challenge: 0 }, lvWeight = { foundation: 0, core: 0, challenge: 0 };
  var taskInfo = {}, labels = {}, scored = 0, sent = {};
  var submitted = false, subDate = '', frozen = false;
  var pfadGroups = {}, pfadState = {}, pfadShowAll = {}, slotOfTask = {}, slots = {};   /* Lernpfade (data-pfad="gruppe:zweig") */

  /* Alle Elemente mit data-pfad erfassen (für Auswahlleiste und Einklappen) */
  $$('main [data-pfad]').forEach(function (el) {
    var p = pfadOf(el); if (!p) return;
    var grp = pfadGroups[p.g] || (pfadGroups[p.g] = { order: [], titles: {}, firstEl: el, nodes: [] });
    if (grp.order.indexOf(p.z) < 0) grp.order.push(p.z);
    if (!grp.titles[p.z] || el.hasAttribute('data-pfad-titel')) grp.titles[p.z] = p.titel;
    grp.nodes.push({ el: el, z: p.z });
  });

  /* Aufgaben registrieren: normale Aufgaben -> a<Nr>, Übungen (data-wertung="uebung") -> 0 Punkte, Lernpfade -> gemeinsamer Pfad-Slot */
  var pfadBranchCounter = {}, pfadSlotMap = {}, pfadSlotSeq = 0;
  tasks.forEach(function (t, i) {
    var l = levelOf(t);
    t.setAttribute('data-lv', l);
    if (isDone(t) === null) return;
    if (wertungOf(t) === 'uebung') return;   /* reine Übung: 0 Punkte, nicht in SCORM-Zielen */
    var pf = pfadOf(t);
    if (!pf) {
      var lb = taskLabel(t, i), n = 1, id = 'a' + (i + 1);
      while (labels[lb + (n > 1 ? '-' + n : '')]) n++;
      lb += n > 1 ? '-' + n : ''; labels[lb] = 1;
      lvCount[l]++; lvWeight[l] += weightOf(t); scored++;
      taskInfo[id] = { level: l, weight: weightOf(t), label: lb };
      slotOfTask[i] = id;
      slots[id] = { id: id, pfad: null, level: l, weight: weightOf(t), taskIdx: i };
      return;
    }
    var bKey = pf.g + '|' + l + '|' + pf.z;
    var pos = (pfadBranchCounter[bKey] || 0) + 1;
    pfadBranchCounter[bKey] = pos;
    var sKey = pf.g + '|' + l + '|' + pos;
    var sid = pfadSlotMap[sKey];
    if (!sid) {
      sid = 'pfad_' + pf.g.replace(/[^A-Za-z0-9_-]/g, '') + '_' + (++pfadSlotSeq);
      pfadSlotMap[sKey] = sid;
      var slb = 'Pfad-' + pf.g.replace(/[^A-Za-z0-9_-]/g, '-') + '-' + pos, sn = 1;
      while (labels[slb + (sn > 1 ? '-' + sn : '')]) sn++;
      slb += sn > 1 ? '-' + sn : ''; labels[slb] = 1;
      lvCount[l]++; lvWeight[l] += weightOf(t); scored++;
      taskInfo[sid] = { level: l, weight: weightOf(t), label: slb };
      slots[sid] = { id: sid, pfad: pf.g, level: l, weight: weightOf(t), byBranch: {}, order: [] };
    }
    slotOfTask[i] = sid;
    if (slots[sid].byBranch[pf.z] === undefined) { slots[sid].byBranch[pf.z] = i; slots[sid].order.push(pf.z); }
  });

  function activeBranch(g) {
    var grp = pfadGroups[g]; if (!grp || !grp.order.length) return '';
    if (pfadState[g] && grp.order.indexOf(pfadState[g]) >= 0) return pfadState[g];
    for (var k = 0; k < grp.order.length; k++) {
      var z = grp.order[k], hit = tasks.some(function (t) { var p = pfadOf(t); return p && p.g === g && p.z === z && isDone(t) === true; });
      if (hit) return z;
    }
    return grp.order[0];
  }
  function activeTaskIdx(sid) {
    var sl = slots[sid]; if (!sl) return -1;
    if (!sl.pfad) return sl.taskIdx;
    var z = activeBranch(sl.pfad);
    return sl.byBranch[z] !== undefined ? sl.byBranch[z] : sl.byBranch[sl.order[0]];
  }
  function isTaskActiveInPfad(t, i) {
    var sid = slotOfTask[i];
    if (!sid) { var pf = pfadOf(t); return !pf || activeBranch(pf.g) === pf.z; }
    return activeTaskIdx(sid) === i;
  }

  function share(sum, w) {
    var W = 0, p = [], r = [], idx = [], rest = sum, i, q, f;
    for (i = 0; i < w.length; i++) W += w[i];
    for (i = 0; i < w.length; i++) { q = W > 0 ? sum * w[i] / W : 0; f = Math.floor(q + 1e-9); p[i] = f; r[i] = Math.round((q - f) * 1e6); rest -= f; idx[i] = i; }
    idx.sort(function (a, b) { return r[b] - r[a] || b - a; });
    for (i = 0; i < rest && i < idx.length; i++) p[idx[i]]++;
    return p;
  }
  var maxPSlot = {};
  function verteilen(lw) {   /* ganze Höchstpunkte je Aufgabe (Summe 100), gleich wie scorm-api.js */
    var ls = [], lk, lp, sids = Object.keys(taskInfo);
    LW = lw; maxPSlot = {};
    for (lk in LW) { if (lvCount[lk]) ls.push(lk); }
    lp = share(100, ls.map(function (l) { return LW[l]; }));
    ls.forEach(function (l, j) {
      var idx = sids.filter(function (id) { return taskInfo[id].level === l; }), p;
      p = share(lp[j], idx.map(function (id) { return taskInfo[id].weight; }));
      idx.forEach(function (id, n) { maxPSlot[id] = p[n]; });
    });
  }
  function gewichtungAus(w) {   /* w = [Einsteiger, Prüfung, Profi] aus dem gespeicherten Stand; fehlt es: Abgabe vor 25/50/25 */
    var ok = Array.isArray(w) && w.length === 3 && w.every(function (x) { return typeof x === 'number' && x >= 0; });
    return ok ? { foundation: w[0], core: w[1], challenge: w[2] } : LW_ALT;
  }
  function gewichtungListe() { return [LW.foundation, LW.core, LW.challenge]; }
  verteilen(LW_PROFIL);
  if (lms) { try { lms.init(scored ? { levels: lvCount, tasks: taskInfo, quality: true, submit: true, weights: LW_PROFIL } : { scoring: false }); } catch (e) { /* ohne Lernplattform weiter */ } }

  /* ---------- Modul-Darstellung: Karten, Sozialform-Icons, Material-Bezug & Lehrkraft-Streifen ---------- */
  var INFO_RX = [
    [/^(Handlungssituation|Situation|Fallbeschreibung|Fall|Der Betrieb|Einstieg)/i, 'sit'],
    [/^(Faktenkarte)/i, 'fakt'],
    [/^(Material|Dokument|Gesetz|Wartungsplan|Schmierplan|Zeichnung)/i, 'mat'],
    [/^(Positionen)/i, 'pos'],
    [/^(Quellen)/i, 'quelle'],
    [/^(Information|Zeitplan|Arbeitsformen|Was wird bewertet|Lernziele|Wortliste|So arbeitest|Wichtig)/i, 'info']
  ];
  var ROLLE_IC = { einstieg: 'sit', info: 'info', material: 'mat', fakt: 'fakt', position: 'pos', quelle: 'quelle' };
  var ARBEIT_RX = /^(Partnerarbeit|Einzelarbeit|Gruppenarbeit|Plenum|Übung|Ihr Auftrag|Dein Auftrag|Auftrag|So läuft|So arbeitet|Ablauf|Handlungsprodukt|Werkzeug|Akte)/i;

  function decorateModules() {
    /* Karten und Info-Boxen */
    $$('main .card, main .box, main .merke, main .warn').forEach(function (el) {
      if (el.id === 'stepResult' || el.id === 'chResult' || el.id === 'subNote' || el.classList.contains('sol-only')) return;
      var ph = phaseFor(el), form = (el.getAttribute('data-form') || ph.form || '').toLowerCase();
      var rolle = (el.getAttribute('data-rolle') || '').toLowerCase(), tag = el.querySelector(':scope > .tag');
      var hasTask = !!el.querySelector('.task');
      if (el.classList.contains('card') && !el.classList.contains('sf') && !el.classList.contains('ic')) {
        var tagTxt = tag ? tag.textContent.trim() : '';
        if (form && FORMS[form] && (hasTask || rolle === 'aufgabe' || rolle === 'uebung' || rolle === 'sicherung' || rolle === 'pruefung' || rolle === 'streitfrage' || (tagTxt && ARBEIT_RX.test(tagTxt)))) {
          el.classList.add('sf', 'sf-' + form);
          if (tag) {
            var fName = FORMS[form];
            if (tagTxt.toLowerCase().indexOf(fName.toLowerCase()) !== 0) tag.textContent = fName + (tagTxt ? ' · ' + tagTxt : '');
            tag.classList.add('sf-tag');
            if (!tag.querySelector('.sf-ico')) tag.insertAdjacentHTML('afterbegin', '<i class="sf-ico" aria-hidden="true"></i>');
          }
        } else if (!hasTask) {
          var ic = ROLLE_IC[rolle] || '';
          if (!ic && tagTxt) { for (var r = 0; r < INFO_RX.length; r++) { if (INFO_RX[r][0].test(tagTxt)) { ic = INFO_RX[r][1]; break; } } }
          if (ic) {
            el.classList.add('ic', 'ic-' + ic);
            if (tag && !tag.querySelector('.ic-ico')) tag.insertAdjacentHTML('afterbegin', '<i class="ic-ico" aria-hidden="true"></i>');
          }
        }
      } else if (el.classList.contains('box') && el.classList.contains('gesetz') && !el.classList.contains('ic')) {
        el.classList.add('ic', 'ic-mat');
        var b0 = el.querySelector('p > b:first-child');
        if (b0 && !b0.querySelector('.ic-ico')) b0.insertAdjacentHTML('afterbegin', '<i class="ic-ico" aria-hidden="true"></i>');
      }
      addTeacherStrip(el, ph);
    });
    /* Aufgaben: Sozialform-Symbol im Titel, optionaler Material-Querverweis, Lehrkraft-Metadaten */
    tasks.forEach(function (t) {
      var ph = phaseFor(t), form = (t.getAttribute('data-form') || ph.form || '').toLowerCase();
      var tt = t.querySelector('.tt');
      if (tt && form && FORMS[form] && !tt.querySelector('.sf-mini')) {
        tt.insertAdjacentHTML('afterbegin', '<span class="sf-mini sf-' + form + ' no-pdf" role="img" aria-label="' + esc(FORMS[form]) + '" title="' + esc(FORMS[form]) + '"><i class="sf-ico"></i></span>');
      }
      var bez = (t.getAttribute('data-bezug') || '').trim();
      if (bez && tt) {
        var sp = bez.indexOf(':'), sel = (sp > 0 ? bez.slice(0, sp) : bez).trim(), bName = (sp > 0 ? bez.slice(sp + 1) : 'Material auf dieser Seite').trim();
        if (sel && !t.querySelector('a.sprung-link')) {
          var mp = document.createElement('p');
          mp.className = 'mat-bezug screen-only no-pdf';
          mp.innerHTML = '<a href="' + esc(sel.charAt(0) === '#' ? sel : '#') + '" class="sprung-link" data-ziel="sel:' + esc(sel) + '">Material öffnen: ' + esc(bName) + '</a>';
          tt.insertAdjacentElement('afterend', mp);
        }
      }
      addTeacherStrip(t, ph);
    });
  }
  function isStandOld(st) {
    var m = /^(\d{4})-(\d{2})/.exec(String(st || '').trim()); if (!m) return false;
    var now = new Date(), months = (now.getFullYear() - (+m[1])) * 12 + (now.getMonth() + 1 - (+m[2]));
    return months > 6;
  }
  function addTeacherStrip(el, ph) {
    if (el.querySelector(':scope > .lk-meta')) return;
    var chips = [];
    var rolle = el.getAttribute('data-rolle'), typ = el.getAttribute('data-typ'), mn = parseMin(el.getAttribute('data-min'));
    var afb = el.getAttribute('data-afb'), th = el.getAttribute('data-thema'), ort = el.getAttribute('data-ort') || ph.ort;
    var mat = el.getAttribute('data-material'), st = el.getAttribute('data-stand'), pf = el.getAttribute('data-pfad');
    if (rolle) chips.push(['Rolle: ' + rolle, false]);
    if (typ) chips.push(['Typ: ' + typ, false]);
    if (mn) chips.push([String(mn).replace('.', ',') + ' Min', false]);
    if (afb) chips.push(['AFB ' + afb, false]);
    if (th) chips.push(['Thema: ' + th, false]);
    if (ort) chips.push(['Ort: ' + ort, false]);
    if (mat) chips.push(['Material: ' + mat, false]);
    if (pf) chips.push(['Pfad: ' + pf, false]);
    if (st) chips.push(['Stand: ' + st + (isStandOld(st) ? ' (prüfen!)' : ''), isStandOld(st)]);
    if (!chips.length) return;
    var d = document.createElement('div');
    d.className = 'lk-meta sol-only no-pdf';
    d.innerHTML = chips.map(function (c) { return '<span' + (c[1] ? ' class="alt"' : '') + '>' + esc(c[0]) + '</span>'; }).join('');
    var before = el.querySelector(':scope > details.sol') || el.querySelector(':scope > .sol-note');
    if (before) el.insertBefore(d, before); else el.appendChild(d);
  }
  decorateModules();

  /* Lernpfad-Auswahlleisten aufbauen */
  var pfadBars = {};
  Object.keys(pfadGroups).forEach(function (g) {
    var grp = pfadGroups[g]; if (grp.order.length < 2) return;
    var bar = document.createElement('div');
    bar.className = 'pfad-wahl screen-only no-pdf';
    bar.innerHTML = '<b>Lernpfad wählen:</b>';
    grp.order.forEach(function (z) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'pfad-btn'; b.setAttribute('data-z', z);
      b.textContent = grp.titles[z] || ('Pfad ' + z.toUpperCase());
      b.addEventListener('click', function () {
        pfadState[g] = z; pfadShowAll[g] = false;
        hold = false; if (!lms || !lms.connected) offlineDirty = true;
        syncPfadUI(); update(); saveSoon();
      });
      bar.appendChild(b);
    });
    var allB = document.createElement('button');
    allB.type = 'button'; allB.className = 'pfad-btn'; allB.setAttribute('data-z', '*'); allB.textContent = 'Alle zeigen';
    allB.addEventListener('click', function () { pfadShowAll[g] = !pfadShowAll[g]; syncPfadUI(); });
    bar.appendChild(allB);
    grp.firstEl.parentNode.insertBefore(bar, grp.firstEl);
    pfadBars[g] = bar;
  });
  function syncPfadUI() {
    Object.keys(pfadGroups).forEach(function (g) {
      var act = activeBranch(g), showAll = !!pfadShowAll[g], bar = pfadBars[g];
      if (bar) {
        $$('.pfad-btn', bar).forEach(function (b) {
          var z = b.getAttribute('data-z');
          b.setAttribute('aria-pressed', (z === '*' ? showAll : (!showAll && z === act)) ? 'true' : 'false');
        });
      }
      pfadGroups[g].nodes.forEach(function (item) {
        if (item.z === act) { item.el.removeAttribute('data-pfad-aus'); item.el.classList.remove('pfad-zeigen'); }
        else { item.el.setAttribute('data-pfad-aus', '1'); item.el.classList.toggle('pfad-zeigen', showAll); }
      });
    });
  }

  /* ---------- Bewertung: hinterlegte Lösungen (data-ok, data-keys) ---------- */
  function fieldsOf(t) { return [].filter.call(t.querySelectorAll('input:not([type=button]):not([type=submit]):not([type=hidden]), textarea:not(.note-in), select'), function (f) { return !f.closest('details.sol, .sol-only, .sol-note, .feld-loes'); }); }
  function norm(s) { return String(s).toLowerCase().replace(/\s+/g, ' ').trim(); }
  function numOf(s) { var m = String(s).replace(/\s+/g, '').replace(',', '.').match(/^[-+]?\d*\.?\d+(e[-+]?\d+)?/i); return m ? parseFloat(m[0]) : NaN; }
  function key(s) { return norm(s).replace(/[×*]/g, 'x').replace(/\s+/g, '').replace(/,/g, '.').replace(/mm$/, ''); }
  /* Eine Vergleichsfunktion für Punkte und Prüfen-Knopf (deckungsgleich). Tippfehler-Toleranz (aus mit
     <meta name="freitext-toleranz" content="aus">): Umlaute als ae/oe/ue/ss sind kein Fehler; ein Wort aus Buchstaben ab
     5 Zeichen gilt mit Tippfehlern als getroffen (Abstand nach Levenshtein höchstens 25 % der Länge, erster Buchstabe gleich,
     auch als Wortanfang oder -ende), außer ein anderes Wort der Seite liegt mindestens so nah (Gegenbegriffe wie Arbeitgeber
     und Arbeitnehmer, Übermaß und Untermaß). Zahlen und Kurzzeichen bleiben exakt. Erkannte Tippfehler geben volle Punkte,
     der Prüfen-Knopf sagt "Schreibweise prüfen". Bei 40 % gab es zu viele Verwechslungen. */
  var TOLERANT = metaWert('freitext-toleranz', 'an') !== 'aus', TIPP_MIN = 5, TIPP_ANTEIL = 0.25, seitenWoerter = null;
  function fold(s) { return norm(s).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/−/g, '-'); }
  function lev(a, b) {
    var m = a.length, n = b.length, d = [], i, j, alt, tmp;
    for (j = 0; j <= n; j++) d[j] = j;
    for (i = 1; i <= m; i++) {
      alt = d[0]; d[0] = i;
      for (j = 1; j <= n; j++) { tmp = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, alt + (a[i - 1] === b[j - 1] ? 0 : 1)); alt = tmp; }
    }
    return d[n];
  }
  function woerterDerSeite() {   /* Gegenbegriffe: alle Wörter der Seite (Text, Auswahl, hinterlegte Lösungen) */
    if (seitenWoerter) return seitenWoerter;
    var txt = (document.querySelector('main') || document.body).textContent;
    $$('[data-ok], [data-keys]').forEach(function (e) { txt += ' ' + (e.getAttribute('data-ok') || '') + ' ' + (e.getAttribute('data-keys') || ''); });
    seitenWoerter = {};
    fold(txt).split(/[^a-z]+/).forEach(function (w) { if (w.length >= TIPP_MIN) seitenWoerter[w] = 1; });
    seitenWoerter = Object.keys(seitenWoerter);
    return seitenWoerter;
  }
  function tippFaehig(a) { return TOLERANT && /^[a-z]+$/.test(a) && a.length >= TIPP_MIN; }
  function aehnlich(a, w, eigene) {   /* a: gesuchter Begriff, w: Wort oder Wortteil der Antwort, eigene: gleichwertige Begriffe (alle gefaltet) */
    if (!w || w[0] !== a[0] || w.length < Math.ceil(a.length * 0.75)) return false;
    var d = lev(a, w), grenze = Math.max(1, Math.floor(a.length * TIPP_ANTEIL + 1e-9));
    if (d > grenze) return false;
    return !woerterDerSeite().some(function (b) {
      return b !== a && eigene.indexOf(b) < 0 && b.indexOf(a) !== 0 && a.indexOf(b) !== 0 && b[0] === w[0] && Math.abs(b.length - w.length) <= d && lev(b, w) <= d;
    });
  }
  function wortTreffer(a, text, eigene) {   /* Begriff mit Tippfehler als Wort, Wortanfang oder Wortende */
    var L = a.length;
    return text.split(/[^a-z]+/).some(function (w) {
      if (!w || w[0] !== a[0] && w.indexOf(a[0]) < 0) return false;
      if (aehnlich(a, w, eigene)) return true;
      for (var k = L - 2; k <= L + 2; k++) {
        if (k < 1 || k >= w.length) continue;
        if (aehnlich(a, w.slice(0, k), eigene) || aehnlich(a, w.slice(w.length - k), eigene)) return true;
      }
      return false;
    });
  }
  /* Textfeld mit data-ok: 0 = falsch, 1 = richtig, 2 = richtig mit Tippfehler */
  function treffer(v, ok, tol) {
    var alts = String(ok).split('|');
    if (alts.some(function (a) {
      if (/^[-+]?\d*[.,]?\d+$/.test(a.replace(/\s+/g, ''))) {
        var n = numOf(a), x = numOf(v);
        return !isNaN(x) && Math.abs(x - n) <= (tol ? Math.abs(numOf(tol)) : 1e-9 * Math.max(1, Math.abs(n)));
      }
      return key(a) !== '' && (key(v) === key(a) || key(fold(v)) === key(fold(a)));
    })) return 1;
    var fv = fold(v).replace(/[^a-z]/g, ''), eigene = alts.map(fold);
    return alts.some(function (a) { var fa = fold(a); return tippFaehig(fa) && aehnlich(fa, fv, eigene); }) ? 2 : 0;
  }
  function hits(v, ok, tol) { return treffer(v, ok, tol) > 0; }
  /* Einheiten exakt (data-einheit="N/mm²" an Textfeld mit Zahl in data-ok oder an Freitext; mehrere Pflicht-Einheiten mit
     ";", gleichwertige mit "|"): Groß- und Kleinschreibung zählt, ² ist nicht 2, keine Tippfehler, kein Umlaut-Ersatz. Die
     Einheit steht für sich (kN/mm² trifft N/mm² nicht, N/mm nicht N/mm²), Leerzeichen zur Zahl ist frei. Fehlt sie, nennt
     der Prüfen-Knopf am Feld die richtige Einheit ("Einheit: N/mm²"). Punkte: Textfeld mit richtiger Zahl ohne richtige
     Einheit halb, im Freitext zählt jede Einheit wie ein Schlüsselbegriff. */
  var EINHEIT_RAND = 'A-Za-zÄÖÜäöüßµΩ°';
  function einheitGruppen(f) { return (f.getAttribute('data-einheit') || '').split(';').map(function (g) { return g.split('|').map(function (a) { return a.replace(/\s+/g, ' ').trim(); }).filter(Boolean); }).filter(function (g) { return g.length; }); }
  function einheitDa(v, e) {
    var x = e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+');
    return new RegExp('(^|[^' + EINHEIT_RAND + '])' + x + '(?![' + EINHEIT_RAND + '0-9²³])').test(String(v).replace(/\s+/g, ' '));
  }
  function einheitFehlt(v, gruppen) { return gruppen.filter(function (g) { return !g.some(function (e) { return einheitDa(v, e); }); }).map(function (g) { return g[0]; }); }
  /* Freitext mit Schlüsselbegriffen (data-keys="Begriff|Synonym; Begriff 2"): { w: Anteil der gefundenen Gruppen 0..1,
     unscharf: eine Gruppe nur mit Tippfehler }, ohne Schlüssel null */
  function freitextWert(f) {
    var keys = (f.getAttribute('data-keys') || '').split(';').filter(function (k) { return k.trim(); }), ein = einheitGruppen(f);
    if (!keys.length && !ein.length) return null;
    var v = norm(f.value), fv = fold(f.value), n = 0, unscharf = false, fehlt = einheitFehlt(f.value, ein);
    keys.forEach(function (k) {
      var alts = k.split('|'), eigene = alts.map(fold);
      if (alts.some(function (a) { return norm(a) && (v.indexOf(norm(a)) > -1 || fv.indexOf(fold(a)) > -1); })) { n++; return; }
      if (alts.some(function (a) { var fa = fold(a); return tippFaehig(fa) && wortTreffer(fa, fv, eigene); })) { n++; unscharf = true; }
    });
    return { w: (n + ein.length - fehlt.length) / (keys.length + ein.length), unscharf: unscharf, einheit: fehlt };   /* jede Einheit zählt wie ein Begriff */
  }
  function freitextAnteil(f) { var r = freitextWert(f); return r ? r.w : null; }
  function labelOf(f) { var l = f.closest('label'); return String(l ? l.textContent : f.value).replace(/\s+/g, ' ').trim(); }
  function scoreOf(f) {
    var w = (f.getAttribute('data-score') || '').trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    var m = String(f.value).match(new RegExp('(\\d+)\\s*von\\s*(\\d+)' + (w ? '\\s*' + w : ''), 'i'));
    return m && +m[2] > 0 ? Math.min(1, +m[1] / +m[2]) : null;
  }
  /* Prüfeinheiten eines Bereichs (Aufgabe oder Teilabschnitt), gemeinsam für Punkte (zweck 'punkte') und Prüfen-Knopf
     ('pruefen': ohne Druckfassungen .print-alt und ohne Ergebnisse interaktiver Aufgaben data-score). Je Einheit: felder
     (gestrichelt, wenn offen), ziel (Markierung danach), els (alle Eingaben), offen(), wert() = { w: 0..1, unscharf }. */
  function einheiten(bereich, zweck) {
    var pr = zweck === 'pruefen', ff = fieldsOf(bereich).filter(function (f) { return !pr || !f.closest('.print-alt'); });
    var e = [], seen = {}, kreuze = [];
    function ein(felder, ziel, els, offen, wert) { e.push({ felder: felder, ziel: ziel, els: els, offen: offen, wert: wert }); }
    function ja(b) { return { w: b ? 1 : 0, unscharf: false }; }
    ff.forEach(function (f) {
      if (f.type === 'radio') {
        if (seen[f.name]) return; seen[f.name] = 1;
        var grp = ff.filter(function (g) { return g.type === 'radio' && g.name === f.name; });
        if (!grp.some(function (g) { return g.hasAttribute('data-ok'); })) return;
        var letzt = grp[grp.length - 1];
        ein([grp[0].closest('label') || grp[0]], letzt.closest('label') || letzt, grp,
          function () { return !grp.some(function (g) { return g.checked; }); },
          function () { return ja(grp.some(function (g) { return g.checked && g.hasAttribute('data-ok'); })); });
      } else if (f.type === 'checkbox') {
        kreuze.push(f);
      } else if (f.tagName === 'SELECT') {
        if (!f.querySelector('option[data-ok]')) return;
        var vor = (f.getAttribute('data-vor') || '').split(/[\s,]+/).filter(Boolean);   /* Reihenfolge mit Voraussetzungen (data-vor, auch leer): richtig, wenn alle davor stehen */
        ein([f], f, [f], function () { return !f.value; }, function () {
          if (f.hasAttribute('data-vor')) return ja(f.value !== '' && vor.every(function (k) { var g = document.querySelector('select[data-k="' + k + '"]'); return g && g.value !== '' && +g.value < +f.value; }));
          var o = f.options[f.selectedIndex]; return ja(o && o.hasAttribute('data-ok'));
        });
      } else if (f.tagName === 'TEXTAREA') {
        if (freitextWert(f) !== null) ein([f], f, [f], function () { return !f.value.trim(); }, function () { return freitextWert(f); });
      } else if (f.hasAttribute('data-score')) {
        if (!pr) ein([f], f, [f], function () { return !f.value.trim(); }, function () { var sc = scoreOf(f); return { w: sc === null ? 0 : sc, unscharf: false }; });
      } else if (f.hasAttribute('data-ok')) {
        ein([f], f, [f], function () { return !f.value.trim(); }, function () {
          var r = treffer(f.value, f.getAttribute('data-ok'), f.getAttribute('data-tol')), fehlt = einheitFehlt(f.value, einheitGruppen(f));
          return { w: r ? (fehlt.length ? 0.5 : 1) : 0, unscharf: r === 2, einheit: fehlt };
        });
      }
    });
    /* Prüfpunkte interaktiver Aufgaben (nur Prüfen; die Punkte kommen weiter aus dem Ergebnisfeld mit data-score):
       ein beliebiges Element mit data-pruef-soll="7" (mehrere richtige mit |), die Seite schreibt die Wahl in
       data-pruef-ist und meldet sie mit einem change-Ereignis (bubbles). Leer = offen. */
    if (pr) $$('[data-pruef-soll]', bereich).forEach(function (el) {
      if (el.closest('details.sol, .sol-only, .sol-note, .print-alt')) return;
      ein([el], el, [el], function () { return !String(el.getAttribute('data-pruef-ist') || '').trim(); },
        function () { var ist = norm(el.getAttribute('data-pruef-ist') || ''); return ja(el.getAttribute('data-pruef-soll').split('|').some(function (s) { return norm(s) === ist; })); });
    });
    if (kreuze.some(function (k) { return k.hasAttribute('data-ok'); })) {
      var letztK = kreuze[kreuze.length - 1], rahmen = kreuze[0].closest('.cols2') || kreuze[0].closest('label') || kreuze[0];
      ein([rahmen], kreuze[0].closest('.cols2') || letztK.closest('label') || letztK, kreuze,
        function () { return !kreuze.some(function (k) { return k.checked; }); },
        function () {
          var need = 0, right = 0, wrong = 0;
          kreuze.forEach(function (k) { if (k.hasAttribute('data-ok')) { need++; if (k.checked) right++; } else if (k.checked) wrong++; });
          return { w: Math.max(0, (right - wrong) / need), unscharf: false };
        });
    }
    return e;
  }
  function grade(t) {
    var wt = wertungOf(t);
    if (wt === 'meinung' || wt === 'bearbeitet') return null;   /* volle Punkte fürs Bearbeiten, kein Richtig/Falsch */
    var e = einheiten(t, 'punkte');
    return e.length ? e.reduce(function (a, u) { return a + u.wert().w; }, 0) / e.length : null;
  }
  function answerText(t) {
    var out = [];
    fieldsOf(t).forEach(function (f) {
      if (f.type === 'radio' || f.type === 'checkbox') { if (f.checked) out.push(labelOf(f)); }
      else if (f.tagName === 'SELECT') { if (f.value !== '') out.push(f.options[f.selectedIndex].text.trim()); }
      else if (f.value.trim()) out.push(f.value.trim());
    });
    return out.join(' | ').replace(/\s*\n\s*/g, ' / ');
  }
  function expectedText(t) {
    var out = [];
    fieldsOf(t).forEach(function (f) {
      if ((f.type === 'radio' || f.type === 'checkbox') && f.hasAttribute('data-ok')) out.push(labelOf(f));
      else if (f.tagName === 'SELECT') { var o = f.querySelector('option[data-ok]'); if (o) out.push(o.text.trim()); }
      else if (f.tagName === 'TEXTAREA') { if (f.getAttribute('data-keys') || f.getAttribute('data-einheit')) out.push('Begriffe: ' + [f.getAttribute('data-keys'), f.getAttribute('data-einheit')].filter(Boolean).join('; ')); }
      else if (f.hasAttribute('data-score')) out.push('Ergebnis der interaktiven Aufgabe "x von y' + (f.getAttribute('data-score') ? ' ' + f.getAttribute('data-score') : '') + '" = Anteil');
      else if (f.hasAttribute('data-ok')) out.push(f.getAttribute('data-ok') + (f.getAttribute('data-tol') ? ' (±' + f.getAttribute('data-tol') + ')' : '') + (f.getAttribute('data-einheit') ? ' ' + f.getAttribute('data-einheit') : ''));
    });
    return out.join(' | ');
  }
  function taskShare(t) { var d = isDone(t), g = d ? grade(t) : 0; return g === null ? (d ? 1 : 0) : Math.round(g * 100) / 100; }
  function earnedSlot(sid) {
    var ti = activeTaskIdx(sid); if (ti < 0) return 0;
    var t = tasks[ti];
    return isDone(t) ? Math.round(Math.round((maxPSlot[sid] || 0) * taskShare(t) * 1e6) / 1e6) : 0;
  }
  function pageScore() {
    var pts = 0;
    Object.keys(taskInfo).forEach(function (sid) { pts += earnedSlot(sid); });
    return Math.min(100, pts);
  }
  function reportAll(first) {
    if (!scored || !lms || !lms.connected || frozen) return 0;
    var n = 0;
    Object.keys(taskInfo).forEach(function (sid) {
      var ti = activeTaskIdx(sid); if (ti < 0) return;
      var t = tasks[ti], d = isDone(t); if (d === null) return;
      var g = grade(t), s = g === null ? null : Math.round(g * 100) / 100, r = d ? answerText(t) : '', k = (d ? 1 : 0) + '|' + s + '|' + r;
      if (first) {
        var st = lms.taskState(sid);
        if (st ? (st.d === (d ? 1 : 0) && st.s === (s === null ? (d ? 1 : 0) : s)) : !d) { sent[sid] = k; return; }
      }
      if (sent[sid] === k) return;
      sent[sid] = k; n++;
      try { lms.task(sid, { level: taskInfo[sid].level, done: d, score: s, response: r, description: ((t.querySelector('.tt') || {}).textContent || sid), correctResponse: expectedText(t) }); } catch (e) { /* still */ }
    });
    return n;
  }
  function lmsName() { try { return (lms && lms.connected) ? lms.studentName() : ''; } catch (e) { return ''; } }
  function showName() { var n = lmsName(); $('#nameOut').textContent = n || '–'; }

  /* ---------- Aufgaben: bearbeitet / offen ---------- */
  function isDone(t) {
    var f = fieldsOf(t), i, e;
    if (!f.length) return null;
    for (i = 0; i < f.length; i++) {
      e = f[i];
      if (e.type === 'checkbox' || e.type === 'radio') { if (e.checked) return true; }
      else if (e.tagName === 'SELECT') { if (e.value !== '') return true; }
      else if (e.value.replace(/\s+/g, '') !== '') return true;
    }
    return false;
  }
  var onAfterUpdate = [];
  function update() {
    syncPfadUI();
    var total = 0, done = 0, optional = 0;
    tasks.forEach(function (t, i) {
      var d = isDone(t);
      if (d === null) { t.removeAttribute('data-done'); t.removeAttribute('data-pts'); t.removeAttribute('data-ptsq'); return; }
      var wt = wertungOf(t), sid = slotOfTask[i], active = isTaskActiveInPfad(t, i);
      var g = d ? grade(t) : null;
      if (!d) { t.removeAttribute('data-q'); t.removeAttribute('data-qc'); }
      else if (wt === 'meinung') { t.setAttribute('data-q', 'Stellungnahme eingetragen'); t.setAttribute('data-qc', 'ok'); }
      else if (g === null) { t.setAttribute('data-q', 'ohne automatische Bewertung: mit der Lösung vergleichen'); t.setAttribute('data-qc', 'none'); }
      else { t.setAttribute('data-q', g >= 1 ? 'richtig' : g <= 0 ? 'falsch' : Math.round(g * 100) + ' % richtig'); t.setAttribute('data-qc', g >= 1 ? 'ok' : g <= 0 ? 'bad' : 'part'); }
      if (wt === 'uebung') {
        t.setAttribute('data-pts', 'Übung · 0 P.');
        t.setAttribute('data-ptsq', 'Übung · ohne Punkte');
        t.setAttribute('data-done', d ? '1' : '0');
        return;
      }
      if (!active) {
        t.setAttribute('data-pts', 'anderer Pfad');
        t.setAttribute('data-ptsq', 'anderer Pfad');
        t.setAttribute('data-done', d ? '1' : '0');
        return;
      }
      total++; if (d) done++;
      var mp = maxPSlot[sid] || 0, ep = earnedSlot(sid);
      t.setAttribute('data-pts', pText(mp) + ' P.');
      t.setAttribute('data-ptsq', pText(ep) + ' von ' + pText(mp) + ' P.');
      if (levelOf(t) === 'challenge') optional++;
      t.setAttribute('data-done', d ? '1' : '0');
    });
    $('#doneInfo').textContent = total ? done + ' von ' + total + ' Aufgaben bearbeitet' + (optional && lvCount.foundation && lvCount.core ? ' (Lernpfad: Prüfungsniveau plus Einsteiger- oder Profiniveau)' : '') : '';
    ampel();
    onAfterUpdate.forEach(function (fn) { try { fn(); } catch (e) { /* still */ } });
    if (!scored && lms && !completeSent) { completeSent = true; try { lms.complete(); } catch (e) { /* still */ } }
  }

  /* ---------- Prüfen- & Zurücksetzen-Knopf + Inline-Lösungen ----------
     Prüfen nutzt dieselben Einheiten und Vergleiche wie die Punkte (einheiten(), 40-bewertung.js): "✓ richtig" erst bei
     vollem Wert, darunter "◐ teilweise", mit Tippfehler "· Schreibweise prüfen". Rückmeldung je Feld oder nur als Anzahl
     (<meta name="pruefen" content="anzahl">). Versuche je Bereich (Aufgabe, Teilabschnitt): data-pruefen an der Aufgabe
     oder <meta name="pruefen-versuche">, Zahl, 0 = kein Knopf, frei = unbegrenzt; ohne Angabe 3 bei Aufgaben mit Freitext
     (data-keys) oder Textfeld mit data-ok, sonst 1. Ein Knopf je Kapitel
     (section.ch, bei Lernschritten section.step, mit weniger als 2 davon die ganze Seite): "Kapitel zurücksetzen" leert alle
     Aufgaben mit Prüfknopf darin (auch richtige) und gibt alle Versuche darin frei. Mit nur einer Prüfeinheit im Kapitel
     gibt es ihn nicht (kein blindes Durchprobieren). Im Lehrkraft-Modus zählt nichts. Zähler im gespeicherten Stand (c); nach der Abgabe kein Prüfen.
     Interaktive Aufgaben (Prüfpunkte data-pruef-soll/-ist, 40-bewertung.js): Nach dem Prüfen meldet der Kern das Ergebnis
     an der Aufgabe als Ereignis "kern-geprueft" (detail: ok, teil, falsch, n), beim Zurücksetzen "kern-zuruecksetzen":
     Die Seite schreibt damit ihr Ergebnisfeld und leert ihre eigene Darstellung. Legt das Script der Seite die Prüfpunkte
     erst an, braucht die Aufgabe data-pruefpunkte (Knöpfe nach DOMContentLoaded). data-hint an der Aufgabe: Tipp, wenn noch
     nicht alles richtig ist. Fehlt eine Einheit (data-einheit), steht die richtige am Feld bzw. im Ergebnis (nur Anzahl).
     Gestufte Tipps (Aufgabe mit data-tipp2, data-tipp3 … an Feldern, Tabellenzeilen oder Listenpunkten, gedacht für Freitexte
     und Zahlenfelder mit mehreren Versuchen): 1. Prüfen data-hint der Aufgabe, n. Prüfen je noch nicht richtiger Stelle
     data-tipp<n> (fehlt die Stufe, die höchste darunter), im Kasten .tipp-stufe. Freitext mit data-keys: Tipps je Punkt mit
     " || " getrennt; ein Punkt = Begriffe mit gleicher Zugehörigkeit zu den ";"-Gruppen (so geht auch "mindestens k von n").
     data-tipp-regel am Freitext steht vor den Tipps. Name der Stelle: data-tipp-name, sonst "Nr. n" oder erste Zelle der
     Zeile. Bei <meta name="pruefen" content="anzahl"> nur data-hint (Tipps je Stelle verrieten, was falsch ist). Nie die Lösung. */
  var PRUEF_ANZAHL = metaWert('pruefen', 'felder') === 'anzahl', PF_ZEICHEN = { ok: '✓ richtig', teil: '◐ teilweise', falsch: '✗ falsch' };
  var pruefZahl = {}, pruefZurueck = {}, pruefKnoepfe = [];   /* Kennung des Bereichs → geprüft; Kennung des Kapitels (k1, s1, seite) → zurückgesetzt */
  function pruefAngaben(bereich) { return einheiten(bereich, 'pruefen'); }
  function offenesFeld(t) {   /* Freitext mit Schlüsselbegriffen oder Textfeld mit Lösung (Zahl, Wort): Raten hilft nicht */
    return $$('textarea[data-keys], input[data-ok]', t).some(function (f) { return f.type !== 'radio' && f.type !== 'checkbox' && !f.closest('details.sol, .sol-only, .sol-note, .print-alt, .feld-loes'); });
  }
  function versucheVon(t) {   /* Standard: 3 Versuche mit Freitext oder Zahlenfeld, sonst 1 (Auswahl lädt zum Durchprobieren ein) */
    var v = String(t.getAttribute('data-pruefen') || metaWert('pruefen-versuche', '') || (offenesFeld(t) ? '3' : '1')).trim().toLowerCase(), n = parseInt(v, 10);
    return v === 'frei' ? Infinity : n >= 0 ? n : 1;
  }
  function tippStufe(el, s) { for (; s >= 2; s--) { var v = el.getAttribute('data-tipp' + s); if (v) return v; } return ''; }
  function freitextPunkte(f) {   /* Schlüsselgruppen zurück in Punkte: gleiche Zugehörigkeit zu den ";"-Gruppen = ein Punkt */
    var sig = {}, reihe = [], g = {}, ord = [];
    (f.getAttribute('data-keys') || '').split(';').filter(function (k) { return k.trim(); }).forEach(function (kl, i) {
      kl.split('|').forEach(function (a) { a = a.trim(); if (!a) return; if (!sig.hasOwnProperty(a)) { sig[a] = []; reihe.push(a); } if (sig[a].indexOf(i) < 0) sig[a].push(i); });
    });
    reihe.forEach(function (a) { var s = sig[a].join(','); if (!g[s]) { g[s] = []; ord.push(s); } g[s].push(a); });
    return ord.map(function (s) { return g[s]; });
  }
  function punktDa(f, alts) {   /* wie freitextWert(): wörtlich oder mit Tippfehler */
    var v = norm(f.value), fv = fold(f.value), eigene = alts.map(fold);
    return alts.some(function (a) { return norm(a) && (v.indexOf(norm(a)) > -1 || fv.indexOf(fold(a)) > -1); }) ||
      alts.some(function (a) { var fa = fold(a); return tippFaehig(fa) && wortTreffer(fa, fv, eigene); });
  }
  function tippStelle(el, t) {
    if (el.getAttribute('data-tipp-name')) return el.getAttribute('data-tipp-name');
    var li = el.tagName === 'LI' ? el : el.closest('li');
    if (li && t.contains(li)) return 'Nr. ' + ([].indexOf.call(li.parentNode.children, li) + 1);
    var tr = el.closest('tr'); if (tr && tr.cells.length) return tr.cells[0].textContent.replace(/\s+/g, ' ').trim().slice(0, 40);
    return '';
  }
  function stufenTipp(t, falsche, stufe, max, letzter) {   /* Kasten mit dem Tipp dieser Stufe oder null */
    var tipps = [], regel = '', gesehen = [];
    if (stufe > 1) falsche.forEach(function (u) {
      var el = u.els[0] && u.els[0].closest('[data-tipp2]'); if (!el || !t.contains(el) || gesehen.indexOf(el) > -1) return; gesehen.push(el);
      if (el.tagName === 'TEXTAREA') {
        var ts = tippStufe(el, stufe).split(' || ');
        if (el.getAttribute('data-tipp-regel')) regel = el.getAttribute('data-tipp-regel');
        freitextPunkte(el).forEach(function (alts, i) { if (ts[i] && ts[i].trim() && !punktDa(el, alts)) tipps.push(['', ts[i].trim()]); });
      } else { var x = tippStufe(el, stufe); if (x) tipps.push([tippStelle(el, t), x]); }
    });
    var hint = t.getAttribute('data-hint') || '';
    if (!tipps.length && !hint) return null;
    var kasten = document.createElement('span'); kasten.className = 'tipp-stufe';
    var kopf = document.createElement('b'); kopf.textContent = 'Tipp' + (max > 1 ? ' ' + stufe + (max !== Infinity ? ' von ' + max : '') : '') + ': '; kasten.appendChild(kopf);
    if (!tipps.length) { kasten.appendChild(document.createTextNode(hint)); return kasten; }
    kasten.appendChild(document.createTextNode((regel ? regel + ' ' : '') + (letzter ? 'Letzter Versuch – diese' : 'Diese') + (regel ? ' Punkte fehlen noch:' : ' Stellen sieh dir noch einmal an:')));
    var ul = document.createElement('ul');
    tipps.forEach(function (x) { var li = document.createElement('li'); if (x[0]) { var b = document.createElement('b'); b.textContent = x[0] + ': '; li.appendChild(b); } li.appendChild(document.createTextNode(x[1])); ul.appendChild(li); });
    kasten.appendChild(ul);
    return kasten;
  }
  function tippWeg(box) { $$('.tipp-stufe', box).forEach(function (x) { x.parentNode.removeChild(x); }); }
  var aufgabeKenn = (function () { var no = {}, n = 0; tasks.forEach(function (t, i) { if (!t.id) no[i] = 'a' + (++n); }); return function (t) { var i = tasks.indexOf(t); return t.id || no[i]; }; })();
  function pruefStand() {   /* für snapshot(): nur, wenn schon geprüft wurde */
    var c = {}, z = {}, k, da = false;
    for (k in pruefZahl) { if (pruefZahl[k]) { c[k] = pruefZahl[k]; da = true; } }
    for (k in pruefZurueck) { if (pruefZurueck[k]) { z[k] = pruefZurueck[k]; da = true; } }
    return da ? { p: c, z: z } : null;
  }
  function pruefStandSetzen(c) {
    pruefZahl = {}; pruefZurueck = {};
    if (c && typeof c === 'object') {
      [['p', pruefZahl], ['z', pruefZurueck]].forEach(function (x) {
        var q = c[x[0]], k; if (!q || typeof q !== 'object') return;
        for (k in q) { if (q.hasOwnProperty(k) && typeof q[k] === 'number' && q[k] > 0) x[1][k] = q[k]; }
      });
    }
    pruefKnoepfe.forEach(function (k) { k.zeigen(true); });
  }
  function markeWeg(u) {
    var z = u.ziel, n = z && z.nextElementSibling;
    if (n && n.classList.contains('pf-mark')) n.remove();
    if (!z) return;
    z.classList.remove('pf-ok', 'pf-teil', 'pf-falsch');
    if (z.hasAttribute('data-pf-titel')) { z.title = z.getAttribute('data-pf-titel'); z.removeAttribute('data-pf-titel'); }
  }
  function marke(u, st, unscharf, einheit) {
    var z = u.ziel, txt = PF_ZEICHEN[st] + (unscharf && st !== 'falsch' ? ' · Schreibweise prüfen' : '') + (einheit && einheit.length ? ' · Einheit: ' + einheit.join(', ') : '');
    z.classList.add('pf-' + st);
    if (getComputedStyle(z).position === 'absolute' || (window.SVGElement && z instanceof SVGElement)) {   /* Feld auf einer Maßlinie oder Fläche einer Zeichnung: kein Text daneben, nur Rahmen und Hinweis */
      if (!z.hasAttribute('data-pf-titel')) z.setAttribute('data-pf-titel', z.title || '');
      z.title = txt; return;
    }
    var m = document.createElement('span'); m.className = 'pf-mark screen-only no-pdf ' + st; m.textContent = txt;
    z.insertAdjacentElement('afterend', m);
  }
  function bauePruefKnopf(bereich, text, vor, t, kenn) {
    var ein = pruefAngaben(bereich), max = versucheVon(t); if (!ein.length || max === 0) return null;
    var box = document.createElement('div'); box.className = 'pruef screen-only no-pdf';
    var b = document.createElement('button'); b.type = 'button'; b.className = 'btn-pruefen' + (text === 'Abschnitt prüfen' ? ' klein' : '');
    b.innerHTML = '<span class="ico" aria-hidden="true">&#10003;</span>' + esc(text) + '<span class="pruef-rest"></span>';
    var aus = document.createElement('span'); aus.className = 'pruef-aus'; aus.setAttribute('aria-live', 'polite');
    box.appendChild(b); box.appendChild(aus);
    if (vor && vor.parentNode === bereich) bereich.insertBefore(box, vor); else bereich.appendChild(box);
    function weg() { aus.textContent = ''; aus.className = 'pruef-aus'; tippWeg(box); }
    function uebrig() { return max === Infinity ? Infinity : max - (pruefZahl[kenn] || 0); }
    function bereit() { var ja = uebrig() > 0 && !ein.some(function (u) { return u.offen(); }); b.classList.toggle('bereit', ja); b.title = ja ? 'Alles ausgefüllt: Jetzt kannst du prüfen.' : b.disabled ? b.title : ''; }
    var k = { kenn: kenn, t: t, max: max, ein: ein, b: b, aus: aus, weg: weg };
    k.zeigen = function (nachLaden) {
      var n = uebrig(), lk = document.body.classList.contains('solOpen');
      b.disabled = n <= 0 && !lk;
      b.querySelector('.pruef-rest').textContent = max === Infinity || lk ? '' : n > 0 ? ' (noch ' + n + '×)' : '';
      b.title = b.disabled ? 'Schon geprüft: Hier gibt es keinen weiteren Prüfversuch.' : '';
      if (nachLaden && b.disabled && !aus.textContent) { aus.textContent = 'Schon geprüft.'; aus.className = 'pruef-aus'; }
      bereit();
    };
    pruefKnoepfe.push(k);
    k.zeigen();
    b.addEventListener('click', function () {
      if (b.disabled) return;
      $$('.pf-offen', bereich).forEach(function (x) { x.classList.remove('pf-offen'); });
      var offen = ein.filter(function (u) { return u.offen(); });
      if (offen.length) {   /* zählt nicht als Versuch */
        offen.forEach(function (u) { u.felder.forEach(function (f) { if (f) f.classList.add('pf-offen'); }); });
        aus.textContent = 'Fülle zuerst alle Felder aus. Noch offen: ' + offen.length + '. Die leeren Felder sind gestrichelt umrandet.';
        aus.className = 'pruef-aus hinweis';
        return;
      }
      var lk = document.body.classList.contains('solOpen');
      if (!lk && max !== Infinity) pruefZahl[kenn] = (pruefZahl[kenn] || 0) + 1;
      var versuch = lk || max === Infinity ? (k.lok = (k.lok || 0) + 1) : pruefZahl[kenn];
      var z = { ok: 0, teil: 0, falsch: 0 }, einh = [], falsche = [];
      tippWeg(box);
      pruefAngaben(bereich).forEach(markeWeg);
      ein.forEach(function (u) {
        var r = u.wert(), st = r.w >= 1 ? 'ok' : r.w > 0 ? 'teil' : 'falsch'; z[st]++; if (st !== 'ok') falsche.push(u);
        (r.einheit || []).forEach(function (e) { if (einh.indexOf(e) < 0) einh.push(e); });
        if (!PRUEF_ANZAHL) marke(u, st, r.unscharf, r.einheit);
      });
      var txt = z.ok + ' von ' + ein.length + ' richtig' + (z.teil ? ', ' + z.teil + ' teilweise richtig' : '') + (z.falsch ? ', ' + z.falsch + ' falsch' : '') + '.';
      txt += (z.teil || z.falsch) ? (PRUEF_ANZAHL ? ' Überlege noch einmal.' : ' Überlege bei den markierten Feldern noch einmal.') : ' Alles richtig!';
      if (PRUEF_ANZAHL && einh.length) txt += ' Achte auf die Einheit: ' + einh.join(', ') + '.';
      var gestuft = !PRUEF_ANZAHL && t.querySelector('[data-tipp2]'), kasten = null;
      if ((z.teil || z.falsch) && gestuft) kasten = stufenTipp(t, falsche, versuch, lk ? Infinity : max, !lk && uebrig() <= 0);
      else if ((z.teil || z.falsch) && t.getAttribute('data-hint')) txt += ' Tipp: ' + t.getAttribute('data-hint');   /* Hinweis der Aufgabe, nie die Lösung */
      aus.textContent = txt; aus.className = 'pruef-aus ' + ((z.teil || z.falsch) ? 'nochnicht' : 'gut');
      if (kasten) box.appendChild(kasten);
      t.dispatchEvent(new CustomEvent('kern-geprueft', { detail: { ok: z.ok, teil: z.teil, falsch: z.falsch, n: ein.length, bereich: bereich } }));
      k.zeigen();
      saveSoon();
    });
    function geaendert(ev) {
      var f = ev.target; if (!f || !f.closest) return;
      ein.forEach(function (u) { if (u.els.indexOf(f) > -1) markeWeg(u); });
      var o = f.closest('.pf-offen') || (f.classList.contains('pf-offen') ? f : null); if (o) o.classList.remove('pf-offen');
    }
    bereich.addEventListener('change', function (ev) { weg(); bereit(); geaendert(ev); });
    bereich.addEventListener('input', function (ev) { bereit(); if (ev.target && ev.target.matches && ev.target.matches('input, textarea')) { weg(); geaendert(ev); } });
    return k;
  }
  /* ---------- Zurücksetzen je Kapitel: ein Knopf am Ende des Kapitels (Lernschritts, sonst der Seite) ---------- */
  var ZR_MAIN = $('main'), ZR_KAP = $$('main > section.ch'), ZR_STEP = $$('main > section.step'), zrEinheiten = {}, zrListe = [];
  var ZR_ART = ZR_STEP.length >= 2 ? 'step' : ZR_KAP.length >= 2 && !ZR_STEP.length && !$('#tvApp') ? 'ch' : 'seite';
  function zurueckEinheit(t) {   /* Kapitel samt folgender Geschwister bis zum nächsten (wie die Reiter), Lernschritt oder Seite */
    if (!ZR_MAIN || !ZR_MAIN.contains(t) || t.closest('section.answers')) return null;
    var top = t; while (top.parentNode !== ZR_MAIN) top = top.parentNode;
    var art = 'seite', el = ZR_MAIN, kenn = 'seite';
    if (ZR_ART === 'step' && top.matches('section.step')) { art = 'step'; el = top; kenn = 's' + (ZR_STEP.indexOf(top) + 1); }
    else if (ZR_ART === 'ch') {
      for (var s = top; s && !s.matches('section.answers'); s = s.previousElementSibling) {
        if (s.matches('section.ch')) { art = 'ch'; el = s; kenn = 'k' + (ZR_KAP.indexOf(s) + 1); break; }
      }
    }
    var u = zrEinheiten[kenn]; if (u) return u;
    u = zrEinheiten[kenn] = { kenn: kenn, art: art, liste: [], warten: 0 }; zrListe.push(u);
    var box = u.box = document.createElement('div'); box.className = 'pruef zurueck-einheit screen-only no-pdf'; box.style.display = 'none';
    if (art === 'step') el.appendChild(box);   /* vor "Zurück/Weiter" (97-schritte.js) */
    else if (art === 'ch') {   /* nach dem letzten Teil des Kapitels: die Reiter (70-kapitel-…) nehmen den Kasten ins Kapitel */
      var letzt = el; while (letzt.nextElementSibling && !letzt.nextElementSibling.matches('section.ch, section.answers')) letzt = letzt.nextElementSibling;
      letzt.insertAdjacentElement('afterend', box);
    } else ZR_MAIN.insertBefore(box, $('main > section.answers'));
    return u;
  }
  var zrVon = tasks.map(zurueckEinheit);
  /* Aufgaben mit data-pruefpunkte: Die Seite legt ihre Prüfpunkte erst mit ihrem eigenen Script an, Knöpfe danach */
  tasks.forEach(function (t, i) {
    var u = zrVon[i];
    if (t.hasAttribute('data-pruefpunkte') && document.readyState === 'loading') {
      if (u) u.warten++;
      document.addEventListener('DOMContentLoaded', function () { pruefKnoepfeBauen(t); if (u && !--u.warten) zurueckKnopfBauen(u); });
    } else pruefKnoepfeBauen(t);
  });
  zrListe.forEach(function (u) { if (!u.warten) zurueckKnopfBauen(u); });
  function pruefKnoepfeBauen(t) {
    if (t.querySelector(':scope > .pruef') || t.hasAttribute('data-no-pruef')) return;
    var tk = aufgabeKenn(t), teile = $$('.teilab', t), knoepfe = [];
    teile.forEach(function (a, j) { knoepfe.push(bauePruefKnopf(a, 'Abschnitt prüfen', null, t, tk + '.' + (j + 1))); });
    var vorEl = t.querySelector(':scope > .lk-meta') || t.querySelector(':scope > details.sol');
    if (wertungOf(t) !== 'meinung' && wertungOf(t) !== 'bearbeitet' && !istEinstiegsCheck(t)) {
      knoepfe.push(bauePruefKnopf(t, teile.length ? 'Ganze Aufgabe prüfen' : 'Prüfen', vorEl, t, tk));
    }
    knoepfe = knoepfe.filter(Boolean);
    var felder = fieldsOf(t).filter(function (f) { return !f.readOnly; }), punkte = $$('[data-pruef-soll]', t), u = zrVon[tasks.indexOf(t)];
    /* nur Aufgaben mit Prüfknopf: Meinung, bearbeitet und data-no-pruef bleiben beim Zurücksetzen stehen */
    if (u && knoepfe.length && (felder.length || punkte.length)) u.liste.push({ t: t, felder: felder, punkte: punkte, knoepfe: knoepfe });
  }
  function aufgabeLeeren(e) {   /* Felder leeren (mit input/change), Marken, Ausgaben und Tipps weg */
    var t = e.t;
    e.felder.forEach(function (f) {
      var leer = (f.type === 'checkbox' || f.type === 'radio') ? !f.checked : !f.value;
      if (leer) return;
      if (f.type === 'checkbox' || f.type === 'radio') f.checked = false;
      else if (f.tagName === 'SELECT') f.selectedIndex = 0;
      else f.value = '';
      f.dispatchEvent(new Event('input', { bubbles: true })); f.dispatchEvent(new Event('change', { bubbles: true }));
    });
    $$('.pf-offen', t).forEach(function (x) { x.classList.remove('pf-offen'); });
    pruefAngaben(t).forEach(markeWeg);
    if (e.punkte.length) t.dispatchEvent(new CustomEvent('kern-zuruecksetzen'));   /* interaktive Aufgabe leert sich selbst */
    $$('.pruef-aus', t).forEach(function (a) { a.textContent = ''; a.className = 'pruef-aus'; }); tippWeg(t);
  }
  function zurueckKnopfBauen(u) {
    var alle = [], n = 0, box = u.box;
    u.liste.forEach(function (e) { alle = alle.concat(e.knoepfe); n += pruefAngaben(e.t).length; });
    var begrenzt = alle.some(function (k) { return k.max !== Infinity; });
    if (!u.liste.length || (begrenzt && n < 2)) { box.remove(); return; }   /* eine Prüfeinheit: kein Zurücksetzen (kein blindes Durchprobieren) */
    var wort = u.art === 'ch' ? 'Kapitel' : u.art === 'step' ? 'Schritt' : 'Alles', wo = u.art === 'ch' ? 'in diesem Kapitel' : u.art === 'step' ? 'in diesem Schritt' : 'auf dieser Seite';
    var z = document.createElement('button'); z.type = 'button'; z.className = 'btn-zurueck zuruecksetzen';
    z.innerHTML = '<span class="ico" aria-hidden="true">&#8634;</span>' + wort + ' zurücksetzen';
    z.title = 'Löscht alle Eingaben ' + wo + ', auch richtige, und gibt alle Prüfversuche ' + wo + ' zurück.';
    var aus = document.createElement('span'); aus.className = 'pruef-aus'; aus.setAttribute('aria-live', 'polite');
    var info = document.createElement('p'); info.className = 'zurueck-info';   /* Auswirkung deutlich vor dem Klick */
    info.innerHTML = '<b>Achtung:</b> Dieser Knopf löscht <b>alle Eingaben ' + wo + '</b>, auch richtige Antworten. Danach hast du alle Prüfversuche ' + wo + ' wieder.';
    box.appendChild(info); box.appendChild(z); box.appendChild(aus); box.style.display = '';
    function hinweisWeg() { if (aus.textContent) { aus.textContent = ''; aus.className = 'pruef-aus'; } }
    z.addEventListener('click', function (ev) {
      if (ev && ev.isTrusted && !window.confirm('Alle Eingaben ' + wo + ' löschen? Auch richtige Antworten werden gelöscht.')) return;
      u.liste.forEach(aufgabeLeeren); hinweisWeg();
      var benutzt = alle.some(function (k) { return k.max !== Infinity && pruefZahl[k.kenn]; });
      alle.forEach(function (k) { k.lok = 0; });
      if (!benutzt || document.body.classList.contains('solOpen')) return;
      pruefZurueck[u.kenn] = (pruefZurueck[u.kenn] || 0) + 1;   /* jedes Zurücksetzen: alle Versuche im Kapitel wieder frei (gezählt im Stand) */
      alle.forEach(function (k) { delete pruefZahl[k.kenn]; k.zeigen(); });
      aus.textContent = 'Neuer Versuch: Du kannst wieder prüfen.'; aus.className = 'pruef-aus hinweis';
      saveSoon();
    });
    document.addEventListener('input', hinweisWeg); document.addEventListener('change', hinweisWeg);
  }
  /* Lehrkraft-Modus an oder aus: Knöpfe neu zeigen (dort ohne Grenze) */
  new MutationObserver(function () { pruefKnoepfe.forEach(function (k) { k.zeigen(); }); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

  function imFeld() {
    var an = document.body.classList.contains('solOpen') || document.body.classList.contains('submitted');
    tasks.forEach(function (t) {
      var sol = t.querySelector(':scope > details.sol'); if (!sol) return;
      $$('.feld-loes', t).forEach(function (e) { e.remove(); });
      t.classList.toggle('loes-im-feld', an);
      if (!an) return;
      function badge(txt, ok) { var e = document.createElement('span'); e.className = 'feld-loes' + (ok ? ' stimmt' : ''); e.textContent = '✓ ' + txt; return e; }
      function nachFeld(f) {
        var g = (f.type === 'radio' || f.type === 'checkbox') ? $$('input[name="' + (f.name || '').replace(/"/g, '\\"') + '"]', t) : [f];
        var letzt = g[g.length - 1] || f, ziel = letzt.closest('label') || letzt;
        var tab = ziel.closest('table'); if (tab && !ziel.closest('.zu-tab')) return tab;
        var p = ziel.closest('p'); if (p && p.closest('.task') === t) return p;
        var n = ziel.nextElementSibling; return n && n.classList.contains('feld-loes') && !n.classList.contains('block') ? n : ziel;
      }
      $$('select', t).forEach(function (s) {
        if (s.closest('details.sol, .sol-only, .sol-note, .print-alt')) return;
        var ok = s.querySelector('option[data-ok]'); if (!ok) return;
        s.insertAdjacentElement('afterend', badge(ok.textContent, s.value === ok.value));
      });
      $$('input[type=radio][data-ok], input[type=checkbox][data-ok]', t).forEach(function (i) {
        if (i.closest('details.sol, .sol-only, .sol-note, .print-alt')) return;
        var l = i.closest('label') || i; l.appendChild(badge(i.checked ? 'richtig' : 'richtige Antwort', i.checked));
      });
      $$('input[type=text][data-ok], input[type=number][data-ok]', t).forEach(function (i) {
        if (i.closest('details.sol, .sol-only, .sol-note, .print-alt')) return;
        i.insertAdjacentElement('afterend', badge(i.getAttribute('data-ok').split('|')[0] + (i.getAttribute('data-einheit') ? ' ' + i.getAttribute('data-einheit').split(/[|;]/)[0] : ''), false));
      });
      var rest = document.createElement('div'); rest.className = 'feld-loes block rest';
      [].forEach.call(sol.childNodes, function (n) {
        if (n.nodeName === 'SUMMARY') return;
        if (n.nodeType === 1 && n.classList.contains('loes') && n.getAttribute('data-fuer')) {
          var f = t.querySelector('[data-k="' + n.getAttribute('data-fuer') + '"]');
          if (f) { var e = document.createElement('div'); e.className = 'feld-loes block'; e.innerHTML = n.innerHTML; $$('input, select, textarea', e).forEach(function (x) { x.remove(); }); nachFeld(f).insertAdjacentElement('afterend', e); return; }
        }
        if (n.nodeType === 1 || (n.nodeType === 3 && n.textContent.trim())) {
          var cl = n.cloneNode(true);
          if (cl.querySelectorAll) $$('input, select, textarea', cl).forEach(function (x) { var sp = document.createElement('span'); sp.textContent = x.value || ''; x.replaceWith(sp); });
          rest.appendChild(cl);
        }
      });
      if (rest.childNodes.length) {
        var k = document.createElement('b'); k.className = 'rest-kopf'; k.textContent = 'Lösungsvorschlag';
        rest.insertBefore(k, rest.firstChild);
        var anchor = t.querySelector(':scope > .pruef') || t.querySelector(':scope > .lk-meta') || sol;
        t.insertBefore(rest, anchor);
      }
    });
    rsZeigen(an);   /* Rechtschreibung der Freitexte (52-rechtschreibung.js) */
  }

  /* ---------- Ampel ---------- */
  var AMPEL_GELB = 40, AMPEL_STERN = 90;
  var AMPEL_TEXT = { rot: 'Es ist noch viel zu tun', gelb: 'Es ist nicht mehr weit', gruen: 'Bestehensgrenze erreicht', stern: 'Profilevel erreicht' };
  function passMark() { try { var p = lms && lms.connected && lms.passMark ? +lms.passMark() : 70; return p > 0 ? p : 70; } catch (e) { return 70; } }
  function ampel() {
    var a = $('#ampel');
    if (!scored) { if (a) a.hidden = true; return; }
    if (!a) { a = document.createElement('div'); a.id = 'ampel'; a.setAttribute('role', 'status'); a.setAttribute('aria-live', 'polite'); document.body.appendChild(a); }
    var sc = pageScore(), pm = passMark(), k = (sc > AMPEL_STERN && sc >= pm) ? 'stern' : sc >= pm ? 'gruen' : sc >= AMPEL_GELB ? 'gelb' : 'rot';
    if (a.className !== k) { a.className = k; a.textContent = AMPEL_TEXT[k]; }
    a.hidden = false;
  }

  /* ---------- Rechtschreibung nach der Abgabe (Unterrichtsprinzip Deutsch) ----------
     Nach der Abgabe (und im Lehrkraft-Modus) steht unter jedem Freitext (textarea) die Liste der Wörter, die falsch
     geschrieben sind, mit der richtigen Schreibweise daneben. Die Eingabe selbst bleibt unverändert. Geprüft wird ohne Netz
     und ohne vollständiges Wörterbuch nur gegen den Wortschatz der Seite (Texte, Aufgaben, Lösungsvorschläge, beim Laden
     gesammelt) und eine kleine Liste häufiger Fehler (RS_HAEUFIG):
       - Tippfehler ab 6 Buchstaben: ein Wort der Seite mit gleichem Anfangsbuchstaben liegt eindeutig am nächsten
         (Abstand nach Levenshtein 1, ab 10 Buchstaben 2); andere Formen desselben Stamms (Endungen RS_ENDUNG, z. B.
         Werkstoffe zu Werkstoffs, Stähle zu Stahl) und Zusammensetzungen aus zwei Wörtern der Seite gelten nicht als Fehler,
       - ae, oe, ue statt ä, ö, ü, wenn die Seite das Wort mit Umlaut schreibt,
       - kleingeschriebene Nomen ab 6 Buchstaben: Die Seite schreibt das Wort (oder seinen Stamm) nur groß, auch mitten
         im Satz; Wörter auf -en, -ern, -eln nur mit sicherer Nomen-Endung (-ungen, -heiten …), sonst wären es Verben.
     Keine Grammatik, keine Wörter, die die Seite nicht kennt. Kein Einfluss auf die Punkte. Nur auf deutschen Seiten
     (lang="de"), aus mit <meta name="rechtschreibung" content="aus">. */
  var RS_AN = metaWert('rechtschreibung', 'an') !== 'aus' && /^(de|)$/i.test((document.documentElement.lang || '').slice(0, 2));
  var RS_BU = 'A-Za-zÄÖÜäöüß', RS_MIN = 6;
  var RS_ENDUNG = ['e', 'n', 's', 'en', 'er', 'es', 'em', 'ern', 'ens', 'st', 't', 'te', 'ten', 'ter', 'tes', 'et', 'est', 'nen'];
  var RS_HAEUFIG = {
    vieleicht: 'vielleicht', vileicht: 'vielleicht', warscheinlich: 'wahrscheinlich', nähmlich: 'nämlich', ziehmlich: 'ziemlich',
    eigendlich: 'eigentlich', entgültig: 'endgültig', agressiv: 'aggressiv', standart: 'Standard', maschiene: 'Maschine',
    maschienen: 'Maschinen', reperatur: 'Reparatur', reperieren: 'reparieren', rythmus: 'Rhythmus', rhytmus: 'Rhythmus',
    packet: 'Paket', addresse: 'Adresse', interresant: 'interessant', wiederstand: 'Widerstand', wiederspruch: 'Widerspruch',
    wiedersprechen: 'widersprechen', ergebniss: 'Ergebnis', kenntniss: 'Kenntnis', verhältniss: 'Verhältnis',
    vorraussetzung: 'Voraussetzung', vorraus: 'voraus', seperat: 'separat', paralell: 'parallel', parralel: 'parallel',
    temparatur: 'Temperatur', symetrisch: 'symmetrisch', symetrie: 'Symmetrie', tolleranz: 'Toleranz', akkustik: 'Akustik',
    ingeneur: 'Ingenieur', lizens: 'Lizenz', tip: 'Tipp', garnicht: 'gar nicht', zuende: 'zu Ende', zumindestens: 'zumindest'
  };
  var rsWort = {}, rsUmlaut = {}, rsLang = [], rsStamm = {};   /* klein -> { form, nomen, klein }; ohne Umlaut -> Wort; Wörter ab RS_MIN; Stämme */
  var RS_NOMEN_END = ['e', 'n', 's', 'en', 'es', 'er', 'ern', 'ens', 'nen'];   /* Endungen von Nomen (nicht -t, -et, -st: Verben) */
  function rsStaemme(k, ends) { var st = [k]; (ends || RS_ENDUNG).forEach(function (en) { if (k.length - en.length >= 4 && k.slice(-en.length) === en) st.push(k.slice(0, -en.length)); }); return st; }
  function rsOhneUmlaut(k) { return k.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue'); }
  (function rsSammeln() {   /* beim Laden: noch keine Eingaben im Text der Seite */
    if (!RS_AN) return;
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: function (n) {
      var p = n.parentNode; return p && p.closest && !p.closest('script, style, textarea, .pf-mark, .feld-loes, .rs-hinweis') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    } }), n;
    while ((n = w.nextNode())) {
      var t = n.nodeValue, re = new RegExp('[' + RS_BU + ']+', 'g'), m, erst = true;
      while ((m = re.exec(t))) {
        var wort = m[0], k = wort.toLowerCase(), anfang = erst || /[.!?:"„“(•–]\s*$/.test(t.slice(Math.max(0, m.index - 3), m.index));
        erst = false;
        if (wort.length < 2) continue;
        var e = rsWort[k] || (rsWort[k] = { form: wort, nomen: false, klein: false });
        if (wort[0] !== wort[0].toUpperCase()) { e.klein = true; e.form = wort; }
        else if (!anfang && wort !== wort.toUpperCase()) { e.nomen = true; if (!e.klein) e.form = wort; }
      }
    }
    Object.keys(rsWort).forEach(function (k) {
      if (/[äöü]/.test(k)) rsUmlaut[rsOhneUmlaut(k)] = k;
      if (k.length >= RS_MIN) rsLang.push(k);
      rsStaemme(k).forEach(function (st) { if (!rsStamm[st] || rsWort[k].nomen) rsStamm[st] = k; });
    });
  })();
  function rsGross(w, k, e) {   /* klein geschriebenes Nomen: nur sichere Fälle (ab 6 Buchstaben, kein möglicher Infinitiv wie schweißen) */
    return e.nomen && !e.klein && k.length >= 6 && w[0] !== w[0].toUpperCase() &&
      (!/(en|ern|eln)$/.test(k) || /(ungen|heiten|keiten|schaften|ionen|nissen)$/.test(k)) ? w[0].toUpperCase() + w.slice(1) : null;
  }
  function rsForm(k) { var e = rsWort[k]; return e.nomen && !e.klein ? k[0].toUpperCase() + k.slice(1) : e.klein ? k : e.form; }
  function rsGebeugt(k) {   /* Wort der Seite mit demselben Stamm (Werkstoffe, Werkstoffs; auch Mehrzahl mit Umlaut), sonst true für eine
                               Zusammensetzung aus zwei Wörtern der Seite, sonst null */
    var st = rsStaemme(k), i, x;
    for (i = 0; i < st.length; i++) { x = rsStamm[st[i]] || rsStamm[st[i].replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u')]; if (x) return x; }
    for (var j = 4; j <= k.length - 4; j++) { if (rsWort[k.slice(0, j)] && rsWort[k.slice(j)]) return true; }
    return null;
  }
  function rsVorschlag(w, k) {
    if (RS_HAEUFIG.hasOwnProperty(k)) return RS_HAEUFIG[k];
    var e = rsWort[k];
    if (e) return rsGross(w, k, e);
    if (rsUmlaut[k]) return rsForm(rsUmlaut[k]);
    var g = rsGebeugt(k);
    if (g) {   /* groß nur, wenn beide Formen über Nomen-Endungen zusammenhängen (kohlenstoffgehalte, nicht schadet zu Schaden) */
      var gs = rsStaemme(g, RS_NOMEN_END);
      return g !== true && rsStaemme(k, RS_NOMEN_END).some(function (x) { return gs.indexOf(x) > -1; }) ? rsGross(w, k, rsWort[g]) : null;
    }
    if (k.length < RS_MIN) return null;
    var grenze = k.length >= 10 ? 2 : 1, best = null, bestD = grenze + 1, doppelt = false;
    rsLang.forEach(function (p) {
      if (p[0] !== k[0] || Math.abs(p.length - k.length) > grenze) return;
      var d = lev(k, p);
      if (d < bestD) { best = p; bestD = d; doppelt = false; } else if (d === bestD && d <= grenze) doppelt = true;
    });
    return best && !doppelt ? rsForm(best) : null;
  }
  function rsFehler(text) {   /* [[geschrieben, richtig], …] in der Reihenfolge der Eingabe, jedes Wort einmal */
    var aus = [], gesehen = {}, re = new RegExp('[' + RS_BU + ']+', 'g'), m;
    while ((m = re.exec(text))) {
      var w = m[0], k = w.toLowerCase(), r;
      if (gesehen[w] || w.length < 3 || w === w.toUpperCase()) continue;   /* Abkürzungen wie CNC bleiben */
      gesehen[w] = 1;
      if (/[0-9]/.test(text.charAt(m.index - 1) + text.charAt(m.index + w.length))) continue;   /* Teil einer Bezeichnung wie S235JR */
      if ((r = rsVorschlag(w, k)) && r !== w) aus.push([w, r]);
    }
    return aus;
  }
  function rsZeigen(an) {
    $$('.rs-hinweis').forEach(function (e) { e.remove(); });
    if (!RS_AN || !an) return;
    $$('main textarea:not(.note-in)').forEach(function (f) {
      if (f.closest('details.sol, .sol-only, .sol-note, .print-alt, .answers') || !f.value.trim()) return;
      var liste = rsFehler(f.value); if (!liste.length) return;
      var box = document.createElement('div'); box.className = 'feld-loes block rs-hinweis';
      box.innerHTML = '<b>Rechtschreibung:</b> Diese Wörter hast du falsch geschrieben. So schreibt man sie richtig:<ul>' +
        liste.map(function (x) { return '<li><s>' + esc(x[0]) + '</s> → <b>' + esc(x[1]) + '</b></li>'; }).join('') + '</ul>';
      var ziel = f.nextElementSibling && f.nextElementSibling.classList.contains('pf-mark') ? f.nextElementSibling : f;
      ziel.insertAdjacentElement('afterend', box);
    });
  }

  /* ---------- Einstiegs-Check (data-rolle="einstiegs-check"): zählt selbst, empfiehlt einen Lernpfad, 0 Punkte ---------- */
  /* Prüft alle Felder mit Lösung (Auswahl, Text, Zahl, Kreuze und Freitexte mit data-keys). Ab data-profi-ab Prozent richtig
     (Standard 75) empfiehlt er den Profi-Pfad, sonst den Einsteiger-Pfad. Er empfiehlt nur, die Lernenden wählen selbst. */
  function einstiegsEinheiten(t) { return einheiten(t, 'pruefen'); }   /* wie der Prüfen-Knopf, mit Freitexten */
  tasks.forEach(function (t) {
    if (!istEinstiegsCheck(t)) return;
    var ein = einstiegsEinheiten(t); if (!ein.length) return;
    var ab = parseFloat(String(t.getAttribute('data-profi-ab') || '').replace(',', '.'));
    if (!(ab > 0 && ab <= 100)) ab = 75;
    var box = t.querySelector(':scope > .pruef'), vorEl = t.querySelector(':scope > .lk-meta') || t.querySelector(':scope > details.sol');
    if (!box) {
      box = document.createElement('div'); box.className = 'pruef screen-only no-pdf';
      if (vorEl && vorEl.parentNode === t) t.insertBefore(box, vorEl); else t.appendChild(box);
    }
    var b = document.createElement('button'); b.type = 'button'; b.className = 'btn-pruefen btn-einstieg';
    b.innerHTML = '<span class="ico" aria-hidden="true">&#10003;</span>Auswerten';
    var aus = box.querySelector('.pruef-aus');
    if (!aus) { aus = document.createElement('span'); aus.className = 'pruef-aus'; aus.setAttribute('aria-live', 'polite'); box.appendChild(aus); }
    box.insertBefore(b, box.firstChild);
    b.addEventListener('click', function () {
      $$('.pf-offen', t).forEach(function (x) { x.classList.remove('pf-offen'); });
      var offen = ein.filter(function (u) { return u.offen(); });
      if (offen.length) {
        offen.forEach(function (u) { u.felder.forEach(function (f) { if (f) f.classList.add('pf-offen'); }); });
        aus.textContent = 'Beantworte zuerst alle Fragen. Noch offen: ' + offen.length + '.';
        aus.className = 'pruef-aus hinweis';
        return;
      }
      var r = ein.filter(function (u) { return u.wert().w >= 1; }).length, profi = r * 100 / ein.length >= ab;
      aus.textContent = r + ' von ' + ein.length + ' richtig. Empfehlung: ' +
        (profi ? 'Profi-Pfad (Prüfungsniveau und Profiniveau).' : 'Einsteiger-Pfad (Einsteigerniveau und Prüfungsniveau).') +
        ' Dieser Check gibt keine Punkte.';
      aus.className = 'pruef-aus ' + (profi ? 'gut' : 'nochnicht');
    });
    t.addEventListener('input', function () { aus.textContent = ''; aus.className = 'pruef-aus'; });
    t.addEventListener('change', function () { aus.textContent = ''; aus.className = 'pruef-aus'; });
  });

  /* ---------- Reihenfolge sortieren (Bausteine zum Schieben statt Auswahl) ----------
     Zwei Formen in einer Tabelle (oder Liste), je Zeile ein Auswahlfeld, ab 3 Zeilen, alle mit data-k:
     - Nummern: jede Auswahl hat genau die Nummern 1 bis n (n = Zahl der Zeilen), je Zeile mindestens eine richtige
       (data-ok); der Baustein ist die Zeile. Mit data-vor="<data-k>, …" an der Auswahl zählt ein Schritt als richtig, wenn
       alle genannten vor ihm stehen (mehrere richtige Reihenfolgen, 40-bewertung.js), data-ok ist dann eine Musterlösung.
       Rangfolge ohne richtig und falsch (data-wertung="meinung" oder "bearbeitet"): ohne data-ok. Eingabefelder in einer
       Zeile (z. B. "Mein eigener Wert") wandern in den Baustein, in der Tabelle steht für den Druck eine Lücke.
     - Plätze: die Zeilen sind als Plätze beschriftet ("1.", "Schritt 2"), jede Auswahl hat dieselben n Schritte, jeder
       Schritt einmal richtig; der Baustein ist der Schritt.
     Am Bildschirm zeigt der Kern statt der Tabelle Karten (Bausteine): mit der Maus überall greifen, am Handy am Griff ⠿,
     oder mit ▲ ▼. Die gezogene Karte folgt dem Zeiger, die anderen rutschen nach. Die Tabelle bleibt die Daten (unsichtbar
     am Bildschirm, im Druck wie bisher): Jede Bewegung schreibt in die Auswahlfelder (Punkte, Prüfen, Speichern, Lösung).
     Prüfen ohne Bewegung übernimmt die Startreihenfolge. Markierungen des Prüfens und die Lösung (Lehrkraft-Modus, nach
     der Abgabe) stehen an den Karten. Erkannt nur, wenn der Aufgabentext (Titel, Anweisung) "Reihenfolge", "Rangfolge",
     "Schrittfolge", "Ablauf", "nacheinander", "zuerst" oder "sortier…" enthält, sonst ist es eine Zuordnung; erzwingen mit
     data-sortieren="ja", abschalten mit data-sortieren="nein" an der Aufgabe. Nach der Abgabe gesperrt. */
  var sortGruppen = [];
  function sortWerte(s) { return [].filter.call(s.options, function (o) { return o.value.trim() !== ''; }); }
  function sortErkennen(t) {
    var an = (t.getAttribute('data-sortieren') || '').toLowerCase();
    if (an === 'nein') return;
    var text = [].filter.call(t.childNodes, function (c) { return !(c.nodeType === 1 && c.matches('details.sol, .pruef, table, ol, ul, .tw')); }).map(function (c) { return c.textContent; }).join(' ');
    if (an !== 'ja' && !/reihenfolge|rangfolge|schrittfolge|ablauf|nacheinander|zuerst|sortier/i.test(text)) return;   /* sonst eine Zuordnung */
    var nach = new Map();
    $$('select', t).forEach(function (s) {
      if (s.closest('details.sol, .sol-only, .sol-note, .print-alt, .feld-loes')) return;
      var z = s.closest('tr') || s.closest('li'); if (!z || !t.contains(z)) return;
      if (!nach.has(z.parentNode)) nach.set(z.parentNode, []);
      nach.get(z.parentNode).push({ z: z, s: s });
    });
    var frei = wertungOf(t) === 'meinung' || wertungOf(t) === 'bearbeitet';
    nach.forEach(function (eintr, eltern) {
      var n = eintr.length; if (n < 3) return;
      if (!eintr.every(function (e) { return $$('select', e.z).length === 1 && e.s.getAttribute('data-k') && (frei || e.s.querySelector('option[data-ok]')) && sortWerte(e.s).length === n; })) return;
      var w0 = sortWerte(eintr[0].s).map(function (o) { return o.value.trim(); });
      var nummern = eintr.every(function (e) { var w = sortWerte(e.s).map(function (o) { return o.value.trim(); }); for (var i = 1; i <= n; i++) if (w.indexOf(String(i)) < 0) return false; return true; });
      if (nummern) { sortGruppen.push(sortBauen(t, eltern, eintr, 'nummern', null)); return; }
      var platz = eintr.every(function (e, p) {   /* Zeile ist als Platz beschriftet: "1.", "2", "Schritt 3" */
        var m = /^(?:schritt\s*)?(\d+)\.?$/i.exec(sortZeilenText(e).textContent.replace(/\s+/g, ' ').trim());
        return m && +m[1] === p + 1;
      });
      if (!platz) return;
      var gleich = eintr.every(function (e) { return sortWerte(e.s).map(function (o) { return o.value.trim(); }).join('\u0001') === w0.join('\u0001'); });
      var ok = eintr.map(function (e) { var o = e.s.querySelectorAll('option[data-ok]'); return o.length === 1 ? o[0].value.trim() : null; });
      if (gleich && ok.every(Boolean) && ok.slice().sort().join('\u0001') === w0.slice().sort().join('\u0001')) sortGruppen.push(sortBauen(t, eltern, eintr, 'plaetze', w0));
    });
  }
  function sortZeilenText(e) {   /* Inhalt der Zeile ohne Auswahl, Druckfassung und Markierungen */
    var box = document.createElement('span'); box.className = 'sort-text';
    var teile = e.z.tagName === 'TR' ? [].filter.call(e.z.cells, function (c) { return !c.contains(e.s); }) : [e.z];
    teile.forEach(function (c, i) {
      var echt = $$('input, textarea', c).filter(function (f) { return !f.readOnly && f.type !== 'hidden' && !f.closest('.print-alt'); });
      var k = c.cloneNode(true), kopie = $$('input, textarea', k).filter(function (f) { return !f.readOnly && f.type !== 'hidden' && !f.closest('.print-alt'); });
      echt.forEach(function (f, j) {   /* Eingabefeld in den Baustein, im Druck eine Lücke */
        var luecke = document.createElement('span'); luecke.className = 'print-alt sort-luecke'; luecke.textContent = '____________________';
        f.parentNode.insertBefore(luecke, f); kopie[j].parentNode.replaceChild(f, kopie[j]);
      });
      $$('select, .print-alt, .pf-mark, .feld-loes, .tipp-stufe', k).forEach(function (x) { x.parentNode.removeChild(x); });
      $$('[id]', k).forEach(function (x) { x.removeAttribute('id'); });
      if (i) box.appendChild(document.createTextNode(' · '));
      while (k.firstChild) box.appendChild(k.firstChild);
    });
    return box;
  }
  function sortSetzen(s, v) {
    if (s.value.trim() === v) return false;
    [].some.call(s.options, function (o, j) { if (o.value.trim() === v) { s.selectedIndex = j; return true; } return false; });
    return true;
  }
  function sortBauen(t, eltern, eintr, form, schritte) {
    var tab = eltern.closest('table') || eltern, n = eintr.length, selbst = false, g = { t: t };
    t.classList.add('sort-an'); tab.classList.add('sort-quelle');
    var liste = document.createElement('ol'); liste.className = 'sort-liste screen-only no-pdf';
    var hinweis = document.createElement('p'); hinweis.className = 'sort-hinweis screen-only no-pdf';
    hinweis.textContent = 'Schiebe die Bausteine mit der Maus (am Handy am Griff ⠿) oder mit ▲ ▼ in die richtige Reihenfolge: oben steht, was zuerst kommt.';
    tab.insertAdjacentElement('beforebegin', hinweis); hinweis.insertAdjacentElement('afterend', liste);
    function gesperrt() { return eintr.some(function (e) { return e.s.disabled; }); }
    function karten() { return [].slice.call(liste.children); }
    function nr(k) { return +k.getAttribute('data-i'); }
    /* Form-Teil: Karte i ist Zeile i (Nummern) oder Schritt i (Plätze) */
    function gelesen() {   /* Reihenfolge der Karten aus den Auswahlfeldern oder null */
      if (!eintr.every(function (e) { return e.s.value.trim() !== ''; })) return null;
      if (form === 'nummern') return eintr.map(function (e, i) { return i; }).sort(function (a, b) { return +eintr[a].s.value.trim() - +eintr[b].s.value.trim() || a - b; });
      var r = eintr.map(function (e) { return schritte.indexOf(e.s.value.trim()); });
      return r.slice().sort().join() === r.map(function (x, i) { return i; }).sort().join() ? r : null;
    }
    function schreiben() {
      var r = karten().map(nr), geaendert = [];
      eintr.forEach(function (e, p) {
        var v = form === 'nummern' ? String(r.indexOf(p) + 1) : schritte[r[p]];
        if (sortSetzen(e.s, v)) geaendert.push(e.s);
      });
      return geaendert;
    }
    function feldVon(k) { return form === 'nummern' ? eintr[nr(k)].s : eintr[karten().indexOf(k)].s; }
    function richtigVon(k) {
      if (form === 'nummern') { var s = eintr[nr(k)].s, r = $$('option[data-ok]', s).map(function (o) { return o.value.trim() + '.'; }).join(' oder '); return r && s.hasAttribute('data-vor') ? 'z. B. ' + r : r; }
      var p = -1; eintr.forEach(function (e, j) { if (e.s.querySelector('option[data-ok]').value.trim() === schritte[nr(k)]) p = j; });
      return (p + 1) + '.';
    }
    function nummernZeigen() {
      var sp = gesperrt();
      karten().forEach(function (k, i) {
        k.querySelector('.sort-nr').textContent = (i + 1) + '.';
        var b = k.querySelectorAll('.sort-pfeil'); b[0].disabled = sp || i === 0; b[1].disabled = sp || i === n - 1;
      });
      liste.classList.toggle('aus', sp);
    }
    function zustand() {   /* Prüf-Markierungen der Auswahlfelder an die Karten */
      karten().forEach(function (k) {
        var c = feldVon(k).classList, st = c.contains('pf-ok') ? 'ok' : c.contains('pf-teil') ? 'teil' : c.contains('pf-falsch') ? 'falsch' : '';
        k.classList.remove('ok', 'teil', 'falsch'); if (st) k.classList.add(st);
        k.classList.toggle('offen', c.contains('pf-offen'));
        k.querySelector('.sort-marke').textContent = st ? PF_ZEICHEN[st] : '';
      });
    }
    function eintragen() {   /* Ereignisse wie bei einer Wahl von Hand */
      selbst = true;
      schreiben().forEach(function (s) { s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); });
      selbst = false; nummernZeigen();
    }
    function gleiten(tun) {   /* andere Karten rutschen sanft an ihren neuen Platz */
      var alt = karten(), vor = alt.map(function (k) { return k.getBoundingClientRect().top; });
      tun();
      alt.forEach(function (k, i) {
        if (k.classList.contains('zieht')) return;
        var d = vor[i] - k.getBoundingClientRect().top; if (!d) return;
        k.style.transition = 'none'; k.style.transform = 'translateY(' + d + 'px)';
        requestAnimationFrame(function () { k.style.transition = 'transform .15s ease'; k.style.transform = ''; });
      });
    }
    function schieben(k, um) {
      if (gesperrt()) return;
      var r = karten(), i = r.indexOf(k), j = i + um; if (j < 0 || j >= r.length) return;
      gleiten(function () { liste.insertBefore(k, um < 0 ? r[j] : r[j].nextSibling); });
      eintragen();
    }
    var anzahl = form === 'nummern' ? n : schritte.length;
    for (var i = 0; i < anzahl; i++) {
      var k = document.createElement('li'); k.className = 'sort-karte'; k.setAttribute('data-i', i);
      k.innerHTML = '<span class="sort-nr"></span><span class="sort-griff" aria-hidden="true" title="Ziehen zum Verschieben">⠿</span>';
      if (form === 'nummern') k.appendChild(sortZeilenText(eintr[i]));
      else { var tx = document.createElement('span'); tx.className = 'sort-text'; tx.textContent = sortWerte(eintr[0].s)[i].textContent; k.appendChild(tx); }
      k.insertAdjacentHTML('beforeend', '<span class="sort-marke"></span><span class="sort-loes"></span><span class="sort-pfeile">' +
        '<button type="button" class="sort-pfeil" aria-label="nach oben schieben" title="nach oben">▲</button>' +
        '<button type="button" class="sort-pfeil" aria-label="nach unten schieben" title="nach unten">▼</button></span>');
      liste.appendChild(k);
    }
    eintr.forEach(function (e) {
      new MutationObserver(zustand).observe(e.s, { attributes: true, attributeFilter: ['class'] });
      e.s.addEventListener('change', function () { if (!selbst) g.ordnen(); });   /* Zurücksetzen, Laden */
    });
    g.loesung = function () {
      var an = document.body.classList.contains('solOpen') || document.body.classList.contains('submitted');
      karten().forEach(function (k) { var r = an ? richtigVon(k) : ''; k.querySelector('.sort-loes').textContent = r ? '✓ ' + r : ''; });
      nummernZeigen();
    };
    liste.addEventListener('click', function (ev) {
      var b = ev.target.closest('.sort-pfeil'); if (!b) return;
      var k = b.closest('.sort-karte'), oben = b === k.querySelector('.sort-pfeil');
      schieben(k, oben ? -1 : 1);
      if (b.disabled) { var o = k.querySelector('.sort-pfeil:not(:disabled)'); if (o) o.focus(); } else b.focus();
    });
    var zug = null;
    liste.addEventListener('pointerdown', function (ev) {
      if (gesperrt() || ev.button > 0 || ev.target.closest('button, a, input, textarea, select')) return;
      if (ev.pointerType !== 'mouse' && !ev.target.closest('.sort-griff')) return;   /* am Handy nur am Griff, sonst scrollt die Seite nicht */
      var k = ev.target.closest('.sort-karte'); if (!k) return;
      ev.preventDefault();
      try { liste.setPointerCapture(ev.pointerId); } catch (e) { /* still */ }
      zug = { k: k, y0: ev.clientY, oben0: k.offsetTop, bewegt: false };
      k.classList.add('zieht');
    });
    liste.addEventListener('pointermove', function (ev) {
      if (!zug) return;
      var k = zug.k, r = karten(), i = r.indexOf(k), y = ev.clientY, davor = r[i - 1], danach = r[i + 1];
      if (davor && y < davor.getBoundingClientRect().top + davor.offsetHeight / 2) { gleiten(function () { liste.insertBefore(k, davor); }); zug.bewegt = true; nummernZeigen(); }
      else if (danach && y > danach.getBoundingClientRect().top + danach.offsetHeight / 2) { gleiten(function () { liste.insertBefore(k, danach.nextSibling); }); zug.bewegt = true; nummernZeigen(); }
      k.style.transform = 'translateY(' + (y - zug.y0 - (k.offsetTop - zug.oben0)) + 'px)';
    });
    function ende() {
      if (!zug) return;
      var k = zug.k, bewegt = zug.bewegt; zug = null;
      k.classList.remove('zieht'); k.style.transition = 'transform .15s ease'; k.style.transform = '';
      if (bewegt) eintragen();
    }
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (a) { liste.addEventListener(a, ende); });
    document.addEventListener('click', function (ev) {   /* Prüfen ohne Bewegung: Startreihenfolge gilt */
      var b = ev.target.closest && ev.target.closest('.btn-pruefen');
      if (b && t.contains(b) && !gesperrt() && eintr.every(function (e) { return e.s.value.trim() === ''; })) eintragen();
    }, true);
    g.ordnen = function () {   /* Karten nach den Auswahlfeldern (nach Laden, Zurücksetzen), sonst Startreihenfolge */
      var r = gelesen(), alle = karten().sort(function (a, b) { return nr(a) - nr(b); });
      (r || alle.map(nr)).forEach(function (i) { liste.appendChild(alle[i]); });
      zustand(); nummernZeigen();
    };
    g.ordnen(); g.loesung();
    return g;
  }
  tasks.forEach(sortErkennen);
  if (sortGruppen.length) {
    document.addEventListener('kern-wiederhergestellt', function () { sortGruppen.forEach(function (g) { g.ordnen(); }); });
    new MutationObserver(function () { sortGruppen.forEach(function (g) { g.loesung(); }); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }

  /* ---------- Abgabe ---------- */
  var locked = [];
  function lockFields() {
    locked = [];
    allFields.forEach(function (f) {
      var p = (f.tagName === 'TEXTAREA' || (f.tagName === 'INPUT' && /^(text|number|search|email|url|tel)$/.test(f.type))) ? 'readOnly' : 'disabled';
      if (!f[p]) { f[p] = true; locked.push([f, p]); }
    });
  }
  function unlockFields() { locked.forEach(function (x) { x[0][x[1]] = false; }); locked = []; }
  function showSubmitted() {
    submitted = true;
    document.body.classList.add('submitted');
    lockFields();
    update();
    imFeld();
    $('#subBtn').hidden = true;
    $('#unsubBtn').hidden = false;
    var sc = pageScore();
    $('#resultInfo').textContent = 'Abgegeben' + (subDate ? ' am ' + subDate : '') + ': ' + sc + ' %' + (sc >= passMark() ? ' (bestanden)' : ' (nicht bestanden, Grenze ' + passMark() + ' %)');
    if (!$('#subNote')) {
      var m = document.createElement('div'), mn = $('main');
      m.className = 'merke'; m.id = 'subNote';
      m.innerHTML = '<b>Abgegeben.</b> Deine Antworten sind gesperrt. Bei jeder Aufgabe steht jetzt deine Bewertung und der Lösungsvorschlag. ' +
                    'Vergleiche vor allem die Aufgaben "ohne automatische Bewertung" mit der Lösung – darunter kannst du eigene Notizen zum Vergleich eintragen. ' +
                    'Mit "Als PDF speichern" bekommst du Antworten, Lösungsvorschläge und deine Notizen. ' +
                    'Aus Versehen abgegeben? Deine Lehrkraft kann die Abgabe zurücknehmen.';
      mn.insertBefore(m, mn.firstChild);
    }
    try { document.dispatchEvent(new CustomEvent('abgabe', { detail: { an: true } })); } catch (e) { /* still */ }
  }
  /* Abgabe-Dialog: Beide Lernpfade bestehen (Einsteiger + Prüfung oder Prüfung + Profi). Offen im Prüfungsniveau ist immer
     ein Hinweis wert; Einsteiger- und Profiniveau sind freiwillig, sobald die Bestehensgrenze erreicht ist. Darunter bringt
     jede offene Aufgabe noch Punkte. */
  function openSub() {
    var req = [], opt = 0, unchecked = [], gruen = pageScore() >= passMark();
    tasks.forEach(function (t, i) {
      if (wertungOf(t) === 'uebung' || !isTaskActiveInPfad(t, i)) return;
      var tt = ((t.querySelector('.tt') || {}).textContent || 'Aufgabe').trim();
      if (fieldsOf(t).some(function (f) { return f.hasAttribute('data-score') && f.value.trim() && scoreOf(f) === null; })) unchecked.push(tt);
      if (isDone(t) !== false) return;
      if (levelOf(t) === 'core' || (!gruen && levelOf(t) === 'foundation')) req.push(tt); else opt++;
    });
    $('#subOpen').textContent = (req.length ? 'Noch nicht bearbeitet (zählt 0 Punkte): ' + req.join(', ') + '. ' : '') +
                                (unchecked.length ? 'Noch nicht auf "Prüfen" geklickt (zählt 0 Punkte): ' + unchecked.join(', ') : '');
    $('#subOpt').textContent = !opt ? '' : gruen
      ? 'Bestehensgrenze erreicht. Noch offen (freiwillig): ' + opt + (opt === 1 ? ' Aufgabe' : ' Aufgaben')
      : 'Profiniveau noch offen: ' + opt + (opt === 1 ? ' Aufgabe' : ' Aufgaben') + '. Du hast die Bestehensgrenze (' + passMark() + ' %) noch nicht erreicht: Jede offene Aufgabe bringt noch Punkte.';
    dlgAuf($('#subModal'));
    setTimeout(function () { $('#subCancel').focus(); }, 30);
  }
  function closeSub() { dlgZu($('#subModal')); }
  function doSubmit() {
    closeSub();
    if (submitted) return;
    var d = new Date();
    subDate = ('0' + d.getDate()).slice(-2) + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + d.getFullYear();
    showSubmitted();
    if (lms && lms.connected) {
      clearTimeout(saveTimer);
      save();
      try { lms.submit(); } catch (e) { /* still */ }
    } else {
      saveOffline();
    }
    frozen = true;
  }
  function undoSubmit() {
    if (!submitted) return;
    submitted = false; subDate = ''; frozen = false;
    verteilen(LW_PROFIL);   /* zurückgenommen: ab jetzt wieder die Gewichtung aus dem Schulprofil */
    unlockFields();
    document.body.classList.remove('submitted');
    setSol(false);
    $$('details.sol[open]').forEach(function (d) { d.open = false; });
    imFeld();
    var n = $('#subNote'); if (n) n.parentNode.removeChild(n);
    $('#resultInfo').textContent = '';
    $('#unsubBtn').hidden = true;
    $('#subBtn').hidden = !scored;
    try { document.dispatchEvent(new CustomEvent('abgabe', { detail: { an: false } })); } catch (e) { /* still */ }
    update();
    if (lms && lms.connected) {
      try { lms.unsubmit(); } catch (e) { /* still */ }
      clearTimeout(saveTimer);
      save();
    } else {
      saveOffline();
    }
    if (reviewMode) {
      $('#saveInfo').textContent = 'Achtung: Überprüfungsmodus der Lernplattform – neue Punkte werden nicht mehr gespeichert („Nach dem letzten Versuch sperren: Nein“ prüfen).';
      $('#saveInfo').className = 'info bad';
    } else {
      $('#saveInfo').textContent = 'Abgabe zurückgenommen: Du kannst weiterarbeiten.'; $('#saveInfo').className = 'info';
    }
  }

  /* ---------- Kapitel-Reiter in Standardvorlage.html (ab 2 Kapiteln) ---------- */
  var chPanes = [], chTabs = [], chCur = 0, chLinks = [];
  function showCh(i, keepScroll) {
    if (!chPanes.length || i < 0 || i >= chPanes.length) return;
    chCur = i;
    chPanes.forEach(function (p, k) { p.classList.toggle('on', k === i); });
    chTabs.forEach(function (b, k) { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', k === i ? 'true' : 'false'); b.tabIndex = k === i ? 0 : -1; });
    var nav = $('#chnav');
    if (nav && chTabs[i]) nav.scrollLeft = chTabs[i].offsetLeft - (nav.clientWidth - chTabs[i].offsetWidth) / 2;
    try { localStorage.setItem('ch-cur|' + location.pathname + '|' + document.title, String(i)); } catch (e) { /* still */ }
    if (chPanes[i].classList.contains('ch-result')) renderChResult();
    try { window.dispatchEvent(new Event('resize')); } catch (e) { /* für 3D-Canvas und Diagramme */ }
    if (!keepScroll) {
      var hb = $('header.titleblock'), y = hb ? hb.getBoundingClientRect().bottom + window.pageYOffset : 0;
      if (window.pageYOffset > y) window.scrollTo(0, y);
    }
  }
  /* Leiste mit Pfeiltasten bedienen (links/rechts, Pos1/Ende), wie Reiter: Fokus und Anzeige wandern mit */
  function pfeilLeiste(nav, items, zeige) {
    nav.addEventListener('keydown', function (e) {
      var i = items.indexOf(document.activeElement); if (i < 0 || e.altKey || e.ctrlKey || e.metaKey) return;
      var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : null;
      if (j === null) return;
      e.preventDefault(); j = (j + items.length) % items.length; zeige(j); items[j].focus();
    });
  }
  /* Feste Leiste oben (Kapitel-Reiter, Schritt-Leiste): Sprungziele und Fokus nicht darunter verstecken */
  (function stickyAbstand() {
    function setz() { var n = $('#chnav:not(:empty)') || $('#stepnav:not(:empty)'); document.documentElement.style.scrollPaddingTop = n && n.offsetHeight ? (n.offsetHeight + 12) + 'px' : ''; }
    window.addEventListener('resize', setz); window.addEventListener('load', setz); setTimeout(setz, 0);
  })();
  function chPaneDone(pane) {
    if (pane.classList.contains('ch-result')) return false;
    var all = $$('.task[data-done]', pane).filter(function (t) { return wertungOf(t) !== 'uebung' && isTaskActiveInPfad(t, tasks.indexOf(t)); });
    var req = all.filter(function (t) { return levelOf(t) !== 'challenge'; }), list = req.length ? req : all;
    return list.length > 0 && list.every(function (t) { return t.getAttribute('data-done') === '1'; });
  }
  function renderChResult() {
    var box = $('#chResult'); if (!box) return;
    var showQ = document.body.classList.contains('submitted') || document.body.classList.contains('solOpen'), rows = '', n = 0, d = 0;
    chLinks = [];
    chPanes.forEach(function (p, i) {
      if (p.classList.contains('ch-result')) return;
      $$('.task[data-done]', p).forEach(function (t) {
        var ti = tasks.indexOf(t);
        if (wertungOf(t) === 'uebung' || !isTaskActiveInPfad(t, ti)) return;
        var ok = t.getAttribute('data-done') === '1', q = showQ ? (t.getAttribute('data-q') || '') : '', tt = ((t.querySelector('.tt') || {}).textContent || 'Aufgabe').trim();
        var pt = t.getAttribute(showQ ? 'data-ptsq' : 'data-pts') || '';
        n++; if (ok) d++; chLinks.push([i, t]);
        rows += '<tr><td>' + (i + 1) + '</td><td><button type="button" class="linkbtn" data-ck="' + (chLinks.length - 1) + '">' + esc(tt) + '</button>' +
                (levelOf(t) === 'challenge' ? ' <small>(Profiniveau, freiwillig)</small>' : '') +
                '</td><td class="' + (ok ? 'st-ok' : 'st-open') + '">' + (ok ? 'bearbeitet' : 'offen') + (q ? '<br><small>' + esc(q) + '</small>' : '') + '</td><td>' + esc(pt) + '</td></tr>';
      });
    });
    var res = (($('#resultInfo') || {}).textContent || '').trim(), sub = $('#subBtn'), canSub = !!(sub && !sub.hidden);
    box.innerHTML = (n ? '<div class="bar" aria-hidden="true"><i style="width:' + Math.round(d / n * 100) + '%"></i></div><p><b>' + d + ' von ' + n + ' Aufgaben bearbeitet</b></p>' +
                         '<table><thead><tr><th>Reiter</th><th>Aufgabe</th><th>Stand</th><th>Punkte</th></tr></thead><tbody>' + rows + '</tbody></table>'
                       : '<p>Auf dieser Seite gibt es keine bewerteten Aufgaben mit Eingabefeldern.</p>') +
                    (res ? '<p><b>' + esc(res) + '</b></p>' : '') +
                    '<div class="stepactions">' + (canSub ? '<button type="button" class="btn" data-act="sub">Abgeben</button>' : '') +
                    '<button type="button" class="btn' + (canSub ? ' alt' : '') + '" data-act="pdf">Als PDF speichern</button></div>';
  }
  (function initChapterTabs() {
    var mn = $('main'); if (!mn || $('main > section.step') || $('#tvApp')) return;
    var chs = $$('main > section.ch');
    if (chs.length < 2) return;
    var nav = document.createElement('nav');
    nav.id = 'chnav'; nav.className = 'no-pdf'; nav.setAttribute('aria-label', 'Kapitel'); nav.setAttribute('role', 'tablist');
    var hb = $('header.titleblock');
    if (hb) hb.insertAdjacentElement('afterend', nav); else document.body.insertBefore(nav, mn);
    /* Jedes Kapitel samt direkt nachfolgenden Nicht-Kapitel-Geschwistern (z. B. section.level) in ein .ch-pane bündeln */
    chs.forEach(function (ch) {
      var pane = document.createElement('div');
      pane.className = 'ch-pane';
      mn.insertBefore(pane, ch);
      pane.appendChild(ch);
      while (pane.nextElementSibling && !pane.nextElementSibling.matches('section.ch, section.answers')) {
        pane.appendChild(pane.nextElementSibling);
      }
      var h2 = ch.querySelector('h2'), rawT = ch.getAttribute('data-reiter') || (h2 ? h2.textContent.replace(/^\s*\d+(\.\d+)?\s*[·.:–-]\s*/, '').trim() : 'Kapitel');
      if (rawT.length > 34) rawT = rawT.slice(0, 32).replace(/\s+\S*$/, '') + '…';
      pane.setAttribute('data-ch-title', rawT);
      chPanes.push(pane);
    });
    /* Letzter Reiter: Übersicht & Abgabe */
    var resPane = document.createElement('section');
    resPane.className = 'ch ch-pane ch-result no-pdf';
    resPane.setAttribute('data-ch-title', 'Übersicht & Abgabe');
    resPane.innerHTML = '<div class="h2" role="heading" aria-level="2">' + (chPanes.length + 1) + ' · Übersicht &amp; Abgabe</div>' +
                        '<p class="lead">Hier siehst du den Stand aller Kapitel. Ein Klick auf eine Aufgabe springt direkt zum passenden Reiter.</p>' +
                        '<div class="card" id="chResult"></div>';
    var ans = $('main > section.answers');
    if (ans) mn.insertBefore(resPane, ans); else mn.appendChild(resPane);
    chPanes.push(resPane);
    chPanes.forEach(function (pane, i) {
      var b = document.createElement('button'), isRes = pane.classList.contains('ch-result'), t = pane.getAttribute('data-ch-title');
      b.type = 'button'; b.className = 'ch-tab'; b.id = 'ch-tab-' + (i + 1); b.setAttribute('role', 'tab');
      if (!pane.id) pane.id = 'ch-pane-' + (i + 1);
      b.setAttribute('aria-controls', pane.id); pane.setAttribute('role', 'tabpanel'); pane.setAttribute('aria-labelledby', b.id);
      b.textContent = isRes ? 'Übersicht & Abgabe' : (i + 1) + ' · ' + t;
      b.addEventListener('click', function () { showCh(i); });
      nav.appendChild(b); chTabs.push(b);
      var pg = document.createElement('div'), bk = document.createElement('button'), nx = document.createElement('button');
      pg.className = 'pager no-pdf';
      bk.type = 'button'; bk.className = 'btn alt'; bk.textContent = '← Vorheriges Kapitel';
      nx.type = 'button'; nx.className = 'btn'; nx.textContent = i === chPanes.length - 2 ? 'Zur Übersicht & Abgabe →' : 'Nächstes Kapitel →';
      if (i === 0) bk.style.visibility = 'hidden';
      if (i === chPanes.length - 1) nx.style.visibility = 'hidden';
      bk.addEventListener('click', function () { showCh(i - 1); });
      nx.addEventListener('click', function () { showCh(i + 1); });
      pg.appendChild(bk); pg.appendChild(nx); pane.appendChild(pg);
    });
    pfeilLeiste(nav, chTabs, function (j) { showCh(j); });
    resPane.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var act = b.getAttribute('data-act'), ck = b.getAttribute('data-ck');
      if (act === 'sub') { $('#subBtn').click(); return; }
      if (act === 'pdf') { a4Oeffnen('aus'); return; }
      if (ck === null || !chLinks[+ck]) return;
      var target = chLinks[+ck][1], f = target.querySelector('input:not([type=hidden]), textarea, select');
      showCh(chLinks[+ck][0], true); target.scrollIntoView({ block: 'center' });
      if (f) { try { f.focus({ preventScroll: true }); } catch (x) { f.focus(); } }
    });
    onAfterUpdate.push(function () {
      chTabs.forEach(function (b, k) { b.classList.toggle('done', chPaneDone(chPanes[k])); });
      if (chPanes[chCur] && chPanes[chCur].classList.contains('ch-result')) renderChResult();
    });
    document.body.classList.add('chTabsOn');
    var st = 0;
    try { st = parseInt(localStorage.getItem('ch-cur|' + location.pathname + '|' + document.title), 10) || 0; } catch (e) { /* still */ }
    showCh(Math.min(Math.max(st, 0), chPanes.length - 1), true);
  })();
  window.__showCh = showCh;

  /* ---------- Sprunglinks zu Material, Aufgaben, Schritten und Kapiteln mit „↩ Zurück“ ---------- */
  var zurueckBtn = document.createElement('button');
  zurueckBtn.type = 'button'; zurueckBtn.className = 'btn zurueck-knopf no-pdf'; zurueckBtn.textContent = '↩ Zurück'; zurueckBtn.hidden = true;
  document.body.appendChild(zurueckBtn);
  function revealTarget(el) {
    if (!el) return;
    var pane = el.closest('.ch-pane');
    if (pane && chPanes.length) { var ci = chPanes.indexOf(pane); if (ci >= 0) showCh(ci, true); }
    var step = el.closest('section.step');
    if (step) {
      var steps = $$('main > section.step'), si = steps.indexOf(step);
      if (si >= 0) { var pills = $$('#stepnav .pill'); if (pills[si]) pills[si].click(); }
    }
    setTimeout(function () {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.add('sprung-ziel');
      setTimeout(function () { el.classList.remove('sprung-ziel'); }, 2600);
    }, 90);
  }
  function resolveSprungZiel(z, href) {
    if (!z && href && href.charAt(0) === '#' && href.length > 1) return document.getElementById(href.slice(1));
    if (!z) return null;
    var p = z.indexOf(':'), art = p > 0 ? z.slice(0, p) : 'sel', wert = p > 0 ? z.slice(p + 1) : z;
    if (art === 'schritt') { var st = $$('main > section.step')[parseInt(wert, 10) - 1]; return st ? (st.querySelector('h2, .h2') || st) : null; }
    if (art === 'kapitel') { var cp = chPanes[parseInt(wert, 10) - 1]; return cp ? (cp.querySelector('h2, .h2') || cp) : null; }
    if (art === 'task') {
      for (var i = 0; i < tasks.length; i++) {
        var tt = (tasks[i].querySelector('.tt') || {}).textContent || '';
        if (tt.indexOf('Aufgabe ' + wert) >= 0 || tasks[i].id === wert) return tasks[i];
      }
      return null;
    }
    if (art === 'sel') { try { return document.querySelector(wert); } catch (e) { return null; } }
    return null;
  }
  zurueckBtn.addEventListener('click', function () { if (zurueckBtn._von) revealTarget(zurueckBtn._von); zurueckBtn.hidden = true; });
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a.sprung-link'); if (!a) return;
    var ziel = resolveSprungZiel(a.getAttribute('data-ziel'), a.getAttribute('href'));
    if (!ziel) return;
    e.preventDefault();
    zurueckBtn._von = a; zurueckBtn.hidden = false;
    revealTarget(ziel);
  });

  /* ---------- Lehrkraft-Cockpit (Modul-Auswertung im Lehrkraft-Modus) ---------- */
  function renderCockpit() {
    var hb = $('header.titleblock'); if (!hb) return;
    var box = $('#lkCockpit');
    if (!box) { box = document.createElement('div'); box.id = 'lkCockpit'; box.className = 'lk-cockpit sol-only no-pdf'; hb.appendChild(box); }
    var totalMin = 0, formMin = {}, afbCnt = { 1: 0, 2: 0, 3: 0 }, mats = {}, orte = {}, stands = [], warns = [];
    $$('main .phasebar, main section.phase').forEach(function (p) {
      var ph = p.classList.contains('phasebar') ? { form: (p.getAttribute('data-form') || 'einzel').toLowerCase(), min: parseMin(p.getAttribute('data-min') || p.getAttribute('data-min-auto')) } : phaseFor(p);
      if (ph.min) { totalMin += ph.min; formMin[ph.form || 'einzel'] = (formMin[ph.form || 'einzel'] || 0) + ph.min; }
    });
    if (!totalMin) {
      $$('main [data-min]').forEach(function (el) {
        var m = parseMin(el.getAttribute('data-min')), f = (el.getAttribute('data-form') || phaseFor(el).form || 'einzel').toLowerCase();
        totalMin += m; formMin[f] = (formMin[f] || 0) + m;
      });
    }
    /* Stunden-Budget prüfen (Allgemeinbildung data-lesson) */
    var lessonMin = {};
    $$('main > section.step[data-lesson]').forEach(function (st) {
      var l = st.getAttribute('data-lesson'); if (!l || /Überblick|Ergebnis/i.test(l)) return;
      var sm = 0; $$('.phasebar', st).forEach(function (p) { sm += parseMin(p.getAttribute('data-min') || p.getAttribute('data-min-auto')); });
      if (sm) lessonMin[l] = (lessonMin[l] || 0) + sm;
    });
    Object.keys(lessonMin).forEach(function (l) { if (lessonMin[l] > 45) warns.push(l + ': ' + lessonMin[l] + ' Min (> 45 Min)'); });
    /* AFB, Material, Lernort, Aktualitäts-Stand sammeln */
    $$('main [data-afb]').forEach(function (el) { var a = el.getAttribute('data-afb'); if (afbCnt[a] !== undefined) afbCnt[a]++; });
    $$('main [data-material]').forEach(function (el) {
      el.getAttribute('data-material').split(',').forEach(function (m) { m = m.trim(); if (m) mats[m] = 1; });
    });
    $$('main .paper').forEach(function (el) { var t = el.textContent.replace(/^Auf Papier:\s*/i, '').trim(); if (t) mats[t.slice(0, 60)] = 1; });
    $$('main [data-ort]').forEach(function (el) { var o = el.getAttribute('data-ort').trim(); if (o) orte[o] = 1; });
    $$('main [data-stand]').forEach(function (el) {
      var st = el.getAttribute('data-stand').trim();
      if (st) { stands.push(st); if (isStandOld(st)) warns.push('Aktualität prüfen: data-stand="' + st + '"'); }
    });
    var fTxt = Object.keys(formMin).map(function (f) { return (FORMS[f] || f) + ': ' + formMin[f] + ' Min'; }).join(' · ') || 'keine Zeitangaben';
    var afbSum = afbCnt[1] + afbCnt[2] + afbCnt[3];
    var aTxt = afbSum ? ('I: ' + afbCnt[1] + ' · II: ' + afbCnt[2] + ' · III: ' + afbCnt[3]) : 'nicht ausgezeichnet';
    var mTxt = Object.keys(mats).join(', ') || 'keine besonderen Materialien';
    var oTxt = Object.keys(orte).join(', ') || 'Standard';
    box.innerHTML = '<details open><summary>Didaktik-Cockpit (Modul-Übersicht für die Lehrkraft)</summary>' +
      '<div class="lk-grid">' +
      '<div class="lk-box"><b>Richtzeit gesamt</b>' + (totalMin ? totalMin + ' Min' : '–') + '</div>' +
      '<div class="lk-box"><b>Sozialformen</b>' + esc(fTxt) + '</div>' +
      '<div class="lk-box"><b>Anforderungsbereiche</b>' + esc(aTxt) + '</div>' +
      '<div class="lk-box"><b>Aufgaben &amp; Punkte</b>' + tasks.length + ' Aufgaben (' + scored + ' bewertet, Summe 100 P.)</div>' +
      '<div class="lk-box"><b>Material / Packliste</b>' + esc(mTxt) + '</div>' +
      '<div class="lk-box"><b>Lernort &amp; Stand</b>' + esc(oTxt + (stands.length ? ' · Stand: ' + stands.join(', ') : '')) + '</div>' +
      '</div>' + (warns.length ? '<div class="lk-warn">Hinweise: ' + esc(warns.join(' | ')) + '</div>' : '') + '</details>';
  }

  /* ---------- Drucken & Leeres Arbeitsblatt (Vorbereitung; Auswahl und Blätter: 82-a4-vorschau.js, 84-a4-seiten.js) ---------- */
  function cssStr(s) { return '"' + String(s).replace(/[\\"]/g, '\\$&').replace(/[\r\n]+/g, ' ') + '"'; }
  function nameText() { var n = $('#nameOut').textContent.trim(); return n === '–' ? '' : n; }
  function beforePrint() {
    document.body.classList.add('printAll');
    var blank = document.body.classList.contains('blankPrint');
    if (!blank) {
      update();
      $$('textarea').forEach(function (a) {
        if (a.classList.contains('note-in') && !a.value.trim()) return;
        a.style.height = 'auto'; a.style.height = a.scrollHeight + 'px';
      });
    }
    markBreaks();
    var h1 = $('.tb h1'), st = $('#print-head');
    if (!st) { st = document.createElement('style'); st.id = 'print-head'; document.head.appendChild(st); }
    var zeichen = /Zeichenschrift/.test(($('#zeichen-schriften') || {}).textContent || ''), pf = '; font:9pt ' + (zeichen ? '"Zeichenschrift", ' : '') + 'Arial, sans-serif; color:#555; }';
    st.textContent = '@page { @top-left { content:' + cssStr(h1 ? h1.textContent : document.title) + pf +
                     ' @top-right { content:' + cssStr('Name: ' + ((!blank && nameText()) || '______________________')) + pf + ' }';
  }
  function markBreaks() {
    tasks.forEach(function (t) { t.classList.toggle('keep', t.getBoundingClientRect().height <= 250); });
  }

  var blankKeep = null, CIRC = '①②③④⑤⑥⑦⑧⑨⑩';
  function blankEl(tag, cls, txt) {
    var e = document.createElement(tag); e.className = cls; e.setAttribute('data-blank', '');
    if (txt != null) e.textContent = txt;
    return e;
  }
  /* Auswahlfelder wie in den Druckfassungen der Skripte fürs Zeichnen: kurz = Linie + "(a / b)"; gleiche Auswahl in >= 3 Feldern oder in einer Tabelle =
     ein Kasten "Auswahl:"; sonst Nummer an der Lücke und ein Kasten "Auswahl für die nummerierten Lücken" (alphabetisch) */
  function blankSelects(t) {
    var sel = [].filter.call(t.querySelectorAll('select'), function (s) { return !s.closest('details.sol, .sol-only, .print-alt, .screen-only, .feld-loes'); });
    if (!sel.length) return;
    var opts = sel.map(function (s) { return [].filter.call(s.options, function (x) { return x.value !== ''; }).map(function (x) { return x.text.trim(); }); });
    var keyFn = function (o) { return o.slice().sort().join('\u0001'); }, k0 = keyFn(opts[0]);
    var same = opts.every(function (o) { return keyFn(o) === k0; }), inTab = sel.every(function (s) { return s.closest('td, th'); });
    var shared = same && (sel.length >= 3 || (inTab && sel.length >= 2));
    var groups = [], gk = {}, sortDe = function (a, b) { return a.localeCompare(b, 'de', { numeric: true }); };
    sel.forEach(function (s, i) {
      var o = opts[i], abs = s.style.position === 'absolute', b = blankEl('span', abs ? 'pbox' : 'pblank');
      if (abs) b.style.cssText = s.style.cssText;
      else b.style.minWidth = Math.min(60, Math.max(16, Math.max.apply(null, o.map(function (x) { return x.length; }).concat([0])) * 1.9)) + 'mm';   /* Breite nach der längsten Option (wie in den Druckfassungen) */
      if (!shared) {
        if (!abs && !s.closest('td, th') && o.join(' / ').length <= 30) {
          s.insertAdjacentElement('afterend', b); b.insertAdjacentElement('afterend', blankEl('span', 'popt', '(' + o.join(' / ') + ')'));
          return;
        }
        var k = keyFn(o);
        if (!(k in gk)) { gk[k] = groups.length; groups.push(o); }
        b.appendChild(blankEl('span', 'pnr', gk[k] < 10 ? CIRC[gk[k]] : '(' + (gk[k] + 1) + ')'));
      }
      s.insertAdjacentElement('afterend', b);
    });
    var tt = t.querySelector('.tt'), sol = t.querySelector(':scope > details.sol');
    if (shared) {
      var p = blankEl('p', 'pwords'), bb = document.createElement('b'); bb.textContent = 'Auswahl:';
      p.appendChild(bb); p.appendChild(document.createTextNode(opts[0].slice().sort(sortDe).join(' · ')));
      if (tt) tt.insertAdjacentElement('afterend', p); else t.insertBefore(p, t.firstChild);
    } else if (groups.length) {
      var box = blankEl('div', 'pwords'), bt = document.createElement('b'); bt.textContent = 'Auswahl für die nummerierten Lücken:';
      box.appendChild(bt);
      groups.forEach(function (o, i) {
        var line = document.createElement('span'); line.textContent = (i < 10 ? CIRC[i] : '(' + (i + 1) + ')') + '  ' + o.slice().sort(sortDe).join(' · ');
        box.appendChild(line);
      });
      if (sol) t.insertBefore(box, sol); else t.appendChild(box);
    }
  }
  /* Seite für den Leerdruck vorbereiten (auch für die A4-Vorschau): Eingaben nur zur Ansicht leeren, Module auf die Papierfassung
     stellen (Ereignis "leerdruck"), Auswahlfelder als Linien. endBlank() stellt alles wieder her. false = läuft schon. */
  function leerVorbereiten() {
    if (blankKeep) return false;
    blankKeep = { s: snapshot(), name: $('#nameOut').textContent };
    restore({ f: 2, k: {} });   /* nur für den Druck leeren, ohne Speichern */
    tasks.forEach(function (t) { t.removeAttribute('data-done'); t.removeAttribute('data-q'); t.removeAttribute('data-qc'); t.removeAttribute('data-ptsq'); });
    try { document.dispatchEvent(new CustomEvent('leerdruck', { detail: { an: true } })); } catch (e) { /* Modul-Fehler stoppen den Druck nicht */ }
    tasks.forEach(blankSelects);
    [].forEach.call(document.querySelectorAll('main .task textarea:not(.note-in)'), function (a) {
      var n = +a.getAttribute('data-zeilen') || Math.max(3, +a.getAttribute('rows') || 5);
      a.setAttribute('data-h', a.style.height); a.style.height = (n * 32) + 'px';
    });
    var tb = $('.tb'), pm = blankEl('div', 'pmeta');
    ['Klasse:', 'Datum:'].forEach(   /* den Namen trägt der Kopfkasten (.who), nicht noch einmal hier */function (l) { var sp = document.createElement('span'); sp.textContent = l; sp.appendChild(document.createElement('i')); pm.appendChild(sp); });
    if (tb) tb.insertAdjacentElement('afterend', pm);
    $('#nameOut').textContent = '';
    document.body.classList.add('blankPrint');
    return true;
  }
  function endBlank() {
    document.body.classList.remove('printAll');
    if (!blankKeep) return;
    document.body.classList.remove('blankPrint');
    $$('.blank-skip').forEach(function (n) { n.classList.remove('blank-skip'); });
    [].forEach.call(document.querySelectorAll('[data-blank], .blank-opts'), function (n) { n.remove(); });
    [].forEach.call(document.querySelectorAll('main .task textarea[data-h]'), function (a) { a.style.height = a.getAttribute('data-h'); a.removeAttribute('data-h'); });
    try { document.dispatchEvent(new CustomEvent('leerdruck', { detail: { an: false } })); } catch (e) { /* still */ }
    restore(blankKeep.s);
    $('#nameOut').textContent = blankKeep.name;
    blankKeep = null;
    update();
    imFeld();
  }

  /* Kapitel bzw. Schritte für Leerdruck und A4-Vorschau; ohne Gliederung leer */
  function blankSections() {
    var steps = $$('main > section.step:not(.result)');
    if (steps.length) return steps.map(function (s, i) { var h = s.querySelector('h2, .h2'); return { el: s, label: h ? h.textContent.trim() : ('Schritt ' + (i + 1)) }; });
    if (chPanes.length) return chPanes.filter(function (p) { return !p.classList.contains('ch-result'); }).map(function (p, i) { return { el: p, label: (i + 1) + ' · ' + (p.getAttribute('data-ch-title') || '') }; });
    var chs = $$('main > section.ch');
    return chs.length > 1 ? chs.map(function (c, i) { var h = c.querySelector('h2'); return { el: c, label: (i + 1) + ' · ' + (h ? h.textContent.trim() : '') }; }) : [];
  }

  /* ---------- Schullogo für die A4-Blätter (eigenes Modul, weil die data:-Adresse lang ist) ---------- */
  /* Schullogo: Logo aus dem Schulprofil (schule.txt) für die Kopfzeile der A4-Blätter, sync-vorlage.py --vorlagen setzt es ein; leer = ohne Logo */
  var SCHUL_LOGO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJ8AAADICAIAAAB58qT4AAAIq0lEQVR42u2de1BUVRzHdy+7y/IGeaQmBMhLdAM0REkRTcFQCc3S0vFZU0xOU5aTaWP5aHyUYenoUMOQSb4YiEhF1HyFqSEYEiCiIhIPWVh2gWWX1d3tD5rr2UWXCyzLLvf7+Ytz5tyzP86H3znnnnuZ5apUCg4YpFAYAtgFsAtgF8AugF0Au7ALYBdYFDxjdRQevxyjaSzys1ON0g+3jyeRkGrOmntvF17N3zEFteZPr0ebgtpBLJiC2kEsuGfrruEPMNZODxaNNcg9sPu0T4VUE2tmPuAU1FrcVpn5FE1B7SAWTA34eQrov3Gmepe4UDvggpmkL4WsHcQZjGdEHPY+AcTZhUWfb1CYlgfx5IyZGe9mANgFsAtgF8AugF3YBbALYBfALoBdALsAdmEXwC6AXQC7AHYB7ALYhV0AuwB2AewC2AWwC2AXdgHsAtgFsAtgF8Au7ALYBbALYBfALoBdALuwC2AXwC6AXQC7AHYB7MIugF0AuwB2AewC2AWwC7sAdgHsAtgFsAuYw+vvD8g6dfHLPY+/nnDF63MSF8/rS4fld6suXbuRX1TWIGlulrYoO1TOjvbOTg6jA3wnhI6JHCeyEVoz761Z1nom76/8G2WV1bViiVSh7BDwefa2tiOGuQf4eEVFhIU/P4qiqAGJzQLsGpGSW3eTUg4XlVXo1YslUrFEWlFZnZV7YYiT49L5s16bNY3P6+ZXk7crkg9mZeScVT18RNYrO1TKDlVjs/Tv0oqjx38fMdTjw7cWRo0PM2VsrJuZM0+eX/nJl12HTw+JrCUp5dA767ZLpC2Gk2zBqs8OZZ/SU9uVf+sbPtry3d4DGSaLjXV2D/92euve/Wq1hmH74pu3l3286WmDWFpR+fbarQ8aJcwDSE0/dvDXUyaIjXUzc35RaVLKYZ2grawSYqJioiJ8vZ61EQolUlnhP+VHjp0praik29Q1NK37at/ezWv0Vs1mWeuHm3YplB1k5eTxobOnvSgKHOns5NChelh+pyrr9MXcC1e0Wi3dZvePR6MnhA1/xr3/YmOd3Udq9dZ9P2k0jzPDfYjzt1+s9vf2pGuGurvGTY18OXpiypHs5INZdH1B8c30E2cXzJ5OdvhNyiGJ7HHe2Aqtt6xJnBweQtfwebxxoqBxoqDIsaLPk36gBT9Sq3/KzFmbuKT/YmPdzJx9+o/q2gd0UcDn7dn0MTl8NFwu962FryycM4OsTPvl5CO1mi5W1dTnXrhCXrJt7XukWpKXoyeueH02WXPuzwINkc3GjY2Ndn89fZEsLkqY6ev1rIH2q5bOd3a0p4v14qa8/CK6mJFzjpxsY6MiJo4VGejtjfgYd1eX8JDgZfNnbV/73o87N1Bcbj/FxrqZuaVNXnb7HlkzNzba8CXWAkHc1EhyB1RQfDN6wtjOny9cvU42nh83zXBvTg72J1K/MU1srMvdm3eqyFQbMdRjmIdrt1eNEwWRxcKS8v9vSKQttQ/EdL3QWjAmYKSZxMZGuzX1DWTR38eTyVV6K1+9uKnzh8rqWrLex3O4lRVlJrGx0a6sVa4zTxKLlgEc7e3IYltbe+dWSNrSRtY72NmaT2xsXHc7VA/Joo01o0NaoW4zjVbbrlDa29qoHur0JuDzu15bdvvektUbDXS+ftXyhJgoo8fGxty1sxGSRYVSyeQquUKhdzdiK7TuXGgNNBvY2Nho19HBTu+YiclVUt1mDna2nUdCri5OZH1js8x8YmOjXQ9XF47O0f99DqPHcDrNnnEbQm+jyPp/6xrk7QoziY2N6+7zQX4URdFHffXipsrqWj1JXfmrqIQshgT704ni7+1Zca+6s6jVai8XFk+fNJ5sPMrPOz87lazZkZyWfvz3/o6NjblrayMc5edN1qSfONvNAUirPPfi1afdYk7RPTo4+iRtAxUbG08i58ZOIYsZOecMP0bdkXyAfP7j5uJMPnhPiIki17nrJbcyT543k9jYaDduaqSH2+MVTqPRrN787fWSW11bqtWar7//WS85FiXECvg8cp2bp6tkR/IBveNiDvEI6MixM8fPXjJNbGx8Asjn8Ta8v/L9z3fSd/0tbfJ3122Lmxo566UX/b09bYTCpmZZ/o3Sn7Ny796vIa8VBY5cGD9Dr8PExa9eKiiua2ikx33L7tST56/MmxkdGuzv7OQgb1dW1dRdLizOPpMnbmo2ZWxGh6tSGdo3hscv16vR23RwevjWHBPCQ4L3bl5D1uzPOLFnf3qPOnFzcd6/cwOZWzQV96oT1++Qtbb1eK0VWu/ZvEYUOLL/YutmZHqowzLevFn6atz6Vct5VlYM2wf6Pmdg+Py9PX/Y9mm3+1s9IkJHp+3aqKfW6LGx9J3IhJioYD/vfWmZedeKDB/kLp47881XYqwFAgPNfDyHp+3aeCAz51D2KcNJbGVFTR4f9mb8jLDRgaaJjaVvvAb4eiVt+OBOVU3etaL8otKaerG0pVXZoXJ0sBvi5Bjk5x0ROnpyeIgds2NbAZ+3csGcRQmxfxbcuFxYXH73fl1Do7xdqdVq7e1shnm4Bfh4jR0TOOmFEL1jKRPEZjHrLjAig3PdBfg/IgC7sAtgF8AugF0AuwB2AezCLoBdALsAdgHsAtgFsAu7AHYB7ALYBbALYBd2AewC2AWwC2AXwC6AXdgFsAtgF8AugF0AuwB2YRfALoBdALsAdgHsAtiFXQC7AHYB7ALYBbALuwB2AewC2AWwC2AXwC7sAtgFsAtgF8AugF1gFLtdvwIWcAboy3f7ahffpWzOdGsHMzNmZkzOFjgtM7L7xPSH4AFXy2TRpEz81wRMOc5UX1ZvCB4otQx3u1Qft2cQbLZqORwOV6VSGGuWwO2TCabiHg1yz+wiWc38BrevuyokqKWo7eWeGYItQm3v74gg2PzV9mbdxTJsEV6NYxeazVCq8e0CDp7eA9gFsAtgF3YB7ALYBbALYBf0jf8Aj30wS8HPenwAAAAASUVORK5CYII=';
  /* /Schullogo */
  /* ---------- A4-Druckvorschau: Auswahl und Bedienung (Knöpfe "Leeres Arbeitsblatt" und "Als PDF speichern") ---------- */
  /* Grundlage: erprobte Vorschau aus PuG BW3, verallgemeinert für Kapitel, Schritte und Seiten ohne Gliederung, Lernpfade,
     Hausaufgaben und Felder auf Maßlinien. Modus "leer" (Leerdruck) oder "aus" (ausgefüllt: Eingaben, nach der Abgabe Punkte und
     Lösungsvorschlag). Die Blätter baut 84-a4-seiten.js. Einstellung je Seite:
     <meta name="leerdruck" content="alle|lehrkraft"> (Standard alle: Knopf auch für Schülerinnen und Schüler). */
  function metaWert(name, std) { var m = document.querySelector('meta[name="' + name + '"]'); return m && m.content ? m.content.trim().toLowerCase() : std; }
  var LEERDRUCK_FUER_ALLE = metaWert('leerdruck', 'alle') !== 'lehrkraft';
  /* <meta name="bewertung" content="aus">: Seite ohne Punkte (analoges Arbeitsblatt): keine Punkte an den Aufgaben und auf den Blättern, kein Abgeben */
  var OHNE_BEWERTUNG = metaWert('bewertung', 'an') === 'aus';
  if (OHNE_BEWERTUNG) document.body.classList.add('ohne-bewertung');
  var a4 = { el: null, modus: 'leer', umfang: 'alles', secs: [], aus: {}, lv: { foundation: true, core: true, challenge: true }, pf: {}, nurHa: false,
             neueSeite: true, fs: '10pt', sol: false, zoom: 0.72, zweiAuf: false, brueche: {}, sum: '' };

  /* Auswahl auf die Seite legen (.blank-skip) und zählen; apply = false nur zählen */
  function a4Auswahl(apply) {
    $$('.blank-skip').forEach(function (n) { n.classList.remove('blank-skip'); });
    var secs = a4.secs, onlyHa = a4.nurHa, withInfo = a4.umfang !== 'aufgaben', withTasks = a4.umfang !== 'info';
    if (apply) secs.forEach(function (s, i) { if (a4.aus[i]) s.el.classList.add('blank-skip'); });
    if (apply && !withInfo) {
      $$('main .card, main .merke, main .warn, main .box, main figure, main .phasebar, main section.phase > p').forEach(function (el) {
        if (!el.querySelector('.task') && !el.closest('.task')) el.classList.add('blank-skip');
      });
    }
    var tCnt = 0, mSum = 0, pSum = 0;
    tasks.forEach(function (t, i) {
      var inSec = !secs.some(function (s, idx) { return a4.aus[idx] && s.el.contains(t); });
      var pf = pfadOf(t), inPf = !pf || a4.pf[pf.g + ':' + pf.z] !== false;
      var ort = (t.getAttribute('data-ort') || phaseFor(t).ort || '').toLowerCase(), inHa = !onlyHa || ort === 'hausaufgabe';
      if (!(withTasks && inSec && a4.lv[levelOf(t)] && inPf && inHa)) { if (apply) t.classList.add('blank-skip'); return; }
      tCnt++;
      mSum += parseMin(t.getAttribute('data-min'));
      if (slotOfTask[i] && isTaskActiveInPfad(t, i)) pSum += (maxPSlot[slotOfTask[i]] || 0);
    });
    if (apply) $$('main .level').forEach(function (lv) { if (!$$('.task:not(.blank-skip)', lv).length) lv.classList.add('blank-skip'); });
    if (!mSum) {
      $$('main .phasebar').forEach(function (p) {
        if (!secs.some(function (s, idx) { return a4.aus[idx] && s.el.contains(p); })) mSum += parseMin(p.getAttribute('data-min') || p.getAttribute('data-min-auto'));
      });
    }
    a4.sum = tCnt + (tCnt === 1 ? ' Aufgabe' : ' Aufgaben') + (mSum ? ' · Richtzeit ca. ' + mSum + ' Min' : '') + (pSum && !OHNE_BEWERTUNG ? ' · ' + pText(pSum) + ' P.' : '');
  }

  function a4Box(titel, inhalt) { return '<div class="a4v-box"><h4>' + titel + '</h4>' + inhalt + '</div>'; }
  function a4Chk(attr, wert, text, an) { return '<label class="a4v-chk"><input type="checkbox" ' + attr + '="' + esc(wert) + '"' + (an ? ' checked' : '') + '> <span>' + text + '</span></label>'; }
  function a4Bauen() {
    var ov = document.createElement('div'), html = '', lk = document.body.classList.contains('solOpen'), hasHa = !!$('main [data-ort="hausaufgabe"]');
    ov.id = 'a4Preview'; ov.className = 'no-pdf'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'a4vT');
    html += a4Box('Umfang', ['alles|Alles', 'aufgaben|Nur Aufgaben', 'info|Nur Infomaterial'].map(function (x) {
      var p = x.split('|'); return '<label class="a4v-chk"><input type="radio" name="a4vUmfang" value="' + p[0] + '"' + (p[0] === a4.umfang ? ' checked' : '') + '> <span>' + p[1] + '</span></label>';
    }).join('') + (hasHa ? a4Chk('data-a4', 'ha', 'Nur Hausaufgaben', false) : ''));
    if (a4.secs.length > 1) html += a4Box('Kapitel / Schritte', a4.secs.map(function (s, i) { return a4Chk('data-a4sec', i, esc(s.label), !a4.aus[i]); }).join(''));
    html += a4Box('Niveaus', a4Chk('data-a4lv', 'foundation', 'Einsteigerniveau', a4.lv.foundation) + a4Chk('data-a4lv', 'core', 'Prüfungsniveau', a4.lv.core) +
                  a4Chk('data-a4lv', 'challenge', 'Profiniveau', a4.lv.challenge));
    var pfade = [];
    Object.keys(pfadGroups).forEach(function (g) { pfadGroups[g].order.forEach(function (z) { pfade.push(a4Chk('data-a4pf', g + ':' + z, esc(pfadGroups[g].titles[z] || (g + ':' + z)), a4.pf[g + ':' + z] !== false)); }); });
    if (pfade.length) html += a4Box('Lernpfade', pfade.join(''));
    html += a4Box('Layout', a4Chk('data-a4', 'neu', 'Jedes Kapitel auf neuer Seite', a4.neueSeite) + a4Chk('data-a4', 'zwei', '2 Seiten pro Blatt (A4 quer)', a4.zweiAuf) +
                  (lk ? a4Chk('data-a4', 'sol', 'Mit Lösungsvorschlag (Lehrkraft)', a4.sol) : '') +
                  '<div class="a4v-fs">' + ['9pt|9 pt', '10pt|10 pt', '11pt|11 pt'].map(function (x) { var p = x.split('|'); return '<button type="button" data-fs="' + p[0] + '"' + (p[0] === a4.fs ? ' class="on"' : '') + '>' + p[1] + '</button>'; }).join('') + '</div>');
    html += '<p class="a4v-tipp"><b>Tipp:</b> Mit der Maus auf einen Block zeigen und <b>✂ Neue Seite ab hier</b> klicken, um selbst umzubrechen. ' +
            'Auf dem iPad im Druckfenster oben auf <b>Teilen</b> und dann <b>In Dateien sichern</b> tippen.</p>';
    ov.innerHTML = '<div class="a4v-top"><h2 id="a4vT">Druckvorschau · ' + (a4.modus === 'aus' ? 'Meine Bearbeitung' : 'Leeres Arbeitsblatt') + ' (A4)</h2><span class="a4v-count" id="a4vCount" role="status">Seiten werden berechnet …</span>' +
      '<div class="a4v-zoom">' + ['0.55|55 %', '0.72|72 %', '0.92|92 %'].map(function (x) { var p = x.split('|'); return '<button type="button" data-z="' + p[0] + '"' + (+p[0] === a4.zoom ? ' class="on"' : '') + '>' + p[1] + '</button>'; }).join('') + '</div>' +
      '<div class="a4v-top-right">' + (a4.modus === 'aus' ? '<button type="button" class="a4v-btn reset" id="a4vText" title="Notlösung, falls der Druck nicht geht">Nur Text als PDF</button>' : '') +
      '<button type="button" class="a4v-btn reset" id="a4vResetBrk">Eigene Umbrüche zurücksetzen</button>' +
      '<button type="button" class="a4v-btn print" id="a4vPrintBtn">Jetzt drucken / Als PDF speichern</button><button type="button" class="a4v-btn close" id="a4vCloseBtn">Schließen</button></div></div>' +
      '<div class="a4v-main"><aside class="a4v-side">' + html + '</aside><div class="a4v-canvas" id="a4vCanvas"></div></div>';
    document.body.appendChild(ov);
    $('.a4v-side', ov).addEventListener('change', function (ev) {
      var t = ev.target, a = t.getAttribute('data-a4');
      if (t.name === 'a4vUmfang') a4.umfang = t.value;
      else if (t.hasAttribute('data-a4sec')) a4.aus[+t.getAttribute('data-a4sec')] = !t.checked;
      else if (t.hasAttribute('data-a4lv')) a4.lv[t.getAttribute('data-a4lv')] = t.checked;
      else if (t.hasAttribute('data-a4pf')) a4.pf[t.getAttribute('data-a4pf')] = t.checked;
      else if (a === 'ha') a4.nurHa = t.checked;
      else if (a === 'neu') a4.neueSeite = t.checked;
      else if (a === 'zwei') a4.zweiAuf = t.checked;
      else if (a === 'sol') a4.sol = t.checked;
      a4Rendern();
    });
    $$('.a4v-fs button', ov).forEach(function (b) {
      b.addEventListener('click', function () { a4.fs = b.getAttribute('data-fs'); $$('.a4v-fs button', ov).forEach(function (x) { x.classList.toggle('on', x === b); }); a4Rendern(); });
    });
    $$('.a4v-zoom button', ov).forEach(function (b) {
      b.addEventListener('click', function () { a4.zoom = +b.getAttribute('data-z'); $$('.a4v-zoom button', ov).forEach(function (x) { x.classList.toggle('on', x === b); }); a4Zoom(); });
    });
    $('#a4vResetBrk', ov).addEventListener('click', function () { a4.brueche = {}; a4Rendern(); });
    $('#a4vCloseBtn', ov).addEventListener('click', a4Schliessen);
    $('#a4vPrintBtn', ov).addEventListener('click', a4Drucken);
    if ($('#a4vText', ov)) $('#a4vText', ov).addEventListener('click', makePdf);
    ov.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') a4Schliessen(); });
    return ov;
  }
  function a4Zoom() {
    if (!a4.el) return;
    $$('.a4-shell', a4.el).forEach(function (sh) {
      var pg = sh.querySelector('.a4-page');
      pg.style.transform = 'scale(' + a4.zoom + ')'; sh.style.width = (210 * a4.zoom) + 'mm'; sh.style.height = (296.5 * a4.zoom) + 'mm';
    });
  }
  var a4Zurueck = null;
  function a4Oeffnen(modus) {
    a4.modus = modus === 'aus' ? 'aus' : 'leer';
    a4.secs = blankSections();
    if (!document.body.classList.contains('solOpen')) a4.sol = false;
    if (a4.el) a4.el.remove();   /* neu bauen: Lehrkraft-Modus und Lernpfade können sich geändert haben */
    a4.el = a4Bauen();
    a4Zurueck = document.activeElement;
    a4.el.classList.add('open'); document.body.classList.add('modalOpen'); document.body.style.overflow = 'hidden';
    a4Rendern();
    setTimeout(function () { var b = $('#a4vPrintBtn'); if (b) b.focus(); }, 30);
  }
  function a4Schliessen() {
    if (!a4.el) return;
    a4DruckEnde();
    a4.el.classList.remove('open'); document.body.classList.remove('modalOpen'); document.body.style.overflow = '';
    if (a4Zurueck && a4Zurueck.focus) a4Zurueck.focus();
  }

  /* ---------- A4-Druckvorschau: Blätter bauen, umbrechen und drucken ---------- */
  /* Ablauf: Auswahl anwenden, Seite wie beim Leerdruck vorbereiten (leerVorbereiten), Blöcke kopieren, alles wiederherstellen,
     Blöcke messen und auf A4-Blätter verteilen. Gedruckt wird in einem eigenen Fenster nur mit den Blättern (kein Abschneiden
     im Rahmen der Lernplattform, kein beforeunload im Lernpaket); ist es gesperrt, im selben Fenster (body.a4-printing). */
  var A4_WEG = 'script, style, .pruef, .pager, .screen-only, .no-pdf:not(.sf-mini), .sf-szene, .ph-btn, .ph-time, .tools, #subNote, .paper, #saveAlarm, ' +
               '.sol-note, .zurueck-knopf, .pfad-wahl, .lk-cockpit, .lk-meta, .teacher, .blank-skip, .blank-opts, #chnav, #stepnav, .ch-result';
  var A4_HUELLE = 'section.ch, section.step, section.phase, .ch-pane, .ch-body';   /* nur Hülle: Inhalt einzeln umbrechen */
  var A4_KOPF = 'h2, h3, .chnum, .lesson, .goal, .lead, .phasebar, .phasehead';     /* bleibt beim Folgenden */
  /* opt: { sol: Lösungsvorschlag zeigen, lk: Lehrkraft-Teile zeigen, aus: Eingaben übernehmen, bewertet: Punkte zeigen } */
  function a4Kopie(node, opt) {
    var c = node.cloneNode(true), lc = node.querySelectorAll ? node.querySelectorAll('canvas') : [], F = 'input, select, textarea';
    var of = (node.matches && node.matches(F) ? [node] : []).concat(node.querySelectorAll ? $$(F, node) : []), cf = (c.matches && c.matches(F) ? [c] : []).concat(c.querySelectorAll ? $$(F, c) : []);
    cf.forEach(function (f, i) {
      var o = of[i];
      if (f.type === 'radio') f.name = 'a4-' + f.name;   /* eigene Gruppe: eine Kopie im Dokument darf das Original nie abwählen */
      if (!opt.aus || !o) return;
      if (f.tagName === 'SELECT') {   /* gewählte Antwort als Text, Lage (z. B. auf Maßlinien) bleibt */
        var sp = document.createElement('span'); sp.className = 'a4-wert'; sp.style.cssText = f.style.cssText;
        sp.textContent = o.value !== '' && o.selectedIndex >= 0 ? o.options[o.selectedIndex].text : '';
        f.replaceWith(sp);
      } else if (f.tagName === 'TEXTAREA') {
        if (o.value.trim()) { var tx = document.createElement('div'); tx.className = 'a4-text'; tx.textContent = o.value; f.replaceWith(tx); }
      } else if (f.type === 'checkbox' || f.type === 'radio') { if (o.checked) f.setAttribute('checked', ''); else f.removeAttribute('checked'); }
      else if (f.type !== 'hidden' && f.type !== 'button' && f.type !== 'submit') f.setAttribute('value', o.value);
    });
    $$('label[for]', c).forEach(function (l) { l.removeAttribute('for'); });
    [].forEach.call(c.querySelectorAll ? c.querySelectorAll('canvas') : [], function (cv, i) {   /* Zeichnungen auf Canvas als Bild */
      try { var img = document.createElement('img'); img.src = lc[i].toDataURL('image/png'); img.className = cv.className; img.style.cssText = cv.style.cssText; img.style.maxWidth = '100%'; img.alt = ''; cv.replaceWith(img); } catch (e) { /* fremdes Bild: leer */ }
    });
    $$(A4_WEG, c).forEach(function (n) { n.remove(); });
    $$('.sf-mini', c).forEach(function (n) { n.classList.remove('no-pdf'); });
    if (!opt.lk) $$('.sol-only, .answers', c).forEach(function (n) { n.remove(); });
    if (!opt.sol) $$('.feld-loes, details.sol', c).forEach(function (n) { n.remove(); });
    $$('details.sol, details.acc', c).forEach(function (d) { d.open = true; d.setAttribute('open', ''); });
    [c].concat($$('img', c)).forEach(function (img) { if (img.tagName === 'IMG') img.loading = 'eager'; });   /* auch Bilder, die die Seite noch nicht geladen hat */
    [c].concat($$('.task', c)).forEach(function (t) {
      if (!t.removeAttribute) return;
      if (opt.aus && t.getAttribute('data-done') === '0') t.setAttribute('data-a4-offen', '');   /* eigener Name: die Druckregeln der Seite blenden sonst den Inhalt aus */
      ['data-done', 'data-q', 'data-qc'].concat(opt.bewertet ? [] : ['data-ptsq']).forEach(function (a) { t.removeAttribute(a); });
    });
    $$('textarea', c).forEach(function (a) {   /* Schreiblinien statt Textfeld */
      var n = +a.getAttribute('data-zeilen') || (+a.getAttribute('rows') ? Math.max(3, +a.getAttribute('rows')) : 5), box = document.createElement('div');
      box.className = 'a4-lines';
      for (var i = 0; i < n; i++) box.appendChild(document.createElement('div')).className = 'a4-line';
      a.replaceWith(box);
    });
    if (c.removeAttribute) c.removeAttribute('id');
    $$('[id]', c).forEach(function (el) { el.removeAttribute('id'); });
    $$('.who b', c).forEach(function (b) { if (b.textContent.trim() === '–') b.textContent = ''; });   /* ohne Namen: Schreiblinie (55-a4-vorschau.css) */
    return c;
  }
  function a4Fortsetzung(box) {
    var tt = box.querySelector(':scope > .tt');
    if (tt && !tt.querySelector('.cont-tag')) { var sp = document.createElement('span'); sp.className = 'cont-tag'; sp.textContent = 'Fortsetzung'; tt.appendChild(sp); }
  }
  /* Zu hoher Block: an Tabellenzeilen teilen (Kopfzeile wiederholen), sonst an seinen Kindern, wenn nötig auch verschachtelt.
     h: Höhe je Stück, h1: Höhe des ersten Stücks (Rest des aktuellen Blatts, Standard h). Eine Überschrift steht nie allein. */
  function a4Teilen(el, id, titel, mess, h, h1) {
    var out = [], lim = function () { return out.length ? h : (h1 || h); };
    var istTab = el.matches('table, .tblwrap, .tw, .scroll'), tbl = el.matches('table') ? el : el.querySelector(':scope > table, :scope > :is(.tblwrap, .tw, .scroll) > table');
    if (tbl && tbl.querySelectorAll('tr').length >= 4) {
      var rows = $$(':scope > tbody > tr, :scope > tr', tbl), thead = tbl.querySelector('thead'), wrap = tbl.parentElement !== el && tbl.parentElement.matches('.tblwrap, .tw, .scroll') ? tbl.parentElement : tbl;
      if (!thead && rows[0] && rows[0].querySelector('th') && !rows[0].querySelector('td')) { thead = document.createElement('thead'); thead.appendChild(rows.shift().cloneNode(true)); }
      var vor = istTab ? [] : [].filter.call(el.children, function (k) { return k !== wrap; });
      var neu = function (fort) {
        var b = istTab ? document.createElement('div') : el.cloneNode(false), t = document.createElement('table'), tb = document.createElement('tbody');
        if (!fort) vor.forEach(function (k) { b.appendChild(k.cloneNode(true)); });
        else { var tt = el.querySelector(':scope > .tt'); if (tt) b.appendChild(tt.cloneNode(true)); a4Fortsetzung(b); }
        t.className = tbl.className; t.style.cssText = tbl.style.cssText; if (thead) t.appendChild(thead.cloneNode(true)); t.appendChild(tb); b.appendChild(t);
        return { b: b, tb: tb };
      };
      var cur = neu(false);
      rows.forEach(function (r) {
        cur.tb.appendChild(r.cloneNode(true));
        if (mess(cur.b) > lim() && cur.tb.children.length > 1) { cur.tb.removeChild(cur.tb.lastElementChild); out.push({ id: id + '-r' + out.length, titel: titel, el: cur.b }); cur = neu(true); cur.tb.appendChild(r.cloneNode(true)); }
      });
      if (cur.tb.children.length) out.push({ id: id + '-r' + out.length, titel: titel, el: cur.b });
      return out;
    }
    var kids = [].slice.call(el.children);
    if (kids.length < 2) return [{ id: id, titel: titel, el: el }];
    var akt = null, fort = false, KOPF = '.tt, h2, h3, h4, .lv-pill, .tag, .sf-tag';
    function frisch() {
      var d = el.cloneNode(false), tt = el.querySelector(':scope > .tt');
      if (fort && tt && el.classList.contains('task')) { d.appendChild(tt.cloneNode(true)); a4Fortsetzung(d); }
      return d;
    }
    function nurKopf(k) { return [].every.call(akt.children, function (x) { return x === k || x.matches(KOPF); }); }
    function fertig() { out.push({ id: id + '-c' + out.length, titel: titel, el: akt }); fort = true; akt = frisch(); }
    kids.forEach(function (k0) {
      var k = k0.cloneNode(true);
      if (!akt) akt = frisch();
      akt.appendChild(k);
      if (mess(akt) <= lim()) return;
      if (!nurKopf(k)) { akt.removeChild(k); fertig(); akt.appendChild(k); if (mess(akt) <= lim()) return; }
      /* ein Kind ist (mit seiner Überschrift) zu hoch: auch dieses teilen (verschachtelte Raster, Tabellen in Hüllen) */
      if (k.children.length > 1 || k.matches('table') || k.querySelector(':scope > table')) {
        akt.removeChild(k);
        var schale = mess(akt), sub = a4Teilen(k, id + '-u' + out.length, titel, mess, h - schale - 4, lim() - schale - 4);
        if (sub.length > 1) { sub.forEach(function (p, pi) { if (pi) fertig(); akt.appendChild(p.el); }); return; }
        akt.appendChild(k);
      }
    });
    if (akt && akt.children.length) out.push({ id: id + '-c' + out.length, titel: titel, el: akt });
    return out;
  }
  /* Blöcke eines Bereichs: Hüllen auflösen, Niveau-Überschrift bleibt bei der ersten Aufgabe, Köpfe bei ihrem Inhalt */
  function a4Einheiten(root, titel, pre, units, opt) {
    [].forEach.call(root.children, function (ch, ci) {
      var id = pre + '-' + ci;
      if (ch.matches(A4_WEG) || getComputedStyle(ch).display === 'none' && !ch.matches(A4_HUELLE + ', .print-alt, .task, .level, [data-pfad], [data-pfad-aus]')) return;
      if (ch.matches(A4_HUELLE) || ((ch.matches('.card, .box') || ch.tagName === 'DIV' && !ch.className) && ch.querySelector('.task, .level'))) {
        if (ch.matches('.card, .box')) {   /* Karte mit Aufgaben: Kopf und Material als eigener Block */
          var intro = ch.cloneNode(false);
          [].forEach.call(ch.children, function (k) { if (!k.matches('.task, .level') && !k.querySelector('.task')) intro.appendChild(k.cloneNode(true)); });
          if (intro.children.length) units.push({ id: id + '-k', titel: titel, el: a4Kopie(intro, opt), mitNaechstem: true });
          [].forEach.call(ch.children, function (k, ki) { if (k.matches('.task, .level') || k.querySelector('.task')) a4Einheiten({ children: [k] }, titel, id + '-' + ki, units, opt); });
          return;
        }
        a4Einheiten(ch, titel, id, units, opt);
        return;
      }
      if (ch.matches('section.level, div.level')) {
        var h2 = ch.querySelector(':scope > h2'), cls = ch.classList.contains('foundation') ? 'lv-f' : ch.classList.contains('challenge') ? 'lv-p' : 'lv-c';
        if (h2) { var pill = document.createElement('div'); pill.className = 'lv-pill ' + cls; pill.textContent = h2.textContent.trim(); units.push({ id: id + '-lv', titel: titel, el: pill, mitNaechstem: true }); }
        [].forEach.call(ch.children, function (k, ki) { if (k !== h2) a4Einheiten({ children: [k] }, titel, id + '-' + ki, units, opt); });
        return;
      }
      var c = a4Kopie(ch, opt);
      if (ch.classList.contains('task')) c.classList.add('lv-' + { foundation: 'f', core: 'c', challenge: 'p' }[levelOf(ch)]);
      units.push({ id: id, titel: titel, el: c, mitNaechstem: ch.matches(A4_KOPF), teilbar: !ch.matches(A4_KOPF + ', header, figure, img, svg, canvas') });
    });
  }
  var a4Druck = { stil: null, kopf: null };
  function a4Rendern() {
    if (!a4.el) return;
    var lk = !!(a4.sol && document.body.classList.contains('solOpen')), aus = a4.modus === 'aus', units = [];
    var opt = { lk: lk, sol: lk || aus && submitted, aus: aus, bewertet: aus && submitted };
    var h1 = $('.tb h1'), titel = (h1 ? h1.textContent : document.title).replace(/\s+/g, ' ').trim(), ver = (($('.tb .ver') || {}).textContent || '').trim();
    a4Auswahl(true);
    if (!aus) leerVorbereiten();
    try {
      var hdr = $('header.titleblock');
      if (hdr) units.push({ id: 'kopf', titel: titel, el: a4Kopie(hdr, opt), ohneSchnitt: true });
      if (aus) {   /* Stand der Bearbeitung bzw. Ergebnis nach der Abgabe */
        var st = [$('#doneInfo'), $('#resultInfo')].map(function (x) { return x ? x.textContent.replace(/\s+/g, ' ').trim() : ''; }).filter(Boolean).join(' · ');
        if (st) { var eg = document.createElement('div'); eg.className = 'a4-ergebnis'; eg.textContent = st; units.push({ id: 'stand', titel: titel, el: eg, ohneSchnitt: true }); }
      }
      var secs = a4.secs.length ? a4.secs : [{ el: $('main'), label: titel }], n = 0;
      secs.forEach(function (s, i) {
        if (a4.aus[i] && a4.secs.length) return;
        var vor = units.length;
        a4Einheiten(s.el.matches('main') ? s.el : { children: [s.el] }, s.label, 's' + i, units, opt);
        if (units.length > vor && n++ > 0 && a4.neueSeite) units[vor].neueSeite = true;
      });
    } finally { if (!aus) endBlank(); $$('.blank-skip').forEach(function (x) { x.classList.remove('blank-skip'); }); }
    /* erst messen, wenn die Bilder geladen sind (höchstens 3 s warten) */
    var lauf = a4.lauf = (a4.lauf || 0) + 1, offen = [];
    units.forEach(function (u) { offen = offen.concat((u.el.tagName === 'IMG' ? [u.el] : $$('img', u.el)).filter(function (im) { return !im.complete; })); });
    if (!offen.length) { a4Setzen(units, opt, titel, ver); return; }
    $('#a4vCount', a4.el).textContent = 'Bilder werden geladen …';
    var rest = offen.length, los = function () { if (a4.lauf === lauf && a4.el) { a4.lauf++; a4Setzen(units, opt, titel, ver); } };
    offen.forEach(function (im) { var f = function () { if (--rest === 0) los(); }; im.addEventListener('load', f); im.addEventListener('error', f); });
    setTimeout(los, 3000);
  }
  function a4Setzen(units, opt, titel, ver) {
    var nm = (($('#nameOut') || {}).textContent || '').trim(), blattKl = 'a4-page' + (opt.aus ? ' ausgefuellt' : ' leer') + (opt.bewertet ? ' bewertet' : '') + (opt.sol ? ' with-sol' : ' no-sol') + (SCHUL_LOGO ? ' mit-logo' : '') + (OHNE_BEWERTUNG ? ' ohne-bewertung' : '');
    var canvas = $('#a4vCanvas', a4.el);
    /* messen und füllen in einem unsichtbaren Probeblatt, das genau wie ein echtes Blatt aufgebaut ist */
    /* ohneName: Blatt mit dem Kopfkasten der Seite, der schon ein Namensfeld hat (nur ein Namensfeld je Blatt) */
    function kopfHtml(t, ohneName) {
      return '<div class="a4-head"><span class="a4-titel">' + (SCHUL_LOGO ? '<img class="a4-logo" src="' + SCHUL_LOGO + '" alt="Logo der Schule">' : '') + '<span><b>' + esc(titel) + '</b>' + (t && t !== titel ? ' · ' + esc(t) : '') + '</span></span><span>' +
             (opt.lk ? '<b>Lösungsvorschlag (Lehrkraft)</b>' : ohneName ? '' : opt.aus && nm && nm !== '–' ? 'Name: <b>' + esc(nm) + '</b>' : 'Name: _______________________') + '</span></div>';
    }
    var sb = document.createElement('div');
    sb.className = blattKl; sb.style.cssText = 'position:fixed;left:-9999px;top:0;visibility:hidden;pointer-events:none;font-size:' + a4.fs;
    sb.innerHTML = kopfHtml('') + '<div class="a4-body"></div><div class="a4-foot"><span>' + esc(ver) + '</span><span>Seite 10 von 10</span></div>';
    canvas.appendChild(sb);   /* in der Vorschau, damit dieselben Stile gelten wie für die echten Blätter */
    var sbB = sb.querySelector('.a4-body');
    function huelle(el) { var w = document.createElement('div'); w.className = 'a4-unit'; w.appendChild(el); return w; }
    var mess = function (el) { var w = sbB.appendChild(huelle(el)), h = Math.ceil(w.getBoundingClientRect().height); sbB.removeChild(w); return h; };
    var schmal = function (el) {   /* zu breite Tabelle: Schrift schrittweise kleiner, höchstens bis 6,5 pt */
      var w = sbB.appendChild(huelle(el));
      (el.tagName === 'TABLE' ? [el] : $$('table', el)).forEach(function (t) {
        for (var pt = parseFloat(getComputedStyle(t).fontSize) * 0.75 - 0.5; t.scrollWidth > sbB.clientWidth + 1 && pt >= 6.5; pt -= 0.5) t.style.setProperty('font-size', pt + 'pt', 'important');
      });
      sbB.removeChild(w);
    };
    var gap = parseFloat(getComputedStyle(sbB).rowGap) || 10, avail = sbB.clientHeight - 2, alle = [], kopfH = 0;
    function passend(x, p) {   /* verkleinern, bis es passt (die Höhe ändert sich nicht genau im Verhältnis): nachmessen */
      for (var z = 1, n = 0, vor; x.h > p && z > 0.4 && n < 6; n++) {
        vor = x.h; z = Math.max(0.4, z * (p - 4) / x.h); x.el.style.zoom = z.toFixed(3); x.h = mess(x.el);
        if (x.h > vor * 0.97) { x.el.style.zoom = ''; x.h = mess(x.el); break; }   /* wirkt nicht (Grafik mit width:100% wächst mit) */
      }
      if (x.h > p) {   /* dann die größte Grafik im Block niedriger machen, Seitenverhältnis bleibt */
        var hw = sbB.appendChild(huelle(x.el)), hoch = function (e) { return e.getBoundingClientRect().height; };
        var g = (x.el.matches('img, svg, canvas') ? [x.el] : $$('img, svg, canvas', x.el)).sort(function (a, b) { return hoch(b) - hoch(a); })[0];
        if (g) { g.style.setProperty('height', Math.max(40, hoch(g) - (x.h - p) - 6) + 'px', 'important'); g.style.setProperty('width', 'auto', 'important'); g.style.marginInline = 'auto'; }
        sbB.removeChild(hw);
        if (g) x.h = mess(x.el);
      }
    }
    units.forEach(function (u) {   /* zu hohe Blöcke teilen; Platz der Köpfe davor (Niveau, Überschrift) abziehen */
      schmal(u.el);
      u.h = mess(u.el);
      var platz = avail - kopfH;
      /* knapp zu hoch: leicht verkleinern (höchstens auf 85 %) statt teilen; deutlich zu hoch: teilen */
      var hu = u.h, teile = [u];
      if (u.h > platz && u.teilbar) {
        if (u.h <= platz * 1.15) { passend(u, platz); if (parseFloat(u.el.style.zoom) < 0.85) { u.el.style.zoom = ''; u.h = hu; } }
        if (u.h > platz) teile = a4Teilen(u.el, u.id, u.titel, mess, platz);
      }
      teile[0].neueSeite = u.neueSeite; teile[0].mitNaechstem = u.mitNaechstem; teile[0].ohneSchnitt = u.ohneSchnitt;
      teile.forEach(function (x, xi) {   /* lässt sich nicht weiter teilen (große Zeichnung): verkleinern, bis es passt */
        var p = xi ? avail : platz, hx = mess(x.el);
        x.h = hx;
        if (hx > p) passend(x, p);
      });
      alle = alle.concat(teile);
      kopfH = u.mitNaechstem && !u.ohneSchnitt && kopfH + u.h < avail / 2 ? kopfH + u.h + gap : 0;
    });
    /* verteilen: Köpfe bleiben bei ihrem Inhalt, eigene und Kapitel-Umbrüche; passt es knapp nicht, Blatt enger setzen */
    var pages = [], cur = null;
    function neu(t) { cur = { titel: t, items: [], eng: false }; pages.push(cur); sbB.innerHTML = ''; sb.classList.remove('tight'); sb.querySelector('.a4-head').outerHTML = kopfHtml(t); }
    function rein(gr) { gr.forEach(function (u) { sbB.appendChild(huelle(u.el)); }); }
    function raus(gr) { gr.forEach(function () { sbB.removeChild(sbB.lastElementChild); }); }
    function passt() { return sbB.scrollHeight <= sbB.clientHeight + 1; }
    for (var i = 0; i < alle.length;) {
      var u = alle[i], gr = [u], k = i;
      while (alle[k].mitNaechstem && alle[k + 1] && !a4.brueche[alle[k + 1].id] && !alle[k + 1].neueSeite && gr.length < 4) gr.push(alle[++k]);
      if (!cur || (a4.brueche[u.id] || u.neueSeite) && cur.items.length) neu(u.titel);
      rein(gr);
      if (cur.items.length && !passt()) {
        if (!cur.eng) { sb.classList.add('tight'); if (passt()) cur.eng = true; else sb.classList.remove('tight'); }
        if (!passt()) {
          raus(gr);
          /* viel Platz frei und ein großer teilbarer Block: hier beginnen, auf dem nächsten Blatt "Fortsetzung" */
          var x = gr[gr.length - 1], unten = sbB.lastElementChild ? sbB.lastElementChild.getBoundingClientRect().bottom - sbB.getBoundingClientRect().top : 0;
          var frei = sbB.clientHeight - unten - gap * gr.length - gr.slice(0, -1).reduce(function (s0, y) { return s0 + y.h; }, 0) - 4;
          var st = frei > avail * 0.3 && x.teilbar && x.h > avail * 0.4 && !x.geteilt ? a4Teilen(x.el, x.id, x.titel, mess, avail, frei) : [];
          if (st.length > 1 && mess(st[0].el) <= frei && mess(st[0].el) > 60) {
            st.forEach(function (y) { y.geteilt = true; y.teilbar = true; y.h = mess(y.el); if (y.h > avail) passend(y, avail); });
            alle.splice.apply(alle, [k, 1].concat(st)); gr[gr.length - 1] = st[0];
            rein(gr);
          } else { neu(u.titel); rein(gr); }
        }
      }
      if (gr.length > 1 && !passt()) {   /* Gruppe höher als ein Blatt: Blöcke einzeln setzen */
        raus(gr); cur.items = cur.items.concat(gr.splice(0, 1)); rein(cur.items.slice(-1));
        gr.forEach(function (x) { rein([x]); if (!passt()) { raus([x]); neu(x.titel); rein([x]); } cur.items.push(x); });
        i = k + 1; continue;
      }
      cur.items = cur.items.concat(gr); i = k + 1;
    }
    sbB.innerHTML = ''; sb.remove();
    canvas.innerHTML = '';
    canvas.classList.toggle('twoup', a4.zweiAuf);
    pages.forEach(function (pg, pi) {
      var shell = document.createElement('div'), sheet = document.createElement('div'), body = document.createElement('div');
      shell.className = 'a4-shell'; sheet.className = blattKl + (pg.eng ? ' tight' : ''); sheet.style.fontSize = a4.fs;
      sheet.innerHTML = kopfHtml(pg.titel, pg.items.some(function (u) { return u.el.matches('.who') || u.el.querySelector('.who'); }));
      body.className = 'a4-body';
      pg.items.forEach(function (u, ui) {
        var w = document.createElement('div'); w.className = 'a4-unit'; w.appendChild(u.el);
        if (!u.ohneSchnitt && (ui > 0 || pi > 0)) {
          var cut = document.createElement('button'), an = !!a4.brueche[u.id];
          cut.type = 'button'; cut.className = 'a4-cut' + (an ? ' is-break' : ''); cut.textContent = an ? '↩ Umbruch aufheben' : '✂ Neue Seite ab hier';
          cut.addEventListener('click', function (ev) { ev.stopPropagation(); if (a4.brueche[u.id]) delete a4.brueche[u.id]; else a4.brueche[u.id] = true; a4Rendern(); });
          w.appendChild(cut);
        }
        body.appendChild(w);
      });
      sheet.appendChild(body);
      sheet.insertAdjacentHTML('beforeend', '<div class="a4-foot"><span>' + esc(ver) + '</span><span>Seite ' + (pi + 1) + ' von ' + pages.length + '</span></div>');
      shell.appendChild(sheet); canvas.appendChild(shell);
    });
    $('#a4vCount', a4.el).textContent = pages.length + (pages.length === 1 ? ' Seite A4' : ' Seiten A4') + (a4.sum ? ' · ' + a4.sum : '');
    a4Zoom();
  }
  /* Drucken: eigenes Fenster nur mit den Blättern (Stile der Seite mitnehmen), sonst im selben Fenster */
  function a4Drucken() {
    var canvas = $('#a4vCanvas', a4.el); if (!canvas) return;
    var w = null; try { w = window.open('', '_blank'); } catch (e) { w = null; }
    if (!w) { a4DruckHier(); return; }
    /* '<' + 'link …' und '</' + 'head>', '</' + 'body>' getrennt: bauen.py und sync-vorlage.py lesen <link rel="stylesheet" href> in einer
       Seite mit eingebettetem Kern sonst als Verweis, und Bauskripte, die vor dem Ende von body einsetzen, träfen sonst diese Stelle im Script */
    var stile = $$('link[rel~="stylesheet"], style').map(function (s) { return s.tagName === 'LINK' ? '<' + 'link rel="stylesheet" href="' + esc(s.href) + '">' : '<style>' + s.textContent + '</style>'; }).join('\n');
    var blaetter = $$('.a4-shell', canvas).map(function (sh) { var k = sh.cloneNode(true); $$('.a4-cut', k).forEach(function (x) { x.remove(); }); return k.outerHTML; });
    if (a4.zweiAuf) { var paare = []; for (var i = 0; i < blaetter.length; i += 2) paare.push('<div class="a4-paar">' + blaetter[i] + (blaetter[i + 1] || '') + '</div>'); blaetter = paare; }
    var h1 = $('.tb h1');
    w.document.open();
    w.document.write('<!doctype html><html lang="de"><head><meta charset="utf-8"><base href="' + esc(document.baseURI || location.href) + '"><title>' + esc((h1 ? h1.textContent : document.title).trim()) + '</title>' + stile +
      '<style>@page { size:A4 ' + (a4.zweiAuf ? 'landscape' : 'portrait') + '; margin:0; @top-left { content:none; } @top-right { content:none; } @bottom-left { content:none; } @bottom-right { content:none; } }</style>' +
      '</' + 'head><body class="a4-druck' + (a4.zweiAuf ? ' zwei-auf' : '') + (document.body.classList.contains('solOpen') && a4.sol ? ' solOpen' : '') + (submitted && a4.modus === 'aus' ? ' submitted' : '') + '">' +
      '<p class="a4-druck-hinweis">Der Druckdialog öffnet sich. Auf dem iPad: oben auf <b>Teilen</b> und dann <b>In Dateien sichern</b> tippen. Danach kannst du dieses Fenster schließen.</p>' +
      blaetter.join('') + '</' + 'body></html>');
    w.document.close();
    var los = false, drucke = function () { if (los) return; los = true; try { w.focus(); w.print(); } catch (e) { /* still */ } };
    w.addEventListener('load', function () { setTimeout(drucke, 200); });
    setTimeout(drucke, 2500);
  }
  function a4DruckBereit() {   /* im selben Fenster: nur die Blätter drucken */
    document.body.classList.add('a4-printing');
    if (!a4Druck.stil) { a4Druck.stil = document.createElement('style'); a4Druck.stil.id = 'a4-page-zero'; document.head.appendChild(a4Druck.stil); }
    a4Druck.stil.textContent = '@page { size:A4 portrait; margin:0 !important; @top-left { content:none !important; } @top-right { content:none !important; } @bottom-right { content:none !important; } }';
  }
  function a4DruckHier() {
    a4DruckBereit();
    try { window.print(); } finally { setTimeout(a4DruckEnde, 500); }
  }
  function a4DruckEnde() {
    document.body.classList.remove('a4-printing');
    if (a4Druck.stil) a4Druck.stil.textContent = '';
  }

  /* ---------- PDF-Export (nur Text; Bewertung und Lösungsvorschlag erst nach der Abgabe) ---------- */
  function slug(s) {
    s = String(s).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    if (s.length > 80) s = s.slice(0, 81).replace(/-[^-]*$/, '').slice(0, 80);
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function pdfTitle(h1) {
    var t = document.title.replace(/\s+/g, ' ').trim(), end = ' – ' + String(h1).replace(/\s+/g, ' ').trim();
    return t.length > end.length && t.slice(-end.length) === end ? t.slice(0, -end.length) : t;
  }
  function taskText(t) {
    var c = t.cloneNode(true), tt = c.querySelector('.tt'), o, k, i;
    if (tt) tt.remove();
    [].forEach.call(c.querySelectorAll('.lines, button, details.sol, .sol-only, .sol-note, .no-pdf, .feld-loes, .paper, .print-alt, svg, script, style'), function (n) { n.remove(); });
    o = [].filter.call(t.querySelectorAll('input, textarea, select'), function (f) { return !f.closest('.lines, details.sol, .sol-only, .sol-note, .no-pdf, .feld-loes, .print-alt'); });
    k = c.querySelectorAll('input, textarea, select');
    for (i = 0; i < k.length; i++) {
      var a = o[i], b = k[i], txt = '', v;
      if (a.tagName === 'TEXTAREA') { v = a.value.trim(); txt = '\n' + (v || '(leer)') + '\n'; }
      else if (a.tagName === 'SELECT') { txt = '[' + (a.value !== '' ? a.options[a.selectedIndex].text : '___') + ']'; }
      else if (a.type === 'checkbox' || a.type === 'radio') { txt = a.checked ? '(x) ' : '( ) '; var lb = b.closest('label'); if (lb) lb.insertAdjacentText('afterend', '\n'); }
      else if (a.type === 'hidden' || a.type === 'button' || a.type === 'submit') { txt = ''; }
      else { v = a.value.trim(); txt = '[' + (v || '___') + ']'; }
      b.replaceWith(document.createTextNode(txt));
    }
    return plain(c);
  }
  function plain(c) {
    [].forEach.call(c.querySelectorAll('br'), function (n) { n.replaceWith(document.createTextNode('\n')); });
    [].forEach.call(c.querySelectorAll('p, div, li, h2, h3, h4, tr, ol, ul, table'), function (n) { n.insertAdjacentText('afterend', '\n'); });
    return c.textContent.replace(/[ \t\r\f\v\u00a0]+/g, ' ').split('\n').map(function (s) { return s.trim(); }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function solText(t) {
    var s = t.querySelector('details.sol'); if (!s) return '';
    var c = s.cloneNode(true);
    [].forEach.call(c.querySelectorAll('summary, script, style, .no-pdf'), function (n) { n.remove(); });
    return plain(c);
  }
  function noteText(t) {
    var n = t.querySelector('.sol-note textarea.note-in');
    return n ? n.value.trim() : '';
  }
  var ttLaden = null;
  function ladeSchrift() {
    if (!ttLaden) ttLaden = PDFW.loadTT().catch(function () { PDFW.noTT(); return false; });
    return ttLaden;
  }
  function makePdf() {
    ladeSchrift().then(function (tt) {
      try { makePdfNow(); }
      catch (e) {
        if (!tt) { setTimeout(function () { throw e; }); return; }
        PDFW.noTT(); ttLaden = Promise.resolve(false);
        try { makePdfNow(); } catch (e2) { setTimeout(function () { throw e2; }); }
      }
    });
  }
  function makePdfNow() {
    var ML = 18, CW = 174, TOP = 24, BOT = 278, LH = 4.7;
    var GRAY = [.42, .46, .50], INK = [.11, .17, .23], RED = [.78, .20, .18], GREEN = [.12, .48, .29], LINE = [.72, .76, .80];
    var title = ($('.tb h1') || {}).textContent || document.title, sub = ($('.tb .name p') || {}).textContent || '', name = nameText();
    var doc = new PDFW.Doc({ info: { title: title, author: name, subject: sub } }), y = TOP;
    function fit(s, size, bold, w) { s = String(s); if (PDFW.width(s, size, bold) <= w) return s; while (s.length > 1 && PDFW.width(s + '...', size, bold) > w) s = s.slice(0, -1); return s + '...'; }
    function wrap(s, size, bold, maxW) {
      var out = [];
      String(s).split('\n').forEach(function (par) {
        if (!par.trim()) { out.push(''); return; }
        var line = '';
        par.split(/\s+/).forEach(function (w) {
          var t = line ? line + ' ' + w : w;
          if (PDFW.width(t, size, bold) <= maxW) { line = t; return; }
          if (line) { out.push(line); line = ''; }
          while (PDFW.width(w, size, bold) > maxW) { var k = w.length; while (k > 1 && PDFW.width(w.slice(0, k), size, bold) > maxW) k--; out.push(w.slice(0, k)); w = w.slice(k); }
          line = w;
        });
        out.push(line);
      });
      return out;
    }
    function ensure(h) { if (y + h > BOT) { doc.addPage(); y = TOP; } }
    function cell(x, cy, w, h, label, value, big) {
      doc.rect(x, cy, w, h, { stroke: INK, lw: .35 });
      doc.text(label, x + 2, cy + 3.6, 6.5, false, GRAY);
      if (!value) return;
      if (big || PDFW.width(value, 9.5, false) <= w - 4) { doc.text(fit(value, 9.5, !!big, w - 4), x + 2, cy + 8.6, 9.5, !!big, INK); return; }
      wrap(value, 8, false, w - 4).slice(0, 2).forEach(function (l, i) { doc.text(l, x + 2, cy + 6.9 + i * 3.1, 8, false, INK); });
    }
    var cells = [].slice.call(document.querySelectorAll('.tb > div:not(.name)')).map(function (d) {
      var s = d.querySelector('small'); return { l: s ? s.textContent : '', v: d.classList.contains('who') ? name : d.textContent.replace(s ? s.textContent : '', '').trim(), w: d.classList.contains('wide') };
    });
    doc.rect(ML, y, 116, 22, { stroke: INK, lw: .35 });
    doc.text('Benennung', ML + 2, y + 3.6, 6.5, false, GRAY);
    var vr = $('.tb .ver'), ver = vr ? vr.textContent.trim() : '';
    if (ver && vr.getAttribute('data-datum')) ver += ' · ' + vr.getAttribute('data-datum');
    if (ver) doc.text(ver, ML + 114 - PDFW.width(ver, 6.5, false), y + 3.6, 6.5, false, GRAY);
    doc.text(fit(title, 15, true, 112), ML + 2, y + 12.5, 15, true, INK);
    doc.text(fit(sub, 9, false, 112), ML + 2, y + 18.5, 9, false, GRAY);
    if ($('.tb.kurz')) {
      doc.rect(ML + 116, y, 58, 22, { stroke: INK, lw: .35 });
      doc.text('Name', ML + 118, y + 3.6, 6.5, false, GRAY);
      if (name) doc.text(fit(name, 11, true, 54), ML + 118, y + 12.5, 11, true, INK);
      y += 22;
      cells.forEach(function (c) { if (c.w) { cell(ML, y, 174, 11, c.l, c.v); y += 11; } });
      y += 5;
    } else {
      cells.forEach(function (c, i) {
        var pos = [[ML + 116, y, 58, 11], [ML + 116, y + 11, 58, 11], [ML, y + 22, 58, 11], [ML + 58, y + 22, 58, 11], [ML + 116, y + 22, 58, 11], [ML, y + 33, 174, 11]][i];
        if (pos) cell(pos[0], pos[1], pos[2], pos[3], c.l, c.v, i === 4);
      });
      y += 33 + (cells.length > 5 ? 11 : 0) + 5;
    }
    var d = new Date();
    doc.text('Erstellt am ' + ('0' + d.getDate()).slice(-2) + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + d.getFullYear(), ML, y, 8, false, GRAY);
    y += 7;
    var SOL = [.12, .37, .60];
    if (submitted) { doc.text($('#resultInfo').textContent, ML, y, 11, true, pageScore() >= passMark() ? GREEN : RED); y += 8; }
    function extra(el) {
      if (!submitted) return;
      var q = el.getAttribute('data-q'), qc = el.getAttribute('data-qc'), pq = el.getAttribute('data-ptsq'), st = solText(el);
      if (q || pq) {
        wrap('Bewertung: ' + (q && pq ? q + ' – ' + pq : q || pq), 9.5, true, CW - 4).forEach(function (l) {
          ensure(LH + 1); doc.text(l, ML + 2, y + 3.4, 9.5, true, qc === 'ok' ? GREEN : (qc === 'bad' || !q) ? RED : GRAY); y += LH;
        });
        y += 1;
      }
      if (st) {
        ensure(LH * 2); doc.text('Lösungsvorschlag:', ML + 2, y + 3.4, 9.5, true, SOL); y += LH;
        wrap(st, 9.5, false, CW - 8).forEach(function (l) { ensure(LH); if (l) doc.text(l, ML + 6, y + 3.4, 9.5, false, SOL); y += LH; });
      }
      var nt = noteText(el);
      if (nt) {
        ensure(LH * 2); doc.text('Meine Notizen:', ML + 2, y + 3.4, 9.5, true, INK); y += LH;
        wrap(nt, 9.5, false, CW - 8).forEach(function (l) { ensure(LH); if (l) doc.text(l, ML + 6, y + 3.4, 9.5, false, INK); y += LH; });
      }
    }
    [].forEach.call(document.querySelectorAll('main h2, main h3, main .task'), function (el) {
      if (el.closest('.answers, .print-alt, .ch-result, .result') || (el.tagName !== 'DIV' && el.closest('.task'))) return;
      if (el.tagName === 'DIV' && !isTaskActiveInPfad(el, tasks.indexOf(el)) && !isDone(el)) return;
      if (el.tagName !== 'DIV') {
        var hs = el.tagName === 'H2' ? 13 : 11.5, hl = wrap(el.textContent.trim(), hs, true, CW);
        ensure(hl.length * (hs * .5) + 8 + 22); y += 2;
        hl.forEach(function (l) { doc.text(l, ML, y + 4, hs, true, INK); y += hs * .5; });
        y += 2;
        var pm = el.closest('.phasehead') && el.closest('.phasehead').querySelector('.phmeta');
        if (pm) {
          var pt = [].map.call(pm.querySelectorAll('.chip'), function (c) { return c.textContent.trim(); }).join('  |  ');
          wrap(pt, 9.5, false, CW).forEach(function (l) { ensure(5); doc.text(l, ML, y + 3, 9.5, false, GRAY); y += 5; });
          y += 1;
        }
        return;
      }
      var tt = el.querySelector('.tt'), done = isDone(el), pt = el.getAttribute('data-pts'), tl = wrap((tt ? tt.textContent.trim() : 'Aufgabe') + (pt ? ' (' + pt + ')' : ''), 11, true, CW - 34);
      ensure(tl.length * 5 + 12 + 3 * LH);
      doc.rect(ML, y, CW, tl.length * 5 + 2.5, { fill: done === false ? [.98, .90, .90] : [.90, .93, .96] });
      tl.forEach(function (l, i) { doc.text(l, ML + 2, y + 4 + i * 5, 11, true, INK); });
      if (done !== null) doc.text(done ? 'bearbeitet' : 'nicht bearbeitet', ML + CW - 2 - PDFW.width(done ? 'bearbeitet' : 'nicht bearbeitet', 8, true), y + 4, 8, true, done ? GREEN : RED);
      y += tl.length * 5 + 5;
      if (done === false) {
        ensure(8); doc.text('Hier fehlt noch etwas: Diese Aufgabe wurde nicht bearbeitet.', ML + 2, y + 3, 10, true, RED); y += 10;
        if (submitted) { extra(el); y += 4; doc.line(ML, y - 2, ML + CW, y - 2, .2, LINE); }
        return;
      }
      wrap(taskText(el), 10, false, CW - 4).forEach(function (l) { ensure(LH); if (l) doc.text(l, ML + 2, y + 3.4, 10, false, INK); y += LH; });
      extra(el);
      y += 4; doc.line(ML, y - 2, ML + CW, y - 2, .2, LINE);
    });
    var n = doc.pages.length;
    doc.pages.forEach(function (_, i) {
      doc.cur = doc.pages[i];
      doc.text(fit(title, 8, false, 110), ML, 12, 8, false, GRAY);
      var nm = 'Name: ' + (name || '______________'); doc.text(nm, ML + CW - PDFW.width(nm, 8, false), 12, 8, false, GRAY);
      doc.line(ML, 14, ML + CW, 14, .2, LINE);
      var pg = 'Seite ' + (i + 1) + ' von ' + n; doc.text(pg, ML + CW - PDFW.width(pg, 8, false), 290, 8, false, GRAY);
    });
    var blob = new Blob([doc.build()], { type: 'application/pdf' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = (slug(pdfTitle(title)) || 'Ergebnis') + (name ? '_' + slug(name) : '') + '.pdf';
    document.body.appendChild(a); a.click();
    offlineDirty = false;
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  /* ---------- Hell / Dunkel ---------- */
  function isDark() { return root.getAttribute('data-theme') === 'dark'; }
  try { var sv = localStorage.getItem('page-theme'); if (sv === 'dark' || sv === 'light') root.setAttribute('data-theme', sv); } catch (e) { /* ohne Speicher weiter */ }
  $('#tglTheme').addEventListener('click', function () {
    var next = isDark() ? 'light' : 'dark'; root.setAttribute('data-theme', next);
    try { localStorage.setItem('page-theme', next); } catch (e) { /* still */ }
  });

  /* ---------- Lösungen: Passwort für Lehrkräfte ---------- */
  function meta(n) { var m = document.querySelector('meta[name="' + n + '"]'); return m ? m.getAttribute('content') || '' : ''; }
  var pend = null, body = document.body;
  /* Dialoge: <dialog> mit showModal() (Fokus bleibt im Dialog, Esc schließt); ältere Seiten haben noch <div class="modal" hidden> */
  function dlgOffen(d) { return !!d && (typeof d.showModal === 'function' ? d.open : !d.hidden); }
  function dlgAuf(d) {
    if (typeof d.showModal === 'function') { if (!d.open) { try { d.showModal(); } catch (e) { d.setAttribute('open', ''); } } }
    else d.hidden = false;
    document.body.classList.add('modalOpen');
  }
  function dlgZu(d) {
    if (typeof d.showModal === 'function') { if (d.open) d.close(); } else d.hidden = true;
    if (!dlgOffen($('#pwModal')) && !dlgOffen($('#subModal'))) document.body.classList.remove('modalOpen');
  }
  function openModal() { dlgAuf($('#pwModal')); }
  function closeModal() { dlgZu($('#pwModal')); }
  function askPw(cb, txt) {
    txt = txt || ['Lösungen – nur für Lehrkräfte', 'Die Lösungen sind durch ein Passwort geschützt.', 'Lösungen freischalten'];
    $('#pwT').textContent = txt[0]; $('#pwForm p').textContent = txt[1]; $('#pwForm [type=submit]').textContent = txt[2];
    pend = cb; $('#pwIn').value = ''; $('#pwErr').textContent = ''; openModal(); setTimeout(function () { $('#pwIn').focus(); }, 30);
  }
  function setSol(on) {
    body.classList.toggle('solOpen', on);
    var b = $('#tglSol'); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.textContent = on ? 'Lehrkraft-Modus: Lösungen verbergen' : 'Lehrkraft-Modus: Lösungen zeigen';
    if (on) renderCockpit();
    imFeld();
    onAfterUpdate.forEach(function (fn) { try { fn(); } catch (e) { /* still */ } });
  }
  $('#tglSol').addEventListener('click', function () { if (body.classList.contains('solOpen')) setSol(false); else askPw(function () { setSol(true); }); });
  $('#pwForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var hash = meta('loesung-hash'), v = $('#pwIn').value.trim().toUpperCase();
    if (!hash) { $('#pwErr').textContent = 'Für diese Seite ist kein Passwort hinterlegt.'; return; }
    if (sha256(meta('loesung-salt') + v) === hash) { var cb = pend; pend = null; closeModal(); if (cb) setTimeout(cb, 0); }
    else { $('#pwErr').textContent = 'Falsches Passwort.'; $('#pwIn').select(); }
  });
  $('#pwCancel').addEventListener('click', function () { pend = null; closeModal(); });
  /* Esc im <dialog>: selbst schließen, damit Zustand und Seitenklasse stimmen */
  $('#pwModal').addEventListener('cancel', function (e) { e.preventDefault(); pend = null; closeModal(); });
  $('#subModal').addEventListener('cancel', function (e) { e.preventDefault(); closeSub(); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (dlgOffen($('#pwModal'))) { pend = null; closeModal(); }
    if (dlgOffen($('#subModal'))) closeSub();
    if (a4.el && a4.el.classList.contains('open')) a4Schliessen();
  });
  $('#subBtn').addEventListener('click', openSub);
  $('#subOk').addEventListener('click', doSubmit);
  $('#subCancel').addEventListener('click', closeSub);
  $('#unsubBtn').addEventListener('click', function () {
    askPw(undoSubmit, ['Abgabe zurücknehmen – nur für Lehrkräfte', 'Mit dem Lehrkraft-Passwort wird die Abgabe zurückgenommen. Danach kann weitergearbeitet und neu abgegeben werden.', 'Abgabe zurücknehmen']);
  });
  /* Lösungsvorschläge (details.sol) sind ohne Lehrkraft-Modus unsichtbar (CSS); freigeschaltet wird nur über #tglSol. */

  /* ---------- Fortschritt in der Lernplattform speichern (SCORM suspend_data) ---------- */
  var allFields = $$('main input:not([type=button]):not([type=submit]):not([type=hidden]), main textarea:not(.note-in), main select');
  var fields = allFields.filter(function (f) { return !f.closest('details.sol, .sol-only, .sol-note, .feld-loes'); });
  var fkeys = fieldKeys(), saveTimer = null, noteTimer = null;
  var hold = false, restoreGap = false, gapMsg = '';
  var reviewMode = !!(lms && lms.connected && lms.mode && /^(review|browse)$/.test(lms.mode()));
  var offlineDirty = false, offKey = 'entwurf|' + String(location.pathname || document.title);

  var noteFields = [], noteKeys = [];
  (function () {
    var tno = {}, n = 0;
    tasks.forEach(function (t, i) { if (!t.id) tno[i] = 'a' + (++n); });
    tasks.forEach(function (t, i) {
      if (isDone(t) === null) return;
      var nk = t.id || tno[i], box = document.createElement('div'), lb = document.createElement('label'), ta = document.createElement('textarea');
      box.className = 'sol-note';
      lb.setAttribute('for', 'note-' + (i + 1));
      lb.textContent = 'Meine Notizen zum Vergleich mit der Lösung (optional):';
      ta.className = 'note-in'; ta.id = 'note-' + (i + 1); ta.rows = 2; ta.setAttribute('data-nk', nk);
      ta.addEventListener('input', function () {
        if (ta.value.trim()) box.setAttribute('data-has-note', '1'); else box.removeAttribute('data-has-note');
        if (!lms || !lms.connected) offlineDirty = true;
        saveNotesSoon();
      });
      box.appendChild(lb); box.appendChild(ta);
      var sol = t.querySelector(':scope > details.sol') || t.querySelector('details.sol');
      if (sol && sol.parentNode === t) sol.insertAdjacentElement('afterend', box); else t.appendChild(box);
      noteFields.push(ta); noteKeys.push(nk);
    });
  })();
  function notesSnapshot() {
    var n = {};
    noteFields.forEach(function (ta, i) { if (ta.value.trim()) n[noteKeys[i]] = ta.value; });
    return n;
  }
  function restoreNotes(n) {
    var any = false;
    if (!n || typeof n !== 'object') return false;
    noteFields.forEach(function (ta, i) {
      var v = n[noteKeys[i]];
      if (typeof v === 'string' && v.trim()) {
        ta.value = v; ta.parentNode.setAttribute('data-has-note', '1'); any = true;
      } else {
        ta.value = ''; ta.parentNode.removeAttribute('data-has-note');
      }
    });
    return any;
  }
  function saveOffline() {
    if (lms && lms.connected) return;
    try { sessionStorage.setItem(offKey, JSON.stringify({ s: snapshot(), n: notesSnapshot() })); } catch (e) { /* still */ }
  }
  function saveNotesNow() {
    if (!lms || !lms.connected) { saveOffline(); return; }
    if (reviewMode || !lms.saveNotes) return;
    var ok = lms.saveNotes(notesSnapshot()), info = $('#saveInfo');
    if (saveFail) return;
    if (!ok) { info.textContent = 'Achtung: Zu viele Zeichen zum Zwischenspeichern. Bitte als PDF sichern!'; info.className = 'info bad'; }
    else if (!gapMsg) { info.textContent = 'Notizen gespeichert'; info.className = 'info'; }
  }
  function saveNotesSoon() { clearTimeout(noteTimer); noteTimer = setTimeout(saveNotesNow, 800); }
  function fieldKeys() {
    var own = {}, used = {}, tno = {}, pos = {}, n = 0;
    fields.forEach(function (f) { var k = f.getAttribute('data-k'); if (k) own[k] = 1; });
    tasks.forEach(function (t, i) { if (!t.id) tno[i] = 'a' + (++n); });
    return fields.map(function (f) {
      var k = f.getAttribute('data-k'), t, tid;
      if (!k || used[k]) {
        t = f.closest('.task'); tid = t ? (t.id || tno[tasks.indexOf(t)]) : 'x';
        do { pos[tid] = (pos[tid] || 0) + 1; k = tid + '-' + pos[tid]; } while (own[k] || used[k]);
      }
      used[k] = 1;
      return k;
    });
  }
  function filled(s) {
    if (!s || typeof s !== 'object') return false;
    if (s.p && typeof s.p === 'object') { for (var pk in s.p) { if (s.p.hasOwnProperty(pk) && s.p[pk]) return true; } }
    if (s.k && typeof s.k === 'object') { for (var k in s.k) { if (s.k.hasOwnProperty(k)) return true; } return false; }
    return Array.isArray(s.v) && s.v.length > 0;
  }
  function snapshot() {
    var k = {}, pKeys = Object.keys(pfadState);
    fields.forEach(function (f, i) {
      if (f.tagName === 'SELECT') { if (f.selectedIndex > 0) k[fkeys[i]] = f.selectedIndex; }
      else if (f.type === 'checkbox' || f.type === 'radio') { if (f.checked) k[fkeys[i]] = 1; }
      else if (f.value !== '') k[fkeys[i]] = f.value;
    });
    var o = { f: 2, k: k };
    if (pKeys.length) { var pc = {}; pKeys.forEach(function (g) { pc[g] = pfadState[g]; }); o.p = pc; }
    var pc = pruefStand(); if (pc) o.c = pc;   /* c: Prüfversuche und Zurücksetzen (nur, wenn schon geprüft) */
    if (submitted) { o.sub = 1; o.sd = subDate; o.w = gewichtungListe(); }   /* w: Gewichtung beim Abgeben (eingefroren) */
    return o;
  }
  function fits(f, v) {
    if (f.tagName === 'SELECT') return typeof v === 'number' && v % 1 === 0 && v > 0 && v < f.options.length;
    if (f.type === 'checkbox' || f.type === 'radio') return v === 1;
    return typeof v === 'string';
  }
  function restore(s) {
    var put = [], lost = 0, list = fields, at = {}, k, hadP = false;
    restoreGap = false;
    if (!s || typeof s !== 'object') return false;
    if (s.p && typeof s.p === 'object') {
      pfadState = {};
      for (k in s.p) { if (s.p.hasOwnProperty(k) && pfadGroups[k]) { pfadState[k] = s.p[k]; hadP = true; } }
    }
    if (s.k && typeof s.k === 'object') {
      fkeys.forEach(function (x, i) { at[x] = fields[i]; });
      for (k in s.k) { if (s.k.hasOwnProperty(k)) { if (at.hasOwnProperty(k) && fits(at[k], s.k[k])) put.push([at[k], s.k[k]]); else lost++; } }
    } else if (Array.isArray(s.v)) {
      list = allFields;
      s.v.forEach(function (p) { var f = p && allFields[p[0]]; if (f && fits(f, p[1])) put.push([f, p[1]]); else lost++; });
      if (s.n !== allFields.length) lost++;
    } else return false;
    restoreGap = lost > 0;
    if (!put.length && !hadP && filled(s)) return false;
    list.forEach(function (f) {
      if (f.tagName === 'SELECT') f.selectedIndex = 0;
      else if (f.type === 'checkbox' || f.type === 'radio') f.checked = false;
      else f.value = '';
    });
    put.forEach(function (p) {
      var f = p[0];
      if (f.tagName === 'SELECT') f.selectedIndex = p[1];
      else if (f.type === 'checkbox' || f.type === 'radio') f.checked = true;
      else f.value = p[1];
    });
    pruefStandSetzen(s.c);
    document.dispatchEvent(new CustomEvent('kern-wiederhergestellt'));   /* interaktive Aufgaben lesen ihren Stand aus ihren Feldern */
    return put.length > 0 || hadP;
  }
  function save() {
    if (!lms || !lms.connected) { saveOffline(); return; }
    if (frozen || hold || reviewMode) return;
    var s = snapshot(), old = lms.loadState(), info = $('#saveInfo');
    if (!filled(s) && filled(old)) return;
    var r = reportAll(false);
    if (!filled(s) && !submitted && old === null) { if (r) lms.flush(); return; }
    var ok = lms.saveState(s);
    if (!ok && r) lms.flush();
    if (saveFail) return;
    info.textContent = ok ? (gapMsg || bakMsg || 'Fortschritt gespeichert') : 'Achtung: Zu viele Zeichen zum Zwischenspeichern. Bitte als PDF sichern!';
    info.className = 'info' + (ok && !gapMsg ? '' : ' bad');
  }
  function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 800); }
  var saveFail = false, bakMsg = '';
  function saveStatus(ok, safe) {
    var info = $('#saveInfo'), al = $('#saveAlarm');
    if (ok) {
      if (!saveFail) return;
      saveFail = false; if (al) al.hidden = true;
      info.textContent = gapMsg || 'Fortschritt gespeichert'; info.className = 'info' + (gapMsg ? ' bad' : '');
      return;
    }
    saveFail = true;
    if (!al) {
      al = document.createElement('div'); al.id = 'saveAlarm'; al.setAttribute('role', 'alert');
      al.innerHTML = '<p></p><button type="button" class="btn">Als PDF speichern</button>';
      al.querySelector('button').addEventListener('click', function () { $('#pdfBtn').click(); });
      document.body.appendChild(al);
    }
    al.querySelector('p').innerHTML = '<b>Nicht gespeichert!</b> Die Verbindung zur Lernplattform ist unterbrochen (abgemeldet?). ' +
      (safe ? 'Deine Eingaben sind in diesem Browser gesichert: Lernpaket schließen, neu anmelden und auf diesem Rechner wieder öffnen.'
            : 'Speichere sofort als PDF und sag deiner Lehrkraft Bescheid.');
    al.hidden = false;
    info.textContent = 'Nicht gespeichert'; info.className = 'info bad';
  }

  showName();
  if (lms && lms.connected) {
    var ps = lms.loadState(), got = false;
    try { got = restore(ps); } catch (e) { /* ohne Wiederherstellung weiter */ }
    if (got && lms.fromBackup && lms.fromBackup()) bakMsg = 'Eingaben aus der Sicherung im Browser wiederhergestellt';
    if (got) $('#saveInfo').textContent = bakMsg || 'Fortschritt wiederhergestellt';
    hold = filled(ps) && !got;
    if (lms.loadNotes) { try { restoreNotes(lms.loadNotes()); } catch (e) { /* still */ } }
    try {
      if ((ps && ps.sub) || lms.isSubmitted()) { subDate = (ps && ps.sd) || ''; frozen = true; verteilen(gewichtungAus(ps && ps.w)); showSubmitted(); $('#saveInfo').textContent = ''; }
    } catch (e) { /* still */ }
    if (reviewMode) {
      gapMsg = 'Überprüfungsmodus der Lernplattform: Änderungen werden nicht mehr gespeichert.';
      $('#saveInfo').textContent = gapMsg; $('#saveInfo').className = 'info bad';
    } else if (filled(ps) && (hold || restoreGap)) {
      gapMsg = 'Gespeicherter Stand passt nicht ganz zu dieser Version – bitte Lehrkraft informieren.';
      $('#saveInfo').textContent = gapMsg; $('#saveInfo').className = 'info bad';
    }
    try { if (!hold && !reviewMode && reportAll(true)) lms.flush(); } catch (e) { /* still */ }
    lms.beforeFinish(function () { clearTimeout(saveTimer); clearTimeout(noteTimer); save(); if (submitted) saveNotesNow(); });
    if (lms.onSaveStatus) lms.onSaveStatus(saveStatus);
  } else if (scored) {
    try {
      var rawOff = sessionStorage.getItem(offKey), off = rawOff ? JSON.parse(rawOff) : null;
      if (off && typeof off === 'object') {
        restore(off.s); restoreNotes(off.n);
        if (off.s && off.s.sub) { subDate = off.s.sd || ''; frozen = true; verteilen(gewichtungAus(off.s.w)); showSubmitted(); }
      }
    } catch (e) { /* still */ }
    $('#saveInfo').textContent = 'Offline-Ansicht: Zum dauerhaften Sichern „Als PDF speichern“';
    window.addEventListener('beforeunload', function (e) {
      if ((!lms || !lms.connected) && offlineDirty) { e.preventDefault(); e.returnValue = ''; }
    });
  }
  function isNoteEvent(e) { return !!(e && e.target && e.target.classList && e.target.classList.contains('note-in')); }
  function release(e) { if (isNoteEvent(e)) return; hold = false; bakMsg = ''; if (!lms || !lms.connected) offlineDirty = true; }
  document.addEventListener('input', release);
  document.addEventListener('change', release);
  document.addEventListener('input', function (e) { if (!isNoteEvent(e)) update(); });
  document.addEventListener('change', function (e) { if (!isNoteEvent(e)) update(); });
  document.addEventListener('input', function (e) { if (!isNoteEvent(e)) saveSoon(); });
  document.addEventListener('change', function (e) { if (!isNoteEvent(e)) saveSoon(); });
  window.addEventListener('beforeprint', beforePrint);
  window.addEventListener('afterprint', endBlank);
  /* Als PDF speichern: A4-Vorschau ausgefüllt; ohne Klick einer Person (Notfall #saveAlarm, seite-pruefen.py) das Text-PDF (Sicherheitsnetz) */
  $('#pdfBtn').addEventListener('click', function (e) { if (e && e.isTrusted) a4Oeffnen('aus'); else makePdf(); });
  /* Leeres Arbeitsblatt: A4-Vorschau; ohne Klick einer Person (seite-pruefen.py) gleich druckfertig im selben Fenster */
  $('#blankBtn').addEventListener('click', function (e) { a4Oeffnen('leer'); if (!(e && e.isTrusted)) a4DruckBereit(); });
  if (LEERDRUCK_FUER_ALLE) $('#blankBtn').classList.remove('sol-only');   /* Knopf "Leeres Arbeitsblatt" auch für Lernende */
  if (/Zeichenschrift/.test(($('#zeichen-schriften') || {}).textContent || '')) setTimeout(ladeSchrift, 1500);
  if (scored && !submitted) $('#subBtn').hidden = false;
  update();
  save();
})();
  /* ---------- Lernschritte im Kern (bisher Allgemeinbildung.html): Schritt-Leiste und Ergebnis-Seite ----------
     Greift von selbst, sobald es main > section.step gibt (fehlt <nav id="stepnav">, wird sie nach dem Kopf angelegt).
     Eigene Hülle: hängt sich nur über Beobachter an die Seite (data-done, Klassen), wie bisher als eigenes Script. */
  (function () {
    'use strict';
    var $ = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
    function esc(s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
    var body = document.body, nav = $('#stepnav'), steps = $$('main > section.step'), cur = 0, links = [];
    var KEY = 'steps-cur|' + location.pathname + '|' + document.title;

    if (!steps.length) return;
    if (!nav) {   /* Seite ohne eigene Leiste: nach dem Kopf anlegen */
      nav = document.createElement('nav'); nav.id = 'stepnav'; nav.setAttribute('aria-label', 'Schritte');
      var hb0 = $('header.titleblock');
      if (hb0) hb0.insertAdjacentElement('afterend', nav); else document.body.insertBefore(nav, $('main'));
    }
    if (nav.querySelector('.pill')) return;   /* schon gebaut */

    /* ---------- Schritte: Leiste, Stunden-Label, Zurück/Weiter ---------- */
    function headOf(s) { return s.querySelector('h2, .h2'); }
    function titleOf(s) { var h = headOf(s); return s.getAttribute('data-title') || (h ? h.textContent.replace(/^\s*\d+\s*[·.:-]\s*/, '').trim() : ''); }
    steps.forEach(function (s, i) {
      var b = document.createElement('button'), t = titleOf(s), l = s.getAttribute('data-lesson') || '';
      b.type = 'button'; b.className = 'pill'; b.textContent = String(i + 1);
      b.title = t + (l ? ' · ' + l : ''); b.setAttribute('aria-label', 'Schritt ' + (i + 1) + (t ? ': ' + t : ''));
      b.addEventListener('click', function () { show(i); });
      nav.appendChild(b);
      if (l) { var d = document.createElement('div'), h = headOf(s); d.className = 'lesson'; d.textContent = l; s.insertBefore(d, h && h.parentNode === s ? h : s.firstChild); }
      var p = document.createElement('div'), bk = document.createElement('button'), nx = document.createElement('button');
      p.className = 'pager no-pdf';
      bk.type = 'button'; bk.className = 'btn alt'; bk.textContent = 'Zurück';
      nx.type = 'button'; nx.className = 'btn'; nx.textContent = 'Weiter';
      if (i === 0) bk.style.visibility = 'hidden';
      if (i === steps.length - 1) nx.style.visibility = 'hidden';
      bk.addEventListener('click', function () { show(i - 1); });
      nx.addEventListener('click', function () { show(i + 1); });
      p.appendChild(bk); p.appendChild(nx); s.appendChild(p);
    });
    var pills = $$('.pill', nav);
    /* Pfeiltasten in der Schritt-Leiste (links/rechts, Pos1/Ende): Fokus und Schritt wandern mit */
    nav.addEventListener('keydown', function (e) {
      var i = pills.indexOf(document.activeElement); if (i < 0 || e.altKey || e.ctrlKey || e.metaKey) return;
      var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? pills.length - 1 : null;
      if (j === null) return;
      e.preventDefault(); j = (j + pills.length) % pills.length; show(j); pills[j].focus();
    });
    function show(i, keepScroll) {
      if (i < 0 || i >= steps.length) return;
      cur = i;
      steps.forEach(function (s, k) { s.classList.toggle('on', k === i); });
      pills.forEach(function (p, k) { p.classList.toggle('on', k === i); if (k === i) p.setAttribute('aria-current', 'step'); else p.removeAttribute('aria-current'); p.tabIndex = k === i ? 0 : -1; });
      nav.scrollLeft = pills[i].offsetLeft - (nav.clientWidth - pills[i].offsetWidth) / 2;
      try { localStorage.setItem(KEY, String(i)); } catch (e) { /* ohne Speicher weiter */ }
      if (steps[i].classList.contains('result')) renderResult();
      try { window.dispatchEvent(new Event('resize')); } catch (e) { /* still */ }
      if (!keepScroll) {
        var hb = $('header.titleblock'), y = hb ? hb.getBoundingClientRect().bottom + window.pageYOffset : 0;
        if (window.pageYOffset > y) window.scrollTo(0, y);
      }
    }

    /* ---------- Fortschritt: Punkt an der Leiste, wenn alle Pflichtaufgaben eines Schritts bearbeitet sind ---------- */
    function isOptTask(t) { return !!(t.closest('.level.challenge') || t.getAttribute('data-lv') === 'challenge'); }
    function isActiveTask(t) { return !t.hasAttribute('data-pfad-aus') && (t.getAttribute('data-wertung') || '').toLowerCase() !== 'uebung'; }
    function stepDone(s) {
      var all = $$('.task[data-done]', s).filter(isActiveTask), req = all.filter(function (t) { return !isOptTask(t); }), list = req.length ? req : all;
      return list.length > 0 && list.every(function (t) { return t.getAttribute('data-done') === '1'; });
    }
    function renderResult() {
      var box = $('#stepResult'); if (!box) return;
      var showQ = body.classList.contains('submitted') || body.classList.contains('solOpen'), rows = '', n = 0, d = 0;
      links = [];
      steps.forEach(function (s, i) {
        $$('.task[data-done]', s).forEach(function (t) {
          if (!isActiveTask(t)) return;
          var ok = t.getAttribute('data-done') === '1', q = showQ ? (t.getAttribute('data-q') || '') : '', tt = ((t.querySelector('.tt') || {}).textContent || 'Aufgabe').trim();
          var pt = t.getAttribute(showQ ? 'data-ptsq' : 'data-pts') || '';
          n++; if (ok) d++; links.push([i, t]);
          rows += '<tr><td>' + (i + 1) + '</td><td><button type="button" class="linkbtn" data-k="' + (links.length - 1) + '">' + esc(tt) + '</button>' +
                  (isOptTask(t) ? ' <small>(Profiniveau, freiwillig)</small>' : '') +
                  '</td><td class="' + (ok ? 'st-ok' : 'st-open') + '">' + (ok ? 'bearbeitet' : 'offen') + (q ? '<br><small>' + esc(q) + '</small>' : '') + '</td><td>' + esc(pt) + '</td></tr>';
        });
      });
      var res = (($('#resultInfo') || {}).textContent || '').trim(), sub = $('#subBtn'), canSub = !!(sub && !sub.hidden);
      box.innerHTML = (n ? '<div class="bar" aria-hidden="true"><i style="width:' + Math.round(d / n * 100) + '%"></i></div><p><b>' + d + ' von ' + n + ' Aufgaben bearbeitet</b></p>' +
                           '<table><thead><tr><th>Schritt</th><th>Aufgabe</th><th>Stand</th><th>Punkte</th></tr></thead><tbody>' + rows + '</tbody></table>'
                         : '<p>Auf dieser Seite gibt es keine Aufgaben mit Eingabefeldern.</p>') +
                      (res ? '<p><b>' + esc(res) + '</b></p>' : '') +
                      '<div class="stepactions">' + (canSub ? '<button type="button" class="btn" data-act="sub">Abgeben</button>' : '') +
                      '<button type="button" class="btn' + (canSub ? ' alt' : '') + '" data-act="pdf">Als PDF speichern</button></div>';
    }
    var rbox = $('#stepResult');
    if (rbox) rbox.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var act = b.getAttribute('data-act'), k = b.getAttribute('data-k');
      if (act === 'sub') { $('#subBtn').click(); return; }
      if (act === 'pdf') { $('#pdfBtn').click(); return; }
      if (k === null || !links[+k]) return;
      var t = links[+k][1], f = t.querySelector('input:not([type=hidden]), textarea, select');
      show(links[+k][0]); t.scrollIntoView({ block: 'center' });
      if (f) { try { f.focus({ preventScroll: true }); } catch (x) { f.focus(); } }
    });
    var pend = 0;
    function refresh() { pend = 0; pills.forEach(function (p, k) { p.classList.toggle('done', stepDone(steps[k])); }); if (steps[cur].classList.contains('result')) renderResult(); }
    function soon() { if (!pend) pend = setTimeout(refresh, 60); }
    if (window.MutationObserver) {
      new MutationObserver(soon).observe($('main'), { subtree: true, attributes: true, attributeFilter: ['data-done', 'data-q', 'data-ptsq', 'data-pfad-aus'] });
      new MutationObserver(soon).observe(body, { attributes: true, attributeFilter: ['class'] });
    }

    window.addEventListener('beforeprint', function () {
      body.classList.add('printAll');
      if (!body.classList.contains('blankPrint')) $$('textarea').forEach(function (a) { a.style.height = 'auto'; a.style.height = a.scrollHeight + 'px'; });
      $$('main .task, main .card').forEach(function (t) { t.classList.toggle('keep', t.getBoundingClientRect().height <= 250); });
    });
    window.addEventListener('afterprint', function () { body.classList.remove('printAll'); });

    body.classList.add('stepsOn');
    var start = 0;
    try { start = parseInt(localStorage.getItem(KEY), 10) || 0; } catch (e) { /* ohne Speicher weiter */ }
    show(Math.min(Math.max(start, 0), steps.length - 1), true);
    refresh();
  })();
