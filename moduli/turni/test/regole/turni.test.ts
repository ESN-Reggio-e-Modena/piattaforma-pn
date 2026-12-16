// Regole Firestore del modulo turni (R18): li leggono il gruppo oc e l'organizzatore, non li scrive nessun client.
import { readFileSync } from "node:fs";
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { collection, doc, getDoc, getDocs, setDoc, updateDoc } from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

let env: RulesTestEnvironment;
const ISCRITTO = { iscritto: true, consenso: true };
const db = (uid: string | null, token: Record<string, unknown> = {}) =>
  uid ? env.authenticatedContext(uid, token).firestore() : env.unauthenticatedContext().firestore();

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-pn",
    firestore: { rules: readFileSync(new URL("../../../generato/firestore.rules", import.meta.url), "utf8"), host: "127.0.0.1", port: 8080 },
  });
});
afterAll(async () => env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), "turni/t1"), { giorno: "2026-12-12", inizio: "10:30", fine: "11:30", attivita: "Coffee break", persone: ["oc1"] });
  });
});

const anna = () => db("anna", { ...ISCRITTO, gruppo: "partecipante", email: "anna@example.com" });
const oc1 = () => db("oc1", { ...ISCRITTO, gruppo: "oc" });
const estraneo = () => db("estraneo");
const com = () => db("com", { comunicazione: true });
const org = () => db("org", { organizzatore: true });
const anonimo = () => db(null);

describe("turni (R18)", () => {
  it("il gruppo oc e l'organizzatore leggono il planning", async () => {
    await assertSucceeds(getDoc(doc(oc1(), "turni/t1")));
    await assertSucceeds(getDocs(collection(oc1(), "turni")));
    await assertSucceeds(getDoc(doc(org(), "turni/t1")));
  });
  it("partecipanti, estranei e anonimi non li leggono", async () => {
    await assertFails(getDoc(doc(anna(), "turni/t1")));
    await assertFails(getDoc(doc(estraneo(), "turni/t1")));
    await assertFails(getDoc(doc(anonimo(), "turni/t1")));
  });
  it("nessun client li scrive, nemmeno l'organizzatore: li scrive la sincronizzazione dal file", async () => {
    await assertFails(setDoc(doc(org(), "turni/t2"), { giorno: "2026-12-11", persone: [] }));
    await assertFails(setDoc(doc(oc1(), "turni/t3"), { giorno: "2026-12-11", persone: ["oc1"] }));
    await assertFails(updateDoc(doc(com(), "turni/t1"), { persone: [] }));
  });
});
