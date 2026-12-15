// Fumo dei tetti, piccioni, ombrelli di Via Battisti, Mercato Albinelli e Piazza XX Settembre.

import { assegnaX, disc, GY, mix, mk, P, rng, text, textW, W, X } from "./00-fondamenta.js";
import { BIKES, shadeC } from "./01-veicoli-e-meteo.js";
import { HPAL } from "./02-sfondo-cielo-e-citta.js";
import { zoneStrip } from "./03-sfondo-teatro-e-terreno.js";
import {
  BIKE_PARKED, closeHouse, FOLK_SH, hash32, lampPost, person, seated, seatedRaw, streetOf,
} from "./04-rasterizzazione-e-duomo.js";
import { bigTower, Z } from "./05-scene-palazzina-e-museo.js";
import { roofHouse, TETTI_CAMINI, tettiLontani, tettiVicini } from "./11-stadio-e-tetti.js";
import { barrel, HAIRS, SKINS } from "./15-acetaia.js";
import { walker16 } from "./17-persone-esn-e-palazzo-ducale.js";

// il fumo esce dai comignoli: sbuffi che salgono, si allargano, piegano col vento e svaniscono
export function drawFumoTetti(off) {
  const t = performance.now() / 1000, L = 1200, s0 = -(((off % L) + L) % L);
  for (let base = Math.floor(s0); base < W + 40; base += L) for (const c of TETTI_CAMINI.values()) {
    const x0 = base + c.x; if (x0 < -30 || x0 > W + 10) continue;
    for (let k = 0; k < 6; k++) {
      const u = ((t * 0.32 + c.ph + k / 6) % 1), rr = (1 + u * 4) * c.s + 0.5, a = 0.55 * (1 - u) * (u < 0.1 ? u / 0.1 : 1);
      const px = x0 + u * 14 * c.s + Math.sin(t * 1.3 + k + c.ph) * 1.5 * c.s, py = c.y - u * 34 * c.s;
      X.fillStyle = `rgba(232,232,236,${a.toFixed(3)})`; X.beginPath(); X.arc(px, py, rr, 0, Math.PI * 2); X.fill();
    }
  }
}
// --- piccioni sui tetti: grigio-azzurri, collo verde e viola, bande scure sulle ali, zampe rosa ---
const PIGEON_COL = { h: '#a8b2c6', e: '#1a1020', b: '#4a4a58', n: '#2e8a7a', p: '#5a3a7a', g: '#bcc6d8', G: '#8a94a8', d: '#3a4252', t: '#2a2a3a', f: '#d06060' };
const PIGEON_ROWS = {
  stand: ['......hh..', '.....hheb.', '......np..', '..ggggggp.', 'tGGddGGGg.', 'ttGGGGGG..', '...f..f...'],
  peck:  ['..........', '..........', '..........', '..ggggggn.', 'tGGddGGGnh', 'ttGGGGGGhe', '...f..f..b'],
  up:    ['...dd.....', '..dGGd.hh.', '...GGghheb', '..ggggggp.', 'tGGGGGGGg.', 'ttGGGGGG..', '..........'],
  down:  ['.......hh.', '......hheb', '..ggggggp.', 'tGGGGGGGg.', 'ttGdGGGG..', '..dGGd....', '...dd.....'],
};
const PIGEON = {};
let PIGEON_SPOTS;
export function drawPigeons(off) {
  const t = performance.now() / 1000, L = 640, s0 = -(((off % L) + L) % L);
  for (let base = Math.floor(s0); base < W; base += L) PIGEON_SPOTS.forEach(([px, fy, fl], i) => {
    const x = base + px; if (x < -12 || x > W + 2) return;
    const ph = (t * 0.7 + i * 0.37) % 4, pose = ph < 0.6 ? 'peck' : (ph > 2 && ph < 2.25 ? 'peck' : 'stand');
    const step = Math.floor(t * 0.5 + i) % 6 === 0 ? Math.round(Math.sin(t * 3 + i) * 2) : 0;
    X.drawImage(PIGEON[pose + fl], x + step, fy - 7);
  });
  // stormo che attraversa il cielo sopra i tetti
  const cyc = 14, u = (t % cyc) / cyc;
  if (u < 0.6) for (let k = 0; k < 5; k++) {
    const fx = Math.round(-20 + u / 0.6 * (W + 40) + (k % 2) * 8 - k * 6), fy = Math.round(GY - 120 - k * 5 + Math.sin(t * 2 + k) * 3);
    X.drawImage(PIGEON[(Math.floor(t * 8 + k) % 2 ? 'up' : 'down') + 0], fx, fy);
  }
}
const UMBRELLAS = [];
function drawUmbrellas(off) {
  const t = performance.now() / 1000, L = 600;
  for (const u of UMBRELLAS) for (const base of [0, L, -L]) {
    const x = Math.round(u.x + base - (((off % L) + L) % L)); if (x < -20 || x > W + 20) continue;
    const sw = Math.round(Math.sin(t * 1.4 + u.ph) * 1.5), y = u.y + Math.round(Math.sin(t * 1.1 + u.ph) * 1), hw = Math.floor(u.w / 2);
    if (!u.spr) { // ombrello disegnato una volta sola
      const c2 = mix(u.c, '#000000', 0.18), c3 = mix(u.c, '#000000', 0.3), H = Math.round(hw * 0.55) + 10, [cv, cx] = mk(hw * 2 + 3, H), keep = X; assegnaX(cx);
      const ox = hw + 1, oy = Math.round(hw * 0.55) + 2;
      for (let i = -hw; i <= hw; i++) { const h = Math.round(Math.sqrt(Math.max(0, hw * hw - i * i)) * 0.55); P(ox + i, oy - h, 1, h + 1, (i + hw) % 4 < 2 ? u.c : c2); }
      for (let i = -hw; i <= hw; i += 2) P(ox + i, oy + 1, 1, 1, c3);
      P(ox, oy - Math.round(hw * 0.55) - 2, 1, 2, '#3a3a3a'); P(ox, oy + 1, 1, 6, '#3a3a3a'); P(ox - 1, oy + 6, 2, 1, '#3a3a3a');
      assegnaX(keep); u.spr = cv; u.ox = ox; u.oy = oy;
    }
    X.drawImage(u.spr, x + sw - u.ox, y - u.oy);
  }
}
// --- Mercato Albinelli: tetto in ferro e vetro, banchi e la statua della fanciulla col cesto ---
function produce(x, y, w, kind) {
  const cols = [['#d42a1c', '#ff5a40'], ['#ffd21f', '#fff07a'], ['#3c9a3a', '#7ac143'], ['#ff8a1e', '#ffb35a'], ['#6b2a6b', '#9a4a9a'], ['#e8c070', '#f2dca0']][kind];
  for (let i = 0; i < w; i++) { const hh = 3 + Math.round(Math.sin(i / w * Math.PI) * 3); for (let j = 0; j < hh; j++) P(x + i, y - j, 1, 1, (i + j) % 3 ? cols[0] : cols[1]); }
}
// banco del mercato in scala con le persone: ognuno diverso per merce, tenda e insegna
const ALB_STALLS = [
  ['FRUTTA', '#c0392b', 'frutta'], ['VERDURA', '#3c7a3a', 'verdura'], ['PESCE', '#2f6e8e', 'pesce'], ['CARNE', '#8a1c22', 'carne'],
  ['SALUMI', '#a5452b', 'salumi'], ['FORMAGGI', '#c98a1a', 'formaggi'], ['PANE', '#b5853a', 'pane'], ['FIORI', '#c060a0', 'fiori'],
  ['BALSAMICO', '#4a2416', 'aceto'], ['PASTA', '#e2b84a', 'pasta'], ['SPEZIE', '#d06a1a', 'spezie'], ['OLIVE', '#6a7a2a', 'olive'],
  ['CAFFÈ', '#3a2a22', 'caffe'], ['VINI', '#6a1a3a', 'vino']
];
function albStall(x, k) {
  const [nome, col, tipo] = ALB_STALLS[k], w = 50, top = GY - 30;
  // tenda: righe o tinta unita con bordo smerlato, diverse per ogni banco
  for (let i = 0; i < w; i++) P(x + i, top, 1, 6, (k % 3 === 0) ? (Math.floor(i / 5) % 2 ? '#f6f1e4' : col) : (k % 3 === 1) ? col : (Math.floor(i / 3) % 2 ? col : shadeC(col, 0.25)));
  for (let i = 0; i < w; i += 5) P(x + i, top + 6, 3, 1, col);
  P(x + 1, top + 7, 1, 23, '#5a4a3a'); P(x + w - 2, top + 7, 1, 23, '#5a4a3a');
  const tw = textW(nome, 1, false) + 6; P(x + Math.round((w - tw) / 2), top - 9, tw, 9, '#f6f1e4'); P(x + Math.round((w - tw) / 2), top - 9, tw, 1, col); text(nome, x + w / 2, top - 8, { c: col, o: null });
  // banco
  const cy = GY - 11;
  P(x + 2, cy, w - 4, 2, '#d9c094'); P(x + 2, cy + 2, w - 4, 9, ['#8a6a4a', '#6a5a4a', '#9a7a52', '#7a6a5a'][k % 4]); P(x + 2, cy + 2, w - 4, 1, '#5a4a3a');
  const G = (i, f) => { for (let q = 0; q < 6; q++) f(x + 5 + q * 7, q); };
  switch (tipo) {
    case 'frutta': G(0, (xx, q) => produce(xx, cy, 6, [0, 1, 3, 4, 0, 3][q])); for (let q = 0; q < 3; q++) produce(x + 8 + q * 12, cy - 7, 8, [1, 3, 0][q]); break;
    case 'verdura': G(0, (xx, q) => produce(xx, cy, 6, [2, 2, 5, 2, 3, 2][q])); for (let q = 0; q < 4; q++) { P(x + 8 + q * 10, cy - 8, 2, 6, '#3c9a3a'); P(x + 7 + q * 10, cy - 10, 4, 2, '#7ac143'); } break;
    case 'pesce': P(x + 4, cy - 2, w - 8, 2, '#e8f4fa'); G(0, (xx, q) => { P(xx, cy - 4, 6, 2, q % 2 ? '#9ab0c0' : '#c86a5a'); P(xx + 5, cy - 5, 2, 1, '#9ab0c0'); }); P(x + 10, cy - 8, 28, 2, '#e8f4fa'); break;
    case 'carne': for (let q = 0; q < 5; q++) { P(x + 8 + q * 8, top + 8, 1, 3, '#888'); P(x + 6 + q * 8, top + 11, 5, 7, '#b0303a'); P(x + 7 + q * 8, top + 12, 2, 5, '#e8a0a0'); } G(0, (xx, q) => P(xx, cy - 2, 5, 2, '#c84a4a')); break;
    case 'salumi': for (let q = 0; q < 4; q++) { P(x + 9 + q * 10, top + 8, 1, 3, '#888'); P(x + 7 + q * 10, top + 11, 5, 9, '#a5452b'); P(x + 8 + q * 10, top + 18, 3, 3, '#e8d8b8'); } disc(x + 14, cy - 3, 3, '#f0b0b0'); disc(x + 26, cy - 3, 3, '#c86a5a'); disc(x + 38, cy - 3, 3, '#f0b0b0'); break;
    case 'formaggi': for (let q = 0; q < 3; q++) { P(x + 6 + q * 14, cy - 6, 11, 6, '#e8c070'); P(x + 6 + q * 14, cy - 6, 11, 1, '#c99a40'); P(x + 6 + q * 14, cy - 2, 11, 1, '#c99a40'); } P(x + 8, cy - 12, 10, 6, '#e8c070'); P(x + 13, cy - 12, 5, 6, '#f2dca0'); break;
    case 'pane': G(0, (xx, q) => { P(xx, cy - 3, 6, 3, q % 2 ? '#d09a50' : '#b8783a'); P(xx + 1, cy - 4, 4, 1, '#e8b870'); }); for (let q = 0; q < 6; q++) P(x + 6 + q * 7, cy - 10, 2, 7, '#c88a40'); break;
    case 'fiori': for (let q = 0; q < 6; q++) { P(x + 5 + q * 7, cy - 6, 5, 6, '#7a8a9a'); for (let f = 0; f < 3; f++) P(x + 5 + q * 7 + f * 2, cy - 9 - (f % 2) * 2, 2, 2, ['#e8402a', '#ffd21f', '#ff8ae6', '#ffffff', '#b03aff', '#ff8f1e'][(q + f) % 6]); P(x + 6 + q * 7, cy - 7, 3, 1, '#3c9a3a'); } break;
    case 'aceto': for (let q = 0; q < 8; q++) { P(x + 5 + q * 5, cy - 6, 3, 6, '#1a0c0a'); P(x + 5 + q * 5, cy - 7, 3, 1, q % 2 ? '#c8a04a' : '#c0392b'); P(x + 5 + q * 5, cy - 4, 3, 2, '#efe2c0'); } barrel(x + 40, cy - 14, 5, '#6e3e1e', ''); break;
    case 'pasta': for (let q = 0; q < 4; q++) { P(x + 5 + q * 10, cy - 2, 9, 2, '#d8c8a8'); for (let f = 0; f < 4; f++) P(x + 6 + q * 10 + f * 2, cy - 4, 1, 2, '#f2d48a'); } P(x + 10, cy - 10, 28, 1, '#f2d48a'); break;
    case 'spezie': G(0, (xx, q) => { P(xx, cy - 5, 6, 5, '#e2d2a8'); P(xx + 1, cy - 6, 4, 2, ['#d42a1c', '#ffd21f', '#8a4a1a', '#3c7a3a', '#ff8a1e', '#c99a40'][q]); }); break;
    case 'olive': G(0, (xx, q) => { P(xx, cy - 6, 5, 6, '#d8e8e0'); P(xx + 1, cy - 4, 3, 3, q % 2 ? '#3a4a1a' : '#6a7a2a'); P(xx + 1, cy - 7, 3, 1, '#c8a04a'); }); break;
    case 'caffe': P(x + 6, cy - 8, 10, 8, '#b8b8c0'); P(x + 8, cy - 10, 6, 2, '#3a3a3a'); for (let q = 0; q < 4; q++) { P(x + 22 + q * 6, cy - 2, 4, 2, '#ffffff'); P(x + 23 + q * 6, cy - 2, 2, 1, '#5a3a20'); } break;
    case 'vino': for (let q = 0; q < 8; q++) { P(x + 5 + q * 5, cy - 8, 2, 8, q % 3 ? '#2a1a2a' : '#3a6a3a'); P(x + 5 + q * 5, cy - 9, 2, 1, '#c8a04a'); } P(x + 6, top + 10, 38, 1, '#6a4a2a'); break;
  }
  // cassette davanti al banco
  for (let q = 0; q < 2; q++) { const bx = x + 4 + q * 30 + (k % 2) * 6; P(bx, GY - 5, 12, 5, '#b5853a'); P(bx, GY - 3, 12, 1, '#8a6a2a'); produce(bx + 1, GY - 5, 10, (k + q * 2) % 6); }
}
// --- fuori dal Mercato Albinelli (dalla foto): il Bar Schiavelli all'angolo, poi la lunga cancellata in ghisa nera con
// i fregi a volute, le punte a giglio e i pilastrini col cappello ad arco; dietro, le porte a vetri e le tettoie grigie
// col frontone e lo stemma. Biciclette appoggiate al cancello.
function barSchiavelli() {
  // fuori, all'ingresso del mercato (dalla foto): il Bar Schiavelli con l'insegna rossa, la tenda e gli ombrelloni bordeaux,
  // i tavolini all'aperto, la lavagnetta, i vasi, poi il cancello in ferro battuto e le bici
  {
    const wall = '#ead8a0', wall2 = '#dcc68a', bord = '#7a1c22';
    P(0, GY - 156, 150, 156, wall); P(0, GY - 160, 154, 5, '#f4ead0'); P(0, GY - 155, 154, 1, '#c8b47a');
    for (const wx of [24, 76, 120]) { P(wx, GY - 140, 14, 22, '#5a4a3a'); P(wx - 4, GY - 140, 4, 22, '#8a6a3a'); P(wx + 14, GY - 140, 4, 22, '#8a6a3a'); P(wx - 2, GY - 118, 18, 2, '#f4ead0'); }
    P(0, GY - 112, 150, 3, '#f4ead0'); P(146, GY - 156, 4, 156, wall2);
    // insegna rossa
    P(12, GY - 104, 96, 15, '#f2e6c8'); P(13, GY - 103, 94, 13, '#b8231c'); text('BAR SCHIAVELLI', 60, GY - 101, { c: '#ffffff', o: null });
    // lampione in ferro battuto a braccio
    P(112, GY - 118, 16, 1, '#1a1a1a'); P(127, GY - 118, 1, 4, '#1a1a1a'); P(124, GY - 114, 7, 7, '#1a1a1a'); P(125, GY - 113, 5, 5, '#ffe8a0'); for (let q = 0; q < 4; q++) P(114 + q * 3, GY - 120 + (q % 2), 2, 1, '#1a1a1a');
    // porta e finestre con le inferriate al piano terra
    P(14, GY - 60, 26, 60, '#3a2a20'); P(16, GY - 58, 22, 30, '#6a5a48'); P(26, GY - 58, 1, 58, '#2a1a10');
    for (const wx of [86, 118]) { P(wx, GY - 66, 22, 50, '#2a2a2a'); for (let q = 0; q < 22; q += 3) P(wx + q, GY - 66, 1, 50, '#5a5a5a'); P(wx, GY - 50, 22, 1, '#5a5a5a'); P(wx - 2, GY - 16, 26, 2, '#f4ead0'); }
    // tenda bordeaux con la balza
    for (let y = 0; y < 14; y++) P(6 - Math.round(y * 0.3), GY - 78 + y, 74 + Math.round(y * 0.6), 1, y % 4 === 0 ? '#5a1218' : bord);
    for (let i = 0; i < 78; i += 6) { P(2 + i, GY - 64, 5, 3, bord); P(3 + i, GY - 61, 3, 1, '#5a1218'); }
    // ombrelloni chiusi
    for (const ux of [58, 136]) { P(ux, GY - 66, 1, 66, '#3a2a20'); for (let y = 0; y < 44; y++) { const hw = Math.round(Math.sin(Math.PI * Math.min(1, y / 38)) * 3) + (y > 30 ? 0 : 1); P(ux - hw, GY - 70 + y, hw * 2 + 1, 1, y % 5 === 0 ? '#5a1218' : bord); } P(ux - 1, GY - 72, 3, 2, '#3a2a20'); }
    // tavolini in ferro con le sedie pieghevoli e la gente seduta
    for (const tx of [40, 84, 112]) { P(tx - 5, GY - 13, 11, 2, '#4a4a4a'); P(tx, GY - 11, 1, 11, '#3a3a3a'); P(tx - 3, GY - 1, 7, 1, '#3a3a3a'); P(tx - 2, GY - 16, 2, 3, 'rgba(230,240,245,0.8)'); P(tx - 2, GY - 15, 2, 2, '#f2c040'); }
    seated(30, 1, '#2f6e8e'); seated(50, -1, '#2f6e8e'); seated(74, 1, '#2f6e8e'); seated(94, -1, '#2f6e8e'); seated(122, -1, '#2f6e8e');
    // lavagnetta con il menù e i vasi
    P(2, GY - 30, 14, 30, '#7a4a24'); P(4, GY - 28, 10, 18, '#1a1a1a'); for (let q = 0; q < 5; q++) P(5, GY - 26 + q * 3, 4 + (q * 3) % 5, 1, '#e8e8e8'); P(3, GY - 8, 1, 8, '#7a4a24'); P(14, GY - 8, 1, 8, '#7a4a24');
    for (const [vx, r] of [[66, 7], [146, 8]]) { P(vx - 5, GY - 9, 10, 9, '#b5603d'); P(vx - 6, GY - 10, 12, 2, '#c8704a'); disc(vx, GY - 14, r, '#3f7a35'); disc(vx - 2, GY - 16, r - 3, '#5d9d45'); }
    // cancello del mercato: pilastri e inferriata nera con le punte
    for (const gx of [156, 206]) { P(gx, GY - 70, 8, 70, '#d8cfb8'); P(gx - 1, GY - 72, 10, 3, '#efe6d2'); P(gx + 1, GY - 76, 6, 4, '#c8bfa8'); }
    for (let i = 164; i < 206; i += 3) { P(i, GY - 56, 1, 56, '#1a1a1a'); P(i, GY - 58, 1, 2, '#3a3a3a'); }
    P(164, GY - 50, 42, 1, '#1a1a1a'); P(164, GY - 16, 42, 1, '#1a1a1a'); for (let i = 166; i < 206; i += 8) disc(i + 2, GY - 33, 2, '#1a1a1a');
    // bici parcheggiate davanti al cancello
    X.drawImage(BIKES[0][0], 170, GY - 16); X.drawImage(BIKES[2][0], 186, GY - 16);
    for (const px of [100, 144]) person(px, GY, '#2f6e8e');
  }
}
function albinelliGate(x0, x1) {
  const ir = '#1a1a1a', irL = '#3a3a3a', g = '#9aa8b0', gD = '#6a7880';
  // tettoie grigie del mercato dietro la cancellata, con il frontone e lo stemma tondo
  P(x0, GY - 116, x1 - x0, 30, '#a8acae'); for (let i = x0; i < x1; i += 6) P(i, GY - 116, 1, 30, '#989c9e'); P(x0, GY - 118, x1 - x0, 3, '#c8ccce');
  const pc = Math.round((x0 + x1) / 2) + 40;
  for (let i = 0; i <= 90; i++) { const h = Math.round(26 - Math.abs(i - 45) * 26 / 45); P(pc - 45 + i, GY - 118 - h, 1, h, '#b8bcbe'); P(pc - 45 + i, GY - 120 - h, 1, 2, '#d8dcde'); }
  disc(pc, GY - 128, 6, '#d8dcde'); disc(pc, GY - 128, 4, '#a8acae'); P(pc - 1, GY - 131, 2, 6, '#8a8e90');
  // dentro: porte a vetri con i riflessi e i banchi in penombra
  P(x0, GY - 86, x1 - x0, 86, '#3a3e40');
  for (let i = x0 + 4; i < x1; i += 44) { P(i, GY - 80, 36, 80, g); P(i, GY - 80, 36, 1, '#c8d4da'); P(i + 18, GY - 80, 1, 80, gD); for (let q = 0; q < 3; q++) P(i + 4 + q * 9, GY - 74 + q * 6, 6, 20, 'rgba(255,255,255,0.18)'); P(i + 4, GY - 30, 28, 10, '#c8a060'); for (let q = 0; q < 5; q++) disc(i + 8 + q * 5, GY - 31, 2, ['#e8402a', '#ffd21f', '#3c9a3a', '#ff8a1e', '#c060a0'][q]); }
  // cancellata: sbarre, fascia alta a volute, punte a giglio, pilastrini col cappello ad arco
  for (let i = x0; i < x1; i += 3) { P(i, GY - 70, 1, 70, ir); P(i + 1, GY - 70, 1, 70, 'rgba(255,255,255,0.05)'); }
  P(x0, GY - 70, x1 - x0, 2, ir); P(x0, GY - 40, x1 - x0, 1, ir); P(x0, GY - 8, x1 - x0, 2, ir);
  P(x0, GY - 86, x1 - x0, 2, ir); P(x0, GY - 72, x1 - x0, 2, ir);
  for (let i = x0 + 4; i < x1 - 4; i += 9) { disc(i, GY - 79, 3, ir); disc(i, GY - 79, 2, 'rgba(0,0,0,0)'); P(i - 1, GY - 80, 2, 2, '#4a4e50'); P(i + 3, GY - 77, 2, 2, ir); }
  for (let i = x0 + 2; i < x1; i += 6) { P(i, GY - 92, 1, 6, ir); P(i - 1, GY - 90, 3, 1, ir); P(i, GY - 94, 1, 2, irL); }
  for (let i = x0 + 6; i < x1; i += 30) { P(i, GY - 96, 1, 4, ir); P(i - 2, GY - 95, 5, 1, ir); }
  for (let px = x0; px <= x1; px += 90) {
    P(px - 3, GY - 100, 7, 100, ir); P(px - 3, GY - 100, 1, 100, irL); for (let y = GY - 96; y < GY - 4; y += 8) { disc(px, y, 2, irL); P(px, y, 1, 1, ir); }
    for (let i = -6; i <= 6; i++) { const h = Math.round(Math.sqrt(36 - i * i) * 0.8); P(px + i, GY - 104 - h, 1, 3, ir); } P(px - 7, GY - 102, 15, 2, ir); P(px - 1, GY - 112, 3, 3, irL);
  }
}

// --- Piazza XX Settembre (dalle foto): palazzi alti a cinque piani gialli, ocra, rossi e salmone con le persiane grigio-azzurre,
// i negozi sotto le tende bordeaux, la punta della Ghirlandina che spunta dietro i tetti, la fontanella del putto in bronzo
// sulla colonna di pietra e i tavolini dei locali con la gente che mangia.
function xxHouse(x, w, h, col, shut, r) {
  const top = GY - h, dk = shadeC(col, -0.18), lt = mix(col, '#ffffff', 0.2);
  P(x, top, w, h, col); P(x, top, 2, h, lt); P(x + w - 2, top, 2, h, dk);
  P(x - 1, top - 4, w + 2, 4, '#f2e8d0'); P(x - 1, top, w + 2, 1, dk); for (let i = 0; i < w; i += 4) P(x + i, top - 2, 2, 1, '#d8c8a8');
  P(x - 2, top - 9, w + 4, 5, '#9a4a32'); for (let i = 0; i < w + 4; i += 3) P(x - 2 + i, top - 9, 1, 4, '#7a3a24');
  for (let k = 0; k < 2; k++) { const cx = x + 10 + Math.floor(r() * (w - 24)); P(cx, top - 20, 7, 11, '#b85a3a'); P(cx - 1, top - 22, 9, 2, '#7a3a24'); }
  const nw = Math.max(2, Math.floor((w - 6) / 22)), sp = (w - nw * 10) / (nw + 1);
  for (let fy = top + 12; fy < GY - 64; fy += 30) for (let k = 0; k < nw; k++) {
    const wx = Math.round(x + sp + k * (10 + sp));
    P(wx - 1, fy - 3, 12, 2, lt); P(wx, fy, 10, 18, '#3a3442');
    P(wx - 4, fy, 4, 18, shut); P(wx + 10, fy, 4, 18, shut); for (let y = fy + 1; y < fy + 18; y += 2) { P(wx - 4, y, 4, 1, shadeC(shut, -0.2)); P(wx + 10, y, 4, 1, shadeC(shut, -0.2)); }
    if (r() < 0.25) { P(wx, fy, 10, 18, shut); for (let y = fy + 1; y < fy + 18; y += 2) P(wx, y, 10, 1, shadeC(shut, -0.2)); }
    P(wx - 1, fy + 18, 12, 2, lt);
  }
  if (r() < 0.4) { const lx = x + Math.round(w / 2); P(lx - 2, GY - 76, 1, 6, '#1a1a1a'); P(lx - 2, GY - 76, 6, 1, '#1a1a1a'); P(lx + 3, GY - 76, 3, 5, '#1a1a1a'); P(lx + 4, GY - 74, 1, 2, '#ffe8a0'); }
  // piano terra: negozi con le serrande e le tende bordeaux
  P(x, GY - 58, w, 58, mix(col, '#d8c8a8', 0.3)); P(x, GY - 60, w, 2, lt);
  for (let k = 0; k < Math.max(1, Math.floor(w / 36)); k++) {
    const sx = x + 4 + k * 36, sw = 30; if (sx + sw > x + w - 2) break;
    P(sx, GY - 44, sw, 44, r() < 0.4 ? '#c8c4bc' : '#3a3e44'); if (r() < 0.5) for (let y = GY - 42; y < GY; y += 2) P(sx, y, sw, 1, '#b0aca4'); else { P(sx + 2, GY - 40, sw - 4, 28, '#ffe0a8'); P(sx + 2, GY - 12, sw - 4, 12, '#5a4a3a'); }
    for (let j = 0; j < 9; j++) P(sx - 2 - Math.round(j * 0.3), GY - 56 + j, sw + 4 + Math.round(j * 0.6), 1, j % 3 === 0 ? '#5a1218' : '#7a1c22');
    for (let i = 0; i < sw + 6; i += 5) P(sx - 4 + i, GY - 47, 4, 2, '#7a1c22');
  }
}
function putto(cx) {
  // vasca tonda bassa, colonna di pietra, putto in bronzo che gioca
  const st = '#d8ccb4', stL = '#ece4d2', stD = '#a8a090', bz = '#5a5446', bzL = '#7e7664', bzD = '#3a362c';
  for (let j = 0; j < 7; j++) { const hw = 26 - Math.round(Math.abs(j - 3) * 0.8); P(cx - hw, GY - 7 + j, hw * 2, 1, j === 0 ? stL : j < 3 ? st : stD); }
  P(cx - 22, GY - 6, 44, 2, '#5b8fb4'); P(cx - 18, GY - 6, 8, 1, '#a8d8ee');
  P(cx - 6, GY - 10, 12, 4, stD); P(cx - 5, GY - 42, 10, 32, st); P(cx - 5, GY - 42, 2, 32, stL); P(cx + 3, GY - 42, 2, 32, stD); P(cx - 5, GY - 20, 10, 10, '#b8b0a0');
  P(cx - 6, GY - 44, 12, 2, stL);
  P(cx - 3, GY - 50, 6, 6, bz); P(cx - 3, GY - 50, 2, 6, bzL); P(cx - 4, GY - 46, 3, 3, bz); P(cx + 2, GY - 47, 3, 4, bzD);
  disc(cx, GY - 53, 3, bz); disc(cx - 1, GY - 54, 1, bzL); P(cx - 2, GY - 57, 4, 2, bzD);
  P(cx - 5, GY - 56, 2, 6, bz); P(cx - 6, GY - 58, 3, 3, bzL); P(cx + 3, GY - 55, 2, 5, bz); P(cx + 4, GY - 58, 3, 3, bzD);
  P(cx + 4, GY - 46, 4, 2, bzD);   // la papera/il pesce tra le gambe
  P(cx - 1, GY - 12, 3, 2, bzD);
}
const XX_TABLES = [236, 272, 308, 690, 726, 836];
export function drawXXDiners(off) {
  // a tavola: due per tavolino, mangiano (forchetta su e giù), bevono e chiacchierano; piatti e calici sul tavolo
  const t = performance.now() / 1000, L = 1000, s0 = -(((off % L) + L) % L), c0 = Math.floor(off / L);
  for (let base = Math.floor(s0), j = 0; base < W; base += L, j++) {
    const cyc = c0 + j, hh = n => hash32(cyc * 733 + n);
    XX_TABLES.forEach((tx0, ti) => {
      const tx = base + tx0; if (tx < -30 || tx > W + 30) return;
      P(tx - 4, GY - 14, 3, 1, '#ffffff'); P(tx + 2, GY - 14, 3, 1, '#ffffff'); P(tx - 3, GY - 15, 1, 1, ['#e8a040', '#c8302a', '#3c9a3a'][ti % 3]); P(tx + 3, GY - 15, 1, 1, ['#f2d48a', '#8a3a24', '#e8402a'][ti % 3]);
      P(tx, GY - 17, 1, 3, 'rgba(230,235,240,0.85)'); P(tx, GY - 16, 1, 1, ti % 2 ? '#7a1c22' : '#f2c84a');
      [[tx - 9, 1], [tx + 9, -1]].forEach(([sx, dir], si) => {
        const n = ti * 10 + si, sk = SKINS[Math.floor(hh(n + 4) * 4)];
        seatedRaw(sx, dir, FOLK_SH[Math.floor(hh(n + 1) * FOLK_SH.length)], HAIRS[Math.floor(hh(n + 3) * 5)], sk, 0, '#3a3a3a');
        const f = Math.floor(t * 2 + n * 0.7) % 4;
        if (f === 0 || f === 2) { P(sx + dir * 2, GY - 19 + (f === 0 ? 0 : 2), 1, 3, sk); P(sx + dir * 3, GY - 20 + (f === 0 ? 0 : 2), 1, 1, '#c8ccd0'); }
        else if (f === 3 && hh(n + 5) < 0.5) { P(sx + dir * 3, GY - 22, 2, 3, 'rgba(230,235,240,0.9)'); P(sx + dir * 3, GY - 21, 2, 1, '#7a1c22'); }
      });
    });
    // cameriere tra i tavoli
    const wx = Math.round(base + 230 + ((t * 10) % 90)); if (wx > -10 && wx < W + 10) { walker16(wx, GY - 1, '#f2f2ee', SKINS[1], HAIRS[1], t, 0, '#1a1a1a'); P(wx - 1, GY - 7, 5, 3, '#1a1a1a'); P(wx + 4, GY - 15, 7, 1, '#c8ccd0'); P(wx + 5, GY - 17, 3, 2, '#f2d48a'); }
  }
  // l'acqua della fontanella che esce dal pesce del putto
  const fx = Math.round(470 - (((off % L) + L) % L)); for (const bx of [fx, fx + L, fx - L]) { if (bx < -40 || bx > W + 40) continue; for (let k = 0; k < 6; k++) { const ph = (t * 1.6 + k / 6) % 1; P(Math.round(bx + 8 + ph * 8), Math.round(GY - 45 + ph * ph * 38), 1, 2, 'rgba(200,232,255,0.85)'); } }
}

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaTettiMercatoEPiazzaXx() {
  Z.tettiFar = zoneStrip(700, L => tettiLontani(L));
  Z.tettiBack = zoneStrip(1200, L => tettiVicini(L));
  for (const [k, rows] of Object.entries(PIGEON_ROWS)) for (const fl of [0, 1]) {
    const [c, x] = mk(10, 7);
    rows.forEach((row, y) => [...row].forEach((ch, i) => { if (ch !== '.') { x.fillStyle = PIGEON_COL[ch]; x.fillRect(fl ? 9 - i : i, y, 1, 1); } }));
    PIGEON[k + fl] = c;
  }
  PIGEON_SPOTS = [[96, GY - 13, 0], [106, GY - 13, 1], [228, GY - 13, 0], [252, GY - 36, 1], [298, GY - 13, 1], [310, GY - 13, 0], [384, GY - 48, 0], [476, GY - 36, 0], [538, GY - 13, 1], [604, GY - 13, 0]];
  Z.tettiFront = zoneStrip(640, L => {
    for (let i = 0; i < L; i += 4) { P(i, GY - 12, 3, 12, i % 8 ? '#c96a45' : '#b5502f'); P(i + 3, GY - 12, 1, 12, '#9a4228'); }
    P(0, GY - 13, L, 1, '#e08a62');
    for (const cx of [60, 250, 470]) { P(cx, GY - 34, 10, 22, '#9b4128'); P(cx - 2, GY - 36, 14, 3, '#6e2c1b'); P(cx + 2, GY - 34, 1, 22, '#b5502f'); }
    for (const ax of [150, 380, 560]) { P(ax, GY - 50, 1, 38, '#555'); for (let k = 0; k < 4; k++) P(ax - 8 + k, GY - 48 + k * 4, 17 - k * 2, 1, '#555'); }
    P(420, GY - 20, 8, 6, '#2a2a2a'); P(426, GY - 23, 3, 3, '#2a2a2a'); P(421, GY - 14, 1, 2, '#2a2a2a'); P(419, GY - 18, 2, 1, '#2a2a2a');
  });
  // --- Via Cesare Battisti: ombrelli colorati appesi e Ghirlandina sullo sfondo ---
  Z.battFar = zoneStrip(700, L => {
    const r = rng(301);
    let x = 0;
    while (x < L - 10) {
      const w = 20 + Math.floor(r() * 26), h = 70 + Math.floor(r() * 40);
      const pal = HPAL[Math.floor(r() * 6)].map(c => mix(c, '#c4d0e4', 0.5));
      roofHouse(x, w, h, pal, r);
      x += w;
    }
    X.globalCompositeOperation = 'source-atop'; X.fillStyle = 'rgba(196,208,228,0.18)'; X.fillRect(0, 0, L, GY); X.globalCompositeOperation = 'source-over';
  });
  Z.battBack = zoneStrip(1000, L => { const r = rng(302); streetOf(L, r, ['door', 'shop', 'door'], { h0: 140, hr: 40, balconi: 0.6, flags: 0.15 });
    for (let i = 60; i < L; i += 200) { P(i, GY - 150, 10, 2, '#2a2a2a'); P(i + 8, GY - 148, 1, 6, '#2a2a2a'); P(i + 5, GY - 142, 7, 8, '#2a2a2a'); P(i + 6, GY - 141, 5, 5, '#ffe08a'); }
  });
  { const r = rng(303), cols = ['#e8405a', '#ff8fb0', '#8e44ad', '#f5d142', '#3fa9f5', '#ffffff', '#3c9a4a', '#ff8a1e', '#1f4f9e', '#c0392b'];
    for (let k = 0; k < 56; k++) UMBRELLAS.push({ x: k * 11 + Math.floor(r() * 6), y: 24 + (k % 5) * 22 + Math.floor(r() * 8), c: cols[Math.floor(r() * cols.length)], ph: r() * 6, w: 15 + Math.floor(r() * 7) }); }
  Z.battFront = zoneStrip(600, L => {
    for (let k = 0; k < 5; k++) { const y = 22 + k * 22; for (let x = 0; x < L; x++) P(x, y + Math.round(Math.sin(x / L * Math.PI * 4 + k) * 3), 1, 1, 'rgba(40,40,40,0.45)'); }
    for (let i = 40; i < L; i += 150) { P(i, GY - 26, 18, 10, '#2a2a2a'); X.drawImage(BIKE_PARKED, i + 30, GY - 16); P(i + 70, GY - 18, 8, 18, '#b5573a'); disc(i + 74, GY - 24, 7, '#3f7a35'); }
  });
  Z.albOutBack = zoneStrip(1000, L => {
    const r = rng(3301);
    // case dietro: rosa salmone con le persiane bianche e una color crema
    closeHouse(0, 150, 200, HPAL[4], r, 'door', {});
    closeHouse(150, 72, 178, HPAL[0], r, 'door', {});
    barSchiavelli();
    closeHouse(220, 120, 190, HPAL[5], r, 'door', {});
    closeHouse(340, 160, 205, HPAL[4], r, 'shop', {});
    closeHouse(500, 150, 185, HPAL[5], r, 'door', {});
    closeHouse(650, 140, 200, HPAL[2], r, 'portico', {});
    closeHouse(790, 210, 195, HPAL[1], r, 'door', {});
    // il pilastro d'angolo in pietra e la cancellata lunga
    P(222, GY - 110, 14, 110, '#e2d6b8'); P(222, GY - 110, 3, 110, '#f2e8d0'); P(233, GY - 110, 3, 110, '#c8bc9e'); for (let y = GY - 104; y < GY; y += 14) P(222, y, 14, 1, '#c8bc9e'); P(220, GY - 114, 18, 4, '#f2e8d0');
    P(224, GY - 70, 10, 14, '#e8e8e8'); P(225, GY - 69, 8, 12, '#5a6a7a');
    albinelliGate(238, 980);
    // biciclette appoggiate al cancello
    for (const [bx, k] of [[250, 0], [268, 1], [320, 2], [440, 0], [458, 3], [600, 1], [720, 2], [738, 0], [880, 3]]) X.drawImage(BIKES[k % BIKES.length][0], bx, GY - 16);
  });
  Z.albOutFront = zoneStrip(600, L => {
    lampPost(80, 52); lampPost(380, 52);
    const sh = ['#c0392b', '#2f6e8e', '#3c7a3a', '#f5d142', '#8e44ad'];
    for (const [px, k] of [[140, 0], [150, 1], [300, 2], [460, 3], [520, 4]]) person(px, GY, sh[k]);
    for (let k = 0; k < 3; k++) { const cx = 220 + k * 12; P(cx, GY - 6, 10, 6, '#b5853a'); produce(cx + 1, GY - 6, 8, k + 1); }
  });
  Z.xxBack = zoneStrip(1000, L => {
    const r = rng(2009);
    // la Ghirlandina che spunta dietro i tetti (solo la punta)
    X.save(); X.beginPath(); X.rect(0, 0, L, GY - 190); X.clip(); bigTower(470, 1.4); X.restore();
    // a sinistra il palazzo moderno in mattoni a vista, poi la fila di case colorate
    P(0, GY - 130, 120, 130, '#b8865a'); for (let y = GY - 128; y < GY; y += 3) P(0, y, 120, 1, '#a87a50'); P(0, GY - 134, 122, 4, '#9a4a32');
    for (let f = 0; f < 4; f++) for (let k = 0; k < 6; k++) { P(6 + k * 19, GY - 120 + f * 28, 12, 16, '#4a5058'); P(6 + k * 19, GY - 120 + f * 28, 12, 1, '#d8d0c0'); }
    P(70, GY - 30, 40, 30, '#e2e6e8'); P(72, GY - 28, 36, 26, 'rgba(160,190,210,0.6)');
    const row = [[120, 110, 186, '#e8b44a', '#c8c8c0'], [230, 90, 196, '#e0a440', '#c8ccd0'], [320, 96, 214, '#c89a38', '#8a9aa8'], [416, 104, 222, '#d8604a', '#8aa8b0'], [520, 150, 240, '#e89a6a', '#8a98a8'], [670, 120, 220, '#e8b44a', '#a8b0b8'], [790, 100, 205, '#d8604a', '#8a98a8'], [890, 110, 230, '#e89a6a', '#9aa8b0']];
    for (const [x, w, h, c, sh] of row) xxHouse(x, w, h, c, sh, r);
    // balconcino in pietra traforata
    P(560, GY - 150, 34, 10, '#e8dcc0'); for (let i = 0; i < 34; i += 3) P(561 + i, GY - 148, 1, 6, '#b8a888'); P(558, GY - 140, 38, 3, '#d8ccb0');
    // dehors con gli ombrelloni chiusi bordeaux e le fioriere
    for (const ux of [250, 290, 700]) { P(ux, GY - 44, 1, 44, '#3a2a20'); for (let y = 0; y < 30; y++) { const hw = Math.round(Math.sin(Math.PI * Math.min(1, y / 26)) * 3) + 1; P(ux - hw, GY - 48 + y, hw * 2 + 1, 1, y % 5 === 0 ? '#5a1218' : '#8a1c22'); } }
    for (const vx of [200, 380, 640, 860]) { P(vx - 5, GY - 10, 10, 10, '#4a4a4a'); disc(vx, GY - 15, 6, '#3f7a35'); disc(vx - 2, GY - 17, 3, '#5d9d45'); }
    // tavolini con la gente che mangia (le persone sedute si animano nel livello)
    for (const tx of [236, 272, 308, 690, 726, 836]) { P(tx - 6, GY - 13, 13, 2, '#f2f0ea'); P(tx - 6, GY - 11, 13, 1, '#d8d4cc'); P(tx, GY - 11, 1, 11, '#3a3a3a'); P(tx - 3, GY - 1, 7, 1, '#3a3a3a'); }
    putto(470);
    // dissuasore con la catena
    for (const bx of [140, 960]) { P(bx, GY - 14, 3, 14, '#2a2a2a'); disc(bx + 1, GY - 15, 2, '#2a2a2a'); }
  });
  Z.xxFront = zoneStrip(600, L => {
    // in primo piano altri tavolini, i dissuasori con la catena e qualcuno che passa
    for (const tx of [90, 130, 400]) { P(tx - 7, GY - 14, 15, 2, '#f2f0ea'); P(tx, GY - 12, 1, 12, '#3a3a3a'); P(tx - 3, GY - 1, 7, 1, '#3a3a3a'); P(tx - 4, GY - 15, 3, 1, '#ffffff'); P(tx + 2, GY - 15, 3, 1, '#ffffff'); seated(tx - 10, 1, '#2f6e8e'); seated(tx + 10, -1, '#c0392b'); }
    for (const [x0, x1] of [[200, 300], [480, 580]]) { for (const bx of [x0, x1]) { P(bx, GY - 18, 4, 18, '#2a2a2a'); disc(bx + 2, GY - 19, 3, '#2a2a2a'); } for (let i = 0; i < x1 - x0; i += 3) { const yy = GY - 14 + Math.round(Math.sin((i / (x1 - x0)) * Math.PI) * 5); P(x0 + 4 + i, yy, 2, 1, '#3a3a3a'); } }
    lampPost(330, 52); person(250, GY, '#e67e22'); person(520, GY, '#3c7a3a');
  });
  Z.albBack = zoneStrip(1200, L => {
    // dentro il mercato (dalla foto): soffitto bianco a doghe, capriate e travi reticolari in ferro grigio-verde,
    // lucernario centrale, cappe di aerazione appese, lampade lunghe, file di banchi con le cassette a gradoni
    const steel = '#3e4a48', steelL = '#5e6c6a', steelD = '#2a3432';
    P(0, 0, L, GY, '#e6e2d8');
    // Sopra il tetto ribassato si vedono le facciate esterne del centro di Modena.
    P(0, 0, L, 156, '#9fc9e5');
    const ext = rng(3302), colori = ['#e5b36d','#d98c68','#e8c98f','#c98768','#e4d7b8','#d9a47a'];
    let ex = 0;
    while (ex < L) {
      const ew = 36 + Math.floor(ext() * 46), eh = 42 + Math.floor(ext() * 42), ey = 150 - eh;
      const ec = colori[Math.floor(ext() * colori.length)], trim = shadeC(ec, -0.2);
      P(ex, ey, ew, eh, ec); P(ex, ey, ew, 3, trim); P(ex, ey, 2, eh, mix(ec, '#ffffff', 0.22));
      P(ex - 2, ey - 4, ew + 4, 4, '#8e5541');
      for (let wy = ey + 9; wy < 145; wy += 18) for (let wx = ex + 7; wx < ex + ew - 6; wx += 15) {
        P(wx, wy, 7, 10, '#435568'); P(wx - 2, wy, 2, 10, trim); P(wx + 7, wy, 2, 10, trim); P(wx, wy + 10, 7, 1, '#f1e2c7');
      }
      ex += ew + 3;
    }
    P(0, 149, L, 3, '#7a8a72');
    // parete di fondo bassa: sopra rimane visibile il profilo delle case esterne.
    P(0, GY - 60, L, 60, '#d8d0c2'); P(0, GY - 62, L, 2, '#3e4a48'); P(0, GY - 14, L, 14, '#c8bfae');
    // Copertura ancora più bassa: lucernario, capriate, travi e lampade scendono di 94 pixel.
    X.save(); X.translate(0, 134);
    // lucernario in alto con i vetri e i montanti
    P(0, 0, L, 22, '#cfe2ec'); for (let i = 0; i < L; i += 8) P(i, 0, 1, 22, steelL); P(0, 10, L, 1, steelL); P(0, 22, L, 3, steel); P(0, 25, L, 1, steelD);
    // capriate: le falde che scendono ai lati di ogni campata, con i tiranti
    for (let i = 0; i < L; i += 120) {
      for (let q = 0; q < 60; q++) { P(i + q, 26 + Math.round(q * 0.9), 2, 2, steel); P(i + 119 - q, 26 + Math.round(q * 0.9), 2, 2, steel); }
      P(i + 4, 60, 112, 2, steelD); for (let q = 0; q < 6; q++) P(i + 10 + q * 18, 30 + Math.round(Math.min(q, 5 - q) * 6), 1, 30, steelL);
    }
    // trave reticolare longitudinale
    const gy0 = 82, gy1 = 96;
    P(0, gy0, L, 3, steel); P(0, gy1, L, 3, steel); for (let i = 0; i < L; i += 12) for (let q = 0; q < 12; q++) { P(i + q, gy0 + 3 + Math.round(q * 11 / 12), 1, 1, steel); P(i + 12 - q, gy0 + 3 + Math.round(q * 11 / 12), 1, 1, steelD); }
    P(0, gy0, L, 1, steelL);
    // cappe di aerazione appese
    for (let i = 60; i < L; i += 240) { P(i + 7, 62, 2, 18, steelD); for (let j = 0; j < 16; j++) P(i - j / 2 | 0, 80 + j, 16 + j, 1, j % 3 === 0 ? '#9aa2a8' : '#b8c0c4'); P(i - 8, 96, 32, 3, '#8a9298'); for (let q = 0; q < 6; q++) P(i - 6 + q * 5, 98, 3, 2, '#5a6268'); }
    // colonne in ghisa con le mensole a ventaglio
    for (let i = 0; i < L; i += 120) {
      P(i - 3, gy0, 7, GY - gy0, steel); P(i - 3, gy0, 2, GY - gy0, steelL); P(i + 3, gy0, 1, GY - gy0, steelD);
      for (let q = 0; q < 20; q++) { P(i - 4 - q, gy1 + 3 + q, 1, 1, steel); P(i + 4 + q, gy1 + 3 + q, 1, 1, steel); P(i - 4 - q, gy1 + 3, 1, 1, steelD); P(i + 4 + q, gy1 + 3, 1, 1, steelD); }
      for (let q = 0; q < 3; q++) { P(i - 8 - q * 5, gy1 + 4, 1, 4 + q * 5, steel); P(i + 8 + q * 5, gy1 + 4, 1, 4 + q * 5, steel); }
      P(i - 5, GY - 6, 11, 6, steelD);
    }
    // lampade lunghe sopra i banchi
    for (let i = 30; i < L; i += 60) { P(i, gy1 + 3, 1, 5, '#2a2a2a'); P(i - 6, gy1 + 8, 13, 3, steelD); P(i - 5, gy1 + 11, 11, 1, '#fff2c0'); X.fillStyle = 'rgba(255,240,200,0.10)'; for (let q = 0; q < 8; q++) X.fillRect(i - 5 - q, gy1 + 12 + q * 3, 11 + q * 2, 3); }
    X.restore();
    // insegna e orologio sopra la fontana (appesi alla trave, più in basso)
    disc(610, gy1 + 22 + 134, 7, steel); disc(610, gy1 + 22 + 134, 5, '#f8f2e2'); P(610, gy1 + 19 + 134, 1, 3, '#2a2a2a'); P(610, gy1 + 22 + 134, 3, 1, '#2a2a2a'); P(609, gy1 + 134, 2, 15, steelD);
    P(560, gy0 - 14 + 134, 100, 11, steel); P(561, gy0 - 13 + 134, 98, 9, '#f8f2e2'); text('MERCATO ALBINELLI', 610, gy0 - 12 + 134, { c: steel, o: null });
    // fila di banchi tutti diversi, con la fontana al centro; davanti a frutta e verdura le cassette a gradoni
    let k = 0;
    for (let x = 10; x < L - 54; x += 56) {
      if (x > 540 && x < 680) continue;
      const kk = k % ALB_STALLS.length; albStall(x, kk);
      if (ALB_STALLS[kk][2] === 'frutta' || ALB_STALLS[kk][2] === 'verdura') for (let t = 0; t < 2; t++) for (let q = 0; q < 3; q++) { const bx = x + 6 + q * 14, by = GY - 18 - t * 5; P(bx, by, 12, 5, '#c8a060'); P(bx, by + 3, 12, 1, '#8a6a2a'); produce(bx + 1, by, 10, (q + t + kk) % 6); }
      if (ALB_STALLS[kk][2] === 'fiori') for (let q = 0; q < 3; q++) { const px = x + 8 + q * 16; P(px, GY - 10, 8, 10, '#b5603d'); for (let l = 0; l < 6; l++) { const ang = -1.4 + l * 0.55; for (let u = 0; u < 10; u++) P(Math.round(px + 4 + Math.sin(ang) * u), Math.round(GY - 12 - Math.cos(ang) * u * 1.4), 2, 1, l % 2 ? '#2f7a3a' : '#3c9a3a'); } disc(px + 1, GY - 22, 2, '#d42a2a'); disc(px + 7, GY - 20, 2, '#e8402a'); P(px + 4, GY - 28, 1, 6, '#ffd21f'); }
      k++;
    }
    // fontana con la statua della fanciulla col cesto (a grandezza naturale)
    const fx = 610;
    P(fx - 26, GY - 10, 52, 10, '#d8ccb4'); P(fx - 27, GY - 11, 54, 2, '#efe5d2'); P(fx - 23, GY - 9, 46, 4, '#5b9fc4'); P(fx - 18, GY - 8, 8, 1, '#a8d8ee');
    P(fx - 5, GY - 26, 10, 16, '#d8ccb4'); P(fx - 6, GY - 27, 12, 2, '#efe5d2');
    for (const d of [-1, 1]) for (let q = 0; q < 5; q++) P(fx + d * (6 + q * 2), GY - 22 + Math.round(q * q * 0.5), 1, 1, '#a8d8ee');
    const br = '#6b4a2a', brL = '#8a6a3a';
    P(fx - 2, GY - 32, 5, 5, br); P(fx - 2, GY - 38, 5, 6, br); P(fx - 1, GY - 38, 1, 6, brL); P(fx - 1, GY - 41, 3, 3, br); P(fx + 2, GY - 40, 1, 4, br);
    P(fx, GY - 45, 6, 3, '#4a3018'); P(fx + 1, GY - 46, 1, 1, '#c98a1a'); P(fx + 3, GY - 46, 1, 1, '#8a3a24');
  });
  Z.albFront = zoneStrip(700, L => {
    // in primo piano: carrelli, ceste e cassette
    for (let k = 0; k < 5; k++) { const cx = 40 + k * 140; P(cx, GY - 6, 14, 6, '#b5853a'); P(cx, GY - 4, 14, 1, '#8a6a2a'); produce(cx + 1, GY - 6, 12, (k + 3) % 6); }
    for (const cx of [100, 380, 600]) { P(cx, GY - 9, 10, 6, '#9aa0a8'); P(cx + 9, GY - 13, 1, 5, '#5a5a5a'); disc(cx + 2, GY - 2, 1, '#2a2a2a'); disc(cx + 8, GY - 2, 1, '#2a2a2a'); produce(cx + 1, GY - 9, 8, 2); }
  });
}
