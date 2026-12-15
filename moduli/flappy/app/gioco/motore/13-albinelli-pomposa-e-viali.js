// Mercato Albinelli vivo, Piazza della Pomposa, Foro Boario, Viali (semafori e monumento).

import { disc, GY, mix, P, rng, W, X } from "./00-fondamenta.js";
import { shadeC, STREET_CARS } from "./01-veicoli-e-meteo.js";
import { HPAL } from "./02-sfondo-cielo-e-citta.js";
import { snowCap, zoneStrip } from "./03-sfondo-teatro-e-terreno.js";
import {
  bigTree, catenary, FOLK_SH, hash32, lampPost, person, seated, streetOf,
} from "./04-rasterizzazione-e-duomo.js";
import { bigTower, Z } from "./05-scene-palazzina-e-museo.js";
import { ensureStreetCars } from "./09-museo-ferrari-auto-3d.js";
import { vialiLocali } from "./07-scene-savage-e-plenaria.js";
import { HAIRS, SKINS } from "./15-acetaia.js";
import { walker16 } from "./17-persone-esn-e-palazzo-ducale.js";

// mercato vivo: venditori che servono, clienti che passano con le borse, chi pesa la merce
export function drawAlbinelli(off) {
  const t = performance.now() / 1000, L = 1200, s0 = -(((off % L) + L) % L);
  for (let base = Math.floor(s0); base < W; base += L) {
    let k = 0;
    for (let x = 10; x < L - 54; x += 56) {
      if (x > 540 && x < 680) continue;
      const sx = base + x; if (sx > W + 10 || sx + 50 < -10) { k++; continue; }
      // venditore dietro il banco con il grembiule
      const vx = sx + 22 + (k % 3) * 4, vy = GY - 11, f = Math.floor(t * 2.2 + k) % 3;
      P(vx - 1, vy - 7, 5, 7, ['#ffffff', '#f2e8d0', '#3a6a9a'][k % 3]); P(vx, vy - 10, 3, 3, SKINS[k % 4]); P(vx, vy - 11, 3, 1, k % 4 === 1 ? '#ffffff' : HAIRS[k % 5]);
      if (f === 0) P(vx + 4, vy - 7, 2, 1, SKINS[k % 4]); else if (f === 1) P(vx + 4, vy - 9, 1, 3, SKINS[k % 4]); else P(vx - 2, vy - 6, 1, 3, SKINS[k % 4]);
      if (k % 4 === 2) { P(sx + 8, vy - 3, 6, 3, '#d8d8d8'); P(sx + 9, vy - 5 - (f === 1 ? 1 : 0), 4, 2, '#c8c8c8'); }
      k++;
    }
  }
  // clienti che camminano, alcuni con la borsa della spesa
  const span = W + 120;
  [[0, 12, '#2f6e8e'], [40, -10, '#c0392b'], [95, 15, '#8e44ad'], [150, -14, '#3c7a3a'], [200, 9, '#e67e22'], [260, -12, '#f2e8d0'], [300, 16, '#5a6a8a']].forEach(([x0, v, sh], i) => {
    const raw = x0 + t * v - off * 0.35, x = Math.round((raw % span + span) % span) - 60, cyc = Math.floor(raw / span); sh = FOLK_SH[Math.floor(hash32(cyc * 31 + i) * FOLK_SH.length)];
    if (x < -10 || x > W + 10) return;
    walker16(x, GY - 1, sh, SKINS[i % 4], HAIRS[i % 5], t, i);
    if (i % 2 === 0) { const bx = v > 0 ? x + 4 : x - 3; P(bx, GY - 9, 3, 4, ['#f3ead6', '#3c7a3a', '#c0392b'][i % 3]); P(bx + 1, GY - 10, 1, 1, '#5a5a5a'); }
  });
}
// --- Piazza della Pomposa: la chiesa e i locali con i tavolini ---
function pomposaChurch(x0) {
  // Ridimensionamento proporzionale: chiesa più raccolta, mantenendo il contatto col suolo.
  const churchScale = 0.6, churchCenter = x0 + 150;
  X.save(); X.translate(churchCenter, GY); X.scale(churchScale, churchScale); X.translate(-churchCenter, -GY);
  // Santa Maria della Pomposa: volume in laterizio con grande parete a capanna,
  // finestra alta ad arco, piccole buche pontaie e corpo laterale più basso.
  const brick = '#754332', brick2 = '#8b5039', brick3 = '#9b5d43', shade = '#58352b';
  const mortar = '#633d30', sun = '#b77a5b', glass = '#243444';
  const top = GY - 198, left = x0 + 52, right = x0 + 315;
  // ombra a terra e prospetto principale asimmetrico con tetto a due falde
  X.fillStyle = 'rgba(20,12,8,0.18)'; X.fillRect(left - 8, GY - 2, right - left + 24, 4);
  for (let xx = left; xx <= right; xx++) {
    let roofY;
    if (xx < x0 + 204) roofY = Math.round(top + 46 - (xx - left) * 0.34);
    else roofY = Math.round(top + 3 + (xx - (x0 + 204)) * 0.20);
    P(xx, roofY, 1, GY - roofY, brick2);
    P(xx, roofY, 1, 2, shade);
  }
  // muratura antica: corsi irregolari di mattoni, variazioni e riprese
  for (let yy = top + 24; yy < GY - 4; yy += 7) {
    const offset = ((yy / 7) | 0) % 2 ? 7 : 0;
    for (let xx = left + offset; xx < right - 2; xx += 14) {
      const h = ((xx + yy) % 5 === 0) ? 2 : 1;
      P(xx, yy, 5 + ((xx >> 2) % 3), h, ((xx + yy) % 4) ? mortar : '#a2674c');
    }
  }
  // bordo del tetto e gronda scura, con tegole visibili in silhouette
  for (let xx = left - 3; xx < right + 4; xx += 4) {
    const yy = xx < x0 + 204 ? Math.round(top + 44 - (xx - left) * 0.34) : Math.round(top + 3 + (xx - (x0 + 204)) * 0.20);
    P(xx, yy - 2, 3, 3, '#4b3028'); P(xx + 1, yy - 3, 1, 1, '#b07a5a');
  }
  // finestra ad arco molto alta e stretta, con telaio lapideo scuro
  const wx = x0 + 176, wy = top + 64, ww = 40, wh = 70, rad = 20;
  for (let dx = 0; dx < ww; dx++) {
    const u = (dx + 0.5 - rad) / rad, rise = Math.round(rad * Math.sqrt(Math.max(0, 1 - u * u)));
    const yy = wy + rad - rise;
    P(wx + dx, yy, 1, wh + rad - rise - rad, shade);
    P(wx + dx, yy + 3, 1, Math.max(1, wh + rad - rise - rad - 3), glass);
  }
  P(wx - 3, wy + rad - 2, 3, wh - 2, '#b58a6a'); P(wx + ww, wy + rad - 2, 3, wh - 2, '#4a3028');
  P(wx + ww / 2 - 1, wy + 5, 2, wh - 8, '#6b6259'); P(wx + 3, wy + 39, ww - 6, 2, '#74685e');
  // tracce di affreschi sbiaditi e nicchia tamponata sulla parete destra
  for (let q = 0; q < 9; q++) { P(x0 + 236 + q * 3, GY - 94 - (q % 3) * 2, 2, 1, '#a77b62'); P(x0 + 238 + q * 3, GY - 90 - (q % 2) * 3, 1, 2, '#6f4b3b'); }
  P(x0 + 245, GY - 110, 28, 2, '#9a6c53'); P(x0 + 247, GY - 108, 24, 1, '#6f4939');
  // porta reale: piccola apertura rettangolare con architrave, nella parte bassa
  const dx = x0 + 226;
  P(dx - 5, GY - 55, 48, 55, '#4b3028'); P(dx, GY - 50, 38, 50, '#211f1d');
  P(dx - 6, GY - 58, 50, 4, '#b17a5a'); P(dx - 4, GY - 54, 46, 2, '#5f3a2d');
  P(dx + 17, GY - 48, 2, 48, '#4a3730'); P(dx + 2, GY - 3, 34, 3, '#36251e');
  // piccole buche pontaie in file irregolari sulla facciata
  for (const [yy, xs] of [[top + 89, [left + 26, left + 64, left + 103, left + 240]], [top + 111, [left + 42, left + 89, left + 132, left + 230]], [top + 137, [left + 22, left + 75, left + 250]], [top + 160, [left + 48, left + 118, left + 198, left + 250]]])
    for (const xx of xs) P(xx, yy, 4, 4, '#372923');
  // edificio laterale più basso a sinistra, con finestre semplici e tetto inclinato
  const ax = x0 - 22, aw = 92, at = GY - 120;
  P(ax, at + 7, aw, GY - at - 7, '#80503e');
  for (let xx = ax; xx < ax + aw; xx++) {
    const ry = at + 7 - Math.round((xx - ax) * 0.08);
    P(xx, ry, 1, GY - ry, '#9a654c'); P(xx, ry, 1, 2, shade);
  }
  for (let yy = at + 24; yy < GY - 10; yy += 8) for (let xx = ax + ((yy >> 3) % 2) * 5; xx < ax + aw - 4; xx += 12) P(xx, yy, 5, 1, '#633e32');
  for (const [wx2, wy2] of [[ax + 15, at + 34], [ax + 53, at + 34], [ax + 15, at + 76], [ax + 53, at + 76]]) {
    P(wx2, wy2, 11, 18, '#292e31'); P(wx2 + 2, wy2 + 2, 7, 14, '#263b49');
    P(wx2 - 1, wy2 - 2, 13, 2, '#b88b6e'); P(wx2 + 5, wy2 + 2, 1, 14, '#876d5b');
  }
  P(ax - 2, at + 5, aw + 4, 3, '#4b3028'); P(ax, at + 3, aw, 2, '#a77a5d');
  // raccordo tra i due corpi e cortile in ciottoli
  P(left - 5, GY - 3, right - left + 25, 3, '#4c372d');
  for (let q = 0; q < 38; q++) P(left - 12 + q * 9, GY - 1 - (q % 2), 4, 1, '#c8b69a');
  X.restore();
}
// --- Parco Novi Sad: grande prato, viali, chi corre, cani e giochi ---
// --- Ex Foro Boario sul Parco Novi Sad (dalla foto): lungo edificio bianco a due piani con il tetto di coppi scuri,
// arcate cieche al piano terra, finestre con le persiane grigie, padiglione centrale con tre grandi archi, lunette,
// bassorilievo, trofei sugli angoli e il torrino con l'orologio e la cupoletta. Volumi in tre quarti.
function foroBoario(x0, sIdx) {
  const Wc = '#eceae4', Wl = '#f7f6f2', Ws = '#d2cec6', Wd = '#b4b0a6', roof = '#6a4a3e', roofL = '#7e5a4c', roofD = '#4e342a', sh = '#8a9a9a', shD = '#6a7a7a', gl = '#3a4248';
  const wingL = 290, cw = 120, total = wingL * 2 + cw, cx0 = x0 + wingL, wTop = GY - 66, cTop = GY - 88;
  X.fillStyle = 'rgba(0,0,0,0.15)'; X.fillRect(x0 - 4, GY - 22, total + 8, 3);
  // ali lunghe
  for (const [ax, side] of [[x0, -1], [cx0 + cw, 1]]) {
    // tetto di coppi visto dall'alto, con le finestrelle a tetto
    for (let j = 0; j < 12; j++) P(ax, wTop - 12 + j, wingL, 1, j % 3 === 0 ? roofD : j < 4 ? roofL : roof);
    for (let i = ax + 4; i < ax + wingL; i += 5) P(i, wTop - 11, 1, 10, roofD);
    for (let i = ax + 30; i < ax + wingL - 10; i += 70) { P(i, wTop - 10, 6, 4, '#b8c0c8'); P(i, wTop - 10, 6, 1, '#dde4ea'); }
    P(ax, wTop, wingL, GY - 22 - wTop, Wc);
    P(ax - 1, wTop, wingL + 2, 3, Wl); P(ax, wTop + 3, wingL, 1, Wd);                 // cornicione con l'ombra
    P(ax, GY - 50, wingL, 2, Ws); P(ax, GY - 48, wingL, 1, Wl);                        // marcapiano
    for (let i = ax + 1; i < ax + wingL; i += 58) { P(i, wTop + 4, 1, GY - 26 - wTop, Ws); P(i + 1, wTop + 4, 1, GY - 26 - wTop, Wl); } // lesene
    for (let k = 0; k < 14; k++) {
      const wx = ax + 8 + k * 20;
      // primo piano: finestra con le persiane grigie aperte
      P(wx, wTop + 9, 8, 11, gl); P(wx + 3, wTop + 9, 1, 11, '#5a6268'); P(wx - 3, wTop + 9, 3, 11, sh); P(wx + 8, wTop + 9, 3, 11, sh); P(wx - 3, wTop + 9, 1, 11, shD); P(wx + 10, wTop + 9, 1, 11, shD); P(wx - 1, wTop + 7, 10, 2, Wl); P(wx - 1, wTop + 20, 10, 1, Wd);
      // piano terra: arcata cieca con la finestra o la porta dentro, sguincio in ombra
      const arch = (ax0, aw, top, col) => { const r = aw / 2; for (let i = 0; i < aw; i++) { const u = (i + 0.5 - r) / r, h = Math.round(Math.sqrt(Math.max(0, 1 - u * u)) * r); P(ax0 + i, top + r - h, 1, GY - 22 - (top + r - h), col); } };
      arch(wx - 4, 16, GY - 46, Ws); arch(wx - 3, 14, GY - 45, Wc); P(wx - 3, GY - 45 + 7, 1, 16, Wd);
      if (k % 4 === 1) { P(wx, GY - 38, 8, 16, '#4a4a48'); P(wx + 4, GY - 38, 1, 16, '#2a2a2a'); }
      else { P(wx + 1, GY - 38, 6, 10, gl); P(wx + 1, GY - 33, 6, 1, '#b8b4ac'); P(wx + 4, GY - 38, 1, 10, '#b8b4ac'); }
    }
    // risvolto in ombra dove l'ala incontra il padiglione che sporge
    if (side > 0) for (let i = 1; i <= 5; i++) P(ax - i, wTop + Math.round(i / 2), 1, GY - 22 - wTop, Ws);
  }
  // padiglione centrale, un po' più alto e avanzato
  for (let j = 0; j < 10; j++) P(cx0 - 2, cTop - 10 + j, cw + 4, 1, j % 3 === 0 ? roofD : roof);
  P(cx0, cTop, cw, GY - 22 - cTop, Wc); P(cx0, cTop, 3, GY - 22 - cTop, Wl); P(cx0 + cw - 3, cTop, 3, GY - 22 - cTop, Ws);
  P(cx0 - 3, cTop, cw + 6, 4, Wl); P(cx0 - 3, cTop + 4, cw + 6, 1, Wd); for (let i = cx0 - 2; i < cx0 + cw + 2; i += 3) P(i, cTop + 2, 1, 1, Wd);
  P(cx0 - 2, GY - 54, cw + 4, 3, Wl); P(cx0 - 2, GY - 51, cw + 4, 1, Wd);
  for (const lx of [cx0 + 4, cx0 + cw - 8]) { P(lx, cTop + 5, 4, GY - 27 - cTop, Wl); P(lx + 3, cTop + 5, 1, GY - 27 - cTop, Ws); }
  // lunette semicircolari sopra gli archi e il bassorilievo al centro
  for (const [lc, rr] of [[cx0 + 24, 6], [cx0 + cw - 24, 6]]) for (let i = -rr; i < rr; i++) { const h = Math.round(Math.sqrt(Math.max(0, rr * rr - (i + 0.5) ** 2))); P(lc + i, cTop + 18 - h, 1, h, gl); P(lc + i, cTop + 18 - h - 1, 1, 1, Wd); }
  P(cx0 + 46, cTop + 9, 28, 10, Ws); P(cx0 + 47, cTop + 10, 26, 8, '#dcd8d0'); for (let k = 0; k < 6; k++) P(cx0 + 49 + k * 4, cTop + 11 + (k % 2), 2, 6 - (k % 2), Wd);
  // tre grandi archi con lo sguincio profondo e il verde del cortile dentro
  for (const [ax, aw] of [[cx0 + 12, 24], [cx0 + 46, 28], [cx0 + cw - 36, 24]]) {
    const r = aw / 2, top = GY - 52;
    for (let i = -2; i < aw + 2; i++) { const u = (i + 0.5 - r) / (r + 2), h = Math.round(Math.sqrt(Math.max(0, 1 - u * u)) * (r + 2)); P(ax + i, top + r - h - 1, 1, 2, Wd); }
    for (let i = 0; i < aw; i++) { const u = (i + 0.5 - r) / r, h = Math.round(Math.sqrt(Math.max(0, 1 - u * u)) * r); P(ax + i, top + r - h + 1, 1, GY - 22 - (top + r - h + 1), i < 4 ? '#2a2c2a' : '#3e463a'); }
    P(ax + 4, GY - 34, aw - 8, 12, mix('#5d9d45', '#3e463a', 0.4)); P(ax + 6, GY - 30, 2, 8, '#2a2c2a');
    P(ax + r - 2, top - 4, 4, 4, Wl); // chiave dell'arco
  }
  for (const sx of [cx0 + 39, cx0 + 79]) { disc(sx, GY - 46, 2, Ws); P(sx - 1, GY - 47, 2, 2, Wd); }
  // attico: torrino con l'orologio e la cupoletta, trofei sugli angoli
  const tx = cx0 + cw / 2 - 14;
  P(tx, cTop - 26, 28, 26, Wc); P(tx, cTop - 26, 2, 26, Wl); P(tx + 25, cTop - 26, 3, 26, Ws); P(tx - 2, cTop - 28, 32, 3, Wl); P(tx - 2, cTop - 25, 32, 1, Wd);
  disc(tx + 14, cTop - 13, 8, Wd); disc(tx + 14, cTop - 13, 7, '#fbfaf6'); P(tx + 14, cTop - 19, 1, 6, '#2a2a2a'); P(tx + 14, cTop - 13, 4, 1, '#2a2a2a'); for (const [dx, dy] of [[0, -6], [6, 0], [0, 6], [-6, 0]]) P(tx + 14 + dx, cTop - 13 + dy, 1, 1, '#4a4a4a');
  for (let j = 0; j < 9; j++) { const hw = Math.round(11 * Math.sqrt(Math.max(0, 1 - (j / 9) ** 2))); for (let i = -hw; i < hw; i++) { const v = (i + hw) / (2 * hw); P(tx + 14 + i, cTop - 29 - j, 1, 1, v < 0.3 ? '#8a9a98' : v < 0.7 ? '#6a7a78' : '#4e5a58'); } }
  P(tx + 13, cTop - 41, 2, 3, '#4e5a58');
  for (const ox of [cx0 + 4, cx0 + cw - 16]) { P(ox, cTop - 6, 12, 6, Ws); P(ox + 2, cTop - 14, 8, 8, '#a8a49a'); disc(ox + 6, cTop - 15, 3, '#9a968c'); P(ox + 1, cTop - 11, 2, 3, '#8a867c'); P(ox + 9, cTop - 12, 2, 4, '#8a867c'); }
  // pannelli gialli informativi davanti al padiglione
  for (let k = 0; k < 3; k++) { const px = cx0 - 22 + k * 9; P(px, GY - 40, 8, 16, '#e8c428'); P(px + 1, GY - 34, 6, 6, '#5a8a4a'); P(px + 1, GY - 27, 6, 2, '#c84a2a'); P(px + 3, GY - 24, 1, 2, '#3a3a3a'); }
  if (sIdx === 3) { P(x0, wTop - 13, wingL, 2, '#f4f8fb'); P(cx0 + cw, wTop - 13, wingL, 2, '#f4f8fb'); P(cx0 - 2, cTop - 11, cw + 4, 2, '#f4f8fb'); }
}
export function drawJoggers(off) {
  const t = performance.now() / 1000;
  for (const [k, sp, col] of [[0, 22, '#e8402a'], [1, 30, '#2f6e8e'], [2, 18, '#f5d142'], [3, 26, '#8e44ad']]) {
    const x = Math.round(((t * sp + k * 70) % (W + 60)) - 30), f = Math.floor(t * 8 + k) % 2, yb = GY;
    P(x, yb - 15, 3, 3, '#e8b98f'); P(x, yb - 16, 3, 1, '#3a2418'); P(x - 1, yb - 12, 5, 6, col);
    if (f) { P(x - 2, yb - 6, 2, 5, '#2a2a2a'); P(x + 3, yb - 6, 2, 4, '#2a2a2a'); } else { P(x, yb - 6, 2, 6, '#2a2a2a'); P(x + 2, yb - 6, 2, 6, '#2a2a2a'); }
    P(x + 4, yb - 11 + f, 2, 3, col);
    if (k === 1) { const dx = x + 10; P(dx, yb - 6, 7, 4, '#c98a4a'); P(dx + 6, yb - 8, 3, 3, '#c98a4a'); P(dx + 1 + f, yb - 2, 1, 2, '#a86a2a'); P(dx + 5 - f, yb - 2, 1, 2, '#a86a2a'); P(dx - 1, yb - 7, 1, 2, '#c98a4a'); P(x + 5, yb - 9, 5, 1, '#c0392b'); }
  }
}
// --- sede ESN: gente in piedi che chiacchiera e balla attorno alla Partybag ---
// persona in piedi a grandezza "stanza" (circa 64 px, come i tavoli e gli armadietti)
function limb(x0, y0, a, len, w, c) { const ex = x0 + Math.sin(a) * len, ey = y0 + Math.cos(a) * len, n = Math.ceil(len); for (let i = 0; i <= n; i++) P(Math.round(x0 + (ex - x0) * i / n - w / 2), Math.round(y0 + (ey - y0) * i / n - w / 2), w, w, c); return [ex, ey]; }
function figure(x, yb, o, t) {
  const m = o.move, tt = t * (o.sp || 1) + (o.ph || 0), k = o.k || 1, R = v => Math.max(1, Math.round(v * k));
  let b = 0, sway = 0, aL = [0.15, 0.3], aR = [-0.15, -0.3], lL = [0.12, 0], lR = [-0.12, 0];
  if (m === 0) { b = Math.abs(Math.sin(tt * 4)) * 4; aL = [2.7 + Math.sin(tt * 8) * 0.3, 0.2]; aR = [-2.7 - Math.sin(tt * 8 + 1) * 0.3, -0.2]; lL = [0.15, 0.1 + b * 0.04]; lR = [-0.15, -0.1 - b * 0.04]; }
  else if (m === 1) { sway = Math.sin(tt * 3.5) * 3; const f = Math.sin(tt * 3.5); aL = [0.9 + f * 0.6, 1.4]; aR = [-0.9 + f * 0.6, -1.4]; lL = [0.1 + Math.max(0, f) * 0.5, -Math.max(0, f) * 0.9]; lR = [-0.1 + Math.min(0, f) * 0.5, -Math.min(0, f) * 0.9]; }
  else if (m === 2) { b = Math.max(0, Math.sin(tt * 7)) * 3; aL = [2.4 + Math.sin(tt * 7) * 0.6, 0.6]; aR = [-0.6, -2.2]; lL = [0.2, 0.15]; lR = [-0.2, -0.15]; }
  else if (m === 3) { const f = Math.sin(tt * 5); sway = f * 2; aL = [1.2 + f * 0.4, 1.6]; aR = [-1.2 + f * 0.4, -1.6]; lL = [0.25 + f * 0.15, 0.5]; lR = [-0.25 + f * 0.15, -0.5]; b = 2 + f; }
  else if (m === 5) { const f = Math.sin(tt * 5), d = o.dir || 1; b = Math.abs(Math.cos(tt * 5)) * 1.5; lL = [f * 0.45 * d, Math.max(0, -f) * 0.5 * -d]; lR = [-f * 0.45 * d, Math.max(0, f) * 0.5 * -d]; aL = [-f * 0.4 * d, 0.3 * d]; aR = [f * 0.4 * d, 0.3 * d]; }
  else { const g = Math.sin(tt * 2) > 0.2; aL = [0.15, 0.2]; aR = g ? [-0.9 - Math.sin(tt * 7) * 0.25, -1.2] : [-0.15, -0.2]; }
  const hipY = yb - R(30) - Math.round(b * k), hx = x + Math.round(sway * k), shY = hipY - R(21);
  const sk = o.skin || '#e8b98f', pants = o.pants || '#2f3a5a', shoe = o.shoe || '#1a1a1a';
  const leg = (dx, ang) => { const [kx, ky] = limb(hx + R(dx), hipY, ang[0], 15 * k, R(5), pants); const [fx, fy] = limb(kx, ky, ang[0] + ang[1], 15 * k, R(4), pants); P(Math.round(fx) - R(2) + (dx > 0 ? 1 : -1), Math.round(fy) - 1, R(6), R(3), shoe); };
  const arm = (dx, ang) => { const [ex, ey] = limb(hx + R(dx), shY + R(2), ang[0], 11 * k, R(4), o.shirt); const [wx, wy] = limb(ex, ey, ang[0] + ang[1], 10 * k, R(3), sk); P(Math.round(wx) - 1, Math.round(wy) - 1, R(3), R(3), sk); };
  arm(-6, aL); leg(-3, lL); leg(3, lR);
  P(hx - R(7), shY, R(14), R(22), o.shirt); P(hx - R(7), shY, R(14), R(2), shadeC(o.shirt, 0.15)); P(hx + R(5), shY + R(2), R(2), R(20), shadeC(o.shirt, -0.2)); P(hx - R(6), hipY - R(2), R(12), R(3), shadeC(pants, -0.2));
  if (o.bag) { P(hx + R(6), shY + R(8), R(5), R(9), o.bag); P(hx + R(4), shY, R(1), R(9), shadeC(o.bag, -0.3)); }
  P(hx - R(2), shY - R(3), R(4), R(3), sk);
  disc(hx, shY - R(9), R(6), sk);
  if (o.back) disc(hx, shY - R(9), R(6), o.hair);
  else if (m === 5) { const d = o.dir || 1; P(hx - R(6), shY - R(16), R(12), R(4), o.hair); P(hx - R(6) * d - (d < 0 ? R(2) : 0), shY - R(13), R(3), R(6), o.hair); P(hx + R(3) * d - (d < 0 ? R(2) : 0), shY - R(10), R(2), R(2), '#2a1a10'); P(hx + R(6) * d - (d < 0 ? R(1) : 0), shY - R(8), R(1), R(2), shadeC(sk, -0.15)); }
  else { P(hx - R(6), shY - R(16), R(12), R(4), o.hair); P(hx - R(6), shY - R(13), R(2), R(5), o.hair); P(hx + R(4), shY - R(13), R(2), R(5), o.hair); P(hx - R(3), shY - R(9), R(2), R(2), '#2a1a10'); P(hx + R(2), shY - R(9), R(2), R(2), '#2a1a10'); P(hx - 1, shY - R(5), R(3), 1, m === 4 ? '#7a3a2a' : '#c0504a'); }
  if (o.long) { P(hx - R(7), shY - R(12), R(2), R(12), o.hair); P(hx + R(5), shY - R(12), R(2), R(12), o.hair); }
  arm(6, aR);
  return [hx, shY];
}
// bici grande in scala con i portici, con il ciclista che pedala (va verso destra)
export function bigBike(x, yb, k, o, t, parked) {
  const R = v => Math.round(v * k), wr = R(12), fr = o.frame || '#c0392b', tire = '#1e1e1e', sp = parked ? 0 : t * 6;
  const rw = [x + R(12), yb - wr - 1], fw = [x + R(48), yb - wr - 1];
  for (const [cx, cy] of [rw, fw]) { for (let a = 0; a < 48; a++) { const an = a * Math.PI / 24; P(Math.round(cx + Math.cos(an) * wr), Math.round(cy + Math.sin(an) * wr), R(2), R(2), tire); }
    for (let q = 0; q < 4; q++) { const an = sp + q * Math.PI / 4; limb(cx, cy, an, wr - 1, 1, '#b8b8b8'); limb(cx, cy, an + Math.PI, wr - 1, 1, '#b8b8b8'); } disc(cx, cy, R(1.5), '#5a5a5a'); }
  const bb = [x + R(28), yb - wr - 1], seat = [x + R(23), yb - wr - R(22)], head = [x + R(44), yb - wr - R(24)];
  const ln = (a2, b2, w, c) => { const n = Math.max(1, Math.round(Math.hypot(b2[0] - a2[0], b2[1] - a2[1]))); for (let i = 0; i <= n; i++) P(Math.round(a2[0] + (b2[0] - a2[0]) * i / n), Math.round(a2[1] + (b2[1] - a2[1]) * i / n), w, w, c); };
  const fw2 = R(2);
  ln(rw, bb, fw2, fr); ln(rw, seat, fw2, fr); ln(seat, bb, fw2, fr); ln(bb, head, fw2, fr); ln(seat, [head[0], head[1] + R(2)], fw2, fr); ln(head, fw, fw2, fr);
  P(seat[0] - R(4), seat[1] - R(3), R(9), R(3), '#2a2a2a'); ln(head, [head[0] + R(2), head[1] - R(6)], fw2, '#3a3a3a'); P(head[0] - R(2), head[1] - R(7), R(8), R(2), '#3a3a3a');
  if (o.basket) { P(fw[0] - R(2), head[1] - R(4), R(11), R(8), '#a07a3a'); for (let i = 0; i < 11; i += 2) P(fw[0] - R(2) + R(i), head[1] - R(4), 1, R(8), '#7a5a28'); }
  if (parked) return;
  // ciclista: bacino sulla sella, gambe che pedalano, busto inclinato, braccia al manubrio
  const pc = t * 6, pedal = d => [bb[0] + Math.cos(pc + d) * R(6), bb[1] + Math.sin(pc + d) * R(6)];
  const hip = [seat[0], seat[1] - R(3)], sh = [x + R(34), yb - wr - R(46)];
  const legTo = (ft, c) => { const L1 = R(17), L2 = R(17), dx = ft[0] - hip[0], dy = ft[1] - hip[1], d = Math.min(L1 + L2 - 1, Math.hypot(dx, dy)), a = Math.atan2(dy, dx), bb2 = Math.acos(Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))), kn = [hip[0] + Math.cos(a - bb2) * L1, hip[1] + Math.sin(a - bb2) * L1];
    ln(hip, kn, R(5), c); ln(kn, ft, R(4), c); P(Math.round(ft[0]) - R(2), Math.round(ft[1]) - 1, R(7), R(3), '#1a1a1a'); };
  legTo(pedal(Math.PI), shadeC(o.pants || '#2f3a5a', -0.2));
  ln(hip, sh, R(12), o.shirt); ln([hip[0] + R(2), hip[1] - R(2)], [sh[0] + R(2), sh[1]], R(4), shadeC(o.shirt, -0.2));
  legTo(pedal(0), o.pants || '#2f3a5a');
  const hand = [head[0] - R(1), head[1] - R(6)], el = [(sh[0] + hand[0]) / 2 + R(1), (sh[1] + hand[1]) / 2 + R(4)];
  ln(sh, el, R(4), o.shirt); ln(el, hand, R(3), o.skin || '#e8b98f');
  const hc = [sh[0] + R(4), sh[1] - R(9)]; disc(Math.round(hc[0]), Math.round(hc[1]), R(6), o.skin || '#e8b98f');
  P(Math.round(hc[0]) - R(6), Math.round(hc[1]) - R(7), R(12), R(4), o.hair); P(Math.round(hc[0]) - R(6), Math.round(hc[1]) - R(4), R(3), R(5), o.hair);
  P(Math.round(hc[0]) + R(3), Math.round(hc[1]) - R(1), R(2), R(2), '#2a1a10');
  if (o.helmet) { P(Math.round(hc[0]) - R(7), Math.round(hc[1]) - R(8), R(14), R(5), o.helmet); }
}
export function kiosk(x, w, roof, name) {
  P(x - 4, GY - 46, w + 8, 4, roof); for (let i = x - 4; i < x + w + 4; i += 6) P(i, GY - 42, 4, 3, roof);
  P(x, GY - 42, w, 42, '#efe8d8'); P(x + 3, GY - 38, w - 6, 18, '#ffe2a8'); P(x + 3, GY - 38, w - 6, 1, '#c9b48a');
  for (let i = x + 5; i < x + w - 5; i += 5) { P(i, GY - 34, 2, 5, ['#2a8a4a', '#c0392b', '#f0a040'][(i >> 2) % 3]); }
  P(x, GY - 20, w, 3, '#7a5236'); P(x + 2, GY - 17, w - 4, 17, '#d9cdb4');
  P(x + 4, GY - 54, w - 8, 7, '#1a1a1a'); for (let i = x + 6; i < x + w - 6; i += 3) P(i, GY - 52, 2, 3, name);
  for (let i = x - 4; i < x + w + 4; i += 3) P(i, GY - 41, 1, 1, ['#ffe36b', '#fff3c4'][(i >> 1) % 2]);
}
// semafori sul bordo del viale: verde, giallo, rosso a ciclo
export function drawSemafori(off) {
  const t = performance.now() / 1000, L = 900, s0 = -(((off % L) + L) % L);
  for (let base = Math.floor(s0); base < W; base += L) for (const [sx2, ph] of [[236, 0], [452, 2.5], [668, 5]]) {
    const x = base + sx2; if (x < -20 || x > W + 20) continue;
    const c = (t + ph) % 11, st = c < 5 ? 2 : c < 6.5 ? 1 : 0;
    P(x, GY - 66, 2, 62, '#5a5e62'); P(x + 2, GY - 66, 1, 62, '#7d8186'); P(x - 2, GY - 6, 6, 2, '#3a3d40');
    P(x - 3, GY - 84, 9, 22, '#1e2022'); P(x - 3, GY - 84, 9, 1, '#3a3d40'); P(x - 4, GY - 85, 11, 2, '#1e2022');
    const L3 = [['#ff2a1a', '#4a1410'], ['#ffc21a', '#4a3a10'], ['#2aff6a', '#103a1c']];
    for (let k = 0; k < 3; k++) { const on = k === st, yy = GY - 80 + k * 7; disc(x + 1, yy, 2, on ? L3[k][0] : L3[k][1]); P(x - 2, yy - 3, 7, 1, '#1e2022'); if (on) P(x, yy - 1, 1, 1, '#ffffff'); }
    // piccolo semaforo pedonale
    P(x + 6, GY - 44, 6, 10, '#1e2022'); const walk = st === 0;
    if (walk) { P(x + 8, GY - 42, 2, 2, '#2aff6a'); P(x + 8, GY - 40, 2, 3, '#2aff6a'); P(x + 7 + Math.floor(t * 4) % 2, GY - 37, 1, 2, '#2aff6a'); P(x + 10 - Math.floor(t * 4) % 2, GY - 37, 1, 2, '#2aff6a'); }
    else { P(x + 8, GY - 42, 2, 2, '#ff2a1a'); P(x + 7, GY - 40, 4, 3, '#ff2a1a'); P(x + 8, GY - 37, 1, 2, '#ff2a1a'); P(x + 10, GY - 37, 1, 2, '#ff2a1a'); }
    P(x + 2, GY - 44, 4, 1, '#5a5e62');
  }
}
// --- Viali: il Monumento ai Caduti nella piazzetta tonda (statua in bronzo sulla colonna, tre figure alla base, la bandiera),
//     auto ferme con le quattro frecce e un semaforo in più ---
export function monumentoCaduti(cx) {
  const st = '#e8e4dc', stL = '#f8f6f0', stD = '#c8c2b6', br = '#3e3e34', brL = '#6a6a58', brD = '#2a2a22';
  // l'aiuola tonda col prato, il cordolo e la siepe bassa
  for (let i = -82; i <= 82; i++) { const u = i / 82, h = Math.round(12 * Math.sqrt(Math.max(0, 1 - u * u))); P(cx + i, GY - 6 - h, 1, h + 2, (i >> 3) % 2 ? '#5f9a48' : '#6aa851'); P(cx + i, GY - 6 - h, 1, 1, '#8ccf5a'); P(cx + i, GY - 5, 1, 3, '#8a8a88'); }
  for (let i = -78; i <= 78; i += 2) { const u = i / 78, h = Math.round(12 * Math.sqrt(Math.max(0, 1 - u * u))); if (Math.abs(i) > 30) P(cx + i, GY - 10 - Math.round(h * 0.3), 2, 4, i % 4 ? '#2f6a2a' : '#3f7a35'); }
  // gradini e basamento
  P(cx - 34, GY - 16, 68, 4, stD); P(cx - 30, GY - 20, 60, 4, st); P(cx - 26, GY - 24, 52, 4, stL);
  P(cx - 20, GY - 56, 40, 32, st); P(cx - 20, GY - 56, 3, 32, stL); P(cx + 17, GY - 56, 3, 32, stD); P(cx - 22, GY - 58, 44, 3, stD);
  P(cx - 12, GY - 44, 24, 6, stD); P(cx - 10, GY - 43, 20, 1, '#9a9488');
  // tre figure in bronzo sedute alla base: ai lati e al centro
  for (const [fx, d] of [[-32, 1], [0, 0], [30, -1]]) {
    const x = cx + fx, y = GY - 24;
    P(x - 5, y - 6, 10, 6, brD); P(x - 4, y - 14, 8, 9, br); P(x - 3, y - 13, 2, 7, brL); P(x - 2, y - 18, 5, 5, br); P(x - 1, y - 17, 2, 2, brL);
    if (d) P(x + d * 4, y - 12, 3, 2, br);
    if (fx === 0) { P(x - 6, y - 5, 12, 2, brD); }
  }
  // la colonna bianca a tre fusti con il capitello
  P(cx - 11, GY - 120, 22, 62, st); for (const dx of [-11, -4, 3]) { P(cx + dx, GY - 120, 7, 62, st); P(cx + dx, GY - 120, 1, 62, stL); P(cx + dx + 6, GY - 120, 1, 62, stD); }
  P(cx - 14, GY - 126, 28, 6, stL); P(cx - 14, GY - 121, 28, 1, stD); P(cx - 12, GY - 62, 24, 4, stD);
  // la Vittoria in bronzo: veste lunga, ali, la corona d'alloro alzata
  P(cx - 5, GY - 154, 10, 28, br); P(cx - 6, GY - 132, 12, 6, brD); P(cx - 4, GY - 152, 3, 22, brL);
  P(cx - 2, GY - 160, 5, 6, br); P(cx - 1, GY - 159, 2, 2, brL);
  for (let y = 0; y < 26; y++) { const w = Math.round(3 + Math.sin(y / 25 * Math.PI) * 3); P(cx - 5 - w, GY - 156 + y, w, 1, y % 3 ? br : brD); P(cx + 5, GY - 156 + y, w, 1, y % 3 ? br : brD); }
  P(cx + 4, GY - 168, 2, 12, br); disc(cx + 5, GY - 170, 4, brL); disc(cx + 5, GY - 170, 2, '#5f9a48'); disc(cx + 5, GY - 170, 1, brL);
  // palo della bandiera (il telo si muove a parte)
  P(cx - 62, GY - 96, 1, 90, '#9a9a98'); P(cx - 63, GY - 97, 3, 2, '#c8a040');
}
export const VIALI_MON = 760, VIALI_FERME = [[248, 1, 0.8], [600, 3, 0.82]];
export function drawVialiExtra(off) {
  const t = performance.now() / 1000, L = 900, s0 = Math.floor(-(((off % L) + L) % L)), on = Math.floor(t * 2.2) % 2 === 0;
  for (let base = s0; base < W + 60; base += L) {
    vialiLocali(base, t);
    // la bandiera tricolore che sventola sul monumento
    const fx = base + VIALI_MON - 61; if (fx > -30 && fx < W + 10) for (let i = 0; i < 15; i++) { const yy = Math.round(Math.sin(t * 5 - i * 0.6) * 1.3 * (i / 14)); P(fx + i, GY - 95 + yy, 1, 9, i < 5 ? '#2a8a3a' : i < 10 ? '#ffffff' : '#d42a1c'); }
    // auto ferme a bordo strada con le quattro frecce accese
    if (!STREET_CARS.length) ensureStreetCars();
    if (STREET_CARS.length) for (const [px, ix, scale] of VIALI_FERME) {
      const x = base + px, car = STREET_CARS[ix % STREET_CARS.length].img, cw = Math.round(car.width * scale), ch = Math.round(car.height * scale);
      if (x > W + 10 || x + cw < -10) continue;
      X.fillStyle = 'rgba(20,18,16,0.2)'; X.fillRect(x + 4, GY + 2, cw - 4, 3);
      X.drawImage(car, x, GY - ch + 4, cw, ch);
      if (on) for (const [lx, ly] of [[x + 1, GY - ch * 0.42 + 4], [x + cw - 3, GY - ch * 0.42 + 4]]) { X.fillStyle = 'rgba(255,170,30,0.35)'; X.fillRect(Math.round(lx) - 2, Math.round(ly) - 2, 6, 5); P(Math.round(lx), Math.round(ly), 2, 2, '#ffb21e'); P(Math.round(lx), Math.round(ly), 1, 1, '#fff2c0'); }
    }
  }
}

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaAlbinelliPomposaEViali() {
  Z.pompBack = zoneStrip(1000, L => {
    const r = rng(501);
    // Case e locali continui ai lati della piazza: il blocco ecclesiastico resta libero e leggibile.
    streetOf(L, r, ['pub', 'pub', 'trattoria'], { to: 446, balconi: 0.6 });
    pomposaChurch(400);
    streetOf(L, r, ['pub', 'pub', 'shop'], { from: 660, balconi: 0.6, flags: 0.3 });
    for (const tx of [446, 664]) { P(tx, GY - 60, 4, 60, '#5e4128'); disc(tx + 2, GY - 78, 20, '#3f7a35'); disc(tx - 4, GY - 84, 12, '#5d9d45'); }
  });
  Z.pompFront = zoneStrip(620, L => {
    for (let k = 0; k < 4; k++) catenary(k * 155, k * 155 + 155, 36 + (k % 2) * 14, 12);
    // Lampioni classici della piazza, collocati su entrambi i lati senza coprire la chiesa.
    for (const [lx, h] of [[48, 53], [188, 49], [355, 55], [520, 52], [594, 48]]) lampPost(lx, h);
    const shirts = ['#c0392b', '#2f6e8e', '#f5d142', '#3c7a3a', '#8e44ad', '#ffffff', '#e67e22', '#1a1a1a'];
    for (let k = 0; k < 6; k++) {
      const tx = 30 + k * 100;
      P(tx - 9, GY - 16, 19, 2, '#2a2a2a'); P(tx - 1, GY - 14, 2, 14, '#3a3a3a');
      seated(tx - 13, 1, shirts[k % 8]); seated(tx + 13, -1, shirts[(k + 3) % 8]);
      P(tx - 4, GY - 20, 2, 4, '#f5a623'); P(tx + 3, GY - 20, 2, 4, '#ffcf3a'); P(tx + 3, GY - 21, 2, 1, '#ffffff');
      for (let j = 0; j < 3; j++) person(tx + 34 + j * 7, GY, shirts[(k + j + 1) % 8], j % 2 ? '#c9946a' : '#e8b98f');
    }
  });
  Z.noviBack = [0, 1, 2, 3].map(sIdx => { const c = zoneStrip(1000, L => {
    P(0, GY - 60, L, 60, ['#79b85a', '#5f9a48', '#9a9a4a', '#e6edf3'][sIdx]);
    const r = rng(502);
    X.save(); X.beginPath(); X.rect(0, 0, L, GY - 70); X.clip(); bigTower(318, 0.6); X.restore();
    foroBoario(210, sIdx);
    for (let i = 0; i < 3; i++) bigTree(20 + i * 55 + Math.floor(r() * 10), 40 + Math.floor(r() * 30), 22 + Math.floor(r() * 8), sIdx, 0.3);
    for (let i = 0; i < 2; i++) bigTree(890 + i * 70 + Math.floor(r() * 10), 40 + Math.floor(r() * 30), 22 + Math.floor(r() * 8), sIdx, 0.3);
    P(0, GY - 22, L, 6, '#d8c8a0'); P(0, GY - 22, L, 1, '#c0b088');
    for (let i = 60; i < L; i += 300) { P(i, GY - 34, 2, 12, '#c0392b'); P(i + 24, GY - 34, 2, 12, '#c0392b'); P(i, GY - 36, 26, 2, '#c0392b'); P(i + 8, GY - 30, 1, 6, '#555'); P(i + 6, GY - 24, 5, 1, '#3a3a3a'); P(i + 16, GY - 30, 1, 6, '#555'); P(i + 14, GY - 24, 5, 1, '#3a3a3a');
      for (let k = 0; k < 14; k++) P(i + 40 + k, GY - 22 - Math.round(k * 0.9), 2, 1, '#ffd21f'); P(i + 54, GY - 36, 4, 14, '#2f6e8e'); }
    }); if (sIdx === 3) snowCap(c, 2); return c; });
  Z.noviFront = [0, 1, 2, 3].map(sIdx => { const c = zoneStrip(600, L => {
    for (const tx of [80, 330, 520]) bigTree(tx, 100, 32, sIdx);
    for (const bx of [180, 450]) { P(bx, GY - 10, 26, 3, '#7a5236'); P(bx, GY - 17, 26, 3, '#7a5236'); P(bx + 1, GY - 8, 2, 8, '#3a2a20'); P(bx + 23, GY - 8, 2, 8, '#3a2a20'); }
    lampPost(240, 48); lampPost(560, 48);
  }); if (sIdx === 3) snowCap(c, 2); return c; });
  // passanti e bici sotto i portici, in scala con gli archi e le vetrine
  // --- I Viali: il viale con le macchine e, nel parco a lato, i chioschi con le luci ---
  Z.vialiBack = zoneStrip(1000, L => {
    const r = rng(611);
    for (let x = 0; x < L;) { const w = 50 + Math.floor(r() * 30), h = 90 + Math.floor(r() * 40), c = mix(HPAL[Math.floor(r() * HPAL.length)][0] || '#e8c88a', '#c4d0e4', 0.35);
      P(x, GY - h, w, h, c); P(x, GY - h - 3, w, 3, mix('#a5452b', '#c4d0e4', 0.35));
      for (let y = GY - h + 8; y < GY - 20; y += 16) for (let i = x + 6; i < x + w - 8; i += 12) P(i, y, 5, 8, '#5b5468');
      x += w + 2; }
    for (let i = 10; i < L; i += 46) { const h = 70 + Math.floor(r() * 20); P(i, GY - h + 20, 3, h - 20, '#6e6458'); disc(i + 1, GY - h + 8, 16, mix('#3f7a35', '#c4d0e4', 0.25)); disc(i - 5, GY - h + 4, 9, mix('#5d9d45', '#c4d0e4', 0.25)); }
  });
}
