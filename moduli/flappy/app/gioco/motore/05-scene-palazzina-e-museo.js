// Scene: Palazzina dei Giardini Ducali, esterni del Museo Enzo Ferrari, Duomo in proporzione.

import { assegnaX, disc, g, GY, mix, mk, P, rng, text, X } from "./00-fondamenta.js";
import { ghirlandina, HPAL } from "./02-sfondo-cielo-e-citta.js";
import { zoneStrip } from "./03-sfondo-teatro-e-terreno.js";
import { bigTree, BIKE_PARKED, lampPost, person, streetOf } from "./04-rasterizzazione-e-duomo.js";
import { ensureMuseoAuto, MEF_PX } from "./09-museo-ferrari-auto-3d.js";
import { HAIRS, SKINS } from "./15-acetaia.js";

// Palazzina dei Giardini Ducali (dalla foto): gialla con lesene rosso mattone, corpo centrale avanzato con il frontone curvo,
// attico con la meridiana bianca, lanterna ottagonale con la cupola grigia, ali con statue nelle nicchie e balaustre con i pinnacoli.
// Volumi in tre quarti: le ali stanno più indietro, si vedono i fianchi in ombra e i tetti dall'alto.
export function palazzina(x0) {
  const Y = '#f2c96c', Yl = '#f8da8a', Yd = '#d4a64a', Ys = '#b8893a', Rr = '#b8583a', Rl = '#d0704c', Rd = '#8a3e28', G = '#5a7470', Gl = '#8aa8a4', st = '#e2dccc', fin = '#e08a3a';
  const dx = -6, dy = -3;                       // profondità verso l'alto a sinistra (come le auto del museo)
  const face = (x, y, w, h, c) => P(x, y, w, h, c);
  const side = (x, yTop, h, d, c) => { for (let i = 1; i <= d; i++) P(x - i, yTop - Math.round(i / 2), 1, h, c); };   // fianco in ombra
  const topF = (x, y, w, d, c) => { for (let i = 1; i <= d; i++) P(x - i, y - Math.round(i / 2), w, 1, c); };            // tetto visto dall'alto
  // ombra a terra
  X.fillStyle = 'rgba(0,0,0,0.18)'; X.fillRect(x0 - 10, GY - 3, 290, 3);
  // --- ali laterali basse (serre) alle estremità, più arretrate
  for (const [ex, ew] of [[x0 + dx, 34], [x0 + 236 + dx, 30]]) {
    face(ex, GY - 58 + dy, ew, 58 - dy, Yd); topF(ex, GY - 58 + dy, ew, 4, '#9a8a7a'); P(ex, GY - 60 + dy, ew, 3, Rd);
    for (let k = 0; k < 2; k++) { const wx = ex + 4 + k * 14; P(wx, GY - 48 + dy, 10, 40, G); for (let y = GY - 44 + dy; y < GY - 8; y += 8) P(wx, y, 10, 1, '#3a4a48'); P(wx + 5, GY - 48 + dy, 1, 40, '#3a4a48'); P(wx, GY - 48 + dy, 10, 1, Gl); P(wx - 1, GY - 49 + dy, 12, 1, Rd); }
  }
  // --- ali principali con le lesene, le nicchie con le statue e la balaustra
  const wingTop = GY - 74;
  for (const [wx0, ww] of [[x0 + 30, 72], [x0 + 162, 72]]) {
    const fx = wx0 + dx, fy = wingTop + dy;
    face(fx, fy, ww, GY - fy, Y); side(fx, fy, GY - fy, 0, Ys);
    // cornicione con l'ombra sotto
    P(fx - 2, fy, ww + 4, 4, Rr); P(fx - 2, fy, ww + 4, 1, Rl); P(fx, fy + 4, ww, 1, Ys);
    topF(fx - 2, fy, ww + 4, 5, '#c8a878');
    // balaustra con i pilastrini e i pinnacoli arancio
    P(fx, fy - 9, ww, 2, Rr); P(fx, fy - 2, ww, 2, Rr); for (let i = fx + 2; i < fx + ww - 2; i += 3) P(i, fy - 7, 1, 5, Y);
    for (let i = fx; i <= fx + ww; i += 18) { P(i - 1, fy - 12, 4, 12, Rr); disc(i + 1, fy - 15, 2, fin); P(i, fy - 16, 1, 1, '#ffd0a0'); }
    // lesene, nicchie con i busti e finestre alte, alternate
    for (let k = 0; k < 4; k++) {
      const bx = fx + 2 + k * 18;
      P(bx, fy + 5, 4, GY - fy - 5, Rr); P(bx, fy + 5, 1, GY - fy - 5, Rl); P(bx + 3, fy + 5, 1, GY - fy - 5, Rd);
      const cx = bx + 11;
      if (k % 2 === 0) { // nicchia con il busto sul piedistallo
        P(cx - 4, fy + 22, 9, 30, Ys); disc(cx, fy + 22, 4, Ys); P(cx - 3, fy + 24, 7, 28, '#c8963e');
        P(cx - 2, fy + 40, 5, 10, st); P(cx - 3, fy + 49, 7, 2, '#c8c0b0'); disc(cx, fy + 34, 3, st); P(cx - 2, fy + 37, 5, 4, st); P(cx + 1, fy + 33, 1, 2, '#a8a090');
        P(cx - 5, fy + 54, 11, 2, Rr);
      } else { // finestra alta con la cornice rossa e lo sguincio in ombra
        P(cx - 5, fy + 14, 11, GY - fy - 22, Rr); P(cx - 4, fy + 15, 9, GY - fy - 24, G); P(cx - 4, fy + 15, 9, 2, '#3a4a48'); P(cx - 4, fy + 15, 2, GY - fy - 24, '#3a4a48');
        for (let y = fy + 22; y < GY - 10; y += 7) P(cx - 2, y, 7, 1, Gl); P(cx, fy + 17, 1, GY - fy - 27, '#3a4a48'); P(cx - 6, GY - 9, 13, 2, Rr);
      }
    }
    // frontoncino basso al centro dell'ala
    const gc = fx + Math.round(ww / 2); for (let i = 0; i < 30; i++) { const h = Math.round(6 - Math.abs(i - 15) * 6 / 15); P(gc - 15 + i, fy - 9 - h, 1, 1, Rd); P(gc - 15 + i, fy - 8 - h, 1, h + 1, Y); }
  }
  // --- corpo centrale avanzato: fianchi in ombra, frontone curvo, portale ad arco tra le colonne binate
  const cx0 = x0 + 102, cw = 60, ctop = GY - 100;
  side(cx0, ctop, GY - ctop, 6, Ys); for (let i = 1; i <= 6; i++) P(cx0 - i, GY - Math.round(i / 2) - 1, 1, 1, Ys);
  face(cx0, ctop, cw, GY - ctop, Y); P(cx0, ctop, 3, GY - ctop, Yl);
  P(cx0 - 2, ctop, cw + 4, 4, Rr); P(cx0 - 2, ctop, cw + 4, 1, Rl); P(cx0, ctop + 4, cw, 1, Ys); topF(cx0 - 2, ctop, cw + 4, 6, '#c8a878');
  // frontone curvo (arco ribassato) sopra il cornicione
  for (let i = 0; i <= cw + 8; i++) { const u = (i - (cw + 8) / 2) / ((cw + 8) / 2), h = Math.round(Math.sqrt(Math.max(0, 1 - u * u)) * 14); P(cx0 - 4 + i, ctop - h - 3, 1, 3, Rr); P(cx0 - 4 + i, ctop - h, 1, h, i < 6 ? Yl : Y); }
  for (let i = 4; i <= cw + 4; i++) { const u = (i - (cw + 8) / 2) / ((cw + 8) / 2), h = Math.round(Math.sqrt(Math.max(0, 1 - u * u)) * 14); if (h > 1) P(cx0 - 4 + i, ctop - h - 4, 1, 1, Rl); }
  // colonne binate rosse ai lati del portale, con l'ombra
  for (const px of [cx0 + 6, cx0 + 13, cx0 + cw - 18, cx0 + cw - 11]) { P(px, ctop + 8, 5, GY - ctop - 8, Rr); P(px, ctop + 8, 1, GY - ctop - 8, Rl); P(px + 4, ctop + 8, 1, GY - ctop - 8, Rd); P(px + 5, ctop + 8, 1, GY - ctop - 8, Ys); P(px - 1, ctop + 8, 7, 2, Rd); P(px - 1, GY - 4, 7, 4, Rd); }
  // portale ad arco con la vetrata e lo sguincio profondo
  const dc = cx0 + cw / 2;
  P(dc - 10, GY - 44, 20, 44, Rr); for (let i = -10; i < 10; i++) { const u = (i + 0.5) / 10, h = Math.round(Math.sqrt(Math.max(0, 1 - u * u)) * 10); P(dc + i, GY - 44 - h, 1, h, Rr); }
  P(dc - 7, GY - 42, 14, 42, '#2a2a2a'); for (let i = -7; i < 7; i++) { const u = (i + 0.5) / 7, h = Math.round(Math.sqrt(Math.max(0, 1 - u * u)) * 7); P(dc + i, GY - 42 - h, 1, h, '#2a2a2a'); }
  P(dc - 6, GY - 44, 12, 14, '#8aa8b4'); P(dc - 6, GY - 44, 2, 40, '#1a1a1a'); P(dc - 1, GY - 30, 2, 30, '#4a3a2a'); P(dc + 2, GY - 26, 4, 26, '#f2f2f2');
  // --- attico con la meridiana e il frontone triangolare
  const ax0 = cx0 + 8, aw = cw - 16, atop = ctop - 46;
  side(ax0, atop, ctop - 14 - atop, 4, Ys); face(ax0, atop, aw, ctop - 14 - atop, Y); P(ax0, atop, 2, ctop - 14 - atop, Yl);
  for (const px of [ax0, ax0 + aw - 4]) { P(px, atop, 4, ctop - 14 - atop, Rr); P(px, atop, 1, ctop - 14 - atop, Rl); }
  P(ax0 + 9, atop + 8, aw - 18, 18, '#f8f6f0'); P(ax0 + 9, atop + 8, aw - 18, 1, '#ffffff'); P(ax0 + 9, atop + 25, aw - 18, 1, '#c8c0b0'); P(ax0 + aw / 2, atop + 10, 1, 12, '#3a3a3a'); for (let q = 0; q < 5; q++) P(ax0 + 12 + q * 4, atop + 22 - Math.abs(q - 2), 1, 1, '#5a5a5a');
  P(ax0 - 2, atop - 2, aw + 4, 3, Rr); topF(ax0 - 2, atop - 2, aw + 4, 4, '#9a9a9e');
  for (let i = 0; i <= aw + 4; i++) { const h = Math.round(9 - Math.abs(i - (aw + 4) / 2) * 9 / ((aw + 4) / 2)); P(ax0 - 2 + i, atop - 2 - h, 1, h, i < 6 ? Yl : Y); P(ax0 - 2 + i, atop - 3 - h, 1, 1, Rr); }
  for (const px of [ax0 - 3, ax0 + aw + 1]) { disc(px + 1, atop - 5, 2, fin); }
  // --- lanterna ottagonale con le finestre ad arco blu e la cupola grigia nervata
  const lx = dc - 11, lw = 22, ltop = atop - 36;
  P(lx - 3, ltop + 22, lw + 6, 3, Rr); for (let i = lx - 2; i < lx + lw + 2; i += 3) P(i, ltop + 25, 1, 4, Rr);
  face(lx, ltop, lw, 22, Y); P(lx, ltop, 4, 22, Yd); P(lx + lw - 4, ltop, 4, 22, Ys); P(lx + 4, ltop, 1, 22, Rr); P(lx + lw - 5, ltop, 1, 22, Rr);
  for (const wx of [lx + 6, lx + 12]) { P(wx, ltop + 6, 4, 14, '#2f4a8a'); disc(wx + 2, ltop + 6, 2, '#2f4a8a'); P(wx, ltop + 8, 1, 10, '#5a7ab0'); }
  P(lx - 2, ltop - 2, lw + 4, 3, Rr);
  for (let j = 0; j < 14; j++) { const hw = Math.round((lw / 2 + 1) * Math.sqrt(Math.max(0, 1 - (j / 14) ** 2))); for (let i = -hw; i < hw; i++) { const v = (i + hw) / (2 * hw); P(dc + i, ltop - 3 - j, 1, 1, v < 0.25 ? '#c8ccd2' : v < 0.6 ? '#9aa2ac' : v < 0.85 ? '#7a828c' : '#5a626c'); } }
  for (const r of [-6, 0, 6]) for (let j = 0; j < 12; j++) P(dc + Math.round(r * Math.sqrt(1 - (j / 14) ** 2)), ltop - 3 - j, 1, 1, '#6a727c');
  P(dc - 1, ltop - 20, 3, 4, '#9aa2ac'); disc(dc, ltop - 21, 1, fin);
}
let MEF_SIEPE = null;
export function mefOutside(x0) {
  // alberi alti dietro l'officina e dietro il padiglione
  for (const [dx, th, rr] of [[-20, 96, 26], [40, 112, 30], [120, 104, 28], [200, 118, 32], [262, 92, 24], [300, 120, 30], [360, 150, 34], [700, 158, 34], [760, 136, 30], [820, 112, 28], [860, 96, 24]]) bigTree(x0 + dx, th, rr, 1, 0.12);
  // l'Officina meccanica Alfredo Ferrari, come nella foto: lungo edificio in mattoni a due piani
  const ow = 258, ot = GY - 92;
  P(x0, ot, ow, 92, '#b4583a'); for (let y = ot + 2; y < GY; y += 3) { P(x0, y, ow, 1, '#a24c30'); for (let x = x0 + ((y / 3 | 0) % 2) * 3; x < x0 + ow; x += 6) P(x, y - 1, 1, 2, '#9a4630'); }
  for (let i = 0; i < ow + 8; i++) { const yy = ot - 14 + Math.round(Math.abs(i - (ow + 8) / 2) / ((ow + 8) / 2) * 0); P(x0 - 4 + i, ot - 14, 1, 14, (i % 4 < 2) ? '#9a4a34' : '#a85840'); }
  P(x0 - 5, ot - 2, ow + 10, 3, '#7a3a24'); for (let i = 0; i < ow + 8; i += 3) P(x0 - 4 + i, ot - 14, 1, 12, '#8a4030');
  // finestre ad arco del piano superiore
  for (let k = 0; k < 10; k++) { const wx = x0 + 10 + k * 25; P(wx, ot + 8, 11, 16, '#8aa8b4'); for (let i = 0; i < 11; i++) { const u = (i - 5) / 5.5, yy = Math.round(ot + 8 - Math.sqrt(Math.max(0, 1 - u * u)) * 4); P(wx + i, yy, 1, ot + 8 - yy, '#8aa8b4'); } P(wx + 5, ot + 6, 1, 18, '#6a8894'); P(wx - 1, ot + 24, 13, 1, '#d8c8a8'); }
  // fascia chiara con la scritta
  P(x0 + 20, ot + 30, ow - 40, 11, '#e8e0cc'); P(x0 + 20, ot + 30, ow - 40, 1, '#c8b890');
  text('OFFICINA MECCANICA ALFREDO FERRARI', x0 + ow / 2, ot + 32, { c: '#2a2a2a', o: null });
  // piano terra: grandi aperture ad arco con portoni verdi e vetrate
  for (let k = 0; k < 9; k++) {
    const wx = x0 + 8 + k * 28, ww = 20, door = k % 3 === 1;
    P(wx, ot + 52, ww, 40, door ? '#2f5a3a' : '#9ac0c0'); for (let i = 0; i < ww; i++) { const u = (i - ww / 2 + 0.5) / (ww / 2), yy = Math.round(ot + 52 - Math.sqrt(Math.max(0, 1 - u * u)) * 7); P(wx + i, yy, 1, ot + 52 - yy, door ? '#2f5a3a' : '#9ac0c0'); }
    if (door) { P(wx + 9, ot + 50, 2, 42, '#1f4028'); for (let q = 0; q < 4; q++) P(wx + 2, ot + 54 + q * 9, 16, 1, '#3f7a4a'); } else for (let q = 1; q < 4; q++) P(wx + q * 5, ot + 46, 1, 46, '#6a9090');
  }
  // siepi basse di bosso ai lati dell'officina
  const siepe = (a, b) => { for (let i = a; i < b; i++) { const hh = 11 + Math.round(Math.sin(i * 0.9) * 1.5 + Math.sin(i * 0.37) * 1.5); P(i, GY - hh, 1, hh, (i * 7) % 5 ? '#3f7a35' : '#2f6a2a'); P(i, GY - hh, 1, 1, '#5f9a48'); if (i % 4 === 1) P(i, GY - hh + 3, 1, 1, '#6aae4c'); } };
  siepe(x0 - 48, x0 - 2); MEF_SIEPE = siepe;
  // fila di visitatori davanti all'ingresso
  for (let k = 0; k < 18; k++) person(x0 + 6 + k * 14 + (k % 3) * 2, GY, ['#1a1a1a', '#2a2a3a', '#5a5a5a', '#d64045', '#f2e8d0', '#2f6e8e'][k % 6], SKINS[k % 4], HAIRS[k % 5]);
  // il padiglione: grande guscio giallo come il cofano di un'auto, con le prese d'aria, sotto una vetrata curva e luminosa
  const sx = x0 + 262, sw = 560, topAt = i => { const u = i / (sw - 1), h = u < 0.8 ? 150 * Math.sin(u / 0.8 * Math.PI / 2) : 150 - 46 * (1 - Math.cos((u - 0.8) / 0.2 * Math.PI / 2)); return Math.round(GY - 12 - h); };
  // piazzale in pietra chiara e prato in leggera salita davanti alla vetrata
  P(sx - 4, GY - 7, sw + 4, 7, '#d8d2c6'); for (let i = sx; i < sx + sw; i += 12) P(i, GY - 7, 1, 7, '#c4bdb0');
  for (let i = 0; i < 200; i++) { const h = Math.round(4 + 6 * Math.sin(i / 200 * Math.PI)); P(sx + 300 + i, GY - 7 - h, 1, h, i % 7 ? '#6aa851' : '#5f9a48'); P(sx + 300 + i, GY - 7 - h, 1, 1, '#8ccf5a'); }
  for (let i = 0; i < sw; i++) {
    const t = topAt(i), gt = t + 18, bot = GY - 7;
    if (gt < bot - 2) {
      const hh = bot - gt, up = Math.round(hh * 0.42), bay = i % 26;
      // vetro: in alto riflette il cielo, in basso si vede l'interno bianco e illuminato
      P(sx + i, gt, 1, up, bay < 13 ? '#a6cfe3' : '#b4d8ea');
      P(sx + i, gt + up, 1, hh - up, '#eef3f5'); P(sx + i, bot - 3, 1, 3, '#d4dade');
      if ((i + 3) % 26 < 4) P(sx + i, gt + Math.round(up * 0.2), 1, Math.round(up * 0.6), '#dcf0f8');
      if (bay === 0) P(sx + i, gt, 1, hh, '#7d8a94');
    }
    // guscio giallo: bordo chiaro sopra, ombra sotto e il bordo bianco dell'intradosso
    P(sx + i, t, 1, 18, '#f5c20f'); P(sx + i, t, 1, 3, '#ffe066'); P(sx + i, t + 13, 1, 3, '#d9a808'); P(sx + i, t + 16, 1, 2, '#fff2b8');
  }
  // il guscio si chiude sul fondo con un bordo giallo arrotondato che scende fino a terra
  { const t0 = topAt(sw - 1); for (let q = 0; q < 10; q++) { const d = Math.round(9 - Math.sqrt(Math.max(0, 81 - (9 - q) * (9 - q)))); P(sx + sw + q - 1, t0 + d, 1, GY - 7 - t0 - d, q < 3 ? '#ffe066' : q > 7 ? '#c99a08' : '#f5c20f'); } P(sx + sw - 1, t0 + 18, 2, GY - 25 - t0, '#7d8a94'); }
  // le dieci prese d'aria allungate lungo la curva del tetto
  for (let k = 0; k < 10; k++) {
    const c = 36 + k * 50;
    for (let j = -14; j <= 14; j++) { const t = topAt(c + j), d = Math.round(1.5 * Math.sqrt(Math.max(0, 1 - (j / 15) ** 2))); P(sx + c + j, t + 6 - d, 1, d * 2 + 1, '#8a6604'); P(sx + c + j, t + 7 + d, 1, 1, '#ffe680'); }
  }
  // dentro, dietro il vetro: le Ferrari esposte sulle pedane bianche
  [['p4', 118], ['f40', 228], ['testarossa', 338], ['enzo', 448]].forEach(([n, dx]) => {
    const img = ensureMuseoAuto(n), cx = sx + dx, cy = GY - 12;
    // Le vetture viste dal piazzale mantengono la stessa scala grafica delle auto esposte all'interno.
    const carW = img.width * MEF_PX, carH = img.height * MEF_PX, left = Math.round((cx - carW / 2) * 5) / 5, top = cy - carH;
    P(Math.round(left - 4), cy, Math.ceil(carW + 8), 4, '#ffffff'); P(Math.round(left - 4), cy + 3, Math.ceil(carW + 8), 1, '#c8c8c8');
    X.drawImage(img, left, top, carW, carH);
    X.fillStyle = 'rgba(170,210,232,0.16)'; X.fillRect(left - 4, top - 2, carW + 8, carH + 6);
    for (let i = Math.floor(left - 4); i < Math.ceil(left + carW + 4); i++) if ((i - sx) % 26 === 0) P(i, top - 2, 1, carH + 6, '#7d8a94');
  });
  // ingresso con il cartello giallo, giovani alberi nel prato
  const ex = sx + 150;
  MEF_SIEPE(x0 + 259, x0 + 300);
  for (const tx of [sx + 330, sx + 410, sx + 470]) { P(tx, GY - 30, 2, 20, '#6b4a2a'); disc(tx + 1, GY - 34, 8, '#3f7a35'); disc(tx - 2, GY - 37, 5, '#4f8f3a'); disc(tx + 4, GY - 32, 4, '#2f6a2a'); }
}
export function maseratiOutside(x0) {
  const w = 520, top = GY - 190;
  P(x0, top, w, 130, '#a8a49c'); for (let i = 0; i < w; i += 3) P(x0 + i, top, 1, 130, '#bdb9b1');
  P(x0, top, w, 2, '#dcd9d2'); P(x0, top + 128, w, 2, '#77746e');
  // logo ovale: tridente rosso su bianco sopra, fascia blu scuro con la scritta sotto
  const lx = x0 + 90, ly = top + 62, rx = 26, ry = 32;
  for (let y = -ry - 2; y <= ry + 2; y++) for (let x = -rx - 2; x <= rx + 2; x++) {
    const d = (x * x) / ((rx + 2) * (rx + 2)) + (y * y) / ((ry + 2) * (ry + 2)), d2 = (x * x) / (rx * rx) + (y * y) / (ry * ry);
    if (d <= 1) P(lx + x, ly + y, 1, 1, d2 <= 1 ? (y > 8 ? '#1c2a44' : '#ffffff') : '#c9ccd0');
  }
  for (let x = -rx + 1; x < rx; x++) if ((x * x) / (rx * rx) + 64 / (ry * ry) <= 1) P(lx + x, ly + 8, 1, 2, '#c9ccd0');
  const tr = '#c8102e';
  P(lx, ly - 22, 2, 28, tr); P(lx - 8, ly - 4, 18, 2, tr); P(lx - 6, ly - 2, 14, 2, tr);
  P(lx - 9, ly - 16, 2, 14, tr); P(lx + 9, ly - 16, 2, 14, tr); P(lx - 10, ly - 20, 4, 4, tr); P(lx + 8, ly - 20, 4, 4, tr); P(lx - 1, ly - 26, 4, 4, tr);
  P(lx - 11, ly - 18, 1, 2, tr); P(lx + 12, ly - 18, 1, 2, tr); P(lx - 2, ly - 24, 1, 2, tr); P(lx + 3, ly - 24, 1, 2, tr);
  text('MASERATI', lx + 1, ly + 14, { c: '#ffffff', o: null });
  text('MASERATI', x0 + 290, top + 48, { s: 3, c: '#1f3a7a', o: '#152a5a' });
  P(x0, GY - 60, w, 60, '#3f4a55'); P(x0, GY - 60, w, 3, '#2a323a');
  for (let i = 10; i < w; i += 60) { P(x0 + i, GY - 60, 10, 60, '#c9ccc9'); P(x0 + i + 8, GY - 60, 2, 60, '#9ea3a3'); }
  for (let i = 30; i < w; i += 60) P(x0 + i, GY - 50, 30, 40, '#9fc3d3');
  const tx = x0 + w + 40;
  P(tx - 40, GY - 260, 44, 260, '#b8bfc6'); for (let y = GY - 256; y < GY; y += 14) P(tx - 38, y, 40, 2, '#9aa3ac');
  P(tx, 0, 110, GY, '#4f79a3'); for (let i = 3; i < 110; i += 9) P(tx + i, 0, 2, GY, '#e3ebf2'); for (let y = 8; y < GY; y += 14) P(tx, y, 110, 2, '#3d6388');
  P(tx, 0, 4, GY, '#8fb0cc'); P(tx + 104, 0, 6, GY, '#3a5c7e'); P(tx + 110, GY - 230, 30, 230, '#b8bfc6');
  P(tx + 34, GY - 50, 40, 50, '#2a323a'); P(tx + 30, GY - 54, 48, 4, '#d9dee2');
}
export function stationFacade(x0) {
  // Stazione FS di Modena: lunga facciata ocra, ali simmetriche, avancorpo
  // centrale, torre dell'orologio, bandiera e pensilina sostenuta da colonne.
  const w = 560, base = '#d99b43', mid = '#e8b45c', light = '#f5d08a', hi = '#ffe6b0';
  const dark = '#9c6129', shadow = '#70451f', glass = '#3d5362', glassL = '#718b94';
  const top = GY - 166, cx = x0 + w / 2;
  // corpo principale e marcapiani continui
  P(x0, top, w, GY - top, base);
  P(x0, top, 4, GY - top, light); P(x0 + w - 4, top, 4, GY - top, dark);
  P(x0 - 4, top - 8, w + 8, 8, dark); P(x0 - 3, top - 10, w + 6, 3, hi);
  P(x0 + 4, GY - 112, w - 8, 3, dark); P(x0 + 4, GY - 108, w - 8, 2, light);
  P(x0 + 4, GY - 54, w - 8, 3, dark); P(x0 + 4, GY - 51, w - 8, 2, hi);
  // pilastri verticali delle ali
  for (let k = 0; k <= 10; k++) {
    const px = x0 + 8 + k * 54;
    P(px, top + 6, 4, GY - top - 6, k % 2 ? '#c98735' : '#f0bd67');
    P(px, top + 6, 1, GY - top - 6, hi);
    P(px - 3, top + 3, 10, 3, light); P(px - 2, GY - 56, 8, 3, light);
  }
  // finestre del piano alto: cornici, davanzali e montanti
  for (let k = 0; k < 16; k++) {
    const wx = x0 + 13 + k * 35, wy = GY - 151;
    P(wx - 3, wy - 4, 25, 35, dark); P(wx, wy, 19, 27, glass);
    P(wx + 2, wy + 2, 6, 23, '#536e7b'); P(wx + 9, wy + 2, 2, 23, '#c6b99e');
    P(wx + 15, wy + 2, 2, 23, glassL);
    P(wx - 4, wy - 7, 27, 3, hi); P(wx - 2, wy + 28, 23, 3, dark);
    P(wx - 1, wy - 10, 21, 3, mid);
  }
  // piano nobile più alto al centro, con finestre ravvicinate
  P(cx - 118, GY - 211, 236, 45, mid); P(cx - 122, GY - 216, 244, 5, dark);
  P(cx - 119, GY - 213, 238, 2, hi);
  for (let k = 0; k < 8; k++) {
    const wx = cx - 105 + k * 30, wy = GY - 205;
    P(wx - 2, wy - 3, 23, 31, dark); P(wx, wy, 19, 25, glass);
    P(wx + 8, wy, 2, 25, '#c9c0aa'); P(wx + 2, wy + 2, 5, 20, '#5f7d88');
    P(wx - 3, wy - 6, 25, 3, hi); P(wx - 2, wy + 25, 23, 3, dark);
  }
  // avancorpo centrale con cornicione a dentelli
  P(cx - 92, GY - 247, 184, 36, base); P(cx - 98, GY - 252, 196, 6, dark);
  P(cx - 94, GY - 249, 188, 2, hi);
  for (let k = 0; k < 24; k++) P(cx - 88 + k * 7, GY - 214, 3, 4, light);
  P(cx - 84, GY - 241, 168, 3, light);
  // finestre alte del blocco centrale
  for (let k = 0; k < 6; k++) {
    const wx = cx - 72 + k * 25;
    P(wx - 2, GY - 240, 19, 24, dark); P(wx, GY - 237, 15, 18, glass);
    P(wx + 6, GY - 237, 2, 18, '#d3c3a0'); P(wx - 3, GY - 243, 21, 3, hi);
  }
  // torretta dell'orologio, timpano, quadrante e pennone tricolore
  P(cx - 50, GY - 274, 100, 28, base); P(cx - 56, GY - 279, 112, 6, dark);
  P(cx - 52, GY - 276, 104, 2, hi);
  P(cx - 42, GY - 282, 84, 4, mid);
  P(cx - 37, GY - 281, 74, 10, base); P(cx - 41, GY - 284, 82, 4, dark);
  for (let k = 0; k < 9; k++) P(cx - 34 + k * 8, GY - 290, 3, 2, hi);
  disc(cx, GY - 264, 17, dark); disc(cx, GY - 264, 13, '#f6edcf'); disc(cx, GY - 264, 10, '#fff8e6');
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; P(Math.round(cx + Math.cos(a) * 9), Math.round(GY - 264 + Math.sin(a) * 9), 2, 2, '#59432c'); }
  P(cx, GY - 273, 1, 9, '#35281d'); P(cx, GY - 264, 7, 1, '#35281d');
  P(cx, GY - 284, 2, 14, '#4a4a4a'); P(cx + 2, GY - 282, 17, 8, '#f5f1e7');
  P(cx + 2, GY - 282, 5, 8, '#25834b'); P(cx + 7, GY - 282, 5, 8, '#f5f1e7'); P(cx + 12, GY - 282, 7, 8, '#c83b32');
  // piano terra: successione regolare di grandi portali ad arco
  for (let k = 0; k < 15; k++) {
    const ax = x0 + 9 + k * 37, ww = 27, rad = ww / 2, apex = GY - 53;
    for (let dx = 0; dx < ww; dx++) {
      const u = (dx + 0.5 - rad) / rad;
      const yy = Math.round(apex + rad * (1 - Math.sqrt(Math.max(0, 1 - u * u))));
      P(ax + dx, yy, 1, GY - yy, dark);
      P(ax + dx, yy + 2, 1, GY - yy - 2, (dx % 3) ? '#44352d' : '#594333');
    }
    P(ax - 3, apex + rad, 3, GY - apex - rad, light);
    P(ax + ww, apex + rad, 3, GY - apex - rad, dark);
    P(ax - 3, apex - 2, ww + 6, 3, hi);
    P(ax + 4, GY - 28, 2, 28, '#9a8062'); P(ax + 18, GY - 28, 2, 28, '#9a8062');
  }
  // pensilina lunga della stazione, con struttura metallica sotto il bordo
  const canL = x0 + 22, canW = w - 44, canY = GY - 105;
  P(canL - 8, canY + 18, canW + 16, 4, shadow);
  P(canL - 10, canY + 5, canW + 20, 13, '#4b4239');
  P(canL - 10, canY + 5, canW + 20, 3, '#887b68'); P(canL - 8, canY + 2, canW + 16, 3, '#ded2b8');
  for (let k = 0; k < 13; k++) {
    const px = canL + 4 + k * 42;
    P(px, canY + 18, 3, GY - canY - 18, '#514b43'); P(px + 1, canY + 18, 1, GY - canY - 18, '#9c907b');
    P(px - 4, canY + 16, 11, 3, '#766b5b'); P(px - 2, canY + 1, 7, 4, '#b7aa90');
    P(px - 4, canY + 4, 11, 2, '#6e6252');
  }
  // pavimentazione, gradini e zoccolo continuo
  P(x0 - 5, GY - 4, w + 10, 4, dark); P(x0 - 5, GY - 2, w + 10, 1, hi);
  for (let q = 0; q < 4; q++) P(x0 - 8 + q, GY + q - 1, w + 16 - 2 * q, 1, q % 2 ? '#b9b2a6' : '#d4cec0');
}

// ---------------------------------------------------------------------
export const Z = {};
// la Ghirlandina intera, disegnata una volta e poi ingrandita nei luoghi vicini al Duomo
export let TOWER;
export function bigTower(x, sc) { X.save(); X.translate(x, GY); X.scale(sc, sc); X.drawImage(TOWER, 0, -GY); X.restore(); }
// --- Duomo di Modena in proporzione (unità: 137 x 130, s = scala) ---
export function duomoScaled(x0, s) {
  const st = '#ebe4d6', stL = '#f8f4ec', stD = '#d2c7b3', stDD = '#a59880', dk = '#3e3330', red = '#c4826a', pk = '#e6d7c8';
  const R = (x, y, w, h, c) => P(x0 + Math.round(x * s), GY - Math.round((y + h) * s), Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)), c);
  const arch = (x, y, w, h, c) => { // apertura con arco a tutto sesto (y = base)
    const r = w / 2, cx = x + r;
    R(x, y, w, h - r, c);
    for (let i = 0; i < w * s; i++) { const u = (i + 0.5) / s - r, hh = Math.sqrt(Math.max(0, r * r - u * u)); P(x0 + Math.round(x * s) + i, GY - Math.round((y + h - r + hh) * s), 1, Math.max(1, Math.round(hh * s)), c); }
  };
  // sagoma: ali laterali con tetto spiovente e corpo centrale con timpano
  for (let i = 0; i < 137 * s; i++) {
    const u = i / s;
    const top = u < 39 ? 69 + (u / 39) * 18 : u > 98 ? 69 + ((137 - u) / 39) * 18 : 114 + (1 - Math.abs(u - 68.5) / 29.5) * 19;
    const t = GY - Math.round(top * s);
    P(x0 + i, t, 1, GY - t, st); P(x0 + i, t, 1, Math.max(1, s), stDD);
    if (i % Math.max(2, 3 * s) === 0) P(x0 + i, t + Math.round(2 * s), 1, 1, stD);
  }
  for (let y = 8; y < 66; y += 9) R(0, y, 137, 0.5, pk);
  // lesene
  for (const [lx, lh] of [[0, 69], [36, 116], [95, 116], [133, 69]]) { R(lx, 0, 4, lh, stL); R(lx + 3.4, 0, 0.8, lh, stD); }
  // edicole (torrette) sopra le lesene interne
  for (const tx of [34, 93]) {
    R(tx, 114, 10, 18, st); R(tx, 114, 2, 18, stL); R(tx + 8, 114, 2, 18, stD);
    arch(tx + 2, 118, 2.2, 9, dk); arch(tx + 5.8, 118, 2.2, 9, dk);
    R(tx - 1, 131, 12, 1.5, stDD);
    for (let k = 0; k < 9; k++) R(tx + k * 0.55 + 0.5, 132.5 + k * 1.6, 10 - k * 1.1, 1.6, k % 3 ? st : stD);
    R(tx + 4.5, 147, 1, 3, '#a5803a');
  }
  // statua sul timpano e croce in rilievo
  R(66.5, 133, 4, 6, stD); R(65.5, 137, 6, 1.2, stD); R(67.8, 120, 1.4, 6, stDD); R(66, 123, 5, 1.2, stDD);
  // rosone
  const rx = x0 + Math.round(68.5 * s), ry = GY - Math.round(86 * s), rr = Math.round(21 * s);
  disc(rx, ry, rr, stDD); disc(rx, ry, rr - Math.max(1, Math.round(1.5 * s)), stD); disc(rx, ry, Math.round(rr * 0.82), dk);
  for (let a = 0; a < 24; a++) { const an = a * Math.PI / 12; for (let k = Math.round(rr * 0.28); k < rr * 0.82; k++) P(Math.round(rx + Math.cos(an) * k), Math.round(ry + Math.sin(an) * k), 1, 1, stD); }
  disc(rx, ry, Math.round(rr * 0.28), stD); disc(rx, ry, Math.max(1, Math.round(rr * 0.12)), dk);
  for (let a = 0; a < 16; a++) { const an = (a + 0.5) * Math.PI / 8; P(Math.round(rx + Math.cos(an) * rr * 0.9), Math.round(ry + Math.sin(an) * rr * 0.9), Math.max(1, s), Math.max(1, s), stDD); }
  // loggia a trifore su tutta la facciata
  R(1, 62, 135, 1.5, stDD); R(1, 41, 135, 1.5, stDD);
  for (const [a, b] of [[5, 34], [101, 131]]) for (let x = a; x < b - 2; x += 10) { R(x, 43, 9, 0.8, stL); for (let k = 0; k < 3; k++) arch(x + 0.8 + k * 2.8, 45, 2, 15, dk); R(x + 9, 44, 1, 17, stL); }
  for (let x = 44; x < 56; x += 4) arch(x, 45, 2.4, 15, dk); for (let x = 82; x < 93; x += 4) arch(x, 45, 2.4, 15, dk);
  // grandi arcate cieche sui lati
  for (const ax of [6, 103]) { arch(ax, 0, 27, 40, mix(st, stD, 0.4)); arch(ax + 1.5, 0, 24, 38.5, st); }
  // fregi scolpiti (Wiligelmo)
  for (const [a, b] of [[16, 52], [86, 122]]) { R(a, 26, b - a, 8, stD); for (let x = a + 1; x < b - 1; x += 2.2) R(x, 27, 1.2, 6, x % 4.4 < 2.2 ? stDD : stL); }
  // portali laterali
  for (const px of [24, 104]) { arch(px - 1.5, 0, 12, 22, stD); arch(px, 0, 9, 20, dk); }
  // protiro a due piani con i leoni
  R(55, 40, 27, 1.8, stDD); for (let i = 0; i < 27 * s; i++) { const u = i / s, hh = (1 - Math.abs(u - 13.5) / 13.5) * 5; R(55 + u, 41.8, 1 / s, hh, st); }
  R(56, 43, 25, 18, st); R(56, 43, 25, 1, stDD); arch(58, 45, 21, 15, dk); R(57, 43, 1.6, 18, stL); R(78.4, 43, 1.6, 18, stL);
  for (let i = 0; i < 29 * s; i++) { const u = i / s, hh = (1 - Math.abs(u - 14.5) / 14.5) * 5; R(54 + u, 61, 1 / s, hh, stD); }
  arch(60, 0, 17, 34, stD); arch(61.5, 0, 14, 32, stDD); arch(63, 0, 11, 30, dk);
  R(56, 4, 2.5, 36, stL); R(78.5, 4, 2.5, 36, stL); R(55.5, 39, 3.5, 1.5, stD); R(78, 39, 3.5, 1.5, stD);
  for (const [lx, d] of [[52, 1], [76, -1]]) { R(lx, 0, 9, 4, red); R(lx + (d > 0 ? 6 : 0), 3, 3.5, 4, red); R(lx + (d > 0 ? 7 : 0.5), 6, 2.5, 1.5, '#8a4a3a'); R(lx, 0, 9, 0.8, '#8a4a3a'); }
  R(52, 0, 33, 1.5, stD);
}

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaScenePalazzinaEMuseo() {
  // lontano: Ghirlandina intera dietro i tetti (più piccola perché lontana)
  Z.ghirlaFar = zoneStrip(560, L => {
    const r = rng(5); for (let x = 0; x < L; x += 30 + Math.floor(r() * 20)) P(x, GY - 120 - Math.floor(r() * 30), 40, 150, mix(HPAL[Math.floor(r() * 6)][0], '#c4d0e4', 0.55));
    X.save(); X.translate(250, 0); ghirlandina(0); X.restore();
    X.globalCompositeOperation = 'source-atop'; X.fillStyle = 'rgba(196,208,228,0.35)'; X.fillRect(0, 0, L, GY); X.globalCompositeOperation = 'source-over';
  });
  Z.emiliaBack = zoneStrip(1000, L => { const r = rng(101); streetOf(L, r, ['portico'], { balconi: 0.45, flags: 0.35 }); });
  Z.emiliaFront = zoneStrip(640, L => {
    for (let i = 30; i < L; i += 160) lampPost(i);
    P(110, GY - 40, 34, 40, '#2f5a36'); P(108, GY - 44, 38, 4, '#1f3a24'); P(112, GY - 34, 30, 18, '#f3ead6'); for (let k = 0; k < 5; k++) P(114 + k * 6, GY - 32, 4, 14, ['#c0392b', '#2f6e8e', '#f5d142', '#3c7a3a', '#ffffff'][k]);
    for (let k = 0; k < 3; k++) X.drawImage(BIKE_PARKED, 250 + k * 12, GY - 16); P(246, GY - 10, 44, 1, '#555');
    P(420, GY - 50, 3, 50, '#555'); P(412, GY - 58, 20, 10, '#1f4f9e'); P(414, GY - 56, 16, 2, '#ffffff');
    person(470, GY, '#c0392b'); person(500, GY, '#2f6e8e', '#c9946a'); person(560, GY, '#3c7a3a');
  });
  TOWER = (() => { const [c, x] = mk(34, GY); assegnaX(x); ghirlandina(4); assegnaX(g); return c; })();
}
