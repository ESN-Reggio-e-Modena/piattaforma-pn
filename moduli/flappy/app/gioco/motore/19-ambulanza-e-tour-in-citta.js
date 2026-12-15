// Ambulanza, autobus, monopattini, tour in città e personaggi di contorno.

import { assegnaX, GY, mix, mk, P, rng, text, W, X } from "./00-fondamenta.js";
import { shadeC } from "./01-veicoli-e-meteo.js";
import { zoneStrip } from "./03-sfondo-teatro-e-terreno.js";
import {
  FOLK_HR, FOLK_PA, FOLK_SH, FOLK_SK, hash32, lampPost, personRaw, streetOf,
} from "./04-rasterizzazione-e-duomo.js";
import { Z } from "./05-scene-palazzina-e-museo.js";
import { CAR3D, makeCar3D } from "./09-museo-ferrari-auto-3d.js";
import { BLU, HAIRS, partybagParty, SKINS } from "./15-acetaia.js";
import { walker16 } from "./17-persone-esn-e-palazzo-ducale.js";
import { makeBus } from "./18-cani-giostra-e-bus.js";

// ambulanza 118: furgone bianco nello stile 3D delle auto, fascia arancio e rossa, lampeggianti blu (due fotogrammi)
function makeAmbulance(k = 11) {
  const base = makeCar3D({ ...CAR3D.van, col: '#f4f4f2' }, k, true), up = 4, frames = [];
  for (let f = 0; f < 2; f++) {
    const [cv, x] = mk(base.width, base.height + up); x.drawImage(base, 0, up);
    const id = x.getImageData(0, 0, cv.width, cv.height), d = id.data, Hh = cv.height;
    // fascia: sostituisce i pixel chiari della carrozzeria in una banda a metà altezza
    for (let yy = Math.round(Hh * 0.5); yy < Math.round(Hh * 0.66); yy++) for (let xx = 0; xx < cv.width; xx++) {
      const o = (yy * cv.width + xx) * 4; if (d[o + 3] > 200 && d[o] > 170 && d[o + 1] > 170 && d[o + 2] > 160) { const red = yy > Hh * 0.6, sh = d[o] / 255; d[o] = Math.round((red ? 210 : 245) * sh); d[o + 1] = Math.round((red ? 40 : 120) * sh); d[o + 2] = Math.round((red ? 30 : 20) * sh); }
    }
    x.putImageData(id, 0, 0);
    // trova il tetto e ci mette la barra dei lampeggianti
    let roofY = 0; for (let yy = 0; yy < Hh && !roofY; yy++) { const o = (yy * cv.width + Math.round(cv.width * 0.45)) * 4; if (d[o + 3] > 200) roofY = yy; }
    const lx = Math.round(cv.width * 0.3), lw = Math.round(cv.width * 0.3);
    x.fillStyle = '#2a2a2a'; x.fillRect(lx, roofY - 1, lw, 1);
    x.fillStyle = f ? '#3a7aff' : '#1a3a8a'; x.fillRect(lx, roofY - 3, Math.round(lw / 3), 2);
    x.fillStyle = f ? '#1a3a8a' : '#3a7aff'; x.fillRect(lx + lw - Math.round(lw / 3), roofY - 3, Math.round(lw / 3), 2);
    x.fillStyle = '#e8e8e8'; x.fillRect(lx + Math.round(lw / 3), roofY - 3, lw - 2 * Math.round(lw / 3), 2);
    // croce e 118 sulla fiancata
    const cx = Math.round(cv.width * 0.3), cy = Math.round(Hh * 0.4); x.fillStyle = '#d42a1c'; x.fillRect(cx - 1, cy - 3, 3, 7); x.fillRect(cx - 3, cy - 1, 7, 3);
    const ox = X; assegnaX(x); text('118', Math.round(cv.width * 0.5), Math.round(Hh * 0.68), { c: '#1a3a8a', o: null }); assegnaX(ox);
    frames.push(cv);
  }
  return frames;
}
export let BUSES;
export let AMBULANCE;

// --- monopattino elettrico: persona in piedi sulla pedana, manubrio alto ---
export function drawScooter(x, yb, fw, sh, sk, hr, pa) {
  for (const wx of [x - 5, x + 6]) { P(wx, yb - 3, 3, 3, '#1a1a1a'); P(wx + 1, yb - 2, 1, 1, '#e8202a'); P(wx + 1, yb - 3, 1, 1, '#c81a1a'); }
  P(x - 4, yb - 4, 11, 1, '#1a1a1a'); P(x - 3, yb - 3, 9, 1, '#2f9be0');
  const fx = fw > 0 ? x + 7 : x - 4;
  P(fx, yb - 17, 1, 14, '#2f9be0'); P(fx + (fw > 0 ? 1 : -1), yb - 9, 1, 5, '#2f9be0'); P(fx, yb - 8, 1, 1, '#1a1a1a');
  P(fx - 1, yb - 17, 3, 1, '#1a1a1a'); P(fx - 2, yb - 17, 1, 1, '#e8202a'); P(fx + 2, yb - 17, 1, 1, '#e8202a');
  personRaw(x, yb - 4, sh, sk, hr, pa);
  P(fw > 0 ? x + 4 : x - 3, yb - 16, 3, 1, sk);
  P(fw > 0 ? x + 8 : x - 6, yb - 12, 1, 1, '#fff3c4');
}

// --- davanti al Duomo: un gruppo di ragazzi in city tour, con la guida e la cassa arancione in spalla ---
export function drawCityTour(off) {
  const t = performance.now() / 1000, L = 1100, s0 = -(((off % L) + L) % L), c0 = Math.floor(off / L);
  for (let base = Math.floor(s0), j = 0; base < W; base += L, j++) {
    const gx = base + 440; if (gx < -90 || gx > W + 30) continue;
    const yb = GY - 1, cyc = c0 + j, hh = n => hash32(cyc * 977 + n * 31);
    // la guida, girata verso il gruppo, con la bandierina alzata
    const gu = gx + 70, wave = Math.round(Math.sin(t * 3) * 1.5);
    personRaw(gu, yb, BLU, SKINS[1], HAIRS[0], '#1a1a1a');
    P(gu - 2, yb - 24, 1, 13, '#5a5a5a'); P(gu - 9, yb - 28 + wave, 7, 5, '#ec008c'); P(gu - 9, yb - 28 + wave, 7, 1, '#ff6ac0'); P(gu - 3, yb - 12, 1, 1, SKINS[1]);
    if (Math.floor(t * 2) % 2) P(gu + 4, yb - 13, 3, 1, SKINS[1]);
    // i ragazzi: alcuni ballano con la musica (si muovono le braccia, i piedi restano a terra)
    const xs = [0, 7, 14, 22, 33, 40, 48, 56];
    xs.forEach((dx, i) => {
      if (hh(i + 50) < 0.12 && i !== 3) return;
      const x = gx + dx, sh = FOLK_SH[Math.floor(hh(i) * FOLK_SH.length)], sk = FOLK_SK[Math.floor(hh(i + 10) * FOLK_SK.length)], hr = FOLK_HR[Math.floor(hh(i + 20) * FOLK_HR.length)], pa = FOLK_PA[Math.floor(hh(i + 30) * FOLK_PA.length)];
      personRaw(x, yb, sh, sk, hr, pa);
      const dance = Math.floor(t * 4 + i * 1.7) % 2;
      if (i === 3) {
        // la cassa arancione sulla spalla, tenuta con il braccio
        P(x + 3, yb - 18, 7, 6, '#f47b20'); P(x + 3, yb - 18, 7, 1, '#ff9a48'); P(x + 4, yb - 16, 2, 2, '#2a2a2a'); P(x + 7, yb - 16, 2, 2, '#2a2a2a'); P(x + 4, yb - 19, 5, 1, '#2a2a2a');
        P(x + 5, yb - 12, 1, 1, sk);
        for (let k = 0; k < 3; k++) {
          const u = (t * 0.55 + k / 3) % 1, nx = Math.round(x + 8 + u * 12 + Math.sin(t * 3 + k * 2) * 2), ny = Math.round(yb - 22 - u * 18);
          X.globalAlpha = Math.max(0, 1 - u) * (X.globalAlpha || 1); const nc = ['#ffd21f', '#ffffff', '#ff8ae6'][k];
          P(nx, ny, 2, 2, nc); P(nx + 1, ny - 4, 1, 4, nc); P(nx + 2, ny - 4, 1, 1, nc); X.globalAlpha = 1;
        }
      } else if (hh(i + 40) < 0.5) {
        if (dance) { P(x - 2, yb - 16, 1, 4, sk); P(x + 4, yb - 16, 1, 4, sk); } else { P(x - 3, yb - 12, 1, 2, sk); P(x + 5, yb - 12, 1, 2, sk); }
      } else if (hh(i + 45) < 0.4) { P(x + 3, yb - 15, 2, 3, '#2a2a2a'); }   // foto col telefono al Duomo
    });
  }
}

// --- Giardini Ducali: partita di flunkyball (rossi contro blu) ---
export function drawFlunky(off) {
  const t = performance.now() / 1000, L = 560, s0 = -(((off % L) + L) % L), T = 7;
  for (let base = Math.floor(s0); base < W; base += L) {
    { const px = base + 362; if (px > -60 && px < W + 60) partybagParty(px, GY - 1, t, ['#d64045', '#2e3192', '#ffd21f', '#3c7a3a', '#ffffff', '#e67e22', '#8e44ad']); }
    const x0 = base + 92; if (x0 < -140 || x0 > W + 20) continue;
    const yb = GY - 1, cyc = Math.floor(t / T), u = t % T, A = cyc % 2 === 0, dir = A ? 1 : -1, hit = hash32(cyc * 13 + 5) < 0.65;
    const teamA = [x0, x0 + 9, x0 + 18], teamB = [x0 + 102, x0 + 111, x0 + 120], bx = x0 + 60;
    const thrower = A ? teamA[2] : teamB[0], runnerHome = A ? teamB[0] : teamA[2];
    const land = hit ? bx + dir * 8 : bx + dir * 20;
    // posizione del corridore della squadra che deve rimettere in piedi la bottiglia
    let rx = runnerHome, carrying = false, moving = false;
    if (u > 1.0 && u < 2.3) { rx = runnerHome + (land - runnerHome) * (u - 1.0) / 1.3; moving = true; }
    else if (u >= 2.3 && u < 2.9) rx = land;
    else if (u >= 2.9 && u < 4.4) { rx = land + (runnerHome - land) * (u - 2.9) / 1.5; moving = true; carrying = true; }
    const drinking = hit && u > 0.8 && u < 4.4;
    const bottleDown = hit && u > 0.68 && u < 2.7;
    // squadre
    const team = (xs, col, isThrow) => xs.forEach((x, i) => {
      if (x === runnerHome && !(u < 1.0 || u >= 4.4)) return;
      const sk = SKINS[(i + (col === BLU ? 1 : 0)) % 4];
      personRaw(x, yb, col, sk, HAIRS[(i * 2 + (col === BLU ? 1 : 0)) % 5], '#2f3a4a');
      const fx = col === BLU ? -1 : 1;
      if (isThrow && drinking) { P(fx > 0 ? x + 3 : x - 2, yb - 16, 2, 5, '#7a4a14'); P(fx > 0 ? x + 3 : x - 2, yb - 17, 2, 1, '#e8d070'); }
      else P(fx > 0 ? x + 5 : x - 3, yb - 9, 1, 4, '#3a7a2a');
      if (isThrow && x === thrower && u < 0.35) P(fx > 0 ? x + 4 : x - 3, yb - 16 + Math.round(u * 10), 2, 2, sk);
    });
    team(teamA, '#d64045', A); team(teamB, BLU, !A);
    // il corridore
    if (u >= 1.0 && u < 4.4) {
      const col = A ? BLU : '#d64045';
      if (moving) walker16(Math.round(rx), yb, col, SKINS[2], HAIRS[3], t * 1.6, 0); else personRaw(Math.round(rx), yb, col, SKINS[2], HAIRS[3], '#2f3a4a');
      if (carrying) P(Math.round(rx) + 1, yb - 10, 2, 2, '#f2f2f2');
    }
    // la bottiglia bersaglio in mezzo
    if (bottleDown) { P(bx - 3, yb - 2, 7, 2, '#e8e8e8'); P(bx + 4 * dir, yb - 2, 1, 2, '#2f6e8e'); }
    else { P(bx, yb - 7, 3, 7, '#e8e8e8'); P(bx, yb - 5, 3, 2, '#d64045'); P(bx + 1, yb - 8, 1, 1, '#2f6e8e'); }
    // la pallina
    if (u < 0.7) { const s = u / 0.7, sx = thrower + dir * 4, ex = hit ? bx + 1 : land; const px = sx + (ex - sx) * s, py = yb - 13 + (hit ? 8 : 12) * s - Math.sin(Math.PI * s) * 16; P(Math.round(px), Math.round(py), 2, 2, '#f2f2f2'); }
    else if (u < 2.3) P(land, yb - 2, 2, 2, '#f2f2f2');
    // esultanza quando si colpisce
    if (hit && u > 0.7 && u < 1.3) { const x = thrower; P(x - 2, yb - 17, 1, 5, SKINS[0]); P(x + 4, yb - 17, 1, 5, SKINS[0]); }
  }
}

// --- dentro il Palazzo dei Musei, in sezione: sotto i Musei Civici, sopra la Galleria Estense (dalla foto: pareti chiare, cornici dorate, faretti sui binari) ---
export let MUSEI_F1, MUSEI_F2, MUSEI_TOP;
// --- Dipinti della Galleria Estense: paesaggi e figure, disegnati a piena risoluzione (5 punti per pixel di scena) ---
const DIP_K = 5;
export const DIP_GENERI = 12; // 0-5 paesaggi, 6-11 figure
export function dipinto(kind, w, h, seed) {
  const K = DIP_K, [c, x] = mk(Math.round(w * K), Math.round(h * K));
  x.imageSmoothingEnabled = true; x.scale(K, K);
  const r = rng(seed), rv = (a, b) => a + r() * (b - a), pick = a => a[Math.floor(r() * a.length)];
  const R = (px, py, pw, ph, col) => { x.fillStyle = col; x.fillRect(px, py, pw, ph); };
  const E = (cx, cy, rx, ry, col, rot = 0) => { x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, Math.max(0.05, rx), Math.max(0.05, ry), rot, 0, Math.PI * 2); x.fill(); };
  const poly = (col, ...p) => { x.fillStyle = col; x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.closePath(); x.fill(); };
  const grad = (y0, y1, c0, c1, x0 = 0, x1 = w) => { const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, c0); g.addColorStop(1, c1); x.fillStyle = g; x.fillRect(x0, y0, x1 - x0, y1 - y0); };
  const alpha = (a, f) => { x.globalAlpha = a; f(); x.globalAlpha = 1; };
  const hills = (base, amp, col, ph, fr = 1) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, h + 1); for (let i = 0; i <= w + 0.5; i += 0.4) x.lineTo(i, base - amp * (0.6 * Math.sin(i * 0.22 * fr + ph) + 0.4 * Math.sin(i * 0.57 * fr + ph * 2.3))); x.lineTo(w, h + 1); x.closePath(); x.fill(); };
  const strokes = (n, cols, y0, y1, len, a = 0.3) => { x.globalAlpha = a; for (let i = 0; i < n; i++) R(rv(-1, w), rv(y0, y1), rv(len * 0.4, len), rv(0.2, 0.4), pick(cols)); x.globalAlpha = 1; };
  const cloud = (cx, cy, s, col) => { E(cx, cy, s, s * 0.45, col); E(cx - s * 0.6, cy + s * 0.12, s * 0.6, s * 0.32, col); E(cx + s * 0.7, cy + s * 0.1, s * 0.7, s * 0.34, col); };
  const cypress = (cx, yb, hh, col = '#24402a') => { E(cx, yb - hh * 0.5, hh * 0.13, hh * 0.5, col); alpha(0.35, () => E(cx - hh * 0.04, yb - hh * 0.55, hh * 0.05, hh * 0.38, '#4e7a4a')); };
  const tree = (cx, yb, s, col) => { R(cx - s * 0.08, yb - s * 0.7, s * 0.16, s * 0.7, '#4a3220'); E(cx, yb - s, s * 0.55, s * 0.45, col); alpha(0.4, () => E(cx - s * 0.15, yb - s * 1.1, s * 0.3, s * 0.22, shadeC(col, 0.25))); };
  const house = (cx, yb, s, wall, roof) => { R(cx - s, yb - s, s * 2, s, wall); poly(roof, cx - s * 1.15, yb - s, cx, yb - s * 1.6, cx + s * 1.15, yb - s); R(cx - s * 0.5, yb - s * 0.6, s * 0.25, s * 0.3, '#3a2a20'); R(cx + s * 0.25, yb - s * 0.6, s * 0.25, s * 0.3, '#3a2a20'); };
  const SKIN = pick(['#f0c8a4', '#e8b890', '#d8a078', '#f4d2b4', '#c88a62']);
  const face = (cx, cy, s, o = {}) => {   // s = altezza della testa
    const skin = o.skin || SKIN, sh = shadeC(skin, -0.16), hair = o.hair || pick(['#3a2414', '#5a3a1e', '#1e1610', '#8a5a2a', '#b88a4a']);
    R(cx - s * 0.17, cy + s * 0.3, s * 0.34, s * 0.45, sh);
    if (o.long) E(cx, cy + s * 0.1, s * 0.5, s * 0.62, hair);
    E(cx, cy, s * 0.38, s * 0.5, skin);
    alpha(0.45, () => E(cx + s * 0.13 * (o.side || 1), cy + s * 0.06, s * 0.22, s * 0.42, sh));
    alpha(0.25, () => { E(cx - s * 0.18, cy + s * 0.15, s * 0.09, s * 0.06, '#e07060'); E(cx + s * 0.18, cy + s * 0.15, s * 0.09, s * 0.06, '#e07060'); });
    if (!o.noHair) { x.fillStyle = hair; x.beginPath(); x.ellipse(cx, cy - s * 0.12, s * 0.41, s * 0.42, 0, Math.PI, Math.PI * 2); x.fill(); E(cx, cy - s * 0.3, s * 0.4, s * 0.22, hair); }
    E(cx - s * 0.15, cy + s * 0.02, s * 0.06, s * 0.035, '#2a1a10'); E(cx + s * 0.15, cy + s * 0.02, s * 0.06, s * 0.035, '#2a1a10');
    R(cx - s * 0.22, cy - s * 0.07, s * 0.14, s * 0.025, shadeC(hair, -0.1)); R(cx + s * 0.08, cy - s * 0.07, s * 0.14, s * 0.025, shadeC(hair, -0.1));
    alpha(0.5, () => poly(sh, cx, cy + s * 0.02, cx + s * 0.06, cy + s * 0.2, cx - s * 0.02, cy + s * 0.2));
    E(cx, cy + s * 0.31, s * 0.1, s * 0.03, o.lips || '#a8503e');
    if (o.beard) { x.fillStyle = hair; x.beginPath(); x.ellipse(cx, cy + s * 0.22, s * 0.36, s * 0.3, 0, 0, Math.PI); x.fill(); E(cx, cy + s * 0.31, s * 0.1, s * 0.03, '#6a3a2a'); }
  };
  const sky = (top, bot) => grad(0, h, top, bot);
  const vignetta = a => { const g = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(20,10,0,${a})`); x.fillStyle = g; x.fillRect(0, 0, w, h); };
  const SKIES = [['#6a9ed0', '#e8e4c8'], ['#e88a5a', '#f8d8a0'], ['#8aa8c8', '#f0e8d8'], ['#4a78b8', '#c8dce8']];

  if (kind === 0) { // colline emiliane con cipressi e casolare
    const s = pick(SKIES); sky(s[0], s[1]);
    if (r() < 0.6) E(rv(w * 0.6, w * 0.85), h * 0.18, Math.min(w, h) * 0.07, Math.min(w, h) * 0.07, '#fff4d0');
    cloud(rv(w * 0.1, w * 0.5), h * rv(0.1, 0.22), w * 0.12, 'rgba(255,255,255,0.75)');
    hills(h * 0.5, h * 0.06, mix(s[1], '#7a8aa0', 0.5), rv(0, 6), 0.7);
    hills(h * 0.6, h * 0.07, '#8aa060', rv(0, 6));
    hills(h * 0.72, h * 0.05, '#6a8a44', rv(0, 6), 1.3);
    house(w * rv(0.3, 0.7), h * 0.66, Math.max(1, w * 0.05), '#e8d0a0', '#b0582e');
    for (let i = 0; i < 4; i++) cypress(w * rv(0.05, 0.95), h * rv(0.66, 0.8), h * rv(0.12, 0.2));
    poly('#c8b080', w * 0.45, h, w * 0.6, h, w * 0.52, h * 0.74, w * 0.5, h * 0.74);
    strokes(w * 3, ['#9ab868', '#5a7a3a', '#c8c070'], h * 0.6, h, 3);
  } else if (kind === 1) { // marina con veliero e scogliera
    const s = pick(SKIES), hz = h * rv(0.45, 0.55); sky(s[0], s[1]);
    cloud(w * rv(0.2, 0.8), h * 0.15, w * 0.14, 'rgba(255,255,255,0.7)');
    grad(hz, h, '#3a6a9a', '#1e3a5a');
    strokes(w * 5, ['#ffffff', '#8ab8d8', '#5a8ab8'], hz + 0.5, h, 3, 0.45);
    const L = r() < 0.5; poly('#6a5a48', L ? 0 : w, hz - h * 0.2, L ? w * 0.28 : w * 0.72, hz - h * 0.05, L ? w * 0.36 : w * 0.64, h, L ? 0 : w, h);
    alpha(0.5, () => poly('#8a7a60', L ? 0 : w, hz - h * 0.2, L ? w * 0.14 : w * 0.86, hz - h * 0.14, L ? w * 0.12 : w * 0.88, h));
    const bx = L ? w * 0.65 : w * 0.35, by = hz + h * 0.1, bs = Math.min(w, h) * 0.18;
    poly('#5a3a20', bx - bs * 0.8, by, bx + bs * 0.8, by, bx + bs * 0.55, by + bs * 0.3, bx - bs * 0.55, by + bs * 0.3);
    R(bx - 0.15, by - bs * 1.4, 0.3, bs * 1.4, '#3a2a1a');
    poly('#f4ecd8', bx + 0.2, by - bs * 1.3, bx + bs * 0.75, by - bs * 0.1, bx + 0.2, by - bs * 0.1);
    poly('#e8dcc0', bx - 0.2, by - bs * 1.1, bx - bs * 0.6, by - bs * 0.15, bx - 0.2, by - bs * 0.15);
  } else if (kind === 2) { // Appennino innevato con lago e abeti
    sky('#5a88c0', '#dce8f0');
    const peaks = [[0.25, 0.25], [0.55, 0.18], [0.85, 0.3]];
    for (const [px, py] of peaks) {
      const cx = w * (px + rv(-0.05, 0.05)), top = h * (py + rv(-0.04, 0.04)), b = h * 0.62;
      poly('#7a8aa0', cx - w * 0.35, b, cx, top, cx + w * 0.35, b);
      alpha(0.6, () => poly('#5a6a80', cx, top, cx + w * 0.35, b, cx + w * 0.05, b));
      poly('#f4f8fc', cx - w * 0.08, top + h * 0.08, cx, top, cx + w * 0.08, top + h * 0.08, cx + w * 0.03, top + h * 0.1, cx - w * 0.02, top + h * 0.07);
    }
    grad(h * 0.62, h * 0.8, '#4a7aa8', '#2a5a80');
    alpha(0.25, () => { for (const [px, py] of peaks) poly('#c8d8e8', w * px - w * 0.2, h * 0.62, w * px, h * (1.24 - py) * 0.62 + h * 0.08, w * px + w * 0.2, h * 0.62); });
    R(0, h * 0.8, w, h * 0.2, '#4a6a3a');
    for (let i = 0; i < 6; i++) { const cx = w * rv(0, 1), yb = h * rv(0.82, 1), s = h * rv(0.08, 0.16); poly('#1e3a28', cx - s * 0.3, yb, cx, yb - s, cx + s * 0.3, yb); }
  } else if (kind === 3) { // veduta di Modena: Ghirlandina, Duomo e tetti
    const s = pick(SKIES); sky(s[0], s[1]);
    cloud(w * rv(0.5, 0.9), h * 0.12, w * 0.12, 'rgba(255,255,255,0.7)');
    const tx = w * rv(0.25, 0.4), tw = Math.max(1.6, w * 0.1);
    R(tx - tw / 2, h * 0.2, tw, h * 0.8, '#e8dcc0'); alpha(0.4, () => R(tx + tw * 0.1, h * 0.2, tw * 0.4, h * 0.8, '#b8a888'));
    for (let yy = h * 0.3; yy < h * 0.6; yy += h * 0.08) R(tx - tw * 0.3, yy, tw * 0.6, h * 0.025, '#5a4a3a');
    poly('#d8ccb0', tx - tw * 0.45, h * 0.2, tx, h * 0.04, tx + tw * 0.45, h * 0.2);
    R(tx - 0.1, h * 0.01, 0.2, h * 0.04, '#c9a24a');
    const dx = tx + w * 0.22; poly('#e4d4b0', dx - w * 0.16, h * 0.62, dx - w * 0.16, h * 0.45, dx, h * 0.35, dx + w * 0.16, h * 0.45, dx + w * 0.16, h * 0.62);
    E(dx, h * 0.47, w * 0.035, w * 0.035, '#8a6a4a');
    for (let i = 0; i < 9; i++) { const bx = w * rv(-0.05, 1), bw = w * rv(0.12, 0.22), bt = h * rv(0.58, 0.72); R(bx, bt, bw, h - bt, pick(['#d88a5a', '#e8b070', '#c8704a', '#e8c890'])); poly(pick(['#a84a2a', '#b8603a', '#8a3a22']), bx - 0.3, bt, bx + bw / 2, bt - h * 0.05, bx + bw + 0.3, bt); R(bx + bw * 0.3, bt + h * 0.06, bw * 0.15, h * 0.04, '#3a2a20'); }
    strokes(w * 2, ['#ffffff', '#f0d8a0'], 0, h * 0.4, 4, 0.15);
  } else if (kind === 4) { // notturno con la luna sul fiume
    sky('#0e1838', '#3a4a78');
    for (let i = 0; i < w; i++) E(rv(0, w), rv(0, h * 0.4), 0.15, 0.15, '#fff8e0');
    const mx2 = w * rv(0.25, 0.75), my = h * 0.2;
    alpha(0.25, () => E(mx2, my, h * 0.12, h * 0.12, '#fff0c0')); E(mx2, my, h * 0.06, h * 0.06, '#fff4d8');
    hills(h * 0.55, h * 0.04, '#1a2440', rv(0, 6));
    grad(h * 0.6, h, '#1a2a50', '#0a1228');
    alpha(0.55, () => { for (let yy = h * 0.62; yy < h; yy += 0.7) R(mx2 - rv(0.5, 2.5), yy, rv(1, 5), 0.3, '#f8e8b0'); });
    for (let i = 0; i < 3; i++) tree(r() < 0.5 ? w * rv(0, 0.2) : w * rv(0.8, 1), h * 0.62, h * rv(0.15, 0.25), '#101a20');
    house(w * rv(0.4, 0.6), h * 0.6, Math.max(1, w * 0.05), '#2a2a3a', '#1a1a28'); R(w * 0.5 - 0.3, h * 0.6 - w * 0.03, 0.6, 0.6, '#ffd070');
  } else if (kind === 5) { // pianura con pioppi, grano e casolare
    const s = pick(SKIES); sky(s[0], s[1]);
    cloud(w * rv(0.1, 0.9), h * rv(0.1, 0.25), w * 0.15, 'rgba(255,255,255,0.8)');
    const hz = h * 0.55; R(0, hz, w, h - hz, '#c8a848');
    for (let i = 0; i < 6; i++) { const yy = hz + (h - hz) * i / 6; R(0, yy, w, (h - hz) / 12, pick(['#d8b850', '#b8983a', '#e0c060', '#8a9a48'])); }
    strokes(w * 4, ['#f0d070', '#a8883a'], hz, h, 2, 0.4);
    for (let i = 0; i < 7; i++) { const px = w * (0.05 + i * 0.14) + rv(-0.5, 0.5), ph = h * rv(0.18, 0.28); R(px - 0.15, hz - ph * 0.2, 0.3, ph * 0.2, '#4a3220'); E(px, hz - ph * 0.6, Math.max(0.6, w * 0.035), ph * 0.45, pick(['#4a7a3a', '#5a8a42', '#3a6a32'])); }
    house(w * rv(0.6, 0.85), hz + 0.5, Math.max(1, w * 0.05), '#d8a878', '#a84a2a');
  } else if (kind === 6) { // ritratto di gentiluomo, fondo scuro
    grad(0, h, pick(['#3a3020', '#24302a', '#302024']), '#100c08');
    const cx = w * 0.5, s = Math.min(w * 0.42, h * 0.36), cy = h * 0.38;
    const cloth = pick(['#1a1a1a', '#2a1a3a', '#3a1a1a', '#1a2a3a']);
    E(cx, h * 1.02, w * 0.48, h * 0.38, cloth);
    if (r() < 0.6) { for (let i = 0; i < 7; i++) E(cx - s * 0.5 + i * s / 6, cy + s * 0.75, s * 0.12, s * 0.1, '#f4f0e8'); }
    else poly('#f0ece0', cx - s * 0.3, cy + s * 0.62, cx + s * 0.3, cy + s * 0.62, cx, cy + s * 1.05);
    face(cx, cy, s, { beard: r() < 0.6 });
    if (r() < 0.7) { E(cx, cy - s * 0.42, s * 0.55, s * 0.17, '#141414'); E(cx, cy - s * 0.52, s * 0.4, s * 0.14, '#141414'); }
    if (r() < 0.5) R(cx - s * 0.6, h * 0.92, s * 1.2, 0.4, '#c9a24a');
    vignetta(0.5);
  } else if (kind === 7) { // ritratto di dama con perle
    const bg = r() < 0.5;
    if (bg) { grad(0, h, '#2a3a2a', '#141810'); } else { grad(0, h, '#6a9ec8', '#e0dcc0'); hills(h * 0.7, h * 0.04, '#6a7a5a', 1); R(0, 0, w * 0.18, h, '#5a1e1e'); }
    const cx = w * 0.5, s = Math.min(w * 0.4, h * 0.34), cy = h * 0.37, dress = pick(['#9a2020', '#2a5a3a', '#2a3a7a', '#6a2a5a', '#c8a050']);
    E(cx, h * 1.04, w * 0.5, h * 0.4, dress);
    poly(SKIN, cx - s * 0.45, cy + s * 0.75, cx + s * 0.45, cy + s * 0.75, cx + s * 0.3, h * 0.82, cx - s * 0.3, h * 0.82);
    alpha(0.18, () => E(cx + w * 0.2, h * 0.98, w * 0.12, h * 0.25, '#000000'));
    face(cx, cy, s, { long: 1, lips: '#c04848' });
    for (let i = 0; i < 9; i++) E(cx - s * 0.32 + i * s * 0.08, cy + s * 0.92 + Math.sin(i / 8 * Math.PI) * s * 0.12, s * 0.035, s * 0.035, '#fffaf0');
    if (r() < 0.6) E(cx + s * 0.32, cy - s * 0.28, s * 0.09, s * 0.09, pick(['#c8302a', '#3060c0', '#f0e8d0']));
    vignetta(0.35);
  } else if (kind === 8) { // Madonna col Bambino, fondo oro
    if (r() < 0.6) grad(0, h, '#e8c060', '#b08828'); else grad(0, h, '#5a88c0', '#e8e0c0');
    const cx = w * 0.5, s = Math.min(w * 0.3, h * 0.24), cy = h * 0.3;
    alpha(0.9, () => E(cx, cy - s * 0.05, s * 0.75, s * 0.75, '#f4d878')); E(cx, cy - s * 0.05, s * 0.62, s * 0.62, '#e8c050');
    E(cx, h * 0.75, w * 0.42, h * 0.38, '#9a2a2a');
    x.fillStyle = '#1e3a8a'; x.beginPath(); x.moveTo(cx - s * 0.5, cy - s * 0.3); x.quadraticCurveTo(cx - w * 0.5, h * 0.6, cx - w * 0.42, h); x.lineTo(cx + w * 0.42, h); x.quadraticCurveTo(cx + w * 0.5, h * 0.6, cx + s * 0.5, cy - s * 0.3); x.quadraticCurveTo(cx, cy - s * 0.85, cx - s * 0.5, cy - s * 0.3); x.fill();
    alpha(0.4, () => { x.strokeStyle = '#e8c050'; x.lineWidth = 0.25; x.stroke(); });
    face(cx, cy, s, { noHair: 1, lips: '#b85048' });
    const bx = cx - w * 0.08, by = h * 0.62, bs = s * 0.62;
    E(bx, by - bs * 0.05, bs * 0.7, bs * 0.7, '#f4d878');
    E(bx + bs * 0.1, by + bs * 0.9, bs * 0.55, bs * 0.65, SKIN);
    face(bx, by, bs, { hair: '#c8904a' });
    alpha(0.9, () => E(cx + w * 0.05, h * 0.72, w * 0.16, h * 0.05, SKIN));
    vignetta(0.3);
  } else if (kind === 9) { // cavaliere: un duca d'Este a cavallo
    const s = pick(SKIES); sky(s[0], s[1]);
    hills(h * 0.62, h * 0.05, '#7a9060', rv(0, 6)); R(0, h * 0.75, w, h * 0.25, '#6a7a44');
    const hc = pick(['#f0ece4', '#5a3a22', '#2a1e18', '#a87a4a']), cx = w * 0.5, cy = h * 0.6, s2 = Math.min(w, h) * 0.22;
    for (const lx of [-0.7, -0.45, 0.5, 0.75]) R(cx + lx * s2, cy, s2 * 0.16, s2 * 0.9, shadeC(hc, -0.12));
    E(cx, cy, s2 * 1.0, s2 * 0.48, hc);
    poly(hc, cx + s2 * 0.6, cy - s2 * 0.1, cx + s2 * 1.0, cy - s2 * 1.0, cx + s2 * 1.25, cy - s2 * 0.85, cx + s2 * 0.95, cy + s2 * 0.1);
    E(cx + s2 * 1.25, cy - s2 * 0.75, s2 * 0.35, s2 * 0.18, hc, 0.6);
    poly(shadeC(hc, -0.3), cx - s2 * 0.9, cy - s2 * 0.1, cx - s2 * 1.4, cy + s2 * 0.7, cx - s2 * 1.1, cy + s2 * 0.75);
    const cape = pick(['#b02a2a', '#2a4a9a', '#e8c050']);
    poly(cape, cx - s2 * 0.1, cy - s2 * 1.1, cx - s2 * 0.8, cy + s2 * 0.1, cx + s2 * 0.1, cy - s2 * 0.2);
    R(cx - s2 * 0.18, cy - s2 * 1.1, s2 * 0.4, s2 * 0.8, '#3a3a4a');
    face(cx, cy - s2 * 1.35, s2 * 0.5);
    E(cx, cy - s2 * 1.6, s2 * 0.3, s2 * 0.1, '#141414');
    R(cx + s2 * 0.35, cy - s2 * 2.1, 0.2, s2 * 1.5, '#5a3a20'); poly(cape, cx + s2 * 0.45, cy - s2 * 2.1, cx + s2 * 1.1, cy - s2 * 1.9, cx + s2 * 0.45, cy - s2 * 1.65);
  } else if (kind === 10) { // festa campestre: un gruppo sul prato sotto l'albero
    const s = pick(SKIES); sky(s[0], s[1]);
    hills(h * 0.58, h * 0.05, '#8aa870', rv(0, 6)); R(0, h * 0.68, w, h * 0.32, '#6a8a48'); strokes(w * 3, ['#8ab060', '#4a6a30'], h * 0.68, h, 2);
    tree(w * (r() < 0.5 ? 0.18 : 0.82), h * 0.72, h * 0.32, '#3a6a32');
    poly('#f0e8d8', w * 0.3, h * 0.84, w * 0.75, h * 0.84, w * 0.8, h * 0.9, w * 0.25, h * 0.9);
    const n = w > 20 ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const px = w * (0.22 + i * 0.56 / (n - 1)), fs = h * rv(0.24, 0.3), yb = h * rv(0.86, 0.92), robe = pick(['#b02a2a', '#2a4a9a', '#e8c050', '#3a7a4a', '#8a3a7a', '#f0e8d8']);
      poly(robe, px - fs * 0.22, yb, px - fs * 0.12, yb - fs * 0.7, px + fs * 0.12, yb - fs * 0.7, px + fs * 0.22, yb);
      face(px, yb - fs * 0.82, fs * 0.28, { long: r() < 0.5 });
    }
  } else if (kind === 12) { // Annunciazione: l'angelo inginocchiato e Maria, il raggio di luce e la colomba
    grad(0, h, '#e8d8b0', '#c8b088'); R(0, h * 0.78, w, h * 0.22, '#a88a60'); for (let i = 0; i < w; i += 4) R(i, h * 0.78, 2, h * 0.22, '#b89a6a');
    for (const cx of [w * 0.12, w * 0.5, w * 0.88]) { R(cx - 0.8, h * 0.1, 1.6, h * 0.68, '#f0e6d0'); }
    x.fillStyle = '#5a88c0'; x.beginPath(); x.moveTo(w * 0.13, h * 0.78); x.lineTo(w * 0.13, h * 0.3); x.arc(w * 0.31, h * 0.3, w * 0.18, Math.PI, 0); x.lineTo(w * 0.49, h * 0.78); x.fill();
    hills(h * 0.7, h * 0.03, '#7a9a6a', 1);
    alpha(0.35, () => poly('#fff4c0', w * 0.95, 0, w, 0, w * 0.74, h * 0.55, w * 0.66, h * 0.5));
    E(w * 0.8, h * 0.18, w * 0.03, h * 0.025, '#ffffff'); E(w * 0.78, h * 0.18, w * 0.025, h * 0.035, '#ffffff', 0.6);
    const s = h * 0.15;
    // l'angelo: ali, veste bianca, inginocchiato
    poly('#f4ecd8', w * 0.2, h * 0.36, w * 0.06, h * 0.22, w * 0.12, h * 0.48); poly('#e8dcc0', w * 0.22, h * 0.38, w * 0.1, h * 0.3, w * 0.15, h * 0.52);
    poly('#f8f4ea', w * 0.17, h * 0.8, w * 0.22, h * 0.42, w * 0.32, h * 0.42, w * 0.38, h * 0.8);
    E(w * 0.27, h * 0.3, s * 0.6, s * 0.6, '#f4d878'); face(w * 0.27, h * 0.3, s, { hair: '#c8904a' });
    // Maria seduta, manto blu e veste rossa
    poly('#9a2a2a', w * 0.6, h * 0.8, w * 0.65, h * 0.45, w * 0.78, h * 0.45, w * 0.84, h * 0.8);
    poly('#1e3a8a', w * 0.6, h * 0.8, w * 0.64, h * 0.3, w * 0.72, h * 0.22, w * 0.8, h * 0.3, w * 0.86, h * 0.8, w * 0.78, h * 0.8, w * 0.72, h * 0.45, w * 0.66, h * 0.8);
    E(w * 0.72, h * 0.31, s * 0.6, s * 0.6, '#f4d878'); face(w * 0.72, h * 0.32, s * 0.95, { noHair: 1, lips: '#b85048' });
  } else if (kind === 13) { // Natività: la capanna di notte, la stella, il Bambino che illumina
    grad(0, h, '#141c3a', '#3a3858');
    for (let i = 0; i < w * 0.8; i++) E(rv(0, w), rv(0, h * 0.4), 0.12, 0.12, '#fff8e0');
    alpha(0.3, () => E(w * 0.5, h * 0.1, w * 0.08, w * 0.08, '#fff4c0')); poly('#fff4c0', w * 0.5, h * 0.04, w * 0.52, h * 0.1, w * 0.5, h * 0.17, w * 0.48, h * 0.1);
    R(0, h * 0.8, w, h * 0.2, '#3a3020');
    poly('#5a3a1e', w * 0.12, h * 0.42, w * 0.5, h * 0.26, w * 0.88, h * 0.42, w * 0.84, h * 0.46, w * 0.5, h * 0.32, w * 0.16, h * 0.46);
    R(w * 0.17, h * 0.44, w * 0.025, h * 0.38, '#4a2e16'); R(w * 0.81, h * 0.44, w * 0.025, h * 0.38, '#4a2e16');
    alpha(0.45, () => E(w * 0.5, h * 0.72, w * 0.22, h * 0.16, '#ffe8a0'));
    R(w * 0.42, h * 0.72, w * 0.16, h * 0.08, '#8a6a3a'); E(w * 0.5, h * 0.71, w * 0.06, h * 0.035, '#f4e8d8'); E(w * 0.5, h * 0.69, w * 0.03, w * 0.03, '#f4d878');
    const s = h * 0.14;
    poly('#1e3a8a', w * 0.24, h * 0.82, w * 0.28, h * 0.55, w * 0.38, h * 0.55, w * 0.4, h * 0.82); face(w * 0.33, h * 0.5, s, { noHair: 1 }); alpha(0.8, () => E(w * 0.33, h * 0.44, s * 0.45, s * 0.3, '#1e3a8a'));
    poly('#8a5a2a', w * 0.6, h * 0.82, w * 0.62, h * 0.52, w * 0.72, h * 0.52, w * 0.76, h * 0.82); face(w * 0.67, h * 0.46, s, { beard: 1, hair: '#8a8078' });
    E(w * 0.22, h * 0.62, w * 0.06, h * 0.05, '#8a6a4a'); E(w * 0.83, h * 0.63, w * 0.05, h * 0.045, '#6a6a6a');
  } else if (kind === 14) { // Crocifissione: la croce al centro, Maria e Giovanni ai lati
    grad(0, h, '#3a3040', '#a86a4a'); hills(h * 0.74, h * 0.06, '#4a4a30', 2); R(0, h * 0.82, w, h * 0.18, '#5a4a30');
    R(w * 0.48, h * 0.08, w * 0.04, h * 0.76, '#4a2e16'); R(w * 0.3, h * 0.2, w * 0.4, h * 0.045, '#4a2e16');
    const sk = '#e8c8a8';
    poly(sk, w * 0.33, h * 0.22, w * 0.47, h * 0.25, w * 0.47, h * 0.28, w * 0.33, h * 0.25); poly(sk, w * 0.67, h * 0.22, w * 0.53, h * 0.25, w * 0.53, h * 0.28, w * 0.67, h * 0.25);
    poly(sk, w * 0.46, h * 0.25, w * 0.54, h * 0.25, w * 0.53, h * 0.5, w * 0.47, h * 0.5); R(w * 0.46, h * 0.48, w * 0.08, h * 0.06, '#f4f0e8'); poly(sk, w * 0.47, h * 0.54, w * 0.53, h * 0.54, w * 0.515, h * 0.72, w * 0.485, h * 0.72);
    E(w * 0.5, h * 0.2, h * 0.05, h * 0.05, '#e8c050'); E(w * 0.5, h * 0.21, h * 0.035, h * 0.045, sk); R(w * 0.48, h * 0.17, w * 0.04, h * 0.02, '#5a3a1e');
    const s = h * 0.13;
    poly('#1e3a8a', w * 0.18, h * 0.84, w * 0.22, h * 0.5, w * 0.32, h * 0.5, w * 0.36, h * 0.84); face(w * 0.27, h * 0.46, s, { noHair: 1 }); alpha(0.85, () => E(w * 0.27, h * 0.41, s * 0.45, s * 0.3, '#1e3a8a'));
    poly('#b02a2a', w * 0.64, h * 0.84, w * 0.68, h * 0.5, w * 0.78, h * 0.5, w * 0.82, h * 0.84); face(w * 0.73, h * 0.46, s, { long: 1, hair: '#8a5a2a' });
  } else if (kind === 15) { // Ultima Cena: la lunga tavola con la tovaglia bianca e gli apostoli
    grad(0, h, '#c8b898', '#8a7a60');
    for (const ax of [0.2, 0.5, 0.8]) { x.fillStyle = '#8ab0d0'; x.beginPath(); x.moveTo(w * (ax - 0.07), h * 0.42); x.lineTo(w * (ax - 0.07), h * 0.2); x.arc(w * ax, h * 0.2, w * 0.07, Math.PI, 0); x.lineTo(w * (ax + 0.07), h * 0.42); x.fill(); }
    const n = w > 30 ? 9 : 7, s = h * 0.12;
    for (let q = 0; q < n; q++) {
      const px = w * (0.1 + q * 0.8 / (n - 1)), mid = q === (n - 1) / 2;
      poly(mid ? '#b02a2a' : pick(['#3a6a8a', '#8a5a2a', '#5a7a3a', '#9a7a3a', '#6a3a5a', '#c8a050']), px - s * 0.6, h * 0.66, px - s * 0.4, h * 0.5, px + s * 0.4, h * 0.5, px + s * 0.6, h * 0.66);
      if (mid) E(px, h * 0.45, s * 0.6, s * 0.6, '#f4d878');
      face(px, h * 0.45, s, { beard: r() < 0.6, long: mid });
    }
    R(w * 0.04, h * 0.62, w * 0.92, h * 0.1, '#f4f0e6'); R(w * 0.04, h * 0.72, w * 0.92, h * 0.12, '#e0d8c8'); for (let q = 0; q < 8; q++) E(w * (0.12 + q * 0.11), h * 0.63, w * 0.015, h * 0.012, pick(['#c8a050', '#8a2a2a', '#e8c070']));
    R(0, h * 0.84, w, h * 0.16, '#6a5a40');
  } else if (kind === 16) { // Adorazione dei Magi: Maria col Bambino, i tre re con i doni, la stella
    const s0 = pick(SKIES); sky(s0[0], s0[1]); hills(h * 0.6, h * 0.05, '#8a9a6a', 1); R(0, h * 0.78, w, h * 0.22, '#7a8a50');
    poly('#fff4c0', w * 0.85, h * 0.06, w * 0.87, h * 0.11, w * 0.85, h * 0.16, w * 0.83, h * 0.11);
    R(w * 0.66, h * 0.36, w * 0.3, h * 0.44, '#8a7a60'); poly('#6a4a2a', w * 0.62, h * 0.38, w * 0.81, h * 0.26, w * 1, h * 0.38);
    const s = h * 0.13;
    poly('#1e3a8a', w * 0.68, h * 0.82, w * 0.72, h * 0.5, w * 0.84, h * 0.5, w * 0.9, h * 0.82); E(w * 0.78, h * 0.45, s * 0.6, s * 0.6, '#f4d878'); face(w * 0.78, h * 0.46, s, { noHair: 1 });
    E(w * 0.72, h * 0.64, s * 0.4, s * 0.4, '#f4d878'); face(w * 0.72, h * 0.64, s * 0.6, { hair: '#c8904a' });
    [[0.14, '#b02a2a'], [0.32, '#2a5a3a'], [0.5, '#6a2a7a']].forEach(([fx, c], q) => {
      const kn = q === 2; poly(c, w * (fx - 0.08), h * 0.84, w * (fx - 0.05), h * (kn ? 0.6 : 0.5), w * (fx + 0.05), h * (kn ? 0.6 : 0.5), w * (fx + 0.08), h * 0.84);
      face(w * fx, h * (kn ? 0.55 : 0.45), s, { beard: q !== 1, skin: q === 1 ? '#8a5a3a' : undefined });
      for (let k = 0; k < 3; k++) poly('#e8c050', w * fx - s * 0.35 + k * s * 0.35, h * (kn ? 0.49 : 0.39), w * fx - s * 0.2 + k * s * 0.35, h * (kn ? 0.44 : 0.34), w * fx - s * 0.05 + k * s * 0.35, h * (kn ? 0.49 : 0.39));
      R(w * fx + s * 0.4, h * (kn ? 0.66 : 0.6), s * 0.4, s * 0.35, '#e8c050');
    });
  } else if (kind === 17) { // San Geminiano, patrono di Modena: il vescovo con mitra e pastorale, la città alle spalle
    const s0 = pick(SKIES); sky(s0[0], s0[1]);
    R(w * 0.08, h * 0.5, w * 0.03, h * 0.3, '#e8dcc0'); poly('#e8dcc0', w * 0.075, h * 0.5, w * 0.095, h * 0.4, w * 0.115, h * 0.5);
    for (let q = 0; q < 5; q++) R(w * (0.14 + q * 0.06), h * rv(0.6, 0.68), w * 0.05, h * 0.2, pick(['#d88a5a', '#e8b070', '#c8704a']));
    R(0, h * 0.8, w, h * 0.2, '#7a8a50');
    const cx = w * 0.62, s = h * 0.15;
    poly('#e8c050', cx - w * 0.2, h * 0.96, cx - s * 0.5, h * 0.36, cx + s * 0.5, h * 0.36, cx + w * 0.2, h * 0.96);
    poly('#b02a2a', cx - w * 0.14, h * 0.96, cx - s * 0.4, h * 0.42, cx + s * 0.4, h * 0.42, cx + w * 0.14, h * 0.96);
    R(cx - s * 0.08, h * 0.42, s * 0.16, h * 0.5, '#e8c050');
    E(cx, h * 0.27, s * 0.62, s * 0.62, '#f4d878'); face(cx, h * 0.3, s, { beard: 1, hair: '#e8e4dc' });
    poly('#f4f0e6', cx - s * 0.32, h * 0.22, cx, h * 0.08, cx + s * 0.32, h * 0.22); R(cx - s * 0.02, h * 0.09, s * 0.04, h * 0.13, '#e8c050');
    R(cx + w * 0.17, h * 0.15, w * 0.02, h * 0.8, '#c8a040'); x.strokeStyle = '#c8a040'; x.lineWidth = w * 0.02; x.beginPath(); x.arc(cx + w * 0.2, h * 0.15, w * 0.035, Math.PI, Math.PI * 2.3); x.stroke();
    E(cx - s * 0.6, h * 0.52, s * 0.15, s * 0.12, SKIN); R(cx - s * 0.62, h * 0.45, s * 0.05, s * 0.12, SKIN);
  } else { // figura in piedi in una nicchia ad arco (un santo o una dama)
    grad(0, h, '#c8b898', '#8a7a60');
    x.fillStyle = '#4a6a9a'; x.beginPath(); x.moveTo(w * 0.18, h); x.lineTo(w * 0.18, h * 0.3); x.arc(w * 0.5, h * 0.3, w * 0.32, Math.PI, 0); x.lineTo(w * 0.82, h); x.fill();
    grad(h * 0.05, h * 0.75, '#6a98c8', '#e0dcc0', w * 0.2, w * 0.8);
    hills(h * 0.72, h * 0.03, '#7a8a6a', 2); R(w * 0.18, h * 0.85, w * 0.64, h * 0.15, '#9a8a70');
    const cx = w * 0.5, s = h * 0.13, robe = pick(['#b02a2a', '#2a4a9a', '#3a7a4a', '#7a3a2a']), mant = pick(['#e8c050', '#f0e8d8', '#9a2a2a']);
    poly(robe, cx - w * 0.2, h * 0.92, cx - s * 0.5, h * 0.33, cx + s * 0.5, h * 0.33, cx + w * 0.2, h * 0.92);
    poly(mant, cx - w * 0.2, h * 0.92, cx - s * 0.55, h * 0.34, cx - s * 0.1, h * 0.5, cx, h * 0.92);
    if (r() < 0.6) { E(cx, h * 0.24, s * 0.65, s * 0.65, '#f4d878'); E(cx, h * 0.24, s * 0.52, s * 0.52, '#e8c050'); }
    face(cx, h * 0.24, s, { long: r() < 0.5, beard: r() < 0.3 });
    R(cx + s * 0.4, h * 0.42, s * 0.5, s * 0.3, SKIN);
  }
  // vernice antica: velatura calda e ombra sui bordi
  x.fillStyle = 'rgba(150,100,30,0.08)'; x.fillRect(0, 0, w, h);
  vignetta(0.22);
  return c;
}

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaAmbulanzaETourInCitta() {
  BUSES = [[7, ['#d64045', '#2f6e8e', '#f5d142']], [4, ['#3c7a3a', '#ffffff', '#8e44ad']], [11, ['#e67e22', '#2e3192', '#c96a8a']]]
    .map(([n, sh]) => ({ img: makeBus(n, '', sh), v: [1.3, 1.7], bus: 1 }));
  AMBULANCE = (() => { const fr = makeAmbulance(); return { img: fr[0], frames: fr, v: [2.8, 3.2], amb: 1 }; })();
  // --- Palazzo dei Musei, dalla foto: facciata lunga color mattone rosato, persiane azzurre, timpani, scritta PALAZZO DEI MVSEI ---
  Z.museiBack = zoneStrip(1100, L => {
    const r = rng(1401);
    // Arco di portico che segna il passaggio tra Museo Ferrari e Palazzo dei Musei.
    // L'apertura centrale resta libera per il passaggio del canarino.
    P(520, GY - 142, 16, 142, '#b18a68'); P(520, GY - 142, 16, 5, '#e0c5a1');
    P(644, GY - 142, 16, 142, '#8c684f'); P(644, GY - 142, 16, 5, '#d4b28b');
    for (let q = 0; q < 32; q++) {
      const xx = 528 + q * 4;
      const yy = GY - 142 + Math.round(Math.sqrt(Math.max(0, 1 - ((xx - 582) / 64) ** 2)) * 30);
      P(xx, yy, 4, 5, q % 2 ? '#b18a68' : '#c49d78');
    }
    P(516, GY - 5, 148, 5, '#76533e');
    streetOf(L, r, ['door', 'shop'], { to: 150, balconi: 0.5 });
    streetOf(L, r, ['door', 'portico'], { from: 870, balconi: 0.5 });
    const x0 = 156, nb = 15, bay = 46, w = nb * bay, wall = '#d6a488', wall2 = '#c48f74', light = '#e2b598', trim = '#ead4bc', shut = '#8fb0d4', shutD = '#6a8ab0', top = GY - 138;
    // corpo arretrato all'ultimo piano e tetto in coppi con gli abbaini
    P(x0 + 50, top - 40, w - 100, 30, '#e4c6a8'); P(x0 + 50, top - 40, w - 100, 2, '#c99a7a'); P(x0 + 46, top - 43, w - 92, 3, '#9a4a30');
    for (let i = x0 + 70; i < x0 + w - 70; i += 34) P(i, top - 34, 8, 5, '#3a3442');
    P(x0 - 6, top - 12, w + 12, 10, '#a8583a'); for (let y = top - 12; y < top - 2; y += 3) P(x0 - 6, y, w + 12, 1, '#8a4428');
    for (let i = x0 + 20; i < x0 + w - 20; i += 46) { P(i, top - 18, 10, 7, '#a8583a'); P(i + 2, top - 16, 6, 4, '#3a3442'); P(i - 1, top - 19, 12, 2, '#8a4428'); }
    P(x0 - 4, top - 3, w + 8, 4, trim); P(x0 - 4, top + 1, w + 8, 1, '#b88a6a');
    // facciata con le macchie dell'intonaco consumato
    P(x0, top + 2, w, GY - top - 2, wall);
    for (let i = 0; i < 70; i++) P(x0 + Math.floor(r() * (w - 20)), top + 4 + Math.floor(r() * 128), 6 + Math.floor(r() * 22), 3 + Math.floor(r() * 12), r() < 0.55 ? wall2 : light);
    P(x0, GY - 10, w, 10, wall2); P(x0, GY - 10, w, 1, '#b07a60');
    // fasce marcapiano e lesene
    P(x0, top + 22, w, 3, trim); P(x0, GY - 72, w, 3, trim);
    for (let k = 0; k <= nb; k += (k === 6 || k === 8) ? 1 : 2) P(x0 + k * bay - 2, top + 2, 4, GY - top - 2, light);
    for (let k = 0; k < nb; k++) {
      const cx = x0 + k * bay + bay / 2;
      // finestrelle del mezzanino
      P(cx - 4, top + 8, 8, 8, '#3a3442'); P(cx - 5, top + 7, 10, 1, trim); P(cx - 5, top + 16, 10, 1, trim); P(cx, top + 8, 1, 8, '#ead4bc');
      // piano nobile: finestre con le persiane azzurre aperte e il timpano (triangolare o curvo)
      const wy = top + 40, wh = 22;
      P(cx - 6, wy - 1, 12, wh + 2, trim); P(cx - 5, wy, 10, wh, '#3a3442'); P(cx - 5, wy, 10, 1, '#f2f2f2'); P(cx, wy, 1, wh, '#f2f2f2'); P(cx - 5, wy + 8, 10, 1, '#f2f2f2');
      for (const sx of [cx - 10, cx + 6]) { P(sx, wy, 4, wh, shut); for (let y = wy + 1; y < wy + wh; y += 2) P(sx, y, 4, 1, shutD); }
      P(cx - 8, wy + wh + 1, 16, 2, trim);
      if (k % 2 === 0) for (let i = 0; i < 17; i++) { const hh2 = Math.round(5 - Math.abs(i - 8) * 5 / 8); P(cx - 8 + i, wy - 4 - hh2, 1, hh2 + 2, trim); }
      else for (let i = 0; i < 17; i++) { const uu = (i - 8) / 8, hh2 = Math.round(Math.sqrt(Math.max(0, 1 - uu * uu)) * 4); P(cx - 8 + i, wy - 4 - hh2, 1, hh2 + 2, trim); }
      P(cx - 8, wy - 3, 16, 2, trim);
      if (k === 7) continue;
      // piano terra: finestre con le inferriate e la cornice
      const gy = GY - 58, gh = 26;
      P(cx - 7, gy - 4, 14, 3, trim); P(cx - 8, gy - 6, 16, 2, trim); P(cx - 6, gy - 1, 12, gh + 2, trim); P(cx - 5, gy, 10, gh, '#2a2a30');
      for (let i = 0; i < 10; i += 2) P(cx - 5 + i, gy, 1, gh, '#6a6a6a'); for (const y of [gy + 6, gy + 13, gy + 20]) P(cx - 5, y, 10, 1, '#6a6a6a');
      P(cx - 7, gy + gh + 1, 14, 2, trim);
    }
    // portale centrale ad arco con i gradini, le bandiere e le targhe
    const pc = x0 + 7 * bay + bay / 2;
    P(pc - 12, GY - 44, 24, 44, trim); P(pc - 9, GY - 38, 18, 38, '#7a4a2a'); for (let i = 0; i < 18; i++) { const uu = (i - 9) / 9, yy = Math.round(GY - 38 - Math.sqrt(Math.max(0, 1 - uu * uu)) * 6); P(pc - 9 + i, yy, 1, GY - 38 - yy, '#5a3420'); }
    P(pc - 1, GY - 38, 2, 38, '#4a2a18'); P(pc - 7, GY - 30, 5, 10, '#8a5a3a'); P(pc + 3, GY - 30, 5, 10, '#8a5a3a');
    P(pc - 6, GY - 54, 12, 7, '#f6f2ea'); P(pc - 4, GY - 52, 8, 3, '#d8d0c0');
    P(pc - 16, GY - 3, 32, 3, '#cfc6b6'); P(pc - 14, GY - 5, 28, 2, '#ddd5c6');
    for (const [fx, a, b] of [[pc - 22, '#1f3fa0', '#ffd21f'], [pc + 16, '#2e8b3e', '#d64045']]) { P(fx, top + 44, 1, 14, '#5a5a5a'); P(fx + (fx < pc ? -6 : 1), top + 46, 6, 6, a); if (fx > pc) { P(fx + 3, top + 46, 2, 6, '#ffffff'); P(fx + 5, top + 46, 2, 6, b); } else P(fx - 4, top + 48, 2, 2, b); }
    for (const tx of [pc - 30, pc + 22]) { P(tx, GY - 34, 8, 6, '#f2f2f2'); P(tx + 1, GY - 33, 6, 1, '#5a5a5a'); }
    text('PALAZZO DEI MVSEI', pc, top + 28, { c: '#5a3626', o: null });
    // pali e catenelle sul piazzale
    for (let i = x0 - 20; i < x0 + w + 20; i += 26) { P(i, GY - 9, 2, 9, '#3a3a3a'); P(i - 1, GY - 10, 4, 1, '#3a3a3a'); if (i + 26 < x0 + w + 20) for (let q = 0; q < 24; q++) P(i + 2 + q, GY - 7 + Math.round(Math.sin(q / 24 * Math.PI) * 2), 1, 1, '#4a4a4a'); }
    for (const lx of [x0 - 30, x0 + w + 26]) lampPost(lx, 50);
  });
  MUSEI_F1 = GY - 74,
  MUSEI_F2 = GY - 82,
  MUSEI_TOP = GY - 156;
}
