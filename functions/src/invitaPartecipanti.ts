// Callable: chiede a Firebase Auth di mandare l'email "Imposta la tua password" agli iscritti non ancora invitati (R9).
// Nessun servizio email esterno: l'email la spedisce Firebase con il modello configurato in console.
import { FieldValue } from "firebase-admin/firestore";
import { defineString } from "firebase-functions/params";
import { onCall, type CallableRequest } from "firebase-functions/v2/https";
import { db } from "./lib/admin.js";
import { richiediRuolo } from "./lib/permessi.js";

// Chiave web pubblica del progetto (non è un segreto: sta già nel sito).
const WEB_API_KEY = defineString("WEB_API_KEY");
const MASSIMO = 20;

const urlInvio = () => {
  const emulatore = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  const base = emulatore ? `http://${emulatore}/identitytoolkit.googleapis.com` : "https://identitytoolkit.googleapis.com";
  return `${base}/v1/accounts:sendOobCode?key=${encodeURIComponent(WEB_API_KEY.value() || "chiave-emulatore")}`;
};

export const invitaPartecipantiGestore = async (req: CallableRequest<{ quanti?: number }>) => {
  richiediRuolo(req, "iscrizioni");
  const quanti = Math.min(MASSIMO, Math.max(1, Number(req.data?.quanti) || MASSIMO));
  const snap = await db.collection("partecipanti").where("attivo", "==", true).get();
  const daInvitare = snap.docs.filter((d) => !d.get("invitoInviato"));
  const blocco = daInvitare.slice(0, quanti);
  const falliti: string[] = [];
  let inviati = 0;
  for (const d of blocco) {
    const email = String(d.get("email"));
    const risposta = await fetch(urlInvio(), {
      method: "POST",
      // Lingua dell'email di default di Firebase finché il modello in console è bloccato.
      headers: { "content-type": "application/json", "X-Firebase-Locale": "it" },
      body: JSON.stringify({ requestType: "PASSWORD_RESET", email }),
    });
    if (risposta.ok) {
      await d.ref.update({ invitoInviato: FieldValue.serverTimestamp() });
      inviati++;
    } else {
      falliti.push(email);
    }
  }
  return { inviati, restanti: daInvitare.length - blocco.length + falliti.length, falliti };
};

export const invitaPartecipanti = onCall({ region: "europe-west1", cors: true, invoker: "public", timeoutSeconds: 120 }, invitaPartecipantiGestore);
