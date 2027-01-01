import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { BODEN, FLAECHEN, GARAGE, bauwerk, nachbarn, baeume, hecken, strassen, aufbauten, dreiecke } from './daten.js';
import { Szene, sonnenstand, richtung, belaubt } from './sonne.js';

const $ = (i) => document.getElementById(i), JAHR = 2027, V = (a) => new THREE.Vector3(...a);
const kw = (w) => (w / 1000).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const uhr = (t) => `${Math.floor(t)}:${String(Math.round((t % 1) * 60)).padStart(2, '0')}`;
const datum = (n) => new Date(JAHR, 0, n).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' });
const tagNr = (m, d) => Math.round((Date.UTC(JAHR, m - 1, d) - Date.UTC(JAHR, 0, 0)) / 864e5);
const heute = new Date(), Z = { tag: tagNr(6, 21), zeit: 14, variante: 'hoch', wahl: null, blick: 'west' };
const handy = matchMedia('(max-width:820px)').matches;

// ---- Bild ----
const bild = $('bild'), R = new THREE.WebGLRenderer({ antialias: true });
R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.shadowMap.autoUpdate = false;
R.toneMapping = THREE.ACESFilmicToneMapping;
bild.prepend(R.domElement);
const S = new THREE.Scene(), K = new THREE.PerspectiveCamera(42, 1, 0.5, 600), O = new OrbitControls(K, R.domElement);
O.maxPolarAngle = Math.PI * 0.495; O.minDistance = 6; O.maxDistance = 150;
S.fog = new THREE.Fog('#a9c6e0', 90, 260);
const himmel = new THREE.HemisphereLight('#dfeaff', '#8c8878', 1.2), licht = new THREE.DirectionalLight('#fff', 3);
licht.castShadow = true; licht.shadow.mapSize.setScalar(handy ? 2048 : 4096); licht.shadow.normalBias = 0.05; licht.shadow.bias = -0.0003;
Object.assign(licht.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 160 });
S.add(himmel, licht, licht.target); licht.target.position.set(-1, 2, -2);

const leinwand = (b, h, f) => { const c = document.createElement('canvas'); c.width = b; c.height = h; f(c.getContext('2d'), b, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
let saat = 7; const zufall = () => (saat = (saat * 16807) % 2147483647) / 2147483647;
const pfannen = leinwand(256, 256, (c, b, h) => { // 8 x 6 Pfannen je 2,4 m x 2 m
  for (let y = 0; y < 6; y++) for (let x = 0; x < 8; x++) { const l = 205 + zufall() * 50, X = x * b / 8, Y = y * h / 6; const g = c.createLinearGradient(X, 0, X + b / 8, 0); g.addColorStop(0, `rgb(${l * .72},${l * .72},${l * .72})`); g.addColorStop(.35, `rgb(${l},${l},${l})`); g.addColorStop(1, `rgb(${l * .86},${l * .86},${l * .86})`); c.fillStyle = g; c.fillRect(X, Y, b / 8 + 1, h / 6 + 1); c.fillStyle = '#0006'; c.fillRect(X, Y + h / 6 - 4, b / 8 + 1, 4); }
});
const steine = leinwand(256, 256, (c, b, h) => { c.fillStyle = '#d8d0c8'; c.fillRect(0, 0, b, h); for (let y = 0; y < 16; y++) for (let x = -1; x < 5; x++) { const l = 190 + zufall() * 65; c.fillStyle = `rgb(${l},${l * .95},${l * .93})`; c.fillRect(x * 51.2 + (y % 2) * 25.6 + 1, y * 16 + 1, 49, 14); } });
const rasen = leinwand(256, 256, (c, b, h) => { c.fillStyle = '#7b8f52'; c.fillRect(0, 0, b, h); for (let i = 0; i < 5000; i++) { c.fillStyle = `hsl(${75 + zufall() * 25} ${25 + zufall() * 15}% ${33 + zufall() * 16}%)`; c.fillRect(zufall() * b, zufall() * h, 2, 3); } }); rasen.repeat.set(90, 90);
const zellen = leinwand(128, 220, (c, b, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, b, h); c.strokeStyle = '#9fb0c6'; c.lineWidth = 1.5; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(i * b / 6, 0); c.lineTo(i * b / 6, h); c.stroke(); } for (let i = 1; i < 10; i++) { c.beginPath(); c.moveTo(0, i * h / 10); c.lineTo(b, i * h / 10); c.stroke(); } c.strokeStyle = '#111'; c.lineWidth = 5; c.strokeRect(0, 0, b, h); });
const zellenQuer = zellen.clone(); zellenQuer.center.set(.5, .5); zellenQuer.rotation = Math.PI / 2;
const loecher = (dichte) => leinwand(128, 128, (c, b, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, b, h); c.fillStyle = '#fff'; const n = dichte * 3200; for (let i = 0; i < n; i++) { c.beginPath(); c.arc(zufall() * b, zufall() * h, 1 + zufall() * 1.6, 0, 7); c.fill(); } });
const laubDicht = loecher(1), laubKahl = loecher(0.17); for (const t of [laubDicht, laubKahl]) t.repeat.set(7, 4);

// Flaechen zu einem Netz je Stoff und Farbe zusammenfassen, Textur in Metern entlang der Flaeche
function netz(flaechen, schatten = true) {
  const g = new THREE.Group(), T = {};
  for (const f of flaechen) (T[f.stoff + f.farbe] ??= []).push(f);
  for (const L of Object.values(T)) {
    const P = [], N = [], U = [], { stoff, farbe } = L[0];
    for (const f of L) {
      const { n, tri } = dreiecke(f.poly), oben = Math.abs(n[1]) > 0.98, q = oben ? V([1, 0, 0]) : new THREE.Vector3(0, 1, 0).cross(V(n)).normalize(), v = V(n).cross(q);
      for (const t of tri) for (const p of t) { P.push(...p); N.push(...n); U.push(V(p).dot(q) / 2.4, V(p).dot(v) / 2); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    const m = new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.9, side: THREE.DoubleSide, map: stoff === 'ziegel' || stoff === 'dach' ? pfannen : stoff === 'klinker' ? steine : null });
    const k = new THREE.Mesh(geo, m); k.castShadow = schatten; k.receiveShadow = true; g.add(k);
  }
  return g;
}
// ---- Umgebung ----
const boden = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.MeshStandardMaterial({ map: rasen, roughness: 1 }));
boden.rotation.x = -Math.PI / 2; boden.position.y = BODEN; boden.receiveShadow = true; S.add(boden, netz(nachbarn()));
const flach = (x0, z0, x1, z1, farbe, y = 0.02) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y, z1 - z0), new THREE.MeshStandardMaterial({ color: farbe, roughness: 1 })); m.position.set((x0 + x1) / 2, BODEN + y / 2, (z0 + z1) / 2); m.receiveShadow = true; S.add(m); };
for (const s of strassen) for (let i = 1; i < s.punkte.length; i++) {
  const [a, b] = [s.punkte[i - 1], s.punkte[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) + 1;
  for (const [w, y, f] of [[s.breite, .03, '#a7a39c'], [s.breite - 2.6, .05, '#6e6f74']]) { const m = new THREE.Mesh(new THREE.BoxGeometry(l, y, w), new THREE.MeshStandardMaterial({ color: f, roughness: 1 })); m.position.set((a[0] + b[0]) / 2, BODEN + y / 2, (a[1] + b[1]) / 2); m.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); m.receiveShadow = true; S.add(m); }
}
flach(-8.6, -4.4, -4.9, 13, '#9b8f88'); flach(-4.4, -10.2, 4.6, -5.5, '#a89c94', 0.5); flach(5.1, -3.6, 6.6, 13, '#9b8f88');
for (const h of hecken) { const [a, b] = [h.von, h.bis], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = new THREE.Mesh(new THREE.BoxGeometry(l, h.hoehe, 0.9), new THREE.MeshStandardMaterial({ color: h.farbe, roughness: 1 })); m.position.set((a[0] + b[0]) / 2, BODEN + h.hoehe / 2, (a[1] + b[1]) / 2); m.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); m.castShadow = m.receiveShadow = true; S.add(m); }
const wald = new THREE.Group(), kronen = []; S.add(wald);
for (const b of baeume) {
  const geo = b.spitz ? new THREE.ConeGeometry(1, 2, 18, 8) : new THREE.SphereGeometry(1, 28, 18), p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const s = b.ort[0] * 1.7 + b.ort[1]; v.multiplyScalar(0.97 + 0.07 * Math.sin(v.x * 7 + s) * Math.sin(v.y * 6 + s) + 0.05 * Math.sin(v.z * 11 + s * 2)); p.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: b.farbe, roughness: 1, side: THREE.DoubleSide, alphaTest: 0.5, alphaMap: laubDicht }));
  m.scale.set(b.radius, b.ry, b.radius); m.position.set(...b.mitte); m.castShadow = m.receiveShadow = true;
  const d = Math.min(0.35, b.radius * 0.07), st = new THREE.Mesh(new THREE.CylinderGeometry(d * 0.5, d, b.hoehe * 0.75, 8), new THREE.MeshStandardMaterial({ color: '#5a4a3c', roughness: 1 }));
  st.position.set(b.ort[0], BODEN + b.hoehe * 0.375, b.ort[1]); st.castShadow = true; kronen.push({ b, m }); wald.add(m, st);
}
// Nordpfeil am Boden, Sonne und Sonnenbahn
const nord = new THREE.Group(), nv = V(richtung(0, 0));
nord.add(new THREE.ArrowHelper(nv, new THREE.Vector3(), 3.4, '#ffffff', 1, 0.7));
const nText = new THREE.Sprite(new THREE.SpriteMaterial({ map: leinwand(64, 64, (c) => { c.fillStyle = '#fff'; c.font = '700 52px sans-serif'; c.textAlign = 'center'; c.fillText('N', 32, 50); }) })); nText.position.copy(nv).multiplyScalar(4.3).setY(0.3); nText.scale.setScalar(1.5); nord.add(nText); nord.position.set(11, BODEN + 0.3, 11.5); S.add(nord);
const MITTE = new THREE.Vector3(0, 2, -2), BAHN = 42;
const sonne = new THREE.Mesh(new THREE.SphereGeometry(1.5, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffd24a', fog: false, toneMapped: false })); S.add(sonne);
const bahn = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#ffd24a', fog: false, toneMapped: false })), stunden = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: '#ffd24a', size: 5, sizeAttenuation: false, fog: false, toneMapped: false })); S.add(bahn, stunden);

// ---- Haus und Module ----
let haus, sz, tafeln = [], kabel, E = {};
const lage = (m, n, v) => m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(v).cross(V(n)), V(v), V(n)));
function fenster(z, x, y, b, h, achse) { const g = new THREE.Group(); for (const [B, H, t, f, r] of [[b, h, .04, '#f4f4f2', .6], [b - .14, h - .14, .06, '#2c3a48', .15]]) g.add(new THREE.Mesh(new THREE.BoxGeometry(B, H, t), new THREE.MeshStandardMaterial({ color: f, roughness: r }))); g.position.set(x, y, z); if (achse === 'x') g.rotation.y = Math.PI / 2; haus.add(g); }
function bauen() {
  if (haus) { S.remove(haus); haus.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }); }
  sz = new Szene(Z.variante); E = {}; haus = netz(bauwerk(Z.variante)); tafeln = [];
  for (const a of aufbauten(Z.variante)) {
    const g = new THREE.Group(), teil = (b, h, t, f, r, k = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(b, h, t), new THREE.MeshStandardMaterial({ color: f, roughness: r, metalness: k })); m.position.z = t / 2; m.castShadow = m.receiveShadow = true; g.add(m); };
    if (a.art === 'fenster') { teil(a.b, a.h, .07, '#d9dbdd', .5); teil(a.b - .16, a.h - .16, .085, '#3d5468', .12); } else teil(a.b, a.h, .09, '#cfd2d4', .5, .3);
    g.position.set(...a.mitte); lage(g, a.n, a.v); haus.add(g);
  }
  // Fenster und Tueren aus dem 3D-Haus
  for (const [z, y, b, h] of [[.93, 1.45, .9, 1.16], [-1.14, 1.54, 1, 1.34], [-2.5, 4.46, .8, 1.34], [.5, 4.46, .8, 1.34]]) fenster(z, 4.62, y, b, h, 'x');
  for (const [z, y, b, h] of [[-2.98, 1.54, .76, 1.34], [-1.56, 1.54, .75, 1.34], [3.9, 1.54, 1, 1.34], [-3.59, 4.46, .8, 1.34], [-1.2, 4.46, .44, 1.34], [-.7, 4.46, .44, 1.34], [-.2, 4.46, .44, 1.34], [.3, 4.46, .44, 1.34]]) fenster(z, -4.48, y, b, h, 'x');
  for (const [x, y, b, h, z] of [[-3.5, 1.54, 1, 1.34, 4.88], [.91, 1.54, 1.4, 1.34, 5.51], [-1.81, 4.46, .8, 1.34, 4.88], [1.16, 4.46, 1.8, 1.34, 4.88], [.92, 7.4, 1, .9, 4.03], [-3.08, 1.16, .97, 2.1, -4.92], [.57, 1.16, 1.2, 2.1, -5.43], [3.17, 1.54, .5, 1.34, -4.92], [-.89, 4.46, .8, 1.34, -4.92]]) fenster(z, x, y, b, h, 'z');
  const tuer = (x, y, z, b, h, f, a) => { const m = new THREE.Mesh(new THREE.BoxGeometry(b, h, .06), new THREE.MeshStandardMaterial({ color: f, roughness: .7 })); m.position.set(x, y, z); if (a) m.rotation.y = Math.PI / 2; haus.add(m); };
  tuer(4.63, 1.05, -2.6, 1, 2.1, '#7a4a2e', 1); tuer(GARAGE.x, .45, GARAGE.z + GARAGE.l / 2 - .24, 2.4, 1.85, '#e4e2dc');
  for (const m of sz.module) {
    const quer = m.b > m.h, k = new THREE.Mesh(new THREE.BoxGeometry(m.b, m.h, .035), [0, 0, 0, 0, 1, 0].map((o) => new THREE.MeshStandardMaterial(o ? { map: quer ? zellenQuer : zellen, roughness: .25, metalness: .1 } : { color: '#15171b', roughness: .5 })));
    k.position.set(...m.mitte); lage(k, m.n, m.v); k.castShadow = k.receiveShadow = true; k.userData.m = m; haus.add(k); tafeln.push(k);
  }
  // Kabelwege, nur schematisch: Schornstein bzw. Garage in den Keller
  kabel = new THREE.Group(); const solix = [0.9, -1.7, -0.5];
  sz.module.forEach((m, i) => {
    const o = (i - 5) * 0.04, w = m.flaeche === 'garage_west' ? [[GARAGE.x, 2.6 + o, GARAGE.z], [GARAGE.x, 1 + o, -5], [-4.3, -1 + o, -4.6]] : [[1.83 + o, 10.15, -1.2], [1.83 + o, -1.5, -1.2]];
    const c = new THREE.CatmullRomCurve3([m.mitte, ...w, solix].map(V), false, 'catmullrom', 0.02);
    const t = new THREE.Mesh(new THREE.TubeGeometry(c, 60, .025, 5), new THREE.MeshBasicMaterial({ color: m.port === 3 ? '#ff8a3c' : '#ff4d4d', depthTest: false, transparent: true, toneMapped: false })); t.renderOrder = 5; t.userData.m = m; kabel.add(t);
  });
  const box = new THREE.Mesh(new THREE.BoxGeometry(.5, .8, .3), new THREE.MeshBasicMaterial({ color: '#ffffff', depthTest: false, transparent: true, toneMapped: false })); box.position.set(...solix); box.renderOrder = 6; kabel.add(box); haus.add(kabel); S.add(haus);
}
const aktiv = (m) => $(`e${m.etappe}`).checked;

// ---- Rechnen und anzeigen ----
let kurve = [], werte = [];
const skala = ['#10182b', '#1d4f9c', '#5fa8ff', '#dff0ff'].map((c) => new THREE.Color(c));
const ton = (x) => { const p = Math.min(0.999, Math.max(0, x)) * 3, i = Math.floor(p); return skala[i].clone().lerp(skala[i + 1], p - i); };
const neuZeichnen = () => { dreckig = true; }; let dreckig = true;
function tagRechnen() {
  const b = $('baum').checked, M = sz.module.filter(aktiv); kurve = [];
  for (let t = 4; t <= 22.01; t += 0.25) kurve.push([t, M.reduce((s, m) => s + sz.leistung(m, JAHR, Z.tag, t, b).w, 0)]);
  const P = [];
  const Q = []; for (let t = 0; t <= 24; t += 0.25) { const s = sonnenstand(JAHR, Z.tag, t); if (s.h > -1) { const p = V(richtung(s.az, s.h)).multiplyScalar(BAHN).add(MITTE); P.push(p); if (t % 1 === 0) Q.push(p); } }
  bahn.geometry.dispose(); bahn.geometry = new THREE.BufferGeometry().setFromPoints(P); stunden.geometry.dispose(); stunden.geometry = new THREE.BufferGeometry().setFromPoints(Q);
  for (const k of kronen) { const dicht = belaubt(Z.tag) || k.b.spitz; k.m.material.alphaMap = dicht ? laubDicht : laubKahl; k.m.material.color.set(dicht ? k.b.farbe : '#6b5c4c'); }
}
function jahrHolen() { const k = `${Z.variante}${$('baum').checked}`; return (E[k] ??= sz.jahr($('baum').checked)); }
function zeigen() {
  const b = $('baum').checked, s = sonnenstand(JAHR, Z.tag, Z.zeit), J = jahrHolen(), d = V(richtung(s.az, s.h));
  werte = sz.module.map((m) => sz.leistung(m, JAHR, Z.tag, Z.zeit, b));
  // Licht
  const hell = Math.max(0, Math.min(1, (s.h + 4) / 14)), warm = Math.max(0, 1 - Math.max(0, s.h) / 18);
  licht.position.copy(d).multiplyScalar(80).add(licht.target.position); licht.intensity = s.h > 0 ? 3.4 * Math.min(1, s.h / 8 + 0.15) : 0; licht.color.set('#fff6e8').lerp(new THREE.Color('#ff9a4a'), warm * 0.8);
  himmel.intensity = 0.3 + 1.5 * hell; const hf = new THREE.Color('#141c30').lerp(new THREE.Color('#9fc3e6'), hell).lerp(new THREE.Color('#e8b48a'), s.h > -4 && s.h < 12 ? 0.35 * warm : 0); S.background = hf; S.fog.color.copy(hf);
  sonne.position.copy(d).multiplyScalar(BAHN).add(MITTE); sonne.visible = s.h > -1; bahn.visible = stunden.visible = sonne.visible && Z.blick !== 'sonne'; if (Z.blick === 'sonne') sonne.visible = false;
  wald.visible = b; kabel.visible = $('kabel').checked;
  tafeln.forEach((t, i) => { t.visible = aktiv(t.userData.m); const o = t.material[4]; if ($('farbe').checked) { const c = ton(werte[i].w / 500); o.color.copy(c); o.emissive.copy(c).multiplyScalar(0.35); } else { o.color.set('#1b2740'); o.emissive.set(0); } if (Z.wahl === i + 1) o.emissive.set('#8a5a00'); });
  kabel.children.forEach((c) => { if (c.userData.m) c.visible = aktiv(c.userData.m); });
  R.shadowMap.needsUpdate = true;
  if (Z.blick === 'sonne') blicken('sonne');
  // Text
  const F = Object.fromEntries(Object.entries(FLAECHEN).map(([k, f]) => [k, { ...f, n: 0, w: 0, j: 0 }]));
  sz.module.forEach((m, i) => { const f = F[m.flaeche]; f.n++; f.w += werte[i].w; f.j += J[i]; });
  const A = Object.entries(F).filter(([, f]) => $(`e${f.etappe}`).checked), W = A.reduce((x, [, f]) => x + f.w, 0), N = A.reduce((x, [, f]) => x + f.n, 0), Jg = A.reduce((x, [, f]) => x + f.j, 0), rund = (x) => (Math.round(x / 10) * 10).toLocaleString('de-DE');
  $('jetzt').textContent = `${kw(W)} kW`;
  $('jetztText').textContent = s.h <= 0 ? 'Die Sonne ist unter dem Horizont.' : `bei klarem Himmel, von ${kw(N * 500)} kW Modulleistung`;
  $('zeitText').textContent = `${uhr(Z.zeit)} Uhr`; $('tagText').textContent = datum(Z.tag); $('zeit').value = Z.zeit; $('tag').value = Z.tag;
  $('stand').textContent = `${datum(Z.tag)}, ${uhr(Z.zeit)} Uhr · Sonne ${s.h > 0 ? `${Math.round(s.h)}° hoch im ${['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'][Math.round(s.az / 45) % 8]}` : 'untergegangen'}`;
  $('zeilen').innerHTML = A.map(([, f]) => `<tr><td>${f.name}</td><td>${f.n}</td><td>${kw(f.w)} kW</td><td>${rund(f.j)} kWh</td></tr>`).join('');
  $('summe').innerHTML = `<tr><td>Zusammen</td><td>${N}</td><td>${kw(W)} kW</td><td>${rund(Jg)} kWh</td></tr>`;
  const w = Z.wahl && sz.module[Z.wahl - 1], dabei = w && aktiv(w); $('wahl').hidden = !dabei;
  if (dabei) { const q = Z.wahl - 1; $('wahl').innerHTML = `<b>Modul ${w.nr}, ${FLAECHEN[w.flaeche].name}</b><br>${w.lage}, ${w.text}<br>Solix-Eingang ${w.port}, Etappe ${w.etappe}<br>jetzt ${Math.round(werte[q].w)} W, ${s.h > 0 ? `${Math.round(werte[q].anteil * 100)} % direkte Sonne, ` : ''}im Jahr etwa ${rund(J[q])} kWh`; }
  $('marken').innerHTML = A.map(([k, f]) => `<div data-f="${k}">${f.name} <b>${kw(f.w)} kW</b></div>`).join('');
  document.querySelectorAll('#knick button').forEach((x) => x.setAttribute('aria-pressed', x.dataset.v === Z.variante));
  document.querySelectorAll('#tage button[data-t]').forEach((x) => x.setAttribute('aria-pressed', +x.dataset.t === Z.tag));
  malen(); neuZeichnen();
}
function malen() {
  const e = $('kurve'), b = e.clientWidth || 300, h = 170, l = 34, u = 24, max = Math.max(3000, Math.ceil(Math.max(...kurve.map((k) => k[1])) / 1000) * 1000), X = (t) => l + (t - 4) / 18 * (b - l - 8), Y = (w) => h - u - w / max * (h - u - 12);
  const pf = kurve.map(([t, w], i) => `${i ? 'L' : 'M'}${X(t).toFixed(1)} ${Y(w).toFixed(1)}`).join(''), i = Math.round((Z.zeit - 4) * 4), p = kurve[i], kwh = kurve.reduce((s, k) => s + k[1] / 4000, 0), ueber = kurve.reduce((s, k) => s + Math.max(0, k[1] - 2500) / 4000, 0);
  let o = ''; for (let w = 0; w <= max; w += 1000) o += `<path d="M${l} ${Y(w)}H${b - 8}" stroke="var(--linie)"/><text x="${l - 8}" y="${Y(w) + 4}" text-anchor="end">${w / 1000}</text>`;
  for (const t of [6, 9, 12, 15, 18, 21]) o += `<text x="${X(t)}" y="${h - 5}" text-anchor="middle">${t} Uhr</text>`;
  o += `<path d="${pf}L${X(22)} ${Y(0)}L${X(4)} ${Y(0)}Z" fill="var(--sonne)" opacity=".18"/><path d="${pf}" fill="none" stroke="var(--sonne)" stroke-width="2"/><path d="M${l} ${Y(2500)}H${b - 8}" stroke="var(--ink)" stroke-dasharray="5 4"/><text x="${b - 8}" y="${Y(2500) - 5}" text-anchor="end">Solix 2,5 kW</text>`;
  if (p) o += `<path d="M${X(Z.zeit)} 8V${h - u}" stroke="var(--leise)"/><circle cx="${X(Z.zeit)}" cy="${Y(p[1])}" r="5" fill="var(--sonne)" stroke="var(--bg)" stroke-width="2"/>`;
  e.setAttribute('viewBox', `0 0 ${b} ${h}`); e.innerHTML = o;
  $('kurveText').textContent = `In kW am ${datum(Z.tag)}, zusammen ${kwh.toLocaleString('de-DE', { maximumFractionDigits: 1 })} kWh bei klarem Himmel.${ueber > 0.05 ? ` Was über 2,5 kW liegt (${ueber.toLocaleString('de-DE', { maximumFractionDigits: 1 })} kWh), muss in den Akku.` : ''} Tippe in die Kurve, um die Uhrzeit zu wählen.`;
}
// ---- Blick ----
const BLICKE = { west: ['Flachdach', [-17, 13, -9], [-2.5, 5, -3]], ost: ['Ostdach', [18, 15, -5], [2, 5, 0]], garage: ['Garage', [-15, 16, -11], [-6, 2, -8]], strasse: ['Straße', [12, 12, 26], [0, 4, 0]], oben: ['Von oben', [-1, 36, -2.4], [-1, 0, -3]], sonne: ['Aus Sicht der Sonne'] };
$('blick').innerHTML = Object.entries(BLICKE).map(([k, b]) => `<button data-b="${k}">${b[0]}</button>`).join('');
function blicken(k) {
  Z.blick = k; const eng = bild.clientWidth < bild.clientHeight * 1.1 ? 1.3 : 1;
  if (k === 'sonne') { const s = sonnenstand(JAHR, Z.tag, Z.zeit); K.fov = 18; O.target.set(-1.5, 3, -3); K.position.copy(V(richtung(s.az, Math.max(3, s.h)))).multiplyScalar(66 * eng).add(O.target); } else { K.fov = 42; const [, p, t] = BLICKE[k]; O.target.set(...t); K.position.set(...p).sub(O.target).multiplyScalar(eng).add(O.target); }
  K.updateProjectionMatrix(); O.update();
  document.querySelectorAll('#blick button').forEach((x) => x.setAttribute('aria-pressed', x.dataset.b === k)); neuZeichnen();
}
$('blick').onclick = (e) => { const k = e.target.dataset.b; if (k) { blicken(k); zeigen(); } };
O.addEventListener('start', () => { if (Z.blick === 'sonne') { Z.blick = ''; zeigen(); } document.querySelectorAll('#blick button').forEach((x) => x.setAttribute('aria-pressed', false)); });
O.addEventListener('change', neuZeichnen);
// ---- Bedienung ----
const TAGE = [['21. März', tagNr(3, 21)], ['21. Juni', tagNr(6, 21)], ['21. Dez.', tagNr(12, 21)], ['Heute', Math.min(365, tagNr(heute.getMonth() + 1, heute.getDate()))]];
$('tage').innerHTML = TAGE.map(([n, t]) => `<button data-t="${t}">${n}</button>`).join('') + '<button id="lauf">Tag abspielen</button>';
let uhrwerk = 0; const halt = () => { clearInterval(uhrwerk); uhrwerk = 0; $('lauf').textContent = 'Tag abspielen'; };
$('tage').onclick = (e) => {
  if (e.target.dataset.t) { Z.tag = +e.target.dataset.t; tagRechnen(); zeigen(); } else if (e.target.id === 'lauf') {
    if (uhrwerk) return halt();
    const auf = kurve.find((k) => k[1] > 0)?.[0] ?? 8, zu = kurve.findLast((k) => k[1] > 0)?.[0] ?? 17; Z.zeit = auf; $('lauf').textContent = 'Anhalten';
    uhrwerk = setInterval(() => { Z.zeit += 0.25; if (Z.zeit >= zu) halt(); zeigen(); }, 160);
  }
};
$('zeit').oninput = (e) => { halt(); Z.zeit = +e.target.value; zeigen(); };
$('tag').oninput = (e) => { Z.tag = +e.target.value; tagRechnen(); zeigen(); };
for (const i of ['e1', 'e2', 'baum']) $(i).onchange = () => { tagRechnen(); zeigen(); };
for (const i of ['farbe', 'kabel']) $(i).onchange = zeigen;
$('knick').onclick = (e) => { const v = e.target.dataset.v; if (v && v !== Z.variante) { Z.variante = v; Z.wahl = null; bauen(); tagRechnen(); zeigen(); } };
$('kurve').onclick = (e) => { const r = $('kurve').getBoundingClientRect(), t = 4 + (e.clientX - r.left - 34) / (r.width - 42) * 18; halt(); Z.zeit = Math.min(22, Math.max(4, Math.round(t * 4) / 4)); zeigen(); };
let ab; R.domElement.addEventListener('pointerdown', (e) => { ab = [e.clientX, e.clientY]; });
R.domElement.addEventListener('pointerup', (e) => {
  if (!ab || Math.hypot(e.clientX - ab[0], e.clientY - ab[1]) > 6) return;
  const r = R.domElement.getBoundingClientRect(), c = new THREE.Raycaster(); c.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), K);
  const t = c.intersectObjects(haus.children.filter((o) => o !== kabel && o.visible), true)[0]; Z.wahl = t?.object.userData.m?.nr ?? null; zeigen();
});
// ---- Bildschleife: nur zeichnen, wenn sich etwas geaendert hat ----
const ORT = { flachdach: [-3.6, 6.3, -4.4], haus_west: [-2, 7.3, -1.6], haus_ost: [3.6, 7.4, 1.6], garage_west: [-7.6, 3.6, -9.8] };
function zeichnen() {
  requestAnimationFrame(zeichnen); if (!dreckig) return; dreckig = false; R.render(S, K);
  const b = bild.clientWidth, h = bild.clientHeight, belegt = [];
  for (const d of $('marken').children) { const p = V(ORT[d.dataset.f]).project(K); const n = V(sz.module.find((m) => m.flaeche === d.dataset.f).n), sicht = p.z < 1 && n.dot(K.position.clone().sub(V(ORT[d.dataset.f]))) > 0.5; let x = (p.x + 1) / 2 * b - d.offsetWidth / 2, y = (1 - p.y) / 2 * h - 34; for (const [X, Y, B] of belegt) if (Math.abs(y - Y) < 28 && x < X + B + 4 && X < x + d.offsetWidth + 4) y = Y - 30; const da = sicht && y > 44 && y < h - 96 && x > -20 && x < b - d.offsetWidth + 20; if (da) belegt.push([x, y, d.offsetWidth]); d.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; d.style.visibility = da ? '' : 'hidden'; }
}
const groesse = new ResizeObserver(() => { const b = bild.clientWidth, h = bild.clientHeight; R.setSize(b, h); K.aspect = b / h; K.updateProjectionMatrix(); malen(); neuZeichnen(); });
bauen(); tagRechnen(); blicken('west'); zeigen(); groesse.observe(bild); $('laden').remove(); zeichnen();
window.pv = { Z, zeigen, blicken, tagRechnen };
