// Alloggi e cene di OC e Staff: dati inventati, nessun dato vero.
import { describe, expect, it } from "vitest";
import { calcolaAlloggiCeneOc, caseSconosciute, leggiAlloggi, leggiCena, titoliDistinti } from "../../../src/moduli/alloggi-oc/alloggiCeneOc.js";
import type { Foglio } from "../../../src/lib/rooming.js";

const alloggi: Foglio = { nome: "Alloggi", righe: [
  ["Chi dorme dove", "", "", ""],
  ["Mercoledì 9 – case varie", "", "", ""],
  ["Ospite", "Ruolo", "Dorme da", "Note"],
  ["Anna Bianchi", "Staff · ESN X", "Luca Verdi (via Roma)", ""],
  ["Paolo Neri", "OC", "Luca Verdi (via Roma)", "In alternativa Sara"],
  ["Venerdì 11 e sabato 12 – Casa OC", "", "", ""],
  ["Ospite", "Ruolo", "Dorme da", "Note"],
  ["Anna Bianchi", "Staff", "Casa OC", "Arriva venerdì sera"],
  ["Ugo Sconosciuto", "Interprete", "Casa OC", ""],
] };
const cena: Foglio = { nome: "Bocciofila ven 11", righe: [
  ["Cena Bocciofila – venerdì 11/12 · Cena OC/Staff pagati dall'OC", "", ""],
  ["Totale pagati dall'OC", "3", ""],
  ["In turno in serata", "", ""],
  ["Nome", "Ruolo", "Turno"],
  ["Luca Verdi", "OC", "In turno"],
  ["Non in turno (vengono comunque) e paga l'oc", "", ""],
  ["Nome", "Ruolo", "Turno"],
  ["Anna Bianchi", "Staff", "Non in turno"],
  ["Interpreti", "", ""],
  ["Nome", "Ruolo", ""],
  ["Paolo Neri", "Interprete", ""],
] };
const apericena: Foglio = { nome: "Apericena dom 13", righe: [
  ["Apericena Taglio – Apericena domenica 13/12 (18:00-21:00)", "", ""],
  ["Senza turno – possono venire pagando per sé direttamente sul posto!!!!!", "", ""],
  ["Nome", "Ruolo", "Nota"],
  ["Luca Verdi", "OC", "Può venire pagando per sé"],
] };
const persone = [
  { uid: "anna", nome: "Anna", cognome: "Bianchi" }, { uid: "luca", nome: "Luca", cognome: "Verdi" }, { uid: "paolo", nome: "Paolo", cognome: "Neri" },
];

describe("lettura delle schede", () => {
  it("alloggi: notte dal titolo del blocco, intestazioni e titolo saltati", () => {
    expect(leggiAlloggi(alloggi.righe)).toEqual([
      { notte: "Mercoledì 9", ospite: "Anna Bianchi", dove: "Luca Verdi (via Roma)", note: "" },
      { notte: "Mercoledì 9", ospite: "Paolo Neri", dove: "Luca Verdi (via Roma)", note: "In alternativa Sara" },
      { notte: "Venerdì 11 e sabato 12", ospite: "Anna Bianchi", dove: "Casa OC", note: "Arriva venerdì sera" },
      { notte: "Venerdì 11 e sabato 12", ospite: "Ugo Sconosciuto", dove: "Casa OC", note: "" },
    ]);
  });
  it("cena: stato dal blocco, totali saltati, «In turno» ripetuto non è una nota", () => {
    expect(leggiCena(cena.righe)).toEqual([
      { cena: "Cena Bocciofila – venerdì 11/12", nome: "Luca Verdi", stato: "turno", nota: "" },
      { cena: "Cena Bocciofila – venerdì 11/12", nome: "Anna Bianchi", stato: "invitato", nota: "" },
      { cena: "Cena Bocciofila – venerdì 11/12", nome: "Paolo Neri", stato: "invitato", nota: "" },
    ]);
    expect(leggiCena(apericena.righe)[0]).toMatchObject({ stato: "pagaTu", nota: "Può venire pagando per sé" });
  });
  it("alloggi: il giorno si legge anche con un trattino normale nel titolo", () => {
    const righe = [["Sabato 12 - case varie ", "", "", ""], ["Anna Bianchi", "Staff", "Luca Verdi", ""]];
    expect(leggiAlloggi(righe)).toEqual([{ notte: "Sabato 12", ospite: "Anna Bianchi", dove: "Luca Verdi", note: "" }]);
  });
  it("cena: «pagano la cena in autonomia» è pagaTu, «pagano l'OC» resta invitato", () => {
    const righe = (titolo: string) => [["Cena X – giovedì 10/12 · …", "", ""], [titolo, "", ""], ["Nome", "Ruolo", ""], ["Luca Verdi", "OC", ""]];
    expect(leggiCena(righe("Non in turno (vengono comunque) e pagano la cena in autonomia"))[0]?.stato).toBe("pagaTu");
    expect(leggiCena(righe("Non in turno (vengono comunque) e pagano l'OC"))[0]?.stato).toBe("invitato");
  });
  it("cena: chi ha il «Ruolo» vuoto non sparisce in silenzio", () => {
    const saltate: string[] = [];
    const righe = [...cena.righe.slice(0, 5), ["Mario Senzacena", "", ""], ...cena.righe.slice(5)];
    expect(leggiCena(righe, saltate).map((r) => r.nome)).toEqual(["Luca Verdi", "Anna Bianchi", "Paolo Neri"]);
    expect(saltate).toEqual(["Mario Senzacena"]);
  });
  it("una scheda d'appoggio senza «Nome» non è una cena", () => {
    const r = calcolaAlloggiCeneOc([alloggi, cena, { nome: "Riepilogo", righe: [["Totale", "12"]] }], persone);
    expect(r.ignorate).toEqual(["Riepilogo"]);
    expect(r.errori).toEqual([]);
  });
  it("una scheda «Alloggi» da cui non si legge nessuna notte è un errore", () => {
    const vuota: Foglio = { nome: "Alloggi", righe: [["Chi dorme dove", "", "", ""], ["Mercoledì nove", "", "", ""], ["Ospite", "Ruolo", "Dorme da", "Note"], ["Anna Bianchi", "Staff", "Casa OC", ""]] };
    expect(calcolaAlloggiCeneOc([vuota, cena], persone).errori.join()).toContain("nessun pernottamento");
  });
});

describe("titoli delle cene uguali tra due schede", () => {
  // «Embassy» copiata da «Bocciofila» senza cambiare A1: chi è in entrambe deve avere due cene, non una
  const embassy: Foglio = { nome: "Embassy - Giovedì 10 ", righe: cena.righe.map((r, i) => (i === 4 ? ["Paolo Neri", "OC", "In turno"] : i === 7 ? ["Luca Verdi", "OC", "Non in turno"] : r)) };
  it("la scheda col nome nel titolo lo tiene, l'altra prende il nome della sua scheda", () => {
    expect(titoliDistinti([{ nome: embassy.nome, cena: "Cena Bocciofila – venerdì 11/12" }, { nome: "Bocciofila - Venerdì 11", cena: "Cena Bocciofila – venerdì 11/12" }]))
      .toEqual([{ cena: "Cena Embassy – Giovedì 10", corretto: true }, { cena: "Cena Bocciofila – venerdì 11/12", corretto: false }]);
  });
  it("se non si capisce quale sia l'originale, tutte e due prendono il nome della scheda", () => {
    expect(titoliDistinti([{ nome: "Tavolo A", cena: "Cena OC" }, { nome: "Tavolo B", cena: "Cena OC" }]).map((t) => t.cena)).toEqual(["Cena Tavolo A", "Cena Tavolo B"]);
  });
  it("titoli diversi o vuoti non si toccano", () => {
    expect(titoliDistinti([{ nome: "A", cena: "Cena uno" }, { nome: "B", cena: "Cena due" }, { nome: "C", cena: "" }, { nome: "D", cena: "" }]).every((t) => !t.corretto)).toBe(true);
  });
  it("chi è in due cene con lo stesso titolo le ha tutte e due, e l'avviso lo dice", () => {
    const r = calcolaAlloggiCeneOc([alloggi, embassy, cena], persone);
    expect(r.perUid.get("luca")?.ocCene).toEqual([
      { cena: "Cena Embassy – Giovedì 10", stato: "invitato", nota: "" },
      { cena: "Cena Bocciofila – venerdì 11/12", stato: "turno", nota: "" },
    ]);
    expect(r.cene).toEqual(["Cena Embassy – Giovedì 10", "Cena Bocciofila – venerdì 11/12"]);
    expect(r.titoliCorretti).toHaveLength(1);
    expect(r.titoliCorretti[0]).toContain("Embassy - Giovedì 10");
  });
  it("senza duplicati nessun avviso", () => {
    expect(calcolaAlloggiCeneOc([alloggi, cena, apericena], persone).titoliCorretti).toEqual([]);
  });
});

describe("abbinamento alle persone", () => {
  const r = calcolaAlloggiCeneOc([alloggi, cena, apericena], persone);
  it("ognuno riceve notti (con chi), ospiti e cene", () => {
    expect(r.perUid.get("anna")).toEqual({
      ocNotti: [
        { notte: "Mercoledì 9", dove: "Luca Verdi (via Roma)", note: "", con: ["Paolo Neri"] },
        { notte: "Venerdì 11 e sabato 12", dove: "Casa OC", note: "Arriva venerdì sera", con: ["Ugo Sconosciuto"] },
      ],
      ocOspiti: [],
      ocCene: [{ cena: "Cena Bocciofila – venerdì 11/12", stato: "invitato", nota: "" }],
    });
    // chi ospita vede i suoi ospiti (l'indirizzo tra parentesi non conta nell'abbinamento)
    expect(r.perUid.get("luca")?.ocOspiti).toEqual([{ notte: "Mercoledì 9", nomi: ["Anna Bianchi", "Paolo Neri"] }]);
    expect(r.perUid.get("luca")?.ocCene.map((c) => c.stato)).toEqual(["turno", "pagaTu"]);
  });
  it("chi non è iscritto si segnala e non si scrive", () => {
    expect(r.nonAbbinati).toEqual(["Ugo Sconosciuto  [Alloggi]"]);
    expect(r.cene).toEqual(["Cena Bocciofila – venerdì 11/12", "Apericena Taglio – Apericena domenica 13/12 (18:00-21:00)"]);
    expect(r.errori).toEqual([]);
  });
  it("senza la scheda Alloggi è un errore; le case sconosciute si elencano", () => {
    expect(calcolaAlloggiCeneOc([cena], persone).errori).toContain("Manca la scheda «Alloggi»");
    const conCasa: Foglio = { ...alloggi, righe: [...alloggi.righe, ["Paolo Neri", "OC", "Zia Rosa", ""]] };
    expect(caseSconosciute([conCasa], persone)).toEqual(["Zia Rosa"]);
  });
});
