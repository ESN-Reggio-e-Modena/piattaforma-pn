// Callable (organizzatore, comunicazione): tutti gli iscritti all'evento e se hanno già fatto l'accesso.
// I dati personali passano solo da qui al pannello, mai nella repo.
import { onCall, type CallableRequest } from "firebase-functions/v2/https";
import { auth, db } from "./lib/admin.js";
import { alloggiDelProfilo, riepilogoAccessi, type AccessoUtente, type Iscritto } from "./lib/accessi.js";
import { richiediRuolo } from "./lib/permessi.js";

export const statoAccessiGestore = async (req: CallableRequest<unknown>) => {
  richiediRuolo(req, "organizzatore", "comunicazione");
  const [partecipanti, consensi] = await Promise.all([db.collection("partecipanti").where("attivo", "==", true).get(), db.collection("consensi").get()]);
  const iscritti: Iscritto[] = partecipanti.docs.map((d) => ({
    uid: d.id, email: d.get("email"), nome: d.get("nome"), cognome: d.get("cognome"), sezione: d.get("sezione"), categoria: d.get("categoria"), gruppo: d.get("gruppo"), pack: d.get("pack") ?? null, badge: !!d.get("badge")?.fronte, intolleranze: d.get("intolleranze") ?? [],
    alloggi: alloggiDelProfilo({ alloggioPre: d.get("alloggioPre"), alloggio: d.get("alloggio"), alloggioPost: d.get("alloggioPost"), ocNotti: d.get("ocNotti") }),   // il campo lo scrive strumenti/carica-badge.ts dopo aver caricato il file
    
  }));
  const utenti: AccessoUtente[] = [];
  for (let i = 0; i < iscritti.length; i += 100) {   // getUsers accetta al massimo 100 identificativi per volta
    const r = await auth.getUsers(iscritti.slice(i, i + 100).map((p) => ({ uid: p.uid })));
    for (const u of r.users) {
      const t = Date.parse(u.metadata.lastSignInTime ?? "");
      utenti.push({ uid: u.uid, ultimoAccesso: Number.isFinite(t) ? t : null });
    }
  }
  return riepilogoAccessi(iscritti, utenti, new Set(consensi.docs.filter((c) => c.get("privacy")).map((c) => c.id)));
};

export const statoAccessi = onCall({ region: "europe-west1", cors: true, invoker: "public", timeoutSeconds: 120 }, statoAccessiGestore);
