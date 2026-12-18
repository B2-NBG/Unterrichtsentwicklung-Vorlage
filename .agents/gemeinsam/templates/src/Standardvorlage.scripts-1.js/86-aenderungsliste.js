  /* ---------- Änderungsliste am Fuß der Seite (nur im Lehrkraft-Modus) ----------
     Aus dem Kommentar VERSIONEN (aenderungsliste() in 83-kopf.js): Version, Datum, Uhrzeit, Änderung und Commit, darüber ein
     Link zum Verlauf der Datei auf GitHub (öffnet sich nur mit Zugang zum Repository). Nicht im Druck, nicht im PDF. */
  (function aenderungenBauen() {
    var al = aenderungsliste(), mn = $('main');
    if (!al || !al.liste.length || !mn || $('#lkAenderungen')) return;
    var w = document.createElement('div');
    w.id = 'lkAenderungen'; w.className = 'wrap lk-aenderungen sol-only no-pdf';
    w.innerHTML = '<details open><summary>Änderungsliste (nur für Lehrkräfte)</summary>' +
      (al.verlauf ? '<p class="lk-verlauf"><a class="btn alt" href="' + esc(al.verlauf) + '" target="_blank" rel="noopener">Verlauf dieser Seite auf GitHub</a>' +
        '<small>öffnet sich nur mit Zugang zum Repository</small></p>' : '') +
      '<div class="lk-tabelle"><table><thead><tr><th>Version</th><th>Datum</th><th>Uhrzeit</th><th>Änderung</th><th>Commit</th></tr></thead><tbody>' +
      al.liste.map(function (e) {
        return '<tr><td>V' + esc(e.v) + '</td><td>' + esc(e.datum) + '</td><td>' + (e.zeit ? esc(e.zeit) : '–') + '</td><td>' + esc(e.text) +
          '</td><td><code>' + esc(e.commit) + '</code></td></tr>';
      }).join('') + '</tbody></table></div></details>';
    mn.insertAdjacentElement('afterend', w);
  })();

