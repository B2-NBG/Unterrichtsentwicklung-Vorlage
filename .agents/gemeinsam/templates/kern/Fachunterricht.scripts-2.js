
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
  function wertungOf(t) {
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
  var LW = { foundation: 40, core: 40, challenge: 20 }, lvCount = { foundation: 0, core: 0, challenge: 0 }, lvWeight = { foundation: 0, core: 0, challenge: 0 };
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
  (function () {
    var ls = [], lk, lp, sids = Object.keys(taskInfo);
    for (lk in LW) { if (lvCount[lk]) ls.push(lk); }
    lp = share(100, ls.map(function (l) { return LW[l]; }));
    ls.forEach(function (l, j) {
      var idx = sids.filter(function (id) { return taskInfo[id].level === l; }), p;
      p = share(lp[j], idx.map(function (id) { return taskInfo[id].weight; }));
      idx.forEach(function (id, n) { maxPSlot[id] = p[n]; });
    });
  })();
  if (lms) { try { lms.init(scored ? { levels: lvCount, tasks: taskInfo, quality: true, submit: true } : { scoring: false }); } catch (e) { /* ohne Lernplattform weiter */ } }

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
  function hits(v, ok, tol) {
    return String(ok).split('|').some(function (a) {
      if (/^[-+]?\d*[.,]?\d+$/.test(a.replace(/\s+/g, ''))) {
        var n = numOf(a), x = numOf(v);
        return !isNaN(x) && Math.abs(x - n) <= (tol ? Math.abs(numOf(tol)) : 1e-9 * Math.max(1, Math.abs(n)));
      }
      return key(a) !== '' && key(v) === key(a);
    });
  }
  function labelOf(f) { var l = f.closest('label'); return String(l ? l.textContent : f.value).replace(/\s+/g, ' ').trim(); }
  function scoreOf(f) {
    var w = (f.getAttribute('data-score') || '').trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    var m = String(f.value).match(new RegExp('(\\d+)\\s*von\\s*(\\d+)' + (w ? '\\s*' + w : ''), 'i'));
    return m && +m[2] > 0 ? Math.min(1, +m[1] / +m[2]) : null;
  }
  function grade(t) {
    var wt = wertungOf(t);
    if (wt === 'meinung' || wt === 'bearbeitet') return null;   /* volle Punkte fürs Bearbeiten, kein Richtig/Falsch */
    var ff = fieldsOf(t), items = [], seen = {}, box = { need: 0, right: 0, wrong: 0 };
    ff.forEach(function (f) {
      if (f.type === 'radio') {
        if (seen[f.name]) return; seen[f.name] = 1;
        var grp = ff.filter(function (g) { return g.type === 'radio' && g.name === f.name; });
        if (!grp.some(function (g) { return g.hasAttribute('data-ok'); })) return;
        items.push(grp.some(function (g) { return g.checked && g.hasAttribute('data-ok'); }) ? 1 : 0);
      } else if (f.type === 'checkbox') {
        if (f.hasAttribute('data-ok')) { box.need++; if (f.checked) box.right++; } else if (f.checked) box.wrong++;
      } else if (f.tagName === 'SELECT') {
        if (!f.querySelector('option[data-ok]')) return;
        var o = f.options[f.selectedIndex]; items.push(o && o.hasAttribute('data-ok') ? 1 : 0);
      } else if (f.tagName === 'TEXTAREA') {
        var keys = (f.getAttribute('data-keys') || '').split(';').filter(function (k) { return k.trim(); }), v = norm(f.value), n = 0;
        if (!keys.length) return;
        keys.forEach(function (k) { if (k.split('|').some(function (a) { return norm(a) && v.indexOf(norm(a)) > -1; })) n++; });
        items.push(n / keys.length);
      } else if (f.hasAttribute('data-score')) {
        var sc = scoreOf(f); items.push(sc === null ? 0 : sc);
      } else if (f.hasAttribute('data-ok')) {
        items.push(hits(f.value, f.getAttribute('data-ok'), f.getAttribute('data-tol')) ? 1 : 0);
      }
    });
    if (box.need) items.push(Math.max(0, (box.right - box.wrong) / box.need));
    return items.length ? items.reduce(function (a, b) { return a + b; }, 0) / items.length : null;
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
      else if (f.tagName === 'TEXTAREA') { if (f.getAttribute('data-keys')) out.push('Begriffe: ' + f.getAttribute('data-keys')); }
      else if (f.hasAttribute('data-score')) out.push('Ergebnis der interaktiven Aufgabe "x von y' + (f.getAttribute('data-score') ? ' ' + f.getAttribute('data-score') : '') + '" = Anteil');
      else if (f.hasAttribute('data-ok')) out.push(f.getAttribute('data-ok') + (f.getAttribute('data-tol') ? ' (±' + f.getAttribute('data-tol') + ')' : ''));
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
    $('#doneInfo').textContent = total ? done + ' von ' + total + ' Aufgaben bearbeitet' + (optional ? ' (Profiniveau freiwillig)' : '') : '';
    ampel();
    onAfterUpdate.forEach(function (fn) { try { fn(); } catch (e) { /* still */ } });
    if (!scored && lms && !completeSent) { completeSent = true; try { lms.complete(); } catch (e) { /* still */ } }
  }

  /* ---------- Prüfen- & Zurücksetzen-Knopf + Inline-Lösungen ---------- */
  function pruefAngaben(bereich) {
    var e = [], seenR = {};
    $$('select', bereich).forEach(function (s) {
      if (s.closest('details.sol, .sol-only, .sol-note, .print-alt, .feld-loes') || !s.querySelector('option[data-ok]')) return;
      e.push({ felder: [s], offen: function () { return !s.value; }, ok: function () { var o = s.options[s.selectedIndex]; return !!(o && o.hasAttribute('data-ok')); } });
    });
    $$('input[type=radio]', bereich).forEach(function (r) {
      if (r.closest('details.sol, .sol-only, .sol-note, .print-alt, .feld-loes') || !r.name || seenR[r.name]) return;
      seenR[r.name] = 1;
      var grp = $$('input[type=radio][name="' + r.name.replace(/"/g, '\\"') + '"]', bereich);
      if (!grp.some(function (x) { return x.hasAttribute('data-ok'); })) return;
      e.push({ felder: [grp[0].closest('label') || grp[0]], offen: function () { return !grp.some(function (x) { return x.checked; }); }, ok: function () { return grp.some(function (x) { return x.checked && x.hasAttribute('data-ok'); }); } });
    });
    var kreuze = $$('input[type=checkbox]', bereich).filter(function (c) { return !c.closest('details.sol, .sol-only, .sol-note, .print-alt, .feld-loes'); });
    if (kreuze.some(function (i) { return i.hasAttribute('data-ok'); })) {
      var rahmen = kreuze[0].closest('.cols2') || kreuze[0].closest('label') || kreuze[0];
      e.push({ felder: [rahmen], offen: function () { return !kreuze.some(function (i) { return i.checked; }); }, ok: function () { return kreuze.every(function (i) { return i.checked === i.hasAttribute('data-ok'); }); } });
    }
    $$('input[type=text][data-ok], input[type=number][data-ok]', bereich).forEach(function (inp) {
      if (inp.closest('details.sol, .sol-only, .sol-note, .print-alt, .feld-loes')) return;
      e.push({ felder: [inp], offen: function () { return !inp.value.trim(); }, ok: function () { return hits(inp.value, inp.getAttribute('data-ok'), inp.getAttribute('data-tol')); } });
    });
    return e;
  }
  function bauePruefKnopf(bereich, text, vor, hatFreitext) {
    var ein = pruefAngaben(bereich); if (!ein.length) return;
    var box = document.createElement('div'); box.className = 'pruef screen-only no-pdf';
    var b = document.createElement('button'); b.type = 'button'; b.className = 'btn-pruefen' + (text === 'Abschnitt prüfen' ? ' klein' : '');
    b.innerHTML = '<span class="ico" aria-hidden="true">&#10003;</span>' + esc(text);
    var aus = document.createElement('span'); aus.className = 'pruef-aus'; aus.setAttribute('aria-live', 'polite');
    box.appendChild(b); box.appendChild(aus);
    if (vor && vor.parentNode === bereich) bereich.insertBefore(box, vor); else bereich.appendChild(box);
    function weg() { aus.textContent = ''; aus.className = 'pruef-aus'; }
    function bereit() { var ja = !ein.some(function (u) { return u.offen(); }); b.classList.toggle('bereit', ja); b.title = ja ? 'Alles ausgefüllt: Jetzt kannst du prüfen.' : ''; }
    bereit();
    b.addEventListener('click', function () {
      $$('.pf-offen', bereich).forEach(function (x) { x.classList.remove('pf-offen'); });
      var offen = ein.filter(function (u) { return u.offen(); });
      if (offen.length) {
        offen.forEach(function (u) { u.felder.forEach(function (f) { if (f) f.classList.add('pf-offen'); }); });
        aus.textContent = 'Fülle zuerst alle Felder aus. Noch offen: ' + offen.length + '. Die leeren Felder sind gestrichelt umrandet.';
        aus.className = 'pruef-aus hinweis';
        return;
      }
      var r = ein.filter(function (u) { return u.ok(); }).length, f = ein.length - r;
      var txt = r + ' richtig, ' + f + ' falsch.';
      txt += f ? ' Überlege noch einmal und prüfe dann erneut.' : ' Alles richtig!';
      if (hatFreitext) txt += ' Den Freitext prüft der Knopf nicht.';
      aus.textContent = txt; aus.className = 'pruef-aus ' + (f ? 'nochnicht' : 'gut');
    });
    bereich.addEventListener('change', function (ev) {
      weg(); bereit(); var f = ev.target && (ev.target.closest('.pf-offen') || (ev.target.classList && ev.target.classList.contains('pf-offen') ? ev.target : null));
      if (f) f.classList.remove('pf-offen');
    });
    bereich.addEventListener('input', function (ev) { bereit(); if (ev.target && ev.target.matches && ev.target.matches('input[type=text], input[type=number]')) { weg(); ev.target.classList.remove('pf-offen'); } });
  }
  tasks.forEach(function (t) {
    if (t.querySelector(':scope > .pruef') || t.hasAttribute('data-no-pruef')) return;
    var teile = $$('.teilab', t);
    teile.forEach(function (a) { bauePruefKnopf(a, 'Abschnitt prüfen', null, false); });
    var vorEl = t.querySelector(':scope > .lk-meta') || t.querySelector(':scope > details.sol');
    if (wertungOf(t) !== 'meinung' && wertungOf(t) !== 'bearbeitet') {
      bauePruefKnopf(t, teile.length ? 'Ganze Aufgabe prüfen' : 'Prüfen', vorEl, !!t.querySelector('textarea[data-keys]'));
    }
    var felder = fieldsOf(t).filter(function (f) { return !f.readOnly; });
    if (!felder.length) return;
    var box = t.querySelector(':scope > .pruef');
    if (!box) {
      box = document.createElement('div'); box.className = 'pruef screen-only no-pdf';
      if (vorEl && vorEl.parentNode === t) t.insertBefore(box, vorEl); else t.appendChild(box);
    }
    var z = document.createElement('button'); z.type = 'button'; z.className = 'btn-zurueck zuruecksetzen';
    z.innerHTML = '<span class="ico" aria-hidden="true">&#8634;</span>Aufgabe zurücksetzen';
    z.addEventListener('click', function (ev) {
      if (ev && ev.isTrusted && !window.confirm('Alle Eingaben in dieser Aufgabe löschen?')) return;
      felder.forEach(function (f) {
        var leer = (f.type === 'checkbox' || f.type === 'radio') ? !f.checked : (f.tagName === 'SELECT' ? !f.value : !f.value);
        if (leer) return;
        if (f.type === 'checkbox' || f.type === 'radio') f.checked = false;
        else if (f.tagName === 'SELECT') f.selectedIndex = 0;
        else f.value = '';
        f.dispatchEvent(new Event('input', { bubbles: true })); f.dispatchEvent(new Event('change', { bubbles: true }));
      });
      $$('.pf-offen', t).forEach(function (x) { x.classList.remove('pf-offen'); });
      $$('.pruef-aus', t).forEach(function (a) { a.textContent = ''; a.className = 'pruef-aus'; });
    });
    var aus = box.querySelector('.pruef-aus');
    if (aus) box.insertBefore(z, aus); else box.appendChild(z);
  });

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
        i.insertAdjacentElement('afterend', badge(i.getAttribute('data-ok').split('|')[0], false));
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
  function openSub() {
    var req = [], opt = 0, unchecked = [];
    tasks.forEach(function (t, i) {
      if (wertungOf(t) === 'uebung' || !isTaskActiveInPfad(t, i)) return;
      var tt = ((t.querySelector('.tt') || {}).textContent || 'Aufgabe').trim();
      if (fieldsOf(t).some(function (f) { return f.hasAttribute('data-score') && f.value.trim() && scoreOf(f) === null; })) unchecked.push(tt);
      if (isDone(t) !== false) return;
      if (levelOf(t) === 'challenge') opt++; else req.push(tt);
    });
    $('#subOpen').textContent = (req.length ? 'Noch nicht bearbeitet (zählt 0 Punkte): ' + req.join(', ') + '. ' : '') +
                                (unchecked.length ? 'Noch nicht auf "Prüfen" geklickt (zählt 0 Punkte): ' + unchecked.join(', ') : '');
    $('#subOpt').textContent = opt ? 'Profiniveau noch offen (freiwillig): ' + opt + (opt === 1 ? ' Aufgabe' : ' Aufgaben') : '';
    $('#subModal').hidden = false; document.body.classList.add('modalOpen');
    setTimeout(function () { $('#subCancel').focus(); }, 30);
  }
  function closeSub() { $('#subModal').hidden = true; document.body.classList.remove('modalOpen'); }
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

  /* ---------- Kapitel-Reiter in Fachunterricht.html (ab 2 Kapiteln) ---------- */
  var chPanes = [], chTabs = [], chCur = 0, chLinks = [];
  function showCh(i, keepScroll) {
    if (!chPanes.length || i < 0 || i >= chPanes.length) return;
    chCur = i;
    chPanes.forEach(function (p, k) { p.classList.toggle('on', k === i); });
    chTabs.forEach(function (b, k) { b.classList.toggle('on', k === i); if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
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
    nav.id = 'chnav'; nav.className = 'no-pdf'; nav.setAttribute('aria-label', 'Kapitel');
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
      b.type = 'button'; b.className = 'ch-tab';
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
    resPane.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var act = b.getAttribute('data-act'), ck = b.getAttribute('data-ck');
      if (act === 'sub') { $('#subBtn').click(); return; }
      if (act === 'pdf') { $('#pdfBtn').click(); return; }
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

  /* ---------- Drucken & Leeres Arbeitsblatt (mit Modul-Filterdialog) ---------- */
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
    var nils = /Zeichenschrift/.test(($('#zeichen-schriften') || {}).textContent || ''), pf = '; font:9pt ' + (nils ? '"Zeichenschrift", ' : '') + 'Arial, sans-serif; color:#555; }';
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
  function printBlank() {
    if (blankKeep) return;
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
    ['Name:', 'Klasse:', 'Datum:'].forEach(function (l) { var sp = document.createElement('span'); sp.textContent = l; sp.appendChild(document.createElement('i')); pm.appendChild(sp); });
    if (tb) tb.insertAdjacentElement('afterend', pm);
    $('#nameOut').textContent = '';
    document.body.classList.add('blankPrint');
    try { window.print(); } finally { endBlank(); }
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

  /* Filter- & Vorschaudialog für das leere Arbeitsblatt */
  function blankSections() {
    var steps = $$('main > section.step:not(.result)');
    if (steps.length) return steps.map(function (s, i) { var h = s.querySelector('h2, .h2'); return { el: s, label: h ? h.textContent.trim() : ('Schritt ' + (i + 1)) }; });
    if (chPanes.length) return chPanes.filter(function (p) { return !p.classList.contains('ch-result'); }).map(function (p, i) { return { el: p, label: (i + 1) + ' · ' + (p.getAttribute('data-ch-title') || '') }; });
    var chs = $$('main > section.ch');
    return chs.length > 1 ? chs.map(function (c, i) { var h = c.querySelector('h2'); return { el: c, label: (i + 1) + ' · ' + (h ? h.textContent.trim() : '') }; }) : [];
  }
  function openBlankModal() {
    var wrap = $('#blankFilter'), modal = $('#blankModal'); if (!wrap || !modal) { printBlank(); return; }
    var secs = blankSections(), pfade = [], hasHa = !!$('main [data-ort="hausaufgabe"]');
    Object.keys(pfadGroups).forEach(function (g) { pfadGroups[g].order.forEach(function (z) { pfade.push({ val: g + ':' + z, label: pfadGroups[g].titles[z] || (g + ':' + z) }); }); });
    var html = '';
    if (secs.length > 1) {
      html += '<fieldset class="blank-fs"><legend>Kapitel / Schritte</legend><div class="blank-list">' +
        secs.map(function (s, i) { return '<label><input type="checkbox" data-bf="sec" value="' + i + '" checked> ' + esc(s.label) + '</label>'; }).join('') + '</div></fieldset>';
    }
    html += '<fieldset class="blank-fs"><legend>Niveaus</legend><div class="blank-list">' +
      '<label><input type="checkbox" data-bf="lv" value="foundation" checked> Einsteigerniveau</label>' +
      '<label><input type="checkbox" data-bf="lv" value="core" checked> Prüfungsniveau</label>' +
      '<label><input type="checkbox" data-bf="lv" value="challenge" checked> Profiniveau</label></div></fieldset>';
    if (pfade.length) {
      html += '<fieldset class="blank-fs"><legend>Lernpfade</legend><div class="blank-list">' +
        pfade.map(function (p) { return '<label><input type="checkbox" data-bf="pfad" value="' + esc(p.val) + '" checked> ' + esc(p.label) + '</label>'; }).join('') + '</div></fieldset>';
    }
    html += '<fieldset class="blank-fs"><legend>Inhalte</legend><div class="blank-list">' +
      '<label><input type="checkbox" id="bfInfo" checked> Infokarten, Merksätze &amp; Material mitdrucken</label>' +
      (hasHa ? '<label><input type="checkbox" id="bfOnlyHa"> Nur Hausaufgaben (data-ort="hausaufgabe")</label>' : '') + '</div></fieldset>';
    wrap.innerHTML = html;
    function calcBlank(apply) {
      $$('.blank-skip').forEach(function (n) { n.classList.remove('blank-skip'); });
      var onSec = secs.length > 1 ? $$('input[data-bf="sec"]:checked', wrap).map(function (c) { return +c.value; }) : null;
      var onLv = $$('input[data-bf="lv"]:checked', wrap).map(function (c) { return c.value; });
      var onPf = pfade.length ? $$('input[data-bf="pfad"]:checked', wrap).map(function (c) { return c.value; }) : null;
      var withInfo = !$('#bfInfo') || $('#bfInfo').checked, onlyHa = !!(hasHa && $('#bfOnlyHa') && $('#bfOnlyHa').checked);
      if (apply && onSec) secs.forEach(function (s, i) { if (onSec.indexOf(i) < 0) s.el.classList.add('blank-skip'); });
      if (apply && !withInfo) {
        $$('main .card, main .merke, main .warn, main .box, main .phasebar, main section.phase').forEach(function (el) {
          if (!el.querySelector('.task') && !el.classList.contains('task')) el.classList.add('blank-skip');
        });
      }
      var tCnt = 0, mSum = 0, pSum = 0;
      tasks.forEach(function (t, i) {
        var inSec = !onSec || secs.some(function (s, idx) { return onSec.indexOf(idx) >= 0 && s.el.contains(t); });
        var inLv = onLv.indexOf(levelOf(t)) >= 0;
        var pf = pfadOf(t), inPf = !pf || !onPf || onPf.indexOf(pf.g + ':' + pf.z) >= 0;
        var ort = (t.getAttribute('data-ort') || phaseFor(t).ort || '').toLowerCase(), inHa = !onlyHa || ort === 'hausaufgabe';
        var keep = inSec && inLv && inPf && inHa;
        if (!keep) { if (apply) t.classList.add('blank-skip'); return; }
        tCnt++;
        mSum += parseMin(t.getAttribute('data-min'));
        if (slotOfTask[i] && isTaskActiveInPfad(t, i)) pSum += (maxPSlot[slotOfTask[i]] || 0);
      });
      if (apply) {
        $$('main .level').forEach(function (lv) { if (!$$('.task:not(.blank-skip)', lv).length) lv.classList.add('blank-skip'); });
      }
      if (!mSum) {
        $$('main .phasebar').forEach(function (p) {
          if (!onSec || secs.some(function (s, idx) { return onSec.indexOf(idx) >= 0 && s.el.contains(p); })) mSum += parseMin(p.getAttribute('data-min') || p.getAttribute('data-min-auto'));
        });
      }
      $('#blankSum').textContent = 'Auswahl: ' + tCnt + (tCnt === 1 ? ' Aufgabe' : ' Aufgaben') + (mSum ? ' · Richtzeit ca. ' + mSum + ' Min' : '') + (pSum ? ' · ' + pSum + ' P.' : '');
    }
    wrap.onchange = function () { calcBlank(false); };
    calcBlank(false);
    modal.hidden = false; document.body.classList.add('modalOpen');
    $('#blankAll').onclick = function () {
      $$('input[type=checkbox]', wrap).forEach(function (c) { c.checked = c.id !== 'bfOnlyHa'; });
      calcBlank(false);
    };
    $('#blankCancel').onclick = function () { modal.hidden = true; document.body.classList.remove('modalOpen'); };
    $('#blankGo').onclick = function () {
      modal.hidden = true; document.body.classList.remove('modalOpen');
      calcBlank(true);
      printBlank();
    };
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
  function openModal() { $('#pwModal').hidden = false; body.classList.add('modalOpen'); }
  function closeModal() { $('#pwModal').hidden = true; body.classList.remove('modalOpen'); }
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
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!$('#pwModal').hidden) { pend = null; closeModal(); }
    if (!$('#subModal').hidden) closeSub();
    if ($('#blankModal') && !$('#blankModal').hidden) { $('#blankModal').hidden = true; body.classList.remove('modalOpen'); }
  });
  $('#subBtn').addEventListener('click', openSub);
  $('#subOk').addEventListener('click', doSubmit);
  $('#subCancel').addEventListener('click', closeSub);
  $('#unsubBtn').addEventListener('click', function () {
    askPw(undoSubmit, ['Abgabe zurücknehmen – nur für Lehrkräfte', 'Mit dem Lehrkraft-Passwort wird die Abgabe zurückgenommen. Danach kann weitergearbeitet und neu abgegeben werden.', 'Abgabe zurücknehmen']);
  });
  $$('details.sol > summary').forEach(function (s) {
    s.addEventListener('click', function (e) {
      if (body.classList.contains('solOpen') || body.classList.contains('submitted')) return;
      e.preventDefault(); askPw(function () { setSol(true); s.parentNode.open = true; });
    });
  });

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
    if (submitted) { o.sub = 1; o.sd = subDate; }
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
      if ((ps && ps.sub) || lms.isSubmitted()) { subDate = (ps && ps.sd) || ''; frozen = true; showSubmitted(); $('#saveInfo').textContent = ''; }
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
        if (off.s && off.s.sub) { subDate = off.s.sd || ''; frozen = true; showSubmitted(); }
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
  $('#pdfBtn').addEventListener('click', makePdf);
  $('#blankBtn').addEventListener('click', function (e) { if (e && e.isTrusted) openBlankModal(); else printBlank(); });
  if (/Zeichenschrift/.test(($('#zeichen-schriften') || {}).textContent || '')) setTimeout(ladeSchrift, 1500);
  if (scored && !submitted) $('#subBtn').hidden = false;
  update();
  save();
})();
