import { beforeEach, describe, expect, it } from "vitest";
import { anteprimaImportGestore } from "../src/anteprimaImport.js";
import { bucket, db } from "../src/lib/admin.js";
import { uidDa } from "../src/lib/uid.js";
import { xlsx } from "./aiuti/excel.js";
import { pulisci, richiesta } from "./aiuti/emulatori.js";

const ISC = { iscrizioni: true };

describe("anteprimaImport", () => {
  beforeEach(pulisci);

  it("rifiuta chi non ha il ruolo iscrizioni", async () => {
    await expect(anteprimaImportGestore(richiesta({ comunicazione: true }, { percorso: "import/a.xlsx" })))
      .rejects.toMatchObject({ code: "permission-denied" });
  });

  it("rifiuta percorsi fuori da import/", async () => {
    await expect(anteprimaImportGestore(richiesta(ISC, { percorso: "badge/x/fronte.webp" })))
      .rejects.toMatchObject({ code: "invalid-argument" });
  });

  it("spiega quando manca la colonna email, senza scrivere", async () => {
    await bucket.file("import/senza-email.xlsx").save(await xlsx([["Nome"], ["Anna"]]));
    await expect(anteprimaImportGestore(richiesta(ISC, { percorso: "import/senza-email.xlsx" })))
      .rejects.toMatchObject({ code: "invalid-argument", message: "Nella lista manca una colonna con 'email' nell'intestazione" });
  });

  it("chiede conferma se il file toglie più del 10% degli iscritti, senza scrivere nulla", async () => {
    for (let i = 0; i < 10; i++) {
      await db.doc(`partecipanti/${uidDa(`p${i}@example.com`)}`).set({ email: `p${i}@example.com`, nome: `P${i}`, cognome: "", sezione: "", categoria: "", gruppo: "partecipante", intolleranze: [], alloggio: null, attivo: true });
    }
    const righe = [["Email", "Nome"], ...Array.from({ length: 8 }, (_, i) => [`p${i}@example.com`, `P${i}`])];
    await bucket.file("import/otto.xlsx").save(await xlsx(righe));
    const r = await anteprimaImportGestore(richiesta(ISC, { percorso: "import/otto.xlsx" }));
    expect(r).toMatchObject({ totale: 8, nuovi: 0, modificati: 0, rimossi: 2, richiedeConferma: true });
    expect((await db.collection("partecipanti").get()).size).toBe(10);
  });
});
