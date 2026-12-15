// L'uid di un iscritto è l'hash SHA-256 della sua email normalizzata:
// stessa persona = stesso uid a ogni import, e badge e consensi si agganciano senza ambiguità.
import { createHash } from "node:crypto";

export const normalizzaEmail = (email: string): string => String(email ?? "").trim().toLowerCase();

export const uidDa = (email: string): string =>
  createHash("sha256").update(normalizzaEmail(email)).digest("hex");
