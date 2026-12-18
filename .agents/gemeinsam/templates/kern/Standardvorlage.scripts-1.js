/* SHA-256 für das Lehrkraft-Passwort (Lösungssperre, Abgabe zurücknehmen); global, ohne externe Bibliothek */
function sha256(ascii){function rr(v,a){return(v>>>a)|(v<<(32-a))}var mw=Math.pow(2,32),res='',w=[],bl=ascii.length*8,i,j,H=[],K=[],pc=0,comp={};
  for(var c=2;pc<64;c++){if(!comp[c]){for(i=0;i<313;i+=c)comp[i]=c;H[pc]=(Math.pow(c,.5)*mw)|0;K[pc++]=(Math.pow(c,1/3)*mw)|0}}
  ascii+='\x80';while(ascii.length%64-56)ascii+='\x00';
  for(i=0;i<ascii.length;i++){j=ascii.charCodeAt(i);if(j>>8)return '';w[i>>2]|=j<<((3-i)%4)*8}
  w[w.length]=((bl/mw)|0);w[w.length]=bl;
  for(j=0;j<w.length;){var ww=w.slice(j,j+=16),old=H;H=H.slice(0,8);
    for(i=0;i<64;i++){var w15=ww[i-15],w2=ww[i-2],a=H[0],e=H[4];
      var t1=H[7]+(rr(e,6)^rr(e,11)^rr(e,25))+((e&H[5])^((~e)&H[6]))+K[i]+(ww[i]=(i<16)?ww[i]:(ww[i-16]+(rr(w15,7)^rr(w15,18)^(w15>>>3))+ww[i-7]+(rr(w2,17)^rr(w2,19)^(w2>>>10)))|0);
      var t2=(rr(a,2)^rr(a,13)^rr(a,22))+((a&H[1])^(a&H[2])^(H[1]&H[2]));
      H=[(t1+t2)|0].concat(H);H[4]=(H[4]+t1)|0}
    for(i=0;i<8;i++)H[i]=(H[i]+old[i])|0}
  for(i=0;i<8;i++)for(j=3;j+1;j--){var b=(H[i]>>(j*8))&255;res+=((b<16)?0:'')+b.toString(16)}return res}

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

  /* ---------- Zeichenfeld (Rechenblatt mit Stift): Datenfelder vor Bewertung und Speichern anlegen ---------- */
  /* Rechenaufgaben: Ergebnis per Tastatur in ein prüfbares Feld (data-ok), den Rechenweg mit Stift auf das Rechenblatt
     <textarea class="rechenweg" data-k="…" [data-karo="10"]> (unbewertet). Handskizzen: <textarea class="stiftfeld">.
     <meta name="zeichenfeld" content="rechenaufgaben|alle|aus">: Standard rechenaufgaben (nur diese beiden Klassen), alle
     (auch jede andere Schreibaufgabe, startet mit Tastatur), aus (nie ein Zeichenfeld). Jedes Feld bekommt hier, vor Bewertung,
     Zurücksetzen und Speichern, ein verstecktes Textfeld input.zf-data (Schlüssel <data-k>-z) für die Striche (Format Z4);
     vorhandene statische Felder werden genutzt. Die Module 57a bis 58e bauen daraus die Zeichenfelder (Objekt ZF). */
  var ZF = { modus: metaWert('zeichenfeld', 'rechenaufgaben'), felder: [], svg: null, flush: function () {}, a4: function () {} };
  function istZfDaten(f) { return !!(f && f.classList && f.classList.contains('zf-data')); }
  /* Rechenblatt oder Datenfeld: zählt nicht als "bearbeitet", wenn die Aufgabe eigene Eingabefelder hat (40-bewertung.js) */
  function istRechenblatt(f) {
    return istZfDaten(f) || (f.tagName === 'TEXTAREA' && f.classList.contains('rechenweg') && !f.hasAttribute('data-ok') && !f.hasAttribute('data-keys'));
  }
  (function () {
    if (ZF.modus === 'aus') return;
    var sel = 'main textarea.rechenweg, main textarea.stiftfeld' + (ZF.modus === 'alle' ? ', main .task textarea:not(.note-in)' : '');
    var tno = {}, n = 0, nr = {};
    tasks.forEach(function (t, i) { if (!t.id) tno[i] = 'a' + (++n); });
    $$(sel).forEach(function (ta) {
      if (ta.closest('details.sol, .sol-only, .sol-note, .feld-loes, .print-alt, .answers')) return;
      var k = ta.getAttribute('data-k'), inp = ta.nextElementSibling;
      if (!k) {   /* ohne eigenen Schlüssel: je Aufgabe zählen (eigenes Muster, kollidiert nie mit den Schlüsseln aus 95-speichern.js) */
        var t = ta.closest('.task'), tid = t ? (t.id || tno[tasks.indexOf(t)] || 'x') : 'x';
        nr[tid] = (nr[tid] || 0) + 1; k = tid + '-zf' + nr[tid];
      }
      if (!istZfDaten(inp)) inp = $('main input.zf-data[data-k="' + k + '-z"]');
      if (!inp) {
        inp = document.createElement('input');
        inp.type = 'text'; inp.className = 'zf-data screen-only no-pdf'; inp.setAttribute('data-k', k + '-z');
        inp.setAttribute('aria-hidden', 'true'); inp.tabIndex = -1; inp.autocomplete = 'off';
      }
      if (ta.nextElementSibling !== inp) ta.insertAdjacentElement('afterend', inp);
      ZF.felder.push({ ta: ta, inp: inp });
    });
  })();
  /* Maßhaltiges 5-mm-Karopapier als Inline-SVG (druckt ohne "Hintergrundgrafiken"): Leerdruck der Rechenblätter und
     Baustein <div class="karo" [data-karo="Kästchenreihen"] [data-zeilen="n" = 2n Reihen]> (Standard 10 Reihen = 5 cm).
     Rechenblatt (textarea.rechenweg) ohne data-karo: so hoch wie der Lösungsweg der Aufgabe (details.sol), je Zeile der
     Lösung (mindestens eine je Ergebnisfeld) 2 Reihen plus 4 für Gegeben/Gesucht, 6 bis 16 Reihen (3 bis 8 cm); ohne Lösung wie bisher. */
  var zfKaroNr = 0;
  function zfLoesZeilen(el) {
    var t = el.closest && el.closest('.task'), s = t && t.querySelector('details.sol');
    if (!s) return 0;
    var zeilen = $$('br, p, li, tr', s).filter(function (x) { return !x.closest('summary'); }).length;
    var felder = $$('input[data-ok]', t).filter(function (x) { return !x.closest('details.sol, .print-alt'); }).length;   /* je gesuchte Größe mindestens eine Zeile */
    return Math.max(1, zeilen, felder);
  }
  function zfKaroReihen(el) {
    var karo = +el.getAttribute('data-karo'), z = !karo && el.classList && el.classList.contains('rechenweg') ? zfLoesZeilen(el) : 0;
    if (z) return Math.max(6, Math.min(16, 2 * z + 4));
    return Math.max(2, Math.min(60, karo || 2 * (+el.getAttribute('data-zeilen') || 0) || 10));
  }
  function zfKaroSvg(reihen) {
    var id = 'zf-karo-' + (++zfKaroNr), k = 18.8976;   /* 5 mm in CSS-Pixeln (1 px = 1/96 Zoll) */
    return '<svg class="zf-karo"width="100%" height="' + (reihen * 5) + 'mm" aria-hidden="true" ' +
      'style="display:block;width:100%;max-width:100%;box-sizing:border-box"><defs><pattern id="' + id + '" width="' + k + '" height="' + k +
      '" patternUnits="userSpaceOnUse"><path d="M' + k + ' 0H0V' + k + '" fill="none" stroke="#8a94a6" stroke-width="0.83"/></pattern></defs>' +
      '<rect width="100%" height="100%" fill="url(#' + id + ')"/><rect x="0.5" y="0.5" width="99.8%" height="99.6%" fill="none" stroke="#64748b" stroke-width="1"/></svg>';
  }
  $$('main div.karo').forEach(function (d) { if (!d.querySelector('svg')) d.innerHTML = zfKaroSvg(zfKaroReihen(d)); });
  /* A4-Druckvorschau (a4Kopie, nach dem Entfernen der ids): Karopapier mit eigenen ids neu, Zeichenfelder als Vektorgrafik */
  function zfA4(c) {
    if (!c.querySelectorAll) return;
    $$('div.karo', c).forEach(function (d) { d.innerHTML = zfKaroSvg(zfKaroReihen(d)); });
    ZF.a4(c);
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
      else if (istZfDaten(f)) { if (f.value && out.indexOf('[Rechenblatt genutzt]') < 0) out.push('[Rechenblatt genutzt]'); }   /* nie die Striche (Z4) melden */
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
  function showName() { var n = lmsName(); $('#nameOut').textContent = n || '–'; kopfName(); }

  /* ---------- Aufgaben: bearbeitet / offen ---------- */
  function isDone(t) {
    var f = fieldsOf(t), i, e, eigen = f.filter(function (x) { return !istRechenblatt(x); });
    if (!f.length) return null;
    if (eigen.length) f = eigen;   /* Rechenblatt allein macht eine Rechenaufgabe nicht fertig: das Ergebnis fehlt */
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
    var di = $('#doneInfo'); di.textContent = total ? done + ' von ' + total + ' Aufgaben bearbeitet' : '';
    if (total && optional && lvCount.foundation && lvCount.core) { var lp = document.createElement('span'); lp.className = 'lp'; lp.textContent = ' (Lernpfad: Prüfungsniveau plus Einsteiger- oder Profiniveau)'; di.appendChild(lp); }   /* .lp: am Handy ausgeblendet */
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
     (section.ch, bei Lernschritten section.step, mit weniger als 2 davon die ganze Seite): "Schritt zurücksetzen" leert alle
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
    var b = document.createElement('button'); b.type = 'button'; b.className = 'btn-pruefen' + (text === 'Teil prüfen' ? ' klein' : '');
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
    teile.forEach(function (a, j) { knoepfe.push(bauePruefKnopf(a, 'Teil prüfen', null, t, tk + '.' + (j + 1))); });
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
    var wort = u.art === 'ch' || u.art === 'step' ? 'Schritt' : 'Alles', wo = u.art === 'ch' || u.art === 'step' ? 'in diesem Schritt' : 'auf dieser Seite';   /* Reiter und Lernschritte heißen beide Schritt */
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
    var sc = pageScore(), pm = passMark(), k = (sc > AMPEL_STERN && sc >= pm) ? 'stern' : sc >= pm ? 'gruen' : sc >= AMPEL_GELB ? 'gelb' : 'rot', vorher = a.className;
    if (a.className !== k) { a.className = k; a.textContent = AMPEL_TEXT[k]; }
    a.hidden = false;
    abgabeSperre(sc >= pm, sc, pm);   /* 60-abgabe.js */
    if (vorher && vorher !== k) feierBeiWechsel(vorher, k);   /* 51-feier.js */
  }

  /* ---------- Feier: Konfetti bei der Bestehensgrenze, Feuerwerk beim Profilevel ---------- */
  /* Springt die Ampel durch eine Eingabe der Lernenden auf grün oder auf den Stern, gibt es eine kurze Feier über die ganze
     Seite: grün Konfetti aus der Ampel; Stern ein Feuerwerk (Druckwelle und Sterne aus der Ampel, Raketen mit sternförmigen
     Explosionen, ein großer Stern fliegt aus der Ampel in die Mitte und landet wieder in der Ampel). Je Seite und Gerät nur beim
     ersten Mal (localStorage), nie beim Öffnen mit gespeicherten Antworten, nach der Abgabe, im Lehrkraft-Modus, im Druck oder
     in automatischen Prüfungen. Fängt keine Klicks ab; Klick oder Esc beendet sie. "Bewegung reduzieren": nur ein ruhiger Stern. */
  var feierEingabe = 0, feierAktiv = null, feierGesehen = {}, FEIER_RANG = { rot: 0, gelb: 1, gruen: 2, stern: 3 };
  var FEIER_FARBEN = ['#FFD54A', '#FFE98A', '#7FB2E5', '#EF6B66', '#E9E6DD', '#5CC98F'];   /* Gold und Niveaufarben (Blau, Rot, Silber) */
  ['input', 'change', 'click', 'pointerup', 'keyup'].forEach(function (ev) {
    document.addEventListener(ev, function (e) { if (e.isTrusted) feierEingabe = Date.now(); }, true);
  });
  function feierKey(k) { return 'feier-' + k + '|' + location.pathname + '|' + document.title; }
  function feierSchon(k) { if (feierGesehen[k]) return true; try { return !!localStorage.getItem(feierKey(k)); } catch (e) { return false; } }
  function feierMerk(k) { feierGesehen[k] = true; try { localStorage.setItem(feierKey(k), '1'); } catch (e) { /* ohne Speicher: nur in dieser Sitzung */ } }
  function feierBeiWechsel(vorher, k) {
    if (!(FEIER_RANG[k] >= 2 && FEIER_RANG[k] > FEIER_RANG[vorher])) return;
    if (Date.now() - feierEingabe > 2000 || submitted || navigator.webdriver || document.body.classList.contains('solOpen')) return;
    try {
      if (k === 'stern') { if (feierSchon('stern')) return; feierMerk('stern'); feierMerk('gruen'); feierStern(); }
      else if (!feierSchon('gruen')) { feierMerk('gruen'); feierKonfetti(); }
    } catch (e) { /* Feier ist Zugabe: nie die Seite stören */ }
  }
  function feierRuhig() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function feierAmpelPunkt() {
    var a = $('#ampel'), r = a && !a.hidden ? a.getBoundingClientRect() : null;
    return r && r.width ? { x: r.left + 24, y: r.top + r.height / 2 } : { x: innerWidth - 40, y: innerHeight - 30 };
  }
  function feierAmpelPuls() {
    var a = $('#ampel'); if (!a) return;
    a.removeAttribute('data-feier'); void a.offsetWidth; a.setAttribute('data-feier', 'puls');
    setTimeout(function () { a.removeAttribute('data-feier'); }, 1100);
  }
  function feierFarbe() { return FEIER_FARBEN[Math.floor(Math.random() * FEIER_FARBEN.length)]; }
  function feierSternPfad(ctx, x, y, r, w) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) { var rr = i % 2 ? r * 0.45 : r, a = w - Math.PI / 2 + i * Math.PI / 5; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill();
  }
  function feierSternUmriss(n) {   /* n Punkte gleichmäßig auf dem Umriss eines fünfzackigen Sterns (Außenradius 1) */
    var ecken = [], out = [], i;
    for (i = 0; i < 10; i++) { var r = i % 2 ? 0.45 : 1, w = -Math.PI / 2 + i * Math.PI / 5; ecken.push([Math.cos(w) * r, Math.sin(w) * r]); }
    for (i = 0; i < n; i++) { var p = i / n * 10, j = Math.floor(p), f = p - j, a = ecken[j], b = ecken[(j + 1) % 10]; out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
    return out;
  }
  function feierFunke(x, y, vx, vy, farbe, leben, zaeh, gr, g) {
    return { art: 'funke', x: x, y: y, vx: vx, vy: vy, farbe: farbe, leben: leben, zaeh: zaeh, gr: gr, g: g, alter: 0, ph: Math.random() * 6.28, dreh: Math.random() * 6.28 };
  }
  /* Bühne: Canvas über der ganzen Seite (optional abgedunkelt), Zeitplan b.bei(sekunden, fn), Teilchen b.add(p), b.jeBild(fn(t))
     für Elemente, die jedes Bild neu gesetzt werden. Alles läuft in einem Bildtakt (requestAnimationFrame), ohne CSS-Animation. */
  function feierWeich(x) { x = Math.max(0, Math.min(1, x)); return 1 - Math.pow(1 - x, 3); }
  function feierZiel(x) { x = Math.max(0, Math.min(1, x)); return x * x * x; }
  function feierBuehne(dauer, dunkel) {
    if (feierAktiv) feierAktiv.ende(true);
    var W = innerWidth, H = innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    var wrap = document.createElement('div'), cv = document.createElement('canvas'), ctx = cv.getContext('2d');
    wrap.id = 'feier'; wrap.setAttribute('aria-hidden', 'true');
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.scale(dpr, dpr);
    wrap.appendChild(cv); document.body.appendChild(wrap);
    var b = { W: W, H: H, ctx: ctx, wrap: wrap, teile: [], neu: [], plan: [], bilder: [], t: 0, raf: 0, zu: false }, letzt = performance.now();
    function abbruch() { b.ende(); }
    function taste(e) { if (e.key === 'Escape') b.ende(); }
    function bild(jetzt) {
      var dt = Math.min(0.05, Math.max(0, (jetzt - letzt) / 1000)); letzt = jetzt; b.t += dt;
      while (b.plan.length && b.plan[0].t <= b.t) b.plan.shift().f();
      b.bilder.forEach(function (f) { f(b.t); });
      ctx.clearRect(0, 0, W, H);
      b.teile = b.teile.filter(function (p) { return feierTeil(b, p, dt); }).concat(b.neu); b.neu = [];
      if (b.t * 1000 >= dauer) { b.ende(); return; }
      b.raf = requestAnimationFrame(bild);
    }
    b.add = function (p) { b.neu.push(p); };
    b.jeBild = function (f) { b.bilder.push(f); f(0); };
    if (dunkel) b.jeBild(function (t) {   /* abdunkeln: schnell rein, am Ende langsam raus */
      var q = t * 1000 / dauer, a = q < 0.08 ? q / 0.08 : q < 0.8 ? 1 : Math.max(0, (1 - q) / 0.2);
      wrap.style.backgroundColor = 'rgba(8,12,30,' + (0.6 * a).toFixed(3) + ')';
    });
    b.bei = function (s, f) { b.plan.push({ t: s, f: f }); b.plan.sort(function (x, y) { return x.t - y.t; }); };
    b.ende = function (sofort) {
      if (b.zu) return; b.zu = true; cancelAnimationFrame(b.raf);
      document.removeEventListener('pointerdown', abbruch, true); document.removeEventListener('keydown', taste, true);
      if (feierAktiv === b) feierAktiv = null;
      if (sofort) { wrap.remove(); return; }
      wrap.classList.add('aus'); setTimeout(function () { wrap.remove(); }, 400);
    };
    document.addEventListener('pointerdown', abbruch, true); document.addEventListener('keydown', taste, true);
    b.raf = requestAnimationFrame(bild);
    feierAktiv = b;
    return b;
  }
  function feierTeil(b, p, dt) {   /* bewegt und zeichnet ein Teilchen; false = verschwunden */
    var ctx = b.ctx, q, a;
    p.alter += dt;
    if (p.alter < 0) return true;   /* noch nicht gestartet */
    if (p.art === 'rakete') {
      q = Math.min(1, p.alter / p.dauer); var e = 1 - Math.pow(1 - q, 2.2), px = p.x, py = p.y;
      p.x = p.x0 + (p.zx - p.x0) * e; p.y = p.y0 + (p.zy - p.y0) * e;
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1;
      ctx.strokeStyle = '#FFE9A8'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(p.x, p.y); ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, 6.29); ctx.fill();
      b.add(feierFunke(p.x, p.y, (Math.random() - 0.5) * 50, 30 + Math.random() * 60, '#FFC861', 0.45 + Math.random() * 0.3, 1.5, 2, 160));
      if (q >= 1) { feierExplosion(b, p.x, p.y); return false; }
      return true;
    }
    if (p.art === 'ring') {
      q = p.alter / p.leben; if (q >= 1) return false;
      var r = p.r1 * (1 - Math.pow(1 - q, 3));
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (1 - q) * 0.85;
      ctx.strokeStyle = '#FFD54A'; ctx.lineWidth = 2 + 14 * (1 - q);
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1, r), 0, 6.29); ctx.stroke();
      return true;
    }
    if (p.art === 'blitz') {
      q = p.alter / p.leben; if (q >= 1) return false;
      var gr = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      gr.addColorStop(0, 'rgba(255,250,220,' + (0.75 * (1 - q)) + ')'); gr.addColorStop(1, 'rgba(255,220,120,0)');
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1; ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
      return true;
    }
    var k = Math.exp(-p.zaeh * dt), ox = p.x, oy = p.y;
    p.vx *= k; p.vy = p.vy * k + p.g * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    q = p.alter / p.leben; if (q >= 1) return false;
    if (p.art === 'konfetti') {
      p.x += Math.sin(p.alter * 5 + p.ph) * 40 * dt; p.rot += p.vrot * dt;
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = q > 0.7 ? (1 - q) / 0.3 : 1; ctx.fillStyle = p.farbe;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.cos(p.alter * p.ff + p.ph));
      ctx.fillRect(-p.bw / 2, -p.bh / 2, p.bw, p.bh); ctx.restore();
      return true;
    }
    a = q > 0.65 ? (1 - q) / 0.35 : 1;
    if (p.funkeln) a *= 0.5 + 0.5 * Math.abs(Math.sin(p.alter * 14 + p.ph));
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
    if (p.form === 'stern') { ctx.fillStyle = p.farbe; feierSternPfad(ctx, p.x, p.y, p.gr, p.dreh + p.alter * 3); return true; }
    ctx.strokeStyle = p.farbe; ctx.lineWidth = p.gr; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(p.x + 0.01, p.y); ctx.stroke();
    return true;
  }
  function feierExplosion(b, x, y) {   /* sternförmige Explosion: zwei Sternumrisse und Glitzer, der langsam herabfällt */
    var R = Math.min(b.W, b.H) * (0.15 + Math.random() * 0.08), zaeh = 2.4, f1 = feierFarbe(), w = (Math.random() - 0.5) * 0.7, c = Math.cos(w), s = Math.sin(w), i, g;
    b.add({ art: 'blitz', x: x, y: y, alter: 0, leben: 0.3, r: R * 0.6 });
    feierSternUmriss(60).forEach(function (pt) {
      var ux = pt[0] * c - pt[1] * s, uy = pt[0] * s + pt[1] * c;
      b.add(feierFunke(x, y, ux * R * zaeh, uy * R * zaeh, f1, 1.5 + Math.random() * 0.4, zaeh, 2.6, 45));
      b.add(feierFunke(x, y, ux * R * zaeh * 0.5, uy * R * zaeh * 0.5, '#FFD54A', 1.3 + Math.random() * 0.3, zaeh, 2, 45));
    });
    for (i = 0; i < 24; i++) {
      var wi = Math.random() * 6.28, v = Math.random() * R * 1.8;
      g = feierFunke(x, y, Math.cos(wi) * v, Math.sin(wi) * v, '#FFF3C4', 2 + Math.random() * 1.2, 1.8, 2.5 + Math.random() * 2, 55);
      g.form = 'stern'; g.funkeln = true; b.add(g);
    }
  }
  /* Profilevel: Feuerwerk */
  function feierStern() {
    if (feierRuhig()) { feierSternRuhig(); return; }
    var DAUER = 5200, b = feierBuehne(DAUER, true), A = feierAmpelPunkt(), W = b.W, H = b.H, diag = Math.hypot(W, H), i;
    feierAmpelPuls();
    b.add({ art: 'ring', x: A.x, y: A.y, alter: 0, leben: 1.1, r1: diag });
    b.add({ art: 'ring', x: A.x, y: A.y, alter: -0.2, leben: 1.1, r1: diag * 0.75 });
    for (i = 0; i < 110; i++) {   /* Sterne aus der Ampel, nach links oben */
      var w = -Math.PI - 0.3 + Math.random() * (Math.PI / 2 + 0.6), v = diag * (0.3 + Math.random() * 0.7) * 1.3;
      var p = feierFunke(A.x, A.y, Math.cos(w) * v, Math.sin(w) * v, i % 3 ? '#FFD54A' : feierFarbe(), 1.8 + Math.random() * 0.8, 1.3, 4 + Math.random() * 5, 160);
      p.form = 'stern'; p.funkeln = Math.random() < 0.5; b.add(p);
    }
    [0.45, 0.85, 1.25, 1.65, 2.05, 2.5, 2.95].forEach(function (t, j) {   /* Raketen */
      var x = W * [0.2, 0.8, 0.35, 0.65, 0.5, 0.13, 0.87][j] + (Math.random() - 0.5) * W * 0.08;
      var x0 = x + (Math.random() - 0.5) * 60;
      b.bei(t, function () { b.add({ art: 'rakete', x: x0, y: H + 10, x0: x0, y0: H + 10, zx: x, zy: H * (0.14 + Math.random() * 0.28), dauer: 0.75, alter: 0 }); });
    });
    var st = document.createElement('div'), tx = document.createElement('div'), cx = W / 2, cy = H * 0.42;
    st.className = 'feier-stern'; st.innerHTML = '<span>★</span>';
    tx.className = 'feier-text'; tx.textContent = AMPEL_TEXT.stern + '!';
    b.wrap.appendChild(st); b.wrap.appendChild(tx);
    function setz(el, x, y, sk, rot, op) { el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + sk.toFixed(3) + ') rotate(' + rot.toFixed(1) + 'deg)'; el.style.opacity = op; }
    b.jeBild(function (t) {   /* großer Stern: aus der Ampel in die Mitte, dort stehen, zurück in die Ampel; Text darunter */
      var q = t * 1000 / DAUER, s;
      if (q < 0.05) setz(st, A.x, A.y, 0.08, 0, q / 0.05);
      else if (q < 0.2) { s = feierWeich((q - 0.05) / 0.15); setz(st, A.x + (cx - A.x) * s, A.y + (cy - A.y) * s, 0.08 + 1.07 * s, 340 * s, 1); }
      else if (q < 0.26) { s = (q - 0.2) / 0.06; setz(st, cx, cy, 1.15 - 0.15 * s, 340 + 20 * s, 1); }
      else if (q < 0.66) setz(st, cx, cy, 1 + 0.04 * Math.sin((q - 0.26) * 40), 360, 1);
      else if (q < 0.86) { s = feierZiel((q - 0.66) / 0.2); setz(st, cx + (A.x - cx) * s, cy + (A.y - cy) * s, 1 - 0.9 * s, 360 + 360 * s, 1); }
      else setz(st, A.x, A.y, 0.1, 720, Math.max(0, 1 - (q - 0.86) / 0.04));
      var op = q < 0.19 ? 0 : q < 0.25 ? (q - 0.19) / 0.06 : q < 0.62 ? 1 : Math.max(0, 1 - (q - 0.62) / 0.06);
      var sk = q < 0.25 ? 0.6 + 0.48 * Math.max(0, (q - 0.19) / 0.06) : q < 0.3 ? 1.08 - 0.08 * (q - 0.25) / 0.05 : 1;
      tx.style.opacity = op; tx.style.transform = 'translateX(-50%) scale(' + sk.toFixed(3) + ')';
    });
    b.bei(DAUER * 0.86 / 1000, function () {   /* Landung in der Ampel */
      feierAmpelPuls();
      for (var n = 0; n < 36; n++) {
        var wn = Math.random() * 6.28, vn = 120 + Math.random() * 260, q = feierFunke(A.x, A.y, Math.cos(wn) * vn, Math.sin(wn) * vn, '#FFD54A', 0.7 + Math.random() * 0.4, 2.5, 2 + Math.random() * 2.5, 80);
        q.form = 'stern'; b.add(q);
      }
    });
  }
  function feierSternRuhig() {   /* "Bewegung reduzieren": großer Stern und Text blenden ruhig ein und aus */
    var DAUER = 2600, b = feierBuehne(DAUER, true), st = document.createElement('div'), tx = document.createElement('div');
    st.className = 'feier-stern'; st.innerHTML = '<span>★</span>'; st.style.transform = 'translate(' + (b.W / 2) + 'px,' + (b.H * 0.42) + 'px)';
    tx.className = 'feier-text'; tx.textContent = AMPEL_TEXT.stern + '!';
    b.wrap.appendChild(st); b.wrap.appendChild(tx);
    b.jeBild(function (t) {
      var q = t * 1000 / DAUER, op = q < 0.15 ? q / 0.15 : q < 0.8 ? 1 : Math.max(0, (1 - q) / 0.2);
      st.style.opacity = op; tx.style.opacity = op;
    });
  }
  /* Bestehensgrenze: Konfetti aus der Ampel */
  function feierKonfetti() {
    feierAmpelPuls();
    if (feierRuhig()) return;
    var b = feierBuehne(3000, false), A = feierAmpelPunkt(), diag = Math.hypot(b.W, b.H);
    var farben = ['#1F7A4D', '#5CC98F', '#FFD54A', '#1f5f99', '#7FB2E5', '#EF6B66', '#B3261E'];
    for (var i = 0; i < 150; i++) {
      var w = -Math.PI - 0.15 + Math.random() * (Math.PI / 2 + 0.3), v = diag * (0.25 + Math.random() * 0.55) * 1.9;
      b.add({ art: 'konfetti', x: A.x, y: A.y, vx: Math.cos(w) * v, vy: Math.sin(w) * v, alter: -Math.random() * 0.15, leben: 2.2 + Math.random() * 0.7,
              zaeh: 1.9, g: 420, rot: Math.random() * 6.28, vrot: (Math.random() - 0.5) * 14, bw: 6 + Math.random() * 6, bh: 4 + Math.random() * 4,
              farbe: farben[i % farben.length], ph: Math.random() * 6.28, ff: 6 + Math.random() * 8 });
    }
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
  /* ---------- Zeichenfeld: Taschenrechner, Rechenkern (ohne eval) ---------- */
  /* Gemeinsamer verschiebbarer wissenschaftlicher Taschenrechner (außerhalb von <main>, ohne <input>, sichere Offline-Auswertung) */
  var calcCtrl = (function baueTaschenrechner() {
    var expr = '', lastAns = '0', zeigtErgebnis = false, fehler = false;
    var degMode = true, shiftMode = false;

    var fab = document.createElement('button');
    fab.type = 'button'; fab.className = 'tr-fab screen-only no-pdf';
    fab.setAttribute('aria-expanded', 'false');
    fab.title = 'Wissenschaftlichen Taschenrechner ein- oder ausblenden';
    fab.innerHTML = SVG.calc + '<span>Rechner</span>';

    var win = document.createElement('div');
    win.className = 'tr-win screen-only no-pdf';
    win.setAttribute('role', 'dialog'); win.setAttribute('aria-label', 'Wissenschaftlicher Taschenrechner');
    win.innerHTML =
      '<div class="tr-head"><span class="tr-title">' + SVG.calc + '<span>Wiss. Taschenrechner</span></span>' +
      '<button type="button" class="tr-close" aria-label="Taschenrechner schließen">×</button></div>' +
      '<div class="tr-disp"><div class="tr-disp-top"><span class="tr-deg-badge">DEG</span><div class="tr-expr"></div></div><div class="tr-val">0</div></div>' +
      '<div class="tr-strip">' +
        '<button type="button" class="tr-mini" data-k="deg" aria-pressed="true" title="Winkelmaß Grad (DEG) / Bogenmaß (RAD)">DEG / RAD</button>' +
        '<button type="button" class="tr-mini" data-k="ans" title="Letztes Ergebnis einsetzen">Ans</button>' +
        '<button type="button" class="tr-mini" data-k="g" title="Ortsfaktor g = 9,81 einsetzen">g = 9,81</button>' +
        '<button type="button" class="tr-mini" data-k="copy" title="Ergebnis kopieren">Kopieren</button>' +
      '</div>' +
      '<div class="tr-grid">' +
        '<button type="button" class="tr-k is-sci is-shift" data-k="2nd" aria-pressed="false" title="Zweitbelegung (sin⁻¹, x³, ∛, 10ˣ, eˣ, n!, |x|)">2nd</button>' +
        '<button type="button" class="tr-k is-sci" data-k="sin" data-alt="asin" data-l1="sin" data-l2="sin⁻¹">sin</button>' +
        '<button type="button" class="tr-k is-sci" data-k="cos" data-alt="acos" data-l1="cos" data-l2="cos⁻¹">cos</button>' +
        '<button type="button" class="tr-k is-sci" data-k="tan" data-alt="atan" data-l1="tan" data-l2="tan⁻¹">tan</button>' +
        '<button type="button" class="tr-k is-sci" data-k="π" data-alt="e" data-l1="π" data-l2="e">π</button>' +
        '<button type="button" class="tr-k is-sci" data-k="sq" data-alt="cube" data-l1="x²" data-l2="x³">x²</button>' +
        '<button type="button" class="tr-k is-sci" data-k="^" data-alt="yroot" data-l1="xʸ" data-l2="ʸ√x">xʸ</button>' +
        '<button type="button" class="tr-k is-sci" data-k="sqrt" data-alt="cbrt" data-l1="√" data-l2="∛">√</button>' +
        '<button type="button" class="tr-k is-sci" data-k="log" data-alt="pow10" data-l1="log" data-l2="10ˣ">log</button>' +
        '<button type="button" class="tr-k is-sci" data-k="ln" data-alt="exp" data-l1="ln" data-l2="eˣ">ln</button>' +
        '<button type="button" class="tr-k is-clr" data-k="C">C</button>' +
        '<button type="button" class="tr-k is-fn" data-k="(">(</button>' +
        '<button type="button" class="tr-k is-fn" data-k=")">)</button>' +
        '<button type="button" class="tr-k is-fn" data-k="bs" aria-label="Zurück">⌫</button>' +
        '<button type="button" class="tr-k is-op" data-k="÷">÷</button>' +
        '<button type="button" class="tr-k is-sci" data-k="inv" data-alt="fact" data-l1="1/x" data-l2="n!">1/x</button>' +
        '<button type="button" class="tr-k" data-k="7">7</button>' +
        '<button type="button" class="tr-k" data-k="8">8</button>' +
        '<button type="button" class="tr-k" data-k="9">9</button>' +
        '<button type="button" class="tr-k is-op" data-k="×">×</button>' +
        '<button type="button" class="tr-k is-sci" data-k="EE" title="Zehnerpotenz (z. B. 1,5E-3)">×10ˣ</button>' +
        '<button type="button" class="tr-k" data-k="4">4</button>' +
        '<button type="button" class="tr-k" data-k="5">5</button>' +
        '<button type="button" class="tr-k" data-k="6">6</button>' +
        '<button type="button" class="tr-k is-op" data-k="−">−</button>' +
        '<button type="button" class="tr-k is-sci" data-k="%">%</button>' +
        '<button type="button" class="tr-k" data-k="1">1</button>' +
        '<button type="button" class="tr-k" data-k="2">2</button>' +
        '<button type="button" class="tr-k" data-k="3">3</button>' +
        '<button type="button" class="tr-k is-op" data-k="+">+</button>' +
        '<button type="button" class="tr-k is-sci" data-k="neg" data-alt="abs" data-l1="±" data-l2="|x|">±</button>' +
        '<button type="button" class="tr-k is-wide" data-k="0">0</button>' +
        '<button type="button" class="tr-k" data-k=",">,</button>' +
        '<button type="button" class="tr-k is-eq" data-k="=">=</button>' +
      '</div>';
    document.body.appendChild(fab);
    document.body.appendChild(win);

    var elExpr = win.querySelector('.tr-expr'), elVal = win.querySelector('.tr-val');
    var elBadge = win.querySelector('.tr-deg-badge'), elDeg = win.querySelector('[data-k="deg"]');
    var elShift = win.querySelector('[data-k="2nd"]'), elCopy = win.querySelector('[data-k="copy"]');
    var elHead = win.querySelector('.tr-head'), altBtns = Array.prototype.slice.call(win.querySelectorAll('[data-alt]'));
    var barBtns = [];

    function syncShift() {
      elShift.setAttribute('aria-pressed', shiftMode ? 'true' : 'false');
      altBtns.forEach(function (b) { b.textContent = shiftMode ? b.getAttribute('data-l2') : b.getAttribute('data-l1'); });
    }
    function syncDeg() {
      elBadge.textContent = degMode ? 'DEG' : 'RAD';
      elDeg.textContent = degMode ? 'DEG' : 'RAD';
      elDeg.setAttribute('aria-pressed', degMode ? 'true' : 'false');
    }
    syncDeg();

    function fmtNum(n) {
      if (!isFinite(n) || isNaN(n)) return null;
      if (Math.abs(n) < 1e-12) return '0';
      var abs = Math.abs(n);
      if (abs >= 1e10 || abs < 1e-6) {
        return n.toExponential(6).replace(/\.?0+e/, 'E').replace('e', 'E').replace('+', '').replace('.', ',');
      }
      return String(Number(n.toPrecision(10))).replace('.', ',');
    }

    function fak(n) {
      if (n < 0 || n > 170 || Math.abs(n - Math.round(n)) > 1e-10) return NaN;
      var k = Math.round(n), r = 1;
      for (var i = 2; i <= k; i++) r *= i;
      return r;
    }

    function rechneAusdruck(src) {
      var s = src
        .replace(/sin⁻¹/g, 'asin').replace(/cos⁻¹/g, 'acos').replace(/tan⁻¹/g, 'atan')
        .replace(/ʸ√/g, 'R').replace(/,/g, '.').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/\s+/g, '');
      var offen = (s.match(/\(/g) || []).length - (s.match(/\)/g) || []).length;
      while (offen-- > 0) s += ')';
      var toks = [], i = 0;
      var FNS = ['asin', 'acos', 'atan', 'sin', 'cos', 'tan', 'log', 'ln', 'abs'];
      while (i < s.length) {
        var ch = s.charAt(i);
        if ((ch >= '0' && ch <= '9') || ch === '.') {
          var j = i;
          while (j < s.length && ((s.charAt(j) >= '0' && s.charAt(j) <= '9') || s.charAt(j) === '.')) j++;
          if (j < s.length && s.charAt(j) === 'E') {
            var ePos = j + 1;
            if (ePos < s.length && (s.charAt(ePos) === '+' || s.charAt(ePos) === '-')) ePos++;
            var dStart = ePos;
            while (ePos < s.length && s.charAt(ePos) >= '0' && s.charAt(ePos) <= '9') ePos++;
            if (ePos > dStart) j = ePos; else return NaN;
          }
          var num = parseFloat(s.slice(i, j));
          if (isNaN(num)) return NaN;
          toks.push({ t: 'n', v: num }); i = j; continue;
        }
        var fnHit = '';
        for (var fi = 0; fi < FNS.length; fi++) {
          if (s.indexOf(FNS[fi], i) === i) { fnHit = FNS[fi]; break; }
        }
        if (fnHit) { toks.push({ t: 'fn', v: fnHit }); i += fnHit.length; continue; }
        if (ch === 'π') { toks.push({ t: 'n', v: Math.PI }); i++; continue; }
        if (ch === 'e') { toks.push({ t: 'n', v: Math.E }); i++; continue; }
        if (ch === '√' || ch === '∛') { toks.push({ t: 'fn', v: ch }); i++; continue; }
        if ('+-*/^R()²³!%'.indexOf(ch) >= 0) { toks.push({ t: ch }); i++; continue; }
        return NaN;
      }
      var norm = [];
      for (var k = 0; k < toks.length; k++) {
        var prev = norm[norm.length - 1], cur = toks[k];
        if (prev && (prev.t === 'n' || prev.t === ')' || prev.t === '²' || prev.t === '³' || prev.t === '!' || prev.t === '%') &&
            (cur.t === '(' || cur.t === 'fn' || cur.t === 'n')) {
          norm.push({ t: '*' });
        }
        norm.push(cur);
      }
      var pos = 0;
      function peek() { return norm[pos]; }
      function next() { return norm[pos++]; }
      function parseExpr() {
        var v = parseTerm();
        while (peek() && (peek().t === '+' || peek().t === '-')) {
          var op = next().t, r = parseTerm();
          v = op === '+' ? v + r : v - r;
        }
        return v;
      }
      function parseTerm() {
        var v = parseUnary();
        while (peek() && (peek().t === '*' || peek().t === '/')) {
          var op = next().t, r = parseUnary();
          if (op === '/' && r === 0) return NaN;
          v = op === '*' ? v * r : v / r;
        }
        return v;
      }
      function parseUnary() {
        if (peek() && peek().t === '-') { next(); return -parseUnary(); }
        if (peek() && peek().t === '+') { next(); return parseUnary(); }
        return parsePow();
      }
      function parsePow() {
        var v = parsePost();
        if (peek() && (peek().t === '^' || peek().t === 'R')) {
          var op = next().t, r = parseUnary();
          if (op === '^') return Math.pow(v, r);
          if (v === 0) return NaN;
          if (r < 0 && Math.abs(v % 2) === 1) return -Math.pow(-r, 1 / v);
          return Math.pow(r, 1 / v);
        }
        return v;
      }
      function parsePost() {
        var v = parseAtom();
        while (peek() && (peek().t === '²' || peek().t === '³' || peek().t === '!' || peek().t === '%')) {
          var op = next().t;
          if (op === '²') v = v * v;
          else if (op === '³') v = v * v * v;
          else if (op === '!') v = fak(v);
          else if (op === '%') v = v / 100;
        }
        return v;
      }
      function evalFn(nm, x) {
        var toRad = degMode ? (Math.PI / 180) : 1;
        var fromRad = degMode ? (180 / Math.PI) : 1;
        if (nm === 'sin') { var s1 = Math.sin(x * toRad); return Math.abs(s1) < 1e-15 ? 0 : s1; }
        if (nm === 'cos') { var c1 = Math.cos(x * toRad); return Math.abs(c1) < 1e-15 ? 0 : c1; }
        if (nm === 'tan') {
          if (degMode && Math.abs((Math.abs(x) % 180) - 90) < 1e-10) return NaN;
          var t1 = Math.tan(x * toRad); return Math.abs(t1) < 1e-15 ? 0 : t1;
        }
        if (nm === 'asin') return (x < -1 || x > 1) ? NaN : Math.asin(x) * fromRad;
        if (nm === 'acos') return (x < -1 || x > 1) ? NaN : Math.acos(x) * fromRad;
        if (nm === 'atan') return Math.atan(x) * fromRad;
        if (nm === 'log') return x <= 0 ? NaN : Math.log(x) / Math.LN10;
        if (nm === 'ln') return x <= 0 ? NaN : Math.log(x);
        if (nm === '√') return x < 0 ? NaN : Math.sqrt(x);
        if (nm === '∛') return x < 0 ? -Math.pow(-x, 1 / 3) : Math.pow(x, 1 / 3);
        if (nm === 'abs') return Math.abs(x);
        return NaN;
      }
      function parseAtom() {
        var tk = peek();
        if (!tk) return NaN;
        if (tk.t === 'n') { next(); return tk.v; }
        if (tk.t === 'fn') {
          next();
          var arg = (peek() && peek().t === '(') ? parseAtom() : parseUnary();
          return evalFn(tk.v, arg);
        }
        if (tk.t === '(') {
          next(); var v = parseExpr();
          if (!peek() || next().t !== ')') return NaN;
          return v;
        }
        return NaN;
      }
      if (!norm.length) return 0;
      var out = parseExpr();
      return pos === norm.length ? out : NaN;
    }
  /* ---------- Zeichenfeld: Taschenrechner, Fenster und Tasten ---------- */

    function zeige(histText) {
      if (histText != null) elExpr.textContent = histText;
      elVal.textContent = fehler ? 'Fehler' : (expr || '0');
    }

    function druecke(k, warShift) {
      if (k === '2nd') { shiftMode = !shiftMode; syncShift(); return; }
      if (k === 'deg') { degMode = !degMode; syncDeg(); return; }
      if (k === 'copy') {
        var txt = fehler ? '' : (expr || '0');
        if (!txt) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).catch(function () { /* still */ });
        }
        var alt = elCopy.textContent;
        elCopy.textContent = 'Kopiert ✓';
        setTimeout(function () { elCopy.textContent = alt; }, 1100);
        return;
      }
      if (warShift && shiftMode) { shiftMode = false; syncShift(); }
      if (k === 'C') { expr = ''; zeigtErgebnis = false; fehler = false; zeige(''); return; }
      if (fehler) { expr = ''; fehler = false; zeigtErgebnis = false; }
      if (k === 'bs') {
        if (zeigtErgebnis) { expr = ''; zeigtErgebnis = false; zeige(''); return; }
        var mFn = expr.match(/(sin⁻¹|cos⁻¹|tan⁻¹|sin|cos|tan|log|ln|abs|10\^|e\^|√|∛)\($|ʸ√$/);
        expr = mFn ? expr.slice(0, -mFn[0].length) : expr.slice(0, -1);
        zeige(); return;
      }
      if (k === '=') {
        if (!expr) return;
        var res = rechneAusdruck(expr), f = fmtNum(res);
        if (f == null) { fehler = true; zeige(expr + ' ='); }
        else { zeige(expr + ' ='); lastAns = f; expr = f; zeigtErgebnis = true; zeige(); }
        return;
      }
      var fnWrap = { sin: 'sin(', cos: 'cos(', tan: 'tan(', asin: 'sin⁻¹(', acos: 'cos⁻¹(', atan: 'tan⁻¹(', log: 'log(', ln: 'ln(', sqrt: '√(', cbrt: '∛(', abs: 'abs(', pow10: '10^(', exp: 'e^(' };
      if (fnWrap[k]) {
        if (zeigtErgebnis) { expr = fnWrap[k] + expr + ')'; zeigtErgebnis = false; }
        else expr += fnWrap[k];
        zeige(); return;
      }
      if (k === 'sq' || k === 'cube' || k === 'fact' || k === '%') {
        var sym = k === 'sq' ? '²' : k === 'cube' ? '³' : k === 'fact' ? '!' : '%';
        if (!expr) return;
        if (zeigtErgebnis) { expr += sym; zeigtErgebnis = false; }
        else if (/[0-9)πe²³!%]$/.test(expr)) expr += sym;
        zeige(); return;
      }
      if (k === 'inv') {
        if (zeigtErgebnis && expr) { expr = '1÷(' + expr + ')'; zeigtErgebnis = false; }
        else expr += '1÷(';
        zeige(); return;
      }
      if (k === 'yroot') {
        zeigtErgebnis = false;
        if (!expr) expr = '2ʸ√';
        else expr += 'ʸ√';
        zeige(); return;
      }
      if (k === 'EE') {
        zeigtErgebnis = false;
        if (!expr || !/[0-9]$/.test(expr)) expr += '1E';
        else expr += 'E';
        zeige(); return;
      }
      if (k === 'neg') {
        if (!expr || expr === '0') return;
        if (expr.slice(-1) === 'E') { expr += '−'; zeige(); return; }
        if (zeigtErgebnis) { expr = expr.charAt(0) === '−' ? expr.slice(1) : '−' + expr; zeigtErgebnis = false; }
        else expr = expr.charAt(0) === '−' ? expr.slice(1) : '−(' + expr + ')';
        zeige(); return;
      }
      if (k === 'ans' || k === 'g' || k === 'π' || k === 'e') {
        var ins = k === 'g' ? '9,81' : k === 'ans' ? lastAns : k;
        if (zeigtErgebnis) { expr = ins; zeigtErgebnis = false; zeige(''); }
        else expr += (/[0-9)πe²³!%]$/.test(expr) ? '×' : '') + ins;
        zeige(); return;
      }
      var istOp = '+−×÷^'.indexOf(k) >= 0;
      if (istOp) {
        zeigtErgebnis = false;
        if (k === '−' && expr.slice(-1) === 'E') { expr += '−'; zeige(); return; }
        if (!expr) { if (k === '−') expr = '−'; else expr = '0' + k; }
        else if ('+−×÷^'.indexOf(expr.slice(-1)) >= 0) expr = expr.slice(0, -1) + k;
        else expr += k;
        zeige(); return;
      }
      if (k === ',') {
        if (zeigtErgebnis) { expr = '0,'; zeigtErgebnis = false; zeige(''); return; }
        var tail = expr.split(/[^0-9,]/).pop();
        if (tail.indexOf(',') < 0) expr += (!tail ? '0,' : ',');
        zeige(); return;
      }
      if (zeigtErgebnis && k !== ')') { expr = ''; zeigtErgebnis = false; zeige(''); }
      expr += k;
      zeige();
    }

    win.addEventListener('click', function (ev) {
      ev.stopPropagation();
      var b = ev.target.closest('button[data-k]');
      if (!b) return;
      var alt = b.getAttribute('data-alt');
      var useAlt = shiftMode && alt;
      druecke(useAlt ? alt : b.getAttribute('data-k'), !!useAlt);
    });

    function syncBtns(offen) {
      fab.setAttribute('aria-expanded', offen ? 'true' : 'false');
      barBtns.forEach(function (b) { b.setAttribute('aria-pressed', offen ? 'true' : 'false'); });
    }
    function clampWin() {
      if (!win.classList.contains('open') || !win.style.top) return;
      var l = parseFloat(win.style.left) || 16, t = parseFloat(win.style.top) || 60;
      win.style.left = Math.max(8, Math.min(window.innerWidth - win.offsetWidth - 8, l)) + 'px';
      win.style.top = Math.max(8, Math.min(window.innerHeight - win.offsetHeight - 8, t)) + 'px';
    }
    function toggle(force) {
      var offen = force != null ? !!force : !win.classList.contains('open');
      win.classList.toggle('open', offen);
      syncBtns(offen);
      if (offen) clampWin();
    }
    fab.addEventListener('click', function (ev) { ev.stopPropagation(); toggle(); });
    win.querySelector('.tr-close').addEventListener('click', function (ev) { ev.stopPropagation(); toggle(false); });

    /* Frei verschiebbar über die Kopfleiste (Maus, Finger und Apple Pencil) */
    var drag = null;
    elHead.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.tr-close')) return;
      e.preventDefault();
      var r = win.getBoundingClientRect();
      win.style.left = r.left + 'px'; win.style.top = r.top + 'px'; win.style.bottom = 'auto';
      drag = { pid: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top };
      try { elHead.setPointerCapture(e.pointerId); } catch (err) { /* still */ }
    });
    elHead.addEventListener('pointermove', function (e) {
      if (!drag || drag.pid !== e.pointerId) return;
      var nx = Math.max(8, Math.min(window.innerWidth - win.offsetWidth - 8, e.clientX - drag.dx));
      var ny = Math.max(8, Math.min(window.innerHeight - win.offsetHeight - 8, e.clientY - drag.dy));
      win.style.left = nx + 'px'; win.style.top = ny + 'px';
    });
    function endDrag(e) { if (drag && drag.pid === e.pointerId) drag = null; }
    elHead.addEventListener('pointerup', endDrag);
    elHead.addEventListener('pointercancel', endDrag);
    window.addEventListener('resize', clampWin);

    document.addEventListener('keydown', function (e) {
      if (!win.classList.contains('open')) return;
      var tag = document.activeElement && document.activeElement.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      var map = { '*': '×', '/': '÷', '-': '−', '.': ',', Enter: '=', Backspace: 'bs', '^': '^' };
      if (e.key === 'Escape') { toggle(false); return; }
      var k = map[e.key] || (/^[0-9,+()%!=]$/.test(e.key) ? e.key : '');
      if (k) { e.preventDefault(); druecke(k === '!' ? 'fact' : k, false); }
    });

    return {
      toggle: toggle,
      regBtn: function (b) { barBtns.push(b); b.setAttribute('aria-pressed', win.classList.contains('open') ? 'true' : 'false'); }
    };
  })();
  /* ---------- Zeichenfeld: Feld bauen, Werkzeugleiste und Menüs ---------- */
  function closeAllPopovers() {
    if (!hatOffenesPop) return;
    hatOffenesPop = false;
    instanzen.forEach(function (x) { x.closePop(); });
  }
  document.addEventListener('click', closeAllPopovers);

  function baueFeld(ta) {
    var inp = ta.nextElementSibling;
    if (!inp || !inp.classList.contains('zf-data')) return;
    var istAutoText = ta.hasAttribute('data-keys');
    var defBg = BG_OK[ta.getAttribute('data-bg')] ? ta.getAttribute('data-bg') : 'k';
    var defModus = istAutoText ? 'text' : 'stift';

    var wrap = document.createElement('div'); wrap.className = 'zf-wrap';
    var bar = document.createElement('div'); bar.className = 'gn-bar screen-only no-pdf';
    var stage = document.createElement('div'); stage.className = 'zf-stage'; stage.setAttribute('data-zf', instanzen.length);
    var cbox = document.createElement('div'); cbox.className = 'zf-cbox';
    var cvBase = document.createElement('canvas'); cvBase.className = 'zf-cv is-draw';
    cvBase.setAttribute('aria-label', 'Zeichenfeld für deine Antwort');
    var cvLive = document.createElement('canvas'); cvLive.className = 'zf-cv-live screen-only no-pdf';
    cvLive.width = 1; cvLive.height = 1;   /* Spart ~50 MB GPU-Speicher auf dem iPad: nur das gerade genutzte Feld hält einen Retina-Live-Layer */
    var ring = document.createElement('div'); ring.className = 'gn-ring screen-only no-pdf';
    var lassoAct = document.createElement('div'); lassoAct.className = 'gn-lasso-act screen-only no-pdf';
    lassoAct.innerHTML = '<span>Ziehen zum Verschieben</span>' +
      '<button type="button" class="gn-lasso-btn is-del" data-la="del" title="Ausgewählte Striche löschen">' + SVG.trash + 'Löschen</button>' +
      '<button type="button" class="gn-lasso-btn" data-la="off" title="Auswahl aufheben">×</button>';
    var emptyHint = document.createElement('span'); emptyHint.className = 'zf-empty-hint screen-only no-pdf';
    emptyHint.textContent = istAutoText ? 'Hier mit dem Stift schreiben oder skizzieren (Finger scrollt) …' : 'Hier mit Apple Pencil / Stift oder Maus rechnen (Finger scrollt) …';
    var toast = document.createElement('div'); toast.className = 'gn-toast screen-only no-pdf';
    cbox.appendChild(cvBase); cbox.appendChild(cvLive); cbox.appendChild(ring); cbox.appendChild(lassoAct);
    stage.appendChild(cbox); stage.appendChild(emptyHint); stage.appendChild(toast);

    /* Opaque Metal-Fast-Path auf Safari/iPadOS für die Papier-Ebene ({ alpha: false }) */
    var ctxBase = cvBase.getContext('2d', { alpha: false }) || cvBase.getContext('2d');
    var ctxLive = cvLive.getContext('2d');
    var striche = [], undoStack = [], redoStack = [], hIdx = 0, bg = defBg;
    var activePen = 'k', tool = 'k', lastPenTool = 'k', eraserMode = 'pixel', sizeIdx = 1, eraserSizeIdx = 0;
    var farbe = 0, letzteStiftFarbe = 0, letzteMarkerFarbe = 11;
    var modus = defModus;
    var aktiv = null, aktStrich = null, radierGeloescht = false, lastWritten = '';
    var holdTimer = null, snappedStraight = false, twoFingerStart = 0, toastTimer = null;
    var selIndices = [], selBox = null, lassoPath = null, lassoDrag = null;
    var cvRect = null, livePrevW = null, istDirty = false, penLockTimer = 0, instObj = null;
    var zu = false, offenGewollt = false;   /* eingeklappt: Gerät ohne Stift/Touch und Rechenblatt leer */
    var aufBtn = document.createElement('button');
    aufBtn.type = 'button'; aufBtn.className = 'zf-auf screen-only no-pdf';
    aufBtn.innerHTML = SVG.k + '<span>Rechenblatt öffnen (Nebenrechnung mit Stift oder Tastatur)</span>';
    aufBtn.addEventListener('click', function (ev) { ev.stopPropagation(); aufklappen(true); });
    function aufklappen(gewollt) {
      if (!zu) return;
      if (gewollt) offenGewollt = true;
      zu = false; modus = 'stift'; zeichneBase(imLeerdruck); updateUI();
    }

    function posLassoAct() {
      if (!selBox || !selIndices.length || lassoDrag) { lassoAct.classList.remove('open'); return; }
      var r = cvBase.getBoundingClientRect();
      var sx = (r.width || LOG_W) / LOG_W, sy = (r.height || logH()) / logH();
      lassoAct.classList.add('open');
      var aw = lassoAct.offsetWidth || 180, ah = lassoAct.offsetHeight || 28;
      var cx = ((selBox.x0 + selBox.x1) * 0.5) * sx;
      var topPx = selBox.y0 * sy - ah - 8;
      if (topPx < 6) topPx = Math.min((r.height || logH()) - ah - 6, selBox.y1 * sy + 8);
      var leftPx = Math.max(6, Math.min((r.width || LOG_W) - aw - 6, cx - aw * 0.5));
      lassoAct.style.left = leftPx + 'px';
      lassoAct.style.top = Math.max(6, topPx) + 'px';
    }
    function clearSelection(redrawBase) {
      var hatte = selIndices.length > 0 || !!lassoPath || !!lassoDrag;
      selIndices = []; selBox = null; lassoPath = null; lassoDrag = null;
      lassoAct.classList.remove('open');
      cvBase.classList.remove('is-move', 'is-moving');
      if (hatte) {
        if (redrawBase) zeichneBase(false);
        zeichneLive();
      }
    }
    lassoAct.addEventListener('click', function (ev) {
      ev.stopPropagation();
      var b = ev.target.closest('button[data-la]');
      if (!b || gesperrt) return;
      var act = b.getAttribute('data-la');
      if (act === 'del' && selIndices.length) {
        merkeUndo();
        var rm = {};
        selIndices.forEach(function (idx) { rm[idx] = 1; });
        striche = striche.filter(function (_s, idx) { return !rm[idx]; });
        clearSelection(false);
        zeichneBase(false); schreibeDaten(); updateUI(); showToast('Auswahl gelöscht');
      } else if (act === 'off') {
        clearSelection(false);
      }
    });

    function waehleFarbe(cid) {
      farbe = cid;
      if (tool === 'l' && selIndices.length) {
        merkeUndo();
        var colMap = {};
        selIndices.forEach(function (idx) { colMap[idx] = 1; });
        striche = striche.map(function (st, idx) {
          return colMap[idx] ? { t: st.t, c: cid, s: st.s, p: st.p } : st;
        });
        zeichneBase(false); zeichneLive(); schreibeDaten(true); updateUI();
        showToast('Farbe geändert');
        return;
      }
      if (tool === 'h') letzteMarkerFarbe = cid; else letzteStiftFarbe = cid;
      if (tool === 'e' || tool === 'l') { clearSelection(false); tool = lastPenTool; }
      updateUI();
    }

    function showToast(msg) {
      toast.textContent = msg; toast.classList.add('show');
      clearTimeout(toastTimer); toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 1700);
    }
    function logH() { return HOEHEN[hIdx]; }
    function curWidth() { return (TOOLS[tool] || TOOLS.f).sizes[tool === 'e' ? eraserSizeIdx : sizeIdx]; }

    function mkIc(svg, title, onClick, txt) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'gn-ic'; b.title = title; b.setAttribute('aria-label', title);
      b.innerHTML = svg + (txt ? '<span>' + txt + '</span>' : '');
      b.addEventListener('click', function (ev) { ev.stopPropagation(); onClick(b); });
      return b;
    }

    var pop = document.createElement('div'); pop.className = 'gn-pop screen-only no-pdf';

    function openPopover(anchor, kind) {
      if (gesperrt) return;
      var wasSame = pop.classList.contains('open') && pop._a === anchor && pop._k === kind;
      closeAllPopovers();
      if (wasSame) return;
      pop._a = anchor; pop._k = kind; pop.innerHTML = '';

      if (kind === 'pen-opts') {
        var sp = document.createElement('div'); sp.className = 'gn-pop-sec';
        sp.innerHTML = '<span class="gn-pop-lbl">Stiftart</span>';
        var rp = document.createElement('div'); rp.className = 'gn-pop-row';
        PEN_IDS.forEach(function (pid) {
          var b = document.createElement('button'); b.type = 'button'; b.className = 'gn-pill';
          b.innerHTML = SVG[pid] + '<span>' + TOOLS[pid].label + '</span>';
          b.setAttribute('aria-pressed', activePen === pid ? 'true' : 'false');
          b.addEventListener('click', function (ev) {
            ev.stopPropagation();
            activePen = pid; waehleTool(pid);
            showToast(TOOLS[pid].label + ' aktiv');
            closeAllPopovers();
          });
          rp.appendChild(b);
        });
        sp.appendChild(rp); pop.appendChild(sp);
      }
      if (kind === 'color' || kind === 'pen-opts' || kind === 'marker-opts') {
        var s1 = document.createElement('div'); s1.className = 'gn-pop-sec';
        s1.innerHTML = '<span class="gn-pop-lbl">Farbe (12 Farben)</span>';
        var gr = document.createElement('div'); gr.className = 'gn-pop-grid';
        FARBEN.forEach(function (c) {
          var sw = document.createElement('button');
          sw.type = 'button'; sw.className = 'gn-sw'; sw.style.setProperty('--sw', c.hex);
          sw.title = c.name; sw.setAttribute('aria-label', c.name);
          sw.setAttribute('aria-pressed', farbe === c.id ? 'true' : 'false');
          sw.innerHTML = '<i></i>';
          sw.addEventListener('click', function (ev) {
            ev.stopPropagation();
            waehleFarbe(c.id);
            closeAllPopovers();
          });
          gr.appendChild(sw);
        });
        s1.appendChild(gr); pop.appendChild(s1);
      }
      if (kind === 'pen-opts' || kind === 'marker-opts') {
        var s2 = document.createElement('div'); s2.className = 'gn-pop-sec';
        s2.innerHTML = '<span class="gn-pop-lbl">Strichstärke</span>';
        var r2 = document.createElement('div'); r2.className = 'gn-pop-row';
        ['Fein', 'Mittel', 'Stark'].forEach(function (nm, idx) {
          var b = document.createElement('button'); b.type = 'button'; b.className = 'gn-pill'; b.textContent = nm;
          b.setAttribute('aria-pressed', sizeIdx === idx ? 'true' : 'false');
          b.addEventListener('click', function (ev) { ev.stopPropagation(); sizeIdx = idx; updateUI(); closeAllPopovers(); });
          r2.appendChild(b);
        });
        s2.appendChild(r2); pop.appendChild(s2);
      }
      if (kind === 'eraser') {
        var se = document.createElement('div'); se.className = 'gn-pop-sec';
        se.innerHTML = '<span class="gn-pop-lbl">Radierer-Art</span>';
        var re = document.createElement('div'); re.className = 'gn-pop-row';
        [{ id: 'pixel', lbl: 'Pixelradierer', ic: SVG.erPix }, { id: 'stroke', lbl: 'Strichradierer', ic: SVG.erStr }].forEach(function (em) {
          var b = document.createElement('button'); b.type = 'button'; b.className = 'gn-pill';
          b.innerHTML = em.ic + '<span>' + em.lbl + '</span>';
          b.setAttribute('aria-pressed', eraserMode === em.id ? 'true' : 'false');
          b.addEventListener('click', function (ev) {
            ev.stopPropagation(); eraserMode = em.id; tool = 'e'; updateUI();
            showToast(em.lbl + ' aktiv'); closeAllPopovers();
          });
          re.appendChild(b);
        });
        se.appendChild(re); pop.appendChild(se);

        var ses = document.createElement('div'); ses.className = 'gn-pop-sec';
        ses.innerHTML = '<span class="gn-pop-lbl">Radierer-Größe</span>';
        var res = document.createElement('div'); res.className = 'gn-pop-row';
        ['Klein', 'Mittel', 'Groß'].forEach(function (nm, idx) {
          var b = document.createElement('button'); b.type = 'button'; b.className = 'gn-pill'; b.textContent = nm;
          b.setAttribute('aria-pressed', eraserSizeIdx === idx ? 'true' : 'false');
          b.addEventListener('click', function (ev) { ev.stopPropagation(); eraserSizeIdx = idx; updateUI(); closeAllPopovers(); });
          res.appendChild(b);
        });
        ses.appendChild(res); pop.appendChild(ses);

        var clr = document.createElement('button'); clr.type = 'button'; clr.className = 'gn-pill'; clr.style.width = '100%';
        clr.innerHTML = SVG.trash + '<span>Ganzes Feld leeren</span>';
        clr.addEventListener('click', function (ev) {
          ev.stopPropagation();
          if (striche.length) { clearSelection(false); merkeUndo(); striche = []; zeichneBase(false); schreibeDaten(); updateUI(); showToast('Feld geleert'); }
          closeAllPopovers();
        });
        pop.appendChild(clr);
      }
      if (kind === 'bg') {
        var sb = document.createElement('div'); sb.className = 'gn-pop-sec';
        sb.innerHTML = '<span class="gn-pop-lbl">Papier-Hintergrund</span>';
        var rb = document.createElement('div'); rb.className = 'gn-pop-row';
        BGS.forEach(function (item) {
          var b = document.createElement('button'); b.type = 'button'; b.className = 'gn-pill'; b.textContent = item.label;
          b.setAttribute('aria-pressed', bg === item.id ? 'true' : 'false');
          b.addEventListener('click', function (ev) {
            ev.stopPropagation(); bg = item.id; zeichneBase(imLeerdruck);
            if (striche.length) schreibeDaten();
            updateUI(); showToast('Hintergrund: ' + item.label); closeAllPopovers();
          });
          rb.appendChild(b);
        });
        sb.appendChild(rb); pop.appendChild(sb);
      }
      pop.classList.add('open');
      hatOffenesPop = true;
      var rr = wrap.getBoundingClientRect(), br = anchor.getBoundingClientRect();
      var left = Math.max(6, Math.min(rr.width - pop.offsetWidth - 6, br.left - rr.left + br.width / 2 - pop.offsetWidth / 2));
      pop.style.left = left + 'px';
      pop.style.top = (br.bottom - rr.top + 6) + 'px';
    }

    /* GoodNotes-Classic-Toolbar */
    var gL = document.createElement('div'); gL.className = 'gn-grp';
    var seg = document.createElement('div'); seg.className = 'gn-seg';
    var bStift = mkIc(SVG.k, 'Stift-Modus', function () { modus = 'stift'; offenGewollt = true; zeichneBase(imLeerdruck); updateUI(); }, 'Stift');
    var bText = mkIc(SVG.key, 'Tastatur-Modus', function () { modus = 'text'; offenGewollt = true; clearSelection(false); parkeLive(); closeAllPopovers(); updateUI(); if (!gesperrt) ta.focus(); }, 'Tastatur');
    seg.appendChild(bStift); seg.appendChild(bText);
    var bUndo = mkIc(SVG.undo, 'Rückgängig (auch 2-Finger-Tippen)', doUndo);
    var bRedo = mkIc(SVG.redo, 'Wiederherstellen', doRedo);
    gL.appendChild(seg); gL.appendChild(bUndo); gL.appendChild(bRedo);
    /* ---------- Zeichenfeld: Werkzeuge, Hintergrund, Leinwand ---------- */

    var gM = document.createElement('div'); gM.className = 'gn-grp';
    function waehleTool(tid) {
      if (tool === 'l' && tid !== 'l') clearSelection(false);
      if (tid === 'h' && tool !== 'h') {
        letzteStiftFarbe = farbe;
        if (farbe <= 1) farbe = letzteMarkerFarbe;
      } else if (tid !== 'h' && tid !== 'e' && tid !== 'l' && tool === 'h') {
        letzteMarkerFarbe = farbe;
        if (farbe === 11) farbe = letzteStiftFarbe;
      }
      tool = tid;
      if (PEN_IDS.indexOf(tid) >= 0) activePen = tid;
      if (DRAW_OK[tid]) lastPenTool = tid;
      updateUI();
    }
    var toolBtns = ['pen', 'h', 'e', 'l'].map(function (tid) {
      var tip = tid === 'pen' ? 'Kugelschreiber (2. Klick für Füller, Bleistift & Optionen)'
        : tid === 'h' ? 'Marker (2. Klick für Optionen)'
        : tid === 'e' ? 'Radierer (2. Klick für Pixel / Strich)'
        : 'Lasso: Schrift einkreisen und verschieben';
      var b = mkIc(tid === 'pen' ? SVG[activePen] : SVG[tid], tip, function (el) {
        if (gesperrt) return;
        if (tid === 'pen') {
          if (PEN_IDS.indexOf(tool) >= 0) openPopover(el, 'pen-opts');
          else { closeAllPopovers(); waehleTool(activePen); }
          return;
        }
        if (tool === tid) {
          if (tid !== 'l') openPopover(el, tid === 'e' ? 'eraser' : 'marker-opts');
          else if (selIndices.length) clearSelection(false);
        } else {
          closeAllPopovers();
          waehleTool(tid);
        }
      });
      if (tid === 'pen') b.insertAdjacentHTML('beforeend', '<span class="gn-caret"></span>');
      b.insertAdjacentHTML('beforeend', '<span class="gn-uline"></span>');
      gM.appendChild(b);
      return { id: tid, el: b };
    });

    var gR = document.createElement('div'); gR.className = 'gn-grp gn-grp-r';
    var szBtns = [2, 4, 7].map(function (px, idx) {
      var sb = document.createElement('button');
      sb.type = 'button'; sb.className = 'gn-sz'; sb.title = ['Fein', 'Mittel', 'Stark'][idx];
      sb.setAttribute('aria-label', 'Stärke ' + ['Fein', 'Mittel', 'Stark'][idx]);
      sb.innerHTML = '<i style="height:' + px + 'px"></i>';
      sb.addEventListener('click', function (ev) { ev.stopPropagation(); if (gesperrt || tool === 'l') return; if (tool === 'e') eraserSizeIdx = idx; else sizeIdx = idx; updateUI(); });
      gR.appendChild(sb);
      return sb;
    });
    var sepA = document.createElement('span'); sepA.className = 'gn-sep'; gR.appendChild(sepA);
    var favBtns = [0, 2, 5, 6, 11].map(function (cid) {
      var sw = document.createElement('button');
      sw.type = 'button'; sw.className = 'gn-sw'; sw.style.setProperty('--sw', FARBEN[cid].hex);
      sw.title = FARBEN[cid].name; sw.setAttribute('aria-label', FARBEN[cid].name);
      sw.innerHTML = '<i></i>';
      sw.addEventListener('click', function (ev) {
        ev.stopPropagation(); if (gesperrt) return;
        waehleFarbe(cid);
      });
      gR.appendChild(sw);
      return { id: cid, el: sw };
    });
    var bMore = document.createElement('button');
    bMore.type = 'button'; bMore.className = 'gn-more'; bMore.title = 'Alle 12 Farben'; bMore.setAttribute('aria-label', 'Alle 12 Farben');
    bMore.addEventListener('click', function (ev) { ev.stopPropagation(); openPopover(bMore, 'color'); });
    gR.appendChild(bMore);

    var sepB = document.createElement('span'); sepB.className = 'gn-sep'; gR.appendChild(sepB);
    var bBg = mkIc(SVG.grid, 'Hintergrund wählen (Karo, Liniert, Punkte, Blanko)', function (el) { openPopover(el, 'bg'); });
    var bPalm = mkIc(SVG.palm, 'Nur Stift aktiv: Finger scrollt, Stift/Maus zeichnet', function () {
      if (gesperrt) return;
      penOnlyGlobal = !penOnlyGlobal;
      instanzen.forEach(function (x) { x.updateUI(); });
      showToast(penOnlyGlobal ? 'Nur Stift an (Finger verschiebt Seite)' : 'Finger-Zeichnen erlaubt');
    });
    var bExp = mkIc(SVG.exp, 'Feldhöhe umschalten', function () {
      if (gesperrt) return;
      hIdx = (hIdx + 1) % HOEHEN.length;
      parkeLive();
      zeichneBase(false);
      zeichneLive();
      posLassoAct();
      if (striche.length) schreibeDaten(false);
      updateUI();
    });
    gR.appendChild(bBg); gR.appendChild(bPalm); gR.appendChild(bExp);

    var bCalc = mkIc(SVG.calc, 'Taschenrechner öffnen oder schließen', function () { calcCtrl.toggle(); });
    bCalc.classList.add('gn-calc-btn');
    calcCtrl.regBtn(bCalc);

    bar.appendChild(gL); bar.appendChild(gM); bar.appendChild(gR); bar.appendChild(bCalc);

    var autoNote = document.createElement('div');
    autoNote.className = 'zf-note screen-only no-pdf' + (istAutoText ? '' : ' is-info');
    var mitErgebnis = !!(ta.closest('.task') && ta.closest('.task').querySelector('input[data-ok]'));
    autoNote.textContent = istAutoText
      ? 'Hinweis: Was du mit dem Stift schreibst, wird gespeichert und mitgedruckt, aber nicht geprüft. Für das Prüfen tippe deine Antwort mit „Tastatur“ ein.'
      : mitErgebnis
        ? 'Rechenblatt für deinen Rechenweg. Das Ergebnis tippst du in das Ergebnisfeld: Nur das wird beim Prüfen bewertet. Deine Rechnung wird gespeichert und mitgedruckt.'
        : 'Hinweis: Was du hier schreibst oder zeichnest, wird gespeichert und mitgedruckt, aber nicht automatisch geprüft.';
    autoNote.hidden = true;

    wrap.appendChild(aufBtn);
    wrap.appendChild(bar);
    wrap.appendChild(stage);
    wrap.appendChild(autoNote);
    wrap.appendChild(pop);
    ta.parentNode.insertBefore(wrap, ta);

    function resizeBase() {
      var h = logH(), bw = Math.round(LOG_W * SCALE), bh = Math.round(h * SCALE);
      if (cvBase.width !== bw || cvBase.height !== bh) {
        cvBase.width = bw; cvBase.height = bh;
        cvBase.style.aspectRatio = LOG_W + ' / ' + h;
      }
    }
    function ensureLive() {
      if (aktiveLiveInst && aktiveLiveInst !== instObj && !aktiveLiveInst.hatLiveBedarf()) aktiveLiveInst.parkeLive();
      aktiveLiveInst = instObj;
      var h = logH(), bw = Math.round(LOG_W * SCALE), bh = Math.round(h * SCALE);
      if (cvLive.width !== bw || cvLive.height !== bh) {
        cvLive.width = bw; cvLive.height = bh;
      }
    }
    function parkeLive() {
      if (cvLive.width !== 1 || cvLive.height !== 1) { cvLive.width = 1; cvLive.height = 1; }
      if (aktiveLiveInst === instObj) aktiveLiveInst = null;
    }
    function setBaseTransform() {
      var h = logH();
      ctxBase.setTransform(cvBase.width / LOG_W, 0, 0, cvBase.height / h, 0, 0);
    }
    function setLiveTransform() {
      var h = logH();
      ctxLive.setTransform(cvLive.width / LOG_W, 0, 0, cvLive.height / h, 0, 0);
    }

    function zeichneHintergrund(h, art) {
      ctxBase.fillStyle = '#ffffff';
      ctxBase.fillRect(0, 0, LOG_W, h);
      if (art === 'b') return;
      if (art === 'p') {
        ctxBase.fillStyle = '#94a3b8';
        for (var y = GRID; y < h; y += GRID) for (var x = GRID; x < LOG_W; x += GRID) ctxBase.fillRect(x - 0.85, y - 0.85, 1.7, 1.7);
        return;
      }
      ctxBase.strokeStyle = druckKontrast ? '#94a3b8' : art === 'l' ? '#cbd5e1' : '#dce5f0';   /* Strg+P: druckfest */
      ctxBase.lineWidth = druckKontrast ? 1 : art === 'l' ? 1 : 0.85;
      ctxBase.beginPath();
      if (art === 'l') {
        for (var ly = ZEILE; ly < h - 6; ly += ZEILE) { ctxBase.moveTo(14, ly + 0.5); ctxBase.lineTo(LOG_W - 14, ly + 0.5); }
      } else {
        for (var gx = GRID; gx < LOG_W; gx += GRID) { ctxBase.moveTo(gx + 0.5, 0); ctxBase.lineTo(gx + 0.5, h); }
        for (var gy = GRID; gy < h; gy += GRID) { ctxBase.moveTo(0, gy + 0.5); ctxBase.lineTo(LOG_W, gy + 0.5); }
      }
      ctxBase.stroke();
    }

    function zeichneBase(ohneStriche, skipSet) {
      resizeBase();
      var h = logH();
      setBaseTransform();
      zeichneHintergrund(h, ohneStriche ? defBg : bg);
      if (!ohneStriche) {
        striche.forEach(function (st, idx) { if ((!skipSet || !skipSet[idx]) && st.t === 'h') renderStrich(ctxBase, st); });
        striche.forEach(function (st, idx) { if ((!skipSet || !skipSet[idx]) && st.t !== 'h') renderStrich(ctxBase, st); });
      }
      emptyHint.hidden = ohneStriche || striche.length > 0 || !!aktStrich || gesperrt;
    }

    function zeichneLive() {
      var braucht = !!(aktStrich || (lassoPath && lassoPath.length > 1) || (selIndices.length && selBox));
      if (!braucht) {
        if (cvLive.width > 1) { setLiveTransform(); ctxLive.clearRect(0, 0, LOG_W, logH()); }
        return;
      }
      ensureLive();
      var h = logH();
      setLiveTransform();
      ctxLive.clearRect(0, 0, LOG_W, h);
      if (aktStrich) renderStrich(ctxLive, aktStrich);
      if (lassoPath && lassoPath.length > 1) {
        ctxLive.save();
        ctxLive.beginPath();
        ctxLive.moveTo(lassoPath[0][0], lassoPath[0][1]);
        for (var li = 1; li < lassoPath.length; li++) ctxLive.lineTo(lassoPath[li][0], lassoPath[li][1]);
        ctxLive.closePath();
        ctxLive.fillStyle = 'rgba(29, 78, 216, 0.08)';
        ctxLive.fill();
        ctxLive.strokeStyle = '#1d4ed8';
        ctxLive.lineWidth = 1.6;
        ctxLive.setLineDash([5, 4]);
        ctxLive.stroke();
        ctxLive.restore();
      }
      if (selIndices.length && selBox) {
        var dx = lassoDrag ? lassoDrag.dx : 0, dy = lassoDrag ? lassoDrag.dy : 0;
        if (lassoDrag) {
          ctxLive.save();
          ctxLive.translate(dx, dy);
          selIndices.forEach(function (idx) { if (striche[idx] && striche[idx].t === 'h') renderStrich(ctxLive, striche[idx]); });
          selIndices.forEach(function (idx) { if (striche[idx] && striche[idx].t !== 'h') renderStrich(ctxLive, striche[idx]); });
          ctxLive.restore();
        }
        var bx = selBox.x0 + dx, by = selBox.y0 + dy, bw = selBox.x1 - selBox.x0, bh = selBox.y1 - selBox.y0;
        ctxLive.save();
        ctxLive.fillStyle = 'rgba(29, 78, 216, 0.06)';
        ctxLive.fillRect(bx, by, bw, bh);
        ctxLive.strokeStyle = '#1d4ed8';
        ctxLive.lineWidth = 1.5;
        ctxLive.setLineDash([5, 4]);
        ctxLive.strokeRect(bx, by, bw, bh);
        ctxLive.setLineDash([]);
        ctxLive.fillStyle = '#ffffff';
        [[bx, by], [bx + bw, by], [bx, by + bh], [bx + bw, by + bh]].forEach(function (c) {
          ctxLive.beginPath(); ctxLive.arc(c[0], c[1], 3.3, 0, Math.PI * 2); ctxLive.fill(); ctxLive.stroke();
        });
        ctxLive.restore();
      }
    }
    /* ---------- Zeichenfeld: Rückgängig, Druck-Markierung, Speichern und Laden ---------- */
    /* O(1) Zero-Allocation-Undo durch unveränderliche Strich-Objekte (keine GC-Pausen nach vielen Rechenzeilen) */
    function cloneStriche() { return striche.slice(); }
    function merkeUndo() {
      undoStack.push(cloneStriche());
      if (undoStack.length > 35) undoStack.shift();
      redoStack = [];
    }
    function doUndo() {
      if (gesperrt || !undoStack.length) return;
      clearSelection(false);
      redoStack.push(cloneStriche());
      striche = undoStack.pop();
      zeichneBase(false); schreibeDaten(); updateUI(); showToast('Rückgängig');
    }
    function doRedo() {
      if (gesperrt || !redoStack.length) return;
      clearSelection(false);
      undoStack.push(cloneStriche());
      striche = redoStack.pop();
      zeichneBase(false); schreibeDaten(); updateUI(); showToast('Wiederhergestellt');
    }

    function syncPdfFlags() {
      if (imLeerdruck) {
        if (istAutoText) { stage.classList.add('no-pdf'); ta.classList.remove('no-pdf'); }
        else { stage.classList.remove('no-pdf'); ta.classList.add('no-pdf'); }
        return;
      }
      /* Ausgefüllt gedruckt wird nur, was genutzt wurde (Stift, Getipptes oder beides), egal welcher Modus gerade
         sichtbar ist; ein leeres Rechenblatt druckt nichts, eine leere Schreibaufgabe (data-keys) ihre Schreiblinien. */
      var hatZeich = striche.length > 0, hatText = ta.value.trim().length > 0;
      stage.classList.toggle('no-pdf', !hatZeich);
      ta.classList.toggle('no-pdf', !(hatText || (!hatZeich && istAutoText)));
    }

    /* O(1) inkrementelles Live-Zeichnen: Canvas-Status einmal beim Ansetzen vorbereiten, in pointermove nur noch 1 Segment ziehen */
    var liveBaseSize = 2.1;
    function zeichneLiveStart(st) {
      ensureLive();
      var h = logH();
      setLiveTransform();
      ctxLive.clearRect(0, 0, LOG_W, h);
      var cfg = TOOLS[st.t] || TOOLS.k;
      var col = (FARBEN[st.c] || FARBEN[0]).hex;
      liveBaseSize = cfg.sizes[st.s != null ? st.s : 1] || cfg.sizes[1];
      livePrevW = st.t === 'f' ? fuellerBreite(st.p, 0, liveBaseSize, null) : liveBaseSize;
      if (st.t === 'h') { renderStrich(ctxLive, st); return; }
      ctxLive.fillStyle = col;
      ctxLive.strokeStyle = col;
      ctxLive.lineCap = 'round';
      ctxLive.lineJoin = 'round';
      ctxLive.globalAlpha = st.t === 'p' ? 0.72 : cfg.a;
      ctxLive.lineWidth = livePrevW;
      ctxLive.beginPath();
      ctxLive.arc(st.p[0][0], st.p[0][1], Math.max(1.15, liveBaseSize * 0.54), 0, Math.PI * 2);
      ctxLive.fill();
    }
    function zeichneLiveSeg(st) {
      if (st.t === 'h') { zeichneLive(); return; }
      var pts = st.p, n = pts.length;
      if (n < 2) return;
      var a = pts[n - 2], b = pts[n - 1];
      if (st.t === 'f') {
        var nw = fuellerBreite(pts, n - 1, liveBaseSize, livePrevW);
        ctxLive.lineWidth = ((livePrevW != null ? livePrevW : nw) + nw) * 0.5;
        livePrevW = nw;
      }
      ctxLive.beginPath();
      ctxLive.moveTo(a[0], a[1]);
      ctxLive.lineTo(b[0], b[1]);
      ctxLive.stroke();
    }

    function neuCodieren() {   /* nach höherer Glättungsstufe (pruefeSpeicher): still, das auslösende Feld meldet 'input' */
      if (!striche.length) return;
      inp.value = lastWritten = codiere(striche, logH(), bg, TOL[tolStufe]);
    }
    function schreibeDatenJetzt() {
      istDirty = false;
      var val = codiere(striche, logH(), bg, TOL[tolStufe]);
      if (val === inp.value && val === lastWritten) { syncPdfFlags(); return; }
      lastWritten = val;
      inp.value = val;
      pruefeSpeicher(showToast);
      /* Nur 'input' feuern (nicht doppelt 'input' + 'change'): 95-speichern.js lauscht auf 'input', vermeidet doppelten Seiten-Scan */
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      syncPdfFlags();
    }
    function schreibeDaten(sofort) {
      syncPdfFlags();
      if (sofort) { schreibeDatenJetzt(); return; }
      istDirty = true;
      planeGlobalSave();
    }

    function ladeDaten() {
      clearSelection(false);
      var dec = decodiere(inp.value, defBg);
      lastWritten = inp.value;
      hIdx = Math.max(0, HOEHEN.indexOf(dec.h));
      bg = dec.bg;
      striche = dec.s;
      undoStack = []; redoStack = [];
      if (!striche.length && ta.value.trim()) modus = 'text';
      else if (striche.length && !ta.value.trim()) modus = 'stift';
      else if (!striche.length && !ta.value.trim()) modus = defModus;
      zu = !HAT_TOUCH && !istAutoText && !offenGewollt && !striche.length && !ta.value.trim();
      zeichneBase(imLeerdruck);
      updateUI();
    }

    function updateUI() {
      var istStift = modus === 'stift';
      bStift.setAttribute('aria-pressed', istStift ? 'true' : 'false');
      bText.setAttribute('aria-pressed', istStift ? 'false' : 'true');
      bar.classList.toggle('is-text', !istStift);
      bUndo.hidden = !istStift; bRedo.hidden = !istStift;
      gM.hidden = !istStift; gR.hidden = !istStift;
      autoNote.hidden = !istStift || zu;
      aufBtn.hidden = !zu; bar.classList.toggle('zf-hide', zu);
      stage.classList.toggle('zf-hide', !istStift || zu);
      ta.classList.toggle('zf-hide', istStift || zu);
      bUndo.disabled = gesperrt || !undoStack.length;
      bRedo.disabled = gesperrt || !redoStack.length;
      toolBtns.forEach(function (tb) {
        var istAktiv = tb.id === 'pen' ? (PEN_IDS.indexOf(tool) >= 0) : (tool === tb.id);
        tb.el.setAttribute('aria-pressed', istAktiv ? 'true' : 'false');
        tb.el.disabled = gesperrt;
        tb.el.style.setProperty('--gn-col', tb.id === 'e' ? '#dc2626' : tb.id === 'l' ? '#1d4ed8' : FARBEN[farbe].hex);
        if (tb.id === 'pen') {
          if (tb.el.getAttribute('data-pen') !== activePen) {
            var svgEl = tb.el.querySelector('svg');
            if (svgEl) svgEl.outerHTML = SVG[activePen];
            tb.el.setAttribute('data-pen', activePen);
          }
          tb.el.title = TOOLS[activePen].label + ' (2. Klick für andere Stifte & Optionen)';
          tb.el.setAttribute('aria-label', TOOLS[activePen].label + ' (weitere Stifte im Menü)');
        }
        if (tb.id === 'e') tb.el.title = 'Radierer (' + (eraserMode === 'pixel' ? 'Pixelradierer' : 'Strichradierer') + ' – 2. Klick fürs Menü)';
      });
      var aktSz = tool === 'e' ? eraserSizeIdx : sizeIdx;
      szBtns.forEach(function (sb, idx) { sb.setAttribute('aria-pressed', tool !== 'l' && aktSz === idx ? 'true' : 'false'); sb.disabled = gesperrt || tool === 'l'; });
      favBtns.forEach(function (fb) { fb.el.setAttribute('aria-pressed', tool !== 'e' && tool !== 'l' && farbe === fb.id ? 'true' : 'false'); fb.el.disabled = gesperrt; });
      bMore.disabled = gesperrt; bBg.disabled = gesperrt; bPalm.disabled = gesperrt; bExp.disabled = gesperrt;
      bPalm.setAttribute('aria-pressed', penOnlyGlobal ? 'true' : 'false');
      bPalm.title = penOnlyGlobal ? 'Nur Stift aktiv: Finger verschiebt die Seite, Stift/Maus zeichnet' : 'Finger-Zeichnen aktiv (tippen für Nur Stift)';
      bStift.disabled = gesperrt && !striche.length && !!ta.value.trim();
      bText.disabled = gesperrt && !ta.value.trim() && !!striche.length;
      cvBase.classList.toggle('is-pen-only', penOnlyGlobal);
      cvBase.classList.toggle('is-eraser', tool === 'e' && !gesperrt);
      cvBase.classList.toggle('is-lasso', tool === 'l' && !gesperrt);
      cvBase.classList.toggle('is-draw', tool !== 'e' && tool !== 'l' && !gesperrt);
      cvBase.classList.toggle('is-locked', gesperrt);
      if (tool !== 'e' || gesperrt) ring.style.display = 'none';
      if (gesperrt) clearSelection(false);
      syncPdfFlags();
    }
    /* ---------- Zeichenfeld: Stift, Finger, Radierer und Lasso (iPad-sicher) ---------- */
    function toLog(e, cachedRect) {
      var r = cachedRect || cvBase.getBoundingClientRect();
      return [
        Math.max(0, Math.min(LOG_W, (e.clientX - r.left) * (LOG_W / (r.width || LOG_W)))),
        Math.max(0, Math.min(logH(), (e.clientY - r.top) * (logH() / (r.height || logH())))),
        (e.pointerType === 'pen' && e.pressure > 0) ? e.pressure : 0.5,
        performance.now()
      ];
    }

    function pruefeTouches(list) {
      var res = { stylus: false, palm: false };
      if (!list) return res;
      for (var i = 0; i < list.length; i++) {
        var t = list[i];
        if (t.touchType === 'stylus') res.stylus = true;
        else if ((t.radiusX || 0) > 24 || (t.radiusY || 0) > 24) res.palm = true;
      }
      return res;
    }

    /* Sperrt touch-action sofort auf 'none', sobald der Apple Pencil schwebt oder aufsetzt (+ 450 ms Nachlauf zwischen Buchstaben) */
    function sperreTouchFuerStift() {
      clearTimeout(penLockTimer);
      cvBase.classList.add('is-pen-active');
      penLockTimer = setTimeout(function () {
        if (aktiv === null) cvBase.classList.remove('is-pen-active');
      }, 450);
    }

    function moveRing(e, show, cachedRect) {
      if (!show || tool !== 'e' || gesperrt) { ring.style.display = 'none'; return; }
      var r = cachedRect || cvBase.getBoundingClientRect();
      var d = Math.max(8, curWidth() * 2 * ((r.width || LOG_W) / LOG_W));
      ring.style.display = 'block';
      ring.style.width = d + 'px'; ring.style.height = d + 'px';
      ring.style.left = (e.clientX - r.left) + 'px'; ring.style.top = (e.clientY - r.top) + 'px';
      ring.classList.toggle('is-stroke', eraserMode === 'stroke');
    }

    var lastErasePt = null;
    function radiereSegment(a, b) {
      var rad = curWidth();
      if (eraserMode === 'stroke') {
        var steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / Math.max(4, rad * 0.6)));
        var next = striche.filter(function (st) {
          for (var s = 0; s <= steps; s++) {
            var f = s / steps;
            if (trifftStrich(st, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, rad)) return false;
          }
          return true;
        });
        if (next.length !== striche.length) {
          if (!radierGeloescht) { merkeUndo(); radierGeloescht = true; }
          striche = next; zeichneBase(false);
        }
      } else {
        var out = [], any = false;
        striche.forEach(function (st) {
          var res = teileStrichPixel(st, a[0], a[1], b[0], b[1], rad);
          if (res.changed) any = true;
          res.parts.forEach(function (part) { out.push(part); });
        });
        if (any) {
          if (!radierGeloescht) { merkeUndo(); radierGeloescht = true; }
          striche = out; zeichneBase(false);
        }
      }
    }

    function planeGeradenSnap() {
      clearTimeout(holdTimer);
      if (!aktStrich || aktStrich.t !== 'h' || aktStrich.p.length < 4) return;
      holdTimer = setTimeout(function () {
        if (!aktStrich || aktStrich.t !== 'h') return;
        var a = aktStrich.p[0], b = aktStrich.p[aktStrich.p.length - 1];
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 24) return;
        var endY = Math.abs(b[1] - a[1]) < 14 ? a[1] : b[1];
        aktStrich.p = [a, [b[0], endY, b[2], b[3]]];
        snappedStraight = true;
        zeichneLive();
        showToast('Gerade Linie eingerastet');
      }, 340);
    }

    /* Verhindert iOS-Textlupe, Kontextmenü und Drag-Abbruch beim kurzen Innehalten mit dem Apple Pencil */
    ['contextmenu', 'selectstart', 'dragstart'].forEach(function (evName) {
      stage.addEventListener(evName, function (ev) { ev.preventDefault(); });
    });

    /* iPadOS Safari Handballen- & Stiftschutz: erkennt Apple Pencil UND großflächigen Handballen (radiusX/Y > 24)
       auf allen Touch-Punkten; ein einzelner schmaler Finger kann die Seite weiterhin vertikal scrollen */
    cvBase.addEventListener('touchstart', function (e) {
      if (gesperrt) return;
      var a = pruefeTouches(e.changedTouches), b = pruefeTouches(e.touches);
      if (a.stylus || b.stylus) {
        sperreTouchFuerStift();
        e.preventDefault();
        twoFingerStart = 0;
        return;
      }
      if (aktiv !== null || !penOnlyGlobal || a.palm || b.palm) {
        e.preventDefault();
        twoFingerStart = 0;
        return;
      }
      if (e.touches && e.touches.length === 2) twoFingerStart = performance.now();
    }, { passive: false });

    cvBase.addEventListener('touchmove', function (e) {
      if (gesperrt) return;
      var b = pruefeTouches(e.touches);
      if (b.stylus) sperreTouchFuerStift();
      if (aktiv !== null || !penOnlyGlobal || b.stylus || b.palm) e.preventDefault();
    }, { passive: false });

    cvBase.addEventListener('touchend', function (e) {
      if (twoFingerStart && e.touches.length === 0 && (performance.now() - twoFingerStart) < 260) {
        twoFingerStart = 0; doUndo();
      }
    });

    cvBase.addEventListener('pointerover', function (e) { if (e.pointerType === 'pen') sperreTouchFuerStift(); });
    cvBase.addEventListener('pointerenter', function (e) { if (e.pointerType === 'pen') sperreTouchFuerStift(); });

    function bindeWindowPointer(an) {
      if (an) {
        window.addEventListener('pointermove', onPointerMove, { passive: false });
        window.addEventListener('pointerup', endeZeichnen);
        window.addEventListener('pointercancel', endeZeichnen);
      } else {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', endeZeichnen);
        window.removeEventListener('pointercancel', endeZeichnen);
      }
    }

    function starteZeichnen(e) {
      if (gesperrt || e.button === 2) return;
      if (penOnlyGlobal && e.pointerType === 'touch') return;
      if (speicherVoll && DRAW_OK[tool] && e.button !== 5) {
        showToast('Speicherplatz für Handschrift voll – bitte Ergebnisse per Tastatur eintragen und Rechenwege als PDF sichern');
        return;
      }
      if (e.pointerType === 'pen') sperreTouchFuerStift();
      e.preventDefault();
      if (aktiv !== null) endeZeichnen({ pointerId: aktiv, clientX: e.clientX, clientY: e.clientY, pointerType: e.pointerType, pressure: 0.5 });
      if (hatOffenesPop) closeAllPopovers();
      /* Bewusst ohne setPointerCapture bei Stift/Touch (umgeht WebKit-Capture-Freeze bei gleichzeitigem Handballen-Kontakt) */
      if (e.pointerType === 'mouse') { try { cvBase.setPointerCapture(e.pointerId); } catch (err) { /* still */ } }
      aktiv = e.pointerId;
      globalAktivCount++;
      lastPenActivityMs = performance.now();
      bindeWindowPointer(true);
      cvRect = cvBase.getBoundingClientRect();
      var pt = toLog(e, cvRect);
      var nutztRadierer = tool === 'e' || e.button === 5;
      radierGeloescht = false; snappedStraight = false;
      if (nutztRadierer) {
        clearSelection(false);
        aktStrich = null; lastErasePt = pt; moveRing(e, true, cvRect); radiereSegment(pt, pt);
      } else if (tool === 'l') {
        aktStrich = null; lastErasePt = null;
        if (selBox && selIndices.length && pt[0] >= selBox.x0 - 10 && pt[0] <= selBox.x1 + 10 && pt[1] >= selBox.y0 - 10 && pt[1] <= selBox.y1 + 10) {
          lassoDrag = { sx: pt[0], sy: pt[1], dx: 0, dy: 0 };
          lassoAct.classList.remove('open');
          cvBase.classList.add('is-moving');
          var skip = {};
          selIndices.forEach(function (idx) { skip[idx] = 1; });
          zeichneBase(false, skip);
          zeichneLive();
        } else {
          clearSelection(false);
          lassoPath = [pt];
          zeichneLive();
        }
      } else {
        lastErasePt = null;
        aktStrich = { t: tool, c: farbe, s: sizeIdx, p: [pt] };
        emptyHint.hidden = true;
        zeichneLiveStart(aktStrich);
      }
    }

    cvBase.addEventListener('pointerdown', starteZeichnen);

    function onPointerMove(e) {
      if (aktiv !== e.pointerId || gesperrt) return;
      if (e.pointerType === 'pen') sperreTouchFuerStift();
      e.preventDefault();
      lastPenActivityMs = performance.now();
      if (tool === 'e') moveRing(e, true, cvRect);
      var raw = toLog(e, cvRect);
      if (lassoDrag) {
        var dx = raw[0] - lassoDrag.sx, dy = raw[1] - lassoDrag.sy;
        dx = Math.max(2 - selBox.x0, Math.min(LOG_W - 2 - selBox.x1, dx));
        dy = Math.max(2 - selBox.y0, Math.min(logH() - 2 - selBox.y1, dy));
        lassoDrag.dx = dx; lassoDrag.dy = dy;
        zeichneLive();
        return;
      }
      if (lassoPath) {
        var lp = lassoPath[lassoPath.length - 1];
        if (Math.hypot(raw[0] - lp[0], raw[1] - lp[1]) >= 2.2) {
          lassoPath.push(raw);
          zeichneLive();
        }
        return;
      }
      if (!aktStrich) {
        radiereSegment(lastErasePt || raw, raw);
        lastErasePt = raw;
        return;
      }
      if (snappedStraight) {
        var a = aktStrich.p[0], endY = Math.abs(raw[1] - a[1]) < 14 ? a[1] : raw[1];
        aktStrich.p = [a, [raw[0], endY, raw[2], raw[3]]];
        zeichneLive();
        return;
      }
      var last = aktStrich.p[aktStrich.p.length - 1];
      if (Math.hypot(raw[0] - last[0], raw[1] - last[1]) >= MIN_DIST) {
        aktStrich.p.push(raw);
        zeichneLiveSeg(aktStrich);
        if (aktStrich.t === 'h') planeGeradenSnap();
      }
    }

    /* Hover-Vorschau für Maus + automatische Selbstheilung, falls iOS mitten im Strich einmal pointercancel ausgelöst hat */
    cvBase.addEventListener('pointermove', function (e) {
      if (aktiv === null && !gesperrt && e.pointerType === 'pen' && (e.pressure > 0.02 || e.buttons === 1)) {
        starteZeichnen(e);
        return;
      }
      if (aktiv !== null) return;
      if (tool === 'e' && e.pointerType === 'mouse') moveRing(e, true);
      if (tool === 'l' && e.pointerType === 'mouse' && selBox && selIndices.length && !gesperrt) {
        var hp = toLog(e);
        var imFeld = hp[0] >= selBox.x0 - 10 && hp[0] <= selBox.x1 + 10 && hp[1] >= selBox.y0 - 10 && hp[1] <= selBox.y1 + 10;
        cvBase.classList.toggle('is-move', imFeld);
      }
    });

    function endeZeichnen(e) {
      if (aktiv !== e.pointerId) return;
      var rSnap = cvRect;
      aktiv = null; cvRect = null; lastErasePt = null; clearTimeout(holdTimer);
      globalAktivCount = Math.max(0, globalAktivCount - 1);
      lastPenActivityMs = performance.now();
      bindeWindowPointer(false);
      if (e.pointerType === 'pen') sperreTouchFuerStift();
      ring.style.display = 'none';   /* auf dem iPad sofort ausblenden (kein pointerleave) */
      if (e.pointerType === 'mouse') { try { cvBase.releasePointerCapture(e.pointerId); } catch (err) { /* still */ } }
      if (lassoDrag) {
        var dx = lassoDrag.dx, dy = lassoDrag.dy;
        lassoDrag = null;
        cvBase.classList.remove('is-moving');
        if (Math.hypot(dx, dy) >= 1) {
          merkeUndo();
          var movedMap = {};
          selIndices.forEach(function (idx) { movedMap[idx] = 1; });
          striche = striche.map(function (st, idx) {
            if (!movedMap[idx] || !st) return st;
            return { t: st.t, c: st.c, s: st.s, p: st.p.map(function (pt) { return [pt[0] + dx, pt[1] + dy, pt[2], pt[3]]; }) };
          });
          selBox = { x0: selBox.x0 + dx, y0: selBox.y0 + dy, x1: selBox.x1 + dx, y1: selBox.y1 + dy };
          zeichneBase(false); zeichneLive(); schreibeDaten(false);
        } else {
          zeichneBase(false); zeichneLive();
        }
        posLassoAct();
        updateUI();
        return;
      }
      if (lassoPath) {
        var poly = lassoPath;
        lassoPath = null;
        var minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
        poly.forEach(function (pt) {
          if (pt[0] < minX) minX = pt[0]; if (pt[1] < minY) minY = pt[1];
          if (pt[0] > maxX) maxX = pt[0]; if (pt[1] > maxY) maxY = pt[1];
        });
        var gefunden = [];
        if (Math.max(maxX - minX, maxY - minY) < 12) {
          for (var si = striche.length - 1; si >= 0; si--) {
            if (trifftStrich(striche[si], poly[0][0], poly[0][1], 10)) { gefunden.push(si); break; }
          }
        } else if (poly.length >= 3) {
          for (var sj = 0; sj < striche.length; sj++) {
            if (strichInPoly(striche[sj], poly)) gefunden.push(sj);
          }
        }
        if (gefunden.length) {
          selIndices = gefunden;
          selBox = berechneSelBox(striche, selIndices, logH());
          zeichneLive();
          posLassoAct();
          showToast(gefunden.length + (gefunden.length === 1 ? ' Strich' : ' Striche') + ' gewählt – zum Verschieben ziehen');
        } else {
          clearSelection(false);
        }
        updateUI();
        return;
      }
      if (aktStrich) {
        if (e.type !== 'pointercancel') {
          var endPt = toLog(e, rSnap);
          var lastP = aktStrich.p[aktStrich.p.length - 1];
          var dEnd = Math.hypot(endPt[0] - lastP[0], endPt[1] - lastP[1]);
          if (dEnd >= MIN_DIST && dEnd < 40 && !snappedStraight) aktStrich.p.push(endPt);
        }
        merkeUndo();
        var fert = aktStrich;
        striche.push(fert);
        aktStrich = null;
        if (cvLive.width > 1) { setLiveTransform(); ctxLive.clearRect(0, 0, LOG_W, logH()); }
        /* O(1) direkt auf Basis-Canvas stempeln statt alle alten Striche neu zu zeichnen (Marker liegt darunter -> voll neu) */
        if (fert.t === 'h') zeichneBase(false);
        else { resizeBase(); setBaseTransform(); renderStrich(ctxBase, fert); emptyHint.hidden = true; }
        schreibeDaten(false);
      } else if (radierGeloescht) {
        radierGeloescht = false;
        schreibeDaten(false);
      }
      bUndo.disabled = gesperrt || !undoStack.length;
      bRedo.disabled = gesperrt || !redoStack.length;
    }
    cvBase.addEventListener('pointerleave', function () { ring.style.display = 'none'; });

    ta.addEventListener('input', syncPdfFlags);
    inp.addEventListener('change', function () { if (inp.value !== lastWritten) ladeDaten(); });

    instObj = {
      ladeDaten: ladeDaten,
      updateUI: updateUI,
      parkeLive: parkeLive,
      hatLiveBedarf: function () { return !!(aktStrich || lassoPath || (selIndices.length && selBox)); },
      flush: function () { if (istDirty) schreibeDatenJetzt(); },
      closePop: function () { pop.classList.remove('open'); },
      leerdruck: function (an) {
        if (istDirty) schreibeDatenJetzt();
        clearSelection(false);
        parkeLive();
        closeAllPopovers();
        zeichneBase(an);
        syncPdfFlags();
      },
      neuCodieren: neuCodieren,
      aufklappen: function () { if (!striche.length && !ta.value.trim()) aufklappen(false); },
      svg: function () { return imLeerdruck ? zfKaroSvg(zfKaroReihen(ta)) : svgFuer(striche, logH(), bg); },
      druck: function () { if (modus === 'stift' && !zu) zeichneBase(imLeerdruck); }
    };
    instanzen.push(instObj);
    ladeDaten();
  }
  /* ---------- Zeichenfeld: Start, Sichern vor Verlassen, Abgabe, Druck und Leerdruck ---------- */
  ZF.felder.forEach(function (p) { baueFeld(p.ta); });

  /* Capture-Phase (true): ungespeicherte Striche stehen VOR 95-speichern.js / SCORM-Commit in input.zf-data */
  function flushAll() {
    clearTimeout(globalSaveTimer); globalSaveTimer = 0;
    instanzen.forEach(function (x) { x.flush(); });
  }
  ZF.flush = flushAll;
  /* A4-Druckvorschau: gedruckte Zeichenfelder als Vektorgrafik (Leerdruck: 5-mm-Karo), Sichtbarkeit nur nach .no-pdf */
  ZF.a4 = function (c) {
    $$('.zf-stage[data-zf]', c).forEach(function (st) {
      var x = instanzen[+st.getAttribute('data-zf')], box = st.querySelector('.zf-cbox');
      if (x && box) box.innerHTML = x.svg();
      if (imLeerdruck) st.classList.add('zf-leer');
    });
    $$('.zf-hide', c).forEach(function (n) { n.classList.remove('zf-hide'); });
  };
  window.addEventListener('pagehide', flushAll, true);
  window.addEventListener('beforeunload', flushAll, true);
  window.addEventListener('beforeprint', function () { flushAll(); druckKontrast = true; instanzen.forEach(function (x) { x.druck(); }); }, true);
  window.addEventListener('afterprint', function () { druckKontrast = false; instanzen.forEach(function (x) { x.druck(); }); });
  /* blur (z. B. Split View am iPad) bei sichtbarer Seite: erst nach der Schreibpause speichern, nie mitten im Strich */
  window.addEventListener('blur', function () { if (document.visibilityState === 'hidden') flushAll(); else planeGlobalSave(); }, true);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flushAll(); }, true);
  document.addEventListener('click', function (e) {
    if (e.target && e.target.closest && e.target.closest('#subBtn, #unsubBtn, #pdfBtn, #blankBtn, .paper-druck, #tglSol, #stepnav, #saveAlarm, .btn-pruefen, .btn-zurueck')) {
      flushAll();
    }
  }, true);
  /* Ein Stift (z. B. Grafiktablett am PC) klappt alle leeren, eingeklappten Rechenblätter auf */
  function stiftErkannt(e) {
    if (e.pointerType !== 'pen' || HAT_TOUCH) return;
    HAT_TOUCH = true;
    instanzen.forEach(function (x) { x.aufklappen(); });
  }
  document.addEventListener('pointerover', stiftErkannt, true);
  document.addEventListener('pointerdown', stiftErkannt, true);
  document.addEventListener('kern-wiederhergestellt', function () { instanzen.forEach(function (x) { x.ladeDaten(); }); });
  document.addEventListener('abgabe', function (e) {
    flushAll();
    gesperrt = !!(e && e.detail && e.detail.an);
    closeAllPopovers();
    instanzen.forEach(function (x) { x.updateUI(); });
  }, true);
  document.addEventListener('leerdruck', function (e) {
    flushAll();
    imLeerdruck = !!(e && e.detail && e.detail.an);
    if (imLeerdruck) calcCtrl.toggle(false);
    instanzen.forEach(function (x) { x.leerdruck(imLeerdruck); });
  }, true);
  })();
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
                    'Deine Abgabe kommt als PDF-Datei mit Antworten und Lösungsvorschlägen. Mit deinen Notizen später noch einmal: <button type="button" class="btn alt" id="subPdf">Abgabe als PDF speichern</button> ' +
                    'Aus Versehen abgegeben? Deine Lehrkraft kann die Abgabe zurücknehmen.';
      mn.insertBefore(m, mn.firstChild);
      $('#subPdf').addEventListener('click', pdfAbgabe);   /* 85c */
    }
    try { document.dispatchEvent(new CustomEvent('abgabe', { detail: { an: true } })); } catch (e) { /* still */ }
  }
  /* Abgeben erst ab der Bestehensgrenze (Entscheidung der Lehrkraft vom 17.12.2026). Der Knopf bleibt sichtbar, aber blass
     (ampel() ruft abgabeSperre bei jeder Änderung); ein Klick öffnet den Abgabe-Dialog ohne "Endgültig abgeben" und erklärt,
     was fehlt. */
  function abgabeSperre(ok, sc, pm) {
    var b = $('#subBtn'); if (!b) return;
    b.classList.toggle('unter-grenze', !ok);
    if (ok) { b.removeAttribute('aria-disabled'); b.removeAttribute('title'); }
    else { b.setAttribute('aria-disabled', 'true'); b.title = 'Abgeben ab ' + pm + ' % (jetzt ' + Math.floor(sc) + ' %)'; }
  }
  /* Abgabe-Dialog: Beide Lernpfade bestehen (Einsteiger + Prüfung oder Prüfung + Profi). Offen im Prüfungsniveau ist immer
     ein Hinweis wert; Einsteiger- und Profiniveau sind freiwillig, sobald die Bestehensgrenze erreicht ist. Darunter ist
     Abgeben gesperrt, und jede offene Aufgabe bringt noch Punkte. */
  function openSub() {
    var req = [], opt = 0, unchecked = [], ohneErg = [], offen = [], sc = pageScore(), pm = passMark(), gruen = sc >= pm, kopf = $('#subT');
    tasks.forEach(function (t, i) {
      if (wertungOf(t) === 'uebung' || !isTaskActiveInPfad(t, i)) return;
      var tt = ((t.querySelector('.tt') || {}).textContent || 'Aufgabe').trim();
      if (fieldsOf(t).some(function (f) { return f.hasAttribute('data-score') && f.value.trim() && scoreOf(f) === null; })) unchecked.push(tt);
      if (isDone(t) === false && fieldsOf(t).some(function (f) { return istZfDaten(f) && f.value; })) ohneErg.push(tt);
      if (isDone(t) !== false) return;
      offen.push(tt);
      if (levelOf(t) === 'core' || (!gruen && levelOf(t) === 'foundation')) req.push(tt); else opt++;
    });
    $('#subModal').classList.toggle('gesperrt', !gruen);
    if (kopf) { if (!kopf.hasAttribute('data-text')) kopf.setAttribute('data-text', kopf.textContent); kopf.textContent = gruen ? kopf.getAttribute('data-text') : 'Abgeben geht noch nicht'; }
    if (!gruen) {
      $('#subOpen').textContent = 'Du hast ' + Math.floor(sc) + ' % erreicht. Abgeben kannst du ab ' + pm + ' %.';
      $('#subOpt').textContent = (offen.length ? 'Noch offen: ' + offen.join(', ') + '. ' : '') +
                                 (unchecked.length ? 'Noch nicht auf "Prüfen" geklickt: ' + unchecked.join(', ') + '. ' : '') +
                                 (ohneErg.length ? 'Ergebnis noch nicht per Tastatur eingetragen: ' + ohneErg.join(', ') + '. ' : '') +
                                 'Bearbeite offene Aufgaben oder verbessere deine Antworten. Jede richtige Antwort bringt Punkte.';
      dlgAuf($('#subModal'));
      setTimeout(function () { $('#subCancel').focus(); }, 30);
      return;
    }
    $('#subOpen').textContent = (req.length ? 'Noch nicht bearbeitet (zählt 0 Punkte): ' + req.join(', ') + '. ' : '') +
                                (unchecked.length ? 'Noch nicht auf "Prüfen" geklickt (zählt 0 Punkte): ' + unchecked.join(', ') + '. ' : '') +
                                (ohneErg.length ? 'Rechenblatt beschrieben, aber Ergebnis noch nicht per Tastatur eingetragen (zählt 0 Punkte): ' + ohneErg.join(', ') : '');
    $('#subOpt').textContent = !opt ? '' : 'Bestehensgrenze erreicht. Noch offen (freiwillig): ' + opt + (opt === 1 ? ' Aufgabe' : ' Aufgaben');
    dlgAuf($('#subModal'));
    setTimeout(function () { $('#subCancel').focus(); }, 30);
  }
  function closeSub() { dlgZu($('#subModal')); }
  function doSubmit() {
    closeSub();
    if (submitted || pageScore() < passMark()) return;   /* unter der Bestehensgrenze gesperrt (abgabeSperre) */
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
    setTimeout(pdfAbgabe, 300);   /* PDF-Datei der Abgabe (85c) */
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
                         '<table><thead><tr><th>Schritt</th><th>Aufgabe</th><th>Stand</th><th>Punkte</th></tr></thead><tbody>' + rows + '</tbody></table>'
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
    nav.id = 'chnav'; nav.className = 'no-pdf'; nav.setAttribute('aria-label', 'Schritte'); nav.setAttribute('role', 'tablist');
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
      var h2 = ch.querySelector('h2'), rawT = ch.getAttribute('data-reiter') || (h2 ? h2.textContent.replace(/^\s*\d+(\.\d+)?\s*[·.:–-]\s*/, '').trim() : 'Schritt');
      if (rawT.length > 34) rawT = rawT.slice(0, 32).replace(/\s+\S*$/, '') + '…';
      pane.setAttribute('data-ch-title', rawT);
      chPanes.push(pane);
    });
    /* Letzter Reiter: Übersicht & Abgabe */
    var resPane = document.createElement('section');
    resPane.className = 'ch ch-pane ch-result no-pdf';
    resPane.setAttribute('data-ch-title', 'Übersicht & Abgabe');
    resPane.innerHTML = '<div class="h2" role="heading" aria-level="2">' + (chPanes.length + 1) + ' · Übersicht &amp; Abgabe</div>' +
                        '<p class="lead">Hier siehst du den Stand aller Schritte. Ein Klick auf eine Aufgabe springt direkt zum passenden Schritt.</p>' +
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
      bk.type = 'button'; bk.className = 'btn alt'; bk.textContent = 'Zurück';   /* immer nur Zurück/Weiter, nie Titel (wie 97-schritte.js) */
      nx.type = 'button'; nx.className = 'btn'; nx.textContent = 'Weiter';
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
    $$('main .paper').forEach(function (el) {   /* ohne den Link "Diese Aufgabe … drucken" */
      var k = el.cloneNode(true); $$('.paper-druck', k).forEach(function (a) { a.remove(); });
      var t = k.textContent.replace(/^Auf Papier:\s*/i, '').trim(); if (t) mats[t.slice(0, 60)] = 1; });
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
      else { b.style.minWidth = Math.min(60, Math.max(16, Math.max.apply(null, o.map(function (x) { return x.length; }).concat([0])) * 1.9)) + 'mm'; b.style.setProperty('--pbw', b.style.minWidth); }   /* Breite nach der längsten Option (wie in den Druckfassungen); --pbw für Tabellenzellen */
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
    if (tb && !$('.druckkopf')) tb.insertAdjacentElement('afterend', pm);   /* das Druck-Schriftfeld (83-kopf.js) hat Klasse und Datum schon */
    $('#nameOut').textContent = ''; kopfName();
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
    $('#nameOut').textContent = blankKeep.name; kopfName();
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
  /* ---------- A4-Druckvorschau: Auswahl und Bedienung (Knopf "PDF / Drucken", oben im Dialog die Wahl "Meine Bearbeitung | Leeres Arbeitsblatt") ---------- */
  /* Grundlage: erprobte Vorschau aus PuG BW3, verallgemeinert für Kapitel, Schritte und Seiten ohne Gliederung, Lernpfade,
     Hausaufgaben und Felder auf Maßlinien. Modus "leer" (Leerdruck) oder "aus" (ausgefüllt: Eingaben, nach der Abgabe Punkte und
     Lösungsvorschlag). Die Blätter baut 84-a4-seiten.js. Einstellung je Seite:
     <meta name="leerdruck" content="alle|lehrkraft"> (Standard alle: "Leeres Arbeitsblatt" auch für Schülerinnen und Schüler, sonst nur im
     Lehrkraft-Modus). #blankBtn bleibt unsichtbar in der Seite (Einstieg für seite-pruefen.py und Tests). */
  function metaWert(name, std) { var m = document.querySelector('meta[name="' + name + '"]'); return m && m.content ? m.content.trim().toLowerCase() : std; }
  var LEERDRUCK_FUER_ALLE = metaWert('leerdruck', 'alle') !== 'lehrkraft';
  /* <meta name="bewertung" content="aus">: Seite ohne Punkte (analoges Arbeitsblatt): keine Punkte an den Aufgaben und auf den Blättern, kein Abgeben */
  var OHNE_BEWERTUNG = metaWert('bewertung', 'an') === 'aus';
  if (OHNE_BEWERTUNG) document.body.classList.add('ohne-bewertung');
  var a4 = { el: null, modus: 'leer', umfang: 'alles', secs: [], aus: {}, lv: { foundation: true, core: true, challenge: true }, pf: {}, nurHa: false, nurTask: null,
             neueSeite: false, fs: '9pt', sol: false, zoom: 0.72, zweiAuf: false, brueche: {}, sum: '' };

  /* Auswahl auf die Seite legen (.blank-skip) und zählen; apply = false nur zählen.
     a4.nurTask (Link im Kasten "Auf Papier"): nur diese eine Aufgabe, ohne Infomaterial; Niveaus, Lernpfade und Schritte zählen dann nicht */
  function a4Auswahl(apply) {
    $$('.blank-skip').forEach(function (n) { n.classList.remove('blank-skip'); });
    var nur = a4.nurTask, secs = a4.secs, onlyHa = a4.nurHa, withInfo = !nur && a4.umfang !== 'aufgaben', withTasks = a4.umfang !== 'info';
    if (apply) secs.forEach(function (s, i) { if (nur ? !s.el.contains(nur) : a4.aus[i]) s.el.classList.add('blank-skip'); });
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
      if (nur ? t !== nur : !(withTasks && inSec && a4.lv[levelOf(t)] && inPf && inHa)) { if (apply) t.classList.add('blank-skip'); return; }
      tCnt++;
      mSum += parseMin(t.getAttribute('data-min'));
      if (slotOfTask[i] && isTaskActiveInPfad(t, i)) pSum += (maxPSlot[slotOfTask[i]] || 0);
    });
    if (apply) $$('main .level').forEach(function (lv) { if (!$$('.task:not(.blank-skip)', lv).length) lv.classList.add('blank-skip'); });
    if (!mSum && !nur) {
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
    if (a4.nurTask) html += a4Box('Umfang', a4Chk('data-a4', 'nur', 'Nur ' + esc(a4TaskName(a4.nurTask)), true));
    else html += a4Box('Umfang', ['alles|Alles', 'aufgaben|Nur Aufgaben', 'info|Nur Infomaterial'].map(function (x) {
      var p = x.split('|'); return '<label class="a4v-chk"><input type="radio" name="a4vUmfang" value="' + p[0] + '"' + (p[0] === a4.umfang ? ' checked' : '') + '> <span>' + p[1] + '</span></label>';
    }).join('') + (hasHa ? a4Chk('data-a4', 'ha', 'Nur Hausaufgaben', false) : ''));
    if (a4.secs.length > 1 && !a4.nurTask) html += a4Box('Schritte', a4.secs.map(function (s, i) { return a4Chk('data-a4sec', i, esc(s.label), !a4.aus[i]); }).join(''));
    if (!a4.nurTask) html += a4Box('Niveaus', a4Chk('data-a4lv', 'foundation', 'Einsteigerniveau', a4.lv.foundation) + a4Chk('data-a4lv', 'core', 'Prüfungsniveau', a4.lv.core) +
                  a4Chk('data-a4lv', 'challenge', 'Profiniveau', a4.lv.challenge));
    var pfade = [];
    Object.keys(pfadGroups).forEach(function (g) { pfadGroups[g].order.forEach(function (z) { pfade.push(a4Chk('data-a4pf', g + ':' + z, esc(pfadGroups[g].titles[z] || (g + ':' + z)), a4.pf[g + ':' + z] !== false)); }); });
    if (pfade.length && !a4.nurTask) html += a4Box('Lernpfade', pfade.join(''));
    html += a4Box('Layout', a4Chk('data-a4', 'neu', 'Jeder Schritt auf neuer Seite', a4.neueSeite) + a4Chk('data-a4', 'zwei', '2 Seiten pro Blatt (A4 quer)' + ($('main .mst') ? ' – Zeichnungen dann nicht im Maßstab' : ''), a4.zweiAuf) +
                  (lk ? a4Chk('data-a4', 'sol', 'Mit Lösungsvorschlag (Lehrkraft)', a4.sol) : '') +
                  '<div class="a4v-fs">' + ['9pt|9 pt', '10pt|10 pt', '11pt|11 pt'].map(function (x) { var p = x.split('|'); return '<button type="button" data-fs="' + p[0] + '"' + (p[0] === a4.fs ? ' class="on"' : '') + '>' + p[1] + '</button>'; }).join('') + '</div>');
    html += '<p class="a4v-tipp"><b>Tipp:</b> Mit der Maus auf einen Block zeigen und <b>✂ Neue Seite ab hier</b> klicken, um selbst umzubrechen. ' +
            'Auf dem iPad im Druckfenster oben auf <b>Teilen</b> und dann <b>In Dateien sichern</b> tippen.</p>';
    ov.innerHTML = '<div class="a4v-top"><h2 id="a4vT">Druckvorschau (A4)</h2>' + a4ArtHtml() + '<span class="a4v-count" id="a4vCount" role="status">Seiten werden berechnet …</span>' +
      '<div class="a4v-zoom">' + ['0.55|55 %', '0.72|72 %', '0.92|92 %'].map(function (x) { var p = x.split('|'); return '<button type="button" data-z="' + p[0] + '"' + (+p[0] === a4.zoom ? ' class="on"' : '') + '>' + p[1] + '</button>'; }).join('') + '</div>' +
      '<div class="a4v-top-right">' + '<button type="button" class="a4v-btn reset" id="a4vResetBrk">Eigene Umbrüche zurücksetzen</button>' +
      '<button type="button" class="a4v-btn pdf" id="a4vPdfBtn">PDF-Datei speichern</button>' +
      '<button type="button" class="a4v-btn print" id="a4vPrintBtn">Jetzt drucken</button><button type="button" class="a4v-btn close" id="a4vCloseBtn">Schließen</button></div></div>' +
      '<div class="a4v-main"><aside class="a4v-side">' + html + '</aside><div class="a4v-canvas" id="a4vCanvas"></div></div>';
    document.body.appendChild(ov);
    $('.a4v-side', ov).addEventListener('change', function (ev) {
      var t = ev.target, a = t.getAttribute('data-a4');
      if (a === 'nur') { var m = a4.modus; a4Schliessen(); a4Oeffnen(m); return; }   /* Haken weg: wieder die ganze Auswahl */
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
    $$('.a4v-art button', ov).forEach(function (b) {   /* Meine Bearbeitung | Leeres Arbeitsblatt: Vorschau neu öffnen */
      b.addEventListener('click', function () { var m = b.getAttribute('data-art'); if (m === a4.modus) return; a4Schliessen(); a4Oeffnen(m, a4.nurTask); var n = $('.a4v-art [data-art="' + m + '"]'); if (n) n.focus(); });
    });
    $('#a4vResetBrk', ov).addEventListener('click', function () { a4.brueche = {}; a4Rendern(); });
    $('#a4vCloseBtn', ov).addEventListener('click', a4Schliessen);
    $('#a4vPrintBtn', ov).addEventListener('click', a4Drucken);
    $('#a4vPdfBtn', ov).addEventListener('click', pdfVorschauKnopf);   /* 85c */
    ov.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') a4Schliessen(); });
    return ov;
  }
  function a4ArtHtml() {
    var leer = LEERDRUCK_FUER_ALLE || document.body.classList.contains('solOpen') || a4.modus === 'leer';
    if (!leer) return '';
    return '<span class="a4v-art" role="group" aria-label="Was drucken?">' + [['aus', 'Meine Bearbeitung'], ['leer', 'Leeres Arbeitsblatt']].map(function (x) {
      return '<button type="button" data-art="' + x[0] + '" aria-pressed="' + (a4.modus === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</span>';
  }
  function a4Zoom() {
    if (!a4.el) return;
    $$('.a4-shell', a4.el).forEach(function (sh) {
      var pg = sh.querySelector('.a4-page');
      pg.style.transform = 'scale(' + a4.zoom + ')'; sh.style.width = (210 * a4.zoom) + 'mm'; sh.style.height = (296.5 * a4.zoom) + 'mm';
    });
  }
  /* "Aufgabe 3.2" aus "Aufgabe 3.2 – Titel" (Titel bis zum Gedankenstrich) */
  function a4TaskName(t) { var tt = ((t.querySelector('.tt') || {}).textContent || '').replace(/\s+/g, ' ').trim(); return tt.split(/\s[–—-]\s/)[0] || 'diese Aufgabe'; }
  var a4Zurueck = null;
  /* nurTask (optional): nur diese Aufgabe (Link im Kasten "Auf Papier"); ohne Angabe die ganze Seite */
  function a4Oeffnen(modus, nurTask) {
    a4.modus = modus === 'aus' ? 'aus' : 'leer';
    a4.nurTask = nurTask && nurTask.nodeType === 1 ? nurTask : null;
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

  /* ---------- Kopf: ein Kopf für alle Seiten (Stil: 15-kopf.css) ----------
     Liest das Schriftfeld der Seite (.tb: Titel, Untertitel, Version, Logo, Felder mit <small>Beschriftung</small>) und baut daraus
     den Kopf am Bildschirm und das Schriftfeld für Druck und A4-Blätter. Die Knöpfe und Anzeigen der Vorlage (#tglSol, #tglTheme,
     #nameOut, #subBtn, #unsubBtn, #pdfBtn, #doneInfo, #resultInfo, #saveInfo) werden nur umgehängt, ihre IDs bleiben.
     Beruf, Ausbildungsjahr und Lernfeld · Blockwoche stehen in der Angaben-Zeile, alle anderen Felder (Hilfsmittel,
     Allgemeintoleranz, Norm …) in der Zusatzzeile. Ohne Felder (Kopf "kurz") gilt die Zeile im <small> über dem Titel. */
  var KOPF_BASIS = /^(Beruf|Ausbildungsjahr|Lernfeld|Klasse|Fach)\b/i;
  var KOPF_SVG = {
    person: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/></svg>'
  };
  /* Änderungsliste aus dem Kommentar VERSIONEN nach <title> (pflegt version.py, Skill baue-lernpaket):
     { liste: [{ v, datum, zeit, commit, text }] (neueste zuerst), verlauf: Link zum Verlauf der Datei auf GitHub oder '' }; null ohne Liste */
  function aenderungsliste() {
    var c = null, n = document.head ? document.head.firstChild : null;
    for (; n; n = n.nextSibling) if (n.nodeType === 8 && /^\s*VERSIONEN:/.test(n.data)) { c = n; break; }
    if (!c) return null;
    var z = c.data.split(/\r?\n/), m = /Verlauf:\s*(https:\/\/github\.com\/[^\s"'<>]+)/.exec(z[0]), liste = [];
    z.slice(1).forEach(function (s) {
      var e = /^V(\d+\.\d+) \| (\d{2}\.\d{2}\.\d{4})(?: (\d{2}:\d{2}))? \| Commit (\S+) \| (.*)$/.exec(s.trim());
      if (e) liste.push({ v: e[1], datum: e[2], zeit: e[3] || '', commit: e[4], text: e[5] });
    });
    return { liste: liste, verlauf: m ? m[1] : '' };
  }
  /* Name im Druck-Schriftfeld: wie #nameOut, ohne Platzhalter "–" (leer beim leeren Arbeitsblatt) */
  function kopfName() {
    var z = $('.druckkopf .dk-name .dk-linie'), n = (($('#nameOut') || {}).textContent || '').trim();
    if (z) z.textContent = n === '–' ? '' : n;
  }
  (function kopfBauen() {
    var hb = $('header.titleblock'), tb = hb && $('.tb', hb), nm = tb && $('.name', tb);
    if (!hb || !tb || !nm || $('.kopf', hb)) return;
    function rein(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
    var h1 = $('h1', nm), unter = $(':scope > p', nm), ver = $('.ver', nm), logo = $('.logo', nm), sm = $(':scope > small', nm);
    var basis = [], zusatz = [];
    [].forEach.call(tb.children, function (d) {
      if (d === nm || d.classList.contains('who')) return;
      var s = $(':scope > small', d); if (!s) return;
      var l = rein(s.textContent), v = d.cloneNode(true); v.removeChild(v.querySelector(':scope > small'));
      var html = v.innerHTML.trim(); if (!rein(v.textContent)) return;
      if (KOPF_BASIS.test(l)) basis.push(html); else zusatz.push('<b>' + esc(l) + ':</b> ' + html);
    });
    if (!basis.length && sm) {   /* Kopf "kurz": "Ethik · 10. Klasse · Schule" */
      var t = rein(sm.textContent.replace(ver ? ver.textContent : '', ''));
      if (t && !/^Benennung$/i.test(t)) basis = t.split(/\s+·\s+/).map(esc);
    }
    var span = function (a) { return a.map(function (x) { return '<span>' + x + '</span>'; }).join(''); };
    var titelHtml = h1 ? h1.innerHTML : esc(document.title), vText = ver ? rein(ver.textContent) : '';
    var lsrc = logo ? logo.getAttribute('src') : (typeof SCHUL_LOGO === 'string' ? SCHUL_LOGO : '');
    var k = document.createElement('div'); k.className = 'kopf';
    k.innerHTML = (lsrc ? '<img class="logo" src="' + lsrc + '" alt="' + esc(logo ? logo.getAttribute('alt') || '' : 'Logo der Schule') + '">' : '') +
      '<h1>' + titelHtml + '</h1>' + (unter ? '<p class="unter">' + unter.innerHTML + '</p>' : '') +
      '<div class="ecke"><span class="lk-chip">Lehrkraft-Modus</span></div><span class="ver">' + esc(vText) + '</span>' +
      (basis.length || zusatz.length ? '<details class="angaben"><summary class="rund" title="Angaben">' + KOPF_SVG.info + '<span class="vh">Angaben zur Seite</span></summary>' +
        (basis.length ? '<p class="meta">' + span(basis) + '</p>' : '') + (zusatz.length ? '<p class="meta zusatz">' + span(zusatz) + '</p>' : '') + '</details>' : '');
    var ecke = $('.ecke', k);
    /* Flyover an der Version: Datum (und Uhrzeit) der letzten Änderung */
    var al = aenderungsliste(), neu = al && al.liste[0], vDatum = ver ? ver.getAttribute('data-datum') || '' : '';
    if (neu && 'V' + neu.v !== vText) neu = null;   /* Liste passt nicht zur Anzeige: nur das Datum der Anzeige */
    if (neu || vDatum) $(':scope > .ver', k).title = 'Letzte Änderung: ' + (neu ? neu.datum + (neu.zeit ? ', ' + neu.zeit + ' Uhr' : '') : vDatum);
    ['#tglSol', '#tglTheme'].forEach(function (id) { var b = $(id); if (b) { b.classList.add('rund'); ecke.appendChild(b); } });
    var L = document.createElement('div'); L.className = 'leiste';
    var wer = document.createElement('span'); wer.className = 'wer'; wer.innerHTML = KOPF_SVG.person; L.appendChild(wer);
    var no = $('#nameOut'); if (no) wer.appendChild(no);
    ['#subBtn', '#unsubBtn', '#pdfBtn'].forEach(function (id) { var b = $(id); if (b) L.appendChild(b); });
    var st = document.createElement('span'); st.className = 'stand'; L.appendChild(st);
    ['#doneInfo', '#resultInfo', '#saveInfo'].forEach(function (id) { var x = $(id); if (x) st.appendChild(x); });
    var who = $('.who', tb); if (who && !$('#nameOut', who)) who.remove();
    var D = document.createElement('div'); D.className = 'druckkopf'; D.setAttribute('aria-hidden', 'true');
    D.innerHTML = '<div class="dk-titel">' + (vText ? '<span class="v">' + esc(vText) + '</span>' : '') + '<span class="h">' + esc(rein(h1 ? h1.textContent : document.title)) + '</span>' +
        (unter ? '<span class="u">' + esc(rein(unter.textContent)) + '</span>' : '') + '</div>' +
      '<div class="dk-name who"><small>Name</small><span class="dk-linie"></span></div>' +
      '<div class="dk-k"><small>Klasse</small><span class="dk-linie"></span></div><div class="dk-d"><small>Datum</small><span class="dk-linie"></span></div>' +
      '<div class="dk-meta">' + (basis.length ? '<span>' + basis.join(' · ') + '</span>' : '') + (zusatz.length ? '<span>' + zusatz.join(' · ') + '</span>' : '') + '</div>';
    hb.insertBefore(k, hb.firstChild); hb.insertBefore(L, k.nextSibling); hb.appendChild(D);
    hb.classList.add('kopf-an');
    kopfName();
    /* Angaben: am PC offen, am Handy hinter ⓘ */
    var dd = $('details.angaben', k), mq = window.matchMedia ? window.matchMedia('(min-width:701px)') : null;
    function angaben() { if (dd && mq) dd.open = mq.matches; }
    angaben(); if (mq) { if (mq.addEventListener) mq.addEventListener('change', angaben); else if (mq.addListener) mq.addListener(angaben); }
  })();
  /* ---------- A4-Druckvorschau: Blätter bauen, umbrechen und drucken ---------- */
  /* Ablauf: Auswahl anwenden, Seite wie beim Leerdruck vorbereiten (leerVorbereiten), Blöcke kopieren, alles wiederherstellen,
     Blöcke messen und auf A4-Blätter verteilen. Gedruckt wird in einem eigenen Fenster nur mit den Blättern (kein Abschneiden
     im Rahmen der Lernplattform, kein beforeunload im Lernpaket); ist es gesperrt, im selben Fenster (body.a4-printing). */
  var A4_WEG = 'script, style, .pruef, .pager, .screen-only, .no-pdf:not(.sf-mini), .sf-szene, .phasebar, .ph-btn, .ph-time, .tools, #subNote, .paper, #saveAlarm, ' +
               '.sol-note:not([data-has-note]), .zurueck-knopf, .pfad-wahl, .lk-cockpit, .lk-aenderungen, .lk-meta, .teacher, .blank-skip, .blank-opts, #chnav, #stepnav, .ch-result';
  var A4_HUELLE = 'section.ch, section.step, section.phase, .ch-pane, .ch-body';   /* nur Hülle: Inhalt einzeln umbrechen */
  var A4_KOPF = 'h2, h3, .chnum, .lesson, .goal, .lead, .phasebar, .phasehead';     /* bleibt beim Folgenden */
  /* opt: { sol: Lösungsvorschlag zeigen, lk: Lehrkraft-Teile zeigen, aus: Eingaben übernehmen, bewertet: Punkte zeigen } */
  function a4Kopie(node, opt) {
    var c = node.cloneNode(true), lc = node.querySelectorAll ? node.querySelectorAll('canvas') : [], F = 'input, select, textarea';
    var of = (node.matches && node.matches(F) ? [node] : []).concat(node.querySelectorAll ? $$(F, node) : []), cf = (c.matches && c.matches(F) ? [c] : []).concat(c.querySelectorAll ? $$(F, c) : []);
    var ofg = node.querySelectorAll ? $$('figure', node) : [];   /* Abbildungen, die die Seite schon in eine Zeile setzt (Flex, Raster): nicht neu gruppieren */
    (c.querySelectorAll ? $$('figure', c) : []).forEach(function (f, i) { var p = ofg[i] && ofg[i].parentElement; if (p && /flex|grid/.test(getComputedStyle(p).display)) f.classList.add('a4-inreihe'); });
    mstReihen(node, c);   /* 84b: maßstabsgetreue Zeichnung nie in einer schmalen Spalte */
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
      if (cv.closest('.zf-cbox')) return;   /* Zeichenfelder druckt zfA4 als Vektorgrafik */
      try { var img = document.createElement('img'); img.src = lc[i].toDataURL('image/png'); img.className = cv.className; img.style.cssText = cv.style.cssText; img.style.maxWidth = '100%'; img.alt = ''; cv.replaceWith(img); } catch (e) { /* fremdes Bild: leer */ }
    });
    $$(A4_WEG, c).forEach(function (n) { n.remove(); });
    $$('.sf-mini', c).forEach(function (n) { n.classList.remove('no-pdf'); });
    if (!opt.aus) $$('.sol-note', c).forEach(function (n) { n.remove(); });   /* eigene Notizen nur in „Meine Bearbeitung“ */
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
    zfA4(c);
    a4Bilder(c);
    return c;
  }
  /* Bilder der Seite kleiner setzen (55-a4-vorschau.css), nie mit Feldern oder Zeichenfeld darauf; Bilder nebeneinander zusammenfassen */
  var A4_BILD = 'figure.a4-bild, img.a4-bild';
  function a4Bilder(c) {
    if (!c.querySelectorAll) return;
    (c.matches('figure') ? [c] : []).concat($$('figure', c)).forEach(function (f) {
      if (f.querySelector('img, svg') && !mstIn(f) && !f.querySelector('input, select, textarea, .zf-stage, .zf-cbox, [style*="absolute"]') && !(f.parentElement && f.parentElement.closest('table, .zf-stage'))) f.classList.add('a4-bild');
    });
    if (c.tagName === 'IMG' && !mstIn(c)) c.classList.add('a4-bild');
    var eltern = [];
    $$(A4_BILD, c).forEach(function (f) { if (f.parentElement && eltern.indexOf(f.parentElement) < 0) eltern.push(f.parentElement); });
    eltern.forEach(function (p) {
      var lauf = [], fertig = function () {
        for (var i = 0; i + 1 < lauf.length; i += 3) {
          var stueck = lauf.slice(i, i + 3), w = document.createElement('div');
          w.className = 'a4-bildreihe'; stueck[0].parentNode.insertBefore(w, stueck[0]); stueck.forEach(function (x) { w.appendChild(x); });
        }
        lauf = [];
      };
      [].slice.call(p.childNodes).forEach(function (n) {
        if (n.nodeType !== 1 && !/\S/.test(n.textContent)) return;
        if (n.nodeType === 1 && n.matches(A4_BILD) && !n.classList.contains('a4-inreihe')) lauf.push(n); else fertig();
      });
      fertig();
    });
  }
  /* aufeinanderfolgende Blöcke, die nur ein Bild sind (Abbildungen im Material): höchstens 3 nebeneinander */
  function a4BildEinheiten(units) {
    var istBild = function (u) { return !!(u && u.el.matches && u.el.matches(A4_BILD)); };
    for (var i = 0; i < units.length; i++) {
      if (!istBild(units[i])) continue;
      var n = 1;
      while (n < 3 && istBild(units[i + n]) && !units[i + n].neueSeite) n++;
      if (n < 2) continue;
      var w = document.createElement('div');
      w.className = 'a4-bildreihe';
      units.slice(i, i + n).forEach(function (u) { w.appendChild(u.el); });
      units.splice(i, n, { id: units[i].id, titel: units[i].titel, el: w, neueSeite: units[i].neueSeite, teilbar: false });
    }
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
          if (intro.children.length) {
            if ([].every.call(intro.children, function (k) { return k.matches('.tag, .sf-tag'); })) intro.classList.add('a4-nurkopf');   /* nur Etikett: ohne Rahmen über der Aufgabe */
            units.push({ id: id + '-k', titel: titel, el: a4Kopie(intro, opt), mitNaechstem: true });
          }
          [].forEach.call(ch.children, function (k, ki) { if (k.matches('.task, .level') || k.querySelector('.task')) a4Einheiten({ children: [k] }, titel, id + '-' + ki, units, opt); });
          return;
        }
        a4Einheiten(ch, titel, id, units, opt);
        return;
      }
      if (ch.matches('section.level, div.level')) {
        /* Niveau klein in die Titelzeile der ersten Aufgabe (spart eine Zeile); beginnt das Niveau nicht mit einer Aufgabe: eigenes Etikett davor */
        var h2 = ch.querySelector(':scope > h2'), cls = ch.classList.contains('foundation') ? 'lv-f' : ch.classList.contains('challenge') ? 'lv-p' : 'lv-c', drin = !h2;
        [].forEach.call(ch.children, function (k, ki) {
          if (k === h2) return;
          var vor = units.length;
          a4Einheiten({ children: [k] }, titel, id + '-' + ki, units, opt);
          if (drin || units.length === vor) return;
          drin = true;
          var u0 = units[vor].el, tt = u0.matches && u0.matches('.task') ? u0.querySelector(':scope > .tt') : null, lv = document.createElement(tt ? 'span' : 'div');
          lv.className = (tt ? 'lv-mini ' : 'lv-pill ') + cls; lv.textContent = h2.textContent.trim();
          if (tt) tt.appendChild(lv); else units.splice(vor, 0, { id: id + '-lv', titel: titel, el: lv, mitNaechstem: true });
        });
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
      a4BildEinheiten(units);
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
        if (t.scrollWidth > sbB.clientWidth + 1) t.style.zoom = Math.max(0.6, (sbB.clientWidth - 2) / t.scrollWidth).toFixed(3);   /* bei 6,5 pt noch zu breit: als Ganzes verkleinern */
      });
      sbB.removeChild(w);
    };
    var gap = parseFloat(getComputedStyle(sbB).rowGap) || 10, avail = sbB.clientHeight - 2, alle = [], kopfH = 0;
    function passend(x, p) {   /* verkleinern, bis es passt (die Höhe ändert sich nicht genau im Verhältnis): nachmessen */
      if (mstIn(x.el)) return;   /* maßstabsgetreue Zeichnung (84b): nie verkleinern */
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
        if (teile.length > 1) schmal(x.el);   /* Teilstücke einer geteilten Tabelle können breiter sein als das Ganze */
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
      /* Blatt mit dem Druck-Schriftfeld (83-kopf.js): keine Kopfzeile darüber, das Schriftfeld hat Titel und Name schon */
      var mitSf = pg.items.some(function (u) { return u.el.querySelector && u.el.querySelector('.druckkopf'); });
      sheet.innerHTML = mitSf ? '' : kopfHtml(pg.titel, pg.items.some(function (u) { return u.el.matches('.who') || u.el.querySelector('.who'); }));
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
    mstBlaetter(canvas);   /* 84b: schmaler Rand für breite Zeichnungen */
    if (a4.fertig) { var fertig = a4.fertig; a4.fertig = null; setTimeout(fertig, 50); }   /* Abgabe-PDF (85c): Blätter stehen */
  }
  /* Drucken: eigenes Fenster nur mit den Blättern (Stile der Seite mitnehmen), sonst im selben Fenster */
  function a4Drucken() {
    var canvas = $('#a4vCanvas', a4.el); if (!canvas) return;
    var w = null; try { w = window.open('', '_blank'); } catch (e) { w = null; }
    if (!w) { a4DruckHier(); return; }
    /* '<' + 'link …' und '</' + 'head>', '</' + 'body>' getrennt: bauen.py und sync-vorlage.py lesen <link rel="stylesheet" href> in einer
       Seite mit eingebettetem Kern sonst als Verweis, und Bauskripte, die vor dem Ende von body einsetzen, träfen sonst diese Stelle im Script */
    var stile = $$('link[rel~="stylesheet"], style').map(function (s) { return s.tagName === 'LINK' ? '<' + 'link rel="stylesheet" href="' + esc(s.href) + '">' : '<style>' + s.textContent + '</style>'; }).join('\n');
    var blaetter = $$('.a4-shell', canvas).map(function (sh) {   /* ohne die Zoom-Maße der Vorschau, sonst schneidet der Druck die Blätter ab */
      var k = sh.cloneNode(true), pg = k.querySelector('.a4-page');
      k.style.width = ''; k.style.height = '';
      if (pg) pg.style.transform = '';
      $$('.a4-cut', k).forEach(function (x) { x.remove(); });
      return k.outerHTML;
    });
    if (a4.zweiAuf) { var paare = []; for (var i = 0; i < blaetter.length; i += 2) paare.push('<div class="a4-paar">' + blaetter[i] + (blaetter[i + 1] || '') + '</div>'); blaetter = paare; }
    w.document.open();   /* Titel wie der Name der PDF-Datei (85c): "Als PDF speichern" schlägt ihn vor */
    w.document.write('<!doctype html><html lang="de"><head><meta charset="utf-8"><base href="' + esc(document.baseURI || location.href) + '"><title>' + esc(pdfGrundname()) + '</title>' + stile +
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

  /* ---------- Maßstabsgetreue Zeichnungen auf Papier (data-massstab) ---------- */
  /* Vorlage, auf der auf Papier gezeichnet, gemessen oder von der übertragen wird:
       <svg viewBox="0 0 600 600" data-massstab="1:1" data-einheiten-je-mm="4" …>
     data-massstab: Maßstab der Zeichnung wie im Aufgabentext oder Schriftfeld (1:1, 2:1, 1:2 …).
     data-einheiten-je-mm: viewBox-Einheiten (bei <img>: Pixel der Breite) je Millimeter am Bauteil; ohne Angabe 1.
     Gedruckt (A4-Vorschau, Leeres Arbeitsblatt, Link "Diese Aufgabe drucken", PDF-Datei, Druckdialog) genau so breit:
       Breite in mm = viewBox-Breite ÷ Einheiten je mm × Maßstab (2:1 = doppelt so groß wie das Bauteil).
     Nie verkleinert; breiter als die Satzbreite: mittig in den Rand, das Blatt bekommt 10 mm Rand (bis 190 mm Breite).
     data-massstab="ohne": Abbildung bewusst ohne Maßstab (Handskizze, Raumbild); seite-pruefen.py fragt dann nicht nach. */
  var MST_MAX_MM = 190;
  function mstZahl(s) { return parseFloat(String(s).replace(',', '.')); }
  function mstBreite(el) {
    var m = /^\s*(\d+(?:[.,]\d+)?)\s*:\s*(\d+(?:[.,]\d+)?)\s*$/.exec(el.getAttribute('data-massstab') || '');
    if (!m) return 0;
    var e = mstZahl(el.getAttribute('data-einheiten-je-mm') || '1') || 1, w = 0;
    if (el.tagName.toLowerCase() === 'svg') {
      var vb = (el.getAttribute('viewBox') || '').trim().split(/[\s,]+/);
      w = vb.length === 4 ? mstZahl(vb[2]) : mstZahl(el.getAttribute('width') || 0);
    } else w = mstZahl(el.getAttribute('width') || 0) || el.naturalWidth;
    return w > 0 ? w / e * mstZahl(m[1]) / mstZahl(m[2]) : 0;
  }
  /* Druckbreite als --mst-b an das Element (Stil in 50-druck-leerdruck.css und 55-a4-vorschau.css), Klasse .mst */
  function mstSetzen(r) {
    $$('[data-massstab]', r).forEach(function (el) {
      var b = mstBreite(el);
      if (b) { el.style.setProperty('--mst-b', b.toFixed(2) + 'mm'); el.classList.add('mst'); }
    });
  }
  mstSetzen(document);
  $$('img[data-massstab]').forEach(function (im) { if (!im.complete) im.addEventListener('load', function () { mstSetzen(im.parentNode); }); });   /* Breite erst nach dem Laden */
  function mstIn(el) { return !!(el && ((el.matches && el.matches('.mst')) || (el.querySelector && el.querySelector('.mst')))); }
  /* beim Kopieren für die Blätter (a4Kopie): steht die Zeichnung in einer Reihe der Seite (Flex, Raster), bekommt sie dort eine eigene
     volle Zeile, sonst wäre ihre Spalte schmaler als die Zeichnung */
  function mstReihen(node, c) {
    if (!node.querySelectorAll || !c.querySelectorAll) return;
    var k = (c.matches && c.matches('.mst') ? [c] : []).concat($$('.mst', c));
    (node.matches && node.matches('.mst') ? [node] : []).concat($$('.mst', node)).forEach(function (el, i) {
      for (var a = el, b = k[i]; b && a !== node && a.parentElement && b.parentElement; a = a.parentElement, b = b.parentElement) {
        var d = getComputedStyle(a.parentElement).display;
        if (/flex/.test(d)) { b.parentElement.style.setProperty('flex-wrap', 'wrap', 'important'); b.style.setProperty('flex', '0 0 100%', 'important'); b.style.setProperty('max-width', 'none', 'important'); }
        else if (/grid/.test(d)) b.style.setProperty('grid-column', '1 / -1', 'important');
      }
    });
  }
  /* nach dem Setzen der Blätter: Blatt mit einer Zeichnung breiter als der Satzspiegel bekommt den schmalen Rand;
     ragt eine Zeichnung trotzdem seitlich hinaus (enger Kasten), rückt sie auf die Mitte des Satzspiegels */
  function mstBlaetter(canvas) {
    $$('.a4-page', canvas).forEach(function (pg) {
      var body = pg.querySelector('.a4-body'), pr = pg.getBoundingClientRect();
      if (!body || !pr.width) return;
      var f = 210 / pr.width, bodyMm = body.getBoundingClientRect().width * f;
      if ($$('.mst', body).some(function (el) { return mstZahl(el.style.getPropertyValue('--mst-b')) > bodyMm + 0.5; })) pg.classList.add('a4-schmal');
      var bb = body.getBoundingClientRect();
      $$('.mst', body).forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.left >= bb.left - 0.5 && r.right <= bb.right + 0.5) return;
        var dx = ((bb.left + bb.width / 2) - (r.left + r.width / 2)) * f;
        el.style.setProperty('transform', 'translateX(calc(-50% + ' + dx.toFixed(2) + 'mm))', 'important');
      });
    });
  }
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
  /* ---------- PDF-Datei: nach der Abgabe von selbst, sonst mit "PDF-Datei speichern" in der Druckvorschau ---------- */
  /* Nach "Endgültig abgeben" baut die Seite die Blätter der Druckvorschau ("Meine Bearbeitung": Antworten, Punkte, Lösungsvorschlag,
     Notizen) mit Standard-Einstellungen, schreibt daraus eine PDF-Datei und lädt sie herunter. Am Tablet (Teilen möglich) bietet
     ein Dialog "Teilen / In Dateien sichern" an, weil der Browser Teilen nur direkt nach einem Tippen erlaubt.
     Liegt der Download-Ordner im Ordner, den der Cloud-Speicher der Schule abgleicht, landet die Datei ohne weiteren Schritt dort. */
  var pdfLauf = null;
  function pdfRein(t) {   /* für Dateinamen: Umlaute ersetzen, nur Buchstaben, Ziffern, "-" und "_" */
    return String(t || '').replace(/\s+/g, ' ').replace(/[ÄÖÜäöüß]/g, function (c) { return { 'Ä': 'Ae', 'Ö': 'Oe', 'Ü': 'Ue', 'ä': 'ae', 'ö': 'oe', 'ü': 'ue', 'ß': 'ss' }[c]; })
                          .replace(/[^\w\- ]+/g, ' ').trim().replace(/\s+/g, '_');
  }
  function pdfMeta(n) { var m = $('meta[name="' + n + '"]'); return m ? (m.getAttribute('content') || '').trim() : ''; }
  /* Grundname aus dem Steckbrief: Klasse_Fach_Kapitel, z. B. MGF10_LF2-FT_Kegelrollenbahn-04-Schnittgeschwindigkeit.
     Kapitel = Ordnername; mit Nummer: Reihe, Nummer zweistellig (sortiert richtig), Wörter danach, bis es 12 Zeichen sind.
     Klasse "ALLE…" (für alle Klassen) fällt weg. Ohne Steckbrief die Überschrift wie früher. */
  function pdfGrundname() {
    var kap = pdfRein(pdfMeta('thema')), m = /^(.+?)-(\d+)(?:-(.*))?$/.exec(kap);
    if (m) {
      var w = (m[3] || '').split('-').filter(Boolean), kurz = '';
      while (w.length && kurz.length < 12) kurz += (kurz ? '-' : '') + w.shift();
      kap = m[1] + '-' + (m[2].length < 2 ? '0' : '') + m[2] + (kurz ? '-' + kurz : '');
    } else if (kap.length > 40) kap = kap.slice(0, 41).replace(/[-_][^-_]*$/, '');   /* an einer Wortgrenze kürzen */
    if (!kap) { var h1 = $('.tb h1'); return pdfRein(h1 ? h1.textContent : document.title).slice(0, 60) || 'Seite'; }
    var kl = pdfRein(pdfMeta('klasse'));
    if (/^ALLE/i.test(kl)) kl = '';
    return [kl, pdfRein(pdfMeta('fach')), kap].filter(Boolean).join('_');
  }
  function pdfDateiname() {
    var d = new Date(), z2 = function (n) { return ('0' + n).slice(-2); };
    var art = a4.modus === 'leer' ? 'Arbeitsblatt' : submitted ? 'Abgabe' : 'Bearbeitung';
    return pdfGrundname() + '_' + art + '_' + d.getFullYear() + '-' + z2(d.getMonth() + 1) + '-' + z2(d.getDate()) + '.pdf';
  }
  /* Blätter der offenen Druckvorschau als PDF; Ergebnis: Promise mit den Bytes */
  function pdfAusVorschau() {
    if (pdfLauf) return pdfLauf;
    var canvas = a4.el && $('#a4vCanvas', a4.el), blaetter = canvas ? $$('.a4-page', canvas) : [];
    if (!blaetter.length) return Promise.reject(new Error('keine Blätter'));
    var h1 = $('.tb h1'), doc = new PdfDatei((h1 ? h1.textContent : document.title).replace(/\s+/g, ' ').trim()), zaehler = $('#a4vCount', a4.el);
    var pause = function () { return new Promise(function (ok) { setTimeout(ok, 0); }); }, kette = Promise.resolve();
    a4.el.classList.add('pdf-bau');
    blaetter.forEach(function (b, i) {
      kette = kette.then(pause).then(function () { zaehler.textContent = 'PDF wird erstellt … Seite ' + (i + 1) + ' von ' + blaetter.length; return pdfBlatt(doc, b); });
    });
    var ende = function () { pdfLauf = null; if (a4.el) { a4.el.classList.remove('pdf-bau'); if (a4.el.classList.contains('open')) a4Rendern(); } };   /* neu bauen: ohne die Hilfselemente der Erfassung */
    pdfLauf = kette.then(function () { return doc.erzeugen(); }).then(function (u) { ende(); return u; }, function (e) { ende(); throw e; });
    return pdfLauf;
  }
  function pdfLaden(blob, name) {
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener'; a.style.display = 'none';
    document.body.appendChild(a); a.click(); a.parentNode.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 120000);
  }
  /* Ergebnis zeigen: am PC schon heruntergeladen, am Tablet Knopf zum Teilen; beide Male "Nochmal speichern" */
  function pdfAnbieten(u, name) {
    var blob = new Blob([u], { type: 'application/pdf' }), datei = null;
    try { datei = new File([blob], name, { type: 'application/pdf' }); } catch (e) { datei = null; }
    var teilen = false;
    try { teilen = !!(datei && navigator.share && navigator.canShare && navigator.canShare({ files: [datei] })); } catch (e) { teilen = false; }
    var tablet = teilen && window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (!tablet) pdfLaden(blob, name);
    var d = $('#pdfModal');
    if (!d) {
      d = document.createElement('dialog'); d.className = 'modal'; d.id = 'pdfModal'; d.setAttribute('aria-labelledby', 'pdfT');
      d.innerHTML = '<div class="modalBox"><h2 id="pdfT">PDF-Datei</h2><p id="pdfTxt"></p><p class="hint" id="pdfTipp"></p>' +
                    '<div class="btnrow"><button class="btn" type="button" id="pdfTeilen">Teilen / In Dateien sichern</button>' +
                    '<button class="btn alt" type="button" id="pdfNochmal">Nochmal herunterladen</button><button class="btn alt" type="button" id="pdfZu">Schließen</button></div></div>';
      document.body.appendChild(d);
      $('#pdfZu').addEventListener('click', function () { pdfDialogZu(); });
      d.addEventListener('cancel', function (ev) { ev.preventDefault(); pdfDialogZu(); });
    }
    $('#pdfTxt').innerHTML = (tablet ? 'Deine PDF-Datei ist fertig: <b>' : 'Deine PDF-Datei ist gespeichert (meist im Ordner <b>Downloads</b>): <b>') + esc(name) + '</b>';
    $('#pdfTipp').textContent = 'Lege sie in deinem Cloud-Speicher der Schule ab, dann hast du sie überall. ' +
                                (tablet ? 'Tippe auf „Teilen / In Dateien sichern“ und wähle dort den Ordner.' : 'Am besten im Ordner für dieses Fach.');
    $('#pdfTeilen').hidden = !teilen;
    $('#pdfTeilen').onclick = function () { navigator.share({ files: [datei], title: name }).catch(function () { /* abgebrochen */ }); };
    $('#pdfNochmal').onclick = function () { pdfLaden(blob, name); };
    dlgAuf(d);
    setTimeout(function () { (teilen && tablet ? $('#pdfTeilen') : $('#pdfZu')).focus(); }, 30);
  }
  function pdfDialogZu() {
    var d = $('#pdfModal'); if (!d) return;
    if (typeof d.showModal === 'function') { if (d.open) d.close(); } else d.hidden = true;
    if (!dlgOffen($('#pwModal')) && !dlgOffen($('#subModal')) && !(a4.el && a4.el.classList.contains('open'))) document.body.classList.remove('modalOpen');
  }
  function pdfFehler() {
    $('#saveInfo').textContent = 'Die PDF-Datei ließ sich nicht erstellen. Nimm „PDF / Drucken“ und dort „Als PDF speichern“.';
    $('#saveInfo').className = 'info bad';
  }
  /* Knopf "PDF-Datei speichern" in der Druckvorschau: mit den Einstellungen, die dort gewählt sind */
  function pdfVorschauKnopf() {
    pdfAusVorschau().then(function (u) { pdfAnbieten(u, pdfDateiname()); }, pdfFehler);
  }
  /* Abgabe-PDF mit Standard-Einstellungen (alles, alle Niveaus und Lernpfade, keine eigenen Umbrüche); die eigene Wahl
     in der Druckvorschau bleibt danach erhalten */
  function pdfAbgabe() {
    if (!submitted || pdfLauf) return;
    var alt = {}, std = { umfang: 'alles', aus: {}, lv: { foundation: true, core: true, challenge: true }, pf: {}, nurHa: false, neueSeite: false, zweiAuf: false, brueche: {}, sol: false, fs: '9pt' };
    Object.keys(std).forEach(function (k) { alt[k] = a4[k]; a4[k] = std[k]; });
    var zurueck = function () { Object.keys(alt).forEach(function (k) { a4[k] = alt[k]; }); };
    a4.fertig = function () {
      var name = pdfDateiname();
      pdfAusVorschau().then(function (u) { a4Schliessen(); zurueck(); pdfAnbieten(u, name); }, function () { a4Schliessen(); zurueck(); pdfFehler(); });
    };
    a4Oeffnen('aus');
    var z = $('#a4vCount', a4.el); if (z) z.textContent = 'PDF wird vorbereitet …';
  }
  /* ---------- Änderungsliste am Fuß der Seite (nur im Lehrkraft-Modus) ----------
     Aus dem Kommentar VERSIONEN (aenderungsliste() in 83-kopf.js): Version, Datum, Uhrzeit, Änderung und Commit, darüber ein
     Link zum Verlauf der Datei auf GitHub (öffnet sich nur mit Zugang zum Repository). Nicht im Druck, nicht im PDF. */
  (function aenderungenBauen() {
    var al = aenderungsliste(), mn = $('main');
    if (!al || !al.liste.length || !mn || $('#lkAenderungen')) return;
    var w = document.createElement('div');
    w.id = 'lkAenderungen'; w.className = 'wrap lk-aenderungen sol-only no-pdf';
    w.innerHTML = '<details open><summary>Änderungsliste (nur für Lehrkräfte)</summary>' +
      (al.verlauf ? '<p class="lk-verlauf"><a class="btn alt" href="' + esc(al.verlauf) + '" target="_blank" rel="noopener">Verlauf dieser Seite auf GitHub</a>' +
        '<small>öffnet sich nur mit Zugang zum Repository</small></p>' : '') +
      '<div class="lk-tabelle"><table><thead><tr><th>Version</th><th>Datum</th><th>Uhrzeit</th><th>Änderung</th><th>Commit</th></tr></thead><tbody>' +
      al.liste.map(function (e) {
        return '<tr><td>V' + esc(e.v) + '</td><td>' + esc(e.datum) + '</td><td>' + (e.zeit ? esc(e.zeit) : '–') + '</td><td>' + esc(e.text) +
          '</td><td><code>' + esc(e.commit) + '</code></td></tr>';
      }).join('') + '</tbody></table></div></details>';
    mn.insertAdjacentElement('afterend', w);
  })();

  /* ---------- Hell / Dunkel ---------- */
  function isDark() { return root.getAttribute('data-theme') === 'dark'; }
  /* Gespeicherte Wahl, sonst die Einstellung des Geräts (wie auf den meisten Websites) */
  try { var sv = localStorage.getItem('page-theme'); if (sv === 'dark' || sv === 'light') root.setAttribute('data-theme', sv); else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) root.setAttribute('data-theme', 'dark'); } catch (e) { /* ohne Speicher weiter */ }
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
    b.title = on ? 'Lehrkraft-Modus beenden' : 'Lehrkraft-Modus';   /* Symbolknopf: Schloss zu/offen (15-kopf.css) */
    var bl = b.querySelector('.vh'); if (bl) bl.textContent = b.title; else if (!b.querySelector('svg')) b.textContent = on ? 'Lehrkraft-Modus: Lösungen verbergen' : 'Lehrkraft-Modus: Lösungen zeigen';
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
  function saveNotesSoon() { clearTimeout(noteTimer); noteTimer = setTimeout(function () { noteTimer = null; saveNotesNow(); }, 800); }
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
  function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(function () { saveTimer = null; save(); }, 800); }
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
      al.querySelector('button').addEventListener('click', function () { a4Oeffnen('aus'); });   /* A4-Vorschau: mit Rechenwegen aus dem Rechenblatt */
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
  /* iPad: Beim App-Wechsel oder Sperren kommt oft nur visibilitychange, danach frieren Timer ein. Ausstehendes sofort speichern. */
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'hidden') return;
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; save(); }
    if (noteTimer) { clearTimeout(noteTimer); noteTimer = null; saveNotesNow(); }
  });
  window.addEventListener('beforeprint', beforePrint);
  window.addEventListener('afterprint', endBlank);
  /* Als PDF speichern: A4-Vorschau ausgefüllt; ohne Klick einer Person (seite-pruefen.py) gleich druckfertig im selben Fenster */
  $('#pdfBtn').addEventListener('click', function (e) { a4Oeffnen('aus'); if (!(e && e.isTrusted)) a4DruckBereit(); });
  /* Leeres Arbeitsblatt: A4-Vorschau; ohne Klick einer Person (seite-pruefen.py) gleich druckfertig im selben Fenster */
  $('#blankBtn').addEventListener('click', function (e) { a4Oeffnen('leer'); if (!(e && e.isTrusted)) a4DruckBereit(); });
  if (LEERDRUCK_FUER_ALLE) $('#blankBtn').classList.remove('sol-only');   /* Knopf "Leeres Arbeitsblatt" auch für Lernende */
  /* Kasten "Auf Papier" in einer Aufgabe: Link druckt nur diese Aufgabe als leeres A4-Arbeitsblatt (Rechte wie "Leeres Arbeitsblatt") */
  $$('main .paper').forEach(function (p) {
    var t = p.closest('.task');
    if (!t || tasks.indexOf(t) < 0 || p.querySelector('.paper-druck')) return;
    var a = document.createElement('a');
    a.href = '#'; a.className = 'paper-druck' + (LEERDRUCK_FUER_ALLE ? '' : ' sol-only');
    a.textContent = 'Diese Aufgabe als Arbeitsblatt drucken (A4)';
    a.addEventListener('click', function (e) { e.preventDefault(); a4Oeffnen('leer', t); });
    p.appendChild(a);
  });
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
      b.type = 'button'; b.className = 'pill'; b.setAttribute('data-nr', String(i + 1));   /* Reiter: Nummer und Titel; Nummer bleibt für <meta name="navigation" content="nummern"> */
      var kurz = t.length > 24 ? t.slice(0, 22).replace(/\s+\S*$/, '') + '…' : t;   /* gekürzt bei etwa 22 Zeichen, ganzer Titel im Tooltip */
      b.innerHTML = '<span class="nr">' + (i + 1) + '</span>' + (kurz ? '<span class="txt"> · ' + esc(kurz) + '</span>' : '');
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
