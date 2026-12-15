// Cosa mostra l'area in base al documento live/area. I valori (sezioni, interruttori, link, ruoli)
// arrivano dal registro generato; qui restano solo le funzioni che leggono e scrivono il documento live.
import {
  AREE,
  INTERRUTTORI,
  LINK_DOCUMENTI,
  RUOLI_PANNELLO,
  SEZIONI,
  SEZIONI_AVVISO,
} from "../../../../generato/registro-app.mjs";

export { AREE, INTERRUTTORI, LINK_DOCUMENTI, RUOLI_PANNELLO, SEZIONI, SEZIONI_AVVISO };

const link = (v: unknown) => (typeof v === "string" && /^https:\/\//.test(v) ? v : "");

/** Link da mostrare ("" = riquadro "in arrivo") e stato del rooming. */
const sezioni = (d: Record<string, unknown>) => (d.sezioni && typeof d.sezioni === "object" ? d.sezioni as Record<string, unknown> : {});

/** I link di partenza per campo, così pagina, emulatore e produzione leggono la stessa fonte. */
export const LINK_PREDEFINITI: Record<string, string> = Object.fromEntries(LINK_DOCUMENTI.map((l) => [l.campo, l.predefinito]));
export const linkDocumenti = (d: Record<string, unknown>): Record<string, string> =>
  Object.fromEntries(LINK_DOCUMENTI.map((l) => [l.campo, link(d[l.campo])]));

export const vistaLive = (d: Record<string, unknown>): { roomingPubblicato: boolean } => ({
  roomingPubblicato: d.roomingPubblicato === true,
});

export type CampoInterruttore = string;

/** Interruttori che stanno direttamente nel documento e, se mancano, valgono spento (rooming: si accende quando il WG è pronto). */
const DIRETTI: readonly string[] = ["roomingPubblicato"];

/** Stato di un interruttore: sezioni.* mancanti valgono acceso, roomingPubblicato mancante vale spento. */
export const statoInterruttore = (d: Record<string, unknown>, campo: CampoInterruttore): boolean =>
  DIRETTI.includes(campo) ? d[campo] === true : sezioni(d)[campo] !== false;

/** Dati da scrivere (setDoc con merge) per accendere o spegnere un interruttore. */
export const scritturaInterruttore = (campo: CampoInterruttore, acceso: boolean): Record<string, unknown> =>
  DIRETTI.includes(campo) ? { [campo]: acceso } : { sezioni: { [campo]: acceso } };

/** Una sezione è spenta per un'area quando sezioni["chiave_area"] vale false; mancante = accesa. */
export const sezioneSpenta = (d: Record<string, unknown>, chiave: string, area: string): boolean => sezioni(d)[`${chiave}_${area}`] === false;
export const scritturaSezione = (chiave: string, area: string, accesa: boolean): Record<string, unknown> => ({ sezioni: { [`${chiave}_${area}`]: accesa } });
