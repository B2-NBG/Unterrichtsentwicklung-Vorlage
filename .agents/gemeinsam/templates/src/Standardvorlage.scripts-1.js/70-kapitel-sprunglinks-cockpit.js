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

