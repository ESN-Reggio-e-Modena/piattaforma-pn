import { onCall, type CallableRequest } from "firebase-functions/v2/https";
import { richiediIscritto } from "../../lib/permessi.js";

export const provaCiaoGestore = (req: CallableRequest<unknown>): { ok: boolean; messaggio: string } => {
  richiediIscritto(req);
  return { ok: true, messaggio: "ciao dal modulo prova" };
};

export const provaCiao = onCall({ region: "europe-west1", cors: true, invoker: "public" }, provaCiaoGestore);
