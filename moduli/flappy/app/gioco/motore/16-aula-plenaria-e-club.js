// Aula Plenaria, coffee break, festa e club del Social Programme.

import { assegnaX, davanti, disc, GY, impostaTipoBallo, mk, P, rng, segnalaBallo, segnalaEvento, SUONI, text, W, X } from "./00-fondamenta.js";
import { zoneStrip } from "./03-sfondo-teatro-e-terreno.js";
import { FOLK_HR, FOLK_PA, FOLK_SK, hash32, person, personRaw, seatedRaw } from "./04-rasterizzazione-e-duomo.js";
import { Z } from "./05-scene-palazzina-e-museo.js";
import {
  audience, BLU, HAIRS, miniDancer, partybagParty, peluche, policlinico, ROSSO_SCURO, SKINS,
} from "./15-acetaia.js";
import { walker16 } from "./17-persone-esn-e-palazzo-ducale.js";
import { zone, zoneFade } from "./21-luci-e-giorno-notte.js";
import { plankCerchio } from "./24-audio-campioni-e-scene.js";

// mantello bianco che svolazza dietro le spalle (fl > 0: va verso destra, il telo resta a sinistra)
export function mantello(x, yb, t, ph, fl, lungo = 0) {
  for (let y = 0; y < 11; y++) { const sw = Math.round(Math.sin(t * 5 + ph + y * 0.5) * 1) + Math.floor(y / 3) + Math.floor(y * lungo / 3); P(x + (fl > 0 ? -1 - sw : 3 + sw), yb - 13 + y, 2 + Math.floor(y / 4), 1, y % 3 ? '#ffffff' : '#e4e4e4'); }
}
// figura in piedi (16 px) con braccia libere: ritorna la posizione delle mani
export function tipo(x, yb, shirt, skin, hair, legs, t, cam, ph = 0) {
  const f = cam ? Math.floor(t * 6 + ph) % 2 : 0;
  if (cam && f) { P(x - 1, yb - 5, 1, 5, legs); P(x + 3, yb - 5, 1, 4, legs); } else { P(x, yb - 5, 1, 5, legs); P(x + 2, yb - 5, 1, 5, legs); }
  P(x - 1, yb - 12, 5, 7, shirt); P(x, yb - 15, 3, 3, skin); P(x, yb - 16, 3, 1, hair);
}
function lenzuolo(x, yb, t, ph) {   // un lenzuolo bianco tenuto per due angoli sopra la testa e sbattuto: niente asta
  const su = Math.sin(t * 4 + ph), top = yb - 25 - Math.round(su * 1.5);
  for (let i = 0; i < 18; i++) {
    const xx = x - 7 + i, onda = Math.round(Math.sin(t * 7 + ph + i * 0.6) * 1.3), h = 9 + Math.round(Math.sin(t * 3 + ph + i * 0.4) * 2) - Math.abs(i - 8.5) * 0.25;
    P(xx, top + (i === 0 || i === 17 ? 0 : 1) + onda, 1, Math.max(4, Math.round(h)), i % 5 === 2 ? '#e2e2e2' : '#ffffff');
  }
}
export function drawAulaFesta(off) {
  const t = performance.now() / 1000, L = 600, s0 = Math.floor(-(((off % L) + L) % L)), yb = GY - 9;
  for (let base = s0; base < W + 40; base += L) {
    const r = Math.round((off + base) / L);   // 0: l'inizio della sala (tiro alla fune e furto del maialino), poi le altre ripetizioni
    // chi sventola la bandiera bianca e chi la porta come mantello
    for (const [dx, sh, sk, hr, mode, ph] of [[30, BLU, SKINS[0], HAIRS[1], 0, 0], [54, BLU, SKINS[2], HAIRS[0], 1, 1.3], [132, ROSSO_SCURO, SKINS[1], HAIRS[3], 0, 2.1], [470, BLU, SKINS[3], HAIRS[2], 1, 0.6], [520, ROSSO_SCURO, SKINS[0], HAIRS[4], 0, 3]]) {
      const x = base + dx + (mode ? Math.round(Math.sin(t * 0.5 + ph) * 10) : 0); if (x < -20 || x > W + 20) continue;
      if (mode) {   // mantello bianco che svolazza dietro le spalle
        mantello(x, yb, t, ph, Math.cos(t * 0.5 + ph) > 0 ? -1 : 1);
        tipo(x, yb, sh, sk, hr, '#2f3a4a', t, 1, ph); P(x - 1, yb - 13, 5, 1, '#ffffff');
      } else {
        lenzuolo(x + 1, yb, t, ph); tipo(x, yb, sh, sk, hr, '#2f3a4a', t, 0);
        const su = Math.round(Math.sin(t * 4 + ph) * 1.5); P(x - 3, yb - 24 - su, 1, 13 + su, sk); P(x + 5, yb - 24 - su, 1, 13 + su, sk);   // le braccia alzate che lo tengono per gli angoli
      }
    }
    if (r === 0) { }   // il furto del maialino ora è davanti alle poltrone (drawAulaDavanti)
    else if (r >= 2) {   // più avanti qualcuno passeggia tranquillo col suo peluche sotto braccio: orsetto, rana, paperella, coniglio
      const kind = ((r % 4) + 4) % 4, x = base + 330 + Math.round(Math.sin(t * 0.25 + r) * 30), fl = Math.cos(t * 0.25 + r) < 0;
      if (x > -20 && x < W + 20) {
        const sh = [BLU, ROSSO_SCURO, BLU, BLU][kind], sk = SKINS[(r + 1) % SKINS.length], hr = HAIRS[(r + 2) % HAIRS.length];
        tipo(x, yb, sh, sk, hr, '#2f3a4a', t * 0.7, 1, r); peluche(kind, x + (fl ? -6 : 2), yb - 12, fl); P(x + (fl ? -1 : 4), yb - 11, 1, 3, sk);
      }
    }
    // il ragazzo con i capelli ricci neri e le chiavi appese al moschettone, che passeggia avanti e indietro
    { const span = 520, u = (t * 9) % (span * 2), dir = u < span ? 1 : -1, x = base + 40 + Math.round(u < span ? u : span * 2 - u);
      if (x > -20 && x < W + 20) {
        walker16(x, yb, BLU, '#d8a888', '#141010', t, 2, '#3a4a6a');
        const hr = '#141010'; P(x - 1, yb - 18, 5, 2, hr); P(x - 2, yb - 17, 1, 3, hr); P(x + 3, yb - 17, 1, 3, hr); P(x, yb - 19, 1, 1, hr); P(x + 2, yb - 19, 1, 1, hr); P(x - 1, yb - 15, 1, 1, hr); P(x + 3, yb - 15, 1, 1, hr);
        const kx = x + (dir > 0 ? 3 : -1), sw = Math.round(Math.sin(t * 9) * 1);
        P(kx, yb - 7, 2, 2, '#c8ccd4'); P(kx, yb - 6, 1, 1, '#2a2a2a');                       // moschettone
        P(kx + sw, yb - 5, 1, 3, '#e8c040'); P(kx + 1 + sw, yb - 5, 1, 2, '#c8ccd4'); P(kx - 1 + sw, yb - 4, 1, 2, '#b87333');   // le chiavi che dondolano
      }
    }
  }
  // palle di carta e aeroplanini che volano sopra la platea
  for (let n = 0; n < 5; n++) {   // palle di carta lanciate da una fila all'altra
    const T = 2.6 + n * 0.37, u = ((t + n * 1.13) % T) / T; if (u > 0.55) continue; const v = u / 0.55;
    const x0 = ((n * 47 + Math.floor((t + n * 1.13) / T) * 61) % 160) + 10, dir = n % 2 ? 1 : -1;
    const x = Math.round(x0 + dir * v * 46), y = Math.round(GY - 30 - Math.sin(v * Math.PI) * 34);
    P(x, y, 2, 2, '#f4f4f0'); P(x + 1, y + 1, 1, 1, '#c8c8c0');
  }
  for (let n = 0; n < 3; n++) {   // aeroplanini di carta che planano attraversando la sala
    const T = 5 + n * 1.4, u = ((t + n * 2.2) % T) / T, x = Math.round(-12 + u * (W + 24)), y = Math.round(GY - 90 + n * 14 + u * 34 + Math.sin(u * 9 + n) * 4), su = Math.sin(u * 9 + n) > 0;
    P(x, y, 5, 1, '#ffffff'); P(x + 1, y - 1, 3, 1, '#ffffff'); P(x + 1, y + 1, 2, 1, su ? '#d8d8d4' : '#ffffff'); P(x + 5, y, 1, 1, '#e8e8e4'); P(x - 1, y - (su ? 1 : 0), 1, 1, '#c8c8c4');
  }
}
// --- davanti alle poltrone, ben in vista: la ragazza col microfono ---
export function maialinoG(x, y, fl) {   // il maialino rosa ESN, piccolo come quelli sulla scrivania della sede
  const c = '#f4a6c0', d = '#d87a9a', sn = '#e88aa8', px = (i, j, w, h, k) => P(fl ? x + 5 - i - w : x + i, y + j, w, h, k);
  px(3, 0, 1, 1, d); px(0, 1, 4, 2, c); px(4, 1, 1, 2, sn); px(3, 1, 1, 1, '#2a1a1a'); px(0, 3, 1, 1, d); px(2, 3, 1, 1, d);
}
function contorno(x, yb, t, cam, ph) { const d = '#140e18'; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1]]) tipo(x + dx, yb + dy, d, d, d, d, t, cam, ph); }
function occhioDiBue(cx, top, yb) { return;   // niente raggio di luce che segue i ragazzi   // il cono di luce del faro che segue la scena
  for (let y = top; y < yb + 1; y++) { const h = Math.round(8 + (y - top) * 0.32); X.fillStyle = 'rgba(255,240,190,0.16)'; X.fillRect(cx - h, y, h * 2, 1); }
  X.fillStyle = 'rgba(255,240,190,0.22)'; X.beginPath(); X.ellipse(cx, yb, 30, 4, 0, 0, Math.PI * 2); X.fill();
}
export function drawAulaDavanti(off) {
  const t = performance.now() / 1000, o = off, yb = GY - 1;
  const k = (a, b, u) => a + (b - a) * Math.max(0, Math.min(1, u)), seg = pts => { for (let i = 1; i < pts.length; i++) if (o < pts[i][0]) return k(pts[i - 1][1], pts[i][1], (o - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); return pts[pts.length - 1][1]; };
  // (il furto della mascotte ora è al social programme del venerdì, all'Osteria Modenese: 16-osteria-social-venerdi.js)
  // la ragazza col microfono che si rivolge alla platea
  if (o > 980 && o < 1600) {
    const x = Math.round(196 - (o - 980) * 0.36), sk = SKINS[0], hr = '#3a2418';
    if (x > -90 && x < W + 30) {
      occhioDiBue(x + 2, GY - 150, yb);
      tipo(x, yb, BLU, sk, hr, '#1a1a2a', t, 0, 0); P(x - 1, yb - 16, 5, 2, hr); P(x - 2, yb - 15, 1, 7, hr); P(x + 4, yb - 15, 1, 7, hr); P(x - 1, yb - 6, 5, 2, '#1e2470');
      P(x + 3, yb - 13, 1, 3, sk); P(x + 2, yb - 14, 1, 1, '#2a2a2a'); P(x + 1, yb - 15, 2, 2, '#3a3a3a');   // il microfono davanti alla bocca
      const g = Math.floor(t * 3) % 2; P(x - 2, yb - 12 - g * 3, 1, 4, sk);   // gesticola
    }
  }
}
export function drawAula(off) {
  const t = performance.now() / 1000, L = 1000, s0 = -(((off % L) + L) % L);
  for (let base = Math.floor(s0); base < W; base += L) {
    const dx = base + 350; if (dx > W + 10 || dx + 300 < -10) continue;
    // relatori al tavolo: PC accesi, chi parla al microfono gesticola
    const people = [[30, BLU, 0], [80, ROSSO_SCURO, 1], [130, BLU, 2], [190, ROSSO_SCURO, 0], [240, BLU, 1]];
    people.forEach(([px, sh, k], i) => {
      const x = dx + px, yb = GY - 44, speaking = i === Math.floor(t / 4) % 5;
      if (i === 2) { P(x + 8, yb - 9, 9, 6, '#2a2a2a'); P(x + 9, yb - 8, 7, 4, '#8fd0ff'); P(x + 7, yb - 3, 11, 1, '#5a5a5a'); return; }   // lui e il cartello li disegna drawSchermoPlenaria, davanti allo schermo
      P(x - 1, yb - 12, 7, 10, sh); P(x + 1, yb - 16, 4, 4, SKINS[i % 4]); P(x + 1, yb - 17, 4, 2, HAIRS[i % 5]);
      P(x + 8, yb - 9, 9, 6, '#2a2a2a'); P(x + 9, yb - 8, 7, 4, ['#8fd0ff', '#c6e0ea', '#9fc3d3'][(Math.floor(t * 2) + i) % 3]); P(x + 7, yb - 3, 11, 1, '#5a5a5a');
      P(x + 4, yb - 6, 4, 1, SKINS[i % 4]);
      if (speaking) { P(x - 3, yb - 9, 1, 7, '#2a2a2a'); P(x - 4, yb - 11, 3, 3, '#3a3a3a'); P(x + 6, yb - 14 - (Math.floor(t * 5) % 2) * 2, 1, 5, SKINS[i % 4]); }
      else P(x - 3, yb - 6, 1, 4, '#2a2a2a');
    });
    // pubblico vivo: applausi a ondate, mani alzate per le domande, chi si alza e cammina nel corridoio
    const clap = (t % 16) < 3, f2 = Math.floor(t * 8) % 2;
    for (const [x0, x1] of [[0, 320], [680, 1000]]) for (let r = 0; r < 6; r++) {
      const yb = GY - 4 - r * 16;
      for (let x = x0 + 4 + (r % 2) * 6; x < x1 - 8; x += 12) {
        const k = (x * 7 + r * 13) % 10; if (k >= 8) continue;
        const sx = base + x; if (sx < -8 || sx > W + 8) continue;
        const sk = SKINS[(x + r * 3) % 4];
        if (clap) { P(sx + (f2 ? 0 : 1), yb - 12, 2, 2, sk); P(sx + (f2 ? 4 : 3), yb - 12, 2, 2, sk); }
        else if (Math.sin(t * 0.7 + x * 0.37 + r * 2.1) > 0.97) { P(sx + 5, yb - 18, 1, 6, sk); P(sx + 5, yb - 19, 1, 1, sk); }
        else if (Math.sin(t * 1.3 + x * 0.21 + r) > 0.9) P(sx + 1, yb - 15, 4, 2, HAIRS[(x + r) % 5]);
      }
    }
    const lw = base + 320 + Math.round((Math.sin(t * 0.25) * 0.5 + 0.5) * 350); if (lw > -10 && lw < W + 10) walker16(lw, GY - 1, ROSSO_SCURO, SKINS[2], HAIRS[1], t, 3);
    // fotografo davanti alla pedana con il flash
    const ph = base + 500 + Math.round(Math.sin(t * 0.4) * 60); if (ph > -10 && ph < W + 10) { person(ph, GY - 1, ROSSO_SCURO, '#e8b98f', '#2a1a10'); P(ph + 3, GY - 14, 4, 3, '#2a2a2a'); if ((t * 0.6) % 1 < 0.05) { X.fillStyle = 'rgba(255,255,255,0.85)'; X.fillRect(ph + 2, GY - 17, 6, 6); SUONI.scatto(); } }
    // luce del proiettore che pulsa leggermente sullo schermo
    X.fillStyle = `rgba(255,250,230,${(0.05 + Math.sin(t * 2) * 0.03).toFixed(3)})`; X.fillRect(base + 420, GY - 148, 160, 90);
    // leggio con il microfono e chi parla in piedi
    const lx = dx + 286, yb2 = GY - 26; P(lx, yb2 - 22, 12, 22, '#6e4628'); P(lx - 1, yb2 - 24, 14, 3, '#8a5a32'); P(lx + 4, yb2 - 34, 1, 10, '#2a2a2a'); P(lx + 3, yb2 - 36, 3, 3, '#3a3a3a');
    const g2 = Math.floor(t * 3) % 2;
    P(lx - 9, yb2 - 5, 1, 5, '#2f3a4a'); P(lx - 7, yb2 - 5, 1, 5, '#2f3a4a'); P(lx - 10, yb2 - 12, 5, 7, ROSSO_SCURO); P(lx - 9, yb2 - 15, 3, 3, '#e8b98f'); P(lx - 9, yb2 - 16, 3, 1, '#3a2418'); P(lx - 5, yb2 - 12 - g2 * 3, 1, 4, '#e8b98f');
  }
}
// --- Coffee break: il furto della bandiera. Lui cammina con la bandiera bianca sulle spalle, l'altro arriva da dietro, gliela strappa e scappa;
//     lui lo rincorre. La scena procede con la visuale (dipende dallo scorrimento), così si vede tutta ---
function furtoBandiera(off) {
  const t = performance.now() / 1000, yb = GY - 1;
  // la scena era tarata sullo strato della plenaria (più veloce): qui la si riporta alla velocità del coffee break e la si anticipa,
  // così sta tutta dentro il luogo (che finisce a circa 740)
  { const o = off * 1.5 + 150, k = (a, b, u) => a + (b - a) * Math.max(0, Math.min(1, u)), seg = pts => { for (let i = 1; i < pts.length; i++) if (o < pts[i][0]) return k(pts[i - 1][1], pts[i][1], (o - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); return pts[pts.length - 1][1]; };
    if (o > 520 && o < 1150) {
      const xv = Math.round(seg([[520, -14], [700, 62], [720, 66], [760, 40], [1000, 150], [1150, 220]]));
      const xt = Math.round(seg([[520, -60], [600, -40], [712, 58], [720, 64], [900, 175], [1150, 260]]));
      const strappato = o >= 716, fermo = o >= 720 && o < 760, rincorre = o >= 760;
      if (!strappato) mantello(xv, yb, t, 0.2, 1);
      tipo(xv, yb, BLU, SKINS[2], HAIRS[1], '#2f3a4a', t * (rincorre ? 1.3 : 0.8), !fermo, 0.2); if (!strappato) P(xv - 1, yb - 13, 5, 1, '#ffffff');
      if (fermo) { P(xv + 1, yb - 24, 1, 4, '#ffd21f'); P(xv + 1, yb - 19, 1, 1, '#ffd21f'); P(xv - 2, yb - 19, 1, 7, SKINS[2]); P(xv + 4, yb - 19, 1, 7, SKINS[2]); }
      if (rincorre) { const f = Math.floor(t * 5) % 2; P(xv - 2, yb - 17 - f, 1, 5, SKINS[2]); P(xv + 4, yb - 16 + f, 1, 5, SKINS[2]); }
      if (strappato) mantello(xt, yb, t, 0.7, 1, 1);
      tipo(xt, yb, ROSSO_SCURO, SKINS[3], HAIRS[0], '#3a4a6a', t * 1.3, 1, 0.5); if (strappato) P(xt - 1, yb - 13, 5, 1, '#ffffff');
      if (o >= 700 && o < 724) P(xt + 4, yb - 13, 3, 1, SKINS[3]);   // la mano che afferra il telo
      if ((xv > 0 && xv < W) || (xt > 0 && xt < W)) segnalaEvento('bandiera');
    }
  }
}
export function drawCoffee(off) {
  const t = performance.now() / 1000, L = 900, s0 = -(((off % L) + L) % L);
  for (let base = Math.floor(s0); base < W; base += L) {
    const cyc = Math.floor(off / L) + Math.round((base - Math.floor(s0)) / L);
    // gruppetti che chiacchierano con la tazzina in mano
    const groups = [[0, 4], [50, 5], [110, 6], [170, 5], [230, 4], [262, 3], [515, 5], [560, 4], [600, 6], [660, 5], [700, 4], [745, 3], [830, 6], [880, 4]];
    { const px = base + 420; if (px > -60 && px < W + 60) partybagParty(px, GY - 2, t, [BLU, ROSSO_SCURO, BLU], BLU, true); }   // dove si balla con la Partybag (qui sotto, davanti alla folla, i ragazzi in plank)
    for (const [px0, ph] of [[300, 0.7], [785, 1.9]]) { const px = base + px0; if (px > -60 && px < W + 60) partybagParty(px, GY - 2, t + ph, [BLU, BLU, ROSSO_SCURO], BLU); }
    for (let bx = 6; bx < L; bx += 11) {   // seconda fila di gente più indietro: quasi tutti in blu
      const x = base + bx + 4, h = hash32(cyc * 313 + bx); if (x < -10 || x > W + 10 || h < 0.18 || (bx > 380 && bx < 462)) continue;
      personRaw(x, GY - 6, h < 0.78 ? BLU : ROSSO_SCURO, FOLK_SK[Math.floor(h * 97) % FOLK_SK.length], FOLK_HR[Math.floor(h * 53) % FOLK_HR.length], FOLK_PA[Math.floor(h * 31) % FOLK_PA.length]);
      if (Math.sin(t * 1.7 + bx) > 0.6) P(x + 4, GY - 20 - (Math.floor(t * 5) % 2), 1, 3, FOLK_SK[Math.floor(h * 97) % FOLK_SK.length]);
    }
    groups.forEach(([gx, n], gi) => {
      for (let j = 0; j < n; j++) {
        const x = base + gx + j * 9 - (j === n - 1 ? 2 : 0); if (x < -10 || x > W + 10) continue;
        const hh = q => hash32(cyc * 571 + gi * 37 + j * 5 + q), sh = hh(1) < 0.7 ? BLU : ROSSO_SCURO, sk = FOLK_SK[Math.floor(hh(2) * FOLK_SK.length)], yb = GY - 2, talk = Math.sin(t * 2 + gi * 1.3 + j) > 0.4;
        if (hh(3) < 0.04) continue;
        personRaw(x, yb, sh, sk, FOLK_HR[Math.floor(hh(4) * FOLK_HR.length)], FOLK_PA[Math.floor(hh(5) * FOLK_PA.length)]);
        if (talk) P(x + (j % 2 ? -2 : 4), yb - 14 - (Math.floor(t * 6) % 2), 1, 3, sk);
        if (j % 2 === 0) { P(x + 4, yb - 10, 2, 2, '#ffffff'); P(x + 4, yb - 10, 2, 1, '#5a3a20'); }
      }
    });
    // fotografo che si sposta e scatta con il flash
    const fx = base + 480 + Math.round(Math.sin(t * 0.4) * 30); if (fx > -20 && fx < W + 20) {
      person(fx, GY - 2, ROSSO_SCURO, '#e8b98f', '#2a1a10');
      P(fx + 3, GY - 15, 5, 4, '#2a2a2a'); P(fx + 7, GY - 14, 2, 2, '#5a5a5a'); P(fx + 4, GY - 17, 2, 2, '#3a3a3a');
      const ph = (t * 0.7) % 1;
      if (ph < 0.06) { SUONI.scatto(); X.fillStyle = 'rgba(255,255,255,0.85)'; X.beginPath(); X.arc(fx + 5, GY - 16, 7, 0, Math.PI * 2); X.fill(); X.fillStyle = 'rgba(255,255,255,0.18)'; X.fillRect(0, 0, W, GY); }
    }
  }
  furtoBandiera(off);   // il furto della bandiera, davanti a tutti
}
// --- Social programme sabato (sala del 212): ledwall, DJ, laser, palla da discoteca e pista piena ---
// --- Social Programme sabato: il locale com'è davvero dentro (dalla foto): soffitto basso e scuro a pannelli con i faretti,
//     grandi paralumi neri sospesi sul bancone a isola, colonne grigie, vetrate. In sezione: sopra c'è l'edificio.
//     A sinistra i tavoli dove si cena, al centro il bar, a destra la zona del dj ---
const CLUB_TABLES = [16, 84, 152, 220];
let CLUB_CEIL;
// --- grafica "UN AMORE DI PARTY" sul ledwall del dj set (senza loghi) ---
const PARTY_GLIFI = {
  P: ['########..', '.##....##.', '.##.....##', '.##.....##', '.##.....##', '.##....##.', '.#######..', '.##.......', '.##.......', '.##.......', '.##.......', '.##.......', '.##.......', '.##.......', '####......'],
  A: ['....##....', '....##....', '...####...', '...####...', '..##..##..', '..##..##..', '..##..##..', '.##....##.', '.##....##.', '.########.', '.##....##.', '##......##', '##......##', '##......##', '###....###'],
  R: ['########..', '.##....##.', '.##.....##', '.##.....##', '.##.....##', '.##....##.', '.#######..', '.##..##...', '.##...##..', '.##...##..', '.##....##.', '.##....##.', '.##.....##', '.##.....##', '####....##'],
  T: ['##########', '##..##..##', '#...##...#', '....##....', '....##....', '....##....', '....##....', '....##....', '....##....', '....##....', '....##....', '....##....', '....##....', '....##....', '...####...'],
  Y: ['###....###', '.##....##.', '.##....##.', '..##..##..', '..##..##..', '...####...', '...####...', '....##....', '....##....', '....##....', '....##....', '....##....', '....##....', '....##....', '...####...'],
};
const PARTY_W = 132, PARTY_H = 32;
let PARTY_WALL = null;
const PARTY_BOKEH = {};
function bokehHeart(x, cx, cy, r, col, a) {
  // cuore sfocato: due cerchi e un triangolo, con alone morbido
  x.save(); x.globalAlpha = a; x.fillStyle = col; x.shadowColor = col; x.shadowBlur = r * 1.4;
  x.beginPath(); x.arc(cx - r * 0.5, cy - r * 0.2, r * 0.55, 0, 7); x.arc(cx + r * 0.5, cy - r * 0.2, r * 0.55, 0, 7);
  x.moveTo(cx - r * 1.05, cy); x.lineTo(cx, cy + r * 1.05); x.lineTo(cx + r * 1.05, cy); x.fill(); x.restore();
}
function bokehSprite(r, col) {
  const k = r + col;
  if (PARTY_BOKEH[k]) return PARTY_BOKEH[k];
  const pad = Math.ceil(r * 3), [c, x] = mk(pad * 2, pad * 2);
  bokehHeart(x, pad, pad, r, col, 1);
  return (PARTY_BOKEH[k] = { c, pad });
}
function partyWall() {
  if (PARTY_WALL) return PARTY_WALL;
  const [c, x] = mk(PARTY_W, PARTY_H), keep = X, r = rng(1402);
  x.imageSmoothingEnabled = true;
  // fondo nero con una velatura bordeaux e i cuori sfocati del manifesto
  const gr = x.createRadialGradient(PARTY_W / 2, PARTY_H / 2, 4, PARTY_W / 2, PARTY_H / 2, PARTY_W * 0.6);
  gr.addColorStop(0, '#1c0606'); gr.addColorStop(1, '#050202'); x.fillStyle = gr; x.fillRect(0, 0, PARTY_W, PARTY_H);
  for (let k = 0; k < 16; k++) bokehHeart(x, r() * PARTY_W, r() * PARTY_H, 2 + r() * 4, ['#d8202a', '#ff5a3a', '#b01020', '#ffb347', '#ff7a6a'][k % 5], 0.25 + r() * 0.35);
  // scritte al neon: "UN AMORE DI" rossa, "PARTY" gialla, con il bagliore
  assegnaX(x);
  x.shadowColor = '#ff2a2a'; x.shadowBlur = 4;
  text('UN AMORE DI', PARTY_W / 2, 3, { c: '#ff6a6a', o: null });
  x.shadowBlur = 2; text('UN AMORE DI', PARTY_W / 2, 3, { c: '#ffb0a0', o: null });
  assegnaX(keep);
  const lettere = 'PARTY', lw = 10, gap = 3, tot = lettere.length * lw + (lettere.length - 1) * gap, x0 = Math.round((PARTY_W - tot) / 2), y0 = 13;
  const disegna = (col) => { x.fillStyle = col; [...lettere].forEach((ch, i) => PARTY_GLIFI[ch].forEach((row, yy) => [...row].forEach((v, xx) => { if (v === '#') x.fillRect(x0 + i * (lw + gap) + xx, y0 + yy, 1, 1); }))); };
  x.shadowColor = '#ff9a1a'; x.shadowBlur = 6; disegna('#ffd24a');
  x.shadowBlur = 2; x.shadowColor = '#ffb030'; disegna('#ffe98a');
  x.shadowBlur = 0;
  // riflesso chiaro al centro delle aste, come un tubo al neon
  x.fillStyle = 'rgba(255,255,230,0.55)';
  [...lettere].forEach((ch, i) => PARTY_GLIFI[ch].forEach((row, yy) => { for (let xx = 0; xx < row.length - 1; xx++) if (row[xx] === '#' && row[xx + 1] === '#' && (xx === 0 || row[xx - 1] !== '#')) x.fillRect(x0 + i * (lw + gap) + xx, y0 + yy, 1, 1); }));
  return (PARTY_WALL = c);
}
function drawPartyWall(px, py, t) {
  // cavi dal soffitto, cornice, schermo, cuori che pulsano davanti e luce rossa che cade sulla pista
  P(px + 14, CLUB_CEIL + 6, 1, py - CLUB_CEIL - 6, '#1a1a1a'); P(px + PARTY_W - 15, CLUB_CEIL + 6, 1, py - CLUB_CEIL - 6, '#1a1a1a');
  P(px - 2, py - 2, PARTY_W + 4, PARTY_H + 4, '#0e0e10'); P(px - 2, py - 2, PARTY_W + 4, 1, '#3a3a40');
  const flick = Math.sin(t * 23) > 0.97 ? 0.75 : 1;
  X.globalAlpha = flick; X.drawImage(partyWall(), px, py); X.globalAlpha = 1;
  X.save(); X.beginPath(); X.rect(px, py, PARTY_W, PARTY_H); X.clip();
  for (let k = 0; k < 5; k++) {
    const hx = px + 8 + ((k * 29 + t * (3 + k)) % (PARTY_W - 16)), hy = py + 4 + ((k * 13) % (PARTY_H - 8)), a = 0.25 + 0.25 * Math.sin(t * 2 + k * 1.7);
    const { c, pad } = bokehSprite(2 + (k % 3), k % 2 ? '#ff5a3a' : '#ffb347');
    X.globalAlpha = Math.max(0, a); X.drawImage(c, Math.round(hx - pad), Math.round(hy - pad));
  }
  X.globalAlpha = 1; X.restore();
  X.fillStyle = 'rgba(255,60,60,0.05)';
  for (let q = 0; q < 10; q++) X.fillRect(px - q * 3, py + PARTY_H + 2 + q * 2, PARTY_W + q * 6, 2);
}
// la pista di Envolver: la Partybag a terra al centro, i quattro ragazzi in plank attorno e altra gente che balla tutt'intorno
function envolverPista(px, t) {
  for (const [dx, sh, mv, ph] of [[-52, '#d64045', 0, 0], [-44, '#2e3192', 2, 0.6], [-36, '#f2f2ee', 1, 1.1], [34, '#3c5a8a', 0, 0.3], [42, '#d64045', 2, 0.9], [50, '#1a1a1a', 1, 1.5]]) {
    miniDancer(px + dx, GY - 3, sh, HAIRS[(dx + 60) % 5], SKINS[(dx + 60) % 4], t + ph, mv);
  }
  const b = Math.round(Math.abs(Math.sin(t * 7)) * 1);
  P(px - 3, GY - 9 - b, 7, 7, '#f47b20'); P(px - 3, GY - 9 - b, 7, 1, '#ff9a48'); P(px - 2, GY - 7 - b, 2, 2, '#2a2a2a'); P(px + 1, GY - 7 - b, 2, 2, '#2a2a2a'); P(px - 1, GY - 4 - b, 3, 1, '#2a2a2a');   // la Partybag a terra
  plankCerchio(px, GY - 3, t);
  for (let n = 0; n < 3; n++) { const u = (t * 0.6 + n / 3) % 1, nx = Math.round(px - 1 + Math.sin(u * 8 + n) * 4 + (n - 1) * 5), ny = Math.round(GY - 14 - u * 26), c = ['#ffd21f', '#ec008c', '#7fd6f5'][n]; P(nx + 1, ny, 1, 4, c); P(nx - 1, ny + 3, 2, 2, c); P(nx + 2, ny, 1, 1, c); }
}
export function drawClub(off) {
  const t = performance.now() / 1000, L = 900, s0 = -(((off % L) + L) % L), c0 = Math.floor(off / L);
  const RED = ['#d64045', '#e0505a', '#c03038'];
  for (let base = Math.floor(s0), j = 0; base < W; base += L, j++) {
    const cyc = c0 + j, hh = n => hash32(cyc * 733 + n);
    // a cena: uno per capo tavola, ognuno con qualcosa di rosso; mangiano e brindano
    CLUB_TABLES.forEach((tx0, ti) => {
      const tx = base + tx0; if (tx < -40 || tx > W + 10) return;
      [[tx - 3, 1], [tx + 33, -1]].forEach(([sx, dir], si) => {
        const n = ti * 10 + si, red = RED[Math.floor(hh(n) * 3)], sh = hh(n + 1) < 0.6 ? red : ['#2e3192', '#f2f2ee', '#1a1a1a', '#3c5a8a'][Math.floor(hh(n + 2) * 4)];
        seatedRaw(sx, dir, sh, HAIRS[Math.floor(hh(n + 3) * 5)], SKINS[Math.floor(hh(n + 4) * 4)], 0);
        if (sh !== red) P(sx - 1, GY - 18, 4, 2, red);
        const f = Math.floor(t * 1.5 + n * 0.7) % 4;
        if (f === 0) P(sx + dir * 2, GY - 19, 1, 3, '#e8b98f');
        else if (f === 2 && hh(n + 5) < 0.5) { P(sx + dir * 3, GY - 22, 2, 3, 'rgba(230,235,240,0.9)'); P(sx + dir * 3, GY - 21, 2, 1, '#7a1c22'); }
      });
    });
    // dietro ogni tavolo altri due commensali visti di fronte: mangiano, bevono, ridono
    CLUB_TABLES.forEach((tx0, ti) => {
      const tx = base + tx0; if (tx < -20 || tx > W + 10) return;
      [tx + 7, tx + 20].forEach((px, si) => {
        const n = 500 + ti * 10 + si, red = RED[Math.floor(hh(n) * 3)], sh = hh(n + 1) < 0.6 ? red : ['#2e3192', '#f2f2ee', '#1a1a1a', '#3c5a8a'][Math.floor(hh(n + 2) * 4)];
        const sk = SKINS[Math.floor(hh(n + 4) * 4)], hr = HAIRS[Math.floor(hh(n + 3) * 5)], f = Math.floor(t * 1.3 + n * 0.9) % 4;
        P(px - 1, GY - 20, 6, 6, sh); P(px, GY - 24, 4, 4, sk); P(px, GY - 25, 4, 2, hr);
        if (sh !== red) { P(px - 1, GY - 20, 6, 2, red); }
        if (f === 1) { P(px + 4, GY - 22, 1, 3, sk); P(px + 4, GY - 24, 2, 2, 'rgba(230,235,240,0.9)'); P(px + 4, GY - 23, 2, 1, si ? '#7a1c22' : '#f2c84a'); }
        else if (f === 3) { P(px - 2, GY - 21, 1, 4, sk); P(px - 2, GY - 22, 1, 1, '#c8ccd0'); }
      });
    });
    // cameriere con il vassoio tra i tavoli
    const wx = Math.round(base + 10 + ((t * 12) % 270)); if (wx > -10 && wx < W + 10) { walker16(wx, GY - 1, '#1a1a1a', SKINS[2], HAIRS[1], t, 0, '#1a1a1a'); P(wx - 1, GY - 13, 5, 2, '#d64045'); P(wx + 3, GY - 15, 8, 1, '#c8ccd0'); P(wx + 5, GY - 17, 3, 2, '#f2f2ee'); }
    // baristi dietro il bancone a isola (camicia nera) e gente in piedi tutt'intorno con il bicchiere
    for (const [bx, k] of [[base + 360, 0], [base + 430, 1], [base + 480, 2]]) { if (bx < -10 || bx > W + 10) continue; const f = Math.floor(t * 2 + k) % 2; P(bx - 1, GY - 22, 5, 8, '#1a1a1a'); P(bx - 1, GY - 18, 5, 4, '#d64045'); P(bx, GY - 25, 3, 3, SKINS[k]); P(bx, GY - 26, 3, 1, HAIRS[k]); P(bx + 4, GY - 22 + f * 2, 1, 3, SKINS[k]); }
    // gente in piedi intorno al bancone con il bicchiere: chiacchierano e bevono (il brindisino ora è all'osteria del venerdì)
    for (let q = 0; q < 17; q++) {
      const x = base + 296 + q * 14 + (q % 2) * 3; if (x < -10 || x > W + 10) continue; const n = 200 + q;
      const red = RED[q % 3], sh = hh(n) < 0.55 ? red : ['#2e3192', '#f2f2ee', '#1a1a1a', '#3c5a8a'][Math.floor(hh(n + 1) * 4)];
      const ph = t * 0.9 + q * 1.3, sway = Math.round(Math.sin(ph) * 0.6), xx = x + sway, yy = GY - 1, dir = q % 2 ? 1 : -1;
      const sk = SKINS[Math.floor(hh(n + 2) * 4)], bere = q % 2 ? '#f2c84a' : '#7a1c22', sorso = Math.floor(ph / 2.2) % 3 === 0;
      personRaw(xx, yy, sh, sk, HAIRS[Math.floor(hh(n + 3) * 5)], '#2f3a4a');
      if (sh !== red) P(xx - 1, yy - 13, 5, 2, red);
      const gx = dir > 0 ? xx + 4 : xx - 3, gy = sorso ? yy - 17 : yy - 12;   // il bicchiere: in mano davanti al petto, ogni tanto alla bocca
      P(dir > 0 ? xx + 4 : xx - 2, gy + 2, 1, sorso ? 4 : 3, sk); P(gx, gy, 2, 3, 'rgba(230,235,240,0.92)'); P(gx, gy + 1, 2, 2, bere);
      if (!sorso && Math.floor(t * 3 + q) % 4 === 0) P(xx + 1, yy - 13, 1, 1, '#5a1a1a');   // parla
    }
    // dj alla consolle e pannello che cambia colore piano
    const lw = base + 656; if (lw < W + 10 && lw + PARTY_W > -10) {
      drawPartyWall(base + 656, CLUB_CEIL + 7, t);
      const dj = base + 720, f = Math.floor(t * 4) % 2;
      P(dj - 1, GY - 27, 5, 7, '#d64045'); P(dj, GY - 30, 3, 3, '#e8b98f'); P(dj, GY - 31, 3, 1, '#2a2a2a'); P(dj - 1, GY - 30, 1, 2, '#1a1a1a'); P(dj + 3, GY - 30, 1, 2, '#1a1a1a');
      P(dj + 4, GY - 26 - f * 2, 1, 4, '#e8b98f'); P(dj - 2, GY - 25, 1, 3, '#e8b98f');
    }
    // la musica del Social Programme (la base da discoteca) suona per tutta la sala, anche senza i ragazzi di Envolver: la loro canzone parte solo quando sono in vista
    if (zone === 'club212') { impostaTipoBallo('techno'); segnalaBallo(); }
    // folla che balla sotto la consolle: due file dietro (più in alto, sulla pedana) e una davanti
    for (let row = 0; row < 2; row++) for (let k = 0; k < 30; k++) {
      const rx = 600 + k * 8 + (row ? 4 : 0) + ((k * 5) % 3); if ((rx > 684 && rx < 760) || (rx > 804 && rx < 896)) continue; const x = base + rx; if (x < -10 || x > W + 10) continue;
      const n = 900 + row * 40 + k, red = RED[(k + row) % 3], sh = hh(n) < 0.5 ? red : ['#2e3192', '#f2f2ee', '#1a1a1a', '#3c5a8a'][Math.floor(hh(n + 1) * 4)];
      miniDancer(x, GY - 7 + row * 3, sh, HAIRS[Math.floor(hh(n + 2) * 5)], SKINS[Math.floor(hh(n + 3) * 4)], t + k * 0.17 + row * 0.5, (k + row) % 3);
    }
    // braccia alzate davanti al dj
    for (let k = 0; k < 9; k++) { const x = base + 690 + k * 7; if (x < -10 || x > W + 10) continue; const f = Math.floor(t * 6 + k) % 2; P(x, GY - 18 - f, 1, 5, SKINS[k % 4]); P(x + 3, GY - 17 + f, 1, 5, SKINS[(k + 1) % 4]); P(x, GY - 19 - f, 1, 1, '#ffffff'); }
    // i ragazzi in plank (e Envolver) dopo il DJ: solo nella scena vera (non nel passaggio da Via Gallucci né nel giro precedente),
    // davanti alle colonne del percorso, con la Partybag a terra e altra gente che balla attorno
    { const px = base + 850; if (cyc >= 0 && zone === 'club212' && zoneFade >= 1 && px > -70 && px < W + 70) { davanti(() => envolverPista(px, t)); if (px > 10 && px < W - 10) segnalaEvento('envolver'); } }
    for (let k = 0; k < 23; k++) {
      const rx = 560 + k * 11 + (k % 2) * 3; if ((rx > 708 && rx < 734) || (rx > 804 && rx < 896)) continue; const x = base + rx; if (x < -10 || x > W + 10) continue;
      const red = RED[k % 3], sh = k % 2 ? red : ['#2e3192', '#f2f2ee', '#1a1a1a'][k % 3];
      miniDancer(x, GY - 1, sh, k % 3 === 1 ? red : HAIRS[k % 5], SKINS[k % 4], t + k * 0.21, k % 3);
      if (sh !== red) P(x - 1, GY - 13, 5, 2, red);
    }
  }
}

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaAulaPlenariaEClub() {
  Z.aulaVuoto = zoneStrip(600, L => {});
  Z.aulaFront = zoneStrip(600, L => {
    for (let x = 6; x < L; x += 13) { P(x - 2, GY - 12, 10, 12, '#9a2028'); P(x - 2, GY - 12, 10, 2, '#b8323a'); const k = (x * 5) % 9; if (k < 7) audience(x, GY - 2, k % 3 ? BLU : ROSSO_SCURO, HAIRS[x % 5], SKINS[x % 4]); }
  });
  // --- Coffee break in Plenaria: buffet, gente in rosso e blu che fa networking, fotografo con il flash ---
  Z.coffeeBack = zoneStrip(900, L => {
    const ct = GY - 110;
    policlinico(L, ct);
    P(0, ct, L, GY - ct, '#efe6d6'); P(0, ct, L, 10, '#e2d6c0'); for (let i = 20; i < L; i += 90) P(i, ct + 7, 40, 2, '#fff3c4'); P(0, ct + 10, L, 2, '#c8bca6');
    for (let i = 0; i < L; i += 150) { if (i === 150 || i === 600) continue; P(i + 20, ct + 18, 90, 32, '#c8dce4'); P(i + 20, ct + 18, 90, 2, '#8a8270'); P(i + 64, ct + 18, 2, 32, '#8a8270'); }
    for (const bx of [200, 650]) { P(bx, ct + 18, 50, 28, '#8a6a4a'); P(bx + 2, ct + 20, 46, 24, ['#9ab8d0', '#c9a0a0'][bx % 2]); P(bx + 6, ct + 30, 38, 10, '#6a8a5a'); }
    P(0, GY - 70, L, 70, '#ddd0b8'); P(0, GY - 72, L, 2, '#b8a888');
    // tavoli del buffet in scala con le persone: alti fino al bacino, thermos e tazzine piccoli
    for (const tx of [40, 300, 520, 760]) {
      P(tx, GY - 10, 64, 2, '#ffffff'); P(tx, GY - 8, 64, 8, '#f2f2f2'); for (let i = tx; i < tx + 64; i += 6) P(i, GY - 8, 1, 8, '#dcdcdc');
      for (const ux of [tx + 4, tx + 12]) { P(ux, GY - 17, 5, 7, '#b8b8c0'); P(ux, GY - 17, 5, 1, '#e0e0e8'); P(ux + 5, GY - 14, 1, 1, '#5a5a5a'); P(ux + 1, GY - 18, 3, 1, '#3a3a3a'); }
      for (let k = 0; k < 6; k++) { P(tx + 22 + k * 4, GY - 12, 2, 2, '#ffffff'); P(tx + 22 + k * 4, GY - 12, 2, 1, '#5a3a20'); }
      for (let k = 0; k < 3; k++) { P(tx + 48 + k * 5, GY - 11, 4, 1, '#e8d8b8'); P(tx + 48 + k * 5, GY - 13, 4, 2, ['#d8962a', '#c86a3a', '#f2c46a'][k]); }
      P(tx + 30, GY - 15, 6, 3, '#e8d8b8'); P(tx + 31, GY - 16, 4, 1, '#d8962a');
    }
  });
  CLUB_CEIL = GY - 62;
  Z.clubBack = zoneStrip(900, L => {
    const r = rng(2121), ct = CLUB_CEIL;
    // l'edificio sopra: pannelli scuri e fasce di finestre (di sera alcune accese)
    P(0, 60, L, ct - 60, '#3a3e44'); for (let y = 76; y < ct - 14; y += 26) { P(0, y, L, 12, '#1e2430'); for (let x = 4; x < L; x += 14) if (r() < 0.35) P(x, y + 2, 10, 8, r() < 0.5 ? '#ffd98a' : '#c8e0f0'); P(0, y + 12, L, 2, '#5a5e64'); }
    P(0, 56, L, 4, '#5a5e64'); P(0, ct - 8, L, 8, '#8a8a88'); P(0, ct - 8, L, 1, '#b8b8b4');
    // sala: soffitto basso a pannelli con i faretti incassati, pareti scure, vetrate sulla sera
    P(0, ct, L, GY - ct, '#1c1a1c'); P(0, ct, L, 6, '#2e2a2c'); for (let x = 0; x < L; x += 24) P(x, ct, 1, 6, '#1a1618'); for (let x = 12; x < L; x += 48) { P(x, ct + 6, 2, 1, '#fff0c0'); X.fillStyle = 'rgba(255,230,170,0.08)'; for (let q = 0; q < 8; q++) X.fillRect(x - q, ct + 7 + q * 2, 2 + q * 2, 2); }
    for (let x = 6; x < L; x += 44) { P(x, ct + 10, 36, 24, '#141c2c'); P(x, ct + 10, 36, 1, '#3a3a3c'); for (let q = 0; q < 5; q++) P(x + 3 + q * 7, ct + 22 + (q % 2) * 4, 2, 1, q % 2 ? '#ffd98a' : '#8ab0d8'); P(x + 17, ct + 10, 1, 24, '#3a3a3c'); }
    P(0, ct + 34, L, 2, '#2a2628');
    // colonne grigie tonde
    for (const cx of [150, 280, 540, 870]) { P(cx, ct + 6, 9, GY - ct - 6, '#8a8a88'); P(cx + 1, ct + 6, 2, GY - ct - 6, '#b8b8b4'); P(cx + 7, ct + 6, 2, GY - ct - 6, '#5a5a58'); }
    // tavoli per la cena, ognuno con la sua lampadina
    for (const tx of CLUB_TABLES) {
      P(tx + 14, ct + 6, 1, 22, '#1a1a1a'); disc(tx + 15, ct + 29, 2, '#c87a3a'); P(tx + 14, ct + 29, 2, 1, '#ffd98a');
      P(tx, GY - 14, 30, 3, '#8a5a32'); P(tx, GY - 14, 30, 1, '#a8703e'); P(tx + 2, GY - 11, 2, 11, '#5a3a20'); P(tx + 26, GY - 11, 2, 11, '#5a3a20');
      for (const px of [tx + 5, tx + 19]) { P(px, GY - 15, 6, 1, '#f2f2ee'); P(px + 2, GY - 16, 2, 1, ['#d8a24a', '#8a3a2a', '#e8d070'][(px / 7 | 0) % 3]); }
      P(tx + 13, GY - 18, 1, 3, '#f2e8c8'); P(tx + 13, GY - 19, 1, 1, '#ffd060'); P(tx + 10, GY - 18, 2, 3, 'rgba(230,235,240,0.8)'); P(tx + 17, GY - 18, 2, 3, 'rgba(230,235,240,0.8)');
    }
    // bancone a isola: mensola centrale con le bottiglie retroilluminate, lampadine color rame, cassetta di arance
    const b0 = 312, bw = 210;
    P(b0 + 20, GY - 32, bw - 40, 2, '#5a4a40'); P(b0 + 20, GY - 23, bw - 40, 2, '#5a4a40'); P(b0 + 24, GY - 32, 2, 18, '#3a3230'); P(b0 + bw - 26, GY - 32, 2, 18, '#3a3230');
    for (let i = b0 + 28; i < b0 + bw - 28; i += 4) for (const sy of [GY - 32, GY - 23]) { const c = ['#c8a050', '#e8e0c8', '#3a6a3a', '#8a2a1a', '#d8c070', '#4a3a6a'][(i * 3 + sy) % 6]; P(i, sy - 7, 2, 7, c); P(i, sy - 8, 1, 1, '#2a2a2a'); X.fillStyle = 'rgba(255,220,150,0.25)'; X.fillRect(i, sy - 7, 2, 3); }
    for (const cx of [b0 + 40, b0 + 80, b0 + 130, b0 + 170]) { P(cx, ct + 6, 1, 16, '#1a1a1a'); disc(cx, ct + 24, 2, '#c87a3a'); P(cx, ct + 23, 1, 1, '#ffb070'); }
    P(b0, GY - 14, bw, 14, '#3a3230'); P(b0, GY - 15, bw, 2, '#b8b0a0'); P(b0, GY - 15, bw, 1, '#e8e0d0');
    P(b0 + 100, GY - 19, 14, 4, '#c8a050'); for (let q = 0; q < 5; q++) disc(b0 + 102 + q * 3, GY - 20, 1, '#f08a3a');
    // i grandi paralumi neri sospesi, con il bordo che si illumina sotto
    for (const lx of [b0 + 10, b0 + 75, b0 + 140]) {
      P(lx + 29, ct + 6, 1, 2, '#1a1a1a');
      for (let y = 0; y < 12; y++) { const hw = 14 + Math.round(y * 1.0); P(lx + 29 - hw, ct + 8 + y, hw * 2, 1, y % 4 === 0 ? '#2a2422' : '#1e1a18'); }
      P(lx + 29 - 26, ct + 20, 52, 1, '#f6f0e0'); P(lx + 29 - 25, ct + 21, 50, 1, '#d8d0b8');
      X.fillStyle = 'rgba(255,240,200,0.08)'; for (let q = 0; q < 18; q++) X.fillRect(lx + 29 - 24 - q, ct + 22 + q, 48 + q * 2, 1);
    }
    // zona dj: pedana bassa, consolle, casse, piccolo pannello luminoso alla parete
    P(590, GY - 6, 270, 6, '#2a1a12'); P(590, GY - 6, 270, 1, '#5a3a20');
    P(690, GY - 20, 64, 14, '#1a1a1e'); P(690, GY - 20, 64, 1, '#ff8a3a'); P(698, GY - 18, 16, 3, '#2a2a30'); P(730, GY - 18, 16, 3, '#2a2a30');
    for (const cx of [640, 790]) { P(cx, GY - 34, 16, 28, '#141418'); disc(cx + 8, GY - 27, 4, '#2a2a30'); disc(cx + 8, GY - 15, 5, '#2a2a30'); disc(cx + 8, GY - 15, 2, '#3a3a40'); }
  });
}
