import { describe, expect, it } from "vitest";
import { calcolaPackFee, leggiPackFee } from "../src/lib/packFee.js";
import { uidDa } from "../src/lib/uid.js";

const fogli = [
  { nome: "DELEGATI", righe: [["SEZIONE", "NOME e COGNOME", "WELCOME KIT"], ["ESN Alfa", "Non Fee", "x"]] },
  { nome: "FESTE", righe: [
    ["SEZIONE", "NOME e COGNOME", "BRACCIALETTO", "MAGLIETTA", "PACCHETTO", "SPIEGAZIONE"],
    ["ESN Alfa", "Ada Rossi", "false", "/", "PACK 5", "PACK 1: SP del venerdì sera (10€)"],
    ["ESN Beta", "Bea Verdi", "false", "M", "PACK 2", ""],
    ["ESN Beta", "Carlo Neri", "false", "/", "", ""],
    ["ESN Gamma", "Dino Gialli", "false", "/", "PACK 6", ""],
    ["", "", "", "", "", "PACK 6: 2 + 3 (40€)"],
  ] },
];
const fee = (nome: string, cognome: string, pack: number | null) => ({ uid: uidDa(`${nome}@example.com`), nome, cognome, pack });

describe("leggiPackFee", () => {
  it("legge la scheda con NOME e PACCHETTO e salta le righe senza nome (la legenda a fianco)", () => {
    const { righe, errori } = leggiPackFee(fogli);
    expect(errori).toEqual([]);
    expect(righe.map((r) => [r.nome, r.pack])).toEqual([["Ada Rossi", 5], ["Bea Verdi", 2], ["Carlo Neri", null], ["Dino Gialli", 6]]);
  });
  it("segnala un file senza la scheda dei pack", () => {
    expect(leggiPackFee([fogli[0]!]).errori).toHaveLength(1);
  });
});

describe("calcolaPackFee", () => {
  const righe = leggiPackFee(fogli).righe;
  it("scrive solo i pack cambiati e non tocca chi non è nel file", () => {
    const e = calcolaPackFee(righe, [fee("Ada", "Rossi", 4), fee("Bea", "Verdi", 2), fee("Carlo", "Neri", 1), fee("Dino", "Gialli", null), fee("Eva", "Blu", 3)]);
    expect(e.daScrivere.map((s) => [s.nome, s.prima, s.dopo])).toEqual([["Ada Rossi", 4, 5], ["Dino Gialli", null, 6]]);
    expect(e.giaGiusti).toBe(1);
    expect(e.senzaPack.map((r) => r.nome)).toEqual(["Carlo Neri"]);   // senza pack nel file: il database resta com'è
    expect(e.nonNelFile.map((p) => p.cognome)).toEqual(["Neri", "Blu"]);
  });
  it("abbina senza guardare maiuscole e ordine, e segnala non abbinati e omonimi", () => {
    const e = calcolaPackFee(righe, [fee("rossi", "ADA", 1), fee("Bea", "Verdi", 2), { ...fee("Bea", "Verdi", 2), uid: "altro" }]);
    expect(e.daScrivere.map((s) => s.nome)).toEqual(["rossi ADA"]);
    expect(e.ambigui).toHaveLength(1);
    expect(e.nonAbbinati.map((r) => r.nome)).toEqual(["Dino Gialli"]);
  });
});
