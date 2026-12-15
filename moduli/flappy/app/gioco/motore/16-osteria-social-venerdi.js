// Social Programme del venerdì: la cena all'Osteria Modenese, dentro la Bocciofila di Modena. In sezione, come il club del sabato:
// sopra l'edificio della bocciofila con le insegne, sotto la sala con le travi, la vetrata sui campi da bocce, il vino,
// i tavoli con la tovaglia a quadretti (gente che mangia), il brindisino alla tavolata davanti alla vetrata, e il karaoke con la Partybag.

import { disc, GY, P, rng, segnalaBrindisi, segnalaEvento, text, W } from "./00-fondamenta.js";
import { zoneStrip } from "./03-sfondo-teatro-e-terreno.js";
import { hash32 } from "./04-rasterizzazione-e-duomo.js";
import { Z } from "./05-scene-palazzina-e-museo.js";
import { BLU, HAIRS, miniDancer, partybagParty, ROSSO_SCURO, SKINS } from "./15-acetaia.js";
import { maialinoG, tipo } from "./16-aula-plenaria-e-club.js";
import { walker16 } from "./17-persone-esn-e-palazzo-ducale.js";
import { zone } from "./21-luci-e-giorno-notte.js";

const OST_L = 900;
let OST_CEIL;
const OST_TAVOLI = [20, 96, 172, 248, 560, 636];   // i tavoli lunghi (a 300-520 c'è la vetrata sui campi da bocce, da 690 il karaoke)

// la tovaglia a quadretti bianchi e rossi, con i piatti, il tagliere di tigelle e la bottiglia di Lambrusco
function tavolo(tx) {
  P(tx, GY - 15, 60, 3, '#f2ede4');
  for (let i = 0; i < 60; i += 4) { P(tx + i, GY - 15, 2, 1, '#d03a32'); P(tx + i + 2, GY - 14, 2, 1, '#d03a32'); }
  P(tx, GY - 12, 60, 4, '#f2ede4'); for (let i = 0; i < 60; i += 4) P(tx + i, GY - 12 + (i / 4 % 2), 2, 2, '#d03a32');
  P(tx + 4, GY - 8, 2, 8, '#5a3a20'); P(tx + 54, GY - 8, 2, 8, '#5a3a20');
  for (const px of [tx + 8, tx + 24, tx + 40]) { P(px, GY - 16, 7, 1, '#ffffff'); P(px + 2, GY - 17, 3, 1, ['#e8c070', '#c86a3a', '#f0d890'][(px >> 3) % 3]); }   // piatti: tigelle, gnocco fritto, crescentine
  P(tx + 33, GY - 23, 2, 7, '#3a1020'); P(tx + 33, GY - 24, 2, 1, '#d8c8a0'); P(tx + 33, GY - 20, 2, 2, '#f2ede4');   // il Lambrusco
  P(tx + 18, GY - 19, 6, 3, '#a86a3a'); P(tx + 18, GY - 19, 6, 1, '#c88a52');   // il tagliere
}

export function drawOsteria(off) {
  const t = performance.now() / 1000, s0 = -(((off % OST_L) + OST_L) % OST_L), c0 = Math.floor(off / OST_L);
  for (let base = Math.floor(s0), j = 0; base < W; base += OST_L, j++) {
    const cyc = c0 + j, hh = n => hash32(cyc * 919 + n);
    const camicia = n => hh(n + 1) < 0.55 ? (hh(n) < 0.5 ? BLU : ROSSO_SCURO) : ['#f2f2ee', '#3c5a8a', '#1a1a1a', '#7a8a3a'][Math.floor(hh(n + 2) * 4)];
    // la fila dietro ogni tavolo (un po' più in alto): chiacchierano e alzano il bicchiere
    OST_TAVOLI.forEach((tx0, ti) => {
      const tx = base + tx0; if (tx < -70 || tx > W + 10) return;
      [tx + 13, tx + 29, tx + 45].forEach((px, si) => {
        const n = 400 + ti * 10 + si, sh = camicia(n), sk = SKINS[Math.floor(hh(n + 4) * 4)], f = Math.floor(t * 1.2 + n * 0.9) % 4;
        P(px - 1, GY - 24, 6, 8, sh); P(px, GY - 28, 4, 4, sk); P(px, GY - 29, 4, 2, HAIRS[Math.floor(hh(n + 3) * 5)]);
        if (f === 0) { P(px + 4, GY - 27, 1, 4, sk); P(px + 4, GY - 29, 2, 2, 'rgba(230,235,240,0.9)'); P(px + 4, GY - 28, 2, 1, '#6a1830'); }   // il bicchiere alzato
        else if (f === 2) P(px + 1, GY - 25, 2, 1, '#7a2a1a');   // ride
      });
    });
    // a cena: due per lato a ogni tavolo, mangiano (forchetta su e giù), bevono, chiacchierano
    OST_TAVOLI.forEach((tx0, ti) => {
      const tx = base + tx0; if (tx < -70 || tx > W + 10) return;
      [tx + 6, tx + 20, tx + 38, tx + 52].forEach((px, si) => {
        const n = 300 + ti * 10 + si, sh = camicia(n);
        const sk = SKINS[Math.floor(hh(n + 4) * 4)], hr = HAIRS[Math.floor(hh(n + 3) * 5)], f = Math.floor(t * 1.4 + n * 0.7) % 4;
        P(px - 1, GY - 21, 6, 7, sh); P(px, GY - 25, 4, 4, sk); P(px, GY - 26, 4, 2, hr);
        if (f === 1) { P(px + 4, GY - 22, 1, 3, sk); P(px + 4, GY - 24, 1, 2, '#c8ccd0'); }   // la forchetta alla bocca
        else if (f === 3) { P(px - 2, GY - 23, 1, 4, sk); P(px - 2, GY - 25, 2, 2, 'rgba(230,235,240,0.9)'); P(px - 2, GY - 24, 2, 1, '#6a1830'); }   // un sorso di Lambrusco
        else if (f === 2 && si % 2) P(px + 1, GY - 23, 2, 1, '#7a2a1a');   // parla
      });
      tavolo(tx);
    });
    // la cameriera tra i tavoli con il vassoio di gnocco fritto
    { const wx = Math.round(base + 40 + ((t * 11) % 230)); if (wx > -10 && wx < W + 10) { walker16(wx, GY - 1, '#1a1a1a', SKINS[2], HAIRS[3], t, 0, '#1a1a1a'); P(wx - 1, GY - 12, 5, 3, '#f2ede4'); P(wx + 3, GY - 15, 9, 1, '#c8ccd0'); P(wx + 4, GY - 17, 7, 2, '#e8b860'); } }
    // il brindisino alla tavolata davanti alla vetrata: tutti seduti, con il Lambrusco alzato, cantano e ondeggiano. Si annuncia un po'
    // prima di entrare nell'inquadratura, così la canzone parte quando arrivano (solo nella scena vera, non nel passaggio dal Parco Novi Sad)
    if (cyc >= 0 && zone === 'osteria' && base + 318 < W + 170 && base + 510 > -10) segnalaBrindisi();
    if (base + 318 < W + 10 && base + 510 > -10) {
      const brinda = (px, yb, q, n) => {   // seduto: si vede dalla vita in su, braccia alzate con il bicchiere
        const ph = t * 3.2 + q * 0.9, sw = Math.round(Math.sin(ph) * 1.2), x = px + sw, sk = SKINS[Math.floor(hh(n + 2) * 4)], alt = Math.floor(ph / 1.6) % 2, bere = q % 3 ? '#6a1830' : '#f2c84a';
        P(x - 1, yb - 8, 6, 8, camicia(n)); P(x, yb - 12, 4, 4, sk); P(x, yb - 13, 4, 2, HAIRS[Math.floor(hh(n + 3) * 5)]);
        P(x - 2, yb - 17, 1, 9, sk); P(x + 5, yb - 17 + (alt ? 0 : 3), 1, 9 - (alt ? 0 : 3), sk);   // le braccia alzate (una sale e scende a tempo)
        P(x - 3, yb - 20, 3, 3, 'rgba(230,235,240,0.92)'); P(x - 3, yb - 19, 3, 2, bere);   // il bicchiere in alto
        if (Math.floor(t * 6 + q) % 2) P(x + 1, yb - 10, 2, 1, '#5a1a1a');   // la bocca aperta: cantano
        if (q % 3 === 0) { const ny = Math.round(yb - 24 - ((t * 7 + q * 3) % 12)); P(x + 6, ny, 2, 2, '#fff3d0'); P(x + 7, ny - 3, 1, 4, '#fff3d0'); }   // le note
      };
      for (let q = 0; q < 14; q++) brinda(base + 324 + q * 13, GY - 16, q, 600 + q);        // la fila dietro la tavolata
      for (let q = 0; q < 13; q++) brinda(base + 330 + q * 14, GY - 13, q + 20, 640 + q);   // la fila davanti
      for (const tx of [318, 382, 446]) tavolo(base + tx);
      if (base + 330 > 10 && base + 500 < W + 200 && base + 330 < W - 10) segnalaEvento('brindisino');   // il brindisino va nel libro degli eventi
    }
    // il pubblico del karaoke: due file che ballano e cantano con le braccia alzate
    for (let row = 0; row < 2; row++) for (let k = 0; k < 24; k++) {
      const rx = 694 + k * 9 + (row ? 4 : 0); if (rx > 890 || (rx > 712 && rx < 742 && !row) || (rx > 810 && rx < 832)) continue; const x = base + rx; if (x < -10 || x > W + 10) continue;
      const n = 700 + row * 40 + k;
      miniDancer(x, GY - 4 + row * 3, camicia(n), HAIRS[Math.floor(hh(n + 3) * 5)], SKINS[Math.floor(hh(n + 4) * 4)], t + k * 0.19 + row * 0.5, (k + row) % 3);
    }
    // il karaoke: chi canta con il microfono davanti allo schermo con le parole, la Partybag e chi balla intorno
    { const kx = base + 720; if (kx > -60 && kx < W + 60) {
        // lo schermo con il testo: la riga cantata si colora man mano
        const sx = base + 742, sy = OST_CEIL + 14, u = (t * 0.35) % 1;
        P(sx, sy, 60, 32, '#111827'); P(sx, sy, 60, 1, '#4a5568');
        for (let r = 0; r < 3; r++) { const lw = [44, 36, 40][r]; P(sx + 8, sy + 7 + r * 8, lw, 2, '#c8d0e0'); if (r === Math.floor(u * 3)) P(sx + 8, sy + 7 + r * 8, Math.round(lw * ((u * 3) % 1)), 2, '#ffd21f'); }
        const b = Math.round(Math.sin(t * 5) * 1);
        tipo(kx, GY - 1, '#d64045', SKINS[1], HAIRS[2], '#2f3a4a', t, 0, 0);
        P(kx + 4, GY - 18 + b, 1, 5, SKINS[1]); P(kx + 4, GY - 19 + b, 2, 2, '#2a2a2a'); P(kx + 5, GY - 20 + b, 1, 1, '#8a8a8a');   // il microfono alla bocca
        P(kx - 2, GY - 20 - Math.abs(b), 1, 6, SKINS[1]);   // l'altro braccio che si agita
        { const dx = kx + 18, b2 = Math.round(Math.sin(t * 5 + 1.5));   // il duetto: la seconda voce con il suo microfono
          tipo(dx, GY - 1, BLU, SKINS[3], HAIRS[4], '#1e2470', t, 0, 2);
          P(dx - 1, GY - 18 + b2, 1, 5, SKINS[3]); P(dx - 2, GY - 19 + b2, 2, 2, '#2a2a2a'); P(dx + 4, GY - 21 + b2, 1, 7, SKINS[3]); }
        for (let q = 0; q < 3; q++) { const v = (t * 0.8 + q / 3) % 1, nx = kx + 8 + q * 5, ny = Math.round(GY - 26 - v * 20), c = ['#ffd21f', '#ec008c', '#7fd6f5'][q]; P(nx + 1, ny, 1, 4, c); P(nx - 1, ny + 3, 2, 2, c); P(nx + 2, ny, 1, 1, c); }   // le note che salgono
      }
      const px = base + 820; if (px > -60 && px < W + 60) partybagParty(px, GY - 2, t, [BLU, ROSSO_SCURO, BLU], '#d64045');
    }
  }
}

// --- il furto della mascotte (si vede in Via Gallucci, vedi 08): il maialino rosa passa di mano tra la gente, lei scappa con il peluche alzato e lui la rincorre.
//     La scena procede con la visuale (dipende dallo scorrimento), così si vede tutta ---
export function furtoMascotte(o) {
  const t = performance.now() / 1000, yb = GY - 1;
  if (o <= -20 || o >= 1180) return;
  const k = (a, b, u) => a + (b - a) * Math.max(0, Math.min(1, u)), seg = pts => { for (let i = 1; i < pts.length; i++) if (o < pts[i][0]) return k(pts[i - 1][1], pts[i][1], (o - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); return pts[pts.length - 1][1]; };
  const XB = Math.round(seg([[-20, -16], [200, 58], [320, 66], [470, 72], [500, 44], [800, 118], [850, 132], [1000, 150], [1180, 230]]));
  const XG = Math.round(seg([[-20, -60], [200, -14], [320, 54], [340, 58], [470, 126], [500, 138], [800, 150], [850, 152], [1000, 230]]));
  const daLei = o >= 330 && o < 850, accorto = o >= 470 && o < 500, rincorre = o >= 500 && o < 850, alto = o >= 740 && o < 850, correLei = o >= 330;
  if ((XB > 0 && XB < W) || (XG > 0 && XG < W)) segnalaEvento('mascotte');
  if (XB > -30 && XB < W + 30) {
    tipo(XB, yb, ROSSO_SCURO, SKINS[0], HAIRS[1], '#2f3a4a', t * (rincorre ? 1.4 : 0.8), !accorto, 0.3);
    if (!daLei) { maialinoG(XB + 3, yb - 11, 0); P(XB + 4, yb - 11, 1, 3, SKINS[0]); }
    if (accorto) { P(XB + 1, yb - 26, 2, 6, '#ffd21f'); P(XB + 1, yb - 19, 2, 2, '#ffd21f'); P(XB - 2, yb - 19, 1, 7, SKINS[0]); P(XB + 4, yb - 19, 1, 7, SKINS[0]); }
    if (rincorre) { const f = Math.floor(t * 5) % 2; P(XB - 2, yb - 18 - f, 1, 6, SKINS[0]); P(XB + 4, yb - 17 + f, 1, 6, SKINS[0]); if (Math.floor(t * 2) % 2) text('!!', XB + 1, yb - 30, { c: '#ffd21f', o: null }); }
  }
  if (XG > -30 && XG < W + 30) {
    const sk = SKINS[2], hr = '#6b3a1e';
    tipo(XG, yb, BLU, sk, hr, '#2a2a3a', t * (correLei ? 1.4 : 0.6), 1, 1.1);
    P(XG - 1, yb - 16, 5, 2, hr); P(XG - 2, yb - 15, 1, 6, hr); P(XG + 4, yb - 15, 1, 5, hr); P(XG - 1, yb - 6, 5, 2, '#1e2470');
    if (o >= 300 && o < 330) P(XG + 4, yb - 11, 3, 1, sk);   // allunga la mano
    if (daLei) { if (alto) { maialinoG(XG - 1, yb - 21, 1); P(XG, yb - 17, 1, 6, sk); P(XG + 3, yb - 17, 1, 6, sk); } else { maialinoG(XG + 3, yb - 11, 1); P(XG + 3, yb - 11, 1, 3, sk); } }
  }
}

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaOsteriaSocialVenerdi() {
  OST_CEIL = GY - 86;
  Z.osteriaBack = zoneStrip(OST_L, L => {
    const r = rng(1979), ct = OST_CEIL;
    // la Bocciofila vista da fuori, sopra la sala: tetto di coppi, muro giallo modenese con le finestre ad arco (senza insegne)
    P(0, 64, L, 6, '#9a4a2a'); for (let x = 0; x < L; x += 6) P(x, 64, 3, 2, '#b8603a');
    P(0, 70, L, ct - 78, '#e8b878'); P(0, 70, L, 2, '#c8985a');
    for (let x = 14; x < L; x += 46) { P(x, 84, 18, 30, '#6a4a32'); disc(x + 9, 84, 9, '#6a4a32'); P(x + 2, 86, 14, 28, '#2a3a4a'); disc(x + 9, 86, 7, '#2a3a4a'); P(x + 8, 78, 2, 36, '#e8d8b8'); if (r() < 0.5) P(x + 3, 98, 5, 12, '#ffd98a'); }
    P(0, ct - 8, L, 8, '#8a7a68'); P(0, ct - 8, L, 1, '#b8a890');
    // la sala: travi di legno al soffitto, pareti color crema, zoccolo di legno scuro
    P(0, ct, L, GY - ct, '#f0e0c0'); P(0, ct, L, 6, '#6a4022'); for (let x = 0; x < L; x += 30) P(x, ct, 8, 9, '#5a3418');
    P(0, GY - 30, L, 30, '#7a4a28'); P(0, GY - 30, L, 2, '#9a6a3a');
    // le lampade a sospensione, calde
    for (let x = 50; x < L; x += 76) { P(x, ct + 6, 1, 10, '#2a2a2a'); P(x - 5, ct + 16, 11, 4, '#2f5a3a'); P(x - 3, ct + 20, 7, 1, '#ffe4a0'); }
    // gli scaffali del vino e i salumi appesi
    for (const sy of [ct + 44, ct + 54]) { P(160, sy, 110, 2, '#5a3418'); for (let i = 164; i < 266; i += 5) { P(i, sy - 8, 3, 8, ['#3a1020', '#2a3a1a', '#5a1a2a', '#3a1020'][(i + sy) % 4]); P(i + 1, sy - 9, 1, 1, '#d8c8a0'); } }
    for (const hx of [170, 196, 222, 248]) { P(hx, ct + 6, 1, 8, '#8a7a5a'); P(hx - 3, ct + 14, 7, 12, hx % 52 === 14 ? '#b8584a' : '#c87060'); P(hx - 2, ct + 15, 2, 10, '#e8a090'); }
    // la vetrata sui campi da bocce: la terra battuta, le sponde di legno, le bocce e il pallino
    P(300, ct + 14, 220, 46, '#8a6a4a'); P(304, ct + 18, 212, 38, '#cfe2ee');
    P(304, ct + 38, 212, 18, '#d8c08a'); for (const lx of [304, 374, 444, 514]) P(lx, ct + 38, 2, 18, '#7a4a28');
    P(304, ct + 37, 212, 1, '#7a4a28');
    for (const [bx, c] of [[322, '#c83a2a'], [336, '#2a6a3a'], [350, '#c83a2a'], [396, '#2a6a3a'], [410, '#c83a2a'], [470, '#2a6a3a'], [488, '#c83a2a']]) { disc(bx, ct + 48, 2, c); }
    for (const px of [362, 432, 500]) P(px, ct + 47, 1, 1, '#ffffff');
    for (let x = 304; x < 516; x += 53) P(x, ct + 18, 2, 38, '#8a6a4a');
    // l'angolo del karaoke: pedana, faretti colorati e le lucine appese
    P(690, GY - 5, 210, 5, '#3a2414'); P(690, GY - 5, 210, 1, '#6a4022');
    for (let x = 700; x < 900; x += 10) { const y = ct + 10 + Math.round(Math.sin(x * 0.07) * 3); P(x, y, 2, 2, ['#ffd21f', '#ec008c', '#7fd6f5', '#7ed957'][(x / 10) % 4]); }
    P(700, ct + 8, 200, 1, '#3a2a1a');
    for (const fx of [712, 880]) { P(fx, ct + 6, 4, 6, '#1a1a1a'); P(fx + 1, ct + 12, 2, 2, fx < 800 ? '#ec008c' : '#7fd6f5'); }
  });
}
