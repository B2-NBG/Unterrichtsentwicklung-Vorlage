    /* ---------- Zeichenfeld: Rückgängig, Druck-Markierung, Speichern und Laden ---------- */
    /* O(1) Zero-Allocation-Undo durch unveränderliche Strich-Objekte (keine GC-Pausen nach vielen Rechenzeilen) */
    function cloneStriche() { return striche.slice(); }
    function merkeUndo() {
      undoStack.push(cloneStriche());
      if (undoStack.length > 35) undoStack.shift();
      redoStack = [];
    }
    function doUndo() {
      if (gesperrt || !undoStack.length) return;
      clearSelection(false);
      redoStack.push(cloneStriche());
      striche = undoStack.pop();
      zeichneBase(false); schreibeDaten(); updateUI(); showToast('Rückgängig');
    }
    function doRedo() {
      if (gesperrt || !redoStack.length) return;
      clearSelection(false);
      undoStack.push(cloneStriche());
      striche = redoStack.pop();
      zeichneBase(false); schreibeDaten(); updateUI(); showToast('Wiederhergestellt');
    }

    function syncPdfFlags() {
      if (imLeerdruck) {
        if (istAutoText) { stage.classList.add('no-pdf'); ta.classList.remove('no-pdf'); }
        else { stage.classList.remove('no-pdf'); ta.classList.add('no-pdf'); }
        return;
      }
      /* Ausgefüllt gedruckt wird nur, was genutzt wurde (Stift, Getipptes oder beides), egal welcher Modus gerade
         sichtbar ist; ein leeres Rechenblatt druckt nichts, eine leere Schreibaufgabe (data-keys) ihre Schreiblinien. */
      var hatZeich = striche.length > 0, hatText = ta.value.trim().length > 0;
      stage.classList.toggle('no-pdf', !hatZeich);
      ta.classList.toggle('no-pdf', !(hatText || (!hatZeich && istAutoText)));
    }

    /* O(1) inkrementelles Live-Zeichnen: Canvas-Status einmal beim Ansetzen vorbereiten, in pointermove nur noch 1 Segment ziehen */
    var liveBaseSize = 2.1;
    function zeichneLiveStart(st) {
      ensureLive();
      var h = logH();
      setLiveTransform();
      ctxLive.clearRect(0, 0, LOG_W, h);
      var cfg = TOOLS[st.t] || TOOLS.k;
      var col = (FARBEN[st.c] || FARBEN[0]).hex;
      liveBaseSize = cfg.sizes[st.s != null ? st.s : 1] || cfg.sizes[1];
      livePrevW = st.t === 'f' ? fuellerBreite(st.p, 0, liveBaseSize, null) : liveBaseSize;
      if (st.t === 'h') { renderStrich(ctxLive, st); return; }
      ctxLive.fillStyle = col;
      ctxLive.strokeStyle = col;
      ctxLive.lineCap = 'round';
      ctxLive.lineJoin = 'round';
      ctxLive.globalAlpha = st.t === 'p' ? 0.72 : cfg.a;
      ctxLive.lineWidth = livePrevW;
      ctxLive.beginPath();
      ctxLive.arc(st.p[0][0], st.p[0][1], Math.max(1.15, liveBaseSize * 0.54), 0, Math.PI * 2);
      ctxLive.fill();
    }
    function zeichneLiveSeg(st) {
      if (st.t === 'h') { zeichneLive(); return; }
      var pts = st.p, n = pts.length;
      if (n < 2) return;
      var a = pts[n - 2], b = pts[n - 1];
      if (st.t === 'f') {
        var nw = fuellerBreite(pts, n - 1, liveBaseSize, livePrevW);
        ctxLive.lineWidth = ((livePrevW != null ? livePrevW : nw) + nw) * 0.5;
        livePrevW = nw;
      }
      ctxLive.beginPath();
      ctxLive.moveTo(a[0], a[1]);
      ctxLive.lineTo(b[0], b[1]);
      ctxLive.stroke();
    }

    function neuCodieren() {   /* nach höherer Glättungsstufe (pruefeSpeicher): still, das auslösende Feld meldet 'input' */
      if (!striche.length) return;
      inp.value = lastWritten = codiere(striche, logH(), bg, TOL[tolStufe]);
    }
    function schreibeDatenJetzt() {
      istDirty = false;
      var val = codiere(striche, logH(), bg, TOL[tolStufe]);
      if (val === inp.value && val === lastWritten) { syncPdfFlags(); return; }
      lastWritten = val;
      inp.value = val;
      pruefeSpeicher(showToast);
      /* Nur 'input' feuern (nicht doppelt 'input' + 'change'): 95-speichern.js lauscht auf 'input', vermeidet doppelten Seiten-Scan */
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      syncPdfFlags();
    }
    function schreibeDaten(sofort) {
      syncPdfFlags();
      if (sofort) { schreibeDatenJetzt(); return; }
      istDirty = true;
      planeGlobalSave();
    }

    function ladeDaten() {
      clearSelection(false);
      var dec = decodiere(inp.value, defBg);
      lastWritten = inp.value;
      hIdx = Math.max(0, HOEHEN.indexOf(dec.h));
      bg = dec.bg;
      striche = dec.s;
      undoStack = []; redoStack = [];
      if (!striche.length && ta.value.trim()) modus = 'text';
      else if (striche.length && !ta.value.trim()) modus = 'stift';
      else if (!striche.length && !ta.value.trim()) modus = defModus;
      zu = !HAT_TOUCH && !istAutoText && !offenGewollt && !striche.length && !ta.value.trim();
      zeichneBase(imLeerdruck);
      updateUI();
    }

    function updateUI() {
      var istStift = modus === 'stift';
      bStift.setAttribute('aria-pressed', istStift ? 'true' : 'false');
      bText.setAttribute('aria-pressed', istStift ? 'false' : 'true');
      bar.classList.toggle('is-text', !istStift);
      bUndo.hidden = !istStift; bRedo.hidden = !istStift;
      gM.hidden = !istStift; gR.hidden = !istStift;
      autoNote.hidden = !istStift || zu;
      aufBtn.hidden = !zu; bar.classList.toggle('zf-hide', zu);
      stage.classList.toggle('zf-hide', !istStift || zu);
      ta.classList.toggle('zf-hide', istStift || zu);
      bUndo.disabled = gesperrt || !undoStack.length;
      bRedo.disabled = gesperrt || !redoStack.length;
      toolBtns.forEach(function (tb) {
        var istAktiv = tb.id === 'pen' ? (PEN_IDS.indexOf(tool) >= 0) : (tool === tb.id);
        tb.el.setAttribute('aria-pressed', istAktiv ? 'true' : 'false');
        tb.el.disabled = gesperrt;
        tb.el.style.setProperty('--gn-col', tb.id === 'e' ? '#dc2626' : tb.id === 'l' ? '#1d4ed8' : FARBEN[farbe].hex);
        if (tb.id === 'pen') {
          if (tb.el.getAttribute('data-pen') !== activePen) {
            var svgEl = tb.el.querySelector('svg');
            if (svgEl) svgEl.outerHTML = SVG[activePen];
            tb.el.setAttribute('data-pen', activePen);
          }
          tb.el.title = TOOLS[activePen].label + ' (2. Klick für andere Stifte & Optionen)';
          tb.el.setAttribute('aria-label', TOOLS[activePen].label + ' (weitere Stifte im Menü)');
        }
        if (tb.id === 'e') tb.el.title = 'Radierer (' + (eraserMode === 'pixel' ? 'Pixelradierer' : 'Strichradierer') + ' – 2. Klick fürs Menü)';
      });
      var aktSz = tool === 'e' ? eraserSizeIdx : sizeIdx;
      szBtns.forEach(function (sb, idx) { sb.setAttribute('aria-pressed', tool !== 'l' && aktSz === idx ? 'true' : 'false'); sb.disabled = gesperrt || tool === 'l'; });
      favBtns.forEach(function (fb) { fb.el.setAttribute('aria-pressed', tool !== 'e' && tool !== 'l' && farbe === fb.id ? 'true' : 'false'); fb.el.disabled = gesperrt; });
      bMore.disabled = gesperrt; bBg.disabled = gesperrt; bPalm.disabled = gesperrt; bExp.disabled = gesperrt;
      bPalm.setAttribute('aria-pressed', penOnlyGlobal ? 'true' : 'false');
      bPalm.title = penOnlyGlobal ? 'Nur Stift aktiv: Finger verschiebt die Seite, Stift/Maus zeichnet' : 'Finger-Zeichnen aktiv (tippen für Nur Stift)';
      bStift.disabled = gesperrt && !striche.length && !!ta.value.trim();
      bText.disabled = gesperrt && !ta.value.trim() && !!striche.length;
      cvBase.classList.toggle('is-pen-only', penOnlyGlobal);
      cvBase.classList.toggle('is-eraser', tool === 'e' && !gesperrt);
      cvBase.classList.toggle('is-lasso', tool === 'l' && !gesperrt);
      cvBase.classList.toggle('is-draw', tool !== 'e' && tool !== 'l' && !gesperrt);
      cvBase.classList.toggle('is-locked', gesperrt);
      if (tool !== 'e' || gesperrt) ring.style.display = 'none';
      if (gesperrt) clearSelection(false);
      syncPdfFlags();
    }
