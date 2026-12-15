// Logica pura di Flappy Canary (nessun accesso a Firestore): stato del gioco, plausibilità dei punteggi, ordinamento.
// I numeri (spaziatura, velocità, sessioni della PN) stanno in flappyConfig.ts e la fisica in flappyFisica.ts.
import { SESSIONI_PN } from "./flappyConfig.js";
import { tempoMinimoCorsa } from "./flappyFisica.js";

export const ORA = 3600 * 1000;
/** Una partita può essere salvata entro 3 ore da quando è iniziata. */
export const DURATA_CORSA_MAX = 3 * ORA;
export const COLONNE_MAX = 10_000_000;

export type PeriodoStop = { inizio: number; fine: number; etichetta?: string };
export type Impostazioni = { classificaVisibile: boolean; giocoAttivo: boolean; periodiStop: PeriodoStop[] };

export const IMPOSTAZIONI_INIZIALI: Impostazioni = { classificaVisibile: true, giocoAttivo: true, periodiStop: [] };

/** Rende sicuro ciò che arriva da Firestore o dal client: tipi giusti, periodi validi, al massimo 50. */
export const normalizzaImpostazioni = (x: unknown): Impostazioni => {
  const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
  const periodi = Array.isArray(o.periodiStop) ? o.periodiStop : [];
  return {
    classificaVisibile: o.classificaVisibile === undefined ? true : o.classificaVisibile === true,
    giocoAttivo: o.giocoAttivo === undefined ? true : o.giocoAttivo === true,
    periodiStop: periodi
      .slice(0, 50)
      .map((p) => p as Record<string, unknown>)
      .filter((p) => p && Number.isFinite(+(p.inizio as number)) && Number.isFinite(+(p.fine as number)) && +(p.fine as number) > +(p.inizio as number))
      .map((p) => ({
        inizio: +(p.inizio as number),
        fine: +(p.fine as number),
        ...(typeof p.etichetta === "string" && p.etichetta.trim() ? { etichetta: p.etichetta.trim().slice(0, 80) } : {}),
      })),
  };
};

export type StatoGioco = { attivo: boolean; motivo: "gioco-disattivato" | "gioco-in-pausa" | null; ripresa: number | null };

/** Gli stop del gioco durante la IV PN (11-13 dicembre 2026): il gioco si ferma durante le sessioni e si gioca tra una e l'altra.
 *  Orari di Modena: a dicembre è l'ora solare (UTC+1). */
const modena = (giorno: number, hhmm: string): number => {
  const [h, m] = hhmm.split(":").map(Number) as [number, number];
  return Date.UTC(2026, 11, giorno, h - 1, m);
};
export const stopPN = (): PeriodoStop[] =>
  SESSIONI_PN.map(([g, da, a]) => ({ inizio: modena(g, da), fine: modena(g, a), etichetta: `Sessione ${g}/12` }));

/** Unisce gli stop nuovi a quelli già presenti, senza doppioni (stesso inizio e stessa fine), in ordine di tempo. */
export const unisciStop = (attuali: PeriodoStop[], nuovi: PeriodoStop[]): PeriodoStop[] => {
  const chiave = (p: PeriodoStop) => `${p.inizio}-${p.fine}`;
  const visti = new Set(attuali.map(chiave));
  return [...attuali, ...nuovi.filter((p) => !visti.has(chiave(p)))].sort((a, b) => a.inizio - b.inizio).slice(0, 50);
};

/** Il gioco è giocabile adesso? (interruttore admin e periodi di stop programmati) */
export const statoGioco = (imp: Impostazioni, now: number): StatoGioco => {
  const stop = imp.periodiStop.find((p) => p.inizio <= now && now < p.fine);
  return {
    attivo: imp.giocoAttivo && !stop,
    motivo: !imp.giocoAttivo ? "gioco-disattivato" : stop ? "gioco-in-pausa" : null,
    ripresa: stop ? stop.fine : null,
  };
};

/** Secondi minimi per quel numero di colonne (stessa fisica del gioco, con un po' di tolleranza). */
export const tempoMinimo = (colonne: number): number => tempoMinimoCorsa(colonne);
/** Un risultato è plausibile se non è stato fatto più in fretta di quanto permetta la velocità massima (con 3 s di tolleranza). */
export const plausibile = (colonne: number, secondi: number): boolean => secondi + 3 >= 0.92 * tempoMinimo(colonne);

export type VoceClassifica = { n: string; c: number; t: number };
/** Più colonne prima; a parità prevale chi ha fatto il record per primo. */
export const ordinaClassifica = (a: { c: number; t: number }, b: { c: number; t: number }): number => b.c - a.c || a.t - b.t;
