// Sfondo: cielo, nuvole, colline, case di Modena; Gallucci, Taglio, Duomo e Ghirlandina.

import { assegnaX, B, disc, g, gable, GY, mix, mk, P, rng, W } from "./00-fondamenta.js";

// ---------------------------------------------------------------------
// Sfondo: cielo, nuvole, colline, città con i monumenti, pavimento
// ---------------------------------------------------------------------
const SKY_STOPS = [[0, '#3f9fe0'], [0.45, '#7cc6ef'], [0.75, '#bfe6f3'], [1, '#ffe3b8']];
function skyAt(t) {
  for (let i = 1; i < SKY_STOPS.length; i++) {
    if (t <= SKY_STOPS[i][0]) {
      const [t0, c0] = SKY_STOPS[i - 1], [t1, c1] = SKY_STOPS[i];
      return mix(c0, c1, (t - t0) / (t1 - t0));
    }
  }
  return SKY_STOPS[SKY_STOPS.length - 1][1];
}
export let SKY_TOP;
export function buildSky() {
  const [c, x] = mk(W, GY); assegnaX(x);
  // Gradient continuo riga per riga: niente bande/dither orizzontali tra cielo e ambiente.
  for (let y = 0; y < GY; y++) P(0, y, W, 1, skyAt((y + 0.5) / GY));
  assegnaX(g); return c;
}
export function buildClouds(cW, cS, seed = 0) {
  const L = 360, [c, x] = mk(L, 150); assegnaX(x);
  let defs = [[30, 34, 1], [130, 80, 0.75], [205, 26, 1.1], [290, 104, 0.85], [338, 58, 0.65]];
  if (seed) defs = [[10, 20, 1.4], [80, 44, 1.2], [150, 16, 1.5], [215, 50, 1.1], [280, 22, 1.4], [345, 40, 1.2]];
  const blobs = [[0, 0, 8], [9, -4, 10], [20, -1, 8], [-9, 2, 5], [28, 2, 5]];
  for (const [cx, cy, s] of defs) for (const dx of [0, -L, L]) {
    const bx = cx + dx, flat = Math.round(cy + 5 * s);
    for (const pass of [0, 1]) for (const [ox, oy, rr] of blobs) {
      const R = Math.max(2, Math.round(rr * s));
      const ccx = Math.round(bx + ox * s), ccy = Math.round(cy + oy * s) + (pass ? 0 : 2);
      for (let dy = -R; dy <= R; dy++) {
        const yy = ccy + dy; if (yy > flat + (pass ? 0 : 2)) continue;
        const hw = Math.floor(Math.sqrt(R * R - dy * dy) + 0.35);
        P(ccx - hw, yy, hw * 2 + 1, 1, pass ? cW : cS);
      }
    }
  }
  assegnaX(g); return c;
}
export function buildFar() {
  const L = 420, [c, x] = mk(L, GY); assegnaX(x);
  const TAU = Math.PI * 2;
  // Foschia trasparente che fonde il cielo con il profilo distante: nessuna fascia di colore netta.
  const haze = x.createLinearGradient(0, 132, 0, 238);
  haze.addColorStop(0, 'rgba(179,218,239,0)');
  haze.addColorStop(0.38, 'rgba(179,207,231,0.12)');
  haze.addColorStop(0.72, 'rgba(178,196,224,0.34)');
  haze.addColorStop(1, 'rgba(171,185,216,0.48)');
  x.fillStyle = haze; x.fillRect(0, 132, L, 106);
  // Colline lontane irregolari e sfumate, con più variazione verticale per evitare un orizzonte piatto.
  for (let i = 0; i < L; i++) {
    const a = Math.round(193 + 12 * Math.sin(TAU * i / L * 2 + 0.6) + 7 * Math.sin(TAU * i / L * 5 + 1.7) + 4 * Math.sin(TAU * i / L * 11));
    P(i, a, 1, GY - a, '#b9c2de'); P(i, a, 1, 1, '#ccd3e9');
  }
  for (let i = 0; i < L; i++) {
    const b = Math.round(218 + 8 * Math.sin(TAU * i / L * 3 + 2.2) + 4 * Math.sin(TAU * i / L * 7 + 0.3));
    P(i, b, 1, GY - b, '#abb7d5');
  }
  const r = rng(99); let px = 2;
  while (px < L - 30) {
    const w = 10 + Math.floor(r() * 18), h = 42 + Math.floor(r() * 32);
    P(px, GY - h, w, h, '#a0acce'); P(px, GY - h, w, 1, '#b5bfdb');
    px += w + Math.floor(r() * 3);
  }
  [[40, 96], [150, 86], [262, 106], [356, 92]].forEach(([tx, th]) => {
    P(tx, GY - th, 7, th, '#97a3c6'); gable(tx - 1, tx + 8, GY - th, GY - th - 10, '#97a3c6');
    P(tx + 2, GY - th + 6, 3, 5, '#8592b8');
  });
  assegnaX(g); return c;
}

// --- case di Modena con il portico ---
export const HPAL = [
  ['#e3a64a', '#f2c26f', '#b87d2d'], // ocra
  ['#f0c65c', '#f8dc8e', '#c69b37'], // giallo
  ['#df8a4d', '#eca674', '#b0652f'], // arancio
  ['#c9623f', '#dc7f5d', '#984429'], // rosso
  ['#e6a48c', '#f2c1ab', '#b77967'], // rosa
  ['#eedab2', '#f8ecd2', '#c6b18b']  // crema
];
// gatti seduti sui tetti: scelti con un calcolo sulla posizione, così il resto della scena non cambia
const CAT_COLS = [['#1e1e22', '#3a3a42'], ['#e08a3a', '#b8641e'], ['#8a8a94', '#6a6a74'], ['#f2f0ea', '#c8c4bc'], ['#5a4030', '#3a2a20']];
export function catHash(a, b) { let h = (a * 73856093) ^ (b * 19349663); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export function roofCat(x, yb, n, mini) {
  const [c, d] = CAT_COLS[Math.floor(catHash(n, 7) * CAT_COLS.length)], dir = catHash(n, 3) < 0.5 ? 1 : -1;
  const Q = (dx, dy, w, h, col) => P(dir > 0 ? x + dx : x + 7 - dx - w, yb + dy, w, h, col);
  if (mini) { Q(1, -5, 3, 2, c); Q(1, -6, 1, 1, c); Q(3, -6, 1, 1, c); Q(0, -3, 4, 3, c); Q(4, -2, 1, 2, c); Q(5, -4, 1, 2, c); return; }
  Q(1, -9, 4, 3, c); Q(1, -10, 1, 1, c); Q(4, -10, 1, 1, c); Q(3, -8, 1, 1, '#c8e05a');
  Q(1, -6, 4, 2, c); Q(0, -4, 6, 4, c); Q(1, -3, 1, 3, d); Q(4, -3, 1, 3, d);
  Q(6, -2, 1, 2, c); Q(7, -5, 1, 3, c); Q(6, -6, 1, 1, c);
}
export function house(x0, w, h, pal, r, o = {}) {
  const [base, light, dark] = pal, top = B - h;
  P(x0 - 1, top - 3, w + 2, 3, '#a5452b');
  for (let i = 0; i < w + 2; i += 2) P(x0 - 1 + i, top - 3, 1, 1, '#c25a3a');
  P(x0 - 1, top - 1, w + 2, 1, '#6e2c1b');
  if (r() < 0.55) { const cx = x0 + 3 + Math.floor(r() * (w - 8)); P(cx, top - 8, 3, 5, '#9b4128'); P(cx - 1, top - 9, 5, 1, '#6e2c1b'); }
  if (w > 12 && catHash(x0, h) < 0.08) roofCat(x0 + 3 + Math.floor(catHash(h, x0) * (w - 10)), top - 3, x0 + h, true);
  P(x0, top, w, h, base); P(x0, top, 1, h, light); P(x0 + w - 1, top, 1, h, dark);
  const PH = 17, pt = B - PH;
  P(x0, pt - 1, w, 1, light);
  const n = Math.max(1, Math.round(w / 13)), bay = w / n;
  for (let i = 0; i < n; i++) {
    const ax = Math.round(x0 + i * bay) + 2, aw = Math.round(x0 + (i + 1) * bay) - 1 - ax;
    P(ax, pt + 3, aw, PH - 3, '#4b3226'); P(ax + 1, pt + 2, aw - 2, 1, '#4b3226'); P(ax + 2, pt + 1, aw - 4, 1, '#4b3226');
    if (o.lit || r() < 0.45) { P(ax + 2, pt + 7, aw - 4, PH - 9, '#e7b45a'); P(ax + 2, pt + 7, aw - 4, 1, '#f6d48a'); }
    P(ax, B - 2, aw, 2, '#3a271d');
    if (o.signs) { const sc = ['#2f6e8e', '#8e2f3c', '#3c7a3a', '#2b2b2b'][Math.floor(r() * 4)]; P(ax + 1, pt - 5, aw - 2, 3, sc); P(ax + 2, pt - 4, aw - 4, 1, '#f3e6c4'); }
  }
  const floors = Math.floor((h - PH - 6) / 12);
  const nw = Math.max(1, Math.floor((w - 4) / 9)), sp = (w - nw * 5) / (nw + 1);
  for (let f = 0; f < floors; f++) {
    const wy = pt - 5 - (f + 1) * 12 + 3;
    for (let k = 0; k < nw; k++) {
      const wx = Math.round(x0 + sp + k * (5 + sp));
      if (r() < 0.35) {
        P(wx, wy, 5, 8, '#3f7346'); P(wx + 2, wy, 1, 8, '#2e5634');
        for (let j = 1; j < 8; j += 2) P(wx, wy + j, 5, 1, '#356339');
      } else {
        P(wx + 1, wy, 3, 8, '#3a3442'); P(wx + 1, wy, 3, 1, '#6a6480');
        P(wx - 1, wy, 1, 8, '#3f7346'); P(wx + 5, wy, 1, 8, '#3f7346');
      }
      P(wx - 1, wy + 8, 7, 1, light);
      if (f === 0 && r() < (o.balconi || 0.3)) balcony(wx, wy);
    }
  }
  if (floors > 0 && r() < (o.flags || 0.22)) {
    const wy = pt - 5 - floors * 12 + 3;
    if (r() < 0.5) flagPole(x0 + w - 2, wy + 2);
    else banner(x0 + Math.round(w / 2) - 2, wy + 9);
  }
}

export function balcony(wx, wy) {
  const fl = ['#e8405a', '#ff8fb0', '#f5d142', '#ffffff', '#c03a8c'];
  for (let i = -2; i < 7; i++) { P(wx + i, wy + 7, 1, 1, i % 2 ? '#4f8a3a' : '#3d6e2c'); if ((i + wx) % 2 === 0) P(wx + i, wy + 6, 1, 1, fl[(i + 2 + wx) % fl.length]); }
  P(wx - 2, wy + 8, 9, 1, '#3a2a22');
  for (let i = -2; i < 7; i += 2) P(wx + i, wy + 9, 1, 2, '#3a2a22');
  P(wx - 2, wy + 11, 9, 1, '#3a2a22');
  P(wx - 3, wy + 9, 1, 1, '#ff8fb0'); P(wx + 7, wy + 10, 1, 1, '#e8405a');
}
function flagPole(x, y) {
  for (let i = 0; i < 6; i++) P(x + i, y - Math.floor(i / 2), 1, 1, '#5a4a3a');
  const fx = x + 5, fy = y - 9;
  P(fx, fy, 9, 3, '#ffd21f'); P(fx, fy + 3, 9, 3, '#1f4f9e');
  P(fx + 9, fy + 1, 1, 2, '#ffd21f'); P(fx + 9, fy + 4, 1, 2, '#1f4f9e');
}
function banner(x, y) {
  P(x - 1, y, 7, 1, '#5a4a3a');
  P(x, y + 1, 3, 9, '#ffd21f'); P(x + 3, y + 1, 2, 9, '#1f4f9e'); P(x + 1, y + 10, 3, 1, '#ffd21f'); P(x + 3, y + 10, 1, 1, '#1f4f9e');
}
export let SEASON = 1;
function tree(cx, h, rr, dark = '#3f7a35', light = '#5d9d45') {
  P(cx - 1, B - h, 3, h, '#6b4a2f');
  const cy = B - h - rr + 3;
  if (SEASON === 3) { // inverno: rami spogli
    for (let dy = -rr; dy <= rr; dy++) { const hw = Math.floor(Math.sqrt(rr * rr - dy * dy)); for (let dx = -hw; dx <= hw; dx++) if ((dx + dy) % 2 === 0 && (dx * 3 + dy * 7) % 5 !== 0) P(cx + dx, cy + dy, 1, 1, '#7a5c45'); }
    P(cx, cy - rr + 2, 1, rr + h - 2, '#6b4a2f'); return;
  }
  if (SEASON === 2) { dark = '#b4532a'; light = '#e39a3b'; }
  if (SEASON === 0) { dark = '#4f9a3e'; light = '#86cc62'; }
  disc(cx, cy, rr, dark); disc(cx - 2, cy - 2, rr - 2, light);
  P(cx - rr + 3, B - h - rr, 2, 1, SEASON === 2 ? '#f4c25a' : '#7fbf5f');
  if (SEASON === 0) for (let k = 0; k < rr * 2; k++) { const a = k * 2.4, d = (k * 7 % rr); P(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), 1, 1, k % 3 ? '#ffc4dc' : '#ffffff'); }
}
function lamp(x) { P(x, B - 22, 1, 22, '#2f2a26'); P(x - 1, B - 25, 3, 3, '#2f2a26'); P(x, B - 24, 1, 1, '#ffe89a'); }
export function lights(x0, x1, y) {
  for (let x = x0; x < x1; x++) {
    const u = ((x - x0) % 24) / 24, yy = y + Math.round(Math.sin(u * Math.PI) * 4);
    P(x, yy, 1, 1, '#4a3a2e');
    if ((x - x0) % 4 === 2) P(x, yy + 1, 1, 1, ['#ffe36b', '#ff8f6b', '#fff3c4'][(x >> 2) % 3]);
  }
}

// --- Via Emilia ---
export function viaemilia(x0) {
  const r = rng(51);
  house(x0, 40, 58, HPAL[0], r, { signs: true, lit: true, balconi: 0.6 });
  house(x0 + 40, 38, 52, HPAL[3], r, { signs: true, lit: true, flags: 1 });
  house(x0 + 78, 42, 60, HPAL[1], r, { signs: true, lit: true, balconi: 0.6 });
  P(x0 + 41, B - 24, 12, 6, '#3b2e24'); P(x0 + 42, B - 23, 10, 4, '#f4f0e6'); P(x0 + 43, B - 22, 8, 1, '#7d756a');
}
// --- Via Gallucci: locali, tavolini e lucine ---
export function gallucci(x0) {
  const r = rng(52);
  house(x0, 34, 54, HPAL[4], r, { lit: true, balconi: 0.7 });
  house(x0 + 34, 30, 48, HPAL[2], r, { lit: true, flags: 1 });
  house(x0 + 64, 36, 56, HPAL[5], r, { lit: true, balconi: 0.7 });
  lights(x0, x0 + 100, B - 34);
  for (const tx of [x0 + 8, x0 + 30, x0 + 52, x0 + 76, x0 + 92]) {
    P(tx - 5, B - 13, 11, 2, '#f3ead6'); P(tx - 4, B - 15, 9, 2, '#f3ead6'); P(tx, B - 11, 1, 6, '#5a4a3a');
    P(tx - 3, B - 5, 7, 1, '#6b4a2f'); P(tx - 3, B - 4, 1, 4, '#6b4a2f'); P(tx + 3, B - 4, 1, 4, '#6b4a2f');
    P(tx - 6, B - 6, 2, 6, '#8a5a3a'); P(tx + 5, B - 6, 2, 6, '#8a5a3a');
    P(tx - 1, B - 7, 1, 2, '#c84a6a'); P(tx + 1, B - 7, 1, 2, '#f2d45a');
  }
}
// --- Via Taglio: negozi e luci ---
export function taglio(x0) {
  const r = rng(53);
  house(x0, 36, 60, HPAL[1], r, { signs: true, lit: true, flags: 1 });
  house(x0 + 36, 30, 52, HPAL[4], r, { signs: true, lit: true, balconi: 0.6 });
  house(x0 + 66, 34, 58, HPAL[0], r, { signs: true, lit: true, balconi: 0.6 });
  lights(x0, x0 + 100, B - 46); lights(x0 + 6, x0 + 96, B - 30);
}
// --- Giardini Ducali ---
export function giardini(x0) {
  for (const [tx, h, rr] of [[10, 18, 11], [30, 22, 13], [104, 20, 12], [124, 17, 10]]) tree(x0 + tx, h, rr);
  const px = x0 + 46;
  P(px, B - 30, 40, 30, '#e9b9a1'); P(px + 12, B - 40, 16, 10, '#e9b9a1');
  P(px - 1, B - 32, 42, 2, '#f7ecdc'); P(px + 11, B - 42, 18, 2, '#f7ecdc'); P(px, B - 30, 1, 30, '#f6d0bd'); P(px + 39, B - 30, 1, 30, '#c4927c');
  for (let k = 0; k < 4; k++) { const wx = px + 4 + k * 9 + (k > 1 ? 4 : 0); P(wx, B - 24, 4, 9, '#3a3442'); P(wx - 1, B - 25, 6, 1, '#f7ecdc'); }
  P(px + 16, B - 37, 8, 4, '#3a3442');
  P(px + 17, B - 12, 6, 12, '#4b3226'); P(px + 18, B - 13, 4, 1, '#4b3226');
  for (let i = 0; i < 136; i += 3) P(x0 + i, B - 7, 1, 7, '#2f2a26');
  P(x0, B - 7, 136, 1, '#2f2a26');
}
// --- Statua di Pavarotti ---
export function pavarotti(x0) {
  const cx = x0 + 11, br = '#7a5a35', brD = '#5a3f22', brL = '#9c7a4a';
  P(cx - 5, B - 12, 11, 12, '#d8ccb4'); P(cx - 6, B - 13, 13, 2, '#f0e6d2');
  P(cx - 2, B - 18, 2, 6, brD); P(cx + 1, B - 18, 2, 6, brD);
  P(cx - 3, B - 25, 7, 8, br); P(cx - 2, B - 25, 2, 7, brL);
  P(cx - 8, B - 25, 5, 2, br); P(cx + 4, B - 25, 5, 2, br); P(cx - 9, B - 27, 2, 2, br); P(cx + 8, B - 27, 2, 2, br);
  P(cx - 2, B - 26, 5, 2, '#f2efe6'); P(cx - 2, B - 30, 5, 4, br); P(cx - 1, B - 28, 4, 2, brD);
}
// --- Parco Ferrari ---
export function parco(x0) {
  for (const [tx, h, rr] of [[8, 16, 10], [26, 22, 13], [50, 18, 11], [96, 20, 12], [114, 16, 9]]) tree(x0 + tx, h, rr, '#3c7333', '#5aa045');
  P(x0 + 58, B - 4, 34, 4, '#5b9fc4'); P(x0 + 60, B - 5, 30, 1, '#5b9fc4'); P(x0 + 64, B - 3, 8, 1, '#a8d8ee'); P(x0 + 78, B - 2, 6, 1, '#a8d8ee');
  P(x0 + 36, B - 6, 10, 2, '#7a5236'); P(x0 + 37, B - 4, 1, 4, '#4a3324'); P(x0 + 44, B - 4, 1, 4, '#4a3324'); P(x0 + 36, B - 9, 10, 1, '#7a5236');
  lamp(x0 + 2); lamp(x0 + 76); lamp(x0 + 122);
}
// --- Fabbrica Maserati ---

// --- Duomo (facciata + fianco con Porta Regia + abside) ---
export function duomo(x0) {
  const st = '#ece4d2', stL = '#f8f4ea', stD = '#cfc3ab', stDD = '#a0937b', dk = '#4a3c36', pk = '#e6d2c2', br = '#9c7b34', red = '#b9745c', roof = '#7d6f62';
  const F = 78;
  const topAt = i => i < 24 ? Math.round(B - 50 - i * 9 / 23) : i > 53 ? Math.round(B - 59 + (i - 54) * 9 / 23) : Math.round(B - 90 + Math.abs(i - 38.5) * 22 / 15);
  const arch = (ax, aw, top) => {
    P(ax, top + 3, 1, B - top - 3, stD); P(ax + aw - 1, top + 3, 1, B - top - 3, stD);
    P(ax + 1, top + 1, 1, 2, stD); P(ax + aw - 2, top + 1, 1, 2, stD); P(ax + 2, top, aw - 4, 1, stD);
  };
  // fianco (dietro): navata centrale alta + navata laterale
  const fx = x0 + F, FW = 92;
  P(fx, B - 66, FW, 66, stD); P(fx, B - 69, FW, 3, roof); P(fx, B - 69, FW, 1, '#5d5248');
  for (let i = 5; i < FW; i += 11) { P(fx + i, B - 63, 3, 7, dk); P(fx + i + 1, B - 64, 1, 1, dk); }
  P(fx, B - 51, FW, 51, st); P(fx, B - 54, FW, 3, roof); P(fx, B - 51, FW, 1, stDD);
  for (let y = B - 8; y > B - 46; y -= 7) P(fx, y, FW, 1, pk);
  for (let i = 0; i < FW - 4; i += 15) arch(fx + i + 1, 14, B - 34);
  P(fx, B - 44, FW, 1, stDD); P(fx, B - 35, FW, 1, stDD);
  for (let i = 3; i < FW - 5; i += 8) { P(fx + i, B - 42, 1, 6, dk); P(fx + i + 2, B - 42, 1, 6, dk); P(fx + i + 4, B - 42, 1, 6, dk); }
  const pr = fx + 44; // Porta Regia
  P(pr, B - 16, 10, 16, dk); P(pr + 1, B - 17, 8, 1, dk); P(pr + 2, B - 18, 6, 1, dk);
  P(pr - 4, B - 21, 2, 21, red); P(pr + 12, B - 21, 2, 21, red);
  gable(pr - 6, pr + 16, B - 21, B - 30, st); P(pr - 6, B - 21, 22, 1, stDD);
  P(fx + 12, B - 12, 6, 12, dk); P(fx + 13, B - 13, 4, 1, dk);
  // abside
  const ax = fx + FW;
  P(ax, B - 48, 14, 48, st); P(ax + 9, B - 48, 5, 48, stD); P(ax, B - 51, 14, 3, roof);
  for (let i = 1; i < 13; i += 4) P(ax + i, B - 40, 2, 10, stDD);
  // facciata
  for (let i = 0; i < F; i++) {
    const t = topAt(i);
    P(x0 + i, t, 1, B - t, st); P(x0 + i, t, 1, 1, stDD); P(x0 + i, t + 1, 1, 1, stL);
    if (i % 3 === 1) P(x0 + i, t + 3, 1, 1, stD);
  }
  for (let y = B - 8; y > B - 46; y -= 7) P(x0, y, F, 1, pk);
  for (const lx of [0, 23, 53, 76]) { const t = topAt(lx) + 2; P(x0 + lx, t, 2, B - t, stL); P(x0 + lx + 2, t, 1, B - t, stD); }
  arch(x0 + 4, 17, B - 34); arch(x0 + 57, 17, B - 34); arch(x0 + 27, 24, B - 34);
  P(x0 + 1, B - 44, F - 2, 1, stDD); P(x0 + 1, B - 35, F - 2, 1, stDD);
  for (const [sx, n] of [[4, 3], [27, 4], [57, 3]]) for (let k = 0; k < n; k++) {
    const tx = x0 + sx + k * 6; P(tx, B - 42, 1, 6, dk); P(tx + 2, B - 42, 1, 6, dk); P(tx + 4, B - 42, 1, 6, dk);
  }
  // rosone
  const rx = x0 + 39, ry = B - 62;
  disc(rx, ry, 9, stDD); disc(rx, ry, 8, dk); disc(rx, ry, 4, stD); disc(rx, ry, 3, dk);
  for (let a = 0; a < 12; a++) { const ang = a * Math.PI / 6; for (let rr = 4; rr <= 7; rr++) P(Math.round(rx + Math.cos(ang) * rr), Math.round(ry + Math.sin(ang) * rr), 1, 1, stD); }
  P(rx - 1, ry - 1, 2, 2, stL);
  // portale con protiro a due piani e leoni
  P(x0 + 33, B - 18, 12, 18, dk); P(x0 + 34, B - 19, 10, 1, dk); P(x0 + 35, B - 20, 8, 1, dk);
  P(x0 + 29, B - 23, 2, 18, stL); P(x0 + 47, B - 23, 2, 18, stL);
  P(x0 + 28, B - 5, 4, 5, red); P(x0 + 46, B - 5, 4, 5, red); P(x0 + 27, B - 6, 3, 2, red); P(x0 + 48, B - 6, 3, 2, red);
  P(x0 + 28, B - 25, 22, 2, stDD);
  P(x0 + 30, B - 31, 18, 6, st); P(x0 + 32, B - 30, 2, 4, dk); P(x0 + 36, B - 30, 2, 4, dk); P(x0 + 40, B - 30, 2, 4, dk); P(x0 + 44, B - 30, 2, 4, dk);
  gable(x0 + 28, x0 + 50, B - 31, B - 37, stD);
  // portali laterali
  P(x0 + 10, B - 12, 6, 12, dk); P(x0 + 11, B - 13, 4, 1, dk);
  P(x0 + 62, B - 12, 6, 12, dk); P(x0 + 63, B - 13, 4, 1, dk);
  // statua in cima e pinnacoli
  P(x0 + 38, B - 96, 3, 6, stD); P(x0 + 37, B - 94, 5, 1, stD);
  P(x0, B - 55, 2, 5, stD); P(x0 + 76, B - 55, 2, 5, stD);
}

// --- Ghirlandina ---
export function ghirlandina(x0) {   // la Ghirlandina, più fedele: blocchi di marmo, archetti pensili, bifore e trifore con le colonnine, torricella ottagonale, cuspide a spigoli
  const st = '#eee8da', stL = '#fbf8f0', stD = '#d2c7b2', stDD = '#a39780', dk = '#4a3d38', dk2 = '#6a5a50', br = '#a5803a';
  const sw = 20, sx = x0 + 3, cx = sx + 10, sTop = B - 132;
  P(sx, sTop, sw, B - sTop, st); P(sx, sTop, 2, B - sTop, stL);
  P(sx + sw - 4, sTop, 3, B - sTop, stD); P(sx + sw - 1, sTop, 1, B - sTop, stDD);
  P(sx + 3, sTop, 1, B - sTop, stL); P(sx + sw - 5, sTop, 1, B - sTop, stD);
  // filari di blocchi appena accennati
  for (let y = sTop + 3; y < B; y += 4) { P(sx + 4, y, sw - 9, 1, '#e6dfcf'); if ((y >> 2) % 2) P(sx + 9, y - 3, 1, 3, '#e6dfcf'); }
  // le cornici dei piani con gli archetti pensili sotto
  [B - 34, B - 60, B - 84, B - 108, sTop + 2].forEach(y => {
    P(sx - 1, y, sw + 2, 2, stDD); P(sx - 1, y - 1, sw + 2, 1, stL);
    for (let i = 1; i < sw - 1; i += 3) { P(sx + i, y + 2, 2, 1, stD); P(sx + i, y + 3, 1, 1, stD); }
  });
  const arco = (x, y, w, h) => { P(x, y + 1, w, h - 1, dk); P(x + (w > 2 ? 1 : 0), y, Math.max(1, w - 2), 1, dk); };
  arco(cx - 3, B - 15, 6, 15); P(cx - 2, B - 10, 4, 10, '#5a4030');   // il portale
  arco(cx - 1, B - 29, 2, 7);   // feritoia
  arco(cx - 1, B - 55, 2, 11);
  // bifore con la colonnina chiara
  arco(cx - 4, B - 80, 8, 13); P(cx, B - 79, 1, 12, stD); P(cx - 4, B - 80, 1, 1, st); P(cx + 3, B - 80, 1, 1, st);
  arco(cx - 7, B - 105, 6, 15); arco(cx + 1, B - 105, 6, 15); P(cx - 4, B - 104, 1, 14, stD); P(cx + 4, B - 104, 1, 14, stD);
  // trifore in cima al fusto
  for (const ax of [cx - 8, cx - 2, cx + 4]) arco(ax, B - 129, 4, 16);
  P(cx - 4, B - 128, 1, 15, stL); P(cx + 2, B - 128, 1, 15, stL);
  // terrazza con balaustra
  P(sx - 3, sTop - 2, sw + 6, 2, stDD);
  for (let i = 0; i < sw + 6; i += 2) P(sx - 3 + i, sTop - 5, 1, 3, stD);
  P(sx - 3, sTop - 6, sw + 6, 1, stDD);
  // guglie agli angoli
  [sx - 2, sx + sw - 1].forEach(px => {
    P(px, sTop - 18, 3, 12, st); P(px, sTop - 18, 1, 12, stL); P(px + 2, sTop - 18, 1, 12, stD);
    P(px, sTop - 21, 3, 3, stD); P(px + 1, sTop - 24, 1, 3, stDD);
  });
  // la torricella ottagonale: due facce in vista, bifore ad arco
  const bTop = sTop - 26;
  P(cx - 7, bTop, 14, 20, st); P(cx - 7, bTop, 3, 20, stL); P(cx + 4, bTop, 3, 20, stD); P(cx + 1, bTop, 1, 20, '#e2dac8');
  arco(cx - 5, bTop + 3, 3, 14); arco(cx + 2, bTop + 3, 3, 14); P(cx - 4, bTop + 9, 1, 1, stD);
  P(cx - 7, bTop + 18, 14, 2, stDD);
  // la "ghirlanda": balaustra con le pinnacoli agli spigoli
  P(cx - 9, bTop - 2, 18, 2, stDD);
  for (let i = 0; i < 18; i += 2) P(cx - 9 + i, bTop - 4, 1, 2, stD);
  P(cx - 9, bTop - 5, 18, 1, stDD);
  for (const px of [cx - 9, cx - 3, cx + 2, cx + 8]) { P(px, bTop - 10, 1, 5, px < cx ? stL : stD); P(px, bTop - 11, 1, 1, stDD); }
  // la cuspide ottagonale: facce in luce e in ombra separate dagli spigoli, due anelli
  const spBase = bTop - 5, spTop = spBase - 44;
  for (let y = spTop; y < spBase; y++) {
    const u = (y - spTop) / (spBase - spTop), hw = Math.max(1, Math.round(1 + u * 6));
    P(cx - hw, y, hw * 2, 1, st); P(cx - hw, y, Math.max(1, Math.round(hw * 0.45)), 1, stL); P(cx + Math.round(hw * 0.35), y, Math.max(1, Math.round(hw * 0.65)), 1, stD);
    if (hw > 2) { P(cx - Math.round(hw * 0.55), y, 1, 1, '#e2dac8'); P(cx + Math.round(hw * 0.35), y, 1, 1, stDD); }   // gli spigoli
  }
  for (const f of [0.42, 0.78]) { const y = Math.round(spTop + f * 44), hw = Math.round(1 + f * 6) + 1; P(cx - hw, y, hw * 2, 1, stDD); P(cx - hw, y - 1, hw * 2, 1, stL); }
  P(cx - 1, spTop + 26, 2, 3, dk2);
  P(cx - 1, spTop - 3, 2, 2, br); P(cx, spTop - 9, 1, 6, br); P(cx - 2, spTop - 7, 5, 1, br);
}

// Variabili di questo modulo che altri moduli devono poter assegnare (un import non si può riassegnare):
export const assegnaSEASON = (v) => (SEASON = v);

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaSfondoCieloECitta() {
  SKY_TOP = skyAt(0.5 / GY);
}
