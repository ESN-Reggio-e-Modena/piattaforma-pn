// Scene: folla di Via Gallucci, Via Taglio, Via del Teatro, monumento a Enzo Ferrari.

import { assegnaX, davanti, disc, GY, mix, mk, P, rng, segnalaEvento, text, W, X } from "./00-fondamenta.js";
import { illuminaCanvasColonna, shadeC } from "./01-veicoli-e-meteo.js";
import { HPAL } from "./02-sfondo-cielo-e-citta.js";
import { snowCap, zoneStrip } from "./03-sfondo-teatro-e-terreno.js";
import {
  archOutline, bigArch, bigTree, BIKE_PARKED, catenary, FOLK_HR, FOLK_PA, FOLK_SH, FOLK_SK, hash32, lampPost, lion,
  person, personRaw, seated, streetOf, teatroClose,
} from "./04-rasterizzazione-e-duomo.js";
import { maseratiOutside, mefOutside, palazzina, Z } from "./05-scene-palazzina-e-museo.js";
import { gallucciLocali } from "./06-scene-ghirlandina-e-gallucci.js";
import { mefFade } from "./09-museo-ferrari-auto-3d.js";
import { SKINS } from "./15-acetaia.js";
import { furtoMascotte } from "./16-osteria-social-venerdi.js";
import { piazzaRoma, porticoArcade, walker16 } from "./17-persone-esn-e-palazzo-ducale.js";
import { dipinto } from "./19-ambulanza-e-tour-in-citta.js";
import { dipTinto, viaProspettiva, ZONES } from "./20-musei-e-via-battisti.js";

// --- animazione a ogni cambio scena: la targa col nome del luogo scende con un rimbalzo e sprizza scintille,
//     e lungo la linea di passaggio tra le due scene corre una scia di luce con le stelline ---
let cambioScenaT = -99;
export function animaCambioScena() {
  const t = performance.now() / 1000, e = t - cambioScenaT;
  return e;   // niente scia né stelline sulla linea di passaggio
}
export function targaLuogo(zn, w) {   // la targa del luogo: entra con un rimbalzo e un lampo, poi resta ferma
  const e = performance.now() / 1000 - cambioScenaT, v = Math.min(1, e / 0.55);
  const bounce = v < 1 ? v * v * (3 - 2 * v) : 1, y = Math.round(44 - (1 - bounce) * 34);
  X.globalAlpha = bounce; X.fillStyle = 'rgba(42,23,8,0.62)'; X.fillRect(Math.round(W / 2 - w / 2), y, w, 13);
  text(zn, W / 2, y + 3, { c: '#fff3d4', o: null }); X.globalAlpha = 1;
}
// --- colonne sempre ben distinguibili dallo sfondo: illuminate, cioè più chiare e con una striscia di luce sul fusto
//     (niente alone né contorno sfumato; il bordo scuro della colonna resta quello di sempre) ---
export function aloneColonna(o) {
  o.img = illuminaCanvasColonna(o.img, -(o.dx || 0));
}

// folla davanti ai locali di via Gallucci: gruppetti che chiacchierano con il bicchiere in mano, e il furto della mascotte
export function drawGallucciCrowd(off) {
  const t = performance.now() / 1000, L = 1000, s0 = -(((off % L) + L) % L);
  const spots = [[316, 5], [390, 3], [490, 4], [800, 7], [60, 4], [150, 4]];
  for (let base = Math.floor(s0); base < W; base += L) { gallucciLocali(base, t); }
  for (let base = Math.floor(s0); base < W; base += L) { const cyc = Math.floor(off / L) + Math.round((base - Math.floor(s0)) / L); spots.forEach(([sx, n0], g) => {
    const n = n0 - Math.floor(hash32(cyc * 13 + g) * 3);
    for (let j = 0; j < n; j++) {
      const hh = q => hash32(cyc * 977 + g * 61 + j * 7 + q);
      const x = base + sx + j * 8 + Math.floor(hh(1) * 4), row = j % 2; if (x < -10 || x > W + 10) continue;
      const i = g * 7 + j, sh = FOLK_SH[Math.floor(hh(2) * FOLK_SH.length)], sk = FOLK_SK[Math.floor(hh(3) * FOLK_SK.length)], yb = GY - 1 - row * 2;
      personRaw(x, yb, sh, sk, FOLK_HR[Math.floor(hh(4) * FOLK_HR.length)], FOLK_PA[Math.floor(hh(5) * FOLK_PA.length)]);
      if (j % 2 === 0) { P(x + 4, yb - 11, 2, 4, ['#f5a623', '#ffcf3a', '#3a1a0a'][i % 3]); P(x + 4, yb - 12, 2, 1, '#ffffff'); }
      if (Math.sin(t * 2.2 + i * 1.3) > 0.5) P(x + (j % 2 ? -2 : 4), yb - 15 - (Math.floor(t * 6 + i) % 2), 1, 3, sk);
    }
  }); }
  davanti(() => furtoMascotte(off - 30));   // il furto della mascotte, in primo piano (davanti ai tavolini e alle bici): il maialino rosa passa di mano
}
// Via Taglio: passanti sempre diversi, generati a caso (vestiti, età, borse, velocità, direzione), mai in fila uguale
const TAGLIO_FOLK = { list: [], last: 0 };
function drawTaglioFolk(off) {
  const t = performance.now() / 1000, F = TAGLIO_FOLK, rnd = Math.random;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const SH = ['#d64045', '#2f6e8e', '#3c7a3a', '#f5d142', '#8e44ad', '#e67e22', '#f2e8d0', '#1a1a1a', '#5a6a8a', '#c96a8a', '#7ac143', '#a5452b', '#ffffff', '#3cb0c0', '#b8955e'];
  const PA = ['#2f3a4a', '#1a1a1a', '#5a4a3a', '#3c5a8a', '#8a8a8a', '#d8c8a8', '#6a2a3a'];
  const HR = ['#3a2418', '#1a1a1a', '#c99a50', '#6b3a1e', '#8a8a8a', '#d8d8d8', '#e8d070', '#a5452b'];
  if (t - F.last > 0.25 && F.list.filter(p => p.x - off > -40 && p.x - off < W + 60).length < 9) {
    F.last = t;
    const kind = pick(['walk', 'walk', 'walk', 'bags', 'phone', 'couple', 'kid', 'old', 'look', 'look']);
    const v = kind === 'look' ? 0 : (rnd() < 0.5 ? -1 : 1) * (kind === 'old' ? 4 + rnd() * 3 : 9 + rnd() * 12);
    F.list.push({ x: off + W + 20 + rnd() * 40, t0: t, v, kind, sh: pick(SH), sh2: pick(SH), pa: pick(PA), sk: pick(SKINS), sk2: pick(SKINS), hr: pick(HR), hr2: pick(HR), bag: pick(['#d64045', '#d4a017', '#2f6e8e', '#ffffff', '#1a1a1a', '#e8402a']), ph: rnd() * 6, yo: Math.floor(rnd() * 3) });
  }
  F.list = F.list.filter(p => p.x + p.v * (t - p.t0) - off > -60);
  for (const p of F.list) {
    const x = Math.round(p.x + p.v * (t - p.t0) - off), yb = GY - 1; if (x < -20 || x > W + 20) continue;
    if (p.kind === 'look') { person(x, yb, p.sh, p.sk, p.hr, p.pa); if (Math.sin(t + p.ph) > 0.4) P(x + 4, yb - 12, 2, 1, p.sk); continue; }
    walker16(x, yb, p.sh, p.sk, p.hr, t, p.ph, p.pa);
    const fw = p.v > 0 ? 1 : -1;
    if (p.kind === 'bags') { P(fw > 0 ? x - 3 : x + 4, yb - 9, 3, 4, p.bag); P(fw > 0 ? x + 4 : x - 3, yb - 8, 3, 3, '#ffffff'); }
    else if (p.kind === 'phone') { P(fw > 0 ? x + 3 : x - 1, yb - 15, 1, 3, '#2a2a2a'); }
    else if (p.kind === 'old') { P(fw > 0 ? x + 5 : x - 3, yb - 9, 1, 9, '#6a4a2a'); P(x, yb - 16, 3, 1, '#d8d8d8'); }
    else if (p.kind === 'couple') { walker16(x - fw * 7, yb, p.sh2, p.sk2, p.hr2, t, p.ph + 1, p.pa); P(x - fw * 3, yb - 8, 3, 1, p.sk); }
    else if (p.kind === 'kid') { const kx = x + fw * 6, f = Math.floor(t * 7 + p.ph) % 2; P(kx, yb - 4, 1, 4, '#2f3a4a'); P(kx + 2 - f, yb - 4, 1, 4, '#2f3a4a'); P(kx - 1, yb - 9, 5, 5, p.sh2); P(kx, yb - 12, 3, 3, p.sk); P(kx, yb - 13, 3, 1, p.hr2); P(x + fw * 3, yb - 9, 3, 1, p.sk); }
  }
}
// --- Via del Teatro: portici con le locandine della stagione, gente elegante, e in fondo il Teatro Comunale Pavarotti-Freni ---
function locandina(x, y, titolo, c1, c2) {   // locandina piccola in cornice: illustrazione, fascia chiara con le righe del titolo
  P(x - 1, y - 1, 16, 22, '#2a2a2a'); P(x, y, 14, 20, c1); P(x, y + 13, 14, 7, '#f4ead8');
  for (let q = 0; q < 3; q++) P(x + 2 + q * 4, y + 3 + (q % 2) * 3, 3, 7 - (q % 2) * 3, c2);
  P(x + 2, y + 15, 10, 1, '#2a1a10'); P(x + 3, y + 17, 8, 1, '#8a7a6a');
}
// il fianco del Teatro Comunale lungo la via: basamento a bugne, porte ad arco, finestroni, cornicione e le locandine in bacheca
function fiancoTeatro(x0, w) {
  const st = '#e8d8b4', stL = '#f4e8cc', stD = '#c8b48a', win = '#3a3442', H = 190;
  P(x0, GY - H, w, H, st); P(x0, GY - H, 3, H, stL); P(x0 + w - 3, GY - H, 3, H, stD);
  P(x0 - 3, GY - H - 6, w + 6, 6, stL); P(x0 - 3, GY - H - 1, w + 6, 2, stD); for (let x = x0; x < x0 + w; x += 6) P(x, GY - H - 4, 3, 2, stD);
  for (let y = GY - 70; y < GY; y += 7) { P(x0, y, w, 1, stD); for (let x = x0 + ((y >> 1) % 2) * 12; x < x0 + w; x += 24) P(x, y, 1, 7, stD); }
  P(x0, GY - 74, w, 4, stL); P(x0, GY - 128, w, 3, stL);
  for (let px = x0 + 14; px < x0 + w - 8; px += 40) { P(px - 2, GY - H, 5, H - 74, stL); P(px + 2, GY - H, 1, H - 74, stD); }
  for (let bx = x0 + 22; bx < x0 + w - 24; bx += 40) {
    P(bx, GY - 120, 16, 34, win); P(bx + 1, GY - 119, 14, 32, '#6a7a8a'); P(bx + 7, GY - 120, 2, 34, win); P(bx - 3, GY - 122, 22, 2, stL); for (let i = 0; i < 22; i++) P(bx - 3 + i, GY - 126 + Math.round(Math.abs(i - 11) * 0.35), 1, 2, stD);
    P(bx + 2, GY - 170, 12, 22, win); P(bx + 3, GY - 169, 10, 20, '#6a7a8a'); P(bx + 1, GY - 172, 14, 2, stL);
  }
  // porte ad arco: l'ingresso degli artisti e le uscite di sicurezza
  for (const [dx, c] of [[60, '#3a2a1e'], [200, '#5a2a1e']]) { const dx0 = x0 + dx; P(dx0, GY - 50, 26, 50, '#2a1e16'); for (let i = 0; i < 26; i++) { const u = (i - 12.5) / 13, hh = Math.round(Math.sqrt(Math.max(0, 1 - u * u)) * 8); P(dx0 + i, GY - 58, 1, 8 - hh, st); } P(dx0 + 3, GY - 46, 20, 46, c); P(dx0 + 12, GY - 46, 2, 46, '#1a120c'); P(dx0 - 2, GY - 60, 30, 3, stL); }
  P(x0 + 236, GY - 66, 34, 10, '#2a2a2a'); P(x0 + 237, GY - 65, 32, 8, '#f4ead8'); P(x0 + 241, GY - 63, 24, 1, '#2a1a10'); P(x0 + 243, GY - 60, 20, 1, '#8a7a6a');   // targa "ingresso artisti"
  // le bacheche con le locandine della stagione
  [[x0 + 100, '#7a1c22', '#f2d21a'], [x0 + 118, '#1e3a6a', '#f4ead8'], [x0 + 136, '#2a2a2a', '#c0392b'], [x0 + 154, '#c8902a', '#2a1a10'], [x0 + 284, '#5a3a7a', '#ffb3c8'], [x0 + 302, '#3c5a3a', '#e8c050']].forEach(([x, a, b]) => locandina(x, GY - 52, '', a, b));
}
let VIATEATRO_PERSP;
function drawViaTeatroPersp(off) { viaProspettiva(off, VIATEATRO_PERSP); }
function accademiaFacade(x0, scale = 1) {
  // Palazzo Ducale / Accademia Militare: prospetto barocco simmetrico,
  // tre livelli, avancorpo centrale, portale monumentale, cornici e balaustre.
  X.save(); X.translate(x0, GY); X.scale(scale, scale);
  const R = (x, bottom, w, h, c) => P(x, -bottom - h, w, h, c);
  const wall = '#c9a77c', wallL = '#e0c29a', wallH = '#f0d8b2', wallD = '#9b7854';
  const trim = '#f1dfc2', dark = '#493a32', glass = '#34424d', glassL = '#627783';
  const Wc = 650, wingTop = 174, centerX = 218, centerW = 214;
  // facciata lunga con zoccolo in pietra e cornicione continuo
  R(0, 0, Wc, wingTop, wall); R(0, 0, 7, wingTop, wallL); R(Wc - 7, 0, 7, wingTop, wallD);
  R(0, 12, Wc, 5, wallD); R(0, 17, Wc, 2, trim);
  R(0, 70, Wc, 4, wallD); R(0, 74, Wc, 2, trim);
  R(0, 124, Wc, 4, wallD); R(0, 128, Wc, 2, trim);
  // ali laterali leggermente arretrate e padiglioni d'angolo
  R(0, 0, 92, 187, wallL); R(Wc - 92, 0, 92, 187, wallL);
  R(0, 184, Wc, 4, wallD); R(0, 188, Wc, 3, trim);
  for (const ax of [0, Wc - 86]) {
    R(ax, 178, 86, 8, wallD); R(ax + 7, 181, 72, 2, trim);
    for (let q = 0; q < 4; q++) R(ax + 12 + q * 18, 188, 3, 8, trim);
  }
  // avancorpo centrale più alto, come il blocco d'onore del Palazzo Ducale
  R(centerX, 0, centerW, 206, wallL); R(centerX - 7, 202, centerW + 14, 5, wallD);
  R(centerX - 6, 207, centerW + 12, 3, trim); R(centerX + 8, 196, centerW - 16, 3, wallH);
  // risalti centrali e pilastri verticali che incorniciano i piani
  for (const px of [centerX + 8, centerX + 38, centerX + centerW - 42, centerX + centerW - 12]) {
    R(px, 0, 5, 204, wallD); R(px + 1, 0, 2, 204, wallH);
    R(px - 3, 69, 11, 4, trim); R(px - 3, 123, 11, 4, trim); R(px - 4, 201, 13, 4, trim);
  }
  // finestre con cornici, davanzali e architravi modanati
  const win = (wx, bottom, ww, hh, ornate = false) => {
    R(wx - 4, bottom - 2, ww + 8, hh + 5, wallD);
    R(wx, bottom, ww, hh, dark); R(wx + 2, bottom + 2, ww - 4, hh - 4, glass);
    R(wx + Math.floor(ww * 0.48), bottom + 2, 2, hh - 4, '#a99b84');
    R(wx + 2, bottom + 2, Math.max(2, Math.floor(ww * 0.25)), hh - 4, glassL);
    R(wx - 5, bottom + hh + 3, ww + 10, 3, trim); R(wx - 3, bottom - 4, ww + 6, 2, wallH);
    if (ornate) { R(wx - 2, bottom + hh + 6, ww + 4, 2, wallD); R(wx + Math.floor(ww/2) - 2, bottom + hh + 6, 4, 3, trim); }
  };
  // tre file di finestre sulle ali
  for (let floor = 0; floor < 3; floor++) {
    const bottom = [142, 89, 28][floor];
    for (let wx = 17; wx < Wc - 15; wx += 37) {
      if (wx > centerX - 8 && wx < centerX + centerW + 8) continue;
      win(wx, bottom, 17, floor === 2 ? 28 : 25, floor === 0);
    }
  }
  // finestre del corpo centrale, più alte e decorate
  for (const [bottom, ww, hh] of [[164, 24, 29], [111, 26, 31], [31, 22, 35]]) {
    for (let k = 0; k < 5; k++) win(centerX + 18 + k * 37, bottom, ww, hh, true);
  }
  // portale centrale monumentale, con arco scuro, colonne e balcone sovrastante
  R(centerX + 76, 0, 62, 64, wallD); R(centerX + 82, 0, 50, 58, dark);
  R(centerX + 88, 0, 38, 52, '#201e1b');
  // arco a tutto sesto del portale
  for (let dx = 0; dx < 50; dx++) {
    const u = (dx + 0.5 - 25) / 25, rise = Math.round(17 * Math.sqrt(Math.max(0, 1 - u*u)));
    P(centerX + 82 + dx, -64 - rise, 1, rise + 2, trim);
  }
  for (const px of [centerX + 67, centerX + 142]) {
    R(px, 0, 9, 67, wallH); R(px - 3, 0, 15, 5, wallD); R(px - 4, 66, 17, 5, trim);
    R(px - 3, 66, 15, 3, wallD); R(px - 2, 70, 13, 3, trim);
  }
  R(centerX + 60, 70, 108, 5, trim); R(centerX + 57, 75, 114, 3, wallD);
  R(centerX + 72, 78, 84, 9, wallL); R(centerX + 78, 83, 72, 2, trim);
  // balcone d'onore con balaustra e finestre centrali
  R(centerX + 54, 124, 106, 4, wallD); R(centerX + 57, 128, 100, 3, trim);
  for (let k = 0; k < 22; k++) R(centerX + 59 + k * 4, 131, 2, 9, wallH);
  R(centerX + 54, 140, 106, 3, wallD);
  // timpano barocco a gradoni sopra il corpo centrale
  R(centerX + 42, 207, 130, 5, wallD); R(centerX + 46, 212, 122, 3, trim);
  for (let dx = 0; dx <= 122; dx++) {
    const h = Math.round(31 * (1 - Math.abs(dx - 61) / 61));
    if (h > 0) { R(centerX + 46 + dx, 215, 1, h, dx < 61 ? wallL : wall); R(centerX + 46 + dx, 215 + h, 1, 2, trim); }
  }
  R(centerX + 92, 222, 30, 12, wallH); R(centerX + 94, 224, 26, 8, wallD);
  R(centerX + 97, 225, 20, 6, '#34414a'); R(centerX + 104, 225, 2, 6, trim);
  // cornice e balaustra del tetto, piccoli obelischi ai lati
  R(0, 190, Wc, 3, wallD); R(0, 193, Wc, 2, trim);
  for (let q = 0; q < 26; q++) R(12 + q * 25, 195, 3, 7, trim);
  for (const px of [centerX + 14, centerX + centerW - 18]) { R(px, 200, 4, 11, wallD); R(px - 2, 211, 8, 3, trim); R(px + 1, 214, 2, 5, wallD); }
  // cancellata e piazza in primo piano
  R(-12, -4, Wc + 24, 4, '#d5c5a8'); R(-12, -1, Wc + 24, 1, '#9a876a');
  for (let q = 0; q < 44; q++) { const gx = -6 + q * 15; R(gx, 0, 1, 16, '#554b3f'); R(gx - 2, 16, 5, 2, '#554b3f'); }
  X.restore();
}
export const FOUNTAIN_X = 325, FOUNTAIN_L = 640;
// --- Il monumento a Enzo Ferrari (dalle foto): colonna di bronzo scuro piena di figure in rilievo — in basso gli uomini
// in piedi, in mezzo i meccanici chini sulla macchina da corsa, in alto le figure con le braccia alzate — che finisce
// in un'ala/fiamma piegata verso destra; poggia su un plinto scuro sopra un masso di granito chiaro. Accanto, le bandiere.
function ferrariMonument(cx) {
  const bL = '#857e72', bM = '#4a463f', bD = '#2a2724', bDD = '#1a1816', gr = '#d8d6d0', grL = '#eeede8', grD = '#a8a69e';
  // masso di granito, irregolare, con la luce da sinistra
  for (let i = -30; i <= 30; i++) { const t = Math.round(16 - (i * i) / 70 + ((i * 7) % 5 === 0 ? 1 : 0)); P(cx + i, GY - t, 1, t, i < -12 ? grL : i < 14 ? gr : grD); P(cx + i, GY - t, 1, 1, '#f8f8f4'); }
  for (const [x, y] of [[-14, 8], [6, 5], [18, 10], [-4, 11]]) P(cx + x, GY - y, 4, 1, grD);
  // plinto
  P(cx - 17, GY - 22, 34, 7, bM); P(cx - 17, GY - 22, 34, 1, bL); P(cx + 9, GY - 22, 8, 7, bD);
  // la colonna: sagoma con il rigonfiamento in mezzo, ombreggiata a mano come un volume tondo
  const y0 = GY - 22, H = 96, hw = v => Math.round(13 + 5 * Math.sin(Math.PI * Math.min(1, v * 1.4)) - (v > 0.75 ? (v - 0.75) * 24 : 0));
  for (let j = 0; j < H; j++) {
    const v = j / H, off = Math.round(v * 3), y = y0 - j - 1, jl = [0, 1, 2, 1, 0, 2, 1][(j >> 2) % 7], jr = [1, 0, 2, 2, 0, 1, 0][(j >> 2) % 7], w = hw(v);
    for (let i = -w - jl; i <= w + jr; i++) { const u = (i + w) / (2 * w), n = (i * 13 + j * 7) % 11; P(cx + off + i, y, 1, 1, u < 0.18 ? (n < 4 ? bL : bM) : u < 0.62 ? (n < 2 ? bL : n > 8 ? bD : bM) : u < 0.85 ? bD : bDD); }
  }
  // ala/fiamma in cima: una massa piena che sale e si piega verso destra, con le ciocche incise
  const wy = y0 - H + 6, wx0 = cx + 3;
  for (let q = 0; q <= 40; q++) {
    const t = q / 40, c = Math.round(wx0 + t * t * 24), y = Math.round(wy - t * 40), wl = Math.round(12 * (1 - t) + 2), wr = Math.round(6 * (1 - t) + 1);
    for (let i = -wl; i <= wr; i++) { const u = (i + wl) / (wl + wr + 1), n = (i * 5 + q * 3) % 7; P(c + i, y, 1, 1, u < 0.25 ? (n < 3 ? bL : bM) : u < 0.7 ? (n === 0 ? bL : bM) : (n < 3 ? bDD : bD)); }
    if (q % 3 === 0) for (let i = -wl; i < -wl + 3; i++) P(c + i - 1, y, 1, 1, bD);
  }
  for (let k = 0; k < 5; k++) for (let q = 0; q < 26; q++) { const t = (q + k * 3) / 40; if (t > 1) break; P(Math.round(wx0 + t * t * 24 - 6 + k * 3), Math.round(wy - t * 40), 1, 1, bDD); }
  // rilievi: figure in piedi in basso (vestiti lunghi), luce sulla testa e sulla spalla sinistra
  const fig = (x, yb, h, arm) => { P(x, yb - h, 3, h, bM); P(x, yb - h, 1, h, bL); P(x + 2, yb - h + 2, 1, h - 2, bDD); disc(x + 1, yb - h - 2, 1, bL); P(x + 1, yb - h - 3, 1, 1, '#7a756c'); if (arm) for (let q = 0; q < 6; q++) P(x + (arm > 0 ? 3 + Math.floor(q / 2) : -1 - Math.floor(q / 2)), yb - h - q, 1, 1, q < 2 ? bM : bL); P(x + 3, yb - h, 1, h, bDD); };
  for (const [dx, h] of [[-12, 15], [-6, 17], [1, 16], [7, 14]]) fig(cx + dx, y0 - 4, h, 0);
  // in mezzo: la monoposto con le ruote e i meccanici chini sopra
  const my = y0 - 40;
  P(cx - 13, my, 22, 5, bM); P(cx - 13, my, 22, 1, bL); P(cx - 4, my - 3, 6, 3, bD); P(cx - 3, my - 3, 2, 1, bL);
  for (const wx of [cx - 11, cx + 6]) { disc(wx, my + 6, 3, bDD); disc(wx, my + 6, 1, bL); }
  for (const [dx, f] of [[-10, 1], [4, -1]]) { P(cx + dx, my - 9, 3, 7, bM); P(cx + dx, my - 9, 1, 7, bL); P(cx + dx + f * 2, my - 11, 3, 3, bM); disc(cx + dx + f * 3 + 1, my - 11, 1, bL); P(cx + dx + f * 4, my - 6, 1, 4, bL); }
  P(cx + 10, my - 6, 3, 10, bM); disc(cx + 11, my - 8, 1, bL);                                   // meccanico in piedi con la ruota
  disc(cx + 14, my + 2, 3, bDD); disc(cx + 14, my + 2, 1, bM);
  P(cx - 16, my + 10, 32, 2, bDD); P(cx - 16, my - 14, 34, 2, bDD);                                // le "mensole" del rilievo
  // in alto: figure con le braccia alzate verso l'ala
  for (const [dx, h, arm] of [[-11, 18, -1], [-5, 20, 1], [1, 19, 0], [7, 17, 1]]) fig(cx + 2 + dx, y0 - 58, h, arm);
}
function ferrariFlags(x0) {
  // quattro aste con le bandiere: gialla, Italia, il gialloblù della città, Europa
  const flags = [
    (x, y) => { P(x, y, 17, 22, '#f2c81c'); P(x, y, 17, 1, '#f8dc5a'); },
    (x, y) => { P(x, y, 6, 22, '#2e8a3a'); P(x + 6, y, 5, 22, '#f2f2ee'); P(x + 11, y, 6, 22, '#c8302a'); },
    (x, y) => { P(x, y, 17, 11, '#f2c81c'); P(x, y + 11, 17, 11, '#2e5aa8'); },
    (x, y) => { P(x, y, 17, 22, '#1e3a9a'); for (let a = 0; a < 12; a++) P(Math.round(x + 8 + 5 * Math.cos(a * Math.PI / 6)), Math.round(y + 11 + 5 * Math.sin(a * Math.PI / 6)), 1, 1, '#f2d21c'); }
  ];
  flags.forEach((f, k) => {
    const x = x0 + k * 26, h = 104 - k * 3;
    P(x, GY - h, 2, h, '#a8b0b8'); P(x, GY - h, 1, h, '#d8dee4'); disc(x + 1, GY - h - 1, 1, '#c8ced4');
    f(x + 2, GY - h + 4);
    for (let y = 0; y < 22; y += 4) P(x + 2 + 15, GY - h + 4 + y, 2, 2, 'rgba(0,0,0,0.18)'); // pieghe
  });
}
// interni
export const DUOMO_FLAMES = [];
let QUADRI_DUOMO;
export function drawQuadriDuomo(off, alpha, m, gg = window.__G, VW = W) {
  if (!QUADRI_DUOMO.size) return;
  const L = 960, s0 = Math.floor(-(((off % L) + L) % L)), sm = gg.imageSmoothingEnabled;
  gg.imageSmoothingEnabled = VW !== W;
  for (let base = s0; base < VW; base += L) for (const q of QUADRI_DUOMO.values()) {
    const fx = base + q.x; if (fx + q.w < 0 || fx > VW) continue;
    const a = mefFade(alpha, m, fx + q.w / 2); if (a <= 0.01) continue;
    if (!q.cv) q.cv = dipinto(q.kind, q.w, q.h, q.seed);
    gg.globalAlpha = a; gg.drawImage(dipTinto(q, ZONES.duomo.out), fx, q.y, q.w, q.h);
  }
  gg.globalAlpha = 1; gg.imageSmoothingEnabled = sm;
}

// Variabili di questo modulo che altri moduli devono poter assegnare (un import non si può riassegnare):
export const assegnaCambioScenaT = (v) => (cambioScenaT = v);

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaSceneGallucciTaglioEFerrari() {
  Z.gallucciFront = zoneStrip(600, L => {
    for (let k = 0; k < 4; k++) catenary(k * 150, k * 150 + 150, 44, 10 + (k % 2) * 6);
    const shirts = ['#c0392b', '#2f6e8e', '#f5d142', '#3c7a3a', '#8e44ad', '#ffffff', '#e67e22'];
    // Tavoli in primo piano: passano davanti alla facciata e rendono visibile la piazzetta del Griffin.
    [142, 180, 218, 256, 294, 332, 370, 408, 446].forEach((tx, k) => {
      const top = GY - (k % 3 === 1 ? 22 : 19);
      P(tx - 8, top, 17, 3, '#6b4226'); P(tx - 7, top + 3, 2, GY - top - 3, '#4a3020');
      P(tx + 5, top + 3, 2, GY - top - 3, '#4a3020');
      P(tx - 10, top - 2, 21, 2, '#9a6a3c');
      P(tx - 3, top - 5, 3, 3, '#f5f0e0'); P(tx + 3, top - 5, 3, 3, '#e8dcc0');
      if (k % 2 === 0) { P(tx - 1, top - 8, 2, 3, '#c96a1a'); P(tx + 3, top - 8, 2, 3, '#3a1a0a'); }
      seated(tx - 13, 1, shirts[k % shirts.length]);
      seated(tx + 13, -1, shirts[(k + 3) % shirts.length]);
      if (k % 3 === 0) person(tx + 18, GY, shirts[(k + 2) % shirts.length]);
    });
    // Due piccoli ombrelloni e vasi fioriti sul perimetro della piazzetta.
    for (const [cx, col] of [[202, '#4c7d45'], [386, '#9b3e3e']]) {
      for (let i = -13; i <= 13; i++) P(cx + i, GY - 48 + Math.round(Math.abs(i) * 0.3), 1, 3, i % 4 ? col : '#e5d2a5');
      P(cx, GY - 46, 1, 30, '#5a4a3a');
    }
    for (const x of [118, 486]) { P(x, GY - 14, 9, 9, '#8a5a32'); disc(x + 4, GY - 18, 6, '#3f7a35'); }
  });
  Z.taglioBack = zoneStrip(1000, L => { const r = rng(105); streetOf(L, r, ['shop', 'shop', 'shop', 'door'], { balconi: 0.4, flags: 0.3 }); });
  Z.taglioFront = zoneStrip(560, L => {
    for (let k = 0; k < 4; k++) { catenary(k * 140, k * 140 + 140, 30, 10); catenary(k * 140 + 70, k * 140 + 210, 56, 8); }
  });
  VIATEATRO_PERSP = {
    L: 1000, v0: 430, v1: 650, hz: GY - 72, Z: 3.6, hL: 215, hR: 225,
    palL: [HPAL[5], HPAL[0], HPAL[4], HPAL[2]], palR: [HPAL[1], HPAL[3], HPAL[5], HPAL[0]],
    fondo: (x0, x1, Z, yb) => {
      const w = x1 - x0, cxm = (x0 + x1) / 2, sc = (w * 1.15) / 320;
      if (!VIATEATRO_PERSP.img) { const [c, x] = mk(330, 300), keep = X; assegnaX(x); X.translate(-345, 300 - GY); teatroClose(350); assegnaX(keep); VIATEATRO_PERSP.img = c; }
      const sm = X.imageSmoothingEnabled; X.imageSmoothingEnabled = true; X.drawImage(VIATEATRO_PERSP.img, cxm - 165 * sc, yb - 300 * sc, 330 * sc, 300 * sc); X.imageSmoothingEnabled = sm;
    }
  };
  Z.viaTeatroBack = zoneStrip(1000, L => {
    const r = rng(2201);
    porticoArcade(L, r);
    P(0, GY - 4, L, 4, '#b8a98e');
    // le locandine della stagione sotto il portico
    [[40, '', '#7a1c22', '#f2d21a'], [140, '', '#1e3a6a', '#f4ead8'], [240, '', '#2a2a2a', '#c0392b'], [760, '', '#c8902a', '#2a1a10'], [860, '', '#b02a2a', '#1a1a1a']].forEach(([x, t, a, b]) => locandina(x, GY - 58, t, a, b));
    fiancoTeatro(380, 330);
    // la targa della via e del teatro, a muro
  });
  Z.viaTeatroFront = zoneStrip(600, L => {
    for (let i = 30; i < L; i += 150) lampPost(i, 52);
    // gente elegante che va a teatro: abiti scuri, vestiti lunghi, il programma di sala in mano
    for (const [x, c, d] of [[70, '#1a1a1a', 0], [82, '#7a1c22', 1], [180, '#1a1a2a', 0], [192, '#2a4a6a', 1], [330, '#1a1a1a', 0], [342, '#5a2a5a', 1], [470, '#2a2a2a', 0], [520, '#c8a050', 1]]) {
      person(x, GY, c, '#e8b98f', d ? '#6b3a1e' : '#2a1a10', d ? c : '#1a1a1a');
      if (d) { P(x - 2, GY - 6, 7, 5, c); } else P(x + 4, GY - 11, 3, 4, '#f4ead8');
    }
    for (const bx of [250, 560]) X.drawImage(BIKE_PARKED, bx, GY - 16);
  });
  Z.teatroBack = zoneStrip(1000, L => { const r = rng(106); streetOf(L, r, ['portico', 'door'], { to: 330 }); teatroClose(350); streetOf(L, r, ['door', 'portico'], { from: 660 }); });
  Z.teatroFront = zoneStrip(640, L => {
    for (let i = 40; i < L; i += 160) lampPost(i, 52);
    // la statua di Pavarotti a destra del Teatro Comunale (le note che canta le aggiunge drawPavarottiLive)
    statuaPavarotti(PAVAROTTI_X, GY);

  });
  Z.ducaleBack = zoneStrip(1000, L => piazzaRoma(L));
  Z.ducaleFront = zoneStrip(640, L => {
    for (let i = 20; i < L; i += 200) lampPost(i, 52);
    P(280, GY - 14, 90, 14, '#d8ccb4'); P(278, GY - 16, 94, 3, '#f0e6d2'); P(284, GY - 12, 82, 6, '#5b9fc4');
    P(320, GY - 30, 10, 16, '#d8ccb4'); P(316, GY - 32, 18, 3, '#f0e6d2');
    for (let k = 0; k < 4; k++) person(420 + k * 16, GY, k % 2 ? '#1f2a44' : '#2a3a2a', '#e8b98f', '#1a1a1a', '#1f2a44');
  });
  Z.giardiniBack = [0, 1, 2, 3].map(s => { const c = zoneStrip(900, L => { const r = rng(108); for (let i = 0; i < 6; i++) bigTree(30 + i * 60 + Math.floor(r() * 20), 70 + Math.floor(r() * 30), 28, s, 0.25); palazzina(420); for (let i = 0; i < 4; i++) bigTree(700 + i * 55, 80 + Math.floor(r() * 20), 30, s, 0.25); for (let i = 0; i < L; i += 5) P(i, GY - 26, 1, 26, '#2f2a26'); P(0, GY - 26, L, 2, '#2f2a26'); for (let i = 0; i < L; i += 5) P(i, GY - 29, 1, 3, '#2f2a26'); }); if (s === 3) snowCap(c, 2); return c; });
  Z.giardiniFront = [0, 1, 2, 3].map(s => { const c = zoneStrip(560, L => {
    for (const tx of [60, 300, 470]) bigTree(tx, 100, 34, s);
    for (let i = 0; i < L; i += 12) disc(i, GY - 6, 7, s === 3 ? '#dfe7ef' : '#3f7a35');
    // prato libero: qualche panchina, zaini e bottiglie dei ragazzi sull'erba
    for (const bx of [10, 250, 520]) { P(bx, GY - 7, 22, 2, '#7a5236'); P(bx, GY - 12, 22, 2, '#7a5236'); P(bx + 1, GY - 5, 2, 5, '#2a2a2a'); P(bx + 19, GY - 5, 2, 5, '#2a2a2a'); P(bx + 1, GY - 12, 1, 7, '#2a2a2a'); P(bx + 20, GY - 12, 1, 7, '#2a2a2a'); }
    for (const [zx, c] of [[70, '#2f6e8e'], [78, '#c0392b'], [232, '#3c7a3a']]) { P(zx, GY - 5, 6, 5, c); P(zx + 1, GY - 6, 4, 1, shadeC(c, -0.3)); }
    for (const bx of [84, 88, 236]) { P(bx, GY - 5, 2, 5, '#7a4a14'); P(bx, GY - 6, 2, 1, '#e8d070'); }
    lampPost(250, 50); lampPost(400, 50);
   }); if (s === 3) snowCap(c, 2); return c; });
  Z.trattoriaBack = zoneStrip(1000, L => { const r = rng(109); streetOf(L, r, ['trattoria', 'trattoria', 'door'], { balconi: 0.5 }); });
  Z.trattoriaFront = zoneStrip(560, L => {
    for (let k = 0; k < 5; k++) {
      const tx = 40 + k * 112;
      P(tx - 30, GY - 70, 60, 3, '#6b4a2f'); P(tx - 28, GY - 67, 2, 67, '#6b4a2f'); P(tx + 26, GY - 67, 2, 67, '#6b4a2f');
      for (let i = -30; i < 30; i++) { if (i % 2) P(tx + i, GY - 73, 1, 3, '#3f7a35'); if (i % 5 === 0) P(tx + i, GY - 67, 1, 6, '#4f8a3a'); if (i % 9 === 0) P(tx + i, GY - 63, 3, 3, '#6b2a6b'); }
      P(tx - 10, GY - 16, 21, 3, '#ffffff'); for (let i = -10; i < 11; i += 2) P(tx + i, GY - 16, 1, 1, '#d23a2a'); P(tx - 10, GY - 13, 21, 2, '#d23a2a'); P(tx - 1, GY - 11, 2, 11, '#5a4a3a');
      seated(tx - 15, 1, ['#c0392b', '#2f6e8e', '#f5d142', '#3c7a3a'][k % 4]); seated(tx + 15, -1, ['#8e44ad', '#ffffff', '#e67e22', '#1f4f9e'][k % 4]);
      P(tx - 2, GY - 23, 2, 7, '#3a5a2a'); P(tx + 3, GY - 19, 4, 2, '#e8c070'); P(tx - 6, GY - 19, 4, 2, '#f3ead6');
    }
  });
  Z.parcoBack = [0, 1, 2, 3].map(s => { const c = zoneStrip(900, L => { P(0, GY - 70, L, 70, mix(['#79b85a', '#5f9a48', '#9a9a4a', '#dfe7ef'][s], '#c4d0e4', 0.3)); const r = rng(71); for (let i = 0; i < 40; i++) bigTree(Math.floor(r() * L), 30 + Math.floor(r() * 40), 16 + Math.floor(r() * 10), s, 0.35); for (let i = 0; i < 8; i++) { const x = 30 + i * 110 + Math.floor(r() * 30); if (x > 330 && x < 790) continue; P(x, GY - 150, 3, 150, mix('#5e4128', '#c4d0e4', 0.35)); if (s !== 3) for (let dy = 0; dy < 80; dy++) { const hw = Math.round(7 * Math.sin(Math.PI * dy / 80)); P(x + 1 - hw, GY - 175 + dy, hw * 2 + 1, 1, mix(['#6aa04a', '#3f7a35', '#c98a3a'][s], '#c4d0e4', 0.35)); } }
    // il laghetto: acqua (ghiacciata d'inverno), riflessi, canne, pontile in legno e un isolotto con l'albero
    const lx = 360, lw = 220, ly = GY - 44, water = s === 3 ? '#cfe4ef' : '#4f93c0', hi = s === 3 ? '#ffffff' : '#8cc4e4';
    for (let j = 0; j < 30; j++) { const hw = Math.round(lw / 2 * Math.sqrt(1 - ((j - 15) / 15) ** 2)); P(lx + lw / 2 - hw, ly + j, hw * 2, 1, j < 2 ? '#3f7a8a' : water); }
    for (let k = 0; k < 9; k++) P(lx + 30 + k * 18 + (k % 3) * 4, ly + 6 + (k * 7) % 18, 8 + (k % 3) * 3, 1, hi);
    for (const cx of [lx + 8, lx + lw - 16]) for (let q = 0; q < 6; q++) { P(cx + q * 2, ly + 2 - (q % 3) * 3, 1, 10 + (q % 3) * 3, s === 2 ? '#a88a3a' : '#5a7a3a'); P(cx + q * 2, ly - 2 - (q % 3) * 3, 1, 3, '#7a5a3a'); }
    P(lx + 140, ly + 12, 40, 3, '#8a6a4a'); for (const px of [lx + 142, lx + 158, lx + 176]) P(px, ly + 15, 2, 6, '#6a4a2a');
    disc(lx + 70, ly + 16, 8, s === 3 ? '#e6edf5' : '#6aa04a'); P(lx + 69, ly + 2, 2, 10, '#5e4128'); if (s !== 3) disc(lx + 70, ly, 7, ['#7ac143', '#3f7a35', '#c98a3a'][s]);
    ferrariFlags(612); ferrariMonument(735);
  }); if (s === 3) snowCap(c, 2); return c; });
  Z.parcoFront = [0, 1, 2, 3].map(s => { const c = zoneStrip(600, L => { const r = rng(72); P(0, GY - 8, L, 8, ['#5aa045', '#3f8a35', '#7a8a3a', '#e6edf5'][s]); for (const tx of [40, 150, 380, 520]) bigTree(tx, 90 + Math.floor(r() * 30), 32 + Math.floor(r() * 6), s); for (const bx of [100, 440]) { P(bx, GY - 10, 26, 3, '#7a5236'); P(bx, GY - 17, 26, 3, '#7a5236'); P(bx + 1, GY - 8, 2, 8, '#3a2a20'); P(bx + 23, GY - 8, 2, 8, '#3a2a20'); } lampPost(10, 46); lampPost(340, 46); person(470, GY, '#e67e22'); }); if (s === 3) snowCap(c, 2); return c; });
  Z.mefOutBack = zoneStrip(1100, L => { const r = rng(110); streetOf(L, r, ['door', 'portico'], { to: 120 }); mefOutside(140); });
  Z.mefOutFront = zoneStrip(600, L => { lampPost(60, 50); lampPost(360, 50); for (let k = 0; k < 4; k++) { P(150 + k * 10, GY - 70, 1, 70, '#9a9a9a'); P(151 + k * 10, GY - 70, 7, 9, k % 2 ? '#ffd21f' : '#c0392b'); } person(260, GY, '#c0392b'); person(280, GY, '#ffd21f'); person(470, GY, '#2f6e8e'); });
  Z.masOutBack = zoneStrip(1000, L => { const r = rng(111); streetOf(L, r, ['door', 'shop'], { to: 140 }); maseratiOutside(160); });
  Z.masOutFront = zoneStrip(600, L => { for (let i = 0; i < L; i += 6) P(i, GY - 20, 1, 20, '#9aa0a3'); P(0, GY - 20, L, 2, '#9aa0a3'); P(0, GY - 10, L, 1, '#9aa0a3'); lampPost(100, 56); lampPost(400, 56); });
  QUADRI_DUOMO = new Map();
  Z.duomoIn = zoneStrip(960, L => {
    P(0, 0, L, GY, '#9a4f37');
    for (let y = 0; y < GY; y += 4) { P(0, y + 3, L, 1, '#86432e'); for (let x = ((y / 4) % 2) * 4; x < L; x += 8) P(x, y, 1, 3, '#86432e'); }
    const bay = 120, r = rng(112);
    for (let b = 0; b < L / bay; b++) {
      const x0 = b * bay, cx = x0 + bay / 2;
      for (let x = x0; x < x0 + bay; x++) { const u = (x - cx) / (bay / 2), ya = Math.round(80 - 50 * Math.sqrt(Math.max(0, 1 - u * u))); P(x, 0, 1, ya, mix('#e2d4bc', '#b9a58a', Math.abs(u))); P(x, ya, 1, 4, '#7a3a28'); }
      for (let k = 0; k < 60; k++) { P(x0 + k, Math.round(k * 0.8), 2, 2, '#8a4a34'); P(x0 + bay - 2 - k, Math.round(k * 0.8), 2, 2, '#8a4a34'); }
      for (let k = 0; k < 3; k++) { P(cx - 24 + k * 18, 92, 10, 28, '#3a2420'); P(cx - 22 + k * 18, 90, 6, 2, '#3a2420'); }
      P(cx - 30, 120, 60, 3, '#c9b59a');
      bigArch(x0 + 16, bay - 32, 140, '#3a2420'); archOutline(x0 + 16, bay - 32, 140, '#c9b59a');
      P(cx - 4, 176, 8, 26, '#ffe9b0'); P(cx - 2, 174, 4, 2, '#ffe9b0');
      const kind = Math.floor(r() * 3);
      { // pala d'altare: cornice dorata e la scena sacra (disegnata fine sopra la scena)
        P(cx - 26, GY - 84, 52, 44, '#6b3a28'); P(cx - 24, GY - 82, 48, 40, '#c9a24a'); P(cx - 23, GY - 81, 46, 1, '#f0d070'); P(cx - 22, GY - 80, 44, 36, '#2a2018');
        for (let q = 0; q < 52; q += 4) { P(cx - 26 + q, GY - 84, 2, 1, '#e8c060'); P(cx - 26 + q, GY - 41, 2, 1, '#8a6a2a'); }
        P(cx - 30, GY - 40, 60, 4, '#c9b59a'); P(cx - 28, GY - 36, 56, 36, '#b9a58a'); P(cx - 22, GY - 32, 44, 28, '#a8946e'); P(cx - 4, GY - 26, 8, 10, '#c9a24a');
        const kq = 12 + ((b * 5 + 3) % 6), q0 = { x: cx - 22, y: GY - 80, w: 44, h: 36, kind: kq, seed: 900 + b * 37, cv: null };
        if (!QUADRI_DUOMO.has(b)) QUADRI_DUOMO.set(b, q0);
        const q = QUADRI_DUOMO.get(b), cu = X.__cull;
        if (!cu || X.__tf || !(q.x > cu[1] || q.x + q.w < cu[0])) { if (!q.cv) q.cv = dipinto(q.kind, q.w, q.h, q.seed); const sm = X.imageSmoothingEnabled; X.imageSmoothingEnabled = true; X.drawImage(q.cv, q.x, q.y, q.w, q.h); X.imageSmoothingEnabled = sm; }
        if (kind === 1) { P(cx - 2, GY - 96, 4, 12, '#e8dcc6'); P(cx - 6, GY - 93, 12, 3, '#e8dcc6'); }
      }
      P(x0 - 8, 130, 16, GY - 130, '#7d3f2c'); P(x0 - 8, 130, 4, GY - 130, '#9a5a42'); P(x0 - 11, 124, 22, 6, '#c9b59a'); P(x0 - 11, GY - 12, 22, 12, '#c9b59a');
      X.fillStyle = 'rgba(255,236,190,0.08)'; for (let y = 120; y < GY; y++) X.fillRect(cx + Math.round((y - 120) * 0.4) - 8, y, 16, 1);
    }
  });
  Z.duomoInFront = zoneStrip(640, L => {
    for (let i = 0; i < L; i += 80) { P(i + 6, GY - 16, 60, 4, '#6b4226'); P(i + 6, GY - 30, 3, 30, '#5a3a24'); P(i + 6, GY - 30, 60, 3, '#5a3a24'); P(i + 62, GY - 12, 3, 12, '#5a3a24'); P(i + 30, GY - 12, 3, 12, '#5a3a24'); }
    for (let i = 60; i < L; i += 200) { P(i, 0, 1, 60, '#3a2a20'); P(i - 14, 60, 29, 3, '#b08a3a'); P(i - 10, 63, 21, 2, '#8a6a2a'); for (let k = -12; k <= 12; k += 4) { P(i + k, 56, 1, 4, '#f6eedb'); DUOMO_FLAMES.push([i + k, 54]); } }
    const px = 380; P(px, GY - 76, 150, 6, '#d8ccb4'); P(px, GY - 70, 150, 4, '#b9745c');
    for (let k = 0; k < 7; k++) { P(px + 6 + k * 22, GY - 66, 5, 66, '#c96a5a'); P(px + 4 + k * 22, GY - 68, 9, 3, '#e8dcc6'); }
    for (let k = 0; k < 6; k++) archOutline(px + 11 + k * 22, 17, GY - 64, '#e8dcc6');
    lion(px - 10, GY, 1); lion(px + 144, GY, -1);
    for (const cx of [120, 300]) { P(cx - 14, GY - 34, 29, 3, '#8a6a2a'); P(cx - 1, GY - 31, 3, 31, '#8a6a2a'); P(cx - 8, GY - 3, 17, 3, '#8a6a2a'); for (let k = -12; k <= 12; k += 3) { P(cx + k, GY - 40, 1, 6, '#f6eedb'); DUOMO_FLAMES.push([cx + k, GY - 42]); } }
  });
}

// --- La statua di Luciano Pavarotti fuori dal Teatro Comunale: piedistallo chiaro, il Maestro in bronzo a braccia aperte
// con il fazzoletto bianco in mano. È la mascotte della PN: è anche nel libro degli eventi (33). gy = la terra.
export const PAVAROTTI_X = 560;   // nella striscia davanti del teatro, larga 640
export function statuaPavarotti(px, gy) {
  const br = '#7a5a35', brD = '#5a3f22', brL = '#a8824e';
  P(px - 10, gy - 18, 21, 18, '#d8ccb4'); P(px - 11, gy - 20, 23, 3, '#f0e6d2'); P(px - 7, gy - 12, 15, 5, '#c4b89e');   // piedistallo con la targa
  P(px - 3, gy - 25, 3, 7, brD); P(px + 1, gy - 25, 3, 7, brD);
  P(px - 5, gy - 39, 11, 15, br); P(px - 3, gy - 38, 2, 12, brL);                       // il corpo (bello robusto)
  P(px - 12, gy - 38, 8, 3, br); P(px + 5, gy - 38, 8, 3, br); P(px - 14, gy - 40, 3, 3, br); P(px + 11, gy - 40, 3, 3, br);   // le braccia aperte
  P(px - 3, gy - 47, 8, 8, br); P(px - 2, gy - 45, 6, 3, brD); P(px - 1, gy - 48, 5, 2, brD);   // la testa con la barba
  P(px + 12, gy - 43, 3, 5, '#f6f4ee');                                                  // il fazzoletto bianco
}
// le note che escono dalla statua (sale e si perdono) e la segnalazione al libro degli eventi quando è in vista
export function drawPavarottiLive(off) {
  const t = performance.now() / 1000, L = 640, s0 = Math.floor(-(((off % L) + L) % L));
  for (let base = s0; base < W + 20; base += L) {
    const x = base + PAVAROTTI_X; if (x < -30 || x > W + 30) continue;
    for (let n = 0; n < 3; n++) {
      const u = (t * 0.4 + n / 3) % 1, nx = Math.round(x + 2 + Math.sin(t * 2 + n * 2) * 6 + u * 8), ny = Math.round(GY - 50 - u * 30);
      X.globalAlpha = u < 0.75 ? 1 : (1 - u) * 4; const c = ['#ffd21f', '#ffffff', '#ff8fb0'][n];
      P(nx + 1, ny, 1, 4, c); P(nx - 1, ny + 3, 2, 2, c); P(nx + 2, ny, 2, 1, c);
    }
    X.globalAlpha = 1;
    if (x > 10 && x < W - 10) segnalaEvento('pavarotti');
  }
}
