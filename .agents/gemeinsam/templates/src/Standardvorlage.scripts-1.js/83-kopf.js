  /* ---------- Kopf: ein Kopf für alle Seiten (Stil: 15-kopf.css) ----------
     Liest das Schriftfeld der Seite (.tb: Titel, Untertitel, Version, Logo, Felder mit <small>Beschriftung</small>) und baut daraus
     den Kopf am Bildschirm und das Schriftfeld für Druck und A4-Blätter. Die Knöpfe und Anzeigen der Vorlage (#tglSol, #tglTheme,
     #nameOut, #subBtn, #unsubBtn, #pdfBtn, #doneInfo, #resultInfo, #saveInfo) werden nur umgehängt, ihre IDs bleiben.
     Beruf, Ausbildungsjahr und Lernfeld · Blockwoche stehen in der Angaben-Zeile, alle anderen Felder (Hilfsmittel,
     Allgemeintoleranz, Norm …) in der Zusatzzeile. Ohne Felder (Kopf "kurz") gilt die Zeile im <small> über dem Titel. */
  var KOPF_BASIS = /^(Beruf|Ausbildungsjahr|Lernfeld|Klasse|Fach)\b/i;
  var KOPF_SVG = {
    person: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/></svg>'
  };
  /* Änderungsliste aus dem Kommentar VERSIONEN nach <title> (pflegt version.py, Skill baue-lernpaket):
     { liste: [{ v, datum, zeit, commit, text }] (neueste zuerst), verlauf: Link zum Verlauf der Datei auf GitHub oder '' }; null ohne Liste */
  function aenderungsliste() {
    var c = null, n = document.head ? document.head.firstChild : null;
    for (; n; n = n.nextSibling) if (n.nodeType === 8 && /^\s*VERSIONEN:/.test(n.data)) { c = n; break; }
    if (!c) return null;
    var z = c.data.split(/\r?\n/), m = /Verlauf:\s*(https:\/\/github\.com\/[^\s"'<>]+)/.exec(z[0]), liste = [];
    z.slice(1).forEach(function (s) {
      var e = /^V(\d+\.\d+) \| (\d{2}\.\d{2}\.\d{4})(?: (\d{2}:\d{2}))? \| Commit (\S+) \| (.*)$/.exec(s.trim());
      if (e) liste.push({ v: e[1], datum: e[2], zeit: e[3] || '', commit: e[4], text: e[5] });
    });
    return { liste: liste, verlauf: m ? m[1] : '' };
  }
  /* Name im Druck-Schriftfeld: wie #nameOut, ohne Platzhalter "–" (leer beim leeren Arbeitsblatt) */
  function kopfName() {
    var z = $('.druckkopf .dk-name .dk-linie'), n = (($('#nameOut') || {}).textContent || '').trim();
    if (z) z.textContent = n === '–' ? '' : n;
  }
  (function kopfBauen() {
    var hb = $('header.titleblock'), tb = hb && $('.tb', hb), nm = tb && $('.name', tb);
    if (!hb || !tb || !nm || $('.kopf', hb)) return;
    function rein(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
    var h1 = $('h1', nm), unter = $(':scope > p', nm), ver = $('.ver', nm), logo = $('.logo', nm), sm = $(':scope > small', nm);
    var basis = [], zusatz = [];
    [].forEach.call(tb.children, function (d) {
      if (d === nm || d.classList.contains('who')) return;
      var s = $(':scope > small', d); if (!s) return;
      var l = rein(s.textContent), v = d.cloneNode(true); v.removeChild(v.querySelector(':scope > small'));
      var html = v.innerHTML.trim(); if (!rein(v.textContent)) return;
      if (KOPF_BASIS.test(l)) basis.push(html); else zusatz.push('<b>' + esc(l) + ':</b> ' + html);
    });
    if (!basis.length && sm) {   /* Kopf "kurz": "Ethik · 10. Klasse · Schule" */
      var t = rein(sm.textContent.replace(ver ? ver.textContent : '', ''));
      if (t && !/^Benennung$/i.test(t)) basis = t.split(/\s+·\s+/).map(esc);
    }
    var span = function (a) { return a.map(function (x) { return '<span>' + x + '</span>'; }).join(''); };
    var titelHtml = h1 ? h1.innerHTML : esc(document.title), vText = ver ? rein(ver.textContent) : '';
    var lsrc = logo ? logo.getAttribute('src') : (typeof SCHUL_LOGO === 'string' ? SCHUL_LOGO : '');
    var k = document.createElement('div'); k.className = 'kopf';
    k.innerHTML = (lsrc ? '<img class="logo" src="' + lsrc + '" alt="' + esc(logo ? logo.getAttribute('alt') || '' : 'Logo der Schule') + '">' : '') +
      '<h1>' + titelHtml + '</h1>' + (unter ? '<p class="unter">' + unter.innerHTML + '</p>' : '') +
      '<div class="ecke"><span class="lk-chip">Lehrkraft-Modus</span></div><span class="ver">' + esc(vText) + '</span>' +
      (basis.length || zusatz.length ? '<details class="angaben"><summary class="rund" title="Angaben">' + KOPF_SVG.info + '<span class="vh">Angaben zur Seite</span></summary>' +
        (basis.length ? '<p class="meta">' + span(basis) + '</p>' : '') + (zusatz.length ? '<p class="meta zusatz">' + span(zusatz) + '</p>' : '') + '</details>' : '');
    var ecke = $('.ecke', k);
    /* Flyover an der Version: Datum (und Uhrzeit) der letzten Änderung */
    var al = aenderungsliste(), neu = al && al.liste[0], vDatum = ver ? ver.getAttribute('data-datum') || '' : '';
    if (neu && 'V' + neu.v !== vText) neu = null;   /* Liste passt nicht zur Anzeige: nur das Datum der Anzeige */
    if (neu || vDatum) $(':scope > .ver', k).title = 'Letzte Änderung: ' + (neu ? neu.datum + (neu.zeit ? ', ' + neu.zeit + ' Uhr' : '') : vDatum);
    ['#tglSol', '#tglTheme'].forEach(function (id) { var b = $(id); if (b) { b.classList.add('rund'); ecke.appendChild(b); } });
    var L = document.createElement('div'); L.className = 'leiste';
    var wer = document.createElement('span'); wer.className = 'wer'; wer.innerHTML = KOPF_SVG.person; L.appendChild(wer);
    var no = $('#nameOut'); if (no) wer.appendChild(no);
    ['#subBtn', '#unsubBtn', '#pdfBtn'].forEach(function (id) { var b = $(id); if (b) L.appendChild(b); });
    var st = document.createElement('span'); st.className = 'stand'; L.appendChild(st);
    ['#doneInfo', '#resultInfo', '#saveInfo'].forEach(function (id) { var x = $(id); if (x) st.appendChild(x); });
    var who = $('.who', tb); if (who && !$('#nameOut', who)) who.remove();
    var D = document.createElement('div'); D.className = 'druckkopf'; D.setAttribute('aria-hidden', 'true');
    D.innerHTML = '<div class="dk-titel">' + (vText ? '<span class="v">' + esc(vText) + '</span>' : '') + '<span class="h">' + esc(rein(h1 ? h1.textContent : document.title)) + '</span>' +
        (unter ? '<span class="u">' + esc(rein(unter.textContent)) + '</span>' : '') + '</div>' +
      '<div class="dk-name who"><small>Name</small><span class="dk-linie"></span></div>' +
      '<div class="dk-k"><small>Klasse</small><span class="dk-linie"></span></div><div class="dk-d"><small>Datum</small><span class="dk-linie"></span></div>' +
      '<div class="dk-meta">' + (basis.length ? '<span>' + basis.join(' · ') + '</span>' : '') + (zusatz.length ? '<span>' + zusatz.join(' · ') + '</span>' : '') + '</div>';
    hb.insertBefore(k, hb.firstChild); hb.insertBefore(L, k.nextSibling); hb.appendChild(D);
    hb.classList.add('kopf-an');
    kopfName();
    /* Angaben: am PC offen, am Handy hinter ⓘ */
    var dd = $('details.angaben', k), mq = window.matchMedia ? window.matchMedia('(min-width:701px)') : null;
    function angaben() { if (dd && mq) dd.open = mq.matches; }
    angaben(); if (mq) { if (mq.addEventListener) mq.addEventListener('change', angaben); else if (mq.addListener) mq.addListener(angaben); }
  })();
