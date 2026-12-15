// Elementi grafici dell'interfaccia: canarino disegnato, pannelli, pulsanti, icone, medaglie e timer.

import { assegnaX, BIRD, fmt, H, LANG, mix, mk, P, text, tr, W, WING_SEQ, X } from "./00-fondamenta.js";
import { shadeC } from "./01-veicoli-e-meteo.js";
import { RS } from "./03-sfondo-teatro-e-terreno.js";
import { drawAnchors } from "./04-rasterizzazione-e-duomo.js";
import { muted } from "./23-audio-base.js";
import { bird, pressed, tm } from "./25-stato-e-regole.js";

// ---------------------------------------------------------------------
// Disegno
// ---------------------------------------------------------------------
export function tile(img, off, y) {
  const st = img; img = RS(img); const L = img.width;
  const s = Math.floor(-(((off % L) + L) % L)), c0 = Math.floor(off / L);
  for (let xx = s, j = 0; xx < W; xx += L, j++) { X.drawImage(img, xx, y); if (st && st.anchors) drawAnchors(st, xx, y, c0 + j); }
}
export function drawBird(x, y, rot, s, img) {
  X.save(); X.translate(Math.round(x), Math.round(y)); X.rotate(rot); X.scale(s, s);
  X.drawImage(img, -12, -10); X.restore();
}
export function birdFrame() { return BIRD[WING_SEQ[Math.floor(bird.anim) % 4]]; }
export function panel(x, y, w, h, fill = '#fff3d4', edge = '#e7c17a') {
  X.fillStyle = 'rgba(25,12,4,0.35)'; X.fillRect(x + 1, y + h, w - 2, 2);
  P(x + 1, y, w - 2, h, '#2b1a0d'); P(x, y + 1, w, h - 2, '#2b1a0d');
  P(x + 1, y + 1, w - 2, h - 2, fill);
  P(x + 2, y + 2, w - 4, 1, edge); P(x + 2, y + h - 3, w - 4, 1, edge);
  P(x + 2, y + 2, 1, h - 4, edge); P(x + w - 3, y + 2, 1, h - 4, edge);
}
export function roundRect(x, y, w, h, r, c) {
  if (r <= 0 || h <= r * 2 || !Number.isInteger(r) || !Number.isInteger(h)) {
    for (let j = 0; j < h; j++) { const d = j < r ? r - j - 0.5 : j >= h - r ? j - (h - r) + 0.5 : 0, ins = d > 0 ? Math.round(r - Math.sqrt(Math.max(0, r * r - d * d))) : 0; P(x + ins, y + j, w - ins * 2, 1, c); }
    return;
  }
  for (let j = 0; j < r; j++) { const d = r - j - 0.5, ins = Math.round(r - Math.sqrt(Math.max(0, r * r - d * d))); P(x + ins, y + j, w - ins * 2, 1, c); }
  P(x, y + r, w, h - r * 2, c);
  for (let j = h - r; j < h; j++) { const d = j - (h - r) + 0.5, ins = Math.round(r - Math.sqrt(Math.max(0, r * r - d * d))); P(x + ins, y + j, w - ins * 2, 1, c); }
}
// pulsanti come nel sito: rosso (principale) e blu, scritte bianche, angoli arrotondati
export function drawBtn(b) {
  if (b.invisible) return;
  const enabled = !b.on || b.on();
  const down = pressed === b && enabled;
  const y = b.y + (down ? 1 : 0), r = Math.min(7, Math.floor(b.h / 2));
  X.globalAlpha = enabled ? 1 : 0.45;
  const col = b.color || (b.primary ? 'rosso' : 'blu');
  const [fill, sh, hl, tc] = { rosso: ['#d0312d', '#9e1f1b', '#ef5a52', '#ffffff'], blu: ['#2e3192', '#1d1f66', '#4a4fb8', '#ffffff'], giallo: ['#f5c20f', '#b8860b', '#ffe873', '#3a2108'] }[col];
  if (b.icon === langIcon) { b.icon(b.x, y); X.globalAlpha = 1; return; }
  if (!down) roundRect(b.x, b.y + 2, b.w, b.h, r, 'rgba(20,10,30,0.35)');
  roundRect(b.x, y, b.w, b.h, r, sh); roundRect(b.x, y, b.w, b.h - 2, r, fill);
  P(b.x + r, y + 1, b.w - r * 2, 1, hl);
  if (b.icon) b.icon(b.x, y);
  else text(b.label, b.x + b.w / 2, y + Math.floor((b.h - 9) / 2), { c: tc, o: null });
  X.globalAlpha = 1;
}
// selettore lingua IT / EN
export function langIcon(x, y) {
  roundRect(x, y + 1, 46, 16, 8, 'rgba(20,10,30,0.35)');
  roundRect(x, y, 46, 15, 7, '#ffffff');
  const on = LANG === 'it' ? 0 : 1;
  roundRect(x + 2 + on * 21, y + 2, 21, 11, 5, on ? '#2e3192' : '#d0312d');
  text('IT', x + 12, y + 3, { c: on ? '#2e3192' : '#ffffff', o: null });
  text('EN', x + 34, y + 3, { c: on ? '#ffffff' : '#2e3192', o: null });
}
function speakerIcon(x, y) {
  const c = '#3a2108';
  P(x + 3, y + 6, 2, 4, c); P(x + 5, y + 5, 1, 6, c); P(x + 6, y + 4, 1, 8, c); P(x + 7, y + 3, 1, 10, c);
  if (!muted) { P(x + 9, y + 6, 1, 4, c); P(x + 11, y + 4, 1, 8, c); P(x + 10, y + 5, 1, 1, c); P(x + 10, y + 10, 1, 1, c); }
  else { for (let i = 0; i < 5; i++) { P(x + 9 + i, y + 5 + i, 1, 1, '#c0392b'); P(x + 13 - i, y + 5 + i, 1, 1, '#c0392b'); } }
}
export function pauseIcon(x, y) { P(x + 5, y + 4, 2, 7, '#ffffff'); P(x + 9, y + 4, 2, 7, '#ffffff'); }
function clockIcon(x, y, c) {
  P(x + 1, y, 5, 1, c); P(x + 1, y + 6, 5, 1, c); P(x, y + 1, 1, 5, c); P(x + 6, y + 1, 1, 5, c);
  P(x + 3, y + 2, 1, 2, c); P(x + 4, y + 3, 1, 1, c);
}
// colonne per bronzo, argento, oro e platino
export const MEDAGLIE = [25, 75, 150, 250];
const MEDAL_IMG = {};
// medaglia: nastro giallo-blu, bordo zigrinato, canarino in rilievo nei toni del metallo
function medalCanary(m) {
  const key = m.join(); if (MEDAL_IMG[key]) return MEDAL_IMG[key];
  const [c, x] = mk(36, 40), keep = X; assegnaX(x);
  const cx = 18, cy = 23, R = 15, [lt, dk, hi] = m, mid = mix(lt, dk, 0.5), deep = shadeC(dk, -0.35), face = mix(lt, dk, 0.8);
  // nastro: due strisce che scendono verso la medaglia
  for (let y = 0; y < 11; y++) {
    const o = Math.round(y * 0.45);
    P(3 + o, y, 7, 1, '#1f4f9e'); P(5 + o, y, 3, 1, '#ffd21f');
    P(26 - o, y, 7, 1, '#ffd21f'); P(28 - o, y, 3, 1, '#1f4f9e');
  }
  P(13, 7, 10, 4, '#c99512'); P(14, 8, 8, 2, '#ffd84d');   // fermaglio
  // disco
  for (let y = -R; y <= R; y++) for (let xx = -R; xx <= R; xx++) {
    const d = Math.hypot(xx + 0.5, y + 0.5); if (d > R) continue;
    const luce = -(xx + y) / (2 * R);     // in alto a sinistra più chiaro
    let col;
    if (d > R - 1.2) col = deep;
    else if (d > R - 3) { const a = Math.atan2(y, xx); col = Math.round((a + Math.PI) / (Math.PI * 2) * 36) % 2 ? (luce > 0 ? hi : lt) : (luce > 0 ? lt : mid); }
    else if (d > R - 3.8) col = dk;
    else col = luce > 0.25 ? mix(face, lt, 0.35) : (luce < -0.3 ? mix(face, dk, 0.4) : face);
    P(cx + xx, cy + y, 1, 1, col);
  }
  // canarino in rilievo: i colori del canarino diventano toni del metallo
  const [bc, bx] = mk(25, 20); bx.drawImage(BIRD[1], 0, 0);
  const id = bx.getImageData(0, 0, 25, 20).data;
  const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const tono = [deep, dk, mid, lt, hi].map(rgb);
  const out = x.getImageData(cx - 12, cy - 10, 25, 20), od = out.data;
  for (let i = 0; i < 25 * 20; i++) {
    if (id[i * 4 + 3] < 128) continue;
    const l = (0.3 * id[i * 4] + 0.59 * id[i * 4 + 1] + 0.11 * id[i * 4 + 2]) / 255;
    const t = tono[l < 0.25 ? 0 : l < 0.6 ? 1 : l < 0.78 ? 3 : 4];
    od[i * 4] = t[0]; od[i * 4 + 1] = t[1]; od[i * 4 + 2] = t[2]; od[i * 4 + 3] = 255;
  }
  x.putImageData(out, cx - 12, cy - 10);
  // ombra del rilievo sotto e a destra del canarino
  for (let i = 0; i < 25 * 20; i++) {
    const px = i % 25, py = (i / 25) | 0;
    if (id[i * 4 + 3] >= 128) continue;
    const su = py > 0 && id[(i - 25) * 4 + 3] >= 128, sx = px > 0 && id[(i - 1) * 4 + 3] >= 128;
    if ((su || sx) && Math.hypot(cx - 12 + px + 0.5 - cx, cy - 10 + py + 0.5 - cy) < R - 3.8) P(cx - 12 + px, cy - 10 + py, 1, 1, mix(face, dk, 0.55));
  }
  assegnaX(keep);
  return (MEDAL_IMG[key] = c);
}
export function medal(cx, cy, sc) {
  let m = null, name = '';
  if (sc >= MEDAGLIE[3]) { m = ['#d8f4ff', '#6fa6bf', '#ffffff']; name = tr('PLATINO', 'PLATINUM'); }
  else if (sc >= MEDAGLIE[2]) { m = ['#ffd84d', '#b8860b', '#fff3a6']; name = tr('ORO', 'GOLD'); }
  else if (sc >= MEDAGLIE[1]) { m = ['#e3e7ec', '#8a939d', '#ffffff']; name = tr('ARGENTO', 'SILVER'); }
  else if (sc >= MEDAGLIE[0]) { m = ['#e0954e', '#8c4e1c', '#f6c18c']; name = tr('BRONZO', 'BRONZE'); }
  const x0 = Math.round(cx - 18), y0 = Math.round(cy - 21);
  if (!m) { X.globalAlpha = 0.55; X.drawImage(medalCanary(['#efe0bd', '#c9b386', '#fff8e6']), x0, y0); X.globalAlpha = 1; text(MEDAGLIE[0] + '+', cx, cy + 21, { c: '#c9b386', o: null }); return; }
  X.drawImage(medalCanary(m), x0, y0);
  // scintilla che gira sul bordo
  const t = performance.now() / 900, sx = Math.round(cx + Math.cos(t) * 13), sy = Math.round(cy + 2 + Math.sin(t) * 13);
  P(sx, sy - 1, 1, 3, '#ffffff'); P(sx - 1, sy, 3, 1, '#ffffff');
  text(name, cx, cy + 21, { c: '#7a4a14', o: null });
}
export function hudTimer() {
  if (tm.mode !== 'active') return;
  const low = tm.left < 30000;
  if (tm.left < 10000 && Math.floor(performance.now() / 250) % 2) return;
  const s = fmt(tm.left), c = low ? '#ff6b5a' : '#ffffff';
  const w = text(s, W - 4, 8, { c, a: 'r' });
  X.fillStyle = 'rgba(42,23,8,0.85)'; X.fillRect(W - 4 - w - 10, 7, 9, 9);
  clockIcon(W - 4 - w - 9, 8, c);
}
export function dim(a, c = '20,10,30') { X.fillStyle = `rgba(${c},${a})`; X.fillRect(0, 0, W, H); }
