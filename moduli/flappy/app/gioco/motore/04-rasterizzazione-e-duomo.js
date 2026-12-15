// Rasterizzazione a fette, ancoraggi e bici parcheggiate; Duomo e teatro da vicino.

import { assegnaX, disc, g, gable, GY, mix, mk, P, PB, X } from "./00-fondamenta.js";
import { catHash, HPAL, roofCat } from "./02-sfondo-cielo-e-citta.js";
import { zoneStrip } from "./03-sfondo-teatro-e-terreno.js";
import { bigBike } from "./13-albinelli-pomposa-e-viali.js";

// Prepara una scena a fette verticali (una per volta): ogni fetta disegna solo la sua parte
const RS_FETTA = 72; // micro-fette per mantenere brevi i singoli lavori di rasterizzazione
export function RSstep(s) {
  if (!s || !s.lazy || s.c) return true;
  if (!s.part) {
    const [c, x] = mk(s.width, GY); s.part = { c, x, x0: 0 };
    // si tiene traccia delle trasformazioni: i rettangoli fuori dalla fetta si saltano solo se il disegno non è spostato
    const pila = []; x.__tf = 0;
    for (const m of ['translate', 'scale', 'rotate', 'setTransform', 'transform']) { const o = x[m]; x[m] = function () { x.__tf = 1; return o.apply(x, arguments); }; }
    const sv = x.save, rs = x.restore; x.save = function () { pila.push(x.__tf); return sv.call(x); }; x.restore = function () { x.__tf = pila.length ? pila.pop() : 0; return rs.call(x); };
  }
  const p = s.part, keep = X, w = Math.min(RS_FETTA, s.width - p.x0);
  p.x.save(); p.x.beginPath(); p.x.rect(p.x0, 0, w, GY); p.x.clip();
  assegnaX(p.x); s.anchors = []; CUR_STRIP = s; p.x.__cull = [p.x0 - 1, p.x0 + w + 1];
  try { s.fn(s.width); } finally { p.x.__cull = null; CUR_STRIP = null; assegnaX(keep); p.x.restore(); }
  p.x0 += w;
  if (p.x0 >= s.width) { RSB.n++; for (const f of s.post) f(p.c); s.c = p.c; s.part = null; WARM.drawImage(s.c, 0, 0, 1, 1); return true; }
  return false;
}
export const RSB = { n: 0 };
let WARM;
// Le persone disegnate dentro una scena non vengono "stampate" nell'immagine: si segna solo dove stanno.
// A ogni ripetizione della scena vengono ridisegnate con vestiti, pelle e capelli scelti a caso,
// e qualcuna manca: così nessun gruppo si ripete uguale.
let CUR_STRIP = null;
export function hash32(a) { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
export const FOLK_SH = ['#d64045', '#2f6e8e', '#3c7a3a', '#f5d142', '#8e44ad', '#e67e22', '#f2e8d0', '#1a1a1a', '#5a6a8a', '#c96a8a', '#7ac143', '#a5452b', '#ffffff', '#3cb0c0', '#b8955e', '#ec008c'];
export const FOLK_PA = ['#2f3a4a', '#1a1a1a', '#5a4a3a', '#3c5a8a', '#8a8a8a', '#d8c8a8', '#6a2a3a'];
export const FOLK_HR = ['#3a2418', '#1a1a1a', '#c99a50', '#6b3a1e', '#8a8a8a', '#d8d8d8', '#e8d070', '#a5452b'];
export const FOLK_SK = ['#e8b98f', '#c9946a', '#f0c8a0', '#a8754e', '#8a5a3a'];
export function drawAnchors(st, x0, y0, cyc) {
  if (!st.anchors || !st.anchors.length) return;
  for (let i = 0; i < st.anchors.length; i++) {
    const a = st.anchors[i], h = n => hash32(cyc * 7919 + i * 131 + n * 17 + st.width);
    if (h(1) < (a.k === 's' ? 0.22 : 0.15)) { if (a.k === 's') seatedRaw(x0 + a.x, a.dir, null, null, null, a.y + y0); continue; }
    const sh = FOLK_SH[Math.floor(h(2) * FOLK_SH.length)], sk = FOLK_SK[Math.floor(h(3) * FOLK_SK.length)], hr = FOLK_HR[Math.floor(h(4) * FOLK_HR.length)], pa = FOLK_PA[Math.floor(h(5) * FOLK_PA.length)];
    const jx = Math.round((h(6) - 0.5) * 4);
    if (a.k === 's') seatedRaw(x0 + a.x, a.dir, sh, hr, sk, a.y + y0);
    else { personRaw(x0 + a.x + jx, y0 + a.yb, sh, sk, hr, pa); if (h(7) < 0.25) P(x0 + a.x + jx + 4, y0 + a.yb - 10, 2, 4, FOLK_SH[Math.floor(h(8) * FOLK_SH.length)]); }
  }
}
export function person(x, yb, shirt, skin, hair, legs) {
  if (CUR_STRIP) { const tf = X.getTransform(); CUR_STRIP.anchors.push({ k: 'p', x: x + tf.e, yb: yb + tf.f }); return; }
  personRaw(x, yb, shirt, skin, hair, legs);
}
export function seated(x, dir, shirt) {
  if (CUR_STRIP) { const tf = X.getTransform(); CUR_STRIP.anchors.push({ k: 's', x: x + tf.e, y: tf.f, dir }); return; }
  seatedRaw(x, dir, shirt, null, null, 0);
}
export function personRaw(x, yb, shirt, skin = '#e8b98f', hair = '#4a3020', legs = '#2f3a4a') {
  P(x, yb - 5, 1, 5, legs); P(x + 2, yb - 5, 1, 5, legs);
  P(x - 1, yb - 12, 5, 7, shirt); P(x - 2, yb - 11, 1, 5, shirt); P(x + 4, yb - 11, 1, 5, shirt);
  P(x, yb - 15, 3, 3, skin); P(x, yb - 16, 3, 1, hair);
}
export function seatedRaw(x, dir, shirt, hair, skin, dy, chair = '#5a4a3a') {
  const yb = GY + (dy || 0);
  P(x - dir * 3, yb - 18, 1, 18, chair); P(x - 3, yb - 8, 7, 1, chair); P(x + 3, yb - 7, 1, 7, chair); P(x - 3, yb - 7, 1, 7, chair);
  if (chair !== '#5a4a3a') { P(x - dir * 3, yb - 18, 1, 9, chair); P(x - 3, yb - 9, 7, 2, chair); }
  if (!shirt) return;   // sedia vuota
  P(x - 2, yb - 17, 5, 8, shirt); P(x - 1, yb - 21, 3, 4, skin || '#e8b98f'); P(x - 1, yb - 22, 3, 1, hair || ['#4a3020', '#1a1a1a', '#c99a50'][Math.abs(x) % 3]);
  if (dir > 0) { P(x + 2, yb - 10, 5, 2, '#2f3a4a'); P(x + 6, yb - 8, 1, 8, '#2f3a4a'); } else { P(x - 6, yb - 10, 5, 2, '#2f3a4a'); P(x - 6, yb - 8, 1, 8, '#2f3a4a'); }
  P(x + (dir > 0 ? 3 : -5), yb - 15, 3, 1, shirt);
}
export function catenary(x0, x1, y, sag) {
  for (let x = x0; x < x1; x++) {
    const u = (x - x0) / (x1 - x0), yy = Math.round(y + Math.sin(u * Math.PI) * sag);
    P(x, yy, 1, 1, '#3a2e26');
    if ((x - x0) % 5 === 2) P(x, yy + 1, 1, 2, ['#ffe36b', '#ff8f6b', '#fff3c4', '#8fd0ff'][Math.floor(x / 5) % 4]);
  }
}
export function lampPost(x, h = 46) { P(x, GY - h, 2, h, '#2f2a26'); P(x - 3, GY - h - 6, 8, 2, '#2f2a26'); P(x - 2, GY - h - 4, 6, 4, '#ffe89a'); P(x - 1, GY - h - 8, 4, 2, '#2f2a26'); P(x - 1, GY - 3, 4, 3, '#2f2a26'); }
function bigBalcony(wx, fy) {
  P(wx - 4, fy + 22, 18, 2, '#3a2a22');
  for (let i = -4; i < 14; i += 2) P(wx + i, fy + 24, 1, 5, '#3a2a22');
  P(wx - 4, fy + 29, 18, 1, '#3a2a22');
  const fl = ['#e8405a', '#ff8fb0', '#f5d142', '#ffffff', '#c03a8c'];
  for (let i = -4; i < 14; i++) { P(wx + i, fy + 20, 1, 2, i % 2 ? '#4f8a3a' : '#3d6e2c'); if (i % 2 === 0) P(wx + i, fy + 19, 1, 1, fl[(i + 8 + wx) % 5]); }
  P(wx - 5, fy + 24, 1, 2, '#ff8fb0'); P(wx + 14, fy + 25, 1, 2, '#e8405a');
}
export function bigTree(cx, trunkH, rr, season, haze = 0) {
  const h = c => haze ? mix(c, '#c4d0e4', haze) : c;
  const cy = GY - trunkH - rr + 6;
  P(cx - 2, GY - trunkH, 5, trunkH, h('#5e4128')); P(cx - 2, GY - trunkH, 1, trunkH, h('#7a5838'));
  if (season === 3) {
    for (let k = 0; k < 7; k++) {
      const a = -Math.PI / 2 + (k - 3) * 0.38, len = rr * (0.8 + (k % 2) * 0.3);
      for (let s = 0; s < len; s++) P(Math.round(cx + Math.cos(a) * s), Math.round(GY - trunkH + 2 + Math.sin(a) * s), 1, 1, h('#6b4a32'));
    }
    return;
  }
  const pal = [['#4f9a3e', '#86cc62'], ['#2f6e2c', '#4f9a3e'], ['#a8471f', '#e0952f']][season];
  const d = h(pal[0]), l = h(pal[1]);
  disc(cx, cy, rr, d); disc(cx - Math.round(rr * 0.6), cy + 4, Math.round(rr * 0.7), d); disc(cx + Math.round(rr * 0.6), cy + 3, Math.round(rr * 0.75), d);
  disc(cx - 3, cy - 3, Math.round(rr * 0.55), l);
  if (season === 0) for (let k = 0; k < rr * 3; k++) { const a = k * 2.4, dd = (k * 7) % rr; P(Math.round(cx + Math.cos(a) * dd), Math.round(cy + Math.sin(a) * dd), 1, 1, k % 3 ? h('#ffc4dc') : '#ffffff'); }
  if (season === 2) for (let k = 0; k < rr; k++) P(Math.round(cx + Math.cos(k * 1.7) * (k % rr)), Math.round(cy + Math.sin(k * 1.7) * (k % rr)), 1, 1, h('#f4c25a'));
}
function signText(x, y, w, col) { for (let i = 0; i < w; i += 4) { P(x + i, y, 2, 3, col); if (i % 8 === 0) P(x + i + 2, y + 1, 1, 1, col); } }

function makeBikeParked() {
  const pb = new PB(16, 16), k = '#2a2a2a', fr = '#2f6e8e';
  const ring = (cx, cy) => { for (let a = 0; a < 16; a++) pb.set(Math.round(cx + Math.cos(a * Math.PI / 8) * 3), Math.round(cy + Math.sin(a * Math.PI / 8) * 3), k); };
  ring(4, 12); ring(12, 12);
  [[5, 11], [6, 10], [7, 10], [8, 10], [9, 10], [10, 10], [11, 11], [7, 11], [8, 12], [6, 9], [11, 9]].forEach(([x, y]) => pb.set(x, y, fr));
  pb.set(10, 8, k); pb.set(11, 8, k); pb.set(12, 8, k); pb.set(5, 8, k); pb.set(6, 8, k); pb.set(13, 9, '#c0392b');
  return pb.canvas();
}
export let BIKE_PARKED;
function porticiBack() {
  return zoneStrip(384, L => {
    P(0, 0, L, GY, '#e2b47a');
    for (let y = 0; y < 70; y++) P(0, y, L, 1, mix('#b88752', '#e2b47a', y / 70));
    const bay = 64;
    for (let b = 0; b < L / bay; b++) {
      const x0 = b * bay, cx = x0 + bay / 2, r = (b * 37 + 11) % 5;
      for (let x = x0; x < x0 + bay; x++) { const u = (x - cx) / (bay / 2), ya = Math.round(64 - 26 * Math.sqrt(Math.max(0, 1 - u * u))); P(x, ya, 1, 2, '#c99a62'); P(x, ya + 2, 1, 1, '#f0cb92'); }
      for (let k = 0; k < 32; k++) { P(x0 + k, Math.round(k * 1.2), 1, 1, '#f0d2a0'); P(x0 + bay - 1 - k, Math.round(k * 1.2), 1, 1, '#f0d2a0'); }
      P(x0, 60, 6, GY - 60, '#d4a266'); P(x0, 60, 1, GY - 60, '#efc893'); P(x0 + 5, 60, 1, GY - 60, '#b7854f'); P(x0 - 1, 58, 8, 3, '#f0d2a0');
      P(cx, 0, 1, 34, '#3a2a20'); P(cx - 3, 33, 7, 1, '#2b2018'); P(cx - 2, 34, 5, 7, '#2b2018'); P(cx - 1, 35, 3, 5, '#ffe08a');
      if (b % 2) { P(cx - 9, 80, 18, 14, '#f4f0e6'); P(cx - 9, 80, 18, 1, '#a0937b'); P(cx - 6, 84, 12, 1, '#8c8478'); P(cx - 5, 88, 10, 1, '#8c8478'); }
      const sx = x0 + 10, sw = bay - 14;
      P(sx - 2, 112, sw + 4, 12, ['#2f6e8e', '#8e2f3c', '#3c7a3a', '#2b2b2b', '#6b4226'][r]); P(sx, 116, sw, 2, '#f3e6c4'); P(sx + 4, 119, sw - 8, 1, '#f3e6c4');
      P(sx - 2, 124, sw + 4, GY - 124, '#5a3a24');
      if (r === 3) { P(sx, 126, sw, GY - 132, '#9a9a96'); for (let y = 128; y < GY - 6; y += 3) P(sx, y, sw, 1, '#7d7d79'); }
      else {
        P(sx, 126, sw - 14, GY - 140, '#ffe2a8'); P(sx, 126, sw - 14, 1, '#fff3d0');
        P(sx + sw - 12, 130, 10, GY - 136, '#8a6a4a'); P(sx + sw - 10, 132, 6, 40, '#ffe2a8');
        for (let k = 0; k < 5; k++) {
          const gx = sx + 3 + k * 7, kind = (r + k) % 3;
          for (const yy of [GY - 92, GY - 52]) {
            if (kind === 0) { P(gx, yy - 8, 2, 8, '#3c7a3a'); P(gx, yy - 11, 1, 3, '#3c7a3a'); }
            else if (kind === 1) { P(gx - 1, yy - 5, 5, 5, '#c0392b'); P(gx, yy - 7, 3, 2, '#c0392b'); }
            else { P(gx, yy - 3, 4, 3, '#d9a648'); P(gx + 1, yy - 4, 2, 1, '#e8c070'); }
            P(gx - 2, yy, 8, 1, '#a07850');
          }
        }
      }
    }
    P(0, GY - 6, L, 6, '#8a6848');
  });
}
function porticiFront() {
  return zoneStrip(480, L => {
    const bay = 96;
    for (let b = 0; b < L / bay; b++) {
      const x0 = b * bay, cx = x0 + bay / 2;
      for (let x = x0; x < x0 + bay; x++) { const u = (x - cx) / (bay / 2), ya = Math.round(6 + 26 * (1 - Math.sqrt(Math.max(0, 1 - u * u)))); P(x, 0, 1, ya, '#a57444'); P(x, ya, 1, 1, '#d9a870'); P(x, ya + 1, 1, 1, '#6e4a2c'); }
      P(x0 + 18, GY - 10, 8, 10, '#b5573a'); P(x0 + 17, GY - 11, 10, 2, '#c96a48'); disc(x0 + 22, GY - 16, 6, '#3f7a35'); disc(x0 + 21, GY - 17, 3, '#5d9d45');
      if (b % 2) bigBike(x0 + 30, GY - 1, 1.1, { frame: ['#2f6e8e', '#3c7a3a', '#c0392b', '#e8c040', '#2a2a2a'][b % 5], basket: (b >> 1) % 2 }, 0, true);
      else { P(x0 + 70, GY - 28, 14, 22, '#2b2b2b'); P(x0 + 72, GY - 26, 10, 12, '#3d4a3d'); P(x0 + 73, GY - 22, 8, 1, '#f3f3f3'); P(x0 + 73, GY - 19, 6, 1, '#f3f3f3'); P(x0 + 70, GY - 6, 2, 6, '#6b4a2f'); P(x0 + 82, GY - 6, 2, 6, '#6b4a2f'); }
    }
  });
}

// --- piani terra ---
const GROUND_FLOORS = {
  portico(x0, w, gt, pal, r) {
    P(x0, gt - 3, w, 3, pal[1]); P(x0, gt, w, GY - gt, pal[0]);
    const n = Math.max(1, Math.round(w / 46)), bay = w / n;
    for (let i = 0; i < n; i++) {
      const ax = Math.round(x0 + i * bay) + 5, aw = Math.round(x0 + (i + 1) * bay) - 5 - ax, cx = ax + aw / 2, rad = aw / 2;
      for (let x = ax; x < ax + aw; x++) { const u = (x - cx) / rad, ya = Math.round(gt + 6 + rad * (1 - Math.sqrt(Math.max(0, 1 - u * u)))); P(x, ya, 1, GY - ya, '#4b3226'); }
      P(ax + 4, gt + 26, aw - 8, GY - gt - 30, '#e7b45a'); P(ax + 4, gt + 26, aw - 8, 2, '#f6d48a');
      for (let k = ax + 8; k < ax + aw - 6; k += 8) P(k, gt + 40, 4, 6, ['#c0392b', '#2f6e8e', '#3c7a3a', '#f5d142'][(k >> 3) % 4]);
      P(ax + Math.round(aw / 2) - 4, gt + 30, 8, GY - gt - 34, '#5a3a24');
      const cx2 = Math.round(x0 + i * bay);
      if (i > 0 || r() < 2) { P(cx2 - 4, gt + 8, 8, GY - gt - 8, '#e9dfc9'); P(cx2 - 4, gt + 8, 2, GY - gt - 8, '#fbf6ea'); P(cx2 + 2, gt + 8, 2, GY - gt - 8, '#c9bda5'); P(cx2 - 6, gt + 6, 12, 3, '#d8ccb4'); P(cx2 - 6, GY - 4, 12, 4, '#d8ccb4'); }
    }
  },
  shop(x0, w, gt, pal, r) {
    P(x0, gt, w, GY - gt, pal[0]);
    const sc = ['#1f2a44', '#8e2f3c', '#2f6e8e', '#3c7a3a', '#2b2b2b', '#c9a24a'][Math.floor(r() * 6)];
    P(x0 + 4, gt + 4, w - 8, 12, sc); signText(x0 + 10, gt + 8, w - 20, '#f3e6c4');
    P(x0 + 4, gt + 18, w - 8, GY - gt - 18, '#3a2a22');
    P(x0 + 7, gt + 21, w - 30, GY - gt - 24, '#ffe2a8'); P(x0 + 7, gt + 21, w - 30, 2, '#fff3d0');
    const kind = Math.floor(r() * 3);
    for (let k = x0 + 12; k < x0 + w - 28; k += 12) {
      if (kind === 0) { P(k, GY - 34, 5, 14, ['#c0392b', '#2f6e8e', '#f5d142', '#8e44ad'][(k >> 2) % 4]); P(k + 1, GY - 38, 3, 4, '#d8c0a0'); P(k + 2, GY - 20, 1, 8, '#555'); }
      else if (kind === 1) { P(k, GY - 14, 7, 3, ['#6b4226', '#1a1a1a', '#c0392b'][(k >> 2) % 3]); P(k, GY - 30, 7, 3, ['#d4a017', '#2f6e8e', '#ffffff'][(k >> 2) % 3]); P(k - 2, GY - 11, 11, 1, '#a07850'); P(k - 2, GY - 27, 11, 1, '#a07850'); }
      else { P(k, GY - 30, 6, 9, ['#6b2a6b', '#2f6e8e', '#c0392b', '#3c7a3a'][(k >> 2) % 4]); P(k + 1, GY - 32, 4, 2, '#555'); }
    }
    P(x0 + w - 20, gt + 22, 13, GY - gt - 22, '#5a3a24'); P(x0 + w - 18, gt + 24, 9, 24, '#ffe2a8');
    if (r() < 0.5) for (let i = 0; i < w - 4; i++) P(x0 + 2 + i, gt + 16, 1, 6, Math.floor(i / 5) % 2 ? '#f3ead6' : sc);
  },
  pub(x0, w, gt, pal, r) {
    P(x0, gt, w, GY - gt, pal[0]);
    const wood = ['#1f3a2a', '#2a1a14', '#5a1a1a', '#1a2a3a'][Math.floor(r() * 4)], gold = '#d4a017';
    P(x0 + 3, gt + 2, w - 6, GY - gt - 2, wood); P(x0 + 3, gt + 2, w - 6, 2, gold); P(x0 + 3, gt + 16, w - 6, 1, gold);
    signText(x0 + 10, gt + 7, w - 20, gold);
    const ww = Math.floor((w - 30) / 2);
    for (const wx of [x0 + 7, x0 + w - 7 - ww]) {
      P(wx, gt + 20, ww, GY - gt - 34, '#f0a040'); P(wx - 1, gt + 19, ww + 2, 1, gold); P(wx - 1, GY - 14, ww + 2, 1, gold);
      P(wx, GY - 26, ww, 12, '#3a1e12'); P(wx, GY - 27, ww, 1, '#6b3a1e');
      for (let k = wx + 3; k < wx + ww - 2; k += 4) { P(k, GY - 33, 1, 6, gold); P(k - 1, GY - 34, 3, 1, '#a0a0a0'); }
      for (let k = wx + 2; k < wx + ww - 2; k += 3) { P(k, gt + 24, 2, 5, ['#3c7a3a', '#8a1a1a', '#c9a24a', '#2a5a8a'][(k >> 1) % 4]); P(k, gt + 34, 2, 5, ['#8a1a1a', '#3c7a3a', '#2a5a8a', '#c9a24a'][(k >> 1) % 4]); }
      P(wx, gt + 29, ww, 1, '#6b3a1e'); P(wx, gt + 39, ww, 1, '#6b3a1e');
    }
    const dx = x0 + Math.floor(w / 2) - 6;
    P(dx, gt + 22, 12, GY - gt - 22, '#1a100a'); P(dx + 3, gt + 26, 6, 10, '#f0a040'); P(dx + 9, gt + 44, 1, 2, gold);
    const mx = x0 + 10, my = gt + 22;
    P(mx, my, 7, 8, '#ffcf3a'); P(mx, my - 2, 7, 2, '#ffffff'); P(mx + 7, my + 2, 2, 4, '#ffcf3a');
    P(x0 + w - 4, gt - 18, 10, 1, '#2a2a2a'); P(x0 + w + 1, gt - 17, 1, 3, '#2a2a2a'); P(x0 + w - 2, gt - 14, 12, 10, wood); P(x0 + w - 1, gt - 13, 10, 8, gold); P(x0 + w + 1, gt - 11, 6, 4, wood);
  },
  trattoria(x0, w, gt, pal, r) {
    P(x0, gt, w, GY - gt, pal[0]);
    for (let y = gt + 30; y < GY; y += 6) for (let x = x0 + ((y / 6) % 2) * 6; x < x0 + w; x += 12) P(x, y, 11, 5, mix(pal[0], '#a89070', 0.4));
    P(x0 + 8, gt + 18, 16, GY - gt - 18, '#2f5a36'); P(x0 + 10, gt + 20, 12, 18, '#ffd98a'); P(x0 + 21, gt + 50, 1, 2, '#d4a017');
    P(x0 + 32, gt + 18, w - 42, 30, '#ffd98a'); P(x0 + 31, gt + 17, w - 40, 1, '#5a3a24'); P(x0 + 31, gt + 48, w - 40, 2, '#5a3a24');
    for (let k = x0 + 34; k < x0 + w - 12; k += 6) { P(k, gt + 20, 2, 7, '#8a2a22'); P(k, gt + 27, 2, 1, '#f3ead6'); }
    P(x0 + 32, gt + 18, w - 42, 2, '#f3ead6');
    P(x0 + w - 18, GY - 26, 12, 16, '#2b2b2b'); P(x0 + w - 17, GY - 25, 10, 12, '#3d4a3d'); for (let y = GY - 23; y < GY - 14; y += 3) P(x0 + w - 15, y, 6, 1, '#f3f3f3');
    P(x0 + 4, gt + 8, w - 8, 8, '#6b4226'); signText(x0 + 8, gt + 10, w - 16, '#f3e2b8');
    P(x0 + 28, gt + 2, 1, 6, '#2a2a2a'); P(x0 + 26, gt + 7, 5, 6, '#2a2a2a'); P(x0 + 27, gt + 8, 3, 4, '#ffe08a');
  },
  door(x0, w, gt, pal, r) {
    P(x0, gt, w, GY - gt, pal[0]); P(x0, gt, w, 2, pal[1]);
    const dx = x0 + Math.floor(w / 2) - 9;
    P(dx - 2, gt + 12, 22, GY - gt - 12, pal[1]); P(dx, gt + 14, 18, GY - gt - 14, '#5a3a24'); P(dx + 8, gt + 14, 2, GY - gt - 14, '#3a2418');
    for (const wx of [x0 + 6, x0 + w - 16]) { P(wx, gt + 18, 10, 18, '#3a3442'); for (let k = 0; k < 10; k += 3) P(wx + k, gt + 18, 1, 18, '#2a2a2a'); }
  }
};
export function closeHouse(x0, w, h, pal, r, ground, o = {}) {
  const top = GY - h, GH = 66;
  P(x0 - 1, top - 7, w + 2, 7, '#a5452b'); for (let i = 0; i < w + 2; i += 3) P(x0 - 1 + i, top - 7, 1, 6, '#8e3a24'); P(x0 - 2, top - 1, w + 4, 2, '#5e2618');
  if (r() < 0.5) { const cx = x0 + 6 + Math.floor(r() * (w - 16)); P(cx, top - 19, 7, 12, '#9b4128'); P(cx - 1, top - 21, 9, 2, '#6e2c1b'); }
  if (catHash(x0, h) < 0.16) roofCat(x0 + 4 + Math.floor(catHash(h, x0) * (w - 14)), top - 7, x0 * 3 + h, false);
  P(x0, top + 1, w, h - 1, pal[0]); P(x0, top + 1, 2, h, pal[1]); P(x0 + w - 2, top + 1, 2, h, pal[2]); P(x0, top + 1, w, 2, pal[2]);
  const nw = Math.max(1, Math.floor((w - 8) / 22)), sp = (w - nw * 10) / (nw + 1);
  for (let fy = top + 16; fy < GY - GH - 28; fy += 34) for (let k = 0; k < nw; k++) {
    const wx = Math.round(x0 + sp + k * (10 + sp));
    P(wx - 2, fy - 3, 14, 2, pal[1]); P(wx - 4, fy + 20, 18, 2, pal[1]);
    if (r() < 0.3) { P(wx - 1, fy, 12, 20, '#3f7346'); for (let j = 1; j < 20; j += 2) P(wx - 1, fy + j, 12, 1, '#356339'); P(wx + 5, fy, 1, 20, '#2e5634'); }
    else { P(wx - 4, fy, 3, 20, '#3f7346'); P(wx + 11, fy, 3, 20, '#3f7346'); P(wx, fy, 10, 20, '#3a3442'); P(wx + 4, fy, 1, 20, pal[1]); P(wx, fy, 10, 2, '#6a6480'); P(wx, fy + 10, 10, 1, pal[1]); }
    if (r() < (o.balconi ?? 0.35)) bigBalcony(wx, fy);
  }
  GROUND_FLOORS[ground](x0, w, GY - GH, pal, r);
  if (r() < (o.flags ?? 0.25)) { const fy = top + 22; P(x0 + w - 6, fy, 1, 18, '#5a4a3a'); P(x0 + w - 5, fy, 16, 6, '#ffd21f'); P(x0 + w - 5, fy + 6, 16, 6, '#1f4f9e'); }
}
export function streetOf(L, r, grounds, o = {}) {
  let x0 = o.from || 0; const to = o.to || L;
  let lastPal = -1;
  while (x0 < to - 10) {
    let w = 56 + Math.floor(r() * 36); if (to - x0 - w < 50) w = to - x0;
    let p; do { p = Math.floor(r() * HPAL.length); } while (p === lastPal); lastPal = p;
    closeHouse(x0, w, (o.h0 || 190) + Math.floor(r() * (o.hr || 70)), HPAL[p], r, grounds[Math.floor(r() * grounds.length)], o);
    x0 += w;
  }
}
let GH0;

// --- monumenti in scala ravvicinata ---
const ST = { st: '#ece4d2', stL: '#f8f4ea', stD: '#cfc3ab', stDD: '#a0937b', dk: '#4a3c36', pk: '#e6d2c2', red: '#b9745c' };
export function bigArch(ax, aw, top, col) { const cx = ax + aw / 2, r = aw / 2; for (let x = ax; x < ax + aw; x++) { const u = (x - cx) / r, ya = Math.round(top + r * (1 - Math.sqrt(Math.max(0, 1 - u * u)))); P(x, ya, 1, GY - ya, col); } }
export function archOutline(ax, aw, top, col) { const cx = ax + aw / 2, r = aw / 2; for (let x = ax; x < ax + aw; x++) { const u = (x - cx) / r, ya = Math.round(top + r * (1 - Math.sqrt(Math.max(0, 1 - u * u)))); P(x, ya, 1, 2, col); } P(ax, top + r, 2, GY - top - r, col); P(ax + aw - 2, top + r, 2, GY - top - r, col); }
export function lion(x, yb, dir) { const c = '#b9745c', d = '#8a4a3a'; P(x, yb - 9, 16, 9, c); P(x + (dir > 0 ? 12 : -3), yb - 14, 7, 8, c); P(x + (dir > 0 ? 13 : -2), yb - 15, 5, 2, d); P(x + 1, yb - 3, 3, 3, d); P(x + 11, yb - 3, 3, 3, d); P(x + (dir > 0 ? -2 : 16), yb - 8, 3, 2, d); }
function bigLion(x, yb, dir) {
  const c = '#c4826a', d = '#8a4a3a', l = '#dba08a', m = (a, b, w, h, col) => P(dir > 0 ? x + a : x + 24 - a - w, yb - b - h, w, h, col);
  m(0, 0, 24, 6, '#d8ccb4'); m(2, 6, 18, 10, c); m(3, 15, 14, 2, l); m(16, 10, 9, 14, c); m(15, 20, 11, 6, d); m(17, 22, 7, 3, d);
  m(23, 15, 2, 3, d); m(22, 18, 1, 1, '#2a1a12'); m(3, 6, 3, 4, d); m(13, 6, 3, 4, d); m(0, 10, 3, 2, d); m(-2, 12, 2, 3, d);
}
function duomoFacade(x0) {
  const { st, stL, stD, stDD, dk, pk, red } = ST, F = 210;
  const topAt = i => i < 62 ? Math.round(GY - 168 - i * 26 / 61) : i > 147 ? Math.round(GY - 194 + (i - 148) * 26 / 61) : Math.round(GY - 268 + Math.abs(i - 105) * 52 / 43);
  for (let i = 0; i < F; i++) { const t = topAt(i); P(x0 + i, t, 1, GY - t, st); P(x0 + i, t, 1, 2, stDD); P(x0 + i, t + 2, 1, 1, stL); if (i % 5 === 2) P(x0 + i, t + 4, 1, 3, stD); }
  for (let y = GY - 14; y > GY - 150; y -= 16) P(x0, y, F, 2, pk);
  for (const lx of [0, 60, 146, 204]) { const t = topAt(lx) + 3; P(x0 + lx, t, 4, GY - t, stL); P(x0 + lx + 4, t, 2, GY - t, stD); }
  for (const [ax, aw] of [[12, 40], [72, 66], [158, 40]]) { bigArch(x0 + ax, aw, GY - 132, mix(st, stD, 0.5)); archOutline(x0 + ax, aw, GY - 132, stDD); }
  P(x0 + 2, GY - 148, F - 4, 3, stDD); P(x0 + 2, GY - 122, F - 4, 3, stDD);
  for (let i = 8; i < F - 8; i += 12) { if (i > 54 && i < 66 || i > 142 && i < 152) continue; for (let k = 0; k < 3; k++) { P(x0 + i + k * 3, GY - 144, 2, 18, dk); P(x0 + i + k * 3, GY - 145, 2, 1, stD); } P(x0 + i - 1, GY - 146, 11, 1, stL); }
  const rx = x0 + 105, ry = GY - 192;
  disc(rx, ry, 27, stDD); disc(rx, ry, 25, dk); disc(rx, ry, 11, stD); disc(rx, ry, 9, dk); disc(rx, ry, 3, stL);
  for (let a = 0; a < 16; a++) { const ang = a * Math.PI / 8; for (let rr = 10; rr <= 24; rr++) P(Math.round(rx + Math.cos(ang) * rr), Math.round(ry + Math.sin(ang) * rr), 1, 1, stD); }
  for (let a = 0; a < 16; a++) { const ang = (a + 0.5) * Math.PI / 8; disc(Math.round(rx + Math.cos(ang) * 21), Math.round(ry + Math.sin(ang) * 21), 1, stDD); }
  const px = x0 + 105;
  bigArch(px - 16, 32, GY - 64, dk); archOutline(px - 22, 44, GY - 70, stD); archOutline(px - 19, 38, GY - 67, stL);
  P(px - 40, GY - 66, 5, 54, stL); P(px + 35, GY - 66, 5, 54, stL); P(px - 41, GY - 68, 7, 3, stD); P(px + 34, GY - 68, 7, 3, stD);
  lion(px - 50, GY, 1); lion(px + 34, GY, -1);
  P(px - 44, GY - 74, 88, 6, stDD); gable(px - 44, px + 44, GY - 74, GY - 96, st); gable(px - 40, px + 40, GY - 75, GY - 92, stD);
  P(px - 30, GY - 112, 60, 16, st); for (let k = -26; k < 28; k += 8) P(px + k, GY - 109, 3, 11, dk); gable(px - 32, px + 32, GY - 112, GY - 124, stD);
  for (const sx of [x0 + 24, x0 + 170]) { bigArch(sx, 16, GY - 40, dk); P(sx - 4, GY - 56, 24, 8, stD); for (let k = 0; k < 24; k += 3) P(sx - 4 + k, GY - 54, 2, 5, k % 6 ? stDD : stL); }
  P(x0 + 102, GY - 284, 6, 16, stD); P(x0 + 98, GY - 278, 14, 3, stD);
  for (const tx of [x0, x0 + 206]) { P(tx - 1, topAt(tx - x0) - 18, 6, 18, stD); gable(tx - 2, tx + 7, topAt(tx - x0) - 18, topAt(tx - x0) - 28, stDD); }
}
function duomoFlank(x0, w) {
  const { st, stL, stD, stDD, dk, pk, red } = ST;
  P(x0, GY - 230, w, 230, stD); P(x0, GY - 236, w, 6, '#7d6f62');
  for (let i = 10; i < w; i += 30) { P(x0 + i, GY - 222, 6, 18, dk); P(x0 + i + 1, GY - 224, 4, 2, dk); }
  P(x0, GY - 186, w, 186, st); P(x0, GY - 192, w, 6, '#8a7c6e'); P(x0, GY - 186, w, 2, stDD);
  for (let y = GY - 14; y > GY - 150; y -= 16) P(x0, y, w, 2, pk);
  for (let i = 0; i < w - 40; i += 46) { archOutline(x0 + i + 4, 40, GY - 132, stDD); P(x0 + i, GY - 186, 4, 186, stL); }
  P(x0, GY - 148, w, 3, stDD); P(x0, GY - 122, w, 3, stDD);
  for (let i = 6; i < w - 10; i += 12) for (let k = 0; k < 3; k++) P(x0 + i + k * 3, GY - 144, 2, 18, dk);
  const pr = x0 + Math.floor(w / 2);
  bigArch(pr - 14, 28, GY - 56, dk); archOutline(pr - 18, 36, GY - 60, stD);
  P(pr - 30, GY - 62, 6, 62, red); P(pr + 24, GY - 62, 6, 62, red); bigLion(pr - 54, GY, 1); bigLion(pr + 30, GY, -1);
  gable(pr - 36, pr + 36, GY - 64, GY - 86, st); P(pr - 36, GY - 64, 72, 3, stDD);
}
function torreOrologio(x0) {
  const c = '#c97a4b', cL = '#dd9367', cD = '#9e5732', trim = '#f3e2c6', tt = 6, tw = 54;
  P(x0, tt, tw, GY - tt, c); P(x0, tt, 3, GY - tt, cL); P(x0 + tw - 5, tt, 5, GY - tt, cD);
  for (const y of [GY - 120, GY - 200]) P(x0 - 2, y, tw + 4, 4, trim);
  disc(x0 + 27, GY - 236, 18, trim); disc(x0 + 27, GY - 236, 15, '#fbf6ea');
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; P(Math.round(x0 + 27 + Math.cos(a) * 13), Math.round(GY - 236 + Math.sin(a) * 13), 1, 1, '#2a1a12'); }
  P(x0 + 27, GY - 247, 1, 12, '#2a1a12'); P(x0 + 27, GY - 236, 9, 1, '#2a1a12');
  P(x0 + 20, GY - 180, 14, 30, '#3a3442'); P(x0 + 21, GY - 182, 12, 2, '#3a3442'); P(x0 + 20, GY - 100, 12, 24, '#3a3442');
  P(x0 + 18, GY - 40, 18, 40, '#4b3226');
}
function comunaleClose(x0, w) {
  const base = '#dc955f', light = '#eaae7f', dark = '#b06d40', trim = '#f3e2c6', win = '#3a3442';
  P(x0 - 2, GY - 230, w + 4, 8, '#a5452b'); P(x0 - 2, GY - 223, w + 4, 2, '#6e2c1b');
  P(x0, GY - 221, w, 221, base); P(x0, GY - 221, 3, 221, light); P(x0 + w - 3, GY - 221, 3, 221, dark);
  P(x0, GY - 78, w, 6, trim);
  for (let i = 0; i < w - 20; i += 50) { bigArch(x0 + i + 10, 40, GY - 70, '#4b3226'); P(x0 + i + 14, GY - 34, 32, 30, '#e7b45a'); P(x0 + i + 2, GY - 70, 8, 70, trim); }
  for (const fy of [GY - 150, GY - 210]) for (let i = 14; i < w - 14; i += 30) { P(x0 + i - 3, fy - 4, 18, 40, trim); P(x0 + i, fy, 12, 34, win); P(x0 + i + 1, fy - 2, 10, 2, win); P(x0 + i + 5, fy, 2, 34, trim); }
  P(x0 + 8, GY - 110, 8, 30, '#d8ccb4'); P(x0 + 6, GY - 112, 12, 3, '#c9bda5'); P(x0 + 9, GY - 126, 6, 14, '#9a8a7a'); P(x0 + 10, GY - 131, 4, 5, '#b5a597');
}
export function teatroClose(x0) {
  const w = 290, base = '#ecd08f', light = '#f7e3b2', dark = '#c3a464', trim = '#faf2e0', dk = '#4b3226', win = '#3a3442';
  P(x0, GY - 200, w, 200, base); P(x0, GY - 200, 3, 200, light); P(x0 + w - 3, GY - 200, 3, 200, dark);
  P(x0 - 3, GY - 206, w + 6, 6, trim); P(x0 + 6, GY - 226, w - 12, 20, base); for (let i = x0 + 8; i < x0 + w - 8; i += 6) P(i, GY - 222, 3, 14, trim); P(x0 + 6, GY - 228, w - 12, 3, trim);
  P(x0 + 90, GY - 250, 110, 26, base); P(x0 + 88, GY - 253, 114, 3, trim); P(x0 + 100, GY - 244, 90, 10, dark);
  for (let y = GY - 78; y < GY; y += 8) P(x0, y, w, 2, dark);
  P(x0, GY - 82, w, 6, trim);
  for (let k = 0; k < 6; k++) { const ax = x0 + 12 + k * 46; bigArch(ax, 34, GY - 70, dk); P(ax + 4, GY - 40, 26, 36, '#e7b45a'); }
  for (let k = 0; k < 7; k++) { const cx = x0 + 8 + k * 46; P(cx, GY - 186, 8, 104, trim); P(cx + 6, GY - 186, 2, 104, '#e2d8c2'); P(cx - 3, GY - 190, 14, 5, trim); }
  for (let k = 0; k < 6; k++) { const wx = x0 + 24 + k * 46; P(wx, GY - 166, 14, 60, win); P(wx - 3, GY - 172, 20, 4, trim); gable(wx - 3, wx + 17, GY - 172, GY - 180, trim); P(wx - 2, GY - 106, 18, 3, trim); }
}
function ducaleClose(x0) {
  const w = 620, base = '#e2ad6c', light = '#efc590', dark = '#b5824a', trim = '#f6e9d1';
  const part = (x, ww, h) => { P(x, GY - h, ww, h, base); P(x, GY - h, 3, h, light); P(x + ww - 3, GY - h, 3, h, dark); P(x - 3, GY - h - 6, ww + 6, 6, trim); for (let i = x; i < x + ww; i += 6) P(i, GY - h - 16, 3, 10, trim); P(x - 3, GY - h - 18, ww + 6, 3, trim); };
  part(x0, w, 236); part(x0, 80, 276); part(x0 + w - 80, 80, 276); part(x0 + 240, 140, 282);
  P(x0, GY - 50, w, 50, '#e9c48f'); for (let y = GY - 48; y < GY; y += 8) P(x0, y, w, 2, '#c99b60'); for (let y = GY - 48, s = 0; y < GY; y += 8, s++) for (let x = x0 + (s % 2) * 14; x < x0 + w; x += 28) P(x, y, 2, 8, '#c99b60');
  P(x0, GY - 54, w, 4, trim);
  for (const fy of [GY - 110, GY - 168, GY - 226]) for (let wx = x0 + 12; wx < x0 + w - 16; wx += 28) { if (fy === GY - 226 && wx > x0 + 80 && wx < x0 + w - 96 && (wx < x0 + 240 || wx > x0 + 370)) continue; P(wx - 3, fy - 8, 18, 5, trim); gable(wx - 3, wx + 15, fy - 8, fy - 14, trim); P(wx, fy, 12, 32, '#3c3540'); P(wx, fy, 12, 2, '#5b5468'); P(wx - 2, fy + 32, 16, 3, trim); }
  P(x0 + 290, GY - 50, 40, 50, '#4b3226'); bigArch(x0 + 290, 40, GY - 62, '#4b3226'); P(x0 + 284, GY - 70, 52, 8, trim);
}

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaRasterizzazioneEDuomo() {
  WARM = mk(1, 1)[1];
  BIKE_PARKED = makeBikeParked();
  GH0 = GY - 66;
}
