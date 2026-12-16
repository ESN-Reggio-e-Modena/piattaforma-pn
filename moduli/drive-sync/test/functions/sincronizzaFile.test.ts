// Il motore della sincronizzazione da Drive, sull'emulatore, con un finto Drive e fonti finte: così vale con qualunque
// combinazione di moduli accesi. Le fonti vere (turni, rooming, alloggi OC, navette) hanno i loro test nei loro moduli.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "../../../src/lib/admin.js";
import { motivoBloccoAuto } from "../../../src/moduli/drive-sync/bloccoAuto.js";
import { FONTI, docImpostazioni, idDaLink, sincronizza, sincronizzaFileGestore, type Fonte, type LettoreDrive } from "../../../src/moduli/drive-sync/index.js";
import { pulisci, richiesta } from "../../aiuti/emulatori.js";
import { ID, ORG, finto } from "./aiuti.js";

// Una fonte finta: ogni riga del file diventa un documento di prove/. «ROTTO» non si legge, «ERRORE» è un errore del file,
// «?nome» è un avviso. Come le fonti vere, non scrive se i dati nuovi sono meno della metà di quelli di ora.
const righe = (contenuto: Buffer) => contenuto.toString().split("\n").map((r) => r.trim()).filter(Boolean);
const finta: Fonte = {
  nome: "Fonte di prova",
  leggi: async (contenuto) => {
    const r = righe(contenuto);
    if (r.includes("ROTTO")) throw new Error("non si legge");
    const attuali = await db.collection("prove").get();
    return {
      errori: r.includes("ERRORE") ? ["Una riga non va."] : [],
      avvisi: r.filter((x) => x.startsWith("?")).map((x) => `Non abbinato: ${x}`),
      totale: r.length,
      blocco: motivoBloccoAuto({ attuali: attuali.size, nuovi: r.length }),
      scrivi: async () => {
        const lotto = db.batch();
        attuali.docs.forEach((d) => lotto.delete(d.ref));
        r.forEach((x) => lotto.set(db.doc(`prove/${x}`), { riga: x }));
        await lotto.commit();
        return `${r.length} righe.`;
      },
    };
  },
};
const file = (...r: string[]) => async () => Buffer.from(r.join("\n"));
const righeScritte = async () => (await db.collection("prove").get()).docs.map((d) => d.id).sort();

describe("il motore della sincronizzazione da Drive", () => {
  beforeAll(() => {
    FONTI.prova = finta;
    FONTI.fissa = { ...finta, nome: "Fonte che si rilegge solo se cambia", rilettura: false };
    FONTI.riservata = { ...finta, nome: "Fonte dell'organizzazione", soloOrganizzatore: true };
  });
  afterAll(() => { delete FONTI.prova; delete FONTI.fissa; delete FONTI.riservata; });
  beforeEach(pulisci);

  it("riconosce l'id da un link di Fogli o di Drive", () => {
    expect(idDaLink(`https://docs.google.com/spreadsheets/d/${ID}/edit?usp=drivesdk&rtpof=true`)).toBe(ID);
    expect(idDaLink(`https://drive.google.com/open?id=${ID}`)).toBe(ID);
    expect(idDaLink("https://canva.link/abc")).toBeNull();
  });

  it("senza file configurato o spenta non legge nulla", async () => {
    const { lettore, scarica } = finto("v1", file("a"));
    expect((await sincronizza("prova", { lettore })).esito).toBe("non-configurata");
    await db.doc(docImpostazioni("prova")).set({ fileId: ID, attiva: false });
    expect((await sincronizza("prova", { lettore })).esito).toBe("spenta");
    expect(scarica).not.toHaveBeenCalled();
  });

  it("scrive, poi non riscarica finché il file non cambia; la nuova versione toglie le righe sparite", async () => {
    await db.doc(docImpostazioni("prova")).set({ fileId: ID, attiva: true });
    const v1 = finto("2026-12-08T10:00:00Z", file("a", "b", "?Tizio"));
    const e1 = await sincronizza("prova", { lettore: v1.lettore });
    expect(e1).toMatchObject({ esito: "ok", totale: 3 });
    expect(e1.avvisi.join()).toContain("Tizio");
    expect(await righeScritte()).toEqual(["?Tizio", "a", "b"]);
    expect((await db.doc("report/prova").get()).get("autore")).toBe("automatica");

    expect((await sincronizza("prova", { lettore: v1.lettore })).esito).toBe("invariato");
    expect(v1.scarica).toHaveBeenCalledTimes(1);

    const v2 = finto("2026-12-08T11:00:00Z", file("a", "b"));
    expect(await sincronizza("prova", { lettore: v2.lettore })).toMatchObject({ esito: "ok", totale: 2 });
    expect(await righeScritte()).toEqual(["a", "b"]);
  });

  it("un file illeggibile non tocca i dati attuali", async () => {
    await db.doc(docImpostazioni("prova")).set({ fileId: ID, attiva: true });
    await db.doc("prove/vecchia").set({ riga: "vecchia" });
    expect((await sincronizza("prova", { lettore: finto("v9", file("ROTTO")).lettore })).esito).toBe("errore");
    expect(await righeScritte()).toEqual(["vecchia"]);
  });

  it("blocco R8 se il file ha meno della metà; «forza» lo scavalca, ma non un errore del file", async () => {
    await db.doc(docImpostazioni("prova")).set({ fileId: ID, attiva: true });
    for (const r of ["x1", "x2", "x3"]) await db.doc(`prove/${r}`).set({ riga: r });
    const poche = file("a");   // una riga contro tre
    expect(await sincronizza("prova", { lettore: finto("t1", poche).lettore })).toMatchObject({ esito: "bloccata", messaggio: expect.stringContaining("metà") });
    expect((await db.doc(docImpostazioni("prova")).get()).get("forzabile")).toBe(true);
    expect(await righeScritte()).toEqual(["x1", "x2", "x3"]);
    expect(await sincronizza("prova", { lettore: finto("t1", poche).lettore, rileggi: true, forza: true })).toMatchObject({ esito: "ok", totale: 1 });

    const e = await sincronizza("prova", { lettore: finto("t2", file("a", "ERRORE")).lettore, forza: true });
    expect(e.esito).toBe("bloccata");
    expect(e.errori.join()).toContain("non va");
    expect((await db.doc(docImpostazioni("prova")).get()).get("forzabile")).toBe(false);
  });

  it("Drive: 403 spiega la condivisione, un Documento non si legge, due esecuzioni insieme no", async () => {
    await db.doc(docImpostazioni("prova")).set({ fileId: ID, attiva: true });
    const negato: LettoreDrive = { info: async () => { throw Object.assign(new Error("no"), { response: { status: 403 } }); }, scarica: vi.fn() };
    expect((await sincronizza("prova", { lettore: negato })).messaggio).toContain("Visualizzatore");
    const doc: LettoreDrive = { info: async () => ({ nome: "Doc", modificato: "d1", tipo: "application/vnd.google-apps.document" }), scarica: vi.fn() };
    expect((await sincronizza("prova", { lettore: doc })).messaggio).toContain("non è un Foglio");
    expect(doc.scarica).not.toHaveBeenCalled();
    await db.doc(docImpostazioni("prova")).set({ inCorsoFino: Date.now() + 60_000 }, { merge: true });
    expect((await sincronizza("prova", { lettore: finto("x", file("a")).lettore })).messaggio).toContain("già in corso");
  });

  it("una fonte con «rilettura: false» non si rilegge nemmeno dopo 6 ore; le altre sì", async () => {
    await db.doc(docImpostazioni("fissa")).set({ fileId: ID, attiva: true });
    const v1 = finto("s1", file("a"));
    await sincronizza("fissa", { lettore: v1.lettore });
    expect((await sincronizza("fissa", { lettore: v1.lettore, adesso: Date.now() + 7 * 3600_000 })).esito).toBe("invariato");
    expect(v1.scarica).toHaveBeenCalledTimes(1);

    await db.doc(docImpostazioni("prova")).set({ fileId: ID, attiva: true });
    const r = finto("s1", file("a"));
    await sincronizza("prova", { lettore: r.lettore });
    await sincronizza("prova", { lettore: r.lettore, adesso: Date.now() + 7 * 3600_000 });
    expect(r.scarica).toHaveBeenCalledTimes(2);
  });

  it("«Aggiorna comunque» vale solo per la versione bloccata e non sopravvive a un cambio di link", async () => {
    await db.doc(docImpostazioni("prova")).set({ fileId: ID, attiva: true });
    for (const r of ["a", "b", "c", "d"]) await db.doc(`prove/${r}`).set({ riga: r });
    const una = file("z");
    expect((await sincronizza("prova", { lettore: finto("f1", una).lettore })).esito).toBe("bloccata");
    // il file cambia tra il blocco e il clic: non si forza, si mostra il motivo nuovo
    const e = await sincronizza("prova", { lettore: finto("f2", una).lettore, rileggi: true, forza: true });
    expect(e).toMatchObject({ esito: "bloccata", messaggio: expect.stringContaining("cambiato") });
    expect(await righeScritte()).toEqual(["a", "b", "c", "d"]);

    const chiama = (dati: Record<string, unknown>) => sincronizzaFileGestore(richiesta(ORG, dati as never)) as Promise<{ fonti: { chiave: string; forzabile: boolean }[] }>;
    const s = await chiama({ azione: "configura", fonte: "prova", link: "1ZyXwVuTsRqPoNmLkJiHgFeDcBa987654", attiva: true });
    expect(s.fonti.find((f) => f.chiave === "prova")?.forzabile).toBe(false);
  });

  it("Drive: file nel cestino, errore passeggero che poi si chiarisce, report senza email", async () => {
    await db.doc(docImpostazioni("prova")).set({ fileId: ID, attiva: true });
    const cestino: LettoreDrive = { info: async () => ({ nome: "B", modificato: "c1", tipo: "application/vnd.google-apps.spreadsheet", cestino: true }), scarica: vi.fn() };
    expect((await sincronizza("prova", { lettore: cestino })).messaggio).toContain("cestino");
    const v = finto("c2", file("a"));
    await sincronizza("prova", { lettore: v.lettore, autore: "org@example.com" });
    expect((await db.doc("report/prova").get()).get("autore")).toBe("pannello");
    const giu: LettoreDrive = { info: async () => { throw Object.assign(new Error("giù"), { response: { status: 503 } }); }, scarica: vi.fn() };
    expect((await sincronizza("prova", { lettore: giu })).esito).toBe("errore");
    expect(await sincronizza("prova", { lettore: v.lettore })).toMatchObject({ esito: "invariato" });
    expect((await db.doc(docImpostazioni("prova")).get()).get("esito")).toBe("invariato");
  });

  it("una fonte «soloOrganizzatore» la gestisce solo l'organizzazione: iscrizioni la vede senza dettagli", async () => {
    await db.doc(docImpostazioni("riservata")).set({ fileId: ID, link: ID, attiva: true, alias: ["A=B"], avvisi: ["Non abbinato: X"] });
    const ISCR = { iscritto: true, iscrizioni: true };
    const chiama = (dati: Record<string, unknown>) => sincronizzaFileGestore(richiesta(ISCR, dati as never)) as Promise<{ fonti: { chiave: string; modificabile: boolean; alias: string[]; avvisi: string[] }[] }>;
    const t = (await chiama({ azione: "stato" })).fonti.find((f) => f.chiave === "riservata")!;
    expect(t).toMatchObject({ modificabile: false, alias: [], avvisi: [] });
    await expect(chiama({ azione: "ora", fonte: "riservata" })).rejects.toMatchObject({ code: "permission-denied" });
    await expect(chiama({ azione: "configura", fonte: "riservata", link: ID })).rejects.toMatchObject({ code: "permission-denied" });
    await expect(chiama({ azione: "configura", fonte: "prova", link: ID })).resolves.toBeTruthy();
  });

  it("dal pannello: solo organizzatore o iscrizioni, link e alias controllati", async () => {
    const chiama = (dati: Record<string, unknown>, token: Record<string, unknown> = ORG) => sincronizzaFileGestore(richiesta(token, dati as never)) as Promise<Record<string, unknown>>;
    await expect(chiama({ azione: "stato" }, { iscritto: true, comunicazione: true })).rejects.toMatchObject({ code: "permission-denied" });
    await expect(chiama({ azione: "stato" }, { iscritto: true, iscrizioni: true })).resolves.toMatchObject({ fonti: expect.any(Array) });
    await expect(chiama({ azione: "configura", fonte: "iscritti", link: ID })).rejects.toMatchObject({ code: "invalid-argument" });
    await expect(chiama({ azione: "configura", fonte: "prova", link: "https://canva.link/x" })).rejects.toMatchObject({ code: "invalid-argument" });
    await expect(chiama({ azione: "configura", fonte: "prova", link: `javascript:alert(1)//d/${ID}` })).rejects.toMatchObject({ code: "invalid-argument" });
    await expect(chiama({ azione: "stato" }, null as never)).rejects.toMatchObject({ code: "unauthenticated" });
    await expect(chiama({ azione: "configura", fonte: "prova", link: ID, alias: "senza uguale" })).rejects.toMatchObject({ code: "invalid-argument" });
    const s = await chiama({ azione: "configura", fonte: "prova", link: `https://docs.google.com/spreadsheets/d/${ID}/edit`, alias: "Tizio Sconosciuto=Luca Rossi\n", attiva: true }) as { fonti: { chiave: string }[] };
    expect(s.fonti.find((f) => f.chiave === "prova")).toMatchObject({ attiva: true, alias: ["Tizio Sconosciuto=Luca Rossi"], apri: `https://drive.google.com/open?id=${ID}` });
    expect((await db.doc(docImpostazioni("prova")).get()).get("fileId")).toBe(ID);
  });
});
