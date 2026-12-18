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
