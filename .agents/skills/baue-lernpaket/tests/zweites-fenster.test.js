/*
  zweites-fenster.test.js - prueft die Sperre gegen ein zweites Fenster desselben Lernpakets (scorm-api.js, speichern.md).
  Aufruf im Projektordner:
    node .agents/skills/baue-lernpaket/tests/zweites-fenster.test.js
  Ablauf wie suspend-data.test.js: lokaler Webserver + Chrome/Edge ohne Fenster. Jedes "Fenster" ist eine Huelle (iframe) mit eigener
  Fake-API_1484_11 (eigene Sitzung wie in Moodle, gemeinsamer Server LMS.server) und darin die Testfassung von Standardvorlage.html.
  Gezaehlt wird je Fenster jedes SetValue, Commit und Terminate. Schliessen = Huelle verlassen (pagehide).
  Anderer Browser: Umgebungsvariable CHROME=<Pfad zur exe>. Rueckgabe: Exit-Code 0 = alles bestanden.
*/
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os'), cp = require('child_process');

const repo = path.resolve(__dirname, '..', '..', '..', '..');
const read = p => fs.readFileSync(path.join(repo, p), 'utf8');
const PAGE = '.agents/gemeinsam/templates/Standardvorlage.html', API = '.agents/skills/baue-lernpaket/templates/scorm-api.js';
const MAIN = `
<section class="level foundation"><h2>Einsteigerniveau</h2>
  <div class="task"><span class="tt">Aufgabe 1 - Begriff</span><p>Bauteil: <input type="text" data-ok="Passfeder" data-k="f1"></p></div>
</section>
<section class="level core"><h2>Prüfungsniveau</h2>
  <div class="task"><span class="tt">Aufgabe 2 - Maß</span><p>Maß: <input type="text" data-ok="12,5" data-tol="0,1" data-k="f2"> mm</p></div>
</section>`;
function page(main, vorher) {
  const h = read(PAGE).replace(/<main class="wrap">[\s\S]*?<\/main>/, '<main class="wrap">' + main + '\n</main>');
  return h.replace('</head>', (vorher || '') + '<script src="scorm-api.js"></script>\n</head>');   /* wie build-scorm.py */
}
const files = {
  '/harness.html': '<!doctype html><meta charset="utf-8"><title>Zweites Fenster</title>' +
    '<iframe id="A" style="width:900px;height:500px"></iframe><iframe id="B" style="width:900px;height:500px"></iframe><iframe id="C" style="width:900px;height:500px"></iframe>' +
    '<script>(' + harnessMain.toString() + ')();</script>',
  '/huelle.html': '<!doctype html><meta charset="utf-8"><script>window.API_1484_11 = parent.makeApi(location.hash.slice(1));</script>' +
    '<iframe id="seite" style="width:880px;height:480px"></iframe>' +
    '<script>document.getElementById("seite").src = decodeURIComponent(location.search.slice(1));</script>',
  '/p/scorm-api.js': read(API),
  '/p/v1.html': page(MAIN),
  '/q/scorm-api.js': read(API),
  '/q/v1.html': page(MAIN, '<script>window.BroadcastChannel = undefined;</script>\n')   /* alter Browser: nur das storage-Ereignis */
};

/* ---------- läuft im Browser ---------- */
function harnessMain() {
  const LMS = { server: {}, win: {} };
  const copy = o => Object.assign({}, o);
  window.makeApi = function (name) {   /* eigene Sitzung je Fenster, gemeinsamer Server */
    const z = LMS.win[name] = { sets: 0, commits: 0, terminates: 0, data: {} };
    const count = what => { let n = 0; const rx = new RegExp('^cmi\\.' + what + '\\.(\\d+)\\.id$'); for (const k in z.data) { const m = rx.exec(k); if (m) n = Math.max(n, +m[1] + 1); } return n; };
    return {
      Initialize: () => { z.data = LMS.server['cmi.exit'] === 'suspend' ? copy(LMS.server) : { 'cmi.learner_name': LMS.server['cmi.learner_name'], 'cmi.learner_id': LMS.server['cmi.learner_id'] }; z.data['cmi.objectives.0.id'] = 'PRIMARYOBJ'; return 'true'; },
      Terminate: () => { z.terminates++; return 'true'; },
      Commit: () => { z.commits++; Object.assign(LMS.server, z.data); return 'true'; },
      GetValue: k => k === 'cmi.interactions._count' ? String(count('interactions')) : k === 'cmi.objectives._count' ? String(count('objectives')) : (k in z.data ? z.data[k] : ''),
      SetValue: (k, v) => { z.sets++; z.data[k] = String(v); return 'true'; },
      GetLastError: () => '0', GetErrorString: () => '', GetDiagnostic: () => ''
    };
  };
  const results = [], sleep = ms => new Promise(r => setTimeout(r, ms));
  const fr = n => document.getElementById(n);
  const seite = n => { try { return fr(n).contentDocument.getElementById('seite').contentWindow; } catch (e) { return null; } };
  const open = (n, url) => new Promise(r => {
    fr(n).onload = () => setTimeout(r, 150);   /* load der Huelle kommt erst, wenn auch die Seite darin geladen ist */
    fr(n).src = '/huelle.html?' + encodeURIComponent(url + '?t=' + Math.random()) + '#' + n;
  });
  const close = n => new Promise(r => { if (!fr(n).src || fr(n).src === 'about:blank') return r(); fr(n).onload = () => setTimeout(r, 80); fr(n).src = 'about:blank'; });
  const type = (n, k, v) => { const f = seite(n).document.querySelector('[data-k="' + k + '"]'); f.value = v; f.dispatchEvent(new Event('input', { bubbles: true })); f.dispatchEvent(new Event('change', { bubbles: true })); };
  const val = (n, k) => seite(n).document.querySelector('[data-k="' + k + '"]').value;
  const sperre = n => { const o = seite(n).document.getElementById('scorm-sperre'); return o ? o.textContent : ''; };
  const locked = n => !!(seite(n).ScormReport && seite(n).ScormReport.locked());
  const srv = () => { try { return JSON.parse(LMS.server['cmi.suspend_data']).s.k; } catch (e) { return {}; } };
  const KEY = '|4711|';
  const fensterKeys = () => Object.keys(localStorage).filter(k => k.indexOf('scorm-fenster|') === 0);
  const baks = () => Object.keys(localStorage).filter(k => k.indexOf('scorm-sicherung|') === 0);
  const reset = async () => {
    for (const n of ['A', 'B', 'C']) await close(n);
    LMS.server = { 'cmi.learner_name': 'Test, Person', 'cmi.learner_id': '4711' }; LMS.win = {};
    fensterKeys().concat(baks()).forEach(k => localStorage.removeItem(k));
  };
  const TEXT = 'Dieses Lernpaket ist schon in einem anderen Fenster geöffnet.';
  async function test(name, fn) {
    const t = { name, checks: [] }; results.push(t);
    const check = (ok, msg, extra) => t.checks.push({ ok: !!ok, msg, extra: ok ? undefined : extra });
    try { await reset(); await fn(check); } catch (e) { check(false, 'Ausnahme: ' + e.message); }
  }
  /* Zwei Fenster nacheinander: das zweite ist gesperrt und schreibt nie etwas */
  async function zweiFenster(check, dir) {
    await open('A', dir + 'v1.html'); await sleep(450);
    check(!locked('A') && !sperre('A'), 'erstes Fenster arbeitet normal (keine Sperre)');
    type('A', 'f1', 'Passfeder'); await sleep(1100);
    check(srv().f1 === 'Passfeder', 'erstes Fenster hat gespeichert', srv());
    check(LMS.server['cmi.exit'] === 'suspend', 'cmi.exit = suspend wie bisher', LMS.server['cmi.exit']);
    const vorher = JSON.stringify(LMS.server), baks0 = baks().length;
    await open('B', dir + 'v1.html'); await sleep(600);
    check(locked('B') && sperre('B').indexOf(TEXT) > -1 && sperre('B').indexOf('Bitte dieses Fenster schließen.') > -1, 'zweites Fenster zeigt den Hinweis und ist gesperrt', sperre('B'));
    check(val('B', 'f1') === 'Passfeder', 'zweites Fenster zeigt den gespeicherten Stand');
    type('B', 'f1', 'Falsch'); type('B', 'f2', '99'); await sleep(1100);
    seite('B').ScormReport.keepAlive();
    await close('B');
    const b = LMS.win.B;
    check(b.sets === 0 && b.commits === 0 && b.terminates === 0, 'zweites Fenster: kein SetValue, kein Commit, kein Terminate (auch nicht beim Schließen)', b && { sets: b.sets, commits: b.commits, terminates: b.terminates });
    check(JSON.stringify(LMS.server) === vorher, 'Stand in der Lernplattform unverändert', srv());
    check(baks().length === baks0, 'keine Sicherung im Browser angelegt', baks());
    type('A', 'f2', '12,5'); await sleep(1100);
    check(srv().f1 === 'Passfeder' && srv().f2 === '12,5', 'erstes Fenster speichert danach weiter', srv());
  }

  (async function () {
    await test('1. Zwei Fenster (BroadcastChannel): das zweite speichert nichts', async check => { await zweiFenster(check, '/p/'); });

    await test('2. Zwei Fenster ohne BroadcastChannel (storage-Ereignis): das zweite speichert nichts', async check => { await zweiFenster(check, '/q/'); });

    await test('3. Erstes Fenster geschlossen: das neue Fenster speichert normal', async check => {
      await open('A', '/p/v1.html'); await sleep(300); type('A', 'f1', 'Passfeder'); await sleep(1100); await close('A');
      check(fensterKeys().length === 0, 'erstes Fenster hat sich beim Schließen ausgetragen', fensterKeys());
      await open('B', '/p/v1.html');
      check(!locked('B') && !sperre('B'), 'keine Sperre');
      check(LMS.win.B.sets > 0 && LMS.server['cmi.exit'] === 'suspend', 'neues Fenster setzt sofort cmi.exit = suspend (wie bisher)', LMS.win.B.sets);
      type('B', 'f2', '12,5'); await sleep(1100);
      check(srv().f1 === 'Passfeder' && srv().f2 === '12,5', 'neues Fenster speichert', srv());
    });

    await test('4. Erstes Fenster abgestürzt (Vermerk bleibt, niemand antwortet): das neue Fenster speichert normal', async check => {
      localStorage.setItem('scorm-fenster' + KEY + '/p/v1.html', JSON.stringify({ id: 'tot', ms: 1 }));
      await open('B', '/p/v1.html'); await sleep(450);
      check(!locked('B') && !sperre('B'), 'keine Sperre nach der Wartezeit');
      type('B', 'f1', 'Passfeder'); await sleep(1100);
      check(srv().f1 === 'Passfeder' && LMS.win.B.commits > 0, 'neues Fenster speichert', srv());
      const v = JSON.parse(localStorage.getItem('scorm-fenster' + KEY + '/p/v1.html') || 'null');
      check(v && v.id !== 'tot', 'Vermerk gehört jetzt dem neuen Fenster', v);
      await close('B');
    });

    await test('5. Gesperrtes Fenster schließen: das erste bleibt vermerkt, ein drittes ist auch gesperrt', async check => {
      await open('A', '/p/v1.html'); await sleep(300);
      const vA = localStorage.getItem('scorm-fenster' + KEY + '/p/v1.html');
      await open('B', '/p/v1.html'); await sleep(600); await close('B');
      check(localStorage.getItem('scorm-fenster' + KEY + '/p/v1.html') === vA, 'Vermerk des ersten Fensters bleibt');
      await open('C', '/p/v1.html'); await sleep(600);
      check(locked('C') && LMS.win.C.sets === 0, 'drittes Fenster gesperrt, schreibt nichts', LMS.win.C);
    });

    await test('6. Zwei Fenster gleichzeitig geöffnet: genau eines ist gesperrt', async check => {
      await Promise.all([open('A', '/p/v1.html'), open('B', '/p/v1.html')]); await sleep(700);
      const l = [locked('A'), locked('B')];
      check(l.filter(Boolean).length === 1, 'genau ein Fenster gesperrt', l);
      const g = l[0] ? 'A' : 'B';
      check(LMS.win[g].sets === 0 && LMS.win[g].commits === 0, 'das gesperrte schreibt nichts', LMS.win[g]);
    });

    for (const n of ['A', 'B', 'C']) await close(n);
    await fetch('/result', { method: 'POST', body: JSON.stringify(results) });
  })();
}

/* ---------- Node: Server, Browser, Ausgabe (wie suspend-data.test.js) ---------- */
function findBrowser() {
  const c = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
  return c.find(p => p && fs.existsSync(p));
}
const browser = findBrowser();
if (!browser) { console.error('Kein Chrome/Edge gefunden. CHROME=<Pfad> setzen.'); process.exit(2); }
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'scorm-fenster-'));
let proc = null;
const timer = setTimeout(() => finish(null, 'Zeitüberschreitung (90 s)'), 90000);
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
    '--user-data-dir=' + profile, url], { stdio: 'ignore' });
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
    t.checks.forEach(c => { n++; if (!c.ok) bad++; console.log('   ' + (c.ok ? 'ok    ' : 'FEHLT ') + c.msg + (c.ok || c.extra === undefined ? '' : '  -> ' + JSON.stringify(c.extra))); });
  });
  console.log('\n' + (n - bad) + ' von ' + n + ' Prüfungen bestanden.');
  process.exitCode = bad ? 1 : 0;
}
