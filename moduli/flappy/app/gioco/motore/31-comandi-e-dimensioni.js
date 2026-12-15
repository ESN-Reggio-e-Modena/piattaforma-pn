// Comandi (tocco e tastiera) e dimensioni dello schermo.

import { assegnaRes, cv, g, H, K, mix, readTimer, RES, store, W } from "./00-fondamenta.js";
import { SKY_TOP } from "./02-sfondo-cielo-e-citta.js";
import { GROUND_BOTTOM } from "./03-sfondo-teatro-e-terreno.js";
import { mapSelected } from "./20-musei-e-via-battisti.js";
import { night, scheduleSceneWork } from "./21-luci-e-giorno-notte.js";
import { audioInit, audioRiprendi, audioSospendi, sfx } from "./23-audio-base.js";
import {
  actPlay, assegnaBarsReady, assegnaBest, assegnaImpDaPausa, assegnaPressed, assegnaTm, best, buttons, flap,
  handleTimer, impDaPausa, pause, pressed, resume, setState, st, startPlay, state,
} from "./25-stato-e-regole.js";
import { INTRO, saltaIntro } from "./27-schermate.js";
import {
  assegnaRankDrag, assegnaRankScroll, formOpen, rankDrag, rankScrollT, rankVai, RIGA_H, RIGHE_VISTE,
} from "./28-rete-e-notifiche.js";
import { clampMap, esciMappa, mapDentro, mapTap, MAPV, mapZoom } from "./29-piantina.js";
import { assegnaAcc, assegnaLast } from "./32-avvio.js";
import { esciLibro } from "./33-libro-eventi.js";

// ---------------------------------------------------------------------
// Comandi
// ---------------------------------------------------------------------
function toGame(e) {
  const r = cv.getBoundingClientRect();
  return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height];
}
export let TAP_X = 0, TAP_Y = 0;
function hitBtn(x, y) {
  TAP_X = x; TAP_Y = y;
  return buttons.find(b => (!b.on || b.on()) && x >= b.x - 2 && x < b.x + b.w + 2 && y >= b.y - 2 && y < b.y + b.h + 3);
}
export function primary() {
  if (state === 'ready') startPlay();
  else if (state === 'play') flap();
  else if (state === 'timeup' && st > 1) setState('locked');
}
const mapUp = e => {
  if (rankDrag && rankDrag.id === e.pointerId) { assegnaRankDrag(null); rankVai(Math.round(rankScrollT)); }
  if (!MAPV.ptr.has(e.pointerId)) return;
  MAPV.ptr.delete(e.pointerId);
  if (MAPV.ptr.size === 0 && MAPV.moved < 5 && e.type === 'pointerup') { const [x, y] = toGame(e); mapTap(x, y); }
};

// ---------------------------------------------------------------------
// Dimensioni: pixel nitidi a qualsiasi schermo
// ---------------------------------------------------------------------
function resize() {
  const vw = window.innerWidth, vh = window.innerHeight, dpr = window.devicePixelRatio || 1;
  let s = Math.min(vw / W, vh / H);
  const ds = s * dpr;
  if (ds >= 1 && ds < 4) s = Math.floor(ds) / dpr;
  const cw = Math.round(W * s), ch = Math.round(H * s);
  cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
  // tela più leggera sui telefoni ad alta risoluzione (ds >= 6: la tela da 3 si ingrandisce esattamente 2 volte): meno pixel da disegnare a ogni fotogramma
  const res = ds >= 6 ? 3 : 4;
  if (res !== RES) { assegnaRes(res); cv.width = W * RES; cv.height = H * RES; g.imageSmoothingEnabled = false; }
  barsVertical = (vh - ch) > (vw - cw);
  applyBg();
}
let barsVertical = false, bgKey = '';
export function applyBg() {
  const n = Math.round(night * 20) / 20;
  const sky = n > 0 ? mix(SKY_TOP, '#080c28', n * 0.85) : SKY_TOP;
  const gnd = n > 0 ? mix(GROUND_BOTTOM, '#080c28', n * 0.45) : GROUND_BOTTOM;
  const d = state === 'locked' ? ['#100e32', 0.62] : (state === 'timeup' ? ['#140a1e', 0.55] : state === 'paused' ? ['#140a1e', 0.5] : null);
  const top = d ? mix(sky, d[0], d[1]) : sky, bot = d ? mix(gnd, d[0], d[1]) : gnd;
  const bg = barsVertical ? `linear-gradient(${top} 50%, ${bot} 50%)` : '#1c1628';
  if (bg !== bgKey) { bgKey = bg; document.body.style.background = bg; }
}

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaComandiEDimensioni() {
  cv.addEventListener('pointerdown', e => {
    e.preventDefault();
    cv.focus({ preventScroll: true });
    audioInit();
    if (saltaIntro()) return;
    const [x, y] = toGame(e);
    const b = hitBtn(x, y);
    if (b) { assegnaPressed(b); return; }
    if (state === 'rank' && x > 8 && x < 172 && y > 34 && y < 226) { assegnaRankDrag({ id: e.pointerId, y0: y, s0: rankScrollT }); try { cv.setPointerCapture(e.pointerId); } catch (err) {} return; }
    if (mapDentro(x, y)) {
      MAPV.ptr.set(e.pointerId, [x, y]);
      if (MAPV.ptr.size === 1) MAPV.moved = 0;
      if (MAPV.ptr.size === 2) { const [a, c] = [...MAPV.ptr.values()]; MAPV.d0 = Math.hypot(a[0] - c[0], a[1] - c[1]); MAPV.z0 = MAPV.z; MAPV.moved = 99; }
      try { cv.setPointerCapture(e.pointerId); } catch (err) {}
      return;
    }
    primary();
  });
  cv.addEventListener('pointermove', e => {
    if (rankDrag && rankDrag.id === e.pointerId) { const [, y] = toGame(e); rankVai(rankDrag.s0 - (y - rankDrag.y0) / RIGA_H); assegnaRankScroll(rankScrollT); return; }
    if (!MAPV.ptr.has(e.pointerId)) return;
    const [x, y] = toGame(e), [px, py] = MAPV.ptr.get(e.pointerId);
    MAPV.ptr.set(e.pointerId, [x, y]);
    if (MAPV.ptr.size === 1) { MAPV.cx -= (x - px) / MAPV.z; MAPV.cy -= (y - py) / MAPV.z; MAPV.moved += Math.abs(x - px) + Math.abs(y - py); }
    else if (MAPV.ptr.size === 2 && MAPV.d0 > 4) { const [a, c] = [...MAPV.ptr.values()]; MAPV.z = MAPV.z0 * Math.hypot(a[0] - c[0], a[1] - c[1]) / MAPV.d0; }
    clampMap();
  });
  window.addEventListener('pointerup', mapUp);
  window.addEventListener('pointercancel', mapUp);
  cv.addEventListener('wheel', e => { if (state === 'rank') { e.preventDefault(); rankVai(rankScrollT + (e.deltaY > 0 ? 2 : -2)); return; } if (state !== 'map' || mapSelected >= 0) return; e.preventDefault(); mapZoom(e.deltaY < 0 ? 1.25 : 0.8); }, { passive: false });
  window.addEventListener('pointerup', e => {
    if (!pressed) return;
    const b = pressed; assegnaPressed(null);
    const [x, y] = toGame(e);
    if (hitBtn(x, y) === b) { const prima = state; b.fn(); if (prima !== 'menu') sfx.click(); }
  });
  window.addEventListener('pointercancel', () => { assegnaPressed(null); });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('keydown', e => {
    if (formOpen) return;
    const k = e.code;
    if (!INTRO.fatto && ['Space', 'Enter', 'Escape', 'ArrowUp'].includes(k)) { e.preventDefault(); saltaIntro(); return; }
    if (state === 'rank' && !formOpen && ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'].includes(k)) { e.preventDefault(); rankVai(rankScrollT + (k === 'ArrowDown' ? 1 : k === 'ArrowUp' ? -1 : k === 'PageDown' ? RIGHE_VISTE - 1 : 1 - RIGHE_VISTE)); return; }
    if (['Space', 'ArrowUp', 'KeyW', 'Enter', 'NumpadEnter'].includes(k)) {
      e.preventDefault();
      if (e.repeat) return;
      audioInit();
      if (state === 'play') flap();
      else if (state === 'ready') startPlay();
      else if (state === 'menu') actPlay();
      else if (state === 'over' && st > 0.6) actPlay();
      else if (state === 'paused') { if (impDaPausa) { assegnaImpDaPausa(false); setState('paused'); } else resume(); }
      else if (state === 'map') esciMappa();
      else if (state === 'libro') esciLibro();
      else if (state === 'howto' || state === 'settings') setState('menu');
      else if (state === 'timeup' && st > 1) setState('locked');
    } else if (k === 'Escape' || k === 'KeyP') {
      if (state === 'play') pause();
      else if (state === 'paused') { if (impDaPausa) { assegnaImpDaPausa(false); setState('paused'); } else resume(); }
      else if (state === 'map') esciMappa();
      else if (state === 'libro') esciLibro();
      else if (state === 'howto' || state === 'settings') setState('menu');
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { audioSospendi(); if (state === 'play' || state === 'countdown') setState('paused'); }
    else { audioRiprendi(); assegnaTm(readTimer()); handleTimer(); assegnaAcc(0); assegnaLast(performance.now()); scheduleSceneWork(); }
  });
  window.addEventListener('blur', () => { if (state === 'play') setState('paused'); });
  window.addEventListener('pagehide', audioSospendi);   // pagina chiusa o lasciata: niente musica che resta accesa
  window.addEventListener('storage', () => { assegnaTm(readTimer()); handleTimer(); assegnaBest(Math.max(best, +store.get(K.best) || 0)); });
  window.addEventListener('resize', resize);
  assegnaBarsReady(true);
  resize();
}
