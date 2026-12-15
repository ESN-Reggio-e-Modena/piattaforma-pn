import { beforeEach, describe, expect, it } from "vitest";
import { registraConsensiGestore } from "../src/registraConsensi.js";
import { auth, db } from "../src/lib/admin.js";
import { pulisci, richiesta } from "./aiuti/emulatori.js";

const UID = "uid-consensi";
const prepara = async () => { await auth.createUser({ uid: UID, email: "consensi@example.com" }); await auth.setCustomUserClaims(UID, { iscritto: true, gruppo: "partecipante" }); };
const chiama = (dati: Record<string, unknown>) => registraConsensiGestore(richiesta({ iscritto: true, gruppo: "partecipante" }, dati as never, UID, "consensi@example.com"));

describe("registraConsensi", () => {
  beforeEach(async () => { await pulisci(); await prepara(); });

  it("salva la scelta sulle notifiche quando è spuntata", async () => {
    await chiama({ privacy: true, immagini: false, notifiche: true, versioneInformativa: "v1" });
    expect((await db.doc(`consensi/${UID}`).get()).data()).toMatchObject({ privacy: true, immagini: false, notifiche: true, versioneInformativa: "v1" });
    expect((await auth.getUser(UID)).customClaims).toMatchObject({ consenso: true });
  });

  it("senza il campo (client vecchio) le notifiche risultano non scelte", async () => {
    await chiama({ privacy: true, immagini: true, versioneInformativa: "v1" });
    expect((await db.doc(`consensi/${UID}`).get()).data()).toMatchObject({ immagini: true, notifiche: false });
  });
});
