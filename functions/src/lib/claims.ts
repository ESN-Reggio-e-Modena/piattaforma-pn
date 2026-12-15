// Unico modo di scrivere i custom claims (R5): setCustomUserClaims sostituisce l'intero oggetto,
// quindi import, consensi e ruoli si cancellerebbero a vicenda se lo chiamassero direttamente.
import { auth } from "./admin.js";
import type { Gruppo } from "./gruppi.js";

export const RUOLI = ["comunicazione", "iscrizioni", "organizzatore", "dev"] as const;
export type Ruolo = (typeof RUOLI)[number];

export type Claims = {
  iscritto?: boolean;
  consenso?: boolean;
  gruppo?: Gruppo;
} & Partial<Record<Ruolo, boolean>>;

/** Unisce `modifiche` ai claim attuali; un valore `null` toglie la chiave. Restituisce i claim risultanti. */
export const aggiornaClaims = async (
  uid: string,
  modifiche: Partial<Record<keyof Claims, unknown>>,
): Promise<Claims> => {
  const attuali = (await auth.getUser(uid)).customClaims ?? {};
  const nuovi: Record<string, unknown> = { ...attuali, ...modifiche };
  for (const [k, v] of Object.entries(nuovi)) if (v === null || v === undefined) delete nuovi[k];
  await auth.setCustomUserClaims(uid, nuovi);
  return nuovi as Claims;
};
