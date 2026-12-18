/*
  zeichenfeld.test.js - prueft das Rechenblatt mit Stift (Zeichenfeld, Module 35 und 57a-58e von Standardvorlage.html) mit scorm-api.js.
  Aufruf im Projektordner:
    node .agents/skills/baue-lernpaket/tests/zeichenfeld.test.js
  Ablauf wie zweites-fenster.test.js: lokaler Webserver + Chrome/Edge ohne Fenster, Huelle (iframe) mit Fake-API_1484_11, darin die
  Testfassung der Vorlage. Striche werden als PointerEvents (Maus) auf die Zeichenflaeche gegeben. Chrome ohne Fenster hat keinen
  Touch: Rechenblaetter starten eingeklappt.
  Anderer Browser: Umgebungsvariable CHROME=<Pfad zur exe>. Rueckgabe: Exit-Code 0 = alles bestanden.
*/
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os'), cp = require('child_process');

const repo = path.resolve(__dirname, '..', '..', '..', '..');
const read = p => fs.readFileSync(path.join(repo, p), 'utf8');
const PAGE = '.agents/gemeinsam/templates/Standardvorlage.html', API = '.agents/skills/baue-lernpaket/templates/scorm-api.js';
const RECHNUNG = `
<section class="level foundation"><h2>Einsteigerniveau</h2>
  <div class="task" id="a1" data-typ="rechnung"><span class="tt">Aufgabe 1 - Kraft</span>
    <p>F = <input type="text" inputmode="decimal" data-ok="12,5" data-tol="0,1" data-einheit="N" data-k="e1"></p>
    <textarea class="rechenweg" data-k="r1" data-karo="8"></textarea>
  </div>
</section>
<section class="level core"><h2>Prüfungsniveau</h2>
  <div class="task" id="a2"><span class="tt">Aufgabe 2 - Begriff</span><p>Bauteil: <input type="text" data-ok="Passfeder" data-k="f2"></p>
    <textarea data-k="t2" rows="3"></textarea>
    <div class="print-alt"><div class="karo" data-zeilen="3"></div></div>
  </div>
</section>`;
const LOESUNG = `
<section class="level core"><h2>Prüfungsniveau</h2>
  <div class="task" id="b1"><span class="tt">Aufgabe 1</span><p>F = <input type="text" data-ok="1" data-k="g1"></p>
    <textarea class="rechenweg" data-k="w1"></textarea><details class="sol"><summary>Lösung</summary><p>a</p><p>b</p><p>c</p></details></div>
  <div class="task" id="b2"><span class="tt">Aufgabe 2</span><p>F = <input type="text" data-ok="2" data-k="g2"></p>
    <textarea class="rechenweg" data-k="w2" rows="5" data-zeilen="5"></textarea><details class="sol"><summary>Lösung</summary><p>F = 2 N</p></details></div>
  <div class="task" id="b3"><span class="tt">Aufgabe 3</span><p>F = <input type="text" data-ok="3" data-k="g3"></p>
    <textarea class="rechenweg" data-k="w3"></textarea><details class="sol"><summary>Lösung</summary><p>1<br>2<br>3<br>4<br>5<br>6<br>7<br>8<br>9</p></details></div>
  <div class="task" id="b4"><span class="tt">Aufgabe 4</span><p>F = <input type="text" data-ok="4" data-k="g4"></p>
    <textarea class="rechenweg" data-k="w4" data-karo="8"></textarea><details class="sol"><summary>Lösung</summary><p>a</p><p>b</p></details></div>
</section>`;
const OHNE = `
<section class="level core"><h2>Prüfungsniveau</h2>
  <div class="task"><span class="tt">Aufgabe 1</span><p>Bauteil: <input type="text" data-ok="Passfeder" data-k="f1"></p></div>
</section>`;
function page(main) {
  const h = read(PAGE).replace(/<main class="wrap">[\s\S]*?<\/main>/, '<main class="wrap">' + main + '\n</main>');
  return h.replace('</head>', '<script src="scorm-api.js"></script>\n</head>');   /* wie build-scorm.py */
}
const files = {
  '/harness.html': '<!doctype html><meta charset="utf-8"><title>Zeichenfeld</title><iframe id="A" style="width:1000px;height:900px"></iframe>' +
    '<script>(' + harnessMain.toString() + ')();</script>',
  '/huelle.html': '<!doctype html><meta charset="utf-8"><script>window.API_1484_11 = parent.makeApi();</script>' +
    '<iframe id="seite" style="width:980px;height:880px"></iframe>' +
    '<script>document.getElementById("seite").src = decodeURIComponent(location.search.slice(1));</script>',
  '/p/scorm-api.js': read(API),
  '/p/rechnung.html': page(RECHNUNG),
  '/p/ohne.html': page(OHNE),
  '/p/loesung.html': page(LOESUNG)
};

/* ---------- läuft im Browser ---------- */
function harnessMain() {
  const LMS = { server: {}, z: null, fail: false };
  const copy = o => Object.assign({}, o);
  window.makeApi = function () {
    const z = LMS.z = { data: {} };
    const count = what => { let n = 0; const rx = new RegExp('^cmi\\.' + what + '\\.(\\d+)\\.id$'); for (const k in z.data) { const m = rx.exec(k); if (m) n = Math.max(n, +m[1] + 1); } return n; };
    return {
      Initialize: () => { z.data = LMS.server['cmi.exit'] === 'suspend' ? copy(LMS.server) : { 'cmi.learner_name': 'Test, Person', 'cmi.learner_id': '4711' }; z.data['cmi.objectives.0.id'] = 'PRIMARYOBJ'; return 'true'; },
      Terminate: () => 'true',
      Commit: () => { if (LMS.fail) return 'false'; Object.assign(LMS.server, z.data); return 'true'; },
      GetValue: k => k === 'cmi.interactions._count' ? String(count('interactions')) : k === 'cmi.objectives._count' ? String(count('objectives')) : (k in z.data ? z.data[k] : ''),
      SetValue: (k, v) => { z.data[k] = String(v); return 'true'; },
      GetLastError: () => '0', GetErrorString: () => '', GetDiagnostic: () => ''
    };
  };
  const results = [], sleep = ms => new Promise(r => setTimeout(r, ms));
  const fr = document.getElementById('A');
  const w = () => fr.contentDocument.getElementById('seite').contentWindow;
  const d = () => w().document;
  const $ = s => d().querySelector(s), $$ = s => [].slice.call(d().querySelectorAll(s));
  const open = url => new Promise(r => { fr.onload = () => setTimeout(r, 300); fr.src = '/huelle.html?' + encodeURIComponent(url + '?t=' + Math.random()); });
  const close = () => new Promise(r => { if (!fr.src || fr.src === 'about:blank') return r(); fr.onload = () => setTimeout(r, 80); fr.src = 'about:blank'; });
  const type = (k, v) => { const f = $('[data-k="' + k + '"]'); f.value = v; f.dispatchEvent(new Event('input', { bubbles: true })); f.dispatchEvent(new Event('change', { bubbles: true })); };
  const srv = () => { try { return JSON.parse(LMS.server['cmi.suspend_data']).s.k; } catch (e) { return {}; } };
  const sicht = el => !!el && el.offsetParent !== null;
  /* Strich mit der Maus: Ansetzen auf der Zeichenfläche, Bewegen und Abheben am Fenster (wie die Stiftengine) */
  function zeichne(cv, pts) {
    const r = cv.getBoundingClientRect(), W = w();
    const ev = (type, p, tgt) => tgt.dispatchEvent(new W.PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'mouse', isPrimary: true,
      button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1, clientX: r.left + p[0], clientY: r.top + p[1], pressure: 0.5 }));
    ev('pointerdown', pts[0], cv);
    for (let i = 1; i < pts.length; i++) ev('pointermove', pts[i], cv);
    ev('pointerup', pts[pts.length - 1], cv);
  }
  const linie = (x0, y0, n) => Array.from({ length: n }, (_, i) => [x0 + i * 6, y0 + Math.round(8 * Math.sin(i / 2))]);
  async function test(name, fn) {
    const t = { name, checks: [] }; results.push(t);
    const check = (ok, msg, extra) => t.checks.push({ ok: !!ok, msg, extra: ok ? undefined : extra });
    try { await close(); LMS.server = { 'cmi.learner_name': 'Test, Person', 'cmi.learner_id': '4711' }; LMS.fail = false;
      Object.keys(localStorage).forEach(k => localStorage.removeItem(k)); await fn(check); } catch (e) { check(false, 'Ausnahme: ' + e.message, e.stack); }
  }

  (async function () {
    await test('1. Seite ohne Rechenblatt: kein Zeichenfeld, kein Taschenrechner', async check => {
      await open('/p/ohne.html');
      check(!$('.zf-wrap') && !$('.tr-fab') && !$('.zf-data'), 'keine Zeichenfeld-Teile auf der Seite');
      check(!$('#page-error') || $('#page-error').style.display !== 'block', 'kein roter Fehlerkasten');
    });

    await test('2. Rechenblatt: Datenfeld, eingeklappt am PC, Stift zählt nicht als bearbeitet, Abgabe warnt', async check => {
      await open('/p/rechnung.html');
      const inp = $('input.zf-data[data-k="r1-z"]');
      check(inp && inp.previousElementSibling === $('textarea[data-k="r1"]'), 'input.zf-data (r1-z) direkt hinter dem Rechenblatt angelegt');
      check(!$('textarea[data-k="t2"]').closest('.zf-wrap') && !$('input.zf-data[data-k="t2-z"]'), 'normale Schreibaufgabe bleibt reine Tastatur');
      check(sicht($('.zf-auf')) && !sicht($('.zf-stage')) && !sicht($('textarea[data-k="r1"]')), 'ohne Touch eingeklappt (nur die Leiste "Rechenblatt öffnen")');
      $('.zf-auf').click(); await sleep(50);
      check(sicht($('.zf-stage')) && sicht($('.gn-bar')) && !sicht($('.zf-auf')), 'Klick klappt im Stift-Modus auf');
      check($('.zf-note') && /Ergebnisfeld/.test($('.zf-note').textContent), 'Hinweis aufs Ergebnisfeld steht unter dem Rechenblatt', $('.zf-note') && $('.zf-note').textContent);
      zeichne($('canvas.zf-cv'), linie(40, 60, 30)); zeichne($('canvas.zf-cv'), linie(40, 120, 20));
      await sleep(3600);
      check(/^Z4\|240\|k\|/.test(inp.value) && inp.value.split(';').length === 2, 'zwei Striche im Format Z4 gespeichert', inp.value.slice(0, 40));
      check(srv()['r1-z'] === inp.value, 'Striche in suspend_data der Lernplattform', Object.keys(srv()));
      check($('#a1').getAttribute('data-done') === '0', 'nur Rechenblatt: Aufgabe bleibt offen', $('#a1').getAttribute('data-done'));
      const ia = () => Object.keys(LMS.server).filter(k => /learner_response$/.test(k)).map(k => LMS.server[k]).join(' # ');
      check(ia().indexOf('Z4|') < 0, 'keine Striche in cmi.interactions', ia());
      $('#subBtn').click(); await sleep(100);
      /* 0 % liegt unter der Bestehensgrenze (Abgeben gesperrt seit 17.12.2026): der Hinweis steht dann in #subOpt */
      check(/Ergebnis noch nicht per Tastatur eingetragen.*Aufgabe 1/.test($('#subOpen').textContent + ' ' + $('#subOpt').textContent), 'Abgabe-Dialog warnt vor fehlendem Ergebnis', [$('#subOpen').textContent, $('#subOpt').textContent]);
      $('#subCancel').click();
      type('e1', '12,5 N'); await sleep(1200);
      check($('#a1').getAttribute('data-done') === '1', 'mit Tastatur-Ergebnis bearbeitet');
      check(/\[Rechenblatt genutzt\]/.test(ia()) && ia().indexOf('Z4|') < 0, 'Lernplattform bekommt "[Rechenblatt genutzt]" statt der Striche', ia());
      const n1 = Object.keys(LMS.server).filter(k => /^cmi\.interactions\./.test(k)).map(k => LMS.server[k]).join('|');
      zeichne($('canvas.zf-cv'), linie(60, 170, 15)); await sleep(3600);
      const n2 = Object.keys(LMS.server).filter(k => /^cmi\.interactions\./.test(k)).map(k => LMS.server[k]).join('|');
      check(n1 === n2 && inp.value.split(';').length === 3, 'weiterer Strich: nur suspend_data, keine neuen Interaktionswerte');
      $('.gn-seg .gn-ic:nth-child(2)').click(); await sleep(50);
      check(!$('.zf-stage').classList.contains('no-pdf') && $('.zf-stage').classList.contains('zf-hide'), 'nach Umschalten auf Tastatur: Stift-Rechnung bleibt für den Druck markiert');
      const vorher = inp.value;
      await close(); await open('/p/rechnung.html');
      check($('input.zf-data[data-k="r1-z"]').value === vorher && !sicht($('.zf-auf')), 'nach Neuladen: Striche zurück, Rechenblatt offen');
    });

    await test('3. A4-Druck: ausgefüllt als Vektorgrafik (auch über den Notfall-Knopf), Leerdruck mit 5-mm-Karo', async check => {
      await open('/p/rechnung.html');
      $('.zf-auf').click(); zeichne($('canvas.zf-cv'), linie(40, 60, 25)); await sleep(3600);
      LMS.fail = true; type('e1', '12'); await sleep(1200);
      const al = $('#saveAlarm');
      check(al && !al.hidden, 'Verbindung weg: roter Hinweis erscheint');
      if (al) al.querySelector('button').click();
      await sleep(900);
      const a4 = $('#a4vCanvas');
      check(a4 && a4.querySelector('svg.zf-svg polyline'), 'Notfall-Knopf öffnet die A4-Vorschau mit den Strichen als Vektorgrafik');
      const weg = a4 ? [].map.call(a4.querySelectorAll('.gn-bar, .gn-pop, canvas.zf-cv, .zf-cv-live, .task img[src^="data:"]'), n => n.tagName + '.' + n.className) : [];
      check(a4 && !weg.length, 'keine Leiste, keine Leinwand, kein Pixelbild im Druck', weg);
      await close(); LMS.fail = false; await open('/p/rechnung.html');
      $('#blankBtn').click(); await sleep(900);
      const lb = $('#a4vCanvas'), k = lb && lb.querySelectorAll('svg.zf-karo');
      check(k && k.length >= 1 && k[0].getAttribute('height') === '40mm', 'Leerdruck: eingeklapptes Rechenblatt als 5-mm-Karo (data-karo 8 = 40 mm)', k && k.length && k[0].getAttribute('height'));
      check(k && [].some.call(k, s => s.getAttribute('height') === '30mm'), 'Baustein div.karo (data-zeilen 3 = 30 mm) im Leerdruck', k && [].map.call(k, s => s.getAttribute('height')));
      check(lb && [].every.call(k, s => { const p = s.querySelector('pattern'); return p && s.querySelector('rect[fill="url(#' + p.id + ')"]'); }), 'jedes Karo hat ein eigenes Muster (ids eindeutig)');
      check(lb && !lb.querySelector('.gn-bar, canvas.zf-cv, .zf-auf'), 'keine Bedienteile im Leerdruck');
    });

    await test('4. Speicherplatz: Nachglätten mit Hinweis ab 52.000, keine neuen Striche ab 58.500, Tastatur speichert weiter', async check => {
      await open('/p/rechnung.html');
      type('t2', 'x'.repeat(53000)); await sleep(1200);
      $('.zf-auf').click(); zeichne($('canvas.zf-cv'), linie(40, 60, 40)); await sleep(3600);
      check(/Viel geschrieben/.test($('.gn-toast').textContent), 'Hinweis "Viel geschrieben" erscheint', $('.gn-toast').textContent);
      type('t2', 'x'.repeat(58000)); await sleep(1200);
      zeichne($('canvas.zf-cv'), linie(40, 120, 20)); await sleep(3600);
      const n = $('input.zf-data').value.split(';').length;
      zeichne($('canvas.zf-cv'), linie(40, 180, 20)); await sleep(300);
      check(/Speicherplatz für Handschrift voll/.test($('.gn-toast').textContent), 'ab 58.500 Zeichen: Hinweis statt neuem Strich', $('.gn-toast').textContent);
      await sleep(2700);
      check($('input.zf-data').value.split(';').length === n, 'kein neuer Strich angenommen');
      type('e1', '12,5 N'); await sleep(1200);
      check(srv().e1 === '12,5 N' && (LMS.server['cmi.suspend_data'] || '').length <= 64000, 'Tastatur-Ergebnis wird weiter gespeichert', (LMS.server['cmi.suspend_data'] || '').length);
    });

    await test('5. Ältere Formate (Z3) laden, iPad: beim Verstecken sofort speichern', async check => {
      LMS.server['cmi.exit'] = 'suspend';
      LMS.server['cmi.suspend_data'] = JSON.stringify({ s: { f: 2, k: { 'r1-z': 'Z3|370|l|k21:10,10 5,5 5,5 5,0' } } });
      await open('/p/rechnung.html');
      check(!sicht($('.zf-auf')) && sicht($('.zf-stage')) && $('.zf-empty-hint').hidden, 'Z3-Striche geladen: Rechenblatt offen, nicht leer');
      check(Math.abs($('canvas.zf-cv').getBoundingClientRect().height / $('canvas.zf-cv').getBoundingClientRect().width - 370 / 760) < 0.02, 'Feldhöhe 370 aus dem Z3-Kopf');
      type('e1', '7'); await sleep(50);
      Object.defineProperty(d(), 'visibilityState', { configurable: true, get: () => 'hidden' });
      d().dispatchEvent(new Event('visibilitychange'));
      check(srv().e1 === '7', 'visibilitychange (hidden): ausstehende Eingabe sofort gespeichert', srv().e1);
    });

    await test('6. Leerdruck: Rechenblatt ohne data-karo so hoch wie der Lösungsweg (2 Reihen je Zeile plus 4, 6 bis 16)', async check => {
      await open('/p/loesung.html');
      $('#blankBtn').click(); await sleep(900);
      const lb = $('#a4vCanvas'), k = lb ? [].map.call(lb.querySelectorAll('svg.zf-karo'), s => s.getAttribute('height')) : [];
      check(k.join(' ') === '50mm 30mm 80mm 40mm', 'Lösung mit 3, 1 und 9 Zeilen: 10, 6 und 16 Reihen; data-karo 8 gilt vor der Lösung', k);
    });

    await close();
    await fetch('/result', { method: 'POST', body: JSON.stringify(results) });
  })();
}

/* ---------- Node: Server, Browser, Ausgabe (wie zweites-fenster.test.js) ---------- */
function findBrowser() {
  const c = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
  return c.find(p => p && fs.existsSync(p));
}
const browser = findBrowser();
if (!browser) { console.error('Kein Chrome/Edge gefunden. CHROME=<Pfad> setzen.'); process.exit(2); }
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'zeichenfeld-'));
let proc = null;
const timer = setTimeout(() => finish(null, 'Zeitüberschreitung (120 s)'), 120000);
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://localhost');
  if (req.method === 'POST' && u.pathname === '/result') {
    let b = ''; req.on('data', c => { b += c; }); req.on('end', () => { res.end('ok'); finish(JSON.parse(b)); }); return;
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
  let bad = 0, n = 0;
  results.forEach(t => {
    const ok = t.checks.every(c => c.ok); console.log((ok ? 'BESTANDEN  ' : 'FEHLER     ') + t.name);
    t.checks.forEach(c => { n++; if (!c.ok) bad++; console.log('   ' + (c.ok ? 'ok    ' : 'FEHLT ') + c.msg + (c.ok || c.extra === undefined ? '' : '  -> ' + JSON.stringify(c.extra).slice(0, 300))); });
  });
  console.log('\n' + (n - bad) + ' von ' + n + ' Prüfungen bestanden.');
  process.exitCode = bad ? 1 : 0;
}
