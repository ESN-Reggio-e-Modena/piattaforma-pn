// Sincronizzazione automatica dei file da Drive (turni, rooming), sull'emulatore, con un finto Drive.
import { beforeEach, describe, expect, it, vi } from "vitest";
import writeXlsxFile from "write-excel-file/node";
import { db } from "../../../src/lib/admin.js";
import { docImpostazioni, idDaLink, sincronizza, sincronizzaFileGestore, type LettoreDrive } from "../../../src/moduli/drive-sync/index.js";
import { xlsxSchede } from "../../aiuti/excel.js";
import { pulisci, richiesta } from "../../aiuti/emulatori.js";

// Nomi inventati: nessun dato vero nella repo.
type Cella = { value: string; columnSpan?: number; rowSpan?: number } | null;
const T = (value: string, columnSpan?: number): Cella => ({ value, ...(columnSpan ? { columnSpan } : {}) });
const xlsx = async (schede: { nome: string; righe: Cella[][] }[]) =>
  Buffer.from(await (writeXlsxFile as unknown as (d: unknown) => { toBuffer(): Promise<Uint8Array> })(schede.map((s) => ({ sheet: s.nome, data: s.righe }))).toBuffer());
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

const ID = "1AbCdEfGhIjKlMnOpQrStUvWxYz012345";
const finto = (modificato: string, file: () => Promise<Buffer>) => {
  const scarica = vi.fn(async () => file());
  const lettore: LettoreDrive = { info: async () => ({ nome: "Bibbia OC Staff", modificato, tipo: "application/vnd.google-apps.spreadsheet" }), scarica };
  return { lettore, scarica };
};
const ORG = { iscritto: true, consenso: true, gruppo: "oc", organizzatore: true };

describe("sincronizzazione dei file da Drive", () => {
  beforeEach(async () => {
    await pulisci();
    await db.doc("partecipanti/u-anna").set({ nome: "Anna", cognome: "Bianchi", gruppo: "oc", attivo: true });
    await db.doc("partecipanti/u-luca").set({ nome: "Luca", cognome: "Rossi", gruppo: "oc", attivo: true });
  });

  it("riconosce l'id da un link di Fogli o di Drive", () => {
    expect(idDaLink(`https://docs.google.com/spreadsheets/d/${ID}/edit?usp=drivesdk&rtpof=true`)).toBe(ID);
    expect(idDaLink(`https://drive.google.com/open?id=${ID}`)).toBe(ID);
    expect(idDaLink("https://canva.link/abc")).toBeNull();
  });

  it("senza file configurato o spenta non legge nulla", async () => {
    const { lettore, scarica } = finto("v1", () => bibbia());
    expect((await sincronizza("turni", { lettore })).esito).toBe("non-configurata");
    await db.doc(docImpostazioni("turni")).set({ fileId: ID, attiva: false });
    expect((await sincronizza("turni", { lettore })).esito).toBe("spenta");
    expect(scarica).not.toHaveBeenCalled();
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

  it("rooming: scrive gli alloggi degli abbinati e blocca se il file ne ha meno della metà", async () => {
    await db.doc(docImpostazioni("rooming")).set({ fileId: ID, attiva: true });
    const due = () => xlsxSchede([{ nome: "DAUNIA", righe: [["Nome e Cognome", "Tipo stanza", "N° stanza"], ["Anna Bianchi", "Doppia", "5"], ["Luca Rossi", "Doppia", "5"]] }]);
    expect(await sincronizza("rooming", { lettore: finto("r1", due).lettore })).toMatchObject({ esito: "ok", totale: 2 });
    expect((await db.doc("partecipanti/u-anna").get()).get("alloggio")).toMatchObject({ camera: expect.stringContaining("5") });

    const vuoto = () => xlsxSchede([{ nome: "DAUNIA", righe: [["Nome e Cognome", "Tipo stanza", "N° stanza"], ["Nessuno Noto", "Singola", "1"]] }]);
    expect(await sincronizza("rooming", { lettore: finto("r2", vuoto).lettore })).toMatchObject({ esito: "bloccata", messaggio: expect.stringContaining("metà") });
    expect((await db.doc("partecipanti/u-anna").get()).get("alloggio")).toBeTruthy();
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

  it("Drive: 403 spiega la condivisione, un Documento non si legge, due esecuzioni insieme no", async () => {
    await db.doc(docImpostazioni("turni")).set({ fileId: ID, attiva: true });
    const negato: LettoreDrive = { info: async () => { throw Object.assign(new Error("no"), { response: { status: 403 } }); }, scarica: vi.fn() };
    expect((await sincronizza("turni", { lettore: negato })).messaggio).toContain("Visualizzatore");
    const doc: LettoreDrive = { info: async () => ({ nome: "Doc", modificato: "d1", tipo: "application/vnd.google-apps.document" }), scarica: vi.fn() };
    expect((await sincronizza("turni", { lettore: doc })).messaggio).toContain("non è un Foglio");
    expect(doc.scarica).not.toHaveBeenCalled();
    await db.doc(docImpostazioni("turni")).set({ inCorsoFino: Date.now() + 60_000 }, { merge: true });
    expect((await sincronizza("turni", { lettore: finto("x", () => bibbia()).lettore })).messaggio).toContain("già in corso");
  });

  it("turni: la Bibbia invariata non si rilegge nemmeno dopo 6 ore; il rooming sì", async () => {
    await db.doc(docImpostazioni("turni")).set({ fileId: ID, attiva: true });
    const v1 = finto("s1", () => bibbia());
    await sincronizza("turni", { lettore: v1.lettore });
    expect((await sincronizza("turni", { lettore: v1.lettore, adesso: Date.now() + 7 * 3600_000 })).esito).toBe("invariato");
    expect(v1.scarica).toHaveBeenCalledTimes(1);

    await db.doc(docImpostazioni("rooming")).set({ fileId: ID, attiva: true });
    const r = finto("s1", () => xlsxSchede([{ nome: "DAUNIA", righe: [["Nome e Cognome", "Tipo stanza", "N° stanza"], ["Anna Bianchi", "Doppia", "5"]] }]));
    await sincronizza("rooming", { lettore: r.lettore });
    await sincronizza("rooming", { lettore: r.lettore, adesso: Date.now() + 7 * 3600_000 });
    expect(r.scarica).toHaveBeenCalledTimes(2);
  });

  it("«Aggiorna comunque» vale solo per la versione bloccata e non sopravvive a un cambio di link", async () => {
    await db.doc(docImpostazioni("turni")).set({ fileId: ID, attiva: true });
    for (const id of ["a", "b", "c", "d"]) await db.doc(`turni/${id}`).set({ attivita: id, origine: "foglio" });
    const uno = () => bibbia(false);
    expect((await sincronizza("turni", { lettore: finto("f1", uno).lettore })).esito).toBe("bloccata");
    // il file cambia tra il blocco e il clic: non si forza, si mostra il motivo nuovo
    const e = await sincronizza("turni", { lettore: finto("f2", uno).lettore, rileggi: true, forza: true });
    expect(e).toMatchObject({ esito: "bloccata", messaggio: expect.stringContaining("cambiato") });
    expect((await db.collection("turni").get()).size).toBe(4);

    const chiama = (dati: Record<string, unknown>) => sincronizzaFileGestore(richiesta(ORG, dati as never)) as Promise<{ fonti: { chiave: string; forzabile: boolean }[] }>;
    const s = await chiama({ azione: "configura", fonte: "turni", link: "1ZyXwVuTsRqPoNmLkJiHgFeDcBa987654", attiva: true });
    expect(s.fonti.find((f) => f.chiave === "turni")?.forzabile).toBe(false);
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

  it("Drive: file nel cestino, errore passeggero che poi si chiarisce, report senza email", async () => {
    await db.doc(docImpostazioni("turni")).set({ fileId: ID, attiva: true });
    const cestino: LettoreDrive = { info: async () => ({ nome: "B", modificato: "c1", tipo: "application/vnd.google-apps.spreadsheet", cestino: true }), scarica: vi.fn() };
    expect((await sincronizza("turni", { lettore: cestino })).messaggio).toContain("cestino");
    const v = finto("c2", () => bibbia());
    await sincronizza("turni", { lettore: v.lettore, autore: "org@example.com" });
    expect((await db.doc("report/turni").get()).get("autore")).toBe("pannello");
    const giu: LettoreDrive = { info: async () => { throw Object.assign(new Error("giù"), { response: { status: 503 } }); }, scarica: vi.fn() };
    expect((await sincronizza("turni", { lettore: giu })).esito).toBe("errore");
    expect(await sincronizza("turni", { lettore: v.lettore })).toMatchObject({ esito: "invariato" });
    expect((await db.doc(docImpostazioni("turni")).get()).get("esito")).toBe("invariato");
  });

  it("la Bibbia la gestisce solo l'organizzazione: iscrizioni la vede senza dettagli", async () => {
    await db.doc(docImpostazioni("turni")).set({ fileId: ID, link: ID, attiva: true, alias: ["A=B"], avvisi: ["Non abbinato: X"] });
    const ISCR = { iscritto: true, iscrizioni: true };
    const chiama = (dati: Record<string, unknown>) => sincronizzaFileGestore(richiesta(ISCR, dati as never)) as Promise<{ fonti: { chiave: string; modificabile: boolean; alias: string[]; avvisi: string[] }[] }>;
    const t = (await chiama({ azione: "stato" })).fonti.find((f) => f.chiave === "turni")!;
    expect(t).toMatchObject({ modificabile: false, alias: [], avvisi: [] });
    await expect(chiama({ azione: "ora", fonte: "turni" })).rejects.toMatchObject({ code: "permission-denied" });
    await expect(chiama({ azione: "configura", fonte: "turni", link: ID })).rejects.toMatchObject({ code: "permission-denied" });
    await expect(chiama({ azione: "configura", fonte: "rooming", link: ID })).resolves.toBeTruthy();
  });

  it("dal pannello: solo organizzatore o iscrizioni, link e alias controllati", async () => {
    const chiama = (dati: Record<string, unknown>, token: Record<string, unknown> = ORG) => sincronizzaFileGestore(richiesta(token, dati as never)) as Promise<Record<string, unknown>>;
    await expect(chiama({ azione: "stato" }, { iscritto: true, comunicazione: true })).rejects.toMatchObject({ code: "permission-denied" });
    await expect(chiama({ azione: "stato" }, { iscritto: true, iscrizioni: true })).resolves.toMatchObject({ fonti: expect.any(Array) });
    await expect(chiama({ azione: "configura", fonte: "iscritti", link: ID })).rejects.toMatchObject({ code: "invalid-argument" });
    await expect(chiama({ azione: "configura", fonte: "turni", link: "https://canva.link/x" })).rejects.toMatchObject({ code: "invalid-argument" });
    await expect(chiama({ azione: "configura", fonte: "turni", link: `javascript:alert(1)//d/${ID}` })).rejects.toMatchObject({ code: "invalid-argument" });
    await expect(chiama({ azione: "stato" }, null as never)).rejects.toMatchObject({ code: "unauthenticated" });
    await expect(chiama({ azione: "configura", fonte: "turni", link: ID, alias: "senza uguale" })).rejects.toMatchObject({ code: "invalid-argument" });
    const s = await chiama({ azione: "configura", fonte: "turni", link: `https://docs.google.com/spreadsheets/d/${ID}/edit`, alias: "Tizio Sconosciuto=Luca Rossi\n", attiva: true }) as { fonti: { chiave: string }[] };
    expect(s.fonti.find((f) => f.chiave === "turni")).toMatchObject({ attiva: true, alias: ["Tizio Sconosciuto=Luca Rossi"], apri: `https://drive.google.com/open?id=${ID}` });
    expect((await db.doc(docImpostazioni("turni")).get()).get("fileId")).toBe(ID);
  });
});

