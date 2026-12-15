// Lettura dei testi: se c'è la cartella generata usa quella (testi uniti e sovrascritti dall'edizione),
// altrimenti legge la cartella comunicazione/. I file sono validati con gli stessi schemi del validatore.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "yaml";
import type { z } from "zod";
import { schemaPer, type Testo } from "../schemi";

const GENERATO = resolve(process.cwd(), "../generato/contenuti");
const BASE = resolve(process.cwd(), "../comunicazione") + "/";
/** Immagini e tema restano nella cartella del WG; i testi possono arrivare da generato/contenuti. */
export const CARTELLA = BASE;
const TESTI = existsSync(GENERATO) ? GENERATO + "/" : BASE + "contenuti/";

const cache = new Map<string, unknown>();

export const carica = <T = unknown>(nome: string): T => {
  if (!cache.has(nome)) {
    const dati = parse(readFileSync(`${TESTI}${nome}`, "utf8"));
    const esito = (schemaPer(nome) as z.ZodType).safeParse(dati);
    if (!esito.success) throw new Error(`${nome}: ${esito.error.issues[0]?.message} (esegui npm run valida per i dettagli)`);
    cache.set(nome, esito.data);
  }
  return cache.get(nome) as T;
};

/** Testo IT/EN di un file "testi": t("home.yaml", "chi-siamo"). */
export const t = (file: string, chiave: string): Testo => {
  const testi = carica<Record<string, Testo>>(file);
  const valore = testi[chiave];
  if (!valore) throw new Error(`${file}: manca il testo '${chiave}'`);
  return valore;
};

/** Testo delle schermate di accesso (accesso.yaml → testi). */
export const ta = (chiave: string): Testo => {
  const { testi } = carica<{ testi: Record<string, Testo> }>("accesso.yaml");
  const valore = testi[chiave];
  if (!valore) throw new Error(`accesso.yaml: manca il testo '${chiave}'`);
  return valore;
};
export const versioneInformativa = (): string => carica<{ versioneInformativa: string }>("accesso.yaml").versioneInformativa;
