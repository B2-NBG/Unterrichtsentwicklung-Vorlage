    /* ---------- Zeichenfeld: Werkzeuge, Hintergrund, Leinwand ---------- */

    var gM = document.createElement('div'); gM.className = 'gn-grp';
    function waehleTool(tid) {
      if (tool === 'l' && tid !== 'l') clearSelection(false);
      if (tid === 'h' && tool !== 'h') {
        letzteStiftFarbe = farbe;
        if (farbe <= 1) farbe = letzteMarkerFarbe;
      } else if (tid !== 'h' && tid !== 'e' && tid !== 'l' && tool === 'h') {
        letzteMarkerFarbe = farbe;
        if (farbe === 11) farbe = letzteStiftFarbe;
      }
      tool = tid;
      if (PEN_IDS.indexOf(tid) >= 0) activePen = tid;
      if (DRAW_OK[tid]) lastPenTool = tid;
      updateUI();
    }
    var toolBtns = ['pen', 'h', 'e', 'l'].map(function (tid) {
      var tip = tid === 'pen' ? 'Kugelschreiber (2. Klick für Füller, Bleistift & Optionen)'
        : tid === 'h' ? 'Marker (2. Klick für Optionen)'
        : tid === 'e' ? 'Radierer (2. Klick für Pixel / Strich)'
        : 'Lasso: Schrift einkreisen und verschieben';
      var b = mkIc(tid === 'pen' ? SVG[activePen] : SVG[tid], tip, function (el) {
        if (gesperrt) return;
        if (tid === 'pen') {
          if (PEN_IDS.indexOf(tool) >= 0) openPopover(el, 'pen-opts');
          else { closeAllPopovers(); waehleTool(activePen); }
          return;
        }
        if (tool === tid) {
          if (tid !== 'l') openPopover(el, tid === 'e' ? 'eraser' : 'marker-opts');
          else if (selIndices.length) clearSelection(false);
        } else {
          closeAllPopovers();
          waehleTool(tid);
        }
      });
      if (tid === 'pen') b.insertAdjacentHTML('beforeend', '<span class="gn-caret"></span>');
      b.insertAdjacentHTML('beforeend', '<span class="gn-uline"></span>');
      gM.appendChild(b);
      return { id: tid, el: b };
    });

    var gR = document.createElement('div'); gR.className = 'gn-grp gn-grp-r';
    var szBtns = [2, 4, 7].map(function (px, idx) {
      var sb = document.createElement('button');
      sb.type = 'button'; sb.className = 'gn-sz'; sb.title = ['Fein', 'Mittel', 'Stark'][idx];
      sb.setAttribute('aria-label', 'Stärke ' + ['Fein', 'Mittel', 'Stark'][idx]);
      sb.innerHTML = '<i style="height:' + px + 'px"></i>';
      sb.addEventListener('click', function (ev) { ev.stopPropagation(); if (gesperrt || tool === 'l') return; if (tool === 'e') eraserSizeIdx = idx; else sizeIdx = idx; updateUI(); });
      gR.appendChild(sb);
      return sb;
    });
    var sepA = document.createElement('span'); sepA.className = 'gn-sep'; gR.appendChild(sepA);
    var favBtns = [0, 2, 5, 6, 11].map(function (cid) {
      var sw = document.createElement('button');
      sw.type = 'button'; sw.className = 'gn-sw'; sw.style.setProperty('--sw', FARBEN[cid].hex);
      sw.title = FARBEN[cid].name; sw.setAttribute('aria-label', FARBEN[cid].name);
      sw.innerHTML = '<i></i>';
      sw.addEventListener('click', function (ev) {
        ev.stopPropagation(); if (gesperrt) return;
        waehleFarbe(cid);
      });
      gR.appendChild(sw);
      return { id: cid, el: sw };
    });
    var bMore = document.createElement('button');
    bMore.type = 'button'; bMore.className = 'gn-more'; bMore.title = 'Alle 12 Farben'; bMore.setAttribute('aria-label', 'Alle 12 Farben');
    bMore.addEventListener('click', function (ev) { ev.stopPropagation(); openPopover(bMore, 'color'); });
    gR.appendChild(bMore);

    var sepB = document.createElement('span'); sepB.className = 'gn-sep'; gR.appendChild(sepB);
    var bBg = mkIc(SVG.grid, 'Hintergrund wählen (Karo, Liniert, Punkte, Blanko)', function (el) { openPopover(el, 'bg'); });
    var bPalm = mkIc(SVG.palm, 'Nur Stift aktiv: Finger scrollt, Stift/Maus zeichnet', function () {
      if (gesperrt) return;
      penOnlyGlobal = !penOnlyGlobal;
      instanzen.forEach(function (x) { x.updateUI(); });
      showToast(penOnlyGlobal ? 'Nur Stift an (Finger verschiebt Seite)' : 'Finger-Zeichnen erlaubt');
    });
    var bExp = mkIc(SVG.exp, 'Feldhöhe umschalten', function () {
      if (gesperrt) return;
      hIdx = (hIdx + 1) % HOEHEN.length;
      parkeLive();
      zeichneBase(false);
      zeichneLive();
      posLassoAct();
      if (striche.length) schreibeDaten(false);
      updateUI();
    });
    gR.appendChild(bBg); gR.appendChild(bPalm); gR.appendChild(bExp);

    var bCalc = mkIc(SVG.calc, 'Taschenrechner öffnen oder schließen', function () { calcCtrl.toggle(); });
    bCalc.classList.add('gn-calc-btn');
    calcCtrl.regBtn(bCalc);

    bar.appendChild(gL); bar.appendChild(gM); bar.appendChild(gR); bar.appendChild(bCalc);

    var autoNote = document.createElement('div');
    autoNote.className = 'zf-note screen-only no-pdf' + (istAutoText ? '' : ' is-info');
    var mitErgebnis = !!(ta.closest('.task') && ta.closest('.task').querySelector('input[data-ok]'));
    autoNote.textContent = istAutoText
      ? 'Hinweis: Was du mit dem Stift schreibst, wird gespeichert und mitgedruckt, aber nicht geprüft. Für das Prüfen tippe deine Antwort mit „Tastatur“ ein.'
      : mitErgebnis
        ? 'Rechenblatt für deinen Rechenweg. Das Ergebnis tippst du in das Ergebnisfeld: Nur das wird beim Prüfen bewertet. Deine Rechnung wird gespeichert und mitgedruckt.'
        : 'Hinweis: Was du hier schreibst oder zeichnest, wird gespeichert und mitgedruckt, aber nicht automatisch geprüft.';
    autoNote.hidden = true;

    wrap.appendChild(aufBtn);
    wrap.appendChild(bar);
    wrap.appendChild(stage);
    wrap.appendChild(autoNote);
    wrap.appendChild(pop);
    ta.parentNode.insertBefore(wrap, ta);

    function resizeBase() {
      var h = logH(), bw = Math.round(LOG_W * SCALE), bh = Math.round(h * SCALE);
      if (cvBase.width !== bw || cvBase.height !== bh) {
        cvBase.width = bw; cvBase.height = bh;
        cvBase.style.aspectRatio = LOG_W + ' / ' + h;
      }
    }
    function ensureLive() {
      if (aktiveLiveInst && aktiveLiveInst !== instObj && !aktiveLiveInst.hatLiveBedarf()) aktiveLiveInst.parkeLive();
      aktiveLiveInst = instObj;
      var h = logH(), bw = Math.round(LOG_W * SCALE), bh = Math.round(h * SCALE);
      if (cvLive.width !== bw || cvLive.height !== bh) {
        cvLive.width = bw; cvLive.height = bh;
      }
    }
    function parkeLive() {
      if (cvLive.width !== 1 || cvLive.height !== 1) { cvLive.width = 1; cvLive.height = 1; }
      if (aktiveLiveInst === instObj) aktiveLiveInst = null;
    }
    function setBaseTransform() {
      var h = logH();
      ctxBase.setTransform(cvBase.width / LOG_W, 0, 0, cvBase.height / h, 0, 0);
    }
    function setLiveTransform() {
      var h = logH();
      ctxLive.setTransform(cvLive.width / LOG_W, 0, 0, cvLive.height / h, 0, 0);
    }

    function zeichneHintergrund(h, art) {
      ctxBase.fillStyle = '#ffffff';
      ctxBase.fillRect(0, 0, LOG_W, h);
      if (art === 'b') return;
      if (art === 'p') {
        ctxBase.fillStyle = '#94a3b8';
        for (var y = GRID; y < h; y += GRID) for (var x = GRID; x < LOG_W; x += GRID) ctxBase.fillRect(x - 0.85, y - 0.85, 1.7, 1.7);
        return;
      }
      ctxBase.strokeStyle = druckKontrast ? '#94a3b8' : art === 'l' ? '#cbd5e1' : '#dce5f0';   /* Strg+P: druckfest */
      ctxBase.lineWidth = druckKontrast ? 1 : art === 'l' ? 1 : 0.85;
      ctxBase.beginPath();
      if (art === 'l') {
        for (var ly = ZEILE; ly < h - 6; ly += ZEILE) { ctxBase.moveTo(14, ly + 0.5); ctxBase.lineTo(LOG_W - 14, ly + 0.5); }
      } else {
        for (var gx = GRID; gx < LOG_W; gx += GRID) { ctxBase.moveTo(gx + 0.5, 0); ctxBase.lineTo(gx + 0.5, h); }
        for (var gy = GRID; gy < h; gy += GRID) { ctxBase.moveTo(0, gy + 0.5); ctxBase.lineTo(LOG_W, gy + 0.5); }
      }
      ctxBase.stroke();
    }

    function zeichneBase(ohneStriche, skipSet) {
      resizeBase();
      var h = logH();
      setBaseTransform();
      zeichneHintergrund(h, ohneStriche ? defBg : bg);
      if (!ohneStriche) {
        striche.forEach(function (st, idx) { if ((!skipSet || !skipSet[idx]) && st.t === 'h') renderStrich(ctxBase, st); });
        striche.forEach(function (st, idx) { if ((!skipSet || !skipSet[idx]) && st.t !== 'h') renderStrich(ctxBase, st); });
      }
      emptyHint.hidden = ohneStriche || striche.length > 0 || !!aktStrich || gesperrt;
    }

    function zeichneLive() {
      var braucht = !!(aktStrich || (lassoPath && lassoPath.length > 1) || (selIndices.length && selBox));
      if (!braucht) {
        if (cvLive.width > 1) { setLiveTransform(); ctxLive.clearRect(0, 0, LOG_W, logH()); }
        return;
      }
      ensureLive();
      var h = logH();
      setLiveTransform();
      ctxLive.clearRect(0, 0, LOG_W, h);
      if (aktStrich) renderStrich(ctxLive, aktStrich);
      if (lassoPath && lassoPath.length > 1) {
        ctxLive.save();
        ctxLive.beginPath();
        ctxLive.moveTo(lassoPath[0][0], lassoPath[0][1]);
        for (var li = 1; li < lassoPath.length; li++) ctxLive.lineTo(lassoPath[li][0], lassoPath[li][1]);
        ctxLive.closePath();
        ctxLive.fillStyle = 'rgba(29, 78, 216, 0.08)';
        ctxLive.fill();
        ctxLive.strokeStyle = '#1d4ed8';
        ctxLive.lineWidth = 1.6;
        ctxLive.setLineDash([5, 4]);
        ctxLive.stroke();
        ctxLive.restore();
      }
      if (selIndices.length && selBox) {
        var dx = lassoDrag ? lassoDrag.dx : 0, dy = lassoDrag ? lassoDrag.dy : 0;
        if (lassoDrag) {
          ctxLive.save();
          ctxLive.translate(dx, dy);
          selIndices.forEach(function (idx) { if (striche[idx] && striche[idx].t === 'h') renderStrich(ctxLive, striche[idx]); });
          selIndices.forEach(function (idx) { if (striche[idx] && striche[idx].t !== 'h') renderStrich(ctxLive, striche[idx]); });
          ctxLive.restore();
        }
        var bx = selBox.x0 + dx, by = selBox.y0 + dy, bw = selBox.x1 - selBox.x0, bh = selBox.y1 - selBox.y0;
        ctxLive.save();
        ctxLive.fillStyle = 'rgba(29, 78, 216, 0.06)';
        ctxLive.fillRect(bx, by, bw, bh);
        ctxLive.strokeStyle = '#1d4ed8';
        ctxLive.lineWidth = 1.5;
        ctxLive.setLineDash([5, 4]);
        ctxLive.strokeRect(bx, by, bw, bh);
        ctxLive.setLineDash([]);
        ctxLive.fillStyle = '#ffffff';
        [[bx, by], [bx + bw, by], [bx, by + bh], [bx + bw, by + bh]].forEach(function (c) {
          ctxLive.beginPath(); ctxLive.arc(c[0], c[1], 3.3, 0, Math.PI * 2); ctxLive.fill(); ctxLive.stroke();
        });
        ctxLive.restore();
      }
    }
