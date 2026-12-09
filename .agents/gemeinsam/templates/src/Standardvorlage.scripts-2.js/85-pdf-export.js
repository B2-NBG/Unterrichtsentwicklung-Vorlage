  /* ---------- PDF-Export (nur Text; Bewertung und Lösungsvorschlag erst nach der Abgabe) ---------- */
  function slug(s) {
    s = String(s).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    if (s.length > 80) s = s.slice(0, 81).replace(/-[^-]*$/, '').slice(0, 80);
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function pdfTitle(h1) {
    var t = document.title.replace(/\s+/g, ' ').trim(), end = ' – ' + String(h1).replace(/\s+/g, ' ').trim();
    return t.length > end.length && t.slice(-end.length) === end ? t.slice(0, -end.length) : t;
  }
  function taskText(t) {
    var c = t.cloneNode(true), tt = c.querySelector('.tt'), o, k, i;
    if (tt) tt.remove();
    [].forEach.call(c.querySelectorAll('.lines, button, details.sol, .sol-only, .sol-note, .no-pdf, .feld-loes, .paper, .print-alt, svg, script, style'), function (n) { n.remove(); });
    o = [].filter.call(t.querySelectorAll('input, textarea, select'), function (f) { return !f.closest('.lines, details.sol, .sol-only, .sol-note, .no-pdf, .feld-loes, .print-alt'); });
    k = c.querySelectorAll('input, textarea, select');
    for (i = 0; i < k.length; i++) {
      var a = o[i], b = k[i], txt = '', v;
      if (a.tagName === 'TEXTAREA') { v = a.value.trim(); txt = '\n' + (v || '(leer)') + '\n'; }
      else if (a.tagName === 'SELECT') { txt = '[' + (a.value !== '' ? a.options[a.selectedIndex].text : '___') + ']'; }
      else if (a.type === 'checkbox' || a.type === 'radio') { txt = a.checked ? '(x) ' : '( ) '; var lb = b.closest('label'); if (lb) lb.insertAdjacentText('afterend', '\n'); }
      else if (a.type === 'hidden' || a.type === 'button' || a.type === 'submit') { txt = ''; }
      else { v = a.value.trim(); txt = '[' + (v || '___') + ']'; }
      b.replaceWith(document.createTextNode(txt));
    }
    return plain(c);
  }
  function plain(c) {
    [].forEach.call(c.querySelectorAll('br'), function (n) { n.replaceWith(document.createTextNode('\n')); });
    [].forEach.call(c.querySelectorAll('p, div, li, h2, h3, h4, tr, ol, ul, table'), function (n) { n.insertAdjacentText('afterend', '\n'); });
    return c.textContent.replace(/[ \t\r\f\v\u00a0]+/g, ' ').split('\n').map(function (s) { return s.trim(); }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function solText(t) {
    var s = t.querySelector('details.sol'); if (!s) return '';
    var c = s.cloneNode(true);
    [].forEach.call(c.querySelectorAll('summary, script, style, .no-pdf'), function (n) { n.remove(); });
    return plain(c);
  }
  function noteText(t) {
    var n = t.querySelector('.sol-note textarea.note-in');
    return n ? n.value.trim() : '';
  }
  var ttLaden = null;
  function ladeSchrift() {
    if (!ttLaden) ttLaden = PDFW.loadTT().catch(function () { PDFW.noTT(); return false; });
    return ttLaden;
  }
  function makePdf() {
    ladeSchrift().then(function (tt) {
      try { makePdfNow(); }
      catch (e) {
        if (!tt) { setTimeout(function () { throw e; }); return; }
        PDFW.noTT(); ttLaden = Promise.resolve(false);
        try { makePdfNow(); } catch (e2) { setTimeout(function () { throw e2; }); }
      }
    });
  }
  function makePdfNow() {
    var ML = 18, CW = 174, TOP = 24, BOT = 278, LH = 4.7;
    var GRAY = [.42, .46, .50], INK = [.11, .17, .23], RED = [.78, .20, .18], GREEN = [.12, .48, .29], LINE = [.72, .76, .80];
    var title = ($('.tb h1') || {}).textContent || document.title, sub = ($('.tb .name p') || {}).textContent || '', name = nameText();
    var doc = new PDFW.Doc({ info: { title: title, author: name, subject: sub } }), y = TOP;
    function fit(s, size, bold, w) { s = String(s); if (PDFW.width(s, size, bold) <= w) return s; while (s.length > 1 && PDFW.width(s + '...', size, bold) > w) s = s.slice(0, -1); return s + '...'; }
    function wrap(s, size, bold, maxW) {
      var out = [];
      String(s).split('\n').forEach(function (par) {
        if (!par.trim()) { out.push(''); return; }
        var line = '';
        par.split(/\s+/).forEach(function (w) {
          var t = line ? line + ' ' + w : w;
          if (PDFW.width(t, size, bold) <= maxW) { line = t; return; }
          if (line) { out.push(line); line = ''; }
          while (PDFW.width(w, size, bold) > maxW) { var k = w.length; while (k > 1 && PDFW.width(w.slice(0, k), size, bold) > maxW) k--; out.push(w.slice(0, k)); w = w.slice(k); }
          line = w;
        });
        out.push(line);
      });
      return out;
    }
    function ensure(h) { if (y + h > BOT) { doc.addPage(); y = TOP; } }
    function cell(x, cy, w, h, label, value, big) {
      doc.rect(x, cy, w, h, { stroke: INK, lw: .35 });
      doc.text(label, x + 2, cy + 3.6, 6.5, false, GRAY);
      if (!value) return;
      if (big || PDFW.width(value, 9.5, false) <= w - 4) { doc.text(fit(value, 9.5, !!big, w - 4), x + 2, cy + 8.6, 9.5, !!big, INK); return; }
      wrap(value, 8, false, w - 4).slice(0, 2).forEach(function (l, i) { doc.text(l, x + 2, cy + 6.9 + i * 3.1, 8, false, INK); });
    }
    var cells = [].slice.call(document.querySelectorAll('.tb > div:not(.name)')).map(function (d) {
      var s = d.querySelector('small'); return { l: s ? s.textContent : '', v: d.classList.contains('who') ? name : d.textContent.replace(s ? s.textContent : '', '').trim(), w: d.classList.contains('wide') };
    });
    doc.rect(ML, y, 116, 22, { stroke: INK, lw: .35 });
    doc.text('Benennung', ML + 2, y + 3.6, 6.5, false, GRAY);
    var vr = $('.tb .ver'), ver = vr ? vr.textContent.trim() : '';
    if (ver && vr.getAttribute('data-datum')) ver += ' · ' + vr.getAttribute('data-datum');
    if (ver) doc.text(ver, ML + 114 - PDFW.width(ver, 6.5, false), y + 3.6, 6.5, false, GRAY);
    doc.text(fit(title, 15, true, 112), ML + 2, y + 12.5, 15, true, INK);
    doc.text(fit(sub, 9, false, 112), ML + 2, y + 18.5, 9, false, GRAY);
    if ($('.tb.kurz')) {
      doc.rect(ML + 116, y, 58, 22, { stroke: INK, lw: .35 });
      doc.text('Name', ML + 118, y + 3.6, 6.5, false, GRAY);
      if (name) doc.text(fit(name, 11, true, 54), ML + 118, y + 12.5, 11, true, INK);
      y += 22;
      cells.forEach(function (c) { if (c.w) { cell(ML, y, 174, 11, c.l, c.v); y += 11; } });
      y += 5;
    } else {
      cells.forEach(function (c, i) {
        var pos = [[ML + 116, y, 58, 11], [ML + 116, y + 11, 58, 11], [ML, y + 22, 58, 11], [ML + 58, y + 22, 58, 11], [ML + 116, y + 22, 58, 11], [ML, y + 33, 174, 11]][i];
        if (pos) cell(pos[0], pos[1], pos[2], pos[3], c.l, c.v, i === 4);
      });
      y += 33 + (cells.length > 5 ? 11 : 0) + 5;
    }
    var d = new Date();
    doc.text('Erstellt am ' + ('0' + d.getDate()).slice(-2) + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + d.getFullYear(), ML, y, 8, false, GRAY);
    y += 7;
    var SOL = [.12, .37, .60];
    if (submitted) { doc.text($('#resultInfo').textContent, ML, y, 11, true, pageScore() >= passMark() ? GREEN : RED); y += 8; }
    function extra(el) {
      if (!submitted) return;
      var q = el.getAttribute('data-q'), qc = el.getAttribute('data-qc'), pq = el.getAttribute('data-ptsq'), st = solText(el);
      if (q || pq) {
        wrap('Bewertung: ' + (q && pq ? q + ' – ' + pq : q || pq), 9.5, true, CW - 4).forEach(function (l) {
          ensure(LH + 1); doc.text(l, ML + 2, y + 3.4, 9.5, true, qc === 'ok' ? GREEN : (qc === 'bad' || !q) ? RED : GRAY); y += LH;
        });
        y += 1;
      }
      if (st) {
        ensure(LH * 2); doc.text('Lösungsvorschlag:', ML + 2, y + 3.4, 9.5, true, SOL); y += LH;
        wrap(st, 9.5, false, CW - 8).forEach(function (l) { ensure(LH); if (l) doc.text(l, ML + 6, y + 3.4, 9.5, false, SOL); y += LH; });
      }
      var nt = noteText(el);
      if (nt) {
        ensure(LH * 2); doc.text('Meine Notizen:', ML + 2, y + 3.4, 9.5, true, INK); y += LH;
        wrap(nt, 9.5, false, CW - 8).forEach(function (l) { ensure(LH); if (l) doc.text(l, ML + 6, y + 3.4, 9.5, false, INK); y += LH; });
      }
    }
    [].forEach.call(document.querySelectorAll('main h2, main h3, main .task'), function (el) {
      if (el.closest('.answers, .print-alt, .ch-result, .result') || (el.tagName !== 'DIV' && el.closest('.task'))) return;
      if (el.tagName === 'DIV' && !isTaskActiveInPfad(el, tasks.indexOf(el)) && !isDone(el)) return;
      if (el.tagName !== 'DIV') {
        var hs = el.tagName === 'H2' ? 13 : 11.5, hl = wrap(el.textContent.trim(), hs, true, CW);
        ensure(hl.length * (hs * .5) + 8 + 22); y += 2;
        hl.forEach(function (l) { doc.text(l, ML, y + 4, hs, true, INK); y += hs * .5; });
        y += 2;
        var pm = el.closest('.phasehead') && el.closest('.phasehead').querySelector('.phmeta');
        if (pm) {
          var pt = [].map.call(pm.querySelectorAll('.chip'), function (c) { return c.textContent.trim(); }).join('  |  ');
          wrap(pt, 9.5, false, CW).forEach(function (l) { ensure(5); doc.text(l, ML, y + 3, 9.5, false, GRAY); y += 5; });
          y += 1;
        }
        return;
      }
      var tt = el.querySelector('.tt'), done = isDone(el), pt = el.getAttribute('data-pts'), tl = wrap((tt ? tt.textContent.trim() : 'Aufgabe') + (pt ? ' (' + pt + ')' : ''), 11, true, CW - 34);
      ensure(tl.length * 5 + 12 + 3 * LH);
      doc.rect(ML, y, CW, tl.length * 5 + 2.5, { fill: done === false ? [.98, .90, .90] : [.90, .93, .96] });
      tl.forEach(function (l, i) { doc.text(l, ML + 2, y + 4 + i * 5, 11, true, INK); });
      if (done !== null) doc.text(done ? 'bearbeitet' : 'nicht bearbeitet', ML + CW - 2 - PDFW.width(done ? 'bearbeitet' : 'nicht bearbeitet', 8, true), y + 4, 8, true, done ? GREEN : RED);
      y += tl.length * 5 + 5;
      if (done === false) {
        ensure(8); doc.text('Hier fehlt noch etwas: Diese Aufgabe wurde nicht bearbeitet.', ML + 2, y + 3, 10, true, RED); y += 10;
        if (submitted) { extra(el); y += 4; doc.line(ML, y - 2, ML + CW, y - 2, .2, LINE); }
        return;
      }
      wrap(taskText(el), 10, false, CW - 4).forEach(function (l) { ensure(LH); if (l) doc.text(l, ML + 2, y + 3.4, 10, false, INK); y += LH; });
      extra(el);
      y += 4; doc.line(ML, y - 2, ML + CW, y - 2, .2, LINE);
    });
    var n = doc.pages.length;
    doc.pages.forEach(function (_, i) {
      doc.cur = doc.pages[i];
      doc.text(fit(title, 8, false, 110), ML, 12, 8, false, GRAY);
      var nm = 'Name: ' + (name || '______________'); doc.text(nm, ML + CW - PDFW.width(nm, 8, false), 12, 8, false, GRAY);
      doc.line(ML, 14, ML + CW, 14, .2, LINE);
      var pg = 'Seite ' + (i + 1) + ' von ' + n; doc.text(pg, ML + CW - PDFW.width(pg, 8, false), 290, 8, false, GRAY);
    });
    var blob = new Blob([doc.build()], { type: 'application/pdf' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = (slug(pdfTitle(title)) || 'Ergebnis') + (name ? '_' + slug(name) : '') + '.pdf';
    document.body.appendChild(a); a.click();
    offlineDirty = false;
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

