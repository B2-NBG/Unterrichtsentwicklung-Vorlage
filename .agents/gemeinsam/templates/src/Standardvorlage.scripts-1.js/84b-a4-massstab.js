  /* ---------- Maßstabsgetreue Zeichnungen auf Papier (data-massstab) ---------- */
  /* Vorlage, auf der auf Papier gezeichnet, gemessen oder von der übertragen wird:
       <svg viewBox="0 0 600 600" data-massstab="1:1" data-einheiten-je-mm="4" …>
     data-massstab: Maßstab der Zeichnung wie im Aufgabentext oder Schriftfeld (1:1, 2:1, 1:2 …).
     data-einheiten-je-mm: viewBox-Einheiten (bei <img>: Pixel der Breite) je Millimeter am Bauteil; ohne Angabe 1.
     Gedruckt (A4-Vorschau, Leeres Arbeitsblatt, Link "Diese Aufgabe drucken", PDF-Datei, Druckdialog) genau so breit:
       Breite in mm = viewBox-Breite ÷ Einheiten je mm × Maßstab (2:1 = doppelt so groß wie das Bauteil).
     Nie verkleinert; breiter als die Satzbreite: mittig in den Rand, das Blatt bekommt 10 mm Rand (bis 190 mm Breite).
     data-massstab="ohne": Abbildung bewusst ohne Maßstab (Handskizze, Raumbild); seite-pruefen.py fragt dann nicht nach. */
  var MST_MAX_MM = 190;
  function mstZahl(s) { return parseFloat(String(s).replace(',', '.')); }
  function mstBreite(el) {
    var m = /^\s*(\d+(?:[.,]\d+)?)\s*:\s*(\d+(?:[.,]\d+)?)\s*$/.exec(el.getAttribute('data-massstab') || '');
    if (!m) return 0;
    var e = mstZahl(el.getAttribute('data-einheiten-je-mm') || '1') || 1, w = 0;
    if (el.tagName.toLowerCase() === 'svg') {
      var vb = (el.getAttribute('viewBox') || '').trim().split(/[\s,]+/);
      w = vb.length === 4 ? mstZahl(vb[2]) : mstZahl(el.getAttribute('width') || 0);
    } else w = mstZahl(el.getAttribute('width') || 0) || el.naturalWidth;
    return w > 0 ? w / e * mstZahl(m[1]) / mstZahl(m[2]) : 0;
  }
  /* Druckbreite als --mst-b an das Element (Stil in 50-druck-leerdruck.css und 55-a4-vorschau.css), Klasse .mst */
  function mstSetzen(r) {
    $$('[data-massstab]', r).forEach(function (el) {
      var b = mstBreite(el);
      if (b) { el.style.setProperty('--mst-b', b.toFixed(2) + 'mm'); el.classList.add('mst'); }
    });
  }
  mstSetzen(document);
  $$('img[data-massstab]').forEach(function (im) { if (!im.complete) im.addEventListener('load', function () { mstSetzen(im.parentNode); }); });   /* Breite erst nach dem Laden */
  function mstIn(el) { return !!(el && ((el.matches && el.matches('.mst')) || (el.querySelector && el.querySelector('.mst')))); }
  /* beim Kopieren für die Blätter (a4Kopie): steht die Zeichnung in einer Reihe der Seite (Flex, Raster), bekommt sie dort eine eigene
     volle Zeile, sonst wäre ihre Spalte schmaler als die Zeichnung */
  function mstReihen(node, c) {
    if (!node.querySelectorAll || !c.querySelectorAll) return;
    var k = (c.matches && c.matches('.mst') ? [c] : []).concat($$('.mst', c));
    (node.matches && node.matches('.mst') ? [node] : []).concat($$('.mst', node)).forEach(function (el, i) {
      for (var a = el, b = k[i]; b && a !== node && a.parentElement && b.parentElement; a = a.parentElement, b = b.parentElement) {
        var d = getComputedStyle(a.parentElement).display;
        if (/flex/.test(d)) { b.parentElement.style.setProperty('flex-wrap', 'wrap', 'important'); b.style.setProperty('flex', '0 0 100%', 'important'); b.style.setProperty('max-width', 'none', 'important'); }
        else if (/grid/.test(d)) b.style.setProperty('grid-column', '1 / -1', 'important');
      }
    });
  }
  /* nach dem Setzen der Blätter: Blatt mit einer Zeichnung breiter als der Satzspiegel bekommt den schmalen Rand;
     ragt eine Zeichnung trotzdem seitlich hinaus (enger Kasten), rückt sie auf die Mitte des Satzspiegels */
  function mstBlaetter(canvas) {
    $$('.a4-page', canvas).forEach(function (pg) {
      var body = pg.querySelector('.a4-body'), pr = pg.getBoundingClientRect();
      if (!body || !pr.width) return;
      var f = 210 / pr.width, bodyMm = body.getBoundingClientRect().width * f;
      if ($$('.mst', body).some(function (el) { return mstZahl(el.style.getPropertyValue('--mst-b')) > bodyMm + 0.5; })) pg.classList.add('a4-schmal');
      var bb = body.getBoundingClientRect();
      $$('.mst', body).forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.left >= bb.left - 0.5 && r.right <= bb.right + 0.5) return;
        var dx = ((bb.left + bb.width / 2) - (r.left + r.width / 2)) * f;
        el.style.setProperty('transform', 'translateX(calc(-50% + ' + dx.toFixed(2) + 'mm))', 'important');
      });
    });
  }
