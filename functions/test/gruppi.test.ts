import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { GRUPPI, gruppoDa } from "../src/lib/gruppi.js";

/** La radice della repo: i test girano sia da functions/ sia da generato/functions/. */
const radice = (() => {
  let cartella = process.cwd();
  for (;;) {
    if (existsSync(join(cartella, "app", "src", "scripts", "area", "avvio.ts"))) return cartella;
    const sopra = dirname(cartella);
    if (sopra === cartella) throw new Error("radice della repo non trovata");
    cartella = sopra;
  }
})();

describe("gruppoDa", () => {
  it.each([
    ["Organising  Committee", "oc"],
    ["staff", "oc"],
    ["OC", "oc"],
    ["Fotografi", "oc"],
    ["INTERPRETI", "oc"],
    ["DELEGATO DI SEZIONE", "partecipante"],
    ["CONSIGLIO DIRETTIVO", "partecipante"],
    ["BOARD SUPPORTER", "partecipante"],
    ["CHAIRING TEAM", "partecipante"],
    ["ALUMNO", "partecipante"],
    ["SEGRETARIATO", "partecipante"],
    ["INTERNATIONAL GUEST", "partecipante"],
    ["PARTECIPANTE A TITOLO INDIVIDUALE", "partecipante"],
    ["FEE RELAX", "partecipante"],
    ["FEE FESTE", "fee"],
    ["FEE Feste", "fee"],
    ["FEE Relax", "partecipante"],
    ["Delegato", "partecipante"],
    ["", "partecipante"],
  ])("%s → %s", (categoria, atteso) => {
    expect(gruppoDa(categoria)).toBe(atteso);
  });
  it("l'area riservata colora il profilo con la stessa regola del server", () => {
    const avvio = readFileSync(join(radice, "app/src/scripts/area/avvio.ts"), "utf8");
    expect(avvio).toContain("COLORE_GRUPPO[gruppoDa(cat)]");
  });
  it("elenca i tre gruppi", () => {
    expect([...GRUPPI].sort()).toEqual(["fee", "oc", "partecipante"]);
  });
});
