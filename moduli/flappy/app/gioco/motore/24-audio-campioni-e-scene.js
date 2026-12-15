// Audio: campioni veri (clacson, brusio, folla) e suoni delle scene (treni, plenaria, coffee break, veicoli).

import { BALLO, P, SUONI, W } from "./00-fondamenta.js";
import { ROUTE, ZONES } from "./20-musei-e-via-battisti.js";
import { routeIdx, zone } from "./21-luci-e-giorno-notte.js";
import { BLU, HAIRS, ROSSO_SCURO, SKINS } from "./15-acetaia.js";
import {
  AC, AMB, AMB_EVENTI, AMB_LETTI, AMB_PROFILI, AMB_PROGRAMMA, ambienteOn, ambSoffio, ambTono, MASTER, muted, volAmb,
} from "./23-audio-base.js";
import { state } from "./25-stato-e-regole.js";

// ---------------------------------------------------------------------
// Suoni veri (file in public/gioco/audio): clacson, ambulanza, vespa, moto (ognuna col suo suono), campanello e fruscio delle bici, base techno del coffee break,
// brusio della plenaria. Passano tutti dall'ambiente (AMB.bus): seguono volume, muto e pausa. Se un file non è ancora caricato (o non si
// carica) chi li chiama ripiega sui suoni sintetizzati.
// ---------------------------------------------------------------------
const CAMP = {
  clacson1: 'clacson1.mp3', clacson2: 'clacson2.mp3', clacson3: 'clacson3.mp3', ambulanza: 'ambulanza.mp3', vespa: 'vespa.mp3',
  campanello: 'campanello.mp3', bici: 'bici.mp3', cassa: 'cassa.mp3', folla: 'folla.mp3', voci: 'voci.mp3',
  treno: 'treno.mp3', cane: 'cane.mp3', officina: 'officina.mp3', uccelli: 'uccelli.mp3', citta: 'citta.mp3', stradaVoci: 'strada-voci.mp3', discoteca: 'discoteca.mp3', traffico: 'traffico.mp3', annuncio: 'annuncio.mp3', coro: 'coro.mp3', reggaeton: 'reggaeton.mp3', brindisino: 'brindisino.mp3',
  mercato: 'mercato.mp3', marciaMil: 'marcia-militare.mp3', orchestra: 'orchestra.mp3', moto: 'moto.mp3', partenza: 'partenza.mp3', stadio: 'stadio.mp3', campane: 'campane.mp3', scatto: 'scatto.mp3', lirica: 'lirica.mp3'
};
const CAMP_BUF = {}, CAMP_CARICA = {}, CAMP_CODA = [];
let campInCorso = 0, campReq = null;
function pumpCampCoda() {
  while (campInCorso < 1 && CAMP_CODA.length && AC) {
    const nome = CAMP_CODA.shift();
    if (CAMP_BUF[nome] || CAMP_CARICA[nome] !== 'coda') continue;
    if (!PERSIST_CAMP.has(nome) && campReq && !campReq.has(nome)) { delete CAMP_CARICA[nome]; continue; }
    campInCorso++;
    CAMP_CARICA[nome] = fetch('/gioco/audio/' + CAMP[nome] + '?v=1')
      .then(r => { if (!r.ok) throw new Error('file'); return r.arrayBuffer(); })
      .then(b => new Promise((ok, ko) => AC.decodeAudioData(b, ok, ko)))
      .then(b => { CAMP_BUF[nome] = b; })
      .catch(() => { setTimeout(() => { CAMP_CARICA[nome] = null; }, 20000); })
      .finally(() => { campInCorso--; pumpCampCoda(); });
  }
}
function campCarica(nome) {
  if (!AC || !CAMP[nome] || CAMP_BUF[nome] || CAMP_CARICA[nome]) return;
  CAMP_CARICA[nome] = 'coda';
  CAMP_CODA.push(nome);
  pumpCampCoda();
}
const PERSIST_CAMP = new Set([
  'clacson1', 'clacson2', 'clacson3', 'vespa', 'moto', 'campanello',
  'bici', 'cane', 'scatto', 'ambulanza', 'treno',
]);
function aggiungiCampZona(set, z) {
  const prof = AMB_PROFILI[z] || 'strada', meta = ZONES[z];
  (CAMP_LETTI[prof] || []).forEach(v => set.add(v[0]));
  if (prof === 'stazione') { set.add('annuncio'); set.add('treno'); set.add('folla'); set.add('voci'); }
  if (prof === 'plenaria') { set.add('folla'); set.add('voci'); }
  if (prof === 'techno') { set.add('cassa'); set.add('discoteca'); }
  if (z === 'canalino' || z === 'gallucci') set.add('reggaeton');
  if (z === 'novisad' || z === 'osteria') set.add('brindisino');   // pronto prima che arrivi il gruppo del brindisi (all'osteria del venerdì)
  if (meta && meta.race) set.add('partenza');
  if (meta && (meta.cars || meta.race)) ['clacson1', 'clacson2', 'clacson3', 'vespa', 'moto', 'ambulanza'].forEach(n => set.add(n));
  if (meta && meta.bikes) { set.add('campanello'); set.add('bici'); }
  if (meta && meta.out >= 1) { set.add('cane'); set.add('scatto'); }
}
function campRichiesti() {
  const ora = performance.now(), req = new Set();
  const ri = routeIdx >= 0 ? routeIdx : ROUTE.indexOf(zone), L = ROUTE.length;
  aggiungiCampZona(req, zone);
  if (ri >= 0 && L) aggiungiCampZona(req, ROUTE[(ri + 1) % L]);
  if (ora - BALLO.techno < 3000) req.add(zone === 'club212' ? 'discoteca' : 'cassa');
  if (ora - BALLO.reggaeton < 3000) req.add('reggaeton');
  if (ora - BALLO.brindisi < 3000) req.add('brindisino');
  return req;
}
// un pezzo di un file: da «inizio» per «durata» secondi, con dissolvenza breve in entrata e in uscita
function campSuona(nome, { inizio = 0, durata = 0, vol = 1, dest = null, ritardo = 0, fade = 0.05, rate = 1, fadeOut = fade } = {}) {
  const b = CAMP_BUF[nome];
  if (!b || !AC || !AMB.bus) return false;
  const d = Math.min(durata || b.duration - inizio, b.duration - inizio), t = AC.currentTime + ritardo, s = AC.createBufferSource(), g = AC.createGain();
  s.buffer = b; s.playbackRate.value = rate; const f = Math.min(fade, d / 3), fo = Math.min(fadeOut, d / 2);   // fo: dissolvenza in uscita, a parte (può essere più lunga di quella in entrata)
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + f); g.gain.setValueAtTime(vol, t + d / rate - fo); g.gain.linearRampToValueAtTime(0.0001, t + d / rate);
  s.connect(g); g.connect(dest || AMB.bus); s.start(t, inizio, d); s.stop(t + d / rate + 0.05);
  return true;
}
const HORNS = [['clacson1', 1.25, 0.9], ['clacson2', 0.55, 0.9], ['clacson3', 0.65, 0.4]];   // [file, durata utile, volume]
function clacsonSample(dest, ritardo = 0, forza = 1) {
  const h = HORNS[Math.floor(Math.random() * HORNS.length)];
  return campSuona(h[0], { durata: h[1], vol: h[2] * forza, dest, ritardo, fade: 0.03 });
}
// letti di campioni (brusio, traffico, uccelli, officina, base musicale): partono e si fermano da soli secondo il luogo, con dissolvenza lunga.
// [file, inizio, fine (0 = tutto il file), volume, dissolvenza incrociata in s (0 = ripetizione secca, per la musica a tempo)]
const CAMP_LETTI = {
  plenaria: [['folla', 5, 85, 2.2, 0], ['voci', 8, 60, 1.3, 0]],   // volume dimezzato (era troppo forte)
  mercato: [['mercato', 0, 0, 2.5, 3]],             // Mercato Albinelli e Piazza XX Settembre: solo il brusio del mercato, niente traffico
  militare: [['marciaMil', 0, 0, 0.55, 1.5]],       // dentro l'Accademia Militare (Cortile d'Onore): la marcia dei cadetti. Fuori (Piazza Roma) suona come le altre piazze
  orchestra: [['orchestra', 0, 0, 1.6, 3]],         // Teatro Storchi: l'orchestra che si accorda
  lirica: [['lirica', 0, 0, 3.2, 3]],               // dentro il Teatro Pavarotti: la lirica (O mio babbino caro)
  soloCampane: [['campane', 0, 0, 3.2, 1.5]],     // facciata del Duomo e Piazza Grande: le campane della Ghirlandina (registrazione)
  stadio: [['stadio', 0, 0, 0.4, 3]],             // Stadio Braglia: il tifo della curva (registrazione)
  coro: [['coro', 0, 0, 1.2, 4]],                 // dentro il Duomo: il coro (registrazione), con dissolvenza incrociata
  officina: [['officina', 0, 0, 6, 2.5]],         // dentro la Maserati
  parco: [['uccelli', 0, 0, 5, 2.5]],
  strada: [['citta', 0, 0, 2.2, 3], ['stradaVoci', 0, 0, 5, 3]],   // traffico e voci dei passanti
  citta: [['citta', 0, 0, 1.4, 3]],
  viuzza: [['traffico', 0, 0, 1.8, 3], ['stradaVoci', 0, 0, 4, 3]],      // Piazza della Pomposa: strada stretta, qualche macchina lontana e passanti
  pedonale: [['traffico', 0, 0, 0.6, 3], ['stradaVoci', 0, 0, 6, 3]]       // Via Gallucci: pedonale, non è trafficata: quasi solo voci
};
// la chiave dei letti: il profilo del luogo. La musica da ballo non passa di qui: segue i ballerini che si vedono (BALLO)
const campChiave = () => AMB.profilo;
// un letto che si ripete senza stacchi: ogni pezzo parte prima che finisca il precedente e le due code si fondono
function campLoop(nome, a, z, vol, xf, fi = 1.8) {
  const b = CAMP_BUF[nome], fine = Math.min(z || b.duration, b.duration), dur = fine - a, t = AC.currentTime;
  const m = AC.createGain(); if (fi > 0.02) { m.gain.setValueAtTime(0.0001, t); m.gain.linearRampToValueAtTime(vol, t + fi); } else m.gain.setValueAtTime(vol, t); m.connect(AMB.bus);   // fi piccolo: entra subito a pieno volume
  const fonti = []; let attivo = true, prossimo = t;
  const pezzo = (t0, off) => {
    const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b;
    if (!xf) { s.loop = true; if (z) { s.loopStart = a; s.loopEnd = fine; } s.connect(g); g.connect(m); s.start(t0, off); fonti.push(s); return Infinity; }
    const d = dur - (off - a);
    g.gain.setValueAtTime(off > a ? 1 : 0.0001, t0); if (off <= a) g.gain.linearRampToValueAtTime(1, t0 + xf);
    g.gain.setValueAtTime(1, t0 + d - xf); g.gain.linearRampToValueAtTime(0.0001, t0 + d);
    s.connect(g); g.connect(m); s.start(t0, off, d); s.stop(t0 + d + 0.05); fonti.push(s);
    return t0 + d - xf;
  };
  prossimo = pezzo(t, nome === 'brindisino' ? a : a + (xf ? Math.random() * Math.max(0, dur - 3 * xf) : (z ? Math.random() * Math.max(0, dur - 5) : 0)));
  const timer = xf ? setInterval(() => { if (attivo && prossimo < AC.currentTime + 1.2) prossimo = pezzo(prossimo, a); }, 400) : 0;
  return { g: m, vol, t0: t, dur: b.duration, stop() { attivo = false; clearInterval(timer); fonti.forEach(f => { try { f.stop(); } catch (e) {} }); } };
}
// Il brindisino va a tempo con la base del club: la canzone è a circa 140 battiti al minuto (la prima battuta a 0,25 s), la base a 123 (16 battute
// in tutto il file, la prima a 0,03 s). La canzone si rallenta (~12%) fino a far coincidere le battute e parte esattamente su un inizio di
// battuta della base; poi si ripete ogni 10 battute (40 colpi: quasi tutta la canzone, senza dissolvenze): i colpi restano a tempo.
const BRINDISINO = { bpm: 140.25, fase: 0.25, battute: 40 };
function brindisinoATempo(base, vol, fi) {
  const b = CAMP_BUF.brindisino, pd = base.dur / 16, per = 60 / BRINDISINO.bpm, r = per / pd, t = AC.currentTime;
  // parte sul primo colpo utile della base (al massimo mezzo secondo di attesa), non più sull'inizio della battuta successiva
  const f0 = base.t0 + 0.03, k = Math.ceil((t + BRINDISINO.fase / r - f0) / pd), avvio = f0 + k * pd - BRINDISINO.fase / r;
  const m = AC.createGain(), s = AC.createBufferSource();
  m.gain.setValueAtTime(vol, t); m.connect(AMB.bus);   // niente dissolvenza: la canzone entra subito, a pieno volume
  s.buffer = b; s.playbackRate.value = r; s.loop = true; s.loopStart = BRINDISINO.fase; s.loopEnd = Math.min(b.duration, BRINDISINO.fase + BRINDISINO.battute * per);
  s.connect(m); s.start(Math.max(t, avvio), 0);
  return { g: m, vol, stop() { try { s.stop(); } catch (e) {} } };
}
const campAttivi = {};
let ultimoScatto = -1e9;


// una sillaba di voce: onda a dente di sega (la voce) filtrata su una formante, ogni sillaba con la sua
function ambSillaba(f, fc, dur, vol, ritardo = 0) {
  if (!AC || !AMB.bus) return;
  const t = AC.currentTime + ritardo, o = AC.createOscillator(), fl = AC.createBiquadFilter(), g = AC.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.06, t); o.frequency.linearRampToValueAtTime(f * 0.94, t + dur);
  fl.type = 'bandpass'; fl.frequency.value = fc; fl.Q.value = 2.2;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(fl); fl.connect(g); g.connect(AMB.bus); o.start(t); o.stop(t + dur + 0.05);
}
// un battito di mani (scoppio brevissimo di rumore)
function ambClap(ritardo, vol) {
  if (!AC || !AMB.bus || !AMB.rumore) return;
  const t = AC.currentTime + ritardo, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), secco = Math.random() < 0.6;
  s.buffer = AMB.rumore; f.type = 'bandpass'; f.frequency.value = secco ? 1800 + Math.random() * 2400 : 800 + Math.random() * 900; f.Q.value = 0.6 + Math.random() * 1.2;
  const dur = secco ? 0.018 + Math.random() * 0.02 : 0.035 + Math.random() * 0.03;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(AMB.bus); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
}

// clacson del treno: due note a distanza di terza, piene (dente di sega filtrata), un lungo «tuuu» a cui a volte ne segue uno breve
const TRENO_CORNI = [[0.7, 3.1], [7.4, 3.4]];   // [inizio, durata] dei due colpi di corno nel file treno.mp3
function trenoClacson(dest, ritardo = 0, forza = 1) {
  if (!AC || !AMB.bus) return;
  const c = TRENO_CORNI[Math.floor(Math.random() * TRENO_CORNI.length)];
  if (campSuona('treno', { inizio: c[0], durata: c[1], vol: 0.55 * forza, dest, ritardo, fade: 0.25 })) return;   // il corno vero del treno
  const colpi = Math.random() < 0.6 ? [[0, 1.1], [1.4, 0.45]] : [[0, 0.8]], base = 330 + Math.random() * 40;
  colpi.forEach(([r, dur]) => {
    const t = AC.currentTime + ritardo + r, fl = AC.createBiquadFilter(), g = AC.createGain(), vol = 0.05 * forza;
    fl.type = 'lowpass'; fl.frequency.value = 1500; fl.Q.value = 1.2;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.06); g.gain.setValueAtTime(vol, t + dur - 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    [1, 1.26, 1.5].forEach((m, i) => { const o = AC.createOscillator(); o.type = i === 2 ? 'square' : 'sawtooth'; o.frequency.setValueAtTime(base * m * 1.03, t); o.frequency.linearRampToValueAtTime(base * m, t + 0.1); o.connect(fl); o.start(t); o.stop(t + dur + 0.05); });
    fl.connect(g); g.connect(dest || AMB.bus);
  });
}
const suonoLato = () => (Math.random() < 0.5 ? 1 : -1);

// il treno in stazione: rombo che passa da un lato all'altro, colpi dei giunti sui binari, a volte un colpo di fischio
export function treniSuono(tr) {
  if (!AC || !AMB.bus || !AMB.acceso || AMB.profilo !== 'stazione') return;
  const dur = Math.min(12, Math.max(2.5, (W + tr.k.img.width) / (tr.v * 60))), t = AC.currentTime, p = AC.createStereoPanner ? AC.createStereoPanner() : null;
  const uscita = AC.createGain(); uscita.gain.value = 1;
  if (p) { p.pan.setValueAtTime(-0.8 * tr.dir, t); p.pan.linearRampToValueAtTime(0.8 * tr.dir, t + dur); uscita.connect(p); p.connect(AMB.bus); } else uscita.connect(AMB.bus);
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = AMB.rumore; s.loop = true; f.type = 'lowpass'; f.Q.value = 0.9; f.frequency.setValueAtTime(140, t); f.frequency.exponentialRampToValueAtTime(420, t + dur * 0.5); f.frequency.exponentialRampToValueAtTime(140, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.1, t + dur * 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(uscita); s.start(t); s.stop(t + dur + 0.05);
  const passo = 0.19 - Math.min(0.06, tr.v * 0.02);
  for (let r = 0.15, i = 0; r < dur - 0.2; r += passo, i++) {
    const c = AC.createBufferSource(), cf = AC.createBiquadFilter(), cg = AC.createGain(), tt = t + r, a = Math.sin(Math.PI * r / dur) * (i % 2 ? 0.5 : 0.8);
    c.buffer = AMB.rumore; cf.type = 'bandpass'; cf.frequency.value = i % 2 ? 700 : 1000; cf.Q.value = 1.2;
    cg.gain.setValueAtTime(0.0001, tt); cg.gain.exponentialRampToValueAtTime(0.06 * a + 0.0002, tt + 0.006); cg.gain.exponentialRampToValueAtTime(0.0001, tt + 0.07);
    c.connect(cf); cf.connect(cg); cg.connect(uscita); c.start(tt, Math.random()); c.stop(tt + 0.1);
  }
  if (Math.random() < 0.85) trenoClacson(uscita, 0.1 + Math.random() * dur * 0.35, 1);   // il clacson del treno
}

// coffee break: techno a 128 battiti al minuto. Il tempo è quello dell'orologio della pagina (performance.now): lo stesso con cui
// i ragazzi in plank battono il pugno a terra (plankCerchio), quindi cassa e pugni vanno insieme.
const TECHNO_BEAT = 60 / 128;
const NOTE_BASSO = [55, 55, 65.41, 49, 55, 55, 73.42, 49];
function technoSchedula() {
  if (!AC || !AMB.bus || !AMB.acceso || AMB.profilo !== 'techno') return;
  const ora = performance.now() / 1000;
  if (AMB.battuta == null) AMB.battuta = Math.ceil(ora / TECHNO_BEAT);
  while (AMB.battuta * TECHNO_BEAT < ora + 0.35) {
    const k = AMB.battuta++, rit = k * TECHNO_BEAT - ora;
    if (rit < -0.02) continue;
    const r = Math.max(0, rit);
    ambTono('sine', 150, 42, 0.2, 0.2, r);                                        // cassa
    ambSoffio('highpass', 7000, 9000, 0.07, 0.035, 0.7, r + TECHNO_BEAT / 2);     // charleston sul levare
    if (k % 2 === 1) ambSoffio('bandpass', 1600, 1900, 0.13, 0.05, 1.1, r);       // battito di mani sul 2 e sul 4
    const nota = NOTE_BASSO[k % NOTE_BASSO.length];
    ambTono('square', nota * 2, nota * 2, 0.16, 0.03, r + TECHNO_BEAT * 0.25);
    ambTono('square', nota * 2, nota * 2, 0.16, 0.03, r + TECHNO_BEAT * 0.75);
    if (k % 8 === 0) { ambTono('square', 440, 440, 0.35, 0.012, r); ambTono('square', 659, 659, 0.35, 0.01, r + TECHNO_BEAT); }
  }
}

// --- Coffee break: la canzone (il ritornello, in loop) e il cerchio di ragazzi in plank che le battono il pugno a terra a tempo ---
// La canzone è un file (public/gioco/audio/coffee.mp3, 92 battiti al minuto, primo battito a 0,289 s): passa dall'ambiente, quindi
// segue volume, muto e pausa come gli altri suoni. Se il file non si carica, resta la techno sintetizzata qui sopra.
const MUSICA = { url: '/gioco/audio/coffee.mp3?v=1', bpm: 92, fase: 0.289, buf: null, carica: null };
function musicaCarica() {
  if (!AC) return Promise.resolve();
  if (!MUSICA.carica) MUSICA.carica = fetch(MUSICA.url).then(r => { if (!r.ok) throw new Error('file'); return r.arrayBuffer(); })
    .then(b => new Promise((ok, ko) => AC.decodeAudioData(b, ok, ko))).then(b => { MUSICA.buf = b; MUSICA.errore = false; }).catch(() => { MUSICA.carica = null; MUSICA.errore = true; });
  return MUSICA.carica;
}
// la canzone suona solo quando i ragazzi sono nell'inquadratura: parte da capo appena entra il primo pixel del cerchio (dissolvenza breve in entrata),
// finisce appena l'ultimo pixel esce (dissolvenza breve in uscita)
const MUSICA_IN = 1.6, MUSICA_OUT = 2.4, MUSICA_VOL = 0.42;   // più bassa, con dissolvenze lunghe prima e dopo
function ragazziInVista() { return AMB.plankX !== undefined && performance.now() - AMB.plankT < 150 && AMB.plankX > -30 && AMB.plankX < W + 30; }
function musicaEsci(m, durata) {
  if (m.esce) return; m.esce = true; if (AMB.musica === m) AMB.musica = null;
  const t = AC.currentTime;
  try { m.g.gain.cancelScheduledValues(t); m.g.gain.setValueAtTime(m.g.gain.value, t); m.g.gain.linearRampToValueAtTime(0.0001, t + durata); } catch (e) {}
  setTimeout(() => m.stop(), durata * 1000 + 80);
}
export function musicaAvvia() {
  if (!AMB.acceso || AMB.profilo !== 'techno' || !ragazziInVista() || AMB.musica) return;
  const profilo = AMB.profilo;
  if (!MUSICA.buf) {
    musicaCarica().then(() => {
      if (AMB.profilo !== profilo || !AMB.acceso || AMB.musica || AMB.beatTimer || !ragazziInVista()) return;
      if (MUSICA.buf) musicaAvvia(); else if (MUSICA.errore) AMB.beatTimer = setInterval(technoSchedula, 100);   // niente file: techno sintetizzata
    });
    return;
  }
  const s = AC.createBufferSource(), g = AC.createGain(), t = AC.currentTime, m = { t0: performance.now() / 1000, g };
  s.buffer = MUSICA.buf; s.loop = true;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(MUSICA_VOL, t + MUSICA_IN);
  s.connect(g); g.connect(AMB.bus); s.start(t);
  m.stop = () => { try { s.stop(); } catch (e) {} if (AMB.musica === m) AMB.musica = null; };
  AMB.musica = m;
  AMB.letti.push({ g, stop: m.stop });
}
// a che punto del battito siamo (0 = colpo), secondo la canzone che suona; senza canzone, secondo l'orologio
function plankBattito() {
  const ora = performance.now() / 1000, per = 60 / MUSICA.bpm;
  if (AMB.musica && MUSICA.buf) { const x = ((ora - AMB.musica.t0) % MUSICA.buf.duration) - MUSICA.fase - ((AC && AC.outputLatency) || 0); return ((x / per) % 1 + 1) % 1; }
  return (ora / per) % 1;
}
// il culetto: i ragazzi in plank sculettano, il bacino va su e giù (e un po' di lato) al doppio del tempo della musica
function plankSculetta(i) {
  const per = 60 / MUSICA.bpm, f = (performance.now() / 1000 / per) * 2 * Math.PI * 2 + i * 1.7;
  return { su: Math.round((Math.sin(f) + 1) * 1.1), lato: Math.round(Math.sin(f * 0.5)) };
}
function plankPugno(x, yb, dir, shirt, skin, hair, battito, su, cul) {
  // visto di lato: piedi fermi, bacino che sculetta, testa verso il centro del cerchio; un braccio sorregge, l'altro batte il pugno a terra
  const d = dir > 0 ? 1 : -1, X0 = (dx, w) => (d > 0 ? x + dx : x - dx - w + 1);
  const rimbalzo = battito < 0.18 ? 0 : 1;
  P(X0(0, 1), yb - 2, 1, 2, '#1c1c1c');                                           // piedi a terra
  P(X0(1 + cul.lato, 6), yb - 4 - cul.su, 6, 3, '#7d93b8');                       // gambe e bacino: su e giù
  P(X0(7, 6), yb - 5 - rimbalzo - (cul.su > 1 ? 1 : 0), 6, 4, shirt);
  P(X0(13, 3), yb - 7 - rimbalzo, 3, 3, skin); P(X0(13, 3), yb - 8 - rimbalzo, 3, 1, hair);
  P(X0(10, 2), yb - 3, 2, 3, skin);                                               // braccio d'appoggio
  if (su) { P(X0(12, 2), yb - 4, 2, 1, skin); P(X0(14, 2), yb - 6 - rimbalzo, 2, 2, skin); }   // pugno alzato
  else { P(X0(12, 3), yb - 2, 3, 1, skin); P(X0(14, 2), yb - 2, 2, 2, skin); P(X0(16, 1), yb - 1, 1, 1, '#fff3c4'); P(X0(15, 1), yb, 1, 1, '#fff3c4'); }   // pugno a terra + sbuffo di polvere
}
export function plankCerchio(cx, yb) {
  AMB.plankX = cx; AMB.plankT = performance.now();   // i ragazzi sono in vista: la canzone può suonare
  const battito = plankBattito(), su = battito >= 0.18 && battito < 0.78;
  const n = 4, rx = 22, ry = 3, lista = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + Math.PI / 4; lista.push({ i, px: Math.round(cx + Math.cos(a) * rx), py: Math.round(yb + Math.sin(a) * ry), c: Math.cos(a) }); }
  // i ragazzi stanno sul pavimento, come tutti gli altri (da dietro a davanti)
  lista.sort((a, b) => a.py - b.py);
  const maglie = [BLU, ROSSO_SCURO, BLU, ROSSO_SCURO];
  lista.forEach(({ i, px, py, c }) => {
    const pelle = SKINS[(i + 1) % 4], capelli = HAIRS[i % 5], cul = plankSculetta(i);
    if (c < 0) plankPugno(px - 6, py, 1, maglie[i], pelle, capelli, battito, su, cul);
    else plankPugno(px + 6, py, -1, maglie[i], pelle, capelli, battito, su, cul);
  });
}

// --- Suoni dei veicoli e dei cani: nascono insieme al veicolo (o al cane) disegnato, e attraversano lo schermo da un lato all'altro ---
// dir: +1 da sinistra a destra, -1 il contrario; durata: quanto ci mette ad attraversare
function uscitaVeicolo(dir, durata) {
  const t = AC.currentTime, u = AC.createGain(); u.gain.value = 1;
  if (AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.setValueAtTime(-0.8 * dir, t); p.pan.linearRampToValueAtTime(0.8 * dir, t + durata); u.connect(p); p.connect(AMB.bus); } else u.connect(AMB.bus);
  return u;
}
// dove inizia ogni abbaio nel file cane.mp3 (secondi)
const ABBAI = [0.03, 0.33, 0.63, 0.93, 1.23, 1.78, 2.18, 2.53, 2.83, 3.03, 3.28, 3.73];
export function veicoloSuono(tipo, dir = 1, seme = 0) {
  if (!AC || !AMB.bus || !AMB.acceso || !ambienteOn) return;
  dir = dir < 0 ? -1 : 1;
  if (tipo === 'auto') {
    const u = uscitaVeicolo(dir, 2);
    ambSoffio('lowpass', 150, 650, 1.8, 0.03, 0.8, 0, u);
    if (Math.random() < 0.45 && clacsonSample(u, 0.3 + Math.random() * 0.8, 1)) { if (Math.random() < 0.3) clacsonSample(u, 1.3 + Math.random() * 0.4, 0.9); }   // clacson vero
    else if (Math.random() < 0.45) { const r = 0.3 + Math.random() * 0.8, n = Math.random() < 0.4 ? 2 : 1, k = 0.85 + Math.random() * 0.35; for (let i = 0; i < n; i++) { ambTono('square', 420 * k, 420 * k, 0.24, 0.03, r + i * 0.34, u); ambTono('square', 530 * k, 530 * k, 0.24, 0.024, r + i * 0.34, u); } }   // clacson
  } else if (tipo === 'ambulanza') {
    const dd = 4.8, u = uscitaVeicolo(dir, dd);
    if (campSuona('ambulanza', { inizio: 4.5 + Math.random() * 4, durata: dd, vol: 0.4, dest: u, fade: 0.9 })) return;   // la sirena vera
    ambSoffio('lowpass', 150, 600, 3, 0.025, 0.8, 0, u);
    for (let i = 0; i < 7; i++) ambTono('triangle', i % 2 ? 770 : 960, i % 2 ? 770 : 960, 0.45, 0.05, i * 0.45, u);   // la sirena a due toni
  } else if (tipo === 'moto' || tipo === 'vespa') {   // chi chiama dice se passa una vespa o una moto
    const u = uscitaVeicolo(dir, 2);
    const vespa = tipo === 'vespa';
    if (vespa && campSuona('vespa', { inizio: Math.random() * 13, durata: 3.2, vol: 0.4, dest: u, fade: 0.5 })) return;   // la vespa vera
    if (!vespa && campSuona('moto', { inizio: Math.random() * 2.5, durata: 3.2, vol: 0.9, dest: u, fade: 0.5 })) return;   // la moto vera
    if (vespa) {   // vespa (file non ancora caricato): ronzio acuto a due tempi
      ambTono('sawtooth', 150, 230, 1.5, 0.025, 0, u); ambTono('square', 300, 420, 1.3, 0.008, 0.1, u);
    } else {   // moto (file non ancora caricato): ripresa di motore
      ambTono('sawtooth', 70, 210, 0.9, 0.04, 0, u); ambTono('sawtooth', 210, 120, 1, 0.035, 0.9, u); ambSoffio('bandpass', 400, 900, 1.8, 0.02, 1.2, 0, u);
    }
  } else if (tipo === 'partenza') {   // autodromo: le monoposto in griglia scaldano i motori e partono (file vero; il rombo forte arriva dopo 1,8 s)
    campSuona('partenza', { inizio: 1.7, durata: 10.5, vol: 0.9, fade: 0.4, fadeOut: 4 });   // il rombo si spegne piano, non di colpo
  } else if (tipo === 'f1') {   // una monoposto che passa sul rettilineo: la moto vera accelerata, più acuta e rapida
    const u = uscitaVeicolo(dir, 2.4);
    if (campSuona('moto', { inizio: Math.random() * 2.5, durata: 2.6, vol: 0.8, dest: u, fade: 0.3, fadeOut: 0.9, rate: 1.3 })) return;
    ambTono('sawtooth', 180, 560, 0.8, 0.04, 0, u); ambTono('sawtooth', 560, 260, 1.2, 0.035, 0.8, u); ambSoffio('bandpass', 700, 1500, 1.6, 0.02, 0.3, 0, u);
  } else if (tipo === 'bici') {   // il campanello suona solo a una bici ogni tanto (una su cinque)
    if (Math.random() > 0.2) return;
    const u = uscitaVeicolo(dir, 3), r = 0.4 + Math.random() * 1.5;
    const dong = [1, 5, 13, 16.5, 20.5, 23.25];
    if (campSuona('campanello', { inizio: dong[Math.floor(Math.random() * dong.length)] - 0.03, durata: 1.3, vol: 0.4, dest: u, ritardo: r, fade: 0.04 })) return;   // il campanello vero
    for (let i = 0; i < 2; i++) { ambTono('sine', 2350, 2350, 0.5, 0.03, r + i * 0.22, u); ambTono('sine', 3550, 3550, 0.35, 0.015, r + i * 0.22, u); }
  } else if (tipo === 'cane') {
    // un cane che abbaia (file vero): da 1 a 3 abbai presi dalla registrazione; i cani piccoli hanno la voce più acuta, i grandi più cupa
    const u = uscitaVeicolo(dir, 1), tag = [1.5, 0.8, 1.1, 1.3, 0.65, 1][(seme || 0) % 6], rate = 1.3 - 0.35 * tag, n = 1 + Math.floor(Math.random() * 3);
    let r = 0.02;
    for (let i = 0; i < n; i++) {
      const ini = ABBAI[Math.floor(Math.random() * ABBAI.length)];
      if (!campSuona('cane', { inizio: ini, durata: 0.26, vol: 0.55, dest: u, ritardo: r, fade: 0.015, rate })) break;
      r += (0.3 + Math.random() * 0.25) / rate;
    }
  }
}

// ---------------------------------------------------------------------
// Il suono della pagina aperta nel libro degli eventi (33): lo stesso audio della scena, in ripetizione, finché la pagina è aperta.
// Ha un suo volume (segue il volume dell'ambiente e il muto) e una sua piccola cache, così non tocca i suoni del gioco.
// [file, inizio, fine (0 = tutto), volume]
// ---------------------------------------------------------------------
const LIBRO_AUDIO = {
  nono: ['folla.mp3', 5, 85, 2.2], bandiera: ['cassa.mp3', 0, 0, 0.3], mascotte: ['reggaeton.mp3', 0, 0, 0.5], patricia: ['discoteca.mp3', 0, 0, 0.36],
  brindisino: ['brindisino.mp3', 0, 18.2, 0.7], envolver: ['coffee.mp3', 0, 0, MUSICA_VOL], pavarotti: ['lirica.mp3', 0, 0, 3.2],
};
const LIBRO_BUF = {};
let libroAttivo = null;   // { id, g, s }
function libroFerma() {
  const a = libroAttivo; libroAttivo = null; if (!a || !AC) return;
  try { a.g.gain.cancelScheduledValues(AC.currentTime); a.g.gain.setValueAtTime(a.g.gain.value, AC.currentTime); a.g.gain.linearRampToValueAtTime(0.0001, AC.currentTime + 0.5); } catch (e) {}
  setTimeout(() => { try { a.s && a.s.stop(); } catch (e) {} }, 600);
}
/** Suona l'audio dell'evento id (o niente, con id nullo): parte con una breve dissolvenza, l'altro si spegne. */
export function libroAudio(id) {
  if (libroAttivo && libroAttivo.id === id) return;
  libroFerma();
  const d = id && LIBRO_AUDIO[id];
  if (!d || !AC || !MASTER || muted || volAmb <= 0) return;
  const a = { id, g: AC.createGain(), s: null }; libroAttivo = a;
  a.g.gain.value = 0.0001; a.g.connect(MASTER);
  const [file, ini, fine, vol] = d;
  const parti = (b) => {
    if (libroAttivo !== a) return;
    const s = AC.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = ini; s.loopEnd = fine ? Math.min(fine, b.duration) : b.duration;
    s.connect(a.g); s.start(AC.currentTime, ini); a.s = s;
    a.g.gain.setValueAtTime(0.0001, AC.currentTime); a.g.gain.linearRampToValueAtTime(vol * volAmb, AC.currentTime + 0.4);
  };
  if (LIBRO_BUF[file]) { parti(LIBRO_BUF[file]); return; }
  fetch('/gioco/audio/' + file + '?v=1').then(r => { if (!r.ok) throw new Error('file'); return r.arrayBuffer(); })
    .then(x => new Promise((ok, ko) => AC.decodeAudioData(x, ok, ko))).then(b => { LIBRO_BUF[file] = b; parti(b); }).catch(() => {});
}

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaAudioCampioniEScene() {
  // lo scatto: chi disegna il flash chiama SUONI.scatto(); un solo clic per flash
  SUONI.scatto = () => { const ora = performance.now(); if (ora - ultimoScatto < (zone === 'mef' ? 4500 : 700) || (zone === 'mef' && Math.random() < 0.5)) return;   // al museo Ferrari i flash sono tanti: se ne sente uno ogni tanto
  ultimoScatto = ora; campSuona('scatto', { durata: 0.4, vol: 0.55, fade: 0.004 }); };
  // Carica al più 2 file per volta solo mentre si gioca (luogo corrente e 2 successivi) e libera i campioni lontani.
  setInterval(() => {
    if (!AC || document.hidden || muted || volAmb <= 0 || !['ready', 'countdown', 'play'].includes(state)) return;
    const req = (campReq = campRichiesti());
    req.forEach(campCarica);
    Object.keys(CAMP_BUF).forEach(n => {
      if (!PERSIST_CAMP.has(n) && !req.has(n) && !campAttivi[n]) {
        delete CAMP_BUF[n];
        if (CAMP_CARICA[n] && CAMP_CARICA[n] !== 'coda') delete CAMP_CARICA[n];
      }
    });
    if (!AMB.musica && MUSICA.buf && !req.has('cassa') && AMB.profilo !== 'plenaria' && AMB.profilo !== 'techno') {
      MUSICA.buf = null; MUSICA.carica = null; MUSICA.errore = false;
    }
  }, 1500);
  const controllaMusica = () => {
    const m = AMB.musica;
    if (m && (!AMB.acceso || AMB.profilo !== 'techno' || !ragazziInVista())) { musicaEsci(m, MUSICA_OUT); return; }   // anche fuori dal gioco la canzone non resta
    if (!m && AMB.acceso && AMB.profilo === 'techno' && ragazziInVista()) musicaAvvia();
  };
  setInterval(() => {
    if (!AC || !AMB.bus || document.hidden) return;
    controllaMusica();
    const ora = performance.now(), voluti = AMB.acceso ? (CAMP_LETTI[campChiave()] || []).slice() : [];
    // dove si vede ballare (Partybag, pista, chiosco…) suona la musica da ballo; davanti al Savage il reggaeton. Entra e esce con una dissolvenza
    if (AMB.acceso && ora - BALLO.techno < 350) voluti.push(zone === 'club212' ? ['discoteca', 0, 0, 0.36, 0, 1.2] : ['cassa', 0, 0, 0.3, 0, 1.2]);
    if (AMB.acceso && ora - BALLO.reggaeton < 350) voluti.push(['reggaeton', 0, 0, 0.5, 0, 1.2]);
    // il gruppo che canta il brindisi: la canzone (registrazione), con la base che si abbassa
    if (AMB.acceso && ora - BALLO.brindisi < 350) voluti.push(['brindisino', 0, 18.2, 0.7, 0, 0]);   // dall'inizio della canzone, senza dissolvenza
    voluti.forEach(([nome, a, z, vol, xf, fi]) => {
      if (campAttivi[nome] || !CAMP_BUF[nome]) return;
      if (nome === 'brindisino') { const base = campAttivi.discoteca; campAttivi[nome] = base ? brindisinoATempo(base, vol, fi) : campLoop(nome, a, z, vol, xf, fi); return; }   // con la base già accesa si mette a tempo; senza, parte subito (non aspetta più)
      campAttivi[nome] = campLoop(nome, a, z, vol, xf, fi);
    });
    Object.keys(campAttivi).forEach(nome => {
      const c = campAttivi[nome];
      if (!voluti.some(v => v[0] === nome)) {   // luogo cambiato, gioco fermo o silenzio: via con dissolvenza
        delete campAttivi[nome];
        try { c.g.gain.cancelScheduledValues(AC.currentTime); c.g.gain.setValueAtTime(c.g.gain.value, AC.currentTime); c.g.gain.linearRampToValueAtTime(0.0001, AC.currentTime + 1.2); } catch (e) {}
        setTimeout(() => c.stop(), 1400);
      } else if (nome === 'cassa' || nome === 'discoteca' || nome === 'reggaeton') {   // la canzone dei ragazzi in plank sta sopra: la base si abbassa mentre suona
        try { c.g.gain.setTargetAtTime(AMB.musica ? c.vol * 0.35 : campAttivi.brindisino ? c.vol * 0.75 : c.vol, AC.currentTime, 0.5); } catch (e) {}
      }
    });
  }, 250);
  // ---------------------------------------------------------------------
  // Suoni e animazioni delle scene: Aula Plenaria (oratore, brusio, applausi), stazione (treni), coffee break (techno e ragazzi in plank).
  // Si appoggia al blocco «ambiente» (AMB, ambTono, ambSoffio), che sta prima.
  // ---------------------------------------------------------------------
  // fuori dal Museo Ferrari e all'Acetaia Giusti (in campagna): gli uccelli come nei parchi. Duomo: fuori le campane vere (registrazione), dentro il coro. Plenaria: brusio vero (campioni) più applausi; coffee e club: base techno vera
  Object.assign(AMB_PROFILI, { mefFuori: 'parco', acetaiaFuori: 'parco', aulaMagna: 'plenaria', coffee: 'techno', club212: 'techno', duomoFuori: 'soloCampane', piazza: 'soloCampane', duomo: 'coro', pomposa: 'viuzza', gallucci: 'pedonale', battisti: 'pedonale', xxsettembre: 'mercato', albinelli: 'mercato', albinelliFuori: 'mercato', accademia: 'militare', storchiDentro: 'orchestra', teatroDentro: 'lirica', stadio: 'stadio' });
  Object.assign(AMB_LETTI, {
    soloCampane: [['lowpass', 500, 0.7, 0.012, 0.1, 0.4]],
    viuzza: [['lowpass', 420, 0.7, 0.012, 0.15, 0.4]],
    mercato: [['bandpass', 700, 0.6, 0.008, 0.3, 0.5]],
    militare: [['lowpass', 400, 0.7, 0.008, 0, 0]],
    orchestra: [],
    lirica: [],
    stadio: [],
    pedonale: [['lowpass', 380, 0.7, 0.007, 0.1, 0.4]],
    coro: [],
    plenaria: [['bandpass', 650, 0.6, 0.003, 0.25, 0.5]],
    techno: [['lowpass', 220, 0.7, 0.012, 0, 0], ['bandpass', 900, 0.6, 0.006, 0.3, 0.5]],
    stazione: [['lowpass', 220, 0.7, 0.06, 0.1, 0.3], ['bandpass', 1200, 0.5, 0.01, 0, 0]]
  });
  Object.assign(AMB_PROGRAMMA, { plenaria: [['oratore', 4, 9], ['applauso', 6, 12]], techno: [], soloCampane: [], coro: [] });
  Object.assign(AMB_EVENTI, {
    oratore() {
      const base = 95 + Math.random() * 60, n = 6 + Math.floor(Math.random() * 7); let r = 0;
      for (let i = 0; i < n; i++) { ambSillaba(base * (0.9 + Math.random() * 0.3), 450 + Math.random() * 1500, 0.09 + Math.random() * 0.07, 0.025, r); r += 0.14 + Math.random() * 0.1; if (Math.random() < 0.15) r += 0.22; }
    },
    applauso() {
      // un applauso vero: tanti battiti di mani diversi (alcuni più secchi, altri più sordi), più fitti all'inizio, un rombo di folla sotto e qualche «wooo»
      const D = 3 + Math.random() * 2.5, n = Math.round(D * 38);
      for (let i = 0, ok = 0; ok < n && i < n * 20; i++) {
        const u = Math.random() * D, a = u < 0.7 ? u / 0.7 : Math.pow(Math.max(0, 1 - (u - 0.7) / (D - 0.7)), 1.3);
        if (Math.random() > a) continue;
        ok++; ambClap(u, 0.03 * a * (0.4 + Math.random() * 0.8));
      }
      ambSoffio('bandpass', 1100, 1500, D + 0.8, 0.013, 0.5, 0); ambSoffio('lowpass', 500, 700, D + 1.2, 0.01, 0.5, 0.1);   // il rombo dell'insieme e l'eco della sala
      for (let i = 0, n = 2 + Math.floor(Math.random() * 3); i < n; i++) ambClap(Math.random() * D, 0.035 + Math.random() * 0.02);   // qualche battito forte vicino
      if (Math.random() < 0.6) { const r = 0.3 + Math.random() * 1.2, f = 280 + Math.random() * 120; ambSillaba(f, 900, 0.5, 0.015, r); ambTono('sawtooth', f, f * 1.25, 0.45, 0.006, r); }   // un «wooo» dal pubblico
    },
    chiacchiere() { for (let i = 0; i < 9; i++) ambSoffio('bandpass', 450 + Math.random() * 500, 650 + Math.random() * 700, 0.13, 0.032, 2, i * 0.15); }
  });
  Object.assign(AMB_EVENTI, {
    clacsonAmb() { if (clacsonSample(null, 0, 0.5)) return; const n = 1 + Math.floor(Math.random() * 3), k = 0.8 + Math.random() * 0.5; for (let i = 0; i < n; i++) { ambTono('square', 400 * k, 400 * k, 0.2, 0.022, i * 0.3); ambTono('square', 505 * k, 505 * k, 0.2, 0.018, i * 0.3); } },
    autoDoppio() { veicoloSuono('auto', suonoLato()); },
    motoAmb() { veicoloSuono('moto', suonoLato()); },
    sirenaLontana() { veicoloSuono('ambulanza', suonoLato()); },
    campanelloBici() { veicoloSuono('bici', suonoLato()); },
    annuncio() {   // l'annuncio della stazione di Modena (registrazione); il gong sintetizzato resta come ripiego
      if (campSuona('annuncio', { inizio: 0, durata: 28.5, vol: 0.6, fade: 0.5 })) return;
      ambTono('sine', 784, 784, 0.6, 0.035); ambTono('sine', 659, 659, 0.9, 0.035, 0.35);
    },
    bus() { ambSoffio('lowpass', 90, 280, 3.2, 0.05, 0.7); ambTono('sawtooth', 60, 85, 2.8, 0.018, 0.1); ambSoffio('highpass', 3500, 5000, 0.7, 0.03, 0.7, 3.2); },   // motore diesel che passa e sbuffo dei freni
    frenata() { ambSoffio('bandpass', 2600, 1400, 0.5, 0.02, 3); ambSoffio('lowpass', 200, 120, 0.4, 0.03, 0.8, 0.2); },
    trenoClacsonLontano() { trenoClacson(null, 0, 0.6); },
    segnaleTreno() { for (let i = 0; i < 10; i++) { ambTono('sine', 1850, 1850, 0.22, 0.03, i * 0.4); ambTono('sine', 2300, 2300, 0.2, 0.018, i * 0.4 + 0.2); } },   // le campanelle del passaggio a livello
    trenoCorsa() { ambSoffio('lowpass', 100, 350, 4, 0.05, 0.9); for (let i = 0; i < 18; i++) ambSoffio('bandpass', 800, 800, 0.07, 0.03, 1.2, i * 0.2); }
  });
  Object.assign(AMB_PROGRAMMA, {
    strada: [['auto', 2, 5], ['autoDoppio', 4, 9], ['clacsonAmb', 5, 11], ['bus', 12, 22], ['frenata', 16, 30], ['sirenaLontana', 28, 50], ['uccelli', 9, 18]],
    citta: [['uccelli', 6, 14], ['auto', 3, 8], ['clacsonAmb', 7, 15]],
    viuzza: [['uccelli', 8, 16]],
    mercato: [], militare: [['uccelli', 6, 12]], orchestra: [], lirica: [],
    pedonale: [['uccelli', 6, 12]],
    stazione: [['annuncio', 45, 75], ['trenoClacsonLontano', 8, 16], ['segnaleTreno', 20, 36], ['trenoCorsa', 10, 18]]
  });
  Object.assign(AMB_LETTI, { strada: [['lowpass', 380, 0.7, 0.055, 0.2, 0.5], ['bandpass', 900, 0.6, 0.008, 0.3, 0.5]], citta: [['lowpass', 500, 0.7, 0.03, 0.12, 0.4]] });
  setInterval(() => {
    if (!AC || !AMB.bus || document.hidden || state !== 'play') return;
    if (AMB.profilo !== 'techno' && !AMB.musica) return;
    const m = AMB.musica;
    if (m && (!AMB.acceso || AMB.profilo !== 'techno' || !ragazziInVista())) { musicaEsci(m, MUSICA_OUT); return; }   // anche fuori dal gioco la canzone non resta
    if (!m && AMB.acceso && AMB.profilo === 'techno' && ragazziInVista()) musicaAvvia();
  }, 120);
  // un po' di anteprima: la canzone si scarica mentre si vola nell'Aula Plenaria, prima del coffee break
  setInterval(() => { if (AC && !document.hidden && ['ready', 'countdown', 'play'].includes(state) && (AMB.profilo === 'plenaria' || AMB.profilo === 'techno')) musicaCarica(); }, 2000);
}
