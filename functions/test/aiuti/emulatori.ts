// Aiuti comuni ai test sugli emulatori.
import type { CallableRequest } from "firebase-functions/v2/https";
import { auth, bucket, db } from "../../src/lib/admin.js";

/** Svuota Firestore, Auth e Storage dell'emulatore (progetto demo-pn). */
export const pulisci = async () => {
  const progetto = process.env.GCLOUD_PROJECT ?? "demo-pn";
  await fetch(`http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${progetto}/databases/(default)/documents`, { method: "DELETE" });
  await fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/emulator/v1/projects/${progetto}/accounts`, { method: "DELETE" });
  await bucket.deleteFiles({ force: true }).catch(() => {});
  void auth; void db;
};

/** Finta richiesta a una callable con i claim indicati (null = non loggato). */
export const richiesta = <T>(token: Record<string, unknown> | null, data: T, uid = "chiamante", email = "chiamante@example.com") =>
  ({ data, auth: token ? { uid, token: { ...token, email } } : undefined, rawRequest: {} }) as unknown as CallableRequest<T>;
