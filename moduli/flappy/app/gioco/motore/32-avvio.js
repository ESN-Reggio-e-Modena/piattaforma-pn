// Ritorno dal pannello admin, ripresa della partita e avvio del ciclo di gioco.

import { obstacleRng, STEP, zoneName } from "./00-fondamenta.js";
import {
  assegnaBikes, assegnaBikeTimer, assegnaCars, assegnaCarTimer, assegnaDogs, assegnaDogTimer, assegnaFolk,
  assegnaFolkTimer, assegnaMotos, assegnaMotoTimer, assegnaParked, assegnaParkGap, assegnaParts, assegnaPrevSeason,
  assegnaSeasonClock, assegnaSeasonFade, assegnaSeasonIdx, assegnaWeatherClock, assegnaWeatherKey, F1_CARS, parts,
  prevSeason, renderObstacle, seasonFade, seasonIdx, STREET_CARS, WEATHER, weatherClock, weatherKey, wx,
} from "./01-veicoli-e-meteo.js";
import { LAZY, MARKS, RS } from "./03-sfondo-teatro-e-terreno.js";
import { RSB } from "./04-rasterizzazione-e-duomo.js";
import { Z } from "./05-scene-palazzina-e-museo.js";
import { aloneColonna } from "./08-scene-gallucci-taglio-e-ferrari.js";
import { ensureF1Cars, ensureStreetCars } from "./09-museo-ferrari-auto-3d.js";
import { assegnaMapSelected, mapSelected, ROUTE, ZONES } from "./20-musei-e-via-battisti.js";
import {
  assegnaDayClock, assegnaPrevZone, assegnaRouteIdx, assegnaZone, assegnaZoneFade, DAY_SEC, dayClock, JOBT, MEMT,
  prevZone, routeIdx, scheduleSceneWork, VISTA_DX, zMain, zonaIniziale, zone, zoneFade, zSpan, ZX0,
} from "./21-luci-e-giorno-notte.js";
import { assegnaCLIMB_X0 } from "./22-disegno-zone.js";
import {
  actPlay, adminBootReady, adminPratica, assegnaAdminBootReady, assegnaAdminPratica, assegnaBest, assegnaBgX,
  assegnaCloudX, assegnaFallSfx, assegnaFlash, assegnaGroundX, assegnaHearts, assegnaLabel, assegnaLabelT,
  assegnaLastScore, assegnaMapReturnState, assegnaNewBest, assegnaObs, assegnaPartitaRipristinata,
  assegnaPendingAdminTeleport, assegnaRescue, assegnaScore, assegnaScorePop, assegnaShake, assegnaSpeed, assegnaSt,
  assegnaState, best, bgX, bird, cloudX, fallSfx, flash, groundX, hearts, isAdmin, label, labelT, lastScore,
  mapReturnState, newBest, newRun, obs, partitaRipristinata, pendingAdminTeleport, rescue, score, scorePop, setState,
  shake, speed, st, state, tm, update,
} from "./25-stato-e-regole.js";
import { INTRO, render } from "./27-schermate.js";
import {
  aggiornaDisponibilita, assegnaAvailabilityCheck, assegnaCorsa, assegnaDaRiprovare, assegnaPendingSave,
  assegnaUltimoLavoro, availabilityCheck, corsa, daRiprovare, pendingSave, ultimoLavoro,
} from "./28-rete-e-notifiche.js";
import { MAPV } from "./29-piantina.js";
import { primary } from "./31-comandi-e-dimensioni.js";

// ---------------------------------------------------------------------
// Ritorno dal pannello admin: ripristina la partita senza azzerare il percorso.
// ---------------------------------------------------------------------

const FC_RESUME_KEY = 'fc_game_resume_v1';
function leggiTeletrasportoAdmin() {
  try {
    const target = sessionStorage.getItem('fc_teleport_target');
    if (target && ZONES[target] && ROUTE.includes(target)) assegnaPendingAdminTeleport(target);
  } catch (e) {}
}
function applicaTeletrasportoAdmin(target) {
  if (!isAdmin || !ZONES[target] || !ROUTE.includes(target)) return false;
  assegnaRouteIdx(ROUTE.indexOf(target));
  assegnaZone(target); assegnaPrevZone(target); assegnaZoneFade(1); assegnaCLIMB_X0(null);
  assegnaBgX(0); assegnaGroundX(0); assegnaCloudX(0);
  for (const k in ZX0) delete ZX0[k];
  for (const k of Object.keys(ZONES)) delete ZONES[k].dist;
  zonaIniziale();
  assegnaObs([]); assegnaSpeed(FC.fisica.velocita(score));
  bird.x = 54; bird.y = 150; bird.vy = 0; bird.rot = 0; bird.anim = 0;
  assegnaHearts([]); assegnaRescue(null); assegnaFlash(0); assegnaShake(0); assegnaScorePop(0);
  assegnaCars([]); assegnaParked([]); assegnaMotos([]); assegnaBikes([]); assegnaFolk([]); assegnaDogs([]);
  assegnaCarTimer(0.2); assegnaMotoTimer(0.8); assegnaBikeTimer(1.2); assegnaParkGap(0); assegnaDogTimer(1.2); assegnaFolkTimer(0);
  MARKS.forEach(m => { m.shown = false; });
  assegnaAdminPratica(true); assegnaNewBest(false);
  setState('play');
  assegnaLabel(zoneName(target)); assegnaLabelT(2.8);
  return true;
}
export function completaTeletrasportoAdmin() {
  if (!adminBootReady || !isAdmin) return false;
  leggiTeletrasportoAdmin();
  if (!pendingAdminTeleport) return false;
  const target = pendingAdminTeleport;
  assegnaPendingAdminTeleport(null);
  try { sessionStorage.removeItem('fc_teleport_target'); } catch (e) {}
  if (!partitaRipristinata) newRun();
  return applicaTeletrasportoAdmin(target);
}
function riprendiPartitaSalvata() {
  let saved = null;
  try {
    saved = JSON.parse(sessionStorage.getItem(FC_RESUME_KEY) || 'null');
  } catch (e) {}
  if (!saved || saved.version !== 1 || !saved.savedAt || Date.now() - saved.savedAt > 6 * 60 * 60 * 1000) {
    try { sessionStorage.removeItem(FC_RESUME_KEY); sessionStorage.removeItem('fc_game_return'); } catch (e) {}
    return false;
  }
  try {
    assegnaPartitaRipristinata(true);
    assegnaScore(Number(saved.score) || 0); assegnaBest(Number(saved.best) || 0);
    assegnaNewBest(!!saved.newBest); assegnaLastScore(Number(saved.lastScore) || 0);
    Object.assign(bird, saved.bird || {});
    assegnaSpeed(Number(saved.speed) || FC.fisica.velocita(0));
    assegnaBgX(Number(saved.bgX) || 0); assegnaGroundX(Number(saved.groundX) || 0); assegnaCloudX(Number(saved.cloudX) || 0);
    assegnaFlash(Number(saved.flash) || 0); assegnaShake(Number(saved.shake) || 0);
    assegnaScorePop(Number(saved.scorePop) || 0); assegnaFallSfx(!!saved.fallSfx);
    assegnaLabel(String(saved.label || '')); assegnaLabelT(Number(saved.labelT) || 0);
    if (Number.isFinite(saved.obstacleRngState)) obstacleRng.setState(saved.obstacleRngState);
    assegnaRouteIdx(Math.max(0, Math.min(ROUTE.length - 1, Number(saved.routeIdx) || 0)));
    assegnaZone(ZONES[saved.zone] ? saved.zone : ROUTE[routeIdx]);
    assegnaPrevZone(ZONES[saved.prevZone] ? saved.prevZone : zone);
    assegnaZoneFade(Math.max(0, Math.min(1, Number(saved.zoneFade) || 0)));
    for (const k in ZX0) delete ZX0[k];
    Object.assign(ZX0, saved.ZX0 || {});
    for (const k of Object.keys(ZONES)) {
      if (saved.zoneDistances && Object.prototype.hasOwnProperty.call(saved.zoneDistances, k)) ZONES[k].dist = saved.zoneDistances[k];
      else delete ZONES[k].dist;
    }
    MARKS.forEach((m, i) => { m.shown = !!(saved.marks && saved.marks[i]); });
    assegnaObs(Array.isArray(saved.obs) ? saved.obs.map(o => { const item = { ...o, dx: 0 }; renderObstacle(item); aloneColonna(item); return item; }) : []);
    assegnaHearts(Array.isArray(saved.hearts) ? saved.hearts : []);
    assegnaRescue(saved.rescue || null);
    assegnaCorsa(saved.corsa || null);
    assegnaUltimoLavoro(saved.ultimoLavoro || null);
    assegnaPendingSave(saved.pendingSave || null);
    assegnaDaRiprovare(saved.daRiprovare || null);
    assegnaAdminPratica(!!saved.adminPratica);
    assegnaSeasonIdx(Number.isFinite(saved.seasonIdx) ? saved.seasonIdx : seasonIdx);
    assegnaPrevSeason(Number.isFinite(saved.prevSeason) ? saved.prevSeason : prevSeason);
    assegnaSeasonFade(Number.isFinite(saved.seasonFade) ? saved.seasonFade : seasonFade);
    assegnaDayClock(Number.isFinite(saved.dayClock) ? saved.dayClock : dayClock);
    if (typeof saved.weatherKey === 'string' && WEATHER[saved.weatherKey]) assegnaWeatherKey(saved.weatherKey);
    if (Number.isFinite(saved.weatherClock)) assegnaWeatherClock(saved.weatherClock);
    if (saved.wx && typeof saved.wx === 'object') Object.assign(wx, saved.wx);
    assegnaParts(Array.isArray(saved.parts) ? saved.parts : parts);
    assegnaMapReturnState(saved.mapReturnState || { state: 'menu', st: 0 });
    assegnaMapSelected(Number.isFinite(saved.mapSelected) ? saved.mapSelected : -1);
    if (saved.mapView && typeof MAPV === 'object') Object.assign(MAPV, saved.mapView);
    const resumeState = ['menu','rank','howto','map','ready','play','dying','countdown','paused','over','timeup','locked'].includes(saved.state) ? saved.state : 'menu';
    assegnaState('menu');
    setState(resumeState);
    assegnaSt(Math.max(0, Number(saved.st) || 0));
    assegnaMapReturnState(saved.mapReturnState || { state: 'menu', st: 0 });
    try { sessionStorage.removeItem(FC_RESUME_KEY); sessionStorage.removeItem('fc_game_return'); } catch (e) {}
    return true;
  } catch (e) {
    try { sessionStorage.removeItem(FC_RESUME_KEY); sessionStorage.removeItem('fc_game_return'); } catch (_) {}
    return false;
  }
}
let acc = 0, last, lastRender = 0, rafDt = 16.7;
function loop(now) {
  requestAnimationFrame(loop);
  if (now - availabilityCheck > 3000) { assegnaAvailabilityCheck(now); aggiornaDisponibilita(); }
  const dtMs = now - last; last = now;
  if (dtMs > 0 && dtMs < 50) rafDt += (dtMs - rafDt) * 0.15;
  let dt = dtMs / 1000;
  if (dt > 0.25) dt = 0.25;
  if (dt < 0) dt = 0;
  acc += dt;
  let n = 0;
  while (acc >= STEP && n < 12) { update(); acc -= STEP; n++; }
  if (n === 12) acc = 0;
  // Cap a 60 fps senza scartare frame sui 60 Hz e senza judder sui display a frequenza più alta.
  if (!INTRO.fatto && now - lastRender < 14.5) return;
  if (n === 0 && INTRO.fatto && (now - lastRender < 11.5 || (rafDt < 14 && now - lastRender < 32))) return;
  lastRender = now;
  render();
}

// Variabili di questo modulo che altri moduli devono poter assegnare (un import non si può riassegnare):
export const assegnaLast = (v) => (last = v);
export const assegnaAcc = (v) => (acc = v);

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaAvvio() {
  window.addEventListener('pageshow', e => {
    if (e.persisted) {
      try { sessionStorage.removeItem(FC_RESUME_KEY); sessionStorage.removeItem('fc_game_return'); } catch (err) {}
    }
    leggiTeletrasportoAdmin();
    completaTeletrasportoAdmin();
  });
  // ---------------------------------------------------------------------
  // Avvio
  // ---------------------------------------------------------------------
  assegnaPartitaRipristinata(riprendiPartitaSalvata());
  if (partitaRipristinata) INTRO.fatto = true;   // si torna in una partita: niente schermata iniziale
  if (!partitaRipristinata) setState(tm.mode === 'locked' ? 'locked' : 'menu');
  assegnaAdminBootReady(true);
  leggiTeletrasportoAdmin();
  completaTeletrasportoAdmin();
  last = performance.now();
  requestAnimationFrame(loop);
  // Solo per i test automatici (indirizzo con #debug)
  if (FC.debug && location.hash.indexOf('debug') >= 0) {   // solo in locale (emulatori): in produzione FC.debug è falso
    window.__cn = {
      get state() { return state; },
      get bird() { return { ...bird }; },
      get obs() { return obs.map(o => ({ x: o.x, t: o.t, b: o.b })); },
      get score() { return score; },
      tap: () => primary(),
      strip: n => RS(Array.isArray(Z[n]) ? Z[n][1] : Z[n]).toDataURL(), cars: () => { ensureStreetCars(); ensureF1Cars(); return STREET_CARS.concat(F1_CARS).map(c => c.img.toDataURL()); }, advance: () => { ZONES[zone].dist = 1; }, toEnd: () => { const z = ZONES[zone]; delete z.dist; ZX0[zone] = bgX - (zSpan(zone)[1] - VISTA_DX - 2) / zMain(zone).p; }, setZone: k => { assegnaPrevZone(k); assegnaZone(k); assegnaZoneFade(1); ZX0[k] = bgX; assegnaRouteIdx(ROUTE.indexOf(k)); ZONES[k].dist = 1e9; scheduleSceneWork(); }, setTime: t => { assegnaDayClock(t * DAY_SEC); scheduleSceneWork(); },
      setWeather: (si, k) => { assegnaSeasonIdx(si); assegnaPrevSeason(si); assegnaSeasonFade(1); assegnaWeatherKey(k); for (const q in wx) wx[q] = WEATHER[k][q]; assegnaSeasonClock(0); assegnaWeatherClock(999); scheduleSceneWork(); },
      play: () => actPlay(),
      memt: () => MEMT.slice(), jobt: () => JOBT.slice(), builds: () => RSB.n,
      mem: () => { let n = 0, px = 0; for (const s2 of LAZY) if (s2.c) { n++; px += s2.c.width * s2.c.height; } let lg = 0; for (const k in ZONES) for (const l of ZONES[k].layers) if (l.lights) lg++; return [LAZY.length, n, Math.round(px * 4 / 1e6) + 'MB', 'luci ' + lg]; }
    };
  }
}
