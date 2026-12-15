// Turni di OC e Staff (R18): forma del documento `turni/{id}` e controlli comuni a import (strumenti/importa-turni.ts)
// e pannello (callable turniGestione). Logica pura, senza Firebase.
import { createHash } from "node:crypto";

/** Giorni in cui OC e Staff hanno turni: dal mercoledì prima al lunedì dopo la PN. */
export const GIORNI_TURNI = ["2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13", "2026-12-14"] as const;

export type Turno = {
  giorno: string;          // "2026-12-12" (data di inizio: un turno 23:00–01:00 resta sul giorno in cui comincia)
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
