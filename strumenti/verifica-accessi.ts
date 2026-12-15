// Controlla (in sola lettura) se un elenco di email può entrare nell'app. Non scrive niente.
//
//   npx tsx strumenti/verifica-accessi.ts --progetto prod --file email.txt
//
// email.txt: una email per riga, fuori dalla repo (niente dati personali nella repo). Credenziali: `gcloud auth application-default login`.
// Per ogni email dice se è nella lista dei partecipanti (attiva), se esiste l'account di accesso, se ha i claim `iscritto`
// (senza non entra: le regole lo richiedono) e `consenso`, se ha mai fatto l'accesso e che ruoli ha.
import "./lib/aiuto.mjs";
import { readFileSync } from "node:fs";
import { argomento, preparaProgetto } from "./lib/progetto.js";

preparaProgetto();
const file = argomento("file");
if (!file) throw new Error("Indica --file con le email, una per riga");
const { auth, db } = await import("../functions/src/lib/admin.js");
const { uidDa, normalizzaEmail } = await import("../functions/src/lib/uid.js");
const { RUOLI } = await import("../functions/src/lib/claims.js");

const email = [...new Set(readFileSync(file, "utf8").split(/\r?\n/).map(normalizzaEmail).filter(Boolean))];
let ok = 0;
const problemi: string[] = [];
for (const e of email) {
  const uid = uidDa(e);
  const profilo = await db.doc(`partecipanti/${uid}`).get();
  let utente;
  try { utente = await auth.getUserByEmail(e); } catch { utente = null; }
  const claims = (utente?.customClaims ?? {}) as Record<string, unknown>;
  const ruoli = RUOLI.filter((r) => claims[r] === true);
  const motivi: string[] = [];
  if (!profilo.exists) motivi.push("non è nella lista dei partecipanti");
  else if (profilo.get("attivo") === false) motivi.push("è nella lista ma disattivata");
  if (!utente) motivi.push("nessun account di accesso");
  else {
    if (utente.uid !== uid) motivi.push("l'account con questa email non è quello dell'import");
    if (utente.disabled) motivi.push("account disabilitato");
    if (claims.iscritto !== true) motivi.push("manca il claim iscritto: non entra");
  }
  const stato = motivi.length ? "NO " : "OK ";
  const dettagli = utente
    ? `consenso ${claims.consenso === true ? "sì" : "no"}, ${utente.metadata.lastSignInTime ? "ha già fatto l'accesso" : "mai acceduto"}${ruoli.length ? `, ruoli: ${ruoli.join("/")}` : ""}`
    : "";
  console.log(`${stato} ${e}${motivi.length ? "  ← " + motivi.join("; ") : ""}${dettagli ? "  (" + dettagli + ")" : ""}`);
  if (motivi.length) problemi.push(e); else ok++;
}
console.log(`\n${ok} su ${email.length} possono entrare${problemi.length ? `; ${problemi.length} no` : ""}.`);
