// Fonte Drive dei turni navette del sabato letta dal motore di drive-sync, sull'emulatore, con un finto Drive.
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "../../../../src/lib/admin.js";
import { docImpostazioni, sincronizza } from "../../../../src/moduli/drive-sync/index.js";
import { xlsxSchede } from "../../../aiuti/excel.js";
import { pulisci } from "../../../aiuti/emulatori.js";
import { ID, finto } from "../../drive-sync/aiuti.js";


describe("fonte Drive: navette", () => {
  beforeEach(async () => {
    await pulisci();
    await db.doc("partecipanti/u-anna").set({ nome: "Anna", cognome: "Bianchi", gruppo: "oc", attivo: true });
    await db.doc("partecipanti/u-luca").set({ nome: "Luca", cognome: "Rossi", gruppo: "oc", attivo: true });
  });

  it("navette: scrive solo navettaSab (anche a chi non è OC), toglie chi manca salvo chi somiglia a un nome non abbinato, blocca sotto la metà", async () => {
    await db.doc("partecipanti/u-sara").set({ nome: "Sara", cognome: "Gialli", gruppo: "partecipante", attivo: true, alloggio: { hotel: "B&B" } });
    await db.doc(docImpostazioni("navette")).set({ fileId: ID, attiva: true });
    const file = (...nomi: string[]) => () => xlsxSchede([{ nome: "Turni navette", righe: [
      ["NAVETTA 1 h 20:35"], ["Gruppo: DELEGATI – tot. 3/50"], ["Nome", "Ruolo"],
      ...nomi.map((n) => [n, n === "Anna Bianchi" ? "OC" : "Delegato"]), ["NAVETTE DI RITORNO"], ["01:20", "Navetta 1", "Anna Bianchi"],
    ] }]);
    expect(await sincronizza("navette", { lettore: finto("v1", file("Anna Bianchi", "Luca Rossi", "Sara Gialli")).lettore })).toMatchObject({ esito: "ok", totale: 3 });
    const sara = (await db.doc("partecipanti/u-sara").get()).data()!;
    expect(sara.navettaSab).toEqual({ numero: 1, ora: "20:35", gruppo: "DELEGATI", responsabili: ["Anna Bianchi"], ritorni: [{ numero: 1, ora: "01:20" }] });
    expect(sara.alloggio).toEqual({ hotel: "B&B" });   // gli altri campi restano
    // un nome scritto male: chi «manca» non perde la navetta
    const refuso = await sincronizza("navette", { lettore: finto("v2", file("Anna Bianchi", "Luca Rossi", "Saraa Giall")).lettore });
    expect(refuso.avvisi.join()).toContain("NON tolta");
    expect((await db.doc("partecipanti/u-sara").get()).get("navettaSab")).toBeDefined();
    expect((await sincronizza("navette", { lettore: finto("v3", file("Anna Bianchi", "Luca Rossi")).lettore })).avvisi.join()).toContain("navetta tolta: Sara Gialli");
    expect((await db.doc("partecipanti/u-sara").get()).get("navettaSab")).toBeUndefined();
    // un nome del foglio non iscritto («Ugo Ignoto») non blocca chi è uscito davvero: Sara non somiglia a nessun nome non abbinato, la perde subito
    await sincronizza("navette", { lettore: finto("v3b", file("Anna Bianchi", "Luca Rossi", "Sara Gialli")).lettore });
    expect((await db.doc("partecipanti/u-sara").get()).get("navettaSab")).toBeDefined();
    const nonIscritto = await sincronizza("navette", { lettore: finto("v3c", file("Anna Bianchi", "Luca Rossi", "Ugo Ignoto")).lettore });
    expect(nonIscritto.avvisi.join()).toContain("Non abbinato (non vedrà la sua navetta): Ugo Ignoto");
    expect(nonIscritto.avvisi.join()).toContain("navetta tolta: Sara Gialli");
    expect((await db.doc("partecipanti/u-sara").get()).get("navettaSab")).toBeUndefined();
    expect(await sincronizza("navette", { lettore: finto("v4", file("Luca Rossi"), ).lettore })).toMatchObject({ esito: "ok" });   // 1 su 2: non sotto la metà
    expect(await sincronizza("navette", { lettore: finto("v5", file("Nessuno Noto")).lettore })).toMatchObject({ esito: "bloccata", messaggio: expect.stringContaining("metà") });
  });
});
