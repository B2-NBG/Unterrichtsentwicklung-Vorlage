  /* ---------- Rechtschreibung nach der Abgabe (Unterrichtsprinzip Deutsch) ----------
     Nach der Abgabe (und im Lehrkraft-Modus) steht unter jedem Freitext (textarea) die Liste der Wörter, die falsch
     geschrieben sind, mit der richtigen Schreibweise daneben. Die Eingabe selbst bleibt unverändert. Geprüft wird ohne Netz
     und ohne vollständiges Wörterbuch nur gegen den Wortschatz der Seite (Texte, Aufgaben, Lösungsvorschläge, beim Laden
     gesammelt) und eine kleine Liste häufiger Fehler (RS_HAEUFIG):
       - Tippfehler ab 6 Buchstaben: ein Wort der Seite mit gleichem Anfangsbuchstaben liegt eindeutig am nächsten
         (Abstand nach Levenshtein 1, ab 10 Buchstaben 2); andere Formen desselben Stamms (Endungen RS_ENDUNG, z. B.
         Werkstoffe zu Werkstoffs, Stähle zu Stahl) und Zusammensetzungen aus zwei Wörtern der Seite gelten nicht als Fehler,
       - ae, oe, ue statt ä, ö, ü, wenn die Seite das Wort mit Umlaut schreibt,
       - kleingeschriebene Nomen ab 6 Buchstaben: Die Seite schreibt das Wort (oder seinen Stamm) nur groß, auch mitten
         im Satz; Wörter auf -en, -ern, -eln nur mit sicherer Nomen-Endung (-ungen, -heiten …), sonst wären es Verben.
     Keine Grammatik, keine Wörter, die die Seite nicht kennt. Kein Einfluss auf die Punkte. Nur auf deutschen Seiten
     (lang="de"), aus mit <meta name="rechtschreibung" content="aus">. */
  var RS_AN = metaWert('rechtschreibung', 'an') !== 'aus' && /^(de|)$/i.test((document.documentElement.lang || '').slice(0, 2));
  var RS_BU = 'A-Za-zÄÖÜäöüß', RS_MIN = 6;
  var RS_ENDUNG = ['e', 'n', 's', 'en', 'er', 'es', 'em', 'ern', 'ens', 'st', 't', 'te', 'ten', 'ter', 'tes', 'et', 'est', 'nen'];
  var RS_HAEUFIG = {
    vieleicht: 'vielleicht', vileicht: 'vielleicht', warscheinlich: 'wahrscheinlich', nähmlich: 'nämlich', ziehmlich: 'ziemlich',
    eigendlich: 'eigentlich', entgültig: 'endgültig', agressiv: 'aggressiv', standart: 'Standard', maschiene: 'Maschine',
    maschienen: 'Maschinen', reperatur: 'Reparatur', reperieren: 'reparieren', rythmus: 'Rhythmus', rhytmus: 'Rhythmus',
    packet: 'Paket', addresse: 'Adresse', interresant: 'interessant', wiederstand: 'Widerstand', wiederspruch: 'Widerspruch',
    wiedersprechen: 'widersprechen', ergebniss: 'Ergebnis', kenntniss: 'Kenntnis', verhältniss: 'Verhältnis',
    vorraussetzung: 'Voraussetzung', vorraus: 'voraus', seperat: 'separat', paralell: 'parallel', parralel: 'parallel',
    temparatur: 'Temperatur', symetrisch: 'symmetrisch', symetrie: 'Symmetrie', tolleranz: 'Toleranz', akkustik: 'Akustik',
    ingeneur: 'Ingenieur', lizens: 'Lizenz', tip: 'Tipp', garnicht: 'gar nicht', zuende: 'zu Ende', zumindestens: 'zumindest'
  };
  var rsWort = {}, rsUmlaut = {}, rsLang = [], rsStamm = {};   /* klein -> { form, nomen, klein }; ohne Umlaut -> Wort; Wörter ab RS_MIN; Stämme */
  var RS_NOMEN_END = ['e', 'n', 's', 'en', 'es', 'er', 'ern', 'ens', 'nen'];   /* Endungen von Nomen (nicht -t, -et, -st: Verben) */
  function rsStaemme(k, ends) { var st = [k]; (ends || RS_ENDUNG).forEach(function (en) { if (k.length - en.length >= 4 && k.slice(-en.length) === en) st.push(k.slice(0, -en.length)); }); return st; }
  function rsOhneUmlaut(k) { return k.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue'); }
  (function rsSammeln() {   /* beim Laden: noch keine Eingaben im Text der Seite */
    if (!RS_AN) return;
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: function (n) {
      var p = n.parentNode; return p && p.closest && !p.closest('script, style, textarea, .pf-mark, .feld-loes, .rs-hinweis') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    } }), n;
    while ((n = w.nextNode())) {
      var t = n.nodeValue, re = new RegExp('[' + RS_BU + ']+', 'g'), m, erst = true;
      while ((m = re.exec(t))) {
        var wort = m[0], k = wort.toLowerCase(), anfang = erst || /[.!?:"„“(•–]\s*$/.test(t.slice(Math.max(0, m.index - 3), m.index));
        erst = false;
        if (wort.length < 2) continue;
        var e = rsWort[k] || (rsWort[k] = { form: wort, nomen: false, klein: false });
        if (wort[0] !== wort[0].toUpperCase()) { e.klein = true; e.form = wort; }
        else if (!anfang && wort !== wort.toUpperCase()) { e.nomen = true; if (!e.klein) e.form = wort; }
      }
    }
    Object.keys(rsWort).forEach(function (k) {
      if (/[äöü]/.test(k)) rsUmlaut[rsOhneUmlaut(k)] = k;
      if (k.length >= RS_MIN) rsLang.push(k);
      rsStaemme(k).forEach(function (st) { if (!rsStamm[st] || rsWort[k].nomen) rsStamm[st] = k; });
    });
  })();
  function rsGross(w, k, e) {   /* klein geschriebenes Nomen: nur sichere Fälle (ab 6 Buchstaben, kein möglicher Infinitiv wie schweißen) */
    return e.nomen && !e.klein && k.length >= 6 && w[0] !== w[0].toUpperCase() &&
      (!/(en|ern|eln)$/.test(k) || /(ungen|heiten|keiten|schaften|ionen|nissen)$/.test(k)) ? w[0].toUpperCase() + w.slice(1) : null;
  }
  function rsForm(k) { var e = rsWort[k]; return e.nomen && !e.klein ? k[0].toUpperCase() + k.slice(1) : e.klein ? k : e.form; }
  function rsGebeugt(k) {   /* Wort der Seite mit demselben Stamm (Werkstoffe, Werkstoffs; auch Mehrzahl mit Umlaut), sonst true für eine
                               Zusammensetzung aus zwei Wörtern der Seite, sonst null */
    var st = rsStaemme(k), i, x;
    for (i = 0; i < st.length; i++) { x = rsStamm[st[i]] || rsStamm[st[i].replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u')]; if (x) return x; }
    for (var j = 4; j <= k.length - 4; j++) { if (rsWort[k.slice(0, j)] && rsWort[k.slice(j)]) return true; }
    return null;
  }
  function rsVorschlag(w, k) {
    if (RS_HAEUFIG.hasOwnProperty(k)) return RS_HAEUFIG[k];
    var e = rsWort[k];
    if (e) return rsGross(w, k, e);
    if (rsUmlaut[k]) return rsForm(rsUmlaut[k]);
    var g = rsGebeugt(k);
    if (g) {   /* groß nur, wenn beide Formen über Nomen-Endungen zusammenhängen (kohlenstoffgehalte, nicht schadet zu Schaden) */
      var gs = rsStaemme(g, RS_NOMEN_END);
      return g !== true && rsStaemme(k, RS_NOMEN_END).some(function (x) { return gs.indexOf(x) > -1; }) ? rsGross(w, k, rsWort[g]) : null;
    }
    if (k.length < RS_MIN) return null;
    var grenze = k.length >= 10 ? 2 : 1, best = null, bestD = grenze + 1, doppelt = false;
    rsLang.forEach(function (p) {
      if (p[0] !== k[0] || Math.abs(p.length - k.length) > grenze) return;
      var d = lev(k, p);
      if (d < bestD) { best = p; bestD = d; doppelt = false; } else if (d === bestD && d <= grenze) doppelt = true;
    });
    return best && !doppelt ? rsForm(best) : null;
  }
  function rsFehler(text) {   /* [[geschrieben, richtig], …] in der Reihenfolge der Eingabe, jedes Wort einmal */
    var aus = [], gesehen = {}, re = new RegExp('[' + RS_BU + ']+', 'g'), m;
    while ((m = re.exec(text))) {
      var w = m[0], k = w.toLowerCase(), r;
      if (gesehen[w] || w.length < 3 || w === w.toUpperCase()) continue;   /* Abkürzungen wie CNC bleiben */
      gesehen[w] = 1;
      if (/[0-9]/.test(text.charAt(m.index - 1) + text.charAt(m.index + w.length))) continue;   /* Teil einer Bezeichnung wie S235JR */
      if ((r = rsVorschlag(w, k)) && r !== w) aus.push([w, r]);
    }
    return aus;
  }
  function rsZeigen(an) {
    $$('.rs-hinweis').forEach(function (e) { e.remove(); });
    if (!RS_AN || !an) return;
    $$('main textarea:not(.note-in)').forEach(function (f) {
      if (f.closest('details.sol, .sol-only, .sol-note, .print-alt, .answers') || !f.value.trim()) return;
      var liste = rsFehler(f.value); if (!liste.length) return;
      var box = document.createElement('div'); box.className = 'feld-loes block rs-hinweis';
      box.innerHTML = '<b>Rechtschreibung:</b> Diese Wörter hast du falsch geschrieben. So schreibt man sie richtig:<ul>' +
        liste.map(function (x) { return '<li><s>' + esc(x[0]) + '</s> → <b>' + esc(x[1]) + '</b></li>'; }).join('') + '</ul>';
      var ziel = f.nextElementSibling && f.nextElementSibling.classList.contains('pf-mark') ? f.nextElementSibling : f;
      ziel.insertAdjacentElement('afterend', box);
    });
  }

