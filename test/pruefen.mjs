// Prueft Sonnenstand, Platz auf dem Dach und Ertrag. Start: npm test
import assert from 'node:assert';
import { Szene, sonnenstand, zeitzone } from '../src/sonne.js';
import { aufbauten, ecken, ostProfil } from '../src/daten.js';

// Sonnenstand: hoechster Stand am 21.06. = 90 - 52,3 + 23,4; am 21.12. = 90 - 52,3 - 23,4
const max = (tag) => Math.max(...Array.from({ length: 240 }, (_, i) => sonnenstand(2027, tag, i / 10).h));
assert(Math.abs(max(172) - 61.1) < 0.3, 'Juni'); assert(Math.abs(max(355) - 14.3) < 0.3, 'Dezember');
assert.equal(zeitzone(2027, 86), 1); assert.equal(zeitzone(2027, 87), 2); assert.equal(zeitzone(2027, 303), 2); assert.equal(zeitzone(2027, 304), 1);

const rechteck = (m) => { const e = ecken(m); return { x: [Math.min(...e.map((p) => p[0])), Math.max(...e.map((p) => p[0]))], z: [Math.min(...e.map((p) => p[2])), Math.max(...e.map((p) => p[2]))] }; };
const stoesst = (a, b) => a.x[0] < b.x[1] - 1e-3 && b.x[0] < a.x[1] - 1e-3 && a.z[0] < b.z[1] - 1e-3 && b.z[0] < a.z[1] - 1e-3;
for (const v of ['hoch', 'tief']) {
  const s = new Szene(v), M = s.module.map(rechteck), A = aufbauten(v).map(rechteck), P = ostProfil(v);
  assert.equal(s.module.length, v === 'hoch' ? 12 : 11);
  M.forEach((a, i) => {
    M.forEach((b, j) => j > i && assert(!stoesst(a, b), `${v}: Modul ${i + 1} und ${j + 1} überlappen`));
    A.forEach((b, j) => assert(!stoesst(a, b), `${v}: Modul ${i + 1} liegt auf Aufbau ${j + 1}`));
    assert(!stoesst(a, { x: [1.39, 2.27], z: [-1.5, -0.9] }), `${v}: Modul ${i + 1} liegt am Schornstein`);
  });
  // Innerhalb der Dachflaechen (Grate)
  s.module.forEach((m, i) => {
    if (m.flaeche === 'garage_west') return;
    for (const [x, y, z] of ecken(m).map((p) => p.map((q, k) => q - 0.1 * m.n[k]))) {
      if (m.flaeche === 'flachdach') assert(x > -4.5 && z > -5.0, 'Flachdach');
      else assert(z > y - 10.68 && z < 10.77 - y, `${v}: Modul ${i + 1} ragt über den Grat (${x.toFixed(2)} ${y.toFixed(2)} ${z.toFixed(2)})`);
    }
  });
  for (const b of [false, true]) {
    const t = performance.now(), E = s.jahr(b), F = {};
    s.module.forEach((m, i) => (F[m.flaeche] = Math.round((F[m.flaeche] || 0) + E[i])));
    console.log(v, b ? 'mit Bäumen' : 'ohne Bäume', F, 'zusammen', Math.round(E.reduce((x, y) => x + y)), `${Math.round(performance.now() - t)} ms`, 'oben', P.neigungOben.toFixed(1));
  }
  for (const [n, tag] of [['21.06.', 172], ['21.03.', 80], ['21.12.', 355]]) {
    let best = [0], E = 0;
    for (let t = 4; t < 22; t += 0.25) { const w = s.module.reduce((x, m) => x + s.leistung(m, 2027, tag, t, true).w, 0); E += w / 4000; if (w > best[0]) best = [w, t]; }
    console.log(' ', n, 'Spitze', Math.round(best[0]), 'W um', best[1], 'Tag', E.toFixed(1), 'kWh');
  }
}
console.log('Alle Prüfungen bestanden');
