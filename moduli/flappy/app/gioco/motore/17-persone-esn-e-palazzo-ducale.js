// Persone alte 16 px, festa alla sede ESN, portici con la gente, Palazzo Ducale e Via Farini.

import { assegnaX, disc, GY, mix, mk, P, rng, W, X } from "./00-fondamenta.js";
import { HPAL } from "./02-sfondo-cielo-e-citta.js";
import { zoneStrip } from "./03-sfondo-teatro-e-terreno.js";
import { bigTree, FOLK_SH, hash32, person, seated, seatedRaw, streetOf } from "./04-rasterizzazione-e-duomo.js";
import { Z } from "./05-scene-palazzina-e-museo.js";
import { esnRiunione, esnSchermo, fariniExtra } from "./07-scene-savage-e-plenaria.js";
import { locker } from "./11-stadio-e-tetti.js";
import { BLU, HAIRS, partybagParty, SKINS } from "./15-acetaia.js";
import { PERSP_VW, viaProspettiva } from "./20-musei-e-via-battisti.js";

// =====================================================================
// SCALA UNICA: persone alte 16 px ovunque (come in Via Gallucci) e luoghi in proporzione.
// Le stanze piccole si vedono "in sezione": l'edificio sopra, la stanza aperta al piano terra.
// =====================================================================
export function walker16(x, yb, shirt, skin, hair, t, ph, pants = '#2f3a4a') {
  const f = Math.floor(t * 6 + ph) % 2;
  if (f) { P(x - 1, yb - 5, 1, 5, pants); P(x + 3, yb - 5, 1, 4, pants); } else { P(x, yb - 5, 1, 5, pants); P(x + 2, yb - 5, 1, 5, pants); }
  P(x - 1, yb - 12, 5, 7, shirt); P(x - 2 + f, yb - 11, 1, 5, shirt); P(x + 4 - f, yb - 11, 1, 5, shirt);
  P(x, yb - 15, 3, 3, skin); P(x, yb - 16, 3, 1, hair);
}
// Ettore ed Enea, le mascotte di ESN MoRe: un maialino rosa e uno azzurro che si guardano sulla scrivania del soppalco
function esnMaialini(x, y) {
  const piggyS = (x, y, c, d, sn, fl) => { const px = (i, j, w, h, k) => P(fl ? x + 5 - i - w : x + i, y + j, w, h, k); px(3, 0, 1, 1, d); px(0, 1, 4, 2, c); px(4, 1, 1, 2, sn); px(3, 1, 1, 1, '#2a1a1a'); px(0, 3, 1, 1, d); px(2, 3, 1, 1, d); };
  piggyS(x, y, '#f4a6c0', '#d87a9a', '#e88aa8', 0); piggyS(x + 6, y, '#b4dcf2', '#7eb0d2', '#94c4e4', 1);
}
export function drawEsnParty(off) {
  const t = performance.now() / 1000, L = 640, s0 = -(((off % L) + L) % L), yb = GY - 1;
  for (let base = Math.floor(s0); base < W; base += L) {
    esnRiunione(base, t);
    if (Math.round((base + off) / L) === 0) esnMaialini(base + 96, GY - 47);   // Ettore ed Enea: solo nella prima sala, non nel cambio scena
    // chi chiacchiera vicino al tavolo e sul soppalco
    // riunione alla scrivania (sedie blu) e cerchio di sedie con chi discute
    for (const [sx, dir, k] of [[246, 1, 0], [304, -1, 1], [24, 1, 2], [76, -1, 3]]) { const x = base + sx; if (x > -10 && x < W + 10) { seatedRaw(x, dir, [BLU, '#d64045', '#3c7a3a', '#f2e8d0'][k], HAIRS[k], SKINS[k], 0, '#2e5aa8'); if (Math.sin(t * 1.5 + k) > 0.5) P(x + dir * 3, GY - 16, 2, 1, SKINS[k]); } }
    { const x = base + 276; if (x > -10 && x < W + 10) { person(x, yb, '#ec008c', SKINS[1], '#c99a50'); P(x + 4, yb - 14 - (Math.floor(t * 2) % 2), 1, 3, SKINS[1]); } }
    for (const [sx, dir, k] of [[330, 1, 4], [342, 1, 5], [354, 1, 6], [376, -1, 7], [388, -1, 8], [400, -1, 9]]) { const x = base + sx; if (x < -10 || x > W + 10) continue; seatedRaw(x, dir, ['#2f6e8e', '#d64045', '#ffd21f', '#8e44ad', '#3c7a3a', '#ffffff'][k - 4], HAIRS[k % 5], SKINS[k % 4], 0, '#2e5aa8'); if (Math.floor(t * 0.8 + k * 0.7) % 4 === 0) P(x + dir * 3, GY - 18, 1, 3, SKINS[k % 4]); }
    for (const [px, sh, hr, k, y0] of [[110, '#3c7a3a', '#1a1a1a', 2, GY - 34], [130, '#ffd21f', '#6b3a1e', 3, GY - 34]]) {
      const x = base + px; if (x < -10 || x > W + 10) continue;
      person(x, y0, sh, SKINS[k], hr); if (Math.sin(t * 2 + k * 1.7) > 0.3) P(x + (k % 2 ? -2 : 4), y0 - 14 - (Math.floor(t * 6) % 2), 1, 3, SKINS[k]);
    }
    // la Partybag arancione con la gente che balla
    const cx = base + 460; if (cx < -60 || cx > W + 60) continue;
    partybagParty(cx, yb, t, ['#ec008c', BLU, '#ffd21f', '#3c7a3a', '#ffffff', '#c0392b', '#8e44ad']);
  }
}
// --- Sotto i portici, in scala: lungo porticato con negozi, lampade e gente che passeggia ---
export function porticoArcade(L, r) {
  streetOf(L, r, ['door'], { h0: 190, hr: 60, balconi: 0.7, flags: 0.15 });
  const top = GY - 62, wall = '#e8d3a8';
  P(0, top, L, GY - top, '#c9a874');
  // muro di fondo con le vetrine
  P(0, top + 6, L, GY - top - 6, wall); for (let i = 0; i < L; i += 4) P(i, top + 6, 1, 2, '#d9c094');
  const shops = [['#c0392b', '#ffe2a8'], ['#2f6e8e', '#ffe8b8'], ['#3c7a3a', '#fff0c8'], ['#5a3a6a', '#ffe2a8'], ['#1a1a1a', '#f6d48a'], ['#a5452b', '#fff3c4']];
  for (let x = 6, k = 0; x < L - 30; x += 44, k++) {
    const [sc, gl] = shops[(k + Math.floor(r() * 3)) % shops.length], w = 34;
    P(x, GY - 42, w, 4, sc); for (let i = x + 3; i < x + w - 3; i += 3) P(i, GY - 41, 2, 2, '#ffffff');
    P(x, GY - 38, w, 38, '#4a3a2a'); P(x + 2, GY - 36, 18, 22, gl); P(x + 22, GY - 36, 10, 36, '#3a2a1e'); P(x + 23, GY - 34, 8, 14, gl);
    for (let q = 0; q < 3; q++) P(x + 4 + q * 6, GY - 22 - (q % 2) * 4, 4, 4 + (q % 2) * 4, ['#c0392b', '#2f6e8e', '#f5d142', '#3c7a3a', '#ffffff'][(k + q) % 5]);
    P(x + 2, GY - 14, 18, 14, '#6a5038');
  }
  // volte e colonne del portico, lampade appese
  for (let x = 0; x < L; x += 44) {
    for (let i = 0; i < 44; i++) { const u = (i - 22) / 22, yy = top + Math.round(18 - Math.sqrt(Math.max(0, 1 - u * u)) * 14); P(x + i, top, 1, yy - top, '#e2c48e'); P(x + i, yy, 1, 2, '#c9a874'); }
    P(x - 3, top, 6, GY - top, '#f0dcb0'); P(x - 3, top, 2, GY - top, '#fbebc8'); P(x + 2, top, 1, GY - top, '#c9a874'); P(x - 5, top + 14, 10, 3, '#f0dcb0'); P(x - 5, GY - 4, 10, 4, '#d9c094');
    P(x + 22, top + 4, 1, 8, '#3a3a3a'); P(x + 20, top + 12, 5, 3, '#2a2a2a'); P(x + 21, top + 15, 3, 2, '#ffe36b');
  }
  P(0, top - 2, L, 3, '#b8955e');
  // tavolini di un caffè sotto il portico
  for (const tx of [100, 452, 760]) { if (tx > L - 40) continue; for (let k = 0; k < 2; k++) { const x = tx + k * 18; P(x, GY - 8, 9, 2, '#f2f2f2'); P(x + 4, GY - 6, 1, 6, '#3a3a3a'); seated(x - 4, 1, ['#c0392b', '#2f6e8e', '#f5d142'][k + (tx % 2)]); } }
}
function drawPorticiFolk(off) {
  const t = performance.now() / 1000, span = W + 120;
  const folk = [[0, 14, '#2f6e8e'], [60, 18, '#c96a8a'], [120, -12, '#3c7a3a'], [170, 16, '#f2e8d0'], [230, -16, '#8e2f3c'], [280, 20, '#e67e22']];
  folk.forEach(([x0, v, sh], i) => {
    const raw = x0 + t * v - off * 0.35, x = Math.round((raw % span + span) % span) - 60, cyc = Math.floor(raw / span); sh = FOLK_SH[Math.floor(hash32(cyc * 31 + i) * FOLK_SH.length)];
    if (x > -10 && x < W + 10) walker16(x, GY - 1, sh, SKINS[i % 4], HAIRS[i % 5], t, i);
  });
}
// --- Via Farini: il porticato elegante che porta al Palazzo Ducale (l'Accademia) ---
// --- Palazzo Ducale / Accademia Militare come nelle foto: facciata lunga, torri d'angolo, torre centrale, statue ---
function palazzoDucale(x0, w) {
  const wall = '#d9b48a', wallL = '#e8c8a0', wallD = '#b8946a', st = '#f2e8d4', stD = '#d8ccb4', win = '#3a4a5a', winL = '#6a8aa0';
  const H = 150, TW = 64, CW = 120, cx = x0 + w / 2;
  const R = (x, y, ww, hh, c) => P(Math.round(x), Math.round(GY - y - hh), Math.max(1, Math.round(ww)), Math.max(1, Math.round(hh)), c);
  const finestra = (x, y, ww, hh, tipo) => {
    R(x - 2, y - 2, ww + 4, hh + 4, st); R(x, y, ww, hh, win); R(x + 1, y + 1, ww - 2, hh - 2, winL); R(x + ww / 2 - 0.5, y, 1, hh, win); R(x, y + hh * 0.55, ww, 1, win);
    if (tipo === 1) { for (let i = 0; i < ww + 8; i++) R(x - 4 + i, y + hh + 2, 1, Math.max(1, 5 - Math.abs(i - (ww + 8) / 2) * 0.55), st); }
    else if (tipo === 2) { for (let i = 0; i < ww + 6; i++) { const u = (i - (ww + 6) / 2) / ((ww + 6) / 2); R(x - 3 + i, y + hh + 2 + Math.sqrt(Math.max(0, 1 - u * u)) * 3, 1, 2, st); } }
    else R(x - 3, y + hh + 2, ww + 6, 2, st);
  };
  // corpo lungo
  R(x0, 0, w, H, wall); R(x0, 0, w, 3, wallD);
  for (let y = 4; y < 46; y += 6) R(x0, y, w, 1, wallD);           // basamento a bugne
  R(x0, 46, w, 3, st); R(x0, 108, w, 2, st); R(x0, H - 8, w, 3, st); R(x0, H - 2, w, 2, stD);
  for (let bx = x0 + 10; bx < x0 + w - 16; bx += 24) {
    if (Math.abs(bx + 6 - cx) < CW / 2 + 8 || bx < x0 + TW || bx > x0 + w - TW - 14) continue;
    R(bx + 1, 12, 10, 20, win); for (let q = 0; q < 10; q += 3) R(bx + 1 + q, 12, 1, 20, '#5a5a5a');     // finestre con l'inferriata
    finestra(bx, 60, 12, 30, (bx >> 3) % 2 ? 1 : 2);                                                       // piano nobile
    finestra(bx + 1, 116, 10, 16, 0);                                                                       // ultimo piano
  }
  // balaustra in cima con le statue
  R(x0, H, w, 2, st); for (let x = x0; x < x0 + w; x += 3) R(x, H + 2, 1, 5, st); R(x0, H + 7, w, 2, st);
  for (let x = x0 + 20; x < x0 + w - 10; x += 36) { R(x, H + 9, 4, 3, stD); R(x + 1, H + 12, 2, 8, '#f8f4ec'); R(x + 1, H + 20, 2, 2, '#f8f4ec'); }
  // torri d'angolo, più alte, con le lesene bianche
  for (const tx of [x0, x0 + w - TW]) {
    R(tx, 0, TW, H + 52, wall); R(tx, 0, 3, H + 52, wallL); R(tx + TW - 3, 0, 3, H + 52, wallD);
    for (let y = 0; y < H + 52; y += 8) { R(tx, y, 6, 4, st); R(tx + TW - 6, y + 4, 6, 4, st); }
    R(tx, 46, TW, 3, st); R(tx, 108, TW, 2, st);
    for (const fx of [tx + 14, tx + 38]) { R(fx + 1, 12, 10, 20, win); finestra(fx, 60, 12, 30, 1); finestra(fx + 1, 116, 10, 16, 0); finestra(fx + 1, H + 14, 10, 20, 2); }
    R(tx - 2, H + 50, TW + 4, 3, st); for (let x = tx; x < tx + TW; x += 3) R(x, H + 53, 1, 5, st); R(tx - 2, H + 58, TW + 4, 2, st);
    for (const sx of [tx + 4, tx + TW / 2 - 1, tx + TW - 7]) { R(sx, H + 60, 3, 10, '#f8f4ec'); R(sx + 0.5, H + 70, 2, 2, '#f8f4ec'); }
  }
  // corpo centrale: colonne, portale ad arco, balcone, timpano e torre con l'orologio e la cupoletta verde
  const c0 = cx - CW / 2;
  R(c0, 0, CW, H + 30, wallL); R(c0, 0, 3, H + 30, '#f0d8b4'); R(c0 + CW - 3, 0, 3, H + 30, wallD);
  for (const kx of [c0 + 6, c0 + 22, c0 + CW - 28, c0 + CW - 12]) { R(kx, 4, 6, H + 22, st); R(kx + 4, 4, 2, H + 22, stD); R(kx - 1, 46, 8, 4, '#ffffff'); R(kx - 1, 108, 8, 3, '#ffffff'); }
  R(cx - 14, 0, 28, 40, '#3a3036'); for (let i = 0; i < 28; i++) { const u = (i - 13.5) / 14, hh = Math.sqrt(Math.max(0, 1 - u * u)) * 10; R(cx - 14 + i, 40, 1, 10 - hh, wallL); R(cx - 14 + i, 40 + 10 - hh, 1, 1, st); }
  R(cx - 16, 0, 3, 44, st); R(cx + 13, 0, 3, 44, st); R(cx - 18, 48, 36, 4, st);
  R(cx - 20, 52, 40, 3, st); for (let x = cx - 20; x < cx + 20; x += 3) R(x, 55, 1, 5, st); R(cx - 20, 60, 40, 2, st);
  for (const fx of [cx - 30, cx - 6, cx + 18]) finestra(fx, 64, 12, 30, 1);
  for (const fx of [cx - 30, cx - 6, cx + 18]) finestra(fx + 1, 116, 10, 16, 0);
  for (let i = 0; i < CW; i++) R(c0 + i, H + 30, 1, Math.max(1, 16 - Math.abs(i - CW / 2) * 0.27), st);
  // torre centrale
  const tw = 40, tx0 = cx - tw / 2;
  R(tx0, H + 30, tw, 58, '#c98a5a'); R(tx0, H + 30, 2, 58, '#e0a272'); R(tx0 + tw - 3, H + 30, 3, 58, '#a86a3a');
  { const ccx = Math.round(cx), ccy = Math.round(GY - H - 66); disc(ccx, ccy, 9, st); disc(ccx, ccy, 7, '#fbf6ea'); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; P(Math.round(ccx + Math.cos(a) * 6), Math.round(ccy + Math.sin(a) * 6), 1, 1, '#2a1a12'); } P(ccx, ccy - 5, 1, 5, '#2a1a12'); P(ccx, ccy, 4, 1, '#2a1a12'); }
  R(tx0 - 3, H + 86, tw + 6, 3, st); for (let x = tx0 - 3; x < tx0 + tw + 3; x += 3) R(x, H + 89, 1, 5, st); R(tx0 - 3, H + 94, tw + 6, 2, st);
  R(tx0 + 8, H + 96, tw - 16, 16, '#c98a5a'); R(tx0 + 14, H + 98, 4, 10, win); R(tx0 + tw - 18, H + 98, 4, 10, win);
  for (let y = 0; y < 12; y++) { const hw = Math.round(Math.sqrt(Math.max(0, 1 - (y / 12) ** 2)) * 14); R(cx - hw, H + 112 + y, hw * 2, 1, y % 3 ? '#6aa08a' : '#4a8070'); }
  R(cx - 1, H + 124, 2, 8, '#4a8070'); R(cx - 0.5, H + 132, 1, 6, '#5a5a5a');
  // bandiere al balcone
  R(cx - 1, 62, 1, 16, '#5a5a5a'); for (let q = 0; q < 3; q++) R(cx + q * 3, 70, 3, 8, ['#2a8a3a', '#ffffff', '#d42a1c'][q]);
  R(cx - 10, 62, 1, 16, '#5a5a5a'); R(cx - 9, 70, 8, 8, '#1a3a9a'); for (let a = 0; a < 6; a++) R(cx - 5 + Math.cos(a) * 2.5, 73 + Math.sin(a) * 2.5, 1, 1, '#f2d21a');
}
// Piazza Roma: case colorate ai lati, il palazzo lungo che scorre, la vasca e il monumento
export function piazzaRoma(L) {
  const r = rng(107);
  streetOf(L, r, ['portico', 'door'], { to: 90, h0: 150, hr: 30, balconi: 0.5 });
  palazzoDucale(90, 820);
  streetOf(L, r, ['door', 'portico'], { from: 910, h0: 150, hr: 30, balconi: 0.5 });
  P(0, GY - 5, L, 5, '#c9b89c');
  for (let q = 0; q < 28; q++) P(30 + q * 34, GY - 2 - (q % 2), 13, 1, '#b5a58d');
  // monumento davanti al portale, con le catene
  const mx = 500; P(mx - 8, GY - 8, 16, 8, '#e8e0d0'); P(mx - 5, GY - 30, 10, 22, '#f0e8d8'); P(mx - 3, GY - 42, 6, 12, '#f8f4ec'); P(mx - 1, GY - 46, 3, 4, '#f8f4ec');
  for (const px of [mx - 22, mx + 20]) { P(px, GY - 8, 2, 8, '#8a8a8a'); } for (let i = 0; i < 40; i += 2) P(mx - 20 + i, GY - 6 + Math.round(Math.sin(i / 40 * Math.PI) * 2), 1, 1, '#6a6a6a');
  for (const px of [80, 125, 850, 640, 360]) person(px, GY - 1, ['#2f6e8e', '#c0392b', '#3c7a3a', '#f5d142', '#ffffff'][px % 5]);
}
// --- Il cortile d'onore dell'Accademia in prospettiva mobile: logge a due piani su tre lati, la torre dell'orologio in fondo ---
const CORT = { XL: -40, XR: 1120, Zb: 2.0, H: 240 };
function colonnaLoggia(x, top, bot, ph, haze, lato) {
  const h = bot - top, c = col => haze ? mix(col, '#c4d0e4', haze) : col;
  const wall = c(lato ? '#ead2a8' : '#f0dcb4'), st = c('#f6eee0'), dk = c('#3e3438'), dk2 = c('#5a4838'), att = c('#d8a070');
  P(x, top, 1, h, wall);
  // attico in alto (ocra) con le finestrelle
  const a1 = top + Math.round(h * 0.16); P(x, top, 1, a1 - top, att); if (ph > 0.4 && ph < 0.6) P(x, top + Math.round(h * 0.05), 1, Math.round(h * 0.07), c('#4a4a5a'));
  P(x, a1, 1, Math.max(1, Math.round(h * 0.025)), st);
  // loggia del primo piano: archi più bassi, colonne e balaustra
  const l1 = a1 + Math.round(h * 0.03), l2 = top + Math.round(h * 0.5);
  if (ph > 0.16) { const u = (ph - 0.58) / 0.42, at = l1 + Math.round((1 - Math.sqrt(Math.max(0, 1 - u * u))) * h * 0.08); P(x, at, 1, l2 - at - Math.round(h * 0.06), dk); P(x, l2 - Math.round(h * 0.06), 1, Math.round(h * 0.06), (Math.floor(ph * 14) % 2) ? st : dk); }
  else P(x, l1, 1, l2 - l1, st);
  P(x, l2, 1, Math.max(1, Math.round(h * 0.03)), st);
  // portico al piano terra: archi alti su pilastri bianchi
  const g1 = l2 + Math.round(h * 0.04);
  if (ph > 0.16) { const u = (ph - 0.58) / 0.42, at = g1 + Math.round((1 - Math.sqrt(Math.max(0, 1 - u * u))) * h * 0.1); P(x, at, 1, bot - at, dk2); if (ph > 0.45 && ph < 0.7) P(x, bot - Math.round(h * 0.18), 1, Math.round(h * 0.18), c('#7a6040')); }
  else { P(x, g1, 1, bot - g1, st); }
}
let CORT_CACHE = null;
function renderCortile(offI, VW) {
  const VP = VW / 2, hz = GY - 64, { XL, XR, Zb, H } = CORT;
  const base = -offI, xa = base + XL, xb = base + XR;   // un solo cortile, largo quanto tutta la scena
  const sx = (wx, z) => VP + (wx - VP) / z, sy = (y, z) => hz + (y - hz) / z;
  // muro di fondo con la torre dell'orologio al centro
  const b0 = Math.max(0, Math.floor(sx(xa, Zb))), b1 = Math.min(VW, Math.ceil(sx(xb, Zb))), tb = sy(GY - H, Zb), bb = sy(GY, Zb);
  for (let x = b0; x < b1; x++) { const wx = VP + (x + 0.5 - VP) * Zb - base, ph = (((wx - XL) / 46) % 1 + 1) % 1; colonnaLoggia(x, Math.round(tb), Math.round(bb), ph, 0.12, 0); }
  const tcx = sx(base + (XL + XR) / 2, Zb), tw = 64 / Zb, th = 120 / Zb;
  if (tcx > -40 && tcx < VW + 40) {
    const t0 = Math.round(tcx - tw / 2), ty = Math.round(tb - th);
    P(t0, ty, Math.round(tw), Math.round(th) + 2, '#c97a4b'); P(t0, ty, 1, Math.round(th), '#dd9367'); P(t0 + Math.round(tw) - 1, ty, 1, Math.round(th), '#9e5732');
    P(t0 - 1, ty + Math.round(th * 0.45), Math.round(tw) + 2, 1, '#f3e2c6'); P(t0 - 1, ty, Math.round(tw) + 2, 2, '#f3e2c6');
    disc(Math.round(tcx), Math.round(ty + th * 0.25), Math.round(tw * 0.28), '#f3e2c6'); disc(Math.round(tcx), Math.round(ty + th * 0.25), Math.round(tw * 0.22), '#fbf6ea'); P(Math.round(tcx), Math.round(ty + th * 0.25) - 3, 1, 3, '#2a1a12');
    P(Math.round(tcx - tw * 0.3), Math.round(ty + th * 0.55), Math.round(tw * 0.2), Math.round(th * 0.25), '#3a3442'); P(Math.round(tcx + tw * 0.1), Math.round(ty + th * 0.55), Math.round(tw * 0.2), Math.round(th * 0.25), '#3a3442');
    for (let x = 0; x < tw + 2; x += 2) P(t0 - 1 + x, ty - 3, 1, 3, '#f3e2c6'); P(t0 - 1, ty - 4, Math.round(tw) + 2, 1, '#f3e2c6');
    P(Math.round(tcx) - 1, ty - 9, 2, 5, '#f8f4ec');
    P(Math.round(tcx), ty - 16, 1, 8, '#5a5a5a'); for (let q = 0; q < 3; q++) P(Math.round(tcx) + 1 + q * 2, ty - 16, 2, 5, ['#2a8a3a', '#ffffff', '#d42a1c'][q]);
  }
  // pavimento in ciottoli con i due passaggi in pietra che vanno verso il fondo
  for (let y = Math.ceil(bb); y < GY; y++) {
    const z = (GY - hz) / (y + 0.5 - hz), l = Math.max(0, sx(xa, z)), rr = Math.min(VW, sx(xb, z)); if (rr <= l) continue;
    const d = (z - 1) * 12;
    P(Math.round(l), y, Math.round(rr - l), 1, (Math.floor(d) % 2) ? '#9a9080' : '#a89e8c');
    for (const f of [0.47, 0.53]) { const gx = sx(base + XL + (XR - XL) * f, z), gw = Math.max(1, 14 / z); P(Math.round(gx - gw / 2), y, Math.round(gw), 1, '#d8d0c0'); }
    for (const f of [0.18, 0.82]) { const gx = sx(base + XL + (XR - XL) * f, z); P(Math.round(gx), y, Math.max(1, Math.round(3 / z)), 1, '#c8c0b0'); }
  }
  // le due ali laterali in fuga
  for (let x = 0; x < VW; x++) {
    for (const [wx] of [[xa, -1], [xb, 1]]) {
      const z = (wx - VP) / (x + 0.5 - VP); if (!(z >= 1 && z <= Zb)) continue;
      const d = (z - 1) * 340, ph = ((d / 46) % 1 + 1) % 1;
      colonnaLoggia(x, Math.round(sy(GY - H, z)), Math.round(sy(GY, z)), ph, Math.round(Math.min(0.12, (z - 1) * 0.08) * 50) / 50, 1);
    }
  }
  // i cadetti schierati in quadrati nel cortile
  for (const [f, zz] of [[0.38, 1.8], [0.5, 1.8], [0.62, 1.8], [0.42, 1.45], [0.58, 1.45]]) for (let rI = 0; rI < 3; rI++) for (let cI = 0; cI < 6; cI++) {
    const z = zz - rI * 0.07, wx = base + XL + (XR - XL) * f + (cI - 2.5) * 9, px = Math.round(sx(wx, z)), py = Math.round(sy(GY, z)), ph = Math.max(3, Math.round(18 / z)), pw = Math.max(1, Math.round(4 / z));
    if (px < -4 || px > VW + 4) continue;
    P(px, py - ph, pw, Math.round(ph * 0.6), '#4a5a3a'); P(px, py - Math.round(ph * 0.4), pw, Math.round(ph * 0.4), '#2a3022'); P(px, py - ph - pw, pw, pw, '#c99a72'); P(px, py - ph - pw - 1, pw, 1, '#2a3022');
  }
}
export function drawCortile(off) {
  const VW = PERSP_VW || 180, offI = Math.floor(off);
  if (!PERSP_VW) {
    if (!CORT_CACHE) { const [cv, cx] = mk(VW, GY + 32); CORT_CACHE = { off: NaN, cv, cx }; }
    if (CORT_CACHE.off !== offI) {
      CORT_CACHE.off = offI;
      const cx = CORT_CACHE.cx, keep = X;
      cx.clearRect(0, 0, VW, GY + 32);
      cx.save(); cx.translate(0, 32);
      assegnaX(cx);
      renderCortile(offI, VW);
      assegnaX(keep);
      cx.restore();
    }
    X.drawImage(CORT_CACHE.cv, 0, -32);
    return;
  }
  renderCortile(offI, VW);
}
// Via Farini: la via in prospettiva con l'Accademia in fondo, come nella foto
let FARINI_PERSP;
export function drawFariniPersp(off) { viaProspettiva(off, FARINI_PERSP); }

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaPersoneEsnEPalazzoDucale() {
  // --- Sede ESN MoRe in sezione: palazzo sopra, al piano terra la sede con il soppalco ---
  Z.esnBack = zoneStrip(640, L => {
    const r = rng(812);
    streetOf(L, r, ['door'], { h0: 200, hr: 50, balconi: 0.5, flags: 0.1 });
    const top = GY - 76, red = '#c8331f', redD = '#a52818';
    P(0, top - 6, L, 6, '#8a8a88'); P(0, top - 6, L, 1, '#b8b8b4');
    P(0, top, L, GY - top, red); for (let x = 0; x < L; x += 9) P(x, top, 1, GY - top, redD);
    P(0, top, L, 5, '#3a3a3c'); for (let i = 20; i < L; i += 40) { P(i, top + 5, 1, 3, '#2a2a2c'); P(i - 2, top + 8, 5, 2, '#fff6d0'); }
    // pilastri grigi
    for (const px of [236, 520]) { P(px, top + 5, 7, GY - top - 5, '#8a8a88'); P(px, top + 5, 2, GY - top - 5, '#a5a5a2'); }
    // soppalco con ringhiera rossa, armadietti sopra e scala
    const my = GY - 34;
    P(0, my, 170, 4, '#3a3a3c'); P(0, my + 4, 170, 1, '#2a2a2c');
    for (let i = 0; i < 170; i += 6) P(i, my - 10, 1, 10, '#e04a32'); P(0, my - 11, 170, 2, '#e04a32');
    for (let i = 0; i < 8; i++) locker(6 + i * 7, my - 17, 6, 17, i % 2 ? '#c8aa7e' : '#bc9c70');
    P(78, my - 9, 36, 2, '#7a6a5a'); P(80, my - 7, 1, 7, '#5a4a3a'); P(111, my - 7, 1, 7, '#5a4a3a'); P(84, my - 15, 8, 6, '#2a2a2a'); P(85, my - 14, 6, 4, '#7fd6f5');
    // sulla scrivania: due maialini, uno rosa e uno azzurro chiaro, che si guardano
    const piggy = (x, y, c, d, sn, fl) => { const px = (i, j, w, h, k) => P(fl ? x + 7 - i - w : x + i, y + j, w, h, k);
      px(4, 0, 1, 1, d); px(1, 1, 5, 3, c); px(0, 2, 1, 1, c); px(6, 2, 1, 2, sn); px(5, 2, 1, 1, '#2a1a1a'); px(2, 1, 2, 1, mix(c, '#ffffff', 0.4)); px(1, 4, 1, 1, d); px(4, 4, 1, 1, d); };
    const piggyS = (x, y, c, d, sn, fl) => { const px = (i, j, w, h, k) => P(fl ? x + 5 - i - w : x + i, y + j, w, h, k); px(3, 0, 1, 1, d); px(0, 1, 4, 2, c); px(4, 1, 1, 2, sn); px(3, 1, 1, 1, '#2a1a1a'); px(0, 3, 1, 1, d); px(2, 3, 1, 1, d); };
    // (Ettore ed Enea, i due maialini sulla scrivania, li disegna drawEsnParty: compaiono una volta sola, non a ogni ripetizione della sala)
    for (let st = 0; st < 11; st++) { const sx = 170 + st * 5, sy = my + st * 3; P(sx, sy, 6, 3, '#3a3a3c'); P(sx, sy, 6, 1, '#9a9a9c'); P(sx + 6, sy - 1, 2, 3, '#262628'); }
    for (let x = 170; x < 226; x++) P(x, my - 9 + Math.round((x - 170) * 3 / 5), 1, 1, '#e04a32');
    for (let i = 0; i < 170; i += 34) P(i + 6, my + 5, 2, GY - my - 5, '#d23a26');
    esnSchermo();
    // due livelli di armadietti beige e due armadi, uno grigio chiaro e uno grigio scuro
    for (let i = 0; i < 12; i++) for (const ly of [GY - 36, GY - 18]) locker(530 + i * 7, ly, 6, 18, i % 2 ? '#c8aa7e' : '#bc9c70');
    P(530, GY - 37, 84, 1, '#8a7050');
    P(615, GY - 40, 12, 40, '#d4d8dc'); P(615, GY - 40, 12, 1, '#eef0f2'); P(621, GY - 40, 1, 40, '#a8acb0'); P(619, GY - 22, 1, 3, '#7a7e82'); P(623, GY - 22, 1, 3, '#7a7e82');
    P(628, GY - 40, 12, 40, '#5a5e64'); P(628, GY - 40, 12, 1, '#7a7e84'); P(634, GY - 40, 1, 40, '#3a3e44'); P(632, GY - 22, 1, 3, '#c8ccd0'); P(636, GY - 22, 1, 3, '#c8ccd0');
    // scrivania della riunione con il portatile e le sedie blu (le persone le mette l'animazione)
    P(250, GY - 14, 50, 3, '#d8d0c0'); P(250, GY - 14, 50, 1, '#f2ece0'); P(252, GY - 11, 2, 11, '#7a7a7a'); P(296, GY - 11, 2, 11, '#7a7a7a');
    P(262, GY - 19, 9, 5, '#2a2a2a'); P(263, GY - 18, 7, 3, '#7fd6f5'); P(280, GY - 15, 6, 1, '#f2f2f2'); P(288, GY - 16, 2, 2, '#c8a050');
    // tavolo sotto il soppalco con le sedie blu
    P(30, GY - 14, 40, 3, '#d8d0c0'); P(32, GY - 11, 2, 11, '#7a7a7a'); P(66, GY - 11, 2, 11, '#7a7a7a'); for (const sx of [24, 76]) seatedRaw(sx, sx < 50 ? 1 : -1, null, null, null, 0, '#2e5aa8');
    P(214, GY - 7, 5, 7, '#f47b20'); disc(216, GY - 4, 1, '#2a2a2a'); P(386, GY - 6, 2, 5, '#d82020');
  });
  Z.esnFront = zoneStrip(640, L => {});
  // --- Rotonda dell'uva, via Vignolese: l'aiuola tonda con il grande grappolo ---
  Z.rotondaBack = zoneStrip(1100, L => {
    const r = rng(1201);
    streetOf(L, r, ['door', 'shop', 'door'], { to: 330, h0: 130, hr: 50, balconi: 0.5 });
    streetOf(L, r, ['shop', 'door', 'door'], { from: 780, h0: 130, hr: 50, balconi: 0.5 });
    for (const tx of [345, 390, 735, 765]) bigTree(tx, 70, 22, 1, 0);
    // la rotonda vista di lato: anello in cemento, cordolo bianco e rosso, prato a strisce, aiuole di fiori a fasce
    const cx = 550, rw = 200;
    for (let i = -rw - 6; i <= rw + 6; i++) { const u = i / (rw + 6), h = Math.round(4 * Math.sqrt(Math.max(0, 1 - u * u))); P(cx + i, GY - 3 - h, 1, h + 3, '#c8c4bc'); P(cx + i, GY - 3 - h, 1, 1, '#e4e0d8'); }
    for (let i = -rw; i <= rw; i++) {
      const u = i / rw, h = Math.round(24 * Math.sqrt(Math.max(0, 1 - u * u))), y0 = GY - 7 - h;
      P(cx + i, y0, 1, h + 3, (Math.floor((i + rw) / 9) % 2) ? '#5f9a48' : '#6aa851'); P(cx + i, y0, 1, 1, '#8ccf5a');
      P(cx + i, GY - 7, 1, 3, (Math.floor((i + rw) / 5) % 2) ? '#ffffff' : '#c0392b');
      // fascia di fiori a metà altezza e una più in alto, a gruppi di colore
      const band = (f, cols, sz) => { const y = Math.round(GY - 7 - h * f); if (h > 4 && (i + rw) % 2 === 0) P(cx + i, y - 1, 1, sz, cols[Math.floor((i + rw) / 14) % cols.length]); };
      band(0.42, ['#e8402a', '#ffd21f', '#ff8ae6', '#ffffff'], 2); band(0.75, ['#b03aff', '#ff7a2a', '#f2f2f2'], 2);
    }
    for (let i = -rw + 8; i < rw - 8; i += 4) { const u = i / rw, h = Math.round(24 * Math.sqrt(Math.max(0, 1 - u * u))); if ((i * 7) % 5 === 0) P(cx + i, GY - 9 - Math.round(h * 0.42), 1, 1, '#2f6a2a'); }
    // siepi di bosso basse alle estremità e due faretti che illuminano il grappolo
    for (const bx of [cx - rw + 14, cx + rw - 30]) { for (let q = 0; q < 16; q++) { const hh = 6 + Math.round(Math.sin(q / 15 * Math.PI) * 4); P(bx + q, GY - 9 - hh, 1, hh, q % 3 ? '#2f6a2a' : '#3f7a35'); } }
    for (const fx2 of [cx - 34, cx + 30]) { P(fx2, GY - 34, 5, 4, '#3a3a3c'); P(fx2 + 1, GY - 33, 3, 2, '#ffe9a0'); P(fx2 + 2, GY - 30, 1, 3, '#3a3a3c'); }
    // palo centrale di metallo
    const top = GY - 170;
    P(cx - 2, top + 8, 4, 140, '#3a342e'); P(cx - 1, top + 8, 1, 140, '#5a5248');
    // il grappolo: righe di sfere di vetro (dietro più scure, davanti lucide), barre orizzontali di sostegno
    const righe = [6, 9, 10, 10, 10, 9, 8, 7, 5, 5, 4, 4, 4, 4, 3], sp = [-1, -2, -2, -2, -1, -1, -2, -2, -1, -1, -2, -1, -2, -1, -1];
    const rr2 = (n => () => { n = (n * 16807) % 2147483647; return n / 2147483647; })(91);
    const BLU = ['#0a1060', '#1a2ab8', '#3a4ce8', '#8a9cff'], VINO = ['#2a0408', '#6a0e18', '#9a2a2a', '#e07050'];
    const rosso = (row, q, n) => { const m = (n - 1) / 2, d = Math.abs(q - m - 0.5);
      if (row <= 2) return false; if (row === 3) return q >= n - 4 && q < n - 1; if (row <= 6) return d < n / 2 - 1; if (row <= 8) return d < 2.2; if (row === 9) return d < 1; return rr2() < 0.12; };
    const sfera = (x, y, P4, retro) => {
      disc(x, y, 5, retro ? '#06082a' : P4[0]); disc(x, y, 4, retro ? P4[0] : P4[1]); if (retro) return;
      disc(x - 1, y - 1, 3, P4[2]); P(x - 3, y - 2, 6, 1, P4[3]); P(x - 2, y - 3, 2, 1, '#ffffff'); P(x + 1, y + 2, 2, 1, P4[2]); P(x - 4, y, 1, 2, P4[0]);
    };
    const y0 = top + 30;
    righe.forEach((n, row) => {
      const y = y0 + row * 8, x0 = cx + sp[row] * 4 - (n - 1) * 4.5;
      P(Math.round(x0 - 7), y - 1, Math.round((n - 1) * 9 + 14), 1, '#8a5a36');                      // barra
      for (let q = 0; q < n - 1; q++) sfera(Math.round(x0 + q * 9 + 4.5), y - 3, BLU, true);         // fila dietro
    });
    righe.forEach((n, row) => {
      const y = y0 + row * 8, x0 = cx + sp[row] * 4 - (n - 1) * 4.5;
      for (let q = 0; q < n; q++) sfera(Math.round(x0 + q * 9 + (rr2() - 0.5) * 2), y + Math.round((rr2() - 0.5) * 2), rosso(row, q, n) ? VINO : BLU);
    });
    // piccolo grappolo che pende a destra, con l'ultima sfera blu sola sotto
    P(cx + 30, y0 + 41, 14, 1, '#8a5a36');
    for (const [dx, dy, c] of [[38, 46, VINO], [47, 46, BLU], [35, 54, VINO], [44, 55, VINO], [52, 54, BLU], [41, 63, BLU]]) sfera(cx + dx, y0 + dy, c);
    P(cx + 41, y0 + 67, 1, 4, '#5a4a3a'); sfera(cx + 41, y0 + 75, BLU);
    // basamento del palo nel prato
    P(cx - 7, GY - 30, 14, 6, '#b8b4aa'); P(cx - 7, GY - 30, 14, 1, '#d8d4ca'); P(cx - 2, GY - 24, 4, 2, '#8a8a88');
    // grandi foglie di vite in lamiera scura, piatte e un po' inclinate verso il basso come un ombrello
    const FOGLIA = [[0, 0], [6, -8], [12, -7], [14, -14], [19, -12], [23, -19], [27, -12], [31, -12], [32, -7], [38, -8], [36, -3], [44, 0], [36, 3], [38, 8], [32, 7], [31, 12], [27, 12], [23, 19], [19, 12], [14, 14], [12, 7], [6, 8]];
    const PUNTE = [[23, -19], [44, 0], [23, 19], [38, -8], [38, 8], [14, -14], [14, 14]];
    const fogliaM = (lx, ly, sx, sy, rot, cols) => {
      X.save(); X.translate(lx, ly); X.rotate(rot); X.scale(sx, sy);
      X.beginPath(); FOGLIA.forEach(([a, b], k) => k ? X.lineTo(a, b) : X.moveTo(a, b)); X.closePath();
      X.fillStyle = cols[0]; X.fill(); X.lineWidth = 1.6 / Math.abs(sy); X.strokeStyle = cols[2]; X.stroke();
      X.save(); X.clip(); X.fillStyle = cols[1]; X.fillRect(0, -30, 50, 26); X.restore();
      X.lineWidth = 0.9 / Math.abs(sy); X.strokeStyle = cols[3]; X.beginPath(); for (const [a, b] of PUNTE) { X.moveTo(0, 0); X.lineTo(a * 0.85, b * 0.85); } X.stroke();
      X.restore();
    };
    const MET = ['#3a3630', '#4e4a42', '#24221e', '#8e887a'], MET2 = ['#4a463e', '#625e54', '#2a2824', '#9a948a'];
    fogliaM(cx + 4, top + 8, 0.9, 0.5, -0.12, MET2); fogliaM(cx - 4, top + 9, -0.85, 0.5, 0.12, MET2);
    fogliaM(cx + 6, top + 16, 1.45, 0.62, 0.32, MET); fogliaM(cx - 6, top + 18, -1.2, 0.6, -0.3, MET);
    // sostegni delle foglie
    for (const dx of [-14, -4, 8, 18]) P(cx + dx, top + 18, 1, 12, '#5a4a3a');
    // cilindro di rame in cima
    P(cx - 11, top - 6, 24, 11, '#8a5a38'); P(cx - 11, top - 6, 24, 3, '#c8925e'); P(cx - 11, top - 3, 24, 2, '#a87048'); P(cx - 11, top + 3, 24, 2, '#6a4228'); P(cx + 11, top - 5, 2, 9, '#5a3a22'); P(cx - 12, top - 5, 1, 9, '#b07a4c');
    // cartelli: rotatoria e nome della via
    for (const sx2 of [300, 800]) { P(sx2, GY - 40, 2, 40, '#8a8a88'); disc(sx2 + 1, GY - 46, 7, '#1f4f9e'); disc(sx2 + 1, GY - 46, 6, '#2e5aa8'); for (let a = 0; a < 3; a++) { const an = a * 2.1; P(Math.round(sx2 + 1 + Math.cos(an) * 3), Math.round(GY - 46 + Math.sin(an) * 3), 2, 2, '#ffffff'); } }

    // fermata dell'autobus
    P(930, GY - 26, 40, 2, '#5a5a5a'); P(930, GY - 24, 2, 24, '#5a5a5a'); P(968, GY - 24, 2, 24, '#5a5a5a'); X.fillStyle = 'rgba(180,220,240,0.5)'; X.fillRect(932, GY - 24, 36, 18); P(936, GY - 10, 28, 2, '#8a6a4a');
  });
  FARINI_PERSP = {
    L: 1200, v0: 555, v1: 675, hz: GY - 72, Z: 3.6, hL: 225, hR: 235, extra: fariniExtra,
    palL: [HPAL[3], HPAL[0], HPAL[4], HPAL[1]], palR: [HPAL[2], HPAL[5], HPAL[0], HPAL[3]],
    fondo: (x0, x1, Z, yb) => {
      const w = x1 - x0, cxm = (x0 + x1) / 2, sc = (w * 4.4) / 820;
      if (!FARINI_PERSP.img) { const [c, x] = mk(820, 300), keep = X; assegnaX(x); X.translate(0, 300 - GY); palazzoDucale(0, 820); assegnaX(keep); FARINI_PERSP.img = c; }
      const sm = X.imageSmoothingEnabled; X.imageSmoothingEnabled = true; X.drawImage(FARINI_PERSP.img, cxm - 410 * sc, yb - 300 * sc, 820 * sc, 300 * sc); X.imageSmoothingEnabled = sm;
    }
  };
  Z.fariniBack = zoneStrip(1200, L => {
    const r = rng(1301);
    // portici e negozi di Via Farini; a metà si apre la via in prospettiva con l'Accademia in fondo (drawFariniPersp)
    porticoArcade(L, r);
    P(0, GY - 4, L, 4, '#b8a98e');
    X.clearRect(FARINI_PERSP.v0, -10, FARINI_PERSP.v1 - FARINI_PERSP.v0, GY + 10);
    for (const ex of [FARINI_PERSP.v0 - 4, FARINI_PERSP.v1]) { P(ex, GY - 210, 4, 210, '#e8d3a8'); P(ex + (ex < 600 ? 3 : 0), GY - 210, 1, 210, '#c9a874'); }
  });
}
