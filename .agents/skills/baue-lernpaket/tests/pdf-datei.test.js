/*
  pdf-datei.test.js - prueft die PDF-Datei der Abgabe (Module 85a-85c von Standardvorlage.html) mit scorm-api.js.
  Aufruf im Projektordner:
    node .agents/skills/baue-lernpaket/tests/pdf-datei.test.js
  Ablauf wie zeichenfeld.test.js: lokaler Webserver + Chrome/Edge ohne Fenster, Huelle (iframe) mit Fake-API_1484_11, darin die
  Testfassung der Vorlage. Der Download wird abgefangen (URL.createObjectURL), Node entpackt die Datenstroeme (zlib) und sucht
  die Texte. Anderer Browser: Umgebungsvariable CHROME=<Pfad zur exe>. Rueckgabe: Exit-Code 0 = alles bestanden.
*/
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os'), cp = require('child_process'), zlib = require('zlib');

const repo = path.resolve(__dirname, '..', '..', '..', '..');
const read = p => fs.readFileSync(path.join(repo, p), 'utf8');
const PAGE = '.agents/gemeinsam/templates/Standardvorlage.html', API = '.agents/skills/baue-lernpaket/templates/scorm-api.js';
const INHALT = `
<section class="level foundation"><h2>Einsteigerniveau</h2>
  <div class="card ic ic-info"><span class="tag"><i class="ic-ico" aria-hidden="true"></i>Wortliste</span>
    <ul><li>Passfeder: Bauteil</li><li>Welle: Achse</li></ul>
    <ol class="order"><li>Erst messen</li><li>Dann sägen</li></ol>
  </div>
  <div class="task" id="a1"><span class="tt">Aufgabe 1 - Begriff</span><p>Bauteil: <input type="text" data-ok="Passfeder" data-k="f1"></p>
    <p>Wahl: <select data-ok="b" data-k="s1"><option value="">-</option><option value="a">Antwort A</option><option value="b">Antwort B</option></select></p>
    <details class="sol"><summary>Lösung</summary><p>Passfeder und Antwort B</p></details></div>
</section>
<section class="level core"><h2>Prüfungsniveau</h2>
  <div class="task" id="a2" data-wertung="bearbeitet"><span class="tt">Aufgabe 2 - Erklären</span>
    <p><label><input type="checkbox" data-k="c1"> Richtig</label> <label><input type="radio" name="r1" data-k="r1a"> Ja</label></p>
    <textarea data-k="t2" rows="3"></textarea>
    <svg viewBox="0 0 40 20" width="80" height="40"><rect x="2" y="2" width="36" height="16" fill="#2a9d8f"/></svg>
    <details class="sol"><summary>Lösung</summary><p>Die Welle dreht sich.</p></details></div>
</section>`;
function page(main) {
  const h = read(PAGE).replace(/<main class="wrap">[\s\S]*?<\/main>/, '<main class="wrap">' + main + '\n</main>');
  return h.replace('</head>', '<script src="scorm-api.js"></script>\n</head>');   /* wie build-scorm.py */
}
const files = {
  '/harness.html': '<!doctype html><meta charset="utf-8"><title>PDF</title><iframe id="A" style="width:1000px;height:900px"></iframe>' +
    '<script>(' + harnessMain.toString() + ')();</script>',
  '/huelle.html': '<!doctype html><meta charset="utf-8"><script>window.API_1484_11 = parent.makeApi();</script>' +
    '<iframe id="seite" style="width:980px;height:880px"></iframe>' +
    '<script>document.getElementById("seite").src = decodeURIComponent(location.search.slice(1));</script>',
  '/p/scorm-api.js': read(API),
  '/p/seite.html': page(INHALT)
};
const pdfs = [];

/* ---------- läuft im Browser ---------- */
function harnessMain() {
  window.makeApi = function () {
    const z = { 'cmi.learner_name': 'Test, Person', 'cmi.learner_id': '4711', 'cmi.objectives.0.id': 'PRIMARYOBJ' };
    const count = what => { let n = 0; const rx = new RegExp('^cmi\\.' + what + '\\.(\\d+)\\.id$'); for (const k in z) { const m = rx.exec(k); if (m) n = Math.max(n, +m[1] + 1); } return n; };
    return { Initialize: () => 'true', Terminate: () => 'true', Commit: () => 'true',
      GetValue: k => k === 'cmi.interactions._count' ? String(count('interactions')) : k === 'cmi.objectives._count' ? String(count('objectives')) : (k in z ? z[k] : ''),
      SetValue: (k, v) => { z[k] = String(v); return 'true'; }, GetLastError: () => '0', GetErrorString: () => '', GetDiagnostic: () => '' };
  };
  const results = [], sleep = ms => new Promise(r => setTimeout(r, ms));
  const fr = document.getElementById('A');
  const w = () => fr.contentDocument.getElementById('seite').contentWindow, d = () => w().document, $ = s => d().querySelector(s);
  const open = url => new Promise(r => { fr.onload = () => setTimeout(r, 400); fr.src = '/huelle.html?' + encodeURIComponent(url + '?t=' + Math.random()); });
  const fire = f => { f.dispatchEvent(new (w().Event)('input', { bubbles: true })); f.dispatchEvent(new (w().Event)('change', { bubbles: true })); };
  /* Download abfangen: Datei an den Server, Name aus dem Dialog */
  let gefangen = [];
  const fangen = () => { gefangen = []; w().URL.createObjectURL = b => { gefangen.push(b); return 'javascript:void 0'; };   /* kein echter Download, die Seite bleibt stehen */ };
  const warte = async (fn, ms) => { for (let t = 0; t < ms; t += 100) { if (fn()) return true; await sleep(100); } return false; };
  const senden = async (b, name) => { await w().fetch('/pdf?name=' + encodeURIComponent(name), { method: 'POST', body: b }); };
  async function test(name, fn) {
    const t = { name, checks: [] }; results.push(t); fetch('/log', { method: 'POST', body: name });
    const check = (ok, msg, extra) => t.checks.push({ ok: !!ok, msg, extra: ok ? undefined : extra });
    try { Object.keys(localStorage).forEach(k => localStorage.removeItem(k)); await fn(check); } catch (e) { check(false, 'Ausnahme: ' + e.message, e.stack); }
  }

  (async function () {
    await test('1. Druckvorschau: Knopf "PDF-Datei speichern" vor der Abgabe (Meine Bearbeitung)', async check => {
      await open('/p/seite.html'); fangen();
      const f = $('[data-k="f1"]'); f.value = 'Passfeder'; fire(f);
      $('#pdfBtn').click(); await sleep(400);
      const b = $('#a4vPdfBtn'); check(b, 'Knopf in der Druckvorschau');
      b.click();
      check(await warte(() => gefangen.length, 8000), 'Datei heruntergeladen');
      const txt = ($('#pdfTxt') || {}).textContent || '';
      check(/_Bearbeitung_\d{4}-\d\d-\d\d\.pdf/.test(txt), 'Name mit "Bearbeitung" und Datum', txt);
      check(gefangen[0] && gefangen[0].type === 'application/pdf', 'Typ application/pdf');
      if (gefangen[0]) await senden(gefangen[0], 'vorschau');
      await sleep(300);
      check(!d().querySelector('.pdf-pseudo, .pdf-ohne-vor, .pdf-ohne-nach'), 'Hilfselemente der Erfassung danach weg (Vorschau neu gebaut)');
      check(!$('#page-error') || $('#page-error').style.display !== 'block', 'kein roter Fehlerkasten');
    });

    await test('2. Abgabe: PDF-Datei mit Antworten und Lösungsvorschlag kommt von selbst', async check => {
      await open('/p/seite.html'); fangen();
      const set = (k, v) => { const f = $('[data-k="' + k + '"]'); if (f.type === 'checkbox' || f.type === 'radio') f.checked = true; else f.value = v; fire(f); };
      set('f1', 'Passfeder'); set('s1', 'b'); set('c1'); set('r1a'); set('t2', 'Die Welle überträgt das Drehmoment – Ø 12 mm, Δl = 0,5 mm 😀');
      $('#subBtn').click(); await sleep(300); $('#subOk').click();
      check(await warte(() => gefangen.length, 10000), 'Datei nach "Endgültig abgeben" heruntergeladen');
      const txt = ($('#pdfTxt') || {}).textContent || '';
      check(/_Abgabe_\d{4}-\d\d-\d\d\.pdf/.test(txt), 'Name mit "Abgabe" und Datum', txt);
      check($('#pdfModal') && $('#pdfModal').open, 'Dialog mit Hinweis zum Ablegen');
      check(!$('#a4Preview.open'), 'Druckvorschau wieder zu');
      check($('#subPdf'), 'Knopf "Abgabe als PDF speichern" im Hinweis');
      if (gefangen[0]) await senden(gefangen[0], 'abgabe');
      $('#pdfZu').click(); gefangen = [];
      $('#subPdf').click();
      check(await warte(() => gefangen.length, 10000), 'Knopf im Hinweis erzeugt die Datei noch einmal');
      check(!$('#page-error') || $('#page-error').style.display !== 'block', 'kein roter Fehlerkasten');
    });

    await fetch('/result', { method: 'POST', body: JSON.stringify(results) });
  })();
}

/* ---------- Node: PDF lesen ---------- */
function pdfText(buf) {   /* alle Datenströme entpacken (Flate) und mit dem Rest als Latin-1 zusammenhängen */
  const s = buf.toString('latin1'), out = [s];
  const rx = /<<([^]*?)>>\s*stream\r?\n/g; let m;
  while ((m = rx.exec(s))) {
    const len = +(/\/Length (\d+)/.exec(m[1]) || [])[1], start = m.index + m[0].length, data = buf.subarray(start, start + len);
    if (/FlateDecode/.test(m[1]) && !/\/Subtype \/Image/.test(m[1])) { try { out.push(zlib.inflateSync(data).toString('latin1')); } catch (e) { out.push('ENTPACKFEHLER'); } }
  }
  return out.join('\n');
}
function pdfPruefen(name, buf) {
  const checks = [], c = (ok, msg, extra) => checks.push({ ok: !!ok, msg, extra: ok ? undefined : extra }), t = pdfText(buf), s = buf.toString('latin1');
  c(s.startsWith('%PDF-1.4') && /%%EOF\s*$/.test(s), 'Kopf %PDF-1.4 und Ende %%EOF');
  const xref = +(/startxref\s+(\d+)/.exec(s) || [])[1];
  c(s.slice(xref, xref + 4) === 'xref', 'startxref zeigt auf die Tabelle', xref);
  const off = /xref\s+0 (\d+)\s+([\s\S]*?)trailer/.exec(s), zeilen = off ? off[2].trim().split(/\n/).slice(1) : [];
  c(zeilen.length && zeilen.every((z, i) => s.slice(+z.slice(0, 10), +z.slice(0, 10) + 12).startsWith((i + 1) + ' 0 obj')), 'alle Einträge der xref-Tabelle stimmen');
  c(!/ENTPACKFEHLER/.test(t), 'alle Datenströme lassen sich entpacken');
  c(/\/Type \/Page /.test(s) && /\/MediaBox \[0 0 595\.28 841\.89\]/.test(s), 'Seiten in A4');
  c(/\(Person Test\)|\(Person\)[^]*?\(Test\)|\(Test,\)/.test(t), 'Name aus der Lernplattform', '');
  c(/\(Passfeder\)/.test(t), 'eingetragene Antwort (Textfeld)');
  if (name === 'abgabe') {
    c(/\(Antwort\)[^]*?\(B\)/.test(t), 'gewählte Antwort (Auswahl)');
    c(/\(L\\366sungsvorschlag\)|\(L\\366sung\)/.test(t), 'Lösungsvorschlag (ö als WinAnsi)');
    c(/\(Drehmoment\)/.test(t) && /\(\\330\)/.test(t), 'Freitext mit Ø');
    c(/\/Subtype \/Image/.test(s), 'Bilder (SVG, Zeichen ohne WinAnsi)');
  }
  return { name: 'PDF-Datei ' + name + ' (' + buf.length + ' Bytes)', checks };
}

/* ---------- Node: Server, Browser, Ausgabe (wie zeichenfeld.test.js) ---------- */
function findBrowser() {
  const c = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
  return c.find(p => p && fs.existsSync(p));
}
const browser = findBrowser();
if (!browser) { console.error('Kein Chrome/Edge gefunden. CHROME=<Pfad> setzen.'); process.exit(2); }
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'pdf-datei-'));
let proc = null;
const timer = setTimeout(() => finish(null, 'Zeitüberschreitung (120 s)'), 120000);
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://localhost');
  if (req.method === 'POST') {
    const ch = []; req.on('data', x => ch.push(x)); req.on('end', () => {
      res.end('ok'); const b = Buffer.concat(ch);
      if (u.pathname === '/pdf') pdfs.push(pdfPruefen(u.searchParams.get('name'), b));
      else if (u.pathname === '/result') finish(JSON.parse(b.toString('utf8')));
      else if (process.env.PDF_LOG) console.log('LOG ' + b.toString('utf8'));
    }); return;
  }
  const body = files[u.pathname];
  if (body === undefined) { res.statusCode = 404; res.end('404'); return; }
  res.setHeader('Content-Type', (u.pathname.endsWith('.js') ? 'text/javascript' : 'text/html') + '; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(body);
});
server.listen(0, '127.0.0.1', () => {
  const url = 'http://127.0.0.1:' + server.address().port + '/harness.html';
  proc = cp.spawn(browser, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
    '--window-size=1100,1000', '--user-data-dir=' + profile, url], { stdio: 'ignore' });
});
function finish(results, err) {
  clearTimeout(timer);
  try { if (proc) proc.kill(); } catch (e) { /* still */ }
  server.close();
  setTimeout(() => { try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* still */ } }, 500);
  if (!results) { console.error('FEHLER: ' + err); process.exitCode = 1; return; }
  results = results.concat(pdfs);
  if (pdfs.length < 2) results.push({ name: 'PDF-Dateien beim Server', checks: [{ ok: false, msg: 'zwei Dateien erwartet', extra: pdfs.length }] });
  let bad = 0, n = 0;
  results.forEach(t => {
    const ok = t.checks.every(c => c.ok); console.log((ok ? 'BESTANDEN  ' : 'FEHLER     ') + t.name);
    t.checks.forEach(c => { n++; if (!c.ok) bad++; console.log('   ' + (c.ok ? 'ok    ' : 'FEHLT ') + c.msg + (c.ok || c.extra === undefined ? '' : '  -> ' + JSON.stringify(c.extra).slice(0, 300))); });
  });
  console.log('\n' + (n - bad) + ' von ' + n + ' Prüfungen bestanden.');
  process.exitCode = bad ? 1 : 0;
}
