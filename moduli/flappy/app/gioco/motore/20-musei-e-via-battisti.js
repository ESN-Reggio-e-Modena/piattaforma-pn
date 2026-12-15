// Quadri dei musei, visitatori, laghetto e Via Battisti in prospettiva.

import { assegnaX, disc, GY, mix, mk, P, rng, store, text, W, X } from "./00-fondamenta.js";
import { BIKES, shadeC, wx } from "./01-veicoli-e-meteo.js";
import { HPAL } from "./02-sfondo-cielo-e-citta.js";
import { snowCap, zoneStrip } from "./03-sfondo-teatro-e-terreno.js";
import { bigTree, closeHouse, hash32, lampPost, person, personRaw, streetOf } from "./04-rasterizzazione-e-duomo.js";
import { Z } from "./05-scene-palazzina-e-museo.js";
import { drawClubRagazza, drawSchermoPlenaria, torreRidotta } from "./07-scene-savage-e-plenaria.js";
import { drawGallucciCrowd, drawPavarottiLive, drawQuadriDuomo, DUOMO_FLAMES } from "./08-scene-gallucci-taglio-e-ferrari.js";
import {
  drawMefAutoGiu, drawMefAutoSu, drawMefFuori, drawMefUpper, drawMefVisitors, mefFade, mefVisitor,
} from "./09-museo-ferrari-auto-3d.js";
import { drawFlames, drawFountain, drawMarshal, drawMasLine } from "./10-stazione-e-circuito.js";
import { drawCadets, drawMatch, roofHouse } from "./11-stadio-e-tetti.js";
import { drawFumoTetti, drawPigeons, drawXXDiners } from "./12-tetti-mercato-e-piazza-xx.js";
import { drawAlbinelli, drawJoggers, drawSemafori, drawVialiExtra } from "./13-albinelli-pomposa-e-viali.js";
import { drawGariFountain, drawGariPersp, drawOpera, drawOrchestraStorchi } from "./14-teatri-e-largo-garibaldi.js";
import { barrel, drawAcetaia, HAIRS, SKINS } from "./15-acetaia.js";
import { drawAula, drawAulaDavanti, drawAulaFesta, drawClub, drawCoffee } from "./16-aula-plenaria-e-club.js";
import { drawOsteria } from "./16-osteria-social-venerdi.js";
import { drawCortile, drawEsnParty, drawFariniPersp, walker16 } from "./17-persone-esn-e-palazzo-ducale.js";
import { drawGiostra, drawSavageGlow, drawSavageLive } from "./18-cani-giostra-e-bus.js";
import {
  DIP_GENERI, dipinto, drawCityTour, drawFlunky, MUSEI_F1, MUSEI_F2, MUSEI_TOP,
} from "./19-ambulanza-e-tour-in-citta.js";
import { drawStadiumGlow, dusk, night } from "./21-luci-e-giorno-notte.js";

// Quadri registrati mentre si disegna la sala; il dipinto fine si disegna sopra la scena (5 punti per pixel).
let QUADRI_DIP;
export function dipTinto(q, out) {
  const c = q.cv, n = night * (0.2 + 0.8 * out), du = dusk > 0.01 && out > 0.3 ? dusk * 0.14 * out : 0, dk = wx.dark > 0.01 && out > 0.05 ? wx.dark * 0.5 * out : 0;
  if (n <= 0.01 && du <= 0.005 && dk <= 0.005) return c;
  const key = Math.round(n * 40) + '|' + Math.round(du * 200) + '|' + Math.round(dk * 80);
  if (q.tk === key) return q.tc;
  const [t, x] = mk(c.width, c.height); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-atop';
  if (n > 0.01) { x.fillStyle = `rgba(12,18,56,${(n * 0.6).toFixed(3)})`; x.fillRect(0, 0, c.width, c.height); }
  if (du > 0.005) { x.fillStyle = `rgba(255,140,80,${du.toFixed(3)})`; x.fillRect(0, 0, c.width, c.height); }
  if (dk > 0.005) { x.fillStyle = `rgba(40,48,66,${dk.toFixed(3)})`; x.fillRect(0, 0, c.width, c.height); }
  q.tk = key; q.tc = t; return t;
}
function drawQuadriFini(off, alpha, m, gg = window.__G, VW = W) {
  if (!QUADRI_DIP.size) return;
  const L = 1200, s0 = Math.floor(-(((off % L) + L) % L)), out = ZONES.museiDentro.out, sm = gg.imageSmoothingEnabled;
  gg.imageSmoothingEnabled = VW !== W;   // nelle miniature della mappa si rimpicciolisce con dolcezza
  for (let base = s0; base < VW; base += L) for (const q of QUADRI_DIP.values()) {
    const fx = base + q.x; if (fx + q.w < 0 || fx > VW) continue;
    const a = mefFade(alpha, m, fx + q.w / 2); if (a <= 0.01) continue;
    if (!q.cv) q.cv = dipinto(q.kind, q.w, q.h, q.seed);
    gg.globalAlpha = a; gg.drawImage(dipTinto(q, out), fx, q.y, q.w, q.h);
  }
  gg.globalAlpha = 1; gg.imageSmoothingEnabled = sm;
}

// Quadri del museo: ogni tela ha la sua composizione (colori, posizioni, numero di figure, ora del giorno, cornice),
// così due quadri dello stesso genere non escono mai uguali.
function goldFrame(x, y, w, h, kind, r) {
  const pick = a => a[Math.floor(r() * a.length)], rv = (a, b) => a + r() * (b - a);
  const fr = pick([['#8a6420', '#c9a24a', '#f2d88a', '#e2c26a'], ['#8a6420', '#c9a24a', '#f2d88a', '#e2c26a'], ['#3a2414', '#6a4428', '#9a6a40', '#8a5a34'], ['#1a1a1a', '#3a3632', '#6a645c', '#c9a24a']]);
  P(x - 4, y - 4, w + 8, h + 8, fr[0]); P(x - 3, y - 3, w + 6, h + 6, fr[1]);
  for (let i = 0; i < w + 6; i += 3) { P(x - 3 + i, y - 3, 1, 1, fr[2]); P(x - 3 + i, y + h + 2, 1, 1, fr[0]); }
  for (let i = 0; i < h + 6; i += 3) { P(x - 3, y - 3 + i, 1, 1, fr[2]); P(x + w + 2, y - 3 + i, 1, 1, fr[0]); }
  for (const [cx, cy] of [[x - 4, y - 4], [x + w + 1, y - 4], [x - 4, y + h + 1], [x + w + 1, y + h + 1]]) P(cx, cy, 3, 3, fr[3]);
  P(x - 1, y - 1, w + 2, h + 2, fr[3]); P(x, y, w, h, '#2a2016');
  const R = (fx, fy, fw, fh, c) => P(x + Math.round(fx * w), y + Math.round(fy * h), Math.max(1, Math.round(fw * w)), Math.max(1, Math.round(fh * h)), c);
  const face = (cx, cy, rr, skin = '#e8c4a0') => { disc(cx, cy, rr, skin); P(cx - 1, cy - 1, 1, 1, '#4a3020'); P(cx + 1, cy - 1, 1, 1, '#4a3020'); if (rr > 2) P(cx, cy + 1, 1, 1, '#c08060'); };
  const robes = ['#b8302a', '#2f4f9e', '#d8a83a', '#3c7a3a', '#7a2a5a', '#e8e0d0', '#8a4a2a', '#4a6a8a'];
  const grad = (c1, c2, f = 1) => { for (let j = 0; j < h * f; j++) P(x, y + j, w, 1, mix(c1, c2, j / (h * f))); };

  // La tela: paesaggi e figure. Nella scena va una copia rimpicciolita, sopra si disegna quella fine.
  const k = x + ',' + y;
  let q = QUADRI_DIP.get(k);
  if (!q) { q = { x, y, w, h, kind, seed: (x * 7919 + y * 104729 + kind * 31) | 0, cv: null }; QUADRI_DIP.set(k, q); }
  const cu = X.__cull;
  if (!cu || X.__tf || !(x > cu[1] || x + w < cu[0])) {
    if (!q.cv) q.cv = dipinto(q.kind, w, h, q.seed);
    const sm = X.imageSmoothingEnabled; X.imageSmoothingEnabled = true; X.drawImage(q.cv, x, y, w, h); X.imageSmoothingEnabled = sm;
  }
}
function drawMuseiVisitors(off) {
  const t = performance.now() / 1000, L = 1200, s0 = -(((off % L) + L) % L), c0 = Math.floor(off / L);
  for (let base = Math.floor(s0), j = 0; base < W; base += L, j++) for (const [yb, row] of [[GY - 1, 0], [MUSEI_F2 - 1, 1]]) {
    for (let q = 0; q < 7; q++) {
      const hh = n => hash32((c0 + j) * 991 + row * 97 + q * 13 + n);
      if (hh(1) < 0.25) continue;
      const x = Math.round(base + 40 + q * 160 + hh(2) * 60); if (x < -10 || x > W + 10) continue;
      mefVisitor(x, yb, Math.floor(hh(3) * 40), t);
    }
    // la guida con un gruppetto, che indica un quadro
    const gx = base + 470 + row * 120; if (gx > -40 && gx < W + 10) { personRaw(gx, yb, '#2a2a3a', SKINS[0], HAIRS[4], '#1a1a1a'); if (Math.floor(t) % 2) P(gx - 4, yb - 14, 4, 1, SKINS[0]); }
  }
  const span = W + 120;
  [[20, 8, 0], [90, -10, 1], [170, 11, 0], [60, -7, 1]].forEach(([x0, v, row], i) => { const x = Math.round(((x0 + t * v - off) % span + span) % span) - 60; if (x > -10 && x < W + 10) walker16(x, row ? MUSEI_F2 - 1 : GY - 1, ['#2f6e8e', '#d64045', '#f2e8d0', '#3c7a3a'][i], SKINS[i % 4], HAIRS[(i + 1) % 5], t, i); });
}

// --- Acetaia Giusti: il casolare in campagna (dal 1605, qui dal 1929), vigne, pioppi, il fienile in mattoni con le botti ---
export function poplar(cx, h, c = '#4f8a3a') {
  P(cx, GY - h * 0.25, 2, h * 0.25, '#5e4128');
  for (let y = 0; y < h * 0.85; y++) { const u = y / (h * 0.85), hw = Math.round(Math.sin(Math.PI * Math.pow(u, 0.8)) * 5); P(cx + 1 - hw, GY - h + y, hw * 2 + 1, 1, y % 3 ? c : shadeC(c, -0.18)); }
}
export function vineRow(x0, x1, season = 1, depth = 0) {
  const yb = GY - depth * 10, sc = depth ? 0.7 : 1, hz = c => depth ? mix(c, '#c4d0e4', 0.3) : c;
  for (let x = x0; x <= x1; x += 14) P(x, yb - 22 * sc, 2, 22 * sc, hz('#7a5a3a'));
  P(x0, yb - 20 * sc, x1 - x0, 1, hz('#8a8a88')); P(x0, yb - 12 * sc, x1 - x0, 1, hz('#8a8a88'));
  if (season === 3) return;
  const lc = [['#5d9d45', '#86cc62'], ['#3f7a35', '#5d9d45'], ['#c98a3a', '#a8471f']][season];
  for (let x = x0; x < x1; x += 3) { const hh = Math.round((4 + ((x * 7) % 5)) * sc); P(x, yb - 20 * sc - 2, 3, hh, hz(lc[(x >> 2) % 2])); }
  if (season === 1 || season === 2) for (let x = x0 + 5; x < x1; x += 11) { P(x, yb - 16 * sc, 2, 3, hz(season === 1 ? '#5a2a6a' : '#4a1a5a')); P(x + 1, yb - 14 * sc, 1, 2, hz('#6a2a7a')); }
}
export function casolareGiusti(x0, r) {
  const hw = 196, hh = 112, wall = '#e8c27e', wd = '#cfa25e', trim = '#f6e4c0', top = GY - hh;
  // casa padronale
  P(x0, top, hw, hh, wall); P(x0, GY - 9, hw, 9, wd);
  for (let i = 0; i < 18; i++) P(x0 + Math.floor(r() * (hw - 20)), top + 6 + Math.floor(r() * 90), 8 + Math.floor(r() * 14), 3 + Math.floor(r() * 6), r() < 0.5 ? '#e0b670' : '#efd092');
  P(x0 - 8, top - 4, hw + 16, 4, '#8a4428'); for (let y = 0; y < 14; y++) P(x0 - 6 + y, top - 4 - y, hw + 12 - y * 2, 1, y % 3 ? '#b5603d' : '#9a4a2e');
  for (const cx of [x0 + 28, x0 + hw - 36]) { P(cx, top - 26, 7, 14, '#b5603d'); P(cx - 1, top - 28, 9, 2, '#8a4428'); }
  P(x0, top + 12, hw, 2, trim); P(x0, GY - 50, hw, 2, trim);
  // finestrelle del sottotetto: dentro si vedono le botticelle dell'acetaia
  for (let k = 0; k < 6; k++) { const wx = x0 + 18 + k * 32; P(wx, top + 2, 10, 8, '#2a1a10'); P(wx + 1, top + 6, 3, 3, '#7a4a24'); P(wx + 5, top + 6, 3, 3, '#6a3a1c'); P(wx - 1, top + 1, 12, 1, trim); }
  for (const fy of [top + 22, GY - 42]) for (let k = 0; k < 6; k++) {
    const wx = x0 + 18 + k * 32; if (fy > top + 40 && (k === 2 || k === 3)) continue;
    P(wx, fy, 10, 20, '#3a3442'); P(wx + 4, fy, 1, 20, '#5a5462'); P(wx - 1, fy + 20, 12, 2, trim);
    P(wx - 5, fy, 4, 20, '#3f7346'); P(wx + 11, fy, 4, 20, '#3f7346'); for (let y = fy + 1; y < fy + 20; y += 2) { P(wx - 5, y, 4, 1, '#2f5a36'); P(wx + 11, y, 4, 1, '#2f5a36'); }
  }
  // portone con la pensilina e l'insegna
  const dc = x0 + hw / 2;
  P(dc - 12, GY - 36, 24, 36, '#6b3a1e'); P(dc - 1, GY - 36, 2, 36, '#4a2814'); P(dc - 10, GY - 30, 8, 12, '#7a4a28'); P(dc + 2, GY - 30, 8, 12, '#7a4a28');
  P(dc - 16, GY - 40, 32, 3, '#8a4428'); P(dc - 15, GY - 37, 1, 3, '#2a2a2a'); P(dc + 14, GY - 37, 1, 3, '#2a2a2a');
  P(dc - 40, GY - 64, 80, 13, '#1a1a1a'); P(dc - 39, GY - 63, 78, 11, '#2a2420'); P(dc - 39, GY - 63, 78, 1, '#d4af37'); P(dc - 39, GY - 53, 78, 1, '#d4af37');
  text('GIUSTI 1605', dc, GY - 61, { c: '#e8c060', o: null });
  for (const lx of [dc - 22, dc + 18]) { P(lx, GY - 46, 4, 5, '#2a2a2a'); P(lx + 1, GY - 45, 2, 3, '#ffe08a'); }
  // fienile in mattoni con le gelosie e i grandi archi aperti
  const bx = x0 + hw, bw = 168, btop = GY - 104;
  P(bx, btop, bw, 104, '#b5603d'); for (let y = btop; y < GY; y += 3) for (let x = bx + ((y / 3) % 2) * 3; x < bx + bw; x += 6) P(x, y, 1, 3, '#9a4a2e');
  for (let y = btop; y < GY; y += 3) P(bx, y, bw, 1, '#a8573a');
  P(bx - 6, btop - 4, bw + 12, 4, '#8a4428'); for (let y = 0; y < 12; y++) P(bx - 4 + y, btop - 4 - y, bw + 8 - y * 2, 1, y % 3 ? '#b5603d' : '#9a4a2e');
  for (let k = 0; k < 3; k++) { const gx = bx + 16 + k * 52; for (let y = 0; y < 26; y += 4) for (let x = (y / 4) % 2 * 3; x < 30; x += 6) P(gx + x, btop + 12 + y, 3, 2, '#3a1a10'); }
  for (let k = 0; k < 2; k++) {
    const ax = bx + 18 + k * 76, aw = 58, at = GY - 58;
    for (let x = ax; x < ax + aw; x++) { const uu = (x - ax - aw / 2) / (aw / 2), ya = Math.round(at + aw / 2 * (1 - Math.sqrt(Math.max(0, 1 - uu * uu)))); P(x, ya, 1, GY - ya, '#3a2418'); P(x, ya - 2, 1, 2, '#d8a070'); }
    // botti e tavolo della degustazione sotto gli archi
    for (let q = 0; q < 3; q++) barrel(ax + 12 + q * 16, GY - 8, 7, ['#6e3e1e', '#7a4a24', '#5e3416'][q], '');
    P(ax + 6, GY - 22, 46, 2, '#5a3418'); for (let q = 0; q < 6; q++) { P(ax + 9 + q * 7, GY - 27, 2, 5, '#1a0c0a'); P(ax + 9 + q * 7, GY - 25, 2, 1, '#efe2c0'); }
    P(ax + aw / 2, at + 6, 1, 8, '#1a1a1a'); P(ax + aw / 2 - 2, at + 14, 5, 2, '#2a2a2a'); P(ax + aw / 2, at + 16, 1, 1, '#ffd98a');
  }
}
function drawPond(off) {
  const t = performance.now() / 1000, L = 1100, s0 = -(((off % L) + L) % L);
  // partita di pallavolo: tre per parte, la palla va avanti e indietro sopra la rete
  for (let base = Math.floor(s0); base < W; base += L) {
    const nx = base + 230; if (nx < -90 || nx > W + 90) continue;
    const T = 2.6, u = (t % T) / T, side = Math.floor(t / T) % 2, from = side ? nx + 34 : nx - 34, to = side ? nx - 30 + Math.round(Math.sin(t) * 8) : nx + 30 + Math.round(Math.cos(t) * 8);
    const pls = [[-52, '#d64045'], [-34, '#d64045'], [-16, '#d64045'], [14, '#2e3192'], [32, '#2e3192'], [50, '#2e3192']];
    pls.forEach(([dx, c], i) => {
      const x = nx + dx, hit = (side === 0 && i === 1 && u < 0.15) || (side === 1 && i === 4 && u < 0.15) || (u > 0.85 && Math.abs(x - to) < 10);
      personRaw(x, GY - 1, c, SKINS[i % 4], HAIRS[(i + 1) % 5], '#2f3a4a');
      if (hit) { P(x - 1, GY - 19, 1, 5, SKINS[i % 4]); P(x + 3, GY - 19, 1, 5, SKINS[i % 4]); }
    });
    const bx = Math.round(from + (to - from) * u), by = Math.round(GY - 20 - Math.sin(Math.PI * u) * 34);
    P(bx, by, 3, 3, '#f8f8f0'); P(bx + 1, by, 1, 3, '#f2c040');
  }
  for (let base = Math.floor(s0); base < W; base += L) for (let k = 0; k < 3; k++) {
    const x = Math.round(base + 440 + ((t * (4 + k) + k * 50) % 150)), y = GY - 9;
    if (x < -10 || x > W + 10) continue;
    P(x, y, 6, 3, k === 1 ? '#8a6a4a' : '#7a6a5a'); P(x + 5, y - 3, 2, 3, k === 1 ? '#2f6e3a' : '#7a6a5a'); P(x + 7, y - 2, 1, 1, '#e8a020'); P(x, y + 1, 6, 1, '#5a8ab8');
  }
}
// Via Cesare Battisti: come Largo Garibaldi, la via si apre in prospettiva tra i palazzi e in fondo, al centro, la Ghirlandina
export let PERSP_VW = 0;   // larghezza della vista per le miniature della mappa (0 = schermo di gioco)
// --- Vie in prospettiva mobile: la via laterale si ricalcola a ogni fotogramma ---
// Il punto di fuga sta al centro della visuale: passando davanti all'imbocco si vede prima una parete, poi il fondo, poi l'altra.
// cfg: L (lunghezza della striscia), v0/v1 (bordi dell'imbocco), hz (orizzonte), Z (profondità del fondo),
//      hL/hR (altezza delle case all'imbocco), palL/palR (colori delle case), fondo(x0, x1, Z, yb), torre {dx, z, s},
//      ombrelli (lista), suolo ('pietra' | 'asfalto')
function drawViaStatic(base, cfg, W, VP, hz, Z) {
  const xa = base + cfg.v0, xb = base + cfg.v1; if (xb < 0 || xa > W) return;
  const c0 = Math.max(0, Math.floor(xa)), c1 = Math.min(W, Math.ceil(xb));
  X.save(); X.beginPath(); X.rect(c0, -50, c1 - c0, GY + 50); X.clip();
  const sx = (wx, z) => VP + (wx - VP) / z, sy = (y, z) => hz + (y - hz) / z;
  // cielo di fondo con le case lontane nella foschia
  if (cfg.fondo) cfg.fondo(sx(xa, Z), sx(xb, Z), Z, sy(GY, Z), base);
  if (cfg.torre) { const t = cfg.torre, tx = sx(xa + t.dx, t.z), spr = torreRidotta(t.s); X.drawImage(spr, Math.round(tx - spr.width / 2), Math.round(sy(GY, t.z)) - spr.height); }
  // il selciato che converge
  const yZ = Math.ceil(sy(GY, Z));
  for (let y = yZ; y < GY; y++) {
    const z = (GY - hz) / (y + 0.5 - hz), l = sx(xa, z), r = sx(xb, z), d = (z - 1) * 10;
    const k = Math.round(Math.min(1, (z - 1) / (Z - 1)) * 48) / 48, c = cfg.suolo === 'asfalto' ? mix('#6e6e6c', '#a8aeb8', k * 0.8) : mix('#8f8676', '#b8b2a4', k * 0.85);
    P(Math.round(l), y, Math.max(1, Math.round(r - l)), 1, c);
    if (cfg.suolo === 'asfalto') { if (Math.floor(d * 0.7) % 2 === 0) P(Math.round(sx((xa + xb) / 2, z)), y, 1, 1, '#e8e8e0'); }
    else { const g = sx(xa + (xb - xa) * 0.32, z), g2 = sx(xa + (xb - xa) * 0.68, z); P(Math.round(g), y, 1, 1, '#d8d2c4'); P(Math.round(g2), y, 1, 1, '#d8d2c4'); }
  }
  // le due pareti di case in fuga, colonna per colonna
  for (let X1 = c0; X1 < c1; X1++) {
    const px = X1 + 0.5;
    for (const [wx, side] of [[xa, -1], [xb, 1]]) {
      const z = (wx - VP) / (px - VP);
      if (!(z >= 1 && z <= Z)) continue;
      const d = (z - 1) * 6, bi = Math.floor(d / 2.2), pal = (side < 0 ? cfg.palL : cfg.palR)[(bi + (side < 0 ? 0 : 2)) % 4];
      const hw = (side < 0 ? cfg.hL : cfg.hR) * (0.86 + ((bi * 37 + (side < 0 ? 3 : 7)) % 5) * 0.035);
      const top = Math.round(sy(GY - hw, z)), bot = Math.round(sy(GY, z)), h = bot - top, haze = Math.round(Math.min(0.55, (1 - 1 / z) * 0.65) * 20) / 20;
      const col = c => mix(c, '#c4d0e4', haze), edge = Math.floor((d + 0.05) / 2.2) !== bi;
      P(X1, top, 1, h, col(edge ? pal[2] : pal[0]));
      P(X1, top, 1, Math.max(1, Math.round(2 / z * 2)), col('#8a4a32')); P(X1, top - Math.max(1, Math.round(4 / z)), 1, Math.max(1, Math.round(4 / z)), col('#a85a3a'));
      const fw = (d * 1.6) % 1;
      for (const [f1, f2] of [[0.34, 0.46], [0.54, 0.66], [0.74, 0.85]]) {
        if (fw > 0.3 && fw < 0.7) P(X1, bot - Math.round(h * f2), 1, Math.max(1, Math.round(h * (f2 - f1))), col(fw < 0.38 || fw > 0.62 ? '#3c6a3a' : '#3a3442'));
        P(X1, bot - Math.round(h * f1) + 1, 1, 1, col(pal[2]));
      }
      const fa = (d * 0.9) % 1, ah = Math.round(h * 0.22), ar = fa > 0.2 && fa < 0.9 ? Math.round(Math.sqrt(Math.max(0, 1 - ((fa - 0.55) / 0.35) ** 2)) * ah * 0.25) : -1;
      if (ar >= 0) P(X1, bot - ah + Math.round(ah * 0.25) - ar, 1, ah - Math.round(ah * 0.25) + ar, col('#5a3a2a'));
      P(X1, bot - ah - 2, 1, 2, col(pal[1]));
    }
  }
  // lampioni e gente lontana
  for (const [f, zz] of [[0.12, 2.2], [0.88, 3.4], [0.12, 5]]) { const lx = Math.round(sx(xa + (xb - xa) * f, zz)), ly = sy(GY, zz), lh = Math.round(46 / zz); P(lx, Math.round(ly - lh), 1, lh, '#2f2a26'); P(lx - 1, Math.round(ly - lh) - 1, 3, 2, '#2f2a26'); P(lx, Math.round(ly - lh), 1, 1, '#ffe89a'); }
  for (const [f, zz, c] of [[0.4, 3, '#2f6e8e'], [0.62, 4.2, '#c0392b'], [0.5, 6, '#3c7a3a'], [0.3, 7.5, '#e67e22']]) { const px = Math.round(sx(xa + (xb - xa) * f, zz)), py = Math.round(sy(GY, zz)), ph = Math.max(3, Math.round(16 / zz)); P(px, py - ph, Math.max(1, Math.round(4 / zz)), ph - Math.round(ph * 0.35), c); P(px, py - ph - Math.max(1, Math.round(4 / zz)), Math.max(1, Math.round(4 / zz)), Math.max(1, Math.round(4 / zz)), '#e8b98f'); P(px, py - Math.round(ph * 0.35), Math.max(1, Math.round(4 / zz)), Math.round(ph * 0.35), '#2f3a4a'); }
  // ombrelli appesi ai fili tra le case
  if (cfg.ombrelli) for (const u of cfg.ombrelli) {
    const z = u.z; if (z < 1 || z > Z) continue;
    const cx = Math.round(sx(xa + (xb - xa) * u.f, z)), cy = Math.round(sy(GY - u.y, z)), rr = Math.max(1, Math.round(15 / z));
    if (u.filo) { const l = sx(xa, z), r2 = sx(xb, z), y0 = cy - Math.max(1, Math.round(4 / z)) + 0.5; X.strokeStyle = 'rgba(40,40,40,0.35)'; X.lineWidth = 1; X.beginPath(); X.moveTo(l, y0 + 3 / z); X.quadraticCurveTo((l + r2) / 2, y0 - 3 / z, r2, y0 + 3 / z); X.stroke(); }
    if (rr <= 1) { P(cx - 1, cy, 3, 1, u.c1); continue; }
    const spr = ombrelloSprite(rr, u.c1, u.c2); X.drawImage(spr, cx - rr - 1, cy - rr);
  }
  X.restore();
}
function drawViaExtra(base, cfg, W, VP, hz, Z) {
  const xa = base + cfg.v0, xb = base + cfg.v1; if (xb < 0 || xa > W) return;
  const c0 = Math.max(0, Math.floor(xa)), c1 = Math.min(W, Math.ceil(xb));
  X.save(); X.beginPath(); X.rect(c0, -50, c1 - c0, GY + 50); X.clip();
  cfg.extra((wx, z) => VP + (wx - VP) / z, (y, z) => hz + (y - hz) / z, xa, xb, Z, base);
  X.restore();
}
export function viaProspettiva(off, cfg) {
  const L = cfg.L, s0 = Math.floor(-(((off % L) + L) % L)), VW = PERSP_VW || 180, VP = VW / 2, hz = cfg.hz, Z = cfg.Z;
  if (!PERSP_VW) {
    let cache = cfg._cache;
    if (!cache) { const [cv, cx] = mk(VW, GY + 50); cache = cfg._cache = { s0: NaN, cv, cx }; }
    if (cache.s0 !== s0) {
      cache.s0 = s0;
      const cx = cache.cx, keep = X;
      cx.clearRect(0, 0, VW, GY + 50);
      cx.save(); cx.translate(0, 50);
      assegnaX(cx);
      for (let base = s0 - L; base < VW + L; base += L) drawViaStatic(base, cfg, VW, VP, hz, Z);
      assegnaX(keep);
      cx.restore();
    }
    X.drawImage(cache.cv, 0, -50);
    if (cfg.extra) for (let base = s0 - L; base < VW + L; base += L) drawViaExtra(base, cfg, VW, VP, hz, Z);
    return;
  }
  for (let base = s0 - L; base < VW + L; base += L) {
    drawViaStatic(base, cfg, VW, VP, hz, Z);
    if (cfg.extra) drawViaExtra(base, cfg, VW, VP, hz, Z);
  }
}
let OMB_SPR;
function ombrelloSprite(rr, c1, c2) {
  const key = rr + c1 + c2; let c = OMB_SPR.get(key); if (c) return c;
  const [cv, cx] = mk(rr * 2 + 3, rr * 2 + 2), keep = X; assegnaX(cx); const ox = rr + 1, oy = rr;
  for (let i = -rr; i <= rr; i++) { const hg = Math.round(Math.sqrt(Math.max(0, 1 - (i / (rr + 0.5)) ** 2)) * rr * 0.62); P(ox + i, oy - hg, 1, hg + 1, (Math.floor((i + rr) / Math.max(2, rr / 2.5)) % 2) ? c1 : c2); }
  P(ox - rr, oy, rr * 2 + 1, 1, c2);
  if (rr >= 4) { P(ox, oy + 1, 1, Math.round(rr * 0.45), '#3a3a3a'); P(ox - Math.round(rr * 0.5), oy - Math.round(rr * 0.5), 2, 1, 'rgba(255,255,255,0.5)'); }
  assegnaX(keep); OMB_SPR.set(key, cv); return cv;
}
let BATT_OMBRELLI;
let BATT_PERSP;
function drawBattPersp(off) { viaProspettiva(off, BATT_PERSP); }

export let ZONES;
export const ROUTE = ['stazione', 'aulaMagna', 'coffee', 'mefFuori', 'mef', 'novisad', 'osteria', 'museiFuori', 'museiDentro', 'viaemilia', 'pomposa', 'gallucci', 'club212', 'canalino', 'taglio', 'esn', 'matteotti', 'duomoFuori', 'duomo', 'piazza', 'tetti', 'battisti', 'xxsettembre', 'albinelliFuori', 'albinelli', 'mazzini', 'farini', 'ducale', 'accademia', 'giardini', 'garibaldi', 'storchi', 'storchiDentro', 'viaTeatro', 'teatro', 'teatroDentro', 'viali', 'rotonda', 'acetaiaFuori', 'acetaia', 'resistenza', 'stadio', 'maseratiFuori', 'maserati', 'parco', 'circuito'];

const UNLOCK_KEY = 'flappy_canary_luoghi_sbloccati_v1';
export let unlockedPlaces;
export function salvaLuoghiSbloccati() { store.set(UNLOCK_KEY, JSON.stringify(ROUTE.filter(k => unlockedPlaces.has(k)))); }
export let mapSelected = 0;
export const MAP_INFO = {
 stazione: ["Il tour parte dalla stazione ferroviaria di Modena, in Piazza Dante, appena a nord del centro storico. Da qui partono i treni per Bologna, Milano e il resto d'Italia.", "The tour starts at Modena railway station, in Piazza Dante, just north of the old town. Trains leave from here for Bologna, Milan and the rest of Italy."],
 mefFuori: ["A pochi passi dalla stazione c'è il Museo Enzo Ferrari, aperto nel 2012: accanto alla casa natale del fondatore e all'officina del padre si alza il padiglione col tetto giallo che ricorda un cofano.", "A short walk from the station is the Enzo Ferrari Museum, opened in 2012: next to the founder's birthplace and his father's workshop stands the pavilion with a yellow roof shaped like a car bonnet."],
 mef: ["Dentro il padiglione le auto sono esposte come sculture su pedane bianche, sotto luci e filmati: un viaggio nella vita di Enzo Ferrari e nelle sue vetture da strada e da corsa.", "Inside the pavilion the cars stand like sculptures on white platforms, under lights and projections: a journey through Enzo Ferrari's life and his road and racing cars."],
 novisad: ["Il Parco Novi Sad porta il nome della città serba gemellata con Modena. È un grande prato nel cuore della città, con percorsi per correre, e ogni lunedì ospita il mercato.", "Novi Sad Park is named after the Serbian city twinned with Modena. It is a large lawn in the middle of town, with running paths, and every Monday it hosts the market."],
 osteria: ["Il venerdì sera il social programme è a cena all'Osteria Modenese, dentro la Bocciofila di Modena: tigelle, gnocco fritto e Lambrusco ai tavoli, i campi da bocce oltre la vetrata e il karaoke con la Partybag fino a tardi.", "On Friday night the social programme is dinner at the Osteria Modenese, inside the Modena bowls club: tigelle, gnocco fritto and Lambrusco at the tables, the bocce courts behind the glass and karaoke with the Partybag until late."],
 museiFuori: ["Il Palazzo dei Musei nacque nel Settecento come Albergo dei Poveri. Oggi custodisce la Galleria Estense, la Biblioteca Estense, i Musei Civici e il Lapidario Romano.", "Palazzo dei Musei was built in the 18th century as a poorhouse. Today it holds the Galleria Estense, the Biblioteca Estense, the Civic Museums and the Roman Lapidarium."],
 museiDentro: ["Sale dai colori diversi, quadri in cornici dorate, statue e vetrine di reperti: le collezioni dei duchi d'Este e la storia della città, dalla preistoria ai giorni nostri.", "Rooms in different colours, paintings in golden frames, statues and display cases: the collections of the Este dukes and the city's history, from prehistory to today."],
 viaemilia: ["La Via Emilia fu tracciata dai Romani nel 187 a.C. da Rimini a Piacenza e attraversa ancora il centro di Modena: è la strada dei negozi e delle passeggiate sotto i portici.", "The Via Emilia was built by the Romans in 187 BC from Rimini to Piacenza and still crosses the centre of Modena: it is the street for shopping and strolls under the porticoes."],
 pomposa: ["Piazza della Pomposa si apre attorno alla chiesa di Santa Maria Pomposa, dove fu prevosto lo storico Ludovico Antonio Muratori. La sera si riempie di tavolini e aperitivi.", "Piazza della Pomposa opens around the church of Santa Maria Pomposa, where the historian Ludovico Antonio Muratori was provost. In the evening it fills with tables and aperitifs."],
 gallucci: ["Via Gallucci è una delle vie della vita notturna: si parte dal Graffi Irish Pub, si attraversa la strada e si arriva al Bar Mucho, poi agli altri locali sotto il portico: Mr Marron, OOPS e la Choufferia.", "Via Gallucci is one of the nightlife streets: start at Graffi Irish Pub, cross the road to Bar Mucho, then carry on to the other bars under the portico: Mr Marron, OOPS and the Choufferia."],
 canalino: ["Via Canalino ricorda i canali che un tempo scorrevano nel centro di Modena. Oggi sono coperti, ma le vie strette e curve ne seguono ancora il percorso.", "Via Canalino recalls the canals that once ran through the centre of Modena. They are covered today, but the narrow, winding streets still follow their course."],
 taglio: ["Via Taglio, con negozi e portici, collega la Via Emilia alle strade della parte nord del centro storico: una delle vie più frequentate per lo shopping.", "Via Taglio, with shops and porticoes, links the Via Emilia to the streets of the northern old town: one of the busiest streets for shopping."],
 matteotti: ["Piazza Matteotti è circondata da palazzi del Novecento con i portici al piano terra. In mezzo alla piazza gira la giostra dei cavalli, la preferita dei bambini.", "Piazza Matteotti is surrounded by 20th-century buildings with porticoes on the ground floor. In the middle of the square turns the merry-go-round, children's favourite."],
 duomoFuori: ["Il Duomo di Modena fu iniziato nel 1099 dall'architetto Lanfranco, con le sculture di Wiligelmo in facciata. Con la Ghirlandina e Piazza Grande è patrimonio UNESCO dal 1997.", "Modena Cathedral was begun in 1099 by the architect Lanfranco, with sculptures by Wiligelmo on the facade. Together with the Ghirlandina and Piazza Grande it has been a UNESCO site since 1997."],
 duomo: ["Dentro, le navate in mattoni portano al pontile sorretto dai leoni e alla cripta dove riposa San Geminiano, il patrono della città, festeggiato ogni 31 gennaio.", "Inside, the brick naves lead to the rood screen resting on lions and to the crypt of Saint Geminianus, the city's patron saint, celebrated every 31 January."],
 piazza: ["Piazza Grande è il cuore di Modena: qui si affacciano il Duomo, il Palazzo Comunale e la Ghirlandina, la torre campanaria alta circa 86 metri, simbolo della città.", "Piazza Grande is the heart of Modena: here stand the Cathedral, the Town Hall and the Ghirlandina, the bell tower about 86 metres tall and the symbol of the city."],
 tetti: ["Dal cielo sopra Piazza Grande il canarino sale accanto alla Ghirlandina e sorvola i tetti del centro storico, prima di ridiscendere verso Via Cesare Battisti.", "Above Piazza Grande, the canary rises beside the Ghirlandina and flies over the rooftops of the old town before descending towards Via Cesare Battisti."],
 battisti: ["Lo sguardo corre lungo Via Cesare Battisti, tra i palazzi colorati del centro, fino alla Ghirlandina che svetta in fondo sopra i tetti.", "The view runs along Via Cesare Battisti, between the colourful buildings of the centre, all the way to the Ghirlandina rising above the roofs at the end."],
 xxsettembre: ["Piazza XX Settembre, accanto al Mercato Albinelli, è la piazza dei tavolini all'aperto e dei pranzi veloci. Al centro c'è la fontanella con il putto in bronzo.", "Piazza XX Settembre, next to the Albinelli Market, is the square of outdoor tables and quick lunches. In the middle stands the small fountain with a bronze cherub."],
 albinelliFuori: ["Il Mercato Albinelli fu inaugurato nel 1931. All'angolo, prima della lunga cancellata in ghisa, c'è lo storico Bar Schiavelli, famoso per i suoi panini.", "The Albinelli Market opened in 1931. On the corner, before the long cast-iron railings, is the historic Bar Schiavelli, famous for its sandwiches."],
 albinelli: ["Sotto le capriate in ferro del mercato coperto ci sono banchi di frutta, verdura, formaggi, salumi, pane e pasta fresca. Al centro, la fontana con la statuina in bronzo.", "Under the iron trusses of the covered market are stalls of fruit, vegetables, cheese, cured meats, bread and fresh pasta. In the middle stands the fountain with a small bronze statue."],
 mazzini: ["Piazza Mazzini è dominata dalla facciata a colonne della Sinagoga, inaugurata nel 1873. Attorno ci sono panchine, alberi e i tavolini dei bar.", "Piazza Mazzini is dominated by the columned facade of the Synagogue, opened in 1873. Around it are benches, trees and cafe tables."],
 farini: ["Via Farini è la via elegante che dalla Via Emilia porta a Piazza Roma, tra negozi, caffè e palazzi signorili, con il Palazzo Ducale che compare in fondo.", "Via Farini is the elegant street leading from the Via Emilia to Piazza Roma, past shops, cafes and stately buildings, with the Ducal Palace appearing at the end."],
 ducale: ["Il Palazzo Ducale, iniziato nel 1634, fu la reggia degli Estensi e oggi ospita l'Accademia Militare. Piazza Roma davanti è pedonale: passano bici, monopattini e pedoni.", "The Ducal Palace, begun in 1634, was the residence of the Este family and now houses the Military Academy. Piazza Roma in front is pedestrian: bikes, scooters and walkers only."],
 accademia: ["Nell'Accademia Militare si formano gli ufficiali dell'Esercito e dei Carabinieri: i cadetti in alta uniforme sfilano tra i porticati del Cortile d'Onore.", "The Military Academy trains Army and Carabinieri officers: cadets in full dress uniform parade under the arcades of the Court of Honour."],
 giardini: ["I Giardini Ducali erano il parco privato dei duchi e oggi sono pubblici: c'è la Palazzina Vigarani, il laghetto con i pesci rossi e l'Orto Botanico, nato nel 1758.", "The Ducal Gardens were the dukes' private park and are now public: there is the Palazzina Vigarani, the goldfish pond and the Botanical Garden, founded in 1758."],
 garibaldi: ["In Largo Garibaldi c'è la Fontana dei Due Fiumi, con le statue che rappresentano il Secchia e il Panaro. Dalla fontana lo sguardo corre fino alla Ghirlandina.", "Largo Garibaldi is home to the Fountain of the Two Rivers, whose statues represent the Secchia and the Panaro. From the fountain the view runs to the Ghirlandina."],
 storchi: ["Il Teatro Storchi, inaugurato nel 1889, si affaccia su Largo Garibaldi. È la casa di Emilia Romagna Teatro e ospita spettacoli di prosa tutto l'anno.", "Teatro Storchi, opened in 1889, faces Largo Garibaldi. It is the home of Emilia Romagna Teatro and hosts plays all year round."],
 storchiDentro: ["La sala del Teatro Storchi, con la platea e i palchi in velluto rosso: si spengono le luci, si apre il sipario e lo spettacolo comincia.", "The Teatro Storchi auditorium, with its stalls and red velvet boxes: the lights go down, the curtain opens and the show begins."],
 teatro: ["Il Teatro Comunale, inaugurato nel 1841, dal 2007 porta il nome di Luciano Pavarotti e dal 2021 anche quello di Mirella Freni: oggi è il Teatro Comunale Pavarotti-Freni. Alla sua destra c'è la piccola statua del Maestro.", "The Municipal Theatre, opened in 1841, was named after Luciano Pavarotti in 2007 and also after Mirella Freni in 2021: today it is the Pavarotti-Freni Municipal Theatre. To its right stands a small statue of the Maestro."],
 teatroDentro: ["La sala a ferro di cavallo, con i palchi su più ordini e il grande lampadario: qui si va all'opera, al balletto e ai concerti.", "The horseshoe-shaped auditorium, with tiers of boxes and a great chandelier: this is where Modena goes to the opera, ballet and concerts."],
 viali: ["I Viali corrono dove un tempo c'erano le mura della città, abbattute tra Ottocento e Novecento: un anello di alberi che gira tutto intorno al centro storico.", "The boulevards run where the city walls once stood, demolished between the 19th and 20th centuries: a ring of trees that circles the whole old town."],
 rotonda: ["La rotonda dell'uva, con il suo grande grappolo, ricorda i vigneti che circondano Modena e il Lambrusco, il vino rosso frizzante della zona.", "The grape roundabout, with its giant bunch of grapes, is a nod to the vineyards around Modena and to Lambrusco, the area's sparkling red wine."],
 esn: ["La sede di ESN Modena e Reggio Emilia: qui i volontari accolgono gli studenti internazionali, organizzano gli eventi e preparano la Piattaforma Nazionale.", "The office of ESN Modena and Reggio Emilia: here volunteers welcome international students, organise events and prepare the National Platform."],
 aulaMagna: ["L'Aula Plenaria ospita le plenarie della Piattaforma Nazionale ESN: delegati da tutta Italia, presentazioni sul maxischermo, bandiere, mascotte e applausi.", "The Plenary Hall hosts the plenaries of the ESN National Platform: delegates from all over Italy, presentations on the big screen, flags, mascots and applause."],
 viaTeatro: ["Via del Teatro collega il Teatro Storchi al Teatro Comunale Pavarotti-Freni, che ha qui il suo indirizzo: portici, locandine della stagione e gente che va a teatro.", "Via del Teatro links the Storchi Theatre to the Pavarotti-Freni Municipal Theatre, whose address is on this street: arcades, season posters and people heading to the theatre."],
 coffee: ["La pausa caffè tra una plenaria e l'altra: un caffè, una pasta e tanto networking con i volontari delle altre sezioni di tutta Italia.", "The coffee break between plenaries: a coffee, a pastry and plenty of networking with volunteers from sections all over Italy."],
 club212: ["Il sabato sera c'è il social programme: cena, DJ set e pista piena fino a tarda notte, con tutti a ballare sotto la console.", "Saturday night is the social programme: dinner, a DJ set and a packed dance floor until late, with everyone dancing right below the decks."],
 resistenza: ["Il Parco della Resistenza è uno dei polmoni verdi della città, con prati, grandi alberi, il laghetto e i percorsi per chi corre e passeggia.", "Resistance Park is one of the city's green lungs, with lawns, tall trees, a pond and paths for runners and walkers."],
 stadio: ["Lo Stadio Alberto Braglia, inaugurato nel 1936, è la casa del Modena: la domenica la curva si colora di giallo e di blu.", "The Alberto Braglia Stadium, opened in 1936, is the home of Modena football club: on match days the stands turn yellow and blue."],
 maseratiFuori: ["Dal 1940 la Maserati costruisce le sue auto in Viale Ciro Menotti, a Modena: lo storico stabilimento è appena a est del centro storico.", "Since 1940 Maserati has built its cars on Viale Ciro Menotti in Modena: the historic factory is just east of the old town."],
 maserati: ["Lungo la linea si vede nascere un'auto: la scocca grezza, la verniciatura, il matrimonio tra carrozzeria e motore, il montaggio e infine il collaudo.", "Along the line you see a car being born: the bare body, the paint shop, the marriage of body and engine, final assembly and, at the end, the test."],
 parco: ["Il Parco Enzo Ferrari è nato dove fino al 1975 c'era l'Aerautodromo, la pista dove correvano Ferrari e Maserati. Oggi è uno dei parchi più grandi della città.", "Enzo Ferrari Park was created where the Aerautodromo stood until 1975, the track where Ferrari and Maserati used to race. Today it is one of the city's largest parks."],
 acetaiaFuori: ["Appena fuori città, tra vigne e campagna, l'Acetaia Giusti produce Aceto Balsamico Tradizionale di Modena dal 1605.", "Just outside the city, among vineyards and fields, Acetaia Giusti has been making Traditional Balsamic Vinegar of Modena since 1605."],
 acetaia: ["Tra le batterie di botti di legni diversi l'aceto riposa e invecchia per almeno 12 anni, passando da una botte all'altra sempre più piccola.", "In rows of barrels made of different woods the vinegar rests and ages for at least 12 years, moving from one ever smaller barrel to the next."],
 circuito: ["L'Autodromo di Modena, a Marzaglia, è stato inaugurato nel 2011. Qui finisce il tour: box, semaforo di partenza e monoposto che sfrecciano sul rettilineo.", "The Modena racetrack, at Marzaglia, opened in 2011. This is where the tour ends: pit garages, starting lights and single-seaters flying down the straight."]
};
export const MAP_X = {"albinelliFuori": 0.1, "gallucci": 0.42, "teatro": 0.55, "matteotti": 0.56, "piazza": 0.78, "mefFuori": 0.72, "club212": 0.72, "mazzini": 0.5, "stazione": 0.45, "maserati": 0.5, "circuito": 0.62, "battisti": 0.5};

// Variabili di questo modulo che altri moduli devono poter assegnare (un import non si può riassegnare):
export const assegnaPERSP_VW = (v) => (PERSP_VW = v);
export const assegnaMapSelected = (v) => (mapSelected = v);

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaMuseiEViaBattisti() {
  QUADRI_DIP = new Map();
  Z.museiIn = zoneStrip(1200, L => {
    const r = rng(1500), wall = '#efe6d6', wall2 = '#e6dcc8';
    // tetto e muratura esterna in sezione
    P(0, MUSEI_TOP - 14, L, 14, '#a8583a'); for (let y = MUSEI_TOP - 14; y < MUSEI_TOP - 2; y += 3) P(0, y, L, 1, '#8a4428');
    for (let i = 30; i < L; i += 150) { P(i, MUSEI_TOP - 24, 7, 10, '#b5603d'); P(i - 1, MUSEI_TOP - 25, 9, 2, '#8a4428'); }
    P(0, MUSEI_TOP - 2, L, 4, '#d6a488');
    for (const [top, base, upper] of [[MUSEI_TOP + 2, MUSEI_F2, 1], [MUSEI_F1 + 0, GY, 0]]) {
      P(0, top, L, base - top, wall);
      // soffitto con i binari dei faretti e i coni di luce
      P(0, top, L, 5, '#f8f5ee'); P(0, top + 5, L, 1, '#1a1a1a');
      for (let i = 8; i < L; i += 22) { P(i, top + 6, 2, 2, '#2a2a2a'); P(i, top + 8, 2, 1, '#fff6d0'); }
      for (let i = 8; i < L; i += 22) for (let q = 0; q < 10; q++) { X.fillStyle = 'rgba(255,248,215,0.06)'; X.fillRect(i - q, top + 9 + q * 3, 2 + q * 2, 3); }
      // tramezzi e passaggi verso le sale dopo (come il corridoio della foto)
      for (let px = 140; px < L; px += 300) {
        P(px, top + 6, 26, base - top - 6, wall2); P(px + 4, base - 44, 18, 44, '#d8ccb6'); P(px + 7, base - 40, 12, 40, '#cbbfa8');
        P(px + 10, base - 30, 6, 12, '#c9a24a'); P(px + 4, base - 44, 18, 1, '#bfb29a'); P(px, top + 6, 1, base - top - 6, '#cfc3ad'); P(px + 25, top + 6, 1, base - top - 6, '#cfc3ad');
      }
      // quadri a grandezza giusta: le pale d'altare sono alte come due persone e mezzo
      let lastKind = -1, deck = [];
      for (let i = 10; i < L - 20;) {
        if ((i + 300) % 300 >= 136 && (i + 300) % 300 < 172) { i += 8; continue; }
        if (i > 1010 && i < 1110) { i += 10; continue; }
        const big = r() < (upper ? 0.5 : 0.3), w = big ? 22 + Math.floor(r() * 10) : 12 + Math.floor(r() * 10), h = big ? 30 + Math.floor(r() * 8) : 16 + Math.floor(r() * 10);
        if ((i + w + 300) % 300 >= 132 && (i + 300) % 300 < 172) { i += 6; continue; }
        const y = base - 16 - h; if (!deck.length) { deck = Array.from({ length: DIP_GENERI }, (_, q) => q); for (let q = deck.length - 1; q > 0; q--) { const t = Math.floor(r() * (q + 1)); [deck[q], deck[t]] = [deck[t], deck[q]]; } if (deck[0] === lastKind) deck.push(deck.shift()); } const kd = deck.shift(); lastKind = kd; goldFrame(i, y, w, h, kd, r);
        P(i + w / 2 - 1, base - 13, 3, 2, '#f6f2ea');
        i += w + 14 + Math.floor(r() * 12);
      }
      // vetrine su piedistallo nero (con il cofanetto dorato), leggii trasparenti, panche, statue
      for (let vx = 90 + upper * 60; vx < L; vx += 300) {
        P(vx + 6, base - 12, 3, 12, '#1a1a1a'); P(vx - 2, base - 13, 19, 2, '#1a1a1a'); X.fillStyle = 'rgba(205,230,240,0.45)'; X.fillRect(vx - 2, base - 27, 19, 14); P(vx - 2, base - 27, 19, 1, '#d8eaf0');
        P(vx + 3, base - 21, 9, 7, '#b88a3a'); P(vx + 3, base - 21, 9, 1, '#e2c26a'); P(vx + 5, base - 19, 1, 4, '#5a3a20'); P(vx + 9, base - 19, 1, 4, '#5a3a20');
        X.fillStyle = 'rgba(205,230,240,0.55)'; X.fillRect(vx + 26, base - 14, 1, 14); P(vx + 22, base - 17, 8, 1, '#d8eaf0'); P(vx + 23, base - 16, 6, 2, '#f2f2f2');
        P(vx + 60, base - 7, 22, 2, '#5a3a20'); P(vx + 61, base - 5, 1, 5, '#3a2a1e'); P(vx + 80, base - 5, 1, 5, '#3a2a1e');
        if (!upper) { const sx = vx + 210; P(sx - 6, base - 16, 12, 16, '#e8e2d4'); P(sx - 7, base - 17, 14, 2, '#f8f4ea'); P(sx - 4, base - 30, 8, 13, '#f2eee4'); P(sx - 2, base - 35, 5, 5, '#f2eee4'); P(sx + 1, base - 31, 1, 11, '#d8d2c2'); }
      }
      // Nessuna scritta in parete nella sala superiore.
    }
    // solaio tra i due piani: in cima il pavimento lucido di marmo con la fascia rossa
    P(0, MUSEI_F2, L, 8, '#cbb79c'); P(0, MUSEI_F2, L, 2, '#e8ddc8'); P(0, MUSEI_F2 + 2, L, 1, '#a8584a'); P(0, MUSEI_F2 + 7, L, 1, '#a89478');
    // scala tra i piani
    for (let s = 0; s < 10; s++) P(1040 + s * 6, MUSEI_F2 + 8 + s * 7, 8, 2, '#d8ccb6');
    P(1040, MUSEI_F2 + 8, 1, 74, '#bfb29a');
  });
  Z.giustiBack = zoneStrip(1100, L => {
    const r = rng(1601);
    for (let i = 0; i < 6; i++) poplar(20 + i * 46 + Math.floor(r() * 12), 90 + Math.floor(r() * 30), '#5a8a44');
    vineRow(0, 290, 1, 1); vineRow(0, 290, 1, 0);
    casolareGiusti(300, r);
    for (let i = 0; i < 4; i++) poplar(690 + i * 26, 100 + Math.floor(r() * 24));
    vineRow(800, L, 1, 1); vineRow(800, L, 1, 0);
    // i visitatori in attesa della visita
    for (const px of [452, 462, 470, 480, 540, 548, 640, 650]) person(px, GY, '#2f6e8e');
    lampPost(280, 46); lampPost(860, 46);
  });
  Z.giustiFront = zoneStrip(620, L => {
    for (const [x, c] of [[40, '#d64045'], [52, '#ff8ae6'], [300, '#ffd21f'], [312, '#d64045'], [520, '#ffffff']]) { disc(x, GY - 6, 7, '#3f7a35'); for (let q = 0; q < 5; q++) P(x - 5 + q * 2, GY - 10 + (q % 2) * 3, 2, 2, c); }
    // una vecchia bicicletta appoggiata a una botte
    barrel(180, GY - 9, 9, '#7a4a24', ''); X.drawImage(BIKES[1][0], 190, GY - 16);
  });
  // --- Parco della Resistenza: il "parco campagna" con i filari di vite, i fossi, il laghetto, alberi di tanti tipi ---
  Z.resBack = [0, 1, 2, 3].map(s => { const c = zoneStrip(1100, L => {
    const r = rng(1701);
    for (let i = 0; i < 14; i++) bigTree(20 + i * 80 + Math.floor(r() * 30), 40 + Math.floor(r() * 30), 18 + Math.floor(r() * 8), s, 0.35);
    for (let i = 0; i < 5; i++) poplar(300 + i * 18, 110, s === 3 ? '#8a7a6a' : s === 2 ? '#c99a3a' : '#5a8a44');
    vineRow(20, 150, s, 1); vineRow(20, 150, s, 0);
    // campo da pallavolo sull'erba: sabbia, linee e rete
    P(166, GY - 3, 128, 3, s === 3 ? '#e8eef4' : '#e2d2a0'); P(170, GY - 3, 120, 1, '#ffffff'); P(229, GY - 24, 2, 24, '#5a5a5a'); P(229, GY - 25, 2, 1, '#9a9a9a');
    for (let y = GY - 22; y < GY - 14; y += 2) for (let x = 231 - 1; x < 231; x++) P(x, y, 1, 1, '#ffffff');
    P(230, GY - 22, 1, 8, '#f2f2f2'); for (let y = GY - 22; y <= GY - 14; y += 2) P(228, y, 4, 1, '#e8e8e8');
    // il laghetto con i canneti
    const lx = 420, lw = 190;
    P(lx, GY - 8, lw, 8, s === 3 ? '#b8ccd8' : '#4a8ab8'); P(lx + 4, GY - 9, lw - 8, 1, '#3a7a5a');
    for (let i = 0; i < 12; i++) P(lx + 10 + i * 15, GY - 5 + (i % 2) * 2, 8, 1, s === 3 ? '#e8f0f6' : '#8ac0e0');
    for (const ex of [lx - 6, lx + lw - 8]) for (let q = 0; q < 6; q++) { const hh = 12 + (q * 5) % 8; P(ex + q * 2, GY - hh, 1, hh, s === 3 ? '#a8a080' : '#5a8a3a'); P(ex + q * 2, GY - hh - 1, 1, 3, '#6a4a2a'); }
    // fosso con il ponticello di legno
    P(680, GY - 4, 60, 4, s === 3 ? '#c8d8e4' : '#5a7a8a');
    for (let i = 0; i < 70; i++) { const yy = Math.round(GY - 6 - Math.sin(i / 70 * Math.PI) * 5); P(675 + i, yy, 1, 2, '#8a5a32'); if (i % 10 === 0) P(675 + i, yy - 6, 1, 6, '#6a4224'); P(675 + i, yy - 6, 1, 1, '#6a4224'); }
    // cippo della memoria con le corone di fiori e il cartello del parco
    P(830, GY - 34, 22, 34, '#9a9a96'); P(828, GY - 36, 26, 3, '#b8b8b4'); P(833, GY - 28, 16, 10, '#c8a04a'); for (let q = 0; q < 3; q++) P(835, GY - 26 + q * 3, 12, 1, '#7a5a2a');
    disc(841, GY - 8, 6, '#3f7a35'); for (let q = 0; q < 6; q++) P(836 + q * 2, GY - 12 + (q % 2) * 2, 2, 2, '#d64045');
    P(950, GY - 42, 2, 42, '#5a3a20'); P(1012, GY - 42, 2, 42, '#5a3a20'); P(944, GY - 62, 76, 22, '#7a4a24'); P(946, GY - 60, 72, 18, '#5a3418');
    text('PARCO DELLA', 982, GY - 58, { c: '#f6e4c0', o: null }); text('RESISTENZA', 982, GY - 50, { c: '#f6e4c0', o: null });
    // panchine e lampioni
    for (const bx of [360, 640, 900]) { P(bx, GY - 7, 20, 2, '#7a4a24'); P(bx, GY - 11, 20, 2, '#7a4a24'); P(bx + 1, GY - 5, 1, 5, '#3a3a3a'); P(bx + 18, GY - 5, 1, 5, '#3a3a3a'); }
    lampPost(400, 46); lampPost(780, 46);
    // gente nel parco
    for (const px of [120, 300, 372, 382, 560, 760, 870]) person(px, GY, '#2f6e8e');
  }); if (s === 3) snowCap(c, 2); return c; });
  Z.resFront = [0, 1, 2, 3].map(s => { const c = zoneStrip(600, L => {
    for (const tx of [90, 420]) bigTree(tx, 90, 32, s);
    for (let i = 20; i < L; i += 90) for (const d of [0, 9, 18]) disc(i + d, GY - 4, 5, s === 3 ? '#dfe7ef' : '#3f7a35');
  }); if (s === 3) snowCap(c, 2); return c; });
  // Fondo lontano pulito: la Ghirlandina è nella scena prospettica principale, non duplicata ai lati.
  Z.battFar = zoneStrip(700, L => {
    // tetti lontani nella foschia (il cielo resta quello vero del gioco)
    const r = rng(1901); let x = 0;
    while (x < L - 10) { const w = 24 + Math.floor(r() * 30), h = 60 + Math.floor(r() * 36), pal = HPAL[Math.floor(r() * 6)].map(c => mix(c, '#c4d0e4', 0.55)); roofHouse(x, w, h, pal, r); x += w; }
  });
  OMB_SPR = new Map();
  BATT_OMBRELLI = (() => {
    const a = [], r = rng(1907), UC = [['#ffd21f', '#e0a800'], ['#f4f4f0', '#c8c8c0'], ['#3f9fe0', '#2a78b8'], ['#ff6aa8', '#d0447e'], ['#e8402a', '#b02a18'], ['#9a5ad0', '#7038a8'], ['#2ab8b0', '#1a8a84'], ['#ff8a1e', '#d0660a'], ['#7ad04a', '#4a9a2a']];
    for (let k = 0; k < 24; k++) { const z = 1.15 + k * 0.32, n = z > 5 ? 3 : 4; for (let q = 0; q < n; q++) { const [c1, c2] = UC[Math.floor(r() * UC.length)]; a.push({ z, f: 0.1 + (q + (k % 2 ? 0.5 : 0)) * (0.8 / (n - 0.5)) + (r() - 0.5) * 0.06, y: 150 + (r() - 0.5) * 10, c1, c2, filo: q === 0 && k % 2 === 0 }); } }
    return a.sort((p, q) => q.z - p.z);
  })();
  BATT_PERSP = {
    L: 1000, v0: 430, v1: 600, hz: GY - 72, Z: 9, hL: 200, hR: 214,
    palL: [HPAL[1], HPAL[3], HPAL[0], HPAL[5]], palR: [HPAL[4], HPAL[2], HPAL[1], HPAL[0]],
    torre: { dx: -70, z: 4.6, s: 0.5 }, ombrelli: BATT_OMBRELLI,
    fondo: (x0, x1, Z, yb) => { const w = x1 - x0; for (const [f, fw, h, c] of [[0, 0.3, 200, '#e2c08a'], [0.3, 0.22, 160, '#d89a7a'], [0.52, 0.26, 180, '#e8d0a0'], [0.78, 0.22, 190, '#d8a888']]) { const hh = h / Z; P(Math.round(x0 + w * f), Math.round(yb - hh), Math.ceil(w * fw), Math.ceil(hh), mix(c, '#c4d0e4', 0.5)); } }
  };
  Z.battBack = zoneStrip(1000, L => {
    const r = rng(1902);
    streetOf(L, r, ['portico', 'door', 'shop'], { to: 430, h0: 165, hr: 40, balconi: 0.6, flags: 0.15 });
    // l'imbocco della via resta aperto: la via in prospettiva si disegna a ogni fotogramma (drawBattPersp)
    // a destra, il palazzo d'angolo alto e poi la cortina di case con i portici
    closeHouse(600, 112, 214, ['#e8b878', '#f2cc94', '#c8985a'], r, 'shop', {});
    streetOf(L, r, ['door', 'portico', 'shop'], { from: 712, h0: 165, hr: 40, balconi: 0.6, flags: 0.15 });
    // Nessun cartello stradale con il nome della via.
  });
  Z.battFront = zoneStrip(600, L => {
    // davanti: ombrelloni scuri dei tavolini, fioriere con le piante e qualche lampione
    for (const x of [20, 300]) { P(x + 20, GY - 44, 2, 44, '#3a3a3a'); for (let i = -26; i <= 26; i++) { const hgt = Math.round(9 * (1 - Math.abs(i) / 27)); P(x + 21 + i, GY - 52 - hgt + 8, 1, hgt + 1, '#4a4a4e'); } P(x - 5, GY - 44, 52, 2, '#2e2e32');
      for (const tx of [x + 4, x + 30]) { P(tx, GY - 13, 12, 2, '#2a2a2a'); P(tx + 5, GY - 11, 2, 11, '#2a2a2a'); P(tx - 4, GY - 12, 3, 12, '#5a5a5a'); P(tx + 13, GY - 12, 3, 12, '#5a5a5a'); } }
    for (const x of [70, 470]) { lampPost(x, 54); }
    for (const x of [150, 360]) { P(x, GY - 8, 14, 2, '#2a2a2a'); P(x + 1, GY - 6, 1, 6, '#2a2a2a'); P(x + 12, GY - 6, 1, 6, '#2a2a2a'); }
    for (const x of [205, 540]) { P(x, GY - 10, 12, 10, '#b5573a'); P(x, GY - 10, 12, 1, '#d8784a'); disc(x + 6, GY - 13, 6, '#3f7a35'); for (let q = 0; q < 4; q++) P(x + 2 + q * 3, GY - 17 + (q % 2), 1, 1, ['#e8402a', '#ffd21f'][q % 2]); }
  });
  ZONES = {
    stazione:    { name: 'STAZIONE DI MODENA', out: 1, ground: 'banchina', style: 'acciaio', layers: [{ img: Z.stazFar, p: 0.12 }, { img: Z.stazBack, p: 0.3, main: 1 }, { dyn: 'train', p: 0.5 }, { img: Z.stazMid, p: 0.62 }, { img: Z.stazFront, p: 0.75 }] },
    viaemilia:   { name: 'VIA EMILIA', out: 1, ground: 'sanpietrini', style: 'ocra', cars: 1, bus: 1, bikes: 1, layers: [{ img: Z.emiliaBack, p: 0.4, main: 1 }, { img: Z.emiliaFront, p: 0.75 }] },
    duomoFuori:  { name: 'IL DUOMO', out: 1, ground: 'sanpietrini', style: 'marmo', layers: [{ img: Z.duomoBackOut, p: 0.38, main: 1, anim: drawCityTour }, { img: Z.piazzaFront, p: 0.75 }] },
    duomo:       { name: 'DENTRO IL DUOMO', out: 0, ground: 'marmo', style: 'rosa', layers: [{ img: Z.duomoIn, p: 0.35, main: 1, hi: drawQuadriDuomo }, { img: Z.duomoInFront, p: 0.65, anim: off => drawFlames(off, 640, DUOMO_FLAMES) }] },
    tetti:       { name: 'SOPRA I TETTI', out: 1, level: 1, ground: 'tetto', style: 'mattoni', layers: [{ img: Z.tettiFar, p: 0.15 }, { img: Z.tettiBack, p: 0.3, main: 1, anim: drawFumoTetti }, { img: Z.tettiFront, p: 0.6, anim: drawPigeons }] },
    battisti:    { name: 'VIA CESARE BATTISTI', out: 1, ground: 'sanpietrini', style: 'ocra', bikes: 1, layers: [{ img: Z.battFar, p: 0.12 }, { img: Z.battBack, p: 0.4, main: 1, anim: drawBattPersp, persp: 1 }, { img: Z.battFront, p: 0.75 }] },
    xxsettembre: { name: 'PIAZZA XX SETTEMBRE', out: 1, ground: 'sanpietrini', style: 'ocra', bikes: 1, layers: [{ img: Z.xxBack, p: 0.4, main: 1, anim: drawXXDiners }, { img: Z.xxFront, p: 0.75 }] },
    albinelliFuori: { name: 'MERCATO ALBINELLI', out: 1, ground: 'sanpietrini', style: 'pietra', bikes: 1, layers: [{ img: Z.albOutBack, p: 0.4, main: 1 }, { img: Z.albOutFront, p: 0.75 }] },
    albinelli:   { name: 'DENTRO IL MERCATO ALBINELLI', out: 0.3, ground: 'marmo', style: 'pietra', layers: [{ img: Z.albBack, p: 0.35, main: 1, anim: drawAlbinelli }, { img: Z.albFront, p: 0.65 }] },
    pomposa:     { name: 'PIAZZA DELLA POMPOSA', out: 1, ground: 'sanpietrini', style: 'mattoni', layers: [{ img: Z.pompBack, p: 0.4, main: 1 }, { img: Z.pompFront, p: 0.75 }] },
    viali:       { name: 'I VIALI', out: 1, ground: 'strada', style: 'albero', cars: 1, parked: 1, layers: [{ img: Z.vialiBack, p: 0.25 }, { imgs: Z.vialiPark, p: 0.5, main: 1, anim: off => { drawSemafori(off); drawVialiExtra(off); } }] },
    novisad:     { name: 'PARCO NOVI SAD', out: 1, ground: 'erba', style: 'albero', bikes: 1, far: 1, layers: [{ imgs: Z.noviBack, p: 0.3, main: 1 }, { imgs: Z.noviFront, p: 0.65, anim: drawJoggers }] },
    osteria:     { name: 'SOCIAL PROGRAMME VENERDÌ', out: 0.4, ground: 'legno', style: 'mattoni', layers: [{ img: Z.osteriaBack, p: 0.4, main: 1, anim: drawOsteria }] },
    piazza:      { name: 'PIAZZA GRANDE', out: 1, startOff: 190, ground: 'sanpietrini', style: 'rosso', layers: [{ img: Z.piazzaBack, p: 0.38, main: 1 }, { img: Z.piazzaFront, p: 0.75 }] },
    gallucci:    { name: 'VIA GALLUCCI', out: 1, ground: 'sanpietrini', style: 'mattoni', bikes: 1, layers: [{ img: Z.gallucciBack, p: 0.65, main: 1, anim: drawGallucciCrowd }, { img: Z.gallucciFront, p: 0.75 }] },
    aulaMagna:   { name: 'AULA PLENARIA', out: 0, ground: 'resina', style: 'cemento', layers: [{ img: Z.aulaBack, p: 0.35, main: 1, anim: drawAula, hi: drawSchermoPlenaria }, { img: Z.aulaVuoto, p: 0.6, anim: drawAulaFesta }, { img: Z.aulaFront, p: 0.65, anim: drawAulaDavanti }] },
    coffee:      { name: 'COFFEE BREAK IN PLENARIA', out: 0, ground: 'marmo', style: 'marmo', layers: [{ img: Z.coffeeBack, p: 0.4, main: 1, anim: drawCoffee }] },
    club212:     { name: 'SOCIAL PROGRAMME SABATO', out: 0.4, ground: 'disco', style: 'cemento', layers: [{ img: Z.clubBack, p: 0.4, main: 1, anim: off => { drawClub(off); drawClubRagazza(off); } }] },
    rotonda:     { name: "ROTONDA DELL'UVA", out: 0.99, ground: 'strada', style: 'albero', cars: 1, layers: [{ img: Z.rotondaBack, p: 0.4, main: 1 }] },
    farini:      { name: 'VIA FARINI', out: 1, ground: 'sanpietrini', style: 'marmo', bikes: 1, layers: [{ img: Z.fariniBack, p: 0.38, main: 1, anim: drawFariniPersp, persp: 1 }] },
    museiFuori:  { name: 'PALAZZO DEI MUSEI', out: 1, ground: 'sanpietrini', style: 'pietra', cars: 1, bikes: 1, layers: [{ img: Z.museiBack, p: 0.4, main: 1 }] },
    museiDentro: { name: 'DENTRO IL PALAZZO DEI MUSEI', out: 0.5, ground: 'galleria', style: 'marmo', layers: [{ img: Z.museiIn, p: 0.4, main: 1, anim: drawMuseiVisitors, hi: drawQuadriFini }] },
    mazzini:     { name: 'PIAZZA MAZZINI', out: 1, ground: 'sanpietrini', style: 'marmo', bikes: 1, layers: [{ img: Z.mazziniBack, p: 0.4, main: 1 }, { img: Z.mazziniFront, p: 0.75 }] },
    matteotti:   { name: 'PIAZZA MATTEOTTI', out: 1, ground: 'sanpietrini', style: 'cemento', bikes: 1, layers: [{ img: Z.matteottiFar, p: 0.12 }, { img: Z.matteottiBack, p: 0.4, main: 1, anim: drawGiostra }] },
    canalino:    { name: 'VIA CANALINO', out: 1, ground: 'sanpietrini', style: 'ocra', bikes: 1, layers: [{ img: Z.canalinoBack, p: 0.4, main: 1, anim: drawSavageLive, glow: drawSavageGlow }, { img: Z.canalinoFront, p: 0.75 }] },
    esn:         { name: 'SEDE ESN MORE', out: 0.6, ground: 'resina', style: 'cemento', layers: [{ img: Z.esnBack, p: 0.38, main: 1, anim: drawEsnParty }] },
    taglio:      { name: 'VIA TAGLIO', out: 1, ground: 'sanpietrini', style: 'rosso', bikes: 1, layers: [{ img: Z.taglioBack, p: 0.4, main: 1 }, { img: Z.taglioFront, p: 0.75 }] },
    teatroDentro:{ name: 'DENTRO IL TEATRO COMUNALE', out: 0, ground: 'legno', style: 'pietra', layers: [{ img: Z.teatroIn, p: 0.35, main: 1, anim: drawOpera }, { img: Z.teatroSeats, p: 0.65 }] },
    storchiDentro:{ name: 'DENTRO IL TEATRO STORCHI', out: 0, ground: 'legno', style: 'pietra', layers: [{ img: Z.storchiIn, p: 0.35, main: 1, anim: drawOrchestraStorchi }, { img: Z.storchiSeats, p: 0.65 }] },
    garibaldi:   { name: 'LARGO GARIBALDI', out: 1, ground: 'strada', style: 'ocra', cars: 1, bus: 1, bikes: 1, layers: [{ img: Z.gariBack, p: 0.4, main: 1, anim: drawGariPersp, persp: 1 }, { img: Z.gariFront, p: 0.4, anim: drawGariFountain }] },
    storchi:     { name: 'TEATRO STORCHI', out: 1, ground: 'sanpietrini', style: 'pietra', cars: 1, layers: [{ img: Z.storchiBack, p: 0.4, main: 1 }, { img: Z.storchiFront, p: 0.75 }] },
    viaTeatro:   { name: 'VIA DEL TEATRO', out: 1, ground: 'sanpietrini', style: 'pietra', bikes: 1, layers: [{ img: Z.viaTeatroBack, p: 0.4, main: 1 }, { img: Z.viaTeatroFront, p: 0.75 }] },
    teatro:      { name: 'TEATRO COMUNALE PAVAROTTI-FRENI', out: 1, ground: 'sanpietrini', style: 'pietra', cars: 1, layers: [{ img: Z.teatroBack, p: 0.4, main: 1 }, { img: Z.teatroFront, p: 0.75, anim: drawPavarottiLive }] },
    accademia:   { name: "DENTRO L'ACCADEMIA", out: 0.6, ground: 'pav', style: 'ocra', layers: [{ img: Z.accBack, p: 0.35, main: 1, anim: off => { drawCortile(off); drawCadets(); }, persp: 1 }] },
    ducale:      { name: 'ACCADEMIA MILITARE', out: 1, ground: 'sanpietrini', style: 'ocra', bikes: 1, layers: [{ img: Z.ducaleBack, p: 0.55, main: 1 }, { img: Z.ducaleFront, p: 0.75, anim: drawFountain }] },
    giardini:    { name: 'GIARDINI DUCALI', out: 1, ground: 'erba', style: 'albero', bikes: 1, layers: [{ imgs: Z.giardiniBack, p: 0.35, main: 1 }, { imgs: Z.giardiniFront, p: 0.7, anim: drawFlunky }] },
    acetaiaFuori: { name: 'ACETAIA GIUSTI', out: 1, ground: 'ghiaia', style: 'mattoni', far: 1, layers: [{ img: Z.giustiBack, p: 0.4, main: 1 }, { img: Z.giustiFront, p: 0.75 }] },
    resistenza:  { name: 'PARCO DELLA RESISTENZA', out: 1, ground: 'erba', style: 'albero', bikes: 1, far: 1, layers: [{ imgs: Z.resBack, p: 0.35, main: 1, anim: drawPond }, { imgs: Z.resFront, p: 0.7, anim: drawJoggers }] },
    acetaia:     { name: "DENTRO L'ACETAIA", out: 0.6, ground: 'cotto', style: 'mattoni', layers: [{ img: Z.acetaiaBack, p: 0.38, main: 1, anim: drawAcetaia }, { img: Z.acetaiaFront, p: 0.6 }] },
    parco:       { name: 'PARCO FERRARI', out: 1, ground: 'erba', style: 'albero', bikes: 1, far: 1, layers: [{ imgs: Z.parcoBack, p: 0.3, main: 1 }, { imgs: Z.parcoFront, p: 0.65 }] },
    mefFuori:    { name: 'MUSEO ENZO FERRARI', out: 1, ground: 'pav', style: 'pietra', layers: [{ img: Z.mefOutBack, p: 0.38, main: 1 }, { img: Z.mefOutFront, p: 0.75, anim: drawMefFuori }] },
    mef:         { name: 'DENTRO IL MUSEO FERRARI', out: 0, ground: 'resina', style: 'pietra', layers: [
      { img: Z.mefIn, p: 0.35, main: 1, anim: off => { drawMefAutoSu(off, 1, null, X, W); drawMefUpper(off); } },
      { img: Z.mefInFront, p: 0.65, anim: off => { drawMefAutoGiu(off, 1, null, X, W); drawMefVisitors(off); } }
    ] },
    maseratiFuori:{ name: 'MASERATI', out: 1, ground: 'pav', style: 'acciaio', cars: 1, layers: [{ img: Z.masOutBack, p: 0.38, main: 1 }, { img: Z.masOutFront, p: 0.75 }] },
    maserati:    { name: 'DENTRO LA FABBRICA', out: 0, ground: 'resina', style: 'acciaio', layers: [{ img: Z.masIn, p: 0.5, main: 1, anim: drawMasLine }] },
    stadio:      { name: 'STADIO BRAGLIA', out: 1, nightK: 0.4, ground: 'erba', style: 'cemento', layers: [{ imgs: Z.stadioBack, frames: 1, p: 0.25, main: 1, anim: drawMatch, glow: drawStadiumGlow }, { img: Z.stadioFront, p: 0.7 }] },
    circuito:    { name: 'AUTODROMO DI MODENA', out: 1, ground: 'asfalto', style: 'cemento', race: 1, far: 1, layers: [{ img: Z.circBack, p: 0.3, main: 1 }, { img: Z.circFront, p: 0.75, anim: drawMarshal }] }
  };
  unlockedPlaces = (() => { try { const a = JSON.parse(store.get(UNLOCK_KEY) || '["stazione"]'); return new Set(Array.isArray(a) ? a.filter(k => ROUTE.includes(k)) : ['stazione']); } catch (_) { return new Set(['stazione']); } })();
  unlockedPlaces.add('stazione');
}
