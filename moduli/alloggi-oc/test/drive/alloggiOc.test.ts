// Fonte Drive degli alloggi e delle cene OC/Staff letta dal motore di drive-sync, sull'emulatore, con un finto Drive.
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "../../../../src/lib/admin.js";
import { docImpostazioni, sincronizza } from "../../../../src/moduli/drive-sync/index.js";
import { xlsxSchede } from "../../../aiuti/excel.js";
import { pulisci } from "../../../aiuti/emulatori.js";
import { ID, finto } from "../../drive-sync/aiuti.js";


describe("fonte Drive: alloggi e cene OC", () => {
  beforeEach(async () => {
    await pulisci();
    await db.doc("partecipanti/u-anna").set({ nome: "Anna", cognome: "Bianchi", gruppo: "oc", attivo: true });
    await db.doc("partecipanti/u-luca").set({ nome: "Luca", cognome: "Rossi", gruppo: "oc", attivo: true });
  });

  it("alloggi OC: chi manca si svuota, salvo chi somiglia a un nome non abbinato (scritto male)", async () => {
    await db.doc(docImpostazioni("alloggiOc")).set({ fileId: ID, attiva: true });
    const file = (...nomi: string[]) => () => xlsxSchede([{ nome: "Alloggi", righe: [
      ["Venerdì 11 e sabato 12 – Casa OC", "", "", ""], ["Ospite", "Ruolo", "Dorme da", "Note"], ...nomi.map((n) => [n, "OC", "Casa OC", ""]),
    ] }]);
    expect(await sincronizza("alloggiOc", { lettore: finto("a1", file("Anna Bianchi", "Luca Rossi")).lettore })).toMatchObject({ esito: "ok", totale: 2 });
    expect((await db.doc("partecipanti/u-luca").get()).get("ocNotti")).toBeTruthy();

    const refuso = await sincronizza("alloggiOc", { lettore: finto("a2", file("Anna Bianchi", "Lucaa Rosssi")).lettore });
    expect(refuso.esito).toBe("ok");
    expect(refuso.avvisi.join()).toContain("NON svuotato");
    expect((await db.doc("partecipanti/u-luca").get()).get("ocNotti")).toBeTruthy();

    expect((await sincronizza("alloggiOc", { lettore: finto("a3", file("Anna Bianchi")).lettore })).avvisi.join()).toContain("svuotato: Luca Rossi");
    expect((await db.doc("partecipanti/u-luca").get()).get("ocNotti")).toBeUndefined();

    // un nome del file non iscritto («Ugo Ignoto») non blocca chi è uscito davvero: Luca non gli somiglia, si svuota subito
    await sincronizza("alloggiOc", { lettore: finto("a3b", file("Anna Bianchi", "Luca Rossi")).lettore });
    expect((await db.doc("partecipanti/u-luca").get()).get("ocNotti")).toBeTruthy();
    const nonIscritto = await sincronizza("alloggiOc", { lettore: finto("a3c", file("Anna Bianchi", "Ugo Ignoto")).lettore });
    expect(nonIscritto.avvisi.join()).toContain("Non abbinato: Ugo Ignoto");
    expect(nonIscritto.avvisi.join()).toContain("svuotato: Luca Rossi");
    expect((await db.doc("partecipanti/u-luca").get()).get("ocNotti")).toBeUndefined();
  });

  it("alloggi OC: notti sparite da tutti bloccano anche se le persone restano grazie alle cene", async () => {
    await db.doc(docImpostazioni("alloggiOc")).set({ fileId: ID, attiva: true });
    const cena = ["Cena X – venerdì 11/12", "", ""];
    const file = (conNotti: boolean) => () => xlsxSchede([
      { nome: "Alloggi", righe: [["Venerdì 11 – Casa OC", "", "", ""], ["Ospite", "Ruolo", "Dorme da", "Note"],
        ...(conNotti ? [["Anna Bianchi", "OC", "Casa OC", ""], ["Luca Rossi", "OC", "Casa OC", ""]] : [["Nessuno Noto", "OC", "Casa OC", ""]])] },
      { nome: "Cena", righe: [cena, ["In turno", "", ""], ["Nome", "Ruolo", "Turno"], ["Anna Bianchi", "OC", ""], ["Luca Rossi", "OC", ""]] },
    ]);
    expect((await sincronizza("alloggiOc", { lettore: finto("n1", file(true)).lettore })).esito).toBe("ok");
    expect(await sincronizza("alloggiOc", { lettore: finto("n2", file(false)).lettore })).toMatchObject({ esito: "bloccata", messaggio: expect.stringContaining("metà") });
    expect((await db.doc("partecipanti/u-anna").get()).get("ocNotti")).toHaveLength(1);
  });
});
