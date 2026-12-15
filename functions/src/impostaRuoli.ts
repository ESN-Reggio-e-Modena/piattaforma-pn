// Callable della scheda «Ruoli» del pannello (organizzatore e dev): assegna o toglie i ruoli e, se serve, revoca le sessioni.
// Il ruolo «dev» lo dà o lo toglie solo un dev: un organizzatore non può alzarsi i permessi da solo.
// Chi non è dev lavora solo su chi è nella lista degli iscritti (niente account nuovi per un'email scritta male) e può dare
// ruoli nuovi solo a OC e Staff (gruppo «oc»); toglierli si può a chiunque li abbia.
import { HttpsError, onCall, type CallableRequest } from "firebase-functions/v2/https";
import { auth, db } from "./lib/admin.js";
import { aggiornaClaims, RUOLI, type Ruolo } from "./lib/claims.js";
import { accountPerRuoli } from "./lib/account.js";
import { richiediRuolo } from "./lib/permessi.js";
import { normalizzaEmail, uidDa } from "./lib/uid.js";

type Dati = { email?: string; ruoli?: Partial<Record<Ruolo, boolean>>; revocaSessioni?: boolean };

const eDev = (req: CallableRequest) => (req.auth?.token as Record<string, unknown> | undefined)?.dev === true;

export const impostaRuoliGestore = async (req: CallableRequest<Dati>) => {
  richiediRuolo(req, "organizzatore");
  const ruoli = req.data?.ruoli ?? {};
  const chiavi = Object.keys(ruoli);
  if (!chiavi.length || chiavi.some((k) => !RUOLI.includes(k as Ruolo))) {
    throw new HttpsError("invalid-argument", `Ruoli ammessi: ${RUOLI.join(", ")}.`);
  }
  const email = normalizzaEmail(req.data?.email ?? "");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new HttpsError("invalid-argument", "Email non valida.");
  if (!eDev(req)) {
    if (chiavi.includes("dev")) throw new HttpsError("permission-denied", "Il ruolo dev lo può dare o togliere solo un dev.");
    const profilo = await db.doc(`partecipanti/${uidDa(email)}`).get();
    if (!profilo.exists) throw new HttpsError("invalid-argument", "Questa email non è nella lista degli iscritti.");
    if (profilo.get("gruppo") !== "oc") {
      const attuali = (await auth.getUser(uidDa(email)).catch(() => null))?.customClaims ?? {};
      if (chiavi.some((k) => ruoli[k as Ruolo] === true && attuali[k] !== true)) throw new HttpsError("invalid-argument", "I ruoli si danno solo a OC e Staff.");
    }
  }
  const uid = await accountPerRuoli(email);
  const modifiche = Object.fromEntries(chiavi.map((k) => [k, ruoli[k as Ruolo] === true ? true : null]));
  const claims = await aggiornaClaims(uid, modifiche);
  if (req.data?.revocaSessioni) await auth.revokeRefreshTokens(uid);
  return { claims };
};

export type ConRuoli = { email: string; nome: string; gruppo: string; ruoli: Ruolo[] };

/** Chi ha almeno un ruolo del pannello, più OC e Staff attivi (a cui si possono dare ruoli) per cercare nella scheda. */
export const elencoRuoliGestore = async (req: CallableRequest) => {
  richiediRuolo(req, "organizzatore");
  const nomi = new Map<string, { email: string; nome: string; gruppo: string }>();
  for (const d of (await db.collection("partecipanti").where("attivo", "==", true).get()).docs) {
    nomi.set(d.id, { email: String(d.get("email") ?? ""), nome: [d.get("nome"), d.get("cognome")].filter(Boolean).join(" "), gruppo: String(d.get("gruppo") ?? "") });
  }
  const conRuoli: ConRuoli[] = [];
  let pagina: string | undefined;
  do {
    const r = await auth.listUsers(1000, pagina);
    for (const u of r.users) {
      const ruoli = RUOLI.filter((k) => u.customClaims?.[k] === true);
      if (ruoli.length) conRuoli.push({ email: u.email ?? "", nome: nomi.get(u.uid)?.nome ?? "", gruppo: nomi.get(u.uid)?.gruppo ?? "", ruoli });
    }
    pagina = r.pageToken;
  } while (pagina);
  conRuoli.sort((a, b) => (a.nome || a.email).localeCompare(b.nome || b.email, "it"));
  const iscritti = [...nomi.values()].filter((p) => p.email && p.gruppo === "oc").sort((a, b) => a.nome.localeCompare(b.nome, "it"));
  return { conRuoli, iscritti, sonoDev: eDev(req), ruoli: RUOLI };
};

export const impostaRuoli = onCall({ region: "europe-west1", cors: true, invoker: "public" }, impostaRuoliGestore);
export const elencoRuoli = onCall({ region: "europe-west1", cors: true, invoker: "public" }, elencoRuoliGestore);
