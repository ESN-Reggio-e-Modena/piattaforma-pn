// Acetaia: cantina a volta, batterie di botti.

import { assegnaX, disc, GY, mk, P, rng, segnalaBallo, text, W, X } from "./00-fondamenta.js";
import { shadeC } from "./01-veicoli-e-meteo.js";
import { zoneStrip } from "./03-sfondo-teatro-e-terreno.js";
import { person } from "./04-rasterizzazione-e-duomo.js";
import { Z } from "./05-scene-palazzina-e-museo.js";
import { casolareGiusti, poplar, vineRow } from "./20-musei-e-via-battisti.js";

// --- Dentro l'acetaia: cantina a volta in mattoni, batterie di botti, luce calda ---
export function barrel(cx, cy, r, wood, year) {
  disc(cx, cy, r + 1, '#1e120a'); disc(cx, cy, r, wood);
  for (let i = -r; i <= r; i += 4) { const h = Math.floor(Math.sqrt(Math.max(0, r * r - i * i))); P(cx + i, cy - h, 1, h * 2, shadeC(wood, -0.25)); }
  for (const rr of [r - 2, Math.max(3, r - 5)]) for (let a = 0; a < 64; a++) { const an = a * Math.PI / 32; P(Math.round(cx + Math.cos(an) * rr), Math.round(cy + Math.sin(an) * rr), 1, 1, a % 2 ? '#3a2416' : '#2a1a10'); }
  P(cx - r, cy - 1, r * 2 + 1, 1, shadeC(wood, -0.35)); disc(cx - Math.round(r * 0.35), cy - Math.round(r * 0.4), Math.max(1, Math.round(r * 0.18)), shadeC(wood, 0.25));
  P(cx - 2, cy - r - 2, 5, 3, '#efe8d8'); P(cx - 1, cy - r - 3, 3, 1, '#efe8d8');
  if (year) text(year, cx, cy + Math.round(r * 0.35), { c: '#f2ead8', o: null });
}
export function drawAcetaia(off) {
  const t = performance.now() / 1000, L = 1000, s0 = -(((off % L) + L) % L), top = GY - 44;
  for (let base = Math.floor(s0); base < W; base += L) {
    for (const wx of [120, 520, 860]) {
      const x = base + wx; if (x < -60 || x > W + 10) continue;
      X.fillStyle = 'rgba(255,236,190,0.12)'; X.beginPath(); X.moveTo(x, top + 5); X.lineTo(x + 10, top + 5); X.lineTo(x + 34, GY); X.lineTo(x + 18, GY); X.closePath(); X.fill();
      for (let k = 0; k < 5; k++) { const u = (t * 0.07 + k * 0.2) % 1, px = Math.round(x + 6 + u * 18 + Math.sin(t + k) * 2), py = Math.round(top + 6 + u * 36); P(px, py, 1, 1, 'rgba(255,240,200,0.7)'); }
    }
    for (const lx of [30, 330, 630, 930]) {
      const x = base + lx; if (x < -30 || x > W + 30) continue;
      const fl = (0.18 + Math.sin(t * 13 + lx) * 0.04).toFixed(3); X.fillStyle = `rgba(255,200,110,${fl})`; X.beginPath(); X.arc(x, top + 15, 14, 0, Math.PI * 2); X.fill();
    }
    const dx = base + 28, dy = GY - 18 + ((t * 20) % 14); if (dx > -5 && dx < W + 5) P(dx, Math.round(dy), 1, 1, '#2a0c06');
  }
}
const EVENT_LOGO_ROWS = [
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmnmmmn',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmnnn',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmnmmmmm',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmnmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmnhhnmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmnnnmmmnhrhhhnmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmnhhhonmorhhhhhmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmnrhhhrhnhhhhhhhnmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmhhhhhhhhhhhhhhhnmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmnnnnnmmmnnnnnmmmmmmmmmmmhhhhhhhhhhhhhhhnmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmbbbbbmmnbbbbnmmmmmmmmmmmhhhhhhhhhhhhhhhmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmbbbbnmmmbbbbmmmmmmmmmmmmnhhhhhhhhhhhhrnmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmnbbbnmmmbbbbmmmmmmmmmmmmmhrhhhhhhhhhhhnnmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmbbbbnmmmbbbbmmmmmmmmmmmmmnhhhhhhhhhhhnnnmmmmmmmmmmmmmmmmmmmmmmmnmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmnbbbnmmmbbbbmmmmmmmmmmmmmmnhrhhhhhhrnmnnnnmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmbbbbnmmmbbbbmmmmmmmmmmmmmmmmnhhhhhhhmmnnnnnmmmmmmmmmmmmmmmnnnmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmbbbbnmmmbbbbmmmmmmmmmmmmmmmmmnhhhhhnmmmnnnnnmmmmmmmmmmmmmmmmnyyynmmmmmmnmmmmmmmmm',
  'mmmmmmmmmmmmmmmbbbbnmmmbbbbmmmnnnnmmnnnmmmmnmmnhhnmmmmmnnnnmmmmmmmmmnmmmmmnyyyyyynmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmbbbbnmmmbbbbnmmbbbbnbbbbbmmmmmmmmmmmmmmmmmnnmmmmmmmmmmmmmnoyyyyyyyymmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmbbbbnmmmbbbbmmmbbbbbbnbbbnmmmmmmnnmmmmmmmmnnnnmmnmmmmmmmmnoyyyyyyyymmnmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmbbbbnmmmbbbbnmmbbbbbmmbbbbmmmmmmnmmmmmmmmmmnnnmnnmmmmmmmmmnyyyyyyyynnmmnmmmmmmmmm',
  'mmmmmmmmmmmmmmmbbbbnmmmbbbbnmmbbbbbmnbbbbmmmmmmmmmmmmmmmmmnnnmnnmmmmmmmnnnyyyyyyyyynmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmbbbbnmmmbbbbnmmbbbbnmnbbbbmmmmmmnhhnmmmmmmmmmmmmmmmnmmmnmmnyyyyyyyyyynnmmmmmmmmmm',
  'mmmmmmmmmmmmmmmbbbbnmnmbbbbnnmbbbbnmnbbbbmmmmmnhhhhnmmmmmmmmmmmmmnnnnmmmmnyyyyyyyyyynnnnnmmmmmmm',
  'nnmmmmmmmmmmmmmbbbbnmmmbbbbnnnbbbbnnnbbbbmmmmmnhhhhnnonmmmmmmnnmmnnnnnmnmyyyyyyyyyyyynnnnnmmmmmm',
  'mnmmmmmmmmmmmmmbbbbnmnmbbbbnnnbbbbnnnbbbbnmmmmnhhhhhhhrhmmmmmmmmmmmmnmnnnyyyyyyyyyyyyynnnnnnnnmn',
  'mmmnnnmnnmmmmmmbbbbnnnmbbbbnnnbbbbnnnbbbbnnmmmnhhhhhhhhhnnnnmmmmmmmmmmmnnyyyyyyyyyyyyynnnnnnnnmn',
  'mmmmnnnnnnnmmnmnbbbnmnnbbbbnnnbbbbnnnbbbbnnnnnnhhhhhhhhhnnmmmmmmmmmmmmmmmnyyyoyyyyyoyyonnnmmnmmm',
  'mmmmmmmmmmmmmnmnbbbnmnnbbbbnnmbbbbnnnbbbbnnnnnnhhhhhhhhnmmmmmmmmmmmmmmmmmmyyyyooyyyyooonnmmmnnmm',
  'mmmmmmmmnmmnmmmnbbbnmnnbbbbnnnbbbbnnnbbbbnnnnnnnhhhhhhnmmmmmmmmmmmmmmmmmmmnyyyyyooyyyooonnmmmnnn',
  'mmmmmmmmmmmmmmmmbbbbmmnbbbnmnnbbbbnnnbbbbnnnnnnnhhhonmmnmmmmmmmmmmmmmmmmmmnyyyyyyoooyyyonnnmmmmm',
  'mmmmmmmmmmmmmmmmnbbbnnbbbnmnnmbbbbnnnbbbbnnnnnnnnnnnnnnnnmmmmmmmmmmmmmmmmmmnyyyyyyyoooyynmnnmmmm',
  'mmmmmmmmmmmmmmmmmmnbbbbbnmnmmnbbbbbnnbbbbnnnnnnnnnnnnnnnmmmmmmmmmmmmmmmmmmnmnyyyyyyyyyooymmnnnmm',
  'mmmmmmmnmmmmmmmmnmmnnnnmnnnnnnnnnnnnnnnnnnmnnnnnnnnnnnnmmmmmmmmmmmmmmmnmmmmnnmnyyyynnyyyynmmnnmm',
  'mmmmmmmmnmmmmmmmmmmmnmmnnnnmmmmmnnnnnnmmnnnnnnnnnnnnnnnmmmmmmmmmmmmmmnnnmnmmmnonnnmmmnnyyynmmmnn',
  'mmmmmmmmmmmmmmmmmnnnnnnnnmnnnnnnnnnmnnnnnnnnnnnnnnnnnnnnnnmmnnnnnnnnmmnmmnnnnoooonnnnnnyyyynmmnn',
  'mmmmmmmmmmmmmmmmnbbbbnnnnmnrrrrhmnnnnrrrrhmnnnnnhrrrhnnnnnnnrrrrrrrrrommmmhrrrhrrrrrrnmnyyyynmmn',
  'mmmmmmmmmmmmmmmmnbbbbnnnnnmhrrrhnnnnnrrrrnnnnmnhrhnorronnnnmhrrrnnhrrrommmnrrrhmnnhrrnmmnyyyymmm',
  'mmmmmmmmmmmmmmmmnbbbbnnnnnmhrrrhnnnnnrrrrnnnmmhrrnnmhrrnnnnnhrrrnnnrrrrmmmnrrrhmnmmhrnmmmmynnnnm',
  'mmmmmmmmmmmmmmmmnbbbbnnnnnnhrrrrnnnnnrrrrnmmmnrrhnnmnrrhnnnnhrrrnnnhrrrnmmnrrrhmnnnnrnmmmmmmnnnm',
  'mmmmmmmmmmmmmmmmnbbbbbnnnnnhrrrrnnnmorrrrnmnmhrrhnnnnrrrnnnnhrrrnnnhrrrnmmnrrrhmmnnmhnmnmmmmmmnm',
  'mmmmmmmmmmmmmmmmnbbbbbnnnnnhrrrrnnnnhrrrrnnnnrrrhnnnnrrromnmhrrrnnnhrrrnnmnrrrhnnmnnnnmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmbbbbbbnnnnnhrrrronnnrrrrrnnnnrrronnnnrrrhmnmhrrrnnnhrrrnnnnrrrhnnmhnnnmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmbnnbbbnmnnnhrrrrhnnnrrrrrnnnhrrronnnnhrrrnnnhrrrnnnrrronnnnrrrhmmnhnnnmmmmmmmmmm',
  'mmmmmmmmmmmmmmmnbnnbbbnmnnmhhrrrrnmorhrrrnnnhrrronnnnhrrrnnnhrrrnnnrrhnnnnorrrhmnhrnnnmmmmmmmmmm',
  'mmmmmmmmmmmmmmmnbnnbbbnmnnmhhhrrrnmhhhrrrnnnhrrronnnnhrrrnnnhrrrnnhrrnnnnnnrrrrhrrrnmmmmmmmmmmmm',
  'nmmmmmmmmmmmmmmnbmnbbbbmnnmhhhrrrnnrohrrrnnnhrrronnnnhrrrnnnhrrrnnrrhnnnnnnrrrrhrrrnmmmmmmnmmmmm',
  'mnmmmmmmmmmmmmmbbmnbbbbmmnmhhnrrrhnrnhrrrnnnhrrrnnnnnhrrrnnnhrrrnrrrrnnnnnnrrrhnnhrnmmmmmmmmmmmm',
  'mmnnnmmmmmmnmmmbbmmbbbbnmnmhhnrrrhornhrrrnnnhrrrnnnnnhrrrnnnhrrrrrrrrnnnnnnrrrhnnnhnnnnnmmmmmmmm',
  'mmmmmmmmmmmmmmnbnmmbbbbnmmmhhmrrrrrrmhrrrnmnhrrrnnnnnhrrrnnnhrrrhhrrronnnnnrrrhnnnhnnnnnnnmmmmmn',
  'mmmmmmmnnmmmmmnbnmmnbbbnmmmhhmhrrrrhmhrrrnmmhrrrnnnnnhrrrnnnhrrrnnrrrhmnnnnrrrhnnnnnnmnnnnnmmmmm',
  'mmmmmmmmmnmmmmnbnmmnbbbnmnmhhmorrrrnmhrrrnmmhrrrnnnmmhrrrnnnhrrrnnrrrrnnnmnrrrhnnnnnnnnnnnnnnmmm',
  'mmmmmmmmmmnnmmnbnnnnbbbbmmmhhmnrrrrnmhrrrnmmnrrrnmnnnrrrhnnnhrrrnmhrrrnnnnnrrrhnnnnnnnnnnnmmnnnm',
  'mmmmmmmmmmmnnmbbbbbbbbbbnmmhhmnrrrhnmhrrrnnnnrrromnnnrrrhmnmhrrrnnorrronnnnrrrhnnnnnonmnnnnnmmnm',
  'mmmmmmmmmmmmmnbbmnnnbbbbnmmhhmmhrrhmmhrrrnmnnhrrhmnnnrrrnmnmhrrrnmnrrrhnnnnrrrhnnnnnhnnnnnnnnmmm',
  'mmmmmmmmmmmmmmbnmmmmbbbbnmmhhmmhrrnmmhrrrnmnmnrrhnnnnrrhnnnmhrrrnmnrrrrnnmnrrrhnnnnnrnmnnmnnnnmm',
  'mmmmmmmmmmmmmnbnnmmmbbbbnmmhhmmnrrnmmhrrrnmnnnhrrnmmhrrnmnnnhrrrnnnhrrrnmmnrrrhmnnnhrnmnnnmnnnnm',
  'mmmmmmmmmmmmmnbnnnnmnbbbbmmhhmmnrrmmmhrrrnmnnnnrrhnnrromnnnmhrrrnnnhrrrhnnnrrrhnnnhrrnmnnnmmmnnn',
  'mmmmmmmmmmmmmbbnmnmmbbbbbnnrrnnnrhmmnrrrrhmmnnmnhrrrrommnnnnrrrrhnnhrrrrnmhrrrrrrrrrrnnnnnnnmmmn',
  'mmmmmmmmmmmmmnnnmnmnnnnnnnnnnnnmnnmmnnnnnnmmmmmmmnnnnmmnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnmmnnmmm',
  'nnmmmmmmmmmmmmmmnmmnmmmmmmmmmmnnmmmmmmmmmmmmmmmmmmmmnnnnmnnnmmmmmmmnnnmmmnnmmmmmmmmmmnnnnnmmmmmm',
  'mmmnmmmmmmmmmmmmnmmmnnnnmmmmmmnnmmmmmmmmmmmmmnnnnnnnmmnnmmmnnnnnnnnnnnnnnnnnnnnnmnnnmmnnnnnmmmmm',
  'mmmmnmmmmmmmmmnnmnmmmnnnnmmmmmmmnnnmmmmmmmmmmbbbbnmnnmmmmnmnbbbbbbbbbnmnbbbbnnnnnbbnmmmmnnnnnnmn',
  'mmmmmmmmmmmmmmnnmnmmmmnbnnnmmnnnbnbnmmmmmmmmmnbbbnmmmmmmmnnmbbbbnnbbbbnmbbbbbmnnmnbnmmmmnnnnmnnn',
  'mmmmmmmmmmmmmmnmmmmmmmmbnbnmmnbnbnbmmmmmmmmmmnbbbnmmnnmmmmnmbbbbnmmbbbbnbbbbbnnnmnbnnnmmmmnnmmmm',
  'mmmmmmmmmmmmmmmmmmmmmmmbnbnnnnbnnbnmmmmmmmmmmnbbbnmbbbbnmmmmbbbbnnmbbbbnbbbbbnnnmnbnmnmmmnnmmmmm',
  'mmmmmmnmmmmmmmmmmmmnmmmbnbnnnnbnbnbnmmmmmmmmmnbbbnnbbbbnmmmmbbbbnnnnbbbnbbbbbbnnnnbnmnnnnnnmmnnm',
  'mmmmmmmmmmmmmmmmmmmmnnmbnbnmmnbnbnbnmmmmmmmmmnbbbnnbbbbnmmmmbbbbnnnbbbbnbbbbbbmmmnbnnnnnnnnnnmnm',
  'mmmmmmmmmmmmmmmmmmmmmnmbnbnmmnbnnnnmmmmmmmmmmnbbbnmnbbnmmmmmbbbbnmnbbbbnbbbbbbnmmnbnnnnnnnnnnnmn',
  'mmmmmmmmmmmmmmmmmmmmmmnmmmmmmmmmmmmmmmmmmmnbnnbbbnmmnnmmmmmmbbbbnmnbbbbmbnbbbbbmmnbmmnnmmnnnnnnm',
  'mmmmmmnbnmnbmnnnnnnnbmnnnnnnnbnnnnnnmmmmmbbbbbbbbnnbbbbmmmmmbbbbnmnbbbnnbnnbbbbnmnbnmmmmmmmmmnnn',
  'mmmmmmnbnnnbnbmnbnnnbmbbnbnnbnbnbnnnmmmmbbbnnbbbbnmbbbbmmmmmbbbbnmbbbnnnbnnbbbbnmnbnnnmmmnmmmmnn',
  'mmmmmmnbnbnbnbmmbbnnbnbnnbbmnnbnbbnmmmmnbbbnmbbbbnmbbbbmmmmmbbbbnnbbnnnnbnmbbbbbmnbmmnmmmmmnmmmm',
  'mmmmmmnbnbnbnbmmbbnmbbbnnbnbnbbmbbnmmmmbbbbmmnbbbnmbbbbmmmmmbbbbnbbnmnnnbnmnbbbbmnbmmmmnmmmmmnmm',
  'mmmmmmnbnbnbnbmnbnmnnbbnnnnbnbbmbnmmmmmbbbbmmnbbbnmbbbbmmmmmbbbbbbnmmmnnbnmnbbbbnnbnnnmmmmmmmmmm',
  'mmmmmmnbnnnbnbnnbnnnnbbbnbnbbnbnbnnnmmnbbbbmmnbbbnmbbbbmmmmmbbbbbnmnnmmnbnmnbbbbnnbnnnmmmmmmmmmm',
  'mmmmmmnbnmnbmnnmnnnnnnnnnbnmnnnnnnnnnmnbbbbmmnbbbnmbbbbmmmmmbbbbbmnmmmmmbnmnnbbbbnbnmmmmmnmmnmmm',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmnmmmmmmnbbbbmmnbbbnmbbbbmmmmmbbbbnmmmmmmmbnmnnbbbbnbnnnmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmnnnnnnnnnnnnmnbbmmmnbbbbmmnbbbnmbbbbmmmmmbbbbnmmmmmmmbnmmmbbbbbbnnmmmmmmmmmmm',
  'mmmmnmmmmmmmmmmmmmmbnnbnbnbnbnbnbnbmmmnbbbbnmnbbbnmbbbbmmmmmbbbbnmmmmmmmbnmnmnbbbbbnmmmmmmmmmmmm',
  'mmmmmnnnmmmmmmmmmmmnnbbbnnbnnnbnbnbmmnmbbbbnnnbbbnmbbbbmmmnmbbbbnmmmmmmmbnmnmnbbbbbnmmmmmmmmmmmm',
  'mmmmmmmmnmmmmmmmmmmmnbnbnnbmnbnnbmbnmmmbbbbnmbbbbnmbbbbmmmnmbbbbnmmmmmmmbnmnnmbbbbbnnnmmmmmmmmmm',
  'mmmmmmmmmnnnnmmmmmmnnmmbnnbnnnmnbmbnmmmnbbbnmbbbbbnbbbbmmmmmbbbbnmmmmmmmbnmmnmnbbbbnnnmmmmmmmmmm',
  'mmmmmmmmmmmnnnmmmmmnbbbnbnnnbbbnbnbnmmmmbbbbbbbbbnnbbbbmmmmmbbbbnmmmmmmmbbmmmmnbbbbmnmmmmmmmmmmm',
  'mmmmmmmmmmmmmmnnnmmnnnnmnnmnnnnmnnnmmmmmnbbbbmbbnmnbbbbnmmmmbbbbbmmmmmmnbbmmmmmbbbbmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmnnnmmmmmmmmmmmmnmmmmmmmmmnnnmmnnmmnnnnnnmnmnnnnnnmmmmmmnnnmmmmmnnnnmmmmmmmmmmmnm',
  'mmmmmmmmmmmmmmmmmmmnnnmmmmmmmmmnmmmmmmmmmmmmmmmmmmmmmmmmmnnmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmnm',
  'mmmmmmmmmmmmmmmmmmmmmnnnmmmmmmmnmmmmmmmmmmmmmmmmmmmmmmmmmmmmnnmmmmmmmmmmnmmmmmmmmmmmmmmmmmmmmnmm',
  'mmmmmmmmmmmmmmmmmmmmmmnnnmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmnmmmmmmmmmmmmmmmmmmmmmmmmmmmmmnnmm'
];
const EVENT_PAL = { m: '#e2cdb0', n: '#d0b898', b: '#2c308c', r: '#aa281e', h: '#b4322d', y: '#fac828', o: '#e19628' };
function eventLogo(x0, y0) { EVENT_LOGO_ROWS.forEach((row, y) => { let x = 0; while (x < row.length) { const ch = row[x]; let n = 1; while (row[x + n] === ch) n++; P(x0 + x, y0 + y, n, 1, EVENT_PAL[ch]); x += n; } }); P(x0 + 12, y0 + 62, 30, 27, EVENT_PAL[EVENT_LOGO_ROWS[70][4]]); }
export const BLU = '#2e3192', ROSSO_SCURO = '#d64045';   // rosso delle magliette (più chiaro)
// pubblico seduto visto di spalle (16 px, come in Via Gallucci)
export function audience(x, yb, shirt, hair, skin) { P(x - 1, yb - 9, 7, 9, shirt); P(x - 1, yb - 9, 7, 1, shadeC(shirt, 0.2)); P(x + 1, yb - 13, 4, 4, skin); P(x + 1, yb - 14, 4, 2, hair); P(x, yb - 7, 1, 4, shadeC(shirt, -0.25)); }
// ballerino piccolo (16 px) per le feste
export function miniDancer(x, yb, shirt, hair, skin, t, mv) {
  segnalaBallo();
  const b = Math.round(Math.abs(Math.sin(t * 7)) * 2), f = Math.floor(t * 7) % 2, y = yb - b;
  P(x, y - 5, 1, 5 + b, '#2f3a4a'); P(x + 2, y - 5, 1, 5 + b, '#2f3a4a');
  P(x - 1, y - 12, 5, 7, shirt); P(x, y - 15, 3, 3, skin); P(x, y - 16, 3, 1, hair);
  if (mv === 0) { P(x - 2, y - 17 + f, 1, 6, skin); P(x + 4, y - 16 - f, 1, 6, skin); }
  else if (mv === 1) { P(x - 3 + f, y - 11, 2, 1, skin); P(x + 4, y - 14 + f * 3, 2, 1, skin); }
  else { P(x - 2, y - 11 - f * 4, 1, 4, skin); P(x + 4, y - 15 + f * 4, 1, 4, skin); }
}
// la Partybag arancione: zaino-cassa con la musica e la gente che balla attorno (sede ESN, coffee break, giardini)
export function partybagParty(cx, yb, t, shirts, mid = '#1a1a1a', conPlank = false) {
  segnalaBallo();
  const b = Math.round(Math.abs(Math.sin(t * 7)) * 2);
  miniDancer(cx, yb, mid, '#1a1a1a', '#e0b48a', t, 1);
  P(cx - 5, yb - 15 - b, 5, 8, '#f47b20'); P(cx - 5, yb - 15 - b, 5, 1, '#ff9a48'); P(cx - 4, yb - 12 - b, 2, 2, '#2a2a2a'); P(cx - 2, yb - 10 - b, 1, 2, '#2a2a2a');
  for (let n = 0; n < 4; n++) { const u = (t * 0.6 + n * 0.25) % 1, nx = Math.round(cx - 2 + Math.sin(u * 9 + n) * 5 + (n - 1.5) * 5), ny = Math.round(yb - 20 - u * 34); const c = ['#ffd21f', '#ec008c', '#3cf0ff', '#ffffff'][n]; P(nx, ny, 2, 2, c); P(nx + 1, ny - 3, 1, 3, c); }
  (conPlank ? [[-39, 0], [-30, 0], [28, 1], [36, 2]] : [[-30, 0], [-21, 2], [-12, 0], [10, 1], [19, 2], [28, 1], [-39, 0]]).forEach(([dx, mv], i) => miniDancer(cx + dx, yb, shirts[i % shirts.length], HAIRS[i % 5], SKINS[(i + 1) % 4], t + i * 0.17, mv));
}
export const SKINS = ['#e8b98f', '#c9946a', '#f0c8a0', '#a8754e'], HAIRS = ['#3a2418', '#1a1a1a', '#c99a50', '#6b3a1e', '#8a8a8a'];
// il Policlinico visto da fuori, sopra le sale in sezione: facciata chiara a fasce di finestre e l'insegna
export function policlinico(L, bottom) {
  P(0, 50, L, bottom - 50, '#e2dccf'); P(0, 50, L, 4, '#b8b0a0');
  for (let y = 62; y < bottom - 12; y += 22) { P(0, y, L, 11, '#6a8296'); for (let x = 0; x < L; x += 16) { P(x, y, 1, 11, '#c8c2b4'); if ((x * 7 + y) % 5 === 0) P(x + 2, y + 2, 12, 7, '#8aa4b8'); } P(0, y + 11, L, 2, '#cfc8ba'); }
  for (let x = 0; x < L; x += 96) { P(x, 54, 6, bottom - 54, '#d0c8b8'); }
  for (let x = 140; x < L; x += 480) { P(x, 66, 104, 14, '#2a5a8a'); P(x + 1, 67, 102, 12, '#2f6aa0'); text('POLICLINICO', x + 52, 69, { c: '#ffffff', o: null }); }
  P(0, bottom - 8, L, 8, '#9a9488'); P(0, bottom - 8, L, 1, '#c8c0b0');
}
const SCREEN_PAL = {a:'#000000',b:'#ffffff',c:'#f1a81c',d:'#5e61ad',e:'#a21a00',f:'#d0aa9f',g:'#060a81',h:'#4c473d',i:'#ba5f48',j:'#fbdc5d',k:'#90887d',l:'#9496c7',m:'#f3e6ba',n:'#c3c4dd',o:'#333694',p:'#da8071',q:'#26231d',r:'#be4d08',s:'#6e665e',t:'#ffd92a',u:'#f2ce88',v:'#e4e2e5',w:'#a5a39c',x:'#7e7cad',y:'#ca412e',z:'#d6cab8',A:'#efb442',B:'#c22712',C:'#b1adc1',D:'#bf765f',E:'#1d2089',F:'#494ba0',G:'#ad3e1f',H:'#cf9785',I:'#fdf3e2',J:'#38342e',K:'#13120e',L:'#e9d2cc',M:'#bf5922',N:'#80776c',O:'#5d564e',P:'#b14d36',Q:'#f8c11a',R:'#c0b8ae',S:'#d26151',T:'#990200',U:'#e9bab2',V:'#f1d3a1',W:'#f9df76',X:'#ebf5f4',Y:'#a82e0d',Z:'#f0c074',0:'#a19687',1:'#f6cb43',2:'#c5c0c5',3:'#d2d2cf',4:'#f4e6d1',5:'#f8e38f'};
const SCREEN_ROWS = [
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIvI4IIIIIIIIIIIIIIIIIIIIIIII4v4IIIIIIIIIIIIIIII44II444vII4II44444444444IIvI4444444444',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIvvIIIIIIIIIIXIIIIIIIIIIIIIIIIIIIIIIIIIIIIII44IIIIIIIIIIIIIIIIIIIIvv44IIIIIIIIIIIIIIIIIIvvv444IIvI4444444444IIII4444444444',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIXI4IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIII4II44IIIIIIIIIIIIIII4I444IbwsIIIIIIIIIIv4vIIII4IIII44IIIII4II444vvII4444444',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIX4ULIIIIIIIIIIIIIIvInddddxvIXxddddCIIIIIIIIIIIIIIIIIIIII44IIIIIIIIIIII4IIIvvIkhbIIIIIIIII444IIIIIIIII4vI4vvvI4444IIIIIv444444',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIXXIIXUyyypIIIIvIIIIIIIIIIvEEEExIvblEEEE2IIIIIIIIIIIIIIIIIIIIIIIIIIvIIIIIIIIvIIIIvIRNvbIIIIIII4444vIIIIIIIIIIv4II4444IIIIII444III44',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIUUIb4yyyyBfXIIIIIvIIIIIIvXFooElIvInEooovIIIIIIIIIIIIIIIIIIIIIIIIIIII444vvIIIIIIIIIwORbIIIIIII4444vII4IIIIIII4IIv4444IIIv4444II44II',
'IIIIIIIIIIIIIIIIIIIIIIIIIIII4SyyyLUByyyyDXIIIIIIIIIIIIvXFEoECIvInEooFvIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIvIIIIIIII4wN0b44IIv444IIIIvI4vvIIII4vII44IIII44444IIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIXpByyBypyyyyySXIIIIIIIIIIIvvXFEoECIvInEooFvIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIII40kkXI444444444vI4444444IIvIII4III44IIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIbSyyyyyyyyyyBpXIIIIIIIIIIvI4XFEoECIvInEooFvIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIII4I3wkN3b4444I4444v44444444IIIIIvIII444IIIvI4IIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIbpByyyyyyyyyyUXIIIIIIIIIIIIvXFEoECIvInEooFvIIIvvIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIzw0Nwb4v44I4444444444444IIIIvIIIvIIvvvIII444I444I',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIbLyyyyyyyyyySIIIIIIIIIIIIIIIXFEoECIvInEooFvIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIII4I4IIRk0OsRII444I44444444444vI444vIII4IIIIIIIIIII444II',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIXbHByyyyyyyyUXIIIIIIIIIIIIIvXFEoECIvInEooFvIlllllIvxdxnIIIIIIIIIIIIIIIIIIIIIIIIIIIIzkNkOhs2b44I44III4444444IIv4v44IvIIIIIIIIIvII4IIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIbbfyyyyyyyDXIIIIIIIIIIIIIIvXFEoECIvInEooFLbxgEEFnoEEEECIIIIIIIIIIIIIIIIIIIIIIIIIILkNk0ssOh3I444vI4IIII444vII4444IIIIIIIIIIIIIII4IIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIbbLpyByyyLIIIIIIIIIIIIIIIvXFEoECIvInEooFLInEooFFxnoooFvIIIIIIIvvIIIIIIIIIIIIIIII0NwwR0kNJRb444IIIIIv444IIIvIIIIIIIIIIIIIIIIIIIvIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIbbLHSBHbIIIIIIIIIIIIIIIvXFEoECIvInEooFLInEooEd4XFEoE2IvIIIIIIIIIIIIIIIIIIIIIII00RzzRRwh0b44I444444444vIIIIIII4IIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIXbbbLIIIIIIIIIIIIIIIIIvXFEoECIvInEooFLInEooEl4vFEoECIvIIIXXIXIIIIIIIIIIIIIIIIwRLRwkkws2b44I44444II444444444IIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIbXIIIIXXIIIIIIIIIIIvXFEoECIvInEooFvInEoooC4XFEoElIvIIXmjjW4IIIIIIII4IIII4I4Rkk0Nssh2b4I44III4444444444444IIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIHpUIIIIIIIIII4XFEoECIvInEooFvInEooo34XFEoElIv4vmtttt14IIIIIII44I444IvkwzzRwwONb44444IIIIIII4II4IIvvvIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIbHByyLIIXIIIIII4XFEoECIvInEooFvInEooo34XFEoElIvIZctttttWXIIIIIIIIIIIvIRkLLLRRzksbI4444444III444vIIIIIIvIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIbIyyyBpbLUIIIIIIvXFEoECIvInEooFvInEooFv4XdEoElIv4vWtttttt4v4IIIIIIIIIIILRLLLzRzwwbI44444444444IIvIIIIIIIvIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIbLyyyyppyyS4IIIIvXFEoECIvInEooFvInEooFv4XdEoECIIIX5ttttttj4v44IIIIIIIIIILzLLRRzR0bv444LL444444444IIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIII4b4yyyyyyyyBfbIIIvXFEoECIvInEooFvInEooFv4XdEoECIIIX5tttttttjIv444IIIvIvI4zLLLzRzRkvI444444444L4444vIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIvIIIIIIIIIIIIIIIIIIIIbSyyyyyyyBfXIIIvXdEoElIvICEoEFvInEooFv4XdEoElIIIXWttttttttWX4v4vIvII4IIzLzLzRzz02b44444444LL4444I4IIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIbHByyyyyyy4IIIIvbxEoElIvICEoEdIInEooFvvXdEoECIIIXWtQttttQtQVX444vIIII4LzLLLzRzzw0b444444444II4444IIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIbIyyyyyBSLIIIIIvICEoExIvblEoElIInEooFv4XdEoElIIIX5ttcQtQcccA4v44IIIIIILzLLLzRzzRkXI444444IIIIv444IIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIbHByyDfIIIIIIIvvvFEoFIIbdEoo3vInEooFv4XFEoElIIII4tttccQQQccuXIIIIIIIILzLLLzzzRzk2bL44444IIIIIII4IIIIIIIvIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIII44IIIIIIIIIIIIXIpf4XXIIIIIIIIv4noEolvCoEoCIvICEooo3IvoooExIIIIX5tttQcccAQA4IIvvIIIvzzLLLLRzRR0wb444444IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIII4vIIIIIIIIIIIIIbbIIIIIIIIIIIIv4ndoEEEodC4vvbdEooElbnEoooFvIIIIXWtttttQcccVX4444444zLLL4LRzRRRNXII44IIIIIIIIIIIIIIIIIIIvvIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIvvvIIIIIIIIIIIIIIIIIIIIIIIIIIvL42CCC2L4vIIv222223v322223vIIIIIXmjtttjjtQ1mX444444zLLLLLRzzzzN3b4I4IIIIIIIIIIIIIvIIvIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIII4vIIIIIIIIIIIIIIIIIIIIIIIIIIIvv44444vvIIIv4vv44Ivv4444IIIIIIIIXmVumIv41Qt5v4III4zLLLLLRzzzzkwbvIIIIIIIIIIIIIIIIIIIIIIIIIIIvIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIII4XXLL4XIIIIIv4vvv4vvvvXXIIIIIIIImAuZ4IIX41QQWXIII4zLLLLLzzzzzwNbIIIIIIIIIIIIIIIIIIIIIIIIIIIII4IIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIblFdFdvIIIXLPPPPPLIIIXLGPPGP4III4bUiYeYD4XIIIbUGGGGGYYGiH4IIIbDGMrrrYYGPGim11uIIIILzzLzLLwRzzzRsvbIvvIIIIIIIIIIIIIIIIIIIIIIIvvvIvIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIvblEoEFvIIIIXYeeeYLIIII4eeeePIII4bHeeifPTGLIvIIIYeeeGDPeeeGzI4bHTeeYDpDYeeYvI4XIIIILzLLLLL0wzzzzN0XIIIIIIIIIIIIIIIIIIIIIIIIIIIII4vvvIIv',
'IIIIIIIIIIIIIIIIIIIIIIIIIvbxEooFvIII4XieYeYLII4ILeeYeDXI4XUeePvvvYeG4IIvXPeYeHvXDeYePI4XUeYeYvvvvDeG4IIIIIIIzzLLLLLzRzzRzwswbIIIII4IIIIIIIIIIIIIIIIIIIIIIIII4III',
'IIIIIIIIIIIIIIIIIIIIIIIIIvbdEooo3III4XieeeeUXIIXUeeeeDX4IXGeeHvLXDeeDXIvXPeYepvLvYeeezIXUeeeYLvLLXiYLIIIIIII0zLLL4LR0RzzzRkRbIIII44IvIIIIIIIIIIIIIIIIIIIIIIIIIIv',
'IIIIIIIIIIIIIIIIIIIIIIIIIIXFEooECIII4bieeeefXI4bHeeeeDX4bfeeezv4XHeeYLI4XieYeHXLXGeYefIXzeeeYLv4vXzYLIIIIIIvRRLLLRRzRNk00000vbIIIIII44IIIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIvooooElIIIvbieeeeDXI4bDeeeeDX4bieeYLv4XUeYeHX4bieYeHXvXGeeefIXzeeeYLvIILXiLIIIIII4RwRwNww0NsNNkk0w3bvIIIvIIIIIIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIInoxooExIII4bieeeeiIIIXGeeeeDXIvYeeGvI4XLeeeiX4bieYeHXvvYeeYzIXzeeeYLII4HbDLIIIIIILz0wwNk0RwNsssNNNsRwbIIIIIIIIvIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIbloCEoEFIII4bieeeeG4IILeeeeeDIXUeYePI4IvLYeeGv4XieYeHXILeeePX4XUeeeYLIbUDbHLIIIIR3Rwkkkk0O4LNONOks0JO3bIIIIIIIIIIvIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIvbdFvoooovIIvbiYYeeezIbHeGeYeDIXHeYeiXIIvvYeeYLvXieYeHIXHeYefX4XUeeeYLIbDDXL4IIIIzRsw0s0O0NLzksNsNOLNqkbIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIbFdXFooonIIvbPPPeYeHIbiGieYeDIbpeYeiX4vvvYeeeUIXieYeHXbPeeDvvIXzeeeYvbfeDXvIIIIvzkN4RswkR0LLws0NkszkJObIIIIIIIvIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIXoxbdEoECII4bPiDeYeiXIYDDeYeDXbDeYeiX44vvYeeefIXieYepbUeeivvIIXzeeeYPGeeDX4vIII4RNkzRkRkR0zzwkwN0szwJh3bIIIIIIIIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIInECbxEoExII4bPifeYeGXLTfDeYeDXbieYeiX44vvGeYefvXieYepbPeepX4I4XzeeeYiPeeDX4IIIIIRNkzz0zRzLzzwwRRw0RwhhwbIIvvIIIIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIbCE2IlEoEdII4bPiLeeeeLHTLieYeDIXieYeiX44vvGeYefXXieYeffeYePIII4XzeeeYvXfeDXIIIIII0N0zzzL4L44LzzRk0zRkhO3bIIIIIIIIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIvblovInEooFvI4bPPXYeYeUiYXieYeDIXieYeiXIIvvGeYefIXieYeieeeeYLIIIXzeeeYLLXDDX4IIIvIL00Rz4zNNR4Lz0hhhwLzNh2bIIIIIIvIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIbdFIIvoooo3I4bPPbieYeDGibieYeDvXDeYeiX4IvvYeeefvXieeeeHGeeefXIIXzeeeY4vvzDXIIIIII4wwL4zsN0RLLz0NkskzzkOwbIIIIIIIIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIII4vIIIIIXodIvvFooE2IvbPPbHeYeYeHbieYeDvXpeYeiXIIvvYeeeUvXieYePXieYeDXIIXzeeeY4vvLHI4IIIIvLwL44R0zRkL4zwswk0zzNJkXIIIIIIIIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIvIvIIIIIIII44IIIIvElIvXdEoElIvbPPXUeeeeefbieYeDvXHeYeiIIIIvYeeYzvXieYeDXHeYePII4XzeeeYLvvvLv44444ILR0z4RNkwqR4zwskN0zzkqNXbIIIIIIIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIII4vvIIII4II4IIvInECIvbxEoExIvbPPXvYeeeGLbieYeDXXUeYePIIII4YeeG44XieYepXzeeeYLI4XzeeeYLII44bHLIIIIzRhR4zhqNqw4Lws0k0zzwJNbbIIIIIIIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIII4I4I4vIIII4444IlEoFoFoooEdIvbPPvXPeYeivXieYeDXvLYeePvIIXLeeeiX4XieYepvvGeYefX4XzeeeYLIII4bDLI44I4Rkz4LsJkq04LRs00kR4RssXbIIIIIIIIIIIIIIIIIIIIIIIIIIIIII',
'IvIIIIIIIIIIII4IIvv444LIxExxxxxoooovIbPPvXpeYeHvXieYeDX4XPeeG4I4XUeYeHX4bieYeHvXDeYeDbIXzeeeYLIvIIIPLI4II4zwz4LNq0Ow4zRN0wkkkOhNvbIIIIIIIIIIIIIIIIIIIIIIIIIIIIII',
'44444444IIIIIII4IIIIII4bFF4444voooo34bPPvXfeeeUvXieYeDX4XHeeYLI4XfeeYzI4bieYeHIXHeYeGIIXzeeeYLII4XUY4IIII4zwR4LksRwz4LzsOOOOOJJN3bIIIIIIIIIIIIIIIIIIIIIIIIIIIIII',
'IIIII4444444IIIIIII4I44Xod4LLLvoooECIbPPXvLYeGLvbieYeDX4vvYeefX4bDeeiX44XieYepvvLeeeeUvXUeeeYLI44biYLI44IvLRz4LwwzwRR0shOhhsNhqh2bIIIIIIIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIII444IIIIvvI4I4InExIv44XFEoExIXPPX4XPeiX4XPeYeDXIvXHeeibXXGeYzII4XPeYeDXvvYeYepXXUeYeYvXXbHeGLIIIIILkz4Lw0NshhOhhhsNRzOqqRbIIIIIIIIIIIIIIIIIIIIIIIIIIIIII',
'vvIIIIIIII44IIIII44444IlgxIv44XFEoEF4XGGv4XDTHXvXGeeeiXIIvXDeeHLDTefX44vIYeeeiXvvYeeeG4bHeeeYffHPeeY4IIIII40RRkOOOhhJOskwzzzLNqqObIIIIIIIIIIIIIIIIIIIIIIIIIIIIII',
'II4IIIIIII44IIII444444XdEd444I3ooooonLYYzvXfeUIXLYYYYGLIIvLvHGeeePfvvI4XUYYYYGLX4YYYYYHbiYYYYYeeeYYG4IIII30OOOhhhhskwRzzLLLLz0OJqkbIIIIIIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIvIII4444444L233v444322223LLzz4IvLLv4vLzzzzL4IIvvLv3ffzvvvIIIvLzzzzL4vLzzzzLLvzzzzzz3zzzzLILRNOOhJOhOs0RzLRkwLLLLLLRNhqqwbIIIIIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIvvvvvIIvIII44vvvvvIIIIvII444IIIIvv3vIIIIIvvvvv4I4v3shOhhhOs0Rzzzk0RhKJzLLLL4RksJqq3bIIIIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIoIIIoIIooIIoooIIooooIoIIoIIooIIIvvvvIIII32222vIvIIIIIIIvC2C2222n3IIvCC2CCvIvvI3CC3IRhssNwRzLwwzOKJkJKKR4LLLLRkhhJqJvIIIIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIooIooIoIIoIoIIoIoIIIIooIoIoIIoIIIIIIIIvbCEooE2IvIIIIIIIvEEEEooEEoFCbdEooECIIvbCEovII3RRzLLLkKqNJKaNsaaw4LLLLz0OJOJKObIIIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIoIoIoIoIIoIoIIoIoooIIoIooIoIIoIIIIIIIIvIvoooo2IIIIIIIIvbFEoEx3nFEEECCEooEdIvvIXodIIIILzLLLLsKaOsKaNkaa04LLLLLksKJOqqOvIIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIoIIIoIoIIoIoIIoIoIIIIoIIoIooooIIIIIIIIIvXFooE2vlxx3IIIvbdEoEx44nEooFCEoooovIvIXoxIIIILRzLLLkKKs0aaNwONR4LLLL4wNJqhhqKsIIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIoIIIoIoIIoIoIIoIoIIIIoIIoIoIIoII44IIIIIvXFoooCFEEEonIIvbdEoExILXFoooxooooECIvvXoxIIIILzLLLLkKJNRONwzNNR4LLLLLwNhqqOhqh3bIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIoIIIoIIooIIoooIIooooIoIIoIoIIoII4444vIIIXFooodEoooExIvvbxEoExIvXFEooxooooExIvvXoxIIIILzLLL4wss0L00RRwRRzLL444RNshJOssXbbIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIII4444444vXFoooloEEEECIvvbxEoExIvXFoooxodoooovIvXoxIIIILzLLL4RkkwzR00skRwz4LzRksNkOJOs0bXIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIoIIIoIIIIIIIoIIoooIII444444I4XFooE23dFdCIIIvbxEoExIIvoooFColoooECIvXoxIIII4LLLzLRRwwRw0wwwRRw0NNNk0JNNhOkNXIIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIooIIooIIIIIIooIIIIIoII4444I323bFoooCL333vvIIvbxEoExIblEoExnEnFEoExIvXoxIvII4zzLLzk000zzzRwkkkk0kkwRzsJkshksvbIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIoIIIoIIoooIIoIIIooIIIIIIXloEElFEooCFoooxIvIvbxEoExIbFooovnEvxEooFvIXoxIvvILzzLLzRzzRw0kk0k00w000wzLkJhkOkNvbIIIIIIIIIIIIIIIIIII4IIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIoIIIoIIIIIIIoIIIIIoIIv4bxEoFlFoooEndEoExIvvvbxEoExbnEooCInE3nEooECIXoxIvII4LL4LR0NsNNNkk0kk0wRzLLLL0hJhkkN3bIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIoIIIoIIIIIIIoIIIIIoII4InEooCICEooEnlEoExIIIvbxEoExbdEol4InE2XFooExIXoxIIII3RwkNsNssN0Nkk0wwRzLLLLLLRshhOkNRbIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIoooIoooIIIIIoooIoooIII4bdEoF34voooEnlEoExIIIvbxEoElnEol4vInE2bxEooFvXoxIvIvNONk0kkNsk0RzLzzw0zLLLLzLRkOhJOkwbIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIvooEd4vvoooEnlEoExIvIvbxEoElFEC4vvInE2InEooECboxIv4I4zw0w0w0RLzLkNz0qak4LLLLLRkkhOJO0bIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIoooIIoooIIoooIooooIoIIIoIoooIIoooIIooooIIInEoEd4vXFooEnlEoExIv44bxEooooC4vIvInE2IvFooExboxIvIILzwRRRzRNNLNKaNOhO0LLLLLLzksOOhqsbIIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIoIIoIIoIIoIIIIoIIIIooIooIoIIoIoIIoIoIIIIIblEoEx4vXFooEnlEoEx4444bxEooElIvIIvInE24bxEooFXoxIIII4LzLzzLNKKksOsksshNLLLLzLzkshshhq2bvIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIoIIoIIoIIoIIIIoooIIoIoIoIoooIIoooIIoooIIIbxEoExIvXFEoEnlEoEx4444bxEoEd4vIIIvInE24InEooonFxIvII4LRRzLzNsNksshkRsKszLLLLLL0shqshJNbIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIoIIoIIoIIoIIIIoIIIIoIIIoIoIIoIoIoIIoIIIIIbxEoExIvXFEoEnlEoExI44LbxEoEx4vIIIvInE2IvvoooExFxIvII4LzzLLkksqNwsJNRsJNzLLLLLLwNOJhsO0bIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIoIIoIIoIIoIIIIoIIIIoIIIoIoIIoIoIIoIoIIIIIbxEoExIvXFooEnlEoExI444bxEoExIv4IIvInE2IvbxEooFoxIIII4zzLzzzwOaOwshkRwRzLLLLzzLRksJqhNkbIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIoooIIoooIIoooIooooIoIIIoIoooIIoIIoIooooIIblEoEdIvXFooEnlEoExIv44bxEoExIv4444InE2IvICEoooElIIIIvzzzRRLRshkRwRzzz44LLLLLLLz0shhOkkbIIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIICEoEF44XoooEnlEoExIv44bxEoExIvI4IvInE2IIIvooooElIIIIIzzzLLLwwL4zz4LLLLLLLLLLLzwN0hJsNNXbIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIooIIIooIIIooIIIooIIIIvooooLIvoooEnlEoExI444bxEoExIvIIIvInE2IIvbdEooElIIIIIzzLLLLRzLLzLLLLLLLLzzRR00NO0khhkNvbIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIoIIoIoIIoIoIIoIoIIIIIvXFEoECbCEooEdxEoEdI444bdEoExIv44I4InE2IIvICEooElIIIIIzRzL4LRRzLL44LLLLLwkkk0wRzNJNNO0NRbIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIoIIoIooIIIoIIoooIIIvICEoooxFoooo2xEoEdI444bdEoExIv4444ICECIvv4voooElIIIIIzzzL4LRRR44LzR0kk00wRRRRL4whh0NkNwbIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIoIIIooIoIIoIIIoIIoIIvvXxEoEgllgo2bFEEEoLI4IvoEEEFvI4444bxgxIvvLbdEoExIIIIILzzL44zRRwkkkkwwzRRzRRRzzLRshO00NkbIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIoIIIIoIIoIoIIIIoIIoIIIvLvlFFxLvdCI3xxxxx3I4Indxxxx3II444vxxlIIIvICdxxCIIIIIR0RI4zRRR0wRwRRRzzzRzzzLzLzNshONkkXIIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIooooIIooIIooooIIooIIIIIvLLLL4LL44v44LL4444I4LLLL4444II4vL444vIIIvLLL44vIII3NN000kssNswRwRzzLzzzzLLLLzz0ssOhkNvbIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIII4IIvvvvvvvvv4vvvvvvvII44LLLvv44IIII4Lvv444Ivvvvv44IIIvRkwwO0wJOsJRzzLzLzzzzLLLLzL0kNNhON3bIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIv444III4I4IvIIIIIIIIIII444444IIIvIIIv4444444vIIIIIIIIIL00OaJhaqsqwzzLLLzzzzLLLLzLwkkNshh2bIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIII4IIIIIII4IIIIIIIIIII4I4444II4vIIIII44444444II4IIIv4khJaqOaahqRLz0kzzRkzLLLzzLRkkksNJNbIIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIII44IIIIIIIIIIIIIIIIIII44444IIIIIIII4IIIIv444444I4v4NkOkOOOsssqswJakLzzzLLLLLLRNkkNssOvbIIIIIIIIIIIIIIIIIIII',
'IIIIIIIIIIIvIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIII44IIIIIIIIIIIIIIIIII44444IIIIIIIIIIIII444444IIv4R0wIwhzzk0qasJasLzzzLLLLLLRkkNsNssXbIIIIIIIIIIIIIIIIIIII'
];
function screenPoster(x0, y0) { SCREEN_ROWS.forEach((row, y) => { let x = 0; while (x < row.length) { const ch = row[x]; let n = 1; while (row[x + n] === ch) n++; P(x0 + x, y0 + y, n, 1, SCREEN_PAL[ch]); x += n; } }); }
let LOGO_SMALL;
// --- Aula Plenaria in primo piano, dietro le poltrone: bandiere bianche, tiro alla fune con la bandiera, il maiale di peluche rubato,
//     e il ragazzo riccio con le chiavi appese al moschettone che passeggia ---
// il maialino rosa di peluche, uguale a quello sulla scrivania della sede ESN
function maialino(x, y, fl) {
  const c = '#f4a6c0', d = '#d87a9a', sn = '#e88aa8', px = (i, j, w, h, k) => P(fl ? x + 7 - i - w : x + i, y + j, w, h, k);
  px(4, 0, 1, 1, d); px(1, 1, 5, 3, c); px(0, 2, 1, 1, c); px(6, 2, 1, 2, sn); px(5, 2, 1, 1, '#2a1a1a'); px(2, 1, 2, 1, '#f8cada'); px(1, 4, 1, 1, d); px(4, 4, 1, 1, d);
}
// gli altri peluche: orsetto, rana, paperella, coniglio
export function peluche(kind, x, y, fl) {
  const px = (i, j, w, h, k) => P(fl ? x + 7 - i - w : x + i, y + j, w, h, k);
  if (kind === 0) { const c = '#a8743a', d = '#7a5226'; px(1, 0, 1, 1, d); px(4, 0, 1, 1, d); px(1, 1, 4, 3, c); px(5, 2, 1, 1, '#e8c8a0'); px(4, 1, 1, 1, '#1a1a1a'); px(0, 3, 6, 2, c); px(1, 5, 1, 1, d); px(4, 5, 1, 1, d); }
  else if (kind === 1) { const c = '#4caf50', d = '#2e7d32'; px(1, 0, 2, 1, '#ffffff'); px(4, 0, 2, 1, '#ffffff'); px(2, 0, 1, 1, '#1a1a1a'); px(5, 0, 1, 1, '#1a1a1a'); px(0, 1, 7, 3, c); px(1, 2, 5, 1, '#8bc34a'); px(0, 4, 2, 1, d); px(5, 4, 2, 1, d); }
  else if (kind === 2) { const c = '#f2d21a'; px(1, 0, 3, 2, c); px(4, 1, 2, 1, '#f08a1a'); px(3, 0, 1, 1, '#1a1a1a'); px(0, 2, 6, 3, c); px(0, 2, 1, 1, '#d8b400'); }
  else { const c = '#e8e8ee', d = '#b8b8c8'; px(2, 0, 1, 2, c); px(4, 0, 1, 2, c); px(4, 1, 1, 1, '#f4a6c0'); px(1, 2, 5, 3, c); px(5, 3, 1, 1, '#1a1a1a'); px(0, 4, 1, 1, '#ffffff'); px(1, 5, 4, 1, d); }
}

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaAcetaia() {
  Z.acetaiaBack = zoneStrip(1000, L => {
    // in sezione: la strada e i palazzi sopra, sotto terra la cantina a volte con le botti (scala delle persone)
    const r = rng(733), sy = GY - 70;
    X.save(); X.translate(0, -70); for (let i = 0; i < 4; i++) poplar(10 + i * 40, 100); vineRow(0, 230, 1, 1); vineRow(0, 230, 1, 0); casolareGiusti(250, r); vineRow(620, L, 1, 1); vineRow(620, L, 1, 0); for (let i = 0; i < 4; i++) poplar(640 + i * 90, 100); X.restore();
    P(0, sy, L, 6, '#b8b4aa'); P(0, sy, L, 1, '#d8d4ca');
    P(0, sy + 6, L, 20, '#6a4a30'); for (let i = 0; i < 160; i++) P((i * 61) % L, sy + 8 + (i * 7) % 16, 2 + (i % 2), 1 + (i % 2), ['#5a3a24', '#7a5a3c', '#8a7a68'][i % 3]);
    const top = sy + 26;
    P(0, top, L, GY - top, '#4a2416');
    for (let y = top; y < GY; y += 3) for (let x = ((y / 3) % 2) * 4; x < L; x += 8) P(x, y, 7, 2, (x * 7 + y) % 5 ? '#6a3420' : '#7a3e26');
    for (let b2 = 0; b2 < L; b2 += 60) {
      for (let i = 0; i < 60; i++) { const u = (i - 30) / 30, yy = Math.round(top + 12 - Math.sqrt(Math.max(0, 1 - u * u)) * 10); P(b2 + i, top, 1, yy - top, '#2a140c'); P(b2 + i, yy, 1, 2, (i >> 1) % 2 ? '#8a4a2c' : '#a0583a'); }
      P(b2 - 3, top + 8, 6, GY - top - 8, '#7a3e26'); P(b2 - 3, top + 8, 6, 1, '#9a5a3a');
    }
    // bocche di lupo con la luce del giorno
    for (const wx of [120, 520, 860]) { P(wx, top, 10, 5, '#c8d8e0'); for (let k = 0; k < 3; k++) P(wx + 2 + k * 3, top, 1, 5, '#2a2a2a'); }
    // batterie di botticelle: dalla più grande alla più piccola, su due ripiani
    const woods = ['#6e3e1e', '#7a4a24', '#5e3416', '#8a5a2e', '#6a3a1c'];
    for (const bx0 of [20, 250, 420, 640, 820]) {
      for (const row of [0, 1]) {
        const yb = row ? GY - 22 : GY - 2; let x = bx0;
        P(bx0 - 3, yb, 70, 2, '#5a3418'); P(bx0 - 3, yb, 70, 1, '#8a5a2e'); if (row) { P(bx0 - 2, yb + 2, 2, 20, '#4a2a14'); P(bx0 + 64, yb + 2, 2, 20, '#4a2a14'); }
        for (let k = 0; k < 5; k++) { const rr = [8, 7, 6, 5, 4][k]; x += rr; barrel(x, yb - rr, rr, woods[(k + row) % 5], ''); x += rr + 3; }
      }
    }
    // scaffale con le bottigliette di balsamico e damigiane
    for (const sx2 of [180, 580]) { P(sx2, GY - 30, 40, 2, '#6a4224'); for (let k = 0; k < 7; k++) { P(sx2 + 2 + k * 5, GY - 36, 3, 6, '#1a0c0a'); P(sx2 + 2 + k * 5, GY - 37, 3, 1, k % 3 ? '#c8a04a' : '#c0392b'); P(sx2 + 2 + k * 5, GY - 34, 3, 2, '#efe2c0'); } }
    for (const dx of [215, 610, 760]) { disc(dx, GY - 6, 5, '#3a6a3a'); P(dx - 1, GY - 13, 3, 3, '#3a6a3a'); for (let y = GY - 8; y < GY; y += 2) P(dx - 5, y, 10, 1, '#c8a050'); }
    // lampade appese alla volta
    for (const lx of [30, 330, 630, 930]) { P(lx, top + 2, 1, 10, '#1a1a1a'); P(lx - 2, top + 12, 5, 2, '#2a2a2a'); P(lx, top + 14, 1, 1, '#ffd98a'); }
  });
  Z.acetaiaFront = zoneStrip(700, L => {
    // una piccola visita guidata: la guida e tre visitatori
    for (const [x, sh] of [[120, '#7a1c22'], [134, '#2f6e8e'], [142, '#3c7a3a'], [150, '#e67e22']]) person(x, GY, sh, SKINS[x % 4], HAIRS[x % 5]);
    P(119, GY - 15, 1, 6, '#8a6a3a');
  });
  LOGO_SMALL = (() => { const [c, x] = mk(96, 90), ox = X; assegnaX(x); eventLogo(0, 0); assegnaX(ox); const [c2, x2] = mk(72, 68); x2.imageSmoothingEnabled = false; x2.drawImage(c, 0, 0, 96, 90, 0, 0, 72, 68); return c2; })();
  // --- Aula Magna di Medicina: platea a gradoni, tavolo dei relatori con i PC, maxi schermo con il logo ---
  Z.aulaBack = zoneStrip(1000, L => {
    const ct = GY - 172, cb = ct + 22;
    policlinico(L, ct);
    P(0, ct, L, GY - ct, '#e9e1d2');
    // soffitto in prospettiva: le travi convergono verso il centro della sala, con le file di luci
    P(0, ct, L, cb - ct, '#d8cfbe');
    for (let k = -12; k <= 12; k++) { const x0 = 500 + k * 46; for (let j = 0; j <= cb - ct; j++) { const u = j / 60; P(Math.round(x0 + (500 - x0) * u), ct + j, 1, 1, '#b8ad98'); } }
    for (const [y, w] of [[ct + 5, 1], [ct + 12, 1], [ct + 18, 1]]) for (let i = 0; i < L; i += 18) P(i + 4, y, 8 - (y - ct) / 5, w, '#fff3c4');
    P(0, cb, L, 2, '#b8ad98');
    // finestre alte sulla parete di fondo
    for (let i = 30; i < L; i += 140) { if (Math.abs(i + 30 - 500) < 90) continue; P(i, cb + 6, 60, 18, '#c8d8e0'); P(i, cb + 6, 60, 1, '#8a8270'); for (let k = 1; k < 4; k++) P(i + k * 15, cb + 6, 1, 18, '#8a8270'); }
    for (let i = 0; i < L; i += 4) P(i, GY - 110, 3, 110, (i >> 2) % 2 ? '#9a6a3e' : '#8a5c34'); P(0, GY - 112, L, 3, '#6e4628');
    // maxi schermo rettangolare, più basso, con il logo dell'evento
    const sx = 420, sy = cb + 2, sw = 160, sh = 90;
    P(sx - 3, sy - 3, sw + 6, sh + 6, '#1a1a1a'); screenPoster(sx, sy);
    P(sx + 20, ct, 2, sy - 4 - ct, '#3a3a3a'); P(sx + sw - 22, ct, 2, sy - 4 - ct, '#3a3a3a');
    // pedana e tavolo dei relatori
    P(330, GY - 26, 340, 26, '#5a3a22'); P(330, GY - 26, 340, 2, '#8a5a32');
    P(348, GY - 46, 304, 4, '#9a6a3e'); P(348, GY - 46, 304, 1, '#b8844e'); P(350, GY - 42, 300, 16, '#6e4628'); P(350, GY - 42, 300, 1, '#4a2e18');
    for (let i = 352; i < 648; i += 50) { P(i, GY - 40, 46, 12, '#7a4e2c'); P(i, GY - 40, 46, 1, '#8a5a34'); P(i + 45, GY - 40, 1, 12, '#4a2e18'); for (let q = 0; q < 3; q++) P(i + 4 + q * 14, GY - 36 + (q % 2) * 3, 9, 1, '#64401f'); }
    // gradoni della platea ai lati
    for (const [x0, x1] of [[0, 320], [680, 1000]]) for (let r = 0; r < 6; r++) {
      const yb = GY - 4 - r * 16; P(x0, yb, x1 - x0, 4, '#7a5a3a'); P(x0, yb, x1 - x0, 1, '#a07a50');
      for (let x = x0 + 4 + (r % 2) * 6; x < x1 - 8; x += 12) { P(x - 2, yb - 10, 9, 10, '#8a1c22'); const k = (x * 7 + r * 13) % 10; if (k < 8) audience(x, yb, k % 3 ? BLU : ROSSO_SCURO, HAIRS[(x + r) % 5], SKINS[(x + r * 3) % 4]); }
    }
  });
}
