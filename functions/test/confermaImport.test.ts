import { beforeEach, describe, expect, it } from "vitest";
import { confermaImportGestore } from "../src/confermaImport.js";
import { auth, bucket, db } from "../src/lib/admin.js";
import { uidDa } from "../src/lib/uid.js";
import { xlsx } from "./aiuti/excel.js";
import { pulisci, richiesta } from "./aiuti/emulatori.js";

const ISC = { iscrizioni: true };
const carica = async (nome: string, righe: (string | null)[][]) => {
  await bucket.file(`import/${nome}.xlsx`).save(await xlsx(righe));
  return `import/${nome}.xlsx`;
};
const conferma = (percorso: string, confermaRimozioni = false) =>
  confermaImportGestore(richiesta(ISC, { percorso, confermaRimozioni }));

const TRE = [["Email", "Nome", "Categoria"], ["a@example.com", "A", "Delegato"], ["b@example.com", "B", "Staff"], ["c@example.com", "C", "FEE Feste"]];

describe("confermaImport", () => {
  beforeEach(pulisci);

  it("rifiuta chi non ha il ruolo iscrizioni", async () => {
    await expect(confermaImportGestore(richiesta({}, { percorso: "import/x.xlsx", confermaRimozioni: false })))
      .rejects.toMatchObject({ code: "permission-denied" });
  });

  it("il primo import crea gli account con uid, claim e documento", async () => {
    const r = await conferma(await carica("tre", TRE));
    expect(r).toMatchObject({ creati: 3, aggiornati: 0, disabilitati: 0, riabilitati: 0, emailLiberate: [] });
    const b = await auth.getUser(uidDa("b@example.com"));
    expect(b.email).toBe("b@example.com");
    expect(b.disabled).toBe(false);
    expect(b.customClaims).toEqual({ iscritto: true, gruppo: "oc" });
    const doc = (await db.doc(`partecipanti/${uidDa("c@example.com")}`).get()).data();
    expect(doc).toMatchObject({ email: "c@example.com", nome: "C", gruppo: "fee", attivo: true });
    expect((await db.doc("report/import").get()).data()).toMatchObject({ creati: 3, autore: "chiamante@example.com" });
  });

  it("senza conferma non toglie oltre la soglia e non scrive nulla", async () => {
    await conferma(await carica("tre", TRE));
    const due = await carica("due", TRE.slice(0, 3));
    await expect(conferma(due)).rejects.toMatchObject({
      code: "failed-precondition", message: "Il file toglie più del 10% degli iscritti: conferma esplicitamente le rimozioni.",
    });
    expect((await auth.getUser(uidDa("c@example.com"))).disabled).toBe(false);
  });

  it("con conferma disabilita chi è stato tolto e gli toglie 'iscritto'", async () => {
    await conferma(await carica("tre", TRE));
    const r = await conferma(await carica("due", TRE.slice(0, 3)), true);
    expect(r.disabilitati).toBe(1);
    const c = await auth.getUser(uidDa("c@example.com"));
    expect(c.disabled).toBe(true);
    expect(c.customClaims).toEqual({ gruppo: "fee" });
    expect((await db.doc(`partecipanti/${uidDa("c@example.com")}`).get()).get("attivo")).toBe(false);
  });

  it("chi torna in lista viene riabilitato con consenso e invito intatti", async () => {
    await conferma(await carica("tre", TRE));
    const uid = uidDa("c@example.com");
    await auth.setCustomUserClaims(uid, { iscritto: true, gruppo: "fee", consenso: true });
    await db.doc(`partecipanti/${uid}`).update({ invitoInviato: new Date(2026, 11, 5) });
    await conferma(await carica("due", TRE.slice(0, 3)), true);
    const r = await conferma(await carica("tre-bis", TRE));
    expect(r).toMatchObject({ riabilitati: 1, creati: 0 });
    const c = await auth.getUser(uid);
    expect(c.disabled).toBe(false);
    expect(c.customClaims).toEqual({ iscritto: true, gruppo: "fee", consenso: true });
    const doc = (await db.doc(`partecipanti/${uid}`).get()).data();
    expect(doc?.attivo).toBe(true);
    expect(doc?.invitoInviato).toBeTruthy();
  });

  it("libera un'email occupata da un account registrato da sé (R4)", async () => {
    await auth.createUser({ uid: "abusivo", email: "c@example.com", password: "password1" });
    const r = await conferma(await carica("tre", TRE));
    expect(r.emailLiberate).toEqual(["c@example.com"]);
    expect((await auth.getUserByEmail("c@example.com")).uid).toBe(uidDa("c@example.com"));
    await expect(auth.getUser("abusivo")).rejects.toBeTruthy();
  });

  it("un file con errori di riga non scrive nulla", async () => {
    const percorso = await carica("errori", [["Email"], ["a@example.com"], ["A@example.com"]]);
    await expect(conferma(percorso)).rejects.toMatchObject({ code: "invalid-argument" });
    expect((await db.collection("partecipanti").get()).size).toBe(0);
    await expect(auth.getUser(uidDa("a@example.com"))).rejects.toBeTruthy();
  });

  it("senza colonna Categoria non declassa gruppo e claim già salvati", async () => {
    await conferma(await carica("tre", TRE));
    const r = await conferma(await carica("senza-categoria", [["Email", "Nome"], ["b@example.com", "B2"]]), true);
    expect(r.riabilitati).toBe(0);
    const b = await auth.getUser(uidDa("b@example.com"));
    expect(b.customClaims).toMatchObject({ iscritto: true, gruppo: "oc" });
    const doc = (await db.doc(`partecipanti/${uidDa("b@example.com")}`).get()).data();
    expect(doc).toMatchObject({ nome: "B2", categoria: "Staff", gruppo: "oc" });
  });

  it("le email con maiuscole e spazi ritrovano lo stesso account", async () => {
    await conferma(await carica("tre", TRE));
    const r = await conferma(await carica("maiuscole", [["Email", "Nome", "Categoria"], [" A@Example.com ", "A", "Delegato"], ["B@EXAMPLE.COM", "B", "Staff"], ["c@example.com", "C", "FEE Feste"]]));
    expect(r).toMatchObject({ creati: 0, aggiornati: 0, disabilitati: 0 });
  });
});
