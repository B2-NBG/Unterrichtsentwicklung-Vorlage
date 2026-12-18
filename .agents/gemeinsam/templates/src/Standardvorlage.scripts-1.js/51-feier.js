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

