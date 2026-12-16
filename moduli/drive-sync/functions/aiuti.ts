// Tipi e attrezzi che il motore di drive-sync condivide con le fonti dei moduli (turni, rooming, alloggi OC, navette…).
// Una fonte sta in moduli/<modulo>/functions/drive/ ed esporta `fonte`; la dichiara il modulo in `fontiDrive` (modulo.yaml).
import type { Alias } from "../../lib/nomi.js";
import { db } from "../../lib/admin.js";

/** Cosa una fonte ha letto dal file: se `blocco` o `errori` non sono vuoti non si scrive nulla. */
export type Lettura = { errori: string[]; avvisi: string[]; blocco?: string | null; scrivi: () => Promise<string>; totale: number };

/** `rilettura: false`: il file si rilegge solo quando cambia, non anche ogni 6 ore. `senzaAlias`: il file non ha nomi da abbinare.
 *  `soloOrganizzatore`: link, alias e «Aggiorna ora» li gestisce solo l'organizzazione (chi ha `iscrizioni` vede solo se e quando si è aggiornato). */
export type Fonte = {
  nome: string;
  rilettura?: false;
  senzaAlias?: true;
  soloOrganizzatore?: true;
  leggi: (contenuto: Buffer, alias: Alias, imp: Record<string, unknown>) => Promise<Lettura>;
};

export const persone = async (soloOc: boolean) => {
  const q = soloOc ? db.collection("partecipanti").where("gruppo", "==", "oc") : db.collection("partecipanti");
  return (await q.get()).docs.filter((d) => d.get("attivo") !== false);
};
export const nomiDi = (docs: FirebaseFirestore.QueryDocumentSnapshot[]) => docs.map((d) => ({ uid: d.id, nome: String(d.get("nome") ?? ""), cognome: String(d.get("cognome") ?? "") }));
/** Un lotto di Firestore è atomico fino a 500 scritture: fino a quel numero o passa tutto o niente. Oltre, si spezza nell'ordine dato. */
export const LOTTO = 500;
export const aLotti = async (op: ((b: FirebaseFirestore.WriteBatch) => void)[]) => {
  for (let i = 0; i < op.length; i += LOTTO) { const b = db.batch(); op.slice(i, i + LOTTO).forEach((f) => f(b)); await b.commit(); }
};
