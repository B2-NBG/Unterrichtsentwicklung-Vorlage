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
                    'Deine Abgabe kommt als PDF-Datei mit Antworten und Lösungsvorschlägen. Mit deinen Notizen später noch einmal: <button type="button" class="btn alt" id="subPdf">Abgabe als PDF speichern</button> ' +
                    'Aus Versehen abgegeben? Deine Lehrkraft kann die Abgabe zurücknehmen.';
      mn.insertBefore(m, mn.firstChild);
      $('#subPdf').addEventListener('click', pdfAbgabe);   /* 85c */
    }
    try { document.dispatchEvent(new CustomEvent('abgabe', { detail: { an: true } })); } catch (e) { /* still */ }
  }
  /* Abgeben erst ab der Bestehensgrenze (Entscheidung der Lehrkraft vom 17.12.2026). Der Knopf bleibt sichtbar, aber blass
     (ampel() ruft abgabeSperre bei jeder Änderung); ein Klick öffnet den Abgabe-Dialog ohne "Endgültig abgeben" und erklärt,
     was fehlt. */
  function abgabeSperre(ok, sc, pm) {
    var b = $('#subBtn'); if (!b) return;
    b.classList.toggle('unter-grenze', !ok);
    if (ok) { b.removeAttribute('aria-disabled'); b.removeAttribute('title'); }
    else { b.setAttribute('aria-disabled', 'true'); b.title = 'Abgeben ab ' + pm + ' % (jetzt ' + Math.floor(sc) + ' %)'; }
  }
  /* Abgabe-Dialog: Beide Lernpfade bestehen (Einsteiger + Prüfung oder Prüfung + Profi). Offen im Prüfungsniveau ist immer
     ein Hinweis wert; Einsteiger- und Profiniveau sind freiwillig, sobald die Bestehensgrenze erreicht ist. Darunter ist
     Abgeben gesperrt, und jede offene Aufgabe bringt noch Punkte. */
  function openSub() {
    var req = [], opt = 0, unchecked = [], ohneErg = [], offen = [], sc = pageScore(), pm = passMark(), gruen = sc >= pm, kopf = $('#subT');
    tasks.forEach(function (t, i) {
      if (wertungOf(t) === 'uebung' || !isTaskActiveInPfad(t, i)) return;
      var tt = ((t.querySelector('.tt') || {}).textContent || 'Aufgabe').trim();
      if (fieldsOf(t).some(function (f) { return f.hasAttribute('data-score') && f.value.trim() && scoreOf(f) === null; })) unchecked.push(tt);
      if (isDone(t) === false && fieldsOf(t).some(function (f) { return istZfDaten(f) && f.value; })) ohneErg.push(tt);
      if (isDone(t) !== false) return;
      offen.push(tt);
      if (levelOf(t) === 'core' || (!gruen && levelOf(t) === 'foundation')) req.push(tt); else opt++;
    });
    $('#subModal').classList.toggle('gesperrt', !gruen);
    if (kopf) { if (!kopf.hasAttribute('data-text')) kopf.setAttribute('data-text', kopf.textContent); kopf.textContent = gruen ? kopf.getAttribute('data-text') : 'Abgeben geht noch nicht'; }
    if (!gruen) {
      $('#subOpen').textContent = 'Du hast ' + Math.floor(sc) + ' % erreicht. Abgeben kannst du ab ' + pm + ' %.';
      $('#subOpt').textContent = (offen.length ? 'Noch offen: ' + offen.join(', ') + '. ' : '') +
                                 (unchecked.length ? 'Noch nicht auf "Prüfen" geklickt: ' + unchecked.join(', ') + '. ' : '') +
                                 (ohneErg.length ? 'Ergebnis noch nicht per Tastatur eingetragen: ' + ohneErg.join(', ') + '. ' : '') +
                                 'Bearbeite offene Aufgaben oder verbessere deine Antworten. Jede richtige Antwort bringt Punkte.';
      dlgAuf($('#subModal'));
      setTimeout(function () { $('#subCancel').focus(); }, 30);
      return;
    }
    $('#subOpen').textContent = (req.length ? 'Noch nicht bearbeitet (zählt 0 Punkte): ' + req.join(', ') + '. ' : '') +
                                (unchecked.length ? 'Noch nicht auf "Prüfen" geklickt (zählt 0 Punkte): ' + unchecked.join(', ') + '. ' : '') +
                                (ohneErg.length ? 'Rechenblatt beschrieben, aber Ergebnis noch nicht per Tastatur eingetragen (zählt 0 Punkte): ' + ohneErg.join(', ') : '');
    $('#subOpt').textContent = !opt ? '' : 'Bestehensgrenze erreicht. Noch offen (freiwillig): ' + opt + (opt === 1 ? ' Aufgabe' : ' Aufgaben');
    dlgAuf($('#subModal'));
    setTimeout(function () { $('#subCancel').focus(); }, 30);
  }
  function closeSub() { dlgZu($('#subModal')); }
  function doSubmit() {
    closeSub();
    if (submitted || pageScore() < passMark()) return;   /* unter der Bestehensgrenze gesperrt (abgabeSperre) */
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
    setTimeout(pdfAbgabe, 300);   /* PDF-Datei der Abgabe (85c) */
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

