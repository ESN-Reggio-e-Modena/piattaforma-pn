// Flappy Canary dentro il progetto del sito: classifica, stato del gioco (stop e pause), nomi, notifiche push e gestione.
// Chi gioca è chi ha accesso all'area riservata (claim iscritto + consenso);
// chi gestisce è chi ha un ruolo del pannello (comunicazione, organizzatore, dev).
//
// Firestore (tutto chiuso ai client tranne quanto scritto in firestore.rules):
//   flappy/impostazioni     classificaVisibile, giocoAttivo, periodiStop[]     (lo leggono i giocatori)
//   flappy/classifica       top[{n, c, t}] ordinata                            (la leggono i giocatori se la classifica è visibile)
//   flappy/classificaDaRifare  c'è se un aggiornamento della classifica è fallito
//   flappyGiocatori/{uid}   nome, record, partite, rifiutati, storico, bloccato
//   flappyNomi/{chiave}     a chi appartiene un nome (niente doppioni)
//   flappyConsensi/{uid}    termini accettati (versione, data)
//   flappyCorse/{uid}       la partita in corso (serve a validare il salvataggio del punteggio)
import { randomBytes } from "node:crypto";
import type { Transaction } from "firebase-admin/firestore";
import { HttpsError, onCall, type CallableRequest, type FunctionsErrorCode } from "firebase-functions/v2/https";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { auth, db } from "../../lib/admin.js";
import {
  COLONNE_MAX, DURATA_CORSA_MAX, IMPOSTAZIONI_INIZIALI, normalizzaImpostazioni, ordinaClassifica, plausibile,
  statoGioco, stopPN, tempoMinimo, unisciStop, type Impostazioni, type VoceClassifica,
} from "./lib/flappyLogica.js";
import { chiaveNome, formatoValido, nomeVietato, pulisciNome } from "./lib/flappyNomi.js";
import { richiediIscritto, richiediRuolo } from "../../lib/permessi.js";

const OPZIONI = { region: "europe-west1", cors: true, invoker: "public" as const, concurrency: 80, maxInstances: 20, timeoutSeconds: 30 };
/** L'errore arriva al gioco con `message` = codice (es. «nome-preso») e `code` che il gioco traduce in stato HTTP. */
const no = (code: FunctionsErrorCode, codice: string): never => { throw new HttpsError(code, codice); };

const richiediGiocatore = (req: CallableRequest): string => {
  richiediIscritto(req);
  if ((req.auth!.token as Record<string, unknown>).consenso !== true) no("permission-denied", "consenso-mancante");
  return req.auth!.uid;
};
const RUOLI_GESTIONE = ["comunicazione", "organizzatore"] as const; // dev passa sempre (vedi richiediRuolo)

const REF_IMP = () => db.doc("flappy/impostazioni");
const REF_CLASSIFICA = () => db.doc("flappy/classifica");
const giocatore = (uid: string) => db.doc(`flappyGiocatori/${uid}`);

/** Prima volta in assoluto (le impostazioni non esistono ancora): si programmano gli stop della PN. Poi si cambiano dal pannello e non si toccano più. */
export const assicuraImpostazioni = async (): Promise<boolean> =>
  db.runTransaction(async (t) => {
    const s = await t.get(REF_IMP());
    if (s.exists) return false;
    t.set(REF_IMP(), { ...IMPOSTAZIONI_INIZIALI, periodiStop: stopPN() });
    return true;
  });

export const leggiImpostazioni = async (): Promise<Impostazioni> => {
  const s = await REF_IMP().get();
  return s.exists ? normalizzaImpostazioni(s.data()) : { ...IMPOSTAZIONI_INIZIALI };
};

const verificaDisponibilita = async (now: number): Promise<void> => {
  const st = statoGioco(await leggiImpostazioni(), now);
  if (!st.attivo) no("unavailable", st.motivo ?? "gioco-disattivato");
};

/** L'email non si copia in Firestore: l'elenco di gestione la legge dall'account (Auth). I documenti più vecchi possono avere ancora un campo `email`, che non si usa. */
type Giocatore = {
  nome: string; chiave: string; best: number; bestAt: number | null; bestDur: number | null;
  partite: number; rifiutati: number; ultimoRifiuto: { colonne: number; d: number; t: number } | null;
  creato: number; ultima: number | null; storico: { colonne: number; d: number; t: number }[]; bloccato: boolean;
};

/** Ricostruisce la classifica pubblica da tutti i giocatori.
 *  I giocatori si leggono fuori dalla transazione: dentro, la lettura bloccherebbe i documenti di tutti e farebbe aspettare
 *  (o fallire) i salvataggi degli altri quando molti giocano insieme. Una lettura fatta dopo un salvataggio lo vede sempre;
 *  per non far sovrascrivere una classifica più nuova da una ricostruzione lenta, vince la lettura più recente (`letto`, in µs). */
export const ricostruisciClassifica = async (): Promise<void> => {
  const snap = await db.collection("flappyGiocatori").where("best", ">", 0).get();
  const rt = (snap as { readTime?: { seconds: number; nanoseconds: number } }).readTime;
  const letto = rt ? rt.seconds * 1e6 + Math.floor(rt.nanoseconds / 1e3) : Date.now() * 1000;
  const top: VoceClassifica[] = snap.docs
    .map((d) => d.data() as Giocatore)
    .filter((g) => !g.bloccato)
    .map((g) => ({ n: g.nome, c: g.best, t: g.bestAt ?? 0 }))
    .sort(ordinaClassifica);
  await db.runTransaction(async (t) => {
    const c = await t.get(REF_CLASSIFICA());
    if (c.exists && ((c.get("letto") as number | undefined) ?? 0) > letto) return;   // c'è già una classifica più nuova
    t.set(REF_CLASSIFICA(), { top, aggiornato: Date.now(), letto });
  });
};

/** Segna che la classifica va rifatta: la rifà la Function di gestione al giro dopo. */
const REF_DA_RIFARE = () => db.doc("flappy/classificaDaRifare");

/** Per i giocatori: il punteggio o il nome è già salvato, quindi se la classifica non si aggiorna (es. troppi record nello
 *  stesso istante) la richiesta non fallisce: si segna da rifare e ci pensa il controllo di ogni minuto. */
const aggiornaClassifica = async (): Promise<void> => {
  try {
    await ricostruisciClassifica();
  } catch (e) {
    console.warn("classifica-non-aggiornata", e);
    await REF_DA_RIFARE().set({ t: Date.now() }).catch(() => undefined);
  }
};

/** Rifà la classifica se una ricostruzione era fallita. Il segno si toglie prima di rileggere: un record salvato prima è incluso. */
export const rifaiClassificaSeServe = async (): Promise<boolean> => {
  if (!(await REF_DA_RIFARE().get()).exists) return false;
  await REF_DA_RIFARE().delete();
  await aggiornaClassifica();
  return true;
};

// ---------------------------------------------------------------------
// Giocatore
// ---------------------------------------------------------------------
const consensoRef = (uid: string) => db.doc(`flappyConsensi/${uid}`);

export const flappyIoGestore = async (req: CallableRequest) => {
  const uid = richiediGiocatore(req);
  const [s, c] = await Promise.all([giocatore(uid).get(), consensoRef(uid).get()]);
  // termini accettati e notifiche scelte si ricordano sul server: valgono su tutti i dispositivi della persona
  const consenso = { terminiVersione: (c.get("versione") as string | undefined) ?? null };
  if (!s.exists) return { ok: true as const, nome: "", best: 0, senzaNome: true, ...consenso };
  const g = s.data() as Giocatore;
  if (g.bloccato) no("permission-denied", "bloccato");
  return { ok: true as const, nome: g.nome, best: g.best || 0, senzaNome: false, ...consenso };
};

/** Termini e condizioni accettati (con la versione): la manda il gioco al primo avvio e ogni volta che si cambia. */
export const flappyConsensoGestore = async (req: CallableRequest<{ versione?: string }>) => {
  const uid = richiediGiocatore(req);
  const versione = req.data?.versione;
  if (versione !== undefined && (typeof versione !== "string" || versione.length < 1 || versione.length > 40)) no("invalid-argument", "versione-non-valida");
  const ref = consensoRef(uid);
  const prima = await ref.get();
  const now = Date.now();
  await ref.set({
    ...(versione && prima.get("versione") !== versione ? { versione, accettatiAt: now } : {}),
    aggiornato: now,
  }, { merge: true });
  return { ok: true as const };
};

/** Primo nome o cambio nome: il nuovo si prenota (niente doppioni), poi si libera il vecchio. */
export const assegnaNome = async (uid: string, grezzo: unknown, now: number): Promise<{ nome: string; best: number }> => {
  const nome = pulisciNome(grezzo);
  if (!formatoValido(nome)) no("invalid-argument", "nome-non-valido");
  if (nomeVietato(nome)) no("invalid-argument", "nome-vietato");
  const chiave = chiaveNome(nome);
  const best = await db.runTransaction(async (t: Transaction) => {
    const gRef = giocatore(uid), nRef = db.doc(`flappyNomi/${chiave}`);
    const [g, n] = await Promise.all([t.get(gRef), t.get(nRef)]);
    const prima = g.exists ? (g.data() as Giocatore) : null;
    if (prima?.bloccato) no("permission-denied", "bloccato");
    if (n.exists && n.get("uid") !== uid) no("already-exists", "nome-preso");
    const vecchia = prima && prima.chiave !== chiave ? await t.get(db.doc(`flappyNomi/${prima.chiave}`)) : null;
    t.set(nRef, { uid });
    if (vecchia?.exists && vecchia.get("uid") === uid) t.delete(vecchia.ref);
    if (prima) t.update(gRef, { nome, chiave });
    else {
      const nuovo: Giocatore = {
        nome, chiave, best: 0, bestAt: null, bestDur: null, partite: 0, rifiutati: 0, ultimoRifiuto: null,
        creato: now, ultima: null, storico: [], bloccato: false,
      };
      t.set(gRef, nuovo);
    }
    return prima?.best ?? 0;
  });
  if (best > 0) await aggiornaClassifica();
  return { nome, best };
};

export const flappyNomeGestore = async (req: CallableRequest<{ nome?: string }>) => {
  const uid = richiediGiocatore(req);
  const r = await assegnaNome(uid, req.data?.nome, Date.now());
  return { ok: true as const, ...r };
};

export const flappyPartitaGestore = async (req: CallableRequest) => {
  const uid = richiediGiocatore(req);
  const now = Date.now();
  await verificaDisponibilita(now);
  const g = await giocatore(uid).get();
  if (!g.exists) no("unauthenticated", "non-iscritto");
  if ((g.data() as Giocatore).bloccato) no("permission-denied", "bloccato");
  const n = randomBytes(6).toString("hex");
  await db.doc(`flappyCorse/${uid}`).set({ t: now, n });
  return { ok: true as const, run: `${now}.${n}` };
};

export const flappyPunteggioGestore = async (req: CallableRequest<{ run?: string; colonne?: number }>) => {
  const uid = richiediGiocatore(req);
  const now = Date.now();
  await verificaDisponibilita(now);
  const colonne = Number(req.data?.colonne);
  const run = String(req.data?.run ?? "");
  if (!Number.isInteger(colonne) || colonne < 1 || colonne > COLONNE_MAX) no("invalid-argument", "numero-colonne-non-valido");

  const esito = await db.runTransaction(async (t) => {
    const cRef = db.doc(`flappyCorse/${uid}`), gRef = giocatore(uid);
    const [c, gs] = await Promise.all([t.get(cRef), t.get(gRef)]);
    if (!gs.exists) no("unauthenticated", "non-iscritto");
    const g = gs.data() as Giocatore;
    if (g.bloccato) no("permission-denied", "bloccato");
    if (!c.exists) no("aborted", "partita-gia-salvata");        // già salvata (o mai iniziata): il gioco la considera fatta
    if (`${c.get("t")}.${c.get("n")}` !== run) no("invalid-argument", "partita-non-valida");
    const eta = now - (c.get("t") as number);
    if (eta < 0 || eta > DURATA_CORSA_MAX) no("invalid-argument", "partita-scaduta");
    t.delete(cRef);                                             // ogni partita si salva una volta sola
    const secondi = Math.round(eta / 100) / 10;
    if (!plausibile(colonne, secondi)) {
      t.update(gRef, { rifiutati: (g.rifiutati || 0) + 1, ultimoRifiuto: { colonne, d: secondi, t: now } });
      return { rifiutato: true as const };
    }
    const record = colonne > (g.best || 0);
    t.update(gRef, {
      partite: (g.partite || 0) + 1, ultima: now,
      storico: [{ colonne, d: secondi, t: now }, ...(g.storico || [])].slice(0, 10),
      ...(record ? { best: colonne, bestAt: now, bestDur: secondi } : {}),
    });
    return { rifiutato: false as const, record, best: record ? colonne : g.best };
  });
  if (esito.rifiutato) return no("out-of-range", "troppo-veloce");
  if (esito.record) await aggiornaClassifica();
  return { ok: true as const, nuovoRecord: esito.record, best: esito.best };
};

// ---------------------------------------------------------------------
// Gestione (pannello nell'area, in basso)
// ---------------------------------------------------------------------
type Gestione = {
  azione?: string; id?: string; nome?: string; bloccato?: boolean; conferma?: string;
  classificaVisibile?: boolean; giocoAttivo?: boolean; periodiStop?: unknown;
};
const idValido = (id: unknown): string => {
  if (typeof id !== "string" || !/^[A-Za-z0-9]{1,128}$/.test(id)) no("invalid-argument", "id-non-valido");
  return id as string;
};
/** Email dei giocatori, lette dagli account (a blocchi di 100, il massimo di getUsers). */
const emailDa = async (ids: string[]): Promise<Map<string, string>> => {
  const email = new Map<string, string>();
  for (let i = 0; i < ids.length; i += 100) {
    const { users } = await auth.getUsers(ids.slice(i, i + 100).map((uid) => ({ uid })));
    for (const u of users) if (u.email) email.set(u.uid, u.email);
  }
  return email;
};
const AZZERA = { best: 0, bestAt: null, bestDur: null, partite: 0, rifiutati: 0, ultimoRifiuto: null, storico: [] };

export const flappyGestioneGestore = async (req: CallableRequest<Gestione>) => {
  richiediRuolo(req, ...RUOLI_GESTIONE);
  const d = req.data ?? {};
  const now = Date.now();
  switch (d.azione) {
    case "elenco": {
      const imp = await leggiImpostazioni();
      const consensi = new Map((await db.collection("flappyConsensi").get()).docs.map((s) => [s.id, s.data() as { versione?: string; accettatiAt?: number }]));
      const ordinati = (await db.collection("flappyGiocatori").get()).docs
        .map((s) => ({ id: s.id, ...(s.data() as Giocatore) }))
        .sort((a, b) => b.best - a.best || (a.bestAt ?? 0) - (b.bestAt ?? 0));
      const email = await emailDa(ordinati.map((g) => g.id));
      const giocatori = ordinati
        .map((g) => ({
          id: g.id, nome: g.nome, email: email.get(g.id) ?? null, best: g.best, bestAt: g.bestAt, bestDur: g.bestDur,
          minimo: Math.round(tempoMinimo(g.best) * 10) / 10, partite: g.partite, rifiutati: g.rifiutati,
          ultimoRifiuto: g.ultimoRifiuto, creato: g.creato, ultima: g.ultima, storico: g.storico, bloccato: g.bloccato,
          terminiVersione: consensi.get(g.id)?.versione ?? null, terminiAt: consensi.get(g.id)?.accettatiAt ?? null,
        }));
      return { ok: true as const, giocatori, impostazioni: imp, stato: statoGioco(imp, now), ora: now };
    }
    case "stop-pn": {
      // aggiunge gli stop delle sessioni della PN (11-13 dicembre) a quelli già programmati, senza doppioni
      const corrente = await leggiImpostazioni();
      const imp = normalizzaImpostazioni({ ...corrente, periodiStop: unisciStop(corrente.periodiStop, stopPN()) });
      await REF_IMP().set(imp);
      return { ok: true as const, impostazioni: imp };
    }
    case "impostazioni": {
      const corrente = await leggiImpostazioni();
      const imp = normalizzaImpostazioni({
        classificaVisibile: d.classificaVisibile === undefined ? corrente.classificaVisibile : d.classificaVisibile,
        giocoAttivo: d.giocoAttivo === undefined ? corrente.giocoAttivo : d.giocoAttivo,
        periodiStop: d.periodiStop === undefined ? corrente.periodiStop : d.periodiStop,
      });
      await REF_IMP().set(imp);
      return { ok: true as const, impostazioni: imp };
    }
    case "rinomina": {
      const id = idValido(d.id);
      const s = await giocatore(id).get();
      if (!s.exists) no("not-found", "non-trovato");
      await assegnaNome(id, d.nome, now);
      return { ok: true as const };
    }
    case "azzera":
    case "blocca": {
      const id = idValido(d.id);
      const ref = giocatore(id);
      if (!(await ref.get()).exists) no("not-found", "non-trovato");
      await ref.update(d.azione === "azzera" ? AZZERA : { bloccato: d.bloccato === true });
      await ricostruisciClassifica();
      return { ok: true as const };
    }
    case "elimina": {
      const id = idValido(d.id);
      const s = await giocatore(id).get();
      if (!s.exists) no("not-found", "non-trovato");
      const g = s.data() as Giocatore;
      const nRef = db.doc(`flappyNomi/${g.chiave}`);
      const batch = db.batch();
      batch.delete(s.ref);
      batch.delete(db.doc(`flappyCorse/${id}`));
      if ((await nRef.get()).get("uid") === id) batch.delete(nRef);
      await batch.commit();
      await ricostruisciClassifica();
      return { ok: true as const };
    }
    case "azzera-tutti": {
      if (d.conferma !== "AZZERA") no("invalid-argument", "conferma-mancante");
      const docs = (await db.collection("flappyGiocatori").get()).docs;
      for (let i = 0; i < docs.length; i += 400) {
        const batch = db.batch();
        docs.slice(i, i + 400).forEach((s) => batch.update(s.ref, AZZERA));
        await batch.commit();
      }
      await ricostruisciClassifica();
      return { ok: true as const, azzerati: docs.length };
    }
    default: return no("invalid-argument", "azione-sconosciuta");
  }
};

export const flappyIo = onCall(OPZIONI, flappyIoGestore);
export const flappyNome = onCall(OPZIONI, flappyNomeGestore);
export const flappyConsenso = onCall(OPZIONI, flappyConsensoGestore);
export const flappyPartita = onCall(OPZIONI, flappyPartitaGestore);
export const flappyPunteggio = onCall(OPZIONI, flappyPunteggioGestore);
export const flappyGestione = onCall({ ...OPZIONI, timeoutSeconds: 120 }, flappyGestioneGestore);

/** Ogni minuto: sistema le impostazioni iniziali e rifà la classifica se un aggiornamento era fallito. */
export const flappyRipresaAuto = onSchedule(
  { schedule: "every 1 minutes", region: "europe-west1", timeZone: "Europe/Rome", retryCount: 0 },
  async () => {
    await assicuraImpostazioni();
    await rifaiClassificaSeServe().catch((e) => console.warn("classifica-da-rifare", e));
  },
);

