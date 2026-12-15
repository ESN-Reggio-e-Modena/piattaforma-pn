// Logo in pixel, sede ESN, stadio Braglia con bandiere e partita, tetti di Modena.

import { assegnaX, disc, GY, mix, mk, P, PB, rng, W, X } from "./00-fondamenta.js";
import { catHash, HPAL, roofCat } from "./02-sfondo-cielo-e-citta.js";
import { zoneStrip } from "./03-sfondo-teatro-e-terreno.js";
import { Z } from "./05-scene-palazzina-e-museo.js";

// ---------------------------------------------------------------------
// Il percorso: un luogo porta al successivo
// ---------------------------------------------------------------------
// ---------------------------------------------------------------------
// Titolo in pixel con lettere morbide e graziate (stile retrò arrotondato)
// ---------------------------------------------------------------------
const TITLE_GLYPHS = {
  F: ['.#########.', '###########', '.####...###', '.####....##', '.####......', '.########..', '.########..', '.####......', '.####......', '.####......', '.####......', '#######....', '.#####.....'],
  L: ['.######....', '..####.....', '..####.....', '..####.....', '..####.....', '..####.....', '..####.....', '..####.....', '..####...##', '..####..###', '..####.####', '###########', '.#########.'],
  A: ['....###....', '...#####...', '...#####...', '..###.###..', '..###.###..', '.####.####.', '.####.####.', '.#########.', '####...####', '####...####', '####...####', '#####.#####', '.###...###.'],
  P: ['.########..', '##########.', '.####..####', '.####...###', '.####...###', '.####..####', '.#########.', '.#######...', '.####......', '.####......', '.####......', '#######....', '.#####.....'],
  Y: ['.####.####.', '#####.#####', '.###...###.', '.####.####.', '..###.###..', '..#######..', '...#####...', '...#####...', '...#####...', '...#####...', '...#####...', '..#######..', '...#####...'],
  C: ['...######..', '.#########.', '.####...###', '####.....##', '####.......', '####.......', '####.......', '####.......', '####.......', '####.....##', '.####...###', '.#########.', '...######..'],
  N: ['####....###', '.####....#.', '.#####...#.', '.#.####..#.', '.#..####.#.', '.#...#####.', '.#....####.', '.#.....###.', '.#......##.', '.#.......#.', '.#.......#.', '###......#.', '...........'],
  R: ['.########..', '##########.', '.####..####', '.####...###', '.####..####', '.#########.', '.########..', '.####.####.', '.####..####', '.####..####', '.####...###', '######.####', '.####...##.']
};
function titleWord(word, s, c1, c2, ol = '#3a2108') {
  const gw = 11, gh = 13, gap = 1, w = word.length * (gw + gap) - gap;
  const [c, x] = mk(w * s + 4, gh * s + 5);
  const cells = [];
  [...word].forEach((ch, i) => TITLE_GLYPHS[ch].forEach((row, r) => [...row].forEach((v, k) => { if (v === '#') cells.push([(i * (gw + gap) + k) * s + 2, r * s + 2, r]); })));
  x.fillStyle = ol; cells.forEach(([a, b]) => x.fillRect(a - 2, b - 2, s + 4, s + 4));
  cells.forEach(([a, b, r]) => { x.fillStyle = r < 5 ? c1 : c2; x.fillRect(a, b, s, s); });
  x.fillStyle = 'rgba(255,255,255,0.55)'; cells.forEach(([a, b, r]) => { if (r === 1) x.fillRect(a, b, s, 1); });
  return c;
}
export let TITLE_FLAPPY;
export let TITLE_CANARY;   // giallo del canarino nel logo della PN

// Logo "Un aMoRe di PN" in pixel: cerchio blu con il tortellino a cuore
// Logo "Un aMoRe di PN": convertito pixel per pixel dall'originale
const LOGO_ROWS = [
  '.....................bbbbbbbbbb.....................',
  '.................bbbbbbbbbbbbbbbbbb.................',
  '...............bbbbbbbbbbbbbbbbbbbbbb...............',
  '.............bbbbbbbbbbbbbbbbbbbbbbbbbb.............',
  '...........bbbbbbbbbbbbbbbbbbbbbbbbbbbbbb...........',
  '..........bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb..........',
  '.........bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb.........',
  '........bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb........',
  '.......bbrrrrrrrbbbbbbbbbbbbbbbbbbbrrrrrrrrbb.......',
  '......brrrryyyyrrrrbbbbbbbbbbbbbrrryyyyyyyrrrb......',
  '.....rrryyyyyyyyyyrrrbbbbbbbbbbrryyyyyyyyyyyyrr.....',
  '....rryyyyyyyyyyyyyyrrbbbbbbbrryyyyyyyyyyyyyyyrr....',
  '....ryyyyyyyyyyyyyyyyrrrbbbbrryyyyyyyyyyyyyyyyyr....',
  '...ryyyyyyyyyyyyyyyyyyyrrbbrryyyyyyyyyyyyyyyyyyyr...',
  '...ryyyyyyyyyyyyyyyyyyyyrrrryyyyyyyyyyyyyyyyyyyyr...',
  '..ryyyyyyyyyyyyyyyyyyyyyyrryyyyyyyyyyyyyyyyyyyyyyr..',
  '..ryyyyyyyyyyyyyyyyyyyyyyrryyyyyyyyyyyyyyyyyyyyyyr..',
  '.ryyryyyyyyyyyyyyyyyyyyyyryyyyyyyyyyyyyyyyyyyyyryyr.',
  '.ryyryyyyyyyyyyyyyyyyrrrrrrrrrrryyyyyyyyyyyyyyyryyr.',
  '.ryyryyyyyyyyyyyyrrrrrrryyyyrrrrrrrryyyyyyyyyyyryyr.',
  '.ryyrryyyyyyyyyrrryyyyyyyyyyyyyyyyrrrryyyyyyyyrryyr.',
  'bryyyryyyyyyyrrryyyyyyyyyyyyyyyyyyyyyrrryyyyyyryyyrb',
  'bryyyrryyyyyrryyyyyyyyyyyyyyyyyyyyyyyyrrryyyyrryyyrb',
  'bryyyyryyyyrryyyyyyyyyyyyyyyyyyyyyyyyyyrrryyyryyyyrb',
  'bryyyyrryyrryyyyyyyyyyyyyyyyyyyyyyyyyyyyrryyrryyyyrb',
  'bryyyyyrrrryyyyyyyyyyyyyyyyyyyyyyyyyyyyyyrrrryyyyyrb',
  'brryyyyyrrryyyyyyyyyyyyyyyyyyyyyyyyyyyyyyrrryyyyyyrb',
  'bbryyyyyyrrryyyyyryyyyyyyyyyyyyyyyryyyyyyrryyyyyyrbb',
  'bbryyyyyyyrryyyyyyryyyyyyyyyyyyyyrryyyyyrryyyyyyyrbb',
  'bbrryyyyyyyrryyyyyryyyyyyyyyyyyyyryyyyyyryyyyyyyrrbb',
  'bbbryyyyyyyyrryyyyrryyyyyyyyyyyyrryyyyrryyyyyyyyrbbb',
  '.bbrryyyyyyyyrrryyyrryyyyyyyyyyrryyyyrryyyyyyyyrrbb.',
  '.bbbryyyyyyyyyyrryyyrryyyyyyyyrryyyrryyyyyyyyyyrbbb.',
  '.bbbbryyyyyyyyyyrrryyrrryyyyrrryyrrryyyyyyyyyyrbbbb.',
  '.bbbbrryyyyyyyyyyyrryyrrrrrrrryrrryyyyyyyyyyyyrbbbb.',
  '..bbbbrryyyyyyyyyyyyrrrrrrrrrrrryyyyyyyyyyyyyrbbbb..',
  '..bbbbbryyyyyyyyyyyyyrrrrrrrrryyyyyyyyyyyyyyrbbbbb..',
  '...bbbbbryyyyyyyyyyyyyyrrrrrryyyyyyyyyyyyyyrbbbbb...',
  '...bbbbbbryyyyyyyyyyyyyyrrryyyyyyyyyyyyyyyrbbbbbb...',
  '....bbbbbbryyyyyyyyyyyyyrryyyyyyyyyyyyyyyrbbbbbb....',
  '....bbbbbbbryyyyyyyyyyyyryyyyyyyyyyyyyyyrbbbbbbb....',
  '.....bbbbbbbryyyyyyyyyyryyyyyyyyyyyyyyrrbbbbbbb.....',
  '......bbbbbbbrryyyyyyyyryyyyyyyyyyyyyrrbbbbbbb......',
  '.......bbbbbbbrryyyyyyryyyyyyyyyyyyyrrbbbbbbb.......',
  '........bbbbbbbbryyyyyryyyyyyyyyyyrrbbbbbbbb........',
  '.........bbbbbbbbrryyyryyyyyyyyyyrrbbbbbbbb.........',
  '..........bbbbbbbbrryyryyyyyyyyyrrbbbbbbbb..........',
  '...........bbbbbbbbbryryyyyyyyrrbbbbbbbbb...........',
  '.............bbbbbbbbrryyyyyyrrbbbbbbbb.............',
  '...............bbbbbbbryyyyyrrbbbbbbb...............',
  '.................bbbbbbryyyrrbbbbbb.................',
  '.....................bbbbrrbbbb.....................'
];
function makeLogo() {
  const cols = { b: '#2e3192', r: '#d42a1c', y: '#ffee00' };
  const pb = new PB(LOGO_ROWS[0].length, LOGO_ROWS.length);
  LOGO_ROWS.forEach((row, y) => [...row].forEach((ch, x) => { if (cols[ch]) pb.set(x, y, cols[ch]); }));
  return pb.canvas();
}
let LOGO;

// --- Sede ESN MoRe: pareti rosse, soppalco, armadietti ---
export function locker(x, y, w, h, col) {
  P(x, y, w, h, col); P(x, y, w, 1, mix(col, '#ffffff', 0.35)); P(x + w - 1, y, 1, h, mix(col, '#000000', 0.3));
  for (let k = 0; k < 3; k++) P(x + 2, y + 4 + k * 2, w - 4, 1, mix(col, '#000000', 0.35));
  P(x + w - 3, y + Math.floor(h / 2), 1, 4, '#d8d8d8');
  P(x + 2, y + h - 8, w - 4, 1, mix(col, '#000000', 0.35));
}
// stella ESN, convertita dal logo ufficiale
const ESN_STAR_ROWS = [
  '.........ggg.........',
  '.........ggg.........',
  '.........ggg.........',
  '...ccc...ggg...mmm...',
  '...cccc..ggg..mmmm...',
  '...ccccc.ggg.mmmmm...',
  '....ccccc.g.mmmmm....',
  '.....cccc...mmmm.....',
  '......ccc...mmm......',
  'mmmmmmmm.....oooooooo',
  'mmmmmmmm.....oooooooo',
  'mmmmmmmm.....oooooooo',
  '......ooo...ggg......',
  '.....oooo...gggg.....',
  '....ooooo.c.ggggg....',
  '...ooooo.ccc.ggggg...',
  '...oooo..ccc..gggg...',
  '...ooo...ccc...ggg...',
  '.........ccc.........',
  '.........ccc.........',
  '.........ccc.........'
];
let ESN_STAR;
function esnStar(cx, cy) { X.drawImage(ESN_STAR, Math.round(cx - 10), Math.round(cy - 10)); }
// partita allo stadio: Modena (gialloblù) contro una squadra in maglia rossa
function footballer(x, yb, shirt, shorts, socks, f, dir, sc) {
  const h = sc ? 1 : 0;
  P(x, yb - 15 - h, 3, 3, '#e0b48a'); P(x, yb - 16 - h, 3, 1, '#3a2418');
  P(x - 1, yb - 12 - h, 5, 5 + h, shirt); P(x - 2, yb - 11 - h, 1, 3, shirt); P(x + 4, yb - 11 - h, 1, 3, shirt);
  P(x - 1, yb - 7, 5, 2, shorts);
  if (f) { P(x - 1, yb - 5, 1, 4, socks); P(x + 3, yb - 5, 1, 3, socks); P(x + 4, yb - 2, 1, 1, socks); }
  else { P(x, yb - 5, 1, 4, socks); P(x + 2, yb - 5, 1, 4, socks); }
  P(x + (dir > 0 ? 3 : -1), yb - 1, 2, 1, '#1a1a1a'); P(x - (dir > 0 ? 0 : -2), yb - 1, 2, 1, '#1a1a1a');
}
let MATCH;
let FLAG_COLS;
// bandiera con il tifoso: disegnata pixel per pixel una volta sola per ogni posa, poi a ogni frame
// si copia l'immagine pronta (veloce anche sui telefoni)
const FLAG_NA = 15, FLAG_NP = 4, FLAG_OX = 42, FLAG_OY = 44;
function drawFlagPose(hx, hy, k, a, side, phase) {
  const L = 34, fw = 22, fh = 15, shirts = ['#ffd21f', '#1f4f9e', '#ffd21f'], avm = Math.sqrt(Math.max(0, 1 - (a / 0.75) ** 2));
  const ux = Math.sin(a), uy = -Math.cos(a);
  P(hx - 1, hy + 3, 3, 3, '#e0b48a'); P(hx - 1, hy + 2, 3, 1, '#3a2418');
  P(hx - 3, hy + 6, 7, 7, shirts[k]); P(hx - 3, hy + 6, 7, 1, mix(shirts[k], '#ffffff', 0.25));
  const gx = Math.round(hx + ux * 2), gy = Math.round(hy + uy * 2);
  for (let i = 0; i <= 4; i++) { P(Math.round(hx - 3 + (gx - hx + 3) * i / 4), Math.round(hy + 6 + (gy - hy - 6) * i / 4), 1, 1, '#e0b48a'); P(Math.round(hx + 3 + (gx - hx - 3) * i / 4), Math.round(hy + 6 + (gy - hy - 6) * i / 4), 1, 1, '#e0b48a'); }
  for (let i = -3; i <= L; i++) P(Math.round(hx + ux * i), Math.round(hy + uy * i), 1, 1, '#d8d8d8');
  const nx = -uy * side, ny = ux * side;
  for (let i = 0; i < fw; i += 0.6) {
    const u = i / fw, sw = Math.sin(phase + u * 6), wv = sw * 2.2 * u + avm * 3 * u * u, sh = sw > 0.55 ? 2 : 0;
    for (let j = 0; j < fh; j += 0.6) {
      const blue = k === 0 ? j >= fh / 2 : k === 1 ? (Math.floor(i / 5) % 2) === 1 : (j > 5 && j < 10), d = L - j - 1;
      P(Math.round(hx + ux * d + nx * (i + 1) + ux * wv), Math.round(hy + uy * d + ny * (i + 1) + uy * wv), 1, 1, FLAG_COLS[(blue ? 1 : 0) + sh]);
    }
  }
}
// Le pose si preparano a piccoli blocchi solo quando lo stadio si avvicina.
let FLAG_FRAMES = null, flagBuildStarted = false;
export function ensureFlagFrames() {
  if (FLAG_FRAMES || flagBuildStarted) return;
  flagBuildStarted = true;
  const jobs = [], out = [[[], []], [[], []], [[], []]];
  for (let k = 0; k < 3; k++) for (let sd = 0; sd < 2; sd++) for (let ai = 0; ai < FLAG_NA; ai++) { out[k][sd][ai] = []; for (let pi = 0; pi < FLAG_NP; pi++) jobs.push([k, sd, ai, pi]); }
  const step = () => {
    const keep = X;
    for (let n = 0; n < 8 && jobs.length; n++) { const [k, sd, ai, pi] = jobs.pop(), [c, x] = mk(84, 60); assegnaX(x); drawFlagPose(FLAG_OX, FLAG_OY, k, -0.75 + 1.5 * ai / (FLAG_NA - 1), sd ? 1 : -1, pi * Math.PI * 2 / FLAG_NP); out[k][sd][ai][pi] = c; }
    assegnaX(keep);
    if (jobs.length) setTimeout(step, 24); else FLAG_FRAMES = out;
  };
  setTimeout(step, 0);
}
function drawCurvaFlags(off) {
  if (!FLAG_FRAMES) { ensureFlagFrames(); return; }
  const t = performance.now() / 1000, L = 800, s0 = -(((off % L) + L) % L);
  const flags = [];
  for (let base = Math.floor(s0); base < W + 60; base += L) for (let k = 0; k < 24; k++) { const fx = base + 14 + k * 33; if (fx > -40 && fx < W + 40) flags.push([fx, 64 + ((k * 37) % 40), k % 3, k * 0.71]); }
  for (const [fx, fy, k, ph] of flags) {
    const sp = 2.6 + (Math.round(ph * 100) % 3) * 0.3, a = Math.sin(t * sp + ph) * 0.75, av = Math.cos(t * sp + ph);
    const ai = Math.max(0, Math.min(FLAG_NA - 1, Math.round((a + 0.75) / 1.5 * (FLAG_NA - 1)))), pi = Math.floor((((t * 9 + ph) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2) * FLAG_NP) % FLAG_NP;
    X.drawImage(FLAG_FRAMES[k][av > 0 ? 0 : 1][ai][pi], fx - FLAG_OX, fy + 26 - FLAG_OY);
  }
}
// porta vista di lato: palo, traversa che va indietro e rete inclinata
function sideGoal(x, yb, dir) {
  const h = 22, d = 12;
  for (let j = 0; j <= h; j++) { const bx = x - dir * Math.round(d * (j / h)); if (j % 2 === 0) for (let i = 0; i < Math.abs(x - bx); i += 2) P(Math.min(x, bx) + i, yb - h + j, 1, 1, 'rgba(255,255,255,0.75)'); }
  for (let i = 0; i <= d; i++) P(x - dir * i, yb - h, 1, 1, '#ffffff');
  for (let j = 0; j <= h; j++) P(x - dir * Math.round(d * (j / h)), yb - h + j, 1, 1, '#e8e8e8');
  P(x, yb - h, 2, h, '#ffffff'); P(x - dir * d, yb - 1, 1, 1, '#e8e8e8'); P(x - 1, yb, 4, 1, 'rgba(0,0,0,0.2)');
}
export function drawMatch(off) {
  drawCurvaFlags(off);
  const t = performance.now() / 1000, L = 800, s0 = -(((off % L) + L) % L);
  // le azioni vanno da una porta all'altra: i gialloblù attaccano a destra, poi gli ospiti a sinistra
  const T = 22, u = (t % T) / T, GL = 70, GR = 730, by0 = 250;
  let bx, lift = 0, att, scored = false;
  if (u < 0.4) { const v = u / 0.4; bx = 150 + (620 - 150) * v + Math.sin(t * 3) * 8; att = 0; }
  else if (u < 0.45) { const v = (u - 0.4) / 0.05; bx = 620 + (GR - 4 - 620) * v; lift = Math.sin(Math.PI * v) * 10; att = 0; }
  else if (u < 0.5) { bx = GR - 4; att = 0; scored = true; }
  else if (u < 0.9) { const v = (u - 0.5) / 0.4; bx = 620 - (620 - 180) * v + Math.sin(t * 3) * 8; att = 1; }
  else if (u < 0.95) { const v = (u - 0.9) / 0.05; bx = 180 - (180 - GL - 4) * v; lift = Math.sin(Math.PI * v) * 10; att = 1; }
  else { bx = GL + 4; att = 1; scored = true; }
  const by = by0 + Math.round(Math.sin(t * 1.1) * 6);
  for (let base = Math.floor(s0); base < W; base += L) {
    if (base + GL > -20 && base + GL < W + 20) sideGoal(base + GL, 258, -1);
    if (base + GR > -20 && base + GR < W + 20) sideGoal(base + GR, 258, 1);
    const list = MATCH.map((m, i) => {
      const dirAtt = m.team === att ? 1 : -1, sign = att === 0 ? 1 : -1;
      const off2 = (m.k - 0.5) * 120 * sign * (m.team === att ? 0.8 : -0.6) + Math.sin(t * 1.3 + m.ph) * 8;
      let x = bx + off2 + (m.team === att ? 0 : 18 * sign), y = by0 - 14 + ((i * 37) % 30) + Math.cos(t * 1.1 + m.ph) * 3;
      if (scored && m.team === att) { x = bx - sign * (20 + (i % 3) * 10); y += Math.round(Math.abs(Math.sin(t * 6 + i)) * -2); }
      x = Math.max(GL + 6, Math.min(GR - 6, x));
      return { m, x: Math.round(base + x), y: Math.round(y), dir: (att === 0 ? 1 : -1) * (scored && m.team === att ? -1 : 1), f: Math.floor(t * 8 + m.ph) % 2 };
    }).filter(p => p.x > -10 && p.x < W + 10).sort((a, b) => a.y - b.y);
    const sbx = Math.round(base + bx);
    let ballDrawn = false; const ball = () => { if (sbx > -5 && sbx < W + 5) { X.fillStyle = 'rgba(0,0,0,0.25)'; X.fillRect(sbx - 1, by + 1, 4, 1); P(sbx, Math.round(by - lift) - 2, 3, 3, '#ffffff'); P(sbx + 1, Math.round(by - lift) - 1, 1, 1, '#222'); } };
    for (const p of list) {
      if (!ballDrawn && p.y > by) { ball(); ballDrawn = true; }
      if (p.m.team === 0) { footballer(p.x, p.y, '#ffd21f', '#1f4f9e', '#ffd21f', p.f, p.dir, p.y > 250); P(p.x, p.y - 12 - (p.y > 250 ? 1 : 0), 3, 1, '#1f4f9e'); }
      else footballer(p.x, p.y, '#d42020', '#ffffff', '#d42020', p.f, p.dir, p.y > 250);
      if (scored && p.m.team === att && Math.floor(t * 4) % 2) { P(p.x - 2, p.y - 18, 1, 4, '#e0b48a'); P(p.x + 4, p.y - 18, 1, 4, '#e0b48a'); }
    }
    if (!ballDrawn) ball();
    const rx = Math.round(base + bx - 30 * (att === 0 ? 1 : -1) + Math.sin(t * 0.9) * 10); if (rx > -10 && rx < W + 10) footballer(rx, 236, '#1a1a1a', '#1a1a1a', '#1a1a1a', Math.floor(t * 8) % 2, att === 0 ? 1 : -1, 0);
  }
}
const CADETS = [];
function cadet(x, yb, ph, sc) {
  // ph 0..3: passo sinistro, gambe unite, passo destro, gambe unite
  const s = sc, up = ph % 2 ? 1 : 0, y = yb - up;
  P(x, y - 22 - s, 4, 3, '#1a1a2a'); P(x + 1, y - 26 - s, 2, 4, '#cd212a'); P(x - 1, y - 20 - s, 6, 1, '#1a1a2a'); P(x, y - 19 - s, 4, 3, '#e8b98f');
  P(x - 1, y - 16 - s, 6, 8 + s, '#1f2a4a'); P(x - 1, y - 16 - s, 1, 6, '#ffffff'); P(x + 4, y - 16 - s, 1, 6, '#ffffff'); P(x - 1, y - 10, 6, 1, '#ffffff'); P(x + 1, y - 15 - s, 1, 1, '#d4a017');
  const T = '#2a3550', R = '#cd212a', K = '#0a0a0a';
  if (ph === 0) { P(x + 3, y - 8, 2, 4, T); P(x + 4, y - 4, 2, 3, T); P(x + 5, y - 1, 3, 1, K); P(x, y - 8, 2, 4, T); P(x - 1, y - 4, 2, 3, T); P(x - 3, y - 1, 3, 1, K); P(x + 3, y - 8, 1, 4, R); }
  else if (ph === 2) { P(x, y - 8, 2, 4, T); P(x + 1, y - 4, 2, 3, T); P(x + 2, y - 1, 3, 1, K); P(x + 3, y - 8, 2, 4, T); P(x + 2, y - 4, 2, 3, T); P(x, y - 1, 3, 1, K); P(x, y - 8, 1, 4, R); }
  else { P(x + 1, y - 8, 2, 7, T); P(x + 1, y - 8, 1, 7, R); P(x + 1, y - 1, 4, 1, K); }
  // braccia che oscillano in senso opposto alle gambe
  const fwd = ph === 0 ? -1 : ph === 2 ? 1 : 0;
  P(x + 2 + fwd * 2, y - 14 - s, 2, 5, '#1f2a4a'); P(x + 2 + fwd * 3, y - 9 - s, 2, 2, '#ffffff');
}
export function drawCadets() {
  const t = performance.now() / 1000, cyc = Math.floor(t * 2.6) % 4, span = W + 100;
  const shift = (t * 6.5) % span;
  for (const k of CADETS.sort((a, b) => a.r - b.r)) {
    const x = Math.round(((k.c * 13 + k.r * 4 + shift) % span) - 50), yb = GY - 6 - (2 - k.r) * 7;
    cadet(x, yb, cyc, k.r === 2 ? 1 : 0);
  }
  // alfiere con il tricolore in testa alla formazione
  const ox = Math.round(((7 * 13 + 10 + shift) % span) - 50), oy = GY - 6;
  cadet(ox, oy, cyc, 1);
  P(ox + 6, oy - 42, 1, 34, '#5a4a3a'); P(ox + 6, oy - 43, 1, 1, '#d4a017');
  const wave = Math.round(Math.sin(t * 3) * 1);
  for (let k = 0; k < 3; k++) for (let x = 0; x < 5; x++) P(ox + 7 + k * 5 + x, oy - 41 + Math.round(Math.sin(t * 3 + (k * 5 + x) * 0.5) * 1) + wave * 0, 1, 10, ['#008c45', '#ffffff', '#cd212a'][k]);
}
// --- Sopra i tetti: cielo, tetti, Duomo e Ghirlandina interi ---
export function roofHouse(x, w, h, pal, r) {
  const top = GY - h, rh = 8 + Math.floor(r() * 5);
  P(x, top, w, h, pal[0]); P(x, top, 1, h, pal[1]); P(x + w - 1, top, 1, h, pal[2]);
  for (let fy = top + rh + 6; fy < GY - 6; fy += 16) for (let wx = x + 4; wx < x + w - 6; wx += 9) { P(wx, fy, 4, 7, '#3a3442'); P(wx - 1, fy, 1, 7, '#3f7346'); P(wx + 4, fy, 1, 7, '#3f7346'); }
  for (let y = 0; y < rh; y++) { const inset = Math.round((rh - y) * 0.6); P(x - 1 + inset, top - rh + y, w + 2 - inset * 2, 1, y % 2 ? '#b5502f' : '#c96a45'); }
  for (let i = x + 2; i < x + w - 2; i += 3) P(i, top - rh + 2, 1, rh - 2, '#9a4228');
  P(x - 2, top, w + 4, 1, '#6e2c1b');
  if (w > 20 && catHash(x, h) < 0.12) roofCat(x + Math.round(w / 2) - 4, top - rh + 1, x + h * 5, false);
  if (r() < 0.6) { const cx = x + 4 + Math.floor(r() * (w - 10)); P(cx, top - rh - 7, 4, 8, '#9b4128'); P(cx - 1, top - rh - 8, 6, 2, '#6e2c1b'); }
  if (r() < 0.3) { const ax = x + 6 + Math.floor(r() * (w - 14)); P(ax, top - rh - 16, 1, 12, '#555'); P(ax - 4, top - rh - 14, 9, 1, '#555'); P(ax - 3, top - rh - 11, 7, 1, '#555'); }
  if (r() < 0.25) { const ax = x + Math.floor(w / 2) - 7; P(ax, top - rh - 10, 14, 10, '#8a6a4a'); P(ax - 1, top - rh - 11, 16, 2, '#6b4a2f'); for (let k = 0; k < 14; k += 3) P(ax + k, top - rh - 9, 1, 9, '#6b4a2f'); }
}
// --- Sopra i tetti: Modena vista dall'alto, file di tetti che si allontanano, comignoli che fumano ---
export let TETTI_CAMINI;   // comignoli registrati mentre si disegna la scena (per il fumo animato)
function tettoDallAlto(x, yb, w, s, pal, r, haze) {
  const c = col => haze ? mix(col, '#c4d0e4', haze) : col;
  const fh = Math.round(16 * s), rh = Math.round((12 + r() * 10) * s), top = yb - fh, ridge = top - rh, hip = r() < 0.45;
  // ultimo piano della facciata con le finestre
  P(x, top, w, GY - top, c(pal[0])); P(x, top, 1, GY - top, c(pal[1])); P(x + w - 1, top, 1, GY - top, c(pal[2]));
  for (let fy = top + Math.round(4 * s); fy < GY - 4; fy += Math.round(16 * s)) for (let wx = x + Math.round(4 * s); wx < x + w - 5 * s; wx += Math.round(9 * s)) P(wx, fy, Math.max(1, Math.round(3 * s)), Math.max(1, Math.round(6 * s)), c('#3a3442'));
  P(x - 1, top, w + 2, 1, c('#6e2c1b'));
  // la falda vista dall'alto: tegole a file, colmo scuro; a padiglione si stringe verso il colmo
  for (let y = 0; y < rh; y++) {
    const ins = hip ? Math.round((rh - y) * 0.7) : 0, yy = ridge + y;
    const tone = y % Math.max(2, Math.round(3 * s)) === 0 ? '#a84a2c' : (y < rh * 0.3 ? '#d07650' : '#c4623f');
    P(x - 1 + ins, yy, w + 2 - ins * 2, 1, c(tone));
  }
  for (let i = x + 2; i < x + w - 2; i += Math.max(2, Math.round(3 * s))) P(i, ridge + 1, 1, rh - 1, c('rgba(120,50,30,0.35)'));
  P(x - 1 + (hip ? Math.round(rh * 0.7) : 0), ridge, Math.max(2, w + 2 - (hip ? Math.round(rh * 1.4) : 0)), 1, c('#7a3420'));
  // lucernario o abbaino
  if (r() < 0.45 && w > 24 * s) { const lx = x + Math.round(w * (0.2 + r() * 0.5)), ly = ridge + Math.round(rh * 0.45); P(lx, ly, Math.round(6 * s), Math.round(4 * s), c('#e8e2d0')); P(lx + 1, ly + 1, Math.max(1, Math.round(6 * s) - 2), Math.max(1, Math.round(4 * s) - 2), c('#5a7a9a')); }
  // altana di legno sul colmo, con la ringhiera e le piante
  if (r() < 0.22 && w > 30 * s) {
    const ax = x + Math.round(w * 0.3), aw = Math.round(w * 0.4), ay = ridge - Math.round(8 * s);
    P(ax, ay + Math.round(6 * s), aw, Math.max(1, Math.round(2 * s)), c('#7a5236'));
    for (let q = 0; q <= aw; q += Math.max(2, Math.round(3 * s))) P(ax + q, ay, 1, Math.round(6 * s), c('#5a3a24'));
    P(ax, ay, aw, 1, c('#5a3a24')); disc(ax + 2, ay + 3, Math.max(1, Math.round(2 * s)), c('#4f8a3a')); disc(ax + aw - 2, ay + 3, Math.max(1, Math.round(2 * s)), c('#5d9d45'));
    if (r() < 0.5) { P(ax + Math.round(aw * 0.5), ay - Math.round(8 * s), 1, Math.round(8 * s), c('#5a5a5a')); for (let q = 0; q < 4; q++) P(ax + Math.round(aw * 0.5) - 3 + q * 2, ay - Math.round(6 * s), 1, Math.round(4 * s), c(['#ffffff', '#e8402a', '#3fa9f5', '#ffd21f'][q])); }
  }
  // comignoli: canna in mattoni con il cappello, uno o due per tetto; il fumo si disegna a parte
  const n = r() < 0.35 ? 2 : 1;
  for (let q = 0; q < n; q++) {
    const cx = x + Math.round(w * (0.18 + r() * 0.64)), cw = Math.max(2, Math.round((3 + r() * 2) * s)), ch = Math.round((7 + r() * 6) * s), cy = ridge + Math.round(rh * r() * 0.5) - ch;
    P(cx, cy, cw, ch, c('#9b4128')); P(cx, cy, 1, ch, c('#b5573a')); P(cx - 1, cy - Math.max(1, Math.round(2 * s)), cw + 2, Math.max(1, Math.round(2 * s)), c('#5e2618'));
    if (s > 0.7 && r() < 0.5) { P(cx - 1, cy - Math.round(5 * s), cw + 2, 1, c('#5e2618')); P(cx, cy - Math.round(4 * s), 1, Math.round(2 * s), c('#5e2618')); P(cx + cw - 1, cy - Math.round(4 * s), 1, Math.round(2 * s), c('#5e2618')); }
    if (r() < 0.55) TETTI_CAMINI.set(cx + ',' + cy, { x: cx + cw / 2, y: cy - 2, s, ph: r() * 10 });
  }
  // antenna
  if (r() < 0.3) { const ax = x + Math.round(w * (0.2 + r() * 0.6)); P(ax, ridge - Math.round(16 * s), 1, Math.round(16 * s), c('#5a5a5a')); for (let k = 0; k < 3; k++) P(ax - Math.round((4 - k) * s), ridge - Math.round((14 - k * 3) * s), Math.round((9 - k * 2) * s), 1, c('#5a5a5a')); }
  if (s >= 1 && w > 20 && catHash(x, yb + w) < 0.1) roofCat(x + Math.round(w / 2) - 4, ridge + 1, x * 3 + w, false);
}
function filaTetti(L, yb, s, haze, seed, w0, w1) {
  const r = rng(seed); let x = -Math.floor(r() * 20);
  while (x < L) { const w = Math.round((w0 + r() * (w1 - w0)) * s); tettoDallAlto(x, yb + Math.round((r() - 0.5) * 4 * s), w, s, HPAL[Math.floor(r() * 6)], r, haze); x += w + (r() < 0.25 ? Math.round(6 * s) : 0); }
}
export function tettiLontani(L) {
  // colline dell'Appennino all'orizzonte e la città lontana nella foschia, con qualche campanile e una cupola
  for (let x = 0; x < L; x++) { const y = GY - 160 + Math.round(Math.sin(x * 0.011) * 6 + Math.sin(x * 0.031 + 1) * 3); P(x, y, 1, 30, '#bcc8da'); }
  for (const [tx, th, kind] of [[120, 30, 0], [300, 40, 1], [470, 26, 0], [620, 36, 1]]) {
    const cc = mix('#d8a888', '#c4d0e4', 0.55);
    if (kind === 0) { P(tx, GY - 136 - th, 6, th, cc); for (let k = 0; k < 6; k++) P(tx + k * 0.5, GY - 136 - th - 6 + k, 6 - k, 1, mix('#a85a3a', '#c4d0e4', 0.55)); }
    else { P(tx - 8, GY - 146, 22, 10, cc); for (let y = 0; y < 9; y++) { const hw = Math.round(Math.sqrt(Math.max(0, 1 - (y / 9) ** 2)) * 8); P(tx + 3 - hw, GY - 146 - y, hw * 2, 1, mix('#9aa4ae', '#c4d0e4', 0.5)); } P(tx + 2, GY - 158, 2, 4, cc); }
  }
  filaTetti(L, GY - 132, 0.42, 0.5, 2101, 34, 60);
}
export function tettiVicini(L) {
  TETTI_CAMINI.clear();
  filaTetti(L, GY - 104, 0.55, 0.32, 2102, 36, 64);
  filaTetti(L, GY - 68, 0.72, 0.18, 2103, 36, 62);
  filaTetti(L, GY - 26, 0.9, 0.06, 2104, 34, 58);
}

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaStadioETetti() {
  TITLE_FLAPPY = titleWord('FLAPPY', 2, '#f0473a', '#c4281a', '#2e3192');
  TITLE_CANARY = titleWord('CANARY', 2, '#fed72c', '#fed72c', '#2e3192');
  LOGO = makeLogo();
  ESN_STAR = (() => { const c = { g: '#7ac143', m: '#ec008c', o: '#f47b20', cc: '#00aeef' }, pb = new PB(21, 21);
    ESN_STAR_ROWS.forEach((row, y) => [...row].forEach((ch, x) => { const col = ch === 'c' ? c.cc : c[ch]; if (col) pb.set(x, y, col); })); return pb.canvas(); })();
  MATCH = [
    ...[[30, 228], [70, 250], [110, 222], [140, 262], [55, 270], [160, 240]].map(([hx, hy], i) => ({ hx, hy, team: 0, k: [0.5, 0.25, 0.4, 0.3, 0.2, 0.35][i], ph: i * 1.7 })),
    ...[[45, 240], [95, 232], [125, 268], [165, 226], [20, 256], [85, 274]].map(([hx, hy], i) => ({ hx, hy, team: 1, k: [0.45, 0.3, 0.35, 0.25, 0.2, 0.3][i], ph: i * 2.3 + 1 }))
  ];
  FLAG_COLS = ['#ffd21f', '#1f4f9e', mix('#ffd21f', '#000000', 0.15), mix('#1f4f9e', '#000000', 0.15)];
  Z.accBack = zoneStrip(1000, L => { P(0, GY - 2, L, 2, '#9a9080'); });
  for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) CADETS.push({ r, c });
  TETTI_CAMINI = new Map();
}
