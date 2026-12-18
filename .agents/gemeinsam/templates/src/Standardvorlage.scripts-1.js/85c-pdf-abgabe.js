  /* ---------- PDF-Datei: nach der Abgabe von selbst, sonst mit "PDF-Datei speichern" in der Druckvorschau ---------- */
  /* Nach "Endgültig abgeben" baut die Seite die Blätter der Druckvorschau ("Meine Bearbeitung": Antworten, Punkte, Lösungsvorschlag,
     Notizen) mit Standard-Einstellungen, schreibt daraus eine PDF-Datei und lädt sie herunter. Am Tablet (Teilen möglich) bietet
     ein Dialog "Teilen / In Dateien sichern" an, weil der Browser Teilen nur direkt nach einem Tippen erlaubt.
     Liegt der Download-Ordner im Ordner, den der Cloud-Speicher der Schule abgleicht, landet die Datei ohne weiteren Schritt dort. */
  var pdfLauf = null;
  function pdfRein(t) {   /* für Dateinamen: Umlaute ersetzen, nur Buchstaben, Ziffern, "-" und "_" */
    return String(t || '').replace(/\s+/g, ' ').replace(/[ÄÖÜäöüß]/g, function (c) { return { 'Ä': 'Ae', 'Ö': 'Oe', 'Ü': 'Ue', 'ä': 'ae', 'ö': 'oe', 'ü': 'ue', 'ß': 'ss' }[c]; })
                          .replace(/[^\w\- ]+/g, ' ').trim().replace(/\s+/g, '_');
  }
  function pdfMeta(n) { var m = $('meta[name="' + n + '"]'); return m ? (m.getAttribute('content') || '').trim() : ''; }
  /* Grundname aus dem Steckbrief: Klasse_Fach_Kapitel, z. B. MGF10_LF2-FT_Kegelrollenbahn-04-Schnittgeschwindigkeit.
     Kapitel = Ordnername; mit Nummer: Reihe, Nummer zweistellig (sortiert richtig), Wörter danach, bis es 12 Zeichen sind.
     Klasse "ALLE…" (für alle Klassen) fällt weg. Ohne Steckbrief die Überschrift wie früher. */
  function pdfGrundname() {
    var kap = pdfRein(pdfMeta('thema')), m = /^(.+?)-(\d+)(?:-(.*))?$/.exec(kap);
    if (m) {
      var w = (m[3] || '').split('-').filter(Boolean), kurz = '';
      while (w.length && kurz.length < 12) kurz += (kurz ? '-' : '') + w.shift();
      kap = m[1] + '-' + (m[2].length < 2 ? '0' : '') + m[2] + (kurz ? '-' + kurz : '');
    } else if (kap.length > 40) kap = kap.slice(0, 41).replace(/[-_][^-_]*$/, '');   /* an einer Wortgrenze kürzen */
    if (!kap) { var h1 = $('.tb h1'); return pdfRein(h1 ? h1.textContent : document.title).slice(0, 60) || 'Seite'; }
    var kl = pdfRein(pdfMeta('klasse'));
    if (/^ALLE/i.test(kl)) kl = '';
    return [kl, pdfRein(pdfMeta('fach')), kap].filter(Boolean).join('_');
  }
  function pdfDateiname() {
    var d = new Date(), z2 = function (n) { return ('0' + n).slice(-2); };
    var art = a4.modus === 'leer' ? 'Arbeitsblatt' : submitted ? 'Abgabe' : 'Bearbeitung';
    return pdfGrundname() + '_' + art + '_' + d.getFullYear() + '-' + z2(d.getMonth() + 1) + '-' + z2(d.getDate()) + '.pdf';
  }
  /* Blätter der offenen Druckvorschau als PDF; Ergebnis: Promise mit den Bytes */
  function pdfAusVorschau() {
    if (pdfLauf) return pdfLauf;
    var canvas = a4.el && $('#a4vCanvas', a4.el), blaetter = canvas ? $$('.a4-page', canvas) : [];
    if (!blaetter.length) return Promise.reject(new Error('keine Blätter'));
    var h1 = $('.tb h1'), doc = new PdfDatei((h1 ? h1.textContent : document.title).replace(/\s+/g, ' ').trim()), zaehler = $('#a4vCount', a4.el);
    var pause = function () { return new Promise(function (ok) { setTimeout(ok, 0); }); }, kette = Promise.resolve();
    a4.el.classList.add('pdf-bau');
    blaetter.forEach(function (b, i) {
      kette = kette.then(pause).then(function () { zaehler.textContent = 'PDF wird erstellt … Seite ' + (i + 1) + ' von ' + blaetter.length; return pdfBlatt(doc, b); });
    });
    var ende = function () { pdfLauf = null; if (a4.el) { a4.el.classList.remove('pdf-bau'); if (a4.el.classList.contains('open')) a4Rendern(); } };   /* neu bauen: ohne die Hilfselemente der Erfassung */
    pdfLauf = kette.then(function () { return doc.erzeugen(); }).then(function (u) { ende(); return u; }, function (e) { ende(); throw e; });
    return pdfLauf;
  }
  function pdfLaden(blob, name) {
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener'; a.style.display = 'none';
    document.body.appendChild(a); a.click(); a.parentNode.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 120000);
  }
  /* Ergebnis zeigen: am PC schon heruntergeladen, am Tablet Knopf zum Teilen; beide Male "Nochmal speichern" */
  function pdfAnbieten(u, name) {
    var blob = new Blob([u], { type: 'application/pdf' }), datei = null;
    try { datei = new File([blob], name, { type: 'application/pdf' }); } catch (e) { datei = null; }
    var teilen = false;
    try { teilen = !!(datei && navigator.share && navigator.canShare && navigator.canShare({ files: [datei] })); } catch (e) { teilen = false; }
    var tablet = teilen && window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (!tablet) pdfLaden(blob, name);
    var d = $('#pdfModal');
    if (!d) {
      d = document.createElement('dialog'); d.className = 'modal'; d.id = 'pdfModal'; d.setAttribute('aria-labelledby', 'pdfT');
      d.innerHTML = '<div class="modalBox"><h2 id="pdfT">PDF-Datei</h2><p id="pdfTxt"></p><p class="hint" id="pdfTipp"></p>' +
                    '<div class="btnrow"><button class="btn" type="button" id="pdfTeilen">Teilen / In Dateien sichern</button>' +
                    '<button class="btn alt" type="button" id="pdfNochmal">Nochmal herunterladen</button><button class="btn alt" type="button" id="pdfZu">Schließen</button></div></div>';
      document.body.appendChild(d);
      $('#pdfZu').addEventListener('click', function () { pdfDialogZu(); });
      d.addEventListener('cancel', function (ev) { ev.preventDefault(); pdfDialogZu(); });
    }
    $('#pdfTxt').innerHTML = (tablet ? 'Deine PDF-Datei ist fertig: <b>' : 'Deine PDF-Datei ist gespeichert (meist im Ordner <b>Downloads</b>): <b>') + esc(name) + '</b>';
    $('#pdfTipp').textContent = 'Lege sie in deinem Cloud-Speicher der Schule ab, dann hast du sie überall. ' +
                                (tablet ? 'Tippe auf „Teilen / In Dateien sichern“ und wähle dort den Ordner.' : 'Am besten im Ordner für dieses Fach.');
    $('#pdfTeilen').hidden = !teilen;
    $('#pdfTeilen').onclick = function () { navigator.share({ files: [datei], title: name }).catch(function () { /* abgebrochen */ }); };
    $('#pdfNochmal').onclick = function () { pdfLaden(blob, name); };
    dlgAuf(d);
    setTimeout(function () { (teilen && tablet ? $('#pdfTeilen') : $('#pdfZu')).focus(); }, 30);
  }
  function pdfDialogZu() {
    var d = $('#pdfModal'); if (!d) return;
    if (typeof d.showModal === 'function') { if (d.open) d.close(); } else d.hidden = true;
    if (!dlgOffen($('#pwModal')) && !dlgOffen($('#subModal')) && !(a4.el && a4.el.classList.contains('open'))) document.body.classList.remove('modalOpen');
  }
  function pdfFehler() {
    $('#saveInfo').textContent = 'Die PDF-Datei ließ sich nicht erstellen. Nimm „PDF / Drucken“ und dort „Als PDF speichern“.';
    $('#saveInfo').className = 'info bad';
  }
  /* Knopf "PDF-Datei speichern" in der Druckvorschau: mit den Einstellungen, die dort gewählt sind */
  function pdfVorschauKnopf() {
    pdfAusVorschau().then(function (u) { pdfAnbieten(u, pdfDateiname()); }, pdfFehler);
  }
  /* Abgabe-PDF mit Standard-Einstellungen (alles, alle Niveaus und Lernpfade, keine eigenen Umbrüche); die eigene Wahl
     in der Druckvorschau bleibt danach erhalten */
  function pdfAbgabe() {
    if (!submitted || pdfLauf) return;
    var alt = {}, std = { umfang: 'alles', aus: {}, lv: { foundation: true, core: true, challenge: true }, pf: {}, nurHa: false, neueSeite: false, zweiAuf: false, brueche: {}, sol: false, fs: '9pt' };
    Object.keys(std).forEach(function (k) { alt[k] = a4[k]; a4[k] = std[k]; });
    var zurueck = function () { Object.keys(alt).forEach(function (k) { a4[k] = alt[k]; }); };
    a4.fertig = function () {
      var name = pdfDateiname();
      pdfAusVorschau().then(function (u) { a4Schliessen(); zurueck(); pdfAnbieten(u, name); }, function () { a4Schliessen(); zurueck(); pdfFehler(); });
    };
    a4Oeffnen('aus');
    var z = $('#a4vCount', a4.el); if (z) z.textContent = 'PDF wird vorbereitet …';
  }
