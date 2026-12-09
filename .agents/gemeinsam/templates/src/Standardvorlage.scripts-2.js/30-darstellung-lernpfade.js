  /* ---------- Modul-Darstellung: Karten, Sozialform-Icons, Material-Bezug & Lehrkraft-Streifen ---------- */
  var INFO_RX = [
    [/^(Handlungssituation|Situation|Fallbeschreibung|Fall|Der Betrieb|Einstieg)/i, 'sit'],
    [/^(Faktenkarte)/i, 'fakt'],
    [/^(Material|Dokument|Gesetz|Wartungsplan|Schmierplan|Zeichnung)/i, 'mat'],
    [/^(Positionen)/i, 'pos'],
    [/^(Quellen)/i, 'quelle'],
    [/^(Information|Zeitplan|Arbeitsformen|Was wird bewertet|Lernziele|Wortliste|So arbeitest|Wichtig)/i, 'info']
  ];
  var ROLLE_IC = { einstieg: 'sit', info: 'info', material: 'mat', fakt: 'fakt', position: 'pos', quelle: 'quelle' };
  var ARBEIT_RX = /^(Partnerarbeit|Einzelarbeit|Gruppenarbeit|Plenum|Übung|Ihr Auftrag|Dein Auftrag|Auftrag|So läuft|So arbeitet|Ablauf|Handlungsprodukt|Werkzeug|Akte)/i;

  function decorateModules() {
    /* Karten und Info-Boxen */
    $$('main .card, main .box, main .merke, main .warn').forEach(function (el) {
      if (el.id === 'stepResult' || el.id === 'chResult' || el.id === 'subNote' || el.classList.contains('sol-only')) return;
      var ph = phaseFor(el), form = (el.getAttribute('data-form') || ph.form || '').toLowerCase();
      var rolle = (el.getAttribute('data-rolle') || '').toLowerCase(), tag = el.querySelector(':scope > .tag');
      var hasTask = !!el.querySelector('.task');
      if (el.classList.contains('card') && !el.classList.contains('sf') && !el.classList.contains('ic')) {
        var tagTxt = tag ? tag.textContent.trim() : '';
        if (form && FORMS[form] && (hasTask || rolle === 'aufgabe' || rolle === 'uebung' || rolle === 'sicherung' || rolle === 'pruefung' || rolle === 'streitfrage' || (tagTxt && ARBEIT_RX.test(tagTxt)))) {
          el.classList.add('sf', 'sf-' + form);
          if (tag) {
            var fName = FORMS[form];
            if (tagTxt.toLowerCase().indexOf(fName.toLowerCase()) !== 0) tag.textContent = fName + (tagTxt ? ' · ' + tagTxt : '');
            tag.classList.add('sf-tag');
            if (!tag.querySelector('.sf-ico')) tag.insertAdjacentHTML('afterbegin', '<i class="sf-ico" aria-hidden="true"></i>');
          }
        } else if (!hasTask) {
          var ic = ROLLE_IC[rolle] || '';
          if (!ic && tagTxt) { for (var r = 0; r < INFO_RX.length; r++) { if (INFO_RX[r][0].test(tagTxt)) { ic = INFO_RX[r][1]; break; } } }
          if (ic) {
            el.classList.add('ic', 'ic-' + ic);
            if (tag && !tag.querySelector('.ic-ico')) tag.insertAdjacentHTML('afterbegin', '<i class="ic-ico" aria-hidden="true"></i>');
          }
        }
      } else if (el.classList.contains('box') && el.classList.contains('gesetz') && !el.classList.contains('ic')) {
        el.classList.add('ic', 'ic-mat');
        var b0 = el.querySelector('p > b:first-child');
        if (b0 && !b0.querySelector('.ic-ico')) b0.insertAdjacentHTML('afterbegin', '<i class="ic-ico" aria-hidden="true"></i>');
      }
      addTeacherStrip(el, ph);
    });
    /* Aufgaben: Sozialform-Symbol im Titel, optionaler Material-Querverweis, Lehrkraft-Metadaten */
    tasks.forEach(function (t) {
      var ph = phaseFor(t), form = (t.getAttribute('data-form') || ph.form || '').toLowerCase();
      var tt = t.querySelector('.tt');
      if (tt && form && FORMS[form] && !tt.querySelector('.sf-mini')) {
        tt.insertAdjacentHTML('afterbegin', '<span class="sf-mini sf-' + form + ' no-pdf" role="img" aria-label="' + esc(FORMS[form]) + '" title="' + esc(FORMS[form]) + '"><i class="sf-ico"></i></span>');
      }
      var bez = (t.getAttribute('data-bezug') || '').trim();
      if (bez && tt) {
        var sp = bez.indexOf(':'), sel = (sp > 0 ? bez.slice(0, sp) : bez).trim(), bName = (sp > 0 ? bez.slice(sp + 1) : 'Material auf dieser Seite').trim();
        if (sel && !t.querySelector('a.sprung-link')) {
          var mp = document.createElement('p');
          mp.className = 'mat-bezug screen-only no-pdf';
          mp.innerHTML = '<a href="' + esc(sel.charAt(0) === '#' ? sel : '#') + '" class="sprung-link" data-ziel="sel:' + esc(sel) + '">Material öffnen: ' + esc(bName) + '</a>';
          tt.insertAdjacentElement('afterend', mp);
        }
      }
      addTeacherStrip(t, ph);
    });
  }
  function isStandOld(st) {
    var m = /^(\d{4})-(\d{2})/.exec(String(st || '').trim()); if (!m) return false;
    var now = new Date(), months = (now.getFullYear() - (+m[1])) * 12 + (now.getMonth() + 1 - (+m[2]));
    return months > 6;
  }
  function addTeacherStrip(el, ph) {
    if (el.querySelector(':scope > .lk-meta')) return;
    var chips = [];
    var rolle = el.getAttribute('data-rolle'), typ = el.getAttribute('data-typ'), mn = parseMin(el.getAttribute('data-min'));
    var afb = el.getAttribute('data-afb'), th = el.getAttribute('data-thema'), ort = el.getAttribute('data-ort') || ph.ort;
    var mat = el.getAttribute('data-material'), st = el.getAttribute('data-stand'), pf = el.getAttribute('data-pfad');
    if (rolle) chips.push(['Rolle: ' + rolle, false]);
    if (typ) chips.push(['Typ: ' + typ, false]);
    if (mn) chips.push([String(mn).replace('.', ',') + ' Min', false]);
    if (afb) chips.push(['AFB ' + afb, false]);
    if (th) chips.push(['Thema: ' + th, false]);
    if (ort) chips.push(['Ort: ' + ort, false]);
    if (mat) chips.push(['Material: ' + mat, false]);
    if (pf) chips.push(['Pfad: ' + pf, false]);
    if (st) chips.push(['Stand: ' + st + (isStandOld(st) ? ' (prüfen!)' : ''), isStandOld(st)]);
    if (!chips.length) return;
    var d = document.createElement('div');
    d.className = 'lk-meta sol-only no-pdf';
    d.innerHTML = chips.map(function (c) { return '<span' + (c[1] ? ' class="alt"' : '') + '>' + esc(c[0]) + '</span>'; }).join('');
    var before = el.querySelector(':scope > details.sol') || el.querySelector(':scope > .sol-note');
    if (before) el.insertBefore(d, before); else el.appendChild(d);
  }
  decorateModules();

  /* Lernpfad-Auswahlleisten aufbauen */
  var pfadBars = {};
  Object.keys(pfadGroups).forEach(function (g) {
    var grp = pfadGroups[g]; if (grp.order.length < 2) return;
    var bar = document.createElement('div');
    bar.className = 'pfad-wahl screen-only no-pdf';
    bar.innerHTML = '<b>Lernpfad wählen:</b>';
    grp.order.forEach(function (z) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'pfad-btn'; b.setAttribute('data-z', z);
      b.textContent = grp.titles[z] || ('Pfad ' + z.toUpperCase());
      b.addEventListener('click', function () {
        pfadState[g] = z; pfadShowAll[g] = false;
        hold = false; if (!lms || !lms.connected) offlineDirty = true;
        syncPfadUI(); update(); saveSoon();
      });
      bar.appendChild(b);
    });
    var allB = document.createElement('button');
    allB.type = 'button'; allB.className = 'pfad-btn'; allB.setAttribute('data-z', '*'); allB.textContent = 'Alle zeigen';
    allB.addEventListener('click', function () { pfadShowAll[g] = !pfadShowAll[g]; syncPfadUI(); });
    bar.appendChild(allB);
    grp.firstEl.parentNode.insertBefore(bar, grp.firstEl);
    pfadBars[g] = bar;
  });
  function syncPfadUI() {
    Object.keys(pfadGroups).forEach(function (g) {
      var act = activeBranch(g), showAll = !!pfadShowAll[g], bar = pfadBars[g];
      if (bar) {
        $$('.pfad-btn', bar).forEach(function (b) {
          var z = b.getAttribute('data-z');
          b.setAttribute('aria-pressed', (z === '*' ? showAll : (!showAll && z === act)) ? 'true' : 'false');
        });
      }
      pfadGroups[g].nodes.forEach(function (item) {
        if (item.z === act) { item.el.removeAttribute('data-pfad-aus'); item.el.classList.remove('pfad-zeigen'); }
        else { item.el.setAttribute('data-pfad-aus', '1'); item.el.classList.toggle('pfad-zeigen', showAll); }
      });
    });
  }

