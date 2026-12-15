// Luci notturne, ciclo giorno e notte, aggiornamento delle zone e bagliore dello stadio.

import {
  assegnaX, g, GY, H, mk, P, PB, rgb, rng, SHW, SPACING, STEP, STYLES, W, X, zoneName,
} from "./00-fondamenta.js";
import {
  assegnaBikes, assegnaCars, assegnaDogs, assegnaFolk, assegnaMotos, assegnaParked, prevSeason, seasonIdx, shadeC,
} from "./01-veicoli-e-meteo.js";
import { GROUND, LAZY, RS } from "./03-sfondo-teatro-e-terreno.js";
import { RSstep } from "./04-rasterizzazione-e-duomo.js";
import { assegnaCambioScenaT } from "./08-scene-gallucci-taglio-e-ferrari.js";
import { ensureFlagFrames } from "./11-stadio-e-tetti.js";
import { ROUTE, salvaLuoghiSbloccati, unlockedPlaces, ZONES } from "./20-musei-e-via-battisti.js";
import { assegnaLabel, assegnaLabelT, bgX, state } from "./25-stato-e-regole.js";

// ---------------------------------------------------------------------
// Luci notturne: finestre accese a caso, lampioni, insegne
// ---------------------------------------------------------------------
function makeLights(src, glassCols, glowCols, seed = 5) { const gen = makeLightsGen(src, glassCols, glowCols, seed); let r; do r = gen.next(); while (!r.done); return r.value; }
// stessa cosa a pezzi: ogni pezzo lavora una parte dell'immagine, così non blocca il gioco
function* makeLightsGen(src, glassCols, glowCols, seed = 5) {
  src = RS(src);
  const w = src.width, h = src.height, d = src.getContext('2d').getImageData(0, 0, w, h).data;
  const [c, x] = mk(w, h), out = x.createImageData(w, h), o = out.data;
  const key = hh => { const [r, gg, b] = rgb(hh); return (r << 16) | (gg << 8) | b; };
  const G = new Set(glassCols.map(key)), Lg = new Set(glowCols.map(key));
  const kAt = i => (d[i * 4] << 16) | (d[i * 4 + 1] << 8) | d[i * 4 + 2];
  const seen = new Uint8Array(w * h), r = rng(seed);
  let any = false;
  for (let i = 0; i < w * h; i++) {
    if (i % 9000 === 0 && i) yield;
    if (!d[i * 4 + 3] || seen[i]) continue;
    const k = kAt(i);
    if (Lg.has(k)) { o[i * 4] = d[i * 4]; o[i * 4 + 1] = d[i * 4 + 1]; o[i * 4 + 2] = d[i * 4 + 2]; o[i * 4 + 3] = 255; any = true; continue; }
    if (!G.has(k)) continue;
    const comp = [i], lit = r() < 0.55; seen[i] = 1;
    for (let q = 0; q < comp.length; q++) {
      const p = comp[q], px = p % w;
      for (const nb of [p - 1, p + 1, p - w, p + w]) {
        if (nb < 0 || nb >= w * h || seen[nb] || (nb === p - 1 && px === 0) || (nb === p + 1 && px === w - 1)) continue;
        if (d[nb * 4 + 3] && G.has(kAt(nb))) { seen[nb] = 1; comp.push(nb); }
      }
      if (comp.length > 1500) break;
    }
    if (lit && comp.length < 1500) { any = true; for (const p of comp) { o[p * 4] = 255; o[p * 4 + 1] = 214; o[p * 4 + 2] = 120; o[p * 4 + 3] = 255; } }
  }
  if (!any) return null;
  x.putImageData(out, 0, 0); return c;
}
const GLASS = ['#3a3442', '#3c3540', '#6a6480', '#5b5468'];
const GLOW = ['#e7b45a', '#f6d48a', '#ffe89a', '#ffe36b', '#ff8f6b', '#fff3c4', '#fff7cf', '#ffd98a', '#9fc3d3', '#ffe08a', '#8fd0ff', '#fff6d0', '#ffe2a8', '#f0a040', '#ffcf3a', '#ffb000', '#c6e0ea', '#ffb347', '#3a6ad8', '#ff3cc8', '#ff8ae6', '#3cf0ff', '#b03aff', '#7a4aff'];

// pavimenti
function groundTile(fn) { const [c, x] = mk(32, H - GY); assegnaX(x); fn(); assegnaX(g); return c; }
export let GROUNDS;

// ---------------------------------------------------------------------
// Percorso dei luoghi
// ---------------------------------------------------------------------
// Il tour dura TOUR_COLONNE colonne e ogni luogo si attraversa per intero, dall'inizio alla fine della scena:
// il luogo dopo comincia esattamente dove finisce quello prima (niente tagli, niente ripetizioni).
// Per far stare tutti i luoghi in 300 colonne, gli sfondi scorrono un po' più veloci (stesso rapporto tra i piani).
export const VISTA_SX = 18, VISTA_DX = 162, P_MAX = 0.9;
export let TOUR_COLONNE;
export function zMain(k) { return mainLayer(ZONES[k]); }
function zLen(k) { const m = zMain(k); return (m.img || m.imgs[0]).width; }
export function zSpan(k) { const z = ZONES[k]; return [z.startOff || 0, z.endOff || zLen(k)]; }
export let routeIdx = 0;
export let zoneFade = 1;
export let zone, prevZone;
export const ZX0 = {};
export function zonaIniziale() { ZX0[zone] = bgX + (VISTA_SX - zSpan(zone)[0]) / zMain(zone).p; scheduleSceneWork(); }
function offMain(k) { return (bgX - ZX0[k]) * zMain(k).p; }
// dove si trova (nella vista, prima dello zoom) l'inizio del luogo nuovo durante il passaggio
export function seamX() { return zSpan(zone)[0] - offMain(zone); }
function mainLayer(z) { return z.layers.find(l => l.main); }
// le luci si preparano a pezzi in sottofondo (memTick): mentre si disegna non si calcolano mai
export function layerLights(l) { return (l.lightsSrc && l.lights) || null; }
// --- gestione memoria delle scene: prepara in anticipo il prossimo luogo, libera quelli lontani ---
function layerStrips(l, all) {
  if (l.img) return [l.img];
  if (!l.imgs) return [];
  if (l.frames || all) return l.imgs;
  return [...new Set([l.imgs[seasonIdx], l.imgs[prevSeason], l.imgs[(seasonIdx + 1) % 4]])];
}
function sceneReady(k) {
  // La scena successiva deve essere interamente pronta prima del cambio.
  const z = ZONES[k];
  for (const l of z.layers) {
    if (l.img && l.img.lazy && !l.img.c) return false;
    const imgs = l.imgs;
    if (imgs) {
      if (l.frames) {
        for (let i = 0; i < imgs.length; i++) if (imgs[i] && imgs[i].lazy && !imgs[i].c) return false;
      } else {
        const a = imgs[seasonIdx], b = imgs[prevSeason], c = imgs[(seasonIdx + 1) % 4];
        if ((a && a.lazy && !a.c) || (b && b.lazy && !b.c) || (c && c.lazy && !c.c)) return false;
      }
    }
  }
  return true;
}
function sceneStep(k, soloStrisce) {
  const layers = ZONES[k].layers;
  for (let i = 0; i < layers.length; i++) {
    const l = layers[i], imgs = l.imgs;
    if (l.img && l.img.lazy && !l.img.c) { RSstep(l.img); return true; }
    if (imgs) {
      if (l.frames) {
        for (let j = 0; j < imgs.length; j++) {
          const st = imgs[j];
          if (st && st.lazy && !st.c) { RSstep(st); return true; }
        }
      } else {
        const a = imgs[seasonIdx], b = imgs[prevSeason], c = imgs[(seasonIdx + 1) % 4];
        if (a && a.lazy && !a.c) { RSstep(a); return true; }
        if (b && b !== a && b.lazy && !b.c) { RSstep(b); return true; }
        if (c && c !== a && c !== b && c.lazy && !c.c) { RSstep(c); return true; }
      }
    }
    if (!soloStrisce && l.lightsSrc && !l.lights && !l.noLights) {
      if (!l.lightsGen) l.lightsGen = makeLightsGen(l.lightsSrc, GLASS, GLOW, 21);
      const r = l.lightsGen.next();
      if (r.done) { l.lightsGen = null; l.lights = r.value; if (!r.value) l.noLights = 1; }
      return true;
    }
  }
  return false;
}
let memCleanRoute = -1;
function pulisciSceneLontane(ahead) {
  const keep = new Set([prevZone, ...ahead]);
  const need = new Set();
  for (const k of keep) for (const l of ZONES[k].layers) for (const st of layerStrips(l)) need.add(st);
  for (const k in ZONES) if (!keep.has(k)) {
    for (const l of ZONES[k].layers) {
      if (l.lights) l.lights = null;
      l.lightsGen = null;
    }
  }
  for (const st of LAZY) if ((st.c || st.part) && !need.has(st)) { st.c = null; st.part = null; }
}
function luciServono(ahead = null) {
  if (night > 0.01 || dusk > 0.01 || ((dayClock % DAY_SEC) / DAY_SEC) > 0.42) return true;
  if (ahead) return ahead.includes('stadio');
  for (let i = 0; i < 4; i++) if (ROUTE[(routeIdx + i) % ROUTE.length] === 'stadio') return true;
  return false;
}
function memTick() {
  const ri = routeIdx, ahead = [
    zone,
    ROUTE[(ri + 1) % ROUTE.length],
    ROUTE[(ri + 2) % ROUTE.length],
    ROUTE[(ri + 3) % ROUTE.length],
  ];
  let fatto = false;
  if (ahead.includes('stadio')) ensureFlagFrames();
  // Prima tutte le fette statiche dei prossimi ambienti: niente rasterizzazione completa nel frame di gioco.
  for (let i = 0; i < ahead.length; i++) {
    if (sceneStep(ahead[i], true)) { fatto = true; break; }
  }
  // Solo quando le immagini delle scene imminenti sono pronte e la sera si avvicina si preparano le luci.
  if (!fatto && luciServono(ahead)) {
    if (sceneStep(zone, false)) fatto = true;
    else if (sceneStep(prevZone, false)) fatto = true;
    else for (let i = 1; i < ahead.length; i++) if (sceneStep(ahead[i], false)) { fatto = true; break; }
  }
  // La pulizia memoria si esegue una sola volta per cambio scena, non ad ogni job.
  if (memCleanRoute !== routeIdx) {
    pulisciSceneLontane(ahead);
    memCleanRoute = routeIdx;
  }
  return fatto;
}
export const MEMT = [], JOBT = [];
let memBusy = false, memScheduled = false;
export function scheduleSceneWork() {
  if (memBusy || memScheduled || document.hidden) return;
  memScheduled = true;
  const run = dl => {
    memScheduled = false;
    if (memBusy || document.hidden) return;
    const hasIdleBudget = !!(dl && typeof dl.timeRemaining === 'function');
    // Se il browser non ha tempo libero, rimanda invece di competere con il frame visibile.
    if (hasIdleBudget && dl.timeRemaining() < 2.5) {
      setTimeout(scheduleSceneWork, 28);
      return;
    }
    memBusy = true;
    let finito = false;
    try {
      const a = performance.now();
      const budget = hasIdleBudget ? Math.min(3.2, Math.max(1.5, dl.timeRemaining() - 1.2)) : (state === 'play' ? 1.4 : 2.0);
      let jobs = 0;
      while (jobs < 6 && performance.now() - a < budget &&
             (!hasIdleBudget || dl.timeRemaining() > 2.2)) {
        if (!memTick()) { finito = true; break; }
        jobs++;
      }
      const d = performance.now() - a;
      if (d > 1) MEMT.push(d);
      if (MEMT.length > 240) MEMT.splice(0, 80);
      if (JOBT.length > 240) JOBT.splice(0, 80);
    } finally { memBusy = false; }
    // Se tutto l'imminente è pronto ci si ferma fino al prossimo cambio scena, stagione o sera.
    if (!finito && !document.hidden) {
      setTimeout(scheduleSceneWork, hasIdleBudget ? 24 : (state === 'play' ? 55 : 28));
    }
  };
  if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 320 });
  else setTimeout(() => run(null), state === 'play' ? 55 : 28);
}

// ogni luogo dura la stessa distanza percorsa (se una scena è più corta, ricomincia senza stacchi)
function zoneDone() {
  const z = ZONES[zone];
  if (z.dist) return bgX - ZX0[zone] >= z.dist;      // solo per le prove
  return offMain(zone) >= zSpan(zone)[1] - VISTA_DX;
}
export const okFolk = k => { const z = ZONES[k]; return z.out >= 1 && !z.race && !z.level && k !== 'stadio'; };
export const okBikes = k => !!ZONES[k].bikes, okParked = k => !!ZONES[k].parked;
export const okCars = k => !!(ZONES[k].cars || ZONES[k].race), okMotos = k => !!(ZONES[k].cars && !ZONES[k].race);
let lastUrgentMs = -100;
export function updateZones() {
  const nextRouteIdx = (routeIdx + 1) % ROUTE.length;
  const nextZone = ROUTE[nextRouteIdx];
  if (ZX0[zone] === undefined) zonaIniziale();
  // Se la zona corrente o la prossima non sono pronte, prepara in modo progressivo evitando blocchi lunghi.
  if (!sceneReady(zone)) {
    const ora = performance.now();
    if (ora - lastUrgentMs >= 10) { lastUrgentMs = ora; sceneStep(zone, true); }
  }
  if (zoneFade >= 1 && !sceneReady(nextZone)) {
    const fine = zSpan(zone)[1] - VISTA_DX, fatto = fine > 0 ? offMain(zone) / fine : 1;
    const ora = performance.now();
    if (ora - lastUrgentMs >= 10 && (fatto > 0.35 || zoneDone())) {
      lastUrgentMs = ora;
      sceneStep(nextZone, true);
      if (zoneDone()) sceneStep(nextZone, true);
    }
  }
  if (zoneFade >= 1 && zoneDone() && sceneReady(nextZone)) {
    // il luogo nuovo comincia esattamente dove finisce quello di prima
    const fine = zSpan(zone)[1] - offMain(zone);
    prevZone = zone; routeIdx = nextRouteIdx; zone = nextZone;
    if ((state === 'play' || state === 'countdown') && !unlockedPlaces.has(zone)) { unlockedPlaces.add(zone); salvaLuoghiSbloccati(); }
    ZX0[zone] = bgX - (zSpan(zone)[0] - fine) / zMain(zone).p;
    zoneFade = 0; assegnaCambioScenaT(performance.now() / 1000);
    if (state === 'play' || state === 'ready') { assegnaLabel(zoneName(zone)); assegnaLabelT(3); }
    scheduleSceneWork();
  }
  if (zoneFade < 1) zoneFade = prevZone === zone ? 1 : Math.max(zoneFade, Math.min(1, (VISTA_DX - seamX()) / (VISTA_DX - VISTA_SX + 12)));
  if (zoneFade >= 1) { if (!okBikes(zone)) assegnaBikes([]); if (!okCars(zone)) assegnaCars([]); if (!okMotos(zone)) assegnaMotos([]); if (!okParked(zone)) assegnaParked([]); if (!okFolk(zone)) { assegnaFolk([]); assegnaDogs([]); } }
}
export function outdoor() { return ZONES[zone].out * (ZONES[zone].nightK || 1); }
export function currentStyle() { const st = ZONES[zone].style || 'marmo'; return st === 'albero' ? 'albero' + seasonIdx : st; }
// tronchi d'albero al posto delle colonne nei parchi (chioma diversa per stagione)
function barkTex(seed) {
  const w = SHW, h = 330, r = rng(seed), [c, x] = mk(w, h); assegnaX(x);
  const tones = ['#4a3020', '#5e3e28', '#6e4a30', '#7d5838', '#94704a'];
  for (let i = 1; i < w - 1; i++) { const u = (i - 0.5) / (w - 2); P(i, 0, 1, h, tones[u < 0.12 ? 3 : u < 0.3 ? 4 : u < 0.6 ? 2 : u < 0.85 ? 1 : 0]); }
  for (let k = 0; k < 9; k++) { let px = 3 + Math.floor(r() * (w - 6)); for (let y = 0; y < h; y++) { if (r() < 0.08) px += r() < 0.5 ? -1 : 1; px = Math.max(2, Math.min(w - 3, px)); P(px, y, 1, 1, '#3a2418'); } }
  for (let k = 0; k < 10; k++) { const ky = Math.floor(r() * h), kx = 6 + Math.floor(r() * (w - 12)); P(kx, ky, 4, 3, '#3a2418'); P(kx + 1, ky + 1, 2, 1, '#6e4a30'); }
  P(0, 0, 1, h, '#2a1810'); P(w - 1, 0, 1, h, '#2a1810');
  assegnaX(g); return c;
}
function trunkCap(seed) {
  // estremità del tronco tagliata: anelli del legno sopra, corteccia che si allarga sotto
  const pb = new PB(32, 10), r = rng(seed), bark = ['#4a3020', '#5e3e28', '#6e4a30', '#7d5838', '#94704a'];
  for (let y = 0; y < 10; y++) {
    const hw = y < 4 ? 14.5 : 14.5 - (y - 3) * 0.4;
    for (let x = 0; x < 32; x++) {
      const dx = x - 15.5; if (Math.abs(dx) > hw) continue;
      let c;
      if (y < 3) { const d = Math.hypot(dx / 14.5, (y - 1) / 1.6); c = d < 0.25 ? '#8a5e30' : (Math.floor(d * 6) % 2 ? '#c9a06a' : '#b88a52'); if (d > 0.9) c = '#5e3e28'; }
      else { const u = (dx + hw) / (2 * hw); c = bark[u < 0.12 ? 3 : u < 0.3 ? 4 : u < 0.6 ? 2 : u < 0.85 ? 1 : 0]; if (r() < 0.12) c = '#3a2418'; }
      pb.set(x, y, c);
    }
  }
  pb.outline('#2a1810'); return pb.canvas();
}
function rootsBase() {
  // base del tronco: si allarga in radici che entrano nel terreno, con ciuffi d'erba
  const pb = new PB(32, 10), bark = ['#4a3020', '#5e3e28', '#6e4a30', '#7d5838'];
  for (let y = 1; y < 10; y++) {
    const hw = 12 + Math.round(Math.pow(y / 9, 2) * 4);
    for (let x = 16 - hw; x < 16 + hw; x++) { const u = (x - 16 + hw) / (2 * hw); pb.set(x, y, bark[u < 0.2 ? 3 : u < 0.5 ? 2 : u < 0.8 ? 1 : 0]); }
  }
  for (const [rx, dir] of [[3, -1], [8, -1], [23, 1], [28, 1]]) for (let k = 0; k < 4; k++) { pb.set(rx + dir * k, 6 + Math.floor(k / 2), '#5e3e28'); pb.set(rx + dir * k, 7 + Math.floor(k / 2), '#4a3020'); }
  for (let x = 9; x < 23; x += 4) for (let y = 2; y < 8; y++) pb.set(x, y, '#3a2418');
  pb.outline('#2a1810');
  for (let x = 0; x < 32; x += 3) { pb.set(x, 9, '#3f8a35'); pb.set(x + 1, 8, '#5aa045'); }
  return pb.canvas();
}

// ---------------------------------------------------------------------
// Giorno e notte
// ---------------------------------------------------------------------
export const DAY_SEC = 150;
export let dayClock = 12, night = 0, dusk = 0;
let luciPrima = false;
export function updateDay() {
  dayClock += STEP;
  const t = (dayClock % DAY_SEC) / DAY_SEC, sm = v => v * v * (3 - 2 * v);
  night = t < 0.5 ? 0 : t < 0.6 ? sm((t - 0.5) / 0.1) : t < 0.9 ? 1 : 1 - sm((t - 0.9) / 0.1);
  dusk = Math.max(0, 1 - Math.abs(t - 0.55) / 0.07) + Math.max(0, 1 - Math.abs(t - 0.95) / 0.07);
  // allo stadio la partita si gioca sempre di sera, con i riflettori accesi
  const e = sm(zoneFade), ev = (zone === 'stadio' ? e : 0) + (prevZone === 'stadio' && zone !== 'stadio' ? 1 - e : 0);
  if (ev > 0) { night = night + (0.85 - night) * ev; dusk = dusk + (0.35 - dusk) * ev; }
  const luciOra = luciServono();
  if (luciOra && !luciPrima) scheduleSceneWork();
  luciPrima = luciOra;
}
// riflettori dello stadio: si sommano sopra il livello già scurito
// faro dello stadio disegnato una volta sola (alone + cono di luce), poi riusato
let FLOOD;
export function drawStadiumGlow(off, a) {
  const L = 800, s0 = Math.floor(-(((off % L) + L) % L)), t = performance.now() / 1000;
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let base = s0; base < W; base += L) for (let i = 0; i < L; i += 200) {
    const lx = base + i + 61; if (lx < -90 || lx > W + 90) continue;
    g.globalAlpha = a; g.drawImage(FLOOD, lx - 70, -29); g.globalAlpha = 1;
  }
  g.fillStyle = `rgba(150,230,120,${(0.16 * a).toFixed(3)})`; g.fillRect(0, 200, W, GY - 200);
  // flash dei telefoni e torce tra i tifosi
  for (let k = 0; k < 14; k++) {
    const ph = Math.sin(t * (1.3 + k * 0.17) + k * 4.1); if (ph < 0.82) continue;
    const fx = Math.round(((k * 53 - off * 1) % W + W) % W), fy = 46 + ((k * 37) % 130);
    g.fillStyle = k % 5 === 0 ? `rgba(255,90,40,${a.toFixed(3)})` : `rgba(255,255,255,${a.toFixed(3)})`; g.fillRect(fx, fy, 2, 2);
  }
  g.restore();
}

// Variabili di questo modulo che altri moduli devono poter assegnare (un import non si può riassegnare):
export const assegnaRouteIdx = (v) => (routeIdx = v);
export const assegnaZone = (v) => (zone = v);
export const assegnaPrevZone = (v) => (prevZone = v);
export const assegnaZoneFade = (v) => (zoneFade = v);
export const assegnaDayClock = (v) => (dayClock = v);

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaLuciEGiornoNotte() {
  for (const k in ZONES) {
    const z = ZONES[k]; if (z.out < 0.5) continue;
    for (const l of z.layers) { const src = l.img || (l.imgs && l.imgs[l.frames ? 0 : 1]); if (src) { l.lightsSrc = src; l.lights = null; } }
  }
  GROUNDS = {
    pav: GROUND,
    // ghiaia del cortile del casolare
    ghiaia: groundTile(() => {
      P(0, 0, 32, 36, '#cdbf9f'); P(0, 0, 32, 1, '#8a7a5a'); P(0, 1, 32, 1, '#e2d6b8');
      for (let i = 0; i < 90; i++) P((i * 13 + (i >> 3) * 5) % 32, 2 + (i * 7) % 34, 1 + (i % 3 === 0), 1, ['#b8a888', '#e6dcc4', '#a89878', '#d8ccb0'][i % 4]);
      for (let y = 26; y < 36; y++) { X.fillStyle = `rgba(60,48,30,${((y - 26) / 10) * 0.25})`; X.fillRect(0, y, 32, 1); }
    }),
    // pavimento lucido della galleria: marmo chiaro con la fascia di marmo rosso
    galleria: groundTile(() => {
      P(0, 0, 32, 36, '#e6dcc8'); P(0, 0, 32, 1, '#a89478'); P(0, 1, 32, 1, '#f6f0e4');
      P(0, 10, 32, 12, '#a8584a'); P(0, 10, 32, 1, '#c27a6a'); for (let i = 0; i < 6; i++) P((i * 11) % 32, 12 + (i * 5) % 9, 5, 1, '#c88a7a');
      for (let i = 0; i < 5; i++) P((i * 9) % 32, 4 + (i % 3) * 2, 6, 1, '#f2ece0'); for (let i = 0; i < 4; i++) P((i * 13) % 32, 25 + (i * 3) % 9, 7, 1, '#d8ccb6');
      P(15, 1, 1, 9, '#d4c8b2'); P(15, 22, 1, 14, '#d4c8b2');
    }),
    // sampietrini del centro storico: cubetti di porfido grigio-rosato, file sfalsate e fughe scure
    sanpietrini: groundTile(() => {
      P(0, 0, 32, 36, '#4a4440'); P(0, 0, 32, 1, '#3a2f28'); P(0, 1, 32, 3, '#cfc6b6'); P(0, 3, 32, 1, '#a89e8c');
      const C = ['#8f8780', '#9a918a', '#857c76', '#a39a90', '#7d756f', '#948a7f', '#a8907e', '#8a7a70'];
      let k = 0;
      for (let y = 5, r = 0; y < 36; y += 4, r++) {
        for (let x = (r % 2) * 2 - 2; x < 32; x += 4) {
          const c = C[(k++ * 5 + r * 3) % C.length];
          P(x, y, 3, 3, c); P(x, y, 3, 1, shadeC(c, 0.12)); P(x + 2, y + 1, 1, 2, shadeC(c, -0.12));
        }
      }
      for (let y = 26; y < 36; y++) { X.fillStyle = `rgba(30,24,20,${((y - 26) / 10) * 0.3})`; X.fillRect(0, y, 32, 1); }
    }),
    erba: groundTile(() => {
      P(0, 0, 32, 36, '#4aa845'); P(0, 0, 32, 1, '#2f7a2a'); P(0, 1, 32, 1, '#6ccf5a');
      for (let y = 2; y < 36; y += 8) P(0, y + 4, 32, 4, '#3f9a3a');
      for (let i = 0; i < 32; i += 3) P(i, 2 + (i * 7) % 5, 1, 2, '#2f7a2a');
      P(0, 34, 32, 2, '#2f6a2a');
    }),
    marmo: groundTile(() => {
      P(0, 0, 32, 1, '#4e3d31'); P(0, 1, 32, 2, '#efe5d2');
      for (let y = 3; y < 36; y += 8) for (let x = 0; x < 32; x += 8) P(x, y, 8, 8, ((x + y + 5) / 8) % 2 ? '#e9e1d2' : '#b5574a');
      for (let y = 20; y < 36; y++) { X.fillStyle = `rgba(55,38,26,${((y - 20) / 16) * 0.35})`; X.fillRect(0, y, 32, 1); }
    }),
    resina: groundTile(() => {
      P(0, 0, 32, 36, '#d6d8d9'); P(0, 0, 32, 1, '#7d8285'); P(0, 1, 32, 1, '#f2f3f4');
      P(0, 12, 32, 1, '#c3c6c8'); P(4, 6, 10, 1, '#eceeef'); P(20, 20, 8, 1, '#eceeef'); P(0, 30, 32, 6, '#bfc2c4');
    }),
    banchina: groundTile(() => {
      P(0, 0, 32, 36, '#a9aaa6'); P(0, 0, 32, 1, '#5a5a56'); P(0, 1, 32, 3, '#ffd21f');
      for (let x = 1; x < 32; x += 3) for (let y = 6; y < 12; y += 3) P(x, y, 1, 1, '#c9cac6');
      P(15, 12, 1, 24, '#8a8b87'); P(0, 24, 32, 1, '#8a8b87'); P(0, 32, 32, 4, '#7d7e7a');
    }),
    tetto: groundTile(() => {
      P(0, 0, 32, 36, '#c96a45'); P(0, 0, 32, 1, '#6e2c1b');
      for (let y = 1; y < 36; y += 5) { P(0, y + 4, 32, 1, '#9a4228'); for (let x = (y % 2) * 2; x < 32; x += 4) { P(x, y, 3, 4, '#d27a52'); P(x + 3, y, 1, 4, '#a84a2c'); } }
      for (let y = 24; y < 36; y++) { X.fillStyle = `rgba(60,20,10,${((y - 24) / 12) * 0.3})`; X.fillRect(0, y, 32, 1); }
    }),
    asfalto: groundTile(() => {
      P(0, 0, 32, 36, '#4a4d52'); for (let i = 0; i < 40; i++) P((i * 13) % 32, 5 + (i * 7) % 30, 1, 1, i % 2 ? '#5a5d62' : '#3c3f44');
      for (let x = 0; x < 32; x += 16) { P(x, 0, 8, 4, '#f5c400'); P(x + 8, 0, 8, 4, '#1f4fa8'); }
      P(0, 4, 32, 1, '#2a2c30'); P(0, 14, 32, 1, '#e8e8e8'); P(0, 32, 32, 4, '#3a3d42');
    }),
    strada: groundTile(() => {
      P(0, 0, 32, 36, '#4a4d52'); for (let i = 0; i < 40; i++) P((i * 13) % 32, 5 + (i * 7) % 30, 1, 1, i % 2 ? '#5a5d62' : '#3c3f44');
      P(0, 0, 32, 4, '#b8b4aa'); P(0, 0, 32, 1, '#d8d4ca'); P(0, 4, 32, 1, '#2a2c30');
      P(0, 16, 14, 2, '#e8e8e8'); P(0, 32, 32, 4, '#3a3d42');
    }),
    cotto: groundTile(() => {
      P(0, 0, 32, 36, '#8a4a2a'); P(0, 0, 32, 2, '#5a2e1a');
      for (let y = 2; y < 36; y += 8) { P(0, y, 32, 1, '#5a2e1a'); for (let x = (y % 16 === 2) ? 0 : 8; x < 32; x += 16) P(x, y, 1, 8, '#5a2e1a'); P(((y * 7) % 28) + 2, y + 3, 3, 2, '#9a5a36'); }
    }),
    disco: groundTile(() => {
      P(0, 0, 32, 36, '#141018'); P(0, 0, 32, 2, '#2a2234');
      for (let y = 2; y < 36; y += 8) for (let x = ((y >> 3) % 2) * 8; x < 32; x += 16) P(x, y, 7, 7, ['#2a1a3a', '#1a2a3a', '#3a1a2a'][(x + y) % 3]);
    }),
    legno: groundTile(() => {
      P(0, 0, 32, 36, '#8a1a1a'); P(0, 0, 32, 3, '#e2bf62'); P(0, 3, 32, 1, '#a8842e');
      for (let y = 6; y < 36; y += 6) { P(0, y, 32, 1, '#6a1010'); for (let x = (y % 12) ? 4 : 12; x < 32; x += 16) P(x, y + 2, 2, 2, '#a02828'); }
    })
  };
  TOUR_COLONNE = FC.config.tourColonne;
  (function calibraPercorso() {
    for (const k in ZONES) for (const l of ZONES[k].layers) l.p0 = l.p0 || l.p;
    const span = k => { const [a, b] = zSpan(k); return b - a; };
    const totale = c => ROUTE.reduce((t, k, i) => t + (span(k) - (i === 0 ? VISTA_DX - VISTA_SX : 0)) / Math.min(P_MAX, zMain(k).p0 * c), 0);
    const target = 182 + (TOUR_COLONNE - 1) * SPACING + 20;   // l'ultima colonna passa proprio alla fine dell'Autodromo
    let a = 0.3, b = 8;
    for (let i = 0; i < 60; i++) { const c = (a + b) / 2; if (totale(c) > target) a = c; else b = c; }
    const c = (a + b) / 2;
    for (const k in ZONES) {
      const z = ZONES[k], m = zMain(k), p = Math.min(P_MAX, m.p0 * c), r = p / m.p0;
      z.rk = r;
      for (const l of z.layers) l.p = l === m ? p : l.p0 > m.p0 ? Math.max(Math.min(p + 0.06, 0.98), Math.min(0.97, l.p0 * r)) : Math.min(p - 0.04, l.p0 * r);
    }
  })();
  // Le transizioni sono sincronizzate con le colonne del gameplay.
  // La linea di cambio scena attraversa il canarino quando passa il relativo ostacolo.
  (function allineaSceneAlleColonne() {
    const n = ROUTE.length, minimo = 2, distribuibili = TOUR_COLONNE - minimo * n;
    const pesi = ROUTE.map((k, i) => {
      const [a, b] = zSpan(k);
      return Math.max(1, (b - a - (i === 0 ? VISTA_DX - VISTA_SX : 0)) / zMain(k).p);
    });
    const somma = pesi.reduce((a, b) => a + b, 0);
    const quote = pesi.map(w => w / somma * distribuibili);
    const extra = quote.map(Math.floor);
    let mancanti = distribuibili - extra.reduce((a, b) => a + b, 0);
    const ordine = quote.map((q, i) => [q - extra[i], i]).sort((a, b) => b[0] - a[0]);
    for (let j = 0; j < mancanti; j++) extra[ordine[j][1]]++;
    const colonnePerScena = extra.map(v => v + minimo);
    let cumulative = 0, triggerPrecedente = 0;
    const primoPassaggio = W + 40 - (54 - 16); // bordo della prima colonna quando supera il canarino
    for (let i = 0; i < n; i++) {
      cumulative += colonnePerScena[i];
      const prossima = ROUTE[(i + 1) % n];
      const passaggioColonna = primoPassaggio + (cumulative - 1) * SPACING;
      const anticipo = (VISTA_DX - 54) / zMain(prossima).p;
      const trigger = passaggioColonna - anticipo;
      const durata = trigger - triggerPrecedente;
      const z = ZONES[ROUTE[i]], m = zMain(ROUTE[i]), [inizio] = zSpan(ROUTE[i]);
      // Fine immagine scelta affinché la linea dura coincida con il passaggio della colonna.
      z.endOff = inizio + m.p * durata + (i === 0 ? VISTA_DX - VISTA_SX : 0);
      z.colonnePercorso = colonnePerScena[i]; z.colonnaFine = cumulative;
      triggerPrecedente = trigger;
    }
  })();
  zone = ROUTE[routeIdx],
  prevZone = zone;
  scheduleSceneWork();
  { const bark = barkTex(77), roots = rootsBase(), cap = trunkCap(91); for (let sIdx = 0; sIdx < 4; sIdx++) STYLES['albero' + sIdx] = { shaft: bark, cap, base: roots }; }
  FLOOD = (() => { const [c, x] = mk(140, GY + 29), cx = 70;
    const halo = x.createRadialGradient(cx, 34, 1, cx, 34, 34); halo.addColorStop(0, 'rgba(255,250,215,0.9)'); halo.addColorStop(1, 'rgba(255,250,215,0)'); x.fillStyle = halo; x.fillRect(cx - 34, 0, 68, 68);
    const cone = x.createLinearGradient(0, 39, 0, GY + 29); cone.addColorStop(0, 'rgba(255,248,210,0.22)'); cone.addColorStop(1, 'rgba(255,248,210,0.05)');
    x.fillStyle = cone; x.beginPath(); x.moveTo(cx - 7, 39); x.lineTo(cx + 7, 39); x.lineTo(cx + 70, GY + 29); x.lineTo(cx - 70, GY + 29); x.closePath(); x.fill();
    x.fillStyle = 'rgba(255,255,240,1)'; x.fillRect(cx - 7, 29, 14, 10); return c; })();
}
