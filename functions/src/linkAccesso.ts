// Callable d'emergenza: un organizzatore genera il link per impostare la password di un iscritto
// e glielo manda a mano (es. WhatsApp) quando l'email non arriva.
import { HttpsError, onCall, type CallableRequest } from "firebase-functions/v2/https";
import { auth, db } from "./lib/admin.js";
import { nonTrovato } from "./lib/account.js";
import { RUOLI } from "./lib/claims.js";
import { richiediRuolo } from "./lib/permessi.js";
import { EDIZIONE } from "./lib/edizione.js";
import { normalizzaEmail, uidDa } from "./lib/uid.js";

export const linkAccessoGestore = async (req: CallableRequest<{ email?: string }>) => {
  richiediRuolo(req, "organizzatore");
  const email = normalizzaEmail(req.data?.email ?? "");
  const profilo = await db.doc(`partecipanti/${uidDa(email)}`).get();
  if (!email || !profilo.exists || profilo.get("attivo") === false) {
    throw new HttpsError("not-found", "Questa email non è nella lista.");
  }
  // un account con ruoli si prende solo con un dev (M3 della revisione: niente scalata di privilegi)
  // generatePasswordResetLink agisce sull'account che ha l'email: deve essere quello dell'import
  let utente;
  try { utente = await auth.getUserByEmail(email); } catch (e) {
    if (nonTrovato(e)) throw new HttpsError("not-found", "Nessun account per questa email: rilancia l'import.");
    throw e;
  }
  if (utente.uid !== uidDa(email)) {
    throw new HttpsError("failed-precondition", "L'account con questa email non è quello creato dall'import: rilancia l'import per sistemarlo.");
  }
  const claims = utente.customClaims ?? {};
  const haRuoli = RUOLI.some((r) => claims[r] === true);
  if (haRuoli && req.auth?.token.dev !== true) {
    throw new HttpsError("permission-denied", "Per gli account con ruoli il link lo genera solo un dev.");
  }
  const link = await auth.generatePasswordResetLink(email, { url: `https://${EDIZIONE.dominio}/area` });
  return { link };
};

export const linkAccesso = onCall({ region: "europe-west1", cors: true, invoker: "public" }, linkAccessoGestore);
