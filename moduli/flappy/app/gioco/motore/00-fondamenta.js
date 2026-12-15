// Fondamenta: impostazioni, canvas, memoria del browser, lingua, timer, strumenti di disegno, font pixel e canarino.

import { ZONES } from "./20-musei-e-via-battisti.js";
import { setState, state } from "./25-stato-e-regole.js";

// ---------------------------------------------------------------------
// IMPOSTAZIONI (cambia qui la durata del gioco e del blocco)
// ---------------------------------------------------------------------
export const MINUTI_DI_GIOCO = 5;     // quanto si può giocare
export const MINUTI_DI_BLOCCO = 60;   // quanto resta bloccato dopo
export const TIMER_ATTIVO = false;    // true = limite di 5 minuti e blocco di 1 ora

const SESSION = MINUTI_DI_GIOCO * 60 * 1000;
const LOCK = MINUTI_DI_BLOCCO * 60 * 1000;

export const W = 180, H = 320, GY = 284, STEP = 1 / 60;
export let B;
export let FLAP, SPACING;   // valori in functions/src/lib/flappyConfig.ts (gravità e velocità: FC.fisica)
export const MIDP = 0.5, FARP = 0.15, CLOUDP = 0.05;

export let cv;
export let obstacleRng;
// la tela è 4 volte più fitta dei pixel del gioco: così le scene si possono ingrandire
// di 1,25 volte e ogni pixel resta un quadratino netto (5×5)
export const ZM = 1.25;
/** Pixel della tela per ogni pixel del gioco: 4 sugli schermi normali; sui telefoni a risoluzione molto alta 3 (la tela è più piccola del 44%, quindi più fluida, e si ingrandisce di un numero intero di volte). Lo imposta resize() di 31. */
export let RES = 4;
export const assegnaRes = (v) => (RES = v);
export let g;
// scene, persone e veicoli: ingranditi attorno alla linea del terreno (colonne, canarino e scritte no)
export function zoomG() { g.translate(W / 2, GY); g.scale(ZM, ZM); g.translate(-W / 2, -GY); }

// ---------------------------------------------------------------------
// Salvataggio (record, timer, audio). Se il browser blocca il
// salvataggio, il gioco funziona lo stesso (in memoria).
// ---------------------------------------------------------------------
export const K = { start: 'canarino_inizio', lock: 'canarino_blocco', best: 'canarino_record', mute: 'canarino_muto', vol: 'canarino_volume' };
let lsOK = false;
const memStore = {};
export const store = {
  get(k) { if (lsOK) { try { return localStorage.getItem(k); } catch (e) {} } return k in memStore ? memStore[k] : null; },
  set(k, v) { if (lsOK) { try { localStorage.setItem(k, String(v)); return; } catch (e) {} } memStore[k] = String(v); },
  del(k) { if (lsOK) { try { localStorage.removeItem(k); } catch (e) {} } delete memStore[k]; }
};

// Lingua: italiano o inglese (si ricorda la scelta)
export let LANG;
export const tr = (it, en) => LANG === 'en' ? en : it;
export const ZONE_EN = {
  stazione: 'MODENA STATION', viaemilia: 'VIA EMILIA', duomoFuori: 'THE CATHEDRAL', duomo: 'INSIDE THE CATHEDRAL',
  tetti: 'OVER THE ROOFTOPS', battisti: 'VIA CESARE BATTISTI', albinelli: 'INSIDE THE ALBINELLI MARKET', albinelliFuori: 'ALBINELLI MARKET', xxsettembre: 'PIAZZA XX SETTEMBRE', pomposa: 'PIAZZA DELLA POMPOSA', viali: 'THE BOULEVARDS',
  novisad: 'NOVI SAD PARK', osteria: 'FRIDAY SOCIAL PROGRAMME', piazza: 'PIAZZA GRANDE', gallucci: 'VIA GALLUCCI', aulaMagna: 'PLENARY HALL', viaTeatro: 'VIA DEL TEATRO', coffee: 'COFFEE BREAK IN PLENARY',
  club212: 'SOCIAL PROGRAMME SATURDAY', esn: 'ESN MORE OFFICE', taglio: 'VIA TAGLIO', teatroDentro: 'INSIDE THE MUNICIPAL THEATRE', storchi: 'STORCHI THEATRE', storchiDentro: 'INSIDE THE STORCHI THEATRE', garibaldi: 'LARGO GARIBALDI',
  teatro: 'PAVAROTTI-FRENI THEATRE', accademia: 'INSIDE THE ACADEMY', ducale: 'MILITARY ACADEMY', giardini: 'DUCAL GARDENS',
  acetaia: 'INSIDE THE VINEGAR CELLAR', parco: 'FERRARI PARK', mefFuori: 'ENZO FERRARI MUSEUM', mef: 'INSIDE THE FERRARI MUSEUM', maseratiFuori: 'MASERATI',
  maserati: 'INSIDE THE FACTORY', stadio: 'BRAGLIA STADIUM', circuito: 'MODENA RACETRACK',
  rotonda: 'GRAPE ROUNDABOUT', canalino: 'VIA CANALINO', mazzini: 'PIAZZA MAZZINI', matteotti: 'PIAZZA MATTEOTTI', farini: 'VIA FARINI', museiFuori: 'PALAZZO DEI MUSEI', museiDentro: 'INSIDE THE MUSEUMS PALACE', acetaiaFuori: 'GIUSTI VINEGAR CELLAR', resistenza: 'RESISTANCE PARK'
};
export function zoneName(k) { return LANG === 'en' && ZONE_EN[k] ? ZONE_EN[k] : ZONES[k].name; }
export function toggleLang() { LANG = LANG === 'it' ? 'en' : 'it'; store.set('canarino_lingua', LANG); setState(state); }

// Timer: 'idle' (non iniziato), 'active' (si gioca), 'locked' (bloccato)
export function readTimer() {
  if (!TIMER_ATTIVO) return { mode: 'off', left: 0 };
  const now = Date.now();
  let lock = +store.get(K.lock) || 0;
  let start = +store.get(K.start) || 0;
  if (lock && lock - now > LOCK) { lock = now + LOCK; store.set(K.lock, lock); }
  if (lock > now) return { mode: 'locked', left: lock - now };
  if (lock) store.del(K.lock);
  if (start) {
    if (start > now) { start = now; store.set(K.start, start); }
    const end = start + SESSION;
    if (now < end) return { mode: 'active', left: end - now };
    store.del(K.start);
    const until = end + LOCK;
    if (until > now) { store.set(K.lock, until); return { mode: 'locked', left: until - now }; }
  }
  return { mode: 'idle', left: SESSION };
}
export function fmt(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

// ---------------------------------------------------------------------
// Utilità grafiche
// ---------------------------------------------------------------------
const rgbCache = {};
export function rgb(h) {
  return rgbCache[h] || (rgbCache[h] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
}
let MIXC;
export function mix(a, b, t) {
  const key = a + b + t, hit = MIXC.get(key); if (hit) return hit;
  const A = rgb(a), C = rgb(b);
  const r = '#' + [0, 1, 2].map(i => Math.round(A[i] + (C[i] - A[i]) * t).toString(16).padStart(2, '0')).join('');
  if (MIXC.size < 20000) MIXC.set(key, r); return r;
}
export function mk(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x];
}
export function rng(seed) {
  let state = seed | 0;
  const next = function () {
    state = state + 0x6D2B79F5 | 0;
    let t = Math.imul(state ^ state >>> 15, 1 | state);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  next.getState = () => state;
  next.setState = value => { state = value | 0; };
  return next;
}
// Dove si vede ballare si sente la musica: chi disegna ballerini e Partybag segna qui l'ultimo istante in cui l'ha fatto.
// `tipo` dice di che musica si tratta (davanti al Savage è reggaeton, altrove techno); l'audio (24) la accende e la spegne con una dissolvenza.
export const BALLO = { tipo: 'techno', techno: -1e9, reggaeton: -1e9, brindisi: -1e9 };
export const segnalaBallo = () => { BALLO[BALLO.tipo] = performance.now(); };
export const impostaTipoBallo = (v) => { BALLO.tipo = v; };
// Suoni a evento: l'audio (24) imposta qui le funzioni, chi disegna le chiama (nessun import circolare)
export const SUONI = { scatto: () => {} };
export const segnalaBrindisi = () => { BALLO.brindisi = performance.now(); };
// Libro degli eventi: chi disegna una scena da collezionare la segnala qui quando è nell'inquadratura; il libro (33) la sblocca
export const EVENTI_VISTI = {};
// Disegni che vanno davanti alle colonne del percorso (es. i ragazzi di Envolver): chi disegna la scena li mette qui, 27 li disegna dopo le colonne
export const DAVANTI = [];
export const davanti = (f) => { DAVANTI.push(f); };
export const segnalaEvento = (id) => { EVENTI_VISTI[id] = performance.now(); };   // il gruppo che canta il brindisi è nell'inquadratura
export let X; // contesto su cui disegna P()
export function P(x, y, w, h, c) { const k = X.__cull; if (k && !X.__tf && (x > k[1] || x + w < k[0])) return; X.fillStyle = c; X.fillRect(x, y, w, h); }
export function disc(cx, cy, r, c) {
  for (let dy = -r; dy <= r; dy++) {
    const hw = Math.floor(Math.sqrt(r * r - dy * dy) + 0.35);
    P(cx - hw, cy + dy, hw * 2 + 1, 1, c);
  }
}
export function gable(x0, x1, yb, yp, c) {
  const mid = (x0 + x1) / 2, half = (x1 - x0) / 2;
  for (let y = yp; y < yb; y++) {
    const u = (y - yp + 1) / (yb - yp);
    const hw = Math.max(0.5, u * half);
    P(Math.round(mid - hw), y, Math.max(1, Math.round(hw * 2)), 1, c);
  }
}

// Buffer di pixel con contorno automatico (per sprite)
export class PB {
  constructor(w, h) { this.w = w; this.h = h; this.p = new Array(w * h).fill(0); }
  set(x, y, c) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.p[y * this.w + x] = c; }
  get(x, y) { return (x >= 0 && y >= 0 && x < this.w && y < this.h) ? this.p[y * this.w + x] : 0; }
  outline(c) {
    const add = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (this.get(x, y)) continue;
      if (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1)) add.push([x, y]);
    }
    for (const [a, b] of add) this.set(a, b, c);
  }
  canvas() {
    const [c, x] = mk(this.w, this.h);
    const id = x.createImageData(this.w, this.h);
    for (let i = 0; i < this.p.length; i++) {
      const v = this.p[i]; if (!v) continue;
      const [r, gg, b] = rgb(v);
      id.data[i * 4] = r; id.data[i * 4 + 1] = gg; id.data[i * 4 + 2] = b; id.data[i * 4 + 3] = 255;
    }
    x.putImageData(id, 0, 0); return c;
  }
}

// ---------------------------------------------------------------------
// Font pixel 5x7
// ---------------------------------------------------------------------
const FONT_SRC = `
A 01110 10001 10001 11111 10001 10001 10001
B 11110 10001 10001 11110 10001 10001 11110
C 01110 10001 10000 10000 10000 10001 01110
D 11110 10001 10001 10001 10001 10001 11110
E 11111 10000 10000 11110 10000 10000 11111
F 11111 10000 10000 11110 10000 10000 10000
G 01110 10001 10000 10111 10001 10001 01111
H 10001 10001 10001 11111 10001 10001 10001
I 11100 01000 01000 01000 01000 01000 11100
J 00111 00010 00010 00010 00010 10010 01100
K 10001 10010 10100 11000 10100 10010 10001
L 10000 10000 10000 10000 10000 10000 11111
M 10001 11011 10101 10101 10001 10001 10001
N 10001 10001 11001 10101 10011 10001 10001
O 01110 10001 10001 10001 10001 10001 01110
P 11110 10001 10001 11110 10000 10000 10000
Q 01110 10001 10001 10001 10101 10010 01101
R 11110 10001 10001 11110 10100 10010 10001
S 01111 10000 10000 01110 00001 00001 11110
T 11111 00100 00100 00100 00100 00100 00100
U 10001 10001 10001 10001 10001 10001 01110
V 10001 10001 10001 10001 10001 01010 00100
W 10001 10001 10001 10101 10101 10101 01010
X 10001 10001 01010 00100 01010 10001 10001
Y 10001 10001 01010 00100 00100 00100 00100
Z 11111 00001 00010 00100 01000 10000 11111
0 01110 10001 10011 10101 11001 10001 01110
1 00100 01100 00100 00100 00100 00100 01110
2 01110 10001 00001 00010 00100 01000 11111
3 11111 00010 00100 00010 00001 10001 01110
4 00010 00110 01010 10010 11111 00010 00010
5 11111 10000 11110 00001 00001 10001 01110
6 00110 01000 10000 11110 10001 10001 01110
7 11111 00001 00010 00100 01000 01000 01000
8 01110 10001 10001 01110 10001 10001 01110
9 01110 10001 10001 01111 00001 00010 01100
. 00000 00000 00000 00000 00000 11000 11000
, 00000 00000 00000 00000 00000 01000 10000
: 00000 11000 11000 00000 11000 11000 00000
! 10000 10000 10000 10000 10000 00000 10000
? 01110 10001 00001 00010 00100 00000 00100
' 01000 01000 10000 00000 00000 00000 00000
- 00000 00000 00000 11110 00000 00000 00000
/ 00001 00010 00010 00100 01000 01000 10000
+ 00000 00100 00100 11111 00100 00100 00000
= 00000 00000 11110 00000 11110 00000 00000
( 00100 01000 10000 10000 10000 01000 00100
) 10000 01000 00100 00100 00100 01000 10000
* 00000 01010 11111 11111 01110 00100 00000
& 01100 10010 10100 01000 10101 10010 01101
`;
const GLYPHS = {};

let tcache;
export function textCanvas(str, s, col, ol, col2) {
  const key = str + '|' + s + '|' + col + '|' + ol + '|' + col2;
  let cached = tcache.get(key); if (cached) return cached;
  const chars = [];
  const n = str.toUpperCase().normalize('NFD');
  for (const ch of n) {
    if (ch === '̀' || ch === '́') { if (chars.length) chars[chars.length - 1].acc = ch; continue; }
    if (/[̀-ͯ]/.test(ch)) continue;
    chars.push({ ch: GLYPHS[ch] ? ch : '?' });
  }
  const hasAcc = chars.some(c => c.acc);
  const top = hasAcc ? 3 * s : 0;
  let wpx = 0;
  chars.forEach((c, i) => { wpx += GLYPHS[c.ch].w * s + (i < chars.length - 1 ? s : 0); });
  const pad = ol ? 1 : 0;
  const [cc, x] = mk(Math.max(1, wpx + pad * 2), 7 * s + top + pad * 2 + (ol ? 1 : 0));
  const cells = [];
  let cx = 0;
  chars.forEach(c => {
    const gl = GLYPHS[c.ch];
    if (gl.rows) for (let r = 0; r < 7; r++) for (let k = 0; k < gl.w; k++) {
      if (gl.rows[r][gl.x0 + k] === '1') cells.push([cx + k * s, top + r * s, r]);
    }
    if (c.acc) {
      const mid = cx + Math.floor((gl.w - 1) / 2) * s;
      if (c.acc === '̀') { cells.push([mid - s, top - 3 * s, -1]); cells.push([mid, top - 2 * s, -1]); }
      else { cells.push([mid + s, top - 3 * s, -1]); cells.push([mid, top - 2 * s, -1]); }
    }
    cx += gl.w * s + s;
  });
  if (ol) { x.fillStyle = ol; cells.forEach(([a, b]) => x.fillRect(a + pad - 1, b + pad - 1, s + 2, s + 3)); }
  cells.forEach(([a, b, r]) => { x.fillStyle = (col2 && r >= 4) ? col2 : col; x.fillRect(a + pad, b + pad, s, s); });
  cc.top = top + pad;
  if (tcache.size > 400) tcache.clear();
  tcache.set(key, cc);
  return cc;
}
// text(stringa, x, y, {s: scala, c: colore, c2: colore parte bassa, o: contorno (null = niente), a: 'c'|'l'|'r'})
export function text(str, x, y, o = {}) {
  const c = textCanvas(String(str), o.s || 1, o.c || '#ffffff', o.o === undefined ? '#2a1708' : o.o, o.c2 || null);
  let dx = x;
  if ((o.a || 'c') === 'c') dx = x - Math.floor(c.width / 2); else if (o.a === 'r') dx = x - c.width;
  X.drawImage(c, Math.round(dx), Math.round(y - c.top));
  return c.width;
}
export function textW(str, s = 1, ol = true) { return textCanvas(String(str), s, '#ffffff', ol ? '#2a1708' : null, null).width; }

// ---------------------------------------------------------------------
// Il canarino
// ---------------------------------------------------------------------
function makeBird(frame, closed) {
  // canarino paffuto: testa grande e tonda attaccata al corpo, due gialli, contorno marrone scuro, occhio grande e lucido
  const pb = new PB(25, 20);
  const C = { y: '#ffe445', Y: '#fff6a8', g: '#f2bb1c', G: '#c98f12', d: '#a8761a', w: '#f0ae18', wl: '#ffe27a', wd: '#b97d0c', k: '#3a2210', e: '#ffffff', b: '#f59a42', bb: '#c96a24', p: '#e8a0a0', o: '#2a1806' };
  const inE = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  for (let y = 0; y < 20; y++) for (let x = 0; x < 25; x++) {
    const px = x + 0.5, py = y + 0.5;
    const body = inE(px, py, 11.2, 11.6, 7.2, 5.0), head = inE(px, py, 15.8, 7.4, 5.2, 5.0);
    if (body || head) {
      let c = C.y;
      if (py > 14.2 && px < 15) c = C.g;
      if (py > 15.4) c = C.G;
      if ((px - 14.6) ** 2 + (py - 4.2) ** 2 < 3.2) c = C.Y;
      if (px > 17 && py > 9.5 && py < 13) c = C.Y;
      pb.set(x, y, c);
    }
  }
  // coda corta a ventaglio, con la riga chiara
  [[11, 1, 5], [12, 0, 5], [13, 1, 5]].forEach(([y, a2, b2]) => { for (let x = a2; x <= b2; x++) pb.set(x, y, y === 12 ? C.Y : C.g); });
  pb.set(0, 13, C.d); pb.set(1, 13, C.d);
  // ala dorata con il bordo chiaro in alto e le penne scure in basso
  const wc = [[9.6, 7.6, 4.6, 2.6], [9.8, 11.0, 5.0, 2.4], [9.4, 13.0, 4.4, 2.8]][frame];
  const wing = new Set(), list = [];
  for (let y = 0; y < 20; y++) for (let x = 0; x < 25; x++) if (inE(x + 0.5, y + 0.5, wc[0], wc[1], wc[2], wc[3])) { wing.add(x + ',' + y); list.push([x, y]); }
  list.forEach(([x, y]) => {
    const top = !wing.has(x + ',' + (y - 1)), bot = !wing.has(x + ',' + (y + 1));
    let c = C.w; if (top) c = C.wl; else if (bot) c = C.wd; else if ((x + y) % 4 === 0) c = C.g;
    pb.set(x, y, c);
  });
  for (const [x, y] of list) if (!wing.has(x + ',' + (y + 1)) && pb.get(x, y + 1)) pb.set(x, y + 1, C.o);
  // occhio grande con il riflesso, becco corto arancio, zampette rosa
  if (closed) { pb.set(17, 6, C.k); pb.set(18, 6, C.k); pb.set(17, 5, C.k); }
  else { pb.set(17, 5, C.e); pb.set(18, 5, C.k); pb.set(17, 6, C.k); pb.set(18, 6, C.k); pb.set(17, 7, C.k); pb.set(18, 7, '#6a4020'); }
  pb.set(20, 9, '#ffc0a8');
  pb.set(21, 6, C.b); pb.set(22, 6, C.b); pb.set(21, 7, C.bb); pb.set(22, 7, C.b); pb.set(23, 7, C.bb);
  pb.set(10, 17, C.p); pb.set(13, 17, C.p);
  pb.outline(C.o);
  return pb.canvas();
}
export let BIRD;
export let BIRD_SLEEP;
export const WING_SEQ = [0, 1, 2, 1];

// ---------------------------------------------------------------------
// Colonne e pilastri dei portici
// ---------------------------------------------------------------------
export const PAL = {
  marmo:   { o: '#3b2e24', t: ['#8d7d64', '#b6a588', '#d8cbb0', '#ece3cf', '#fffaf0'] },
  rosa:    { o: '#3d2420', t: ['#8a5547', '#b77b67', '#d8a18c', '#ecc0ae', '#ffe6dc'] },
  mattoni: { o: '#2d180f', t: ['#6e2c19', '#933a22', '#b24e2e', '#c66543', '#e08a66'], mortar: '#d6b08a' },
  ocra:    { o: '#3a2612', t: ['#8a5a1a', '#b77c27', '#dfa140', '#efbb5a', '#ffd98c'] },
  rosso:   { o: '#33150e', t: ['#6b2919', '#984029', '#c25b3b', '#d6734f', '#eea283'] }
};
export const SHW = 26; // larghezza fusto (con contorno)
function shaftTex(pal, kind, seed) {
  const w = SHW, h = 330, r = rng(seed);
  const [c, x] = mk(w, h); X = x;
  for (let i = 1; i < w - 1; i++) {
    const u = (i - 0.5) / (w - 2);
    let k;
    if (kind === 'round') k = u < 0.1 ? 3 : u < 0.28 ? 4 : u < 0.45 ? 3 : u < 0.72 ? 2 : u < 0.9 ? 1 : 0;
    else k = u < 0.08 ? 4 : u < 0.76 ? 3 : u < 0.9 ? 2 : 1;
    P(i, 0, 1, h, pal.t[k]);
  }
  if (kind === 'brick') {
    for (let y = 0; y < h; y += 4) {
      const off = (y / 4) % 2 ? 4 : 0;
      for (let bx = 1 - off; bx < w - 1; bx += 8) {
        const tone = pal.t[[2, 3, 2, 2, 1][Math.floor(r() * 5)]];
        const x0 = Math.max(1, bx), x1 = Math.min(w - 1, bx + 7);
        P(x0, y, x1 - x0, 3, tone);
        if (bx + 7 < w - 1) P(bx + 7, y, 1, 3, pal.mortar);
      }
      P(1, y + 3, w - 2, 1, pal.mortar);
    }
    x.fillStyle = 'rgba(40,10,0,0.28)'; x.fillRect(w - 6, 0, 5, h);
    x.fillStyle = 'rgba(255,230,200,0.22)'; x.fillRect(1, 0, 2, h);
  } else if (kind === 'plaster') {
    for (let i = 0; i < 140; i++) {
      const px = 2 + Math.floor(r() * (w - 6)), py = Math.floor(r() * h);
      P(px, py, 1, 1, pal.t[r() < 0.5 ? 2 : 4]);
    }
    for (let y = 40 + Math.floor(r() * 30); y < h; y += 70 + Math.floor(r() * 40)) {
      P(2, y, w - 4, 1, pal.t[2]);
    }
  } else if (pal === PAL.rosa) {
    for (let i = 0; i < 18; i++) {
      let px = 2 + Math.floor(r() * (w - 4)), py = Math.floor(r() * h);
      for (let j = 0; j < 8; j++) { P(px, py, 1, 1, pal.t[r() < 0.5 ? 1 : 4]); px += r() < 0.5 ? 1 : 0; py += 1; if (px > w - 3) break; }
    }
  } else {
    for (let i = 0; i < 60; i++) P(2 + Math.floor(r() * (w - 4)), Math.floor(r() * h), 1, 1, pal.t[2]);
  }
  P(0, 0, 1, h, pal.o); P(w - 1, 0, 1, h, pal.o);
  X = g; return c;
}
function moulding(pal, rows, kind) {
  const maxH = Math.max(...rows.map(r => r[0]));
  const w = maxH * 2 + 2, pb = new PB(w, rows.length + 2);
  rows.forEach(([hw, tone], j) => {
    const x0 = w / 2 - hw, x1 = w / 2 + hw;
    for (let xx = x0; xx < x1; xx++) {
      const u = (xx - x0 + 0.5) / (x1 - x0);
      const d = kind === 'round'
        ? (u < 0.1 ? 1 : u < 0.3 ? 2 : u < 0.5 ? 1 : u < 0.75 ? 0 : u < 0.9 ? -1 : -2)
        : (u < 0.08 ? 1 : u < 0.8 ? 0 : u < 0.92 ? -1 : -2);
      pb.set(xx, j + 1, pal.t[Math.max(0, Math.min(4, tone + d))]);
    }
  });
  pb.outline(pal.o);
  return pb.canvas();
}
const CAP_ROWS = [[15, 3], [15, 2], [15, 1], [14, 0], [14, 2], [13, 2], [13, 1], [14, 1]];
const BASE_ROWS = [[13, 2], [12, 0], [14, 2], [14, 1], [15, 2], [15, 2], [15, 1], [15, 0]];
function mkStyle(pal, kind, seed) {
  const round = kind === 'round', cp = round || pal.own ? pal : PAL.marmo;
  return {
    shaft: shaftTex(pal, kind, seed),
    cap: moulding(cp, CAP_ROWS, round ? 'round' : 'flat'),
    base: moulding(cp, BASE_ROWS, round ? 'round' : 'flat')
  };
}
export let STYLES;

// ---------------------------------------------------------------------
// Veicoli: sagome e colori riconoscibili, senza marchi
// ---------------------------------------------------------------------
export const lerp = (x, x0, y0, x1, y1) => y0 + (y1 - y0) * (x - x0) / (x1 - x0);
export function wheel(pb, cx, cy, r) {
  for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
    const d = dx * dx + dy * dy; if (d > r * r + 0.5) continue;
    pb.set(cx + dx, cy + dy, d === 0 ? '#c8c8c8' : d <= 2 ? '#6a6a6a' : '#141414');
  }
}
export function body(pb, x0, x1, top, bot, pal) {
  for (let x = x0; x <= x1; x++) {
    const t = Math.round(top(x));
    for (let y = t; y <= bot; y++) pb.set(x, y, y === t ? pal[0] : y >= bot - 1 ? pal[2] : pal[1]);
  }
}
export function glass(pb, x0, x1, top, bot, c = '#26303b') {
  for (let x = x0; x <= x1; x++) for (let y = Math.round(top(x)) + 1; y <= bot; y++) pb.set(x, y, c);
}

// Variabili di questo modulo che altri moduli devono poter assegnare (un import non si può riassegnare):
export const assegnaObstacleRng = (v) => (obstacleRng = v);
export const assegnaX = (v) => (X = v);

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaFondamenta() {
  B = GY;
  ({ salto: FLAP, spaziatura: SPACING } = FC.config.fisica);
  cv = document.getElementById('gioco');
  obstacleRng = rng(20261118);
  cv.width = W * RES;
   cv.height = H * RES;
  g = cv.getContext('2d', { alpha: false });
  g.imageSmoothingEnabled = false;
  try { localStorage.setItem('__cn', '1'); localStorage.removeItem('__cn'); lsOK = true; } catch (e) {}
  LANG = store.get('canarino_lingua') === 'en' ? 'en' : 'it';
  MIXC = new Map();
  X = g;
  FONT_SRC.trim().split('\n').forEach(line => {
    const parts = line.trim().split(/\s+/);
    const ch = parts[0], rows = parts.slice(1);
    let a = 5, b = -1;
    rows.forEach(r => { for (let i = 0; i < 5; i++) if (r[i] === '1') { a = Math.min(a, i); b = Math.max(b, i); } });
    GLYPHS[ch] = { rows, x0: a, w: b - a + 1 };
  });
  GLYPHS[' '] = { rows: null, x0: 0, w: 3 };
  tcache = new Map();
  BIRD = [makeBird(0, false), makeBird(1, false), makeBird(2, false)];
  BIRD_SLEEP = makeBird(1, true);
  // ---------------------------------------------------------------------
  // Colonne: stesso stile sopra e sotto, cambia con la zona della città
  // ---------------------------------------------------------------------
  PAL.acciaio = { o: '#1f2830', t: ['#3c4a58', '#5a6b7c', '#7f90a2', '#a3b3c3', '#d0dbe6'], own: 1 };
  PAL.cemento = { o: '#2e2e2c', t: ['#6b6a66', '#8c8a85', '#a9a7a1', '#c4c2bc', '#e2e0da'], own: 1 };
  STYLES = {
    marmo: mkStyle(PAL.marmo, 'round', 11), rosa: mkStyle(PAL.rosa, 'round', 12),
    mattoni: mkStyle(PAL.mattoni, 'brick', 21), ocra: mkStyle(PAL.ocra, 'plaster', 22),
    rosso: mkStyle(PAL.rosso, 'plaster', 23), pietra: mkStyle(PAL.marmo, 'plaster', 24),
    acciaio: mkStyle(PAL.acciaio, 'plaster', 25), cemento: mkStyle(PAL.cemento, 'plaster', 26)
  };
}
