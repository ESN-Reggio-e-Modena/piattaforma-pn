// Fonte Drive del rooming dei partecipanti letta dal motore di drive-sync, sull'emulatore, con un finto Drive.
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "../../../../src/lib/admin.js";
import { docImpostazioni, sincronizza } from "../../../../src/moduli/drive-sync/index.js";
import { xlsxSchede } from "../../../aiuti/excel.js";
import { pulisci } from "../../../aiuti/emulatori.js";
import { ID, T, finto, xlsx, type Cella } from "../../drive-sync/aiuti.js";


describe("fonte Drive: rooming", () => {
  beforeEach(async () => {
    await pulisci();
    await db.doc("partecipanti/u-anna").set({ nome: "Anna", cognome: "Bianchi", gruppo: "oc", attivo: true });
    await db.doc("partecipanti/u-luca").set({ nome: "Luca", cognome: "Rossi", gruppo: "oc", attivo: true });
  });

  it("rooming: scrive gli alloggi degli abbinati e blocca se il file ne ha meno della metà", async () => {
    await db.doc(docImpostazioni("rooming")).set({ fileId: ID, attiva: true });
    const due = () => xlsxSchede([{ nome: "DAUNIA", righe: [["Nome e Cognome", "Tipo stanza", "N° stanza"], ["Anna Bianchi", "Doppia", "5"], ["Luca Rossi", "Doppia", "5"]] }]);
    expect(await sincronizza("rooming", { lettore: finto("r1", due).lettore })).toMatchObject({ esito: "ok", totale: 2 });
    expect((await db.doc("partecipanti/u-anna").get()).get("alloggio")).toMatchObject({ camera: expect.stringContaining("5") });

    const vuoto = () => xlsxSchede([{ nome: "DAUNIA", righe: [["Nome e Cognome", "Tipo stanza", "N° stanza"], ["Nessuno Noto", "Singola", "1"]] }]);
    expect(await sincronizza("rooming", { lettore: finto("r2", vuoto).lettore })).toMatchObject({ esito: "bloccata", messaggio: expect.stringContaining("metà") });
    expect((await db.doc("partecipanti/u-anna").get()).get("alloggio")).toBeTruthy();
  });

  it("rooming: «N° stanza» unito sulle righe della camera vale per tutti", async () => {
    await db.doc(docImpostazioni("rooming")).set({ fileId: ID, attiva: true });
    const unito = () => xlsx([{ nome: "DAUNIA", righe: [
      [T("Nome e Cognome"), T("Tipo stanza"), T("N° stanza")],
      [T("Anna Bianchi"), { value: "Doppia", rowSpan: 2 } as Cella, { value: "7", rowSpan: 2 } as Cella],
      [T("Luca Rossi"), null, null],
    ] }]);
    expect(await sincronizza("rooming", { lettore: finto("u1", unito).lettore })).toMatchObject({ esito: "ok", totale: 2 });
    expect((await db.doc("partecipanti/u-luca").get()).get("alloggio")).toMatchObject({ camera: "7", compagni: ["Anna Bianchi"] });
  });
});
