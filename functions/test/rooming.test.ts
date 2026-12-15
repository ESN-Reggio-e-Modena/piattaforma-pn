// Rooming e abbinamento per nome: dati inventati, nessun dato vero.
import { describe, expect, it } from "vitest";
import { calcolaDifferenze, type Riga } from "../src/lib/lista.js";
import { chiaveNome, indicePersone, leggiAlias, trovaPersona } from "../src/lib/nomi.js";
import { calcolaRooming, leggiRoomingDaFogli, schedaHotel, type Foglio } from "../src/lib/rooming.js";
import { leggiFogliExcel } from "../src/lib/roomingExcel.js";
import { xlsxSchede } from "./aiuti/excel.js";

describe("abbinamento per nome", () => {
  it("ignora maiuscole, accenti, apostrofi e ordine", () => {
    expect(chiaveNome("  Mario  ROSSI ")).toBe(chiaveNome("rossi mario"));
    expect(chiaveNome("Niccolò D'Angelo")).toBe(chiaveNome("Niccolo DAngelo"));
  });
  it("omonimi e sconosciuti non si abbinano da soli", () => {
    const i = indicePersone([
      { uid: "a", nome: "Anna", cognome: "Bianchi" }, { uid: "b", nome: "Luca", cognome: "Verdi" }, { uid: "c", nome: "Luca", cognome: "Verdi" },
    ]);
    expect(trovaPersona(i, "bianchi anna")).toEqual({ uid: "a" });
    expect(trovaPersona(i, "Luca Verdi")).toEqual({ ambiguo: ["b", "c"] });
    expect(trovaPersona(i, "Paola Neri")).toBeNull();
  });
});

describe("alias scelti a mano", () => {
  const i = indicePersone([{ uid: "a", nome: "Luca", cognome: "Bruni" }, { uid: "b", nome: "Omar", cognome: "Gialli" }, { uid: "c", nome: "Omar", cognome: "Gialli" }]);
  const daEmail = (e: string) => `uid-${e.split("@")[0]}`;
  it("un nome scritto male rimanda al nome dell'iscrizione", () => {
    const alias = leggiAlias(["Luke Bruni=Luca Bruni"], daEmail);
    expect(trovaPersona(i, "bruni LUKE", alias)).toEqual({ uid: "a" });
    expect(trovaPersona(i, "Luke Bruni")).toBeNull();   // senza alias resta non abbinato
  });
  it("l'email sceglie tra omonimi", () => {
    const alias = leggiAlias(["Omar Gialli=c@example.com"], daEmail);
    expect(trovaPersona(i, "Omar Gialli")).toEqual({ ambiguo: ["b", "c"] });
    expect(trovaPersona(i, "Omar Gialli", alias)).toEqual({ uid: "uid-c" });
  });
  it("un alias scritto male è un errore chiaro", () => {
    expect(() => leggiAlias(["senza uguale"], daEmail)).toThrow(/Alias non valido/);
    expect(() => leggiAlias(["=solo destra"], daEmail)).toThrow(/Alias non valido/);
  });
  it("calcolaRooming usa gli alias e dice quali omonimi ci sono", () => {
    const righe = [{ scheda: "DAUNIA", periodo: "main" as const, hotel: "Daunia", nome: "Luke Bruni", tipo: "Singola", stanza: "1", riga: 4 },
      { scheda: "DAUNIA", periodo: "main" as const, hotel: "Daunia", nome: "Omar Gialli", tipo: "Singola", stanza: "2", riga: 5 }];
    const persone = [{ uid: "a", nome: "Luca", cognome: "Bruni" }, { uid: "b", nome: "Omar", cognome: "Gialli" }, { uid: "c", nome: "Omar", cognome: "Gialli" }];
    const r = calcolaRooming(righe, persone, leggiAlias(["Luke Bruni=Luca Bruni"], daEmail));
    expect(r.perUid.get("a")?.alloggio?.hotel).toBe("Daunia");
    expect(r.ambigui).toEqual([{ nome: "Omar Gialli", scheda: "DAUNIA", uids: ["b", "c"] }]);
  });
});

describe("rooming", () => {
  // Foglio come quello vero: titoli sopra, griglia grafica a sinistra, tabella dati a destra (con colonne dei documenti, che non si leggono).
  const foglio = (nome: string, righe: string[][]): Foglio => ({
    nome,
    righe: [[], ["", `STANZE ${nome}`, "", "", "", "", "", `DATI ${nome}`], ["", "", "", "", "", "", "", "Nome e Cognome", "Tipo documento", "N° documento", "Tipo stanza", "N° stanza"], ...righe],
  });
  const riga = (nome: string, tipo: string, stanza: string) => ["Singola 1", "Anna Bianchi", "", "", "", "", "", nome, "Carta d'identità", "XX000", tipo, stanza];

  it("nome della scheda → hotel e periodo", () => {
    expect(schedaHotel("DAUNIA")).toEqual({ hotel: "Daunia", periodo: "main" });
    expect(schedaHotel("MODERNO (PRE)")).toEqual({ hotel: "Moderno", periodo: "pre" });
    expect(schedaHotel("B&B (POST)")).toEqual({ hotel: "B&B", periodo: "post" });
    expect(schedaHotel("B&B")).toEqual({ hotel: "B&B", periodo: "main" });
    // rinominata senza parentesi: resta un soggiorno PRE/POST, non diventa quello principale
    expect(schedaHotel("MODERNO PRE")).toEqual({ hotel: "Moderno", periodo: "pre" });
    expect(schedaHotel("B&B - post")).toEqual({ hotel: "B&B", periodo: "post" });
    expect(schedaHotel("PRESIDENT")).toEqual({ hotel: "President", periodo: "main" });
  });

  it("legge solo nome, tipo e numero stanza; una scheda senza colonne finisce negli errori", () => {
    const { righe, errori } = leggiRoomingDaFogli([
      foglio("MODERNO", [riga("Anna Bianchi", "Tripla", "2"), riga("Luca Verdi", "Tripla", "2"), riga("", "", "")]),
      { nome: "VUOTA", righe: [["niente"]] },
    ]);
    expect(righe).toHaveLength(2);
    expect(righe[0]).toMatchObject({ hotel: "Moderno", periodo: "main", nome: "Anna Bianchi", tipo: "Tripla", stanza: "2" });
    expect(JSON.stringify(righe)).not.toContain("XX000");
    expect(errori).toHaveLength(1);
  });

  const persone = [
    { uid: "u1", nome: "Anna", cognome: "Bianchi" }, { uid: "u2", nome: "Luca", cognome: "Verdi" },
    { uid: "u3", nome: "Paola", cognome: "Neri" }, { uid: "u4", nome: "Omar", cognome: "Gialli" }, { uid: "u5", nome: "Omar", cognome: "Gialli" },
  ];

  it("compagni di stanza, camera singola, soggiorni PRE e non abbinati", () => {
    const { righe } = leggiRoomingDaFogli([
      foglio("MODERNO", [riga("Anna Bianchi", "Doppia", "2"), riga("Verdi Luca", "Doppia", "2"), riga("Paola Neri", "Singola", "3"), riga("Omar Gialli", "Singola", "4"), riga("Zeno Ignoto", "Singola", "5")]),
      foglio("MODERNO (PRE)", [riga("Anna Bianchi", "Singola", "1")]),
    ]);
    const r = calcolaRooming(righe, persone);
    expect(r.perUid.get("u1")).toEqual({
      alloggio: { hotel: "Moderno", camera: "2", compagni: ["Verdi Luca"], tipo: "Doppia" },
      alloggioPre: { hotel: "Moderno", camera: "1", compagni: [], tipo: "Singola" },
    });
    expect(r.perUid.get("u2")?.alloggio?.compagni).toEqual(["Anna Bianchi"]);
    expect(r.perUid.get("u3")?.alloggio).toMatchObject({ compagni: [], tipo: "Singola" });
    expect(r.nonAbbinati).toEqual([{ nome: "Zeno Ignoto", scheda: "MODERNO" }]);
    expect(r.ambigui).toEqual([{ nome: "Omar Gialli", scheda: "MODERNO", uids: ["u4", "u5"] }]);
    expect(r.perUid.has("u4")).toBe(false);
  });

  it("il numero stanza riparte da 1 per ogni tipo: «Singola 1» e «Doppia 1» sono stanze diverse", () => {
    const { righe } = leggiRoomingDaFogli([foglio("MODERNO", [riga("Anna Bianchi", "Singola", "1"), riga("Luca Verdi", "Doppia", "1"), riga("Paola Neri", "Doppia", "1"), riga("Omar Gialli", "Tripla", "1")])]);
    const r = calcolaRooming(righe, persone);
    expect(r.avvisi).toEqual([]);
    expect(r.perUid.get("u1")?.alloggio?.compagni).toEqual([]);
    expect(r.perUid.get("u2")?.alloggio?.compagni).toEqual(["Paola Neri"]);
    expect(r.perUid.get("u3")?.alloggio?.compagni).toEqual(["Luca Verdi"]);
  });

  it("avvisi: troppi in una stanza, stanza mancante, nome doppio", () => {
    const { righe } = leggiRoomingDaFogli([foglio("DAUNIA", [riga("Anna Bianchi", "Singola", "7"), riga("Luca Verdi", "Singola", "7"), riga("Paola Neri", "Singola", ""), riga("Paola Neri", "Singola", "9")])]);
    const avvisi = calcolaRooming(righe, persone).avvisi.join("|");
    expect(avvisi).toContain("2 persone in una singola");
    expect(avvisi).toContain("senza numero di stanza");
    expect(avvisi).toContain("compare due volte");
  });
});

describe("dal file Excel", () => {
  it("più schede, intestazione non in prima riga: arrivano le righe giuste e nessun documento", async () => {
    const buf = await xlsxSchede([
      { nome: "DAUNIA", righe: [[], ["", "STANZE DAUNIA"], ["", "", "", "Nome e Cognome", "Tipo documento", "N° documento", "Tipo stanza", "N° stanza"], ["", "", "", "Anna Bianchi", "Passaporto", "ZZ999", "Doppia", "5"], ["", "", "", "Luca Verdi", "Passaporto", "ZZ998", "Doppia", "5"]] },
      { nome: "B&B (POST)", righe: [["Nome e Cognome", "N° stanza"], ["Anna Bianchi", "A1"]] },
    ]);
    const { righe, errori } = leggiRoomingDaFogli(await leggiFogliExcel(buf));
    expect(errori).toEqual([]);
    expect(righe.map((r) => `${r.hotel}/${r.periodo}/${r.nome}/${r.stanza}`)).toEqual(["Daunia/main/Anna Bianchi/5", "Daunia/main/Luca Verdi/5", "B&B/post/Anna Bianchi/A1"]);
    expect(JSON.stringify(righe)).not.toContain("ZZ99");
  });
});

describe("import iscritti e rooming convivono", () => {
  const uid = "u1";
  const riga: Riga = { riga: 2, email: "a@example.com", uid, nome: "A", cognome: "B", sezione: "S", categoria: "Delegato", gruppo: "partecipante", intolleranze: [], alloggio: null, pacchetti: [] };
  const doc = { email: "a@example.com", nome: "A", cognome: "B", sezione: "S", categoria: "Delegato", gruppo: "partecipante", intolleranze: [], pacchetti: [], attivo: true };

  it("un Excel senza colonna hotel non cancella né segnala l'alloggio già caricato", () => {
    const d = calcolaDifferenze(new Map([[uid, { ...doc, alloggio: { hotel: "Moderno", camera: "2", compagni: [] } }]]), [riga]);
    expect(d.modificati).toEqual([]);
  });
  it("un Excel con l'hotel lo aggiorna come prima", () => {
    const d = calcolaDifferenze(new Map([[uid, { ...doc, alloggio: null }]]), [{ ...riga, alloggio: { hotel: "Moderno", camera: "2", compagni: [] } }]);
    expect(d.modificati[0]?.campi).toEqual(["alloggio"]);
  });
});
