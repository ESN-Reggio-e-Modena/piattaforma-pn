// Schermate: intro, menu, impostazioni, installazione, come si gioca, HUD e stati di gioco.

import {
  assegnaX, BIRD, BIRD_SLEEP, CLOUDP, cv, DAVANTI, disc, fmt, g, GY, H, LANG, MINUTI_DI_BLOCCO, MINUTI_DI_GIOCO, P, RES, STYLES, text, textW, TIMER_ATTIVO, tr, W, WING_SEQ, X, zoneName, zoomG,
} from "./00-fondamenta.js";
import {
  bikes, BIKES, cars, dogs, drawParts, flock, folk, lightning, motos, parked, prevSeason, seasonFade, seasonIdx,
  SEASONS, wx,
} from "./01-veicoli-e-meteo.js";
import { CLOUDS, CLOUDS_GREY, SKY } from "./03-sfondo-teatro-e-terreno.js";
import { personRaw } from "./04-rasterizzazione-e-duomo.js";
import { animaCambioScena, targaLuogo } from "./08-scene-gallucci-taglio-e-ferrari.js";
import { TITLE_CANARY, TITLE_FLAPPY } from "./11-stadio-e-tetti.js";
import { HAIRS, SKINS } from "./15-acetaia.js";
import { walker16 } from "./17-persone-esn-e-palazzo-ducale.js";
import { dogSprite } from "./18-cani-giostra-e-bus.js";
import { drawScooter } from "./19-ambulanza-e-tour-in-citta.js";
import {
  dusk, night, okBikes, okCars, okFolk, okMotos, okParked, outdoor, prevZone, zone, zoneFade,
} from "./21-luci-e-giorno-notte.js";
import { drawGroundTiles, drawZone, pass, zoneClip } from "./22-disegno-zone.js";
import { muted, setMuted, setVolAmb, setVolFx, setVolume, volAmb, volFx, volume } from "./23-audio-base.js";
import {
  adminPratica, assegnaPressed, best, bgX, bird, buttons, cloudX, drawHearts, flash, impDaPausa, isAdmin, newBest,
  obs, rescue, RUN_STATES, score, scorePop, shake, st, STARS, state, tm,
} from "./25-stato-e-regole.js";
import {
  birdFrame, dim, drawBird, drawBtn, hudTimer, MEDAGLIE, medal, panel, roundRect, tile,
} from "./26-elementi-grafici.js";
import {
  assegnaFormOpen, drawRank, giocoFermo, me, quandoRiprende, statoServer,
} from "./28-rete-e-notifiche.js";
import { drawTourMap } from "./30-mappa-del-tour-e-form.js";
import { applyBg, TAP_X } from "./31-comandi-e-dimensioni.js";
import { drawAvvisoLibro, drawLibro } from "./33-libro-eventi.js";

// --- All'apertura: la locandina di "Un aMoRe di PN" animata (scritte che cadono e ondeggiano, cuori che battono, il canarino che si posa sulla R),
//     la scritta PRESENTA, poi la locandina si scompone in blocchi e appare il gioco ---
// immagini a doppia risoluzione (360x640): stile pixel, ma più fine; posizioni in pixel dell'immagine
const INTRO_PARTI = { bg: [0, 0], un: [46, 98], amore: [37, 181], dipn: [120, 261], c1: [261, 50], c2: [291, 99], can: [221, 106], cf: [219, 79] };   // il canarino posa le zampe proprio sopra la E
let INTRO_N;
export let INTRO;
export function saltaIntro() { if (INTRO.fatto) return false; INTRO.fatto = true; return true; }
// la locandina con la Ghirlandina; come nel video: la scritta c'è già, i cuori sbocciano, il canarino arriva in volo e si posa sopra la R
function introScena(u) {
  if (!INTRO.scena) { const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2; INTRO.scena = c; }
  const c = INTRO.scena, x = c.getContext('2d'), I = INTRO.img, keep = X, Q = INTRO_PARTI; assegnaX(x);
  x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingEnabled = false; x.clearRect(0, 0, c.width, c.height);
  x.drawImage(I.bg, 0, 0); for (const n of ['un', 'amore', 'dipn']) x.drawImage(I[n], Q[n][0], Q[n][1]);
  [['c1', 0.35], ['c2', 0.6]].forEach(([n, t0]) => {   // i cuori sbocciano crescendo e sfumando
    const v = (u - t0) / 0.45; if (v <= 0) return;
    const im = I[n], [px, py] = Q[n], sc = v < 1 ? 0.4 + 0.6 * (1 - Math.pow(1 - v, 3)) + Math.sin(v * Math.PI) * 0.12 : 1;
    const w = Math.max(1, Math.round(im.width * sc)), h = Math.max(1, Math.round(im.height * sc));
    x.globalAlpha = Math.min(1, v * 1.6); x.drawImage(im, Math.round(px + im.width / 2 - w / 2), Math.round(py + im.height / 2 - h / 2), w, h); x.globalAlpha = 1;
  });
  const fine = INTRO.dur - 1.3, p = Math.max(0, (u - fine) / 1.3);   // ultima parte: il canarino riparte e apre un cerchio sul gioco
  let can = null;   // dove disegnare il canarino (sopra tutto, anche sopra il cerchio)
  { const v = (u - 0.8) / 0.95;   // il volo ad ali aperte, poi si posa sulla E e chiude le ali
    if (v > 0) {
      const e = Math.min(1, v), k = 1 - Math.pow(1 - e, 3), fx = Math.round(400 + (Q.cf[0] - 400) * k), fy = Math.round(-60 + (Q.cf[1] + 60) * k + (e < 1 ? Math.sin(u * 9) * 4 * (1 - e) : 0));
      const mx = Math.max(0, Math.min(1, (u - 1.75) / 0.35));
      if (p > 0) {   // resta posato dov'è (non riparte più verso il centro)
        can = [I.can, Q.can[0], Q.can[1], 1];
      } else { if (mx < 1) can = [I.cf, fx, fy, 1 - mx]; if (mx > 0) { x.globalAlpha = mx; x.drawImage(I.can, Q.can[0], Q.can[1]); x.globalAlpha = 1; } }
    } }
  x.setTransform(2, 0, 0, 2, 0, 0);   // le scritte nitide, nei pixel del gioco
  ['MODENA', '11-13', 'DICEMBRE', '2026'].forEach((l, i) => text(l, 58, 134 + i * 10, { c: '#2e3192', o: null, a: 'r' }));
  if (u > 2.3) { const s = 'PRESENTA', n = Math.min(s.length, Math.floor((u - 2.3) * 10)), parz = s.slice(0, n), wTot = textW(s, 1, true); if (parz) text(parz, 66 - wTot / 2 + textW(parz, 1, true) / 2, 238, { s: 1, c: '#2e3192', o: null }); }
  x.setTransform(1, 0, 0, 1, 0, 0);
  if (can) { x.globalAlpha = can[3]; x.drawImage(can[0], can[1], can[2]); x.globalAlpha = 1; }
  assegnaX(keep); return c;
}
function drawIntro() {
  if (INTRO.fatto) return;
  assegnaX(g); g.setTransform(RES, 0, 0, RES, 0, 0);
  if (INTRO.pronte < INTRO_N) { P(0, 0, W, H, '#e6d6c0'); return; }
  const u = (performance.now() - INTRO.t0) / 1000; if (u >= INTRO.dur) { INTRO.fatto = true; return; }
  const scena = introScena(u);
  if (u < INTRO.dur - 1.3) P(0, 0, W, H, '#e6d6c0');   // sotto la dissolvenza in entrata c'è solo la schermata iniziale: il gioco non si intravede mai prima
  g.save(); g.imageSmoothingEnabled = false; g.globalAlpha = Math.min(1, u / 0.3) * (1 - Math.max(0, (u - (INTRO.dur - 1.3)) / 1.3));   // dissolvenza verso il gioco
  g.drawImage(scena, 0, 0, W, H);
  g.restore(); g.globalAlpha = 1;
}

export function render() {
  if (!INTRO.fatto && (INTRO.pronte < INTRO_N || (performance.now() - INTRO.t0) / 1000 < INTRO.dur - 1.3)) {
    applyBg();
    drawIntro();
    return;
  }
  renderGioco();
  drawIntro();
}
function renderGioco() {
  applyBg();
  assegnaX(g); g.setTransform(RES, 0, 0, RES, 0, 0);
  P(0, 0, W, H, '#1c1628');
  g.save();
  if (shake > 0) g.translate(Math.round((Math.random() - 0.5) * 4), Math.round((Math.random() - 0.5) * 4));
  const inPassaggio = zoneFade < 1 && prevZone !== zone;
  g.drawImage(SKY, 0, 0);
  const sw = (k, v) => (seasonIdx === k ? seasonFade : 0) + (prevSeason === k && seasonIdx !== k ? 1 - seasonFade : 0) * v;
  for (let k = 0; k < 4; k++) { const a = sw(k, 1) * SEASONS[k].tint[1]; if (a > 0.002) { X.fillStyle = SEASONS[k].tint[0]; X.globalAlpha = a; X.fillRect(0, 0, W, GY); } }
  X.globalAlpha = 1;
  if (dusk > 0.01) { X.fillStyle = `rgba(255,130,70,${(dusk * 0.35).toFixed(3)})`; X.fillRect(0, 90, W, GY - 90); X.fillStyle = `rgba(120,70,150,${(dusk * 0.25).toFixed(3)})`; X.fillRect(0, 0, W, 90); }
  if (night > 0.01) { X.fillStyle = `rgba(8,12,40,${(night * 0.85).toFixed(3)})`; X.fillRect(0, 0, W, GY); }
  if (wx.dark > 0.01) { X.fillStyle = `rgba(90,104,122,${(wx.dark * 1.3 * (1 - night * 0.6)).toFixed(3)})`; X.fillRect(0, 0, W, GY); }
  if (night > 0.05 && !inPassaggio) {
    const t = performance.now() / 1000;
    X.globalAlpha = night * (1 - Math.min(1, wx.grey) * 0.85);
    for (const [sx, sy, ph] of STARS) if (Math.sin(t * 2 + ph) > -0.3) P(sx, sy, 1, 1, '#fff7d6');
    disc(140, 30, 6, '#fff1c2'); P(137, 28, 2, 2, '#eadca6'); P(141, 32, 2, 1, '#eadca6');
    X.globalAlpha = 1;
  }
  X.globalAlpha = 1 - night * 0.55;
  tile(CLOUDS, bgX * CLOUDP + cloudX, 0);
  X.globalAlpha = 1;
  if (wx.grey > 0.02) { X.globalAlpha = Math.min(1, wx.grey) * (1 - night * 0.5); tile(CLOUDS_GREY, bgX * CLOUDP * 1.3 + cloudX * 1.6 + 90, 0); X.globalAlpha = 1; }
  if (flock && night < 0.6) {
    const fl = Math.floor(flock.t * 6) % 2;
    for (let i = 0; i < 5; i++) { const fx = Math.round(flock.x + i * 7), fy = Math.round(flock.y + (i % 2) * 4 + Math.sin(flock.t * 2 + i) * 2); P(fx, fy + fl, 1, 1, '#3a3a4a'); P(fx + 1, fy + 1, 1, 1, '#3a3a4a'); P(fx + 2, fy + fl, 1, 1, '#3a3a4a'); }
  }
  // Tutte le transizioni, inclusa la salita/discesa dai tetti, usano la stessa
  // fascia di fusione mobile; il movimento verticale della camera resta indipendente.
  if (inPassaggio) {
    drawZone(prevZone, 1, -1);
    drawZone(zone, 1, 1);
  } else drawZone(zone, 1, 0);
  const bikeA = 1, carA = 1;
  const out = outdoor();
  const winter = sw(3, 1) * out;
  pass(() => {
    X.globalAlpha = bikeA;
    let cl = zoneClip(okFolk);
    if (cl) {
      const tt = performance.now() / 1000;
      for (const p of folk) {
        const x = Math.round(p.x), yb = GY - 1, fw = p.v >= 0 ? 1 : -1;
        if (p.kind === 'scoot') { drawScooter(x, yb + 1, fw, p.sh, p.sk, p.hr, p.pa); continue; }
        if (p.kind === 'look') { personRaw(x, yb, p.sh, p.sk, p.hr, p.pa); if (Math.sin(tt + p.ph) > 0.4) P(x + 4, yb - 12, 2, 1, p.sk); continue; }
        walker16(x, yb, p.sh, p.sk, p.hr, tt, p.ph, p.pa);
        if (p.kind === 'bags') { P(fw > 0 ? x - 3 : x + 4, yb - 9, 3, 4, p.bag); P(fw > 0 ? x + 4 : x - 3, yb - 8, 3, 3, '#ffffff'); }
        else if (p.kind === 'phone') P(fw > 0 ? x + 3 : x - 1, yb - 15, 1, 3, '#2a2a2a');
        else if (p.kind === 'old') { P(fw > 0 ? x + 5 : x - 3, yb - 9, 1, 9, '#6a4a2a'); P(x, yb - 16, 3, 1, '#d8d8d8'); }
        else if (p.kind === 'couple') { walker16(x - fw * 7, yb, p.sh2, p.sk2, p.hr2, tt, p.ph + 1, p.pa); P(x - fw * 3, yb - 8, 3, 1, p.sk); }
        else if (p.kind === 'kid') { const kx = x + fw * 6, f2 = Math.floor(tt * 7 + p.ph) % 2; P(kx, yb - 4, 1, 4, '#2f3a4a'); P(kx + 2 - f2, yb - 4, 1, 4, '#2f3a4a'); P(kx - 1, yb - 9, 5, 5, p.sh2); P(kx, yb - 12, 3, 3, p.sk); P(kx, yb - 13, 3, 1, p.hr2); P(x + fw * 3, yb - 9, 3, 1, p.sk); }
      }
    }
    if (cl) for (const d of dogs) {
      const dir = d.v - 0 > 0 ? 1 : -1, x = Math.round(d.x), f = Math.floor(d.f) % 2, tt = performance.now() / 1000;
      const sh = ['#2f6e8e', '#d64045', '#3c7a3a', '#f2e8d0', '#8e44ad', '#e67e22'][d.k], dc = ['#c98a4a', '#2a2a2a', '#f2f2f2', '#8a5a2a', '#e8c070', '#5a5a5a'][d.k];
      walker16(x, GY - 1, sh, SKINS[d.k % 4], HAIRS[d.k % 5], tt, d.k);
      const dx = x + dir * 10; dogSprite(dx - 3, GY - 1, dc, f, dir);
      const hx = x + (dir > 0 ? 4 : -2), hy = GY - 8, cx2 = dir > 0 ? dx + 2 : dx + 2, cy2 = GY - 6;
      for (let q = 0; q <= 6; q++) P(Math.round(hx + (cx2 - hx) * q / 6), Math.round(hy + (cy2 - hy) * q / 6 + Math.sin(q / 6 * Math.PI) * 1.5), 1, 1, '#c0392b');
    }
    if (cl === 2) X.restore();
    cl = zoneClip(okBikes); if (cl) for (const b of bikes) X.drawImage(BIKES[b.s][Math.floor(b.f) % 2], Math.round(b.x), GY - 17); if (cl === 2) X.restore();
    X.globalAlpha = carA;
    cl = zoneClip(okParked); if (cl) for (const p of parked) X.drawImage(p.img, Math.round(p.x), Math.round(p.yb - p.img.height)); if (cl === 2) X.restore();
    cl = zoneClip(okMotos); if (cl) { for (const m of motos) if (m.v < 0) X.drawImage(m.img, Math.round(m.x), Math.round(m.yb - m.img.height));
    for (const m of motos) if (m.v > 0) X.drawImage(m.img, Math.round(m.x), Math.round(m.yb - m.img.height)); } if (cl === 2) X.restore();
    cl = zoneClip(okCars); if (cl) for (const c of cars) X.drawImage(c.t.frames ? c.t.frames[Math.floor(performance.now() / 220) % 2] : c.t.img, Math.round(c.x), Math.round(c.yb - c.t.img.height)); if (cl === 2) X.restore();
    X.globalAlpha = 1;
  }, 1, out, []);
  pass(() => {
    if (!window.__clean) for (const o of obs) X.drawImage(o.img, Math.round(o.x + (o.dx || 0)), 0);
    drawGroundTiles();
    for (const f of DAVANTI) { try { f(); } catch (e) {} }   // ciò che la scena vuole davanti alle colonne
    if (winter > 0.01) { X.globalAlpha = winter; P(0, GY, W, 3, '#f4f8ff'); P(0, GY + 3, W, 1, '#cfd9e6'); X.globalAlpha = 1; }
    if (wx.rain > 0.3 && out > 0.3) { X.fillStyle = `rgba(60,80,110,${(Math.min(1, wx.rain) * 0.18 * out).toFixed(3)})`; X.fillRect(0, GY + 4, W, H - GY - 4); }
  }, 1, out, [], true);
  DAVANTI.length = 0;
  if ((RUN_STATES.includes(state) || state === 'over') && !window.__clean) {
    let img = state === 'dying' || state === 'over' ? BIRD_SLEEP : birdFrame();
    if (rescue && rescue.woke) img = (rescue.t - rescue.wakeT) < 1.2 ? BIRD[WING_SEQ[Math.floor(bird.anim) % 4]] : BIRD[1];
    if (rescue) for (const f of rescue.friends) {
      if (f.x < -30 || f.x > W + 30) continue;
      const fi = f.landed ? BIRD[1] : BIRD[WING_SEQ[Math.floor(f.a) % 4]];
      X.save(); X.translate(Math.round(f.x), Math.round(f.y)); X.scale(f.dir, 1); X.drawImage(fi, -12, -10); X.restore();
    }
    drawBird(bird.x, bird.y, bird.rot, 1, img);
    if (night > 0.05) { X.globalAlpha = night * 0.25 * out; X.fillStyle = '#0c1238'; drawBird(bird.x, bird.y, bird.rot, 1, img); X.globalAlpha = 1; }
  }
  if (!window.__clean) drawHearts();
  if (night > 0.05) {
    g.save(); zoomG();
    for (const c of cars) {
      const fx = Math.round(c.x + c.t.img.width), fy = Math.round(c.yb - 7);
      X.fillStyle = `rgba(255,240,180,${(0.35 * night * carA).toFixed(3)})`;
      for (let i = 0; i < 14; i++) X.fillRect(fx + i, fy - Math.floor(i * 0.2), 1, 1 + Math.floor(i * 0.45));
    }
    g.restore();
  }
  if (out > 0.2) { X.globalAlpha = Math.min(1, out * 1.2); drawParts(); X.globalAlpha = 1; }
  if (lightning > 0) { X.fillStyle = `rgba(235,240,255,${(lightning * 0.7 * out).toFixed(3)})`; X.fillRect(0, 0, W, H); }
  g.restore();

  switch (window.__clean ? '' : state) {
    case 'menu': drawMenu(); break;
    case 'rank': drawRank(); break;
    case 'howto': drawHowto(); break;
    case 'settings': drawSettings(); break;
    case 'map': drawTourMap(); break;
    case 'libro': drawLibro(); break;
    case 'ready': drawHUD(); drawReady(); break;
    case 'play': case 'dying': drawHUD(); break;
    case 'countdown': drawHUD(); text(String(3 - Math.min(2, Math.floor(st / 0.5))), W / 2, 110, { s: 4, c: '#ffe14d', c2: '#f5a91d' }); break;
    case 'paused': drawHUD(); drawPaused(); break;
    case 'over': drawOver(); break;
    case 'timeup': drawTimeup(); break;
    case 'locked': drawLocked(); break;
  }
  if (!window.__clean) drawAvvisoLibro();
  if (!window.__clean) for (const b of buttons) drawBtn(b);
  // Gli uccellini che soccorrono il canarino restano in primo piano anche nel Game Over.
  if (!window.__clean && state === 'over' && rescue) for (const f of rescue.friends) {
    if (f.x < -30 || f.x > W + 30) continue;
    const fi = f.landed ? BIRD[1] : BIRD[WING_SEQ[Math.floor(f.a) % 4]];
    X.save(); X.translate(Math.round(f.x), Math.round(f.y)); X.scale(f.dir, 1);
    X.drawImage(fi, -12, -10); X.restore();
  }
  if (flash > 0) { X.fillStyle = `rgba(255,255,255,${(flash * 0.8).toFixed(3)})`; X.fillRect(0, 0, W, H); }
}

function drawMenu() {
  const bob = Math.round(Math.sin(st * 2.2) * 2);
  // titolo
  X.drawImage(TITLE_FLAPPY, Math.round(W / 2 - TITLE_FLAPPY.width / 2), 40 + bob);
  X.drawImage(TITLE_CANARY, Math.round(W / 2 - TITLE_CANARY.width / 2), 71 + bob);
  text(tr('AND THE MODENA CITY TOUR', 'AND THE MODENA CITY TOUR'), W / 2, 108, { c: '#ffffff', o: '#2e3192' });
  text('CREATED BY BIAGIOTTO', W / 2, 301, { c: '#ffffff', o: '#2e3192' });
  drawBird(W / 2, 145 + Math.sin(st * 3) * 3, Math.sin(st * 3 + 1) * 0.08, 1.5, BIRD[WING_SEQ[Math.floor(st * 8) % 4]]);
  const extra = tm.mode === 'active' || tm.mode === 'idle';
  panel(4, 176, 172, extra ? 126 : 114);
  text(tr('RECORD: ', 'BEST: ') + me.best, W / 2, 278, { c: '#7a4a14', o: null });
  if (tm.mode === 'active') text(tr('TEMPO RIMASTO ', 'TIME LEFT ') + fmt(tm.left), W / 2, 290, { c: '#b0451f', o: null });
  else if (tm.mode === 'idle') text(tr('HAI ' + MINUTI_DI_GIOCO + ' MINUTI DI GIOCO', 'YOU HAVE ' + MINUTI_DI_GIOCO + ' MINUTES'), W / 2, 290, { c: '#7a4a14', o: null });
}
// Impostazioni: suoni (on/off e volume), termini e condizioni.
// Si aprono dal menu (ingranaggio) e dalla pausa: dalla pausa restano dentro lo stato 'paused' (la partita non si tocca).
// (impDaPausa è dichiarata prima di setState dal generatore: setState la usa già all'avvio.)
export function ingranaggioIcon(x, y) {
  roundRect(x, y + 1, 24, 16, 8, 'rgba(20,10,30,0.35)');
  roundRect(x, y, 24, 15, 7, '#ffffff');
  const c = '#2e3192';
  P(x + 11, y + 2, 2, 11, c); P(x + 6, y + 7, 12, 2, c); P(x + 8, y + 4, 8, 8, c); P(x + 10, y + 6, 4, 4, '#ffffff');
}
// una barra di volume con il suo nome e il valore (0 = muto)
function barraVol(x, y, v, nome) {
  P(x, y + 1, 68, 14, '#3a2108'); P(x + 1, y + 2, 66, 12, '#e8d6b0');
  if (v > 0) P(x + 1, y + 2, Math.max(2, Math.round(66 * v)), 12, '#c98a12');
  text(nome + ' ' + (v > 0 ? Math.round(v * 100) : tr('NO', 'OFF')), x + 34, y + 5, { c: '#3a2108', o: null });
}
function rigaVolume(y, nome, leggi, imposta) {
  buttons.push({ x: 20, y, w: 30, h: 16, label: '-', fn: () => imposta(leggi() - 0.1) });
  buttons.push({ x: 56, y, w: 68, h: 16, icon: (bx, by) => barraVol(bx, by, leggi(), nome), fn: () => imposta((TAP_X - 56) / 68) });   // tocco sulla barra = volume a quel punto
  buttons.push({ x: 130, y, w: 30, h: 16, label: '+', fn: () => imposta(leggi() + 0.1) });
}
export function impostazioniBottoni(indietro) {
  buttons.push({ x: 50, y: 268, w: 80, h: 20, label: tr('INDIETRO', 'BACK'), primary: true, fn: indietro });
  buttons.push({ x: 20, y: 80, w: 140, h: 16, get label() { return muted ? tr('ATTIVA I SUONI', 'TURN SOUND ON') : tr('DISATTIVA I SUONI', 'TURN SOUND OFF'); }, get color() { return muted ? 'giallo' : 'blu'; }, fn: () => { setMuted(!muted); if (!muted && volume === 0) setVolume(0.5); } });
  rigaVolume(100, tr('GENERALE', 'MASTER'), () => volume, setVolume);
  rigaVolume(119, tr('EFFETTI', 'EFFECTS'), () => volFx, setVolFx);
  rigaVolume(138, tr('AMBIENTE', 'AMBIENCE'), () => volAmb, setVolAmb);
}
function drawSettings() {
  text(tr('IMPOSTAZIONI', 'SETTINGS'), W / 2, 22, { s: 2, c: '#ffe14d', c2: '#f5a91d' });
  panel(10, 44, 160, 182);
  text(tr('SUONI', 'SOUND'), W / 2, 60, { c: '#3a2108', o: null });
  text(tr('VOLUME', 'VOLUME'), W / 2, 156, { c: '#3a2108', o: null });
}
// Aggiungi il gioco alla schermata Home (app installabile). Il pulsante sta nell'area riservata (sotto «Gioca»), non nel gioco:
// porta qui con ?installa=1 e questa finestra parte da sola dopo la schermata iniziale.
// FC (scripts/gioco.ts) sa se siamo già nella Home (standalone), se il browser offre l'installazione (haPrompt/installa)
// e se il gioco è dentro l'area a tutto schermo (incorporato): lì l'installazione non è possibile, si apre prima la pagina intera.
let vInstalla, tInstallaTit, tInstallaTesto, bInstallaOk;
let installaModo = 'istruzioni';
function installaInfo(modo) {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const passi = l => '<ol class="fc-passi">' + l.map(x => '<li>' + x + '</li>').join('') + '</ol>';
  const testi = {
    apri: tr('Per aggiungere il gioco alla schermata Home serve aprirlo in una pagina intera.', 'To add the game to your Home Screen it has to be opened on a full page.'),
    browser: tr("Sei nell'app della PN: da qui il telefono non può aggiungere un'altra app. Apri il gioco nel browser e aggiungilo da lì.", 'You are in the PN app: from here your phone cannot add another app. Open the game in the browser and add it from there.'),
    presente: tr("Flappy Canary è già installato su questo telefono: aprilo dall'icona nella schermata Home (o tra le tue app).", 'Flappy Canary is already installed on this phone: open it from the icon on your home screen (or in your apps).'),
    prompt: tr('Aggiungi Flappy Canary alla schermata Home per giocare con un solo tocco.', 'Add Flappy Canary to your Home Screen to play with a single tap.'),
    istruzioni: ios
      ? passi(LANG === 'en'
          ? ['Tap the <b>Share</b> button (the square with an up arrow) at the bottom in Safari, top right in Chrome.', 'Scroll and choose <b>“Add to Home Screen”</b>.', 'Tap <b>“Add”</b> at the top right.']
          : ['Tocca il pulsante <b>Condividi</b> (il quadrato con la freccia in su) in basso in Safari, in alto a destra in Chrome.', 'Scorri e scegli <b>«Aggiungi alla schermata Home»</b>.', 'Tocca <b>«Aggiungi»</b> in alto a destra.'])
        + tr("<p>Se l'icona è già sulla Home, aprila da lì. Se l'avevi cancellata e la rimetti, dovrai rifare l'accesso alla PN dall'app (su iPhone l'app ha una memoria separata da Safari).</p>", '<p>If the icon is already on your Home Screen, open it from there. If you deleted it and add it again, you will have to log in to the PN again in the app (on iPhone the app has its own storage, separate from Safari).</p>')
      : navigator.maxTouchPoints > 0
        ? passi(LANG === 'en'
            ? ['Tap the browser menu <b>⋮</b> (the three dots).', 'Choose <b>“Add to Home screen”</b> or <b>“Install app”</b>.', 'Confirm with <b>“Add”</b> or <b>“Install”</b>.']
            : ['Tocca il menu del browser <b>⋮</b> (i tre puntini).', 'Scegli <b>«Aggiungi a schermata Home»</b> oppure <b>«Installa app»</b>.', 'Conferma con <b>«Aggiungi»</b> o <b>«Installa»</b>.'])
            + tr("<p>Se al posto di «Installa» vedi <b>«Apri app»</b>, il gioco è già installato: aprilo da lì.</p>", '<p>If you see <b>“Open app”</b> instead of “Install”, the game is already installed: open it from there.</p>')
        : tr('Dal menu del browser, o dall\'icona nella barra dell\'indirizzo, scegli «Installa Flappy Canary». Dal cellulare è più comodo: apri questa pagina e tocca di nuovo «Aggiungi alla Home».', 'From the browser menu, or the icon in the address bar, choose “Install Flappy Canary”. It is easier from your phone: open this page there and tap “Add to Home” again.')
  };
  tInstallaTit.textContent = tr('AGGIUNGI ALLA HOME', 'ADD TO HOME SCREEN'); tInstallaTesto.innerHTML = testi[modo];
  bInstallaOk.textContent = modo === 'browser' ? tr('Apri nel browser', 'Open in browser') : modo === 'apri' ? tr('Apri', 'Open') : modo === 'prompt' ? tr('Aggiungi', 'Add') : tr('Ho capito', 'Got it');
  installaModo = modo; assegnaFormOpen(true); assegnaPressed(null); vInstalla.hidden = false;
}
function chiudiInstalla() { vInstalla.hidden = true; assegnaFormOpen(false); try { cv.focus({ preventScroll: true }); } catch (e) {} }
// il tocco sul pulsante basta a far partire la richiesta del browser (non serve altro)
export function installaGioco() {
  if (FC.standalone) return;
  if (FC.haIcona()) installaInfo('presente');
  else if (FC.incorporato) installaInfo('apri');
  else if (FC.haPrompt()) FC.installa();
  else installaInfo('istruzioni');
}
function drawHowto() {
  text(tr('COME SI GIOCA', 'HOW TO PLAY'), W / 2, 22, { s: 2, c: '#ffe14d', c2: '#f5a91d' });
  panel(10, 44, 160, 218);
  const lines = LANG === 'en' ? [
    ['TAP, CLICK OR PRESS', '#3a2108'], ['SPACE TO FLY.', '#3a2108'], ['', ''],
    ['FLY BETWEEN THE COLUMNS', '#3a2108'], ['AND THE PORTICO PILLARS:', '#3a2108'], ['YOUR GOAL IS TO FLY', '#3a2108'], ['AS FAR AS POSSIBLE.', '#3a2108'], ['', ''],
    ['SAME ROUTE FOR EVERYONE.', '#7a4a14'], ['RANKED BY COLUMNS.', '#7a4a14'], ['MEDALS: ' + MEDAGLIE.slice(0, 3).join(', ') + ', ' + MEDAGLIE[3] + '.', '#7a4a14'],
    ...(TIMER_ATTIVO ? [['YOU HAVE ' + MINUTI_DI_GIOCO + ' MINUTES.', '#b0451f'], ['THEN THE CANARY', '#b0451f'], ['RESTS FOR ' + (MINUTI_DI_BLOCCO === 60 ? '1 HOUR.' : MINUTI_DI_BLOCCO + ' MINUTES.'), '#b0451f']]
      : [['FLY INTO THE MOST', '#b0451f'], ['BEAUTIFUL PLACES IN MODENA!', '#b0451f']])
  ] : [
    ['TOCCA, CLICCA O PREMI', '#3a2108'], ['SPAZIO PER VOLARE.', '#3a2108'], ['', ''],
    ['PASSA TRA LE COLONNE', '#3a2108'], ['E I PILASTRI DEI PORTICI:', '#3a2108'], ['IL TUO OBIETTIVO E ARRIVARE', '#3a2108'], ['IL PIU LONTANO POSSIBILE.', '#3a2108'], ['', ''],
    ['STESSO PERCORSO PER TUTTI.', '#7a4a14'], ['CLASSIFICA A COLONNE.', '#7a4a14'], ['MEDAGLIE: ' + MEDAGLIE.slice(0, 3).join(', ') + ' E ' + MEDAGLIE[3] + '.', '#7a4a14'],
    ...(TIMER_ATTIVO ? [['HAI ' + MINUTI_DI_GIOCO + ' MINUTI DI GIOCO.', '#b0451f'], ['POI IL CANARINO SI', '#b0451f'], ['RIPOSA PER ' + (MINUTI_DI_BLOCCO === 60 ? '1 ORA.' : MINUTI_DI_BLOCCO + ' MINUTI.'), '#b0451f']]
      : [['VOLA DENTRO I LUOGHI', '#b0451f'], ['PIÙ BELLI DI MODENA!', '#b0451f']])
  ];
  lines.forEach(([t, c], i) => { if (t) text(t, W / 2, 56 + i * 13, { c, o: null }); });
  drawBird(W / 2, 247, 0, 1, BIRD[WING_SEQ[Math.floor(st * 8) % 4]]);
}
function drawHUD() {
  if (state !== 'ready') {
    text(String(score), W / 2, 14 - Math.round(scorePop * 3), { s: 3, c: '#ffffff' });
  }
  hudTimer();
  const zn = zoneName(zone), w = textW(zn, 1, false) + 12;
  animaCambioScena(); targaLuogo(zn, w);
}
function drawReady() {
  text(tr('PREPARATI!', 'GET READY!'), W / 2, 74, { s: 2, c: '#ffe14d', c2: '#f5a91d' });
  if (Math.floor(st * 2.5) % 2 === 0) text(tr('TOCCA PER VOLARE', 'TAP TO FLY'), W / 2, 190, { c: '#ffffff' });
  text(tr('(O PREMI SPAZIO)', '(OR PRESS SPACE)'), W / 2, 203, { c: '#fff6dc' });
  // frecce sopra il canarino
  const ay = 128 + Math.round(Math.sin(st * 7) * 2);
  P(bird.x - 1, ay, 3, 1, '#ffffff'); P(bird.x - 2, ay + 1, 5, 1, '#ffffff'); P(bird.x, ay + 2, 1, 4, '#ffffff');
}
function drawPaused() {
  dim(0.5);
  if (impDaPausa) { drawSettings(); return; }
  text(tr('PAUSA', 'PAUSE'), W / 2, 92, { s: 3, c: '#ffe14d', c2: '#f5a91d' });
  text(tr('IL TEMPO CONTINUA', 'THE CLOCK KEEPS'), W / 2, 128, { c: '#fff3d4' });
  text(tr('A SCORRERE', 'RUNNING'), W / 2, 140, { c: '#fff3d4' });
  if (tm.mode === 'active') text(tr('TEMPO RIMASTO ', 'TIME LEFT ') + fmt(tm.left), W / 2, 278, { c: '#ffffff' });
}
function drawOver() {
  const k = Math.min(1, st / 0.35), off = Math.round((1 - (1 - (1 - k) ** 3)) * 70);
  text(tr('FINE PARTITA', 'GAME OVER'), W / 2, 36 - Math.round(off / 3), { s: 2, c: '#ffe14d', c2: '#f5a91d' });
  const py = 58 + off;
  panel(18, py, 144, 84);
  text(tr('MEDAGLIA', 'MEDAL'), 52, py + 10, { c: '#7a4a14', o: null });
  medal(52, py + 44, score);
  text(String(score), 146, py + 22, { s: 2, c: '#ffffff', a: 'r' });
  text(tr('RECORD', 'BEST'), 146, py + 50, { c: '#7a4a14', o: null, a: 'r' });
  text(String(me.best || 0), 146, py + 62, { s: 2, c: '#ffffff', a: 'r' });
  if (newBest && best > 0 && st > 0.6) {
    const bx = 82, by = py + 64;
    P(bx, by, 38, 11, '#2b1a0d'); P(bx + 1, by + 1, 36, 9, '#e8402a');
    text(tr('NUOVO!', 'NEW!'), bx + 19, by + 2, { c: '#ffffff', o: null });
  }
  if (tm.mode === 'active') text(tr('TEMPO RIMASTO ', 'TIME LEFT ') + fmt(tm.left), W / 2, isAdmin ? 298 : 244, { c: '#ffffff' });
  if (adminPratica) text(tr('PROVA ADMIN: NON VA IN CLASSIFICA', 'ADMIN PRACTICE: NOT RANKED'), W / 2, 62, { c: '#ffe14d' });
}
function drawTimeup() {
  dim(0.55);
  text(tr('TEMPO', 'TIME'), W / 2, 78, { s: 3, c: '#ffe14d', c2: '#f5a91d' });
  text(tr('SCADUTO!', "IS UP!"), W / 2, 104, { s: 3, c: '#ffe14d', c2: '#f5a91d' });
  text(tr('I TUOI ' + MINUTI_DI_GIOCO + ' MINUTI SONO FINITI.', 'YOUR ' + MINUTI_DI_GIOCO + ' MINUTES ARE OVER.'), W / 2, 142, { c: '#fff3d4' });
  text(tr('RECORD: ', 'BEST: ') + best, W / 2, 160, { c: '#ffffff' });
  if (st > 1 && Math.floor(st * 2.5) % 2 === 0) text(tr('TOCCA PER CONTINUARE', 'TAP TO CONTINUE'), W / 2, 220, { c: '#ffffff' });
}
function drawLocked() {
  dim(0.62, '16,14,50');
  const t = performance.now() / 1000;
  for (const [sx, sy, ph] of STARS) {
    const on = Math.sin(t * 2 + ph) > -0.2;
    if (on) P(sx, sy, 1, 1, '#fff7d6');
  }
  disc(150, 30, 7, '#fff1c2'); P(146, 27, 2, 2, '#eadca6'); P(151, 32, 2, 2, '#eadca6'); P(153, 26, 1, 1, '#eadca6');
  text(tr('IL CANARINO', 'THE CANARY'), W / 2, 40, { s: 2, c: '#ffffff' });
  text(tr('SI RIPOSA', 'IS RESTING'), W / 2, 58, { s: 2, c: '#ffffff' });
  // capitello come trespolo
  X.save(); X.translate(W / 2 - 32, 128); X.scale(2, 2); X.drawImage(STYLES.marmo.cap, 0, 0); X.restore();
  drawBird(W / 2, 110, 0, 2, BIRD_SLEEP);
  for (let i = 0; i < 3; i++) {
    const ph = (t * 0.5 + i / 3) % 1;
    X.globalAlpha = Math.max(0, 1 - ph);
    text('Z', W / 2 + 22 + ph * 14 + i * 2, 100 - ph * 22, { s: i === 1 ? 2 : 1, c: '#ffffff' });
    X.globalAlpha = 1;
  }
  if (giocoFermo()) {
    text(tr('IL GIOCO TORNA', 'THE GAME IS BACK'), W / 2, 166, { c: '#fff3d4' });
    text(statoServer.ripresa ? quandoRiprende(statoServer.ripresa) : tr('PRESTO!', 'SOON!'), W / 2, 179, { s: 2, c: '#ffe14d', c2: '#f5a91d' });
  } else {
    text(tr('SI GIOCA DI NUOVO TRA', 'PLAY AGAIN IN'), W / 2, 168, { c: '#fff3d4' });
    if (tm.mode === 'locked') text(fmt(tm.left), W / 2, 182, { s: 3, c: '#ffe14d', c2: '#f5a91d' });
  }
  text(tr('RECORD: ', 'BEST: ') + best, W / 2, giocoFermo() ? 232 : 222, { c: '#ffffff' });
  text(tr('NEL FRATTEMPO,', 'MEANWHILE,'), W / 2, 246, { c: '#fff3d4' });
  text(tr('DIVERTITI!', 'HAVE FUN!'), W / 2, 258, { c: '#fff3d4' });
}

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaSchermate() {
  INTRO_N = Object.keys(INTRO_PARTI).length;
  INTRO = { img: {}, pronte: 0, t0: performance.now(), dur: 5.4, fatto: false, tmp: null, scena: null };
  Object.keys(INTRO_PARTI).forEach(n => { const im = new Image(); im.onload = () => { INTRO.img[n] = im; if (++INTRO.pronte === INTRO_N) INTRO.t0 = performance.now(); }; im.onerror = () => { INTRO.fatto = true; }; im.src = 'intro_' + n + '.png'; });
  setTimeout(() => { if (INTRO.pronte < INTRO_N) INTRO.fatto = true; }, 3000);   // se le immagini non arrivano, si entra subito nel gioco
  vInstalla = document.getElementById('fc-installa'),
  tInstallaTit = document.getElementById('fc-i-titolo'),
  tInstallaTesto = document.getElementById('fc-i-testo'),
  bInstallaOk = document.getElementById('fc-i-ok');
  bInstallaOk.addEventListener('click', () => {
    const modo = installaModo; chiudiInstalla();
    if (modo === 'apri') { try { window.top.location.href = '/gioco?installa=1'; } catch (e) { window.open('/gioco?installa=1', '_top'); } }
    else if (modo === 'prompt') FC.installa();
    else if (modo === 'browser') FC.apriNelBrowser();
  });
  vInstalla.addEventListener('pointerdown', e => { if (e.target === vInstalla) chiudiInstalla(); });
  vInstalla.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') chiudiInstalla(); });
  // arrivati da «aggiungi alla Home» dentro l'area: la pagina intera propone subito l'installazione
  // Android a volte offre l'installazione qualche secondo dopo il caricamento: si aspetta fino a 6 s prima di passare alle istruzioni a mano
  // con ?installa=1 ma già in una finestra «app» (l'app della PN): nessuna finestra, il gioco si apre e basta (il gioco si aggiunge alla Home dal suo indirizzo, /gioco, nel browser)
  if (FC.apriInstalla && !FC.standalone) {
    let attesa = 0;
    const aspetta = setInterval(() => {
      if (typeof INTRO === 'undefined' || !INTRO.fatto) return;
      attesa += 300;
      if (!FC.haPrompt() && !FC.haIcona() && attesa < 6000) return;
      clearInterval(aspetta); installaInfo(FC.haPrompt() ? 'prompt' : FC.haIcona() ? 'presente' : 'istruzioni');
    }, 300);
  }
}
