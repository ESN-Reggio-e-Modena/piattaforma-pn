// Uso: npx tsx strumenti/primo-dev.ts --progetto prod --email nome@example.org
// Dà il ruolo dev al primo informatico (dopo, i ruoli si assegnano dal pannello).
import "./lib/aiuto.mjs";
import { argomento, preparaProgetto } from "./lib/progetto.js";

const progetto = preparaProgetto();
const email = argomento("email");
if (!email) throw new Error("Indica --email");
const { accountPerRuoli } = await import("../functions/src/lib/account.js");
const { aggiornaClaims } = await import("../functions/src/lib/claims.js");
// stesso account (uid = hash dell'email) che creerà l'import: niente ruoli persi (I1, I2)
const uid = await accountPerRuoli(email);
console.log(`${progetto}: ${email} →`, await aggiornaClaims(uid, { dev: true }));
console.log("Per entrare: apri /area, 'Primo accesso o password dimenticata?' con questa email.");
