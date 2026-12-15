// UNICO modulo del gioco che parla con Firebase: accesso, claim, letture di Firestore e callable delle Functions.
// Il resto del gioco (gioco.js, scripts/gioco.ts, la fisica) non importa mai Firebase: chiede qui.
// Il gioco (gioco.js, pensato per un server REST) chiama api("classifica" | "stato" | "io" | "partita" | ...) e riceve { status, d };
// qui le chiamate diventano Cloud Functions (functions/src/flappy.ts) e letture di Firestore protette dalle regole.
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc, onSnapshot } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { puoGestire, puoGiocare } from "../accesso";
import { normalizzaImpostazioni, statoGioco } from "../../../functions/lib/flappyLogica.js";
import { db } from "../../../../../app/src/lib/db";
import { auth, functions } from "../../../../../app/src/lib/firebase";
import { leggiClaims } from "../../../../../app/src/scripts/area/stato";

export type Risposta = { status: number; d: Record<string, unknown> };

/** Stato HTTP che il gioco si aspetta per ogni codice d'errore delle Functions. */
const STATO: Record<string, number> = {
  "invalid-argument": 400, unauthenticated: 401, "permission-denied": 403, "not-found": 404, "already-exists": 409,
  aborted: 409, "out-of-range": 422, unavailable: 503, "failed-precondition": 503, internal: 500,
};
/** Messaggi dell'errore «non disponibile» che sono risposte nostre (gioco fermo), non problemi di rete. */
const CODICI_NOSTRI = new Set(["gioco-disattivato", "gioco-in-pausa"]);

const chiama = async (nome: string, dati: Record<string, unknown> = {}): Promise<Risposta> => {
  try {
    const r = await httpsCallable(functions, nome, { timeout: 9000 })(dati);
    return { status: 200, d: (r.data ?? {}) as Record<string, unknown> };
  } catch (e) {
    const { code = "", message = "" } = e as { code?: string; message?: string };
    const c = code.replace(/^functions\//, "");
    if (!navigator.onLine || c === "deadline-exceeded" || (c === "unavailable" && !CODICI_NOSTRI.has(message))) return { status: 0, d: {} };
    return { status: STATO[c] ?? 500, d: { errore: message } };
  }
};

const lettura = async (f: () => Promise<Record<string, unknown>>): Promise<Risposta> => {
  try { return { status: 200, d: await f() }; }
  catch (e) { return { status: (e as { code?: string }).code === "permission-denied" ? 403 : 0, d: {} }; }
};

/** Le chiamate del gioco. `versioneTermini` è la versione dei termini che gioco.js imposta appena parte. */
export const creaApi = (uid: string, versioneTermini: () => string | undefined, adesso: () => number = Date.now) => {
  // Cache alimentata via onSnapshot su flappy/impostazioni per evitare polling da Firestore ogni 3s.
  let cacheImp: ReturnType<typeof normalizzaImpostazioni> | null = null;
  let osservaAvviato = false;
  const leggiImpostazioni = async () => cacheImp ?? normalizzaImpostazioni((await getDoc(doc(db, "flappy/impostazioni"))).data());

  return async (path: string, body: Record<string, unknown> = {}): Promise<Risposta> => {
    switch (path) {
      case "osserva-stato": {
        const suCambio = typeof body.suCambio === "function" ? (body.suCambio as (d: Record<string, unknown>) => void) : null;
        if (!osservaAvviato && typeof onSnapshot === "function") {
          osservaAvviato = true;
          try {
            onSnapshot(doc(db, "flappy/impostazioni"), (s) => {
              cacheImp = normalizzaImpostazioni(s.data());
              suCambio?.(statoGioco(cacheImp, adesso()));
            }, () => { cacheImp = null; osservaAvviato = false; });
          } catch { osservaAvviato = false; }
        }
        return { status: 200, d: { ok: true } };
      }
      case "stato": return lettura(async () => statoGioco(await leggiImpostazioni(), adesso()));
      case "classifica": return lettura(async () => {
        if (!(await leggiImpostazioni()).classificaVisibile) return { ok: true, visibile: false };
        const s = await getDoc(doc(db, "flappy/classifica"));
        const top = ((s.data()?.top ?? []) as { n: string; c: number }[]).map((v) => ({ nome: v.n, colonne: v.c }));
        return { ok: true, visibile: true, top };
      });
      case "io": return chiama("flappyIo");
      case "iscrizione": case "cambia-nome": {
        const r = await chiama("flappyNome", { nome: body.nuovo ?? body.nome });
        return r.status === 200 ? { status: 200, d: { ...r.d, token: uid } } : r;
      }
      case "partita": return chiama("flappyPartita");
      case "punteggio": return chiama("flappyPunteggio", { run: body.run, colonne: body.colonne });
      case "termini": return chiama("flappyConsenso", { versione: versioneTermini() });   // termini accettati
      default: return { status: 404, d: { errore: "non-trovato" } };
    }
  };
};

/** Accesso quando /gioco si apre da solo (app sulla Home, indirizzo diretto): niente area da cui ereditare, si fa qui.
 *  Chi può giocare: ha fatto l'accesso, è iscritto e ha dato il consenso. Gli altri tornano all'area.
 *  Risolve una sola volta, con chi gioca e se gestisce il gioco. */
export const attendiGiocatore = (): Promise<{ uid: string; isAdmin: boolean }> =>
  new Promise((risolvi) => {
    let partito = false;
    onAuthStateChanged(auth, async (u) => {
      if (partito) return;
      if (!u) { location.replace("/area"); return; }            // chi non ha fatto l'accesso lo fa nell'area
      const claims = await leggiClaims(u, localStorage).catch(() => null);
      if (!puoGiocare(claims)) { location.replace("/area"); return; }
      partito = true;
      risolvi({ uid: u.uid, isAdmin: puoGestire(claims) });
    });
  });
