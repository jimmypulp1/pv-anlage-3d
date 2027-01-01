// Alle Masse in Metern. Koordinaten wie im 3D-Haus: +x = Ostseite (119 Grad), +z = Strassenseite (209 Grad), y = Hoehe.
// Wer nachmisst, aendert hier die Zahlen und startet "npm run build".
import { ShapeUtils, Vector2 } from 'three';
import umgebung from './umgebung.js';

export const BODEN = -0.5; // Garten, Garage und Strasse liegen drei Stufen unter dem Erdgeschoss
const r = Math.PI / 180;

export const MODUL = { typ: 'AIKO A500-MAH60Db', wp: 500, lang: 1.954, kurz: 1.134 };
export const FLAECHEN = {
  flachdach: { name: 'Flachdach', etappe: 1 },
  haus_west: { name: 'Westschräge', etappe: 1 },
  haus_ost: { name: 'Haus Ost', etappe: 2 },
  garage_west: { name: 'Garage West', etappe: 2 },
};

// Ostdach mit Knick: unten flacher Streifen, darueber steiler. Traufe und First liegen fest.
// "hoch": Knick 1,65 m ueber der Rinne, untere Modulreihe passt darunter (5 Module).
// "tief": Knick 1,20 m ueber der Rinne, Module nur oberhalb (4 Module). Beides geschaetzt.
export const KNICK = { hoch: { s: 1.65, winkel: 35 }, tief: { s: 1.2, winkel: 35 } };
const TRAUFE = [5, 5.4], FIRST = [0.98, 9.42];
export function ostProfil(variante) {
  const k = KNICK[variante];
  const K = [TRAUFE[0] - k.s * Math.cos(k.winkel * r), TRAUFE[1] + k.s * Math.sin(k.winkel * r)];
  const dx = K[0] - FIRST[0], dy = FIRST[1] - K[1], l = Math.hypot(dx, dy);
  const oben = { c: dx / l, s: dy / l }, unten = { c: Math.cos(k.winkel * r), s: Math.sin(k.winkel * r) };
  return {
    K, laenge: k.s + l, neigungOben: Math.atan2(dy, dx) / r,
    punkt: (s) => (s <= k.s ? [TRAUFE[0] - s * unten.c, TRAUFE[1] + s * unten.s] : [K[0] - (s - k.s) * oben.c, K[1] + (s - k.s) * oben.s]),
    richtung: (s) => (s <= k.s ? unten : oben),
  };
}

const quad = (x0, y0, z0, x1, y1, z1) => { // Quader als sechs Flaechen
  const p = (i, j, k) => [i ? x1 : x0, j ? y1 : y0, k ? z1 : z0];
  return [
    [p(0, 0, 0), p(0, 1, 0), p(1, 1, 0), p(1, 0, 0)], [p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1)],
    [p(0, 0, 0), p(0, 0, 1), p(0, 1, 1), p(0, 1, 0)], [p(1, 0, 0), p(1, 1, 0), p(1, 1, 1), p(1, 0, 1)],
    [p(0, 1, 0), p(0, 1, 1), p(1, 1, 1), p(1, 1, 0)], [p(0, 0, 0), p(1, 0, 0), p(1, 0, 1), p(0, 0, 1)],
  ];
};

// Vieleck so drehen, dass seine Vorderseite von der Hausmitte weg zeigt (wichtig fuer Licht und Schatten)
const aussen = (poly, mitte) => {
  const { n } = dreiecke(poly), m = [0, 1, 2].map((i) => poly.reduce((s, p) => s + p[i], 0) / poly.length - mitte[i]);
  return n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0 ? [...poly].reverse() : poly;
};
// Liste von { stoff, farbe, poly }: dieselben Flaechen werden gezeichnet und fuer die Verschattung benutzt.
export function bauwerk(variante) {
  const o = [], add = (stoff, farbe, ...polys) => polys.forEach((poly) => o.push({ stoff, farbe, poly }));
  const P = ostProfil(variante), [kx, ky] = P.K;
  const ziegel = '#5b545c', putz = '#eeece6', blech = '#8f9396', klinker = '#8a4a3a';
  const nord = (h) => h - 10.68, sued = (h) => 10.77 - h;
  // Haupthaus
  add('putz', putz, ...quad(-4.47, 0.1, -4.91, 4.61, 5.42, 4.87), ...quad(-0.78, 0.1, 4.87, 2.64, 2.8, 5.5), ...quad(-2.16, 0.1, -5.42, 2.27, 2.8, -4.91));
  add('klinker', klinker, ...quad(-4.5, BODEN, -4.94, 4.64, 0.1, 4.9), ...quad(-0.81, BODEN, 4.9, 2.67, 0.1, 5.53), ...quad(-2.19, BODEN, -5.45, 2.3, 0.1, -4.94));
  add('blech', blech, ...quad(-0.85, 2.8, 4.87, 2.71, 2.92, 5.57), ...quad(-2.23, 2.8, -5.49, 2.34, 2.92, -4.91));
  // Dach: Ost (mit Knick), West, Nord, Sued und der Anbau im Suedwesten
  add('ziegel', ziegel,
    [[5, 5.4, nord(5.4)], [5, 5.4, 5.27], [kx, ky, sued(ky)], [kx, ky, nord(ky)]],
    [[kx, ky, nord(ky)], [kx, ky, sued(ky)], [0.98, 9.42, 1.35], [0.98, 9.42, -1.26]],
    [[-2.87, 5.57, -5.11], [0.98, 9.42, -1.26], [0.98, 9.42, 1.35], [-0.74, 7.7, 3.07], [-2.87, 5.57, 0.94]],
    [[-3.04, 5.4, -5.28], [5, 5.4, -5.28], [kx, ky, nord(ky)], [0.98, 9.42, -1.26]],
    [[-4.87, 5.5, 5.27], [5, 5.5, 5.27], [kx, ky, sued(ky)], [0.98, 9.42, 1.35], [-0.74, 7.7, 3.07], [-2.82, 7.7, 3.07]],
    [[-4.87, 5.57, 0.94], [-2.82, 7.7, 3.07], [-0.74, 7.7, 3.07], [-2.87, 5.57, 0.94]],
    [[-4.87, 5.57, 0.94], [-4.87, 5.5, 5.27], [-2.82, 7.7, 3.07]]);
  // Flachdach, Dachrinnen
  add('bitumen', '#8b8a8e', ...quad(-4.55, 5.4, -5.04, -2.85, 5.56, 0.95));
  add('blech', blech, ...quad(5, 5.3, -5.3, 5.1, 5.4, 5.35), ...quad(-4.9, 5.38, 5.27, 5.1, 5.48, 5.37), ...quad(-4.65, 5.42, -5.06, -4.55, 5.52, 0.95), ...quad(-3.1, 5.3, -5.38, 5.1, 5.4, -5.28));
  // Schornstein
  add('klinker', '#6b4b43', ...quad(1.39, 7.4, -1.5, 2.27, 9.95, -0.9));
  add('blech', '#77787a', ...quad(1.33, 9.95, -1.56, 2.33, 10.07, -0.84));
  // Gaube zur Strasse
  add('putz', '#b9b6b2', [[0.09, 6.75, 4.02], [0.09, 8.22, 4.02], [1.76, 8.22, 4.02], [1.76, 6.75, 4.02]], [[0.09, 6.75, 4.02], [0.09, 8.22, 2.55], [0.09, 8.22, 4.02]], [[1.76, 6.75, 4.02], [1.76, 8.22, 2.55], [1.76, 8.22, 4.02]]);
  add('blech', '#6f6c72', ...quad(0, 8.18, 2.5, 1.84, 8.3, 4.16));
  // Garage: Dach ca. 4,2 x 8,5 m (Luftbild), im 3D-Haus kleiner
  const g = GARAGE, x0 = g.x - g.b / 2, x1 = g.x + g.b / 2, z0 = g.z - g.l / 2, z1 = g.z + g.l / 2, e = g.traufe, f = e + (g.b / 2) * Math.tan(g.neigung * r), h = g.b / 2;
  add('putz', '#dedbd3', ...quad(x0 + 0.25, BODEN, z0 + 0.25, x1 - 0.25, e, z1 - 0.25));
  add('ziegel', ziegel,
    [[x0, e, z0], [g.x, f, z0 + h], [g.x, f, z1 - h], [x0, e, z1]], [[x1, e, z0], [x1, e, z1], [g.x, f, z1 - h], [g.x, f, z0 + h]],
    [[x0, e, z0], [x1, e, z0], [g.x, f, z0 + h]], [[x0, e, z1], [g.x, f, z1 - h], [x1, e, z1]]);
  for (const f of o) if (f.stoff === 'ziegel') f.poly = aussen(f.poly, f.poly[0][0] < -4.5 && f.poly.every((p) => p[2] < -4) ? [g.x, 0, g.z] : [0, 2, 0]);
    else if (f.stoff === 'putz' && f.farbe === '#b9b6b2') f.poly = aussen(f.poly, [0.92, 7, 3]);
  return o;
}
export const GARAGE = { x: -6.7, z: -8.7, b: 4.2, l: 8.5, traufe: 2, neigung: 42 };

export function nachbarn() {
  const o = [];
  for (const n of umgebung.haeuser) {
    const a = ((n.dreh || 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), lang = n.first === 'z';
    const B = (lang ? n.breite : n.tiefe) / 2, L = (lang ? n.tiefe : n.breite) / 2, e = n.traufe + BODEN;
    const w = (q, y, l) => { const x = lang ? q : l, z = lang ? l : q; return [n.ort[0] + x * c + z * s, y, n.ort[1] - x * s + z * c]; };
    const add = (stoff, farbe, poly) => o.push({ stoff, farbe, poly: aussen(poly, [n.ort[0], 0, n.ort[1]]) });
    const u = 0.35, f = e + B * 0.84, h = n.dach === 'walm' ? Math.min(B, L - 0.3) : 0;
    for (const q of [-B, B]) add('wand', n.wand, [w(q, BODEN, -L), w(q, BODEN, L), w(q, e, L), w(q, e, -L)]);
    for (const l of [-L, L]) add('wand', n.wand, n.dach === 'sattel' ? [w(-B, BODEN, l), w(B, BODEN, l), w(B, e, l), w(0, f, l), w(-B, e, l)] : [w(-B, BODEN, l), w(B, BODEN, l), w(B, e, l), w(-B, e, l)]);
    if (n.dach === 'flach') add('dach', n.ziegel, [w(-B - 0.1, e, -L - 0.1), w(B + 0.1, e, -L - 0.1), w(B + 0.1, e, L + 0.1), w(-B - 0.1, e, L + 0.1)]);
    else {
      const E = e - u * 0.84, b = B + u, l = L + (h ? u : 0.2), H = h ? h + u : 0;
      for (const q of [-b, b]) add('dach', n.ziegel, [w(q, E, -l), w(q, E, l), w(0, f, l - H), w(0, f, -l + H)]);
      if (h) for (const v of [-1, 1]) add('dach', n.ziegel, [w(-b, E, v * l), w(b, E, v * l), w(0, f, v * (l - H))]);
    }
  }
  return o;
}

export const baeume = umgebung.baeume.map((b) => {
  const spitz = b.form === 'spitz', unten = b.hoehe * (spitz ? 0.05 : 0.27);
  return { ...b, spitz, mitte: [(b.krone ?? b.ort)[0], BODEN + (b.hoehe + unten) / 2, (b.krone ?? b.ort)[1]], ry: (b.hoehe - unten) / 2 };
});
export const { hecken, strassen } = umgebung;

// Dachfenster, Trittstufe und Tritte. s = Abstand vom unteren Rand entlang der Schraege
const C = Math.SQRT1_2;
export function aufbauten(variante) {
  const P = ostProfil(variante), liste = [];
  const ost = (z, s, b = 0.78, h = 1.1) => { const d = P.richtung(s + h / 2), p = P.punkt(s + h / 2); liste.push({ art: 'fenster', mitte: [p[0], p[1], z], v: [-d.c, d.s, 0], n: [d.s, d.c, 0], b, h }); };
  const west = (z, s, b, h, art = 'fenster') => { const m = s + h / 2; liste.push({ art, mitte: [-2.87 + m * C, 5.57 + m * C, z], v: [C, C, 0], n: [-C, C, 0], b, h }); };
  ost(-2.45, 1.7); ost(2.2, 1.95);
  west(-2.0, 2.29, 0.94, 1.15); west(-0.46, 2.29, 0.78, 1.15); west(1.3, 2.45, 0.78, 1.0); west(-0.3, 4.45, 0.66, 0.8);
  west(-0.35, 1.3, 1.05, 0.28, 'tritt');
  for (const [z, s] of [[-0.78, 1.25], [-1.06, 2.1], [-1.06, 2.75], [-1.06, 3.4], [-1.06, 4.05], [-1.06, 4.7]]) west(z, s, 0.24, 0.2, 'tritt');
  return liste;
}

export function module(variante) {
  const o = [], P = ostProfil(variante), A = MODUL.lang, B = MODUL.kurz, auf = 0.1;
  const neu = (flaeche, port, lage, m, v, n, b, h, text) => o.push({ nr: o.length + 1, flaeche, port, etappe: FLAECHEN[flaeche].etappe, lage, mitte: m.map((q, i) => q + n[i] * auf), v, n, b, h, text });
  const ost = (z, s, port, lage) => {
    const h = lage === 'quer' ? B : A, b = lage === 'quer' ? A : B, d = P.richtung(s + h / 2), p = P.punkt(s + h / 2);
    neu('haus_ost', port, lage, [p[0], p[1], z], [-d.c, d.s, 0], [d.s, d.c, 0], b, h, `${Math.round(s * 100)} cm über der Dachrinne`);
  };
  const t = 10 * r;
  for (const [z, p] of [[-3.91, 2], [-1.95, 4]]) neu('flachdach', p, 'längs, 10° nach Westen geneigt', [-3.55, 5.68, z], [Math.cos(t), Math.sin(t), 0], [-Math.sin(t), Math.cos(t), 0], A, B, 'am Nordende, Trittstufe bleibt frei');
  for (const z of [-2.985, -1.845]) { const m = 0.14 + A / 2; neu('haus_west', 4, 'hochkant', [-2.87 + m * C, 5.57 + m * C, z], [C, C, 0], [-C, C, 0], B, A, 'nördlich der Tritte'); }
  if (variante === 'hoch') {
    for (const z of [-A - 0.02, 0, A + 0.02]) ost(z, 0.4, 1, 'quer');
    for (const z of [-0.43, 0.72]) ost(z, 1.72, 2, 'hochkant');
  } else {
    for (const z of [-0.18, 0.97]) ost(z, 1.3, 1, 'hochkant');
    for (const z of [-0.18, 0.97]) ost(z, 3.28, 2, 'hochkant');
  }
  const g = GARAGE, q = g.neigung * r, m = 0.3 + A / 2;
  for (const d of [-1.154, 0, 1.154]) neu('garage_west', 3, 'hochkant', [g.x - g.b / 2 + m * Math.cos(q), g.traufe + m * Math.sin(q), g.z + d], [Math.cos(q), Math.sin(q), 0], [-Math.sin(q), Math.cos(q), 0], B, A, '30 cm über dem Dachrand');
  return o;
}
export const ecken = (m) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [0, 1, 2].map((i) => m.mitte[i] + (i === 2 ? a * m.b / 2 : 0) + b * m.v[i] * m.h / 2));

// Ebenes Vieleck in Dreiecke zerlegen
export function dreiecke(poly) {
  const [a, b] = [poly[0], poly[1]];
  let n = [0, 0, 0];
  for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; n[0] += (p[1] - q[1]) * (p[2] + q[2]); n[1] += (p[2] - q[2]) * (p[0] + q[0]); n[2] += (p[0] - q[0]) * (p[1] + q[1]); }
  const l = Math.hypot(...n); n = n.map((x) => x / l);
  const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), u = [0, 1, 2].map((i) => (b[i] - a[i]) / d);
  const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
  const P = poly.map((p) => new Vector2(p.reduce((s, x, i) => s + (x - a[i]) * u[i], 0), p.reduce((s, x, i) => s + (x - a[i]) * v[i], 0)));
  return { n, tri: ShapeUtils.triangulateShape(P, []).map((t) => t.map((i) => poly[i])) };
}
