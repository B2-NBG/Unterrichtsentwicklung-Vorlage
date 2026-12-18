  /* ---------- Bewertung: hinterlegte Lösungen (data-ok, data-keys) ---------- */
  function fieldsOf(t) { return [].filter.call(t.querySelectorAll('input:not([type=button]):not([type=submit]):not([type=hidden]), textarea:not(.note-in), select'), function (f) { return !f.closest('details.sol, .sol-only, .sol-note, .feld-loes'); }); }
  function norm(s) { return String(s).toLowerCase().replace(/\s+/g, ' ').trim(); }
  function numOf(s) { var m = String(s).replace(/\s+/g, '').replace(',', '.').match(/^[-+]?\d*\.?\d+(e[-+]?\d+)?/i); return m ? parseFloat(m[0]) : NaN; }
  function key(s) { return norm(s).replace(/[×*]/g, 'x').replace(/\s+/g, '').replace(/,/g, '.').replace(/mm$/, ''); }
  /* Eine Vergleichsfunktion für Punkte und Prüfen-Knopf (deckungsgleich). Tippfehler-Toleranz (aus mit
     <meta name="freitext-toleranz" content="aus">): Umlaute als ae/oe/ue/ss sind kein Fehler; ein Wort aus Buchstaben ab
     5 Zeichen gilt mit Tippfehlern als getroffen (Abstand nach Levenshtein höchstens 25 % der Länge, erster Buchstabe gleich,
     auch als Wortanfang oder -ende), außer ein anderes Wort der Seite liegt mindestens so nah (Gegenbegriffe wie Arbeitgeber
     und Arbeitnehmer, Übermaß und Untermaß). Zahlen und Kurzzeichen bleiben exakt. Erkannte Tippfehler geben volle Punkte,
     der Prüfen-Knopf sagt "Schreibweise prüfen". Bei 40 % gab es zu viele Verwechslungen. */
  var TOLERANT = metaWert('freitext-toleranz', 'an') !== 'aus', TIPP_MIN = 5, TIPP_ANTEIL = 0.25, seitenWoerter = null;
  function fold(s) { return norm(s).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/−/g, '-'); }
  function lev(a, b) {
    var m = a.length, n = b.length, d = [], i, j, alt, tmp;
    for (j = 0; j <= n; j++) d[j] = j;
    for (i = 1; i <= m; i++) {
      alt = d[0]; d[0] = i;
      for (j = 1; j <= n; j++) { tmp = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, alt + (a[i - 1] === b[j - 1] ? 0 : 1)); alt = tmp; }
    }
    return d[n];
  }
  function woerterDerSeite() {   /* Gegenbegriffe: alle Wörter der Seite (Text, Auswahl, hinterlegte Lösungen) */
    if (seitenWoerter) return seitenWoerter;
    var txt = (document.querySelector('main') || document.body).textContent;
    $$('[data-ok], [data-keys]').forEach(function (e) { txt += ' ' + (e.getAttribute('data-ok') || '') + ' ' + (e.getAttribute('data-keys') || ''); });
    seitenWoerter = {};
    fold(txt).split(/[^a-z]+/).forEach(function (w) { if (w.length >= TIPP_MIN) seitenWoerter[w] = 1; });
    seitenWoerter = Object.keys(seitenWoerter);
    return seitenWoerter;
  }
  function tippFaehig(a) { return TOLERANT && /^[a-z]+$/.test(a) && a.length >= TIPP_MIN; }
  function aehnlich(a, w, eigene) {   /* a: gesuchter Begriff, w: Wort oder Wortteil der Antwort, eigene: gleichwertige Begriffe (alle gefaltet) */
    if (!w || w[0] !== a[0] || w.length < Math.ceil(a.length * 0.75)) return false;
    var d = lev(a, w), grenze = Math.max(1, Math.floor(a.length * TIPP_ANTEIL + 1e-9));
    if (d > grenze) return false;
    return !woerterDerSeite().some(function (b) {
      return b !== a && eigene.indexOf(b) < 0 && b.indexOf(a) !== 0 && a.indexOf(b) !== 0 && b[0] === w[0] && Math.abs(b.length - w.length) <= d && lev(b, w) <= d;
    });
  }
  function wortTreffer(a, text, eigene) {   /* Begriff mit Tippfehler als Wort, Wortanfang oder Wortende */
    var L = a.length;
    return text.split(/[^a-z]+/).some(function (w) {
      if (!w || w[0] !== a[0] && w.indexOf(a[0]) < 0) return false;
      if (aehnlich(a, w, eigene)) return true;
      for (var k = L - 2; k <= L + 2; k++) {
        if (k < 1 || k >= w.length) continue;
        if (aehnlich(a, w.slice(0, k), eigene) || aehnlich(a, w.slice(w.length - k), eigene)) return true;
      }
      return false;
    });
  }
  /* Textfeld mit data-ok: 0 = falsch, 1 = richtig, 2 = richtig mit Tippfehler */
  function treffer(v, ok, tol) {
    var alts = String(ok).split('|');
    if (alts.some(function (a) {
      if (/^[-+]?\d*[.,]?\d+$/.test(a.replace(/\s+/g, ''))) {
        var n = numOf(a), x = numOf(v);
        return !isNaN(x) && Math.abs(x - n) <= (tol ? Math.abs(numOf(tol)) : 1e-9 * Math.max(1, Math.abs(n)));
      }
      return key(a) !== '' && (key(v) === key(a) || key(fold(v)) === key(fold(a)));
    })) return 1;
    var fv = fold(v).replace(/[^a-z]/g, ''), eigene = alts.map(fold);
    return alts.some(function (a) { var fa = fold(a); return tippFaehig(fa) && aehnlich(fa, fv, eigene); }) ? 2 : 0;
  }
  function hits(v, ok, tol) { return treffer(v, ok, tol) > 0; }
  /* Einheiten exakt (data-einheit="N/mm²" an Textfeld mit Zahl in data-ok oder an Freitext; mehrere Pflicht-Einheiten mit
     ";", gleichwertige mit "|"): Groß- und Kleinschreibung zählt, ² ist nicht 2, keine Tippfehler, kein Umlaut-Ersatz. Die
     Einheit steht für sich (kN/mm² trifft N/mm² nicht, N/mm nicht N/mm²), Leerzeichen zur Zahl ist frei. Fehlt sie, nennt
     der Prüfen-Knopf am Feld die richtige Einheit ("Einheit: N/mm²"). Punkte: Textfeld mit richtiger Zahl ohne richtige
     Einheit halb, im Freitext zählt jede Einheit wie ein Schlüsselbegriff. */
  var EINHEIT_RAND = 'A-Za-zÄÖÜäöüßµΩ°';
  function einheitGruppen(f) { return (f.getAttribute('data-einheit') || '').split(';').map(function (g) { return g.split('|').map(function (a) { return a.replace(/\s+/g, ' ').trim(); }).filter(Boolean); }).filter(function (g) { return g.length; }); }
  function einheitDa(v, e) {
    var x = e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+');
    return new RegExp('(^|[^' + EINHEIT_RAND + '])' + x + '(?![' + EINHEIT_RAND + '0-9²³])').test(String(v).replace(/\s+/g, ' '));
  }
  function einheitFehlt(v, gruppen) { return gruppen.filter(function (g) { return !g.some(function (e) { return einheitDa(v, e); }); }).map(function (g) { return g[0]; }); }
  /* Freitext mit Schlüsselbegriffen (data-keys="Begriff|Synonym; Begriff 2"): { w: Anteil der gefundenen Gruppen 0..1,
     unscharf: eine Gruppe nur mit Tippfehler }, ohne Schlüssel null */
  function freitextWert(f) {
    var keys = (f.getAttribute('data-keys') || '').split(';').filter(function (k) { return k.trim(); }), ein = einheitGruppen(f);
    if (!keys.length && !ein.length) return null;
    var v = norm(f.value), fv = fold(f.value), n = 0, unscharf = false, fehlt = einheitFehlt(f.value, ein);
    keys.forEach(function (k) {
      var alts = k.split('|'), eigene = alts.map(fold);
      if (alts.some(function (a) { return norm(a) && (v.indexOf(norm(a)) > -1 || fv.indexOf(fold(a)) > -1); })) { n++; return; }
      if (alts.some(function (a) { var fa = fold(a); return tippFaehig(fa) && wortTreffer(fa, fv, eigene); })) { n++; unscharf = true; }
    });
    return { w: (n + ein.length - fehlt.length) / (keys.length + ein.length), unscharf: unscharf, einheit: fehlt };   /* jede Einheit zählt wie ein Begriff */
  }
  function freitextAnteil(f) { var r = freitextWert(f); return r ? r.w : null; }
  function labelOf(f) { var l = f.closest('label'); return String(l ? l.textContent : f.value).replace(/\s+/g, ' ').trim(); }
  function scoreOf(f) {
    var w = (f.getAttribute('data-score') || '').trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    var m = String(f.value).match(new RegExp('(\\d+)\\s*von\\s*(\\d+)' + (w ? '\\s*' + w : ''), 'i'));
    return m && +m[2] > 0 ? Math.min(1, +m[1] / +m[2]) : null;
  }
  /* Prüfeinheiten eines Bereichs (Aufgabe oder Teilabschnitt), gemeinsam für Punkte (zweck 'punkte') und Prüfen-Knopf
     ('pruefen': ohne Druckfassungen .print-alt und ohne Ergebnisse interaktiver Aufgaben data-score). Je Einheit: felder
     (gestrichelt, wenn offen), ziel (Markierung danach), els (alle Eingaben), offen(), wert() = { w: 0..1, unscharf }. */
  function einheiten(bereich, zweck) {
    var pr = zweck === 'pruefen', ff = fieldsOf(bereich).filter(function (f) { return !pr || !f.closest('.print-alt'); });
    var e = [], seen = {}, kreuze = [];
    function ein(felder, ziel, els, offen, wert) { e.push({ felder: felder, ziel: ziel, els: els, offen: offen, wert: wert }); }
    function ja(b) { return { w: b ? 1 : 0, unscharf: false }; }
    ff.forEach(function (f) {
      if (f.type === 'radio') {
        if (seen[f.name]) return; seen[f.name] = 1;
        var grp = ff.filter(function (g) { return g.type === 'radio' && g.name === f.name; });
        if (!grp.some(function (g) { return g.hasAttribute('data-ok'); })) return;
        var letzt = grp[grp.length - 1];
        ein([grp[0].closest('label') || grp[0]], letzt.closest('label') || letzt, grp,
          function () { return !grp.some(function (g) { return g.checked; }); },
          function () { return ja(grp.some(function (g) { return g.checked && g.hasAttribute('data-ok'); })); });
      } else if (f.type === 'checkbox') {
        kreuze.push(f);
      } else if (f.tagName === 'SELECT') {
        if (!f.querySelector('option[data-ok]')) return;
        var vor = (f.getAttribute('data-vor') || '').split(/[\s,]+/).filter(Boolean);   /* Reihenfolge mit Voraussetzungen (data-vor, auch leer): richtig, wenn alle davor stehen */
        ein([f], f, [f], function () { return !f.value; }, function () {
          if (f.hasAttribute('data-vor')) return ja(f.value !== '' && vor.every(function (k) { var g = document.querySelector('select[data-k="' + k + '"]'); return g && g.value !== '' && +g.value < +f.value; }));
          var o = f.options[f.selectedIndex]; return ja(o && o.hasAttribute('data-ok'));
        });
      } else if (f.tagName === 'TEXTAREA') {
        if (freitextWert(f) !== null) ein([f], f, [f], function () { return !f.value.trim(); }, function () { return freitextWert(f); });
      } else if (f.hasAttribute('data-score')) {
        if (!pr) ein([f], f, [f], function () { return !f.value.trim(); }, function () { var sc = scoreOf(f); return { w: sc === null ? 0 : sc, unscharf: false }; });
      } else if (f.hasAttribute('data-ok')) {
        ein([f], f, [f], function () { return !f.value.trim(); }, function () {
          var r = treffer(f.value, f.getAttribute('data-ok'), f.getAttribute('data-tol')), fehlt = einheitFehlt(f.value, einheitGruppen(f));
          return { w: r ? (fehlt.length ? 0.5 : 1) : 0, unscharf: r === 2, einheit: fehlt };
        });
      }
    });
    /* Prüfpunkte interaktiver Aufgaben (nur Prüfen; die Punkte kommen weiter aus dem Ergebnisfeld mit data-score):
       ein beliebiges Element mit data-pruef-soll="7" (mehrere richtige mit |), die Seite schreibt die Wahl in
       data-pruef-ist und meldet sie mit einem change-Ereignis (bubbles). Leer = offen. */
    if (pr) $$('[data-pruef-soll]', bereich).forEach(function (el) {
      if (el.closest('details.sol, .sol-only, .sol-note, .print-alt')) return;
      ein([el], el, [el], function () { return !String(el.getAttribute('data-pruef-ist') || '').trim(); },
        function () { var ist = norm(el.getAttribute('data-pruef-ist') || ''); return ja(el.getAttribute('data-pruef-soll').split('|').some(function (s) { return norm(s) === ist; })); });
    });
    if (kreuze.some(function (k) { return k.hasAttribute('data-ok'); })) {
      var letztK = kreuze[kreuze.length - 1], rahmen = kreuze[0].closest('.cols2') || kreuze[0].closest('label') || kreuze[0];
      ein([rahmen], kreuze[0].closest('.cols2') || letztK.closest('label') || letztK, kreuze,
        function () { return !kreuze.some(function (k) { return k.checked; }); },
        function () {
          var need = 0, right = 0, wrong = 0;
          kreuze.forEach(function (k) { if (k.hasAttribute('data-ok')) { need++; if (k.checked) right++; } else if (k.checked) wrong++; });
          return { w: Math.max(0, (right - wrong) / need), unscharf: false };
        });
    }
    return e;
  }
  function grade(t) {
    var wt = wertungOf(t);
    if (wt === 'meinung' || wt === 'bearbeitet') return null;   /* volle Punkte fürs Bearbeiten, kein Richtig/Falsch */
    var e = einheiten(t, 'punkte');
    return e.length ? e.reduce(function (a, u) { return a + u.wert().w; }, 0) / e.length : null;
  }
  function answerText(t) {
    var out = [];
    fieldsOf(t).forEach(function (f) {
      if (f.type === 'radio' || f.type === 'checkbox') { if (f.checked) out.push(labelOf(f)); }
      else if (f.tagName === 'SELECT') { if (f.value !== '') out.push(f.options[f.selectedIndex].text.trim()); }
      else if (istZfDaten(f)) { if (f.value && out.indexOf('[Rechenblatt genutzt]') < 0) out.push('[Rechenblatt genutzt]'); }   /* nie die Striche (Z4) melden */
      else if (f.value.trim()) out.push(f.value.trim());
    });
    return out.join(' | ').replace(/\s*\n\s*/g, ' / ');
  }
  function expectedText(t) {
    var out = [];
    fieldsOf(t).forEach(function (f) {
      if ((f.type === 'radio' || f.type === 'checkbox') && f.hasAttribute('data-ok')) out.push(labelOf(f));
      else if (f.tagName === 'SELECT') { var o = f.querySelector('option[data-ok]'); if (o) out.push(o.text.trim()); }
      else if (f.tagName === 'TEXTAREA') { if (f.getAttribute('data-keys') || f.getAttribute('data-einheit')) out.push('Begriffe: ' + [f.getAttribute('data-keys'), f.getAttribute('data-einheit')].filter(Boolean).join('; ')); }
      else if (f.hasAttribute('data-score')) out.push('Ergebnis der interaktiven Aufgabe "x von y' + (f.getAttribute('data-score') ? ' ' + f.getAttribute('data-score') : '') + '" = Anteil');
      else if (f.hasAttribute('data-ok')) out.push(f.getAttribute('data-ok') + (f.getAttribute('data-tol') ? ' (±' + f.getAttribute('data-tol') + ')' : '') + (f.getAttribute('data-einheit') ? ' ' + f.getAttribute('data-einheit') : ''));
    });
    return out.join(' | ');
  }
  function taskShare(t) { var d = isDone(t), g = d ? grade(t) : 0; return g === null ? (d ? 1 : 0) : Math.round(g * 100) / 100; }
  function earnedSlot(sid) {
    var ti = activeTaskIdx(sid); if (ti < 0) return 0;
    var t = tasks[ti];
    return isDone(t) ? Math.round(Math.round((maxPSlot[sid] || 0) * taskShare(t) * 1e6) / 1e6) : 0;
  }
  function pageScore() {
    var pts = 0;
    Object.keys(taskInfo).forEach(function (sid) { pts += earnedSlot(sid); });
    return Math.min(100, pts);
  }
  function reportAll(first) {
    if (!scored || !lms || !lms.connected || frozen) return 0;
    var n = 0;
    Object.keys(taskInfo).forEach(function (sid) {
      var ti = activeTaskIdx(sid); if (ti < 0) return;
      var t = tasks[ti], d = isDone(t); if (d === null) return;
      var g = grade(t), s = g === null ? null : Math.round(g * 100) / 100, r = d ? answerText(t) : '', k = (d ? 1 : 0) + '|' + s + '|' + r;
      if (first) {
        var st = lms.taskState(sid);
        if (st ? (st.d === (d ? 1 : 0) && st.s === (s === null ? (d ? 1 : 0) : s)) : !d) { sent[sid] = k; return; }
      }
      if (sent[sid] === k) return;
      sent[sid] = k; n++;
      try { lms.task(sid, { level: taskInfo[sid].level, done: d, score: s, response: r, description: ((t.querySelector('.tt') || {}).textContent || sid), correctResponse: expectedText(t) }); } catch (e) { /* still */ }
    });
    return n;
  }
  function lmsName() { try { return (lms && lms.connected) ? lms.studentName() : ''; } catch (e) { return ''; } }
  function showName() { var n = lmsName(); $('#nameOut').textContent = n || '–'; kopfName(); }

  /* ---------- Aufgaben: bearbeitet / offen ---------- */
  function isDone(t) {
    var f = fieldsOf(t), i, e, eigen = f.filter(function (x) { return !istRechenblatt(x); });
    if (!f.length) return null;
    if (eigen.length) f = eigen;   /* Rechenblatt allein macht eine Rechenaufgabe nicht fertig: das Ergebnis fehlt */
    for (i = 0; i < f.length; i++) {
      e = f[i];
      if (e.type === 'checkbox' || e.type === 'radio') { if (e.checked) return true; }
      else if (e.tagName === 'SELECT') { if (e.value !== '') return true; }
      else if (e.value.replace(/\s+/g, '') !== '') return true;
    }
    return false;
  }
  var onAfterUpdate = [];
  function update() {
    syncPfadUI();
    var total = 0, done = 0, optional = 0;
    tasks.forEach(function (t, i) {
      var d = isDone(t);
      if (d === null) { t.removeAttribute('data-done'); t.removeAttribute('data-pts'); t.removeAttribute('data-ptsq'); return; }
      var wt = wertungOf(t), sid = slotOfTask[i], active = isTaskActiveInPfad(t, i);
      var g = d ? grade(t) : null;
      if (!d) { t.removeAttribute('data-q'); t.removeAttribute('data-qc'); }
      else if (wt === 'meinung') { t.setAttribute('data-q', 'Stellungnahme eingetragen'); t.setAttribute('data-qc', 'ok'); }
      else if (g === null) { t.setAttribute('data-q', 'ohne automatische Bewertung: mit der Lösung vergleichen'); t.setAttribute('data-qc', 'none'); }
      else { t.setAttribute('data-q', g >= 1 ? 'richtig' : g <= 0 ? 'falsch' : Math.round(g * 100) + ' % richtig'); t.setAttribute('data-qc', g >= 1 ? 'ok' : g <= 0 ? 'bad' : 'part'); }
      if (wt === 'uebung') {
        t.setAttribute('data-pts', 'Übung · 0 P.');
        t.setAttribute('data-ptsq', 'Übung · ohne Punkte');
        t.setAttribute('data-done', d ? '1' : '0');
        return;
      }
      if (!active) {
        t.setAttribute('data-pts', 'anderer Pfad');
        t.setAttribute('data-ptsq', 'anderer Pfad');
        t.setAttribute('data-done', d ? '1' : '0');
        return;
      }
      total++; if (d) done++;
      var mp = maxPSlot[sid] || 0, ep = earnedSlot(sid);
      t.setAttribute('data-pts', pText(mp) + ' P.');
      t.setAttribute('data-ptsq', pText(ep) + ' von ' + pText(mp) + ' P.');
      if (levelOf(t) === 'challenge') optional++;
      t.setAttribute('data-done', d ? '1' : '0');
    });
    var di = $('#doneInfo'); di.textContent = total ? done + ' von ' + total + ' Aufgaben bearbeitet' : '';
    if (total && optional && lvCount.foundation && lvCount.core) { var lp = document.createElement('span'); lp.className = 'lp'; lp.textContent = ' (Lernpfad: Prüfungsniveau plus Einsteiger- oder Profiniveau)'; di.appendChild(lp); }   /* .lp: am Handy ausgeblendet */
    ampel();
    onAfterUpdate.forEach(function (fn) { try { fn(); } catch (e) { /* still */ } });
    if (!scored && lms && !completeSent) { completeSent = true; try { lms.complete(); } catch (e) { /* still */ } }
  }

