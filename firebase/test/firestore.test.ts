// Test delle regole Firestore (ARCHITETTURA, R3, R15): nessuno legge i dati di un altro,
// un account non importato o senza consenso non legge nulla.
import { readFileSync } from "node:fs";
import {
  assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  addDoc, collection, doc, getDoc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, updateDoc, where,
} from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

let env: RulesTestEnvironment;
const ISCRITTO = { iscritto: true, consenso: true };

const db = (uid: string | null, token: Record<string, unknown> = {}) =>
  uid ? env.authenticatedContext(uid, token).firestore() : env.unauthenticatedContext().firestore();

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-pn",
    firestore: { rules: readFileSync(new URL("../../generato/firestore.rules", import.meta.url), "utf8"), host: "127.0.0.1", port: 8080 },
  });
});
afterAll(async () => env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore();
    for (const uid of ["anna", "bea", "oc1", "estraneo"]) await setDoc(doc(d, `partecipanti/${uid}`), { nome: uid, intolleranze: ["vegan"] });
    await setDoc(doc(d, "consensi/anna"), { privacy: true });
    await setDoc(doc(d, "live/area"), { survivalUrl: "https://esempio.it" });
    await setDoc(doc(d, "avvisi/a1"), { pubblicato: true, visibileA: ["partecipante"], creato: new Date() });
    await setDoc(doc(d, "avvisi/a2"), { pubblicato: false, visibileA: ["partecipante"], creato: new Date() });
    await setDoc(doc(d, "avvisi/a3"), { pubblicato: true, visibileA: ["oc"], creato: new Date() });
    await setDoc(doc(d, "report/import"), { creati: 1 });
    await setDoc(doc(d, "turni/t1"), { giorno: "2026-12-12", inizio: "10:30", fine: "11:30", attivita: "Coffee break", persone: ["oc1"] });
  });
});

const anna = () => db("anna", { ...ISCRITTO, gruppo: "partecipante", email: "anna@example.com" });
const bea = () => db("bea", { iscritto: true, gruppo: "partecipante" });
const oc1 = () => db("oc1", { ...ISCRITTO, gruppo: "oc" });
const estraneo = () => db("estraneo");
const com = () => db("com", { comunicazione: true });
const org = () => db("org", { organizzatore: true });
const fee = () => db("fee1", { ...ISCRITTO, gruppo: "fee" });
const isc = () => db("isc", { iscrizioni: true });
const anonimo = () => db(null);

describe("partecipanti", () => {
  it("il partecipante legge solo il proprio profilo", async () => {
    await assertSucceeds(getDoc(doc(anna(), "partecipanti/anna")));
    await assertFails(getDoc(doc(anna(), "partecipanti/oc1")));
  });
  it("senza consenso o senza import non si legge nulla", async () => {
    await assertFails(getDoc(doc(bea(), "partecipanti/bea")));
    await assertFails(getDoc(doc(estraneo(), "partecipanti/estraneo")));
  });
  it("un membro OC legge i profili, intolleranze comprese (R15)", async () => {
    await assertSucceeds(getDoc(doc(oc1(), "partecipanti/anna")));
  });
  it("nessuno scrive dal client", async () => {
    await assertFails(setDoc(doc(anna(), "partecipanti/anna"), { gruppo: "oc" }));
    await assertFails(setDoc(doc(isc(), "partecipanti/anna"), { gruppo: "oc" }));
  });
});

describe("consensi", () => {
  it("li legge il partecipante e l'organizzatore, non la comunicazione", async () => {
    await assertSucceeds(getDoc(doc(anna(), "consensi/anna")));
    await assertSucceeds(getDoc(doc(org(), "consensi/anna")));
    await assertFails(getDoc(doc(com(), "consensi/anna")));
    await assertFails(setDoc(doc(anna(), "consensi/anna"), { privacy: true }));
  });
});

describe("live/area", () => {
  it("la leggono gli iscritti con consenso, la scrive la comunicazione", async () => {
    await assertSucceeds(getDoc(doc(anna(), "live/area")));
    await assertFails(getDoc(doc(estraneo(), "live/area")));
    await assertFails(setDoc(doc(anna(), "live/area"), { survivalUrl: "https://x.it" }));
    await assertSucceeds(setDoc(doc(com(), "live/area"), { survivalUrl: "https://x.it" }));
  });
});

describe("avvisi", () => {
  it("il partecipante legge solo quelli pubblicati per il suo gruppo", async () => {
    await assertSucceeds(getDocs(query(collection(anna(), "avvisi"),
      where("pubblicato", "==", true), where("visibileA", "array-contains", "partecipante"),
      orderBy("creato", "desc"), limit(20))));
    await assertFails(getDocs(collection(anna(), "avvisi")));
    await assertFails(getDoc(doc(anna(), "avvisi/a3")));
    await assertFails(getDoc(doc(estraneo(), "avvisi/a1")));
  });
  it("la comunicazione li legge e li scrive tutti", async () => {
    await assertSucceeds(getDocs(collection(com(), "avvisi")));
    await assertSucceeds(setDoc(doc(com(), "avvisi/nuovo"), { pubblicato: false, visibileA: ["oc"] }));
    await assertFails(setDoc(doc(anna(), "avvisi/nuovo"), { pubblicato: true }));
  });
});

describe("report", () => {
  it("lo leggono iscrizioni e comunicazione, non i partecipanti", async () => {
    await assertSucceeds(getDoc(doc(isc(), "report/import")));
    await assertSucceeds(getDoc(doc(com(), "report/import")));
    await assertFails(getDoc(doc(anna(), "report/import")));
    await assertFails(setDoc(doc(isc(), "report/import"), { creati: 2 }));
  });
});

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
  it("nessun client li scrive, nemmeno l'organizzatore: si inseriscono a mano dalla console", async () => {
    await assertFails(setDoc(doc(org(), "turni/t2"), { giorno: "2026-12-11", persone: [] }));
    await assertFails(setDoc(doc(oc1(), "turni/t3"), { giorno: "2026-12-11", persone: ["oc1"] }));
    await assertFails(updateDoc(doc(com(), "turni/t1"), { persone: [] }));
  });
});


describe("collezioni tolte (messaggi, richieste, impostazioni)", () => {
  it("restano chiuse a tutti: niente scrittura anonima né lettura dell'organizzatore", async () => {
    await assertFails(addDoc(collection(anonimo(), "messaggi"), { nome: "A", messaggio: "Ciao", creato: serverTimestamp() }));
    await assertFails(addDoc(collection(anna(), "richieste"), { uid: "anna", testo: "Aiuto", creato: serverTimestamp() }));
    await assertFails(getDocs(collection(org(), "messaggi")));
    await assertFails(getDocs(collection(org(), "richieste")));
    await assertFails(setDoc(doc(org(), "impostazioni/turni"), { foglioId: "abc" }));
  });
});

describe("Flappy Canary", () => {
  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const d = ctx.firestore();
      await setDoc(doc(d, "flappy/impostazioni"), { classificaVisibile: true, giocoAttivo: true, periodiStop: [] });
      await setDoc(doc(d, "flappy/classifica"), { top: [{ n: "ANNA", c: 10, t: 1 }] });
      await setDoc(doc(d, "flappyGiocatori/anna"), { nome: "ANNA", best: 10 });
      await setDoc(doc(d, "flappyGiocatori/bea"), { nome: "BEA", best: 3 });
      await setDoc(doc(d, "flappyNomi/ANNA"), { uid: "anna" });
      await setDoc(doc(d, "flappyCorse/anna"), { t: 1, n: "x" });
      await setDoc(doc(d, "flappyConsensi/anna"), { versione: "v4" });
    });
  });
  it("chi ha accesso all'area legge stato e classifica", async () => {
    await assertSucceeds(getDoc(doc(anna(), "flappy/impostazioni")));
    await assertSucceeds(getDoc(doc(anna(), "flappy/classifica")));
    await assertSucceeds(getDoc(doc(oc1(), "flappy/classifica")));
  });
  it("estranei, anonimi e chi non ha il consenso non leggono niente", async () => {
    for (const d of [estraneo(), anonimo(), bea()]) {
      await assertFails(getDoc(doc(d, "flappy/impostazioni")));
      await assertFails(getDoc(doc(d, "flappy/classifica")));
    }
  });
  it("con la classifica nascosta la leggono solo gli admin", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), "flappy/impostazioni"), { classificaVisibile: false }));
    await assertFails(getDoc(doc(anna(), "flappy/classifica")));
    await assertSucceeds(getDoc(doc(com(), "flappy/classifica")));
    await assertSucceeds(getDoc(doc(org(), "flappy/classifica")));
    await assertFails(getDoc(doc(isc(), "flappy/classifica")));
  });
  it("ognuno legge solo il proprio giocatore", async () => {
    await assertSucceeds(getDoc(doc(anna(), "flappyGiocatori/anna")));
    await assertFails(getDoc(doc(anna(), "flappyGiocatori/bea")));
    await assertFails(getDoc(doc(estraneo(), "flappyGiocatori/anna")));
  });
  it("nessun client scrive, nemmeno gli admin: solo le Functions", async () => {
    for (const d of [anna(), com(), org(), db("dev1", { dev: true })]) {
      await assertFails(setDoc(doc(d, "flappy/impostazioni"), { giocoAttivo: false }));
      await assertFails(setDoc(doc(d, "flappy/classifica"), { top: [] }));
      await assertFails(updateDoc(doc(d, "flappyGiocatori/anna"), { best: 9999 }));
    }
  });
  it("nomi, partite in corso, iscritti push e chiavi sono chiusi a tutti", async () => {
    for (const d of [anna(), com(), db("dev1", { dev: true })]) {
      for (const p of ["flappyNomi/ANNA", "flappyCorse/anna", "flappyConsensi/anna"]) await assertFails(getDoc(doc(d, p)));
    }
  });
});

