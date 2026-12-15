// Disegno a livelli: zone, strati, nebbia e piastrelle del terreno.

import { assegnaX, g, GY, H, mk, W, X, zoomG } from "./00-fondamenta.js";
import { prevSeason, seasonFade, seasonIdx, tileFade, wx } from "./01-veicoli-e-meteo.js";
import { FAR, FAR_SNOW } from "./03-sfondo-teatro-e-terreno.js";
import { bigTower } from "./05-scene-palazzina-e-museo.js";
import { bigTrain, drawBigTrain } from "./10-stazione-e-circuito.js";
import { ZONES } from "./20-musei-e-via-battisti.js";
import {
  dusk, GROUNDS, layerLights, night, prevZone, seamX, VISTA_DX, zMain, zone, zoneFade, zSpan, ZX0,
} from "./21-luci-e-giorno-notte.js";
import { bgX, groundX } from "./25-stato-e-regole.js";
import { tile } from "./26-elementi-grafici.js";

// ---------------------------------------------------------------------
// Disegno a livelli
// ---------------------------------------------------------------------
let S1, s1, S2, s2;
let PASS_TARGET = null;
function tintLayer(ctx, out, x0 = 0, x1 = W) {
  const n = night * (0.2 + 0.8 * out), du = dusk > 0.01 && out > 0.3 ? dusk * 0.14 * out : 0, dk = wx.dark > 0.01 && out > 0.05 ? wx.dark * 0.5 * out : 0;
  const w = Math.max(0, x1 - x0);
  if (!w || (n <= 0.01 && du <= 0.005 && dk <= 0.005)) return;
  ctx.globalCompositeOperation = 'source-atop';
  if (n > 0.01) { ctx.fillStyle = `rgba(12,18,56,${(n * 0.6).toFixed(3)})`; ctx.fillRect(x0, 0, w, H); }
  if (du > 0.005) { ctx.fillStyle = `rgba(255,140,80,${du.toFixed(3)})`; ctx.fillRect(x0, 0, w, H); }
  if (dk > 0.005) { ctx.fillStyle = `rgba(40,48,66,${dk.toFixed(3)})`; ctx.fillRect(x0, 0, w, H); }
  ctx.globalCompositeOperation = 'source-over';
}
let PASS_DY = 0;
const TOWER_CLIMB = 640, PG_CLIMB = 340;   // salita da Piazza Grande ai tetti: si risale tutta la Ghirlandina
let PASS_MASK = null;   // durante il passaggio: { x: confine, side: -1 luogo vecchio, +1 luogo nuovo }
// Confine nette: niente sfumatura tra i luoghi. Il bordo scorre fino al canarino
// ed è sincronizzato con il passaggio delle colonne del gameplay.
const SCENE_FEATHER = 56; // fascia di fusione in pixel: elimina il taglio netto senza appesantire il frame
export function pass(draw, alpha, out, lights, flat) {
  const m = PASS_MASK, feather = m ? SCENE_FEATHER : 0, pt = PASS_TARGET;
  const x0 = pt ? pt.x0 : (m ? (m.side > 0 ? Math.max(0, Math.floor(m.x - feather)) : 0) : 0);
  const x1 = pt ? pt.x1 : (m ? (m.side > 0 ? W : Math.min(W, Math.ceil(m.x + feather))) : W);
  if (x1 <= x0) return;
  const ln = night * (0.3 + 0.7 * out);
  const haLuci = ln > 0.02 && lights.some(([img]) => !!img);
  const haTinta = night * (0.2 + 0.8 * out) > 0.01 || (dusk > 0.01 && out > 0.3) || (wx.dark > 0.01 && out > 0.05);
  // Di giorno (o dentro il buffer unico di transizione S2) disegna subito sul target evitando passaggi extra su S1.
  if (!m && (pt || alpha >= 0.999) && !haTinta && !haLuci) {
    const dest = pt ? pt.x : g;
    assegnaX(dest); dest.save(); if (!pt && !flat) zoomG();
    if (pt) { dest.beginPath(); dest.rect(x0, 0, x1 - x0, H); dest.clip(); }
    if (PASS_DY) dest.translate(0, PASS_DY);
    draw();
    dest.restore();
    return;
  }
  assegnaX(s1);
  s1.clearRect(x0, 0, x1 - x0, H);
  X.save();
  X.beginPath(); X.rect(x0, 0, x1 - x0, H); X.clip();
  X.translate(0, PASS_DY); draw(); X.restore();
  tintLayer(s1, out, x0, x1);

  // Anche le luci delle finestre passano attraverso la stessa maschera,
  // evitando che lampade e riflessi saltino bruscamente da un lato all'altro.
  if (haLuci) {
    assegnaX(s1); X.save();
    X.beginPath(); X.rect(x0, 0, x1 - x0, H); X.clip();
    for (const [img, off] of lights) {
      if (!img) continue;
      X.globalAlpha = ln; tile(img, off, Math.round(PASS_DY));
    }
    X.globalAlpha = 1; X.restore();
  }

  if (m) {
    assegnaX(s1); X.save();
    X.globalCompositeOperation = 'destination-in';
    const grad = X.createLinearGradient(m.x - feather, 0, m.x + feather, 0);
    if (m.side < 0) {
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
    } else {
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(1, 'rgba(255,255,255,1)');
    }
    X.fillStyle = grad; X.fillRect(0, 0, W, H);
    X.restore();
  }

  const dest = pt ? pt.x : g;
  assegnaX(dest); dest.save(); if (!pt && !flat) zoomG();
  dest.globalAlpha = pt ? 1 : alpha;
  dest.drawImage(S1, x0, 0, x1 - x0, H, x0, 0, x1 - x0, H);
  dest.globalAlpha = 1; dest.restore();
}
let CLIMB_X0 = null;   // durante la salita la piazza quasi si ferma, così la Ghirlandina resta in vista fino alla punta
function zoneBx(k) {
  if (ZX0[k] === undefined) return bgX;
  if (k === prevZone && k !== zone && zoneFade < 1) return ZX0[k] + (zSpan(k)[1] - seamX()) / zMain(k).p;
  if (k === zone && !ZONES[k].dist) return Math.min(bgX, ZX0[k] + (zSpan(k)[1] - VISTA_DX) / zMain(k).p);
  return bgX;
}
function layerOff(k, p) { return (zoneBx(k) - (ZX0[k] ?? bgX)) * p; }
export function drawZone(k, alpha, side = 0) {
  const z = ZONES[k], out = z.out * (z.nightK || 1);
  const seam = seamX(), feather = SCENE_FEATHER;
  const tx0 = side ? (side > 0 ? Math.max(0, Math.floor(seam - feather)) : 0) : 0;
  const tx1 = side ? (side > 0 ? W : Math.min(W, Math.ceil(seam + feather))) : W;
  if (side && tx1 <= tx0) return;
  PASS_MASK = null;
  const dl = (ZONES[zone].level || 0) - (ZONES[prevZone].level || 0);
  PASS_DY = 0;
  const climb = (zone === 'tetti' && prevZone === 'piazza') || (zone === 'piazza' && prevZone === 'tetti');
  if (!(climb && zoneFade < 1)) CLIMB_X0 = null;
  if (climb && zoneFade < 1) {
    if (CLIMB_X0 === null) CLIMB_X0 = bgX;
    // salita ai tetti in due tempi: prima si risale la Ghirlandina (la piazza scende e la torre scorre fino alla punta),
    // poi i tetti sbucano dal basso e salgono al loro posto mentre la piazza sfuma. Al ritorno tutto al contrario.
    const cl = v => Math.max(0, Math.min(1, v)), sm = v => v * v * (3 - 2 * v), up = zone === 'tetti', D2 = 300;
    if (up) {
      if (k === 'tetti') { const b = cl((zoneFade - 0.04) / 0.8); PASS_DY = Math.round(135 * (1 - sm(b))); }
      else PASS_DY = Math.round(PG_CLIMB * sm(cl((zoneFade - 0.1) / 0.8)));
    } else {
      if (k === 'tetti') PASS_DY = Math.round(D2 * sm(cl(zoneFade / 0.45)));
      else PASS_DY = Math.round(TOWER_CLIMB * (1 - sm(cl((zoneFade - 0.35) / 0.65))));
    }
  } else if (dl && zoneFade < 1) {
    const e = zoneFade * zoneFade * (3 - 2 * zoneFade), D = climb ? TOWER_CLIMB : (zone === 'battisti' && prevZone === 'tetti') ? 140 : 220;
    PASS_DY = Math.round(k === zone ? -dl * D * (1 - e) : dl * D * e);
  }
  if (side) {
    s2.clearRect(tx0, 0, tx1 - tx0, H);
    PASS_TARGET = { c: S2, x: s2, x0: tx0, x1: tx1 };
  }
  const passAlpha = side ? 1 : alpha;
  if (z.far) pass(() => {
    tile(FAR, layerOff(k, 0.12 * (z.rk || 1)), 0);
    if (seasonIdx === 3) { X.globalAlpha = seasonFade; tile(FAR_SNOW, layerOff(k, 0.12 * (z.rk || 1)), 0); X.globalAlpha = 1; }
  }, passAlpha, out, []);
  const pan = 0;   // niente panoramica all'indietro: l'inquadratura resta dov'è e sale lungo il Palazzo Comunale
  for (const l of z.layers) {
    const off = layerOff(k, l.p) - (pan ? pan + (CLIMB_X0 !== null ? Math.max(0, zoneBx(k) - CLIMB_X0) : 0) : 0) * l.p;
    if (l.dyn === 'train') {
      pass(() => drawBigTrain(off), passAlpha, out, []);
      if (bigTrain && night > 0.02) { const dest = side ? s2 : g; assegnaX(dest); dest.save(); if (!side) zoomG(); else { dest.beginPath(); dest.rect(tx0, 0, tx1 - tx0, H); dest.clip(); } dest.globalAlpha = passAlpha * night; drawBigTrain(off, true); dest.globalAlpha = 1; dest.restore(); }
      continue;
    }
    pass(() => {
      if (l.imgs && !l.frames) tileFade(l.imgs, seasonIdx, prevSeason, seasonFade, off, 0);
      else tile(l.frames ? l.imgs[Math.floor(performance.now() / 350) % 2] : l.img, off, 0);
      if (l.anim) l.anim(off);   // anche durante il passaggio: le persone della scena nuova entrano con la dissolvenza, non di colpo
      // Durante il passaggio si disegna la base statica: gli effetti animati riprendono appena la scena è stabile.
      // durante la salita ai tetti la Ghirlandina si vede intera, fino alla punta
      if (l.tower && zoneFade < 1 && (zone === 'tetti' || prevZone === 'tetti')) { const Lm = l.img.width, sxp = l.tower[0] - (((off % Lm) + Lm) % Lm); for (const k2 of [0, Lm]) if (sxp + k2 < W && sxp + k2 + 34 * l.tower[1] > 0) bigTower(sxp + k2, l.tower[1]); }
    }, passAlpha, out, [[layerLights(l), off]]);
    if (zoneFade >= 1 && l.hi) { assegnaX(g); g.save(); zoomG(); g.translate(0, PASS_DY); l.hi(off, alpha, PASS_MASK); g.restore(); }
    if (zoneFade >= 1 && l.glow && night > 0.02) { assegnaX(g); g.save(); zoomG(); l.glow(off, alpha * night); g.restore(); }
  }
  if (side) {
    PASS_TARGET = null;
    // Applica la sfumatura una sola volta per zona e solo nella stretta fascia di transizione.
    const fx0 = Math.max(0, Math.floor(seam - feather)), fx1 = Math.min(W, Math.ceil(seam + feather));
    if (fx1 > fx0) {
      s2.save();
      s2.beginPath(); s2.rect(fx0, 0, fx1 - fx0, H); s2.clip();
      s2.globalCompositeOperation = 'destination-in';
      const grad = s2.createLinearGradient(seam - feather, 0, seam + feather, 0);
      if (side < 0) { grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(1, 'rgba(255,255,255,0)'); }
      else { grad.addColorStop(0, 'rgba(255,255,255,0)'); grad.addColorStop(1, 'rgba(255,255,255,1)'); }
      s2.fillStyle = grad; s2.fillRect(fx0, 0, fx1 - fx0, H);
      s2.restore();
    }
    assegnaX(g); g.save(); zoomG();
    g.globalAlpha = alpha;
    g.drawImage(S2, tx0, 0, tx1 - tx0, H, tx0, 0, tx1 - tx0, H);
    g.globalAlpha = 1; g.restore();
  }
  PASS_DY = 0; PASS_MASK = null;
}
// durante un passaggio tra luoghi, ogni gruppo di persone e veicoli si vede solo nella parte dei luoghi dove può stare
// (0 = non si vede, 1 = dappertutto, 2 = ritagliato: ricordarsi X.restore())
export function zoneClip(ok) { X.globalAlpha = 1;
  const current = ok(zone);
  if (zoneFade >= 1 || prevZone === zone) return current ? 1 : 0;
  const previous = ok(prevZone);
  // Nella fascia di fusione non tagliare persone e veicoli con una linea dura:
  // gli elementi già in movimento attraversano naturalmente il confine della scena.
  if (!current && previous) X.globalAlpha = Math.max(0, 1 - zoneFade * 1.15); return (current || previous) ? 1 : 0;
}
let GROUND_MIX = null;
export function drawGroundTiles() {
  const current = ZONES[zone].ground, previous = ZONES[prevZone].ground;
  if (zoneFade < 1 && prevZone !== zone && current !== previous) {
    const seam = seamX(), feather = SCENE_FEATHER;
    const fx0 = Math.max(0, Math.floor(seam - feather)), fx1 = Math.min(W, Math.ceil(seam + feather));
    // Terreno precedente a sinistra e nuovo a destra direttamente su X; sfumatura solo nella fascia [fx0, fx1].
    if (fx1 > 0) {
      X.save();
      if (fx1 < W) { X.beginPath(); X.rect(0, GY, fx1, H - GY); X.clip(); }
      tile(GROUNDS[previous], groundX, GY);
      X.restore();
    }
    if (fx1 < W) {
      X.save(); X.beginPath(); X.rect(fx1, GY, W - fx1, H - GY); X.clip();
      tile(GROUNDS[current], groundX, GY);
      X.restore();
    }
    if (fx1 > fx0) {
      const [canvas, ctx] = GROUND_MIX || (GROUND_MIX = mk(W, H - GY)), fw = fx1 - fx0;
      ctx.clearRect(fx0, 0, fw, H - GY);
      const keep = X; assegnaX(ctx);
      ctx.save(); ctx.beginPath(); ctx.rect(fx0, 0, fw, H - GY); ctx.clip();
      tile(GROUNDS[current], groundX, 0);
      ctx.globalCompositeOperation = 'destination-in';
      const grad = ctx.createLinearGradient(seam - feather, 0, seam + feather, 0);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(1, 'rgba(255,255,255,1)');
      ctx.fillStyle = grad; ctx.fillRect(fx0, 0, fw, H - GY);
      ctx.restore(); assegnaX(keep);
      X.drawImage(canvas, fx0, 0, fw, H - GY, fx0, GY, fw, H - GY);
    }
    return;
  }
  tile(GROUNDS[current], groundX, GY);
  X.globalAlpha = 1;
}

// Variabili di questo modulo che altri moduli devono poter assegnare (un import non si può riassegnare):
export const assegnaCLIMB_X0 = (v) => (CLIMB_X0 = v);

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaDisegnoZone() {
  ([S1, s1] = mk(W, H));
  ([S2, s2] = mk(W, H));
}
