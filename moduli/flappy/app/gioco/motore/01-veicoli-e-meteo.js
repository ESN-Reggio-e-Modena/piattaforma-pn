// Veicoli (auto, vespe, moto, bici, treni), traffico, stagioni e meteo, ostacoli.

import { body, glass, GY, H, lerp, mix, mk, P, PB, SHW, STEP, STYLES, W, wheel, X } from "./00-fondamenta.js";
import { FOLK_HR, FOLK_PA, FOLK_SH, FOLK_SK } from "./04-rasterizzazione-e-duomo.js";
import {
  assegnaBigTrain, assegnaBigTrainTimer, BIG_TRAINS, bigTrain, bigTrainTimer,
} from "./10-stazione-e-circuito.js";
import { AMBULANCE, BUSES } from "./19-ambulanza-e-tour-in-citta.js";
import { ZONES } from "./20-musei-e-via-battisti.js";
import { okCars, okMotos, prevZone, scheduleSceneWork, zone, zoneFade, ZX0 } from "./21-luci-e-giorno-notte.js";
import { AC, muted, noise, tone } from "./23-audio-base.js";
import { treniSuono, veicoloSuono } from "./24-audio-campioni-e-scene.js";
import { tile } from "./26-elementi-grafici.js";

// ---------------------------------------------------------------------
// Auto riconoscibili (sagome e colori, senza marchi)
// ---------------------------------------------------------------------
function prof(pts) {
  return x => {
    if (x <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) return lerp(x, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
    return pts[pts.length - 1][1];
  };
}
// spec: len, pts, glass [x0,x1,yb], wheels [[x,r],..], col [hl,base,shade], low (colore parte bassa), extra(pb, c)
export function makeCarSprite(spec) {
  const w = spec.len + 4, pb = new PB(w, 16), top = prof(spec.pts), bot = 10;
  body(pb, 1, spec.len, top, bot, spec.col);
  if (spec.low) for (let x = 2; x < spec.len; x++) { pb.set(x, bot, spec.low); pb.set(x, bot - 1, spec.low); }
  if (spec.glass) glass(pb, spec.glass[0], spec.glass[1], top, spec.glass[2], spec.glassCol || '#22303c');
  pb.set(spec.len, Math.round(top(spec.len)) + 1, '#fff3b0');
  pb.set(1, Math.round(top(1)) + 1, '#ff3b3b');
  if (spec.extra) spec.extra(pb, spec.col);
  for (const [wx, r] of spec.wheels) {
    for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
      const d = dx * dx + dy * dy; if (d > r * r + 0.5) continue;
      pb.set(wx + dx, 10 + dy, d === 0 ? '#d0d0d0' : d <= 2 ? (spec.rim || '#6a6a6a') : '#141414');
    }
  }
  if (spec.noWheels) for (const [wx, r] of spec.wheels) for (let dx = -r; dx <= r; dx++) for (let dy = 0; dy <= r; dy++) { if (dx * dx + dy * dy <= r * r + 0.5) pb.set(wx + dx, 10 + dy, 0); }
  pb.outline(spec.ol || '#1a0a08');
  return pb.canvas();
}
export const RED = ['#ff6a5e', '#d40000', '#8e0a0a'];
const shade3 = (h, l, s) => [h, l, s];
const LAMBO_COLS = [['#d8ff6a', '#7bd11a', '#4a8a0c'], ['#9fe0ff', '#2fa8f0', '#1a6aa8'], ['#fff07a', '#ffcc00', '#c99a00'], ['#ffb36a', '#ff7a00', '#b85400']];
const MAS_COLS = [['#6f97dd', '#1f3f7a', '#132a55'], ['#ffffff', '#eef0f2', '#b9bec4']];
export const MODELS = {
  f40: c => ({ len: 40, col: RED, low: '#2a2a2a', pts: [[1, 5.5], [9, 5], [14, 4], [17, 2.5], [24, 2.5], [28, 5], [33, 6.5], [39, 7.5]], glass: [17, 25, 4], wheels: [[9, 3], [32, 3]],
    extra: pb => { for (let x = 0; x < 9; x++) pb.set(x, 1, '#8e0a0a'); pb.set(3, 2, '#2a2a2a'); pb.set(3, 3, '#2a2a2a'); pb.set(6, 2, '#2a2a2a'); pb.set(6, 3, '#2a2a2a'); for (let x = 7; x < 15; x += 2) pb.set(x, 5, '#2a2a2a'); pb.set(21, 7, '#2a2a2a'); pb.set(22, 7, '#2a2a2a'); } }),
  daytona: c => ({ len: 42, col: RED, pts: [[1, 6], [6, 5], [13, 4], [16, 2.5], [27, 2.5], [31, 5], [36, 7], [41, 7.6]], glass: [14, 31, 5], wheels: [[9, 3], [33, 3]],
    extra: pb => { for (let y = 6; y < 10; y += 2) for (let x = 1; x < 6; x++) pb.set(x, y, '#2a0505'); for (let x = 13; x < 20; x++) pb.set(x, 8 - (x > 16 ? 1 : 0), '#2a0505'); } }),
  monza: c => ({ len: 42, col: RED, low: '#2a2a2a', pts: [[1, 6], [8, 5.5], [15, 5], [17, 4], [19, 4], [21, 5], [30, 6], [41, 7]], wheels: [[9, 3], [33, 3]],
    extra: pb => { pb.set(19, 2, '#ffffff'); pb.set(20, 2, '#ffffff'); pb.set(19, 3, '#ffffff'); pb.set(20, 3, '#22303c'); pb.set(23, 4, '#9fb5c8'); pb.set(23, 3, '#9fb5c8'); for (let x = 15; x < 18; x++) pb.set(x, 3, '#8e0a0a'); } }),
  pista: c => ({ len: 40, col: RED, low: '#1c1c1c', pts: [[1, 5.5], [8, 4.5], [13, 3.5], [16, 2], [23, 2], [28, 5], [34, 6.5], [39, 7.5]], glass: [16, 25, 4], wheels: [[9, 3], [31, 3]], rim: '#2a2a2a',
    extra: (pb) => { for (let x = 12; x < 18; x++) for (let y = 6; y < 9; y++) if (y - 6 < (x - 11)) pb.set(x, y, '#1c1c1c'); for (let x = 26; x < 39; x++) { const t = Math.round(prof([[28, 5], [34, 6.5], [39, 7.5]])(x)); pb.set(x, t, '#ffffff'); } for (let x = 1; x < 5; x++) pb.set(x, 4, '#1c1c1c'); } }),
  countach: c => ({ len: 40, col: c, pts: [[1, 5], [6, 4.5], [13, 3], [16, 2], [21, 2], [29, 6], [39, 7]], glass: [15, 24, 4], wheels: [[8, 3], [31, 3]],
    extra: pb => { for (let x = 12; x < 17; x++) for (let y = 5; y < 8; y++) if (x - 12 >= y - 5) pb.set(x, y, '#1a1a1a'); for (let x = 0; x < 9; x++) pb.set(x, 2, '#1a1a1a'); pb.set(4, 3, '#1a1a1a'); pb.set(4, 4, '#1a1a1a'); } }),
  huracan: c => ({ len: 40, col: c, low: '#1c1c1c', pts: [[1, 5], [7, 4.5], [13, 3], [17, 2], [22, 2], [30, 6], [39, 7.2]], glass: [15, 25, 4], wheels: [[9, 3], [31, 3]],
    extra: pb => { pb.set(25, 4, 0); for (let x = 11; x < 15; x++) pb.set(x, 8, '#1c1c1c'); pb.set(12, 7, '#1c1c1c'); pb.set(37, 6, '#fff3b0'); pb.set(36, 7, '#fff3b0'); } }),
  aventador: c => ({ len: 42, col: c, low: '#1c1c1c', pts: [[1, 4.5], [8, 4], [14, 3], [18, 1.8], [23, 1.8], [31, 6], [41, 7]], glass: [16, 26, 4], wheels: [[9, 3], [33, 3]],
    extra: pb => { for (let x = 5; x < 11; x++) for (let y = 5; y < 8; y++) pb.set(x, y, '#1a1a1a'); for (let x = 0; x < 6; x++) pb.set(x, 3, '#1a1a1a'); } }),
  mc20: c => ({ len: 40, col: c, low: '#1c1c1c', pts: [[1, 5.5], [6, 5], [12, 3.5], [16, 2], [23, 2], [29, 5.5], [39, 7]], glass: [15, 25, 4], wheels: [[9, 3], [31, 3]],
    extra: pb => { for (let x = 8; x < 14; x += 2) { pb.set(x, 4, '#1c1c1c'); pb.set(x, 5, '#1c1c1c'); } for (let y = 6; y < 9; y++) pb.set(14, y, '#1c1c1c'); } }),
  granturismo: c => ({ len: 44, col: c, pts: [[1, 6], [5, 5], [11, 2.5], [20, 2.5], [26, 6], [42, 6.5], [43, 7]], glass: [11, 23, 5], wheels: [[9, 3], [35, 3]],
    extra: pb => { for (const vx of [29, 31, 33]) pb.set(vx, 8, '#0a1430'); for (let y = 7; y <= 9; y++) pb.set(43, y, y % 2 ? '#d8dde3' : '#3a3f45'); pb.set(17, 3, 0); pb.set(17, 4, 0); pb.set(17, 5, 0); } }),
  zonda: () => ({ len: 42, col: ['#3a3a3a', '#141414', '#050505'], rim: '#d4a017', ol: '#000000', pts: [[1, 5], [13, 4.8], [15, 3.6], [20, 1.2], [25, 3.6], [28, 4.8], [41, 7]], glass: [16, 25, 4], glassCol: '#3a4a5a', wheels: [[9, 3], [33, 3]],
    extra: pb => { for (let x = 3; x < 40; x++) pb.set(x, 7, '#d4a017'); for (let x = 1; x < 9; x++) pb.set(x, 1, '#141414'); pb.set(4, 2, '#d4a017'); pb.set(4, 3, '#d4a017'); pb.set(1, 5, '#b0b0b0'); pb.set(2, 5, '#b0b0b0'); pb.set(1, 6, '#b0b0b0'); pb.set(2, 6, '#b0b0b0'); } }),
  huayra: () => ({ len: 42, col: ['#e8eef4', '#9fb3c8', '#5f7387'], low: '#2b2e33', pts: [[1, 5], [12, 4.6], [16, 4], [19, 3.5], [24, 3.8], [28, 5], [41, 7]], wheels: [[9, 3], [33, 3]],
    extra: pb => { pb.set(20, 2, '#2b2e33'); pb.set(21, 2, '#2b2e33'); pb.set(20, 3, '#e8b98f'); pb.set(25, 3, '#9fb5c8'); pb.set(25, 2, '#9fb5c8'); for (let x = 15; x < 18; x++) pb.set(x, 3, '#2b2e33'); pb.set(1, 5, '#b0b0b0'); pb.set(1, 6, '#b0b0b0'); } })
};
function f1Sprite(c1, c2, helmet) {
  const pb = new PB(44, 13), K = '#202020';
  for (let x = 11; x <= 28; x++) for (let y = 6; y <= 9; y++) pb.set(x, y, y === 6 ? c2 : c1);
  for (let x = 12; x <= 17; x++) for (let y = 3; y <= 5; y++) pb.set(x, y, y === 3 ? c2 : c1);
  for (let x = 29; x <= 40; x++) { const t = x < 35 ? 7 : 8; for (let y = t; y <= 9; y++) pb.set(x, y, y === t ? c2 : c1); }
  for (let x = 14; x <= 22; x++) pb.set(x, 8, c2);
  for (let x = 35; x <= 42; x++) { pb.set(x, 10, K); pb.set(x, 11, c1); } pb.set(42, 9, K);
  for (let y = 1; y <= 8; y++) { pb.set(1, y, K); pb.set(2, y, K); }
  for (let x = 1; x <= 9; x++) { pb.set(x, 1, c1); pb.set(x, 2, c2); }
  for (const [x, y] of [[20, 4], [21, 4], [20, 5], [21, 5]]) pb.set(x, y, helmet); pb.set(22, 5, '#26303b');
  for (const [x, y] of [[19, 4], [19, 3], [20, 3], [21, 3], [22, 3], [23, 3], [24, 4], [24, 5]]) pb.set(x, y, K);
  for (let x = 10; x <= 32; x++) pb.set(x, 10, K);
  wheel(pb, 7, 9, 4); wheel(pb, 34, 9, 3);
  pb.outline('#0a0a0a'); return pb.canvas();
}
export const F1_LIVERIES = [['#d40000', '#ffffff', '#ffd21f'], ['#c0c6cc', '#00a19c', '#1a1a1a'], ['#ff8000', '#1a2a5a', '#ff8000'], ['#1e2a5a', '#e10600', '#ffd21f'], ['#0a5c3a', '#c8f000', '#ffffff'], ['#f2f2f2', '#1f4f9e', '#e8402a'], ['#1f6fd0', '#ff3b8a', '#ffffff']];
export const F1_CARS = [];
export const STREET_CARS = [];   // riempita su richiesta con le auto in stile 3D (makeCar3D)
export let preparaAutoStrada = null, preparaAutoF1 = null;
export function assegnaPreparaAuto(fs, ff) { preparaAutoStrada = fs; preparaAutoF1 = ff; }
// vespe con uno o due passeggeri, più lente delle auto (vengono sorpassate)
function makeVespa(col, shirt, helmet, two) {
  const [c, x] = mk(22, 22), R = (a, b, w, h, k) => { x.fillStyle = k; x.fillRect(a, b, w, h); };
  const dk = shadeC(col, -0.25);
  if (two) { R(3, 9, 3, 6, '#3a4a6a'); R(2, 4, 4, 6, '#ec008c'); R(2, 1, 4, 3, '#f5f5f5'); R(6, 6, 3, 1, '#e8b98f'); }
  R(4, 13, 8, 5, col); R(3, 14, 1, 3, col); R(5, 12, 6, 1, '#3a2a20'); R(9, 17, 8, 2, dk); R(15, 9, 3, 9, col); R(16, 8, 2, 1, col);
  R(16, 17, 5, 1, col); R(17, 5, 1, 4, '#5a5a5a'); R(15, 5, 5, 1, '#3a3a3a'); R(19, 6, 2, 2, '#fff3c4'); R(3, 14, 1, 1, '#ff3a2a');
  R(4, 18, 4, 4, '#1a1a1a'); R(5, 19, 2, 2, '#9a9a9a'); R(16, 18, 4, 4, '#1a1a1a'); R(17, 19, 2, 2, '#9a9a9a');
  R(7, 4, 4, 8, shirt); R(9, 10, 5, 2, '#2f3a5a'); R(13, 11, 2, 6, '#2f3a5a'); R(13, 17, 3, 1, '#1a1a1a');
  R(10, 5, 6, 1, '#e8b98f'); R(7, 0, 4, 4, helmet); R(11, 2, 1, 2, '#e8b98f'); R(10, 1, 2, 1, '#9ad0ff');
  const id = x.getImageData(0, 0, 22, 22), d = id.data, out = [];
  for (let yy = 0; yy < 22; yy++) for (let xx = 0; xx < 22; xx++) { if (d[(yy * 22 + xx) * 4 + 3]) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const u = xx + a, v = yy + b; return u >= 0 && v >= 0 && u < 22 && v < 22 && d[(v * 22 + u) * 4 + 3]; })) out.push([xx, yy]); }
  out.forEach(([a, b]) => R(a, b, 1, 1, '#1a1208'));
  return c;
}
let SHC;
export function shadeC(h, k) { const key = h + k; if (SHC.has(key)) return SHC.get(key); const r = shadeC0(h, k); SHC.set(key, r); return r; }
function shadeC0(h, k) { const n = parseInt(h.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * (1 + k)))); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join(''); }
let VESPE;
// --- moto: sprite disegnati qui, rivolti a destra; la copia specchiata va nell'altro senso ---
function makeMoto(kind, col, col2, shirt, helmet) {
  const Wd = 31, Hd = 24, [c, x] = mk(Wd, Hd), R = (a, b, w, h, k) => { x.fillStyle = k; x.fillRect(a, b, w, h); };
  const line = (x0, y0, x1, y1, k) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) R(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1, k); };
  const dk = shadeC(col, -0.3), li = mix(col, '#ffffff', 0.4), sk = '#e8b98f', pa = '#2f3a5a', chrome = '#c8ccd0';
  const wheel = (cx, rim) => { for (let j = -4; j <= 4; j++) { const hw = Math.round(Math.sqrt(16.5 - j * j)); R(cx - hw, 19 + j, hw * 2 + 1, 1, '#1a1a1a'); } for (let j = -2; j <= 2; j++) { const hw = Math.round(Math.sqrt(4.5 - j * j)); R(cx - hw, 19 + j, hw * 2 + 1, 1, rim); } R(cx, 19, 1, 1, '#2a2a2a'); };
  if (kind === 'sport') {
    wheel(6, '#8a8a8a'); wheel(24, '#8a8a8a'); line(6, 19, 12, 15, '#3a3a3a'); line(24, 19, 22, 10, col2);
    R(9, 12, 10, 4, '#2a2a2a'); R(11, 13, 5, 2, '#6a6a6a'); R(10, 16, 7, 1, chrome);
    R(2, 9, 5, 2, col); R(1, 8, 3, 1, col); R(1, 9, 1, 1, '#ff3a2a'); R(7, 10, 5, 1, '#1a1a1a');
    R(12, 8, 5, 3, col); R(12, 8, 5, 1, li);
    R(17, 8, 6, 2, col); R(17, 10, 8, 2, col); R(18, 12, 7, 2, col); R(17, 8, 6, 1, li); R(19, 11, 4, 2, dk); R(23, 6, 2, 2, '#cfd8dc'); R(25, 10, 1, 2, '#fff3c4');
    R(9, 6, 3, 3, shirt); R(12, 5, 4, 3, shirt); R(16, 7, 4, 1, shirt); R(20, 8, 1, 1, '#2a2a2a'); R(16, 3, 4, 4, helmet); R(19, 4, 1, 2, '#3a5a8a');
    R(10, 9, 5, 2, pa); R(13, 11, 2, 3, pa); R(13, 14, 3, 1, '#1a1a1a');
  } else if (kind === 'cruiser') {
    wheel(6, '#4a7ac0'); wheel(25, '#4a7ac0'); line(25, 19, 21, 6, chrome);
    R(1, 13, 8, 2, col); R(1, 13, 8, 1, '#ffffff'); R(8, 12, 5, 2, '#1a1a3a');
    R(12, 14, 8, 4, '#2a4a8a'); R(13, 14, 2, 3, chrome); R(16, 14, 2, 3, chrome); R(9, 18, 11, 1, chrome);
    R(13, 9, 7, 3, col); R(13, 9, 7, 1, '#ffffff'); R(14, 10, 3, 1, li);
    R(19, 5, 4, 1, '#1a1a3a'); R(22, 8, 2, 2, '#2a4a8a'); R(24, 8, 1, 2, '#ffe08a'); R(21, 14, 7, 1, col); R(21, 13, 6, 1, '#ffffff');
    R(9, 1, 4, 4, helmet); R(12, 2, 1, 2, '#3a5a8a'); R(9, 5, 4, 6, shirt); R(13, 6, 6, 1, shirt); R(19, 6, 1, 1, sk); R(11, 11, 5, 2, pa); R(16, 12, 2, 3, pa); R(16, 15, 3, 1, '#1a1a1a');
  } else if (kind === 'cafe') {
    wheel(6, '#c8c8c8'); wheel(24, '#c8c8c8'); line(24, 19, 22, 8, '#d8d8d8');
    R(3, 9, 4, 3, col); R(3, 9, 1, 1, '#e8251a'); R(7, 10, 6, 1, '#2a2a2a');
    R(12, 7, 7, 4, col); R(13, 7, 3, 1, li); R(9, 12, 6, 2, '#efefef'); R(11, 13, 7, 4, '#9a9a9a'); for (let i = 12; i < 18; i += 2) R(i, 13, 1, 4, '#7a7a7a'); R(8, 18, 12, 1, '#d8d8d8');
    R(21, 6, 3, 3, '#ffe040'); R(20, 6, 1, 3, '#3a3a3a'); R(19, 8, 3, 1, '#5a5a5a'); R(21, 14, 6, 1, col);
    R(12, 1, 4, 4, helmet); R(15, 2, 1, 2, '#3a5a8a'); R(10, 5, 4, 4, shirt); R(13, 6, 3, 2, shirt); R(15, 7, 5, 1, shirt); R(20, 7, 1, 1, sk); R(11, 9, 5, 2, pa); R(14, 11, 2, 3, pa); R(14, 14, 3, 1, '#1a1a1a');
  } else { // chopper con la forcella lunga
    wheel(5, '#b8b8b8'); wheel(26, '#b8b8b8'); line(26, 19, 19, 4, chrome);
    R(1, 13, 7, 2, col); R(1, 13, 1, 2, '#e8251a'); R(6, 8, 1, 6, chrome); R(8, 13, 4, 2, '#c98a3a');
    R(12, 10, 5, 3, col); R(13, 10, 3, 1, li); R(12, 14, 6, 4, '#9a9a9a'); R(13, 15, 2, 1, '#e8e8e8'); R(9, 18, 12, 1, '#b8b8b8');
    R(17, 1, 1, 4, chrome); R(17, 1, 3, 1, chrome); R(20, 7, 2, 2, '#ffe040');
    R(7, 3, 4, 4, helmet); R(10, 4, 1, 2, '#3a5a8a'); R(7, 7, 4, 6, shirt); R(11, 6, 5, 1, shirt); R(16, 5, 1, 2, sk); R(10, 13, 6, 2, pa); R(16, 14, 3, 1, pa); R(19, 14, 2, 2, '#1a1a1a');
  }
  // contorno scuro, come le vespe e le bici del gioco
  const id = x.getImageData(0, 0, Wd, Hd), d = id.data, out = [];
  for (let yy = 0; yy < Hd; yy++) for (let xx = 0; xx < Wd; xx++) { if (d[(yy * Wd + xx) * 4 + 3]) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const u = xx + a, v = yy + b; return u >= 0 && v >= 0 && u < Wd && v < Hd && d[(v * Wd + u) * 4 + 3]; })) out.push([xx, yy]); }
  out.forEach(([a, b]) => R(a, b, 1, 1, '#1a1208'));
  return c;
}
// moto nello stesso stile delle auto: niente contorno nero, luce in alto, e il lato lontano che si vede dietro (tre quarti)
function moto3D(img) {
  const w = img.width, h = img.height, [c0, x0] = mk(w, h); x0.drawImage(img, 0, 0);
  const id = x0.getImageData(0, 0, w, h), d = id.data;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] && d[i] === 26 && d[i + 1] === 18 && d[i + 2] === 8) d[i + 3] = 0;
  x0.putImageData(id, 0, 0);
  const [c, x] = mk(w + 2, h + 1), [cb, xb] = mk(w, h);
  xb.drawImage(c0, 0, Math.ceil(h * 0.55), w, h, 0, Math.ceil(h * 0.55), w, h); xb.globalCompositeOperation = 'source-atop'; xb.fillStyle = 'rgba(20,20,28,0.55)'; xb.fillRect(0, 0, w, h);
  x.drawImage(cb, 0, 0); x.drawImage(c0, 2, 1);
  const id2 = x.getImageData(0, 0, w + 2, h + 1), e = id2.data, W2 = w + 2;
  for (let yy = 2; yy < h + 1; yy++) for (let xx = 2; xx < W2; xx++) { const i = (yy * W2 + xx) * 4, up = ((yy - 1) * W2 + xx) * 4; if (e[i + 3] && !e[up + 3]) { e[i] = Math.min(255, e[i] + 60); e[i + 1] = Math.min(255, e[i + 1] + 60); e[i + 2] = Math.min(255, e[i + 2] + 60); } }
  x.putImageData(id2, 0, 0);
  return c;
}
function mirrored(img) { const [c, x] = mk(img.width, img.height); x.translate(img.width, 0); x.scale(-1, 1); x.drawImage(img, 0, 0); return c; }
let MOTOS;
const CAR_TYPES = STREET_CARS;
// varianti per la catena di montaggio Maserati
let MC20_PRIMER;
// colori della verniciatura in fabbrica: blu, rosso, giallo, nero (ben diversi dalla scocca grigia)
export let FACTORY_COLS;
let MC20_PAINT;
let MC20_DONE;
export const FACTORY_SPRAY = ['rgba(31,63,122,0.45)', 'rgba(192,57,43,0.45)', 'rgba(242,194,0,0.5)', 'rgba(20,20,24,0.45)'];

export let cars = [], carTimer = 2, carBag = [];
function makeBike(shirt, f) {
  const pb = new PB(16, 16), k = '#2a2a2a', fr = '#c0392b', sk = '#e8b98f';
  const ring = (cx, cy) => { for (let a = 0; a < 16; a++) pb.set(Math.round(cx + Math.cos(a * Math.PI / 8) * 3), Math.round(cy + Math.sin(a * Math.PI / 8) * 3), k); };
  ring(4, 12); ring(12, 12);
  [[5, 11], [6, 10], [7, 10], [8, 10], [9, 10], [10, 10], [11, 11], [7, 11], [8, 12], [6, 9], [11, 9]].forEach(([x, y]) => pb.set(x, y, fr));
  pb.set(10, 8, k); pb.set(11, 8, k); pb.set(12, 8, k); pb.set(5, 8, k); pb.set(6, 8, k);
  [[6, 7], [7, 6], [8, 5], [9, 5], [7, 7]].forEach(([x, y]) => pb.set(x, y, shirt));
  pb.set(10, 6, shirt); pb.set(11, 7, sk);
  pb.set(9, 3, sk); pb.set(10, 3, sk); pb.set(9, 4, sk); pb.set(10, 4, sk); pb.set(9, 2, '#5a3b22'); pb.set(10, 2, '#5a3b22');
  (f ? [[6, 8], [7, 9], [7, 10], [8, 11]] : [[7, 8], [8, 9], [9, 10], [9, 11]]).forEach(([x, y]) => pb.set(x, y, '#2f4a7a'));
  return pb.canvas();
}
const BIKE_SHIRTS = ['#ffd21f', '#1f4f9e', '#e8402a', '#3c9a4a', '#ffffff'];
export let BIKES;
export let parked = [], parkGap = 0, motos = [], motoTimer = 1.5, bikes = [], bikeTimer = 3, dogs = [], dogTimer = 4, folk = [], folkTimer = 0;
function makeTrain(kind) {
  const carW = 46, n = 3, w = carW * n + 6, h = 11;
  const pb = new PB(w, h), lit = new PB(w, h);
  const fr = kind === 'freccia';
  const top = fr ? '#c8102e' : '#f2f4f5', low = fr ? '#aeb4ba' : '#2e8b57', stripe = fr ? '#7d838a' : '#1f5fa8';
  for (let x = 0; x < w; x++) {
    const dn = w - 1 - x, t = dn < 10 ? 1 + Math.round((10 - dn) * 0.45) : 1;
    for (let y = t; y < 9; y++) pb.set(x, y, y === t ? '#5a5a5a' : y < 5 ? top : y === 5 ? stripe : low);
    if (dn >= 4 && dn < 9) pb.set(x, t + 1, '#26303b');
    if (x % carW === carW - 1) for (let y = 2; y < 9; y++) pb.set(x, y, '#3a3a3a');
  }
  for (let x = 4; x < w - 12; x++) if (x % 5 < 3 && x % carW > 2 && x % carW < carW - 3) { pb.set(x, 3, '#26303b'); lit.set(x, 3, '#ffe08a'); }
  for (let x = 3; x < w - 3; x += 6) { pb.set(x, 9, '#222'); pb.set(x + 1, 9, '#222'); }
  pb.set(w - 2, 6, '#fff3b0'); lit.set(w - 2, 6, '#fff3b0');
  return { img: pb.canvas(), lit: lit.canvas() };
}
let TRAINS;
let train = null, trainTimer = 6;
export let flock = null, flockTimer = 8;
const DEPTHP = 0.3;
const RIPARTENZA_S = 28;   // secondi tra una partenza e l'altra in autodromo
export const GRIGLIA = { z: null, lead: null, go: 0, t0: 0, riparti: false };
export function updateTraffic(scroll) {
  // auto: due corsie, le più veloci sorpassano
  const raceT = performance.now() / 1000;
  if (ZONES[zone].race && ZX0[zone] !== undefined && GRIGLIA.z !== ZX0[zone]) {   // si entra in pista: la griglia di partenza davanti
    if (preparaAutoF1) preparaAutoF1();
    GRIGLIA.z = ZX0[zone]; GRIGLIA.go = 0; GRIGLIA.t0 = raceT; cars = cars.filter(c => !c.race || (GRIGLIA.riparti && c.x < W - 140)); GRIGLIA.riparti = false;
    veicoloSuono('partenza');   // il rombo delle auto in griglia: la partenza vera arriva insieme a quella del suono
    const ord = F1_CARS.map((_, i) => i).sort(() => Math.random() - 0.5);
    for (let k = 0; k < 6; k++) {
      const t = F1_CARS[ord[k % ord.length]], len = t.img.width, lane = k % 2, base = t.v[0] + Math.random() * (t.v[1] - t.v[0]);
      const c = { t, x: W - 10 - k * (len + 6), v: 0, base, b0: base, race: true, ph: Math.random() * 6, lane, yb: lane ? GY + 1 : GY - 2, grid: k + 1 };
      cars.push(c); if (k === 0) GRIGLIA.lead = c;
    }
    carTimer = 9;
  }
  // ogni tanto si riparte: la griglia si riforma sul bordo e il rombo della partenza ricomincia (le auto già in pista restano, quelle sul bordo destro lasciano posto)
  if (ZONES[zone].race && GRIGLIA.go && raceT - GRIGLIA.go > RIPARTENZA_S) { GRIGLIA.z = null; GRIGLIA.riparti = true; }
  if (GRIGLIA.lead && !GRIGLIA.go && (GRIGLIA.lead.x < W * 0.4 || raceT - GRIGLIA.t0 > 1.8)) GRIGLIA.go = raceT;   // luci spente: si parte
  for (const c of cars) {
    const len = c.t.img.width;
    if (c.grid) {
      if (!GRIGLIA.go || raceT < GRIGLIA.go + (c.grid - 1) * 0.12) { c.v = 0; c.x -= scroll; continue; }
      c.v = Math.min(c.b0, c.v + 0.06); if (c.v >= c.b0 - 0.01) c.grid = 0;
      c.x += c.v - scroll; continue;
    }
    if (c.race) c.base = c.b0 + Math.sin(raceT * 1.2 + c.ph) * 0.8;   // in pista la velocità cambia: si sorpassano a vicenda
    const ahead = cars.filter(o => o !== c && o.lane === c.lane && o.x > c.x && o.x - c.x < len + 12).sort((a, b) => a.x - b.x)[0];
    if (ahead) {
      const other = 1 - c.lane;
      const free = !cars.some(o => o !== c && o.lane === other && o.x > c.x - 50 && o.x < c.x + len + 20);
      if (free && ahead.v < c.base - 0.15) c.lane = other; else c.v = Math.min(c.v, ahead.v);
    } else {
      c.v += (c.base - c.v) * 0.04;
      if (c.lane === 0 && !cars.some(o => o !== c && o.lane === 1 && o.x > c.x - 46 && o.x < c.x + len + 34)) c.lane = 1;
    }
    const yb = c.lane === 0 ? GY - 2 : GY + 1;
    c.yb += (yb - c.yb) * 0.1;
    c.x += c.v - scroll;
  }
  cars = cars.filter(c => (c.x > -80 || (c.grid && c.x > -260)) && c.x < W + 80);   // chi parte dal fondo della griglia rientra in sorpasso
  if ((ZONES[zone].cars || ZONES[zone].race) && (zoneFade >= 1 || okCars(prevZone)) && (carTimer -= STEP) <= 0) {
    carTimer = 2.5 + Math.random() * 4;
    if (ZONES[zone].race) { if (preparaAutoF1) preparaAutoF1(); } else if (!STREET_CARS.length && preparaAutoStrada) preparaAutoStrada();
    const pool = ZONES[zone].race ? F1_CARS : STREET_CARS;
    if (!carBag.length || carBag.pool !== pool) { carBag = pool.map((_, i) => i).sort(() => Math.random() - 0.5); carBag.pool = pool; }
    let t = pool[carBag.pop()]; if (ZONES[zone].bus && Math.random() < 0.5) t = BUSES[Math.floor(Math.random() * BUSES.length)];
    if (!ZONES[zone].race && Math.random() < 0.08) t = AMBULANCE;
    const base = t.v[0] + Math.random() * (t.v[1] - t.v[0]);
    if (ZONES[zone].race) carTimer = 0.4 + Math.random() * 0.9;
    const lane = cars.some(o => o.lane === 1 && o.x < 20) ? 0 : 1;
    if (!cars.some(o => o.lane === lane && o.x < 10)) {
      const race = !!ZONES[zone].race;
      cars.push({ t, x: -t.img.width - 4, v: base, base, b0: base, race, ph: Math.random() * 6, lane, yb: lane ? GY + 1 : GY - 2 }); veicoloSuono(race ? 'f1' : t.amb ? 'ambulanza' : 'auto', 1);
      // in pista arrivano spesso in gruppo, una dietro l'altra, pronte a darsi battaglia
      if (race && Math.random() < 0.85) { const t2 = pool[Math.floor(Math.random() * pool.length)], b2 = base + 0.3; cars.push({ t: t2, x: -t.img.width - t2.img.width - 18, v: b2, base: b2, b0: b2, race, ph: Math.random() * 6, lane: 1 - lane, yb: lane ? GY - 2 : GY + 1 }); }
    }
  }
  cars.sort((a, b) => a.yb - b.yb);
  // auto parcheggiate a bordo strada (sui Viali): ferme sulla corsia più lontana, chi passa sta sull'altra
  for (const p of parked) p.x -= scroll;
  parked = parked.filter(p => p.x > -80);
  if (ZONES[zone].parked) {
    if (!STREET_CARS.length && preparaAutoStrada) preparaAutoStrada();
    for (const c of cars) c.lane = 1;
    parkGap -= scroll;
    if (parkGap <= 0) { const t = STREET_CARS[Math.floor(Math.random() * STREET_CARS.length)]; parked.push({ img: t.img, x: W + 60, yb: GY - 1 }); parkGap = t.img.width + 8 + (Math.random() < 0.3 ? 40 + Math.random() * 60 : Math.random() * 10); }
  }
  // moto e vespe: nei due sensi di marcia (chi va verso sinistra sta sulla corsia più lontana)
  for (const m of motos) m.x += m.v - scroll;
  motos = motos.filter(m => m.x > -60 && m.x < W + 60);
  if (ZONES[zone].cars && !ZONES[zone].race && (zoneFade >= 1 || okMotos(prevZone)) && (motoTimer -= STEP) <= 0) {
    motoTimer = 1.8 + Math.random() * 3;
    const t = MOTOS[Math.floor(Math.random() * MOTOS.length)], dir = Math.random() < 0.5 ? 1 : -1;
    if (dir > 0) motos.push({ img: t.r, x: -34, v: 1.7 + Math.random() * 0.6, yb: GY });
    else motos.push({ img: t.l, x: W + 34, v: -(0.9 + Math.random() * 0.6), yb: GY }); veicoloSuono(t.suono, dir);
  }
  // biciclette sotto i portici
  for (const b of bikes) { b.x += b.v - scroll; b.f += b.v * 0.12; }
  bikes = bikes.filter(b => b.x > -30 && b.x < W + 30);
  if (ZONES[zone].bikes && (bikeTimer -= STEP) <= 0) {
    bikeTimer = 3 + Math.random() * 5;
    const v = 0.5 + Math.random() * 0.5;
    bikes.push({ x: v - scroll < 0 ? W + 10 : -18, v, f: 0, s: Math.floor(Math.random() * BIKES.length) }); veicoloSuono('bici', v - scroll < 0 ? -1 : 1);
  }
  // passanti a piedi, creati a caso: in tutte le zone all'aperto
  for (const f of folk) f.x += f.v - scroll;
  folk = folk.filter(f => f.x > -40 && f.x < W + 60);
  {
    const zf = ZONES[zone];
    if (zf.out >= 1 && !zf.race && !zf.level && zone !== 'stadio' && (folkTimer -= STEP) <= 0 && folk.length < 7) {
      folkTimer = 0.8 + Math.random() * 1.8;
      const rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)];
      const kind = pick(['walk', 'walk', 'walk', 'bags', 'phone', 'couple', 'kid', 'old', 'look', 'scoot', 'scoot']);
      const v = kind === 'look' ? 0 : (rnd() < 0.5 ? -1 : 1) * (kind === 'old' ? 0.07 + rnd() * 0.05 : kind === 'scoot' ? 0.7 + rnd() * 0.5 : 0.15 + rnd() * 0.2);
      folk.push({ x: v - scroll < 0 ? W + 20 + rnd() * 30 : -20, v, kind, sh: pick(FOLK_SH), sh2: pick(FOLK_SH), pa: pick(FOLK_PA), sk: pick(FOLK_SK), sk2: pick(FOLK_SK), hr: pick(FOLK_HR), hr2: pick(FOLK_HR), bag: pick(FOLK_SH), ph: rnd() * 6, yo: Math.floor(rnd() * 3) });
    }
  }
  // passanti con il cane al guinzaglio (solo all'aperto, su marciapiedi e prati)
  for (const d of dogs) { d.x += d.v - scroll; d.f += Math.abs(d.v) * 0.15; if ((d.ab = (d.ab === undefined ? 1 + Math.random() * 4 : d.ab) - STEP) <= 0 && d.x > 0 && d.x < W) { d.ab = 5 + Math.random() * 8; veicoloSuono('cane', d.v, d.k); } }
  dogs = dogs.filter(d => d.x > -40 && d.x < W + 40);
  const zz = ZONES[zone];
  if (zz.out >= 1 && !zz.race && !zz.level && zone !== 'stadio' && (dogTimer -= STEP) <= 0) {
    dogTimer = 5 + Math.random() * 7;
    const v = (Math.random() < 0.5 ? 1 : -1) * (0.25 + Math.random() * 0.25);
    dogs.push({ x: v - scroll < 0 ? W + 20 : -24, v, f: 0, k: Math.floor(Math.random() * 6) });
  }
  // treno sul viadotto
  if (train) { train.x += train.dir * train.v - scroll * DEPTHP; if (train.x < -200 || train.x > W + 200) train = null; }
  else if ((trainTimer -= STEP) <= 0) {
    trainTimer = 14 + Math.random() * 16;
    const dir = Math.random() < 0.5 ? 1 : -1, k = TRAINS[Math.floor(Math.random() * 2)];
    train = { k, dir, v: 1.6 + Math.random() * 0.8, x: dir > 0 ? -k.img.width - 10 : W + 10 };
  }
  // treni in stazione
  if (bigTrain) { bigTrain.x += bigTrain.dir * bigTrain.v - scroll * 0.5; if (bigTrain.x < -bigTrain.k.img.width - 40 || bigTrain.x > W + 40) assegnaBigTrain(null); }
  else if ((zone === 'stazione' || prevZone === 'stazione') && (assegnaBigTrainTimer(bigTrainTimer - (STEP))) <= 0) {
    assegnaBigTrainTimer(3 + Math.random() * 5);
    const dir = Math.random() < 0.5 ? 1 : -1, k = BIG_TRAINS[Math.floor(Math.random() * 2)];
    assegnaBigTrain({ k, dir, v: 1.4 + Math.random() * 1.6, x: dir > 0 ? -k.img.width : W });
    treniSuono(bigTrain);
  }
  // stormo di uccellini
  if (flock) { flock.x += -0.45 - scroll * 0.1; flock.t += STEP; if (flock.x < -40) flock = null; }
  else if ((flockTimer -= STEP) <= 0) { flockTimer = 10 + Math.random() * 14; flock = { x: W + 10, y: 30 + Math.random() * 70, t: 0 }; }
}


// ---------------------------------------------------------------------
// STAGIONI E METEO
// ---------------------------------------------------------------------
const SEASON_SEC = 45;                 // durata di ogni stagione (secondi)
export const SEASONS = [
  { name: 'PRIMAVERA', tint: ['#ffe9f2', 0.06], meteo: { sereno: 65, nuvoloso: 35 } },
  { name: 'ESTATE',    tint: ['#fff1c0', 0.06], meteo: { sereno: 80, nuvoloso: 20 } },
  { name: 'AUTUNNO',   tint: ['#ffc98a', 0.12], meteo: { sereno: 55, nuvoloso: 45 } },
  { name: 'INVERNO',   tint: ['#dfe9f5', 0.20], meteo: { sereno: 30, nuvoloso: 25, neve: 45 } }
];
export const WEATHER = {
  sereno:    { name: 'SERENO',    dark: 0,    grey: 0,   rain: 0,   snow: 0,   fog: 0 },
  nuvoloso:  { name: 'NUVOLOSO',  dark: 0.18, grey: 0.8, rain: 0,   snow: 0,   fog: 0 },
  pioggia:   { name: 'PIOGGIA',   dark: 0.32, grey: 1,   rain: 1,   snow: 0,   fog: 0 },
  temporale: { name: 'TEMPORALE', dark: 0.45, grey: 1,   rain: 1.6, snow: 0,   fog: 0 },
  neve:      { name: 'NEVE',      dark: 0.16, grey: 0.7, rain: 0,   snow: 1,   fog: 0 },
  nebbia:    { name: 'NEBBIA',    dark: 0.08, grey: 0.3, rain: 0,   snow: 0,   fog: 1 }
};
export let seasonIdx = 0, prevSeason = 0, seasonClock = 0, seasonFade = 1;
export let weatherKey = 'sereno', weatherClock = 12;
export const wx = { dark: 0, grey: 0, rain: 0, snow: 0, fog: 0 };
export let parts = [], lightning = 0, nextBolt = 3;
function pickWeather() {
  const m = SEASONS[seasonIdx].meteo; let tot = 0; for (const k in m) tot += m[k];
  let r = Math.random() * tot; for (const k in m) { r -= m[k]; if (r <= 0) return k; } return 'sereno';
}
function thunder() { if (muted || !AC) return; noise(0.9, 0.22); tone('sine', 70, 40, 0.9, 0.12); }
export function updateWeather(scroll) {
  seasonClock += STEP; weatherClock -= STEP;
  if (seasonClock >= SEASON_SEC) {
    seasonClock = 0; prevSeason = seasonIdx; seasonIdx = (seasonIdx + 1) % 4; seasonFade = 0;
    weatherKey = pickWeather(); weatherClock = 15 + Math.random() * 12;
    scheduleSceneWork();
  }
  if (weatherClock <= 0) { weatherKey = pickWeather(); weatherClock = 15 + Math.random() * 12; }
  seasonFade = Math.min(1, seasonFade + STEP / 3);
  const tg = WEATHER[weatherKey];
  for (const k in wx) wx[k] += (tg[k] - wx[k]) * 0.01;
  const leaves = seasonIdx === 2 && weatherKey !== 'pioggia' ? 0.5 : 0;
  const petals = seasonIdx === 0 && weatherKey === 'sereno' ? 0.25 : 0;
  // nuove particelle
  const add = (n, f) => { let k = n; while (k > 0) { if (Math.random() < k) f(); k -= 1; } };
  add(wx.rain * 3, () => parts.push({ t: 0, x: Math.random() * (W + 60), y: -6, vx: -1.2, vy: 5 + Math.random() * 1.5 }));
  add(wx.snow * 0.9, () => parts.push({ t: 1, x: Math.random() * (W + 40), y: -4, vx: -0.3, vy: 0.5 + Math.random() * 0.6, ph: Math.random() * 6, big: Math.random() < 0.3 }));
  add(leaves * 0.12, () => parts.push({ t: 2, x: W + 4, y: Math.random() * 200, vx: -1, vy: 0.4 + Math.random() * 0.4, ph: Math.random() * 6, c: ['#d9622b', '#e7a33a', '#b4432a'][Math.floor(Math.random() * 3)] }));
  add(petals * 0.12, () => parts.push({ t: 2, x: W + 4, y: Math.random() * 200, vx: -0.8, vy: 0.3 + Math.random() * 0.3, ph: Math.random() * 6, c: Math.random() < 0.5 ? '#ffc4dc' : '#ffffff' }));
  for (const q of parts) {
    q.x += q.vx - scroll * (q.t === 0 ? 0.3 : 0.6);
    q.y += q.vy;
    if (q.t) { q.ph += 0.05; q.x += Math.sin(q.ph) * 0.4; }
  }
  parts = parts.filter(q => q.y < GY + 2 && q.x > -10);
  if (parts.length > 160) parts.splice(0, parts.length - 160);
  // fulmini
  if (weatherKey === 'temporale' && wx.rain > 0.8) {
    if ((nextBolt -= STEP) <= 0) { lightning = 1; nextBolt = 4 + Math.random() * 7; setTimeout(thunder, 300 + Math.random() * 500); }
  }
  lightning = Math.max(0, lightning - STEP * 2.5);
}
export function drawParts() {
  X.fillStyle = 'rgba(205,225,255,0.75)';
  for (const q of parts) {
    if (q.t === 0) X.fillRect(Math.round(q.x), Math.round(q.y), 1, 3);
    else if (q.t === 1) P(Math.round(q.x), Math.round(q.y), q.big ? 2 : 1, q.big ? 2 : 1, '#ffffff');
    else P(Math.round(q.x), Math.round(q.y), 2, 1, q.c);
  }
}
export function tileFade(list, idx, prev, fade, off, y) {
  if (fade < 1) { tile(list[prev], off, y); X.globalAlpha = fade; }
  tile(list[idx], off, y); X.globalAlpha = 1;
}
export let CAP_H, BASE_H;
let LIT_STYLES = Object.create(null);
export function illuminaCanvasColonna(src, x0 = 0) {
  const [c, x] = mk(src.width, src.height); x.drawImage(src, 0, 0);
  const w = c.width, h = c.height, d = x.getImageData(0, 0, w, h), a = d.data;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = (j * w + i) * 4; if (!a[k + 3]) continue;
    const lum = (a[k] * 0.3 + a[k + 1] * 0.59 + a[k + 2] * 0.11) / 255; if (lum < 0.3) continue;   // il contorno scuro non si tocca
    const u = (i - x0) / 32, luce = 0.2 + (u > 0.14 && u < 0.36 ? 0.22 : u > 0.36 && u < 0.46 ? 0.1 : 0);
    for (let q = 0; q < 3; q++) a[k + q] = Math.round(a[k + q] + (255 - a[k + q]) * luce);
  }
  x.putImageData(d, 0, 0);
  return c;
}
function stileIlluminato(nome) {
  if (LIT_STYLES[nome]) return LIT_STYLES[nome];
  const S = STYLES[nome];
  return (LIT_STYLES[nome] = {
    shaft: illuminaCanvasColonna(S.shaft, -3),
    cap: illuminaCanvasColonna(S.cap, 0),
    base: illuminaCanvasColonna(S.base, 0),
  });
}

export function renderObstacle(o) {
  const [c, x] = mk(32, H), S = stileIlluminato(o.style);
  const sTop = o.b + CAP_H - 1, sBot = GY - BASE_H + 1;
  if (sBot > sTop) x.drawImage(S.shaft, 0, 0, SHW, sBot - sTop, 3, sTop, SHW, sBot - sTop);
  x.drawImage(S.base, 0, GY - BASE_H + 1);
  x.drawImage(S.cap, 0, o.b);
  // in alto la stessa colonna, capovolta
  x.setTransform(1, 0, 0, -1, 0, o.t);
  const len = o.t + 4;
  x.drawImage(S.shaft, 0, 0, SHW, len, 3, CAP_H - 1, SHW, len);
  x.drawImage(S.cap, 0, 0);
  x.setTransform(1, 0, 0, 1, 0, 0);
  o.img = c;
}

// Variabili di questo modulo che altri moduli devono poter assegnare (un import non si può riassegnare):
export const assegnaCars = (v) => (cars = v);
export const assegnaCarTimer = (v) => (carTimer = v);
export const assegnaParked = (v) => (parked = v);
export const assegnaParkGap = (v) => (parkGap = v);
export const assegnaMotos = (v) => (motos = v);
export const assegnaMotoTimer = (v) => (motoTimer = v);
export const assegnaBikes = (v) => (bikes = v);
export const assegnaBikeTimer = (v) => (bikeTimer = v);
export const assegnaDogs = (v) => (dogs = v);
export const assegnaDogTimer = (v) => (dogTimer = v);
export const assegnaFolk = (v) => (folk = v);
export const assegnaFolkTimer = (v) => (folkTimer = v);
export const assegnaSeasonIdx = (v) => (seasonIdx = v);
export const assegnaPrevSeason = (v) => (prevSeason = v);
export const assegnaSeasonClock = (v) => (seasonClock = v);
export const assegnaSeasonFade = (v) => (seasonFade = v);
export const assegnaWeatherKey = (v) => (weatherKey = v);
export const assegnaWeatherClock = (v) => (weatherClock = v);
export const assegnaParts = (v) => (parts = v);

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaVeicoliEMeteo() {
  LIT_STYLES = Object.create(null);
  SHC = new Map();
  VESPE = [['#a8d8c8', '#c0392b', '#f5f5f5', 0], ['#c0392b', '#2f6e8e', '#1a1a1a', 1], ['#f4efe2', '#3c7a3a', '#c0392b', 0], ['#2e5aa8', '#ffd21f', '#f5f5f5', 1], ['#ffd21f', '#1a1a1a', '#2e5aa8', 0]]
    .map(([c, sh, h, t]) => ({ img: makeVespa(c, sh, h, t), v: [1.7, 2.3] }));
  // ogni mezzo sa se è una vespa o una moto: il suono che fa passando è il suo
  const vespa = img => ({ img, suono: 'vespa' }), moto = img => ({ img, suono: 'moto' });
  MOTOS = [
    vespa(makeVespa('#d0312d', '#2f6e8e', '#f5f5f5', 0)), vespa(makeVespa('#e8a030', '#3c7a3a', '#1a1a1a', 1)),
    moto(makeMoto('sport', '#d8231b', '#c9a24a', '#f2f2f2', '#d8231b')), moto(makeMoto('sport', '#f5c400', '#5a5a5a', '#2a2a2a', '#f5c400')),
    moto(makeMoto('cruiser', '#d8392b', '', '#3a2a20', '#1a1a1a')), moto(makeMoto('cafe', '#3a7ac8', '', '#7a4a24', '#f2f2f2')), moto(makeMoto('chopper', '#7aa65a', '', '#1a1a1a', '#3a3a3a')),
    ...VESPE.map(v => vespa(v.img))
  ].map(({ img, suono }) => { const i3 = moto3D(img); return { r: i3, l: mirrored(i3), suono }; });
  MC20_PRIMER = makeCarSprite({ ...MODELS.mc20(['#d9dcdf', '#b3b8bd', '#8a9096']), noWheels: 1, low: '#8a9096', glass: null });
  FACTORY_COLS = [MAS_COLS[0], ['#f0b0a0', '#c0392b', '#7d1f16'], ['#fff07a', '#f2c200', '#a88300'], ['#5a5e66', '#22252b', '#0e0f12']];
  MC20_PAINT = FACTORY_COLS.map(c => makeCarSprite({ ...MODELS.mc20(c), noWheels: 1, glass: null }));
  MC20_DONE = FACTORY_COLS.map(c => makeCarSprite(MODELS.mc20(c)));
  BIKES = BIKE_SHIRTS.map(c => [makeBike(c, 0), makeBike(c, 1)]);
  TRAINS = [makeTrain('freccia'), makeTrain('regionale')];
  CAP_H = STYLES.marmo.cap.height,
  BASE_H = STYLES.marmo.base.height;
}
