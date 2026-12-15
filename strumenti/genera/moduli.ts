// Moduli accesi (edizione/moduli.yaml) e ordine delle dipendenze.
import { existsSync, readFileSync } from "node:fs";
import { parse } from "yaml";
import type { Manifesto } from "./manifesto.js";

const NOME_MODULI = "edizione/moduli.yaml";
const mostra = (percorso: string): string =>
  percorso.replace(/\\/g, "/").endsWith(NOME_MODULI) ? NOME_MODULI : percorso;

/** Legge «moduli: { <id>: { acceso: true|false } }» e restituisce gli id accesi, nell'ordine del file. */
export const leggiModuliAccesi = (percorsoYaml: string): string[] => {
  const nome = mostra(percorsoYaml);
  if (!existsSync(percorsoYaml)) throw new Error(`${nome}: il file non esiste`);
  let dati: unknown;
  try {
    dati = parse(readFileSync(percorsoYaml, "utf8"));
  } catch {
    throw new Error(`${nome}: il file non è YAML valido`);
  }
  if (!dati || typeof dati !== "object" || Array.isArray(dati) || !("moduli" in dati)) {
    throw new Error(`${nome}: manca l'elenco «moduli»`);
  }
  const moduli = (dati as { moduli: unknown }).moduli;
  if (moduli === null || moduli === undefined) return [];
  if (typeof moduli !== "object" || Array.isArray(moduli)) {
    throw new Error(`${nome}: l'elenco «moduli» non è valido`);
  }
  const accesi: string[] = [];
  for (const [id, voce] of Object.entries(moduli as Record<string, unknown>)) {
    if (
      !voce ||
      typeof voce !== "object" ||
      Array.isArray(voce) ||
      typeof (voce as { acceso?: unknown }).acceso !== "boolean"
    ) {
      throw new Error(`${nome}: il modulo «${id}» deve avere «acceso: true» oppure «acceso: false»`);
    }
    if ((voce as { acceso: boolean }).acceso) accesi.push(id);
  }
  return accesi;
};

/**
 * Restituisce i manifesti dei moduli accesi, con ogni dipendenza prima di chi la richiede.
 * Rifiuta id inesistenti, dipendenze spente, cicli, id o sezioni duplicati.
 */
export const risolviModuli = (tutti: Manifesto[], accesi: string[]): Manifesto[] => {
  const perId = new Map<string, Manifesto>();
  const sezioni = new Map<string, string>();
  for (const modulo of tutti) {
    if (perId.has(modulo.id)) throw new Error(`due moduli hanno lo stesso id «${modulo.id}»`);
    perId.set(modulo.id, modulo);
    const sezione = modulo.sezioneArea?.id;
    if (sezione) {
      if (sezioni.has(sezione)) throw new Error(`due moduli hanno la stessa sezione «${sezione}»`);
      sezioni.set(sezione, modulo.id);
    }
  }

  const richiesti = new Set(accesi);
  const stato = new Map<string, "visita" | "fatto">();
  const risultato: Manifesto[] = [];

  const visita = (id: string, chi?: string): void => {
    const modulo = perId.get(id);
    if (!modulo) {
      if (chi) throw new Error(`il modulo «${chi}» richiede «${id}», che non esiste in moduli/`);
      throw new Error(`edizione/moduli.yaml: il modulo «${id}» non esiste in moduli/`);
    }
    const s = stato.get(id);
    if (s === "fatto") return;
    if (s === "visita") throw new Error(`i moduli si richiedono a vicenda: «${id}»`);
    if (chi && !richiesti.has(id)) throw new Error(`il modulo «${chi}» richiede «${id}», che è spento`);

    stato.set(id, "visita");
    for (const dipendenza of modulo.richiede) visita(dipendenza, id);
    stato.set(id, "fatto");
    risultato.push(modulo);
  };

  for (const id of accesi) {
    if (!perId.has(id)) throw new Error(`edizione/moduli.yaml: il modulo «${id}» non esiste in moduli/`);
    visita(id);
  }
  return risultato;
};
