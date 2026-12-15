// Dati finti: nessun dato vero nella repo.
import { describe, expect, it } from "vitest";
import { categoriaDi, convertiRiassunto, doppioni, leggiListaPiatta, unisci } from "../lib/convertiRiassunto.js";

const R1 = ["SEZIONE", "NOME e COGNOME", "WG ALLOGGI & ISCRIZIONI", null, null, null, null, "WG COMUNICAZIONE", null, "WG ISTITUZIONI", null, "WG KIT & SPONSOR", "WG PASTI & CB", "WG PRE/POST & LOGISTICA", null];
const R2 = [null, null, "Telefono", "Data di nascita", "Alloggio", "Tipo documento", "N° documento", "Mail", "Pronome", null, null, "Taglia maglietta", "Esigenze alimentari", "Pre", "Post"];
const riga = (a: string | null, nome: string, mail: string, esigenze = "/", pre = "/", post = "/") =>
  [a, nome, "(+39)000", "01/01/2000", "/", "Carta", "X1", mail, "SHE/HER", null, null, "/", esigenze, pre, post];

describe("categoriaDi", () => {
  it("dalla scheda, con il Segretariato a parte", () => {
    expect(categoriaDi("DELEGATI", "ESN X")).toBe("DELEGATO DI SEZIONE");
    expect(categoriaDi("CD & SGT", "Presidente")).toBe("CONSIGLIO DIRETTIVO");
    expect(categoriaDi("CD & SGT", "Segretariato")).toBe("SEGRETARIATO");
    expect(categoriaDi("RELAX", "ESN X")).toBe("FEE RELAX");
    expect(categoriaDi("FESTE", "ESN X")).toBe("FEE FESTE");
    expect(categoriaDi("Foglio9", "")).toBeNull();
  });
});

describe("convertiRiassunto", () => {
  it("ripete la sezione sulle righe unite, toglie i segnaposto e non porta telefono né documento", () => {
    const { righe, avvisi } = convertiRiassunto([{ sheet: "DELEGATI", data: [R1, R2,
      riga("ESN Alfa", "Anna Bianchi", " Anna@Example.com ", "NO lattosio", "Package 2", "/"),
      riga(null, "Bruno Verdi", "bruno@example.com", "​", "/", "Package 7"),
      riga("ESN Beta", "Carla De Rossi", "carla@example.com"),
    ] }]);
    expect(avvisi).toEqual([]);
    expect(righe.map((r) => [r.email, r.sezione, r.categoria, r.intolleranze, r.pre, r.post])).toEqual([
      ["anna@example.com", "ESN Alfa", "DELEGATO DI SEZIONE", "NO lattosio", "Package 2", ""],
      ["bruno@example.com", "ESN Alfa", "DELEGATO DI SEZIONE", "", "", "Package 7"],
      ["carla@example.com", "ESN Beta", "DELEGATO DI SEZIONE", "", "", ""],
    ]);
    expect(righe[2]).toMatchObject({ nome: "Carla De Rossi", cognome: "" });
    expect(JSON.stringify(righe)).not.toMatch(/\+39|Carta|X1|2000/);
  });

  it("nel CD la colonna A è un ruolo: sezione ESN Italia", () => {
    const { righe } = convertiRiassunto([{ sheet: "CD & SGT", data: [["RUOLO", ...R1.slice(1)], R2,
      riga("Presidente", "P Uno", "p@example.com"), riga("Segretariato", "S Due", "s@example.com")] }]);
    expect(righe.map((r) => [r.sezione, r.categoria])).toEqual([["ESN Italia", "CONSIGLIO DIRETTIVO"], ["ESN Italia", "SEGRETARIATO"]]);
  });

  it("FESTE: intestazione corta, categoria FEE FESTE e Pack dalla colonna «Pacchetto»", () => {
    const { righe, avvisi } = convertiRiassunto([{ sheet: "FESTE", data: [
      ["SEZIONE", "NOME e COGNOME", "WG ALLOGGI & ISCRIZIONI", "WG COMUNICAZIONE", "WG KIT & SPONSOR", "WG PASTI & CB", "WG SOCIAL PROGRAMME"],
      [null, null, "Telefono", "Mail", "Taglia maglietta", "Esigenze alimentari", "Pacchetto"],
      ["ESN Alfa", "Fede Festa", "(+39)000", "Fede@Example.com", "/", "Vegano", "PACK 5"],
      ["ESN Beta", "Gino Gala", "(+39)000", "gino@example.com", "/", "/", "/"],
    ] }]);
    expect(avvisi).toEqual([]);
    expect(righe.map((r) => [r.email, r.sezione, r.categoria, r.intolleranze, r.pack, r.pre])).toEqual([
      ["fede@example.com", "ESN Alfa", "FEE FESTE", "Vegano", "PACK 5", ""],
      ["gino@example.com", "ESN Beta", "FEE FESTE", "", "", ""],
    ]);
  });

  it("ignora schede sconosciute e salta le righe vuote", () => {
    const { righe, avvisi } = convertiRiassunto([
      { sheet: "Appunti", data: [R1, R2, riga("x", "y", "z@example.com")] },
      { sheet: "PTI", data: [R1, R2, [null, null, null], riga("ESN Gamma", "Dario Neri", "d@example.com")] },
    ]);
    expect(avvisi).toEqual(["Scheda «Appunti» ignorata: non è una tipologia nota"]);
    expect(righe).toHaveLength(1);
  });
});

describe("liste aggiunte e doppioni", () => {
  it("legge la lista piatta di OC e Staff e trova le email ripetute", () => {
    const oc = leggiListaPiatta({ sheet: "Iscritti", data: [["email", "nome", "cognome", "sezione", "categoria", "intolleranze"],
      ["oc@example.com", "Olga", "Ce", "ESN MoRe", "ORGANISING COMMITTEE", "Vegan"], ["anna@example.com", "Anna", "B", "", "STAFF", ""]] });
    expect(oc[0]).toMatchObject({ email: "oc@example.com", categoria: "ORGANISING COMMITTEE", intolleranze: "Vegan" });
    const { righe } = convertiRiassunto([{ sheet: "DELEGATI", data: [R1, R2, riga("ESN Alfa", "Anna Bianchi", "anna@example.com")] }]);
    expect(doppioni([...righe, ...oc])).toEqual(["Email ripetuta: DELEGATI riga 3 e Iscritti riga 3"]);
  });
});

describe("unisci", () => {
  it("salta chi è già nel Riassunto con un'altra email e segnala le categorie vuote", () => {
    const { righe: base } = convertiRiassunto([{ sheet: "CD & SGT", data: [["RUOLO", ...R1.slice(1)], R2, riga("Presidente", "Paola Uno", "paola@example.com")] }]);
    const agg = leggiListaPiatta({ sheet: "Iscritti", data: [["email", "nome", "cognome", "sezione", "categoria"],
      ["presidente@example.org", "Paola", "Uno", "Presidente", ""], ["oc@example.com", "Olga", "Ce", "ESN MoRe", "STAFF"], ["x@example.com", "Xeno", "Zeta", "", ""]] });
    const { righe, avvisi } = unisci(base, agg);
    expect(righe.map((r) => r.email)).toEqual(["paola@example.com", "oc@example.com", "x@example.com"]);
    expect(avvisi).toEqual([
      "Iscritti riga 2: già nel Riassunto (CD & SGT riga 3) con un'altra email, saltata",
      'Iscritti riga 4: senza categoria, finirà nel gruppo "partecipante"',
    ]);
  });
});
