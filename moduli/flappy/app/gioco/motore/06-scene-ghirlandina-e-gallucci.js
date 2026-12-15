// Scene: Ghirlandina in proporzione, Duomo di fianco, locali di Via Gallucci.

import { disc, GY, mix, P, rng, text, W, X } from "./00-fondamenta.js";
import { shadeC } from "./01-veicoli-e-meteo.js";
import { HPAL } from "./02-sfondo-cielo-e-citta.js";
import { zoneStrip } from "./03-sfondo-teatro-e-terreno.js";
import { lampPost, person, seated, streetOf } from "./04-rasterizzazione-e-duomo.js";
import { bigTower, duomoScaled, Z } from "./05-scene-palazzina-e-museo.js";
import { roofHouse } from "./11-stadio-e-tetti.js";
import { HAIRS, partybagParty, SKINS } from "./15-acetaia.js";
import { tipo } from "./16-aula-plenaria-e-club.js";

// Ghirlandina disegnata in proporzione: altezza ~1,65 volte la facciata
function ghirlandinaFor(s) { // s=1 -> facciata 130 unità -> torre ~215 px
  return { draw: x => bigTower(x, s), w: 34 * s };
}
function antiqueStall(x, k) {
  // banco del mercatino dell'antiquariato: tendone bianco, tavolo col panno, oggetti d'epoca
  P(x, GY - 34, 64, 3, '#f2f0ea'); for (let i = 0; i < 64; i += 8) P(x + i, GY - 31, 6, 2, '#e2ded4'); P(x + 1, GY - 31, 1, 31, '#7a7a7a'); P(x + 62, GY - 31, 1, 31, '#7a7a7a');
  P(x + 4, GY - 12, 56, 3, ['#7a1c22', '#2f4a6a', '#3c5a3a'][k % 3]); P(x + 6, GY - 9, 2, 9, '#5a3a20'); P(x + 56, GY - 9, 2, 9, '#5a3a20');
  // pendola, cornice dorata, vaso, libri, lampada, grammofono, sedia antica
  P(x + 8, GY - 22, 5, 10, '#7a4a24'); P(x + 9, GY - 21, 3, 3, '#f2ead0'); P(x + 10, GY - 16, 1, 3, '#c9a24a');
  P(x + 16, GY - 20, 10, 8, '#c9a24a'); P(x + 17, GY - 19, 8, 6, ['#5a7a9a', '#8a6a3a', '#3a5a3a'][k % 3]);
  P(x + 29, GY - 18, 4, 6, '#2f6e8e'); P(x + 30, GY - 19, 2, 1, '#2f6e8e'); P(x + 30, GY - 16, 2, 1, '#f2f2f2');
  for (let q = 0; q < 3; q++) P(x + 35 + q * 2, GY - 16, 2, 4, ['#7a1c22', '#2f4a2a', '#c8a050'][q]);
  P(x + 43, GY - 21, 1, 9, '#c9a24a'); P(x + 40, GY - 24, 7, 4, '#f2e6c0'); P(x + 49, GY - 15, 6, 3, '#3a2a1a'); P(x + 52, GY - 21, 1, 6, '#c9a24a'); P(x + 50, GY - 23, 6, 3, '#c9a24a');
  P(x + 66, GY - 14, 6, 2, '#7a4a24'); P(x + 71, GY - 22, 1, 22, '#7a4a24'); P(x + 66, GY - 12, 1, 12, '#7a4a24');
}
// --- Piazza Grande come nelle foto: il Duomo visto di fianco (lato sud), la Ghirlandina dietro l'abside, il Palazzo Comunale ---
function duomoFianco(x0, Lw) {
  const st = '#ebe4d6', stL = '#f8f4ec', stD = '#d2c7b3', stDD = '#a59880', dk = '#3e3330', red = '#c98a72', pk = '#e8d6c6';
  const Hn = 98, Hc = 112, R = (x, y, w, h, c) => P(x0 + Math.round(x), GY - Math.round(y + h), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), c);
  const arch = (x, y, w, h, c) => { const r = w / 2; R(x, y, w, h - r, c); for (let i = 0; i < Math.round(w); i++) { const u = i + 0.5 - r, hh = Math.sqrt(Math.max(0, r * r - u * u)); R(x + i, y + h - r, 1, Math.max(1, hh), c); } };
  const TX = Lw - 64;      // il transetto, più alto, all'estremità destra
  // tetto della navata (lo spiovente si vede appena) e muro
  for (let i = 0; i < TX; i++) { const t = Hn + 8 + Math.round(Math.sin(i * 0.9) * 0.3); R(i, Hn, 1, 8, i % 3 ? '#b8604a' : '#a5523e'); R(i, t, 1, 1, '#8a3e2c'); }
  R(0, 0, TX, Hn, st); R(0, 0, TX, 5, stDD); R(0, Hn - 2, TX, 2, stDD);
  // fasce di pietra alternate (marmo e pietra rosata)
  for (let y = 8; y < 56; y += 7) R(0, y, TX, 1, pk);
  // registro inferiore: grandi arcate cieche su semicolonne
  const bay = 36;
  for (let b = 0; b * bay < TX - 10; b++) {
    const bx = b * bay + 4;
    R(bx - 2, 5, 3, 54, stL); R(bx + 1, 5, 1, 54, stD);
    arch(bx + 2, 10, bay - 6, 48, stD); arch(bx + 4, 10, bay - 10, 45, mix(st, stD, 0.4));
    if (b % 2 === 1) arch(bx + bay / 2 - 3, 26, 4, 14, dk);   // monofora
  }
  // loggia: in ogni campata una trifora con le colonnine e il fondo in pietra rossa
  R(0, 60, TX, 2, stDD); R(0, 79, TX, 2, stDD);
  for (let b = 0; b * bay < TX - 10; b++) {
    const bx = b * bay + 4;
    arch(bx + 3, 62, bay - 8, 16, red);
    for (let q = 0; q < 3; q++) arch(bx + 5 + q * ((bay - 12) / 3), 62, (bay - 12) / 3 - 2, 13, dk);
    for (let q = 0; q <= 3; q++) R(bx + 4 + q * ((bay - 12) / 3), 62, 1, 11, stL);
  }
  // cleristorio con le monofore e gli archetti pensili
  for (let x = 6; x < TX - 6; x += 18) arch(x, 84, 3, 10, dk);
  for (let x = 2; x < TX - 2; x += 6) arch(x, 95, 5, 3, stD);
  // Porta dei Principi: piccolo protiro
  { const px = 58; R(px, 0, 24, 46, st); arch(px + 5, 0, 14, 34, dk); arch(px + 7, 0, 10, 30, '#5a4434'); R(px + 1, 0, 3, 40, stL); R(px + 20, 0, 3, 40, stL); R(px - 2, 44, 28, 3, stDD); for (let i = 0; i < 28; i++) R(px - 2 + i, 47, 1, Math.max(1, 6 - Math.abs(i - 14) * 0.43), '#b8604a'); }
  // Porta Regia: protiro su colonne con i leoni e la loggetta sopra, in pietra rosata
  { const px = Math.round(TX * 0.56);
    R(px, 0, 40, 80, pk); R(px, 0, 40, 4, stDD);
    arch(px + 8, 4, 24, 46, '#9a6a52'); arch(px + 10, 4, 20, 42, dk); R(px + 12, 4, 16, 30, '#6a4a34'); R(px + 19, 4, 2, 30, '#4a3424');
    for (const cx of [px + 3, px + 33]) { R(cx, 4, 4, 46, stL); R(cx + 3, 4, 1, 46, stD); R(cx - 1, 0, 6, 5, '#b89a80'); R(cx - 1, 1, 6, 2, '#c8a88a'); }
    R(px - 2, 50, 44, 3, stDD);
    for (let q = 0; q < 3; q++) arch(px + 5 + q * 11, 54, 8, 14, dk);
    R(px - 2, 69, 44, 2, stDD);
    for (let i = 0; i < 44; i++) R(px - 2 + i, 71, 1, Math.max(1, 9 - Math.abs(i - 22) * 0.4), i % 2 ? '#b8604a' : '#a5523e');
  }
  // il pulpito esterno
  { const px = Math.round(TX * 0.82); R(px, 40, 12, 9, stD); R(px, 49, 12, 2, stDD); R(px + 1, 42, 10, 1, stL); R(px + 5, 34, 2, 6, stDD); }
  // edicole (torrette) sulla facciata a sinistra
  for (const tx of [0, 14]) { R(tx, Hn + 4, 8, 16, st); R(tx, Hn + 4, 2, 16, stL); arch(tx + 3, Hn + 8, 2, 7, dk); for (let k = 0; k < 6; k++) R(tx + k * 0.6, Hn + 20 + k * 2, 8 - k * 1.2, 2, k % 2 ? st : stD); }
  // il transetto: frontone alto con rosone, croce e logge
  for (let i = 0; i < 64; i++) { const top = Hc + (1 - Math.abs(i - 32) / 32) * 24; R(TX + i, 0, 1, top, st); R(TX + i, top, 1, 1, stDD); }
  R(TX, 0, 3, Hc, stL); R(TX + 61, 0, 3, Hc, stD); R(TX, 0, 64, 5, stDD);
  for (let y = 8; y < 56; y += 7) R(TX, y, 64, 1, pk);
  for (const ax of [TX + 6, TX + 34]) { arch(ax, 10, 24, 46, stD); arch(ax + 8, 20, 8, 22, dk); }
  R(TX, 60, 64, 2, stDD); for (let q = 0; q < 6; q++) arch(TX + 4 + q * 10, 62, 7, 14, q % 2 ? dk : red);
  R(TX, 78, 64, 2, stDD);
  { const rx = x0 + TX + 32, ry = GY - 100; disc(rx, ry, 9, stDD); disc(rx, ry, 8, stD); disc(rx, ry, 6, dk); for (let a = 0; a < 12; a++) { const an = a * Math.PI / 6; for (let k = 2; k < 6; k++) P(Math.round(rx + Math.cos(an) * k), Math.round(ry + Math.sin(an) * k), 1, 1, stD); } disc(rx, ry, 2, stD); }
  R(TX + 31, Hc + 14, 2, 8, stDD); R(TX + 28, Hc + 18, 8, 2, stDD);
  for (const tx of [TX - 4, TX + 60]) { R(tx, Hc - 4, 8, 14, st); R(tx, Hc - 4, 2, 14, stL); arch(tx + 3, Hc, 2, 6, dk); for (let k = 0; k < 6; k++) R(tx + k * 0.6, Hc + 10 + k * 2, 8 - k * 1.2, 2, k % 2 ? st : stD); }
}
function comunaleGrande(x0, w) {
  const base = '#dfa070', light = '#ecb68a', dark = '#b8784a', trim = '#f3e2c6', win = '#3a3442', H = 112;
  P(x0 - 2, GY - H - 7, w + 4, 6, '#a5452b'); P(x0 - 2, GY - H - 1, w + 4, 2, '#6e2c1b');
  P(x0, GY - H, w, H, base); P(x0, GY - H, 2, H, light); P(x0 + w - 3, GY - H, 3, H, dark);
  // portico a archi su colonne bianche
  P(x0, GY - 44, w, 4, trim);
  for (let ax = x0 + 3; ax < x0 + w - 18; ax += 22) {
    P(ax + 2, GY - 38, 18, 38, '#4a3a30');
    for (let i = 0; i < 18; i++) { const u = (i - 8.5) / 9, hh = Math.round(Math.sqrt(Math.max(0, 1 - u * u)) * 8); P(ax + 2 + i, GY - 40, 1, 10 - hh, base); }
    P(ax + 4, GY - 26, 14, 26, '#6a5040'); P(ax + 6, GY - 24, 10, 12, '#ffd58a');
    P(ax - 1, GY - 40, 4, 40, '#f4ead8'); P(ax - 1, GY - 40, 1, 40, '#ffffff'); P(ax - 2, GY - 42, 6, 2, trim); P(ax - 2, GY - 3, 6, 3, '#d8ccb4');
  }
  // piani alti: finestre con le persiane e le bandiere al balcone
  for (const fy of [GY - 96, GY - 70]) for (let wx = x0 + 9; wx < x0 + w - 12; wx += 22) {
    P(wx - 1, fy - 2, 12, 2, trim); P(wx, fy, 10, 16, win); P(wx + 1, fy + 1, 8, 14, '#5a6a7a'); P(wx - 3, fy, 3, 16, '#7a3a2a'); P(wx + 10, fy, 3, 16, '#7a3a2a'); P(wx - 1, fy + 16, 12, 2, trim);
  }
  P(x0, GY - 54, w, 2, trim);
  for (let fx = x0 + 14; fx < x0 + w - 20; fx += 44) { P(fx, GY - 62, 1, 9, '#5a5a5a'); const c = [['#2a8a3a', '#ffffff', '#d42a1c'], ['#2a4aa8', '#f2d21a', '#2a4aa8'], ['#f2d21a', '#2a4aa8', '#f2d21a']][(fx >> 3) % 3]; for (let q = 0; q < 3; q++) P(fx + 1 + q * 3, GY - 62, 3, 6, c[q]); }
}
function torreOrologioNuova(x0) {
  const c = '#d08a5a', cL = '#e2a272', cD = '#a8653a', trim = '#f3e2c6', win = '#3a3442', tw = 30, top = GY - 168;
  P(x0, top, tw, GY - top, c); P(x0, top, 2, GY - top, cL); P(x0 + tw - 3, top, 3, GY - top, cD);
  // nicchia con la statua e il balcone
  P(x0 + 9, GY - 96, 12, 24, '#efe2c8'); P(x0 + 11, GY - 92, 8, 18, '#b8a88a'); P(x0 + 13, GY - 90, 4, 14, '#f8f4ec'); P(x0 + 14, GY - 93, 2, 3, '#f8f4ec');
  P(x0 - 3, GY - 120, tw + 6, 3, trim); for (let q = 0; q < tw + 6; q += 3) P(x0 - 3 + q, GY - 126, 1, 6, trim); P(x0 - 3, GY - 127, tw + 6, 1, trim);
  // orologio
  disc(x0 + 15, GY - 145, 10, trim); disc(x0 + 15, GY - 145, 8, '#fbf6ea');
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; P(Math.round(x0 + 15 + Math.cos(a) * 7), Math.round(GY - 145 + Math.sin(a) * 7), 1, 1, '#2a1a12'); }
  P(x0 + 15, GY - 151, 1, 6, '#2a1a12'); P(x0 + 15, GY - 145, 4, 1, '#2a1a12');
  P(x0 - 2, GY - 160, tw + 4, 3, trim);
  // cella con la balaustra, cupoletta grigia e la statua in cima
  P(x0 + 2, top - 22, tw - 4, 22, c); P(x0 + 6, top - 18, 7, 12, win); P(x0 + 17, top - 18, 7, 12, win);
  P(x0, top - 24, tw, 3, trim); for (let q = 0; q < tw; q += 3) P(x0 + q, top - 28, 1, 4, trim); P(x0, top - 29, tw, 1, trim);
  for (let y = 0; y < 14; y++) { const hw = Math.round(Math.sqrt(Math.max(0, 1 - (y / 14) ** 2)) * 10); P(x0 + 15 - hw, top - 30 - y, hw * 2, 1, y % 3 ? '#9aa4ae' : '#7a848e'); }
  P(x0 + 14, top - 50, 2, 6, '#5a5a5a'); P(x0 + 12, top - 52, 6, 2, '#5a5a5a'); P(x0 + 15, top - 56, 1, 4, '#5a5a5a');
}
function bonissima(x) { P(x - 3, GY - 70, 8, 3, '#d8ccb4'); P(x - 1, GY - 82, 4, 12, '#c8bca4'); P(x, GY - 86, 2, 4, '#c8bca4'); P(x - 2, GY - 78, 1, 5, '#b8ac94'); }
function piazzaGrandeNuova(L) {
  const r = rng(103);
  // a sinistra le case con i portici del lato ovest della piazza, alte quanto la navata
  streetOf(L, r, ['portico', 'shop', 'portico'], { to: 640, h0: 112, hr: 22, balconi: 0.5 });
  // la Ghirlandina sta dietro l'abside: si disegna prima, il transetto ne copre la base
  bigTower(PG_TORRE, PG_TS);
  duomoFianco(650, 340);
  // il Palazzo Comunale: corpo lungo con il portico, poi la Torre dell'Orologio e la Bonissima all'angolo
  torreOrologioNuova(1108);
  comunaleGrande(1010, 98);
  comunaleGrande(1138, 162);
  bonissima(1014);
}
const PG_TORRE = 978, PG_TS = 0.95;
// banchi del mercatino dell'antiquariato: ognuno diverso per tenda, forma e merce
function bancoMercatino(x, k) {
  const tipo = k % 8, gy = GY;
  const tenda = [['#f2f0ea', '#e2ded4'], ['#c0392b', '#f4efe2'], ['#2f5a8a', '#f4efe2'], ['#3c6a3a', '#e8dcc0'], ['#e8c050', '#c99a30'], ['#7a2a4a', '#f4efe2'], ['#f2f0ea', '#c8c0b0'], ['#d86a2a', '#f4e2c8']][tipo];
  const w = [64, 58, 66, 52, 60, 56, 62, 58][tipo], hT = [34, 30, 36, 28, 32, 34, 30, 32][tipo];
  // copertura: gazebo a punta, tenda a righe, ombrellone, o niente
  if (tipo === 0 || tipo === 6) { for (let y = 0; y < 8; y++) P(x + 32 - (4 + y * 4), gy - hT - 8 + y, (4 + y * 4) * 2, 1, y % 2 ? tenda[0] : tenda[1]); P(x + 1, gy - hT, 1, hT, '#7a7a7a'); P(x + w - 2, gy - hT, 1, hT, '#7a7a7a'); }
  else if (tipo === 3) { P(x + w / 2, gy - 44, 1, 44, '#5a4a3a'); for (let i = -22; i <= 22; i++) P(x + w / 2 + i, gy - 44 + Math.round(Math.abs(i) * 0.3), 1, 3, (Math.floor((i + 22) / 5) % 2) ? tenda[0] : tenda[1]); }
  else if (tipo !== 7) { for (let i = 0; i < w; i++) P(x + i, gy - hT - 4, 1, 5, Math.floor(i / 5) % 2 ? tenda[0] : tenda[1]); for (let i = 0; i < w; i += 5) P(x + i, gy - hT + 1, 3, 2, tenda[0]); P(x + 1, gy - hT, 1, hT, '#5a4a3a'); P(x + w - 2, gy - hT, 1, hT, '#5a4a3a'); }
  // tavolo con il panno
  const panno = ['#7a1c22', '#2f4a6a', '#3c5a3a', '#e8e0d0', '#4a3a5a', '#8a6a3a', '#1e3a4a', '#6a2a1a'][tipo];
  if (tipo !== 4) { P(x + 4, gy - 12, w - 8, 3, panno); P(x + 4, gy - 9, w - 8, 4, shadeC(panno, -0.2)); P(x + 6, gy - 5, 2, 5, '#5a3a20'); P(x + w - 8, gy - 5, 2, 5, '#5a3a20'); }
  const t = gy - 12;
  switch (tipo) {
    case 0: // orologi e cornici
      P(x + 8, t - 10, 5, 10, '#7a4a24'); P(x + 9, t - 9, 3, 3, '#f2ead0'); P(x + 16, t - 8, 10, 8, '#c9a24a'); P(x + 17, t - 7, 8, 6, '#5a7a9a');
      disc(x + 32, t - 4, 3, '#c9a24a'); disc(x + 32, t - 4, 2, '#f2ead0'); P(x + 38, t - 9, 8, 9, '#c9a24a'); P(x + 39, t - 8, 6, 7, '#8a6a3a'); P(x + 50, t - 6, 6, 6, '#7a4a24'); P(x + 51, t - 5, 4, 2, '#f2ead0'); break;
    case 1: // libri e stampe
      for (let q = 0; q < 12; q++) P(x + 6 + q * 4, t - 6 - (q % 3), 3, 6 + (q % 3), ['#7a1c22', '#2f4a2a', '#c8a050', '#3a4a7a', '#e8dcc0'][q % 5]);
      for (let q = 0; q < 3; q++) { P(x + 8 + q * 16, gy - 28, 12, 9, '#f2ead0'); P(x + 9 + q * 16, gy - 27, 10, 7, ['#8ab0c8', '#c8a080', '#a0b890'][q]); } break;
    case 2: // vinili e giradischi
      for (let q = 0; q < 6; q++) { P(x + 6 + q * 9, t - 8, 8, 8, ['#2a2a2a', '#c0392b', '#2f6e8e', '#f5d142', '#8e44ad', '#3c7a3a'][q]); disc(x + 10 + q * 9, t - 4, 2, '#1a1a1a'); }
      P(x + 12, gy - 30, 14, 3, '#3a2a1a'); disc(x + 19, gy - 31, 4, '#1a1a1a'); P(x + 34, gy - 32, 12, 10, '#6a4a2a'); disc(x + 40, gy - 27, 3, '#c9a24a'); break;
    case 3: // ceramiche e vasi
      for (let q = 0; q < 5; q++) { const vx = x + 8 + q * 8, vh = 6 + (q % 3) * 3; P(vx, t - vh, 6, vh, ['#2f6e8e', '#e8dcc0', '#c0603a', '#3c7a5a', '#f2f0ea'][q]); P(vx + 1, t - vh - 1, 4, 1, '#c9a24a'); P(vx + 1, t - vh + 2, 4, 1, '#ffffff'); } break;
    case 4: // mobili: sedie, comò e una lampada a stelo
      P(x + 4, gy - 22, 22, 22, '#7a4a24'); for (let q = 0; q < 3; q++) { P(x + 6, gy - 20 + q * 7, 18, 5, '#8a5a30'); P(x + 14, gy - 18 + q * 7, 2, 1, '#c9a24a'); }
      P(x + 32, gy - 14, 10, 2, '#6a3a1a'); P(x + 32, gy - 26, 2, 26, '#6a3a1a'); P(x + 40, gy - 12, 2, 12, '#6a3a1a'); P(x + 32, gy - 26, 10, 2, '#6a3a1a');
      P(x + 50, gy - 34, 1, 34, '#c9a24a'); P(x + 46, gy - 40, 9, 6, '#f2e6c0'); P(x + 47, gy - 2, 7, 2, '#c9a24a'); break;
    case 5: // gioielli, argenteria e specchi
      P(x + 6, t - 3, 46, 3, '#1a1a2a'); for (let q = 0; q < 10; q++) P(x + 8 + q * 4, t - 2, 2, 1, ['#f5d142', '#e8e8f0', '#d42a1c', '#3cf0c8'][q % 4]);
      P(x + 10, gy - 32, 12, 16, '#c9a24a'); P(x + 11, gy - 31, 10, 14, '#b8d0dc'); P(x + 30, t - 6, 6, 6, '#d8d8e0'); P(x + 38, t - 8, 3, 8, '#d8d8e0'); P(x + 44, t - 5, 7, 5, '#c8c8d0'); break;
    case 6: // giocattoli d'epoca, trenini e bambole
      P(x + 6, t - 4, 30, 2, '#5a5a5a'); for (let q = 0; q < 3; q++) { P(x + 7 + q * 10, t - 9, 8, 5, ['#c0392b', '#2f6e8e', '#3c7a3a'][q]); disc(x + 9 + q * 10, t - 3, 1, '#1a1a1a'); disc(x + 13 + q * 10, t - 3, 1, '#1a1a1a'); }
      P(x + 42, t - 10, 5, 10, '#f2c0c8'); P(x + 43, t - 13, 3, 3, '#f2d2b4'); P(x + 43, t - 14, 3, 1, '#c99a50'); P(x + 50, t - 7, 6, 7, '#c8a050'); disc(x + 53, t - 9, 2, '#c8a050'); break;
    case 7: // tappeti e stoffe appese a una rastrelliera, senza tenda
      P(x + 4, gy - 40, 1, 40, '#3a3a3a'); P(x + w - 5, gy - 40, 1, 40, '#3a3a3a'); P(x + 4, gy - 40, w - 8, 1, '#3a3a3a');
      for (let q = 0; q < 4; q++) { const cx = x + 7 + q * 12, cc = ['#8a2a2a', '#2a4a6a', '#c8a050', '#3a6a4a'][q]; P(cx, gy - 39, 10, 26, cc); for (let y = 0; y < 26; y += 4) P(cx + 1, gy - 37 + y, 8, 1, shadeC(cc, 0.3)); P(cx + 4, gy - 30, 2, 8, shadeC(cc, -0.3)); } break;
  }
}
function piazzaFrontNuova(L) {
  for (let i = 40; i < L; i += 160) lampPost(i, 52);
  for (let x = 4, k = 0; x < L - 66; x += 80, k++) bancoMercatino(x, k);
  for (const bx of [12, 176, 340, 504]) {
    P(bx, GY - 7, 22, 2, '#7a5236'); P(bx, GY - 12, 22, 2, '#7a5236');
    P(bx + 1, GY - 5, 2, 5, '#2a2a2a'); P(bx + 19, GY - 5, 2, 5, '#2a2a2a');
    P(bx + 1, GY - 12, 1, 7, '#2a2a2a'); P(bx + 20, GY - 12, 1, 7, '#2a2a2a');
  }
  const passanti = [[78, '#c0392b'], [104, '#f5d142'], [128, '#3c7a3a'], [158, '#2f6e8e'], [190, '#ffffff'], [216, '#e67e22'], [278, '#8e44ad'], [310, '#c0392b'], [356, '#3c7a3a'], [390, '#2f6e8e'], [448, '#e67e22'], [480, '#ffffff'], [530, '#8e44ad'], [566, '#c0392b']];
  for (const [px, c] of passanti) person(px, GY, c);
  for (const px of [28, 230, 430]) { seated(px, 1, '#2f6e8e'); seated(px + 10, -1, '#c0392b'); }
}
// --- Via Gallucci, sotto il portico: la TV di Mr Marron con la partita del Modena e i tifosi davanti,
//     la festa con la partybag arancione e gli spritz davanti alla Choufferia ---
const MODENA_G = '#f5d10a', MODENA_B = '#1d3f8f';
export function tvPartita(x, y, w, h, t) {   // televisore con la partita: campo, giocatori gialloblù contro bianchi, pallone che corre
  P(x - 1, y - 1, w + 2, h + 2, '#141414'); P(x, y, w, h, '#2f8a3a');
  for (let i = 0; i < w; i += 6) P(x + i, y, 3, h, '#349a40');
  P(x + (w >> 1), y, 1, h, '#e8f4e8'); P(x, y + h - 1, w, 1, '#e8f4e8');
  const bx = x + 3 + Math.round((Math.sin(t * 1.3) * 0.5 + 0.5) * (w - 6)), by = y + 4 + Math.round((Math.sin(t * 2.1) * 0.5 + 0.5) * (h - 7));
  for (let k = 0; k < 4; k++) { const px = Math.round(bx + Math.sin(t * 1.7 + k * 1.9) * (4 + k * 2)), py = Math.round(by + Math.cos(t * 1.4 + k * 2.3) * 3); if (px > x && px < x + w - 1 && py > y && py < y + h - 2) { P(px, py, 1, 2, k % 2 ? MODENA_G : '#f4f4f4'); P(px, py, 1, 1, k % 2 ? MODENA_B : '#c0392b'); } }
  P(bx, by, 1, 1, '#ffffff');
  P(x + 1, y + 1, 9, 3, '#101820'); P(x + 2, y + 2, 3, 1, MODENA_G); P(x + 6, y + 2, 1, 1, '#ffffff'); P(x + 8, y + 2, 1, 1, '#ffffff');   // il punteggio in alto
  X.fillStyle = 'rgba(180,230,255,0.12)'; X.fillRect(x, y, w, h);
}
function tifoso(x, yb, t, k) {   // tifoso del Modena: maglia gialla o blu, sciarpa gialloblù tesa sopra la testa
  const salto = Math.max(0, Math.round(Math.sin(t * 5 + k * 1.3) * 2)), y = yb - salto, sk = SKINS[k % 4], hr = HAIRS[(k + 1) % 5];
  tipo(x, y, k % 3 === 1 ? MODENA_B : MODENA_G, sk, hr, '#2f3a4a', t, 0);
  if (k % 2 === 0) { P(x - 3, y - 22, 1, 9, sk); P(x + 5, y - 22, 1, 9, sk); for (let i = 0; i < 9; i++) P(x - 3 + i, y - 23, 1, 2, i % 2 ? MODENA_B : MODENA_G); }   // sciarpa
  else { P(x + 4, y - 19 - (Math.floor(t * 4 + k) % 2) * 2, 1, 6, sk); P(x, y - 13, 3, 1, MODENA_G); P(x + 1, y - 12, 1, 2, MODENA_B); }   // pugno alzato e sciarpa al collo
}
function bevitoreSpritz(x, yb, t, k, sh) {
  const sk = SKINS[(k + 2) % 4];
  tipo(x, yb, sh, sk, HAIRS[(k + 3) % 5], '#2f3a4a', t, 0);
  const su = Math.sin(t * 1.4 + k * 2) > 0.6 ? 3 : 0;   // ogni tanto alza il calice e beve
  P(x + 4, yb - 11 - su, 1, 3, sk); P(x + 4, yb - 15 - su, 3, 3, '#f47b20'); P(x + 4, yb - 15 - su, 3, 1, '#ffb070'); P(x + 5, yb - 12 - su, 1, 2, '#e8e8e8'); P(x + 6, yb - 16 - su, 1, 1, '#ffcf3a');
}
export function gallucciLocali(base, t) {
  const ax = base + 700;
  if (ax + 300 < -60 || ax > W + 60) return;
  tvPartita(ax + 18, GY - 37, 32, 18, t);
  for (let k = 0; k < 8; k++) { const x = ax + 8 + k * 10 + (k % 2) * 2; if (x > -10 && x < W + 10) tifoso(x, GY - 1 - (k % 2) * 2, t, k); }
  const cx = ax + 248; if (cx > -60 && cx < W + 60) partybagParty(cx, GY - 1, t, ['#f47b20', '#ffffff', '#c0392b', '#2f6e8e', '#f5d142'], '#1a1a1a');
  [[ax + 196, '#2f6e8e'], [ax + 204, '#f5d142'], [ax + 283, '#c0392b'], [ax + 291, '#ffffff']].forEach(([x, sh], k) => { if (x > -10 && x < W + 10) bevitoreSpritz(x, GY - 1, t, k, sh); });
}

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaSceneGhirlandinaEGallucci() {
  Z.duomoBackOut = zoneStrip(1100, L => {
    const r = rng(102);
    streetOf(L, r, ['portico', 'door'], { to: 290 });
    { let hx = 280; const rb = rng(208); while (hx < 660) { const w = 30 + Math.floor(rb() * 26), h = 150 + Math.floor(rb() * 70); roofHouse(hx, w, h, HPAL[Math.floor(rb() * 6)].map(c => mix(c, '#c4d0e4', 0.15)), rb); hx += w; } }
    bigTower(296, 2);
    duomoScaled(372, 2);
    streetOf(L, r, ['portico', 'door'], { from: 656 });
  });
  Z.piazzaFront = zoneStrip(640, L => piazzaFrontNuova(L));
  Z.piazzaBack = zoneStrip(1300, L => piazzaGrandeNuova(L));
  Z.gallucciBack = zoneStrip(1000, L => {
    const r = rng(104); streetOf(L, r, ['pub', 'pub', 'pub', 'door'], { balconi: 0.55, flags: 0.4 });
    // Piazza alberata davanti al Griffin's: uno slargo pavimentato con tavoli distribuiti su tutta la piazzetta.
    {
      const px0 = 138, px1 = 500, pw = px1 - px0;
      // la piazzetta è uno slargo: i palazzi stanno più indietro, più bassi e un po' velati
      { const rb = rng(1044); let hx = px0 - 4; while (hx < px1) { const w = 34 + Math.floor(rb() * 26), h = 118 + Math.floor(rb() * 26); roofHouse(hx, Math.min(w, px1 + 4 - hx), h, HPAL[Math.floor(rb() * 6)].map(c => mix(c, '#c4d0e4', 0.3)), rb); hx += w; } }
      // alberi grandi dietro le scuderie: le chiome spuntano sopra il tetto
      for (const [tx, hh] of [[236, 132], [330, 140], [418, 128]]) { P(tx, GY - hh + 30, 4, hh - 30, '#5a4030'); for (let k = 0; k < 9; k++) disc(tx + 2 + [-16, 16, -8, 8, 0, -22, 22, -4, 10][k], GY - hh + [14, 12, 0, 2, 20, 24, 22, -6, 28][k], 13, k % 3 ? '#3f7a35' : (k % 2 ? '#4f8a3f' : '#2f6a2a')); }
      // pavimentazione della piazzetta, con fughe irregolari e margine in pietra
      P(px0, GY - 35, pw, 35, mix('#d8c8b0', '#c4d0e4', 0.2));
      for (let yy = GY - 31; yy < GY; yy += 7) for (let xx = px0 + ((yy >> 1) % 7); xx < px1; xx += 14)
        P(xx, yy, 7, 1, mix('#ad9b83', '#c4d0e4', 0.18));
      P(px0, GY - 2, pw, 2, '#b3a18c');
      // alberi ai bordi dello slargo, senza chiudere la vista sui tavolini
      TREES_HANNOVER: 0;
      const sh = ['#2f6e8e', '#c0392b', '#3c7a3a', '#f5d142', '#8e44ad', '#ffffff'];
      // nove tavolini: alcuni davanti alla facciata, altri sul lato aperto della piazzetta
      [154, 190, 226, 260, 296, 332, 368, 420, 462].forEach((tx, k) => {
        P(tx - 7, GY - 18, 15, 2, '#2a2a2a'); P(tx - 1, GY - 16, 2, 14, '#2a2a2a');
        P(tx - 6, GY - 2, 12, 1, '#2a2a2a');
        P(tx - 3, GY - 21, 2, 3, '#f5f0e0'); P(tx + 2, GY - 21, 2, 3, '#e8dcc0');
        if (k % 2 === 0) P(tx - 1, GY - 23, 3, 2, '#c96a1a');
        seated(tx - 11, 1, sh[k % 6]); seated(tx + 11, -1, sh[(k + 3) % 6]);
        if (k % 3 === 0) person(tx + 17, GY, sh[(k + 1) % 6]);
      });
      // ombrellone e palo al centro della piazzetta
      for (let i = -17; i <= 17; i++) P(285 + i, GY - 42 + Math.round(Math.abs(i) * 0.28), 1, 3, i % 4 === 0 ? '#1f4a2a' : '#2f6a3a');
      P(285, GY - 42, 1, 32, '#5a4a3a');
    }
    // Griffin's Irish Pub: facciata verde scuro con le scritte d'oro, edera e cestini di fiori
    {
      const gx = 250, gw = 150, gt = GY - 82, gr = '#1f4a2a', grD = '#143220', gold = '#e2b84a';
      { const sx0 = 150, sx1 = 498, st = '#d9a86a', stD = '#b8844a', top = GY - 100;
        P(sx0, top, sx1 - sx0, 100, st); P(sx0, top, 2, 100, '#e8c08a'); P(sx1 - 2, top, 2, 100, stD);
        for (let i = 0; i < sx1 - sx0 + 8; i++) P(sx0 - 4 + i, top - 8 + Math.round(Math.abs(i - (sx1 - sx0 + 8) / 2) / ((sx1 - sx0 + 8) / 2) * 0) , 1, 8, i % 3 ? '#b8604a' : '#a5523e');
        P(sx0 - 4, top, sx1 - sx0 + 8, 2, '#6e2c1b');
        for (const ax of [162, 206, 412, 456]) { P(ax, GY - 58, 30, 58, '#5a4030'); for (let i = 0; i < 30; i++) { const u = (i - 14.5) / 15, hh = Math.round(Math.sqrt(Math.max(0, 1 - u * u)) * 8); P(ax + i, GY - 66, 1, 8 - hh, st); } P(ax + 3, GY - 52, 24, 26, '#ffbf5a'); P(ax + 14, GY - 52, 2, 52, '#3a2a1a'); P(ax - 2, GY - 66, 3, 66, '#f0d8a8'); P(ax + 29, GY - 66, 3, 66, '#f0d8a8'); }
        for (const wx of [170, 214, 420, 464]) { P(wx, top + 12, 14, 10, '#3a3442'); P(wx - 1, top + 22, 16, 2, '#f0d8a8'); P(wx + 2, top + 14, 10, 6, '#ffbf5a'); }
      }
      P(gx, gt, gw, 82, gr); P(gx, gt, gw, 2, grD); P(gx - 3, gt - 4, gw + 6, 5, grD);
      P(gx + 4, gt + 3, gw - 8, 22, '#123018'); P(gx + 4, gt + 3, gw - 8, 1, gold); P(gx + 4, gt + 24, gw - 8, 1, gold); P(gx + 6, gt + 5, 1, 18, gold); P(gx + gw - 7, gt + 5, 1, 18, gold);
      text('GRAFFI', gx + gw / 2, gt + 6, { c: gold, o: null });
      text('IRISH PUB', gx + gw / 2, gt + 15, { c: '#f2e2a8', o: null });
      for (const wx of [gx + 8, gx + 98]) { P(wx, gt + 26, 44, 40, '#0e1e12'); P(wx + 2, gt + 28, 40, 36, '#ffbf5a'); for (let i = 1; i < 4; i++) P(wx + 2 + i * 10, gt + 28, 1, 36, grD); for (let j = 1; j < 3; j++) P(wx + 2, gt + 28 + j * 12, 40, 1, grD);
        for (let k = 0; k < 3; k++) { P(wx + 6 + k * 13, gt + 46, 4, 6, '#3a1a0a'); P(wx + 6 + k * 13, gt + 45, 4, 1, '#f5f0e0'); } P(wx, gt + 66, 44, 3, gold); }
      P(gx + 58, gt + 24, 34, 58, '#0e1e12'); P(gx + 61, gt + 27, 13, 55, '#2a5a36'); P(gx + 76, gt + 27, 13, 55, '#2a5a36'); P(gx + 61, gt + 32, 13, 14, '#ffbf5a'); P(gx + 76, gt + 32, 13, 14, '#ffbf5a'); P(gx + 72, gt + 56, 2, 4, gold); P(gx + 76, gt + 56, 2, 4, gold);
      // insegna a bandiera con il grifone
      P(gx + gw, gt - 30, 18, 2, '#2a2a2a'); P(gx + gw + 3, gt - 28, 14, 18, gr); P(gx + gw + 3, gt - 28, 14, 1, gold); P(gx + gw + 3, gt - 11, 14, 1, gold);
      P(gx + gw + 7, gt - 24, 5, 6, gold); P(gx + gw + 11, gt - 26, 3, 3, gold); P(gx + gw + 14, gt - 25, 2, 1, '#c08020'); P(gx + gw + 5, gt - 23, 2, 3, gold); P(gx + gw + 7, gt - 18, 1, 4, gold); P(gx + gw + 10, gt - 18, 1, 4, gold); P(gx + gw + 4, gt - 27, 3, 2, gold);
      // edera che copre i lati e cestini di fiori appesi
      for (let y = gt - 60; y < GY; y += 3) for (const ex of [gx - 6, gx + gw - 2]) { const w2 = 4 + Math.round(Math.abs(Math.sin(y * 0.3)) * 5); P(ex + (ex < gx ? 0 : -w2 + 8), y, w2, 3, (y >> 2) % 3 ? '#3f7a35' : '#2c5e28'); if (y % 9 === 0) P(ex + 3, y + 1, 1, 1, '#7ac143'); }
      for (const bx of [gx + 30, gx + 120]) { P(bx, gt - 2, 1, 6, '#2a2a2a'); disc(bx, gt + 8, 6, '#3f7a35'); for (let k = 0; k < 6; k++) P(bx - 5 + k * 2, gt + 4 + (k % 3) * 3, 2, 2, ['#e8402a', '#ffd21f', '#ffffff', '#ff8ae6'][k % 4]); P(bx - 4, gt + 12, 9, 2, '#6b4226'); }
    }
    {
      X.fillStyle = 'rgba(20,40,20,0.16)'; for (const [tx, hw] of [[148, 34], [212, 30], [440, 32], [494, 30]]) X.fillRect(tx - hw, GY - 33, hw * 2, 31);
      for (const [tx, hh] of [[146, 150], [210, 138], [442, 144], [494, 152]]) {
        P(tx, GY - hh + 34, 5, hh - 34, '#6a5040'); P(tx + 1, GY - hh + 34, 1, hh - 34, '#8a7058'); P(tx - 2, GY - 4, 9, 4, '#6a6a6a');
        for (let k = 0; k < 12; k++) disc(tx + 2 + [-18, 18, -9, 9, 0, -26, 26, -14, 14, -4, 6, 0][k], GY - hh + [20, 18, 4, 6, 26, 30, 28, -4, -2, 12, 34, -10][k], [14, 14, 13, 13, 12, 11, 11, 10, 10, 12, 11, 9][k], k % 4 === 0 ? '#2f6a2a' : k % 4 === 1 ? '#4f8a3f' : k % 4 === 2 ? '#3f7a35' : '#5d9d45');
      }
    }
    // Bar Molto sul lato opposto della strada: facciata più piccola e arretrata rispetto al Griffin.
    {
      const cx = 548, cw = 68, ch = 132, top = GY - ch, pal = HPAL[1];
      P(cx, top, cw, ch, pal[0]); P(cx, top, 2, ch, pal[1]); P(cx + cw - 2, top, 2, ch, pal[2]);
      P(cx - 2, top - 4, cw + 4, 5, '#a5452b'); P(cx - 1, top - 1, cw + 2, 2, '#6e2c1b');
      for (const fy of [top + 22, top + 56]) for (const wx of [cx + 10, cx + 40]) {
        P(wx, fy, 14, 20, '#3a3442'); P(wx + 2, fy + 2, 10, 16, '#6c8a9a');
        P(wx - 2, fy, 2, 20, pal[1]); P(wx + 14, fy, 2, 20, pal[1]);
      }
      const mt = GY - 61;
      P(cx - 2, mt, cw + 4, 61, '#2a2c30'); P(cx + 2, mt + 3, cw - 4, 10, '#1a1a1c');
      text('MUCHO', cx + cw / 2, mt + 4, { c: '#ffffff', o: null });
      P(cx + 5, mt + 17, 36, 40, '#ffd58a'); P(cx + 22, mt + 17, 1, 40, '#2a2c30');
      for (let q = 0; q < 5; q++) { P(cx + 8 + q * 6, mt + 43, 2, 9, ['#c96a1a', '#3a1a0a', '#ffcf3a'][q % 3]); P(cx + 8 + q * 6, mt + 42, 2, 1, '#ffffff'); }
      P(cx + 48, mt + 16, 14, 45, '#1a1a1c'); P(cx + 50, mt + 18, 10, 22, '#ffd58a');
    }
    // dopo il Savage, sotto il portico: Mr Marron, OOPS e la Choufferia
    {
      const ax = 700, aw = 300, top = GY - 66;
      P(ax, top, aw, 66, '#d9b88a');
      const shop = (x, w, base, signBg, label, lc, icon) => {
        P(x, GY - 54, w, 54, base); P(x + 3, GY - 52, w - 6, 11, signBg); text(label, x + w / 2, GY - 50, { c: lc, o: null });
        P(x + 4, GY - 38, w - 30, 30, '#ffc66a'); for (let q = 0; q < 4; q++) { P(x + 8 + q * 9, GY - 22, 3, 8, ['#c96a1a', '#3a1a0a', '#ffcf3a', '#e8dcc0'][q]); P(x + 8 + q * 9, GY - 23, 3, 1, '#ffffff'); }
        P(x + w - 22, GY - 38, 16, 38, shadeC(base, -0.3)); P(x + w - 20, GY - 36, 12, 16, '#ffc66a'); P(x + 4, GY - 8, w - 30, 8, shadeC(base, -0.2));
        if (icon) icon(x + w - 14, GY - 47);
      };
      shop(ax + 4, 88, '#4a2a18', '#e8d6b0', 'MR MARRON', '#4a2a18', (x, y) => { P(x - 2, y - 2, 7, 2, '#2a1a10'); P(x - 1, y - 4, 5, 2, '#2a1a10'); });
      shop(ax + 104, 88, '#1a1a1a', '#1a1a1a', 'OOPS', '#7ac143', (x, y) => { disc(x + 1, y + 1, 3, '#7ac143'); P(x, y - 3, 2, 2, '#3c7a35'); P(x - 1, y + 1, 4, 1, '#3c7a35'); });
      shop(ax + 204, 88, '#b8202a', '#f4efe2', 'CHOUFFERIA', '#b8202a', (x, y) => { P(x - 1, y - 4, 5, 3, '#d42a1c'); P(x, y - 6, 3, 2, '#d42a1c'); P(x - 1, y - 1, 5, 2, '#f0c8a0'); P(x - 1, y + 1, 5, 3, '#ffffff'); });
      // volte e colonne del portico davanti ai locali
      for (let x = ax + 2; x <= ax + aw; x += 100) {
        for (let i = 0; i < 104 && x + i < ax + aw; i++) { const u = (i - 52) / 52, yy = top + Math.round(12 - Math.sqrt(Math.max(0, 1 - u * u)) * 10); P(x + i, top, 1, yy - top, '#e8c896'); P(x + i, yy, 1, 2, '#b8955e'); }
        P(x - 3, top, 6, 66, '#f0dcb0'); P(x - 3, top, 2, 66, '#fbebc8'); P(x - 5, top + 8, 10, 3, '#f0dcb0'); P(x - 5, GY - 4, 10, 4, '#d9c094');
        P(x + 30, top + 2, 1, 4, '#3a3a3a'); P(x + 28, top + 6, 5, 2, '#2a2a2a'); P(x + 29, top + 8, 3, 1, '#ffe36b');
        P(x + 74, top + 2, 1, 4, '#3a3a3a'); P(x + 72, top + 6, 5, 2, '#2a2a2a'); P(x + 73, top + 8, 3, 1, '#ffe36b');
      }
      P(ax, top - 3, aw, 3, '#b8955e');
    }
  });
}
