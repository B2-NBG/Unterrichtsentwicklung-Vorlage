  /* ---------- A4-Druckvorschau: Auswahl und Bedienung (Knopf "PDF / Drucken", oben im Dialog die Wahl "Meine Bearbeitung | Leeres Arbeitsblatt") ---------- */
  /* Grundlage: erprobte Vorschau aus PuG BW3, verallgemeinert für Kapitel, Schritte und Seiten ohne Gliederung, Lernpfade,
     Hausaufgaben und Felder auf Maßlinien. Modus "leer" (Leerdruck) oder "aus" (ausgefüllt: Eingaben, nach der Abgabe Punkte und
     Lösungsvorschlag). Die Blätter baut 84-a4-seiten.js. Einstellung je Seite:
     <meta name="leerdruck" content="alle|lehrkraft"> (Standard alle: "Leeres Arbeitsblatt" auch für Schülerinnen und Schüler, sonst nur im
     Lehrkraft-Modus). #blankBtn bleibt unsichtbar in der Seite (Einstieg für seite-pruefen.py und Tests). */
  function metaWert(name, std) { var m = document.querySelector('meta[name="' + name + '"]'); return m && m.content ? m.content.trim().toLowerCase() : std; }
  var LEERDRUCK_FUER_ALLE = metaWert('leerdruck', 'alle') !== 'lehrkraft';
  /* <meta name="bewertung" content="aus">: Seite ohne Punkte (analoges Arbeitsblatt): keine Punkte an den Aufgaben und auf den Blättern, kein Abgeben */
  var OHNE_BEWERTUNG = metaWert('bewertung', 'an') === 'aus';
  if (OHNE_BEWERTUNG) document.body.classList.add('ohne-bewertung');
  var a4 = { el: null, modus: 'leer', umfang: 'alles', secs: [], aus: {}, lv: { foundation: true, core: true, challenge: true }, pf: {}, nurHa: false, nurTask: null,
             neueSeite: false, fs: '9pt', sol: false, zoom: 0.72, zweiAuf: false, brueche: {}, sum: '' };

  /* Auswahl auf die Seite legen (.blank-skip) und zählen; apply = false nur zählen.
     a4.nurTask (Link im Kasten "Auf Papier"): nur diese eine Aufgabe, ohne Infomaterial; Niveaus, Lernpfade und Schritte zählen dann nicht */
  function a4Auswahl(apply) {
    $$('.blank-skip').forEach(function (n) { n.classList.remove('blank-skip'); });
    var nur = a4.nurTask, secs = a4.secs, onlyHa = a4.nurHa, withInfo = !nur && a4.umfang !== 'aufgaben', withTasks = a4.umfang !== 'info';
    if (apply) secs.forEach(function (s, i) { if (nur ? !s.el.contains(nur) : a4.aus[i]) s.el.classList.add('blank-skip'); });
    if (apply && !withInfo) {
      $$('main .card, main .merke, main .warn, main .box, main figure, main .phasebar, main section.phase > p').forEach(function (el) {
        if (!el.querySelector('.task') && !el.closest('.task')) el.classList.add('blank-skip');
      });
    }
    var tCnt = 0, mSum = 0, pSum = 0;
    tasks.forEach(function (t, i) {
      var inSec = !secs.some(function (s, idx) { return a4.aus[idx] && s.el.contains(t); });
      var pf = pfadOf(t), inPf = !pf || a4.pf[pf.g + ':' + pf.z] !== false;
      var ort = (t.getAttribute('data-ort') || phaseFor(t).ort || '').toLowerCase(), inHa = !onlyHa || ort === 'hausaufgabe';
      if (nur ? t !== nur : !(withTasks && inSec && a4.lv[levelOf(t)] && inPf && inHa)) { if (apply) t.classList.add('blank-skip'); return; }
      tCnt++;
      mSum += parseMin(t.getAttribute('data-min'));
      if (slotOfTask[i] && isTaskActiveInPfad(t, i)) pSum += (maxPSlot[slotOfTask[i]] || 0);
    });
    if (apply) $$('main .level').forEach(function (lv) { if (!$$('.task:not(.blank-skip)', lv).length) lv.classList.add('blank-skip'); });
    if (!mSum && !nur) {
      $$('main .phasebar').forEach(function (p) {
        if (!secs.some(function (s, idx) { return a4.aus[idx] && s.el.contains(p); })) mSum += parseMin(p.getAttribute('data-min') || p.getAttribute('data-min-auto'));
      });
    }
    a4.sum = tCnt + (tCnt === 1 ? ' Aufgabe' : ' Aufgaben') + (mSum ? ' · Richtzeit ca. ' + mSum + ' Min' : '') + (pSum && !OHNE_BEWERTUNG ? ' · ' + pText(pSum) + ' P.' : '');
  }

  function a4Box(titel, inhalt) { return '<div class="a4v-box"><h4>' + titel + '</h4>' + inhalt + '</div>'; }
  function a4Chk(attr, wert, text, an) { return '<label class="a4v-chk"><input type="checkbox" ' + attr + '="' + esc(wert) + '"' + (an ? ' checked' : '') + '> <span>' + text + '</span></label>'; }
  function a4Bauen() {
    var ov = document.createElement('div'), html = '', lk = document.body.classList.contains('solOpen'), hasHa = !!$('main [data-ort="hausaufgabe"]');
    ov.id = 'a4Preview'; ov.className = 'no-pdf'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'a4vT');
    if (a4.nurTask) html += a4Box('Umfang', a4Chk('data-a4', 'nur', 'Nur ' + esc(a4TaskName(a4.nurTask)), true));
    else html += a4Box('Umfang', ['alles|Alles', 'aufgaben|Nur Aufgaben', 'info|Nur Infomaterial'].map(function (x) {
      var p = x.split('|'); return '<label class="a4v-chk"><input type="radio" name="a4vUmfang" value="' + p[0] + '"' + (p[0] === a4.umfang ? ' checked' : '') + '> <span>' + p[1] + '</span></label>';
    }).join('') + (hasHa ? a4Chk('data-a4', 'ha', 'Nur Hausaufgaben', false) : ''));
    if (a4.secs.length > 1 && !a4.nurTask) html += a4Box('Schritte', a4.secs.map(function (s, i) { return a4Chk('data-a4sec', i, esc(s.label), !a4.aus[i]); }).join(''));
    if (!a4.nurTask) html += a4Box('Niveaus', a4Chk('data-a4lv', 'foundation', 'Einsteigerniveau', a4.lv.foundation) + a4Chk('data-a4lv', 'core', 'Prüfungsniveau', a4.lv.core) +
                  a4Chk('data-a4lv', 'challenge', 'Profiniveau', a4.lv.challenge));
    var pfade = [];
    Object.keys(pfadGroups).forEach(function (g) { pfadGroups[g].order.forEach(function (z) { pfade.push(a4Chk('data-a4pf', g + ':' + z, esc(pfadGroups[g].titles[z] || (g + ':' + z)), a4.pf[g + ':' + z] !== false)); }); });
    if (pfade.length && !a4.nurTask) html += a4Box('Lernpfade', pfade.join(''));
    html += a4Box('Layout', a4Chk('data-a4', 'neu', 'Jeder Schritt auf neuer Seite', a4.neueSeite) + a4Chk('data-a4', 'zwei', '2 Seiten pro Blatt (A4 quer)' + ($('main .mst') ? ' – Zeichnungen dann nicht im Maßstab' : ''), a4.zweiAuf) +
                  (lk ? a4Chk('data-a4', 'sol', 'Mit Lösungsvorschlag (Lehrkraft)', a4.sol) : '') +
                  '<div class="a4v-fs">' + ['9pt|9 pt', '10pt|10 pt', '11pt|11 pt'].map(function (x) { var p = x.split('|'); return '<button type="button" data-fs="' + p[0] + '"' + (p[0] === a4.fs ? ' class="on"' : '') + '>' + p[1] + '</button>'; }).join('') + '</div>');
    html += '<p class="a4v-tipp"><b>Tipp:</b> Mit der Maus auf einen Block zeigen und <b>✂ Neue Seite ab hier</b> klicken, um selbst umzubrechen. ' +
            'Auf dem iPad im Druckfenster oben auf <b>Teilen</b> und dann <b>In Dateien sichern</b> tippen.</p>';
    ov.innerHTML = '<div class="a4v-top"><h2 id="a4vT">Druckvorschau (A4)</h2>' + a4ArtHtml() + '<span class="a4v-count" id="a4vCount" role="status">Seiten werden berechnet …</span>' +
      '<div class="a4v-zoom">' + ['0.55|55 %', '0.72|72 %', '0.92|92 %'].map(function (x) { var p = x.split('|'); return '<button type="button" data-z="' + p[0] + '"' + (+p[0] === a4.zoom ? ' class="on"' : '') + '>' + p[1] + '</button>'; }).join('') + '</div>' +
      '<div class="a4v-top-right">' + '<button type="button" class="a4v-btn reset" id="a4vResetBrk">Eigene Umbrüche zurücksetzen</button>' +
      '<button type="button" class="a4v-btn pdf" id="a4vPdfBtn">PDF-Datei speichern</button>' +
      '<button type="button" class="a4v-btn print" id="a4vPrintBtn">Jetzt drucken</button><button type="button" class="a4v-btn close" id="a4vCloseBtn">Schließen</button></div></div>' +
      '<div class="a4v-main"><aside class="a4v-side">' + html + '</aside><div class="a4v-canvas" id="a4vCanvas"></div></div>';
    document.body.appendChild(ov);
    $('.a4v-side', ov).addEventListener('change', function (ev) {
      var t = ev.target, a = t.getAttribute('data-a4');
      if (a === 'nur') { var m = a4.modus; a4Schliessen(); a4Oeffnen(m); return; }   /* Haken weg: wieder die ganze Auswahl */
      if (t.name === 'a4vUmfang') a4.umfang = t.value;
      else if (t.hasAttribute('data-a4sec')) a4.aus[+t.getAttribute('data-a4sec')] = !t.checked;
      else if (t.hasAttribute('data-a4lv')) a4.lv[t.getAttribute('data-a4lv')] = t.checked;
      else if (t.hasAttribute('data-a4pf')) a4.pf[t.getAttribute('data-a4pf')] = t.checked;
      else if (a === 'ha') a4.nurHa = t.checked;
      else if (a === 'neu') a4.neueSeite = t.checked;
      else if (a === 'zwei') a4.zweiAuf = t.checked;
      else if (a === 'sol') a4.sol = t.checked;
      a4Rendern();
    });
    $$('.a4v-fs button', ov).forEach(function (b) {
      b.addEventListener('click', function () { a4.fs = b.getAttribute('data-fs'); $$('.a4v-fs button', ov).forEach(function (x) { x.classList.toggle('on', x === b); }); a4Rendern(); });
    });
    $$('.a4v-zoom button', ov).forEach(function (b) {
      b.addEventListener('click', function () { a4.zoom = +b.getAttribute('data-z'); $$('.a4v-zoom button', ov).forEach(function (x) { x.classList.toggle('on', x === b); }); a4Zoom(); });
    });
    $$('.a4v-art button', ov).forEach(function (b) {   /* Meine Bearbeitung | Leeres Arbeitsblatt: Vorschau neu öffnen */
      b.addEventListener('click', function () { var m = b.getAttribute('data-art'); if (m === a4.modus) return; a4Schliessen(); a4Oeffnen(m, a4.nurTask); var n = $('.a4v-art [data-art="' + m + '"]'); if (n) n.focus(); });
    });
    $('#a4vResetBrk', ov).addEventListener('click', function () { a4.brueche = {}; a4Rendern(); });
    $('#a4vCloseBtn', ov).addEventListener('click', a4Schliessen);
    $('#a4vPrintBtn', ov).addEventListener('click', a4Drucken);
    $('#a4vPdfBtn', ov).addEventListener('click', pdfVorschauKnopf);   /* 85c */
    ov.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') a4Schliessen(); });
    return ov;
  }
  function a4ArtHtml() {
    var leer = LEERDRUCK_FUER_ALLE || document.body.classList.contains('solOpen') || a4.modus === 'leer';
    if (!leer) return '';
    return '<span class="a4v-art" role="group" aria-label="Was drucken?">' + [['aus', 'Meine Bearbeitung'], ['leer', 'Leeres Arbeitsblatt']].map(function (x) {
      return '<button type="button" data-art="' + x[0] + '" aria-pressed="' + (a4.modus === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</span>';
  }
  function a4Zoom() {
    if (!a4.el) return;
    $$('.a4-shell', a4.el).forEach(function (sh) {
      var pg = sh.querySelector('.a4-page');
      pg.style.transform = 'scale(' + a4.zoom + ')'; sh.style.width = (210 * a4.zoom) + 'mm'; sh.style.height = (296.5 * a4.zoom) + 'mm';
    });
  }
  /* "Aufgabe 3.2" aus "Aufgabe 3.2 – Titel" (Titel bis zum Gedankenstrich) */
  function a4TaskName(t) { var tt = ((t.querySelector('.tt') || {}).textContent || '').replace(/\s+/g, ' ').trim(); return tt.split(/\s[–—-]\s/)[0] || 'diese Aufgabe'; }
  var a4Zurueck = null;
  /* nurTask (optional): nur diese Aufgabe (Link im Kasten "Auf Papier"); ohne Angabe die ganze Seite */
  function a4Oeffnen(modus, nurTask) {
    a4.modus = modus === 'aus' ? 'aus' : 'leer';
    a4.nurTask = nurTask && nurTask.nodeType === 1 ? nurTask : null;
    a4.secs = blankSections();
    if (!document.body.classList.contains('solOpen')) a4.sol = false;
    if (a4.el) a4.el.remove();   /* neu bauen: Lehrkraft-Modus und Lernpfade können sich geändert haben */
    a4.el = a4Bauen();
    a4Zurueck = document.activeElement;
    a4.el.classList.add('open'); document.body.classList.add('modalOpen'); document.body.style.overflow = 'hidden';
    a4Rendern();
    setTimeout(function () { var b = $('#a4vPrintBtn'); if (b) b.focus(); }, 30);
  }
  function a4Schliessen() {
    if (!a4.el) return;
    a4DruckEnde();
    a4.el.classList.remove('open'); document.body.classList.remove('modalOpen'); document.body.style.overflow = '';
    if (a4Zurueck && a4Zurueck.focus) a4Zurueck.focus();
  }

