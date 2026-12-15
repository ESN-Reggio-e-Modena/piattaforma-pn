// Sfondo: teatro, museo, stadio, strato di mezzo e terreno; scene che si disegnano solo quando servono.

import { assegnaX, B, disc, g, gable, GY, H, mk, P, rng } from "./00-fondamenta.js";
import {
  assegnaSEASON, balcony, buildClouds, buildFar, buildSky, duomo, gallucci, ghirlandina, giardini, house, HPAL,
  lights, parco, pavarotti, SEASON, taglio, viaemilia,
} from "./02-sfondo-cielo-e-citta.js";
import { RSstep } from "./04-rasterizzazione-e-duomo.js";

// --- Fabbrica Maserati con la torre di vetro ---
function maserati(x0) {
  const w = 120, top = B - 42;
  P(x0, top, w, 30, '#a8a49c');
  for (let i = 0; i < w; i += 2) P(x0 + i, top, 1, 30, '#bdb9b1');
  P(x0, top, w, 1, '#dcd9d2'); P(x0, top + 29, w, 1, '#77746e'); P(x0 + w - 3, top, 3, 30, '#8f8b84');
  P(x0, B - 12, w, 12, '#3f4a55');
  for (let i = 0; i < w; i += 15) P(x0 + 4 + i, B - 12, 3, 12, '#c9ccc9');
  P(x0, B - 12, w, 1, '#2a323a');
  for (let i = 0; i < w + 40; i += 4) P(x0 - 2 + i, B - 6, 1, 6, '#9aa0a3');
  P(x0 - 2, B - 6, w + 40, 1, '#9aa0a3');
  P(x0 - 8, B - 44, 1, 44, '#7d8285'); P(x0 - 8, B - 46, 5, 2, '#7d8285'); P(x0 - 4, B - 45, 2, 1, '#ffe89a');
  const tx = x0 + w + 12, tw = 26, th = 120;
  P(tx - 10, B - 94, 12, 94, '#b8bfc6'); P(tx - 10, B - 94, 12, 2, '#d9dee2');
  for (let y = B - 90; y < B; y += 6) P(tx - 9, y, 10, 1, '#9aa3ac');
  P(tx, B - th, tw, th, '#4f79a3');
  for (let i = 1; i < tw; i += 4) P(tx + i, B - th, 1, th, '#e3ebf2');
  for (let y = B - th + 4; y < B; y += 6) P(tx, y, tw, 1, '#3d6388');
  P(tx, B - th, 2, th, '#8fb0cc'); P(tx + tw - 3, B - th, 3, th, '#3a5c7e');
  P(tx + tw, B - 100, 6, 100, '#b8bfc6');
  P(tx + 2, B - th - 6, tw - 4, 6, '#9fb5c8'); P(tx + 1, B - th - 7, tw - 2, 1, '#d9dee2');
  P(tx + 5, B - th - 16, 1, 10, '#6b7075'); P(tx + 20, B - th - 16, 1, 10, '#6b7075'); P(tx + 5, B - th - 16, 16, 1, '#6b7075'); P(tx + 5, B - th - 11, 16, 1, '#6b7075');
  P(tx + 13, B - th - 30, 1, 14, '#6b7075'); P(tx + 14, B - th - 30, 5, 3, '#1f3f7a');
  P(tx + 8, B - 12, 10, 12, '#2a323a');
}

// --- Stazione di Modena ---
function stazione(x0) {
  // Stazione FS di Modena: facciata giallo-ocra, corpo centrale con orologio,
  // ali simmetriche, cornici e ingressi ad arco. Nessuna insegna sospesa.
  const base = '#d99a3d', light = '#f2c16b', hi = '#ffe0a0', dark = '#a96524';
  const win = '#34313a', glass = '#596b78', w = 150;
  P(x0, B - 48, w, 48, base); P(x0 - 2, B - 51, w + 4, 3, hi);
  P(x0, B - 48, 2, 48, light); P(x0 + w - 2, B - 48, 2, 48, dark);
  // piano superiore e marcapiano
  P(x0 + 4, B - 78, w - 8, 30, light); P(x0 + 3, B - 80, w - 6, 2, hi);
  P(x0 + 4, B - 49, w - 8, 2, dark);
  // avancorpo centrale sopraelevato
  P(x0 + 48, B - 102, 54, 54, base); P(x0 + 46, B - 105, 58, 3, hi);
  P(x0 + 53, B - 100, 44, 2, dark);
  P(x0 + 58, B - 112, 34, 9, light); P(x0 + 56, B - 114, 38, 2, hi);
  // orologio
  disc(x0 + 75, B - 91, 10, dark); disc(x0 + 75, B - 91, 8, '#f5e6bf');
  P(x0 + 75, B - 98, 1, 7, '#34251b'); P(x0 + 75, B - 91, 5, 1, '#34251b');
  // finestre del piano superiore
  for (let k = 0; k < 7; k++) {
    const wx = x0 + 8 + k * 19;
    P(wx, B - 72, 11, 16, dark); P(wx + 1, B - 71, 9, 13, glass);
    P(wx + 5, B - 71, 1, 13, '#d9d0b8'); P(wx - 2, B - 74, 15, 2, hi);
    P(wx - 1, B - 55, 13, 2, dark);
  }
  // ingressi ad arco al piano terra
  for (let k = 0; k < 5; k++) {
    const ax = x0 + 8 + k * 28;
    P(ax, B - 34, 17, 34, dark); P(ax + 2, B - 31, 13, 31, win);
    disc(ax + 8, B - 31, 7, base); P(ax + 2, B - 31, 13, 10, win);
    P(ax + 7, B - 22, 2, 22, '#81716a');
    P(ax - 2, B - 36, 21, 2, hi);
  }
  // zoccolo, lesene e dettagli architettonici
  P(x0 + 2, B - 3, w - 4, 3, dark);
  for (let k = 0; k < 6; k++) P(x0 + 3 + k * 28, B - 48, 2, 48, hi);
  P(x0 + 45, B - 48, 3, 48, dark); P(x0 + 102, B - 48, 3, 48, dark);
  // pennone e piccola bandiera italiana
  P(x0 + 75, B - 114, 1, 12, '#4b4b4b');
  P(x0 + 76, B - 113, 8, 4, '#ffffff');
  P(x0 + 76, B - 113, 3, 4, '#2f8b57'); P(x0 + 82, B - 113, 2, 4, '#c83b32');
}

// --- Trattoria ---
function trattoria(x0) {
  P(x0 - 1, B - 49, 46, 3, '#a5452b'); P(x0 - 1, B - 47, 46, 1, '#6e2c1b');
  P(x0, B - 46, 44, 46, '#d98a52'); P(x0, B - 46, 1, 46, '#e9a576'); P(x0 + 43, B - 46, 1, 46, '#ad6a3a');
  for (let k = 0; k < 3; k++) { const wx = x0 + 6 + k * 12; P(wx + 1, B - 42, 3, 8, '#3a3442'); P(wx, B - 42, 1, 8, '#3f7346'); P(wx + 4, B - 42, 1, 8, '#3f7346'); balcony(wx, B - 42); }
  P(x0 + 6, B - 30, 32, 8, '#6b4226'); P(x0 + 7, B - 29, 30, 6, '#8a5a32');
  for (let i = 9; i < 35; i += 3) P(x0 + i, B - 27, 2, 2, '#f3e2b8');
  P(x0 + 6, B - 20, 10, 20, '#5a3a24'); P(x0 + 7, B - 19, 8, 12, '#ffd98a');
  P(x0 + 22, B - 18, 16, 12, '#ffd98a'); P(x0 + 21, B - 19, 18, 1, '#5a3a24'); P(x0 + 29, B - 18, 1, 12, '#5a3a24');
  P(x0 + 44, B - 26, 28, 2, '#6b4a2f'); P(x0 + 45, B - 24, 1, 24, '#6b4a2f'); P(x0 + 70, B - 24, 1, 24, '#6b4a2f');
  for (let i = 44; i < 72; i++) { if (i % 2) P(x0 + i, B - 28, 1, 2, '#3f7a35'); if (i % 5 === 0) P(x0 + i, B - 24, 1, 3, '#4f8a3a'); if (i % 9 === 0) P(x0 + i, B - 22, 2, 2, '#6b2a6b'); }
  for (const tx of [x0 + 52, x0 + 63]) {
    P(tx - 4, B - 9, 9, 2, '#ffffff'); for (let i = -4; i < 5; i += 2) P(tx + i, B - 9, 1, 1, '#d23a2a'); P(tx - 4, B - 7, 9, 1, '#d23a2a');
    P(tx - 3, B - 6, 1, 6, '#6b4a2f'); P(tx + 3, B - 6, 1, 6, '#6b4a2f');
    P(tx - 1, B - 11, 1, 2, '#7a1a2a'); P(tx + 1, B - 11, 1, 2, '#e8e0cc');
  }
  lights(x0 + 44, x0 + 72, B - 32);
}


// --- Ghirlandina ---

// --- Palazzo Comunale e Torre dell'Orologio (Piazza Grande) ---
function comunale(x0) {
  const base = '#dc955f', light = '#eaae7f', dark = '#b06d40', trim = '#f3e2c6', dk = '#4b3226', win = '#3a3442';
  const w = 58, h = 50, top = B - h;
  P(x0 - 1, top - 3, w + 2, 3, '#a5452b');
  for (let i = 0; i < w + 2; i += 2) P(x0 - 1 + i, top - 3, 1, 1, '#c25a3a');
  P(x0 - 1, top - 1, w + 2, 1, '#6e2c1b');
  P(x0, top, w, h, base); P(x0, top, 1, h, light); P(x0 + w - 1, top, 1, h, dark);
  const PH = 20, pt = B - PH;
  P(x0, pt - 2, w, 2, trim);
  P(x0, pt, 3, PH, trim);
  for (let i = 0; i < 5; i++) {
    const ax = x0 + 3 + i * 11;
    P(ax, pt + 4, 8, PH - 4, dk); P(ax + 1, pt + 2, 6, 2, dk); P(ax + 2, pt + 1, 4, 1, dk);
    P(ax + 8, pt + 1, 3, PH - 1, trim);
  }
  for (let f = 0; f < 2; f++) for (let k = 0; k < 5; k++) {
    const wx = x0 + 5 + k * 11, wy = pt - 13 - f * 13;
    P(wx - 1, wy - 1, 6, 9, trim); P(wx, wy + 1, 4, 6, win); P(wx + 1, wy, 2, 1, win);
  }
  const tx = x0 + w, tw = 16, th = 100, tt = B - th;
  P(tx, tt, tw, th, '#c97a4b'); P(tx, tt, 1, th, '#dd9367'); P(tx + tw - 2, tt, 2, th, '#9e5732');
  [B - 50, B - 72].forEach(y => P(tx - 1, y, tw + 2, 2, trim));
  P(tx + 6, B - 66, 4, 8, win); P(tx + 6, B - 44, 3, 6, win);
  disc(tx + 8, tt + 22, 5, trim); disc(tx + 8, tt + 22, 4, '#fbf6ea');
  P(tx + 8, tt + 19, 1, 4, '#2a1a12'); P(tx + 8, tt + 22, 3, 1, '#2a1a12');
  P(tx + 5, tt + 5, 6, 8, dk); P(tx + 6, tt + 4, 4, 1, dk);
  P(tx - 1, tt, tw + 2, 2, trim);
  P(tx + 3, tt - 7, 10, 7, '#c97a4b'); P(tx + 6, tt - 6, 4, 5, dk);
  gable(tx + 1, tx + 15, tt - 7, tt - 15, '#8c3f24');
  P(tx + 7, tt - 19, 2, 4, '#9c7b34');
}

// --- Teatro Comunale ---
function teatro(x0) {
  const w = 64, h = 54, top = B - h;
  const base = '#ecd08f', light = '#f7e3b2', dark = '#c3a464', trim = '#faf2e0', dk = '#4b3226', win = '#3a3442';
  P(x0 + 2, top - 8, w - 4, 6, base); P(x0 + 2, top - 8, w - 4, 1, trim);
  for (let i = x0 + 3; i < x0 + w - 3; i += 2) P(i, top - 6, 1, 3, trim);
  P(x0 + 20, top - 15, 24, 8, base); P(x0 + 20, top - 15, 24, 1, trim); P(x0 + 23, top - 12, 18, 2, dark);
  P(x0 - 1, top - 2, w + 2, 2, trim); P(x0 - 1, top - 3, w + 2, 1, dark);
  P(x0, top, w, h, base); P(x0, top, 1, h, light); P(x0 + w - 1, top, 1, h, dark);
  for (let y = B - 22; y < B; y += 3) P(x0, y, w, 1, dark);
  P(x0, B - 23, w, 2, trim);
  for (let i = 0; i < 5; i++) {
    const ax = x0 + 4 + i * 12;
    P(ax, B - 15, 8, 15, dk); P(ax + 1, B - 16, 6, 1, dk); P(ax + 2, B - 17, 4, 1, dk);
  }
  for (let i = 0; i < 5; i++) {
    const wx = x0 + 8 + i * 11;
    P(wx, B - 40, 4, 13, win); P(wx - 1, B - 41, 6, 1, trim); P(wx, B - 42, 4, 1, trim);
  }
  for (let i = 0; i < 6; i++) { const cx = x0 + 3 + i * 11; P(cx, B - 44, 2, 21, trim); P(cx - 1, B - 45, 4, 1, trim); }
  P(x0, B - 48, w, 3, trim); P(x0, B - 45, w, 1, dark);
}

// --- Palazzo Ducale ---
function ducale(x0) {
  const base = '#e2ad6c', light = '#efc590', dark = '#b5824a', trim = '#f6e9d1';
  const w = 156;
  const part = (x, ww, h) => {
    P(x, B - h, ww, h, base); P(x, B - h, 1, h, light); P(x + ww - 1, B - h, 1, h, dark);
    P(x - 1, B - h - 2, ww + 2, 2, trim); P(x - 1, B - h, ww + 2, 1, dark);
  };
  const win = (wx, wy) => {
    P(wx - 1, wy - 2, 5, 1, trim); P(wx, wy, 3, 6, '#3c3540'); P(wx, wy, 3, 1, '#5b5468'); P(wx - 1, wy + 6, 5, 1, trim);
  };
  const balus = (x, ww, y) => { P(x, y - 4, ww, 1, trim); for (let i = x; i < x + ww; i += 2) P(i, y - 3, 1, 3, trim); };
  part(x0, w, 62);
  part(x0, 22, 80);
  part(x0 + w - 22, 22, 80);
  part(x0 + 60, 36, 90);
  P(x0, B - 14, w, 14, '#e9c48f');
  for (let y = B - 13; y < B; y += 3) P(x0, y, w, 1, '#c99b60');
  P(x0, B - 15, w, 1, trim);
  for (const wy of [B - 26, B - 40, B - 54]) for (let wx = x0 + 4; wx < x0 + w - 4; wx += 8) {
    if (wx > x0 + 57 && wx < x0 + 97) continue;
    win(wx, wy);
  }
  for (const tx of [x0, x0 + w - 22]) for (let k = 0; k < 2; k++) win(tx + 6 + k * 8, B - 70);
  for (const wy of [B - 26, B - 40, B - 54, B - 68, B - 82]) for (let k = 0; k < 3; k++) win(x0 + 67 + k * 10, wy);
  P(x0 + 73, B - 14, 10, 14, '#4b3226'); P(x0 + 74, B - 15, 8, 1, '#4b3226'); P(x0 + 75, B - 16, 6, 1, '#4b3226');
  P(x0 + 71, B - 19, 14, 2, trim);
  balus(x0 + 60, 36, B - 92); balus(x0, 22, B - 82); balus(x0 + w - 22, 22, B - 82);
  for (let i = 0; i < 5; i++) { const sx = x0 + 63 + i * 7; P(sx, B - 100, 2, 4, trim); P(sx, B - 101, 2, 1, '#d9ccb8'); }
  for (const tx of [x0 + 4, x0 + 16, x0 + w - 18, x0 + w - 6]) P(tx, B - 89, 2, 3, trim);
}

// --- Museo Enzo Ferrari (casa natale + tetto giallo) ---
function mef(x0) {
  const hw = 34, hh = 40;
  P(x0 - 1, B - hh - 3, hw + 2, 3, '#a5452b'); P(x0 - 1, B - hh - 1, hw + 2, 1, '#6e2c1b');
  P(x0, B - hh, hw, hh, '#e6c9a6'); P(x0, B - hh, 1, hh, '#f2dcc0'); P(x0 + hw - 1, B - hh, 1, hh, '#bf9f7b');
  for (let f = 0; f < 2; f++) for (let k = 0; k < 3; k++) {
    const wx = x0 + 5 + k * 10, wy = B - 34 + f * 13;
    P(wx + 1, wy, 3, 7, '#3a3442'); P(wx, wy, 1, 7, '#3f7346'); P(wx + 4, wy, 1, 7, '#3f7346');
  }
  P(x0 + 15, B - 9, 5, 9, '#6b4a33');
  const sx = x0 + 40, sw = 86;
  const topAt = i => Math.round(B - 5 - 31 * (1 - (1 - i / (sw - 1)) ** 2));
  for (let i = 0; i < sw; i++) {
    const t = topAt(i);
    if (t + 6 < B) P(sx + i, t + 6, 1, B - t - 6, (i % 7 === 3) ? '#5f8597' : '#9fc3d3');
    P(sx + i, t, 1, 6, '#f2c10f'); P(sx + i, t, 1, 1, '#ffde59'); P(sx + i, t + 5, 1, 1, '#b88a06');
  }
  for (let i = 3; i < sw - 6; i += 7) for (let j = 0; j < 4; j++) { const t = topAt(i + j); P(sx + i + j, t + 2, 1, 2, '#8a6604'); }
  for (let k = 0; k < 5; k++) { const gx = sx + 22 + k * 13; P(gx, B - 6, 1, 1, '#e2f1f6'); P(gx + 1, B - 7, 1, 1, '#e2f1f6'); }
  P(sx, B - 1, sw, 1, '#4c5a62');
}

// --- Stadio Braglia (casa dei canarini) ---
function braglia(x0) {
  const w = 112, h = 30, c1 = '#b9b2a8', c2 = '#9d968c', c3 = '#d6d0c6', dk = '#57524c';
  P(x0 - 2, B - h - 4, w + 4, 3, '#7f7972'); P(x0 - 2, B - h - 1, w + 4, 1, '#5f5a54');
  P(x0, B - h, w, h, c1); P(x0, B - h, w, 2, c3);
  for (let i = 4; i < w; i += 8) P(x0 + i, B - h + 2, 1, h - 2, c2);
  for (let i = 0; i < w; i += 8) P(x0 + i, B - h + 7, 8, 3, (i / 8) % 2 ? '#1f4f9e' : '#ffd21f');
  for (let i = 6; i < w - 6; i += 16) { P(x0 + i, B - 10, 6, 10, dk); P(x0 + i + 1, B - 11, 4, 1, dk); }
  for (const px of [x0 + 6, x0 + w - 8]) {
    P(px, B - h - 50, 2, 50, '#6f6a64'); P(px - 4, B - h - 58, 10, 8, '#4d4944');
    for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) P(px - 3 + a * 2, B - h - 57 + b * 2 + 1, 1, 1, '#fff7cf');
  }
  for (const fx of [x0 + 30, x0 + 56, x0 + 82]) {
    P(fx, B - h - 11, 1, 7, '#5f5a54'); P(fx + 1, B - h - 11, 4, 2, '#ffd21f'); P(fx + 1, B - h - 9, 4, 1, '#1f4f9e');
  }
}

let LANDMARKS;
export const MARKS = [];
export let GHIRLA_X = 0;
export function snowCap(c, depth) {
  if (c.lazy) { c.post.push(cv => snowCap(cv, depth)); return c; }
  const x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height), a = d.data, w = c.width;
  for (let i = 0; i < w; i++) {
    let prev = false;
    for (let y = 0; y < c.height; y++) {
      const on = a[(y * w + i) * 4 + 3] > 0;
      if (on && !prev) for (let k = 0; k < depth; k++) { const yy = y + k - 1; if (yy < 0) continue; const j = (yy * w + i) * 4; a[j] = 246; a[j + 1] = 250; a[j + 2] = 255; a[j + 3] = 255; }
      prev = on;
    }
  }
  x.putImageData(d, 0, 0);
}
const REGIONS = [];
let MID_PRE = null;
function regionStyle(p) { const L = MIDL; p = ((p % L) + L) % L; for (const r of REGIONS) if (p >= r.a && p < r.b) return r.style; return 'marmo'; }
function buildMid() {
  const r = rng(2026);
  const seq = ['H', 'H', 'viaemilia', 'H', 'duomo', 'H', 'comunale', 'H', 'gallucci', 'H', 'teatro', 'H',
               'ducale', 'giardini', 'H', 'taglio', 'H', 'stazione', 'H', 'mef', 'H', 'parco', 'H',
               'maserati', 'H', 'H', 'braglia', 'H'];
  let curStyle = LANDMARKS[seq.filter(q => q !== 'H').pop()].style;
  let lastPal = -1;
  const items = seq.map(s => {
    if (s !== 'H') return { t: s, w: LANDMARKS[s].w + 12 };
    let p; do { p = Math.floor(r() * HPAL.length); } while (p === lastPal); lastPal = p;
    return { t: 'H', w: 26 + Math.floor(r() * 18), h: 44 + Math.floor(r() * 19), pal: HPAL[p] };
  });
  const L = items.reduce((a, b) => a + b.w, 0);
  const [c, x] = mk(L, GY); assegnaX(x);
  let cx = 0;
  items.forEach(it => {
    if (it.t !== 'H') curStyle = LANDMARKS[it.t].style;
    if (SEASON === 1) REGIONS.push({ a: cx, b: cx + it.w, style: curStyle });
    if (it.t === 'H') house(cx, it.w, it.h, it.pal, r);
    else {
      const lm = LANDMARKS[it.t];
      lm.draw(cx + 6);
      if (SEASON === 1) MARKS.push({ name: lm.name, cx: cx + it.w / 2, shown: false });
      if (it.t === 'duomo') GHIRLA_X = cx + 6 + 199;
    }
    cx += it.w;
  });
  if (SEASON === 1) { const [cc, xx] = mk(L, GY); xx.drawImage(c, 0, 0); MID_PRE = cc; }
  x.globalCompositeOperation = 'source-atop';
  x.fillStyle = 'rgba(255,238,210,0.14)'; x.fillRect(0, 0, L, GY);
  x.globalCompositeOperation = 'source-over';
  assegnaX(g); return c;
}
export const GROUND_BOTTOM = '#6f6150';
function buildGround() {
  const TW = 32, TH = H - GY, [c, x] = mk(TW, TH); assegnaX(x);
  P(0, 0, TW, 1, '#4e3d31'); P(0, 1, TW, 1, '#efe5cf'); P(0, 2, TW, 1, '#d8cbaf'); P(0, 3, TW, 1, '#ab9c80'); P(0, 4, TW, 1, '#6c5d4c');
  const tones = ['#cdbf9f', '#c4b594', '#d4c7a9', '#bfb08f'];
  for (let row = 0; row < 4; row++) {
    const y0 = 5 + row * 8, off = (row % 2) * 8;
    for (let k = -1; k < 3; k++) {
      const sx = k * 16 + off, tone = tones[(row + (((k % 2) + 2) % 2) * 2) % 4];
      P(sx, y0, 16, 8, tone); P(sx, y0, 16, 1, '#ddd1b6');
      P(sx + 15, y0, 1, 8, '#8f8169'); P(sx, y0 + 7, 16, 1, '#8f8169');
    }
  }
  for (let y = 20; y < TH; y++) { x.fillStyle = `rgba(55,38,26,${((y - 20) / (TH - 20)) * 0.42})`; x.fillRect(0, y, TW, 1); }
  P(0, TH - 2, TW, 2, GROUND_BOTTOM);
  assegnaX(g); return c;
}
export let SKY, CLOUDS, CLOUDS_GREY, FAR, GROUND;
export let FAR_SNOW;export const MIDL = 1;
// =====================================================================
// LUOGHI DA VICINO (stessa scala per esterni e interni:
// persona ~16 px, piano ~34 px, auto ~40 px)
// =====================================================================
// Le scene si disegnano solo quando servono (il luogo attuale e il prossimo) e si liberano quando sono lontane:
// così il telefono non tiene in memoria tutte le scene insieme e i cambi scena non si bloccano.
export const LAZY = [];
export function zoneStrip(L, fn) { const s = { lazy: 1, width: L, height: GY, fn, post: [], c: null }; LAZY.push(s); return s; }
export function RS(s) {
  if (!s || !s.lazy) return s;
  if (!s.c) {
    // Il renderer non completa più una scena intera in modo sincrono.
    // Se la rasterizzazione è in corso, mostra la parte già pronta; altrimenti
    // avvia una sola fetta. Le successive vengono preparate dal preloader idle.
    if (!s.part) RSstep(s);
    return s.part ? s.part.c : s.c;
  }
  return s.c;
}

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaSfondoTeatroETerreno() {
  LANDMARKS = {
    duomo:    { w: 214, name: 'DUOMO E GHIRLANDINA', style: 'marmo', draw: x => { duomo(x); ghirlandina(x + 186); } },
    comunale: { w: 76,  style: 'rosso', name: 'PIAZZA GRANDE', draw: comunale },
    teatro:   { w: 64,  style: 'pietra', name: 'TEATRO COMUNALE', draw: teatro },
    ducale:   { w: 156, style: 'ocra', name: 'ACCADEMIA MILITARE', draw: ducale },
    viaemilia:{ w: 120, style: 'ocra', name: 'VIA EMILIA', draw: viaemilia },
    gallucci: { w: 100, style: 'mattoni', name: 'VIA GALLUCCI', draw: gallucci },
    taglio:   { w: 100, style: 'rosso', name: 'VIA TAGLIO', draw: taglio },
    giardini: { w: 136, style: 'rosa', name: 'GIARDINI DUCALI', draw: giardini },
    pavarotti:{ w: 24,  style: 'pietra', name: 'STATUA DI PAVAROTTI', draw: pavarotti },
    parco:    { w: 128, style: 'mattoni', name: 'PARCO FERRARI', draw: parco },
    maserati: { w: 176, name: 'FABBRICA MASERATI', style: 'marmo', draw: x => maserati(x + 8) },
    stazione: { w: 150, name: 'STAZIONE DI MODENA', style: 'pietra', draw: stazione },
    mef:      { w: 126, style: 'pietra', name: 'MUSEO ENZO FERRARI', draw: mef },
    braglia:  { w: 116, style: 'mattoni', name: 'STADIO BRAGLIA', draw: braglia }
  };
  assegnaSEASON(1);
  SKY = buildSky(),
  CLOUDS = buildClouds('#ffffff', '#d6ebf8'),
  CLOUDS_GREY = buildClouds('#8f99a6', '#6f7987', 7),
  FAR = buildFar(),
  GROUND = buildGround();
  FAR_SNOW = buildFar();
   snowCap(FAR_SNOW, 3);
}
