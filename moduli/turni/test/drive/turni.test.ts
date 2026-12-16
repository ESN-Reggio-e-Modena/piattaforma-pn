// Fonte Drive dei turni (la Bibbia OC/Staff) letta dal motore di drive-sync, sull'emulatore, con un finto Drive.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "../../../../src/lib/admin.js";
import { docImpostazioni, sincronizza } from "../../../../src/moduli/drive-sync/index.js";
import { pulisci } from "../../../aiuti/emulatori.js";
import { ID, T, finto, xlsx } from "../../drive-sync/aiuti.js";

const bibbia = (conSafe = true) => xlsx([
  { nome: "Sabato 12", righe: [
    [null, null, T("SABATO 12 DICEMBRE")], [],
    [T("RUOLO"), T("NOME"), T("22:00"), null, null, null, T("23:00"), null, null, null, T("00:00")],
    [T("OC"), T("Anna Bianchi"), T("COFFEE BREAK", 2), null, null, null, ...(conSafe ? [T("SAFE TEAM", 4)] : [])],
    [T("Staff"), T("Luca Rossi"), T("COFFEE BREAK", 2)],
    [T("Staff"), T("Tizio Sconosciuto"), T("COFFEE BREAK", 2)],
  ] },
  { nome: "Spiegazioni", righe: [
    [T("TURNI E COSA FARE")],
    [T("GIORNO"), T("TURNO"), null, T("COSA FARE"), null, T("ORARIO"), T("CHI")],
    [T("SABATO 12"), T("COFFEE BREAK"), null, T("Servire il caffè."), null, T("22:00-22:30"), T("Anna Bianchi, Luca Rossi")],
  ] },
]);

describe("fonte Drive: Bibbia dei turni", () => {
  beforeEach(async () => {
    await pulisci();
    await db.doc("partecipanti/u-anna").set({ nome: "Anna", cognome: "Bianchi", gruppo: "oc", attivo: true });
    await db.doc("partecipanti/u-luca").set({ nome: "Luca", cognome: "Rossi", gruppo: "oc", attivo: true });
  });

  it("scrive i turni, poi non riscarica finché il file non cambia; la nuova versione toglie i turni spariti", async () => {
    await db.doc(docImpostazioni("turni")).set({ fileId: ID, attiva: true });
    const v1 = finto("2026-12-08T10:00:00Z", () => bibbia());
    const e1 = await sincronizza("turni", { lettore: v1.lettore });
    expect(e1).toMatchObject({ esito: "ok", totale: 2 });
    expect(e1.avvisi.join()).toContain("Tizio Sconosciuto");
    expect((await db.collection("turni").get()).docs.map((d) => d.get("attivita")).sort()).toEqual(["COFFEE BREAK", "SAFE TEAM"]);
    expect((await db.doc("report/turni").get()).get("autore")).toBe("automatica");

    expect((await sincronizza("turni", { lettore: v1.lettore })).esito).toBe("invariato");
    expect(v1.scarica).toHaveBeenCalledTimes(1);

    const v2 = finto("2026-12-08T11:00:00Z", () => bibbia(false));
    expect(await sincronizza("turni", { lettore: v2.lettore })).toMatchObject({ esito: "ok", totale: 1 });
    expect((await db.collection("turni").get()).docs.map((d) => d.get("attivita"))).toEqual(["COFFEE BREAK"]);
  });

  it("turni: nuovi e cancellati vanno in un solo commit (niente turni doppi se la scrittura si ferma)", async () => {
    await db.doc(docImpostazioni("turni")).set({ fileId: ID, attiva: true });
    await sincronizza("turni", { lettore: finto("o1", () => bibbia()).lettore });
    const prima = (await db.collection("turni").get()).docs.map((d) => d.id);
    // il SAFE TEAM si sposta di un'ora: id nuovo, il vecchio va cancellato nello stesso lotto
    const spostato = () => xlsx([
      { nome: "Sabato 12", righe: [
        [null, null, T("SABATO 12 DICEMBRE")], [],
        [T("RUOLO"), T("NOME"), T("22:00"), null, null, null, T("23:00"), null, null, null, T("00:00"), null, null, null, T("01:00")],
        [T("OC"), T("Anna Bianchi"), T("COFFEE BREAK", 2), null, null, null, null, null, null, null, T("SAFE TEAM", 4)],
        [T("Staff"), T("Luca Rossi"), T("COFFEE BREAK", 2)],
      ] },
      { nome: "Spiegazioni", righe: [[T("TURNI E COSA FARE")], [T("GIORNO"), T("TURNO"), null, T("COSA FARE"), null, T("ORARIO"), T("CHI")]] },
    ]);
    // si contano i commit dei lotti (la transazione del lease usa un batch suo, senza commit())
    const originale = db.batch.bind(db);
    let commit = 0;
    const spia = vi.spyOn(db, "batch").mockImplementation(() => {
      const b = originale(), c = b.commit.bind(b);
      b.commit = () => { commit++; return c(); };
      return b;
    });
    expect(await sincronizza("turni", { lettore: finto("o2", spostato).lettore })).toMatchObject({ esito: "ok", totale: 2 });
    spia.mockRestore();
    expect(commit).toBe(1);
    const dopo = (await db.collection("turni").get()).docs;
    expect(dopo.map((d) => `${d.get("attivita")} ${d.get("inizio")}`).sort()).toEqual(["COFFEE BREAK 22:00", "SAFE TEAM 00:00"]);
    expect(dopo.filter((d) => prima.includes(d.id)).map((d) => d.get("attivita"))).toEqual(["COFFEE BREAK"]);
  });

  it("un file illeggibile non tocca i turni attuali", async () => {
    await db.doc(docImpostazioni("turni")).set({ fileId: ID, attiva: true });
    await db.doc("turni/vecchio").set({ attivita: "X", origine: "foglio" });
    const { lettore } = finto("v9", async () => Buffer.from("non è un excel"));
    expect((await sincronizza("turni", { lettore })).esito).toBe("errore");
    expect((await db.doc("turni/vecchio").get()).exists).toBe(true);
  });

  it("turni: blocco R8 se il file ha meno della metà; «forza» lo scavalca, ma non un alias verso chi non è OC", async () => {
    await db.doc(docImpostazioni("turni")).set({ fileId: ID, attiva: true });
    await db.doc("turni/a").set({ attivita: "A", origine: "foglio" });
    await db.doc("turni/b").set({ attivita: "B", origine: "foglio" });
    await db.doc("turni/c").set({ attivita: "C", origine: "foglio" });
    const uno = () => bibbia(false);   // un solo turno contro tre
    expect(await sincronizza("turni", { lettore: finto("t1", uno).lettore })).toMatchObject({ esito: "bloccata", messaggio: expect.stringContaining("metà") });
    expect((await db.doc(docImpostazioni("turni")).get()).get("forzabile")).toBe(true);
    expect((await db.collection("turni").get()).size).toBe(3);
    expect(await sincronizza("turni", { lettore: finto("t1", uno).lettore, rileggi: true, forza: true })).toMatchObject({ esito: "ok", totale: 1 });

    await db.doc("partecipanti/u-mia").set({ nome: "Mia", cognome: "Verdi", gruppo: "partecipante", attivo: true });
    await db.doc(docImpostazioni("turni")).set({ alias: ["Tizio Sconosciuto=refuso@example.com"] }, { merge: true });
    const e = await sincronizza("turni", { lettore: finto("t2", () => bibbia()).lettore, forza: true });
    expect(e.esito).toBe("bloccata");
    expect(e.errori.join()).toContain("alias");
    expect((await db.doc(docImpostazioni("turni")).get()).get("forzabile")).toBe(false);
  });
});
