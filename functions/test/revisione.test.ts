// Test dei problemi trovati nella revisione finale (I1, I2, M3).
import { beforeEach, describe, expect, it } from "vitest";
import { confermaImportGestore } from "../src/confermaImport.js";
import { impostaRuoliGestore } from "../src/impostaRuoli.js";
import { auth, bucket, db } from "../src/lib/admin.js";
import { uidDa } from "../src/lib/uid.js";
import { linkAccessoGestore } from "../src/linkAccesso.js";
import { xlsx } from "./aiuti/excel.js";
import { pulisci, richiesta } from "./aiuti/emulatori.js";

describe("I1: i ruoli non vanno a un account registrato da sé", () => {
  beforeEach(pulisci);

  it("cancella l'account non verificato e dà i ruoli all'account con uid = uidDa(email)", async () => {
    await auth.createUser({ uid: "abusivo", email: "staff@example.com", password: "password1" });
    await impostaRuoliGestore(richiesta({ dev: true }, { email: "staff@example.com", ruoli: { organizzatore: true } }));
    await expect(auth.getUser("abusivo")).rejects.toBeTruthy();
    expect((await auth.getUser(uidDa("staff@example.com"))).customClaims).toEqual({ organizzatore: true });
  });

  it("anche un occupante con email verificata viene sostituito, portando con sé i ruoli (seconda revisione, I1)", async () => {
    await auth.createUser({ uid: "occupante", email: "staff@example.com", emailVerified: true });
    await auth.setCustomUserClaims("occupante", { iscrizioni: true });
    await impostaRuoliGestore(richiesta({ dev: true }, { email: "staff@example.com", ruoli: { comunicazione: true } }));
    await expect(auth.getUser("occupante")).rejects.toBeTruthy();
    expect((await auth.getUser(uidDa("staff@example.com"))).customClaims).toEqual({ iscrizioni: true, comunicazione: true });
  });

  it("i ruoli trasferiti vengono annotati prima di cancellare l'occupante (seconda revisione, I2)", async () => {
    await auth.createUser({ uid: "occupante", email: "staff@example.com", emailVerified: true });
    await auth.setCustomUserClaims("occupante", { dev: true });
    await impostaRuoliGestore(richiesta({ dev: true }, { email: "staff@example.com", ruoli: { comunicazione: true } }));
    const voci = (await db.doc("report/ruoli").get()).get("trasferiti");
    expect(voci).toEqual([expect.objectContaining({ email: "staff@example.com", da: "occupante", ruoli: ["dev"] })]);
  });
});

describe("I2: l'import non fa perdere i ruoli dello staff", () => {
  beforeEach(pulisci);

  it("trasferisce i ruoli dall'account occupante a quello nuovo", async () => {
    await auth.createUser({ uid: "dev-casuale", email: "dev@example.com", emailVerified: true });
    await auth.setCustomUserClaims("dev-casuale", { dev: true, comunicazione: true });
    await bucket.file("import/staff.xlsx").save(await xlsx([["Email", "Categoria"], ["dev@example.com", "STAFF"]]));
    const r = await confermaImportGestore(richiesta({ iscrizioni: true }, { percorso: "import/staff.xlsx", confermaRimozioni: false }));
    expect(r.emailLiberate).toEqual(["dev@example.com"]);
    expect((await auth.getUser(uidDa("dev@example.com"))).customClaims).toEqual({ dev: true, comunicazione: true, iscritto: true, gruppo: "oc" });
  });
});

describe("linkAccesso con un account che non è quello dell'import (seconda revisione, M3)", () => {
  beforeEach(pulisci);

  it("rifiuta se l'email è di un account con uid diverso da uidDa(email)", async () => {
    await auth.createUser({ uid: "altro", email: "x@example.com" });
    await db.doc(`partecipanti/${uidDa("x@example.com")}`).set({ email: "x@example.com", attivo: true });
    await expect(linkAccessoGestore(richiesta({ organizzatore: true }, { email: "x@example.com" })))
      .rejects.toMatchObject({ code: "failed-precondition" });
  });
});

describe("M3: il link d'emergenza non serve a prendere un account con ruoli", () => {
  beforeEach(pulisci);

  it("l'organizzatore non genera link per chi ha ruoli; il dev sì", async () => {
    const uid = uidDa("dev@example.com");
    await auth.createUser({ uid, email: "dev@example.com" });
    await auth.setCustomUserClaims(uid, { dev: true, iscritto: true });
    await db.doc(`partecipanti/${uid}`).set({ email: "dev@example.com", attivo: true });
    await expect(linkAccessoGestore(richiesta({ organizzatore: true }, { email: "dev@example.com" })))
      .rejects.toMatchObject({ code: "permission-denied" });
    expect((await linkAccessoGestore(richiesta({ dev: true }, { email: "dev@example.com" }))).link).toMatch(/oobCode=/);
  });
});
