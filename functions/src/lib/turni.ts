// Turni di OC e Staff (R18): forma del documento `turni/{id}` e controlli comuni a import (strumenti/importa-turni.ts)
// e pannello (callable turniGestione). Logica pura, senza Firebase.
import { createHash } from "node:crypto";
import { giorniIntorno } from "./date.js";

/** Giorni in cui OC e Staff hanno turni: dai due giorni prima al giorno dopo l'evento (le date stanno in edizione/edizione.yaml). */
export const GIORNI_TURNI: readonly string[] = giorniIntorno(2, 1);

/** La data dei turni con quel numero di giorno (e di mese, se lo si sa); null se non cade nei giorni dei turni. */
export const giornoDeiTurni = (giorno: number, mese?: number): string | null =>
  GIORNI_TURNI.find((g) => Number(g.slice(8)) === giorno && (mese === undefined || Number(g.slice(5, 7)) === mese)) ?? null;

export type Turno = {
  giorno: string;          // "AAAA-MM-GG" (data di inizio: un turno 23:00–01:00 resta sul giorno in cui comincia)
  inizio: string;          // "HH:MM"
  fine: string;            // "HH:MM"; minore di inizio = finisce dopo mezzanotte
  attivita: string;        // l'etichetta della griglia, es. «COFFEE BREAK»
  descrizione: string;     // «cosa fare», dal foglio «Spiegazioni»
  luogo: string;
  note: string;
  persone: string[];       // uid (la query dell'area è `persone array-contains uid`)
  nomi: string[];          // «Nome Cognome», stesso ordine di persone: l'area mostra «con chi» senza leggere altri profili
  origine: "foglio" | "pannello";
};

export const ORA = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Testo senza spazi doppi e senza spazi ai lati. */
export const compatto = (v: unknown): string => String(v ?? "").replace(/\s+/g, " ").trim();

/** Id stabile: stesso giorno, orario e attività → stesso documento (le persone si aggiungono allo stesso turno). */
export const idTurno = (giorno: string, inizio: string, fine: string, attivita: string): string =>
  createHash("sha256").update(`${giorno}|${inizio}|${fine}|${compatto(attivita).toUpperCase()}`).digest("hex").slice(0, 20);
