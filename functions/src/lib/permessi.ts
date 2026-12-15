// Controlli d'accesso comuni alle callable. Gli errori verso il client hanno solo codice e messaggio nostro.
import { HttpsError, type CallableRequest } from "firebase-functions/v2/https";
import type { Ruolo } from "./claims.js";

export const richiediRuolo = (req: CallableRequest, ...ruoli: Ruolo[]): void => {
  const token = req.auth?.token as Record<string, unknown> | undefined;
  if (!token) throw new HttpsError("unauthenticated", "Devi accedere per fare questa operazione.");
  if (token.dev === true || ruoli.some((r) => token[r] === true)) return;
  throw new HttpsError("permission-denied", "Non hai i permessi per questa operazione.");
};

export const richiediIscritto = (req: CallableRequest): void => {
  const token = req.auth?.token as Record<string, unknown> | undefined;
  if (!token) throw new HttpsError("unauthenticated", "Devi accedere per fare questa operazione.");
  if (token.iscritto !== true) throw new HttpsError("permission-denied", "Questo account non è nella lista degli iscritti.");
};
