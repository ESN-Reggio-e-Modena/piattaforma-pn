// Rete (FC.api): termini, classifica, salvataggio dei punteggi e iscrizione.

import { cv, LANG, P, store, text, tr, W, X } from "./00-fondamenta.js";
import { sfx } from "./23-audio-base.js";
import { assegnaPressed, finishRun, setState, state, tm } from "./25-stato-e-regole.js";
import { dim, panel } from "./26-elementi-grafici.js";
import { apriForm } from "./30-mappa-del-tour-e-form.js";

// ---------------------------------------------------------------------
// ---------------------------------------------------------------------
export let statoServer = null;   // ultima risposta di /api/stato
// --- Termini e condizioni al primo accesso: testo Privacy fornito dall’organizzazione ---
const TERMINI_V = '2026-11-27-v4', CONS_KEY = 'fc_consenso';
export let consenso;
let terminiDopo = null;
function salvaConsenso(c) { consenso = c; try { localStorage.setItem(CONS_KEY, JSON.stringify(c)); } catch (e) {} }
let tVelo, tOk, tSi, tNo, tMsg;
const TESTI_TERMINI = {
  it: {
    titolo: 'Termini e condizioni', si: 'Accetto e continuo', no: 'Non accetto',
    ok: 'Confermo di aver letto il testo.',
    rifiuto: 'Per continuare, è necessario accettare il testo.',
    testo: `<p>L'utente dichiara di aver preso visione dell'informativa sulla Privacy, acconsentendo al trattamento dei propri dati ai sensi del Regolamento UE 2016/679 (GDPR) e di essere a conoscenza dei diritti garantiti dalla medesima legge.</p>`
  },
  en: {
    titolo: 'Terms and conditions', si: 'Accept and continue', no: 'I do not accept',
    ok: 'I confirm that I have read the text.',
    rifiuto: 'You must accept the text to continue.',
    testo: `<p>The user declares to have read the information provided on the Privacy, consenting to the processing of his data according to the Regulations UE 2016/679 (GDPR) and to be aware of the rights guaranteed by the same law.</p>`
  }
};
export function apriTermini(poi) {
  const T = TESTI_TERMINI[LANG === 'en' ? 'en' : 'it'];
  document.getElementById('fc-t-titolo').textContent = T.titolo; document.getElementById('fc-t-testo').innerHTML = T.testo;
  document.getElementById('fc-t-ok-l').textContent = T.ok;
  tSi.textContent = T.si; tNo.textContent = T.no; tMsg.textContent = '';
  tOk.checked = false; tSi.disabled = true;
  terminiDopo = poi || terminiDopo; formOpen = true; assegnaPressed(null); tVelo.hidden = false;
}

export const giocoFermo = () => !!(statoServer && statoServer.attivo === false) && tm.mode !== 'locked';
const MESI = { it: ['GEN', 'FEB', 'MAR', 'APR', 'MAG', 'GIU', 'LUG', 'AGO', 'SET', 'OTT', 'NOV', 'DIC'], en: ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'] };
export function quandoRiprende(t) {
  const d = new Date(t), oggi = new Date(), dom = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate() + 1);
  const hh = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  if (d.toDateString() === oggi.toDateString()) return tr('OGGI ', 'TODAY ') + hh;
  if (d.toDateString() === dom.toDateString()) return tr('DOMANI ', 'TOMORROW ') + hh;
  return d.getDate() + ' ' + MESI[LANG === 'en' ? 'en' : 'it'][d.getMonth()] + ' ' + hh;
}

// CLASSIFICA
// Il server gestisce nomi, punteggi, classifica e disponibilità del gioco.
// ---------------------------------------------------------------------
// Rete: il gioco parla con Firebase tramite FC (definito da scripts/gioco.ts, che carica anche questo file).
let KR;
export let me;
let rankVisible = false, rankCheckT = 0, rank = { stato: 'carico' };
// --- classifica scorrevole tra tutti i partecipanti: trascinando col dito, con la rotellina, con le frecce o i tasti su/giù.
//     Il giocatore che ha fatto l'accesso da questo telefono è evidenziato in giallo; all'apertura la lista va da lui ---
export let rankScroll = 0, rankScrollT = 0, rankDrag = null;
export const RIGHE_VISTE = 10, RIGA_H = 19;
const rankMio = r => !!(me.nome && r && String(r.nome).toUpperCase() === String(me.nome).toUpperCase());
export function rankMax() { return Math.max(0, ((rank && rank.top) ? rank.top.length : 0) - RIGHE_VISTE); }
export function rankVai(v) { rankScrollT = Math.max(0, Math.min(rankMax(), v)); }
function rankSuMe() { const i = rank && rank.top ? rank.top.findIndex(rankMio) : -1; rankVai(i >= 0 ? i - 4 : 0); rankScroll = rankScrollT; }
export function frecciaSu(x, y) { for (let i = 0; i < 5; i++) P(x + 13 - i, y + 5 + i, 1 + i * 2, 1, '#ffffff'); }
export function frecciaGiu(x, y) { for (let i = 0; i < 5; i++) P(x + 13 - i, y + 11 - i, 1 + i * 2, 1, '#ffffff'); }
function drawRankLista() {
  const cols = ['#c98a12', '#7d8590', '#a5602c'], top = rank.top;
  rankScroll += (rankScrollT - rankScroll) * 0.3; if (Math.abs(rankScrollT - rankScroll) < 0.01) rankScroll = rankScrollT;
  X.save(); X.beginPath(); X.rect(10, 37, 160, 186); X.clip();
  const i0 = Math.max(0, Math.floor(rankScroll)), i1 = Math.min(top.length, i0 + RIGHE_VISTE + 1);
  for (let i = i0; i < i1; i++) {
    const r = top[i], y = Math.round(44 + (i - rankScroll) * RIGA_H);
    if (rankMio(r)) P(11, y - 4, 154, 15, '#ffd23f');
    text((i + 1) + '.', 31, y, { c: cols[i] || '#7a4a14', o: null, a: 'r' });
    text(r.nome, 35, y, { c: '#3a2108', o: null, a: 'l' });
    text(String(r.colonne), 162, y, { c: '#3a2108', o: null, a: 'r' });
  }
  X.restore();
  if (top.length > RIGHE_VISTE) {   // barra di scorrimento
    const hTot = 182, hb = Math.max(14, Math.round(hTot * RIGHE_VISTE / top.length)), yb = 39 + Math.round((hTot - hb) * (rankScroll / rankMax()));
    P(167, 39, 2, hTot, '#e8d6b0'); P(166, yb, 4, hb, '#c98a12');
  }
  const pos = top.findIndex(rankMio);
  if (me.nome && me.best > 0) text(tr('TU: ', 'YOU: ') + me.best + tr(' COLONNE', ' COLUMNS'), W / 2, 230, { c: '#2e3192', o: null });
}

export let availabilityCheck = 0;
function applicaStatoServer(d) {
  const prima = giocoFermo();
  statoServer = d;
  if (state === 'locked' && prima !== giocoFermo()) setState('locked');
  if (!d.attivo && ['play', 'ready', 'countdown', 'paused'].includes(state)) {
    finishRun();
    setState('locked');
  } else if (d.attivo && state === 'locked' && tm.mode !== 'locked') {
    setState('menu');
  }
}
export async function aggiornaDisponibilita() {
  const x = await api('stato');
  if (x.status === 200) applicaStatoServer(x.d);
}
export let corsa = null;          // partita in corso: gettone chiesto al server all'inizio
export let ultimoLavoro = null;   // salvataggio dell'ultima partita finita
export let pendingSave = null;    // miglior partita da salvare dopo l'iscrizione
export let daRiprovare = null;    // partita non salvata per mancanza di rete
export let formOpen = false;

export async function api(path, body) { return FC.api(path, body); }
export function salvaMe() {
  if (me.token) { store.set(KR.nome, me.nome); store.set(KR.best, me.best || 0); }
  else { store.del(KR.nome); store.del(KR.best); }
}
export function esci() { me = { token: null, nome: '', best: 0 }; salvaMe(); }

export function iniziaCorsa() {
  corsa = { run: api('partita', { token: me.token }).then(x => (x.status === 200 && x.d.run) || null) };
  ultimoLavoro = null;
  if (daRiprovare && me.token) { const j = daRiprovare; daRiprovare = null; doSave(j); }
}
export function chiudiCorsa(colonne) {
  const c = corsa; corsa = null;
  if (!c) return;
  if (colonne <= 0) { ultimoLavoro = null; return; }
  const job = { run: c.run, colonne: Math.floor(colonne), stato: '' };
  ultimoLavoro = job;
  if (!me.token) { if (!pendingSave || job.colonne > pendingSave.colonne) pendingSave = job; return; }
  doSave(job);
}
export async function doSave(job) {
  job.stato = 'saving';
  const run = await job.run;
  if (!run) { job.stato = 'offline'; return; }
  const x = await api('punteggio', { token: me.token, run, colonne: job.colonne });
  if (x.status === 200 && x.d.ok) {
    me.best = x.d.best; salvaMe();
    job.stato = x.d.nuovoRecord ? 'record' : 'saved';
  } else if (x.status === 401 || x.status === 403) {
    esci(); job.stato = '';
    if (x.status === 401) pendingSave = job;
  } else if (x.status === 409) job.stato = 'saved';
  else if (x.status === 422) job.stato = 'rifiutato';
  else {
    job.stato = x.status === 0 ? 'offline' : 'errore';
    if (!daRiprovare || job.colonne > daRiprovare.colonne) daRiprovare = job;
  }
}

async function controllaClassifica() {
  const now = Date.now();
  if (now - rankCheckT < 30000) return;
  rankCheckT = now;
  const x = await api('classifica');
  if (x.status === 200) { rankVisible = !!x.d.visibile; if (x.d.visibile) rank = { stato: 'ok', visibile: true, top: x.d.top || [] }; }
}
export async function caricaClassifica() {
  rank = { stato: 'carico' };
  const x = await api('classifica');
  if (x.status !== 200) { rank = { stato: 'errore' }; return; }
  rankVisible = !!x.d.visibile; rankCheckT = Date.now();
  rank = { stato: 'ok', visibile: !!x.d.visibile, top: x.d.top || [] };
  rankSuMe();
}
export let ioFatto = false;export async function controllaIscrizione() {
  if (!me.token) { ioFatto = true; apriForm(); return; }
  const x = await api('io', { token: me.token });
  if (x.status === 200 && x.d.ok) {
    me.nome = x.d.nome; me.best = x.d.best; salvaMe();
    // consenso già dato da un altro dispositivo: non si richiedono i termini
    if (!consenso && x.d.terminiVersione === TERMINI_V) { salvaConsenso({ v: TERMINI_V, termini: true, t: Date.now() }); }
  } else if (x.status === 401 || x.status === 403) { esci(); apriForm(); }
  ioFatto = true;
}

export function drawRank() {
  dim(0.35);
  text(tr('CLASSIFICA', 'LEADERBOARD'), W / 2, 12, { s: 2, c: '#ffe14d', c2: '#f5a91d' });
  panel(8, 34, 164, 230);
  const cc = { c: '#7a4a14', o: null };
  if (rank.stato === 'carico') { text(tr('CARICAMENTO...', 'LOADING...'), W / 2, 140, cc); return; }
  if (rank.stato === 'errore') { text(tr('SENZA RETE', 'OFFLINE'), W / 2, 134, cc); text(tr('RIPROVA PIÙ TARDI', 'TRY AGAIN LATER'), W / 2, 148, cc); return; }
  if (!rank.visibile) { text(tr('CLASSIFICA NON', 'LEADERBOARD NOT'), W / 2, 134, cc); text(tr('ANCORA DISPONIBILE', 'AVAILABLE YET'), W / 2, 148, cc); return; }
  if (!rank.top.length) { text(tr('ANCORA NESSUN', 'NO SCORES'), W / 2, 134, cc); text(tr('PUNTEGGIO', 'YET'), W / 2, 148, cc); return; }
  drawRankLista();
}

// Variabili di questo modulo che altri moduli devono poter assegnare (un import non si può riassegnare):
export const assegnaStatoServer = (v) => (statoServer = v);
export const assegnaMe = (v) => (me = v);
export const assegnaRankScroll = (v) => (rankScroll = v);
export const assegnaRankDrag = (v) => (rankDrag = v);
export const assegnaAvailabilityCheck = (v) => (availabilityCheck = v);
export const assegnaCorsa = (v) => (corsa = v);
export const assegnaUltimoLavoro = (v) => (ultimoLavoro = v);
export const assegnaPendingSave = (v) => (pendingSave = v);
export const assegnaDaRiprovare = (v) => (daRiprovare = v);
export const assegnaFormOpen = (v) => (formOpen = v);

// Esegue ciò che va fatto all'avvio (disegni, assegnazioni, ascoltatori). Lo chiama avviaGioco() nell'ordine originale, quando FC e la pagina sono pronti.
export function iniziaReteENotifiche() {
  FC.versione = TERMINI_V;   // il ponte la manda al server insieme al consenso
  consenso = (() => { try { const c = JSON.parse(localStorage.getItem(CONS_KEY) || 'null'); return c && c.v === TERMINI_V && c.termini ? c : null; } catch (e) { return null; } })();
  tVelo = document.getElementById('fc-termini'),
  tOk = document.getElementById('fc-t-ok'),
  tSi = document.getElementById('fc-t-si'),
  tNo = document.getElementById('fc-t-no'),
  tMsg = document.getElementById('fc-t-msg');
  tOk.addEventListener('change', () => { tSi.disabled = !tOk.checked; tMsg.textContent = ''; });
  tNo.addEventListener('click', () => { tMsg.textContent = TESTI_TERMINI[LANG === 'en' ? 'en' : 'it'].rifiuto; });
  tVelo.addEventListener('keydown', e => e.stopPropagation());
  tSi.addEventListener('click', () => {
    if (!tOk.checked) return;
    salvaConsenso({ v: TERMINI_V, termini: true, t: Date.now() });
    tVelo.hidden = true; formOpen = false;
    try { cv.focus({ preventScroll: true }); } catch (e) {}
    if (me.token) api('termini', { token: me.token, termini: true });
    const f = terminiDopo; terminiDopo = null; if (f) f();
  });
  KR = { nome: 'fc_nome_' + FC.uid, best: 'fc_record_' + FC.uid };
  me = { token: FC.uid, nome: store.get(KR.nome) || '', best: +store.get(KR.best) || 0 };
  window.addEventListener('online', () => { if (daRiprovare && me.token) { const j = daRiprovare; daRiprovare = null; doSave(j); } });
  api('osserva-stato', { suCambio: applicaStatoServer });
  setTimeout(() => { ioFatto = true; }, 6000);   // senza risposta del server si prosegue lo stesso
}
