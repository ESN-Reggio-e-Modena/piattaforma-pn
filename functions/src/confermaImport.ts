// Callable: applica l'import dopo l'anteprima (R8). Crea, aggiorna, disabilita e riabilita gli account Auth,
// libera le email occupate da account registrati da sé (R4) e imposta i claim iscritto/gruppo (R3, R6).
import { FieldValue } from "firebase-admin/firestore";
import { HttpsError, onCall, type CallableRequest } from "firebase-functions/v2/https";
import { auth, db } from "./lib/admin.js";
import { analizzaImport, type Analisi } from "./lib/analisiImport.js";
import { garantisciAccountGiusto, nonTrovato } from "./lib/account.js";
import { aggiornaClaims } from "./lib/claims.js";
import type { Riga } from "./lib/lista.js";
import { richiediRuolo } from "./lib/permessi.js";

type Esito = { creati: number; aggiornati: number; disabilitati: number; riabilitati: number; emailLiberate: string[] };

/** Account con uid = uidDa(email); un eventuale occupante viene sostituito portando i ruoli (R4, I2). */
const garantisciAccount = async (r: Riga, esito: Esito): Promise<boolean> => {
  const { creato, sostituito } = await garantisciAccountGiusto(r.email, [r.nome, r.cognome].filter(Boolean).join(" "));
  if (sostituito) esito.emailLiberate.push(r.email);
  return creato;
};

const CAMPI_OPZIONALI = ["nome", "cognome", "sezione", "categoria", "gruppo", "intolleranze", "pacchetti", "pack", "off", "alloggio"] as const;
const colonneDi = (r: Riga) => new Set(r.presenti ?? CAMPI_OPZIONALI);

const datiProfilo = (r: Riga) => {
  const presenti = colonneDi(r);
  const dati: Record<string, unknown> = { email: r.email, attivo: true, aggiornato: FieldValue.serverTimestamp() };
  // un campo senza colonna nel file non si tocca: resta quello già nel profilo
  for (const campo of ["nome", "cognome", "sezione", "categoria", "gruppo"] as const) {
    if (presenti.has(campo)) dati[campo] = r[campo];
  }
  if (presenti.has("intolleranze")) dati.intolleranze = r.intolleranze;
  if (presenti.has("pacchetti")) dati.pacchetti = r.pacchetti;
  if (presenti.has("pack")) dati.pack = r.pack;
  if (presenti.has("off") && r.off !== null) dati.off = r.off;
  if (presenti.has("alloggio") && r.alloggio) dati.alloggio = r.alloggio;
  return dati;
};

export const confermaImportGestore = async (req: CallableRequest<{ percorso?: string; confermaRimozioni?: boolean }>) => {
  richiediRuolo(req, "iscrizioni");
  const a = await analizzaImport(req.data?.percorso);
  return applicaImport(a, {
    confermaRimozioni: req.data?.confermaRimozioni === true,
    file: String(req.data?.percorso ?? ""),
    autore: String(req.auth?.token.email ?? req.auth?.uid ?? ""),
  });
};

/** Scrive l'import già analizzato. La usano la callable e lo strumento a mano `strumenti/importa-iscritti.ts`. */
export const applicaImport = async (a: Analisi, o: { confermaRimozioni: boolean; file: string; autore: string }): Promise<Esito> => {
  if (a.errori.length) {
    throw new HttpsError("invalid-argument", "Il file ha errori: correggili e riprova.", { errori: a.errori });
  }
  if (a.richiedeConferma && !o.confermaRimozioni) {
    throw new HttpsError("failed-precondition", "Il file toglie più del 10% degli iscritti: conferma esplicitamente le rimozioni.");
  }

  const esito: Esito = { creati: 0, aggiornati: 0, disabilitati: 0, riabilitati: 0, emailLiberate: [] };
  const scrittore = db.bulkWriter();
  const { nuovi, modificati, rimossi } = a.differenze;

  for (const r of nuovi) {
    await garantisciAccount(r, esito);
    await aggiornaClaims(r.uid, { iscritto: true, gruppo: r.gruppo });
    scrittore.set(db.doc(`partecipanti/${r.uid}`), datiProfilo(r), { merge: true });
    esito.creati++;
  }
  for (const { riga: r, campi } of modificati) {
    await garantisciAccount(r, esito);
    if (campi.includes("attivo")) {
      await auth.updateUser(r.uid, { disabled: false });
      esito.riabilitati++;
    }
    if (campi.some((c) => c !== "attivo")) esito.aggiornati++;
    await aggiornaClaims(r.uid, { iscritto: true, ...(colonneDi(r).has("gruppo") ? { gruppo: r.gruppo } : {}) });
    scrittore.set(db.doc(`partecipanti/${r.uid}`), datiProfilo(r), { merge: true });
  }
  for (const { uid } of rimossi) {
    try {
      await auth.updateUser(uid, { disabled: true });
      await auth.revokeRefreshTokens(uid);
      await aggiornaClaims(uid, { iscritto: null });
    } catch (e) {
      if (!nonTrovato(e)) throw e;
    }
    scrittore.set(db.doc(`partecipanti/${uid}`), { attivo: false, aggiornato: FieldValue.serverTimestamp() }, { merge: true });
    esito.disabilitati++;
  }
  await scrittore.close();

  await db.doc("report/import").set({
    ...esito, totale: a.righe.length, file: o.file, autore: o.autore, data: FieldValue.serverTimestamp(),
  });
  return esito;
};

export const confermaImport = onCall(
  { region: "europe-west1", cors: true, invoker: "public", memory: "512MiB", timeoutSeconds: 300 },
  confermaImportGestore,
);
