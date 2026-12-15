import { describe, expect, it } from "vitest";
import { combinazioni, verificaDist } from "../../genera/matrice.js";

describe("combinazioni della matrice", () => {
  it("con due moduli prova tutti, solo-nucleo e i due senza", () => {
    expect(combinazioni(["a", "b"]).map((c) => c.nome)).toEqual([
      "tutti",
      "solo-nucleo",
      "senza-a",
      "senza-b",
    ]);
  });

  it("con un solo modulo non ripete solo-nucleo", () => {
    expect(combinazioni(["prova"])).toHaveLength(2);
    expect(combinazioni(["prova"]).map((c) => c.nome)).toEqual(["tutti", "solo-nucleo"]);
  });

  it("senza moduli restituisce solo il nucleo", () => {
    expect(combinazioni([])).toEqual([{ nome: "solo-nucleo", acceso: [] }]);
  });
});

describe("verificaDist", () => {
  it("segnala una sezione accesa che manca nell'area", () => {
    expect(
      verificaDist(
        { acceso: ["a"], sezioni: [{ modulo: "a", id: "sezione-a" }] },
        ["sezione-a"],
        '<section data-sezione="sezione-b"></section>',
      ),
    ).toEqual(["la sezione «sezione-a» manca nell'area ma il modulo è acceso"]);
  });

  it("segnala una sezione spenta che c'è ancora nell'area", () => {
    expect(
      verificaDist({ acceso: [], sezioni: [] }, ["sezione-a"], '<section data-sezione="sezione-a"></section>'),
    ).toEqual(["la sezione «sezione-a» c'è nell'area ma il modulo è spento"]);
  });

  it("non segnala nulla quando l'area è coerente", () => {
    expect(
      verificaDist(
        { acceso: ["a"], sezioni: [{ modulo: "a", id: "sezione-a" }] },
        ["sezione-a", "sezione-b"],
        '<section data-sezione="sezione-a"></section>',
      ),
    ).toEqual([]);
  });
});
