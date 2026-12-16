import { describe, expect, it, vi } from "vitest";
import writeXlsxFile from "write-excel-file/node";
import { leggiUnioniExcel } from "../../../src/lib/excelUnioni.js";
import { leggiFogliExcel } from "../../../src/lib/roomingExcel.js";
import { calcolaTurni, dataDaGiorno, descrizioneDi, leggiGriglia, leggiSpiegazioni, type FoglioBibbia } from "../../../src/moduli/turni/turniBibbia.js";
import { idTurno } from "../../../src/moduli/turni/turni.js";

// I fogli di prova sono quelli del 2026 (11–13 dicembre): i giorni dei turni vengono dall'edizione, quindi la si fissa qui.
vi.mock("../../../src/lib/edizione.js", () => ({ EDIZIONE: { inizio: "2026-12-11", fine: "2026-12-13", fuso: "Europe/Rome" } }));

// Nomi inventati: nessun dato vero nella repo.
type Cella = { value: string; columnSpan?: number } | null;
const T = (value: string, columnSpan?: number): Cella => ({ value, ...(columnSpan ? { columnSpan } : {}) });

/** Riga di griglia: A ruolo, B nome, poi le celle dalle 22:00 (colonna C) a passi di 15'. */
const riga = (ruolo: string, nome: string, ...celle: Cella[]): Cella[] => [T(ruolo), T(nome), ...celle];
const vuote = (n: number): Cella[] => Array.from({ length: n }, () => null);

const xlsx = async (schede: { nome: string; righe: Cella[][] }[]) =>
  Buffer.from(await (writeXlsxFile as unknown as (d: unknown) => { toBuffer(): Promise<Uint8Array> })(schede.map((s) => ({ sheet: s.nome, data: s.righe }))).toBuffer());

const SABATO = {
  nome: "Sabato 12",
  righe: [
    [null, null, T("SABATO 12 DICEMBRE")],
    [],
    [T("RUOLO"), T("NOME"), T("22:00"), null, null, null, T("23:00"), null, null, null, T("00:00"), null, null, null, T("01:00")],
    [null, T("Programma"), T("SERATA", 8)],
    riga("OC", "Anna Bianchi", T("COFFEE BREAK", 2), null, null, null, T("SAFE TEAM", 6)),        // 22:00–22:30 e 23:00–00:30
    riga("Staff", "Rossi Luca", T("COFFEE BREAK", 2), ...vuote(7), T("NAVETTA 2 RITORNO 00:40", 2)), // stessa attività di Anna, poi 00:00–00:30 di domenica
    riga("Staff", "Sconosciuto Tizio", T("COFFEE BREAK", 2)),
    [],
    [null, T("Persone in turno"), T("3"), T("3")],
  ] as Cella[][],
};
const SPIEGAZIONI = {
  nome: "Spiegazioni",
  righe: [
    [T("TURNI E COSA FARE")],
    [T("GIORNO"), T("TURNO"), null, T("COSA FARE"), null, T("ORARIO"), T("CHI")],
    [T("SABATO 12"), T("COFFEE BREAK"), null, T("Servire il caffè."), null, T("22:00-22:30"), T("Anna Bianchi, Luca Rossi")],
    [null, T("SAFE TEAM"), null, T("Presidio per il benessere."), null, T("23:00-00:30"), T("Anna Bianchi")],
    [null, T("NAVETTE DI RITORNO"), null, T("Accompagnare la corsa di ritorno."), null, T("00:00 → 03:00 (vedi griglia)"), T("NAVETTA 2 RITORNO 00:40: Luca Rossi")],
  ] as Cella[][],
};
const PERSONE = [{ uid: "u-anna", nome: "Anna", cognome: "Bianchi" }, { uid: "u-luca", nome: "Luca", cognome: "Rossi" }];

const leggi = async (): Promise<FoglioBibbia[]> => {
  const file = await xlsx([SABATO, SPIEGAZIONI, { nome: "Turni navette", righe: [[T("non si legge")]] }]);
  const unioni = leggiUnioniExcel(file);
  return (await leggiFogliExcel(file)).map((f) => ({ ...f, unioni: unioni.get(f.nome) ?? [] }));
};

describe("Bibbia dei turni", () => {
  it("riconosce i giorni dal nome della scheda", () => {
    expect(dataDaGiorno("Venerdì 11")).toBe("2026-12-11");
    expect(dataDaGiorno("MERCOLEDÌ 9")).toBe("2026-12-09");
    expect(dataDaGiorno("Turni navette")).toBeNull();
  });

  it("legge le celle unite dell'Excel", async () => {
    const fogli = await leggi();
    expect(fogli.find((f) => f.nome === "Sabato 12")!.unioni).toEqual(["C4:J4", "C5:D5", "G5:L5", "C6:D6", "K6:L6", "C7:D7"]);
  });

  it("trasforma la griglia in blocchi: durata dall'unione, dopo mezzanotte il giorno dopo, righe senza ruolo saltate", async () => {
    const g = leggiGriglia((await leggi()).find((f) => f.nome === "Sabato 12")!)!;
    expect(g.errore).toBeUndefined();
    expect(g.blocchi.map((b) => `${b.nome}|${b.giorno} ${b.inizio}-${b.fine}|${b.etichetta}`)).toEqual([
      "Anna Bianchi|2026-12-12 22:00-22:30|COFFEE BREAK",
      "Anna Bianchi|2026-12-12 23:00-00:30|SAFE TEAM",
      "Rossi Luca|2026-12-12 22:00-22:30|COFFEE BREAK",
      "Rossi Luca|2026-12-13 00:00-00:30|NAVETTA 2 RITORNO 00:40",
      "Sconosciuto Tizio|2026-12-12 22:00-22:30|COFFEE BREAK",
    ]);
    expect(leggiGriglia({ nome: "Ritiri", righe: [], unioni: [] })).toBeNull();
  });

  it("legge le ore salvate come ora vera (Date UTC del 1899) senza spostarle di un'ora", async () => {
    const file = Buffer.from(await (writeXlsxFile as unknown as (d: unknown) => { toBuffer(): Promise<Uint8Array> })([{ sheet: "Lunedì 14", data: [
      [{ value: "RUOLO" }, { value: "NOME" }, { value: new Date(Date.UTC(1899, 11, 30, 9, 0)), type: Date, format: "hh:mm" }, null, null, null, { value: new Date(Date.UTC(1899, 11, 30, 10, 0)), type: Date, format: "hh:mm" }],
      [{ value: "OC" }, { value: "Anna Bianchi" }, null, null, null, null, { value: "JOLLY" }],
    ] }]).toBuffer());
    const [f] = await leggiFogliExcel(file);
    expect(f!.righe[0]!.slice(2, 7)).toEqual(["09:00", "", "", "", "10:00"]);
    expect(leggiGriglia({ ...f!, unioni: [] })!.blocchi).toMatchObject([{ inizio: "10:00", fine: "10:15" }]);
  });

  it("calcola il passo anche quando la prima ora è una mezz'ora (domenica 07:30)", () => {
    const g = leggiGriglia({ nome: "Domenica 13", unioni: ["E3:G3"], righe: [[], [], ["RUOLO", "NOME", "07:30", "", "08:00"], ["OC", "Anna Bianchi", "", "", "JOLLY"]] as string[][] });
    // l'unione E3:G3 sta su un'altra riga: il blocco di riga 4 dura uno slot
    expect(g!.blocchi).toMatchObject([{ giorno: "2026-12-13", inizio: "08:00", fine: "08:15", etichetta: "JOLLY" }]);
  });

  it("raggruppa per giorno, orario e attività, con nomi e persone non abbinate", async () => {
    const fogli = await leggi();
    const blocchi = fogli.flatMap((f) => leggiGriglia(f)?.blocchi ?? []);
    const spiegazioni = leggiSpiegazioni(fogli.find((f) => f.nome === "Spiegazioni")!.righe);
    expect(spiegazioni).toHaveLength(3);
    const r = calcolaTurni(blocchi, spiegazioni, PERSONE);
    expect(r.turni).toHaveLength(3);
    const cb = r.turni.find((t) => t.attivita === "COFFEE BREAK")!;
    expect(cb).toMatchObject({ id: idTurno("2026-12-12", "22:00", "22:30", "coffee  break"), persone: ["u-anna", "u-luca"], nomi: ["Anna Bianchi", "Luca Rossi"], origine: "foglio" });
    expect(r.nonAbbinati).toEqual(["Sconosciuto Tizio"]);
    expect(r.turni.map((t) => t.giorno)).toEqual(["2026-12-12", "2026-12-12", "2026-12-13"]);
  });

  it("prende «cosa fare» dalla riga giusta di Spiegazioni (orario esatto oppure «vedi griglia» con l'etichetta)", async () => {
    const fogli = await leggi();
    const blocchi = fogli.flatMap((f) => leggiGriglia(f)?.blocchi ?? []);
    const r = calcolaTurni(blocchi, leggiSpiegazioni(fogli.find((f) => f.nome === "Spiegazioni")!.righe), PERSONE);
    expect(Object.fromEntries(r.turni.map((t) => [t.attivita, t.descrizione]))).toEqual({
      "COFFEE BREAK": "Servire il caffè.",
      "SAFE TEAM": "Presidio per il benessere.",
      "NAVETTA 2 RITORNO 00:40": "Accompagnare la corsa di ritorno.",   // dopo mezzanotte: conta il giorno della scheda (sabato)
    });
    expect(r.senzaDescrizione).toEqual([]);
  });

  it("il nome del turno conta più dell'orario: un orario uguale in un'altra riga non ruba la descrizione", () => {
    // caso vero del sabato: MICROFONI ha «vedi griglia», FOTO PLENARIA ha lo stesso orario 08:00-11:00 di un turno microfoni
    const sp = [
      { giorno: "2026-12-12", turno: "FOTO PLENARIA + SPONSOR", cosaFare: "Foto.", orario: "08:00-11:00", chi: "FOTO PLENARIA: Luca Rossi" },
      { giorno: "2026-12-12", turno: "MICROFONI (+ SUPPORTO CT)", cosaFare: "Microfoni.", orario: "08:00 → 20:30 (vedi griglia)", chi: "MICROFONI: Anna Bianchi" },
      { giorno: "2026-12-12", turno: "JOLLY", cosaFare: "A disposizione.", orario: "08:00 → 03:00 (vedi griglia)", chi: "Anna Bianchi" },
      { giorno: "2026-12-12", turno: "COORDINAMENTO OC", cosaFare: "Coordinare.", orario: "10:00-20:00", chi: "REFERENTE CENA: Anna Bianchi" },
    ];
    const b = (etichetta: string, inizio = "08:00", fine = "11:00") => ({ scheda: "Sabato 12", giornoScheda: "2026-12-12", giorno: "2026-12-12", inizio, fine, etichetta, nome: "Anna Bianchi", riga: 5 });
    expect(descrizioneDi(b("MICROFONI"), sp)).toBe("Microfoni.");
    expect(descrizioneDi(b("MICROFONI + SUPPORTO CT"), sp)).toBe("Microfoni.");
    expect(descrizioneDi(b("JOLLY"), sp)).toBe("A disposizione.");
    expect(descrizioneDi(b("FOTO PLENARIA"), sp)).toBe("Foto.");
    expect(descrizioneDi(b("REFERENTE CENA", "10:00", "20:00"), sp)).toBe("Coordinare.");   // etichetta scritta solo in CHI
    expect(descrizioneDi(b("PAUSA PRANZO"), sp)).toBe("");                                   // nessuna parola in comune: meglio vuota che sbagliata
  });

  it("senza il suo orario nella riga una parola generica non basta; se il giorno non ha la riga, vale lo stesso nome di un altro giorno", () => {
    // casi veri del 9/12: RITIRO PIZZERIA prendeva l'erbazzone di RITIRO MELLI, SERVIZIO CENA BUFFET il controllo ingressi
    const sp = [
      { giorno: "2026-12-11", turno: "RITIRO MELLI h 8:30", cosaFare: "Ritiro dell'erbazzone.", orario: "08:00-09:30", chi: "Anna Bianchi" },
      { giorno: "2026-12-11", turno: "CONTROLLO INGRESSI + LISTA CENA", cosaFare: "Controllo ingressi.", orario: "20:45-22:00", chi: "Anna Bianchi" },
      { giorno: "2026-12-11", turno: "CREAZIONE MATERIALE PER SPONSOR", cosaFare: "Contenuti per gli sponsor.", orario: "15:45-17:15", chi: "Anna Bianchi" },
      { giorno: "2026-12-12", turno: "CREAZIONE MATERIALE PER SPONSOR", cosaFare: "Contenuti per gli sponsor (sabato).", orario: "09:45-11:00", chi: "Anna Bianchi" },
      { giorno: "2026-12-12", turno: "SERVIZIO CENA BUFFET", cosaFare: "Servire la cena.", orario: "21:00-23:00", chi: "Anna Bianchi" },
      { giorno: "2026-12-13", turno: "FOTO PLENARIA + SPONSOR", cosaFare: "Foto.", orario: "09:00-12:00", chi: "Anna Bianchi" },
    ];
    const b = (giorno: string, etichetta: string, inizio: string, fine: string) => ({ scheda: "x", giornoScheda: giorno, giorno, inizio, fine, etichetta, nome: "Anna Bianchi", riga: 5 });
    expect(descrizioneDi(b("2026-12-11", "RITIRO MELLI h 8:30", "08:00", "09:30"), sp)).toBe("Ritiro dell'erbazzone.");
    expect(descrizioneDi(b("2026-12-11", "RITIRO PIZZERIA NOCEMOSCATA H12", "11:30", "12:45"), sp)).toBe("");
    expect(descrizioneDi(b("2026-12-11", "RITIRO MATERIALE IN UFFICIO", "09:30", "10:30"), sp)).toBe("");
    expect(descrizioneDi(b("2026-12-11", "CONTROLLO INGRESSI + LISTA CENA", "21:00", "22:15"), sp)).toBe("Controllo ingressi.");   // tutte le parole: vale anche fuori orario
    expect(descrizioneDi(b("2026-12-11", "SERVIZIO CENA BUFFET", "21:00", "21:15"), sp)).toBe("Servire la cena.");               // dalla riga di sabato
    expect(descrizioneDi(b("2026-12-13", "CREAZIONE MATERIALE PER SPONSOR", "10:00", "11:15"), sp)).toBe("Contenuti per gli sponsor (sabato).");   // il giorno più vicino
  });

  it("stesso ritiro alla stessa ora in luoghi diversi: due turni, ognuno col suo luogo; senza conflitto l'id non cambia", () => {
    const b = (nome: string, luogo?: string) => ({ scheda: "Sabato 12", giornoScheda: "2026-12-12", giorno: "2026-12-12", inizio: "09:00", fine: "10:00", etichetta: "RITIRO X", nome, riga: 5, ...(luogo ? { luogo } : {}) });
    const r = calcolaTurni([b("Anna Bianchi", "Via A"), b("Luca Rossi", "Via B")], [], PERSONE);
    expect(r.turni.map((t) => `${t.luogo}:${t.persone.join()}`).sort()).toEqual(["Via A:u-anna", "Via B:u-luca"]);
    const uno = calcolaTurni([b("Anna Bianchi", "Via A"), b("Luca Rossi", "Via A")], [], PERSONE);
    expect(uno.turni).toHaveLength(1);
    expect(uno.turni[0]!.id).toBe(idTurno("2026-12-12", "09:00", "10:00", "RITIRO X"));
  });

  it("un alias sceglie la persona giusta", async () => {
    const blocchi = (await leggi()).flatMap((f) => leggiGriglia(f)?.blocchi ?? []);
    const r = calcolaTurni(blocchi, [], PERSONE, new Map([["sconosciuto tizio", "uid:u-anna"]]));
    expect(r.nonAbbinati).toEqual([]);
    expect(r.turni.find((t) => t.attivita === "COFFEE BREAK")!.persone).toEqual(["u-anna", "u-luca"]);
  });
});
