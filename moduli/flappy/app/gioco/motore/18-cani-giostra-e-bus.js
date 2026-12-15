// Cani, alberi, Palazzo dei Portici, giostra, Savage Love dal vivo e autobus.

import { assegnaX, disc, GY, mix, mk, P, rng, text, W, X } from "./00-fondamenta.js";
import { shadeC, STREET_CARS } from "./01-veicoli-e-meteo.js";
import { zoneStrip } from "./03-sfondo-teatro-e-terreno.js";
import { bigTree, catenary, lampPost, person, personRaw, seated, streetOf } from "./04-rasterizzazione-e-duomo.js";
import { Z } from "./05-scene-palazzina-e-museo.js";
import { savageDentro, savageLive } from "./07-scene-savage-e-plenaria.js";
import { ensureStreetCars } from "./09-museo-ferrari-auto-3d.js";
import { HAIRS, SKINS } from "./15-acetaia.js";

// --- Palazzo dei Musei: facciata e interno con quadri, statue e vetrine ---
// --- persone che portano a spasso il cane, nelle vie e nei parchi all'aperto ---
export function dogSprite(x, yb, col, f, dir) {
  P(x, yb - 5, 7, 3, col); P(dir > 0 ? x + 6 : x - 2, yb - 7, 3, 3, col); P(dir > 0 ? x + 8 : x - 2, yb - 6, 1, 1, '#1a1a1a');
  P(dir > 0 ? x - 1 : x + 7, yb - 6 - f, 1, 2, col);
  P(x + 1 + f, yb - 2, 1, 2, shadeC(col, -0.25)); P(x + 5 - f, yb - 2, 1, 2, shadeC(col, -0.25));
}

// --- Piazza Mazzini con la Sinagoga (1873, dalla foto): corpo centrale color crema con quattro colonne giganti di marmo verde
// e capitelli corinzi, frontone con le Tavole, dietro il tamburo della cupola; ali laterali in mattoni a scacchi rossi e arancio
// sopra un basamento chiaro bugnato. Finestre ad arco con le vetrate a piombo, iscrizioni, portale con la lunetta.
function sinagoga(x0) {
  const cr = '#eadcae', crL = '#f6eccc', crS = '#cdbb8a', grn = '#7a9a7a', grnL = '#a2bea0', grnD = '#4e6e52', cap = '#f2ead2', st = '#d8ccb0', stD = '#b8ac90';
  const wingW = 52, cw = 150, cx0 = x0 + wingW, cx = cx0 + cw / 2, wTop = GY - 150, eTop = GY - 172;
  X.fillStyle = 'rgba(0,0,0,0.16)'; X.fillRect(x0 - 4, GY - 3, cw + wingW * 2 + 8, 3);
  // tamburo della cupola dietro il frontone, con il tetto di coppi basso
  P(cx - 62, GY - 214, 124, 44, '#e8b878'); P(cx - 62, GY - 214, 6, 44, '#f2c88c'); P(cx + 52, GY - 214, 10, 44, '#c8985a');
  for (let j = 0; j < 8; j++) { const hw = 64 - j * 5; P(cx - hw, GY - 216 - j, hw * 2, 1, j % 2 ? '#7a5a4a' : '#8a6a58'); } P(cx - 64, GY - 215, 128, 2, '#f2e2c0');
  // ali in mattoni a scacchi con il basamento bugnato e le finestre ad arco
  const arch = (ax, aw, top, hgt, col) => { const r = aw / 2; for (let i = 0; i < aw; i++) { const u = (i + 0.5 - r) / r, hh = Math.round(Math.sqrt(Math.max(0, 1 - u * u)) * r); P(ax + i, top + r - hh, 1, hgt - r + hh, col); } };
  for (const [wx, side] of [[x0, -1], [cx0 + cw, 1]]) {
    for (let y = wTop; y < GY - 62; y += 3) for (let i = 0; i < wingW; i += 4) P(wx + i, y, 4, 3, ((i / 4 + (y - wTop) / 3) % 2) ? '#e0905a' : '#b84a2a');
    for (let y = wTop; y < GY - 62; y += 3) for (let i = 0; i < wingW; i += 4) P(wx + i, y + 2, 4, 1, 'rgba(120,40,20,0.25)');
    P(wx - 2, wTop - 4, wingW + 4, 4, crL); P(wx, wTop, wingW, 1, crS); for (let j = 0; j < 5; j++) P(wx - (side < 0 ? 4 - j : 0), wTop - 9 + j, wingW + 4 - j, 1, '#8a6a58');
    P(wx, GY - 62, wingW, 62, st); for (let y = GY - 56; y < GY; y += 6) P(wx, y, wingW, 1, stD); P(wx - 1, GY - 64, wingW + 2, 3, crL);
    const fx = wx + wingW / 2 - 7;
    P(fx - 2, wTop + 16, 18, 34, crL); arch(fx, 14, wTop + 14, 34, '#3a4250'); for (let q = 0; q < 3; q++) P(fx + 2 + q * 4, wTop + 20, 1, 26, '#7a8494'); P(fx, wTop + 30, 14, 1, '#7a8494');
    P(fx - 3, wTop + 48, 20, 2, crS);
    P(fx - 2, GY - 52, 18, 40, crL); arch(fx, 14, GY - 54, 40, '#2a2e36'); for (let q = 0; q < 4; q++) P(fx + 1 + q * 4, GY - 46, 1, 32, '#5a6070'); for (let y = GY - 44; y < GY - 14; y += 5) P(fx, y, 14, 1, '#5a6070');
  }
  // corpo centrale
  P(cx0, eTop, cw, GY - eTop, cr); P(cx0, eTop, 3, GY - eTop, crL); P(cx0 + cw - 3, eTop, 3, GY - eTop, crS);
  P(cx0, GY - 72, cw, 3, crL); P(cx0, GY - 69, cw, 1, crS); P(cx0, GY - 112, cw, 2, crL);
  // trabeazione con il fregio a ghirlande e il frontone con le Tavole della Legge
  P(cx0 - 3, eTop - 12, cw + 6, 12, crL); P(cx0 - 3, eTop - 1, cw + 6, 2, crS); for (let i = cx0; i < cx0 + cw; i += 10) { disc(i + 5, eTop - 6, 2, crS); P(i + 1, eTop - 7, 3, 1, crS); P(i + 7, eTop - 7, 3, 1, crS); }
  P(cx0 - 5, eTop - 16, cw + 10, 4, cap); for (let i = cx0 - 4; i < cx0 + cw + 4; i += 3) P(i, eTop - 13, 1, 1, crS);
  const ph = 30;
  for (let i = 0; i <= cw + 10; i++) { const hh = Math.round(ph - Math.abs(i - (cw + 10) / 2) * ph / ((cw + 10) / 2)); P(cx0 - 5 + i, eTop - 16 - hh, 1, hh, i < (cw + 10) / 2 ? cr : mix(cr, crS, 0.4)); P(cx0 - 5 + i, eTop - 19 - hh, 1, 3, cap); if (i % 3 === 0) P(cx0 - 5 + i, eTop - 16 - hh, 1, 2, crS); }
  P(cx - 6, eTop - 38, 12, 14, '#f8f2e0'); for (let q = 0; q < 4; q++) { P(cx - 5, eTop - 36 + q * 3, 4, 1, '#8a7a5a'); P(cx + 1, eTop - 36 + q * 3, 4, 1, '#8a7a5a'); } P(cx, eTop - 38, 1, 14, '#c8b890');
  // campata centrale: iscrizione rossa, tre finestre ad arco con le vetrate, lunetta con la menorah, portale alto
  P(cx - 30, eTop + 8, 60, 8, crL); for (let q = 0; q < 14; q++) { P(cx - 27 + q * 4, eTop + 10, 3, 1, '#a83a2a'); P(cx - 25 + q * 4, eTop + 11, 1, 3, '#a83a2a'); }
  for (const dx of [-24, -7, 10]) { P(dx + cx - 1, eTop + 20, 16, 40, crS); arch(cx + dx, 14, eTop + 22, 38, '#3a4250'); for (let q = 0; q < 3; q++) P(cx + dx + 2 + q * 4, eTop + 26, 1, 32, '#8a94a8'); for (let y = eTop + 30; y < eTop + 58; y += 6) P(cx + dx, y, 14, 1, '#8a94a8'); P(cx + dx + 3, eTop + 24, 3, 3, '#a8b4c8'); }
  P(cx - 20, GY - 76, 40, 4, crL);
  P(cx - 16, GY - 68, 32, 18, crL); arch(cx - 14, 28, GY - 68, 16, '#e2d6b4'); P(cx - 1, GY - 64, 2, 10, '#a8986a'); for (let q = -3; q <= 3; q++) P(cx + q * 3, GY - 64 + Math.abs(q), 1, 3, '#a8986a');
  P(cx - 14, GY - 50, 28, 50, '#2a2622'); P(cx - 1, GY - 50, 2, 50, '#1a1612'); P(cx - 16, GY - 52, 32, 2, crS); P(cx - 16, GY - 50, 2, 50, crL); P(cx + 14, GY - 50, 2, 50, crS);
  // campate laterali tra le colonne: finestra ad arco, targa con l'iscrizione, porta ad arco
  for (const bx of [cx0 + 22, cx0 + cw - 38]) {
    P(bx - 1, eTop + 22, 18, 40, crS); arch(bx, 16, eTop + 24, 38, '#3a4250'); for (let q = 0; q < 3; q++) P(bx + 3 + q * 4, eTop + 30, 1, 30, '#8a94a8'); P(bx, eTop + 40, 16, 1, '#8a94a8');
    P(bx, GY - 106, 16, 10, crL); for (let q = 0; q < 3; q++) P(bx + 2 + q * 5, GY - 103, 3, 1, '#a83a2a'); for (let q = 0; q < 3; q++) P(bx + 3 + q * 5, GY - 100, 2, 1, '#a83a2a');
    P(bx - 1, GY - 46, 18, 46, crL); arch(bx + 1, 14, GY - 46, 46, '#2a2622'); P(bx + 7, GY - 34, 1, 34, '#1a1612'); for (let q = 0; q < 3; q++) P(bx + 3 + q * 4, GY - 44, 1, 6, '#5a6070');
  }
  // quattro colonne giganti di marmo verde venato, con l'ombra sul muro e il capitello corinzio
  for (const colX of [cx0 + 4, cx0 + 44, cx0 + cw - 54, cx0 + cw - 14]) {
    X.fillStyle = 'rgba(60,50,20,0.22)'; X.fillRect(colX + 10, eTop + 4, 3, GY - eTop - 10);
    P(colX, eTop + 8, 10, GY - eTop - 16, grn); P(colX, eTop + 8, 3, GY - eTop - 16, grnL); P(colX + 7, eTop + 8, 3, GY - eTop - 16, grnD);
    for (let y = eTop + 10; y < GY - 10; y += 7) { P(colX + 3 + ((y >> 3) % 3), y, 1, 4, grnD); P(colX + 5, y + 3, 1, 3, grnL); }
    P(colX - 2, eTop, 14, 8, cap); for (let q = 0; q < 4; q++) P(colX - 1 + q * 4, eTop + 2, 2, 5, '#d8cca8'); P(colX - 3, eTop - 1, 16, 2, cap); P(colX - 3, eTop + 1, 2, 2, '#c8b890'); P(colX + 11, eTop + 1, 2, 2, '#c8b890');
    P(colX - 2, GY - 64, 14, 2, '#c8c0a8'); P(colX - 2, GY - 8, 14, 8, st); P(colX - 3, GY - 9, 16, 2, '#e8e0c8');
  }
  // gradini e cancellata davanti
  for (let j = 0; j < 3; j++) P(cx0 - 4 + j * 2, GY - 3 + j, cw + 8 - j * 4, 1, j % 2 ? '#c8c0b0' : '#d8d0c0');
  for (let i = cx0 + 2; i < cx0 + cw - 2; i += 3) P(i, GY - 12, 1, 9, '#5a5a5a'); P(cx0 + 2, GY - 12, cw - 4, 1, '#5a5a5a');
}
// busto di Giuseppe Mazzini sul piedistallo di marmo bianco, al centro della piazza
function mazziniBust(cx) {
  const m = '#f2f0ea', mS = '#d2cec4', mD = '#b0aca0', bz = '#4a524a', bzL = '#6a746a', bzD = '#2a302a';
  P(cx - 10, GY - 2, 20, 2, mD);
  P(cx - 8, GY - 36, 16, 34, m); P(cx - 8, GY - 36, 2, 34, '#fbfaf6'); P(cx + 5, GY - 36, 3, 34, mS); P(cx - 9, GY - 37, 18, 2, mS);
  for (const [y, w] of [[-31, 10], [-28, 10], [-24, 8], [-19, 6], [-12, 8]]) P(cx - w / 2, GY + y, w, 1, '#8a8478');
  // il busto in bronzo: spalle con la giacca, collo, testa con la barba
  P(cx - 7, GY - 46, 14, 9, bz); P(cx - 7, GY - 46, 3, 9, bzL); P(cx + 4, GY - 46, 3, 9, bzD); P(cx - 1, GY - 46, 2, 6, bzD);
  P(cx - 2, GY - 49, 4, 3, bz); disc(cx, GY - 53, 4, bz); disc(cx - 1, GY - 54, 2, bzL); P(cx - 3, GY - 51, 6, 3, bzD); P(cx + 2, GY - 56, 2, 3, bzD);
}
// gelateria con la vetrina dei gusti, la tenda a righe pastello, il cono gigante e la fila
function gelateriaMazzini(x) {
  const w = 96, h = 176, c = '#f4d8e0', cD = '#d8b0bc';
  P(x, GY - h, w, h, c); P(x, GY - h, 2, h, '#fbe8ee'); P(x + w - 2, GY - h, 2, h, cD); P(x - 2, GY - h - 4, w + 4, 4, '#a5452b');
  for (let fy = GY - h + 14; fy < GY - 70; fy += 28) for (const wx of [x + 12, x + 40, x + 68]) { P(wx, fy, 14, 18, '#3a3442'); P(wx + 1, fy + 1, 12, 16, '#7a9aaa'); P(wx - 3, fy, 3, 18, '#6aa0a0'); P(wx + 14, fy, 3, 18, '#6aa0a0'); P(wx - 1, fy + 18, 16, 2, '#f8f0f2'); }
  // insegna e tenda a righe pastello
  P(x + 6, GY - 66, w - 12, 12, '#fff8fa'); P(x + 6, GY - 66, w - 12, 1, '#e86a9a'); text('GELATERIA', x + w / 2, GY - 64, { c: '#d04a7a', o: null });
  for (let y = 0; y < 10; y++) P(x + 2 - Math.round(y * 0.4), GY - 52 + y, w - 4 + Math.round(y * 0.8), 1, ['#ffb3c8', '#fff3c4', '#a8e0d0', '#ffffff'][Math.floor((y) / 3) % 4]);
  for (let i = 0; i < w; i += 6) { P(x - 2 + i, GY - 42, 5, 3, ['#ffb3c8', '#a8e0d0', '#fff3c4'][(i / 6) % 3]); }
  // vetrina con le vaschette colorate e la porta
  P(x + 6, GY - 38, 56, 38, '#3a3a40'); P(x + 8, GY - 36, 52, 20, '#e8f4f8');
  for (let q = 0; q < 8; q++) { P(x + 10 + q * 6, GY - 24, 5, 6, ['#ffb3c8', '#fff3c4', '#8a4a2a', '#a8e0a0', '#f5d142', '#e8402a', '#ffffff', '#c8a0e0'][q]); P(x + 10 + q * 6, GY - 25, 5, 1, '#ffffff'); }
  P(x + 8, GY - 16, 52, 16, '#d0d8dc'); P(x + 8, GY - 16, 52, 1, '#ffffff');
  P(x + 68, GY - 38, 22, 38, '#3a3a40'); P(x + 70, GY - 36, 18, 22, '#e8f4f8'); P(x + 85, GY - 20, 2, 3, '#c9a24a');
  // il cono gigante accanto alla porta
  for (let y = 0; y < 18; y++) { const hw = Math.max(0, Math.round((18 - y) * 0.28)); P(x + w + 4 - hw, GY - 2 - (18 - y), hw * 2 + 1, 1, y % 3 ? '#d8a050' : '#b8803a'); }
  disc(x + w + 4, GY - 22, 5, '#ffb3c8'); disc(x + w + 1, GY - 26, 4, '#fff3c4'); disc(x + w + 7, GY - 27, 4, '#8a4a2a'); P(x + w + 4, GY - 33, 1, 2, '#e8402a');
  // la fila con i coni in mano
  for (const [px, c] of [[x + 12, '#2f6e8e'], [x + 22, '#e67e22'], [x + 32, '#8e44ad'], [x + 74, '#3c7a3a']]) { person(px, GY, c); P(px + 4, GY - 12, 2, 2, ['#ffb3c8', '#fff3c4', '#a8e0a0'][(px >> 2) % 3]); P(px + 4, GY - 10, 2, 2, '#d8a050'); }
}
// dehors dei ristoranti: tavoli apparecchiati, ombrelloni, gente seduta che mangia e il cameriere
function dehorsMazzini(x0, x1) {
  const tov = ['#ffffff', '#c0392b', '#f4efe2', '#2f6e8e'], sh = ['#2f6e8e', '#c0392b', '#3c7a3a', '#f5d142', '#8e44ad', '#ffffff', '#e67e22', '#1a1a1a'];
  let k = 0;
  for (let tx = x0 + 14; tx < x1 - 14; tx += 40, k++) {
    if (k % 2 === 0) { const uc = ['#f4efe2', '#7a1c22', '#2f5a3a'][(k / 2) % 3]; P(tx + 20, GY - 46, 1, 46, '#5a4a3a'); for (let i = -18; i <= 18; i++) P(tx + 20 + i, GY - 48 + Math.round(Math.abs(i) * 0.3), 1, 3, uc); }
    const t = tov[k % 4];
    P(tx - 8, GY - 15, 17, 2, t); P(tx - 8, GY - 13, 17, 4, t === '#c0392b' ? '#f4efe2' : shadeC(t, -0.08)); if (t === '#c0392b') for (let i = 0; i < 17; i += 2) P(tx - 8 + i, GY - 15, 1, 6, '#ffffff');
    P(tx - 1, GY - 9, 2, 9, '#3a3a3a'); P(tx - 5, GY - 1, 11, 1, '#3a3a3a');
    // piatti, bicchieri, bottiglia
    P(tx - 6, GY - 16, 4, 1, '#ffffff'); P(tx - 5, GY - 17, 2, 1, ['#e8b040', '#c84a2a', '#7ac143'][k % 3]); P(tx + 2, GY - 16, 4, 1, '#ffffff'); P(tx + 3, GY - 17, 2, 1, ['#c84a2a', '#e8d090', '#a85a2a'][k % 3]);
    P(tx - 1, GY - 19, 1, 3, 'rgba(230,240,245,0.9)'); P(tx, GY - 21, 2, 5, k % 2 ? '#3a1a2a' : '#2a5a2a');
    seated(tx - 13, 1, sh[k % 8]); seated(tx + 13, -1, sh[(k + 3) % 8]);
  }
  // il cameriere col grembiule e il vassoio
  for (const wx of [x0 + 96, x0 + 300]) { personRaw(wx, GY - 1, '#ffffff', '#e8b98f', '#2a1a10', '#1a1a1a'); P(wx - 1, GY - 7, 5, 4, '#1a1a1a'); P(wx + 4, GY - 16, 7, 1, '#c8c8c8'); P(wx + 5, GY - 18, 2, 2, '#ffffff'); P(wx + 8, GY - 19, 1, 3, 'rgba(230,240,245,0.9)'); }
}
function alberoGrande(tx, hh, scuro) {
  P(tx, GY - hh + 34, 5, hh - 34, '#6a5040'); P(tx + 1, GY - hh + 34, 1, hh - 34, '#8a7058'); P(tx - 3, GY - hh + 40, 4, 2, '#6a5040'); P(tx + 5, GY - hh + 46, 4, 2, '#6a5040');
  const cs = scuro ? ['#2f5a2a', '#3f6a35', '#2a4f26', '#4a7a3a'] : ['#2f6a2a', '#4f8a3f', '#3f7a35', '#5d9d45'];
  for (let k = 0; k < 12; k++) disc(tx + 2 + [-18, 18, -9, 9, 0, -26, 26, -14, 14, -4, 6, 0][k], GY - hh + [20, 18, 4, 6, 26, 30, 28, -4, -2, 12, 34, -10][k], [14, 14, 13, 13, 12, 11, 11, 10, 10, 12, 11, 9][k], cs[k % 4]);
}
function palazzoPortico(x, w, h, c, o = {}) {
  const cD = shadeC(c, -0.18), cL = shadeC(c, 0.15), trim = '#f4ead8';
  P(x, GY - h, w, h, c); P(x, GY - h, 2, h, cL); P(x + w - 2, GY - h, 2, h, cD); P(x - 2, GY - h - 4, w + 4, 4, o.tetto || '#a5452b'); P(x - 2, GY - h, w + 4, 1, '#6e2c1b');
  const fl = o.piani || Math.floor((h - 52) / 26);
  for (let f = 0; f < fl; f++) for (let wx = x + 7; wx < x + w - 12; wx += o.passo || 16) { if (o.senzaVetri && wx + 9 > o.senzaVetri[0] && wx < o.senzaVetri[1]) continue; const wy = GY - 60 - f * 26 - 18; P(wx, wy, 9, 16, '#3a3442'); P(wx + 1, wy + 1, 7, 14, o.vetro || '#6c8a9a'); if (o.persiane) { P(wx - 3, wy, 3, 16, o.persiane); P(wx + 9, wy, 3, 16, o.persiane); } P(wx - 1, wy + 16, 11, 2, trim); }
  if (o.terrazza) { P(x, GY - h + 2, w, 2, trim); for (let q = 0; q < w; q += 4) P(x + q, GY - h - 6, 1, 6, '#e8e0d0'); P(x, GY - h - 7, w, 1, '#e8e0d0'); for (let q = 6; q < w; q += 22) disc(x + q, GY - h - 4, 3, '#4f8a3a'); }
  // portico ad archi al piano terra
  P(x, GY - 50, w, 4, trim);
  for (let ax = x + 3; ax < x + w - 16; ax += 20) {
    P(ax + 3, GY - 42, 15, 42, '#4a3a30');
    for (let i = 0; i < 15; i++) { const u = (i - 7) / 7.5, hh2 = Math.round(Math.sqrt(Math.max(0, 1 - u * u)) * 7); P(ax + 3 + i, GY - 46, 1, 8 - hh2, c); }
    P(ax + 5, GY - 28, 11, 28, '#6a5a4a'); P(ax + 6, GY - 26, 9, 12, ['#ffe2a8', '#fff0c8', '#f6d48a'][(ax >> 4) % 3]);
    P(ax, GY - 46, 3, 46, o.colonne || trim); P(ax, GY - 46, 1, 46, '#ffffff');
  }
}
function parcoGiochi(x) {
  // recinto basso, scivolo, altalene, giochi a molla e la sabbiera
  for (let q = 0; q < 150; q += 3) P(x + q, GY - 9, 1, 9, '#2a3a2a'); P(x, GY - 9, 150, 1, '#2a3a2a'); P(x, GY - 5, 150, 1, '#2a3a2a');
  P(x + 6, GY - 3, 138, 3, '#e8d09a');
  P(x + 14, GY - 34, 2, 34, '#c0392b'); P(x + 26, GY - 34, 2, 34, '#c0392b'); P(x + 12, GY - 34, 18, 3, '#f5d142'); for (let q = 0; q < 6; q++) P(x + 15, GY - 30 + q * 5, 11, 1, '#c0392b');
  for (let q = 0; q < 26; q++) P(x + 28 + q, GY - 32 + Math.round(q * 1.15), 3, 2, '#3fa9f5');
  const sx = x + 70; P(sx, GY - 40, 2, 40, '#3a6a8a'); P(sx + 44, GY - 40, 2, 40, '#3a6a8a'); P(sx, GY - 40, 46, 2, '#3a6a8a');
  for (const ax of [sx + 12, sx + 30]) { P(ax, GY - 38, 1, 26, '#8a8a8a'); P(ax + 6, GY - 38, 1, 26, '#8a8a8a'); P(ax - 1, GY - 12, 9, 2, '#e8402a'); }
  for (const [mx, c] of [[x + 126, '#7ac143'], [x + 140, '#f5d142']]) { P(mx, GY - 8, 1, 6, '#5a5a5a'); P(mx - 4, GY - 14, 9, 6, c); P(mx + 3, GY - 18, 3, 4, c); P(mx - 4, GY - 12, 1, 1, '#1a1a1a'); }
}
// la giostra: tetto a tendone a spicchi con le lampadine, colonna centrale a specchi, dieci cavalli su due giri che salgono e scendono
function horse(x, y, dir, col, mane, saddle) {
  const Q = (i, j, w, h, c) => P(dir > 0 ? x + i : x - i - w + 1, y + j, w, h, c), dk = shadeC(col, -0.25);
  Q(-4, 0, 9, 4, col); Q(-4, 3, 9, 1, dk); Q(3, -4, 3, 5, col); Q(4, -6, 4, 3, col); Q(7, -5, 2, 2, col); Q(4, -7, 1, 1, col); Q(3, -5, 1, 4, mane);
  Q(7, -5, 1, 1, '#1a1a1a'); Q(-5, 0, 1, 4, mane); Q(-6, 1, 1, 3, mane);
  Q(-3, 4, 1, 3, dk); Q(-1, 4, 1, 2, col); Q(-1, 6, 2, 1, col); Q(3, 4, 1, 2, col); Q(4, 6, 2, 1, col); Q(1, 4, 1, 3, dk);
  Q(-1, -1, 3, 2, saddle); Q(-1, 1, 3, 1, '#e2b84a');
}
function giostra(cx, t, scale) {
  const top = GY - 64, R = 44, N = 10;
  // pedana
  P(cx - 52, GY - 7, 104, 7, '#b8955e'); P(cx - 52, GY - 7, 104, 1, '#e2c26a'); for (let i = -50; i < 52; i += 8) P(cx + i, GY - 4, 4, 2, (Math.floor(i / 8) % 2) ? '#c0392b' : '#fff3c4');
  const horses = [];
  for (let k = 0; k < N; k++) { const ring = k % 2, an = t * 0.6 + k * 2 * Math.PI / N, rr = ring ? R - 12 : R; horses.push({ k, ring, an, x: Math.round(cx + Math.sin(an) * rr), z: Math.cos(an), bob: Math.round(Math.sin(t * 2.6 + k * 1.3) * 3) }); }
  const drawH = h => {
    const y = GY - 20 + h.bob - h.ring, dir = h.z > 0 ? 1 : -1, dim = h.z < 0;
    P(h.x, top + 10, 1, y - top - 10, dim ? '#a8904a' : '#e2b84a'); P(h.x, y + 7, 1, GY - 7 - y - 7, dim ? '#a8904a' : '#e2b84a');
    const col = ['#ffffff', '#c8a070', '#3a2a2a', '#f2e6d0', '#e8c070', '#8a5a3a', '#ffffff', '#d0d0d8', '#c89060', '#f2f2f2'][h.k];
    horse(h.x, y, dir, dim ? mix(col, '#6a5a6a', 0.35) : col, dim ? '#5a4a4a' : ['#3a2a1a', '#f2e6d0', '#c9a24a'][h.k % 3], ['#c0392b', '#2f6e8e', '#3c7a3a', '#8e44ad', '#e67e22'][h.k % 5]);
    if (!dim && h.k % 3 === 0) { P(h.x - 1, y - 8, 4, 7, ['#d64045', '#2f6e8e', '#f5d142', '#3c7a3a'][h.k % 4]); P(h.x, y - 11, 3, 3, SKINS[h.k % 4]); P(h.x, y - 12, 3, 1, HAIRS[h.k % 5]); }
  };
  horses.filter(h => h.z <= 0).sort((a, b) => a.z - b.z).forEach(drawH);
  // colonna centrale con gli specchi
  P(cx - 7, top + 8, 14, GY - 7 - top - 8, '#c9a24a'); for (let y = top + 12; y < GY - 12; y += 10) { P(cx - 5, y, 10, 7, '#cfe0ea'); P(cx - 4, y + 1, 3, 2, '#ffffff'); } P(cx - 7, top + 8, 14, 1, '#f2d88a');
  horses.filter(h => h.z > 0).sort((a, b) => a.z - b.z).forEach(drawH);
  // tendone a spicchi con il bordo smerlato e le lampadine che si accendono in sequenza
  for (let i = -R - 8; i <= R + 8; i++) { const hh = Math.round(18 * (1 - Math.abs(i) / (R + 8))); P(cx + i, top - hh, 1, hh + 6, (Math.floor((i + R + 8 + t * 14) / 7) % 2) ? '#c0392b' : '#fff3c4'); }
  for (let i = -R - 8; i <= R + 8; i += 6) { disc(cx + i + 3, top + 6, 3, (Math.floor((i + R + 8) / 6) % 2) ? '#c0392b' : '#fff3c4'); P(cx + i + 3, top + 8, 1, 1, (Math.floor(t * 4) + i) % 3 ? '#ffe8a0' : '#ffffff'); }
  P(cx - R - 8, top + 5, 2 * R + 17, 1, '#e2b84a'); P(cx - 1, top - 24, 3, 6, '#e2b84a'); disc(cx, top - 26, 2, '#e2b84a'); P(cx, top - 32, 1, 5, '#5a5a5a'); P(cx + 1, top - 32, 5, 3, '#d64045');
}
export function drawGiostra(off) {
  const t = performance.now() / 1000, L = 1100, s0 = -(((off % L) + L) % L);
  for (let base = Math.floor(s0); base < W; base += L) { const cx = base + 640; if (cx > -70 && cx < W + 70) giostra(cx, t); }
}
function drawGiostraMazzini(off) {
  const t = performance.now() / 1000, L = 620, s0 = -(((off % L) + L) % L);
  for (let base = Math.floor(s0); base < W; base += L) { const cx = base + 290; if (cx > -70 && cx < W + 70) giostra(cx, t + 1.7); }
}
// locale "Savage Love - dance & drink", sotto il portico, con la folla davanti
function savageClub(x0) {
  const w = 110, top = GY - 230;
  P(x0 - 1, top - 7, w + 2, 7, '#a5452b'); P(x0 - 2, top - 1, w + 4, 2, '#5e2618');
  P(x0, top, w, 230, '#c96a4a'); P(x0, top, 2, 230, '#db8462'); P(x0 + w - 2, top, 2, 230, '#9c4a30');
  for (let fy = top + 16; fy < GY - 108; fy += 34) for (const wx of [x0 + 16, x0 + 50, x0 + 84]) { P(wx - 2, fy - 3, 14, 2, '#db8462'); P(wx, fy, 10, 20, '#3a3442'); P(wx + 4, fy, 1, 20, '#db8462'); P(wx - 4, fy, 3, 20, '#3f7346'); P(wx + 11, fy, 3, 20, '#3f7346'); P(wx - 4, fy + 20, 18, 2, '#db8462'); }
  // vetrina: dentro luce calda ambra, bottiglie, neon rosa e viola, TV, bancone scuro
  P(x0 + 4, GY - 64, w - 8, 64, '#2a0a2a');
  const ix = x0 + 7, iy = GY - 60, iw = w - 14, ih = 48;
  for (let y = 0; y < ih; y++) P(ix, iy + y, iw, 1, mix('#ffb347', '#d9661a', y / ih));
  P(ix + 6, iy + 3, 26, 14, '#1a1a2a'); P(ix + 7, iy + 4, 24, 12, '#3a6ad8'); for (let k = 0; k < 6; k++) P(ix + 9 + k * 4, iy + 7 + (k % 2) * 4, 2, 2, ['#ffe23a', '#3cf0ff', '#ff3cc8', '#7ac143'][k % 4]);
  P(ix + 40, iy + 4, 40, 3, '#ff3cc8'); P(ix + 44, iy + 9, 30, 2, '#b03aff'); P(ix + 50, iy + 13, 22, 2, '#ffe23a');
  for (const sy of [iy + 20, iy + 30]) { P(ix + 2, sy + 6, iw - 4, 1, '#6b3a1e'); for (let x = ix + 3; x < ix + iw - 3; x += 3) P(x, sy + (x % 2), 2, 6 - (x % 2), ['#7a4a14', '#3c7a3a', '#e8dcc0', '#8a1a1a', '#c9a24a', '#2a5a8a', '#f5a623'][(x * 7) % 7]); }
  P(ix, iy + 38, iw, 10, '#2a1a12'); P(ix, iy + 38, iw, 1, '#d4a017'); for (let x = ix + 4; x < ix + iw - 4; x += 9) P(x, iy + 34, 1, 4, '#d4a017');
  savageDentro(ix, iy, iw, ih);
  X.fillStyle = 'rgba(255,220,60,0.16)'; X.fillRect(ix, iy, iw, ih);
  P(x0 + 48, GY - 64, 14, 64, '#120612'); P(x0 + 50, GY - 62, 10, 30, '#ffd84a');
  P(x0 + 4, GY - 12, w - 8, 12, '#2a0a2a');
  // il locale sta sotto il portico: archi e colonne davanti alla vetrina
  P(x0, GY - 104, w, 6, '#db8462');
  X.fillStyle = 'rgba(30,10,20,0.35)'; X.fillRect(x0 + 4, GY - 64, w - 8, 10);
  const bays = 2, bay = w / bays;
  for (let b = 0; b < bays; b++) {
    const ax = x0 + b * bay + 5, aw = bay - 10, cx = ax + aw / 2, rad = aw / 2;
    for (let x = Math.round(x0 + b * bay); x < Math.round(x0 + (b + 1) * bay); x++) {
      const u = (x - cx) / rad, ya = Math.abs(u) <= 1 ? Math.round(GY - 66 + rad * 0.55 * (1 - Math.sqrt(1 - u * u))) : GY;
      P(x, GY - 70, 1, Math.max(0, ya - (GY - 70)), '#c96a4a');
      if (Math.abs(u) <= 1) P(x, ya, 1, 1, '#9c4a30');
    }
  }
  for (const cx of [x0 + 3, x0 + w / 2, x0 + w - 3]) { const c = Math.round(cx); P(c - 4, GY - 70, 8, 70, '#e9dfc9'); P(c - 4, GY - 70, 2, 70, '#fbf6ea'); P(c + 2, GY - 70, 2, 70, '#c9bda5'); P(c - 6, GY - 72, 12, 4, '#d8ccb4'); P(c - 6, GY - 5, 12, 5, '#d8ccb4'); }
  P(x0, GY - 74, w, 4, '#f3e2c6');
  // folla ammassata davanti al locale
  const rr = rng(77), shirts = ['#1a1a1a', '#ffffff', '#c0392b', '#2f6e8e', '#8e44ad', '#f5d142', '#3c7a3a', '#e67e22', '#ff8ae6', '#2a2a5a'];
  const skins = ['#e8b98f', '#c9946a', '#8a5a3a', '#f2c9a0'], hairs = ['#1a1a1a', '#4a3020', '#c99a50', '#6b3a1e', '#2a1a10', '#e8d070'];
  for (let k = 0; k < 76; k++) {
    const px = x0 - 34 + Math.floor(rr() * (w + 68)), back = (rr() * 3 | 0) * 3 * (k < 52 ? 1 : 0) > 0 ? (k % 2 ? 1 : 2) : 0;
    person(px, GY - back * 3, shirts[Math.floor(rr() * shirts.length)], skins[Math.floor(rr() * 4)], hairs[Math.floor(rr() * 6)], rr() < 0.5 ? '#2f3a4a' : '#1a1a1a');
    if (rr() < 0.35) { P(px + 4, GY - 14 - back * 3, 2, 4, ['#f5a623', '#ffcf3a', '#e8dcc0'][Math.floor(rr() * 3)]); }
    if (rr() < 0.2) P(px + 4, GY - 19 - back * 3, 1, 4, ['#e8b98f', '#c9946a'][Math.floor(rr() * 2)]);
  }
  P(x0 + 14, GY - 8, 1, 8, '#d4a017'); P(x0 + 34, GY - 8, 1, 8, '#d4a017'); P(x0 + 14, GY - 7, 20, 1, '#c0392b');
}
// il Savage dal vivo: luce gialla a tempo di musica, lucine sotto il portico, note che escono dalla porta
export const NOTA = [['..##', '..#.#', '..#..', '..#..', '###..', '###..'], ['.####', '.#..#', '.#..#', '.#..#', '##.##', '##.##']];
export function drawSavageLive(off) {
  const t = performance.now() / 1000, L = 1000, s0 = Math.floor(-(((off % L) + L) % L)), beat = t * 2.07, pulse = Math.pow(Math.max(0, Math.cos((beat % 1) * Math.PI * 2)), 3);
  for (let base = s0; base < W + 20; base += L) {
    const x0 = base + 440, w = 110; if (x0 > W + 40 || x0 + w < -60) continue;
    // la luce gialla che esce dalla vetrina e dalla porta e si allarga sul selciato
    X.fillStyle = `rgba(255,214,70,${(0.16 + pulse * 0.16).toFixed(3)})`;
    for (let y = 0; y < 22; y++) X.fillRect(x0 + 2 - y * 1.4, GY - 2 - (22 - y) * 0 + 0, w - 4 + y * 2.8, 1);
    X.fillStyle = `rgba(255,214,70,${(0.12 + pulse * 0.14).toFixed(3)})`; X.fillRect(x0 + 4, GY - 64, w - 8, 64);
    X.fillStyle = `rgba(255,236,120,${(0.25 + pulse * 0.3).toFixed(3)})`; X.fillRect(x0 + 50, GY - 62, 10, 62);
    // lucine gialle appese sotto il portico, che si accendono a onda
    for (let i = 0; i < w; i += 5) {
      const y = GY - 66 + Math.round(Math.sin(i / w * Math.PI * 2) * 2 + 3), on = (Math.floor(beat * 2) + i / 5) % 4 < 2;
      P(x0 + i, y, 2, 2, on ? '#fff07a' : '#c8a030'); if (on) { X.fillStyle = 'rgba(255,240,120,0.25)'; X.fillRect(x0 + i - 1, y - 1, 4, 4); }
    }
    savageLive(x0, w, t, beat);
    // note che escono dalla porta e dalla vetrina, salgono ondeggiando e svaniscono
    for (let k = 0; k < 7; k++) {
      const u = ((t * 0.28 + k / 7) % 1), sx = x0 + [55, 30, 80, 55, 18, 92, 44][k], nx = Math.round(sx + Math.sin(t * 2.4 + k * 1.7) * 6 + (k % 2 ? 1 : -1) * u * 14), ny = Math.round(GY - 60 - u * 120);
      if (nx < -6 || nx > W + 6) continue;
      X.globalAlpha = Math.min(1, (1 - u) * 1.6) * (u < 0.08 ? u / 0.08 : 1);
      NOTA[k % 2].forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') P(nx + i, ny + j, 1, 1, k % 3 ? '#ffe14d' : '#ffffff'); }));
      X.globalAlpha = 1;
    }
  }
}
// la sera il Savage si accende: la vetrina e la porta brillano, la luce si allarga sotto il portico e sul selciato, la scritta e le
// lucine fanno alone. Si disegna sopra il buio della notte (come il bagliore dello stadio), con a = quanto è notte
export function drawSavageGlow(off, a) {
  const t = performance.now() / 1000, L = 1000, s0 = Math.floor(-(((off % L) + L) % L)), beat = t * 2.07, pulse = Math.pow(Math.max(0, Math.cos((beat % 1) * Math.PI * 2)), 3);
  X.save(); X.globalCompositeOperation = 'lighter';
  for (let base = s0; base < W + 20; base += L) {
    const x0 = base + 440, w = 110; if (x0 > W + 90 || x0 + w < -90) continue;
    const cx = x0 + w / 2;
    // l'alone caldo che esce dal locale: grande, morbido, pulsa a tempo
    const rg = X.createRadialGradient(cx, GY - 30, 4, cx, GY - 30, 110);
    rg.addColorStop(0, `rgba(255,190,70,${(a * (0.26 + pulse * 0.1)).toFixed(3)})`); rg.addColorStop(0.45, `rgba(255,140,60,${(a * 0.12).toFixed(3)})`); rg.addColorStop(1, 'rgba(255,120,60,0)');
    X.fillStyle = rg; X.fillRect(cx - 110, GY - 140, 220, 140);
    // la vetrina e la porta accese
    X.fillStyle = `rgba(255,170,70,${(a * 0.18).toFixed(3)})`; X.fillRect(x0 + 7, GY - 60, w - 14, 48);
    X.fillStyle = `rgba(255,236,140,${(a * (0.28 + pulse * 0.18)).toFixed(3)})`; X.fillRect(x0 + 50, GY - 62, 10, 62);
    // la luce sul selciato davanti, a ventaglio
    for (let y = 0; y < 14; y++) { X.fillStyle = `rgba(255,200,90,${(a * 0.25 * (1 - y / 14)).toFixed(3)})`; X.fillRect(x0 - y * 4, GY + y, w + y * 8, 1); }
    // la scritta SAVAGE che fa alone del suo colore
    const cols = ['255,60,200', '60,240,255', '255,226,58', '122,255,90', '176,58,255'], c = cols[Math.floor(beat) % cols.length];
    X.fillStyle = `rgba(${c},${(a * 0.3).toFixed(3)})`; X.fillRect(x0 + 40, GY - 58, 60, 12);
    X.fillStyle = `rgba(${c},${(a * 0.1).toFixed(3)})`; X.fillRect(x0 + 32, GY - 66, 76, 28);
    // le lucine sotto il portico, più vive al buio
    for (let i = 0; i < w; i += 5) {
      const y = GY - 66 + Math.round(Math.sin(i / w * Math.PI * 2) * 2 + 3), on = (Math.floor(beat * 2) + i / 5) % 4 < 2; if (!on) continue;
      X.fillStyle = `rgba(255,240,120,${(a * 0.5).toFixed(3)})`; X.fillRect(x0 + i - 2, y - 2, 6, 6);
      X.fillStyle = `rgba(255,250,200,${a.toFixed(3)})`; X.fillRect(x0 + i, y, 2, 2);
    }
  }
  X.restore();
}
// =====================================================================
// NOVITÀ: autobus SETA, monopattini, city tour, flunkyball,
// Palazzo dei Musei rifatto, Acetaia Giusti, Parco della Resistenza
// =====================================================================

// --- autobus urbani di Modena: bianchi con la fascia verde e la scritta SETA ---
// autobus SETA nella livrea nuova (dalla foto): fiancata gialla, fascia alta blu scuro con i vetri fumé,
// tetto bianco con il vano delle bombole a metano, display arancione sopra il parabrezza; in tre quarti come le auto.
export function makeBus(line, dest, shirts) {
  const w = 100, h = 39, D = 4, [c, x] = mk(w + D + 2, h), R = (a, b, ww, hh, k) => { x.fillStyle = k; x.fillRect(a, b, ww, hh); };
  const Y = '#f2c81c', Yl = '#f8dc5a', Yd = '#c89e10', N = '#1e2a5a', Nd = '#141c40', G = '#1a2230', Wt = '#f4f6f7', Wd = '#cfd4d8';
  const ox = D + 1, top = 7, bot = 33; // le ruote toccano terra a h-1
  // tetto visto dall'alto (lato lontano spostato in alto a sinistra) e vano bombole bianco
  for (let i = 0; i < D; i++) R(ox - i - 1, top - Math.round(i * 0.6) - 1, w - 2, 1, i < 2 ? '#e8ecee' : '#d8dcdf');
  R(ox + 26, top - 6, 46, 5, Wt); R(ox + 26, top - 6, 46, 1, '#ffffff'); R(ox + 24, top - 3, 50, 2, Wd); R(ox + 70, top - 5, 3, 4, Wd);
  R(ox + 54, top - 8, 6, 2, '#b8c0c8');
  // fiancata: parte alta blu con i vetri, parte bassa gialla
  R(ox, top, w - 4, 2, Wt); R(ox, top + 2, w - 4, 13, N); R(ox, bot - 14, w - 4, 14, Y); R(ox, bot - 14, w - 4, 1, Yl); R(ox, bot - 2, w - 4, 2, Yd);
  R(ox + 2, top + 3, w - 14, 10, G);
  for (let k = 0; k < 8; k++) { const px = ox + 6 + k * 10; if ((k * 5 + line) % 3) { R(px, top + 6, 3, 3, ['#e8b98f', '#c9946a', '#f0c8a0'][k % 3]); R(px, top + 5, 3, 1, ['#3a2418', '#1a1a1a', '#c99a50'][k % 3]); R(px - 1, top + 9, 5, 4, shirts[k % shirts.length]); } R(ox + 2 + k * 10, top + 3, 1, 10, Nd); }
  for (let i = 0; i < w - 14; i += 7) R(ox + 4 + i, top + 3, 3, 1, '#4a5a78');
  // porte a due ante (centrale e anteriore)
  for (const dx of [38, w - 24]) { R(ox + dx, top + 3, 10, bot - top - 4, '#2a3444'); R(ox + dx + 5, top + 3, 1, bot - top - 4, '#8a9aa8'); R(ox + dx, top + 3, 10, 1, '#8a9aa8'); R(ox + dx + 1, bot - 10, 3, 3, '#e8e8e8'); }
  // muso: parabrezza scuro, display arancione con il numero di linea, fanale, specchietto
  R(ox + w - 10, top + 2, 6, 22, G); R(ox + w - 6, top + 1, 2, bot - top - 1, Y); R(ox + w - 10, top + 2, 6, 1, N);
  R(ox + w - 30, top + 2, 20, 3, '#111111'); const ox2 = X; assegnaX(x); for (let i = 0; i < 16; i += 2) if ((i * 7 + line) % 5) R(ox + w - 28 + i, top + 3, 1, 1, '#ffb000'); assegnaX(ox2);
  R(ox + w - 3, top + 4, 2, 6, '#1a1a1a'); R(ox + w - 7, bot - 9, 3, 3, '#fff3c4'); R(ox + w - 7, bot - 5, 3, 2, '#2e3192');
  R(ox, bot - 10, 1, 3, '#ff3a2a');
  // marchio SETA rosso e logo M
  R(ox + 50, bot - 11, 4, 4, '#d42a1c'); const ox3 = X; assegnaX(x); text('SETA', ox + 64, bot - 12, { c: '#1a1a1a', o: null }); assegnaX(ox3);
  // ruote
  for (const wx of [ox + 16, ox + w - 32]) { for (let yy = -5; yy <= 5; yy++) { const hw = Math.round(Math.sqrt(25 - yy * yy)); R(wx - hw, bot + yy, hw * 2 + 1, 1, '#1a1a1a'); } R(wx - 2, bot - 2, 5, 5, '#8a8a8a'); R(wx - 1, bot - 1, 3, 3, '#c8c8c8'); }
  return c;
}

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaCaniGiostraEBus() {
  Z.mazziniBack = zoneStrip(1100, L => {
    const r = rng(1601);
    streetOf(L, r, ['shop', 'portico', 'door'], { to: 236, balconi: 0.6, flags: 0.2 });
    gelateriaMazzini(236);
    sinagoga(440);
    streetOf(L, r, ['trattoria', 'pub', 'trattoria'], { from: 700, balconi: 0.6, flags: 0.2 });
    dehorsMazzini(712, 1090);
    // giardino della piazza: prato, alberi, aiuole e panchine
    P(330, GY - 8, 110, 8, '#5f9a48'); P(690, GY - 8, 10, 8, '#5f9a48');
    for (const tx of [350, 405]) bigTree(tx, 80, 22, 1, 0);
    for (const bx of [370]) { P(bx, GY - 10, 22, 2, '#7a5236'); P(bx, GY - 15, 22, 2, '#7a5236'); P(bx + 1, GY - 8, 2, 8, '#3a2a20'); P(bx + 19, GY - 8, 2, 8, '#3a2a20'); }
    // panche di pietra lungo il viale, la vasca stretta e il busto di Mazzini davanti al portale
    for (const bx of [470, 610]) { P(bx, GY - 7, 40, 7, '#d8d4cc'); P(bx, GY - 7, 40, 1, '#eeece6'); }
    P(552, GY - 2, 26, 2, '#6a8aa0'); mazziniBust(565);
    // tavolini con le sedie arancio del bar a destra
    for (const tx of [660, 684]) { P(tx - 5, GY - 12, 11, 2, '#2a2a2a'); P(tx, GY - 10, 1, 10, '#2a2a2a'); for (const sx of [tx - 9, tx + 6]) { P(sx, GY - 7, 4, 1, '#d8602a'); P(sx + (sx < tx ? 0 : 3), GY - 13, 1, 6, '#d8602a'); P(sx, GY - 6, 1, 6, '#d8602a'); P(sx + 3, GY - 6, 1, 6, '#d8602a'); } }
  });
  Z.mazziniFront = zoneStrip(620, L => {
    // gelateria con il carretto e la gente seduta e in piedi
    P(140, GY - 24, 26, 14, '#f2f2f2'); P(140, GY - 26, 26, 2, '#e8402a'); P(142, GY - 10, 3, 10, '#5a5a5a'); P(160, GY - 10, 3, 10, '#5a5a5a'); disc(143, GY - 3, 3, '#2a2a2a'); disc(162, GY - 3, 3, '#2a2a2a');
    for (let q = 0; q < 4; q++) disc(146 + q * 5, GY - 26, 2, ['#ffb3c8', '#fff3c4', '#8a4a2a', '#a8e0a0'][q]); P(150, GY - 40, 1, 14, '#5a5a5a'); for (let i = -10; i <= 10; i++) P(150 + i, GY - 41 + Math.round(Math.abs(i) * 0.3), 1, 2, (i + 10) % 4 < 2 ? '#e8402a' : '#ffffff');
    for (const [px, c] of [[176, '#2f6e8e'], [184, '#d64045'], [430, '#3c7a3a'], [440, '#f5d142'], [500, '#8e44ad']]) { person(px, GY, c); P(px + 4, GY - 11, 2, 2, '#ffb3c8'); P(px + 4, GY - 9, 2, 2, '#e8c070'); }
    lampPost(60, 50); lampPost(390, 50); lampPost(560, 50);
  });
  // --- Piazza Matteotti: piazza razionalista del 1933, portici squadrati, la giostra e la Ghirlandina sullo sfondo ---
  Z.matteottiFar = zoneStrip(700, L => {
    const c = '#c4d0e4';

  });
  Z.matteottiBack = zoneStrip(1100, L => {
    const r = rng(1701);
    // in fondo: il palazzo alto giallo e i palazzi con i portici ad arco e le terrazze
    palazzoPortico(0, 150, 140, '#d9906a', { persiane: '#3f6a3a' });
    palazzoPortico(150, 118, 232, '#f0c65c', { passo: 15, tetto: '#c69b37' });
    palazzoPortico(268, 220, 132, '#e6a48c', { terrazza: 1, colonne: '#f4ead8' });
    palazzoPortico(488, 150, 150, '#eedab2', { persiane: '#3f6a3a', senzaVetri: [580, 700] });   // niente finestre dietro la giostra (cx = 640)
    palazzoPortico(638, 220, 138, '#e8b8a0', { terrazza: 1, senzaVetri: [580, 700] });
    palazzoPortico(858, 242, 168, '#d8a070', { persiane: '#7a3a2a' });
    // prato con la recinzione bassa e le panchine
    for (const [g0, g1] of [[0, 120], [420, 560], [860, 1000]]) { P(g0, GY - 6, g1 - g0, 6, '#5d9d45'); P(g0, GY - 6, g1 - g0, 1, '#7ac15a'); for (let q = g0; q < g1; q += 4) P(q, GY - 10, 1, 4, '#3a3a3a'); P(g0, GY - 10, g1 - g0, 1, '#3a3a3a'); }
    for (const bx of [130, 580, 1010]) { P(bx, GY - 7, 22, 2, '#7a5236'); P(bx, GY - 12, 22, 2, '#7a5236'); P(bx + 1, GY - 5, 2, 5, '#2a2a2a'); P(bx + 19, GY - 5, 2, 5, '#2a2a2a'); }
    parcoGiochi(240);
    // i grandi alberi della piazza
    for (const [tx, hh] of [[40, 150], [196, 140], [420, 158], [520, 146], [880, 154], [980, 142]]) alberoGrande(tx, hh, false);
    // scalini verso via Taglio
    for (let q = 0; q < 5; q++) P(1010 + q * 4, GY - 20 + q * 4, 60, 4, ['#d8d0c0', '#cfc6b4'][q % 2]);
  });
  // --- Via Canalino: portici, palazzi e il Savage con la gente ammassata davanti ---
  Z.canalinoBack = zoneStrip(1000, L => {
    const r = rng(1801);
    streetOf(L, r, ['portico', 'shop', 'door', 'portico', 'pub'], { balconi: 0.6, flags: 0.2 });
    // Auto parcheggiate ai due lati del locale, ben separate dall'ingresso e dalla folla.
    ensureStreetCars();
    if (STREET_CARS.length) {
      for (const [px, ix, scale] of [[320, 1, 0.82], [584, 4, 0.82]]) {
        const car = STREET_CARS[ix % STREET_CARS.length].img, cw = Math.round(car.width * scale), ch = Math.round(car.height * scale);
        X.fillStyle = 'rgba(20,18,16,0.18)'; X.fillRect(px + 4, GY - 2, cw - 4, 3);
        X.drawImage(car, px, GY - ch + 1, cw, ch);
      }
    }
    savageClub(440);
  });
  Z.canalinoFront = zoneStrip(600, L => {
    for (let k = 0; k < 4; k++) catenary(k * 150, k * 150 + 150, 40, 10);
    for (const [x, h] of [[80, 52], [380, 50], [525, 48]]) lampPost(x, h);
  });
}
