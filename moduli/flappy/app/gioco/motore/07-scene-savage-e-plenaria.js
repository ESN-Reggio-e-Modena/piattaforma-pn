// Scene: Savage Love, sede ESN, Viali, Largo Garibaldi e maxischermo della Plenaria.

import { assegnaX, disc, GY, H, impostaTipoBallo, mk, P, PAL, segnalaBallo, segnalaEvento, SHW, STYLES, text, textW, W, X } from "./00-fondamenta.js";
import { CAP_H } from "./01-veicoli-e-meteo.js";
import { TOWER } from "./05-scene-palazzina-e-museo.js";
import { tvPartita } from "./06-scene-ghirlandina-e-gallucci.js";
import { HAIRS, partybagParty, SKINS } from "./15-acetaia.js";
import { mantello, tipo } from "./16-aula-plenaria-e-club.js";
import { walker16 } from "./17-persone-esn-e-palazzo-ducale.js";
import { NOTA } from "./18-cani-giostra-e-bus.js";
import { bird } from "./25-stato-e-regole.js";

// --- Savage Love: dentro reggiseni appesi al soffitto, scritta led, polaroid alle pareti ---
export function savageDentro(ix, iy, iw, ih) {
  P(ix + 34, iy + 3, iw - 38, 13, '#120612');   // il pannello della scritta led (si accende in savageLive)
  for (let x = ix + 34; x < ix + iw - 4; x += 3) { P(x, iy + 3, 1, 1, '#3a1a3a'); P(x + 1, iy + 15, 1, 1, '#3a1a3a'); }
  P(ix, iy, iw, 1, '#5a3a2a');   // il filo dei reggiseni appesi al soffitto
  for (let k = 0; k < 10; k++) {
    const bx = ix + 3 + k * 9, by = iy + 1 + (k % 2), c = ['#ff3c8a', '#1a1a1a', '#e8202a', '#ffffff', '#b03aff', '#ff8ae6', '#3cf0ff', '#d8a060', '#1a1a1a', '#ff3c8a'][k];
    P(bx + 1, iy, 1, by - iy, '#5a3a2a'); P(bx + 5, iy, 1, by - iy, '#5a3a2a');
    P(bx, by, 3, 2, c); P(bx + 4, by, 3, 2, c); P(bx + 3, by, 1, 1, c); P(bx + 1, by + 2, 1, 1, c); P(bx + 5, by + 2, 1, 1, c);
    if (k === 7) { P(bx, by, 1, 1, '#3a2010'); P(bx + 5, by + 1, 1, 1, '#3a2010'); }   // uno leopardato
  }
  // bandierine gialle, rosse e blu appese al soffitto: tre festoni che ondeggiano appena
  { const cols = ['#ffd21f', '#e8202a', '#2e6bd8'], tt = performance.now() / 1000;
    for (let x = ix + 1, i = 0; x < ix + iw - 3; x += 5, i++) {
      const u = (x - ix) / (iw / 3), sag = Math.abs(Math.sin(u * Math.PI)) * 3, y = iy + 1 + Math.round(sag), sw = Math.round(Math.sin(tt * 2 + i) * 0.6);
      P(x, y, 6, 1, '#6b4a2a');   // il filo
      P(x + 1, y + 1, 4, 1, cols[i % 3]); P(x + 2, y + 2, 2, 1, cols[i % 3]); P(x + 2 + (sw > 0 ? 1 : 0), y + 3, 1, 1, cols[i % 3]);   // la bandierina triangolare
    } }
  // polaroid attaccate alla parete, un po' storte
  for (let k = 0; k < 6; k++) {
    const px = ix + 2 + (k % 3) * 9, py = iy + 19 + Math.floor(k / 3) * 10 + (k % 2), c = ['#ff8ae6', '#3a6ad8', '#ffb347', '#7ac143', '#b03aff', '#e8402a'][k];
    P(px, py, 7, 8, '#f8f6ee'); P(px + 1, py + 1, 5, 5, c); P(px + 2, py + 3, 2, 2, '#f2c9a0'); P(px + 3, py + 1, 2, 1, '#2a1a10');
  }
}
export function savageLive(x0, w, t, beat) {
  // la scritta led che cambia colore a tempo
  const ix = x0 + 7, iy = GY - 60, cols = ['#ff3cc8', '#3cf0ff', '#ffe23a', '#7aff5a', '#b03aff'], c = cols[Math.floor(beat) % cols.length];
  if (ix + 34 < W + 10 && ix + 96 > -10) {
    text('SAVAGE', ix + 63, iy + 4, { c, o: null });
    for (let i = 0; i < 18; i++) { const on = (i + Math.floor(beat * 4)) % 6 < 3; P(ix + 35 + i * 3, iy + 13, 2, 1, on ? c : '#3a1a3a'); }
  }
  // davanti, confusione: chi balla con la partybag e chi ha la bandiera bianca sulle spalle e salta. Qui la musica è reggaeton, non techno
  impostaTipoBallo('reggaeton'); segnalaBallo();
  const px = x0 + 58; if (px > -60 && px < W + 60) partybagParty(px, GY - 1, t * 1.1, ['#1a1a1a', '#ffffff', '#c0392b', '#2f6e8e', '#f5d142'], '#1a1a1a');
  impostaTipoBallo('techno');
  for (let k = 0; k < 6; k++) {
    const x = Math.round(x0 - 24 + k * 30 + Math.sin(t * 0.8 + k * 2.1) * 8); if (x < -20 || x > W + 20) continue;
    const salto = Math.max(0, Math.round(Math.sin(t * 6 + k * 1.1) * 3)), yb = GY - 1 - salto, sk = SKINS[k % 4];
    mantello(x, yb, t, k * 0.9, Math.cos(t * 0.8 + k * 2.1) > 0 ? 1 : -1);
    tipo(x, yb, ['#1a1a1a', '#c0392b', '#2f6e8e', '#ffffff', '#8e44ad', '#f5d142'][k], sk, HAIRS[k % 5], '#2f3a4a', t * 1.5, 1, k); P(x - 1, yb - 13, 5, 1, '#ffffff');
    if ((Math.floor(t * 3) + k) % 3 === 0) { P(x - 2, yb - 19, 1, 6, sk); P(x + 4, yb - 19, 1, 6, sk); }   // braccia al cielo
  }
}
// --- Sede ESN: la riunione con lo schermo che proietta l'ordine del giorno in un documento Word ---
let ESN_SCR;
export function esnSchermo() {   // telo del proiettore con la finestra di Word e l'ODG
  const { x, y, w, h } = ESN_SCR;
  P(x - 2, y - 3, w + 4, 3, '#3a3a3c'); P(x, y, w, h, '#f4f4f2'); P(x - 1, y, 1, h, '#c8c8c4'); P(x + w, y, 1, h, '#c8c8c4'); P(x, y + h, w, 2, '#9a9a96');
  P(x + 3, y + 2, w - 6, 4, '#2b579a'); P(x + 4, y + 3, 3, 2, '#ffffff'); P(x + w - 14, y + 3, 2, 2, '#c8d8f0'); P(x + w - 10, y + 3, 2, 2, '#c8d8f0'); P(x + w - 6, y + 3, 2, 2, '#e8402a');   // barra blu di Word
  P(x + 3, y + 6, w - 6, 4, '#e8eaee'); for (let i = 0; i < 9; i++) P(x + 6 + i * 6, y + 7, 4, 2, ['#2b579a', '#8a8a8a', '#c8a020', '#8a8a8a'][i % 4]);   // barra multifunzione
  P(x + 3, y + 10, w - 6, h - 12, '#d4d6da'); P(x + 22, y + 11, w - 44, h - 13, '#ffffff');   // la pagina
  const px = x + 26; text('ODG', px + 9, y + 13, { c: '#1a2a5a', o: null }); P(px, y + 20, w - 52, 1, '#2b579a');
  for (let k = 0; k < 5; k++) { P(px, y + 23 + k * 3, 2, 1, '#1a1a1a'); P(px + 4, y + 23 + k * 3, [30, 22, 34, 18, 26][k], 1, '#6a6a70'); }
  // il proiettore appeso al soffitto
  P(x + w / 2 - 4, y - 10, 8, 4, '#d8d8d4'); P(x + w / 2 - 1, y - 14, 2, 4, '#5a5a5a'); P(x + w / 2 + 3, y - 9, 2, 2, '#fff6c0');
}
export function esnRiunione(base, t) {
  const { x, y, w } = ESN_SCR, sx = base + x;
  if (sx + w > -10 && sx < W + 10) {
    // il cursore che lampeggia e la riga che si evidenzia mentre si discute il punto
    const riga = Math.floor(t / 3) % 5, px = sx + 26;
    X.fillStyle = 'rgba(255,230,60,0.55)'; X.fillRect(px + 3, y + 22 + riga * 3, [32, 24, 36, 20, 28][riga], 3);
    if (Math.floor(t * 2) % 2) P(px + 4 + [30, 22, 34, 18, 26][riga], y + 22 + riga * 3, 1, 3, '#1a1a1a');
    X.fillStyle = 'rgba(255,250,210,0.07)'; X.beginPath(); X.moveTo(sx + w / 2 - 2, y - 7); X.lineTo(sx + w / 2 + 2, y - 7); X.lineTo(sx + w, y + 40); X.lineTo(sx, y + 40); X.closePath(); X.fill();
  }
  // seconda fila in piedi dietro le sedie: gente che ascolta, annuisce, alza la mano per votare
  const vota = (t % 14) > 11;
  [[236, '#2f6e8e'], [318, '#ec008c'], [336, '#ffd21f'], [348, '#3c7a3a'], [360, '#ffffff'], [382, '#2e3192'], [394, '#c0392b'], [406, '#7ac143'], [424, '#8e44ad'], [436, '#f47b20']].forEach(([px0, sh], k) => {
    const xx = base + px0; if (xx < -10 || xx > W + 10) return;
    const sk = SKINS[k % 4], yb = GY - 4 - (k % 2), annuisce = Math.sin(t * 3 + k) > 0.7 ? 1 : 0;
    tipo(xx, yb, sh, sk, HAIRS[(k + 2) % 5], '#2f3a4a', t, 0);
    if (annuisce) P(xx, yb - 15, 3, 1, HAIRS[(k + 2) % 5]);
    if (vota && k % 3 !== 2) { P(xx + 4, yb - 21, 1, 9, sk); P(xx + 4, yb - 22, 2, 1, '#f4f4f4'); }   // braccio alzato con la delega
    else if (Math.sin(t * 2.3 + k * 1.7) > 0.6) P(xx + (k % 2 ? -2 : 4), yb - 14 - (Math.floor(t * 6) % 2), 1, 3, sk);
  });
  // chi presenta, in piedi accanto allo schermo, indica l'ordine del giorno
  const rx = base + x + w + 8; if (rx > -10 && rx < W + 10) {
    tipo(rx, GY - 1, '#2e3192', SKINS[2], '#6b3a1e', '#1a1a2a', t, 0); P(rx - 1, GY - 17, 5, 2, '#6b3a1e'); P(rx - 2, GY - 16, 1, 6, '#6b3a1e');
    const su = Math.floor(t * 1.5) % 3; P(rx - 3, GY - 14 - su * 2, 1, 5, SKINS[2]); P(rx - 5, GY - 16 - su * 3, 3, 1, '#8a8a8a');   // la bacchetta verso lo schermo
  }
}
// --- I Viali: Ennio Park (con la partita sul maxischermo), Zoommy e Borbotti, musica e tanta gente ---
export const VIALI_LOCALI = [[40, 58, 'ENNIO PARK'], [260, 62, 'ZOOMMY'], [480, 58, 'BORBOTTI']];
export function vialiLocali(base, t) {
  const beat = t * 2.1;
  VIALI_LOCALI.forEach(([kx0, kw, nome], i) => {
    const kx = base + kx0; if (kx > W + 140 || kx + kw + 130 < -20) return;
    // le casse sul bancone e le note che escono
    for (const sx of [kx + 2, kx + kw - 6]) { P(sx, GY - 27, 4, 6, '#1a1a1a'); disc(sx + 2, GY - 24, 1, Math.floor(beat * 2) % 2 ? '#5a5a5a' : '#8a8a8a'); }
    for (let n = 0; n < 4; n++) {
      const u = (t * 0.3 + n / 4 + i * 0.13) % 1, nx = Math.round(kx + kw / 2 + Math.sin(t * 2 + n * 1.7) * 10 + (n - 1.5) * 8), ny = Math.round(GY - 56 - u * 50);
      X.globalAlpha = Math.min(1, (1 - u) * 1.5); NOTA[n % 2].forEach((row, j) => [...row].forEach((ch, q) => { if (ch === '#') P(nx + q, ny + j, 1, 1, ['#ffe14d', '#ff8ae6', '#3cf0ff', '#ffffff'][n]); })); X.globalAlpha = 1;
    }
    // Ennio Park: il maxischermo con la partita, la gente girata a guardarla che esulta
    if (i === 0) {
      const tx = kx + kw + 34; P(tx - 2, GY - 52, 2, 36, '#3a3a3a'); P(tx + 34, GY - 52, 2, 36, '#3a3a3a'); tvPartita(tx, GY - 54, 32, 20, t);
      const gol = (t % 11) < 1.6;
      if (gol && Math.floor(t * 4) % 2) text('GOL!', tx + 16, GY - 64, { c: '#ffe14d', o: null });
      for (let k = 0; k < 5; k++) { const x = tx - 4 + k * 9, sk = SKINS[k % 4], yb = GY - 18 - (gol ? Math.round(Math.abs(Math.sin(t * 8 + k)) * 3) : 0); tipo(x, yb, ['#c0392b', '#2f6e8e', '#f5d142', '#ffffff', '#3c7a3a'][k], sk, HAIRS[k % 5], '#2f3a4a', t, 0); if (gol) { P(x - 2, yb - 19, 1, 6, sk); P(x + 4, yb - 19, 1, 6, sk); } }
    }
    // gente in piedi col bicchiere che balla davanti al chiosco
    segnalaBallo();
    for (let k = 0; k < 6; k++) {
      const x = Math.round(kx - 34 + k * 8 + (k > 2 ? kw + 128 : 0) + Math.sin(t * 0.9 + k + i) * 2); if (x < -10 || x > W + 10) continue;
      const sk = SKINS[(k + i) % 4], salto = Math.max(0, Math.round(Math.sin(beat * Math.PI + k) * 1.5)), yb = GY - 3 - salto;
      tipo(x, yb, ['#8e44ad', '#2f6e8e', '#e67e22', '#c0392b', '#ffffff', '#3cb0c0'][(k + i) % 6], sk, HAIRS[(k + i + 1) % 5], '#2f3a4a', t, 0);
      if (k % 2) { P(x + 4, yb - 12, 2, 3, ['#f47b20', '#ffcf3a', '#c0392b'][k % 3]); P(x + 4, yb - 13, 2, 1, '#ffffff'); } else if (Math.sin(t * 3 + k) > 0.2) { P(x - 2, yb - 19, 1, 6, sk); P(x + 4, yb - 19, 1, 6, sk); }
    }
  });
  // chi passeggia sul vialetto
  for (let k = 0; k < 7; k++) {
    const T = 900, x = Math.round(base + ((k * 131 + t * (8 + k * 1.5) * (k % 2 ? 1 : -1)) % T + T) % T); if (x < -10 || x > W + 10) continue;
    walker16(x, GY - 20, ['#2f6e8e', '#c0392b', '#f5d142', '#3c7a3a', '#8e44ad', '#1a1a1a', '#ffffff'][k], SKINS[k % 4], HAIRS[k % 5], t + k, k % 4);
  }
}
// --- le colonne col leone stiloforo del Duomo: sotto la colonna poggia sulla schiena del leone, sopra è una colonna semplice ---
function leoneStiloforo(ox) {   // ox: bordo sinistro della colonna (32 px); il leone guarda a sinistra, verso chi arriva
  const c = '#efe8d6', m = '#ddd2b8', s = '#bfb294', d = '#8a7e66', ey = '#3a3226';
  P(ox - 16, GY - 8, 66, 8, '#a59c8c'); P(ox - 16, GY - 8, 66, 1, '#cdc5b5'); P(ox - 16, GY - 1, 66, 1, '#6e665a'); for (let x = ox - 12; x < ox + 48; x += 9) P(x, GY - 6, 5, 3, '#968d7d');   // il basamento
  for (const lx of [ox - 6, ox + 3, ox + 27, ox + 35]) { P(lx, GY - 20, 6, 12, m); P(lx, GY - 20, 1, 12, c); P(lx + 5, GY - 20, 1, 12, s); P(lx - 1, GY - 10, 8, 2, m); for (let k = 0; k < 4; k++) P(lx - 1 + k * 2, GY - 9, 1, 1, d); }   // le zampe con gli artigli
  for (let y = GY - 33; y < GY - 17; y++) { const e = y < GY - 30 ? GY - 30 - y : y > GY - 20 ? y - (GY - 20) : 0; P(ox - 4 + e, y, 46 - e * 2, 1, y < GY - 30 ? c : y > GY - 21 ? s : m); }   // il corpo
  P(ox + 2, GY - 19, 30, 1, d);
  for (let i = 0; i < 9; i++) P(ox + 41 + Math.round(i * 0.6), GY - 30 - i, 2, 1, s); disc(ox + 47, GY - 40, 2, s); P(ox + 46, GY - 41, 2, 1, c);   // la coda che sale
  // la criniera a riccioli e il muso
  disc(ox - 7, GY - 31, 12, m);
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, rx = Math.round(ox - 7 + Math.cos(a) * 9), ry = Math.round(GY - 31 + Math.sin(a) * 9); P(rx, ry, 3, 2, k % 2 ? c : s); P(rx + 1, ry + 1, 1, 1, d); }
  for (let k = 0; k < 7; k++) P(ox - 10 + (k % 3) * 4, GY - 36 + Math.floor(k / 3) * 5, 2, 2, k % 2 ? s : c);
  P(ox - 21, GY - 34, 11, 11, c); P(ox - 21, GY - 24, 11, 2, m); P(ox - 22, GY - 31, 1, 6, m);   // il muso
  P(ox - 23, GY - 30, 3, 3, d); P(ox - 16, GY - 33, 3, 1, ey); P(ox - 16, GY - 32, 2, 1, '#5a5040'); P(ox - 22, GY - 26, 7, 1, ey); P(ox - 20, GY - 25, 4, 1, '#6a3a2a');   // naso, occhio, bocca
  P(ox - 12, GY - 38, 3, 3, m); P(ox - 12, GY - 38, 1, 1, d);   // orecchio
}
// il leone stiloforo come sprite nello stile delle colonne: toni del marmo, luce da sinistra, contorno scuro
let LEONE_SPR = null;
function leoneSprite() {
  if (LEONE_SPR) return LEONE_SPR;
  const T = PAL.marmo.t, [c, cx] = mk(66, 50), keep = X; assegnaX(cx);
  const ell = (ex, ey, rx, ry, fn) => { for (let y = Math.ceil(ey - ry); y <= ey + ry; y++) for (let x = Math.ceil(ex - rx); x <= ex + rx; x++) { const u = (x - ex) / rx, v = (y - ey) / ry; if (u * u + v * v <= 1) P(x, y, 1, 1, fn(u, v, x, y)); } };
  const tono = (u, v) => v < -0.7 ? T[4] : v > 0.55 ? T[1] : u < -0.35 ? T[3] : u > 0.5 ? T[1] : T[2];
  // il basamento
  P(3, 41, 60, 8, T[2]); P(3, 41, 60, 1, T[4]); P(3, 42, 60, 1, T[3]); P(3, 47, 60, 2, T[1]); for (let x = 8; x < 60; x += 10) P(x, 44, 6, 2, T[1]);
  // zampe posteriori e coda, dietro al corpo
  for (const lx of [44, 52]) { P(lx, 26, 6, 15, T[2]); P(lx, 26, 2, 15, T[3]); P(lx + 5, 26, 1, 15, T[1]); P(lx - 1, 38, 8, 3, T[2]); for (let k = 0; k < 3; k++) P(lx + k * 2, 40, 1, 1, T[0]); }
  for (let i = 0; i < 12; i++) P(57 + Math.round(Math.sin(i / 11 * 2.4) * 4), 22 - i, 2, 1, T[1]); ell(61, 9, 2.5, 2.5, () => T[2]);
  // il corpo e la coscia
  ell(37, 24, 19, 9, tono); ell(49, 25, 9, 9.5, tono);
  P(24, 31, 22, 1, T[1]);
  // zampe anteriori, davanti
  for (const lx of [12, 21]) { P(lx, 27, 6, 14, T[3]); P(lx, 27, 2, 14, T[4]); P(lx + 5, 27, 1, 14, T[1]); P(lx - 1, 37, 8, 4, T[3]); P(lx - 1, 37, 8, 1, T[4]); for (let k = 0; k < 3; k++) P(lx + k * 2, 40, 1, 1, T[0]); }
  // la criniera a riccioli
  ell(18, 19, 12.5, 14, (u, v) => (u < -0.2 ? T[3] : u > 0.55 ? T[1] : T[2]));
  for (let y = 6, r = 0; y < 32; y += 4, r++) for (let x = 7 + (r % 2) * 2; x < 30; x += 4) { const u = (x + 1 - 18) / 12.5, v = (y + 1 - 19) / 14; if (u * u + v * v > 0.8) continue; P(x, y, 1, 1, T[4]); P(x + 1, y + 1, 1, 1, u < 0.3 ? T[3] : T[2]); P(x + 2, y + 2, 1, 1, T[1]); P(x + 1, y + 3, 1, 1, T[0]); }   // ciocche mosse
  // il muso e la testa
  ell(10.5, 18, 7.5, 7.5, () => T[1]); ell(10, 18, 6.5, 6.5, (u, v) => v > 0.5 ? T[2] : u < -0.2 ? T[4] : T[3]);
  P(3, 16, 3, 3, T[0]); P(3, 16, 2, 1, PAL.marmo.o);   // naso
  P(8, 13, 3, 1, T[1]); P(9, 14, 2, 1, PAL.marmo.o);   // ciglio e occhio
  P(3, 21, 7, 1, T[0]); P(4, 22, 4, 1, T[1]); P(5, 24, 5, 1, T[1]);   // bocca e mento
  P(16, 4, 4, 4, T[2]); P(16, 4, 2, 2, T[3]); P(17, 6, 1, 1, T[0]);   // orecchio
  assegnaX(keep); LEONE_SPR = contornaSprite(c, PAL.marmo.t[0]); return LEONE_SPR;
}
export function renderColonnaLeone(o) {
  const OX = 40, [c, x] = mk(32 + 64, H), S = STYLES.marmo, L = leoneSprite();
  const ly = GY - L.height + 1, lx = OX + 16 - 37, dorso = ly + 15;
  const sBot = dorso + 4, sTop = o.b + CAP_H - 1;
  if (sBot > sTop) x.drawImage(S.shaft, 0, 0, SHW, sBot - sTop, OX + 3, sTop, SHW, sBot - sTop);
  x.drawImage(S.cap, OX, o.b);
  x.drawImage(L, lx, ly);
  x.setTransform(1, 0, 0, -1, OX, o.t);
  const len = o.t + 4;
  x.drawImage(S.shaft, 0, 0, SHW, len, 3, CAP_H - 1, SHW, len);
  x.drawImage(S.cap, 0, 0);
  x.setTransform(1, 0, 0, 1, 0, 0);
  o.img = c; o.dx = -OX;
}
// --- Largo Garibaldi in prospettiva: alberi ai lati della strada e gli autobus gialli e blu che vanno e vengono ---
export function gariExtra(sx, sy, xa, xb, Z) {
  const t = performance.now() / 1000, items = [];
  for (let k = 0; k < 9; k++) { const z = 1.25 + k * 0.62; if (z <= Z) { items.push({ z, tree: 1, f: 0.035 }); items.push({ z: z + 0.31, tree: 1, f: 0.965 }); } }
  for (let k = 0; k < 2; k++) { const u = (t * 0.07 + k * 0.5) % 1, z = k ? 1.3 + u * (Z - 1.5) : Z - 0.2 - u * (Z - 1.5); items.push({ z, bus: 1, f: k ? 0.36 : 0.64, back: k }); }
  items.sort((a, b) => b.z - a.z);
  for (const it of items) {
    const cx = Math.round(sx(xa + (xb - xa) * it.f, it.z)), by = Math.round(sy(GY, it.z)), k = 1 / it.z;
    if (it.tree) {
      const th = Math.max(2, Math.round(30 * k)), cr = Math.max(2, Math.round(17 * k));
      P(cx, by - th, Math.max(1, Math.round(3 * k)), th, '#5a4030');
      disc(cx + 1, by - th - cr + Math.round(4 * k), cr, '#3f7a35'); disc(cx + 1 - Math.round(cr * 0.4), by - th - cr + Math.round(6 * k), Math.max(1, Math.round(cr * 0.6)), '#4f8f3f'); disc(cx + 1 + Math.round(cr * 0.35), by - th - Math.round(cr * 1.3), Math.max(1, Math.round(cr * 0.5)), '#5fa04a');
    } else {
      const bw = Math.max(3, Math.round(34 * k)), bh = Math.max(3, Math.round(32 * k)), x0 = cx - (bw >> 1), y0 = by - bh;
      P(x0, y0, bw, bh, '#f2c40f'); P(x0, y0, bw, Math.max(1, Math.round(bh * 0.5)), '#1d2f6a');   // fiancata gialla, fascia alta blu
      P(x0, y0, bw, Math.max(1, Math.round(2 * k)), '#f4f4f0');   // tetto bianco
      if (!it.back) { P(x0 + Math.round(2 * k), y0 + Math.round(4 * k), bw - Math.round(4 * k), Math.max(1, Math.round(bh * 0.4)), '#2a3a4a'); P(x0 + Math.round(5 * k), y0 + Math.round(2 * k), bw - Math.round(10 * k), Math.max(1, Math.round(3 * k)), '#ff9a2a'); for (const hx of [x0 + 1, x0 + bw - 1 - Math.max(1, Math.round(3 * k))]) P(hx, by - Math.max(1, Math.round(6 * k)), Math.max(1, Math.round(3 * k)), Math.max(1, Math.round(2 * k)), '#fff6c0'); }
      else { P(x0 + Math.round(3 * k), y0 + Math.round(5 * k), bw - Math.round(6 * k), Math.max(1, Math.round(bh * 0.25)), '#2a3a4a'); for (const hx of [x0 + 1, x0 + bw - 1 - Math.max(1, Math.round(3 * k))]) P(hx, by - Math.max(1, Math.round(7 * k)), Math.max(1, Math.round(3 * k)), Math.max(1, Math.round(3 * k)), '#e8202a'); }
      P(x0, by - Math.max(1, Math.round(2 * k)), bw, Math.max(1, Math.round(2 * k)), '#1a1a1a');
    }
  }
}
// --- Social Programme sabato: in primo piano la ragazza col corpetto nero, la parrucca castana e gli stivali col tacco al ginocchio ---
export function ragazzaCorpetto(x, yb, t) {   // Patricia: alta come le altre figure, ma più in carne; parrucca bionda, corpetto nero e stivali rossi col tacco; cammina piano
  const sk = '#f0c8a0', skD = '#dcb08a', nero = '#141014', rosso = '#d42020', rossoD = '#9a1414', hr = '#f2d060', hrL = '#fff2a8', hrD = '#c89a30';
  const passo = Math.sin(t * 1.5), a = Math.round(passo), bob = Math.abs(passo) > 0.6 ? 0 : 1, y = yb - bob;
  for (const lx of [x + 1 - a, x + 4 + a]) {   // gambe che si alternano piano: cosce piene, stivali rossi, tacco a spillo
    P(lx, yb - 4, 2, 3, rosso); P(lx, yb - 4, 1, 1, '#ff4a3a'); P(lx + 1, yb - 1, 2, 1, rossoD); P(lx, yb - 1, 1, 1, rossoD);
    P(lx, yb - 6, 2, 2, sk);
  }
  P(x, y - 8, 7, 2, '#1e1620');   // minigonna sui fianchi larghi
  P(x, y - 12, 7, 4, nero); P(x + 3, y - 12, 1, 3, '#8a1a3a'); P(x + 6, y - 12, 1, 2, nero);   // corpetto con il seno abbondante
  P(x + 1, y - 13, 5, 1, sk);   // spalle
  P(x - 1, y - 12 + a, 1, 4, sk); P(x + 7, y - 12 - a, 1, 4, sk);   // braccia che dondolano col passo
  P(x + 2, y - 16, 3, 3, sk);   // viso, senza occhi né bocca come le altre figure
  P(x + 1, y - 17, 5, 2, hr); P(x + 1, y - 15, 1, 4, hr); P(x + 5, y - 15, 1, 3, hr);   // parrucca bionda e mossa
  P(x + 2, y - 17, 2, 1, hrL); P(x + 1, y - 13, 1, 1, hrD); P(x + 5, y - 13, 1, 1, hrD);
}
export function drawClubRagazza(off) {
  const t = performance.now() / 1000, o = off;
  if (o < 120 || o > 380) return;
  // cammina piano nella sala: si sposta quasi insieme al pavimento (prima scivolava veloce rispetto alla gente ferma)
  const x = Math.round(190 - (o - 120) * 0.9);
  if (x > -20 && x < W + 20) { ragazzaCorpetto(x, GY - 1, t); if (x > 0 && x < W - 10) segnalaEvento('patricia'); }
}
// --- Plenaria: al tavolo dei relatori, quello al PC alza il cartello "NO NO GRAZIE A TE!" e salgono i cuori ---
export function cuoricino(x, y, c) { P(x, y, 2, 1, c); P(x + 3, y, 2, 1, c); P(x, y + 1, 5, 1, c); P(x + 1, y + 2, 3, 1, c); P(x + 2, y + 3, 1, 1, c); }
// quanto è alzato il cartello (0 = giù, 1 = su): lo alza proprio quando il canarino gli passa accanto, poi lo riabbassa
function cartelloSu(rx) {
  const sm = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  return sm((bird.x + 46 - rx) / 20) * (1 - sm((bird.x - 24 - rx) / 20));
}
export function relatoreCartello(x, yb, t, su = 1) {
  const sk = '#e8b98f', grigio = '#b4b4b0', grigioD = '#8e8e8a', hr = '#4a3020';
  // seduto al tavolo: felpa grigia, occhiali tondi
  P(x - 1, yb - 12, 7, 10, grigio); P(x + 4, yb - 12, 2, 10, grigioD); P(x + 1, yb - 16, 4, 4, sk); P(x + 1, yb - 17, 4, 2, hr); P(x + 1, yb - 15, 4, 1, '#5a4a3a');
  // le braccia salgono con il cartello (giù, a riposo sul tavolo, finché non passa il canarino)
  const lungh = 2 + Math.round(12 * su), oscilla = su > 0.95 ? Math.round(Math.sin(t * 2.2) * 1) : 0, cima = yb - 11 - lungh + oscilla;
  P(x - 2, cima, 2, lungh, grigio); P(x + 6, cima, 2, lungh, grigioD); P(x - 2, cima - 2, 2, 2, sk); P(x + 6, cima - 2, 2, 2, sk);
  if (su < 0.05) return;
  const ga = X.globalAlpha; X.globalAlpha = ga * Math.min(1, su * 2.5);   // il cartello compare man mano che sale
  // il cartello di cartone, piccolo: carta chiara e scritta scura, ben leggibile
  const righe = ['NO NO', 'GRAZIE', 'A TE!'], cw = textW('GRAZIE', 1, false) + 2, ch = 22, cx0 = Math.round(x + 3 - cw / 2), cy0 = cima - 2 - ch;
  P(cx0 - 1, cy0 - 1, cw + 2, ch + 2, '#5a3a20'); P(cx0, cy0, cw, ch, '#f6ecd2'); P(cx0, cy0 + ch - 1, cw, 1, '#d8c8a0');
  righe.forEach((l, i) => text(l, x + 3, cy0 + 1 + i * 7, { c: '#5a0e1e', o: null }));
  X.globalAlpha = ga;
}
// --- contorno scuro attorno a uno sprite, come le colonne (1 px dove c'è un vicino pieno) ---
function contornaSprite(c, col) {
  const x = c.getContext('2d'), w = c.width, h = c.height, d = x.getImageData(0, 0, w, h), a = d.data, out = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (a[(j * w + i) * 4 + 3] > 0) continue; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + di, jj = j + dj; if (ii >= 0 && jj >= 0 && ii < w && jj < h && a[(jj * w + ii) * 4 + 3] > 0) { out[j * w + i] = 1; break; } } }
  x.fillStyle = col; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (out[j * w + i]) x.fillRect(i, j, 1, 1);
  return c;
}
// --- la Ghirlandina in piccolo per le vie in prospettiva: disegnata pixel per pixel alla sua misura (niente rimpicciolimento) ---
let GHIRLA_P;
function ghirlandinaPiccola(H) {
  if (GHIRLA_P.has(H)) return GHIRLA_P.get(H);
  const T = PAL.marmo.t, w = 24, [c, cx] = mk(w, H + 2), keep = X; assegnaX(cx);
  const y = f => Math.round(1 + f * H), cxm = 12;
  const fascia = (y0, y1, x0, x1) => { P(x0, y0, x1 - x0, y1 - y0, T[3]); P(x0, y0, 2, y1 - y0, T[4]); P(x1 - 3, y0, 3, y1 - y0, T[1]); P(x1 - 5, y0, 2, y1 - y0, T[2]); };
  // il fusto quadrato a cinque piani con le cornici e le finestre che si aprono salendo
  const s0 = y(0.42), s1 = y(1); fascia(s0, s1, 4, 20);
  const piani = 5, hp = (s1 - s0) / piani;
  for (let k = 0; k <= piani; k++) { const yy = Math.round(s0 + k * hp); if (k < piani) { P(3, yy, 18, 2, T[2]); P(3, yy, 18, 1, T[4]); } }
  for (let k = 0; k < piani; k++) {
    const yy = Math.round(s0 + k * hp), mid = Math.round(yy + hp * 0.45), wh = Math.max(3, Math.round(hp * 0.42));
    if (k < 2) { for (const wx of [8, 11, 14]) { P(wx, mid - 1, 2, wh, '#3a3030'); P(wx, mid - 2, 2, 1, T[1]); } }   // trifore in alto
    else if (k < 4) { for (const wx of [9, 13]) { P(wx, mid, 2, wh - 1, '#3a3030'); P(wx, mid - 1, 2, 1, T[1]); } }   // bifore
    else P(11, mid + 1, 2, Math.max(2, wh - 2), '#3a3030');   // feritoia
    P(5, yy + 3, 1, Math.round(hp) - 4, T[2]); P(18, yy + 3, 1, Math.round(hp) - 4, T[1]);   // lesene
  }
  // terrazzo in cima al fusto con i pinnacoli agli angoli
  const b0 = y(0.4); P(2, b0, 20, 3, T[2]); P(2, b0, 20, 1, T[4]); for (let i = 3; i < 21; i += 2) P(i, b0 - 2, 1, 2, T[3]); P(2, b0 - 3, 20, 1, T[2]);
  for (const px of [2, 20]) { P(px, b0 - 7, 2, 5, T[3]); P(px, b0 - 9, 1, 2, T[2]); }
  // la torricella ottagonale a due ordini di archetti
  const o0 = y(0.27), o1 = b0 - 3; fascia(o0, o1, 6, 18);
  const mo = Math.round((o0 + o1) / 2); P(5, mo, 14, 1, T[4]); P(5, mo + 1, 14, 1, T[1]);
  for (const [ya, yb2] of [[o0 + 2, mo - 1], [mo + 3, o1 - 1]]) for (const ax of [8, 11, 14]) { P(ax, ya + 1, 2, Math.max(1, yb2 - ya - 1), '#3a3030'); P(ax, ya, 2, 1, T[1]); }
  P(5, o0, 14, 2, T[2]); P(5, o0, 14, 1, T[4]);
  // la guglia ottagonale che si stringe, con le facce in luce e in ombra
  const g0 = y(0.045), g1 = o0;
  for (let yy = g0; yy < g1; yy++) { const u = (yy - g0) / (g1 - g0), hw = Math.max(1, Math.round(1 + u * 5)); P(cxm - hw, yy, hw * 2, 1, T[3]); P(cxm - hw, yy, Math.max(1, Math.round(hw * 0.5)), 1, T[4]); P(cxm + hw - Math.max(1, Math.round(hw * 0.6)), yy, Math.max(1, Math.round(hw * 0.6)), 1, T[1]); }
  const r0 = Math.round(g0 + (g1 - g0) * 0.55); P(cxm - 4, r0, 8, 1, T[2]);
  // la palla di rame e la croce in cima
  P(cxm - 1, 1, 1, y(0.045) - 1, '#5a5a4a'); P(cxm - 2, 3, 3, 1, '#5a5a4a'); P(cxm - 2, y(0.03), 3, 2, '#7a9a6a');
  assegnaX(keep); contornaSprite(c, PAL.marmo.o); GHIRLA_P.set(H, c); return c;
}
// --- Via Farini in prospettiva: tavolini dei caffè ai lati e gente che passeggia in mezzo alla via ---
export function fariniExtra(sx, sy, xa, xb, Z) {
  const t = performance.now() / 1000, items = [], SH = ['#c0392b', '#2f6e8e', '#f5d142', '#3c7a3a', '#8e44ad', '#ffffff', '#e67e22', '#1a1a1a'];
  for (let k = 0; k < 7; k++) { const z = 1.2 + k * 0.38; if (z < Z - 0.2) { items.push({ z, tav: 1, f: 0.13, k }); items.push({ z: z + 0.19, tav: 1, f: 0.87, k: k + 3 }); } }
  for (let k = 0; k < 9; k++) {
    const dir = k % 2 ? 1 : -1, u = ((t * (0.035 + (k % 3) * 0.008) + k * 0.137) % 1), z = dir > 0 ? 1.1 + u * (Z - 1.3) : Z - 0.2 - u * (Z - 1.3);
    items.push({ z, gente: 1, f: 0.3 + ((k * 37) % 40) / 100, k, dir });
  }
  items.sort((a, b) => b.z - a.z);
  for (const it of items) {
    const cx = Math.round(sx(xa + (xb - xa) * it.f, it.z)), by = Math.round(sy(GY, it.z)), k = 1 / it.z;
    if (it.tav) {   // tavolino con l'ombrellone e due persone sedute
      const ur = Math.max(2, Math.round(12 * k)), ut = by - Math.max(3, Math.round(26 * k)), th = Math.max(1, Math.round(9 * k)), tw = Math.max(2, Math.round(12 * k));
      P(cx, ut, 1, by - ut, '#5a5a5a');
      for (let i = -ur; i <= ur; i++) P(cx + i, ut + Math.round(Math.abs(i) * 0.35), 1, Math.max(1, Math.round(2 * k + 1)), (Math.floor((i + ur) / Math.max(1, ur / 2)) % 2) ? '#f4efe2' : ['#2a5a3a', '#8a2a2a', '#2a3a6a'][it.k % 3]);
      P(cx - (tw >> 1), by - th, tw, Math.max(1, Math.round(2 * k)), '#e8e2d2');
      for (const [dx2, q] of [[-1, 0], [1, 1]]) { const px = cx + dx2 * Math.round(9 * k), ph = Math.max(2, Math.round(12 * k)); P(px - Math.max(1, Math.round(2 * k)), by - ph, Math.max(1, Math.round(4 * k)), Math.max(1, Math.round(7 * k)), SH[(it.k + q * 3) % 8]); P(px - Math.max(1, Math.round(1.5 * k)), by - ph - Math.max(1, Math.round(3 * k)), Math.max(1, Math.round(3 * k)), Math.max(1, Math.round(3 * k)), SKINS[(it.k + q) % 4]); }
    } else {   // chi passeggia
      const ph = Math.max(3, Math.round(16 * k)), pw = Math.max(1, Math.round(5 * k)), x0 = cx - (pw >> 1), passo = Math.floor(t * 4 + it.k) % 2;
      P(x0, by - Math.round(ph * 0.35), Math.max(1, Math.round(pw * 0.4)), Math.round(ph * 0.35), '#2f3a4a'); P(x0 + pw - Math.max(1, Math.round(pw * 0.4)), by - Math.round(ph * 0.35) - (passo && ph > 6 ? 1 : 0), Math.max(1, Math.round(pw * 0.4)), Math.round(ph * 0.35), '#2f3a4a');
      P(x0, by - Math.round(ph * 0.8), pw, Math.round(ph * 0.45), SH[it.k % 8]); P(x0 + Math.round(pw * 0.15), by - ph, Math.max(1, Math.round(pw * 0.7)), Math.max(1, Math.round(ph * 0.2)), SKINS[it.k % 4]);
    }
  }
}
// la Ghirlandina rimpicciolita per le vie in prospettiva: riduzione morbida fatta una volta sola (niente contorno, niente pixel persi)
let TORRE_R;
export function torreRidotta(s) {
  if (TORRE_R.has(s)) return TORRE_R.get(s);
  const w = Math.ceil(34 * s), h = Math.ceil(GY * s), [c, x] = mk(w, h);
  x.imageSmoothingEnabled = true; try { x.imageSmoothingQuality = 'high'; } catch (e) {}
  let src = TOWER, sw = 34, sh = GY;
  while (sw / 2 >= w) { const [c2, x2] = mk(Math.ceil(sw / 2), Math.ceil(sh / 2)); x2.imageSmoothingEnabled = true; x2.drawImage(src, 0, 0, sw, sh, 0, 0, c2.width, c2.height); src = c2; sw = c2.width; sh = c2.height; }
  x.drawImage(src, 0, 0, sw, sh, 0, 0, w, h);
  TORRE_R.set(s, c); return c;
}
// --- il maxischermo della Plenaria: la stessa locandina di prima (cuori, titolo, canarino sulla E, Ghirlandina), in pixel più fini
//     (immagine 400x225 su uno schermo di 160x90: ogni pixel è 2 pixel del telefono) e animata come la schermata iniziale ---
const SCHERMO = { img: {}, ok: 0 }, SCH_POS = { un: [140, 13], amore: [63, 81], dipn: [131, 146], c1: [75, 15], c2: [103, 48], can: [219, 45], cf: [218, 32] };
const SCH_N = ['bg', 'un', 'amore', 'dipn', 'c1', 'c2', 'can', 'cf'];
function schermoPN(gg, sx, sy, a) {
  const I = SCHERMO.img, k = 160 / 400, u = (performance.now() / 1000) % 9;
  gg.save(); gg.beginPath(); gg.rect(sx, sy, 160, 90); gg.clip(); gg.imageSmoothingEnabled = false;
  const put = (im, x, y, al = 1, sc = 1) => { gg.globalAlpha = a * al; const w = im.width * k * sc, h = im.height * k * sc; gg.drawImage(im, sx + x * k + im.width * k / 2 - w / 2, sy + y * k + im.height * k / 2 - h / 2, w, h); };
  put(I.bg, 0, 0); for (const n of ['un', 'amore', 'dipn']) put(I[n], ...SCH_POS[n]);
  const via = u > 8.3 ? Math.max(0, 1 - (u - 8.3) / 0.6) : 1;   // a fine giro cuori e canarino svaniscono e si ricomincia
  [['c1', 0.5], ['c2', 0.8]].forEach(([n, t0]) => { const v = (u - t0) / 0.45; if (v <= 0) return; const sc = v < 1 ? 0.4 + 0.6 * (1 - Math.pow(1 - v, 3)) + Math.sin(v * Math.PI) * 0.12 : 1; put(I[n], ...SCH_POS[n], Math.min(1, v * 1.6) * via, sc); });
  { const v = (u - 1.2) / 0.95; if (v > 0) {
      const e = Math.min(1, v), q = 1 - Math.pow(1 - e, 3), fx = 440 + (SCH_POS.cf[0] - 440) * q, fy = -60 + (SCH_POS.cf[1] + 60) * q + (e < 1 ? Math.sin(u * 9) * 4 * (1 - e) : 0);
      const mx = Math.max(0, Math.min(1, (u - 2.15) / 0.35));
      if (mx < 1) put(I.cf, Math.round(fx), Math.round(fy), (1 - mx) * via); if (mx > 0) put(I.can, ...SCH_POS.can, mx * via);
    } }
  gg.globalAlpha = a; ['MODENA', '11-13', 'DICEMBRE', '2026'].forEach((l, i) => text(l, sx + 49, sy + 58 + i * 7, { c: '#2e3192', o: null, a: 'r' }));
  gg.restore(); gg.globalAlpha = 1;
}
export function drawSchermoPlenaria(off, alpha, m, gg = window.__G, VW = W) {
  const t = performance.now() / 1000, L = 1000, s0 = Math.floor(-(((off % L) + L) % L)), keep = X; assegnaX(gg);
  for (let base = s0; base < VW + 60; base += L) {
    const sx = base + 420; if (SCHERMO.ok === SCH_N.length && sx + 160 > -10 && sx < VW + 10) schermoPN(gg, sx, GY - 148, alpha);
    const rx = base + 480; if (rx > -40 && rx < VW + 40) { gg.globalAlpha = alpha; const su = VW === W ? cartelloSu(rx) : 0; relatoreCartello(rx, GY - 44, t, su); gg.globalAlpha = 1; if (su > 0.6) segnalaEvento('nono'); }   // il cartello sta davanti allo schermo
  }
  assegnaX(keep);
}

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaSceneSavageEPlenaria() {
  ESN_SCR = { x: 252, y: GY - 70, w: 96, h: 40 };
  GHIRLA_P = new Map();
  TORRE_R = new Map();
  SCH_N.forEach(n => { const im = new Image(); im.onload = () => { SCHERMO.img[n] = im; SCHERMO.ok++; }; im.src = 'schermo_' + n + '.png'; });
}
