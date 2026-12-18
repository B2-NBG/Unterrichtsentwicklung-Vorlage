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
