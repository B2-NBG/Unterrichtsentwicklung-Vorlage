  /* ---------- Name, Niveaus, Wertungsart, Lernpfade und Punkte ---------- */
  function levelOf(t) {
    var nv = (t.getAttribute('data-niveau') || '').trim().toLowerCase();
    if (nv === 'einsteiger' || nv === 'foundation') return 'foundation';
    if (nv === 'profi' || nv === 'challenge') return 'challenge';
    if (nv === 'pruefung' || nv === 'core') return 'core';
    var l = t.closest('.level');
    return l && l.classList.contains('foundation') ? 'foundation' : (l && l.classList.contains('challenge') ? 'challenge' : 'core');
  }
  function weightOf(t) { var v = parseFloat(String(t.getAttribute('data-gewicht') || '').replace(',', '.')); return v > 0 ? v : 1; }
  function istEinstiegsCheck(t) { return (t.getAttribute('data-rolle') || '').trim().toLowerCase() === 'einstiegs-check'; }
  function wertungOf(t) {
    if (istEinstiegsCheck(t)) return 'uebung';   /* Einstiegs-Check: zählt selbst und empfiehlt einen Lernpfad, 0 Punkte */
    var w = (t.getAttribute('data-wertung') || '').trim().toLowerCase();
    return (w === 'uebung' || w === 'meinung' || w === 'bearbeitet' || w === 'wissen') ? w : 'wissen';
  }
  function pfadOf(el) {
    var node = el.hasAttribute && el.hasAttribute('data-pfad') ? el : (el.closest ? el.closest('[data-pfad]') : null);
    if (!node) return null;
    var raw = (node.getAttribute('data-pfad') || '').trim(), idx = raw.indexOf(':');
    if (idx < 1 || idx >= raw.length - 1) return null;
    var g = raw.slice(0, idx).trim(), z = raw.slice(idx + 1).trim();
    return { g: g, z: z, node: node, titel: node.getAttribute('data-pfad-titel') || ('Pfad ' + z.toUpperCase()) };
  }
  function taskLabel(t, i) {
    var tt = t.querySelector('.tt'), raw = '';
    if (tt) {
      var cl = tt.cloneNode(true);
      $$('.sf-mini', cl).forEach(function (n) { n.remove(); });
      raw = cl.textContent || '';
    }
    var s = raw.replace(/\s+/g, ' ').trim().split(/ [-–—] |: /)[0];
    s = s.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss')
         .replace(/[^A-Za-z0-9.,_-]+/g, '-').replace(/-{2,}/g, '-').replace(/^[-.,]+|[-.,]+$/g, '').slice(0, 40);
    return s || 'Aufgabe-' + (i + 1);
  }
  function pText(x) { return String(Math.round(x * 10) / 10).replace('.', ','); }
  /* Bewertung: Anteile der Niveaus in Prozent aus dem Schulprofil (schule.txt), sync-vorlage.py --vorlagen setzt sie ein */
  var LW_PROFIL = { foundation: 25, core: 50, challenge: 25 };
  /* /Bewertung */
  /* Abgegebene Versuche bleiben eingefroren: Sie rechnen mit der Gewichtung, die beim Abgeben galt (w in suspend_data).
     Abgaben vor der Hauptversion 25/50/25 haben kein w und rechnen weiter mit 40/40/20 (Kompatibilitätsmodus). */
  var LW_ALT = { foundation: 40, core: 40, challenge: 20 };
  var LW = LW_PROFIL, lvCount = { foundation: 0, core: 0, challenge: 0 }, lvWeight = { foundation: 0, core: 0, challenge: 0 };
  var taskInfo = {}, labels = {}, scored = 0, sent = {};
  var submitted = false, subDate = '', frozen = false;
  var pfadGroups = {}, pfadState = {}, pfadShowAll = {}, slotOfTask = {}, slots = {};   /* Lernpfade (data-pfad="gruppe:zweig") */

  /* Alle Elemente mit data-pfad erfassen (für Auswahlleiste und Einklappen) */
  $$('main [data-pfad]').forEach(function (el) {
    var p = pfadOf(el); if (!p) return;
    var grp = pfadGroups[p.g] || (pfadGroups[p.g] = { order: [], titles: {}, firstEl: el, nodes: [] });
    if (grp.order.indexOf(p.z) < 0) grp.order.push(p.z);
    if (!grp.titles[p.z] || el.hasAttribute('data-pfad-titel')) grp.titles[p.z] = p.titel;
    grp.nodes.push({ el: el, z: p.z });
  });

  /* Aufgaben registrieren: normale Aufgaben -> a<Nr>, Übungen (data-wertung="uebung") -> 0 Punkte, Lernpfade -> gemeinsamer Pfad-Slot */
  var pfadBranchCounter = {}, pfadSlotMap = {}, pfadSlotSeq = 0;
  tasks.forEach(function (t, i) {
    var l = levelOf(t);
    t.setAttribute('data-lv', l);
    if (isDone(t) === null) return;
    if (wertungOf(t) === 'uebung') return;   /* reine Übung: 0 Punkte, nicht in SCORM-Zielen */
    var pf = pfadOf(t);
    if (!pf) {
      var lb = taskLabel(t, i), n = 1, id = 'a' + (i + 1);
      while (labels[lb + (n > 1 ? '-' + n : '')]) n++;
      lb += n > 1 ? '-' + n : ''; labels[lb] = 1;
      lvCount[l]++; lvWeight[l] += weightOf(t); scored++;
      taskInfo[id] = { level: l, weight: weightOf(t), label: lb };
      slotOfTask[i] = id;
      slots[id] = { id: id, pfad: null, level: l, weight: weightOf(t), taskIdx: i };
      return;
    }
    var bKey = pf.g + '|' + l + '|' + pf.z;
    var pos = (pfadBranchCounter[bKey] || 0) + 1;
    pfadBranchCounter[bKey] = pos;
    var sKey = pf.g + '|' + l + '|' + pos;
    var sid = pfadSlotMap[sKey];
    if (!sid) {
      sid = 'pfad_' + pf.g.replace(/[^A-Za-z0-9_-]/g, '') + '_' + (++pfadSlotSeq);
      pfadSlotMap[sKey] = sid;
      var slb = 'Pfad-' + pf.g.replace(/[^A-Za-z0-9_-]/g, '-') + '-' + pos, sn = 1;
      while (labels[slb + (sn > 1 ? '-' + sn : '')]) sn++;
      slb += sn > 1 ? '-' + sn : ''; labels[slb] = 1;
      lvCount[l]++; lvWeight[l] += weightOf(t); scored++;
      taskInfo[sid] = { level: l, weight: weightOf(t), label: slb };
      slots[sid] = { id: sid, pfad: pf.g, level: l, weight: weightOf(t), byBranch: {}, order: [] };
    }
    slotOfTask[i] = sid;
    if (slots[sid].byBranch[pf.z] === undefined) { slots[sid].byBranch[pf.z] = i; slots[sid].order.push(pf.z); }
  });

  function activeBranch(g) {
    var grp = pfadGroups[g]; if (!grp || !grp.order.length) return '';
    if (pfadState[g] && grp.order.indexOf(pfadState[g]) >= 0) return pfadState[g];
    for (var k = 0; k < grp.order.length; k++) {
      var z = grp.order[k], hit = tasks.some(function (t) { var p = pfadOf(t); return p && p.g === g && p.z === z && isDone(t) === true; });
      if (hit) return z;
    }
    return grp.order[0];
  }
  function activeTaskIdx(sid) {
    var sl = slots[sid]; if (!sl) return -1;
    if (!sl.pfad) return sl.taskIdx;
    var z = activeBranch(sl.pfad);
    return sl.byBranch[z] !== undefined ? sl.byBranch[z] : sl.byBranch[sl.order[0]];
  }
  function isTaskActiveInPfad(t, i) {
    var sid = slotOfTask[i];
    if (!sid) { var pf = pfadOf(t); return !pf || activeBranch(pf.g) === pf.z; }
    return activeTaskIdx(sid) === i;
  }

  function share(sum, w) {
    var W = 0, p = [], r = [], idx = [], rest = sum, i, q, f;
    for (i = 0; i < w.length; i++) W += w[i];
    for (i = 0; i < w.length; i++) { q = W > 0 ? sum * w[i] / W : 0; f = Math.floor(q + 1e-9); p[i] = f; r[i] = Math.round((q - f) * 1e6); rest -= f; idx[i] = i; }
    idx.sort(function (a, b) { return r[b] - r[a] || b - a; });
    for (i = 0; i < rest && i < idx.length; i++) p[idx[i]]++;
    return p;
  }
  var maxPSlot = {};
  function verteilen(lw) {   /* ganze Höchstpunkte je Aufgabe (Summe 100), gleich wie scorm-api.js */
    var ls = [], lk, lp, sids = Object.keys(taskInfo);
    LW = lw; maxPSlot = {};
    for (lk in LW) { if (lvCount[lk]) ls.push(lk); }
    lp = share(100, ls.map(function (l) { return LW[l]; }));
    ls.forEach(function (l, j) {
      var idx = sids.filter(function (id) { return taskInfo[id].level === l; }), p;
      p = share(lp[j], idx.map(function (id) { return taskInfo[id].weight; }));
      idx.forEach(function (id, n) { maxPSlot[id] = p[n]; });
    });
  }
  function gewichtungAus(w) {   /* w = [Einsteiger, Prüfung, Profi] aus dem gespeicherten Stand; fehlt es: Abgabe vor 25/50/25 */
    var ok = Array.isArray(w) && w.length === 3 && w.every(function (x) { return typeof x === 'number' && x >= 0; });
    return ok ? { foundation: w[0], core: w[1], challenge: w[2] } : LW_ALT;
  }
  function gewichtungListe() { return [LW.foundation, LW.core, LW.challenge]; }
  verteilen(LW_PROFIL);
  if (lms) { try { lms.init(scored ? { levels: lvCount, tasks: taskInfo, quality: true, submit: true, weights: LW_PROFIL } : { scoring: false }); } catch (e) { /* ohne Lernplattform weiter */ } }

