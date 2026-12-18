  /* ---------- Reihenfolge sortieren (Bausteine zum Schieben statt Auswahl) ----------
     Zwei Formen in einer Tabelle (oder Liste), je Zeile ein Auswahlfeld, ab 3 Zeilen, alle mit data-k:
     - Nummern: jede Auswahl hat genau die Nummern 1 bis n (n = Zahl der Zeilen), je Zeile mindestens eine richtige
       (data-ok); der Baustein ist die Zeile. Mit data-vor="<data-k>, …" an der Auswahl zählt ein Schritt als richtig, wenn
       alle genannten vor ihm stehen (mehrere richtige Reihenfolgen, 40-bewertung.js), data-ok ist dann eine Musterlösung.
       Rangfolge ohne richtig und falsch (data-wertung="meinung" oder "bearbeitet"): ohne data-ok. Eingabefelder in einer
       Zeile (z. B. "Mein eigener Wert") wandern in den Baustein, in der Tabelle steht für den Druck eine Lücke.
     - Plätze: die Zeilen sind als Plätze beschriftet ("1.", "Schritt 2"), jede Auswahl hat dieselben n Schritte, jeder
       Schritt einmal richtig; der Baustein ist der Schritt.
     Am Bildschirm zeigt der Kern statt der Tabelle Karten (Bausteine): mit der Maus überall greifen, am Handy am Griff ⠿,
     oder mit ▲ ▼. Die gezogene Karte folgt dem Zeiger, die anderen rutschen nach. Die Tabelle bleibt die Daten (unsichtbar
     am Bildschirm, im Druck wie bisher): Jede Bewegung schreibt in die Auswahlfelder (Punkte, Prüfen, Speichern, Lösung).
     Prüfen ohne Bewegung übernimmt die Startreihenfolge. Markierungen des Prüfens und die Lösung (Lehrkraft-Modus, nach
     der Abgabe) stehen an den Karten. Erkannt nur, wenn der Aufgabentext (Titel, Anweisung) "Reihenfolge", "Rangfolge",
     "Schrittfolge", "Ablauf", "nacheinander", "zuerst" oder "sortier…" enthält, sonst ist es eine Zuordnung; erzwingen mit
     data-sortieren="ja", abschalten mit data-sortieren="nein" an der Aufgabe. Nach der Abgabe gesperrt. */
  var sortGruppen = [];
  function sortWerte(s) { return [].filter.call(s.options, function (o) { return o.value.trim() !== ''; }); }
  function sortErkennen(t) {
    var an = (t.getAttribute('data-sortieren') || '').toLowerCase();
    if (an === 'nein') return;
    var text = [].filter.call(t.childNodes, function (c) { return !(c.nodeType === 1 && c.matches('details.sol, .pruef, table, ol, ul, .tw')); }).map(function (c) { return c.textContent; }).join(' ');
    if (an !== 'ja' && !/reihenfolge|rangfolge|schrittfolge|ablauf|nacheinander|zuerst|sortier/i.test(text)) return;   /* sonst eine Zuordnung */
    var nach = new Map();
    $$('select', t).forEach(function (s) {
      if (s.closest('details.sol, .sol-only, .sol-note, .print-alt, .feld-loes')) return;
      var z = s.closest('tr') || s.closest('li'); if (!z || !t.contains(z)) return;
      if (!nach.has(z.parentNode)) nach.set(z.parentNode, []);
      nach.get(z.parentNode).push({ z: z, s: s });
    });
    var frei = wertungOf(t) === 'meinung' || wertungOf(t) === 'bearbeitet';
    nach.forEach(function (eintr, eltern) {
      var n = eintr.length; if (n < 3) return;
      if (!eintr.every(function (e) { return $$('select', e.z).length === 1 && e.s.getAttribute('data-k') && (frei || e.s.querySelector('option[data-ok]')) && sortWerte(e.s).length === n; })) return;
      var w0 = sortWerte(eintr[0].s).map(function (o) { return o.value.trim(); });
      var nummern = eintr.every(function (e) { var w = sortWerte(e.s).map(function (o) { return o.value.trim(); }); for (var i = 1; i <= n; i++) if (w.indexOf(String(i)) < 0) return false; return true; });
      if (nummern) { sortGruppen.push(sortBauen(t, eltern, eintr, 'nummern', null)); return; }
      var platz = eintr.every(function (e, p) {   /* Zeile ist als Platz beschriftet: "1.", "2", "Schritt 3" */
        var m = /^(?:schritt\s*)?(\d+)\.?$/i.exec(sortZeilenText(e).textContent.replace(/\s+/g, ' ').trim());
        return m && +m[1] === p + 1;
      });
      if (!platz) return;
      var gleich = eintr.every(function (e) { return sortWerte(e.s).map(function (o) { return o.value.trim(); }).join('\u0001') === w0.join('\u0001'); });
      var ok = eintr.map(function (e) { var o = e.s.querySelectorAll('option[data-ok]'); return o.length === 1 ? o[0].value.trim() : null; });
      if (gleich && ok.every(Boolean) && ok.slice().sort().join('\u0001') === w0.slice().sort().join('\u0001')) sortGruppen.push(sortBauen(t, eltern, eintr, 'plaetze', w0));
    });
  }
  function sortZeilenText(e) {   /* Inhalt der Zeile ohne Auswahl, Druckfassung und Markierungen */
    var box = document.createElement('span'); box.className = 'sort-text';
    var teile = e.z.tagName === 'TR' ? [].filter.call(e.z.cells, function (c) { return !c.contains(e.s); }) : [e.z];
    teile.forEach(function (c, i) {
      var echt = $$('input, textarea', c).filter(function (f) { return !f.readOnly && f.type !== 'hidden' && !f.closest('.print-alt'); });
      var k = c.cloneNode(true), kopie = $$('input, textarea', k).filter(function (f) { return !f.readOnly && f.type !== 'hidden' && !f.closest('.print-alt'); });
      echt.forEach(function (f, j) {   /* Eingabefeld in den Baustein, im Druck eine Lücke */
        var luecke = document.createElement('span'); luecke.className = 'print-alt sort-luecke'; luecke.textContent = '____________________';
        f.parentNode.insertBefore(luecke, f); kopie[j].parentNode.replaceChild(f, kopie[j]);
      });
      $$('select, .print-alt, .pf-mark, .feld-loes, .tipp-stufe', k).forEach(function (x) { x.parentNode.removeChild(x); });
      $$('[id]', k).forEach(function (x) { x.removeAttribute('id'); });
      if (i) box.appendChild(document.createTextNode(' · '));
      while (k.firstChild) box.appendChild(k.firstChild);
    });
    return box;
  }
  function sortSetzen(s, v) {
    if (s.value.trim() === v) return false;
    [].some.call(s.options, function (o, j) { if (o.value.trim() === v) { s.selectedIndex = j; return true; } return false; });
    return true;
  }
  function sortBauen(t, eltern, eintr, form, schritte) {
    var tab = eltern.closest('table') || eltern, n = eintr.length, selbst = false, g = { t: t };
    t.classList.add('sort-an'); tab.classList.add('sort-quelle');
    var liste = document.createElement('ol'); liste.className = 'sort-liste screen-only no-pdf';
    var hinweis = document.createElement('p'); hinweis.className = 'sort-hinweis screen-only no-pdf';
    hinweis.textContent = 'Schiebe die Bausteine mit der Maus (am Handy am Griff ⠿) oder mit ▲ ▼ in die richtige Reihenfolge: oben steht, was zuerst kommt.';
    tab.insertAdjacentElement('beforebegin', hinweis); hinweis.insertAdjacentElement('afterend', liste);
    function gesperrt() { return eintr.some(function (e) { return e.s.disabled; }); }
    function karten() { return [].slice.call(liste.children); }
    function nr(k) { return +k.getAttribute('data-i'); }
    /* Form-Teil: Karte i ist Zeile i (Nummern) oder Schritt i (Plätze) */
    function gelesen() {   /* Reihenfolge der Karten aus den Auswahlfeldern oder null */
      if (!eintr.every(function (e) { return e.s.value.trim() !== ''; })) return null;
      if (form === 'nummern') return eintr.map(function (e, i) { return i; }).sort(function (a, b) { return +eintr[a].s.value.trim() - +eintr[b].s.value.trim() || a - b; });
      var r = eintr.map(function (e) { return schritte.indexOf(e.s.value.trim()); });
      return r.slice().sort().join() === r.map(function (x, i) { return i; }).sort().join() ? r : null;
    }
    function schreiben() {
      var r = karten().map(nr), geaendert = [];
      eintr.forEach(function (e, p) {
        var v = form === 'nummern' ? String(r.indexOf(p) + 1) : schritte[r[p]];
        if (sortSetzen(e.s, v)) geaendert.push(e.s);
      });
      return geaendert;
    }
    function feldVon(k) { return form === 'nummern' ? eintr[nr(k)].s : eintr[karten().indexOf(k)].s; }
    function richtigVon(k) {
      if (form === 'nummern') { var s = eintr[nr(k)].s, r = $$('option[data-ok]', s).map(function (o) { return o.value.trim() + '.'; }).join(' oder '); return r && s.hasAttribute('data-vor') ? 'z. B. ' + r : r; }
      var p = -1; eintr.forEach(function (e, j) { if (e.s.querySelector('option[data-ok]').value.trim() === schritte[nr(k)]) p = j; });
      return (p + 1) + '.';
    }
    function nummernZeigen() {
      var sp = gesperrt();
      karten().forEach(function (k, i) {
        k.querySelector('.sort-nr').textContent = (i + 1) + '.';
        var b = k.querySelectorAll('.sort-pfeil'); b[0].disabled = sp || i === 0; b[1].disabled = sp || i === n - 1;
      });
      liste.classList.toggle('aus', sp);
    }
    function zustand() {   /* Prüf-Markierungen der Auswahlfelder an die Karten */
      karten().forEach(function (k) {
        var c = feldVon(k).classList, st = c.contains('pf-ok') ? 'ok' : c.contains('pf-teil') ? 'teil' : c.contains('pf-falsch') ? 'falsch' : '';
        k.classList.remove('ok', 'teil', 'falsch'); if (st) k.classList.add(st);
        k.classList.toggle('offen', c.contains('pf-offen'));
        k.querySelector('.sort-marke').textContent = st ? PF_ZEICHEN[st] : '';
      });
    }
    function eintragen() {   /* Ereignisse wie bei einer Wahl von Hand */
      selbst = true;
      schreiben().forEach(function (s) { s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); });
      selbst = false; nummernZeigen();
    }
    function gleiten(tun) {   /* andere Karten rutschen sanft an ihren neuen Platz */
      var alt = karten(), vor = alt.map(function (k) { return k.getBoundingClientRect().top; });
      tun();
      alt.forEach(function (k, i) {
        if (k.classList.contains('zieht')) return;
        var d = vor[i] - k.getBoundingClientRect().top; if (!d) return;
        k.style.transition = 'none'; k.style.transform = 'translateY(' + d + 'px)';
        requestAnimationFrame(function () { k.style.transition = 'transform .15s ease'; k.style.transform = ''; });
      });
    }
    function schieben(k, um) {
      if (gesperrt()) return;
      var r = karten(), i = r.indexOf(k), j = i + um; if (j < 0 || j >= r.length) return;
      gleiten(function () { liste.insertBefore(k, um < 0 ? r[j] : r[j].nextSibling); });
      eintragen();
    }
    var anzahl = form === 'nummern' ? n : schritte.length;
    for (var i = 0; i < anzahl; i++) {
      var k = document.createElement('li'); k.className = 'sort-karte'; k.setAttribute('data-i', i);
      k.innerHTML = '<span class="sort-nr"></span><span class="sort-griff" aria-hidden="true" title="Ziehen zum Verschieben">⠿</span>';
      if (form === 'nummern') k.appendChild(sortZeilenText(eintr[i]));
      else { var tx = document.createElement('span'); tx.className = 'sort-text'; tx.textContent = sortWerte(eintr[0].s)[i].textContent; k.appendChild(tx); }
      k.insertAdjacentHTML('beforeend', '<span class="sort-marke"></span><span class="sort-loes"></span><span class="sort-pfeile">' +
        '<button type="button" class="sort-pfeil" aria-label="nach oben schieben" title="nach oben">▲</button>' +
        '<button type="button" class="sort-pfeil" aria-label="nach unten schieben" title="nach unten">▼</button></span>');
      liste.appendChild(k);
    }
    eintr.forEach(function (e) {
      new MutationObserver(zustand).observe(e.s, { attributes: true, attributeFilter: ['class'] });
      e.s.addEventListener('change', function () { if (!selbst) g.ordnen(); });   /* Zurücksetzen, Laden */
    });
    g.loesung = function () {
      var an = document.body.classList.contains('solOpen') || document.body.classList.contains('submitted');
      karten().forEach(function (k) { var r = an ? richtigVon(k) : ''; k.querySelector('.sort-loes').textContent = r ? '✓ ' + r : ''; });
      nummernZeigen();
    };
    liste.addEventListener('click', function (ev) {
      var b = ev.target.closest('.sort-pfeil'); if (!b) return;
      var k = b.closest('.sort-karte'), oben = b === k.querySelector('.sort-pfeil');
      schieben(k, oben ? -1 : 1);
      if (b.disabled) { var o = k.querySelector('.sort-pfeil:not(:disabled)'); if (o) o.focus(); } else b.focus();
    });
    var zug = null;
    liste.addEventListener('pointerdown', function (ev) {
      if (gesperrt() || ev.button > 0 || ev.target.closest('button, a, input, textarea, select')) return;
      if (ev.pointerType !== 'mouse' && !ev.target.closest('.sort-griff')) return;   /* am Handy nur am Griff, sonst scrollt die Seite nicht */
      var k = ev.target.closest('.sort-karte'); if (!k) return;
      ev.preventDefault();
      try { liste.setPointerCapture(ev.pointerId); } catch (e) { /* still */ }
      zug = { k: k, y0: ev.clientY, oben0: k.offsetTop, bewegt: false };
      k.classList.add('zieht');
    });
    liste.addEventListener('pointermove', function (ev) {
      if (!zug) return;
      var k = zug.k, r = karten(), i = r.indexOf(k), y = ev.clientY, davor = r[i - 1], danach = r[i + 1];
      if (davor && y < davor.getBoundingClientRect().top + davor.offsetHeight / 2) { gleiten(function () { liste.insertBefore(k, davor); }); zug.bewegt = true; nummernZeigen(); }
      else if (danach && y > danach.getBoundingClientRect().top + danach.offsetHeight / 2) { gleiten(function () { liste.insertBefore(k, danach.nextSibling); }); zug.bewegt = true; nummernZeigen(); }
      k.style.transform = 'translateY(' + (y - zug.y0 - (k.offsetTop - zug.oben0)) + 'px)';
    });
    function ende() {
      if (!zug) return;
      var k = zug.k, bewegt = zug.bewegt; zug = null;
      k.classList.remove('zieht'); k.style.transition = 'transform .15s ease'; k.style.transform = '';
      if (bewegt) eintragen();
    }
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (a) { liste.addEventListener(a, ende); });
    document.addEventListener('click', function (ev) {   /* Prüfen ohne Bewegung: Startreihenfolge gilt */
      var b = ev.target.closest && ev.target.closest('.btn-pruefen');
      if (b && t.contains(b) && !gesperrt() && eintr.every(function (e) { return e.s.value.trim() === ''; })) eintragen();
    }, true);
    g.ordnen = function () {   /* Karten nach den Auswahlfeldern (nach Laden, Zurücksetzen), sonst Startreihenfolge */
      var r = gelesen(), alle = karten().sort(function (a, b) { return nr(a) - nr(b); });
      (r || alle.map(nr)).forEach(function (i) { liste.appendChild(alle[i]); });
      zustand(); nummernZeigen();
    };
    g.ordnen(); g.loesung();
    return g;
  }
  tasks.forEach(sortErkennen);
  if (sortGruppen.length) {
    document.addEventListener('kern-wiederhergestellt', function () { sortGruppen.forEach(function (g) { g.ordnen(); }); });
    new MutationObserver(function () { sortGruppen.forEach(function (g) { g.loesung(); }); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }

