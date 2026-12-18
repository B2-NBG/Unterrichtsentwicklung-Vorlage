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

