import { describe, expect, it } from "vitest";
import { componiGruppi } from "../../genera/gruppi.js";
import { creaRadiceFinta } from "./fixture.js";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

describe("generazione dei gruppi", () => {
  it("scrive gruppi, categorie e colori dall'edizione", () => {
    const codice = componiGruppi(creaRadiceFinta());
    expect(codice).toContain("export const GRUPPI");
    expect(codice).toContain('"DELEGATO DI SEZIONE": "partecipante"');
    expect(codice).toContain('"FEE FESTE": "fee"');
    expect(codice).toContain('"oc": "rosso"');
  });

  it("rifiuta la stessa categoria in due gruppi", () => {
    const radice = creaRadiceFinta();
    const file = join(radice, "edizione", "gruppi.yaml");
    writeFileSync(
      file,
      readFileSync(file, "utf8").replace("categorie: [FEE FESTE]", "categorie: [FEE FESTE, ORGANISING COMMITTEE]"),
    );
    expect(() => componiGruppi(radice)).toThrow("la categoria «ORGANISING COMMITTEE» compare in due gruppi");
  });

  it("rifiuta un'edizione senza il gruppo fisso partecipante", () => {
    const radice = creaRadiceFinta();
    const file = join(radice, "edizione", "gruppi.yaml");
    writeFileSync(
      file,
      "gruppi:\n  - id: oc\n    nome: { it: OC, en: OC }\n    colore: rosso\n    categorie: [OC]\n",
    );
    expect(() => componiGruppi(radice)).toThrow("edizione/gruppi.yaml: manca il gruppo fisso «partecipante»");
  });
});
