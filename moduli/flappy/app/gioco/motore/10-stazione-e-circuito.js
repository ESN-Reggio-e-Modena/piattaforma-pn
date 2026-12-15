// Stazione (treni e binari), autodromo, commissari di pista e fontane.

import { disc, GY, mix, P, PB, rng, text, textW, W, X } from "./00-fondamenta.js";
import { F1_LIVERIES, FACTORY_SPRAY, shadeC } from "./01-veicoli-e-meteo.js";
import { zoneStrip } from "./03-sfondo-teatro-e-terreno.js";
import { bigTree, person, streetOf } from "./04-rasterizzazione-e-duomo.js";
import { stationFacade, Z } from "./05-scene-palazzina-e-museo.js";
import { FOUNTAIN_L, FOUNTAIN_X } from "./08-scene-gallucci-taglio-e-ferrari.js";
import { ensureMasImg, MAS_IMG, MAS_MODELS } from "./09-museo-ferrari-auto-3d.js";

// stazione: binari e treni
function makeBigTrain(fr) {
  const carW = 170, n = 3, w = carW * n + 30, h = 40, pb = new PB(w, h), lit = new PB(w, h);
  const top = fr ? '#c8102e' : '#f2f4f5', mid = fr ? '#c8102e' : '#f2f4f5', low = fr ? '#9aa1a8' : '#2e8b57', stripe = fr ? '#5a6068' : '#1f5fa8';
  for (let x = 0; x < w; x++) {
    const dn = w - 1 - x, t = dn < 30 ? 2 + Math.round((30 - dn) * 0.6) : 2;
    for (let y = t; y < 34; y++) pb.set(x, y, y === t ? '#5a5a5a' : y < 22 ? top : y < 25 ? stripe : low);
    if (dn >= 12 && dn < 26) for (let y = t + 2; y < t + 7; y++) if (y < 22) pb.set(x, y, '#1a2430');
    if (x % carW === carW - 1) for (let y = 4; y < 34; y++) pb.set(x, y, '#3a3a3a');
  }
  for (let c = 0; c < n; c++) {
    for (let x = c * carW + 14; x < c * carW + carW - 14; x++) { const k = (x - c * carW) % 16; if (k < 11) for (let y = 9; y < 17; y++) { pb.set(x, y, '#1a2430'); lit.set(x, y, '#ffe08a'); } }
    for (const dx of [6, carW - 12]) for (let y = 8; y < 32; y++) for (let x = 0; x < 6; x++) pb.set(c * carW + dx + x, y, fr ? '#a00c24' : '#d8dde2');
    for (const bx of [24, carW - 34]) for (let x = 0; x < 16; x++) for (let y = 34; y < 40; y++) pb.set(c * carW + bx + x, y, (x === 3 || x === 12) && y > 35 ? '#555' : '#222');
  }
  pb.set(w - 3, 27, '#fff3b0'); pb.set(w - 4, 27, '#fff3b0'); lit.set(w - 3, 27, '#fff3b0');
  return { img: pb.canvas(), lit: lit.canvas() };
}
export let BIG_TRAINS;
export let bigTrain = null, bigTrainTimer = 2;
// commissario di pista sul suo podio che sventola la bandiera a scacchi
export function drawMarshal(off) {
  const t = performance.now() / 1000, L = 700, s0 = -(((off % L) + L) % L);
  for (let base = Math.floor(s0); base < W; base += L) {
    const x = base + 140; if (x < -30 || x > W + 30) continue;
    P(x - 8, GY - 30, 20, 4, '#e8eaec'); P(x - 8, GY - 30, 20, 1, '#c0392b'); P(x - 6, GY - 26, 2, 20, '#8a9096'); P(x + 8, GY - 26, 2, 20, '#8a9096');
    const yb = GY - 30; P(x, yb - 5, 1, 5, '#2a2a2a'); P(x + 2, yb - 5, 1, 5, '#2a2a2a'); P(x - 1, yb - 12, 5, 7, '#f47b20'); P(x - 1, yb - 9, 5, 1, '#ffffff'); P(x, yb - 15, 3, 3, '#e8b98f'); P(x, yb - 16, 3, 1, '#ffffff');
    // asta che oscilla e bandiera a scacchi che sbatte
    const a = Math.sin(t * 7) * 0.9, hx = x + 4, hy = yb - 13, ex = hx + Math.round(Math.sin(a) * 10), ey = hy - Math.round(Math.cos(a) * 10);
    for (let i = 0; i <= 10; i++) P(Math.round(hx + (ex - hx) * i / 10), Math.round(hy + (ey - hy) * i / 10), 1, 1, '#5a5a5a');
    P(hx - 1, hy - 1, 2, 2, '#e8b98f');
    const side = Math.cos(t * 7) > 0 ? -1 : 1;
    for (let i = 0; i < 10; i++) for (let j = 0; j < 7; j++) { const wv = Math.round(Math.sin(t * 16 + i * 0.8) * (i / 5)); P(ex + side * (i + 1), ey + j + wv, 1, 1, ((i >> 1) + (j >> 1)) % 2 ? '#111111' : '#ffffff'); }
  }
}
const MAS_LINE_L = 1200, MAS_SPOTS = [];
let masCars = [];
export function drawMasLine(off) {
  ensureMasImg();
  const L = MAS_LINE_L, t = performance.now() / 1000;
  const sx = v => Math.round(v - (((off % L) + L) % L));
  for (const base of [0, L]) {
    // nastro trasportatore
    const b0 = sx(base);
    if (b0 < W && b0 + L > 0) { P(b0, GY - 18, L, 5, '#2b2e33'); for (let i = 0; i < L; i += 6) P(b0 + i + Math.floor(t * 10) % 6, GY - 17, 2, 2, '#6b7480'); }
  }
  for (const c of masCars) {
    c.x = (c.x + 0.25) % L;
    for (const base of [0, L, -L]) {
      const x = sx(c.x + base); if (x < -90 || x > W + 10) continue;
      const pos = c.x;
      let img;
      const MI = MAS_IMG[c.m];
      const ease01 = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }, ybL = GY - 15;
      if (pos < 240) {
        // 1. scocca grezza in metallo sulla linea, i robot la saldano
        img = MI.primer; X.drawImage(img, x, ybL - img.height);
        if (Math.sin(t * 9 + c.x) > 0.3) for (let q = 0; q < 4; q++) P(x + 14 + ((q * 13 + Math.floor(t * 20)) % Math.max(1, img.width - 28)), ybL - 6 - (q % 2) * 6, 1, 1, '#fff2a0');
        continue;
      }
      else if (pos < 480) {
        // 2. verniciatura: il cono di vernice passa dal muso alla coda, la nebbiolina sale e la parte fatta resta lucida
        const k2 = Math.max(0, Math.min(1, (pos - 262) / 190)), pn = MI.paint[c.c], w2 = pn.width, yb2 = ybL - MI.primer.height, cut = Math.round(w2 * (1 - k2));
        X.drawImage(MI.primer, x, yb2);
        if (w2 - cut > 0) X.drawImage(pn, cut, 0, w2 - cut, pn.height, x + cut, yb2, w2 - cut, pn.height);
        if (k2 > 0 && k2 < 1) {
          const nx = x + cut, ny = yb2 - 30, col = FACTORY_SPRAY[c.c];
          P(nx - 1, ny - 30, 2, 30, '#8a9298'); P(nx - 3, ny, 7, 4, '#2b2e33'); P(nx - 1, ny + 4, 3, 1, '#9aa2a8');
          X.fillStyle = col; for (let q = 0; q < 18; q++) { const hw = 1 + q * 0.55, wob = Math.round(Math.sin(t * 25 + q) * 0.6); X.fillRect(Math.round(nx - hw) + wob, ny + 5 + Math.round(q * 1.45), Math.round(hw * 2), 1); }
          for (let q = 0; q < 10; q++) { const ph = (t * 0.6 + q / 10) % 1; X.globalAlpha = 0.45 * (1 - ph); X.fillStyle = col; X.fillRect(Math.round(nx - 14 + q * 3 + Math.sin(t * 2 + q) * 5), Math.round(yb2 + 8 - ph * 26), 3, 2); }
          X.globalAlpha = 1;
        }
        // riflesso che scorre sulla vernice fresca
        if (w2 - cut > 6) { const rx = x + cut + ((Math.floor(t * 30) + c.x) % Math.max(1, w2 - cut - 4)); X.fillStyle = 'rgba(255,255,255,0.45)'; X.fillRect(rx, yb2 + Math.round(pn.height * 0.45), 3, 1); }
        continue;
      }
      else if (pos < 720) {
        // 3. matrimonio: il gancio solleva la carrozzeria, dal pavimento sale il modulo con motore, cambio e sospensioni,
        //    poi la carrozzeria scende e si unisce al motore; gli operai stringono i bulloni
        const pn = MI.paint[c.c], w = pn.width, u = (pos - 480) / 240;
        const lift = ease01(u / 0.18) * (1 - ease01((u - 0.44) / 0.18));
        const yb = ybL - Math.round(lift * 34);
        const mu = ease01((u - 0.16) / 0.24), mx = x + Math.round(w * 0.2), mw = Math.round(w * 0.62), my = Math.round(GY - 3 - mu * 9);
        if (u > 0.1 && u < 0.64) {
          // carrello con il sollevatore a forbice
          P(mx - 3, GY - 4, mw + 6, 4, '#ffd21f'); for (let q = 0; q < mw + 6; q += 6) P(mx - 3 + q, GY - 4, 3, 4, '#2b2b2b');
          const hh = GY - 4 - my; for (let q = 0; q <= hh; q++) { const f = q / Math.max(1, hh); P(mx + 4 + Math.round(f * (mw - 8)), GY - 4 - q, 1, 1, '#3a3f45'); P(mx + mw - 4 - Math.round(f * (mw - 8)), GY - 4 - q, 1, 1, '#3a3f45'); }
          // modulo motore: telaio, ammortizzatori, V6 con i coperchi rossi, cambio, scarichi
          P(mx, my - 4, mw, 3, '#2b2e33'); P(mx, my - 4, mw, 1, '#4a4f56');
          for (const ax of [mx + 2, mx + mw - 8]) { P(ax, my - 11, 6, 7, '#5a5f66'); for (let q = 0; q < 3; q++) P(ax + 1, my - 10 + q * 2, 4, 1, '#d64045'); }
          const ex = mx + Math.round(mw * 0.42);
          P(ex, my - 16, 18, 12, '#59636d'); P(ex, my - 16, 18, 1, '#89949d'); P(ex + 1, my - 18, 7, 2, '#c0392b'); P(ex + 10, my - 18, 7, 2, '#c0392b');
          P(ex + 3, my - 20, 2, 2, '#d5d9dc'); P(ex + 12, my - 20, 2, 2, '#d5d9dc'); P(ex + 18, my - 13, 9, 8, '#6a737c'); P(ex + 18, my - 13, 9, 1, '#8a939c');
          P(ex - 9, my - 9, 9, 2, '#a8adb2'); P(ex - 11, my - 8, 3, 3, '#7a7f84');
        }
        // ganci della rotaia aerea
        if (u < 0.7) for (const hx of [x + 6, x + w - 10]) { P(hx, GY - 112, 2, Math.max(1, yb - (GY - 112) - 1), '#3a3f45'); P(hx - 1, yb - 2, 5, 2, '#3a3f45'); P(hx - 3, GY - 116, 8, 4, '#5a6068'); }
        X.drawImage(pn, x, yb - pn.height);
        // bulloni: scintille sotto la scocca appena unita
        if (u > 0.6 && u < 0.78) for (const bx of [x + Math.round(w * 0.3), x + Math.round(w * 0.7)]) for (let q = 0; q < 4; q++) { const an = t * 31 + q * 1.7; P(Math.round(bx + Math.cos(an) * 2), Math.round(ybL + 1 + Math.abs(Math.sin(an)) * 2), 1, 1, q % 2 ? '#ffd25a' : '#ffffff'); }
        continue;
      }
      else if (pos < 960) {
        // 4. montaggio: le ruote arrivano una alla volta, poi la macchina è completa
        const u = (pos - 720) / 240;
        img = u < 0.5 ? MI.paint[c.c] : MI.done[c.c];
        X.drawImage(img, x, ybL - img.height);
        if (u < 0.5) {
          const wr = 5, wy = ybL - 3, fx = x + Math.round(img.width * 0.2), rx = x + Math.round(img.width * 0.8);
          const placeF = u > 0.18, k3 = Math.min(1, u / 0.18);
          disc(placeF ? fx : fx - Math.round((1 - k3) * 20), placeF ? wy : wy - Math.round((1 - k3) * 14), wr, '#141414'); disc(placeF ? fx : fx - Math.round((1 - k3) * 20), placeF ? wy : wy - Math.round((1 - k3) * 14), 2, '#b0b4b8');
          if (u > 0.3) { const k4 = Math.min(1, (u - 0.3) / 0.15); disc(rx + Math.round((1 - k4) * 18), wy - Math.round((1 - k4) * 12), wr, '#141414'); disc(rx + Math.round((1 - k4) * 18), wy - Math.round((1 - k4) * 12), 2, '#b0b4b8'); }
        }
        continue;
      }
      else {
        // 5. collaudo: rulli sotto le ruote, fari che lampeggiano, poi la luce verde e l'OK
        const u = (pos - 960) / 240;
        img = MI.done[c.c]; X.drawImage(img, x, ybL - img.height);
        P(x + 2, ybL + 1, img.width - 4, 2, '#5a6068'); for (let q = 0; q < img.width - 4; q += 3) P(x + 2 + q + Math.floor(t * 12) % 3, ybL + 1, 1, 1, '#9aa2a8');
        if (u < 0.6 && Math.floor(t * 4 + c.x) % 2) { P(x + img.width - 3, ybL - Math.round(img.height * 0.45), 3, 2, '#fff6c0'); }
        if (u > 0.55) { const bx = x + Math.round(img.width / 2) - 8, by = ybL - img.height - 14; P(bx, by, 17, 10, '#1f6a2a'); P(bx + 1, by + 1, 15, 8, '#2e9a3e'); text('OK', bx + 9, by + 2, { c: '#ffffff', o: null }); }
        continue;
      }
    }
  }
  // operai in tuta blu con il casco
  const worker = (wx, kind, ph) => {
    const x = sx(wx); if (x < -20 || x > W + 20) return;
    const yb = GY - 4, step = Math.floor(t * 4 + ph) % 2, arm = Math.sin(t * 5 + ph);
    P(x, yb - 16, 4, 2, kind === 2 ? '#ffd21f' : '#f2f2f2'); P(x - 1, yb - 15, 6, 1, kind === 2 ? '#ffd21f' : '#f2f2f2'); P(x, yb - 14, 4, 3, '#e8b98f');
    P(x - 1, yb - 11, 6, 6, '#1f3f7a'); P(x - 1, yb - 8, 6, 1, '#ffd21f');
    if (kind === 0) { P(x - 1 + step, yb - 5, 2, 5, '#1a2e5a'); P(x + 3 - step, yb - 5, 2, 5, '#1a2e5a'); }
    else { P(x, yb - 5, 2, 5, '#1a2e5a'); P(x + 2, yb - 5, 2, 5, '#1a2e5a'); }
    P(x + 5, yb - 11 + Math.round(arm * 2), 2, 4, '#1f3f7a'); P(x + 6, yb - 7 + Math.round(arm * 2), 2, 2, '#e8b98f');
    if (kind === 1) { P(x + 7, yb - 8 + Math.round(arm * 2), 4, 1, '#888'); if (arm > 0.6) P(x + 11, yb - 9, 1, 1, '#fff7a0'); }
    if (kind === 2) { P(x + 6, yb - 12, 5, 4, '#2b2b2b'); P(x + 7, yb - 11, 3, 2, '#9fe0ff'); }
  };
  for (const base of [0, L]) {
    for (const [wx, kind, ph] of [[90, 1, 0], [200, 1, 1.3], [480, 0, 0.5], [585, 1, 2], [665, 1, 0.7], [740, 1, 2.6], [830, 1, 1.1], [960, 2, 0.3], [1060, 2, 1.7], [1150, 0, 2.2]]) worker(base + wx + (kind === 0 ? Math.sin(t * 0.4 + ph) * 30 : 0), kind, ph);
  }
  // robot e animazioni per reparto: ognuno ha il suo programma di lavoro (punti, pause, velocità)
  const ease = u => u * u * (3 - 2 * u);
  const robot = (rx, cfg) => {
    const x = sx(rx); if (x < -70 || x > W + 70) return;
    const ceil = cfg.mount === 'ceil', sy0 = ceil ? GY - 112 : GY - 22, l1 = cfg.l1 || 24, l2 = cfg.l2 || 20;
    // posizione lungo il programma: va da un punto all'altro e si ferma a lavorare
    const pts = cfg.pts, n = pts.length, seg = cfg.period / n, tt = ((t + cfg.ph) % cfg.period + cfg.period) % cfg.period;
    const i = Math.floor(tt / seg), u = (tt - i * seg) / seg, mv = cfg.move || 0.45;
    const A = pts[i], B = pts[(i + 1) % n], k = u < 1 - mv ? 0 : ease((u - (1 - mv)) / mv), work = u < 1 - mv && u > 0.08;
    let dx = A[0] + (B[0] - A[0]) * k, dy = A[1] + (B[1] - A[1]) * k;
    const d0 = Math.hypot(dx, dy), d = Math.max(Math.abs(l1 - l2) + 1, Math.min(l1 + l2 - 0.5, d0)); dx *= d / d0; dy *= d / d0;
    const a = Math.atan2(dy, dx), bb = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)), a1 = a + (ceil ? bb : -bb) * (dx >= 0 ? 1 : -1);
    const ex = x + Math.cos(a1) * l1, ey = sy0 + Math.sin(a1) * l1, tx = x + dx, ty = sy0 + dy;
    const col = cfg.col, dk = shadeC(col, -0.3);
    if (ceil) { P(x - 40, sy0 - 10, 80, 3, '#5a6068'); P(x - 7, sy0 - 7, 15, 6, '#3a3f45'); P(x - 5, sy0 - 2, 11, 4, col); }
    else { P(x - 8, GY - 14, 17, 14, '#3a3f45'); P(x - 8, GY - 14, 17, 1, '#5a6068'); P(x - 6, sy0, 13, 8, col); P(x - 6, sy0 + 6, 13, 2, dk); }
    const line = (x0, y0, x1, y1, w, c) => { const L2 = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0))); for (let s2 = 0; s2 <= L2; s2++) P(Math.round(x0 + (x1 - x0) * s2 / L2 - w / 2), Math.round(y0 + (y1 - y0) * s2 / L2 - w / 2), w, w, c); };
    line(x, sy0, ex, ey, 5, dk); line(x, sy0, ex, ey, 3, col);
    line(ex, ey, tx, ty, 4, dk); line(ex, ey, tx, ty, 2, col);
    disc(Math.round(x), Math.round(sy0), 3, dk); disc(Math.round(ex), Math.round(ey), 2, dk); P(Math.round(ex), Math.round(ey), 1, 1, '#d8d8d8');
    P(x - 1, ceil ? sy0 - 9 : GY - 12, 3, 2, work ? '#5dff7a' : (Math.floor(t * 2 + cfg.ph) % 2 ? '#ffb000' : '#5a3a00'));
    cfg.tool(Math.round(tx), Math.round(ty), work, i, k);
  };
  const sparks = (x, y, on) => { if (!on) return; for (let q = 0; q < 6; q++) { const an = t * 37 + q * 1.9, r2 = 1 + ((t * 23 + q * 3) % 5); P(Math.round(x + Math.cos(an) * r2), Math.round(y + 2 + Math.abs(Math.sin(an)) * r2), 1, 1, q % 3 ? '#ffd25a' : '#ffffff'); } P(x - 1, y - 1, 3, 3, '#fff7a0'); };
  const welder = (x, y, w) => { P(x - 1, y - 3, 3, 4, '#2b2b2b'); P(x, y + 1, 1, 2, '#9a9a9a'); sparks(x, y + 3, w && Math.sin(t * 31) > -0.3); };
  const sprayer = c => (x, y, w, i, k) => { P(x - 2, y - 2, 5, 3, '#3c7a5a'); P(x, y + 1, 1, 2, '#2b2b2b'); if (k > 0 && k < 1 || w) { X.fillStyle = c; for (let q = 0; q < 12; q++) X.fillRect(x - 1 + Math.round(Math.sin(t * 20 + q) * (1 + q * 0.35)), y + 3 + q, 2 + (q >> 2), 2); } };
  const gripper = (x, y, w, i) => { P(x - 3, y, 7, 2, '#3a3a3a'); P(x - 3, y + 2, 1, 3, '#3a3a3a'); P(x + 3, y + 2, 1, 3, '#3a3a3a'); if (i === 1 || i === 2) { disc(x, y + 7, 4, '#141414'); disc(x, y + 7, 2, '#b0b4b8'); } };
  const nutrunner = (x, y, w) => { P(x - 2, y - 2, 5, 5, '#2b2b2b'); P(x, y + 3, 1, 3, '#c8c8c8'); if (w) P(x - 1 + Math.floor(t * 30) % 3, y + 6, 1, 1, '#ffffff'); };
  const scanner = (x, y, w) => { P(x - 2, y - 1, 5, 3, '#2b2b2b'); P(x - 1, y, 3, 1, '#ff3a3a'); if (w) { X.fillStyle = 'rgba(255,40,40,0.55)'; const sw = Math.sin(t * 6) * 8; for (let q = 0; q < 14; q++) X.fillRect(Math.round(x + sw * q / 14), y + 2 + q, 1, 1); } };
  const ROBOTS = [
    [40,  { col: '#e8762b', pts: [[16, -6], [24, -2], [20, 4], [6, -26]], period: 5.2, ph: 0, tool: welder }],
    [100, { col: '#d9661f', l1: 20, l2: 18, pts: [[-14, -4], [-20, 2], [-10, 6], [-6, -22], [-18, -10]], period: 6.8, ph: 1.7, tool: welder }],
    [150, { col: '#e8762b', pts: [[18, 2], [12, -14], [26, -4]], period: 3.6, ph: 0.6, move: 0.35, tool: welder }],
    [270, { col: '#f2f2f2', pts: [[10, -6], [30, -6], [30, 4], [10, 4]], period: 6, ph: 0, move: 0.7, tool: sprayer('rgba(31,63,122,0.4)') }],
    [318, { col: '#dfe3e6', mount: 'ceil', pts: [[-20, 76], [20, 76], [20, 84], [-20, 84]], period: 4.4, ph: 1.1, move: 0.75, tool: sprayer('rgba(240,240,245,0.55)') }],
    [362, { col: '#f2f2f2', l1: 22, l2: 22, pts: [[-8, -16], [-8, 2], [8, 2], [8, -16]], period: 5, ph: 2.3, move: 0.7, tool: sprayer('rgba(31,63,122,0.4)') }],
    [410, { col: '#dfe3e6', mount: 'ceil', pts: [[16, 70], [-16, 86], [16, 86], [-16, 70]], period: 7.4, ph: 0.4, move: 0.8, tool: sprayer('rgba(31,63,122,0.4)') }],
    [452, { col: '#f2f2f2', pts: [[-24, -4], [-6, -4], [-6, -12]], period: 3.4, ph: 3.1, move: 0.65, tool: scanner }],
    [760, { col: '#ffd21f', pts: [[-26, 8], [-20, -20], [24, -18], [24, -4], [10, -24]], period: 7, ph: 0, tool: gripper }],
    [850, { col: '#f2c200', l1: 20, l2: 16, pts: [[14, -8], [20, -8], [26, -8], [20, -20]], period: 4, ph: 0.9, move: 0.3, tool: nutrunner }],
    [920, { col: '#ffd21f', mount: 'ceil', pts: [[-10, 80], [10, 80], [0, 66]], period: 4.8, ph: 2, tool: scanner }]
  ];
  for (const base of [0, L]) {
    for (const [rx, cfg] of ROBOTS) robot(base + rx, cfg);
    for (let i = 980; i < 1200; i += 12) { const x = sx(base + i); if (x >= -10 && x <= W) { const on = Math.floor(t * 4 + i / 12) % 6 === 0; if (on) P(x, 118, 6, 3, '#9fe0ff'); } }
  }
}
export function drawFlames(off, L, list) {
  const t = performance.now() / 1000;
  for (const [fx, fy] of list) for (const base of [0, -L, L]) {
    const sx = Math.round(fx + base - (((off % L) + L) % L)); if (sx < -2 || sx > W + 2) continue;
    const f = Math.sin(t * 9 + fx * 1.7) > 0;
    P(sx, fy + (f ? 0 : 1), 1, f ? 2 : 1, '#ffd25a'); P(sx, fy + 1, 1, 1, '#ff9a3c');
  }
}
const MEF_SCREENS = [];
function drawScreens(off) {
  const t = performance.now() / 1000, L = 960;
  for (const [sx0, sy, sw, sh] of MEF_SCREENS) for (const base of [0, -L, L]) {
    const sx = Math.round(sx0 + base - (((off % L) + L) % L)); if (sx < -sw || sx > W) continue;
    const ph = Math.floor(t / 3) % 4;
    P(sx, sy, sw, sh, ['#7a0a0a', '#101820', '#f2c10f', '#1a3a1a'][ph]);
    if (ph === 0) { const px = sx + ((t * 40) % (sw + 60)) - 60; P(Math.round(px), sy + 60, 50, 12, '#ff3b30'); P(Math.round(px) + 12, sy + 50, 20, 10, '#ff3b30'); P(Math.round(px) + 6, sy + 72, 9, 9, '#111'); P(Math.round(px) + 36, sy + 72, 9, 9, '#111'); }
    if (ph === 1) for (let k = 0; k < 12; k++) P(sx + 10 + k * 14, sy + 10 + ((k * 13 + Math.floor(t * 20)) % 80), 2, 2, '#fff7cf');
    if (ph === 2) for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2) P(sx + 18 + i * 12, sy + 8 + j * 12, 12, 12, '#1a1a1a');
    if (ph === 3) { P(sx + 10, sy + sh - 16, sw - 20, 3, '#ffffff'); P(sx + 10 + ((t * 50) % (sw - 40)), sy + sh - 30, 18, 12, '#c0392b'); }
  }
}
export function drawFountain(off) {
  const t = performance.now() / 1000, L = FOUNTAIN_L;
  for (const base of [0, L, -L]) {
    const x = Math.round(FOUNTAIN_X + base - (((off % L) + L) % L)); if (x < -60 || x > W + 60) continue;
    for (let k = 0; k < 14; k++) { const ph = (t * 1.5 + k / 14) % 1, side = k % 2 ? 1 : -1; const px = x + side * ph * 34, py = GY - 32 - Math.sin(ph * Math.PI) * 26; P(Math.round(px), Math.round(py), 2, 2, 'rgba(200,232,255,0.85)'); }
    P(x - 1, GY - 40, 2, 8, 'rgba(200,232,255,0.85)');
  }
}
export function drawBigTrain(off, litOnly) {
  if (!bigTrain) return;
  const img = litOnly ? bigTrain.k.lit : bigTrain.k.img, y = GY - 52;
  if (bigTrain.dir > 0) X.drawImage(img, Math.round(bigTrain.x), y);
  else { X.save(); X.translate(Math.round(bigTrain.x) + img.width, y); X.scale(-1, 1); X.drawImage(img, 0, 0); X.restore(); }
}

// Variabili di questo modulo che altri moduli devono poter assegnare (un import non si può riassegnare):
export const assegnaBigTrain = (v) => (bigTrain = v);
export const assegnaBigTrainTimer = (v) => (bigTrainTimer = v);

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaStazioneECircuito() {
  BIG_TRAINS = [makeBigTrain(true), makeBigTrain(false)];
  // le case sono lontane (basse, sfumate dall'aria, con il cielo sopra); i treni passano DIETRO l'edificio della stazione
  Z.stazFar = zoneStrip(900, L => {
    const r = rng(113); streetOf(L, r, ['door'], { h0: 88, hr: 52 });
    X.globalCompositeOperation = 'source-atop'; X.fillStyle = 'rgba(196,208,228,0.42)'; X.fillRect(0, 0, L, GY); X.globalCompositeOperation = 'source-over';
    X.globalCompositeOperation = 'destination-over';
    for (let y = 0; y < GY; y++) P(0, y, L, 1, mix('#b9d3ec', '#eef3f6', y / GY));
    X.globalCompositeOperation = 'source-over';
  });
  Z.stazBack = zoneStrip(960, L => {
    X.fillStyle = 'rgba(60,70,80,0.35)'; X.fillRect(0, GY - 70, L, 70);
    for (let i = 100; i < L; i += 240) { const by = GY - 64; P(i + 10, by + 18, 2, GY - 14 - by - 18, '#3d454d'); P(i + 34, by + 18, 2, GY - 14 - by - 18, '#3d454d'); P(i, by, 46, 18, '#1a1a1a'); for (let k = 0; k < 3; k++) P(i + 3, by + 3 + k * 5, 40, 2, '#ffb000'); }
    P(0, GY - 14, L, 3, '#7a6a5a'); P(0, GY - 6, L, 3, '#7a6a5a');
    // Nessuna insegna sospesa o cartello con scritte.
  });
  // l'edificio della stazione sta davanti ai binari: il treno gli passa dietro
  Z.stazMid = zoneStrip(900, L => { stationFacade(170); });
  Z.stazFront = zoneStrip(600, L => {
    P(0, GY - 10, L, 10, '#9a9a96'); P(0, GY - 10, L, 2, '#ffd21f');
    // Banchina libera: nessun cartello o insegna sospesa.
    for (const bx of [80, 380]) { P(bx, GY - 22, 30, 3, '#3a5a8a'); P(bx, GY - 30, 30, 3, '#3a5a8a'); P(bx + 2, GY - 19, 2, 9, '#2a2a2a'); P(bx + 26, GY - 19, 2, 9, '#2a2a2a'); }
    for (const [px, c] of [[160, '#c0392b'], [200, '#2f6e8e'], [300, '#3c7a3a'], [480, '#e67e22']]) { person(px, GY - 10, c); P(px + 6, GY - 18, 6, 8, '#2a2a2a'); P(px + 8, GY - 20, 2, 2, '#555'); }
  });
  // stadio (invariato) e circuito
  Z.stadioBack = [0, 1].map(frame => zoneStrip(800, L => {
    for (let i = 0; i < L; i += 200) { P(i + 59, 14, 4, 24, '#6f6a64'); P(i + 58, 14, 1, 24, '#8d8780'); for (let y = 16; y < 38; y += 4) { P(i + 56, y, 10, 1, '#6f6a64'); } P(i + 46, 0, 30, 15, '#3a3732'); P(i + 46, 0, 30, 1, '#5a5650'); for (let a = 0; a < 7; a++) for (let b = 0; b < 3; b++) { P(i + 48 + a * 4, 2 + b * 4, 3, 3, '#fff7cf'); P(i + 48 + a * 4, 4 + b * 4, 3, 1, '#d8cfa0'); } }
    P(0, 30, L, 6, '#6f6a64'); P(0, 36, L, 2, '#4d4944'); P(0, 38, L, 150, '#8d8780');
    for (let y = 40; y < 186; y += 6) P(0, y + 5, L, 1, '#6f6a64');
    const rc = rng(91), rj = rng(92 + frame);
    for (let y = 42; y < 184; y += 6) for (let x = 0; x < L; x += 3) {
      const c = rc(), j = rj() < 0.45 && frame ? -1 : 0; if (x % 80 < 4) continue;
      P(x, y + j, 2, 3, c < 0.38 ? '#ffd21f' : c < 0.7 ? '#1f4f9e' : c < 0.85 ? '#ffffff' : '#c0392b'); P(x, y - 1 + j, 2, 1, '#e8b98f');
    }
    for (let i = 0; i < L; i += 100) { P(i + 20, 118, 56, 6, '#ffd21f'); P(i + 20, 124, 56, 6, '#1f4f9e'); }
    for (let i = 0; i < L; i += 50) { const c = ['#ffd21f', '#1f4f9e', '#ffffff', '#c0392b'][(i / 50) % 4]; P(i, 186, 50, 14, c); P(i + 8, 191, 34, 3, c === '#ffffff' ? '#1f4f9e' : '#ffffff'); P(i, 186, 1, 14, '#333'); }
    for (let y = 200; y < GY; y++) P(0, y, L, 1, (Math.floor((y - 200) / 12) % 2) ? '#3f9a3a' : '#4aa845');
    P(0, 214, L, 1, '#ffffff');
  }));
  Z.stadioFront = zoneStrip(480, L => {
    P(40, GY - 24, 1, 24, '#ffffff'); P(41, GY - 24, 6, 4, '#ffd21f'); P(120, GY - 5, 5, 5, '#ffffff'); P(121, GY - 4, 2, 2, '#222');
    P(360, GY - 20, 30, 20, '#2b2e33'); P(360, GY - 22, 30, 2, '#9aa3ad'); for (let k = 0; k < 3; k++) person(366 + k * 9, GY - 2, '#1f4f9e');
  });
  Z.circBack = zoneStrip(1000, L => {
    P(0, GY - 120, L, 120, '#7aa860');
    const r = rng(114);
    for (let i = 0; i < 30; i++) bigTree(Math.floor(r() * L), 20 + Math.floor(r() * 20), 12 + Math.floor(r() * 8), 1, 0.35);
    // niente spalti: la lunga fila dei box, con le saracinesche rosse; alcuni aperti con l'auto e i meccanici
    P(20, GY - 120, 920, 120, '#e8eaec'); P(20, GY - 124, 920, 4, '#c0392b'); P(20, GY - 92, 920, 3, '#c8ccd0');
    for (let k = 0; k < 23; k++) {
      const gx = 32 + k * 40, open = k % 4 === 2;
      P(gx - 2, GY - 112, 36, 18, '#9fc3d3'); P(gx - 2, GY - 112, 36, 1, '#7a8a90'); P(gx + 16, GY - 112, 1, 18, '#7a8a90');
      P(gx, GY - 72, 32, 72, '#2b2e33'); P(gx + 2, GY - 70, 28, 4, F1_LIVERIES[k % 7][0]); P(gx + 6, GY - 69, 18, 2, '#ffffff');
      if (open) { P(gx + 2, GY - 64, 28, 64, '#ffe2a8'); P(gx + 2, GY - 64, 28, 6, '#c0392b'); for (let y = GY - 63; y < GY - 59; y += 2) P(gx + 2, y, 28, 1, '#8a1010'); P(gx + 4, GY - 30, 4, 12, '#5a5a5a'); P(gx + 22, GY - 34, 6, 16, '#3a3a3a'); P(gx + 23, GY - 32, 4, 4, '#c0392b'); }
      else { P(gx + 2, GY - 64, 28, 64, '#c8102e'); for (let y = GY - 62; y < GY; y += 3) P(gx + 2, y, 28, 1, '#9a0a1e'); P(gx + 2, GY - 64, 28, 1, '#e8404e'); P(gx + 14, GY - 4, 4, 1, '#3a3a3a'); }
    }
    P(960, GY - 200, 24, 200, '#2b2e33'); for (let y = GY - 196; y < GY - 20; y += 12) { P(963, y, 18, 8, '#111'); P(965, y + 2, 6, 4, '#ffb000'); P(973, y + 2, 6, 4, '#ffffff'); }
  });
  Z.circFront = zoneStrip(700, L => {
    for (let i = 0; i < L; i += 4) P(i, GY - 26, 1, 26, '#8a9096'); P(0, GY - 26, L, 2, '#8a9096'); P(0, GY - 14, L, 1, '#8a9096');
    P(0, GY - 6, L, 6, '#1f4fa8'); for (let i = 0; i < L; i += 20) P(i, GY - 6, 10, 6, '#f5c400');
    // niente portale nero con il semaforo sopra la pista: le auto partono da sole
  });
  Z.masIn = zoneStrip(1200, L => {
    const secs = [['#c3c6c8', '#5a6570'], ['#e9eef0', '#3c7a5a'], ['#2a2224', '#8a1a1a'], ['#d9d4c3', '#c99a00'], ['#f4f6f8', '#1f3f7a']];
    for (let s = 0; s < 5; s++) {
      const x0 = s * 240, [wall, acc] = secs[s];
      P(x0, 0, 240, GY, wall);
      P(x0, 0, 240, 44, mix(wall, '#ffffff', 0.2)); P(x0, 40, 240, 4, '#5a6570');
      for (let i = 0; i < 240; i += 20) for (let k = 0; k < 34; k++) { P(x0 + i + Math.round(k * 10 / 34), 6 + k, 1, 1, '#5a6570'); P(x0 + i + 20 - Math.round(k * 10 / 34), 6 + k, 1, 1, '#5a6570'); }
      P(x0, 70, 240, 22, '#a9c8dc'); for (let i = 0; i < 240; i += 14) P(x0 + i, 70, 2, 22, '#5a6570');
      P(x0, 100, 240, 10, acc); P(x0 + 6, 103, 228, 1, '#ffffff');
      for (let i = 30; i < 240; i += 70) { P(x0 + i, 44, 1, 20, '#3a3a3a'); P(x0 + i - 8, 64, 17, 4, '#3a3a3a'); P(x0 + i - 7, 68, 15, 1, '#fff6d0'); }
      for (let i = 0; i < 240; i += 16) P(x0 + i, GY - 42, 8, 4, s === 2 ? '#c0392b' : '#ffd21f'); for (let i = 8; i < 240; i += 16) P(x0 + i, GY - 42, 8, 4, '#2b2b2b');
    }
    P(244, 112, 232, 130, '#dfe9e4'); for (let i = 248; i < 474; i += 76) { P(i, 118, 70, 124, 'rgba(160,220,200,0.45)'); P(i, 116, 70, 3, '#3c7a5a'); P(i, 118, 3, 124, '#3c7a5a'); P(i + 67, 118, 3, 124, '#3c7a5a'); for (let k = 6; k < 66; k += 10) P(i + k, 120, 6, 2, '#ffffff'); P(i + 4, 236, 62, 3, '#3c7a5a'); }
    for (let i = 980; i < 1200; i += 12) { P(i, 118, 6, 3, '#ffffff'); P(i, GY - 120, 1, 2, '#ffffff'); }
    for (let i = 980; i < 1200; i += 40) P(i, 121, 2, GY - 160, '#d6dde3');
    // rotaia aerea del matrimonio: i ganci portano la carrozzeria sopra il motore
    P(480, GY - 116, 240, 4, '#5a6068'); P(480, GY - 112, 240, 1, '#3a3f45'); for (let i = 486; i < 720; i += 30) P(i, GY - 124, 2, 8, '#3a3f45');
    // le cinque fasi, numerate: si vede la macchina nascere da sinistra a destra
    [['1 SCOCCA', '#5a6570'], ['2 VERNICIATURA', '#3c7a5a'], ['3 MATRIMONIO', '#8a1a1a'], ['4 MONTAGGIO', '#c99a00'], ['5 COLLAUDO', '#1f3f7a']].forEach(([t, c], k) => {
      const cx = k * 240 + 120, w = textW(t, 1, false) + 12;
      P(cx - w / 2 - 1, 75, w + 2, 13, '#2b2e33'); P(cx - w / 2, 76, w, 11, '#ffffff'); P(cx - w / 2, 76, 4, 11, c);
      text(t, cx + 2, 78, { c: '#2b2e33', o: null });
      for (let q = 0; q < 3; q++) P(cx + w / 2 + 6 + q * 4, 80, 2, 3, c);
    });
  });
  for (let k = 0; k < 14; k++) masCars.push({ x: k * 86, c: k % 4, m: MAS_MODELS[k % 3] });
}
