  /* ---------- Einstiegs-Check (data-rolle="einstiegs-check"): zählt selbst, empfiehlt einen Lernpfad, 0 Punkte ---------- */
  /* Prüft alle Felder mit Lösung (Auswahl, Text, Zahl, Kreuze und Freitexte mit data-keys). Ab data-profi-ab Prozent richtig
     (Standard 75) empfiehlt er den Profi-Pfad, sonst den Einsteiger-Pfad. Er empfiehlt nur, die Lernenden wählen selbst. */
  function einstiegsEinheiten(t) { return einheiten(t, 'pruefen'); }   /* wie der Prüfen-Knopf, mit Freitexten */
  tasks.forEach(function (t) {
    if (!istEinstiegsCheck(t)) return;
    var ein = einstiegsEinheiten(t); if (!ein.length) return;
    var ab = parseFloat(String(t.getAttribute('data-profi-ab') || '').replace(',', '.'));
    if (!(ab > 0 && ab <= 100)) ab = 75;
    var box = t.querySelector(':scope > .pruef'), vorEl = t.querySelector(':scope > .lk-meta') || t.querySelector(':scope > details.sol');
    if (!box) {
      box = document.createElement('div'); box.className = 'pruef screen-only no-pdf';
      if (vorEl && vorEl.parentNode === t) t.insertBefore(box, vorEl); else t.appendChild(box);
    }
    var b = document.createElement('button'); b.type = 'button'; b.className = 'btn-pruefen btn-einstieg';
    b.innerHTML = '<span class="ico" aria-hidden="true">&#10003;</span>Auswerten';
    var aus = box.querySelector('.pruef-aus');
    if (!aus) { aus = document.createElement('span'); aus.className = 'pruef-aus'; aus.setAttribute('aria-live', 'polite'); box.appendChild(aus); }
    box.insertBefore(b, box.firstChild);
    b.addEventListener('click', function () {
      $$('.pf-offen', t).forEach(function (x) { x.classList.remove('pf-offen'); });
      var offen = ein.filter(function (u) { return u.offen(); });
      if (offen.length) {
        offen.forEach(function (u) { u.felder.forEach(function (f) { if (f) f.classList.add('pf-offen'); }); });
        aus.textContent = 'Beantworte zuerst alle Fragen. Noch offen: ' + offen.length + '.';
        aus.className = 'pruef-aus hinweis';
        return;
      }
      var r = ein.filter(function (u) { return u.wert().w >= 1; }).length, profi = r * 100 / ein.length >= ab;
      aus.textContent = r + ' von ' + ein.length + ' richtig. Empfehlung: ' +
        (profi ? 'Profi-Pfad (Prüfungsniveau und Profiniveau).' : 'Einsteiger-Pfad (Einsteigerniveau und Prüfungsniveau).') +
        ' Dieser Check gibt keine Punkte.';
      aus.className = 'pruef-aus ' + (profi ? 'gut' : 'nochnicht');
    });
    t.addEventListener('input', function () { aus.textContent = ''; aus.className = 'pruef-aus'; });
    t.addEventListener('change', function () { aus.textContent = ''; aus.className = 'pruef-aus'; });
  });

