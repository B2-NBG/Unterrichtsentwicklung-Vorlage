  /* ---------- A4-Druckvorschau: Blätter bauen, umbrechen und drucken ---------- */
  /* Ablauf: Auswahl anwenden, Seite wie beim Leerdruck vorbereiten (leerVorbereiten), Blöcke kopieren, alles wiederherstellen,
     Blöcke messen und auf A4-Blätter verteilen. Gedruckt wird in einem eigenen Fenster nur mit den Blättern (kein Abschneiden
     im Rahmen der Lernplattform, kein beforeunload im Lernpaket); ist es gesperrt, im selben Fenster (body.a4-printing). */
  var A4_WEG = 'script, style, .pruef, .pager, .screen-only, .no-pdf:not(.sf-mini), .sf-szene, .phasebar, .ph-btn, .ph-time, .tools, #subNote, .paper, #saveAlarm, ' +
               '.sol-note:not([data-has-note]), .zurueck-knopf, .pfad-wahl, .lk-cockpit, .lk-aenderungen, .lk-meta, .teacher, .blank-skip, .blank-opts, #chnav, #stepnav, .ch-result';
  var A4_HUELLE = 'section.ch, section.step, section.phase, .ch-pane, .ch-body';   /* nur Hülle: Inhalt einzeln umbrechen */
  var A4_KOPF = 'h2, h3, .chnum, .lesson, .goal, .lead, .phasebar, .phasehead';     /* bleibt beim Folgenden */
  /* opt: { sol: Lösungsvorschlag zeigen, lk: Lehrkraft-Teile zeigen, aus: Eingaben übernehmen, bewertet: Punkte zeigen } */
  function a4Kopie(node, opt) {
    var c = node.cloneNode(true), lc = node.querySelectorAll ? node.querySelectorAll('canvas') : [], F = 'input, select, textarea';
    var of = (node.matches && node.matches(F) ? [node] : []).concat(node.querySelectorAll ? $$(F, node) : []), cf = (c.matches && c.matches(F) ? [c] : []).concat(c.querySelectorAll ? $$(F, c) : []);
    var ofg = node.querySelectorAll ? $$('figure', node) : [];   /* Abbildungen, die die Seite schon in eine Zeile setzt (Flex, Raster): nicht neu gruppieren */
    (c.querySelectorAll ? $$('figure', c) : []).forEach(function (f, i) { var p = ofg[i] && ofg[i].parentElement; if (p && /flex|grid/.test(getComputedStyle(p).display)) f.classList.add('a4-inreihe'); });
    mstReihen(node, c);   /* 84b: maßstabsgetreue Zeichnung nie in einer schmalen Spalte */
    cf.forEach(function (f, i) {
      var o = of[i];
      if (f.type === 'radio') f.name = 'a4-' + f.name;   /* eigene Gruppe: eine Kopie im Dokument darf das Original nie abwählen */
      if (!opt.aus || !o) return;
      if (f.tagName === 'SELECT') {   /* gewählte Antwort als Text, Lage (z. B. auf Maßlinien) bleibt */
        var sp = document.createElement('span'); sp.className = 'a4-wert'; sp.style.cssText = f.style.cssText;
        sp.textContent = o.value !== '' && o.selectedIndex >= 0 ? o.options[o.selectedIndex].text : '';
        f.replaceWith(sp);
      } else if (f.tagName === 'TEXTAREA') {
        if (o.value.trim()) { var tx = document.createElement('div'); tx.className = 'a4-text'; tx.textContent = o.value; f.replaceWith(tx); }
      } else if (f.type === 'checkbox' || f.type === 'radio') { if (o.checked) f.setAttribute('checked', ''); else f.removeAttribute('checked'); }
      else if (f.type !== 'hidden' && f.type !== 'button' && f.type !== 'submit') f.setAttribute('value', o.value);
    });
    $$('label[for]', c).forEach(function (l) { l.removeAttribute('for'); });
    [].forEach.call(c.querySelectorAll ? c.querySelectorAll('canvas') : [], function (cv, i) {   /* Zeichnungen auf Canvas als Bild */
      if (cv.closest('.zf-cbox')) return;   /* Zeichenfelder druckt zfA4 als Vektorgrafik */
      try { var img = document.createElement('img'); img.src = lc[i].toDataURL('image/png'); img.className = cv.className; img.style.cssText = cv.style.cssText; img.style.maxWidth = '100%'; img.alt = ''; cv.replaceWith(img); } catch (e) { /* fremdes Bild: leer */ }
    });
    $$(A4_WEG, c).forEach(function (n) { n.remove(); });
    $$('.sf-mini', c).forEach(function (n) { n.classList.remove('no-pdf'); });
    if (!opt.aus) $$('.sol-note', c).forEach(function (n) { n.remove(); });   /* eigene Notizen nur in „Meine Bearbeitung“ */
    if (!opt.lk) $$('.sol-only, .answers', c).forEach(function (n) { n.remove(); });
    if (!opt.sol) $$('.feld-loes, details.sol', c).forEach(function (n) { n.remove(); });
    $$('details.sol, details.acc', c).forEach(function (d) { d.open = true; d.setAttribute('open', ''); });
    [c].concat($$('img', c)).forEach(function (img) { if (img.tagName === 'IMG') img.loading = 'eager'; });   /* auch Bilder, die die Seite noch nicht geladen hat */
    [c].concat($$('.task', c)).forEach(function (t) {
      if (!t.removeAttribute) return;
      if (opt.aus && t.getAttribute('data-done') === '0') t.setAttribute('data-a4-offen', '');   /* eigener Name: die Druckregeln der Seite blenden sonst den Inhalt aus */
      ['data-done', 'data-q', 'data-qc'].concat(opt.bewertet ? [] : ['data-ptsq']).forEach(function (a) { t.removeAttribute(a); });
    });
    $$('textarea', c).forEach(function (a) {   /* Schreiblinien statt Textfeld */
      var n = +a.getAttribute('data-zeilen') || (+a.getAttribute('rows') ? Math.max(3, +a.getAttribute('rows')) : 5), box = document.createElement('div');
      box.className = 'a4-lines';
      for (var i = 0; i < n; i++) box.appendChild(document.createElement('div')).className = 'a4-line';
      a.replaceWith(box);
    });
    if (c.removeAttribute) c.removeAttribute('id');
    $$('[id]', c).forEach(function (el) { el.removeAttribute('id'); });
    $$('.who b', c).forEach(function (b) { if (b.textContent.trim() === '–') b.textContent = ''; });   /* ohne Namen: Schreiblinie (55-a4-vorschau.css) */
    zfA4(c);
    a4Bilder(c);
    return c;
  }
  /* Bilder der Seite kleiner setzen (55-a4-vorschau.css), nie mit Feldern oder Zeichenfeld darauf; Bilder nebeneinander zusammenfassen */
  var A4_BILD = 'figure.a4-bild, img.a4-bild';
  function a4Bilder(c) {
    if (!c.querySelectorAll) return;
    (c.matches('figure') ? [c] : []).concat($$('figure', c)).forEach(function (f) {
      if (f.querySelector('img, svg') && !mstIn(f) && !f.querySelector('input, select, textarea, .zf-stage, .zf-cbox, [style*="absolute"]') && !(f.parentElement && f.parentElement.closest('table, .zf-stage'))) f.classList.add('a4-bild');
    });
    if (c.tagName === 'IMG' && !mstIn(c)) c.classList.add('a4-bild');
    var eltern = [];
    $$(A4_BILD, c).forEach(function (f) { if (f.parentElement && eltern.indexOf(f.parentElement) < 0) eltern.push(f.parentElement); });
    eltern.forEach(function (p) {
      var lauf = [], fertig = function () {
        for (var i = 0; i + 1 < lauf.length; i += 3) {
          var stueck = lauf.slice(i, i + 3), w = document.createElement('div');
          w.className = 'a4-bildreihe'; stueck[0].parentNode.insertBefore(w, stueck[0]); stueck.forEach(function (x) { w.appendChild(x); });
        }
        lauf = [];
      };
      [].slice.call(p.childNodes).forEach(function (n) {
        if (n.nodeType !== 1 && !/\S/.test(n.textContent)) return;
        if (n.nodeType === 1 && n.matches(A4_BILD) && !n.classList.contains('a4-inreihe')) lauf.push(n); else fertig();
      });
      fertig();
    });
  }
  /* aufeinanderfolgende Blöcke, die nur ein Bild sind (Abbildungen im Material): höchstens 3 nebeneinander */
  function a4BildEinheiten(units) {
    var istBild = function (u) { return !!(u && u.el.matches && u.el.matches(A4_BILD)); };
    for (var i = 0; i < units.length; i++) {
      if (!istBild(units[i])) continue;
      var n = 1;
      while (n < 3 && istBild(units[i + n]) && !units[i + n].neueSeite) n++;
      if (n < 2) continue;
      var w = document.createElement('div');
      w.className = 'a4-bildreihe';
      units.slice(i, i + n).forEach(function (u) { w.appendChild(u.el); });
      units.splice(i, n, { id: units[i].id, titel: units[i].titel, el: w, neueSeite: units[i].neueSeite, teilbar: false });
    }
  }
  function a4Fortsetzung(box) {
    var tt = box.querySelector(':scope > .tt');
    if (tt && !tt.querySelector('.cont-tag')) { var sp = document.createElement('span'); sp.className = 'cont-tag'; sp.textContent = 'Fortsetzung'; tt.appendChild(sp); }
  }
  /* Zu hoher Block: an Tabellenzeilen teilen (Kopfzeile wiederholen), sonst an seinen Kindern, wenn nötig auch verschachtelt.
     h: Höhe je Stück, h1: Höhe des ersten Stücks (Rest des aktuellen Blatts, Standard h). Eine Überschrift steht nie allein. */
  function a4Teilen(el, id, titel, mess, h, h1) {
    var out = [], lim = function () { return out.length ? h : (h1 || h); };
    var istTab = el.matches('table, .tblwrap, .tw, .scroll'), tbl = el.matches('table') ? el : el.querySelector(':scope > table, :scope > :is(.tblwrap, .tw, .scroll) > table');
    if (tbl && tbl.querySelectorAll('tr').length >= 4) {
      var rows = $$(':scope > tbody > tr, :scope > tr', tbl), thead = tbl.querySelector('thead'), wrap = tbl.parentElement !== el && tbl.parentElement.matches('.tblwrap, .tw, .scroll') ? tbl.parentElement : tbl;
      if (!thead && rows[0] && rows[0].querySelector('th') && !rows[0].querySelector('td')) { thead = document.createElement('thead'); thead.appendChild(rows.shift().cloneNode(true)); }
      var vor = istTab ? [] : [].filter.call(el.children, function (k) { return k !== wrap; });
      var neu = function (fort) {
        var b = istTab ? document.createElement('div') : el.cloneNode(false), t = document.createElement('table'), tb = document.createElement('tbody');
        if (!fort) vor.forEach(function (k) { b.appendChild(k.cloneNode(true)); });
        else { var tt = el.querySelector(':scope > .tt'); if (tt) b.appendChild(tt.cloneNode(true)); a4Fortsetzung(b); }
        t.className = tbl.className; t.style.cssText = tbl.style.cssText; if (thead) t.appendChild(thead.cloneNode(true)); t.appendChild(tb); b.appendChild(t);
        return { b: b, tb: tb };
      };
      var cur = neu(false);
      rows.forEach(function (r) {
        cur.tb.appendChild(r.cloneNode(true));
        if (mess(cur.b) > lim() && cur.tb.children.length > 1) { cur.tb.removeChild(cur.tb.lastElementChild); out.push({ id: id + '-r' + out.length, titel: titel, el: cur.b }); cur = neu(true); cur.tb.appendChild(r.cloneNode(true)); }
      });
      if (cur.tb.children.length) out.push({ id: id + '-r' + out.length, titel: titel, el: cur.b });
      return out;
    }
    var kids = [].slice.call(el.children);
    if (kids.length < 2) return [{ id: id, titel: titel, el: el }];
    var akt = null, fort = false, KOPF = '.tt, h2, h3, h4, .lv-pill, .tag, .sf-tag';
    function frisch() {
      var d = el.cloneNode(false), tt = el.querySelector(':scope > .tt');
      if (fort && tt && el.classList.contains('task')) { d.appendChild(tt.cloneNode(true)); a4Fortsetzung(d); }
      return d;
    }
    function nurKopf(k) { return [].every.call(akt.children, function (x) { return x === k || x.matches(KOPF); }); }
    function fertig() { out.push({ id: id + '-c' + out.length, titel: titel, el: akt }); fort = true; akt = frisch(); }
    kids.forEach(function (k0) {
      var k = k0.cloneNode(true);
      if (!akt) akt = frisch();
      akt.appendChild(k);
      if (mess(akt) <= lim()) return;
      if (!nurKopf(k)) { akt.removeChild(k); fertig(); akt.appendChild(k); if (mess(akt) <= lim()) return; }
      /* ein Kind ist (mit seiner Überschrift) zu hoch: auch dieses teilen (verschachtelte Raster, Tabellen in Hüllen) */
      if (k.children.length > 1 || k.matches('table') || k.querySelector(':scope > table')) {
        akt.removeChild(k);
        var schale = mess(akt), sub = a4Teilen(k, id + '-u' + out.length, titel, mess, h - schale - 4, lim() - schale - 4);
        if (sub.length > 1) { sub.forEach(function (p, pi) { if (pi) fertig(); akt.appendChild(p.el); }); return; }
        akt.appendChild(k);
      }
    });
    if (akt && akt.children.length) out.push({ id: id + '-c' + out.length, titel: titel, el: akt });
    return out;
  }
  /* Blöcke eines Bereichs: Hüllen auflösen, Niveau-Überschrift bleibt bei der ersten Aufgabe, Köpfe bei ihrem Inhalt */
  function a4Einheiten(root, titel, pre, units, opt) {
    [].forEach.call(root.children, function (ch, ci) {
      var id = pre + '-' + ci;
      if (ch.matches(A4_WEG) || getComputedStyle(ch).display === 'none' && !ch.matches(A4_HUELLE + ', .print-alt, .task, .level, [data-pfad], [data-pfad-aus]')) return;
      if (ch.matches(A4_HUELLE) || ((ch.matches('.card, .box') || ch.tagName === 'DIV' && !ch.className) && ch.querySelector('.task, .level'))) {
        if (ch.matches('.card, .box')) {   /* Karte mit Aufgaben: Kopf und Material als eigener Block */
          var intro = ch.cloneNode(false);
          [].forEach.call(ch.children, function (k) { if (!k.matches('.task, .level') && !k.querySelector('.task')) intro.appendChild(k.cloneNode(true)); });
          if (intro.children.length) {
            if ([].every.call(intro.children, function (k) { return k.matches('.tag, .sf-tag'); })) intro.classList.add('a4-nurkopf');   /* nur Etikett: ohne Rahmen über der Aufgabe */
            units.push({ id: id + '-k', titel: titel, el: a4Kopie(intro, opt), mitNaechstem: true });
          }
          [].forEach.call(ch.children, function (k, ki) { if (k.matches('.task, .level') || k.querySelector('.task')) a4Einheiten({ children: [k] }, titel, id + '-' + ki, units, opt); });
          return;
        }
        a4Einheiten(ch, titel, id, units, opt);
        return;
      }
      if (ch.matches('section.level, div.level')) {
        /* Niveau klein in die Titelzeile der ersten Aufgabe (spart eine Zeile); beginnt das Niveau nicht mit einer Aufgabe: eigenes Etikett davor */
        var h2 = ch.querySelector(':scope > h2'), cls = ch.classList.contains('foundation') ? 'lv-f' : ch.classList.contains('challenge') ? 'lv-p' : 'lv-c', drin = !h2;
        [].forEach.call(ch.children, function (k, ki) {
          if (k === h2) return;
          var vor = units.length;
          a4Einheiten({ children: [k] }, titel, id + '-' + ki, units, opt);
          if (drin || units.length === vor) return;
          drin = true;
          var u0 = units[vor].el, tt = u0.matches && u0.matches('.task') ? u0.querySelector(':scope > .tt') : null, lv = document.createElement(tt ? 'span' : 'div');
          lv.className = (tt ? 'lv-mini ' : 'lv-pill ') + cls; lv.textContent = h2.textContent.trim();
          if (tt) tt.appendChild(lv); else units.splice(vor, 0, { id: id + '-lv', titel: titel, el: lv, mitNaechstem: true });
        });
        return;
      }
      var c = a4Kopie(ch, opt);
      if (ch.classList.contains('task')) c.classList.add('lv-' + { foundation: 'f', core: 'c', challenge: 'p' }[levelOf(ch)]);
      units.push({ id: id, titel: titel, el: c, mitNaechstem: ch.matches(A4_KOPF), teilbar: !ch.matches(A4_KOPF + ', header, figure, img, svg, canvas') });
    });
  }
  var a4Druck = { stil: null, kopf: null };
  function a4Rendern() {
    if (!a4.el) return;
    var lk = !!(a4.sol && document.body.classList.contains('solOpen')), aus = a4.modus === 'aus', units = [];
    var opt = { lk: lk, sol: lk || aus && submitted, aus: aus, bewertet: aus && submitted };
    var h1 = $('.tb h1'), titel = (h1 ? h1.textContent : document.title).replace(/\s+/g, ' ').trim(), ver = (($('.tb .ver') || {}).textContent || '').trim();
    a4Auswahl(true);
    if (!aus) leerVorbereiten();
    try {
      var hdr = $('header.titleblock');
      if (hdr) units.push({ id: 'kopf', titel: titel, el: a4Kopie(hdr, opt), ohneSchnitt: true });
      if (aus) {   /* Stand der Bearbeitung bzw. Ergebnis nach der Abgabe */
        var st = [$('#doneInfo'), $('#resultInfo')].map(function (x) { return x ? x.textContent.replace(/\s+/g, ' ').trim() : ''; }).filter(Boolean).join(' · ');
        if (st) { var eg = document.createElement('div'); eg.className = 'a4-ergebnis'; eg.textContent = st; units.push({ id: 'stand', titel: titel, el: eg, ohneSchnitt: true }); }
      }
      var secs = a4.secs.length ? a4.secs : [{ el: $('main'), label: titel }], n = 0;
      secs.forEach(function (s, i) {
        if (a4.aus[i] && a4.secs.length) return;
        var vor = units.length;
        a4Einheiten(s.el.matches('main') ? s.el : { children: [s.el] }, s.label, 's' + i, units, opt);
        if (units.length > vor && n++ > 0 && a4.neueSeite) units[vor].neueSeite = true;
      });
      a4BildEinheiten(units);
    } finally { if (!aus) endBlank(); $$('.blank-skip').forEach(function (x) { x.classList.remove('blank-skip'); }); }
    /* erst messen, wenn die Bilder geladen sind (höchstens 3 s warten) */
    var lauf = a4.lauf = (a4.lauf || 0) + 1, offen = [];
    units.forEach(function (u) { offen = offen.concat((u.el.tagName === 'IMG' ? [u.el] : $$('img', u.el)).filter(function (im) { return !im.complete; })); });
    if (!offen.length) { a4Setzen(units, opt, titel, ver); return; }
    $('#a4vCount', a4.el).textContent = 'Bilder werden geladen …';
    var rest = offen.length, los = function () { if (a4.lauf === lauf && a4.el) { a4.lauf++; a4Setzen(units, opt, titel, ver); } };
    offen.forEach(function (im) { var f = function () { if (--rest === 0) los(); }; im.addEventListener('load', f); im.addEventListener('error', f); });
    setTimeout(los, 3000);
  }
  function a4Setzen(units, opt, titel, ver) {
    var nm = (($('#nameOut') || {}).textContent || '').trim(), blattKl = 'a4-page' + (opt.aus ? ' ausgefuellt' : ' leer') + (opt.bewertet ? ' bewertet' : '') + (opt.sol ? ' with-sol' : ' no-sol') + (SCHUL_LOGO ? ' mit-logo' : '') + (OHNE_BEWERTUNG ? ' ohne-bewertung' : '');
    var canvas = $('#a4vCanvas', a4.el);
    /* messen und füllen in einem unsichtbaren Probeblatt, das genau wie ein echtes Blatt aufgebaut ist */
    /* ohneName: Blatt mit dem Kopfkasten der Seite, der schon ein Namensfeld hat (nur ein Namensfeld je Blatt) */
    function kopfHtml(t, ohneName) {
      return '<div class="a4-head"><span class="a4-titel">' + (SCHUL_LOGO ? '<img class="a4-logo" src="' + SCHUL_LOGO + '" alt="Logo der Schule">' : '') + '<span><b>' + esc(titel) + '</b>' + (t && t !== titel ? ' · ' + esc(t) : '') + '</span></span><span>' +
             (opt.lk ? '<b>Lösungsvorschlag (Lehrkraft)</b>' : ohneName ? '' : opt.aus && nm && nm !== '–' ? 'Name: <b>' + esc(nm) + '</b>' : 'Name: _______________________') + '</span></div>';
    }
    var sb = document.createElement('div');
    sb.className = blattKl; sb.style.cssText = 'position:fixed;left:-9999px;top:0;visibility:hidden;pointer-events:none;font-size:' + a4.fs;
    sb.innerHTML = kopfHtml('') + '<div class="a4-body"></div><div class="a4-foot"><span>' + esc(ver) + '</span><span>Seite 10 von 10</span></div>';
    canvas.appendChild(sb);   /* in der Vorschau, damit dieselben Stile gelten wie für die echten Blätter */
    var sbB = sb.querySelector('.a4-body');
    function huelle(el) { var w = document.createElement('div'); w.className = 'a4-unit'; w.appendChild(el); return w; }
    var mess = function (el) { var w = sbB.appendChild(huelle(el)), h = Math.ceil(w.getBoundingClientRect().height); sbB.removeChild(w); return h; };
    var schmal = function (el) {   /* zu breite Tabelle: Schrift schrittweise kleiner, höchstens bis 6,5 pt */
      var w = sbB.appendChild(huelle(el));
      (el.tagName === 'TABLE' ? [el] : $$('table', el)).forEach(function (t) {
        for (var pt = parseFloat(getComputedStyle(t).fontSize) * 0.75 - 0.5; t.scrollWidth > sbB.clientWidth + 1 && pt >= 6.5; pt -= 0.5) t.style.setProperty('font-size', pt + 'pt', 'important');
        if (t.scrollWidth > sbB.clientWidth + 1) t.style.zoom = Math.max(0.6, (sbB.clientWidth - 2) / t.scrollWidth).toFixed(3);   /* bei 6,5 pt noch zu breit: als Ganzes verkleinern */
      });
      sbB.removeChild(w);
    };
    var gap = parseFloat(getComputedStyle(sbB).rowGap) || 10, avail = sbB.clientHeight - 2, alle = [], kopfH = 0;
    function passend(x, p) {   /* verkleinern, bis es passt (die Höhe ändert sich nicht genau im Verhältnis): nachmessen */
      if (mstIn(x.el)) return;   /* maßstabsgetreue Zeichnung (84b): nie verkleinern */
      for (var z = 1, n = 0, vor; x.h > p && z > 0.4 && n < 6; n++) {
        vor = x.h; z = Math.max(0.4, z * (p - 4) / x.h); x.el.style.zoom = z.toFixed(3); x.h = mess(x.el);
        if (x.h > vor * 0.97) { x.el.style.zoom = ''; x.h = mess(x.el); break; }   /* wirkt nicht (Grafik mit width:100% wächst mit) */
      }
      if (x.h > p) {   /* dann die größte Grafik im Block niedriger machen, Seitenverhältnis bleibt */
        var hw = sbB.appendChild(huelle(x.el)), hoch = function (e) { return e.getBoundingClientRect().height; };
        var g = (x.el.matches('img, svg, canvas') ? [x.el] : $$('img, svg, canvas', x.el)).sort(function (a, b) { return hoch(b) - hoch(a); })[0];
        if (g) { g.style.setProperty('height', Math.max(40, hoch(g) - (x.h - p) - 6) + 'px', 'important'); g.style.setProperty('width', 'auto', 'important'); g.style.marginInline = 'auto'; }
        sbB.removeChild(hw);
        if (g) x.h = mess(x.el);
      }
    }
    units.forEach(function (u) {   /* zu hohe Blöcke teilen; Platz der Köpfe davor (Niveau, Überschrift) abziehen */
      schmal(u.el);
      u.h = mess(u.el);
      var platz = avail - kopfH;
      /* knapp zu hoch: leicht verkleinern (höchstens auf 85 %) statt teilen; deutlich zu hoch: teilen */
      var hu = u.h, teile = [u];
      if (u.h > platz && u.teilbar) {
        if (u.h <= platz * 1.15) { passend(u, platz); if (parseFloat(u.el.style.zoom) < 0.85) { u.el.style.zoom = ''; u.h = hu; } }
        if (u.h > platz) teile = a4Teilen(u.el, u.id, u.titel, mess, platz);
      }
      teile[0].neueSeite = u.neueSeite; teile[0].mitNaechstem = u.mitNaechstem; teile[0].ohneSchnitt = u.ohneSchnitt;
      teile.forEach(function (x, xi) {   /* lässt sich nicht weiter teilen (große Zeichnung): verkleinern, bis es passt */
        if (teile.length > 1) schmal(x.el);   /* Teilstücke einer geteilten Tabelle können breiter sein als das Ganze */
        var p = xi ? avail : platz, hx = mess(x.el);
        x.h = hx;
        if (hx > p) passend(x, p);
      });
      alle = alle.concat(teile);
      kopfH = u.mitNaechstem && !u.ohneSchnitt && kopfH + u.h < avail / 2 ? kopfH + u.h + gap : 0;
    });
    /* verteilen: Köpfe bleiben bei ihrem Inhalt, eigene und Kapitel-Umbrüche; passt es knapp nicht, Blatt enger setzen */
    var pages = [], cur = null;
    function neu(t) { cur = { titel: t, items: [], eng: false }; pages.push(cur); sbB.innerHTML = ''; sb.classList.remove('tight'); sb.querySelector('.a4-head').outerHTML = kopfHtml(t); }
    function rein(gr) { gr.forEach(function (u) { sbB.appendChild(huelle(u.el)); }); }
    function raus(gr) { gr.forEach(function () { sbB.removeChild(sbB.lastElementChild); }); }
    function passt() { return sbB.scrollHeight <= sbB.clientHeight + 1; }
    for (var i = 0; i < alle.length;) {
      var u = alle[i], gr = [u], k = i;
      while (alle[k].mitNaechstem && alle[k + 1] && !a4.brueche[alle[k + 1].id] && !alle[k + 1].neueSeite && gr.length < 4) gr.push(alle[++k]);
      if (!cur || (a4.brueche[u.id] || u.neueSeite) && cur.items.length) neu(u.titel);
      rein(gr);
      if (cur.items.length && !passt()) {
        if (!cur.eng) { sb.classList.add('tight'); if (passt()) cur.eng = true; else sb.classList.remove('tight'); }
        if (!passt()) {
          raus(gr);
          /* viel Platz frei und ein großer teilbarer Block: hier beginnen, auf dem nächsten Blatt "Fortsetzung" */
          var x = gr[gr.length - 1], unten = sbB.lastElementChild ? sbB.lastElementChild.getBoundingClientRect().bottom - sbB.getBoundingClientRect().top : 0;
          var frei = sbB.clientHeight - unten - gap * gr.length - gr.slice(0, -1).reduce(function (s0, y) { return s0 + y.h; }, 0) - 4;
          var st = frei > avail * 0.3 && x.teilbar && x.h > avail * 0.4 && !x.geteilt ? a4Teilen(x.el, x.id, x.titel, mess, avail, frei) : [];
          if (st.length > 1 && mess(st[0].el) <= frei && mess(st[0].el) > 60) {
            st.forEach(function (y) { y.geteilt = true; y.teilbar = true; y.h = mess(y.el); if (y.h > avail) passend(y, avail); });
            alle.splice.apply(alle, [k, 1].concat(st)); gr[gr.length - 1] = st[0];
            rein(gr);
          } else { neu(u.titel); rein(gr); }
        }
      }
      if (gr.length > 1 && !passt()) {   /* Gruppe höher als ein Blatt: Blöcke einzeln setzen */
        raus(gr); cur.items = cur.items.concat(gr.splice(0, 1)); rein(cur.items.slice(-1));
        gr.forEach(function (x) { rein([x]); if (!passt()) { raus([x]); neu(x.titel); rein([x]); } cur.items.push(x); });
        i = k + 1; continue;
      }
      cur.items = cur.items.concat(gr); i = k + 1;
    }
    sbB.innerHTML = ''; sb.remove();
    canvas.innerHTML = '';
    canvas.classList.toggle('twoup', a4.zweiAuf);
    pages.forEach(function (pg, pi) {
      var shell = document.createElement('div'), sheet = document.createElement('div'), body = document.createElement('div');
      shell.className = 'a4-shell'; sheet.className = blattKl + (pg.eng ? ' tight' : ''); sheet.style.fontSize = a4.fs;
      /* Blatt mit dem Druck-Schriftfeld (83-kopf.js): keine Kopfzeile darüber, das Schriftfeld hat Titel und Name schon */
      var mitSf = pg.items.some(function (u) { return u.el.querySelector && u.el.querySelector('.druckkopf'); });
      sheet.innerHTML = mitSf ? '' : kopfHtml(pg.titel, pg.items.some(function (u) { return u.el.matches('.who') || u.el.querySelector('.who'); }));
      body.className = 'a4-body';
      pg.items.forEach(function (u, ui) {
        var w = document.createElement('div'); w.className = 'a4-unit'; w.appendChild(u.el);
        if (!u.ohneSchnitt && (ui > 0 || pi > 0)) {
          var cut = document.createElement('button'), an = !!a4.brueche[u.id];
          cut.type = 'button'; cut.className = 'a4-cut' + (an ? ' is-break' : ''); cut.textContent = an ? '↩ Umbruch aufheben' : '✂ Neue Seite ab hier';
          cut.addEventListener('click', function (ev) { ev.stopPropagation(); if (a4.brueche[u.id]) delete a4.brueche[u.id]; else a4.brueche[u.id] = true; a4Rendern(); });
          w.appendChild(cut);
        }
        body.appendChild(w);
      });
      sheet.appendChild(body);
      sheet.insertAdjacentHTML('beforeend', '<div class="a4-foot"><span>' + esc(ver) + '</span><span>Seite ' + (pi + 1) + ' von ' + pages.length + '</span></div>');
      shell.appendChild(sheet); canvas.appendChild(shell);
    });
    $('#a4vCount', a4.el).textContent = pages.length + (pages.length === 1 ? ' Seite A4' : ' Seiten A4') + (a4.sum ? ' · ' + a4.sum : '');
    a4Zoom();
    mstBlaetter(canvas);   /* 84b: schmaler Rand für breite Zeichnungen */
    if (a4.fertig) { var fertig = a4.fertig; a4.fertig = null; setTimeout(fertig, 50); }   /* Abgabe-PDF (85c): Blätter stehen */
  }
  /* Drucken: eigenes Fenster nur mit den Blättern (Stile der Seite mitnehmen), sonst im selben Fenster */
  function a4Drucken() {
    var canvas = $('#a4vCanvas', a4.el); if (!canvas) return;
    var w = null; try { w = window.open('', '_blank'); } catch (e) { w = null; }
    if (!w) { a4DruckHier(); return; }
    /* '<' + 'link …' und '</' + 'head>', '</' + 'body>' getrennt: bauen.py und sync-vorlage.py lesen <link rel="stylesheet" href> in einer
       Seite mit eingebettetem Kern sonst als Verweis, und Bauskripte, die vor dem Ende von body einsetzen, träfen sonst diese Stelle im Script */
    var stile = $$('link[rel~="stylesheet"], style').map(function (s) { return s.tagName === 'LINK' ? '<' + 'link rel="stylesheet" href="' + esc(s.href) + '">' : '<style>' + s.textContent + '</style>'; }).join('\n');
    var blaetter = $$('.a4-shell', canvas).map(function (sh) {   /* ohne die Zoom-Maße der Vorschau, sonst schneidet der Druck die Blätter ab */
      var k = sh.cloneNode(true), pg = k.querySelector('.a4-page');
      k.style.width = ''; k.style.height = '';
      if (pg) pg.style.transform = '';
      $$('.a4-cut', k).forEach(function (x) { x.remove(); });
      return k.outerHTML;
    });
    if (a4.zweiAuf) { var paare = []; for (var i = 0; i < blaetter.length; i += 2) paare.push('<div class="a4-paar">' + blaetter[i] + (blaetter[i + 1] || '') + '</div>'); blaetter = paare; }
    w.document.open();   /* Titel wie der Name der PDF-Datei (85c): "Als PDF speichern" schlägt ihn vor */
    w.document.write('<!doctype html><html lang="de"><head><meta charset="utf-8"><base href="' + esc(document.baseURI || location.href) + '"><title>' + esc(pdfGrundname()) + '</title>' + stile +
      '<style>@page { size:A4 ' + (a4.zweiAuf ? 'landscape' : 'portrait') + '; margin:0; @top-left { content:none; } @top-right { content:none; } @bottom-left { content:none; } @bottom-right { content:none; } }</style>' +
      '</' + 'head><body class="a4-druck' + (a4.zweiAuf ? ' zwei-auf' : '') + (document.body.classList.contains('solOpen') && a4.sol ? ' solOpen' : '') + (submitted && a4.modus === 'aus' ? ' submitted' : '') + '">' +
      '<p class="a4-druck-hinweis">Der Druckdialog öffnet sich. Auf dem iPad: oben auf <b>Teilen</b> und dann <b>In Dateien sichern</b> tippen. Danach kannst du dieses Fenster schließen.</p>' +
      blaetter.join('') + '</' + 'body></html>');
    w.document.close();
    var los = false, drucke = function () { if (los) return; los = true; try { w.focus(); w.print(); } catch (e) { /* still */ } };
    w.addEventListener('load', function () { setTimeout(drucke, 200); });
    setTimeout(drucke, 2500);
  }
  function a4DruckBereit() {   /* im selben Fenster: nur die Blätter drucken */
    document.body.classList.add('a4-printing');
    if (!a4Druck.stil) { a4Druck.stil = document.createElement('style'); a4Druck.stil.id = 'a4-page-zero'; document.head.appendChild(a4Druck.stil); }
    a4Druck.stil.textContent = '@page { size:A4 portrait; margin:0 !important; @top-left { content:none !important; } @top-right { content:none !important; } @bottom-right { content:none !important; } }';
  }
  function a4DruckHier() {
    a4DruckBereit();
    try { window.print(); } finally { setTimeout(a4DruckEnde, 500); }
  }
  function a4DruckEnde() {
    document.body.classList.remove('a4-printing');
    if (a4Druck.stil) a4Druck.stil.textContent = '';
  }

