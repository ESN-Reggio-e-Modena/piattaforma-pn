import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { leggiManifesto } from "../../genera/manifesto.js";
import { creaRadiceFinta, scriviManifesto } from "./fixture.js";

const modulo = (radice: string) => join(radice, "moduli", "prova");

const cambia = (radice: string, da: string, a: string) => {
  const file = join(modulo(radice), "modulo.yaml");
  writeFileSync(file, readFileSync(file, "utf8").replace(da, a));
};

describe("manifesto del modulo", () => {
  it("legge un modulo valido", () => {
    const radice = creaRadiceFinta();
    const m = leggiManifesto(modulo(radice));
    expect(m.id).toBe("prova");
    expect(m.categoria).toBe("esempio-2026");
    expect(typeof m.sezioneArea?.ordine).toBe("number");
    expect(m.richiede).toEqual([]);
  });

  it("legge tutti i campi estesi del manifesto", () => {
    const m = leggiManifesto(modulo(creaRadiceFinta()));
    expect(m.richiedeGruppi).toEqual(["partecipante"]);
    expect(m.schedaPannello).toEqual({ nome: "Prova", ruoli: ["dev"] });
    expect(m.collezioni).toEqual(["prova"]);
    expect(m.campiProfilo).toEqual([{ campo: "nome", regola: "sempre" }]);
    expect(m.ruoli).toEqual([]);
    expect(m.interruttori[0]).toEqual({ campo: "prova", etichetta: "Prova", chi: "a tutti" });
    expect(m.linkLive[0].predefinito).toBe("https://example.com");
    expect(m.fontiDrive[0]).toEqual({ id: "prova", file: "drive/prova.ts" });
    expect(m.testi[0]).toEqual({ chiave: "prova-titolo", it: "Prova", en: "Test" });
    expect(m.opzioni).toEqual({ colore: "blu" });
    expect(m.indici).toHaveLength(1);
    expect(m.headerHosting).toHaveLength(1);
    expect(m.dipendenzeNpm).toEqual(["prova"]);
  });

  it("usa i valori vuoti quando i campi estesi mancano", () => {
    const radice = creaRadiceFinta({ moduli: [] });
    scriviManifesto(
      radice,
      "minimo",
      "id: minimo\nnome: Minimo\ndescrizione: Un modulo minimo.\ncategoria: generico\n",
    );
    const m = leggiManifesto(join(radice, "moduli", "minimo"));
    expect(m.richiede).toEqual([]);
    expect(m.richiedeGruppi).toEqual([]);
    expect(m.collezioni).toEqual([]);
    expect(m.campiProfilo).toEqual([]);
    expect(m.interruttori).toEqual([]);
    expect(m.linkLive).toEqual([]);
    expect(m.fontiDrive).toEqual([]);
    expect(m.testi).toEqual([]);
    expect(m.opzioni).toEqual({});
    expect(m.indici).toEqual([]);
    expect(m.headerHosting).toEqual([]);
    expect(m.dipendenzeNpm).toEqual([]);
  });

  it("rifiuta un id con maiuscole o trattini bassi", () => {
    const radice = creaRadiceFinta();
    cambia(radice, "id: prova", "id: Prova_1");
    expect(() => leggiManifesto(modulo(radice))).toThrow(
      "l'id del modulo può contenere solo lettere minuscole, numeri e trattini",
    );
  });

  it("rifiuta un file di fonte Drive fuori da drive/", () => {
    const radice = creaRadiceFinta();
    cambia(radice, "file: drive/prova.ts", "file: index.ts");
    expect(() => leggiManifesto(modulo(radice))).toThrow("il file della fonte deve stare in drive/");
  });

  it("rifiuta un gruppo sconosciuto nella sezione", () => {
    const radice = creaRadiceFinta();
    cambia(radice, "gruppi: [partecipante, oc, fee]", "gruppi: [partecipante, team]");
    expect(() => leggiManifesto(modulo(radice))).toThrow("i gruppi ammessi sono partecipante, oc, fee");
  });

  it("rifiuta un campo sconosciuto", () => {
    const radice = creaRadiceFinta();
    cambia(radice, "categoria: esempio-2026", "categoria: esempio-2026\nqualcosa: 1");
    expect(() => leggiManifesto(modulo(radice))).toThrow();
  });

  it("rifiuta un campo sconosciuto dentro schedaPannello", () => {
    const radice = creaRadiceFinta();
    cambia(radice, "  ruoli: [dev]", "  ruoli: [dev]\n  altro: 1");
    expect(() => leggiManifesto(modulo(radice))).toThrow();
  });
});
