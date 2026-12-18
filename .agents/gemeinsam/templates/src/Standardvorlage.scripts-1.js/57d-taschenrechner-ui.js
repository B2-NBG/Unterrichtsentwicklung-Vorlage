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
