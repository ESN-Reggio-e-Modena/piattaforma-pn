// Teatro Storchi, Teatro Comunale, opera e Largo Garibaldi con la fontana.

import { disc, GY, mix, P, rng, text, textW, W, X } from "./00-fondamenta.js";
import { HPAL } from "./02-sfondo-cielo-e-citta.js";
import { snowCap, zoneStrip } from "./03-sfondo-teatro-e-terreno.js";
import { bigTree, catenary, closeHouse, lampPost, person, seated, streetOf } from "./04-rasterizzazione-e-duomo.js";
import { Z } from "./05-scene-palazzina-e-museo.js";
import { gariExtra, VIALI_LOCALI } from "./07-scene-savage-e-plenaria.js";
import { kiosk, monumentoCaduti, VIALI_MON } from "./13-albinelli-pomposa-e-viali.js";
import { HAIRS } from "./15-acetaia.js";
import { viaProspettiva } from "./20-musei-e-via-battisti.js";

// --- dentro il Teatro Storchi: l'orchestra nel golfo mistico davanti al palco ---
export function drawOrchestraStorchi(off) {
  const t = performance.now() / 1000, L = 960, s0 = Math.floor(-(((off % L) + L) % L));
  for (let base = s0; base < W + 60; base += L) {
    const sx = base + STORCHI_STAGE, sw = STORCHI_SW; if (sx > W + 20 || sx + sw < -20) continue;
    const cx = sx + sw / 2;
    // il fascio di luce sul palco e la pedana per la fila di dietro
    X.fillStyle = 'rgba(255,245,210,0.08)'; for (let q = 0; q < 30; q++) X.fillRect(cx - 4 - q * 3, 100 + q * 5, 8 + q * 6, 5);
    P(cx - 58, GY - 38, 116, 26, '#4a2e1c'); P(cx - 58, GY - 38, 116, 1, '#7a5232'); P(cx - 54, GY - 48, 108, 10, '#3a2418'); P(cx - 54, GY - 48, 108, 1, '#6a4a2a'); for (let q = cx - 54; q < cx + 56; q += 12) P(q, GY - 36, 1, 24, '#3a2418');
    const musicisti = [];
    for (let k = 0; k < 18; k++) { const x = Math.round(cx - 46 + k * 5.4); if (k % 2 === 0 && Math.abs(x - cx) < 8) continue; musicisti.push([x, k]); }   // orchestra raccolta: due file strette
    for (const [x, k] of musicisti) {
      const yb = k % 2 ? GY - 47 : GY - 37;
      const strum = ['violino', 'flauto', 'violino', 'clarinetto', 'viola', 'tromba', 'violino', 'arpa', 'violoncello', 'timpani', 'violino', 'tromba', 'viola', 'flauto', 'violoncello', 'clarinetto', 'violino', 'violoncello'][k];
      P(x + 4, yb - 18, 1, 6, '#2a2a2a'); P(x + 2, yb - 20, 5, 3, '#f4ead8'); P(x + 2, yb - 20, 5, 1, '#fff2c0');   // leggio con la lucina
      P(x - 1, yb - 12, 5, 8, '#141414'); P(x, yb - 15, 3, 3, ['#e8b98f', '#c9946a', '#f2c9a0', '#8a5a3a'][k % 4]); P(x, yb - 16, 3, 1, HAIRS[k % 5]);
      const m = Math.sin(t * 6 + k) > 0 ? 1 : 0;
      if (strum === 'violino' || strum === 'viola') { P(x + 2, yb - 13, 3, 2, '#8a4a1a'); P(x - 3 + m * 2, yb - 15 + m, 6, 1, '#d8c8a0'); }
      else if (strum === 'violoncello') { P(x + 4, yb - 12, 3, 8, '#8a4a1a'); P(x + 5, yb - 16, 1, 4, '#3a2418'); P(x + 1 + m * 2, yb - 9, 6, 1, '#d8c8a0'); }
      else if (strum === 'flauto' || strum === 'clarinetto') P(x + 2, yb - 14, 6, 1, strum === 'flauto' ? '#d8d8e0' : '#1a1a1a');
      else if (strum === 'tromba') { P(x + 2, yb - 14, 5, 1, '#e8c040'); P(x + 6, yb - 15, 2, 3, '#e8c040'); }
      else if (strum === 'arpa') { for (let y = 0; y < 14; y++) P(x + 4 + Math.round(y * 0.3), yb - 18 + y, 1, 1, '#d8b45a'); P(x + 4, yb - 18, 5, 1, '#d8b45a'); for (let q = 0; q < 3; q++) P(x + 5 + q, yb - 17 + q, 1, 10 - q * 2, '#f4ead8'); }
      else if (strum === 'timpani') { disc(x + 5, yb - 8, 4, '#b8703a'); P(x + 1, yb - 11, 9, 1, '#e8dcc0'); P(x + 2 + m * 3, yb - 14 + m * 2, 1, 3, '#5a3a1e'); }
    }
    // il direttore sul podio, di spalle, con la bacchetta che segna il tempo
    const b = Math.sin(t * 4.2), bx = Math.round(cx), yb = GY - 34;
    P(bx - 4, yb - 6, 9, 6, '#5a3a24'); P(bx - 2, yb - 19, 6, 13, '#0e0e0e'); P(bx - 1, yb - 23, 4, 4, '#e8b98f'); P(bx - 1, yb - 24, 4, 2, '#d8d8d8');
    P(bx + 4, yb - 18 - Math.round(b * 2), 3, 1, '#0e0e0e'); P(bx + 7, yb - 21 - Math.round(b * 4), 1, 4, '#ffffff');
    P(bx - 5, yb - 17 + Math.round(b), 3, 1, '#0e0e0e');
    // le note che salgono dal golfo
    for (let n = 0; n < 6; n++) { const u = (t * 0.25 + n / 6) % 1, nx = Math.round(cx - 45 + n * 18 + Math.sin(t * 2 + n) * 4), ny = Math.round(GY - 56 - u * 60); X.globalAlpha = (1 - u) * 0.9; P(nx, ny, 2, 2, '#f8d860'); P(nx + 1, ny - 4, 1, 4, '#f8d860'); P(nx + 2, ny - 4, 2, 1, '#f8d860'); X.globalAlpha = 1; }
  }
}
// --- Largo Garibaldi: la via in prospettiva mobile, come via Battisti ---
let GARI_PERSP;
export function drawGariPersp(off) { viaProspettiva(off, GARI_PERSP); }
export function drawOpera(off) {
  const t = performance.now() / 1000, L = 960, s0 = -(((off % L) + L) % L);
  for (let base = Math.floor(s0); base < W; base += L) {
    const cx = base + 690; if (cx < -60 || cx > W + 60) continue;
    const yb = GY - 46, sw = Math.round(Math.sin(t * 1.5) * 1.5), f = Math.sin(t * 3) > 0;
    // soprano con l'abito lungo e il tenore (alti come tutte le altre persone, 16 px)
    for (let j = 0; j < 8; j++) P(cx - 2 - Math.floor(j / 3) + sw, yb - j - 1, 5 + Math.floor(j / 3) * 2, 1, '#7a1a6a');
    P(cx - 1 + sw, yb - 12, 5, 4, '#7a1a6a'); P(cx + sw, yb - 15, 3, 3, '#f0c8a0'); P(cx - 1 + sw, yb - 16, 5, 2, '#3a2418');
    P(cx + 4 + sw, yb - 12 - (f ? 3 : 0), 1, 4, '#f0c8a0'); P(cx - 2 + sw, yb - 11, 1, 4, '#f0c8a0');
    const tx = cx + 20;
    P(tx, yb - 5, 1, 5, '#1a1a1a'); P(tx + 2, yb - 5, 1, 5, '#1a1a1a'); P(tx - 1, yb - 12, 5, 7, '#1a1a1a'); P(tx + 1, yb - 12, 1, 4, '#ffffff');
    P(tx, yb - 15, 3, 3, '#e8b98f'); P(tx, yb - 16, 3, 1, '#1a1a1a'); P(tx - 2, yb - 11 - (f ? 0 : 2), 1, 3, '#e8b98f'); P(tx + 4, yb - 11 - (f ? 2 : 0), 1, 3, '#e8b98f');
    for (let n = 0; n < 3; n++) { const u = (t * 0.5 + n / 3) % 1, nx = Math.round(cx + 10 + Math.sin(u * 8 + n) * 8), ny = Math.round(yb - 22 - u * 40); P(nx, ny, 2, 2, '#ffe36b'); P(nx + 1, ny - 4, 1, 4, '#ffe36b'); }
  }
}
// --- Teatro Storchi (dalla foto): palazzo neoclassico giallo con cornici arancio, due ali avanzate con il timpano,
// loggia centrale arretrata a due ordini di colonne con le balaustre traforate, attico con le persiane e tetto a padiglione.
// Nessuna scritta sulla facciata. Volumi in tre quarti: la loggia è in ombra e si vedono i risvolti delle ali.
function storchiFacade(x0) {
  const Wl = '#f1d798', Wh = '#f8e6b4', Ws = '#d9b876', Wb = '#dcbd80', Wbs = '#bf9c5e';
  const O = '#e0995e', Oh = '#f2b47c', Od = '#b8703e', glass = '#2e3440', gl = '#6a7a8a', shut = '#5a3422', door = '#4a2a1c';
  const w = 264, wing = 66, lx0 = x0 + wing, lw = w - 2 * wing;
  const yMid = GY - 74, yTop = GY - 150, yAtt = GY - 184;
  X.fillStyle = 'rgba(0,0,0,0.18)'; X.fillRect(x0 - 8, GY - 3, w + 16, 3);
  // tetto a padiglione dietro l'attico (tegole viste dall'alto)
  for (let j = 0; j < 16; j++) { const ins = j * 3; P(lx0 - 8 + ins, yAtt - 6 - j, lw + 16 - ins * 2, 1, j % 3 === 0 ? '#5a4840' : '#6e5a52'); }
  for (let i = lx0; i < lx0 + lw; i += 6) P(i, yAtt - 6, 1, 4, '#4a3a34');
  // attico arretrato con le finestre e le persiane marroni
  P(lx0 - 4, yAtt, lw + 8, yTop - yAtt, Wl); P(lx0 - 4, yAtt, 3, yTop - yAtt, Wh); P(lx0 + lw + 1, yAtt, 3, yTop - yAtt, Ws);
  P(lx0 - 7, yAtt - 6, lw + 14, 5, O); P(lx0 - 7, yAtt - 6, lw + 14, 1, Oh); P(lx0 - 4, yAtt - 1, lw + 8, 2, Ws);
  for (let k = 0; k < 8; k++) {
    const wx = lx0 + 6 + k * 16, small = k === 0 || k === 7;
    P(wx - 1, yAtt + 8, 12, 2, O); P(wx, yAtt + 10, 10, 10, O);
    if (small) { P(wx + 2, yAtt + 12, 6, 6, shut); for (let y = yAtt + 13; y < yAtt + 18; y += 2) P(wx + 2, y, 6, 1, '#3a2014'); }
    else { P(wx + 2, yAtt + 12, 6, 8, glass); P(wx + 4, yAtt + 12, 1, 8, Wh); P(wx - 2, yAtt + 11, 3, 10, shut); P(wx + 9, yAtt + 11, 3, 10, shut); for (let y = yAtt + 12; y < yAtt + 21; y += 2) { P(wx - 2, y, 3, 1, '#3a2014'); P(wx + 9, y, 3, 1, '#3a2014'); } }
  }
  // ali laterali avanzate con il timpano (cornice a dentelli) e il risvolto in ombra verso la loggia
  for (const [ax, inner] of [[x0, 1], [x0 + w - wing, -1]]) {
    P(ax, yTop, wing, GY - yTop, Wl); P(ax, yTop, 2, GY - yTop, Wh); P(ax + wing - 2, yTop, 2, GY - yTop, Ws);
    if (inner < 0) for (let i = 1; i <= 5; i++) P(ax - i, yTop + 2 + Math.round(i / 2), 1, GY - yTop - 2, i < 3 ? Ws : Wbs);
    // timpano
    const pc = ax + wing / 2;
    for (let i = 0; i <= wing + 6; i++) { const h = Math.round(22 - Math.abs(i - (wing + 6) / 2) * 22 / ((wing + 6) / 2)); P(ax - 3 + i, yTop - h - 3, 1, 3, O); P(ax - 3 + i, yTop - h - 4, 1, 1, Oh); if (i > 4 && i < wing + 2 && h > 3) { P(ax - 3 + i, yTop - h, 1, h, i < (wing + 6) / 2 ? Wl : Ws); if (i % 3 === 0) P(ax - 3 + i, yTop - h, 1, 2, Od); } }
    for (let i = 0; i < 10; i++) P(pc - 10 + i * 2, yTop - 1 - 2, 1, 2, Od);
    // cornicione e fasce marcapiano arancio con l'ombra sotto
    for (const [y, hh] of [[yTop, 6], [GY - 112, 3], [yMid, 6], [GY - 4, 4]]) { P(ax - 2, y, wing + 4, hh, O); P(ax - 2, y, wing + 4, 1, Oh); P(ax, y + hh, wing, 1, Ws); }
    for (let i = ax; i < ax + wing; i += 3) P(i, yTop + 3, 1, 2, Od);
    // finestre: architrave aggettante, cornice arancio, vetro scuro con il riflesso; al piano terra le grate
    for (const fx of [ax + 12, ax + wing - 26]) {
      for (const [fy, fh, grate] of [[GY - 108, 26, 0], [GY - 60, 28, 1]]) {
        P(fx - 3, fy - 5, 20, 3, O); P(fx - 3, fy - 5, 20, 1, Oh); P(fx - 2, fy - 2, 18, 1, Ws);
        P(fx - 1, fy, 16, fh, O); P(fx + 2, fy + 2, 10, fh - 4, glass); P(fx + 2, fy + 2, 2, fh - 4, '#1e222a'); P(fx + 9, fy + 3, 1, fh - 8, gl);
        P(fx + 6, fy + 2, 1, fh - 4, '#eae2d0'); P(fx + 2, fy + 10, 10, 1, '#eae2d0');
        if (grate) for (let q = 0; q < 4; q++) { P(fx + 3 + q * 3, fy + 2, 1, fh - 4, '#1a1a1a'); }
        P(fx - 2, fy + fh, 18, 2, O);
      }
    }
  }
  // loggia arretrata: fondo in ombra, porte e finestre, poi le colonne in luce con l'ombra portata
  P(lx0, yTop, lw, GY - yTop, Wb);
  X.fillStyle = 'rgba(80,50,20,0.22)'; X.fillRect(lx0, yTop + 6, lw, 6); X.fillRect(lx0, yMid + 6, lw, 6);
  for (let k = 0; k < 6; k++) { // piano nobile
    const wx = lx0 + 6 + k * 22; P(wx - 2, GY - 126, 16, 3, O); P(wx - 1, GY - 123, 14, 30, O); P(wx + 2, GY - 121, 8, 27, glass); P(wx + 5, GY - 121, 1, 27, '#eae2d0'); P(wx + 2, GY - 112, 8, 1, '#eae2d0'); P(wx + 8, GY - 120, 1, 22, gl);
  }
  for (let k = 0; k < 5; k++) { // piano terra: tre porte e due finestre con la grata
    const wx = lx0 + 10 + k * 26, isDoor = k % 2 === 0;
    P(wx - 3, GY - 56, 22, 3, O); P(wx - 2, GY - 53, 20, 53, O);
    if (isDoor) { P(wx + 1, GY - 50, 14, 50, door); P(wx + 8, GY - 50, 1, 50, '#2a160e'); for (const yy of [GY - 46, GY - 28]) { P(wx + 2, yy, 5, 12, '#5a3626'); P(wx + 9, yy, 5, 12, '#5a3626'); } P(wx + 6, GY - 26, 1, 2, '#c8a050'); P(wx + 10, GY - 26, 1, 2, '#c8a050'); }
    else { P(wx + 2, GY - 46, 12, 30, glass); for (let q = 0; q < 4; q++) P(wx + 3 + q * 3, GY - 46, 1, 30, '#1a1a1a'); P(wx + 2, GY - 34, 12, 1, '#1a1a1a'); P(wx + 1, GY - 16, 14, 2, O); }
  }
  // lanterne appese sotto il portico
  for (const lxx of [lx0 + 34, lx0 + 68, lx0 + 102]) { P(lxx, yMid + 7, 1, 6, '#2a2a2a'); disc(lxx, yMid + 15, 2, '#f2e2a8'); P(lxx - 1, yMid + 13, 3, 1, '#8a6a3a'); }
  // trabeazioni con fregio a triglifi e balaustre traforate
  P(lx0, yTop, lw, 6, O); P(lx0, yTop, lw, 1, Oh); for (let i = lx0; i < lx0 + lw; i += 3) P(i, yTop + 3, 1, 2, Od);
  P(lx0, yMid, lw, 7, O); P(lx0, yMid, lw, 1, Oh); for (let i = lx0 + 2; i < lx0 + lw; i += 8) { P(i, yMid + 2, 1, 4, Od); P(i + 2, yMid + 2, 1, 4, Od); }
  const balustrade = (y, h) => {
    P(lx0 - 2, y, lw + 4, 2, O); P(lx0 - 2, y, lw + 4, 1, Oh); P(lx0, y + h - 2, lw, 2, O);
    for (let i = lx0 + 1; i < lx0 + lw - 1; i++) for (let yy = y + 2; yy < y + h - 2; yy++) if ((i + yy) % 4 === 0 || (i - yy) % 4 === 0) P(i, yy, 1, 1, O); else P(i, yy, 1, 1, '#a07040');
    for (let i = lx0; i <= lx0 + lw; i += 22) P(i - 2, y, 5, h, O);
  };
  balustrade(yMid - 10, 10);       // davanti al piano nobile
  balustrade(yTop - 10, 10);       // sul terrazzo dell'attico
  // colonne doriche (terra) e ioniche (piano nobile), con il fusto tondo e l'ombra sul fondo
  for (let k = 0; k < 6; k++) {
    const cx = lx0 + 4 + k * 24 + (k > 2 ? 4 : 0);
    for (const [y0, y1, ionic] of [[yMid + 7, GY - 4, 0], [yTop + 6, yMid - 10, 1]]) {
      X.fillStyle = 'rgba(80,50,20,0.25)'; X.fillRect(cx + 7, y0 + 4, 4, y1 - y0 - 4);
      P(cx, y0, 7, y1 - y0, O); P(cx, y0, 2, y1 - y0, Oh); P(cx + 5, y0, 2, y1 - y0, Od);
      P(cx - 1, y0, 9, 3, ionic ? Oh : O); if (ionic) { P(cx - 2, y0 + 1, 2, 2, Od); P(cx + 7, y0 + 1, 2, 2, Od); }
      P(cx - 1, y1 - 2, 9, 2, Od);
    }
  }
  // gradini davanti alle porte
  for (let j = 0; j < 3; j++) P(lx0 + 4 - j * 2, GY - 3 + j, lw - 8 + j * 4, 1, j % 2 ? '#c8c0b0' : '#d8d0c0');
  // pluviali e lampione a parete
  for (const px of [lx0 - 2, lx0 + lw + 1]) P(px, yTop + 6, 1, GY - yTop - 10, '#7a6a5a');
}

// --- Dentro il Teatro Storchi (dalla foto): sala a ferro di cavallo color crema e oro, tre ordini di palchi
// con i tendaggi rosso mattone a festoni, cupola dipinta di cielo con le figure, lampade a globo, orologio sul boccascena.
const STORCHI_STAGE = 560, STORCHI_SW = 260;
function drawStorchiPlay(off) {
  // in scena: due attori in costume nel cono di luce del seguipersona
  const t = performance.now() / 1000, L = 960, s0 = -(((off % L) + L) % L);
  for (let base = Math.floor(s0); base < W; base += L) {
    const cx = base + STORCHI_STAGE + STORCHI_SW / 2; if (cx < -80 || cx > W + 80) continue;
    const yb = GY - 12, step = Math.round(Math.sin(t * 0.7) * 10);
    X.fillStyle = 'rgba(255,245,210,0.13)'; for (let q = 0; q < 30; q++) X.fillRect(cx + step - 4 - q, 100 + q * 5, 8 + q * 2, 5);
    const a = cx - 16 + step, f = Math.sin(t * 2.4) > 0;
    P(a - 1, yb - 12, 6, 12, '#2a3a5a'); P(a - 2, yb - 13, 8, 2, '#c8a050'); P(a, yb - 16, 4, 4, '#e8b98f'); P(a, yb - 17, 4, 2, '#3a2418'); P(a + 5, yb - 12 - (f ? 3 : 0), 1, 5, '#e8b98f');
    const b = cx + 12 + step;
    for (let j = 0; j < 9; j++) P(b - 1 - Math.floor(j / 3), yb - j - 1, 6 + Math.floor(j / 3) * 2, 1, '#8a2a4a');
    P(b, yb - 13, 5, 4, '#8a2a4a'); P(b + 1, yb - 16, 3, 3, '#f0c8a0'); P(b, yb - 17, 5, 2, '#c99a50'); P(b - 2, yb - 12 + (f ? 0 : 2), 1, 4, '#f0c8a0');
  }
}

// --- Largo Garibaldi (dalla foto): la fontana dei due fiumi con il bronzo in cima, le aiuole di siepi,
// i palazzi color ocra e salmone e, in fondo a Corso Canalgrande, la Ghirlandina.
const GARI_FX = 465, GARI_FL = 640;
export function drawGariFountain(off) {
  // getti d'acqua: dalla mano del bronzo, dalla coppa nella vasca e dalla conchiglia
  const t = performance.now() / 1000, L = GARI_FL;
  for (const base of [0, L, -L]) {
    const x = Math.round(GARI_FX + base - (((off % L) + L) % L)); if (x < -80 || x > W + 80) continue;
    for (let k = 0; k < 10; k++) { const ph = (t * 1.3 + k / 10) % 1; P(Math.round(x - 6 - ph * 10), Math.round(GY - 106 + ph * ph * 34), 1, 2, 'rgba(210,236,255,0.85)'); }
    for (let k = 0; k < 16; k++) { const ph = (t * 1.6 + k / 16) % 1, sd = k % 2 ? 1 : -1; P(Math.round(x + sd * (25 + ph * 10)), Math.round(GY - 72 + ph * ph * 40), 1, 2, 'rgba(210,236,255,0.8)'); }
    for (let k = 0; k < 6; k++) { const ph = (t * 2 + k / 6) % 1; P(x, Math.round(GY - 44 + ph * 10), 1, 2, 'rgba(210,236,255,0.85)'); }
    for (let k = 0; k < 5; k++) { const ph = (t * 0.9 + k / 5) % 1; P(Math.round(x - 40 + ph * 80), GY - 32, 2, 1, 'rgba(255,255,255,0.7)'); }
  }
}

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaTeatriELargoGaribaldi() {
  GARI_PERSP = {
    L: 1000, v0: 330, v1: 600, hz: GY - 72, Z: 7, hL: 190, hR: 230, suolo: 'asfalto', extra: gariExtra,
    palL: [HPAL[2], HPAL[0], HPAL[4], HPAL[1]], palR: [HPAL[0], HPAL[3], HPAL[2], HPAL[5]],
    torre: { dx: -60, z: 6, s: 0.5 },
    fondo: (x0, x1, Z, yb) => { const w = x1 - x0; for (const [f, fw, h, c] of [[0, 0.28, 190, '#e2c08a'], [0.28, 0.22, 150, '#d89a7a'], [0.5, 0.26, 170, '#e8d0a0'], [0.76, 0.24, 185, '#d8a888']]) { const hh = h / Z; P(Math.round(x0 + w * f), Math.round(yb - hh), Math.ceil(w * fw), Math.ceil(hh), mix(c, '#c4d0e4', 0.5)); } }
  };
  Z.vialiPark = [0, 1, 2, 3].map(sIdx => { const c = zoneStrip(900, L => {
    const lawn = ['#79b85a', '#5f9a48', '#9a9a4a', '#e6edf3'][sIdx];
    P(0, GY - 34, L, 34, lawn); P(0, GY - 4, L, 4, '#b8b4aa'); P(0, GY - 4, L, 1, '#d8d4ca');
    P(0, GY - 20, L, 6, '#d8c8a0');
    for (const tx of [20, 230, 450, 670, 880]) bigTree(tx, 96, 26, sIdx, 0);
    const shirts = ['#c0392b', '#2f6e8e', '#f5d142', '#3c7a3a', '#8e44ad', '#ffffff', '#e67e22', '#1a1a1a'];
    const ks = [[40, 58, '#2a6a3a', '#ff3cc8'], [260, 62, '#7a2a2a', '#3cf0ff'], [480, 58, '#2a4a6a', '#ffe36b']];
    ks.forEach(([kx, kw, roof, nm], ki) => {
      kiosk(kx, kw, roof, nm); { const lab = VIALI_LOCALI[ki][2], lw = textW(lab, 1, false) + 8; P(kx + kw / 2 - lw / 2, GY - 58, lw, 11, '#1a1a1a'); P(kx + kw / 2 - lw / 2, GY - 58, lw, 1, nm); P(kx + kw / 2 - lw / 2, GY - 48, lw, 1, nm); text(lab, kx + kw / 2, GY - 56, { c: nm, o: null }); }
      // dehors: lucine tra i pali, tavolini con candela, gente seduta e in piedi
      P(kx + kw + 6, GY - 50, 2, 50, '#3a2e26'); P(kx + kw + 96, GY - 50, 2, 50, '#3a2e26');
      catenary(kx + kw / 2, kx + kw + 7, GY - 50, 6); catenary(kx + kw + 7, kx + kw + 97, GY - 50, 10);
      for (let t = 0; t < 4; t++) { const tx = kx + kw + 16 + t * 22;
        P(tx - 9, GY - 16, 20, 2, '#e8e2d2'); P(tx - 1, GY - 14, 2, 10, '#3a3a3a'); P(tx - 1, GY - 20, 2, 4, '#fff3c4'); P(tx + 5, GY - 20, 2, 4, '#ffcf3a');
        seated(tx - 8, 1, shirts[(kx + t) % 8]); seated(tx + 9, -1, shirts[(kx + t + 3) % 8]); }
      P(kx + kw + 106, GY - 34, 2, 30, '#5a5a5a'); P(kx + kw + 102, GY - 38, 10, 4, '#3a3a3a'); P(kx + kw + 103, GY - 34, 8, 2, '#ff8f6b');
      for (let j = 0; j < 4; j++) { const px = kx - 26 + j * 7 + (j > 1 ? kw + 114 : 0); person(px, GY - 4, shirts[(j + kx) % 8], j % 2 ? '#c9946a' : '#e8b98f'); P(px + 4, GY - 16, 1, 3, j % 2 ? '#ff8f6b' : '#ffcf3a'); }
    });
    for (let i = 140; i < L; i += 160) { if (Math.abs(i - VIALI_MON) < 90) continue; P(i, GY - 60, 2, 56, '#2f2a26'); disc(i + 1, GY - 63, 4, '#fff3c4'); P(i - 2, GY - 6, 6, 2, '#2f2a26'); }
    monumentoCaduti(VIALI_MON);
  }); if (sIdx === 3) snowCap(c, 2); return c; });
  // --- Dentro il Teatro Comunale: palchi dorati, platea rossa, lampadario e palcoscenico ---
  Z.teatroIn = zoneStrip(960, L => {
    P(0, 0, L, GY, '#4a1010');
    P(0, 0, L, 52, '#d9bf86'); for (let i = 0; i < L; i += 60) { P(i + 6, 8, 48, 34, '#e9d3a0'); P(i + 10, 12, 40, 26, ['#9ab8d0', '#c9a0a0', '#a8c49a'][(i / 60) % 3]); P(i + 6, 8, 48, 2, '#b8954a'); }
    P(0, 50, L, 4, '#b8954a');
    const gold = '#e2bf62', goldD = '#a8842e', cream = '#efe2c0';
    const heads = ['#e8b98f', '#c9946a', '#f0c8a0'], hair = ['#3a2418', '#1a1a1a', '#c99a50', '#8a8a8a'];
    for (let row = 0; row < 4; row++) {
      const y0 = 60 + row * 46;
      for (let x = 0; x < L; x += 30) {
        if (x >= 540 && x < 840) continue;
        P(x + 4, y0, 24, 34, '#2a0606'); P(x + 6, y0 + 4, 20, 2, '#5a1a12'); disc(x + 16, y0 + 8, 2, '#ffd98a');
        const k = (x / 30 + row * 3) % 5; if (k < 3) { const hx = x + 9 + k * 4; P(hx, y0 + 20, 5, 5, heads[k]); P(hx, y0 + 19, 5, 2, hair[(x + row) % 4]); P(hx - 1, y0 + 25, 7, 6, ['#1a1a1a', '#7a1a2a', '#2a3a5a'][k]); }
        P(x, y0 - 4, 4, 46, gold); P(x + 1, y0 - 4, 1, 46, '#f5dc8a');
      }
      P(0, y0 + 30, L, 10, cream); P(0, y0 + 30, L, 2, gold); P(0, y0 + 38, L, 2, goldD);
      for (let x = 2; x < L; x += 10) { P(x, y0 + 33, 6, 4, gold); P(x + 2, y0 + 34, 2, 2, cream); }
      P(0, y0 + 29, L, 1, '#8a1a1a');
    }
    // palcoscenico con boccascena dorato e sipario aperto
    const sx = 540, sw = 300;
    P(sx, 54, sw, GY - 54, '#1a0c08'); P(sx + 20, 80, sw - 40, GY - 100, '#f3d9a0');
    for (let i = 0; i < 6; i++) P(sx + 30 + i * 44, 110 + (i % 2) * 20, 30, GY - 130 - (i % 2) * 20, mix('#6a8a5a', '#f3d9a0', 0.4));
    P(sx + 20, GY - 46, sw - 40, 26, '#8a5a32'); for (let i = sx + 20; i < sx + sw - 20; i += 12) P(i, GY - 46, 1, 26, '#6a4224');
    for (const [cx, dir] of [[sx + 20, 1], [sx + sw - 20, -1]]) for (let j = 0; j < 44; j++) { const xx = dir > 0 ? cx + j : cx - j - 1; P(xx, 70, 1, GY - 90 - Math.round(j * j / 30), (j % 6 < 3) ? '#b0141c' : '#8a0e14'); }
    for (let i = sx + 20; i < sx + sw - 20; i++) { const yy = 70 + Math.round(10 + 8 * Math.sin((i - sx) / 18)); P(i, 70, 1, yy - 70, (i % 8 < 4) ? '#b0141c' : '#8a0e14'); P(i, yy, 1, 2, gold); }
    P(sx, 54, sw, 16, gold); P(sx, 54, 20, GY - 54, gold); P(sx + sw - 20, 54, 20, GY - 54, gold);
    for (let i = sx; i < sx + sw; i += 8) P(i + 2, 58, 4, 8, goldD); for (let y = 74; y < GY; y += 12) { P(sx + 6, y, 8, 6, goldD); P(sx + sw - 14, y, 8, 6, goldD); }
    disc(sx + sw / 2, 62, 7, cream); disc(sx + sw / 2, 62, 4, gold);
    // lampadario
    for (const lx of [240, 900]) { P(lx, 0, 1, 64, goldD); for (let k = 0; k < 3; k++) { const rr = 18 - k * 5; P(lx - rr, 64 + k * 7, rr * 2 + 1, 2, gold); for (let c = -rr; c <= rr; c += 5) { P(lx + c, 60 + k * 7, 1, 4, '#fff3c4'); P(lx + c, 58 + k * 7, 1, 2, '#ffe36b'); } } }
  });
  Z.teatroSeats = zoneStrip(600, L => {
    const heads = ['#e8b98f', '#c9946a', '#f0c8a0'], hair = ['#3a2418', '#1a1a1a', '#c99a50', '#8a8a8a', '#6b3a1e'];
    for (let row = 0; row < 3; row++) {
      const y = GY - 34 + row * 12;
      for (let x = (row % 2) * 7; x < L; x += 14) {
        if ((x + row * 40) % 200 < 18) continue;
        P(x, y, 12, 14, '#a8141c'); P(x, y, 12, 2, '#c8303a'); P(x + 1, y + 2, 1, 10, '#7a0e14');
        if ((x * 7 + row * 3) % 5 !== 0) { const k = (x + row) % 3; P(x + 3, y - 7, 6, 6, heads[k]); P(x + 3, y - 8, 6, 3, hair[(x / 7 + row) % 5]); }
      }
    }
    for (let x = 0; x < L; x += 200) P(x + 2, GY - 4, 3, 2, '#ffe36b');
  });
  Z.storchiBack = zoneStrip(1000, L => { const r = rng(712); streetOf(L, r, ['door', 'portico', 'shop'], { to: 360 }); storchiFacade(370); streetOf(L, r, ['shop', 'door'], { from: 640, flags: 0.2 }); });
  Z.storchiFront = zoneStrip(600, L => {
    // il giardino all'italiana davanti al teatro: siepi di bosso basse e qualche palla potata
    for (let x = 0; x < L; x++) { const y = GY - 8 + Math.round(Math.sin(x / 38) * 2); P(x, y, 1, GY - y, x % 7 === 0 ? '#3f7a35' : '#4f8a3f'); P(x, y, 1, 1, '#6aa84f'); }
    for (const bx of [120, 330, 520]) { disc(bx, GY - 12, 7, '#4f8a3f'); disc(bx - 2, GY - 14, 4, '#6aa84f'); }
    lampPost(60, 52); lampPost(400, 52);
    for (const [tx, h] of [[220, 70], [470, 64]]) { P(tx, GY - h + 20, 3, h - 20, '#5a4030'); for (let k = 0; k < 4; k++) disc(tx + 1 + [-8, 8, -3, 4][k], GY - h + [10, 8, 0, 18][k], 10, k % 2 ? '#4f8a3f' : '#3f7a35'); }
    // panchine con la gente seduta
    for (const bx of [150, 270]) { P(bx, GY - 10, 26, 2, '#4a6a3a'); P(bx, GY - 16, 26, 2, '#4a6a3a'); P(bx + 2, GY - 8, 2, 8, '#2a2a2a'); P(bx + 22, GY - 8, 2, 8, '#2a2a2a'); }
    const sh = ['#1a1a1a', '#7a1a2a', '#2a3a5a', '#5a3a6a', '#3c3c3c', '#b06a2a'];
    for (let k = 0; k < 3; k++) person(156 + k * 8, GY - 2, sh[k], k % 2 ? '#e8b98f' : '#c9946a');
    for (let k = 0; k < 4; k++) person(360 + k * 9, GY, sh[(k + 2) % 6]);
  });
  Z.storchiIn = zoneStrip(960, L => {
    const cream = '#efe2c0', creamD = '#d8c8a0', creamS = '#b8a47a', gold = '#d8b45a', goldD = '#a8843a', red = '#b8452a', redD = '#8a2e1a', redL = '#d0603a';
    // cupola dipinta: cielo con le nuvole, colonne in trompe-l'oeil, figure allegoriche, cassettoni al centro
    P(0, 0, L, 74, '#a8c4d8');
    for (let i = 0; i < 40; i++) { const cx = (i * 97) % L, cy = 10 + (i * 37) % 50; disc(cx, cy, 6 + (i % 3) * 2, '#c8dae6'); disc(cx + 5, cy - 2, 5, '#dce8f0'); }
    for (let x = 30; x < L; x += 120) { P(x, 8, 8, 60, '#e2d4b4'); P(x, 8, 2, 60, '#f2e8d0'); P(x + 6, 8, 2, 60, '#c4b08a'); P(x - 2, 6, 12, 3, '#d8c8a0'); P(x - 2, 66, 12, 3, '#d8c8a0'); }
    for (let x = 80; x < L; x += 120) { // figure in volo con i drappi
      const k = (x / 120) | 0, dr = ['#c86a5a', '#e8c070', '#7a9ac8'][k % 3];
      P(x, 30 + (k % 2) * 8, 12, 4, dr); P(x + 2, 26 + (k % 2) * 8, 4, 4, '#f0c8a8'); P(x + 10, 28 + (k % 2) * 8, 6, 2, '#f0c8a8'); P(x - 4, 34 + (k % 2) * 8, 6, 2, dr);
      disc(x + 22, 18 + (k % 3) * 6, 2, '#f0c8a8'); P(x + 20, 20 + (k % 3) * 6, 4, 3, '#f0d8c8'); P(x + 24, 19 + (k % 3) * 6, 3, 1, '#ffffff');
    }
    P(0, 66, L, 8, '#e8dcc0'); for (let x = 0; x < L; x += 4) P(x + 1, 68, 2, 5, '#c8b890'); P(0, 74, L, 3, goldD);
    // pareti rosate dietro i palchi e i tre ordini di palchi
    P(0, 77, L, GY - 77, '#c88a6a');
    const tiers = [[80, 40], [128, 40], [176, 40]];
    for (const [y0, h] of tiers) {
      for (let x = 0; x < L; x += 32) {
        if (x + 32 > STORCHI_STAGE - 20 && x < STORCHI_STAGE + STORCHI_SW + 20) continue;
        // vano del palco con la luce calda, la seggiola e il festone rosso con la frangia dorata
        P(x + 3, y0, 26, h - 10, '#7a3a26'); P(x + 5, y0 + 4, 22, h - 16, '#a8503a'); P(x + 6, y0 + 18, 4, 6, '#5a2a1a');
        for (let i = 0; i < 26; i++) { const sag = Math.round(5 * Math.sin((i / 26) * Math.PI)); P(x + 3 + i, y0, 1, 4 + sag, i % 4 < 2 ? red : redD); P(x + 3 + i, y0 + 4 + sag, 1, 1, gold); }
        P(x + 3, y0, 3, h - 14, red); P(x + 26, y0, 3, h - 14, red); P(x + 3, y0, 1, h - 14, redL);
        P(x + 15, y0 - 2, 2, 2, '#fffbe8'); X.fillStyle = 'rgba(255,240,200,0.18)'; X.fillRect(x + 11, y0, 10, 6);
        { const hs = ['#e8b98f', '#c9946a', '#f0c8a0'], hr = ['#3a2418', '#1a1a1a', '#c99a50', '#8a8a8a'], n = (x / 32 + y0) | 0;
          for (let q = 0; q < 3; q++) if ((n * 7 + q * 3) % 5 < 3) { const hx = x + 8 + q * 6; P(hx - 1, y0 + h - 18, 6, 6, ['#1a1a1a', '#7a1a2a', '#2a3a5a', '#f2f2ee'][(n + q) % 4]); P(hx, y0 + h - 23, 4, 5, hs[(n + q) % 3]); P(hx, y0 + h - 24, 4, 2, hr[(n * 3 + q) % 4]); } }
        // colonnina tra i palchi
        P(x, y0 - 2, 3, h, cream); P(x, y0 - 2, 1, h, '#fbf4e0'); P(x - 1, y0 - 3, 5, 2, gold);
      }
      // parapetto crema con i rilievi dorati, i medaglioni e l'ombra sotto (dà il volume dell'anello)
      const py = y0 + h - 12;
      P(0, py, L, 12, cream); P(0, py, L, 2, gold); P(0, py + 10, L, 2, goldD); X.fillStyle = 'rgba(60,20,10,0.25)'; X.fillRect(0, py + 12, L, 3);
      for (let x = 4; x < L; x += 8) { P(x, py + 4, 4, 1, gold); P(x + 1, py + 5, 1, 3, goldD); P(x + 3, py + 6, 2, 1, gold); }
      for (let x = 18; x < L; x += 64) { disc(x, py + 6, 3, gold); disc(x, py + 6, 2, creamD); }
      P(0, py + 2, L, 1, '#fbf4e0');
    }
    // platea: parete crema bassa con i palchi di pepiano
    P(0, GY - 44, L, 44, '#a85a3e'); P(0, GY - 22, L, 22, creamD); P(0, GY - 22, L, 2, gold); P(0, GY - 2, L, 2, creamS);
    // lampade a globo appese dalla cupola
    for (let lx = 60; lx < L; lx += 90) { const ly = 40 + ((lx / 90) % 3) * 14; P(lx, 0, 1, ly, '#6a6a6a'); disc(lx, ly + 4, 4, '#fffaf0'); disc(lx - 1, ly + 3, 2, '#ffffff'); X.fillStyle = 'rgba(255,250,230,0.12)'; X.fillRect(lx - 8, ly - 4, 17, 17); }
    // boccascena: cornice crema e oro con il fregio, orologio in alto, mantovana e sipario rossi, palco nero
    const sx = STORCHI_STAGE, sw = STORCHI_SW, top = 92;
    P(sx - 20, 74, sw + 40, GY - 74, cream); P(sx - 20, 74, 4, GY - 74, '#fbf4e0'); P(sx + sw + 16, 74, 4, GY - 74, creamS);
    for (let x = sx - 16; x < sx + sw + 16; x += 6) { P(x, 82, 4, 3, gold); P(x + 1, 86, 2, 2, goldD); }
    P(sx - 20, 80, sw + 40, 1, goldD); P(sx - 20, 89, sw + 40, 2, goldD);
    const cc = sx + sw / 2; P(cc - 16, 64, 32, 14, cream); for (let i = 0; i < 32; i++) { const hgt = Math.round(5 * Math.sin(i / 31 * Math.PI)); P(cc - 16 + i, 64 - hgt, 1, hgt, creamD); } disc(cc, 70, 6, '#f8f2e0'); disc(cc, 70, 6, goldD); disc(cc, 70, 5, '#fbf8ee'); P(cc, 66, 1, 4, '#2a2a2a'); P(cc, 70, 3, 1, '#2a2a2a');
    P(sx, top, sw, GY - top, '#0c0e18'); P(sx + 20, top + 40, sw - 40, GY - top - 50, '#141a2c'); P(sx + 20, GY - 12, sw - 40, 12, '#2a2a30');
    for (let i = 0; i < 4; i++) P(sx + 24, GY - 12 + i * 3, sw - 48, 1, '#3a3a40');
    for (const [cx0, dir] of [[sx, 1], [sx + sw, -1]]) for (let j = 0; j < 26; j++) { const xx = dir > 0 ? cx0 + j : cx0 - j - 1; P(xx, top, 1, GY - top - Math.round(j * j / 60), (j % 5 < 2) ? '#a8301c' : '#7a2010'); }
    for (let i = sx; i < sx + sw; i++) { const yy = top + 14 + Math.round(5 * Math.abs(Math.sin((i - sx) / 14))); P(i, top, 1, yy - top, (i % 6 < 3) ? '#a8301c' : '#7a2010'); P(i, yy, 1, 2, gold); }
    P(sx - 20, GY - 4, sw + 40, 4, creamS);
    // fari di scena sulle quinte
    for (const fx of [sx - 14, sx + sw + 8]) for (let k = 0; k < 4; k++) { P(fx, top + 10 + k * 24, 6, 5, '#1a1a1a'); P(fx + 1, top + 11 + k * 24, 3, 3, '#fff8e0'); }
  });
  Z.storchiSeats = zoneStrip(600, L => {
    // poltrone in velluto arancio-rosso con lo schienale tondo e i numeri dorati, pubblico seduto
    const heads = ['#e8b98f', '#c9946a', '#f0c8a0'], hair = ['#3a2418', '#1a1a1a', '#c99a50', '#8a8a8a', '#6b3a1e'];
    for (let row = 0; row < 3; row++) {
      const y = GY - 34 + row * 12;
      for (let x = (row % 2) * 7; x < L; x += 14) {
        if ((x + row * 60) % 240 < 16) continue;
        if ((x * 7 + row * 3) % 4 !== 0) { const k = (x + row) % 3; P(x + 3, y - 7, 6, 6, heads[k]); P(x + 3, y - 8, 6, 3, hair[(x / 7 + row) % 5]); }
        P(x, y + 2, 12, 12, '#c8502e'); for (let i = 0; i < 12; i++) { const hgt = Math.round(2 * Math.sin(i / 11 * Math.PI)); P(x + i, y + 2 - hgt, 1, hgt, '#c8502e'); }
        P(x + 1, y + 1, 2, 10, '#e07048'); P(x + 10, y + 2, 2, 11, '#8a3018'); P(x + 5, y + 6, 2, 1, '#e8c060');
      }
    }
  });
  Z.gariBack = zoneStrip(1000, L => {
    const r = rng(1859);
    streetOf(L, r, ['portico', 'door'], { to: 330, h0: 170, hr: 40 });
    // l'imbocco della via resta aperto: la via in prospettiva si disegna a ogni fotogramma (drawGariPersp)
    // a destra il palazzo alto ocra con tante finestre e l'edicola con la tenda rossa
    closeHouse(600, 120, 220, ['#e8b878', '#f2cc94', '#c8985a'], r, 'shop', {});
    P(640, GY - 26, 40, 26, '#5a6a5a'); P(636, GY - 32, 48, 7, '#b8302a'); for (let i = 636; i < 684; i += 6) P(i, GY - 26, 3, 2, '#b8302a'); P(644, GY - 22, 32, 18, '#e8d8b8'); for (let k = 0; k < 6; k++) P(646 + k * 5, GY - 20, 4, 6, ['#c84a3a', '#3a6aa8', '#e8c050'][k % 3]);
    streetOf(L, r, ['door', 'portico'], { from: 720 });
  });
  Z.gariFront = zoneStrip(GARI_FL, L => {
    // aiuole di bosso basse con il prato
    for (let x = 0; x < L; x++) { const y = GY - 10 + Math.round(Math.sin(x / 50) * 2); P(x, y, 1, GY - y, x % 6 === 0 ? '#2f6a2a' : '#3f7a35'); P(x, y, 1, 1, '#5d9d45'); }
    for (let x = 6; x < L; x += 23) P(x, GY - 3, 1, 1, '#f2d84a');
    disc(190, GY - 12, 7, '#3f7a35'); disc(188, GY - 14, 4, '#5d9d45');
    // la fontana: basamento a gradoni in pietra, vasca grande, conchiglia, fusto, coppa e il bronzo in cima
    const fx = GARI_FX, st = '#d8d0c0', stL = '#ece6da', stD = '#a8a090', stDD = '#8a8274';
    for (const [w, y, h] of [[124, GY - 8, 8], [112, GY - 14, 6], [100, GY - 20, 6]]) { P(fx - w / 2, y, w, h, st); P(fx - w / 2, y, w, 1, stL); P(fx + w / 2 - 6, y, 6, h, stD); P(fx - w / 2, y + h - 1, w, 1, stDD); }
    P(fx - 46, GY - 34, 92, 14, st); P(fx - 46, GY - 34, 92, 2, stL); P(fx - 46, GY - 22, 92, 2, stD); P(fx + 38, GY - 34, 8, 14, stD); P(fx - 44, GY - 32, 88, 1, '#6a9ab8');
    P(fx - 10, GY - 46, 20, 12, st); P(fx - 10, GY - 46, 3, 12, stL); P(fx + 6, GY - 46, 4, 12, stD);
    for (let i = 0; i < 12; i++) { const h = Math.round(5 * Math.sin(i / 11 * Math.PI)); P(fx - 6 + i, GY - 42 - h, 1, h + 4, i % 2 ? stL : st); } P(fx - 1, GY - 44, 2, 4, stD);
    P(fx - 4, GY - 64, 8, 18, st); P(fx - 4, GY - 64, 2, 18, stL); P(fx + 2, GY - 64, 2, 18, stD);
    for (let j = 0; j < 7; j++) { const hw = 26 - Math.round(j * j / 2.2); P(fx - hw, GY - 72 + j, hw * 2, 1, j === 0 ? stL : j < 3 ? st : stD); }
    P(fx - 25, GY - 72, 50, 1, '#6a9ab8');
    // il bronzo: figura in piedi con il braccio alzato, patina scura verdastra
    const bz = '#4a4a40', bzL = '#6a6a58', bzD = '#2e2e28';
    P(fx - 3, GY - 82, 3, 10, bz); P(fx + 1, GY - 82, 3, 10, bzD); P(fx - 3, GY - 94, 7, 12, bz); P(fx - 3, GY - 94, 2, 12, bzL); P(fx + 3, GY - 93, 1, 8, bzD);
    P(fx - 2, GY - 99, 5, 5, bz); P(fx - 2, GY - 99, 2, 2, bzL); P(fx - 5, GY - 104, 2, 11, bz); P(fx - 7, GY - 106, 5, 2, bzD); P(fx + 4, GY - 92, 5, 2, bz); P(fx + 8, GY - 91, 2, 4, bzD);
    // il secondo bronzo seduto sul bordo della coppa
    P(fx + 12, GY - 80, 8, 6, bz); P(fx + 14, GY - 86, 4, 6, bz); P(fx + 14, GY - 89, 4, 3, bzL); P(fx + 18, GY - 78, 6, 2, bzD);
    // lampioni, gente e una bici appoggiata
    lampPost(70, 52); lampPost(520, 52);
    const sh = ['#2a3a5a', '#7a1a2a', '#3c3c3c', '#b06a2a', '#3a6a4a'];
    for (let k = 0; k < 3; k++) person(400 + k * 10, GY, sh[k], k % 2 ? '#e8b98f' : '#c9946a');
    person(110, GY, sh[3]); person(470, GY, sh[4]);
    P(560, GY - 8, 14, 1, '#2a2a2a'); disc(562, GY - 5, 4, '#2a2a2a'); disc(574, GY - 5, 4, '#2a2a2a'); P(568, GY - 11, 1, 6, '#2a2a2a'); P(567, GY - 12, 4, 1, '#1a1a1a');
  });
}
