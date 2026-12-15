// L'account "vero" di un'email è sempre quello con uid = uidDa(email) (revisioni finali, I1 e I2).
// La registrazione dal client è aperta e una reimpostazione password marca come verificata anche
// un account creato da un estraneo: per questo non ci si fida mai di emailVerified.
import { FieldValue } from "firebase-admin/firestore";
import { auth, db } from "./admin.js";
import { aggiornaClaims, RUOLI } from "./claims.js";
import { normalizzaEmail, uidDa } from "./uid.js";

export const nonTrovato = (e: unknown) => (e as { code?: string })?.code === "auth/user-not-found";

/**
 * Garantisce che esista l'account con uid = uidDa(email). Se l'email è occupata da un altro account,
 * ne annota i ruoli in report/ruoli (prima di cancellarlo), lo cancella, crea quello giusto e gli riporta i ruoli.
 * Restituisce l'uid e se ha dovuto sostituire un occupante.
 */
export const garantisciAccountGiusto = async (emailGrezza: string, displayName?: string): Promise<{ uid: string; creato: boolean; sostituito: boolean }> => {
  const email = normalizzaEmail(emailGrezza);
  const uid = uidDa(email);
  try { await auth.getUser(uid); return { uid, creato: false, sostituito: false }; } catch (e) { if (!nonTrovato(e)) throw e; }

  let occupante = null;
  try { occupante = await auth.getUserByEmail(email); } catch (e) { if (!nonTrovato(e)) throw e; }
  const ruoli = occupante ? RUOLI.filter((k) => occupante!.customClaims?.[k] === true) : [];
  if (occupante) {
    if (ruoli.length) {
      // annotati prima di cancellare: se qualcosa va storto si sa quali ruoli ripristinare
      await db.doc("report/ruoli").set({ trasferiti: FieldValue.arrayUnion({ email, da: occupante.uid, a: uid, ruoli, data: new Date().toISOString() }) }, { merge: true });
    }
    await auth.deleteUser(occupante.uid);
  }
  await auth.createUser({ uid, email, emailVerified: false, displayName: displayName || undefined });
  if (ruoli.length) await aggiornaClaims(uid, Object.fromEntries(ruoli.map((k) => [k, true])));
  return { uid, creato: true, sostituito: !!occupante };
};

/** Account a cui assegnare ruoli: sempre quello con uid = uidDa(email). */
export const accountPerRuoli = async (email: string): Promise<string> => (await garantisciAccountGiusto(email)).uid;
