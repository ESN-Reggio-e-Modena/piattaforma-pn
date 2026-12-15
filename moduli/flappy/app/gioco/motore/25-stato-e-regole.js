// Stato del gioco: partita, cambio di stato, cuori, volo, urti, punteggio e aggiornamento a ogni fotogramma.

import {
  assegnaObstacleRng, assegnaX, FLAP, GY, K, MIDP, mk, obstacleRng, P, readTimer, rng, SHW, SPACING, STEP, store,
  toggleLang, tr, W, X,
} from "./00-fondamenta.js";
import { CAP_H, renderObstacle, updateTraffic, updateWeather } from "./01-veicoli-e-meteo.js";
import { GHIRLA_X, MARKS, MIDL } from "./03-sfondo-teatro-e-terreno.js";
import { renderColonnaLeone } from "./07-scene-savage-e-plenaria.js";
import { aloneColonna } from "./08-scene-gallucci-taglio-e-ferrari.js";
import { assegnaMapSelected, mapSelected, ROUTE, ZONES } from "./20-musei-e-via-battisti.js";
import {
  assegnaPrevZone, assegnaRouteIdx, assegnaZone, assegnaZoneFade, currentStyle, TOUR_COLONNE, updateDay, updateZones,
  zonaIniziale, zone, zoneFade, ZX0,
} from "./21-luci-e-giorno-notte.js";
import { audioInit, sfx } from "./23-audio-base.js";
import { langIcon, pauseIcon } from "./26-elementi-grafici.js";
import { impostazioniBottoni, ingranaggioIcon } from "./27-schermate.js";
import {
  api, apriTermini, assegnaStatoServer, caricaClassifica, chiudiCorsa, consenso, esci, frecciaGiu, frecciaSu,
  giocoFermo, iniziaCorsa, ioFatto, me, rankMax, rankScrollT, rankVai,
  RIGHE_VISTE, salvaMe,
} from "./28-rete-e-notifiche.js";
import { esciMappa, mapZoom } from "./29-piantina.js";
import { apriCambioNome, apriForm, mapThumb } from "./30-mappa-del-tour-e-form.js";
import { applyBg } from "./31-comandi-e-dimensioni.js";
import { completaTeletrasportoAdmin } from "./32-avvio.js";
import { apriLibro, libroBottoni, libroIcona } from "./33-libro-eventi.js";

// ---------------------------------------------------------------------
// Stato del gioco
// ---------------------------------------------------------------------
export const bird = { x: 54, y: 150, vy: 0, rot: 0, anim: 0 };
export let state = 'menu', st = 0;
export let score = 0, newBest = false, lastScore = 0;
export let best;
export let obs = [];
export let speed;
export let bgX = 0, groundX = 0, cloudX = 0;
export let flash = 0, shake = 0, scorePop = 0, fallSfx = false;
export let label = '', labelT = 0;
let tmCheck = 0;
export let tm;
export let buttons = [], pressed = null;
export let STARS;

export const RUN_STATES = ['ready', 'play', 'dying', 'countdown', 'paused'];
let barsReady = false;
export let mapReturnState = { state: 'menu', st: 0 };

export let impDaPausa = false;   // impostazioni aperte dalla pausa (dichiarata qui: setState gira già all'avvio, per gli admin)
export function setState(s) {
  if (s !== 'paused') impDaPausa = false;
  if (s === 'map' && state !== 'map') mapReturnState = { state, st };
  state = s; st = 0; pressed = null;
  if (typeof applyBg === 'function' && barsReady) applyBg();
  buttons = [];
  if (s === 'menu') {
    obs = [];
    // «Aggiungi alla Home» non sta nel gioco: il pulsante è nell'area (sotto «Gioca») e porta a /gioco?installa=1 (vedi 27)
    buttons.push({ x: 10, y: 182, w: 160, h: 24, label: tr('GIOCA', 'PLAY'), primary: true, fn: actPlay });
    buttons.push({ x: 10, y: 210, w: 160, h: 18, label: tr('CLASSIFICA', 'LEADERBOARD'), color: 'giallo', fn: () => { caricaClassifica(); setState('rank'); } });
    buttons.push({ x: 10, y: 232, w: 90, h: 18, label: tr('MAPPA DEL TOUR', 'TOUR MAP'), color: 'rosso', fn: () => { assegnaMapSelected(-1); setState('map'); } });
    buttons.push({ x: 104, y: 232, w: 66, h: 18, label: tr('COLLEZIONE', 'COLLECTION'), color: 'blu', fn: apriLibro });   // il libro degli eventi
    buttons.push({ x: 10, y: 254, w: 160, h: 18, label: tr('COME SI GIOCA', 'HOW TO PLAY'), fn: () => setState('howto') });
    buttons.push({ x: 4, y: 4, w: 24, h: 16, icon: ingranaggioIcon, fn: () => setState('settings') });
    buttons.push({ x: 32, y: 4, w: 24, h: 16, icon: libroIcona, fn: apriLibro });   // il libro degli eventi
    buttons.push({ x: W - 50, y: 4, w: 46, h: 16, icon: langIcon, fn: toggleLang });
  } else if (s === 'rank') {
    buttons.push({ x: 50, y: 268, w: 80, h: 20, label: tr('INDIETRO', 'BACK'), primary: true, fn: () => setState('menu') });
    buttons.push({ x: 40, y: 246, w: 100, h: 17, label: tr('CAMBIA NOME', 'CHANGE NAME'), color: 'giallo', fn: apriCambioNome });
    buttons.push({ x: 8, y: 246, w: 28, h: 17, icon: frecciaSu, on: () => rankScrollT > 0, fn: () => rankVai(rankScrollT - RIGHE_VISTE + 1) });
    buttons.push({ x: 144, y: 246, w: 28, h: 17, icon: frecciaGiu, on: () => rankScrollT < rankMax(), fn: () => rankVai(rankScrollT + RIGHE_VISTE - 1) });
  } else if (s === 'howto') {
    buttons.push({ x: 50, y: 268, w: 80, h: 20, label: tr('INDIETRO', 'BACK'), primary: true, fn: () => setState('menu') });
  } else if (s === 'settings') {
    impostazioniBottoni(() => setState('menu'));
  } else if (s === 'libro') {
    libroBottoni();
  } else if (s === 'map') {
    // pagina -1 = mappa d'insieme; 0..N-1 = un luogo per pagina
    const vai = n => { assegnaMapSelected(n); setState('map'); };
    buttons.push({ x: 4, y: 268, w: 44, h: 20, label: tr('PREC.', 'PREV'), on: () => mapSelected >= 0, fn: () => vai(mapSelected - 1) });
    if (mapSelected < 0) buttons.push({ x: 50, y: 268, w: 80, h: 20, label: tr('RIPRENDI', 'RESUME'), primary: true, fn: esciMappa });
    else buttons.push({ x: 50, y: 268, w: 80, h: 20, label: tr('MAPPA', 'MAP'), primary: true, fn: () => vai(-1) });
    buttons.push({ x: 132, y: 268, w: 44, h: 20, label: tr('SUCC.', 'NEXT'), on: () => mapSelected < ROUTE.length - 1, fn: () => vai(mapSelected + 1) });
    if (mapSelected < 0) {
      buttons.push({ x: 151, y: 52, w: 15, h: 15, label: '+', fn: () => mapZoom(2) });
      buttons.push({ x: 151, y: 70, w: 15, h: 15, label: '-', fn: () => mapZoom(0.5) });
    }
    else { mapThumb(ROUTE[mapSelected]); if (mapSelected + 1 < ROUTE.length) setTimeout(() => mapThumb(ROUTE[mapSelected + 1]), 400); }
  } else if (s === 'over') {
    const on = () => st > 0.6;
    buttons.push({ x: 20, y: 150, w: 66, h: 20, label: tr('RIPROVA', 'RETRY'), primary: true, fn: actPlay, on });
    buttons.push({ x: 94, y: 150, w: 66, h: 20, label: 'MENU', fn: () => setState('menu'), on });
    buttons.push({ x: 20, y: 174, w: 140, h: 18, get label() { return me.token ? tr('CLASSIFICA', 'LEADERBOARD') : tr('ENTRA IN CLASSIFICA', 'JOIN THE LEADERBOARD'); }, fn: () => me.token ? (caricaClassifica(), setState('rank')) : apriForm(), color: 'giallo', on });
    buttons.push({ x: 20, y: 196, w: 140, h: 18, label: tr('MAPPA DEL TOUR', 'TOUR MAP'), color: 'rosso', fn: () => { assegnaMapSelected(-1); setState('map'); }, on });
    buttons.push({ x: 20, y: 218, w: 140, h: 18, label: tr('COLLEZIONE', 'COLLECTION'), color: 'blu', fn: apriLibro, on });
    if (isAdmin) buttons.push({ x: 20, y: 240, w: 140, h: 18, label: tr('CONTINUA (ADMIN)', 'CONTINUE (ADMIN)'), primary: true, fn: continuaAdmin, on });
  } else if (s === 'play') {
    buttons.push({ x: 4, y: 4, w: 16, h: 16, icon: pauseIcon, fn: pause });
  } else if (s === 'paused') {
    if (impDaPausa) impostazioniBottoni(() => { impDaPausa = false; setState('paused'); });
    else {
      buttons.push({ x: 42, y: 160, w: 96, h: 22, label: tr('RIPRENDI', 'RESUME'), primary: true, fn: resume });
      buttons.push({ x: 42, y: 186, w: 96, h: 18, label: tr('MAPPA DEL TOUR', 'TOUR MAP'), color: 'rosso', fn: () => { assegnaMapSelected(-1); setState('map'); } });
      buttons.push({ x: 42, y: 208, w: 96, h: 18, label: tr('IMPOSTAZIONI', 'SETTINGS'), color: 'blu', fn: () => { impDaPausa = true; setState('paused'); } });
      buttons.push({ x: 42, y: 230, w: 96, h: 18, label: 'MENU', fn: () => { finishRun(); setState('menu'); } });
      buttons.push({ x: 42, y: 252, w: 96, h: 18, label: tr('COLLEZIONE', 'COLLECTION'), color: 'blu', fn: apriLibro });
    }
  } else if (s === 'locked') {
    obs = [];
  }
}

export function newRun() {
  adminPratica = false;
  assegnaObstacleRng(rng(20261118));
  assegnaRouteIdx(0); assegnaZone(ROUTE[0]); assegnaPrevZone(zone); assegnaZoneFade(1);
  bgX = 0; groundX = 0;
  for (const k in ZX0) delete ZX0[k]; zonaIniziale();
  hearts = []; rescue = null;
  score = 0; newBest = false; obs = []; speed = FC.fisica.velocita(0);
  bird.y = 150; bird.vy = 0; bird.rot = 0; bird.anim = 0;
  flash = 0; shake = 0; label = ''; labelT = 0;
  MARKS.forEach(m => { m.shown = false; });
}
// --- continua da dove si è morti: solo per l'amministratore ---
export let isAdmin = false, adminPratica = false, pendingAdminTeleport = null;
export let adminBootReady = false, partitaRipristinata = false;
async function continuaAdmin() {
  const disponibilita = await api('stato');
  if (disponibilita.status === 200) assegnaStatoServer(disponibilita.d);
  if (disponibilita.status !== 200 || !disponibilita.d.attivo) { setState('locked'); return; }
  score = 0; lastScore = 0; newBest = false; rescue = null; hearts = [];
  bird.y = 140; bird.vy = 0; bird.rot = 0;
  obs = obs.filter(o => o.x > bird.x + 60 || o.x + 32 < bird.x - 30);   // via le colonne troppo vicine
  adminPratica = true; newBest = false;
  setState('countdown');
}
export async function actPlay() {
  audioInit();
  // I giocatori devono avere un token collegato a un'email ancora autorizzata.
  if (!consenso && !isAdmin) { apriTermini(); return; }
  if (!me.token && !isAdmin) { apriForm(); return; }
  if (me.token && !isAdmin && (!ioFatto || !me.nome)) {
    const identita = await api('io', { token: me.token });
    if (identita.status === 401 || identita.status === 403) { esci(); apriForm(); return; }
    if (identita.status === 200 && identita.d.ok) {
      me.nome = identita.d.nome; me.best = identita.d.best || 0; salvaMe();
      if (!me.nome) { apriForm(); return; }
    } else if (!me.nome) {
      apriForm(); return;
    }
  }
  const disponibilita = await api('stato');
  if (disponibilita.status === 200) assegnaStatoServer(disponibilita.d);
  if (disponibilita.status !== 200 || !disponibilita.d.attivo) { setState('locked'); return; }
  tm = readTimer();
  if (tm.mode === 'locked') { setState('locked'); return; }
  if (typeof iniziaCorsa === 'function') iniziaCorsa();
  if (tm.mode === 'idle') { store.set(K.start, Date.now()); tm = readTimer(); }
  newRun();
  adminPratica = false;   // prima ogni partita di un admin era «prova» e non andava in classifica; ora lo diventa solo con continua/teletrasporto
  setState('ready');
}
export function startPlay() {
  // Il cronometro del percorso parte dal primo input: ogni giocatore vede lo stesso identico inizio.
  assegnaRouteIdx(0); assegnaZone(ROUTE[0]); assegnaPrevZone(zone); assegnaZoneFade(1);
  bgX = 0; groundX = 0; assegnaObstacleRng(rng(20261118));
  for (const k in ZX0) delete ZX0[k]; zonaIniziale();
  setState('play'); flap();
}
export let hearts = [], rescue = null;
function startRescue() {
  rescue = { t: 0, woke: false, chirp: 0, friends: [
    { x: -20, y: GY - 70, tx: bird.x - 22, dir: 1, a: 0 },
    { x: W + 20, y: GY - 90, tx: bird.x + 24, dir: -1, a: 1.3 }
  ] };
}
function heartBurst(x, y, n, spread = 1) {
  for (let i = 0; i < n; i++) hearts.push({ x: x - 3 + Math.random() * 6, y: y - 4, vx: (Math.random() - 0.5) * 0.8 * spread, vy: -0.5 - Math.random() * 0.6, t: 0, life: 1.1 + Math.random() * 0.7, big: Math.random() < 0.45, ph: Math.random() * 6 });
}
function updateRescue() {
  if (!rescue) return;
  const r = rescue; r.t += STEP;
  for (const f of r.friends) {
    const t = r.t - 0.3 - (f.late || 0);
    if (t < 0) continue;
    const ty = GY - 7;
    if (!f.landed) {
      f.x += (f.tx - f.x) * 0.06; f.y += (ty - f.y) * 0.05 + Math.sin(t * 9) * 0.6; f.a += 0.35;
      if ((f.cip = (f.cip || 0) - STEP) <= 0) { f.cip = 0.28 + Math.random() * 0.25; sfx.amico(f.dir > 0 ? 0 : 1); }   // gli amici cinguettano mentre volano da lui
      if (Math.abs(f.x - f.tx) < 1.5 && Math.abs(f.y - ty) < 2) { f.landed = true; f.x = f.tx; f.y = ty; sfx.amico(f.dir > 0 ? 0 : 1, true); }
    } else { f.a = 1; f.y = ty - (Math.sin(r.t * 5 + f.tx) > 0.85 ? 2 : 0); }
  }
  const allIn = r.friends.every(f => f.landed);
  if (allIn && !r.woke && r.t > 1.6) { r.woke = true; r.wakeT = r.t; sfx.record(); }
  if (r.woke) {
    const w = r.t - r.wakeT;
    bird.rot += (0 - bird.rot) * 0.15;
    bird.y = GY - 7 - (w < 0.35 ? Math.sin(w / 0.35 * Math.PI) * 10 : 0);
    bird.anim += 0.3;
    if (w < 2.4 && (r.chirp -= STEP) <= 0) {
      r.chirp = 0.14; heartBurst(bird.x, bird.y - 4, 2, 1.4); if (Math.random() < 0.45) sfx.amico(Math.random() < 0.5 ? 0 : 1);
      const f = r.friends[Math.floor(Math.random() * r.friends.length)]; heartBurst(f.x, f.y - 4, 1, 1);
    }
  }
}
const HEART_PX = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
let HEART_SPR;
export function flap() {
  bird.vy = FLAP; bird.anim = 0; sfx.flap();
  const n = 2 + Math.floor(Math.random() * 2);
  for (let i = 0; i < n; i++) hearts.push({ x: bird.x - 4 + Math.random() * 6, y: bird.y + 2 + Math.random() * 4, vx: -0.4 - Math.random() * 0.7, vy: -0.5 - Math.random() * 0.6, t: 0, life: 0.9 + Math.random() * 0.5, big: Math.random() < 0.35, ph: Math.random() * 6 });
}
export function drawHearts() {
  for (const h of hearts) {
    const a = Math.max(0, 1 - h.t / h.life), spr = HEART_SPR[h.big ? 1 : 0];
    X.globalAlpha = a;
    X.drawImage(spr, Math.round(h.x + Math.sin(h.t * 6 + h.ph) * 1.5), Math.round(h.y));
  }
  X.globalAlpha = 1;
}
export function pause() { if (state === 'play' || state === 'countdown') setState('paused'); }
export function resume() { setState('countdown'); }
export function finishRun() {
  lastScore = score;
  if (adminPratica) { adminPratica = false; newBest = false; return; }
  if (typeof chiudiCorsa === 'function') chiudiCorsa(score);
  if (score > best) { best = score; store.set(K.best, best); newBest = true; }
}
function toOver() { finishRun(); setState('over'); if (newBest && best > 0) sfx.record(); }

export function handleTimer() {
  if (tm.mode === 'locked') {
    if (state === 'locked' || state === 'timeup') return;
    if (RUN_STATES.includes(state)) finishRun();
    sfx.timeup();
    setState('timeup');
  } else if (state === 'locked' && !giocoFermo()) {
    setState('menu');
  }
}

function spawn(x) {
  const gap = Math.round(Math.max(66, 80 - score * 0.4));
  const minC = 34 + gap / 2, maxC = GY - 42 - gap / 2;
  let gy = minC + obstacleRng() * (maxC - minC);
  if (obs.length) { const p = obs[obs.length - 1].gy; gy = Math.max(p - 80, Math.min(p + 80, gy)); }
  gy = Math.round(gy);
  const t = Math.round(gy - gap / 2);
  const o = { x, gy, t, b: t + gap, passed: false, style: currentStyle() };
  const nCol = score + obs.filter(q => !q.passed).length + 1;   // numero della colonna nel tour
  if ((nCol === ZONES.duomoFuori.colonnaFine || nCol === ZONES.duomo.colonnaFine)) { renderColonnaLeone(o); aloneColonna(o); } else renderObstacle(o);
  obs.push(o);
}
function circRect(cx, cy, r, rx, ry, rw, rh) {
  const nx = Math.max(rx, Math.min(cx, rx + rw)), ny = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - nx, dy = cy - ny;
  return dx * dx + dy * dy < r * r;
}
function hitObs(o) {
  const cx = bird.x, cy = bird.y, r = 5.4;
  return circRect(cx, cy, r, o.x + 4, -300, SHW - 2, o.t - CAP_H + 300) ||
         circRect(cx, cy, r, o.x + 1, o.t - CAP_H, 30, CAP_H - 1) ||
         circRect(cx, cy, r, o.x + 1, o.b + 1, 30, CAP_H - 1) ||
         circRect(cx, cy, r, o.x + 4, o.b + CAP_H, SHW - 2, GY);
}
function die() {
  state = 'dying'; st = 0; buttons = []; flash = 1; shake = 10; fallSfx = false;
  sfx.hit();
  bird.vy = Math.max(bird.vy, 0);
}
function checkLandmarks() {
  if (zone !== 'citta' || zoneFade < 1) return;
  const off = bgX * MIDP;
  for (const m of MARKS) {
    const sx = ((m.cx - off) % MIDL + MIDL) % MIDL;
    const inside = sx > 40 && sx < 140;
    if (inside && !m.shown) { m.shown = true; label = m.name; labelT = 2.6; }
    else if (!inside) m.shown = false;
  }
}

export function update() {
  st += STEP;
  cloudX += 0.05;
  const scroll = state === 'menu' || state === 'howto' || state === 'settings' ? 0.45 : state === 'locked' ? 0.25 : (state === 'ready' || state === 'play') ? speed : 0;
  if (state !== 'paused') updateWeather(scroll);
  if ((tmCheck -= STEP) <= 0) { tmCheck = 0.25; tm = readTimer(); handleTimer(); }
  if (state !== 'paused' && state !== 'timeup') {
    updateTraffic(scroll); updateZones(); updateDay();
  }
  switch (state) {
    case 'menu': case 'howto': case 'settings':
      bgX += 0.45; groundX += 0.45; bird.anim += 0.15; break;
    case 'ready':
      // in attesa del primo tocco lo sfondo resta fermo all'inizio della stazione (scorre solo il terreno)
      groundX += speed; bird.anim += 0.15;
      bird.y = 150 + Math.sin(st * 7) * 3; bird.rot = 0;
      checkLandmarks(); break;
    case 'play': {
      
      bgX += speed; groundX += speed;
      bird.vy = FC.fisica.cadutaVerticale(bird.vy); bird.y += bird.vy;
      if (bird.y < -8) { bird.y = -8; bird.vy = 0; }
      const tgt = bird.vy < 1.2 ? -0.42 : Math.min(1.45, (bird.vy - 1.2) * 0.34 - 0.42);
      bird.rot += (tgt - bird.rot) * (bird.vy < 1.2 ? 0.35 : 0.12);
      bird.anim += bird.vy < 0 ? 0.32 : 0.14;
      for (const o of obs) o.x -= speed;
      if (obs.length && obs[0].x < -40) obs.shift();
      const lo = obs[obs.length - 1];
      if (!lo || lo.x <= W + 6 - SPACING) spawn(lo ? lo.x + SPACING : W + 40);
      for (const o of obs) if (!o.passed && o.x + 16 < bird.x) {
        o.passed = true; score++; scorePop = 1; sfx.score();
        if (score === TOUR_COLONNE) { label = tr('TOUR COMPLETATO!', 'TOUR COMPLETE!'); labelT = 4; }
        speed = FC.fisica.velocita(score);
      }
      checkLandmarks();
      if (bird.y + 6 >= GY) { bird.y = GY - 6; die(); break; }
      for (const o of obs) if (hitObs(o)) { die(); break; }
      break;
    }
    case 'dying':
      if (!fallSfx && st > 0.18) { fallSfx = true; if (bird.y < GY - 30) sfx.fall(); }
      if (bird.y + 6 < GY) {
        bird.vy = FC.fisica.cadutaVerticale(bird.vy); bird.y += bird.vy;
        bird.rot += (1.5 - bird.rot) * 0.2;
        if (bird.y + 6 > GY) bird.y = GY - 6;
      } else { if (!rescue) startRescue(); if (st > 0.55) toOver(); }
      break;
    case 'countdown':
      if (st >= 1.5) setState('play');
      break;
    case 'locked':
      bgX += 0.25; groundX += 0.25; break;
    case 'timeup':
      if (st > 3.5) setState('locked');
      break;
  }
  if (state === 'dying' || state === 'over') updateRescue();
  if (state !== 'paused') { for (const h of hearts) { h.t += STEP; h.x += h.vx; h.y += h.vy; h.vy -= 0.01; } hearts = hearts.filter(h => h.t < h.life); }
  flash = Math.max(0, flash - STEP * 3);
  if (shake > 0) shake--;
  scorePop = Math.max(0, scorePop - STEP * 4);
  if (labelT > 0) labelT -= STEP;
}

// Variabili di questo modulo che altri moduli devono poter assegnare (un import non si può riassegnare):
export const assegnaState = (v) => (state = v);
export const assegnaSt = (v) => (st = v);
export const assegnaScore = (v) => (score = v);
export const assegnaBest = (v) => (best = v);
export const assegnaNewBest = (v) => (newBest = v);
export const assegnaLastScore = (v) => (lastScore = v);
export const assegnaObs = (v) => (obs = v);
export const assegnaSpeed = (v) => (speed = v);
export const assegnaBgX = (v) => (bgX = v);
export const assegnaGroundX = (v) => (groundX = v);
export const assegnaCloudX = (v) => (cloudX = v);
export const assegnaFlash = (v) => (flash = v);
export const assegnaShake = (v) => (shake = v);
export const assegnaScorePop = (v) => (scorePop = v);
export const assegnaFallSfx = (v) => (fallSfx = v);
export const assegnaLabel = (v) => (label = v);
export const assegnaLabelT = (v) => (labelT = v);
export const assegnaTm = (v) => (tm = v);
export const assegnaPressed = (v) => (pressed = v);
export const assegnaBarsReady = (v) => (barsReady = v);
export const assegnaMapReturnState = (v) => (mapReturnState = v);
export const assegnaImpDaPausa = (v) => (impDaPausa = v);
export const assegnaAdminPratica = (v) => (adminPratica = v);
export const assegnaPendingAdminTeleport = (v) => (pendingAdminTeleport = v);
export const assegnaAdminBootReady = (v) => (adminBootReady = v);
export const assegnaPartitaRipristinata = (v) => (partitaRipristinata = v);
export const assegnaHearts = (v) => (hearts = v);
export const assegnaRescue = (v) => (rescue = v);

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaStatoERegole() {
  HEART_SPR = [0, 1].map(sc => {
    const z = sc ? 2 : 1, [c, x] = mk(7 * z, 6 * z), keep = X;
    assegnaX(x);
    HEART_PX.forEach((row, r) => [...row].forEach((v, k) => { if (v === '#') P(k * z, r * z, z, z, (r === 1 && k === 1) ? '#ffb3a8' : (k === row.lastIndexOf('#') ? '#b81c20' : '#e8202a')); }));
    assegnaX(keep);
    return c;
  });
  best = +store.get(K.best) || 0;
  speed = FC.fisica.velocita(0);
  tm = readTimer();
  STARS = Array.from({ length: 26 }, (_, i) => { const r = rng(300 + i); return [Math.floor(r() * W), Math.floor(r() * 150), r() * 6]; });
  // Sfondo iniziale: la Ghirlandina si vede subito nel menu
  bgX = Math.max(0, (GHIRLA_X - 132) / MIDP);
  groundX = bgX;
  (async () => {
    isAdmin = !!FC.isAdmin;   // chi ha un ruolo del pannello (comunicazione, organizzatore, dev)
    if (isAdmin) {
      const current = state, elapsed = st; setState(current); st = elapsed;
      completaTeletrasportoAdmin();
    }
  })();
}
