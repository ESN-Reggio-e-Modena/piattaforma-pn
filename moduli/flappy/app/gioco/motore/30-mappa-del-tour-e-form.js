// Mappa del tour, miniature, forma del nome in classifica.

import { assegnaX, cv, GY, LANG, mk, P, rng, SUONI, text, textW, tr, W, X, ZONE_EN } from "./00-fondamenta.js";
import { F1_CARS } from "./01-veicoli-e-meteo.js";
import { FAR, RS, SKY } from "./03-sfondo-teatro-e-terreno.js";
import { drawAnchors, RSstep } from "./04-rasterizzazione-e-duomo.js";
import { ensureF1Cars } from "./09-museo-ferrari-auto-3d.js";
import { BIG_TRAINS } from "./10-stazione-e-circuito.js";
import {
  assegnaPERSP_VW, MAP_INFO, MAP_X, mapSelected, ROUTE, unlockedPlaces, ZONES,
} from "./20-musei-e-via-battisti.js";
import { GROUNDS } from "./21-luci-e-giorno-notte.js";
import { assegnaPressed, setState, st, state } from "./25-stato-e-regole.js";
import { dim, panel } from "./26-elementi-grafici.js";
import { INTRO } from "./27-schermate.js";
import {
  api, apriTermini, assegnaFormOpen, assegnaMe, assegnaPendingSave, caricaClassifica, consenso, controllaIscrizione,
  doSave, formOpen, ioFatto, me, pendingSave, salvaMe,
} from "./28-rete-e-notifiche.js";
import { drawPiantina, MAP_POS } from "./29-piantina.js";

// piantina pixelata (indicativa) di Modena: campagna, Secchia e Panaro, ferrovia, città, viali, centro storico,
// Via Emilia, parchi e la Ghirlandina. Disegnata una volta sola.
let PIANTINA = null;
function piantina() {
  if (PIANTINA) return PIANTINA;
  const MW = 160, MH = 172, OX = 10, OY = 48;
  const [c, x] = mk(MW, MH), keep = X; assegnaX(x);
  const r = rng(4101);
  const inPoly = (px, py, pts) => { let a = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) a = !a; } return a; };
  const L = (pts) => pts.map(([a, b]) => [a - OX, b - OY]);
  const ring = L([[54, 107], [69, 91], [110, 89], [130, 103], [129, 148], [104, 163], [66, 160], [49, 135]]);
  const town = L([[34, 92], [58, 70], [130, 68], [158, 84], [162, 150], [150, 192], [100, 196], [56, 186], [36, 160]]);
  // campagna a campi
  P(0, 0, MW, MH, '#a8c98a');
  for (let k = 0; k < 70; k++) { const fx = Math.floor(r() * MW), fy = Math.floor(r() * MH), fw = 8 + Math.floor(r() * 16), fh = 6 + Math.floor(r() * 12); P(fx, fy, fw, fh, ['#b6d396', '#9cbf7a', '#c2d89c', '#a0c47e'][k % 4]); }
  for (let k = 0; k < 400; k++) P(Math.floor(r() * MW), Math.floor(r() * MH), 1, 1, '#8fb46e');
  // città fuori dai viali, con le strade
  for (let yy = 0; yy < MH; yy++) for (let xx = 0; xx < MW; xx++) if (inPoly(xx, yy, town)) P(xx, yy, 1, 1, (xx % 7 === 0 || yy % 6 === 0) ? '#d8cbb2' : '#e8dcc6');
  // centro storico: tetti in cotto e vicoli
  for (let yy = 0; yy < MH; yy++) for (let xx = 0; xx < MW; xx++) if (inPoly(xx, yy, ring)) P(xx, yy, 1, 1, ((xx * 3 + yy * 5) % 11 === 0 || (xx + 2 * yy) % 13 === 0) ? '#f0d8b8' : ((xx ^ yy) % 5 === 0 ? '#c8835c' : '#d99a72'));
  // fiumi: Secchia a ovest, Panaro a est
  for (let yy = 0; yy < MH; yy++) { const a = Math.round(14 + Math.sin(yy / 13) * 3), b = Math.round(152 + Math.sin(yy / 11 + 1) * 3); P(a, yy, 3, 1, '#5aa8d8'); P(a + 1, yy, 1, 1, '#8ccaf0'); P(b, yy, 3, 1, '#5aa8d8'); P(b + 1, yy, 1, 1, '#8ccaf0'); }
  // ferrovia a nord con le traversine
  for (let xx = 0; xx < MW; xx++) { P(xx, 68 - OY - 1, 1, 3, xx % 3 ? '#8a7a6a' : '#5a4a3a'); P(xx, 68 - OY, 1, 1, '#c8c8c8'); }
  // viali alberati attorno al centro
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i], [x2, y2] = ring[(i + 1) % ring.length], n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
    for (let q = 0; q <= n; q++) { const px = Math.round(x1 + (x2 - x1) * q / n), py = Math.round(y1 + (y2 - y1) * q / n); P(px - 1, py - 1, 3, 3, '#f6f2e8'); if (q % 3 === 0) P(px + 1, py + 1, 1, 1, '#4f8f3a'); }
  }
  // Via Emilia, da ovest a est
  for (let xx = 0; xx < MW; xx++) { const yy = Math.round(108 + 0.244 * (xx + OX - 8)) - OY; P(xx, yy, 1, 2, '#fff6d8'); P(xx, yy + 2, 1, 1, '#c8b896'); }
  // parchi e giardini (con il laghetto)
  const park = (px, py, w, h, lake) => { P(px - OX, py - OY, w, h, '#5f9a48'); for (let k = 0; k < w * h / 6; k++) P(px - OX + Math.floor(r() * w), py - OY + Math.floor(r() * h), 1, 1, '#3f7a35'); if (lake) P(px - OX + Math.floor(w / 2) - 1, py - OY + Math.floor(h / 2), 3, 2, '#6ab8e0'); };
  park(105, 103, 12, 8, 1); park(41, 97, 10, 8, 0); park(22, 120, 17, 15, 1); park(144, 150, 14, 12, 1);
  // stadio, Ghirlandina e museo col tetto giallo
  P(127 - OX, 91 - OY, 9, 7, '#3c8a3a'); P(126 - OX, 90 - OY, 11, 1, '#e0e0e0'); P(126 - OX, 98 - OY, 11, 1, '#e0e0e0');
  P(87 - OX, 128 - OY, 2, 7, '#f4f0e6'); P(87 - OX, 127 - OY, 2, 1, '#c8c0b0'); P(88 - OX, 125 - OY, 1, 2, '#f4f0e6');
  P(107 - OX, 73 - OY, 8, 3, '#f5c20f');
  P(87 - OX, 70 - OY, 11, 4, '#b84a3a'); P(87 - OX, 70 - OY, 11, 1, '#e8e0d0'); P(91 - OX, 72 - OY, 3, 2, '#5a4a3a');   // stazione
  // frecce verso i luoghi fuori città: autodromo (Marzaglia) e acetaia
  P(2, 150 - OY - 3, 1, 7, '#3a2108'); P(3, 150 - OY - 2, 1, 5, '#3a2108'); P(4, 150 - OY - 1, 1, 3, '#3a2108');
  P(2, 198 - OY - 3, 1, 7, '#3a2108'); P(3, 198 - OY - 2, 1, 5, '#3a2108'); P(4, 198 - OY - 1, 1, 3, '#3a2108');
  // rosa dei venti
  P(MW - 10, 12, 1, 9, '#3a2108'); P(MW - 13, 16, 7, 1, '#3a2108'); text('N', MW - 9, 3, { c: '#3a2108', o: null });
  // cornice
  P(0, 0, MW, 1, '#5b351d'); P(0, MH - 1, MW, 1, '#5b351d'); P(0, 0, 1, MH, '#5b351d'); P(MW - 1, 0, 1, MH, '#5b351d');
  assegnaX(keep);
  PIANTINA = c; return c;
}
function mapNode(i) { const row = Math.floor(i / 8), col = i % 8, rev = row % 2; return [20 + (rev ? 7 - col : col) * 20, 62 + row * 29]; }
let THUMBS; let thumbBusy = null;
const ANIM_MINIATURA = new Set(['mef', 'maserati', 'circuito']);   // luoghi dove l'anteprima ha bisogno delle animazioni (auto e persone)
// Anteprima di un luogo: il pezzo della scena vera dove c'è il suo monumento, con tutti gli strati allineati come nel gioco
// (cielo, sfondo lontano, palazzi, terreno). Le scene si disegnano a fette mentre si vola: se non sono ancora pronte,
// qui si preparano un po' alla volta (una fetta ogni 16 ms, così la pagina resta fluida) e intanto compare «caricamento».
// In cache: la versione a colori (luogo scoperto) e quella in bianco e nero (luogo ancora da scoprire, ma riconoscibile).
const strisceDi = (k) => ZONES[k].layers.filter(l => !l.dyn).map(l => l.img || (l.imgs && (l.imgs[l.frames ? 0 : 1] || l.imgs[0]))).filter(Boolean);
export function mapThumb(k) {
  if (THUMBS.has(k)) return THUMBS.get(k);
  if (thumbBusy) return undefined;
  thumbBusy = k;
  const passo = () => {
    const da = strisceDi(k).find(st => st.lazy && !st.c);
    if (da) { try { RSstep(da); } catch (e) { thumbBusy = null; THUMBS.set(k, null); return; } setTimeout(passo, 16); return; }
    let t = null;
    try { const c = makeThumb(k); t = { c, g: grigio(c) }; } catch (e) { t = null; }
    THUMBS.set(k, t); if (THUMBS.size > 8) THUMBS.delete(THUMBS.keys().next().value);
    thumbBusy = null;
  };
  setTimeout(passo, 20);
  return undefined;
}
// la copia in bianco e nero, un po' più chiara: il luogo si riconosce ma si vede che è ancora da scoprire
function grigio(c) {
  const [g, x] = mk(c.width, c.height); x.drawImage(c, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const v = Math.round((a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11) * 0.8 + 40); a[i] = a[i + 1] = a[i + 2] = v; }
  x.putImageData(d, 0, 0); return g;
}
function makeThumb(k) {
  // si fotografa un riquadro di 461 x 284 pixel della scena (dal cielo al marciapiede) e lo si rimpicciolisce a 312 x 192
  const z = ZONES[k], TW = 312, TH = 192, AL = 270, GH = 14, SW = Math.round((AL + GH) * TW / TH), top = GY - AL - ({ rotonda: 22 }[k] || 0);
  const [big, x] = mk(SW, AL + GH), keep = X;
  assegnaX(x);
  try {
    x.drawImage(SKY, 0, top, W, AL, 0, 0, SW, AL);
    const main = z.layers.find(l => l.main) || z.layers[0], mst = RS(main.img || (main.imgs && (main.imgs[1] || main.imgs[0])));
    const LM = mst ? mst.width : SW, sxM = Math.max(0, Math.min(LM - SW, Math.round((MAP_X[k] ?? 0.5) * LM - SW / 2)));
    const pezzo = (src, sx) => {   // gli strati si ripetono: se il riquadro scavalca la fine, si riprende dall'inizio
      const L = src.width; let s0 = ((Math.round(sx) % L) + L) % L, dx = 0;
      while (dx < SW) { const w = Math.min(SW - dx, L - s0); x.drawImage(src, s0, top, w, AL, dx, 0, w, AL); dx += w; s0 = 0; }
    };
    if (z.far) pezzo(RS(FAR), sxM * 0.12 / (main.p || 1));
    for (const l of z.layers) {
      if (l.dyn === 'train' && BIG_TRAINS && BIG_TRAINS[0]) {   // in stazione un treno fermo al binario, dietro la pensilina
        const tr = BIG_TRAINS[0].img; x.drawImage(tr, Math.round((SW - tr.width) / 2), GY - 52 - top); continue;
      }
      if (l.dyn) continue;
      const st = l.img || (l.imgs && (l.imgs[l.frames ? 0 : 1] || l.imgs[0]));
      const src = RS(st); if (!src) continue;
      const sx = l === main ? sxM : sxM * l.p / (main.p || 1);
      pezzo(src, sx);
      if (st && st.anchors) drawAnchors(st, -sx, -top, 3);
      if (l.hi) { x.save(); x.translate(0, -top); l.hi(sx, 1, null, x, SW); x.restore(); }
      if (l.persp && l.anim) { x.save(); x.translate(0, -top); assegnaPERSP_VW(SW); try { l.anim(sx); } finally { assegnaPERSP_VW(0); } x.restore(); }
      // dentro i musei e le fabbriche le auto e le persone sono animate: per l'anteprima si disegnano a pezzi larghi quanto lo schermo
      // del gioco (le animazioni disegnano solo lì), senza suoni (lo scatto dei fotografi tace)
      else if (l.anim && ANIM_MINIATURA.has(k)) {
        const scatto = SUONI.scatto; SUONI.scatto = () => {};
        try { for (let o = 0; o < SW; o += W) { x.save(); x.translate(o, -top); x.beginPath(); x.rect(0, 0, W, GY + 40); x.clip(); try { l.anim(sx + o); } catch (e) {} x.restore(); } }
        finally { SUONI.scatto = scatto; }
      }
    }
    const gt = GROUNDS[z.ground]; if (gt) for (let xx = 0; xx < SW; xx += gt.width) x.drawImage(gt, 0, 0, gt.width, GH, xx, AL, gt.width, GH);
    if (z.race) {   // all'autodromo le monoposto in pista, sulle due corsie
      try { ensureF1Cars(); } catch (e) {}
      F1_CARS.slice(0, 3).forEach((t, i) => { const im = t.frames ? t.frames[0] : t.img, yb = i % 2 ? GY + 1 : GY - 2; x.drawImage(im, Math.round(40 + i * (SW - 80) / 3), yb - im.height - top); });
    }
  } finally { assegnaX(keep); }
  const [c, cx] = mk(TW, TH); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high'; cx.drawImage(big, 0, 0, TW, TH);
  return c;
}
function lockIcon(cx, cy) { P(cx - 5, cy - 1, 11, 9, '#e7c17a'); P(cx - 4, cy, 9, 7, '#c9a056'); P(cx - 3, cy - 7, 2, 6, '#e7c17a'); P(cx + 2, cy - 7, 2, 6, '#e7c17a'); P(cx - 2, cy - 8, 5, 2, '#e7c17a'); P(cx, cy + 2, 1, 3, '#5b351d'); }
function mapName(k) { return LANG === 'it' ? ZONES[k].name : (ZONE_EN[k] || ZONES[k].name); }
export function drawTourMap() {
  dim(0.42);
  text(tr('MAPPA DEL TOUR', 'TOUR MAP'), W / 2, 10, { s: 2, c: '#ffe14d', c2: '#f5a91d' });
  panel(6, 30, 168, 234);
  const sbloccati = ROUTE.filter(k => unlockedPlaces.has(k)).length;
  if (mapSelected < 0) {
    text(tr('LUOGHI SCOPERTI ', 'PLACES FOUND ') + sbloccati + '/' + ROUTE.length, W / 2, 38, { c: '#7a4a14', o: null });
    drawPiantina();
    text(tr('TRASCINA E INGRANDISCI', 'DRAG AND ZOOM'), W / 2, 228, { c: '#8f3e1d', o: null });
    text(tr('TOCCA UN PUNTINO', 'TAP A DOT TO OPEN IT'), W / 2, 239, { c: '#8f3e1d', o: null });
    return;
  }
  const k = ROUTE[mapSelected], ok = unlockedPlaces.has(k);
  text((mapSelected + 1) + '/' + ROUTE.length, 12, 37, { c: '#7a4a14', o: null, a: 'l' });
  text(ok ? tr('SCOPERTO', 'FOUND') : tr('DA SCOPRIRE', 'LOCKED'), 168, 37, { c: ok ? '#267a38' : '#8a5a3a', o: null, a: 'r' });
  // nome (anche su due righe)
  const nome = ok ? mapName(k) : '???';
  const righe = []; let riga = '';
  for (const w of nome.split(' ')) { const t = riga ? riga + ' ' + w : w; if (textW(t, 1, false) > 154 && riga) { righe.push(riga); riga = w; } else riga = t; }
  righe.push(riga);
  righe.slice(0, 2).forEach((r, i) => text(r, W / 2, (righe.length > 1 ? 47 : 52) + i * 10, { c: '#8f3e1d', o: null }));
  // anteprima
  const PX = 12, PY = 66, PW = 156, PH = 96;
  P(PX - 2, PY - 2, PW + 4, PH + 4, '#5b351d');
  const th = mapThumb(k);
  if (th) {
    X.drawImage(ok ? th.c : th.g, PX, PY, PW, PH);
    if (!ok) { P(PX + PW - 20, PY + 4, 16, 16, 'rgba(38,30,52,0.75)'); lockIcon(PX + PW - 12, PY + 13); }
  } else { P(PX, PY, PW, PH, '#2e3192'); text(tr('CARICAMENTO...', 'LOADING...'), W / 2, PY + PH / 2 - 3, { c: '#ffffff', o: null }); }
  // descrizione
  const info = MAP_INFO[k] || ['', ''];
  const desc = ok ? info[LANG === 'it' ? 0 : 1] : tr('Questo luogo è ancora da scoprire: continua il tour del canarino per sbloccarlo e leggere la sua storia.', "This place is still locked: keep flying the canary's tour to unlock it and read its story.");
  wrapText(desc, 12, 172, 156, 10, { c: '#4a321e', o: null, a: 'l' }, 258);
}
function wrapText(str, x, y, maxW, lineH, style, maxY = 248) { const words = String(str).split(' '); let line = '', yy = y; for (const w of words) { const test = line ? line + ' ' + w : w; if (textW(test, 1, false) > maxW && line) { if (yy < maxY) text(line, x, yy, style); yy += lineH; line = w; } else line = test; } if (line && yy < maxY) text(line, x, yy, style); return yy; }

// Accesso alla classifica: occorrono un'email autorizzata e un nome non offensivo.
let velo, modulo;
let fEmail, fNome, fNomeB, fNomeH, fNuovoL, fNuovoH, fNo, fIntro1, fIntro2, fEmailL;
let fMsg, fSi;
let fNomeL, fNuovo, fNuovoB, fCambia;
let fEmailB, fTitolo, fIntro;
let modoNome = false;
const errTesto = (k) => (LANG === 'en' ? ERRORI_EN : ERRORI)[k];
function aggiornaLinguaForm() {
  fIntro1.textContent = tr(
    'Durante i tre giorni di Un aMoRe di PN il gioco sarà attivo e registrerà i punteggi in classifica. Al termine dei tre giorni, i primi tre classificati riceveranno un premio.',
    'During the three days of Un aMoRe di PN the game will be active and record scores on the leaderboard. At the end of the three days, the top three players will win a prize.'
  );
  fIntro2.textContent = tr('Scegli il nome che apparirà in classifica.', 'Choose the name that will appear on the leaderboard.');
  fEmailL.textContent = tr('Email registrata', 'Registered email');
  fNomeL.textContent = tr('Nome in classifica', 'Leaderboard name');
  fNomeH.textContent = tr('Da 3 a 12 caratteri. Niente parolacce o parole offensive.', '3 to 12 characters. No profanity or offensive words.');
  fNuovoL.textContent = tr('Nuovo nome', 'New name');
  fNuovoH.textContent = tr('Il nuovo nome sostituisce quello attuale in classifica, con il tuo record.', 'The new name replaces your current leaderboard name while keeping your best score.');
  fNo.textContent = tr('Annulla', 'Cancel');
}
function impostaModoNome(on) {
  modoNome = on;
  aggiornaLinguaForm();
  fNuovoB.hidden = !on;
  fNomeB.hidden = on;
  fEmailB.hidden = true;
  fIntro.forEach(p => p.hidden = on);
  fCambia.textContent = tr('Vuoi cambiare il nome in classifica?', 'Want to change your leaderboard name?');
  fCambia.hidden = on || !me.nome;
  fTitolo.textContent = on ? tr('Cambia nome in classifica', 'Change leaderboard name') : 'Un aMoRe di PN · Flappy Canary';
  fSi.textContent = on ? tr('Cambia nome', 'Change name') : tr('Entra', 'Enter');
  fSi.disabled = false;
  fMsg.textContent = ''; fMsg.className = 'fc-msg';
}
export function apriCambioNome() {
  if (!consenso) { apriTermini(apriCambioNome); return; }
  apriForm(); if (!formOpen) return;
  impostaModoNome(true); fNuovo.value = '';
  setTimeout(() => { try { fNuovo.focus(); } catch (e) {} }, 60);
}
async function inviaCambioNome() {
  const nuovo = fNuovo.value.trim().replace(/\s+/g, ' ');
  if (nuovo.length < 3 || nuovo.length > 12) { fMsg.textContent = errTesto('nome-non-valido'); fNuovo.focus(); return; }
  fSi.disabled = true; fMsg.className = 'fc-msg ok'; fMsg.textContent = tr('Cambio il nome...', 'Changing name...');
  const x = await api('cambia-nome', { nuovo });
  fSi.disabled = false;
  if (x.status === 200 && x.d.ok) {
    assegnaMe({ token: x.d.token || me.token, nome: x.d.nome, best: Math.max(me.best || 0, x.d.best || 0) }); salvaMe();
    fMsg.className = 'fc-msg ok'; fMsg.textContent = tr('Fatto! In classifica ora sei ', 'Done! You are now ') + x.d.nome + '.';
    fNome.value = x.d.nome; fNuovo.value = ''; caricaClassifica && caricaClassifica();
    setTimeout(() => { if (formOpen && modoNome) { impostaModoNome(false); chiudiForm(); } }, 1400);
    return;
  }
  fMsg.className = 'fc-msg';
  fMsg.textContent = errTesto(x.d.errore) || (x.status === 0 ? errTesto('rete') : errTesto('altro'));
}

const ERRORI = {
  'nome-attuale-errato': 'Il nome attuale non è quello registrato con questo account.',
  'email-non-iscritta': 'Questa email non è ancora iscritta: entra prima con il tuo nome.',
  'termini-non-accettati': 'Per giocare devi accettare i termini e condizioni.',
  'email-non-valida': 'Inserisci un indirizzo email valido.',
  'email-non-autorizzata': 'Questa email non risulta registrata tra quelle autorizzate. Contatta gli organizzatori.',
  'email-gia-associata': 'Questa email è già associata a un altro nome. Usa il nome scelto in precedenza.',
  'registrazione-in-corso': 'Registrazione in corso: riprova tra qualche secondo.',
  'nome-non-valido': 'Il nome deve avere da 3 a 12 caratteri.',
  'nome-vietato': 'Questo nome non è ammesso: scegli un nome diverso.',
  'nome-preso': 'Questo nome è già utilizzato: scegline un altro.',
  'bloccato': 'Questo nome non può partecipare alla classifica.',
  'gioco-disattivato': 'Il gioco è temporaneamente disattivato.',
  'gioco-in-pausa': 'Il gioco è in un periodo di pausa.',
  'rete': 'Nessuna connessione: riprova tra poco.',
  'altro': 'Qualcosa non ha funzionato: riprova tra poco.'
};
const ERRORI_EN = {
  'nome-attuale-errato': 'The current name does not match this account.',
  'email-non-iscritta': 'This email is not registered yet: enter with your name first.',
  'termini-non-accettati': 'To play you must accept the terms and conditions.',
  'email-non-valida': 'Please enter a valid email address.',
  'email-non-autorizzata': 'This email is not in the authorized list. Contact the organizers.',
  'email-gia-associata': 'This email is already linked to another name. Use your previous name.',
  'registrazione-in-corso': 'Registration in progress: try again in a few seconds.',
  'nome-non-valido': 'The name must be between 3 and 12 characters.',
  'nome-vietato': 'This name is not allowed: please choose a different one.',
  'nome-preso': 'This name is already taken: please choose another one.',
  'bloccato': 'This name cannot appear on the leaderboard.',
  'gioco-disattivato': 'The game is temporarily disabled.',
  'gioco-in-pausa': 'The game is paused right now.',
  'rete': 'No connection: try again soon.',
  'altro': 'Something went wrong: please try again.'
};
export function apriForm() {
  if (state === 'over' && st <= 0.6) return;
  if (!consenso) { apriTermini(apriForm); return; }
  assegnaFormOpen(true); assegnaPressed(null); impostaModoNome(false); velo.hidden = false;
  setTimeout(() => { try { fNome.focus(); } catch (e) {} }, 60);
}
function chiudiForm() {
  if (modoNome) impostaModoNome(false);
  assegnaFormOpen(false); velo.hidden = true;
  try { document.activeElement && document.activeElement.blur(); cv.focus({ preventScroll: true }); } catch (e) {}
}

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaMappaDelTourEForm() {
  THUMBS = new Map();
  velo = document.getElementById('fc-velo'),
  modulo = document.getElementById('fc-form');
  fEmail = document.getElementById('fc-email'),
  fEmailL = document.querySelector('label[for="fc-email"]'),
  fNome = document.getElementById('fc-nome');
  fNomeB = document.getElementById('fc-nome-blocco');
  fNomeH = document.getElementById('fc-nome-h');
  fMsg = document.getElementById('fc-msg'),
  fSi = document.getElementById('fc-si');
  fNo = document.getElementById('fc-no');
  fNomeL = document.getElementById('fc-nome-l'),
  fNuovo = document.getElementById('fc-nuovo'),
  fNuovoB = document.getElementById('fc-nuovo-blocco'),
  fNuovoL = document.getElementById('fc-nuovo-l'),
  fNuovoH = document.getElementById('fc-nuovo-h'),
  fCambia = document.getElementById('fc-cambia');
  fEmailB = document.getElementById('fc-email-blocco'),
  fTitolo = document.querySelector('#fc-form h2'),
  fIntro1 = document.getElementById('fc-intro-1'),
  fIntro2 = document.getElementById('fc-intro-2'),
  fIntro = document.querySelectorAll('#fc-form .fc-intro');
  // Da telefono la tastiera copre metà schermo: le finestre (modulo, termini, installa) si adattano alla parte che resta visibile
  // e il campo in cui si scrive viene portato in vista
  const vv = window.visualViewport;
  const adattaFinestre = () => {
    document.querySelectorAll('.fc-velo').forEach(v => {
      if (!vv || v.hidden) return;
      v.style.top = Math.round(vv.offsetTop) + 'px'; v.style.height = Math.round(vv.height) + 'px'; v.style.bottom = 'auto';
    });
  };
  if (vv) { vv.addEventListener('resize', adattaFinestre); vv.addEventListener('scroll', adattaFinestre); }
  document.addEventListener('focusin', e => {
    const campo = e.target; if (!(campo instanceof HTMLElement) || !campo.closest('.fc-velo') || !/^(INPUT|TEXTAREA|SELECT)$/.test(campo.tagName)) return;
    adattaFinestre();
    [120, 400].forEach(ms => setTimeout(() => { adattaFinestre(); try { campo.scrollIntoView({ block: 'center' }); } catch (er) {} }, ms));
  });
  fCambia.addEventListener('click', () => { impostaModoNome(!modoNome); setTimeout(() => { try { (modoNome ? fNuovo : fNome).focus(); } catch (e) {} }, 40); });
  fNo.addEventListener('click', chiudiForm);
  velo.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') chiudiForm(); });
  velo.addEventListener('pointerdown', e => { if (e.target === velo) chiudiForm(); });
  modulo.addEventListener('submit', async e => {
    e.preventDefault(); if (fSi.disabled) return;
    if (modoNome) { await inviaCambioNome(); return; }
    const nome = fNome.value.trim().replace(/\s+/g, ' ');
    if (nome.length < 3 || nome.length > 12) { fMsg.textContent = errTesto('nome-non-valido'); fNome.focus(); return; }
    fSi.disabled = true; fMsg.className = 'fc-msg ok'; fMsg.textContent = tr('Registrazione...', 'Registering...');
    if (!consenso) { apriTermini(apriForm); fSi.disabled = false; return; }
    const x = await api('iscrizione', { nome });
    if (x.status === 200 && x.d.ok) {
      assegnaMe({ token: x.d.token || FC.uid, nome: x.d.nome, best: x.d.best || 0 }); salvaMe();
      if (pendingSave) { const j = pendingSave; assegnaPendingSave(null); doSave(j); }
      fSi.disabled = false;
      assegnaFormOpen(false); velo.hidden = true;
      try { document.activeElement && document.activeElement.blur(); cv.focus({ preventScroll: true }); } catch (e) {}
      setState('menu'); return;
    }
    fSi.disabled = false; fMsg.className = 'fc-msg';
    fMsg.textContent = errTesto(x.d.errore) || (x.status === 0 ? errTesto('rete') : errTesto('altro'));
    fNome.focus();
  });
  { const aspetta = setInterval(() => { if (!INTRO.fatto || !ioFatto) return; clearInterval(aspetta); const dopo = () => { if ((!me.token || !me.nome) && !formOpen) apriForm(); }; if (!consenso && !formOpen) apriTermini(dopo); else if (!formOpen) dopo(); }, 120); }
  if (me.token) controllaIscrizione();   // il modulo d'accesso e i termini arrivano dopo la schermata iniziale   // il modulo d'accesso arriva dopo la schermata iniziale
}
