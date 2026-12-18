  /* ---------- Zeichenfeld: Feld bauen, Werkzeugleiste und Menüs ---------- */
  function closeAllPopovers() {
    if (!hatOffenesPop) return;
    hatOffenesPop = false;
    instanzen.forEach(function (x) { x.closePop(); });
  }
  document.addEventListener('click', closeAllPopovers);

  function baueFeld(ta) {
    var inp = ta.nextElementSibling;
    if (!inp || !inp.classList.contains('zf-data')) return;
    var istAutoText = ta.hasAttribute('data-keys');
    var defBg = BG_OK[ta.getAttribute('data-bg')] ? ta.getAttribute('data-bg') : 'k';
    var defModus = istAutoText ? 'text' : 'stift';

    var wrap = document.createElement('div'); wrap.className = 'zf-wrap';
    var bar = document.createElement('div'); bar.className = 'gn-bar screen-only no-pdf';
    var stage = document.createElement('div'); stage.className = 'zf-stage'; stage.setAttribute('data-zf', instanzen.length);
    var cbox = document.createElement('div'); cbox.className = 'zf-cbox';
    var cvBase = document.createElement('canvas'); cvBase.className = 'zf-cv is-draw';
    cvBase.setAttribute('aria-label', 'Zeichenfeld für deine Antwort');
    var cvLive = document.createElement('canvas'); cvLive.className = 'zf-cv-live screen-only no-pdf';
    cvLive.width = 1; cvLive.height = 1;   /* Spart ~50 MB GPU-Speicher auf dem iPad: nur das gerade genutzte Feld hält einen Retina-Live-Layer */
    var ring = document.createElement('div'); ring.className = 'gn-ring screen-only no-pdf';
    var lassoAct = document.createElement('div'); lassoAct.className = 'gn-lasso-act screen-only no-pdf';
    lassoAct.innerHTML = '<span>Ziehen zum Verschieben</span>' +
      '<button type="button" class="gn-lasso-btn is-del" data-la="del" title="Ausgewählte Striche löschen">' + SVG.trash + 'Löschen</button>' +
      '<button type="button" class="gn-lasso-btn" data-la="off" title="Auswahl aufheben">×</button>';
    var emptyHint = document.createElement('span'); emptyHint.className = 'zf-empty-hint screen-only no-pdf';
    emptyHint.textContent = istAutoText ? 'Hier mit dem Stift schreiben oder skizzieren (Finger scrollt) …' : 'Hier mit Apple Pencil / Stift oder Maus rechnen (Finger scrollt) …';
    var toast = document.createElement('div'); toast.className = 'gn-toast screen-only no-pdf';
    cbox.appendChild(cvBase); cbox.appendChild(cvLive); cbox.appendChild(ring); cbox.appendChild(lassoAct);
    stage.appendChild(cbox); stage.appendChild(emptyHint); stage.appendChild(toast);

    /* Opaque Metal-Fast-Path auf Safari/iPadOS für die Papier-Ebene ({ alpha: false }) */
    var ctxBase = cvBase.getContext('2d', { alpha: false }) || cvBase.getContext('2d');
    var ctxLive = cvLive.getContext('2d');
    var striche = [], undoStack = [], redoStack = [], hIdx = 0, bg = defBg;
    var activePen = 'k', tool = 'k', lastPenTool = 'k', eraserMode = 'pixel', sizeIdx = 1, eraserSizeIdx = 0;
    var farbe = 0, letzteStiftFarbe = 0, letzteMarkerFarbe = 11;
    var modus = defModus;
    var aktiv = null, aktStrich = null, radierGeloescht = false, lastWritten = '';
    var holdTimer = null, snappedStraight = false, twoFingerStart = 0, toastTimer = null;
    var selIndices = [], selBox = null, lassoPath = null, lassoDrag = null;
    var cvRect = null, livePrevW = null, istDirty = false, penLockTimer = 0, instObj = null;
    var zu = false, offenGewollt = false;   /* eingeklappt: Gerät ohne Stift/Touch und Rechenblatt leer */
    var aufBtn = document.createElement('button');
    aufBtn.type = 'button'; aufBtn.className = 'zf-auf screen-only no-pdf';
    aufBtn.innerHTML = SVG.k + '<span>Rechenblatt öffnen (Nebenrechnung mit Stift oder Tastatur)</span>';
    aufBtn.addEventListener('click', function (ev) { ev.stopPropagation(); aufklappen(true); });
    function aufklappen(gewollt) {
      if (!zu) return;
      if (gewollt) offenGewollt = true;
      zu = false; modus = 'stift'; zeichneBase(imLeerdruck); updateUI();
    }

    function posLassoAct() {
      if (!selBox || !selIndices.length || lassoDrag) { lassoAct.classList.remove('open'); return; }
      var r = cvBase.getBoundingClientRect();
      var sx = (r.width || LOG_W) / LOG_W, sy = (r.height || logH()) / logH();
      lassoAct.classList.add('open');
      var aw = lassoAct.offsetWidth || 180, ah = lassoAct.offsetHeight || 28;
      var cx = ((selBox.x0 + selBox.x1) * 0.5) * sx;
      var topPx = selBox.y0 * sy - ah - 8;
      if (topPx < 6) topPx = Math.min((r.height || logH()) - ah - 6, selBox.y1 * sy + 8);
      var leftPx = Math.max(6, Math.min((r.width || LOG_W) - aw - 6, cx - aw * 0.5));
      lassoAct.style.left = leftPx + 'px';
      lassoAct.style.top = Math.max(6, topPx) + 'px';
    }
    function clearSelection(redrawBase) {
      var hatte = selIndices.length > 0 || !!lassoPath || !!lassoDrag;
      selIndices = []; selBox = null; lassoPath = null; lassoDrag = null;
      lassoAct.classList.remove('open');
      cvBase.classList.remove('is-move', 'is-moving');
      if (hatte) {
        if (redrawBase) zeichneBase(false);
        zeichneLive();
      }
    }
    lassoAct.addEventListener('click', function (ev) {
      ev.stopPropagation();
      var b = ev.target.closest('button[data-la]');
      if (!b || gesperrt) return;
      var act = b.getAttribute('data-la');
      if (act === 'del' && selIndices.length) {
        merkeUndo();
        var rm = {};
        selIndices.forEach(function (idx) { rm[idx] = 1; });
        striche = striche.filter(function (_s, idx) { return !rm[idx]; });
        clearSelection(false);
        zeichneBase(false); schreibeDaten(); updateUI(); showToast('Auswahl gelöscht');
      } else if (act === 'off') {
        clearSelection(false);
      }
    });

    function waehleFarbe(cid) {
      farbe = cid;
      if (tool === 'l' && selIndices.length) {
        merkeUndo();
        var colMap = {};
        selIndices.forEach(function (idx) { colMap[idx] = 1; });
        striche = striche.map(function (st, idx) {
          return colMap[idx] ? { t: st.t, c: cid, s: st.s, p: st.p } : st;
        });
        zeichneBase(false); zeichneLive(); schreibeDaten(true); updateUI();
        showToast('Farbe geändert');
        return;
      }
      if (tool === 'h') letzteMarkerFarbe = cid; else letzteStiftFarbe = cid;
      if (tool === 'e' || tool === 'l') { clearSelection(false); tool = lastPenTool; }
      updateUI();
    }

    function showToast(msg) {
      toast.textContent = msg; toast.classList.add('show');
      clearTimeout(toastTimer); toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 1700);
    }
    function logH() { return HOEHEN[hIdx]; }
    function curWidth() { return (TOOLS[tool] || TOOLS.f).sizes[tool === 'e' ? eraserSizeIdx : sizeIdx]; }

    function mkIc(svg, title, onClick, txt) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'gn-ic'; b.title = title; b.setAttribute('aria-label', title);
      b.innerHTML = svg + (txt ? '<span>' + txt + '</span>' : '');
      b.addEventListener('click', function (ev) { ev.stopPropagation(); onClick(b); });
      return b;
    }

    var pop = document.createElement('div'); pop.className = 'gn-pop screen-only no-pdf';

    function openPopover(anchor, kind) {
      if (gesperrt) return;
      var wasSame = pop.classList.contains('open') && pop._a === anchor && pop._k === kind;
      closeAllPopovers();
      if (wasSame) return;
      pop._a = anchor; pop._k = kind; pop.innerHTML = '';

      if (kind === 'pen-opts') {
        var sp = document.createElement('div'); sp.className = 'gn-pop-sec';
        sp.innerHTML = '<span class="gn-pop-lbl">Stiftart</span>';
        var rp = document.createElement('div'); rp.className = 'gn-pop-row';
        PEN_IDS.forEach(function (pid) {
          var b = document.createElement('button'); b.type = 'button'; b.className = 'gn-pill';
          b.innerHTML = SVG[pid] + '<span>' + TOOLS[pid].label + '</span>';
          b.setAttribute('aria-pressed', activePen === pid ? 'true' : 'false');
          b.addEventListener('click', function (ev) {
            ev.stopPropagation();
            activePen = pid; waehleTool(pid);
            showToast(TOOLS[pid].label + ' aktiv');
            closeAllPopovers();
          });
          rp.appendChild(b);
        });
        sp.appendChild(rp); pop.appendChild(sp);
      }
      if (kind === 'color' || kind === 'pen-opts' || kind === 'marker-opts') {
        var s1 = document.createElement('div'); s1.className = 'gn-pop-sec';
        s1.innerHTML = '<span class="gn-pop-lbl">Farbe (12 Farben)</span>';
        var gr = document.createElement('div'); gr.className = 'gn-pop-grid';
        FARBEN.forEach(function (c) {
          var sw = document.createElement('button');
          sw.type = 'button'; sw.className = 'gn-sw'; sw.style.setProperty('--sw', c.hex);
          sw.title = c.name; sw.setAttribute('aria-label', c.name);
          sw.setAttribute('aria-pressed', farbe === c.id ? 'true' : 'false');
          sw.innerHTML = '<i></i>';
          sw.addEventListener('click', function (ev) {
            ev.stopPropagation();
            waehleFarbe(c.id);
            closeAllPopovers();
          });
          gr.appendChild(sw);
        });
        s1.appendChild(gr); pop.appendChild(s1);
      }
      if (kind === 'pen-opts' || kind === 'marker-opts') {
        var s2 = document.createElement('div'); s2.className = 'gn-pop-sec';
        s2.innerHTML = '<span class="gn-pop-lbl">Strichstärke</span>';
        var r2 = document.createElement('div'); r2.className = 'gn-pop-row';
        ['Fein', 'Mittel', 'Stark'].forEach(function (nm, idx) {
          var b = document.createElement('button'); b.type = 'button'; b.className = 'gn-pill'; b.textContent = nm;
          b.setAttribute('aria-pressed', sizeIdx === idx ? 'true' : 'false');
          b.addEventListener('click', function (ev) { ev.stopPropagation(); sizeIdx = idx; updateUI(); closeAllPopovers(); });
          r2.appendChild(b);
        });
        s2.appendChild(r2); pop.appendChild(s2);
      }
      if (kind === 'eraser') {
        var se = document.createElement('div'); se.className = 'gn-pop-sec';
        se.innerHTML = '<span class="gn-pop-lbl">Radierer-Art</span>';
        var re = document.createElement('div'); re.className = 'gn-pop-row';
        [{ id: 'pixel', lbl: 'Pixelradierer', ic: SVG.erPix }, { id: 'stroke', lbl: 'Strichradierer', ic: SVG.erStr }].forEach(function (em) {
          var b = document.createElement('button'); b.type = 'button'; b.className = 'gn-pill';
          b.innerHTML = em.ic + '<span>' + em.lbl + '</span>';
          b.setAttribute('aria-pressed', eraserMode === em.id ? 'true' : 'false');
          b.addEventListener('click', function (ev) {
            ev.stopPropagation(); eraserMode = em.id; tool = 'e'; updateUI();
            showToast(em.lbl + ' aktiv'); closeAllPopovers();
          });
          re.appendChild(b);
        });
        se.appendChild(re); pop.appendChild(se);

        var ses = document.createElement('div'); ses.className = 'gn-pop-sec';
        ses.innerHTML = '<span class="gn-pop-lbl">Radierer-Größe</span>';
        var res = document.createElement('div'); res.className = 'gn-pop-row';
        ['Klein', 'Mittel', 'Groß'].forEach(function (nm, idx) {
          var b = document.createElement('button'); b.type = 'button'; b.className = 'gn-pill'; b.textContent = nm;
          b.setAttribute('aria-pressed', eraserSizeIdx === idx ? 'true' : 'false');
          b.addEventListener('click', function (ev) { ev.stopPropagation(); eraserSizeIdx = idx; updateUI(); closeAllPopovers(); });
          res.appendChild(b);
        });
        ses.appendChild(res); pop.appendChild(ses);

        var clr = document.createElement('button'); clr.type = 'button'; clr.className = 'gn-pill'; clr.style.width = '100%';
        clr.innerHTML = SVG.trash + '<span>Ganzes Feld leeren</span>';
        clr.addEventListener('click', function (ev) {
          ev.stopPropagation();
          if (striche.length) { clearSelection(false); merkeUndo(); striche = []; zeichneBase(false); schreibeDaten(); updateUI(); showToast('Feld geleert'); }
          closeAllPopovers();
        });
        pop.appendChild(clr);
      }
      if (kind === 'bg') {
        var sb = document.createElement('div'); sb.className = 'gn-pop-sec';
        sb.innerHTML = '<span class="gn-pop-lbl">Papier-Hintergrund</span>';
        var rb = document.createElement('div'); rb.className = 'gn-pop-row';
        BGS.forEach(function (item) {
          var b = document.createElement('button'); b.type = 'button'; b.className = 'gn-pill'; b.textContent = item.label;
          b.setAttribute('aria-pressed', bg === item.id ? 'true' : 'false');
          b.addEventListener('click', function (ev) {
            ev.stopPropagation(); bg = item.id; zeichneBase(imLeerdruck);
            if (striche.length) schreibeDaten();
            updateUI(); showToast('Hintergrund: ' + item.label); closeAllPopovers();
          });
          rb.appendChild(b);
        });
        sb.appendChild(rb); pop.appendChild(sb);
      }
      pop.classList.add('open');
      hatOffenesPop = true;
      var rr = wrap.getBoundingClientRect(), br = anchor.getBoundingClientRect();
      var left = Math.max(6, Math.min(rr.width - pop.offsetWidth - 6, br.left - rr.left + br.width / 2 - pop.offsetWidth / 2));
      pop.style.left = left + 'px';
      pop.style.top = (br.bottom - rr.top + 6) + 'px';
    }

    /* GoodNotes-Classic-Toolbar */
    var gL = document.createElement('div'); gL.className = 'gn-grp';
    var seg = document.createElement('div'); seg.className = 'gn-seg';
    var bStift = mkIc(SVG.k, 'Stift-Modus', function () { modus = 'stift'; offenGewollt = true; zeichneBase(imLeerdruck); updateUI(); }, 'Stift');
    var bText = mkIc(SVG.key, 'Tastatur-Modus', function () { modus = 'text'; offenGewollt = true; clearSelection(false); parkeLive(); closeAllPopovers(); updateUI(); if (!gesperrt) ta.focus(); }, 'Tastatur');
    seg.appendChild(bStift); seg.appendChild(bText);
    var bUndo = mkIc(SVG.undo, 'Rückgängig (auch 2-Finger-Tippen)', doUndo);
    var bRedo = mkIc(SVG.redo, 'Wiederherstellen', doRedo);
    gL.appendChild(seg); gL.appendChild(bUndo); gL.appendChild(bRedo);
