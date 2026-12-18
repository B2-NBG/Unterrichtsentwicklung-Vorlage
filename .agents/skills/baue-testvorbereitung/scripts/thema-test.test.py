"""Tests für thema-test.py (globalThis unter Node.js/JSC, Baukasten-Prüfung und vorhandene Seiten)."""
import glob
import json
import os
import re
import subprocess
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(HERE))))
THEMA_TEST = os.path.join(HERE, 'thema-test.py')
BAUKASTEN = os.path.join(os.path.dirname(HERE), 'templates', 'baukasten.html')

MINIMAL_THEMA = """<!-- Testvorbereitung:thema -->
<script>
TV.thema({
  titel: 'Probe-Testvorbereitung',
  aufgaben: {
    rechnen: {
      name: 'Probeaufgabe',
      papier: 1,
      gen: function () {
        var a = TV.ganz(2, 9), b = TV.ganz(3, 8);
        return {
          titel: 'Summe berechnen',
          frage: 'Berechne ' + a + ' + ' + b + '.',
          felder: [{ typ: 'zahl', label: 'Summe', loesung: a + b, stellen: 0 }]
        };
      }
    }
  },
  pruefung: { minuten: 15, aufgaben: [['rechnen', 2]] }
});
</script>
<!-- /Testvorbereitung:thema -->"""


class ThemaTestTests(unittest.TestCase):
    def test_baukasten_mit_minimal_thema(self):
        with open(BAUKASTEN, encoding='utf-8-sig') as f:
            vorlage = f.read()
        i = vorlage.find('<!-- Testvorbereitung:thema -->')
        j = vorlage.find('<!-- /Testvorbereitung:thema -->')
        self.assertGreaterEqual(i, 0)
        self.assertGreater(j, i)
        seite = vorlage[:i] + MINIMAL_THEMA + vorlage[j + len('<!-- /Testvorbereitung:thema -->'):]
        with tempfile.NamedTemporaryFile('w', suffix='.html', delete=False, encoding='utf-8') as t:
            t.write(seite)
            pfad = t.name
        try:
            r = subprocess.run([sys.executable, THEMA_TEST, pfad, '--anzahl', '30'],
                               capture_output=True, text=True, encoding='utf-8', errors='replace')
            self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
            ziel = pfad + '.json'
            r = subprocess.run([sys.executable, THEMA_TEST, pfad, '--anzahl', '5', '--beispiele', ziel],
                               capture_output=True, text=True, encoding='utf-8', errors='replace')
            self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
            with open(ziel, encoding='utf-8') as f:
                d = json.load(f)
            os.unlink(ziel)
            v = d['rechnen']['varianten']
            self.assertEqual([x['saat'] for x in v], list(range(1, 11)))
            for x in v:
                f0 = x['aufgabe']['felder'][0]
                a, b = map(int, re.findall(r'\d+', x['aufgabe']['frage']))
                self.assertEqual(f0['loesung'], a + b)
        finally:
            os.unlink(pfad)

    def test_vorhandene_testvorbereitungen(self):
        muster = os.path.join(ROOT, 'Unterricht', '*', '*', '*', '*', 'index.html')
        for p in sorted(glob.glob(muster)):
            with open(p, encoding='utf-8-sig') as f:
                s = f.read()
            if '<!-- Testvorbereitung:script -->' not in s:
                continue
            r = subprocess.run([sys.executable, THEMA_TEST, p, '--anzahl', '50'],
                               capture_output=True, text=True, encoding='utf-8', errors='replace')
            self.assertEqual(r.returncode, 0, f'{p}:\n{r.stdout}\n{r.stderr}')


if __name__ == '__main__':
    unittest.main()
