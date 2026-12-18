  /* ---------- Fortschritt in der Lernplattform speichern (SCORM suspend_data) ---------- */
  var allFields = $$('main input:not([type=button]):not([type=submit]):not([type=hidden]), main textarea:not(.note-in), main select');
  var fields = allFields.filter(function (f) { return !f.closest('details.sol, .sol-only, .sol-note, .feld-loes'); });
  var fkeys = fieldKeys(), saveTimer = null, noteTimer = null;
  var hold = false, restoreGap = false, gapMsg = '';
  var reviewMode = !!(lms && lms.connected && lms.mode && /^(review|browse)$/.test(lms.mode()));
  var offlineDirty = false, offKey = 'entwurf|' + String(location.pathname || document.title);

  var noteFields = [], noteKeys = [];
  (function () {
    var tno = {}, n = 0;
    tasks.forEach(function (t, i) { if (!t.id) tno[i] = 'a' + (++n); });
    tasks.forEach(function (t, i) {
      if (isDone(t) === null) return;
      var nk = t.id || tno[i], box = document.createElement('div'), lb = document.createElement('label'), ta = document.createElement('textarea');
      box.className = 'sol-note';
      lb.setAttribute('for', 'note-' + (i + 1));
      lb.textContent = 'Meine Notizen zum Vergleich mit der Lösung (optional):';
      ta.className = 'note-in'; ta.id = 'note-' + (i + 1); ta.rows = 2; ta.setAttribute('data-nk', nk);
      ta.addEventListener('input', function () {
        if (ta.value.trim()) box.setAttribute('data-has-note', '1'); else box.removeAttribute('data-has-note');
        if (!lms || !lms.connected) offlineDirty = true;
        saveNotesSoon();
      });
      box.appendChild(lb); box.appendChild(ta);
      var sol = t.querySelector(':scope > details.sol') || t.querySelector('details.sol');
      if (sol && sol.parentNode === t) sol.insertAdjacentElement('afterend', box); else t.appendChild(box);
      noteFields.push(ta); noteKeys.push(nk);
    });
  })();
  function notesSnapshot() {
    var n = {};
    noteFields.forEach(function (ta, i) { if (ta.value.trim()) n[noteKeys[i]] = ta.value; });
    return n;
  }
  function restoreNotes(n) {
    var any = false;
    if (!n || typeof n !== 'object') return false;
    noteFields.forEach(function (ta, i) {
      var v = n[noteKeys[i]];
      if (typeof v === 'string' && v.trim()) {
        ta.value = v; ta.parentNode.setAttribute('data-has-note', '1'); any = true;
      } else {
        ta.value = ''; ta.parentNode.removeAttribute('data-has-note');
      }
    });
    return any;
  }
  function saveOffline() {
    if (lms && lms.connected) return;
    try { sessionStorage.setItem(offKey, JSON.stringify({ s: snapshot(), n: notesSnapshot() })); } catch (e) { /* still */ }
  }
  function saveNotesNow() {
    if (!lms || !lms.connected) { saveOffline(); return; }
    if (reviewMode || !lms.saveNotes) return;
    var ok = lms.saveNotes(notesSnapshot()), info = $('#saveInfo');
    if (saveFail) return;
    if (!ok) { info.textContent = 'Achtung: Zu viele Zeichen zum Zwischenspeichern. Bitte als PDF sichern!'; info.className = 'info bad'; }
    else if (!gapMsg) { info.textContent = 'Notizen gespeichert'; info.className = 'info'; }
  }
  function saveNotesSoon() { clearTimeout(noteTimer); noteTimer = setTimeout(function () { noteTimer = null; saveNotesNow(); }, 800); }
  function fieldKeys() {
    var own = {}, used = {}, tno = {}, pos = {}, n = 0;
    fields.forEach(function (f) { var k = f.getAttribute('data-k'); if (k) own[k] = 1; });
    tasks.forEach(function (t, i) { if (!t.id) tno[i] = 'a' + (++n); });
    return fields.map(function (f) {
      var k = f.getAttribute('data-k'), t, tid;
      if (!k || used[k]) {
        t = f.closest('.task'); tid = t ? (t.id || tno[tasks.indexOf(t)]) : 'x';
        do { pos[tid] = (pos[tid] || 0) + 1; k = tid + '-' + pos[tid]; } while (own[k] || used[k]);
      }
      used[k] = 1;
      return k;
    });
  }
  function filled(s) {
    if (!s || typeof s !== 'object') return false;
    if (s.p && typeof s.p === 'object') { for (var pk in s.p) { if (s.p.hasOwnProperty(pk) && s.p[pk]) return true; } }
    if (s.k && typeof s.k === 'object') { for (var k in s.k) { if (s.k.hasOwnProperty(k)) return true; } return false; }
    return Array.isArray(s.v) && s.v.length > 0;
  }
  function snapshot() {
    var k = {}, pKeys = Object.keys(pfadState);
    fields.forEach(function (f, i) {
      if (f.tagName === 'SELECT') { if (f.selectedIndex > 0) k[fkeys[i]] = f.selectedIndex; }
      else if (f.type === 'checkbox' || f.type === 'radio') { if (f.checked) k[fkeys[i]] = 1; }
      else if (f.value !== '') k[fkeys[i]] = f.value;
    });
    var o = { f: 2, k: k };
    if (pKeys.length) { var pc = {}; pKeys.forEach(function (g) { pc[g] = pfadState[g]; }); o.p = pc; }
    var pc = pruefStand(); if (pc) o.c = pc;   /* c: Prüfversuche und Zurücksetzen (nur, wenn schon geprüft) */
    if (submitted) { o.sub = 1; o.sd = subDate; o.w = gewichtungListe(); }   /* w: Gewichtung beim Abgeben (eingefroren) */
    return o;
  }
  function fits(f, v) {
    if (f.tagName === 'SELECT') return typeof v === 'number' && v % 1 === 0 && v > 0 && v < f.options.length;
    if (f.type === 'checkbox' || f.type === 'radio') return v === 1;
    return typeof v === 'string';
  }
  function restore(s) {
    var put = [], lost = 0, list = fields, at = {}, k, hadP = false;
    restoreGap = false;
    if (!s || typeof s !== 'object') return false;
    if (s.p && typeof s.p === 'object') {
      pfadState = {};
      for (k in s.p) { if (s.p.hasOwnProperty(k) && pfadGroups[k]) { pfadState[k] = s.p[k]; hadP = true; } }
    }
    if (s.k && typeof s.k === 'object') {
      fkeys.forEach(function (x, i) { at[x] = fields[i]; });
      for (k in s.k) { if (s.k.hasOwnProperty(k)) { if (at.hasOwnProperty(k) && fits(at[k], s.k[k])) put.push([at[k], s.k[k]]); else lost++; } }
    } else if (Array.isArray(s.v)) {
      list = allFields;
      s.v.forEach(function (p) { var f = p && allFields[p[0]]; if (f && fits(f, p[1])) put.push([f, p[1]]); else lost++; });
      if (s.n !== allFields.length) lost++;
    } else return false;
    restoreGap = lost > 0;
    if (!put.length && !hadP && filled(s)) return false;
    list.forEach(function (f) {
      if (f.tagName === 'SELECT') f.selectedIndex = 0;
      else if (f.type === 'checkbox' || f.type === 'radio') f.checked = false;
      else f.value = '';
    });
    put.forEach(function (p) {
      var f = p[0];
      if (f.tagName === 'SELECT') f.selectedIndex = p[1];
      else if (f.type === 'checkbox' || f.type === 'radio') f.checked = true;
      else f.value = p[1];
    });
    pruefStandSetzen(s.c);
    document.dispatchEvent(new CustomEvent('kern-wiederhergestellt'));   /* interaktive Aufgaben lesen ihren Stand aus ihren Feldern */
    return put.length > 0 || hadP;
  }
  function save() {
    if (!lms || !lms.connected) { saveOffline(); return; }
    if (frozen || hold || reviewMode) return;
    var s = snapshot(), old = lms.loadState(), info = $('#saveInfo');
    if (!filled(s) && filled(old)) return;
    var r = reportAll(false);
    if (!filled(s) && !submitted && old === null) { if (r) lms.flush(); return; }
    var ok = lms.saveState(s);
    if (!ok && r) lms.flush();
    if (saveFail) return;
    info.textContent = ok ? (gapMsg || bakMsg || 'Fortschritt gespeichert') : 'Achtung: Zu viele Zeichen zum Zwischenspeichern. Bitte als PDF sichern!';
    info.className = 'info' + (ok && !gapMsg ? '' : ' bad');
  }
  function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(function () { saveTimer = null; save(); }, 800); }
  var saveFail = false, bakMsg = '';
  function saveStatus(ok, safe) {
    var info = $('#saveInfo'), al = $('#saveAlarm');
    if (ok) {
      if (!saveFail) return;
      saveFail = false; if (al) al.hidden = true;
      info.textContent = gapMsg || 'Fortschritt gespeichert'; info.className = 'info' + (gapMsg ? ' bad' : '');
      return;
    }
    saveFail = true;
    if (!al) {
      al = document.createElement('div'); al.id = 'saveAlarm'; al.setAttribute('role', 'alert');
      al.innerHTML = '<p></p><button type="button" class="btn">Als PDF speichern</button>';
      al.querySelector('button').addEventListener('click', function () { a4Oeffnen('aus'); });   /* A4-Vorschau: mit Rechenwegen aus dem Rechenblatt */
      document.body.appendChild(al);
    }
    al.querySelector('p').innerHTML = '<b>Nicht gespeichert!</b> Die Verbindung zur Lernplattform ist unterbrochen (abgemeldet?). ' +
      (safe ? 'Deine Eingaben sind in diesem Browser gesichert: Lernpaket schließen, neu anmelden und auf diesem Rechner wieder öffnen.'
            : 'Speichere sofort als PDF und sag deiner Lehrkraft Bescheid.');
    al.hidden = false;
    info.textContent = 'Nicht gespeichert'; info.className = 'info bad';
  }

  showName();
  if (lms && lms.connected) {
    var ps = lms.loadState(), got = false;
    try { got = restore(ps); } catch (e) { /* ohne Wiederherstellung weiter */ }
    if (got && lms.fromBackup && lms.fromBackup()) bakMsg = 'Eingaben aus der Sicherung im Browser wiederhergestellt';
    if (got) $('#saveInfo').textContent = bakMsg || 'Fortschritt wiederhergestellt';
    hold = filled(ps) && !got;
    if (lms.loadNotes) { try { restoreNotes(lms.loadNotes()); } catch (e) { /* still */ } }
    try {
      if ((ps && ps.sub) || lms.isSubmitted()) { subDate = (ps && ps.sd) || ''; frozen = true; verteilen(gewichtungAus(ps && ps.w)); showSubmitted(); $('#saveInfo').textContent = ''; }
    } catch (e) { /* still */ }
    if (reviewMode) {
      gapMsg = 'Überprüfungsmodus der Lernplattform: Änderungen werden nicht mehr gespeichert.';
      $('#saveInfo').textContent = gapMsg; $('#saveInfo').className = 'info bad';
    } else if (filled(ps) && (hold || restoreGap)) {
      gapMsg = 'Gespeicherter Stand passt nicht ganz zu dieser Version – bitte Lehrkraft informieren.';
      $('#saveInfo').textContent = gapMsg; $('#saveInfo').className = 'info bad';
    }
    try { if (!hold && !reviewMode && reportAll(true)) lms.flush(); } catch (e) { /* still */ }
    lms.beforeFinish(function () { clearTimeout(saveTimer); clearTimeout(noteTimer); save(); if (submitted) saveNotesNow(); });
    if (lms.onSaveStatus) lms.onSaveStatus(saveStatus);
  } else if (scored) {
    try {
      var rawOff = sessionStorage.getItem(offKey), off = rawOff ? JSON.parse(rawOff) : null;
      if (off && typeof off === 'object') {
        restore(off.s); restoreNotes(off.n);
        if (off.s && off.s.sub) { subDate = off.s.sd || ''; frozen = true; verteilen(gewichtungAus(off.s.w)); showSubmitted(); }
      }
    } catch (e) { /* still */ }
    window.addEventListener('beforeunload', function (e) {
      if ((!lms || !lms.connected) && offlineDirty) { e.preventDefault(); e.returnValue = ''; }
    });
  }
  function isNoteEvent(e) { return !!(e && e.target && e.target.classList && e.target.classList.contains('note-in')); }
  function release(e) { if (isNoteEvent(e)) return; hold = false; bakMsg = ''; if (!lms || !lms.connected) offlineDirty = true; }
  document.addEventListener('input', release);
  document.addEventListener('change', release);
  document.addEventListener('input', function (e) { if (!isNoteEvent(e)) update(); });
  document.addEventListener('change', function (e) { if (!isNoteEvent(e)) update(); });
  document.addEventListener('input', function (e) { if (!isNoteEvent(e)) saveSoon(); });
  document.addEventListener('change', function (e) { if (!isNoteEvent(e)) saveSoon(); });
  /* iPad: Beim App-Wechsel oder Sperren kommt oft nur visibilitychange, danach frieren Timer ein. Ausstehendes sofort speichern. */
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'hidden') return;
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; save(); }
    if (noteTimer) { clearTimeout(noteTimer); noteTimer = null; saveNotesNow(); }
  });
  window.addEventListener('beforeprint', beforePrint);
  window.addEventListener('afterprint', endBlank);
  /* Als PDF speichern: A4-Vorschau ausgefüllt; ohne Klick einer Person (seite-pruefen.py) gleich druckfertig im selben Fenster */
  $('#pdfBtn').addEventListener('click', function (e) { a4Oeffnen('aus'); if (!(e && e.isTrusted)) a4DruckBereit(); });
  /* Leeres Arbeitsblatt: A4-Vorschau; ohne Klick einer Person (seite-pruefen.py) gleich druckfertig im selben Fenster */
  $('#blankBtn').addEventListener('click', function (e) { a4Oeffnen('leer'); if (!(e && e.isTrusted)) a4DruckBereit(); });
  if (LEERDRUCK_FUER_ALLE) $('#blankBtn').classList.remove('sol-only');   /* Knopf "Leeres Arbeitsblatt" auch für Lernende */
  /* Kasten "Auf Papier" in einer Aufgabe: Link druckt nur diese Aufgabe als leeres A4-Arbeitsblatt (Rechte wie "Leeres Arbeitsblatt") */
  $$('main .paper').forEach(function (p) {
    var t = p.closest('.task');
    if (!t || tasks.indexOf(t) < 0 || p.querySelector('.paper-druck')) return;
    var a = document.createElement('a');
    a.href = '#'; a.className = 'paper-druck' + (LEERDRUCK_FUER_ALLE ? '' : ' sol-only');
    a.textContent = 'Diese Aufgabe als Arbeitsblatt drucken (A4)';
    a.addEventListener('click', function (e) { e.preventDefault(); a4Oeffnen('leer', t); });
    p.appendChild(a);
  });
  if (scored && !submitted) $('#subBtn').hidden = false;
  update();
  save();
})();
