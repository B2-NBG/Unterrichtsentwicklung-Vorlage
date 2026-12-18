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
