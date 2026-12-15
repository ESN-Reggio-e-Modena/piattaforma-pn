// Callable (organizzatore): elenco dei turni di OC e Staff per la scheda «Turni» del pannello, in sola lettura.
// I turni si modificano solo nella Bibbia (Excel su Drive): il sito la rilegge ogni 5 minuti (sincronizzaFile.ts).
import { HttpsError, onCall, type CallableRequest } from "firebase-functions/v2/https";
import { db } from "../../lib/admin.js";
import { richiediRuolo } from "../../lib/permessi.js";
import { compatto } from "../../lib/turni.js";

type Richiesta = { azione?: string };

const personeOc = async () => {
  const s = await db.collection("partecipanti").where("gruppo", "==", "oc").get();
  return s.docs.filter((d) => d.get("attivo") !== false)
    .map((d) => ({ uid: d.id, nome: compatto(`${d.get("nome") ?? ""} ${d.get("cognome") ?? ""}`), categoria: String(d.get("categoria") ?? "") }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "it"));
};

export const turniGestioneGestore = async (req: CallableRequest<Richiesta>) => {
  richiediRuolo(req, "organizzatore");
  const { azione } = req.data ?? {};

  if (azione === "elenco") {
    const [turni, persone, report] = await Promise.all([db.collection("turni").get(), personeOc(), db.doc("report/turni").get()]);
    const q = report.get("quando") as { toMillis?: () => number } | undefined;   // l'ultima volta che i turni sono stati scritti dal file (o dal terminale)
    return { aggiornato: typeof q?.toMillis === "function" ? q.toMillis() : null, turni: turni.docs.map((d) => { const { aggiornato: _, ...t } = d.data(); return { id: d.id, ...t }; }), persone };
  }

  throw new HttpsError("invalid-argument", "Azione sconosciuta.");
};

export const turniGestione = onCall({ region: "europe-west1", cors: true, invoker: "public" }, turniGestioneGestore);
