// Callable: al primo accesso salva informativa privacy (obbligatoria), liberatoria immagini e notifiche (facoltative),
// poi imposta il claim `consenso`. Il client deve chiamare getIdToken(true) subito dopo.
import { FieldValue } from "firebase-admin/firestore";
import { defineInt } from "firebase-functions/params";
import { HttpsError, onCall, type CallableRequest } from "firebase-functions/v2/https";
import { db } from "./lib/admin.js";
import { aggiornaClaims } from "./lib/claims.js";
import { richiediIscritto } from "./lib/permessi.js";

// 1 dal 5 al 13 dicembre (primo accesso senza avvio a freddo), poi di nuovo 0.
const MIN_ISTANZE = defineInt("REGISTRA_MIN_ISTANZE", { default: 0 });

type Dati = { privacy: true; immagini: boolean; notifiche?: boolean; versioneInformativa: string };

export const registraConsensiGestore = async (req: CallableRequest<Dati>) => {
  richiediIscritto(req);
  const { privacy, immagini, notifiche, versioneInformativa } = req.data ?? ({} as Dati);
  if (privacy !== true) throw new HttpsError("invalid-argument", "Per entrare devi accettare l'informativa privacy.");
  if (typeof versioneInformativa !== "string" || !versioneInformativa) {
    throw new HttpsError("invalid-argument", "Versione dell'informativa mancante.");
  }
  const uid = req.auth!.uid;
  const ref = db.doc(`consensi/${uid}`);
  await db.runTransaction(async (t) => {
    const esistente = await t.get(ref);
    const base = { privacy: true, immagini: immagini === true, notifiche: notifiche === true, versioneInformativa };
    if (esistente.exists) t.update(ref, { ...base, aggiornato: FieldValue.serverTimestamp() });
    else t.set(ref, { ...base, data: FieldValue.serverTimestamp(), origine: "app" });
  });
  await aggiornaClaims(uid, { consenso: true });
  return { ok: true as const };
};

export const registraConsensi = onCall(
  { region: "europe-west1", cors: true, invoker: "public", minInstances: MIN_ISTANZE, concurrency: 80, maxInstances: 20, timeoutSeconds: 30 },
  registraConsensiGestore,
);
