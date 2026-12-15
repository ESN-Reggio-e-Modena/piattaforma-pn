// Ruoli del pannello, a mano dal terminale (dal 24/11 la scheda Ruoli non è più nel pannello).
//
//   npx tsx strumenti/ruoli.ts --progetto prod --email nome@example.org                         → mostra i ruoli attuali
//   npx tsx strumenti/ruoli.ts --progetto prod --email nome@example.org --aggiungi organizzatore,comunicazione
//   npx tsx strumenti/ruoli.ts --progetto prod --email nome@example.org --togli comunicazione [--revoca]
//
// --revoca chiude anche le sessioni aperte (la persona deve rientrare). Senza, i ruoli valgono al prossimo accesso.
import "./lib/aiuto.mjs";
import { argomento, preparaProgetto } from "./lib/progetto.js";

const progetto = preparaProgetto();
const email = (argomento("email") ?? "").trim().toLowerCase();
// prima di toccare Firebase: niente email vuote, segnaposto («EMAIL», «nome@example.org») o indirizzi sbagliati
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email === "nome@example.org") {
  console.error(`Email non valida: «${email || "(vuota)"}». Scrivi l'indirizzo vero della persona, quello con cui è iscritta.`);
  process.exit(1);
}
const { RUOLI, aggiornaClaims } = await import("../functions/src/lib/claims.js");
const { accountPerRuoli } = await import("../functions/src/lib/account.js");
const { auth } = await import("../functions/src/lib/admin.js");

const elenco = (nome: string) => (argomento(nome) ?? "").split(",").map((r) => r.trim()).filter(Boolean);
const aggiungi = elenco("aggiungi"), togli = elenco("togli");
const sbagliati = [...aggiungi, ...togli].filter((r) => !(RUOLI as readonly string[]).includes(r));
if (sbagliati.length) throw new Error(`Ruoli sconosciuti: ${sbagliati.join(", ")}. Ammessi: ${RUOLI.join(", ")}`);

const modifiche = Object.fromEntries([...aggiungi.map((r) => [r, true]), ...togli.map((r) => [r, null])]);
let uid: string, claims: Record<string, unknown>;
if (Object.keys(modifiche).length) {
  // stesso account che crea l'import (uid = hash dell'email): i ruoli non si perdono al prossimo import
  uid = await accountPerRuoli(email);
  claims = await aggiornaClaims(uid, modifiche);
} else {
  // solo lettura: con un'email sbagliata non si crea nessun account
  const u = await auth.getUserByEmail(email.trim().toLowerCase()).catch(() => null);
  if (!u) { console.log(`${progetto}: nessun account con questa email`); process.exit(0); }
  uid = u.uid; claims = u.customClaims ?? {};
}
if (process.argv.includes("--revoca")) await auth.revokeRefreshTokens(uid);
const attuali = RUOLI.filter((r) => claims[r] === true);
console.log(`${progetto}: ${email} → ruoli ${attuali.join(", ") || "nessuno"}${claims.iscritto ? ` · iscritto (${claims.gruppo})` : " · non iscritto"}`);
