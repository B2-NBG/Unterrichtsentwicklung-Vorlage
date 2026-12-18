  /* ---------- Prüfen- & Zurücksetzen-Knopf + Inline-Lösungen ----------
     Prüfen nutzt dieselben Einheiten und Vergleiche wie die Punkte (einheiten(), 40-bewertung.js): "✓ richtig" erst bei
     vollem Wert, darunter "◐ teilweise", mit Tippfehler "· Schreibweise prüfen". Rückmeldung je Feld oder nur als Anzahl
     (<meta name="pruefen" content="anzahl">). Versuche je Bereich (Aufgabe, Teilabschnitt): data-pruefen an der Aufgabe
     oder <meta name="pruefen-versuche">, Zahl, 0 = kein Knopf, frei = unbegrenzt; ohne Angabe 3 bei Aufgaben mit Freitext
     (data-keys) oder Textfeld mit data-ok, sonst 1. Ein Knopf je Kapitel
     (section.ch, bei Lernschritten section.step, mit weniger als 2 davon die ganze Seite): "Schritt zurücksetzen" leert alle
     Aufgaben mit Prüfknopf darin (auch richtige) und gibt alle Versuche darin frei. Mit nur einer Prüfeinheit im Kapitel
     gibt es ihn nicht (kein blindes Durchprobieren). Im Lehrkraft-Modus zählt nichts. Zähler im gespeicherten Stand (c); nach der Abgabe kein Prüfen.
     Interaktive Aufgaben (Prüfpunkte data-pruef-soll/-ist, 40-bewertung.js): Nach dem Prüfen meldet der Kern das Ergebnis
     an der Aufgabe als Ereignis "kern-geprueft" (detail: ok, teil, falsch, n), beim Zurücksetzen "kern-zuruecksetzen":
     Die Seite schreibt damit ihr Ergebnisfeld und leert ihre eigene Darstellung. Legt das Script der Seite die Prüfpunkte
     erst an, braucht die Aufgabe data-pruefpunkte (Knöpfe nach DOMContentLoaded). data-hint an der Aufgabe: Tipp, wenn noch
     nicht alles richtig ist. Fehlt eine Einheit (data-einheit), steht die richtige am Feld bzw. im Ergebnis (nur Anzahl).
     Gestufte Tipps (Aufgabe mit data-tipp2, data-tipp3 … an Feldern, Tabellenzeilen oder Listenpunkten, gedacht für Freitexte
     und Zahlenfelder mit mehreren Versuchen): 1. Prüfen data-hint der Aufgabe, n. Prüfen je noch nicht richtiger Stelle
     data-tipp<n> (fehlt die Stufe, die höchste darunter), im Kasten .tipp-stufe. Freitext mit data-keys: Tipps je Punkt mit
     " || " getrennt; ein Punkt = Begriffe mit gleicher Zugehörigkeit zu den ";"-Gruppen (so geht auch "mindestens k von n").
     data-tipp-regel am Freitext steht vor den Tipps. Name der Stelle: data-tipp-name, sonst "Nr. n" oder erste Zelle der
     Zeile. Bei <meta name="pruefen" content="anzahl"> nur data-hint (Tipps je Stelle verrieten, was falsch ist). Nie die Lösung. */
  var PRUEF_ANZAHL = metaWert('pruefen', 'felder') === 'anzahl', PF_ZEICHEN = { ok: '✓ richtig', teil: '◐ teilweise', falsch: '✗ falsch' };
  var pruefZahl = {}, pruefZurueck = {}, pruefKnoepfe = [];   /* Kennung des Bereichs → geprüft; Kennung des Kapitels (k1, s1, seite) → zurückgesetzt */
  function pruefAngaben(bereich) { return einheiten(bereich, 'pruefen'); }
  function offenesFeld(t) {   /* Freitext mit Schlüsselbegriffen oder Textfeld mit Lösung (Zahl, Wort): Raten hilft nicht */
    return $$('textarea[data-keys], input[data-ok]', t).some(function (f) { return f.type !== 'radio' && f.type !== 'checkbox' && !f.closest('details.sol, .sol-only, .sol-note, .print-alt, .feld-loes'); });
  }
  function versucheVon(t) {   /* Standard: 3 Versuche mit Freitext oder Zahlenfeld, sonst 1 (Auswahl lädt zum Durchprobieren ein) */
    var v = String(t.getAttribute('data-pruefen') || metaWert('pruefen-versuche', '') || (offenesFeld(t) ? '3' : '1')).trim().toLowerCase(), n = parseInt(v, 10);
    return v === 'frei' ? Infinity : n >= 0 ? n : 1;
  }
  function tippStufe(el, s) { for (; s >= 2; s--) { var v = el.getAttribute('data-tipp' + s); if (v) return v; } return ''; }
  function freitextPunkte(f) {   /* Schlüsselgruppen zurück in Punkte: gleiche Zugehörigkeit zu den ";"-Gruppen = ein Punkt */
    var sig = {}, reihe = [], g = {}, ord = [];
    (f.getAttribute('data-keys') || '').split(';').filter(function (k) { return k.trim(); }).forEach(function (kl, i) {
      kl.split('|').forEach(function (a) { a = a.trim(); if (!a) return; if (!sig.hasOwnProperty(a)) { sig[a] = []; reihe.push(a); } if (sig[a].indexOf(i) < 0) sig[a].push(i); });
    });
    reihe.forEach(function (a) { var s = sig[a].join(','); if (!g[s]) { g[s] = []; ord.push(s); } g[s].push(a); });
    return ord.map(function (s) { return g[s]; });
  }
  function punktDa(f, alts) {   /* wie freitextWert(): wörtlich oder mit Tippfehler */
    var v = norm(f.value), fv = fold(f.value), eigene = alts.map(fold);
    return alts.some(function (a) { return norm(a) && (v.indexOf(norm(a)) > -1 || fv.indexOf(fold(a)) > -1); }) ||
      alts.some(function (a) { var fa = fold(a); return tippFaehig(fa) && wortTreffer(fa, fv, eigene); });
  }
  function tippStelle(el, t) {
    if (el.getAttribute('data-tipp-name')) return el.getAttribute('data-tipp-name');
    var li = el.tagName === 'LI' ? el : el.closest('li');
    if (li && t.contains(li)) return 'Nr. ' + ([].indexOf.call(li.parentNode.children, li) + 1);
    var tr = el.closest('tr'); if (tr && tr.cells.length) return tr.cells[0].textContent.replace(/\s+/g, ' ').trim().slice(0, 40);
    return '';
  }
  function stufenTipp(t, falsche, stufe, max, letzter) {   /* Kasten mit dem Tipp dieser Stufe oder null */
    var tipps = [], regel = '', gesehen = [];
    if (stufe > 1) falsche.forEach(function (u) {
      var el = u.els[0] && u.els[0].closest('[data-tipp2]'); if (!el || !t.contains(el) || gesehen.indexOf(el) > -1) return; gesehen.push(el);
      if (el.tagName === 'TEXTAREA') {
        var ts = tippStufe(el, stufe).split(' || ');
        if (el.getAttribute('data-tipp-regel')) regel = el.getAttribute('data-tipp-regel');
        freitextPunkte(el).forEach(function (alts, i) { if (ts[i] && ts[i].trim() && !punktDa(el, alts)) tipps.push(['', ts[i].trim()]); });
      } else { var x = tippStufe(el, stufe); if (x) tipps.push([tippStelle(el, t), x]); }
    });
    var hint = t.getAttribute('data-hint') || '';
    if (!tipps.length && !hint) return null;
    var kasten = document.createElement('span'); kasten.className = 'tipp-stufe';
    var kopf = document.createElement('b'); kopf.textContent = 'Tipp' + (max > 1 ? ' ' + stufe + (max !== Infinity ? ' von ' + max : '') : '') + ': '; kasten.appendChild(kopf);
    if (!tipps.length) { kasten.appendChild(document.createTextNode(hint)); return kasten; }
    kasten.appendChild(document.createTextNode((regel ? regel + ' ' : '') + (letzter ? 'Letzter Versuch – diese' : 'Diese') + (regel ? ' Punkte fehlen noch:' : ' Stellen sieh dir noch einmal an:')));
    var ul = document.createElement('ul');
    tipps.forEach(function (x) { var li = document.createElement('li'); if (x[0]) { var b = document.createElement('b'); b.textContent = x[0] + ': '; li.appendChild(b); } li.appendChild(document.createTextNode(x[1])); ul.appendChild(li); });
    kasten.appendChild(ul);
    return kasten;
  }
  function tippWeg(box) { $$('.tipp-stufe', box).forEach(function (x) { x.parentNode.removeChild(x); }); }
  var aufgabeKenn = (function () { var no = {}, n = 0; tasks.forEach(function (t, i) { if (!t.id) no[i] = 'a' + (++n); }); return function (t) { var i = tasks.indexOf(t); return t.id || no[i]; }; })();
  function pruefStand() {   /* für snapshot(): nur, wenn schon geprüft wurde */
    var c = {}, z = {}, k, da = false;
    for (k in pruefZahl) { if (pruefZahl[k]) { c[k] = pruefZahl[k]; da = true; } }
    for (k in pruefZurueck) { if (pruefZurueck[k]) { z[k] = pruefZurueck[k]; da = true; } }
    return da ? { p: c, z: z } : null;
  }
  function pruefStandSetzen(c) {
    pruefZahl = {}; pruefZurueck = {};
    if (c && typeof c === 'object') {
      [['p', pruefZahl], ['z', pruefZurueck]].forEach(function (x) {
        var q = c[x[0]], k; if (!q || typeof q !== 'object') return;
        for (k in q) { if (q.hasOwnProperty(k) && typeof q[k] === 'number' && q[k] > 0) x[1][k] = q[k]; }
      });
    }
    pruefKnoepfe.forEach(function (k) { k.zeigen(true); });
  }
  function markeWeg(u) {
    var z = u.ziel, n = z && z.nextElementSibling;
    if (n && n.classList.contains('pf-mark')) n.remove();
    if (!z) return;
    z.classList.remove('pf-ok', 'pf-teil', 'pf-falsch');
    if (z.hasAttribute('data-pf-titel')) { z.title = z.getAttribute('data-pf-titel'); z.removeAttribute('data-pf-titel'); }
  }
  function marke(u, st, unscharf, einheit) {
    var z = u.ziel, txt = PF_ZEICHEN[st] + (unscharf && st !== 'falsch' ? ' · Schreibweise prüfen' : '') + (einheit && einheit.length ? ' · Einheit: ' + einheit.join(', ') : '');
    z.classList.add('pf-' + st);
    if (getComputedStyle(z).position === 'absolute' || (window.SVGElement && z instanceof SVGElement)) {   /* Feld auf einer Maßlinie oder Fläche einer Zeichnung: kein Text daneben, nur Rahmen und Hinweis */
      if (!z.hasAttribute('data-pf-titel')) z.setAttribute('data-pf-titel', z.title || '');
      z.title = txt; return;
    }
    var m = document.createElement('span'); m.className = 'pf-mark screen-only no-pdf ' + st; m.textContent = txt;
    z.insertAdjacentElement('afterend', m);
  }
  function bauePruefKnopf(bereich, text, vor, t, kenn) {
    var ein = pruefAngaben(bereich), max = versucheVon(t); if (!ein.length || max === 0) return null;
    var box = document.createElement('div'); box.className = 'pruef screen-only no-pdf';
    var b = document.createElement('button'); b.type = 'button'; b.className = 'btn-pruefen' + (text === 'Teil prüfen' ? ' klein' : '');
    b.innerHTML = '<span class="ico" aria-hidden="true">&#10003;</span>' + esc(text) + '<span class="pruef-rest"></span>';
    var aus = document.createElement('span'); aus.className = 'pruef-aus'; aus.setAttribute('aria-live', 'polite');
    box.appendChild(b); box.appendChild(aus);
    if (vor && vor.parentNode === bereich) bereich.insertBefore(box, vor); else bereich.appendChild(box);
    function weg() { aus.textContent = ''; aus.className = 'pruef-aus'; tippWeg(box); }
    function uebrig() { return max === Infinity ? Infinity : max - (pruefZahl[kenn] || 0); }
    function bereit() { var ja = uebrig() > 0 && !ein.some(function (u) { return u.offen(); }); b.classList.toggle('bereit', ja); b.title = ja ? 'Alles ausgefüllt: Jetzt kannst du prüfen.' : b.disabled ? b.title : ''; }
    var k = { kenn: kenn, t: t, max: max, ein: ein, b: b, aus: aus, weg: weg };
    k.zeigen = function (nachLaden) {
      var n = uebrig(), lk = document.body.classList.contains('solOpen');
      b.disabled = n <= 0 && !lk;
      b.querySelector('.pruef-rest').textContent = max === Infinity || lk ? '' : n > 0 ? ' (noch ' + n + '×)' : '';
      b.title = b.disabled ? 'Schon geprüft: Hier gibt es keinen weiteren Prüfversuch.' : '';
      if (nachLaden && b.disabled && !aus.textContent) { aus.textContent = 'Schon geprüft.'; aus.className = 'pruef-aus'; }
      bereit();
    };
    pruefKnoepfe.push(k);
    k.zeigen();
    b.addEventListener('click', function () {
      if (b.disabled) return;
      $$('.pf-offen', bereich).forEach(function (x) { x.classList.remove('pf-offen'); });
      var offen = ein.filter(function (u) { return u.offen(); });
      if (offen.length) {   /* zählt nicht als Versuch */
        offen.forEach(function (u) { u.felder.forEach(function (f) { if (f) f.classList.add('pf-offen'); }); });
        aus.textContent = 'Fülle zuerst alle Felder aus. Noch offen: ' + offen.length + '. Die leeren Felder sind gestrichelt umrandet.';
        aus.className = 'pruef-aus hinweis';
        return;
      }
      var lk = document.body.classList.contains('solOpen');
      if (!lk && max !== Infinity) pruefZahl[kenn] = (pruefZahl[kenn] || 0) + 1;
      var versuch = lk || max === Infinity ? (k.lok = (k.lok || 0) + 1) : pruefZahl[kenn];
      var z = { ok: 0, teil: 0, falsch: 0 }, einh = [], falsche = [];
      tippWeg(box);
      pruefAngaben(bereich).forEach(markeWeg);
      ein.forEach(function (u) {
        var r = u.wert(), st = r.w >= 1 ? 'ok' : r.w > 0 ? 'teil' : 'falsch'; z[st]++; if (st !== 'ok') falsche.push(u);
        (r.einheit || []).forEach(function (e) { if (einh.indexOf(e) < 0) einh.push(e); });
        if (!PRUEF_ANZAHL) marke(u, st, r.unscharf, r.einheit);
      });
      var txt = z.ok + ' von ' + ein.length + ' richtig' + (z.teil ? ', ' + z.teil + ' teilweise richtig' : '') + (z.falsch ? ', ' + z.falsch + ' falsch' : '') + '.';
      txt += (z.teil || z.falsch) ? (PRUEF_ANZAHL ? ' Überlege noch einmal.' : ' Überlege bei den markierten Feldern noch einmal.') : ' Alles richtig!';
      if (PRUEF_ANZAHL && einh.length) txt += ' Achte auf die Einheit: ' + einh.join(', ') + '.';
      var gestuft = !PRUEF_ANZAHL && t.querySelector('[data-tipp2]'), kasten = null;
      if ((z.teil || z.falsch) && gestuft) kasten = stufenTipp(t, falsche, versuch, lk ? Infinity : max, !lk && uebrig() <= 0);
      else if ((z.teil || z.falsch) && t.getAttribute('data-hint')) txt += ' Tipp: ' + t.getAttribute('data-hint');   /* Hinweis der Aufgabe, nie die Lösung */
      aus.textContent = txt; aus.className = 'pruef-aus ' + ((z.teil || z.falsch) ? 'nochnicht' : 'gut');
      if (kasten) box.appendChild(kasten);
      t.dispatchEvent(new CustomEvent('kern-geprueft', { detail: { ok: z.ok, teil: z.teil, falsch: z.falsch, n: ein.length, bereich: bereich } }));
      k.zeigen();
      saveSoon();
    });
    function geaendert(ev) {
      var f = ev.target; if (!f || !f.closest) return;
      ein.forEach(function (u) { if (u.els.indexOf(f) > -1) markeWeg(u); });
      var o = f.closest('.pf-offen') || (f.classList.contains('pf-offen') ? f : null); if (o) o.classList.remove('pf-offen');
    }
    bereich.addEventListener('change', function (ev) { weg(); bereit(); geaendert(ev); });
    bereich.addEventListener('input', function (ev) { bereit(); if (ev.target && ev.target.matches && ev.target.matches('input, textarea')) { weg(); geaendert(ev); } });
    return k;
  }
  /* ---------- Zurücksetzen je Kapitel: ein Knopf am Ende des Kapitels (Lernschritts, sonst der Seite) ---------- */
  var ZR_MAIN = $('main'), ZR_KAP = $$('main > section.ch'), ZR_STEP = $$('main > section.step'), zrEinheiten = {}, zrListe = [];
  var ZR_ART = ZR_STEP.length >= 2 ? 'step' : ZR_KAP.length >= 2 && !ZR_STEP.length && !$('#tvApp') ? 'ch' : 'seite';
  function zurueckEinheit(t) {   /* Kapitel samt folgender Geschwister bis zum nächsten (wie die Reiter), Lernschritt oder Seite */
    if (!ZR_MAIN || !ZR_MAIN.contains(t) || t.closest('section.answers')) return null;
    var top = t; while (top.parentNode !== ZR_MAIN) top = top.parentNode;
    var art = 'seite', el = ZR_MAIN, kenn = 'seite';
    if (ZR_ART === 'step' && top.matches('section.step')) { art = 'step'; el = top; kenn = 's' + (ZR_STEP.indexOf(top) + 1); }
    else if (ZR_ART === 'ch') {
      for (var s = top; s && !s.matches('section.answers'); s = s.previousElementSibling) {
        if (s.matches('section.ch')) { art = 'ch'; el = s; kenn = 'k' + (ZR_KAP.indexOf(s) + 1); break; }
      }
    }
    var u = zrEinheiten[kenn]; if (u) return u;
    u = zrEinheiten[kenn] = { kenn: kenn, art: art, liste: [], warten: 0 }; zrListe.push(u);
    var box = u.box = document.createElement('div'); box.className = 'pruef zurueck-einheit screen-only no-pdf'; box.style.display = 'none';
    if (art === 'step') el.appendChild(box);   /* vor "Zurück/Weiter" (97-schritte.js) */
    else if (art === 'ch') {   /* nach dem letzten Teil des Kapitels: die Reiter (70-kapitel-…) nehmen den Kasten ins Kapitel */
      var letzt = el; while (letzt.nextElementSibling && !letzt.nextElementSibling.matches('section.ch, section.answers')) letzt = letzt.nextElementSibling;
      letzt.insertAdjacentElement('afterend', box);
    } else ZR_MAIN.insertBefore(box, $('main > section.answers'));
    return u;
  }
  var zrVon = tasks.map(zurueckEinheit);
  /* Aufgaben mit data-pruefpunkte: Die Seite legt ihre Prüfpunkte erst mit ihrem eigenen Script an, Knöpfe danach */
  tasks.forEach(function (t, i) {
    var u = zrVon[i];
    if (t.hasAttribute('data-pruefpunkte') && document.readyState === 'loading') {
      if (u) u.warten++;
      document.addEventListener('DOMContentLoaded', function () { pruefKnoepfeBauen(t); if (u && !--u.warten) zurueckKnopfBauen(u); });
    } else pruefKnoepfeBauen(t);
  });
  zrListe.forEach(function (u) { if (!u.warten) zurueckKnopfBauen(u); });
  function pruefKnoepfeBauen(t) {
    if (t.querySelector(':scope > .pruef') || t.hasAttribute('data-no-pruef')) return;
    var tk = aufgabeKenn(t), teile = $$('.teilab', t), knoepfe = [];
    teile.forEach(function (a, j) { knoepfe.push(bauePruefKnopf(a, 'Teil prüfen', null, t, tk + '.' + (j + 1))); });
    var vorEl = t.querySelector(':scope > .lk-meta') || t.querySelector(':scope > details.sol');
    if (wertungOf(t) !== 'meinung' && wertungOf(t) !== 'bearbeitet' && !istEinstiegsCheck(t)) {
      knoepfe.push(bauePruefKnopf(t, teile.length ? 'Ganze Aufgabe prüfen' : 'Prüfen', vorEl, t, tk));
    }
    knoepfe = knoepfe.filter(Boolean);
    var felder = fieldsOf(t).filter(function (f) { return !f.readOnly; }), punkte = $$('[data-pruef-soll]', t), u = zrVon[tasks.indexOf(t)];
    /* nur Aufgaben mit Prüfknopf: Meinung, bearbeitet und data-no-pruef bleiben beim Zurücksetzen stehen */
    if (u && knoepfe.length && (felder.length || punkte.length)) u.liste.push({ t: t, felder: felder, punkte: punkte, knoepfe: knoepfe });
  }
  function aufgabeLeeren(e) {   /* Felder leeren (mit input/change), Marken, Ausgaben und Tipps weg */
    var t = e.t;
    e.felder.forEach(function (f) {
      var leer = (f.type === 'checkbox' || f.type === 'radio') ? !f.checked : !f.value;
      if (leer) return;
      if (f.type === 'checkbox' || f.type === 'radio') f.checked = false;
      else if (f.tagName === 'SELECT') f.selectedIndex = 0;
      else f.value = '';
      f.dispatchEvent(new Event('input', { bubbles: true })); f.dispatchEvent(new Event('change', { bubbles: true }));
    });
    $$('.pf-offen', t).forEach(function (x) { x.classList.remove('pf-offen'); });
    pruefAngaben(t).forEach(markeWeg);
    if (e.punkte.length) t.dispatchEvent(new CustomEvent('kern-zuruecksetzen'));   /* interaktive Aufgabe leert sich selbst */
    $$('.pruef-aus', t).forEach(function (a) { a.textContent = ''; a.className = 'pruef-aus'; }); tippWeg(t);
  }
  function zurueckKnopfBauen(u) {
    var alle = [], n = 0, box = u.box;
    u.liste.forEach(function (e) { alle = alle.concat(e.knoepfe); n += pruefAngaben(e.t).length; });
    var begrenzt = alle.some(function (k) { return k.max !== Infinity; });
    if (!u.liste.length || (begrenzt && n < 2)) { box.remove(); return; }   /* eine Prüfeinheit: kein Zurücksetzen (kein blindes Durchprobieren) */
    var wort = u.art === 'ch' || u.art === 'step' ? 'Schritt' : 'Alles', wo = u.art === 'ch' || u.art === 'step' ? 'in diesem Schritt' : 'auf dieser Seite';   /* Reiter und Lernschritte heißen beide Schritt */
    var z = document.createElement('button'); z.type = 'button'; z.className = 'btn-zurueck zuruecksetzen';
    z.innerHTML = '<span class="ico" aria-hidden="true">&#8634;</span>' + wort + ' zurücksetzen';
    z.title = 'Löscht alle Eingaben ' + wo + ', auch richtige, und gibt alle Prüfversuche ' + wo + ' zurück.';
    var aus = document.createElement('span'); aus.className = 'pruef-aus'; aus.setAttribute('aria-live', 'polite');
    var info = document.createElement('p'); info.className = 'zurueck-info';   /* Auswirkung deutlich vor dem Klick */
    info.innerHTML = '<b>Achtung:</b> Dieser Knopf löscht <b>alle Eingaben ' + wo + '</b>, auch richtige Antworten. Danach hast du alle Prüfversuche ' + wo + ' wieder.';
    box.appendChild(info); box.appendChild(z); box.appendChild(aus); box.style.display = '';
    function hinweisWeg() { if (aus.textContent) { aus.textContent = ''; aus.className = 'pruef-aus'; } }
    z.addEventListener('click', function (ev) {
      if (ev && ev.isTrusted && !window.confirm('Alle Eingaben ' + wo + ' löschen? Auch richtige Antworten werden gelöscht.')) return;
      u.liste.forEach(aufgabeLeeren); hinweisWeg();
      var benutzt = alle.some(function (k) { return k.max !== Infinity && pruefZahl[k.kenn]; });
      alle.forEach(function (k) { k.lok = 0; });
      if (!benutzt || document.body.classList.contains('solOpen')) return;
      pruefZurueck[u.kenn] = (pruefZurueck[u.kenn] || 0) + 1;   /* jedes Zurücksetzen: alle Versuche im Kapitel wieder frei (gezählt im Stand) */
      alle.forEach(function (k) { delete pruefZahl[k.kenn]; k.zeigen(); });
      aus.textContent = 'Neuer Versuch: Du kannst wieder prüfen.'; aus.className = 'pruef-aus hinweis';
      saveSoon();
    });
    document.addEventListener('input', hinweisWeg); document.addEventListener('change', hinweisWeg);
  }
  /* Lehrkraft-Modus an oder aus: Knöpfe neu zeigen (dort ohne Grenze) */
  new MutationObserver(function () { pruefKnoepfe.forEach(function (k) { k.zeigen(); }); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

  function imFeld() {
    var an = document.body.classList.contains('solOpen') || document.body.classList.contains('submitted');
    tasks.forEach(function (t) {
      var sol = t.querySelector(':scope > details.sol'); if (!sol) return;
      $$('.feld-loes', t).forEach(function (e) { e.remove(); });
      t.classList.toggle('loes-im-feld', an);
      if (!an) return;
      function badge(txt, ok) { var e = document.createElement('span'); e.className = 'feld-loes' + (ok ? ' stimmt' : ''); e.textContent = '✓ ' + txt; return e; }
      function nachFeld(f) {
        var g = (f.type === 'radio' || f.type === 'checkbox') ? $$('input[name="' + (f.name || '').replace(/"/g, '\\"') + '"]', t) : [f];
        var letzt = g[g.length - 1] || f, ziel = letzt.closest('label') || letzt;
        var tab = ziel.closest('table'); if (tab && !ziel.closest('.zu-tab')) return tab;
        var p = ziel.closest('p'); if (p && p.closest('.task') === t) return p;
        var n = ziel.nextElementSibling; return n && n.classList.contains('feld-loes') && !n.classList.contains('block') ? n : ziel;
      }
      $$('select', t).forEach(function (s) {
        if (s.closest('details.sol, .sol-only, .sol-note, .print-alt')) return;
        var ok = s.querySelector('option[data-ok]'); if (!ok) return;
        s.insertAdjacentElement('afterend', badge(ok.textContent, s.value === ok.value));
      });
      $$('input[type=radio][data-ok], input[type=checkbox][data-ok]', t).forEach(function (i) {
        if (i.closest('details.sol, .sol-only, .sol-note, .print-alt')) return;
        var l = i.closest('label') || i; l.appendChild(badge(i.checked ? 'richtig' : 'richtige Antwort', i.checked));
      });
      $$('input[type=text][data-ok], input[type=number][data-ok]', t).forEach(function (i) {
        if (i.closest('details.sol, .sol-only, .sol-note, .print-alt')) return;
        i.insertAdjacentElement('afterend', badge(i.getAttribute('data-ok').split('|')[0] + (i.getAttribute('data-einheit') ? ' ' + i.getAttribute('data-einheit').split(/[|;]/)[0] : ''), false));
      });
      var rest = document.createElement('div'); rest.className = 'feld-loes block rest';
      [].forEach.call(sol.childNodes, function (n) {
        if (n.nodeName === 'SUMMARY') return;
        if (n.nodeType === 1 && n.classList.contains('loes') && n.getAttribute('data-fuer')) {
          var f = t.querySelector('[data-k="' + n.getAttribute('data-fuer') + '"]');
          if (f) { var e = document.createElement('div'); e.className = 'feld-loes block'; e.innerHTML = n.innerHTML; $$('input, select, textarea', e).forEach(function (x) { x.remove(); }); nachFeld(f).insertAdjacentElement('afterend', e); return; }
        }
        if (n.nodeType === 1 || (n.nodeType === 3 && n.textContent.trim())) {
          var cl = n.cloneNode(true);
          if (cl.querySelectorAll) $$('input, select, textarea', cl).forEach(function (x) { var sp = document.createElement('span'); sp.textContent = x.value || ''; x.replaceWith(sp); });
          rest.appendChild(cl);
        }
      });
      if (rest.childNodes.length) {
        var k = document.createElement('b'); k.className = 'rest-kopf'; k.textContent = 'Lösungsvorschlag';
        rest.insertBefore(k, rest.firstChild);
        var anchor = t.querySelector(':scope > .pruef') || t.querySelector(':scope > .lk-meta') || sol;
        t.insertBefore(rest, anchor);
      }
    });
    rsZeigen(an);   /* Rechtschreibung der Freitexte (52-rechtschreibung.js) */
  }

  /* ---------- Ampel ---------- */
  var AMPEL_GELB = 40, AMPEL_STERN = 90;
  var AMPEL_TEXT = { rot: 'Es ist noch viel zu tun', gelb: 'Es ist nicht mehr weit', gruen: 'Bestehensgrenze erreicht', stern: 'Profilevel erreicht' };
  function passMark() { try { var p = lms && lms.connected && lms.passMark ? +lms.passMark() : 70; return p > 0 ? p : 70; } catch (e) { return 70; } }
  function ampel() {
    var a = $('#ampel');
    if (!scored) { if (a) a.hidden = true; return; }
    if (!a) { a = document.createElement('div'); a.id = 'ampel'; a.setAttribute('role', 'status'); a.setAttribute('aria-live', 'polite'); document.body.appendChild(a); }
    var sc = pageScore(), pm = passMark(), k = (sc > AMPEL_STERN && sc >= pm) ? 'stern' : sc >= pm ? 'gruen' : sc >= AMPEL_GELB ? 'gelb' : 'rot', vorher = a.className;
    if (a.className !== k) { a.className = k; a.textContent = AMPEL_TEXT[k]; }
    a.hidden = false;
    abgabeSperre(sc >= pm, sc, pm);   /* 60-abgabe.js */
    if (vorher && vorher !== k) feierBeiWechsel(vorher, k);   /* 51-feier.js */
  }

