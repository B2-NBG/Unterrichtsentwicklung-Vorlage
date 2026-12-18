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

