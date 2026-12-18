    /* ---------- Zeichenfeld: Stift, Finger, Radierer und Lasso (iPad-sicher) ---------- */
    function toLog(e, cachedRect) {
      var r = cachedRect || cvBase.getBoundingClientRect();
      return [
        Math.max(0, Math.min(LOG_W, (e.clientX - r.left) * (LOG_W / (r.width || LOG_W)))),
        Math.max(0, Math.min(logH(), (e.clientY - r.top) * (logH() / (r.height || logH())))),
        (e.pointerType === 'pen' && e.pressure > 0) ? e.pressure : 0.5,
        performance.now()
      ];
    }

    function pruefeTouches(list) {
      var res = { stylus: false, palm: false };
      if (!list) return res;
      for (var i = 0; i < list.length; i++) {
        var t = list[i];
        if (t.touchType === 'stylus') res.stylus = true;
        else if ((t.radiusX || 0) > 24 || (t.radiusY || 0) > 24) res.palm = true;
      }
      return res;
    }

    /* Sperrt touch-action sofort auf 'none', sobald der Apple Pencil schwebt oder aufsetzt (+ 450 ms Nachlauf zwischen Buchstaben) */
    function sperreTouchFuerStift() {
      clearTimeout(penLockTimer);
      cvBase.classList.add('is-pen-active');
      penLockTimer = setTimeout(function () {
        if (aktiv === null) cvBase.classList.remove('is-pen-active');
      }, 450);
    }

    function moveRing(e, show, cachedRect) {
      if (!show || tool !== 'e' || gesperrt) { ring.style.display = 'none'; return; }
      var r = cachedRect || cvBase.getBoundingClientRect();
      var d = Math.max(8, curWidth() * 2 * ((r.width || LOG_W) / LOG_W));
      ring.style.display = 'block';
      ring.style.width = d + 'px'; ring.style.height = d + 'px';
      ring.style.left = (e.clientX - r.left) + 'px'; ring.style.top = (e.clientY - r.top) + 'px';
      ring.classList.toggle('is-stroke', eraserMode === 'stroke');
    }

    var lastErasePt = null;
    function radiereSegment(a, b) {
      var rad = curWidth();
      if (eraserMode === 'stroke') {
        var steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / Math.max(4, rad * 0.6)));
        var next = striche.filter(function (st) {
          for (var s = 0; s <= steps; s++) {
            var f = s / steps;
            if (trifftStrich(st, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, rad)) return false;
          }
          return true;
        });
        if (next.length !== striche.length) {
          if (!radierGeloescht) { merkeUndo(); radierGeloescht = true; }
          striche = next; zeichneBase(false);
        }
      } else {
        var out = [], any = false;
        striche.forEach(function (st) {
          var res = teileStrichPixel(st, a[0], a[1], b[0], b[1], rad);
          if (res.changed) any = true;
          res.parts.forEach(function (part) { out.push(part); });
        });
        if (any) {
          if (!radierGeloescht) { merkeUndo(); radierGeloescht = true; }
          striche = out; zeichneBase(false);
        }
      }
    }

    function planeGeradenSnap() {
      clearTimeout(holdTimer);
      if (!aktStrich || aktStrich.t !== 'h' || aktStrich.p.length < 4) return;
      holdTimer = setTimeout(function () {
        if (!aktStrich || aktStrich.t !== 'h') return;
        var a = aktStrich.p[0], b = aktStrich.p[aktStrich.p.length - 1];
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 24) return;
        var endY = Math.abs(b[1] - a[1]) < 14 ? a[1] : b[1];
        aktStrich.p = [a, [b[0], endY, b[2], b[3]]];
        snappedStraight = true;
        zeichneLive();
        showToast('Gerade Linie eingerastet');
      }, 340);
    }

    /* Verhindert iOS-Textlupe, Kontextmenü und Drag-Abbruch beim kurzen Innehalten mit dem Apple Pencil */
    ['contextmenu', 'selectstart', 'dragstart'].forEach(function (evName) {
      stage.addEventListener(evName, function (ev) { ev.preventDefault(); });
    });

    /* iPadOS Safari Handballen- & Stiftschutz: erkennt Apple Pencil UND großflächigen Handballen (radiusX/Y > 24)
       auf allen Touch-Punkten; ein einzelner schmaler Finger kann die Seite weiterhin vertikal scrollen */
    cvBase.addEventListener('touchstart', function (e) {
      if (gesperrt) return;
      var a = pruefeTouches(e.changedTouches), b = pruefeTouches(e.touches);
      if (a.stylus || b.stylus) {
        sperreTouchFuerStift();
        e.preventDefault();
        twoFingerStart = 0;
        return;
      }
      if (aktiv !== null || !penOnlyGlobal || a.palm || b.palm) {
        e.preventDefault();
        twoFingerStart = 0;
        return;
      }
      if (e.touches && e.touches.length === 2) twoFingerStart = performance.now();
    }, { passive: false });

    cvBase.addEventListener('touchmove', function (e) {
      if (gesperrt) return;
      var b = pruefeTouches(e.touches);
      if (b.stylus) sperreTouchFuerStift();
      if (aktiv !== null || !penOnlyGlobal || b.stylus || b.palm) e.preventDefault();
    }, { passive: false });

    cvBase.addEventListener('touchend', function (e) {
      if (twoFingerStart && e.touches.length === 0 && (performance.now() - twoFingerStart) < 260) {
        twoFingerStart = 0; doUndo();
      }
    });

    cvBase.addEventListener('pointerover', function (e) { if (e.pointerType === 'pen') sperreTouchFuerStift(); });
    cvBase.addEventListener('pointerenter', function (e) { if (e.pointerType === 'pen') sperreTouchFuerStift(); });

    function bindeWindowPointer(an) {
      if (an) {
        window.addEventListener('pointermove', onPointerMove, { passive: false });
        window.addEventListener('pointerup', endeZeichnen);
        window.addEventListener('pointercancel', endeZeichnen);
      } else {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', endeZeichnen);
        window.removeEventListener('pointercancel', endeZeichnen);
      }
    }

    function starteZeichnen(e) {
      if (gesperrt || e.button === 2) return;
      if (penOnlyGlobal && e.pointerType === 'touch') return;
      if (speicherVoll && DRAW_OK[tool] && e.button !== 5) {
        showToast('Speicherplatz für Handschrift voll – bitte Ergebnisse per Tastatur eintragen und Rechenwege als PDF sichern');
        return;
      }
      if (e.pointerType === 'pen') sperreTouchFuerStift();
      e.preventDefault();
      if (aktiv !== null) endeZeichnen({ pointerId: aktiv, clientX: e.clientX, clientY: e.clientY, pointerType: e.pointerType, pressure: 0.5 });
      if (hatOffenesPop) closeAllPopovers();
      /* Bewusst ohne setPointerCapture bei Stift/Touch (umgeht WebKit-Capture-Freeze bei gleichzeitigem Handballen-Kontakt) */
      if (e.pointerType === 'mouse') { try { cvBase.setPointerCapture(e.pointerId); } catch (err) { /* still */ } }
      aktiv = e.pointerId;
      globalAktivCount++;
      lastPenActivityMs = performance.now();
      bindeWindowPointer(true);
      cvRect = cvBase.getBoundingClientRect();
      var pt = toLog(e, cvRect);
      var nutztRadierer = tool === 'e' || e.button === 5;
      radierGeloescht = false; snappedStraight = false;
      if (nutztRadierer) {
        clearSelection(false);
        aktStrich = null; lastErasePt = pt; moveRing(e, true, cvRect); radiereSegment(pt, pt);
      } else if (tool === 'l') {
        aktStrich = null; lastErasePt = null;
        if (selBox && selIndices.length && pt[0] >= selBox.x0 - 10 && pt[0] <= selBox.x1 + 10 && pt[1] >= selBox.y0 - 10 && pt[1] <= selBox.y1 + 10) {
          lassoDrag = { sx: pt[0], sy: pt[1], dx: 0, dy: 0 };
          lassoAct.classList.remove('open');
          cvBase.classList.add('is-moving');
          var skip = {};
          selIndices.forEach(function (idx) { skip[idx] = 1; });
          zeichneBase(false, skip);
          zeichneLive();
        } else {
          clearSelection(false);
          lassoPath = [pt];
          zeichneLive();
        }
      } else {
        lastErasePt = null;
        aktStrich = { t: tool, c: farbe, s: sizeIdx, p: [pt] };
        emptyHint.hidden = true;
        zeichneLiveStart(aktStrich);
      }
    }

    cvBase.addEventListener('pointerdown', starteZeichnen);

    function onPointerMove(e) {
      if (aktiv !== e.pointerId || gesperrt) return;
      if (e.pointerType === 'pen') sperreTouchFuerStift();
      e.preventDefault();
      lastPenActivityMs = performance.now();
      if (tool === 'e') moveRing(e, true, cvRect);
      var raw = toLog(e, cvRect);
      if (lassoDrag) {
        var dx = raw[0] - lassoDrag.sx, dy = raw[1] - lassoDrag.sy;
        dx = Math.max(2 - selBox.x0, Math.min(LOG_W - 2 - selBox.x1, dx));
        dy = Math.max(2 - selBox.y0, Math.min(logH() - 2 - selBox.y1, dy));
        lassoDrag.dx = dx; lassoDrag.dy = dy;
        zeichneLive();
        return;
      }
      if (lassoPath) {
        var lp = lassoPath[lassoPath.length - 1];
        if (Math.hypot(raw[0] - lp[0], raw[1] - lp[1]) >= 2.2) {
          lassoPath.push(raw);
          zeichneLive();
        }
        return;
      }
      if (!aktStrich) {
        radiereSegment(lastErasePt || raw, raw);
        lastErasePt = raw;
        return;
      }
      if (snappedStraight) {
        var a = aktStrich.p[0], endY = Math.abs(raw[1] - a[1]) < 14 ? a[1] : raw[1];
        aktStrich.p = [a, [raw[0], endY, raw[2], raw[3]]];
        zeichneLive();
        return;
      }
      var last = aktStrich.p[aktStrich.p.length - 1];
      if (Math.hypot(raw[0] - last[0], raw[1] - last[1]) >= MIN_DIST) {
        aktStrich.p.push(raw);
        zeichneLiveSeg(aktStrich);
        if (aktStrich.t === 'h') planeGeradenSnap();
      }
    }

    /* Hover-Vorschau für Maus + automatische Selbstheilung, falls iOS mitten im Strich einmal pointercancel ausgelöst hat */
    cvBase.addEventListener('pointermove', function (e) {
      if (aktiv === null && !gesperrt && e.pointerType === 'pen' && (e.pressure > 0.02 || e.buttons === 1)) {
        starteZeichnen(e);
        return;
      }
      if (aktiv !== null) return;
      if (tool === 'e' && e.pointerType === 'mouse') moveRing(e, true);
      if (tool === 'l' && e.pointerType === 'mouse' && selBox && selIndices.length && !gesperrt) {
        var hp = toLog(e);
        var imFeld = hp[0] >= selBox.x0 - 10 && hp[0] <= selBox.x1 + 10 && hp[1] >= selBox.y0 - 10 && hp[1] <= selBox.y1 + 10;
        cvBase.classList.toggle('is-move', imFeld);
      }
    });

    function endeZeichnen(e) {
      if (aktiv !== e.pointerId) return;
      var rSnap = cvRect;
      aktiv = null; cvRect = null; lastErasePt = null; clearTimeout(holdTimer);
      globalAktivCount = Math.max(0, globalAktivCount - 1);
      lastPenActivityMs = performance.now();
      bindeWindowPointer(false);
      if (e.pointerType === 'pen') sperreTouchFuerStift();
      ring.style.display = 'none';   /* auf dem iPad sofort ausblenden (kein pointerleave) */
      if (e.pointerType === 'mouse') { try { cvBase.releasePointerCapture(e.pointerId); } catch (err) { /* still */ } }
      if (lassoDrag) {
        var dx = lassoDrag.dx, dy = lassoDrag.dy;
        lassoDrag = null;
        cvBase.classList.remove('is-moving');
        if (Math.hypot(dx, dy) >= 1) {
          merkeUndo();
          var movedMap = {};
          selIndices.forEach(function (idx) { movedMap[idx] = 1; });
          striche = striche.map(function (st, idx) {
            if (!movedMap[idx] || !st) return st;
            return { t: st.t, c: st.c, s: st.s, p: st.p.map(function (pt) { return [pt[0] + dx, pt[1] + dy, pt[2], pt[3]]; }) };
          });
          selBox = { x0: selBox.x0 + dx, y0: selBox.y0 + dy, x1: selBox.x1 + dx, y1: selBox.y1 + dy };
          zeichneBase(false); zeichneLive(); schreibeDaten(false);
        } else {
          zeichneBase(false); zeichneLive();
        }
        posLassoAct();
        updateUI();
        return;
      }
      if (lassoPath) {
        var poly = lassoPath;
        lassoPath = null;
        var minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
        poly.forEach(function (pt) {
          if (pt[0] < minX) minX = pt[0]; if (pt[1] < minY) minY = pt[1];
          if (pt[0] > maxX) maxX = pt[0]; if (pt[1] > maxY) maxY = pt[1];
        });
        var gefunden = [];
        if (Math.max(maxX - minX, maxY - minY) < 12) {
          for (var si = striche.length - 1; si >= 0; si--) {
            if (trifftStrich(striche[si], poly[0][0], poly[0][1], 10)) { gefunden.push(si); break; }
          }
        } else if (poly.length >= 3) {
          for (var sj = 0; sj < striche.length; sj++) {
            if (strichInPoly(striche[sj], poly)) gefunden.push(sj);
          }
        }
        if (gefunden.length) {
          selIndices = gefunden;
          selBox = berechneSelBox(striche, selIndices, logH());
          zeichneLive();
          posLassoAct();
          showToast(gefunden.length + (gefunden.length === 1 ? ' Strich' : ' Striche') + ' gewählt – zum Verschieben ziehen');
        } else {
          clearSelection(false);
        }
        updateUI();
        return;
      }
      if (aktStrich) {
        if (e.type !== 'pointercancel') {
          var endPt = toLog(e, rSnap);
          var lastP = aktStrich.p[aktStrich.p.length - 1];
          var dEnd = Math.hypot(endPt[0] - lastP[0], endPt[1] - lastP[1]);
          if (dEnd >= MIN_DIST && dEnd < 40 && !snappedStraight) aktStrich.p.push(endPt);
        }
        merkeUndo();
        var fert = aktStrich;
        striche.push(fert);
        aktStrich = null;
        if (cvLive.width > 1) { setLiveTransform(); ctxLive.clearRect(0, 0, LOG_W, logH()); }
        /* O(1) direkt auf Basis-Canvas stempeln statt alle alten Striche neu zu zeichnen (Marker liegt darunter -> voll neu) */
        if (fert.t === 'h') zeichneBase(false);
        else { resizeBase(); setBaseTransform(); renderStrich(ctxBase, fert); emptyHint.hidden = true; }
        schreibeDaten(false);
      } else if (radierGeloescht) {
        radierGeloescht = false;
        schreibeDaten(false);
      }
      bUndo.disabled = gesperrt || !undoStack.length;
      bRedo.disabled = gesperrt || !redoStack.length;
    }
    cvBase.addEventListener('pointerleave', function () { ring.style.display = 'none'; });

    ta.addEventListener('input', syncPdfFlags);
    inp.addEventListener('change', function () { if (inp.value !== lastWritten) ladeDaten(); });

    instObj = {
      ladeDaten: ladeDaten,
      updateUI: updateUI,
      parkeLive: parkeLive,
      hatLiveBedarf: function () { return !!(aktStrich || lassoPath || (selIndices.length && selBox)); },
      flush: function () { if (istDirty) schreibeDatenJetzt(); },
      closePop: function () { pop.classList.remove('open'); },
      leerdruck: function (an) {
        if (istDirty) schreibeDatenJetzt();
        clearSelection(false);
        parkeLive();
        closeAllPopovers();
        zeichneBase(an);
        syncPdfFlags();
      },
      neuCodieren: neuCodieren,
      aufklappen: function () { if (!striche.length && !ta.value.trim()) aufklappen(false); },
      svg: function () { return imLeerdruck ? zfKaroSvg(zfKaroReihen(ta)) : svgFuer(striche, logH(), bg); },
      druck: function () { if (modus === 'stift' && !zu) zeichneBase(imLeerdruck); }
    };
    instanzen.push(instObj);
    ladeDaten();
  }
