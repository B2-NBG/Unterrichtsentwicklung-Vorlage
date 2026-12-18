  /* ---------- Zeichenfeld (Rechenblatt mit Stift): Datenfelder vor Bewertung und Speichern anlegen ---------- */
  /* Rechenaufgaben: Ergebnis per Tastatur in ein prüfbares Feld (data-ok), den Rechenweg mit Stift auf das Rechenblatt
     <textarea class="rechenweg" data-k="…" [data-karo="10"]> (unbewertet). Handskizzen: <textarea class="stiftfeld">.
     <meta name="zeichenfeld" content="rechenaufgaben|alle|aus">: Standard rechenaufgaben (nur diese beiden Klassen), alle
     (auch jede andere Schreibaufgabe, startet mit Tastatur), aus (nie ein Zeichenfeld). Jedes Feld bekommt hier, vor Bewertung,
     Zurücksetzen und Speichern, ein verstecktes Textfeld input.zf-data (Schlüssel <data-k>-z) für die Striche (Format Z4);
     vorhandene statische Felder werden genutzt. Die Module 57a bis 58e bauen daraus die Zeichenfelder (Objekt ZF). */
  var ZF = { modus: metaWert('zeichenfeld', 'rechenaufgaben'), felder: [], svg: null, flush: function () {}, a4: function () {} };
  function istZfDaten(f) { return !!(f && f.classList && f.classList.contains('zf-data')); }
  /* Rechenblatt oder Datenfeld: zählt nicht als "bearbeitet", wenn die Aufgabe eigene Eingabefelder hat (40-bewertung.js) */
  function istRechenblatt(f) {
    return istZfDaten(f) || (f.tagName === 'TEXTAREA' && f.classList.contains('rechenweg') && !f.hasAttribute('data-ok') && !f.hasAttribute('data-keys'));
  }
  (function () {
    if (ZF.modus === 'aus') return;
    var sel = 'main textarea.rechenweg, main textarea.stiftfeld' + (ZF.modus === 'alle' ? ', main .task textarea:not(.note-in)' : '');
    var tno = {}, n = 0, nr = {};
    tasks.forEach(function (t, i) { if (!t.id) tno[i] = 'a' + (++n); });
    $$(sel).forEach(function (ta) {
      if (ta.closest('details.sol, .sol-only, .sol-note, .feld-loes, .print-alt, .answers')) return;
      var k = ta.getAttribute('data-k'), inp = ta.nextElementSibling;
      if (!k) {   /* ohne eigenen Schlüssel: je Aufgabe zählen (eigenes Muster, kollidiert nie mit den Schlüsseln aus 95-speichern.js) */
        var t = ta.closest('.task'), tid = t ? (t.id || tno[tasks.indexOf(t)] || 'x') : 'x';
        nr[tid] = (nr[tid] || 0) + 1; k = tid + '-zf' + nr[tid];
      }
      if (!istZfDaten(inp)) inp = $('main input.zf-data[data-k="' + k + '-z"]');
      if (!inp) {
        inp = document.createElement('input');
        inp.type = 'text'; inp.className = 'zf-data screen-only no-pdf'; inp.setAttribute('data-k', k + '-z');
        inp.setAttribute('aria-hidden', 'true'); inp.tabIndex = -1; inp.autocomplete = 'off';
      }
      if (ta.nextElementSibling !== inp) ta.insertAdjacentElement('afterend', inp);
      ZF.felder.push({ ta: ta, inp: inp });
    });
  })();
  /* Maßhaltiges 5-mm-Karopapier als Inline-SVG (druckt ohne "Hintergrundgrafiken"): Leerdruck der Rechenblätter und
     Baustein <div class="karo" [data-karo="Kästchenreihen"] [data-zeilen="n" = 2n Reihen]> (Standard 10 Reihen = 5 cm).
     Rechenblatt (textarea.rechenweg) ohne data-karo: so hoch wie der Lösungsweg der Aufgabe (details.sol), je Zeile der
     Lösung (mindestens eine je Ergebnisfeld) 2 Reihen plus 4 für Gegeben/Gesucht, 6 bis 16 Reihen (3 bis 8 cm); ohne Lösung wie bisher. */
  var zfKaroNr = 0;
  function zfLoesZeilen(el) {
    var t = el.closest && el.closest('.task'), s = t && t.querySelector('details.sol');
    if (!s) return 0;
    var zeilen = $$('br, p, li, tr', s).filter(function (x) { return !x.closest('summary'); }).length;
    var felder = $$('input[data-ok]', t).filter(function (x) { return !x.closest('details.sol, .print-alt'); }).length;   /* je gesuchte Größe mindestens eine Zeile */
    return Math.max(1, zeilen, felder);
  }
  function zfKaroReihen(el) {
    var karo = +el.getAttribute('data-karo'), z = !karo && el.classList && el.classList.contains('rechenweg') ? zfLoesZeilen(el) : 0;
    if (z) return Math.max(6, Math.min(16, 2 * z + 4));
    return Math.max(2, Math.min(60, karo || 2 * (+el.getAttribute('data-zeilen') || 0) || 10));
  }
  function zfKaroSvg(reihen) {
    var id = 'zf-karo-' + (++zfKaroNr), k = 18.8976;   /* 5 mm in CSS-Pixeln (1 px = 1/96 Zoll) */
    return '<svg class="zf-karo"width="100%" height="' + (reihen * 5) + 'mm" aria-hidden="true" ' +
      'style="display:block;width:100%;max-width:100%;box-sizing:border-box"><defs><pattern id="' + id + '" width="' + k + '" height="' + k +
      '" patternUnits="userSpaceOnUse"><path d="M' + k + ' 0H0V' + k + '" fill="none" stroke="#8a94a6" stroke-width="0.83"/></pattern></defs>' +
      '<rect width="100%" height="100%" fill="url(#' + id + ')"/><rect x="0.5" y="0.5" width="99.8%" height="99.6%" fill="none" stroke="#64748b" stroke-width="1"/></svg>';
  }
  $$('main div.karo').forEach(function (d) { if (!d.querySelector('svg')) d.innerHTML = zfKaroSvg(zfKaroReihen(d)); });
  /* A4-Druckvorschau (a4Kopie, nach dem Entfernen der ids): Karopapier mit eigenen ids neu, Zeichenfelder als Vektorgrafik */
  function zfA4(c) {
    if (!c.querySelectorAll) return;
    $$('div.karo', c).forEach(function (d) { d.innerHTML = zfKaroSvg(zfKaroReihen(d)); });
    ZF.a4(c);
  }
