// Sonnenstand, Verschattung und Ertrag. Laeuft ohne Browser, siehe test/pruefen.mjs
import { bauwerk, nachbarn, baeume, module, ecken, dreiecke, MODUL } from './daten.js';

const r = Math.PI / 180;
export const BREITE = 52.3, LAENGE = 7.4;
// +x zeigt nach 119 Grad, -z nach 29 Grad
export const richtung = (az, h) => [Math.sin((az - 29) * r) * Math.cos(h * r), Math.sin(h * r), -Math.cos((az - 29) * r) * Math.cos(h * r)];

export function zeitzone(jahr, tag) { // 1 = Winterzeit, 2 = Sommerzeit (letzter Sonntag im Maerz bis Oktober)
  const so = (m) => { const d = new Date(Date.UTC(jahr, m + 1, 0)); d.setUTCDate(d.getUTCDate() - d.getUTCDay()); return (d - Date.UTC(jahr, 0, 0)) / 864e5; };
  return tag >= so(2) && tag < so(9) ? 2 : 1;
}
// Uhrzeit in Deutschland -> Azimut (0 = Nord, 90 = Ost) und Hoehe in Grad
export function sonnenstand(jahr, tag, stunde) {
  const g = (2 * Math.PI / 365.25) * (tag - 1 + (stunde - 12) / 24);
  const dek = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const w = ((stunde - zeitzone(jahr, tag)) * 60 + eqt + 4 * LAENGE) / 4 - 180, b = BREITE * r;
  const h = Math.asin(Math.sin(b) * Math.sin(dek) + Math.cos(b) * Math.cos(dek) * Math.cos(w * r));
  const az = Math.atan2(Math.sin(w * r), Math.cos(w * r) * Math.sin(b) - Math.tan(dek) * Math.cos(b)) / r + 180;
  return { az, h: h / r };
}

// Laubbaeume: April bis Oktober dicht, sonst kahl. Anteil der Sonne, der durchkommt (Annahme)
export const belaubt = (tag) => tag >= 105 && tag <= 310;
export const durchlass = (baum, tag) => (baum.spitz ? 0.15 : belaubt(tag) ? 0.15 : 0.6);

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export class Szene {
  constructor(variante) {
    this.variante = variante;
    this.module = module(variante);
    const polys = [...bauwerk(variante), ...nachbarn()].map((f) => f.poly).concat(this.module.map(ecken));
    this.tri = polys.flatMap((p) => dreiecke(p).tri).map(([a, b, c]) => {
      const m = [0, 1, 2].map((i) => (a[i] + b[i] + c[i]) / 3);
      return { a, e1: sub(b, a), e2: sub(c, a), m, R2: Math.max(...[a, b, c].map((p) => { const d = sub(p, m); return mal(d, d); })) };
    });
    for (const m of this.module) {
      m.punkte = [];
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
        const z = ((i + 0.5) / 4 - 0.5) * m.b, v = ((j + 0.5) / 3 - 0.5) * m.h;
        m.punkte.push([0, 1, 2].map((k) => m.mitte[k] + (k === 2 ? z : 0) + v * m.v[k] + 0.03 * m.n[k]));
      }
    }
    this.himmelSpeicher = {};
  }
  trifftHaus(p, d) {
    for (const t of this.tri) {
      const q = sub(t.m, p), l = mal(q, d);
      if (mal(q, q) - l * l > t.R2) continue;
      const h = kreuz(d, t.e2), a = mal(t.e1, h);
      if (Math.abs(a) < 1e-9) continue;
      const s = sub(p, t.a), u = mal(s, h) / a;
      if (u < 0 || u > 1) continue;
      const k = kreuz(s, t.e1), v = mal(d, k) / a;
      if (v < 0 || u + v > 1) continue;
      if (mal(t.e2, k) / a > 0.01) return true;
    }
    return false;
  }
  // Anteil des Sonnenlichts, der am Punkt ankommt (0 bis 1)
  licht(p, d, tag, mitBaeumen) {
    if (d[1] <= 0 || this.trifftHaus(p, d)) return 0;
    let t = 1;
    if (mitBaeumen) for (const b of baeume) {
      const o = sub(p, b.mitte), s = [b.radius, b.ry, b.radius];
      const O = o.map((x, i) => x / s[i]), D = d.map((x, i) => x / s[i]);
      const a = mal(D, D), h = mal(O, D), c = mal(O, O) - 1;
      if (c < 0 || (h < 0 && h * h > a * c)) t *= durchlass(b, tag);
    }
    return t;
  }
  anteil(m, d, tag, mitBaeumen) {
    if (mal(d, m.n) <= 0 || d[1] <= 0) return 0;
    return m.punkte.reduce((s, p) => s + this.licht(p, d, tag, mitBaeumen), 0) / m.punkte.length;
  }
  // Sichtbarer Himmel gegenueber einer freien waagerechten Flaeche
  himmel(m, tag, mitBaeumen) {
    const key = `${m.nr}|${belaubt(tag)}|${mitBaeumen}`;
    if (this.himmelSpeicher[key] === undefined) {
      let a = 0, b = 0;
      const P = [0, 4, 7, 11].map((i) => m.punkte[i]);
      for (let h = 5; h < 90; h += 10) for (let az = 0; az < 360; az += 15) {
        const d = richtung(az, h), w = Math.cos(h * r), q = mal(d, m.n);
        b += w * d[1];
        if (q > 0) a += w * q * P.reduce((s, p) => s + this.licht(p, d, tag, mitBaeumen), 0) / P.length;
      }
      this.himmelSpeicher[key] = a / b;
    }
    return this.himmelSpeicher[key];
  }
  // Leistung in Watt bei klarem Himmel
  leistung(m, jahr, tag, stunde, mitBaeumen) {
    const s = sonnenstand(jahr, tag, stunde);
    if (s.h <= 0.5) return { w: 0, anteil: 0 };
    const d = richtung(s.az, s.h), am = 1 / (Math.sin(s.h * r) + 0.50572 * (s.h + 6.07995) ** -1.6364);
    const D = 1353 * 0.7 ** (am ** 0.678), anteil = this.anteil(m, d, tag, mitBaeumen);
    const g = D * Math.max(0, mal(d, m.n)) * anteil + 0.12 * D * this.himmel(m, tag, mitBaeumen);
    return { w: MODUL.wp * g / 1000 * 0.88, anteil };
  }
  // Jahresertrag in kWh mit mittlerem Wetter (Monatswerte fuer NRW, grob) und Systemfaktor 0,78
  jahr(mitBaeumen) {
    const G = [20, 36, 76, 120, 152, 160, 157, 134, 91, 53, 24, 15], F = [.72, .64, .57, .52, .5, .52, .52, .52, .54, .6, .7, .76];
    const E = this.module.map(() => 0);
    for (let mo = 0; mo < 12; mo++) {
      const tag = Math.round(30.4 * mo + 15), B = E.map(() => 0);
      let frei = 0;
      for (let t = 4; t < 22; t += 0.5) {
        const s = sonnenstand(2027, tag, t);
        if (s.h < 2) continue;
        const d = richtung(s.az, s.h), I = Math.exp(-0.25 / d[1]);
        frei += I * d[1];
        this.module.forEach((m, i) => { const q = mal(d, m.n); if (q > 0) B[i] += I * q * this.anteil(m, d, tag, mitBaeumen); });
      }
      this.module.forEach((m, i) => { E[i] += G[mo] * ((1 - F[mo]) * B[i] / frei + F[mo] * this.himmel(m, tag, mitBaeumen)) * MODUL.wp / 1000 * 0.78; });
    }
    return E;
  }
}
