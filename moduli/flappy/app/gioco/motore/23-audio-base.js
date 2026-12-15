// Audio: contesto, volumi, effetti, cinguettio e suoni ambientali dei luoghi.

import { K, store } from "./00-fondamenta.js";
import { zone } from "./21-luci-e-giorno-notte.js";
import { musicaAvvia } from "./24-audio-campioni-e-scene.js";
import { state } from "./25-stato-e-regole.js";
import { INTRO } from "./27-schermate.js";

// ---------------------------------------------------------------------
// Audio (suoni generati, niente file)
// ---------------------------------------------------------------------
export let AC = null, MASTER = null, FX = null;
export let muted;
export let volume;
const volEffettivo = () => (muted ? 0 : volume);
// due volumi a parte: effetti (cinguettio, urto, morte, punti, pulsanti) e ambiente (suoni dei luoghi, traffico, treni, canzone); a gradini di 0,1
const leggiVol = (k, d) => { const v = parseFloat(store.get(k)); return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : d; };
export let volFx, volAmb;
export function setVolFx(v) { volFx = Math.round(Math.min(1, Math.max(0, v)) * 10) / 10; store.set('canarino_vol_fx', volFx); if (FX && AC) FX.gain.setTargetAtTime(volFx, AC.currentTime, 0.02); if (volFx > 0) { if (muted) setMuted(false); cinguetta(); } }
export function setVolAmb(v) { volAmb = Math.round(Math.min(1, Math.max(0, v)) * 10) / 10; store.set('canarino_vol_amb', volAmb); ambienteOn = volAmb > 0; if (volAmb > 0 && muted) setMuted(false); ambienteAggiorna(); }
function applicaVolume() { if (MASTER && AC) MASTER.gain.setTargetAtTime(volEffettivo(), AC.currentTime, 0.02); }
// volume a gradini di 0,1; alzarlo riattiva i suoni
export function setVolume(v) {
  volume = Math.round(Math.min(1, Math.max(0, v)) * 10) / 10; store.set(K.vol, volume);
  if (volume > 0 && muted) { muted = false; store.set(K.mute, '0'); }
  applicaVolume();
}
export function setMuted(m) { muted = !!m; store.set(K.mute, muted ? '1' : '0'); applicaVolume(); }
// Il contesto audio nasce al primo tocco (i browser non lo permettono prima).
export function audioInit() {
  if (!AC) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (C) { try { AC = new C(); MASTER = AC.createGain(); MASTER.gain.value = volEffettivo(); MASTER.connect(AC.destination); FX = AC.createGain(); FX.gain.value = volFx; FX.connect(MASTER); } catch (e) { AC = null; MASTER = null; } }
  }
  if (AC && AC.state === 'suspended') AC.resume();
}
// Quando il gioco non si vede più (tasto Home, cambio app, schermo spento, pagina chiusa) tutto l'audio si ferma subito:
// musica delle scene, suoni del libro degli eventi, effetti. Tornando al gioco riparte da dov'era (o al primo tocco, se il telefono lo chiede).
export function audioSospendi() { if (AC && AC.state === 'running') AC.suspend().catch(() => {}); }
export function audioRiprendi() { if (AC && AC.state === 'suspended' && !document.hidden) AC.resume().catch(() => {}); }
export function tone(type, f0, f1, dur, vol, delay = 0) {
  if (!AC || !MASTER || !FX || volEffettivo() === 0 || volFx === 0) return;
  const t = AC.currentTime + delay, o = AC.createOscillator(), gn = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  gn.gain.setValueAtTime(0.0001, t);
  gn.gain.exponentialRampToValueAtTime(vol, t + 0.005);
  gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(gn); gn.connect(FX); o.start(t); o.stop(t + dur + 0.03);
}
export function noise(dur, vol) {
  if (!AC || !MASTER || !FX || volEffettivo() === 0 || volFx === 0) return;
  const n = Math.floor(AC.sampleRate * dur), buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = AC.createBufferSource(), gn = AC.createGain();
  s.buffer = buf; gn.gain.value = vol; s.connect(gn); gn.connect(FX); s.start();
}
let ultimoAmico = 0;
// Effetti sonori (sintetizzati, niente file): volo, punto, urto, caduta, tocco sui pulsanti, nuovo record, tempo scaduto.
export const sfx = {
  flap() { cinguetta(); },   // al tocco: un cinguettio delicato (sezione «ambiente» qui sotto)
  score() { tone('square', 880, 880, 0.06, 0.09); tone('square', 1320, 1320, 0.11, 0.09, 0.06); },
  // la morte: un tonfo attutito, poi un «oh» discendente morbido (due voci appena scordate) e un sospiro che cade
  hit() {
    tone('sine', 170, 48, 0.28, 0.2); noise(0.07, 0.1);
    [[466, 0], [415, 0.15], [370, 0.3], [311, 0.5]].forEach(([f, d], i) => { tone('triangle', f, f * 0.96, i === 3 ? 0.5 : 0.17, 0.09, 0.05 + d); tone('sine', f * 2.01, f * 1.95, i === 3 ? 0.4 : 0.14, 0.025, 0.05 + d); });
  },
  fall() { tone('sine', 880, 190, 0.8, 0.06); tone('sine', 1320, 280, 0.7, 0.025, 0.03); tone('triangle', 440, 110, 0.9, 0.03, 0.05); },
  // un compagno che cinguetta: trillo rapido di note acute, ogni uccellino con la sua voce (k = 0 o 1); lungo = trillo più lungo (quando si posa)
  amico(k = 0, lungo = false) {
    const ora = performance.now(); if (ora - ultimoAmico < 70) return; ultimoAmico = ora;
    const b = (k ? 3300 : 2700) + Math.random() * 500, n = lungo ? 5 + Math.floor(Math.random() * 3) : 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) { const f = b * (1 + (i % 2 ? 0.16 : 0) + Math.random() * 0.1); tone('sine', f, f * (i % 2 ? 0.88 : 1.22), 0.06, 0.06, i * 0.075); tone('sine', f * 1.5, f * 1.7, 0.04, 0.015, i * 0.075); }
  },
  click() { tone('square', 700, 700, 0.035, 0.07); },
  record() { [523, 659, 784].forEach((f, i) => tone('square', f, f, 0.1, 0.1, i * 0.09)); tone('square', 1047, 1047, 0.28, 0.1, 0.27); },
  timeup() { [660, 520, 392].forEach((f, i) => tone('triangle', f, f * 0.9, 0.18, 0.12, i * 0.16)); }
};
// ---------------------------------------------------------------------
// Il cinguettio del tocco e i suoni ambientali: ogni luogo del tour ha il suo ambiente (tutto sintetizzato, discreto, senza file).
// Suona SOLO mentre si gioca (non nei menu, nella schermata home, in pausa, a gioco chiuso).
// L'ambiente passa dal volume generale e dal muto; si può spegnere da solo dalle impostazioni. Tace in pausa, a gioco fermo e a tempo scaduto.
// ---------------------------------------------------------------------

// Tocco = un cinguettio delicato (tre varianti, tono leggermente diverso ogni volta, mai più di uno ogni ~0,1 s)
let ultimoCip = 0;
function cinguetta() {
  const ora = performance.now(); if (ora - ultimoCip < 110) return; ultimoCip = ora;
  const b = 2500 + Math.random() * 700, v = Math.random();
  if (v < 0.4) tone('sine', b, b * 1.28, 0.07, 0.05);
  else if (v < 0.75) { tone('sine', b * 0.95, b * 1.2, 0.05, 0.045); tone('sine', b * 1.25, b * 1.5, 0.07, 0.04, 0.07); }
  else { tone('sine', b * 1.1, b * 0.9, 0.08, 0.04); tone('sine', b * 1.35, b * 1.6, 0.06, 0.035, 0.09); }
}

export let ambienteOn;
export const AMB = { bus: null, profilo: null, letti: [], timer: 0, rumore: null, acceso: false };
function setAmbiente(v) { setVolAmb(v ? (volAmb || 1) : 0); }

// luogo del tour → ambiente
export const AMB_PROFILI = {
  stazione: 'stazione', aulaMagna: 'voci', coffee: 'voci', osteria: 'voci', esn: 'voci', club212: 'voci',
  mefFuori: 'motori', mef: 'motori', maseratiFuori: 'motori', maserati: 'officina', circuito: 'motori', stadio: 'voci',
  novisad: 'parco', giardini: 'parco', parco: 'parco', tetti: 'tetti',
  museiFuori: 'campane', ducale: 'campane', accademia: 'campane', pomposa: 'campane', duomoFuori: 'campane', duomo: 'campane', piazza: 'campane', garibaldi: 'campane', mazzini: 'campane',
  museiDentro: 'quiete', storchiDentro: 'quiete', teatroDentro: 'quiete', albinelliFuori: 'voci', albinelli: 'voci', storchi: 'voci', teatro: 'voci',
  viaemilia: 'strada', gallucci: 'strada', canalino: 'strada', taglio: 'strada', matteotti: 'strada', battisti: 'strada', xxsettembre: 'strada', farini: 'strada', viaTeatro: 'strada', viali: 'strada', resistenza: 'strada', rotonda: 'strada',
  acetaiaFuori: 'acetaia', acetaia: 'acetaia'
};
// lo strato continuo di ogni ambiente: [tipo di filtro, frequenza, Q, volume, ondeggiamento (Hz), profondità]
export const AMB_LETTI = {
  parco: [['lowpass', 600, 0.7, 0.03, 0.15, 0.5]], stazione: [['lowpass', 220, 0.7, 0.05, 0, 0], ['bandpass', 1200, 0.5, 0.008, 0, 0]],
  strada: [['lowpass', 380, 0.7, 0.04, 0.2, 0.5]], campane: [['lowpass', 500, 0.7, 0.02, 0.1, 0.4]], motori: [['lowpass', 300, 0.7, 0.025, 0, 0]],
  voci: [['bandpass', 700, 0.6, 0.012, 0.3, 0.5]], acetaia: [['lowpass', 400, 0.7, 0.012, 0, 0]], tetti: [['lowpass', 900, 0.7, 0.04, 0.25, 0.6]],
  quiete: [['lowpass', 300, 0.7, 0.008, 0, 0]], officina: [['lowpass', 260, 0.7, 0.008, 0, 0]], citta: [['lowpass', 500, 0.7, 0.02, 0.12, 0.4]]
};

export function ambTono(tipo, f0, f1, dur, vol, ritardo = 0, dest = null) {
  if (!AC || !AMB.bus) return;
  const t = AC.currentTime + ritardo, o = AC.createOscillator(), g = AC.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest || AMB.bus); o.start(t); o.stop(t + dur + 0.05);
}
// un soffio di rumore filtrato che attraversa le frequenze (auto che passa, folla, treno)
export function ambSoffio(tipo, f0, f1, dur, vol, q = 0.8, ritardo = 0, dest = null) {
  if (!AC || !AMB.bus) return;
  const t = AC.currentTime + ritardo, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = AMB.rumore; s.loop = true; f.type = tipo; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.5); f.frequency.exponentialRampToValueAtTime(f0, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(dest || AMB.bus); s.start(t); s.stop(t + dur + 0.05);
}
export const AMB_EVENTI = {
  uccelli() { const n = 1 + Math.floor(Math.random() * 3), b = 2600 + Math.random() * 1800; for (let i = 0; i < n; i++) ambTono('sine', b * (1 + i * 0.12), b * (1.25 + i * 0.1), 0.07, 0.03, i * 0.11); },
  campana() { const f = [196, 233, 262][Math.floor(Math.random() * 3)]; [0.5, 1, 1.19, 1.56, 2, 2.51].forEach((r, i) => ambTono('sine', f * r, f * r, 2.4 - i * 0.2, 0.05 / (i + 1))); if (Math.random() < 0.5) setTimeout(() => AMB.acceso && [0.5, 1, 1.19, 1.56, 2].forEach((r, i) => ambTono('sine', f * r, f * r, 2.2 - i * 0.2, 0.04 / (i + 1))), 1100); },
  annuncio() { ambTono('sine', 784, 784, 0.6, 0.035); ambTono('sine', 659, 659, 0.9, 0.035, 0.35); ambSoffio('lowpass', 120, 380, 3, 0.03, 0.7, 1.2); },
  motore() { if (!AC || !AMB.bus) return; const t = AC.currentTime, o = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 600;
    o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(260, t + 0.8); o.frequency.exponentialRampToValueAtTime(110, t + 1.6);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.03, t + 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7); o.connect(f); f.connect(g); g.connect(AMB.bus); o.start(t); o.stop(t + 1.8); },
  voci() { for (let i = 0; i < 6; i++) ambSoffio('bandpass', 500 + Math.random() * 400, 700 + Math.random() * 500, 0.14, 0.014, 2, i * 0.16); },
  auto() { ambSoffio('lowpass', 150, 700, 1.8, 0.022); },
  grilli() { for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) ambTono('sine', 4300, 4300, 0.03, 0.008, k * 0.6 + i * 0.07); },
  gabbiano() { ambTono('sine', 1300, 800, 0.5, 0.02); ambTono('sine', 1200, 750, 0.4, 0.015, 0.6); },
  quieto() { ambTono('sine', 1046, 1046, 0.7, 0.012); }
};
// ogni quanti secondi (min, max) succede qualcosa
export const AMB_PROGRAMMA = {
  parco: [['uccelli', 1.5, 4]], stazione: [['annuncio', 14, 24]], strada: [['auto', 3, 7]], campane: [['campana', 16, 28], ['uccelli', 6, 12]], motori: [['motore', 6, 12]],
  voci: [['voci', 1.2, 3]], acetaia: [['grilli', 3, 6]], tetti: [['gabbiano', 5, 10], ['uccelli', 4, 9]], quiete: [['quieto', 12, 22]], citta: [['uccelli', 6, 14]]
};

function ambienteFerma() {
  clearTimeout(AMB.timer); clearInterval(AMB.beatTimer); AMB.beatTimer = 0;
  const vecchi = AMB.letti; AMB.letti = [];
  AMB.acceso = false;
  vecchi.forEach(l => { try { l.g.gain.setTargetAtTime(0, AC.currentTime, 0.4); } catch (e) {} setTimeout(() => l.stop(), 1800); });
}
function ambienteProgramma(profilo) {
  clearTimeout(AMB.timer); clearInterval(AMB.beatTimer); AMB.beatTimer = 0; AMB.battuta = null; AMB.musica = null;
  const lista = AMB_PROGRAMMA[profilo] || [];
  if (!lista.length) return;
  const [nome, min, max] = lista[Math.floor(Math.random() * lista.length)];
  AMB.timer = setTimeout(() => {
    if (AMB.profilo === profilo && AMB.acceso) AMB_EVENTI[nome]();
    if (AMB.profilo === profilo) ambienteProgramma(profilo);
  }, (min + Math.random() * (max - min)) * 1000);
}
function ambienteAvvia(profilo) {
  ambienteFerma();
  AMB.profilo = profilo; AMB.acceso = true;
  (AMB_LETTI[profilo] || AMB_LETTI.citta).forEach(([tipo, freq, q, vol, lfoHz, prof]) => {
    const s = AC.createBufferSource(); s.buffer = AMB.rumore; s.loop = true;
    const f = AC.createBiquadFilter(); f.type = tipo; f.frequency.value = freq; f.Q.value = q;
    const g = AC.createGain(); g.gain.value = 0.0001; g.gain.setTargetAtTime(vol, AC.currentTime, 0.6);
    s.connect(f); f.connect(g); g.connect(AMB.bus); s.start();
    let lfo = null;
    if (lfoHz) { lfo = AC.createOscillator(); lfo.frequency.value = lfoHz; const lg = AC.createGain(); lg.gain.value = vol * prof; lfo.connect(lg); lg.connect(g.gain); lfo.start(); }
    AMB.letti.push({ g, stop() { try { s.stop(); if (lfo) lfo.stop(); } catch (e) {} } });
  });
  ambienteProgramma(profilo);
  if (profilo === 'techno') { AMB.battuta = null; musicaAvvia(); }
}
// ogni 0,7 s: l'ambiente giusto per il luogo in cui si vola (o silenzio, se in pausa / a gioco fermo)
function ambienteAggiorna() {
  if (!AC || !MASTER) return;
  if (!AMB.bus) {
    AMB.bus = AC.createGain(); AMB.bus.gain.value = 0; AMB.bus.connect(MASTER);
    const n = AC.sampleRate * 2, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    AMB.rumore = b;
  }
  const attivo = ambienteOn && ['ready', 'play', 'countdown', 'dying'].includes(state) && !(typeof INTRO !== 'undefined' && !INTRO.fatto);
  AMB.bus.gain.setTargetAtTime(attivo ? volAmb : 0, AC.currentTime, 0.5);
  if (!attivo) { if (AMB.acceso) ambienteFerma(); AMB.profilo = null; return; }
  const profilo = AMB_PROFILI[zone] || 'citta';
  if (profilo !== AMB.profilo || !AMB.acceso) ambienteAvvia(profilo);
}

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaAudioBase() {
  muted = store.get(K.mute) === '1';
  volume = (() => { const v = parseFloat(store.get(K.vol)); return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.7; })();
  volFx = leggiVol('canarino_vol_fx', 1),
  volAmb = store.get('canarino_ambiente') === '0' ? 0 : leggiVol('canarino_vol_amb', 1);
  ambienteOn = volAmb > 0;
  setInterval(() => { if (!document.hidden) ambienteAggiorna(); }, 700);
}
