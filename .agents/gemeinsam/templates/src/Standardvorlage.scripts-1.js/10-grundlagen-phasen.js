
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

