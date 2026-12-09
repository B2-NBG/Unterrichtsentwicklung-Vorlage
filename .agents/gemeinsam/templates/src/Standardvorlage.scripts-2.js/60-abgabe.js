  /* ---------- Abgabe ---------- */
  var locked = [];
  function lockFields() {
    locked = [];
    allFields.forEach(function (f) {
      var p = (f.tagName === 'TEXTAREA' || (f.tagName === 'INPUT' && /^(text|number|search|email|url|tel)$/.test(f.type))) ? 'readOnly' : 'disabled';
      if (!f[p]) { f[p] = true; locked.push([f, p]); }
    });
  }
  function unlockFields() { locked.forEach(function (x) { x[0][x[1]] = false; }); locked = []; }
  function showSubmitted() {
    submitted = true;
    document.body.classList.add('submitted');
    lockFields();
    update();
    imFeld();
    $('#subBtn').hidden = true;
    $('#unsubBtn').hidden = false;
    var sc = pageScore();
    $('#resultInfo').textContent = 'Abgegeben' + (subDate ? ' am ' + subDate : '') + ': ' + sc + ' %' + (sc >= passMark() ? ' (bestanden)' : ' (nicht bestanden, Grenze ' + passMark() + ' %)');
    if (!$('#subNote')) {
      var m = document.createElement('div'), mn = $('main');
      m.className = 'merke'; m.id = 'subNote';
      m.innerHTML = '<b>Abgegeben.</b> Deine Antworten sind gesperrt. Bei jeder Aufgabe steht jetzt deine Bewertung und der Lösungsvorschlag. ' +
                    'Vergleiche vor allem die Aufgaben "ohne automatische Bewertung" mit der Lösung – darunter kannst du eigene Notizen zum Vergleich eintragen. ' +
                    'Mit "Als PDF speichern" bekommst du Antworten, Lösungsvorschläge und deine Notizen. ' +
                    'Aus Versehen abgegeben? Deine Lehrkraft kann die Abgabe zurücknehmen.';
      mn.insertBefore(m, mn.firstChild);
    }
    try { document.dispatchEvent(new CustomEvent('abgabe', { detail: { an: true } })); } catch (e) { /* still */ }
  }
  /* Abgabe-Dialog: Beide Lernpfade bestehen (Einsteiger + Prüfung oder Prüfung + Profi). Offen im Prüfungsniveau ist immer
     ein Hinweis wert; Einsteiger- und Profiniveau sind freiwillig, sobald die Bestehensgrenze erreicht ist. Darunter bringt
     jede offene Aufgabe noch Punkte. */
  function openSub() {
    var req = [], opt = 0, unchecked = [], gruen = pageScore() >= passMark();
    tasks.forEach(function (t, i) {
      if (wertungOf(t) === 'uebung' || !isTaskActiveInPfad(t, i)) return;
      var tt = ((t.querySelector('.tt') || {}).textContent || 'Aufgabe').trim();
      if (fieldsOf(t).some(function (f) { return f.hasAttribute('data-score') && f.value.trim() && scoreOf(f) === null; })) unchecked.push(tt);
      if (isDone(t) !== false) return;
      if (levelOf(t) === 'core' || (!gruen && levelOf(t) === 'foundation')) req.push(tt); else opt++;
    });
    $('#subOpen').textContent = (req.length ? 'Noch nicht bearbeitet (zählt 0 Punkte): ' + req.join(', ') + '. ' : '') +
                                (unchecked.length ? 'Noch nicht auf "Prüfen" geklickt (zählt 0 Punkte): ' + unchecked.join(', ') : '');
    $('#subOpt').textContent = !opt ? '' : gruen
      ? 'Bestehensgrenze erreicht. Noch offen (freiwillig): ' + opt + (opt === 1 ? ' Aufgabe' : ' Aufgaben')
      : 'Profiniveau noch offen: ' + opt + (opt === 1 ? ' Aufgabe' : ' Aufgaben') + '. Du hast die Bestehensgrenze (' + passMark() + ' %) noch nicht erreicht: Jede offene Aufgabe bringt noch Punkte.';
    dlgAuf($('#subModal'));
    setTimeout(function () { $('#subCancel').focus(); }, 30);
  }
  function closeSub() { dlgZu($('#subModal')); }
  function doSubmit() {
    closeSub();
    if (submitted) return;
    var d = new Date();
    subDate = ('0' + d.getDate()).slice(-2) + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + d.getFullYear();
    showSubmitted();
    if (lms && lms.connected) {
      clearTimeout(saveTimer);
      save();
      try { lms.submit(); } catch (e) { /* still */ }
    } else {
      saveOffline();
    }
    frozen = true;
  }
  function undoSubmit() {
    if (!submitted) return;
    submitted = false; subDate = ''; frozen = false;
    verteilen(LW_PROFIL);   /* zurückgenommen: ab jetzt wieder die Gewichtung aus dem Schulprofil */
    unlockFields();
    document.body.classList.remove('submitted');
    setSol(false);
    $$('details.sol[open]').forEach(function (d) { d.open = false; });
    imFeld();
    var n = $('#subNote'); if (n) n.parentNode.removeChild(n);
    $('#resultInfo').textContent = '';
    $('#unsubBtn').hidden = true;
    $('#subBtn').hidden = !scored;
    try { document.dispatchEvent(new CustomEvent('abgabe', { detail: { an: false } })); } catch (e) { /* still */ }
    update();
    if (lms && lms.connected) {
      try { lms.unsubmit(); } catch (e) { /* still */ }
      clearTimeout(saveTimer);
      save();
    } else {
      saveOffline();
    }
    if (reviewMode) {
      $('#saveInfo').textContent = 'Achtung: Überprüfungsmodus der Lernplattform – neue Punkte werden nicht mehr gespeichert („Nach dem letzten Versuch sperren: Nein“ prüfen).';
      $('#saveInfo').className = 'info bad';
    } else {
      $('#saveInfo').textContent = 'Abgabe zurückgenommen: Du kannst weiterarbeiten.'; $('#saveInfo').className = 'info';
    }
  }

