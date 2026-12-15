import { describe, expect, it } from "vitest";
import { calcolaDifferenze, codicePacchetto, numeroPack, leggiLista, slugIntolleranza } from "../src/lib/lista.js";
import { uidDa } from "../src/lib/uid.js";
import { xlsx } from "./aiuti/excel.js";

describe("leggiLista", () => {
  it("legge colonne, gruppo, intolleranze e rooming", async () => {
    const { righe, errori } = await leggiLista(await xlsx([
      ["Email", "Nome", "Cognome", "Categoria", "Intolleranze", "Hotel", "Camera", "Compagni"],
      [" Anna@Example.com ", "Anna", "Bianchi", "Delegato", "Gluten free, Vegan", "Hotel Real Fini", "12", "Bea Rossi; Carla Verdi"],
    ]));
    expect(errori).toEqual([]);
    expect(righe[0]).toMatchObject({
      riga: 2, email: "anna@example.com", uid: uidDa("anna@example.com"), nome: "Anna", cognome: "Bianchi",
      categoria: "Delegato", gruppo: "partecipante", intolleranze: ["gluten-free", "vegan"],
      alloggio: { hotel: "Hotel Real Fini", camera: "12", compagni: ["Bea Rossi", "Carla Verdi"] },
    });
  });

  it("senza hotel l'alloggio è null e salta le righe vuote", async () => {
    const { righe } = await leggiLista(await xlsx([["Email", "Nome"], ["a@example.com", "A"], [null, null]]));
    expect(righe).toHaveLength(1);
    expect(righe[0].alloggio).toBeNull();
    expect(righe[0].intolleranze).toEqual([]);
  });

  it("segnala le email ripetute con il numero di riga", async () => {
    const { errori } = await leggiLista(await xlsx([["Email"], ["a@example.com"], ["A@example.com"]]));
    expect(errori).toEqual([{ riga: 3, messaggio: "Email ripetuta (già alla riga 2)" }]);
  });

  it("segnala le email non valide", async () => {
    const { errori } = await leggiLista(await xlsx([["Email"], ["non-una-email"]]));
    expect(errori[0]).toEqual({ riga: 2, messaggio: "Email non valida" });
  });

  it("si ferma se manca la colonna email", async () => {
    await expect(leggiLista(await xlsx([["Nome"], ["Anna"]])))
      .rejects.toThrow("Nella lista manca una colonna con 'email' nell'intestazione");
  });
});

describe("slugIntolleranza", () => {
  it.each([["Gluten free", "gluten-free"], [" Lattosio  ", "lattosio"], ["Senza Glutine", "senza-glutine"], ["Vegetariàno", "vegetariano"]])(
    "%s → %s", (t, s) => expect(slugIntolleranza(t)).toBe(s));
});

describe("colonne mancanti", () => {
  it("senza colonne Pre/Post non scambia Check pagamenti PRE & POST per un pacchetto", async () => {
    const { righe } = await leggiLista(await xlsx([
      ["Email", "Nome", "Check pagamenti PRE & POST"],
      ["a@example.com", "A", "False"],
    ]));
    expect(righe[0].pacchetti).toEqual([]);
    expect(righe[0].presenti).not.toContain("pacchetti");
  });
  it("senza colonna Pack non azzera il pack già salvato", async () => {
    const { righe } = await leggiLista(await xlsx([["Email", "Nome", "Categoria"], ["a@example.com", "A", "Delegato"]]));
    expect(righe[0].presenti).not.toContain("pack");
    const doc = { ...righe[0], pack: 4, attivo: true };
    expect(calcolaDifferenze(new Map([[righe[0].uid, doc]]), righe).modificati).toEqual([]);
  });
});

describe("calcolaDifferenze", () => {
  it("distingue nuovi, modificati, rimossi e invariati", async () => {
    const { righe } = await leggiLista(await xlsx([
      ["Email", "Nome", "Categoria"],
      ["a@example.com", "A", "Delegato"],
      ["b@example.com", "B", "Staff"],
      ["c@example.com", "C", "Delegato"],
    ]));
    const attuali = new Map<string, Record<string, unknown>>([
      [uidDa("a@example.com"), { email: "a@example.com", nome: "A", cognome: "", sezione: "", categoria: "Delegato", gruppo: "partecipante", intolleranze: [], alloggio: null, attivo: true }],
      [uidDa("b@example.com"), { email: "b@example.com", nome: "B", cognome: "", sezione: "", categoria: "Delegato", gruppo: "partecipante", intolleranze: [], alloggio: null, attivo: true }],
      [uidDa("d@example.com"), { email: "d@example.com", nome: "D", attivo: true }],
      [uidDa("e@example.com"), { email: "e@example.com", nome: "E", attivo: false }],
    ]);
    const d = calcolaDifferenze(attuali, righe);
    expect(d.nuovi.map((r) => r.email)).toEqual(["c@example.com"]);
    expect(d.modificati).toHaveLength(1);
    expect(d.modificati[0].riga.email).toBe("b@example.com");
    expect(d.modificati[0].campi).toEqual(["categoria", "gruppo"]);
    expect(d.rimossi).toEqual([{ uid: uidDa("d@example.com"), email: "d@example.com" }]);
  });

  it("chi era stato tolto e torna risulta modificato su 'attivo'", async () => {
    const { righe } = await leggiLista(await xlsx([["Email", "Nome"], ["e@example.com", "E"]]));
    const attuali = new Map<string, Record<string, unknown>>([[uidDa("e@example.com"),
      { email: "e@example.com", nome: "E", cognome: "", sezione: "", categoria: "", gruppo: "partecipante", intolleranze: [], alloggio: null, attivo: false }]]);
    const d = calcolaDifferenze(attuali, righe);
    expect(d.modificati[0].campi).toEqual(["attivo"]);
  });
});

describe("codicePacchetto (R20)", () => {
  it("riconosce l'etichetta lunga e quella breve", () => {
    expect(codicePacchetto("PACKAGE 2: Dinner + Accommodation (if you arrive after 17)", "PRE")).toBe("PRE_2");
    expect(codicePacchetto("Package 7", "POST")).toBe("POST_7");
    expect(codicePacchetto("package 6: City Tour + Apericena with DJ Set + Accomodation", "POST")).toBe("POST_6");
  });

  it("'/', vuoto e testo senza numero non sono pacchetti", () => {
    expect(codicePacchetto("/", "PRE")).toBeNull();
    expect(codicePacchetto("", "POST")).toBeNull();
    expect(codicePacchetto("  ", "POST")).toBeNull();
    expect(codicePacchetto("cauzione trattenuta", "POST")).toBeNull();
  });
});

describe("leggiLista con i pacchetti", () => {
  it("legge Pre e Post e ignora la colonna dei pagamenti", async () => {
    const { righe } = await leggiLista(await xlsx([
      ["Email", "Check pagamenti PRE & POST", "Pre", "Post"],
      ["a@example.com", "False", "PACKAGE 4: Dinner", "Package 8: Accomodation"],
      ["b@example.com", "False", "/", ""],
    ]));
    expect(righe[0].pacchetti).toEqual(["PRE_4", "POST_8"]);
    expect(righe[1].pacchetti).toEqual([]);
  });

  it("colonna OFF (SI/NO): legge sì/no; senza colonna resta null e non conta come modifica", async () => {
    const { righe } = await leggiLista(await xlsx([["Email", "OFF"], ["a@example.com", "SI"], ["b@example.com", "NO"], ["c@example.com", ""]]));
    expect(righe.map((r) => r.off)).toEqual([true, false, false]);
    const senza = (await leggiLista(await xlsx([["Email"], ["a@example.com"]]))).righe;
    expect(senza[0].off).toBeNull();
    const attuali = new Map([[senza[0].uid, { ...senza[0], off: true, attivo: true }]]);
    expect(calcolaDifferenze(attuali, senza).modificati).toEqual([]);   // l'elenco incollato dal pannello non si cancella
    expect(calcolaDifferenze(new Map([[righe[0].uid, { ...righe[0], off: false }]]), [righe[0]]).modificati[0]?.campi).toContain("off");
  });

  it("un documento senza il campo pacchetti non risulta modificato se non ne ha", () => {
    const riga = { riga: 2, email: "a@example.com", uid: "u1", nome: "", cognome: "", sezione: "", categoria: "",
      gruppo: "partecipante" as const, intolleranze: [], alloggio: null, pacchetti: [] };
    const attuali = new Map([["u1", { email: "a@example.com", nome: "", cognome: "", sezione: "", categoria: "",
      gruppo: "partecipante", intolleranze: [], alloggio: null }]]);
    expect(calcolaDifferenze(attuali, [riga]).modificati).toEqual([]);
  });
});

describe("numeroPack (Fee Feste)", () => {
  it("legge il numero del Pack da 1 a 6", () => {
    expect(numeroPack("Pack 4")).toBe(4);
    expect(numeroPack("PACK 2: Social Programme SABATO sera")).toBe(2);
    expect(numeroPack("6")).toBe(6);
  });
  it("senza numero valido vale null", () => {
    expect(numeroPack("")).toBeNull();
    expect(numeroPack("Pack 7")).toBeNull();
    expect(numeroPack("/")).toBeNull();
  });
});
