import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { leggiManifesto } from "../../genera/manifesto.js";
import { componiRegistro, scriviRegistroApp } from "../../genera/registro.js";
import { creaRadiceFinta, scriviManifesto } from "./fixture.js";

const prova = (radice: string) => leggiManifesto(join(radice, "moduli", "prova"));
const leggiRegistro = (radice: string) => readFileSync(join(radice, "edizione", "registro.yaml"), "utf8");

describe("registro unico", () => {
  it("unisce la sezione base e quella del modulo, ordinandole", () => {
    const radice = creaRadiceFinta();
    const registro = componiRegistro(radice, [prova(radice)]);
    expect(registro.sezioni.map((s) => s.id)).toEqual(["base", "prova"]);
    expect(registro.sezioni[1]).toMatchObject({ modulo: "prova", componente: "app/Sezione.astro" });
    expect(registro.ruoliPannello).toEqual(["comunicazione"]);
  });

  it("scrive gli import dei componenti e le sezioni nel file generato", () => {
    const radice = creaRadiceFinta();
    const uscita = join(radice, "generato", "registro-app.mjs");
    scriviRegistroApp({ registro: componiRegistro(radice, [prova(radice)]), uscita });
    const testo = readFileSync(uscita, "utf8");
    const componenti = readFileSync(join(radice, "generato", "registro-componenti.mjs"), "utf8");
    expect(componenti).toContain('import Componente0 from "../moduli/prova/app/Sezione.astro";');
    expect(componenti).toContain("export const sezioni = [");
    expect(componenti).toContain('id: "prova"');
    expect(testo).toContain('"chiave": "prova"');
    expect(testo).toContain("export const SEZIONI");
    expect(testo).toContain("export const RUOLI_PANNELLO");
  });

  it("senza sezioni di moduli scrive un elenco vuoto", () => {
    const radice = creaRadiceFinta();
    const uscita = join(radice, "generato", "registro-app.mjs");
    scriviRegistroApp({ registro: componiRegistro(radice, []), uscita });
    const componenti = readFileSync(join(radice, "generato", "registro-componenti.mjs"), "utf8");
    expect(componenti).toContain("export const sezioni = [];");
    expect(componenti).not.toContain("import ");
  });

  it("rifiuta due sezioni con lo stesso id", () => {
    const radice = creaRadiceFinta({ moduli: [] });
    scriviManifesto(
      radice,
      "doppia",
      "id: doppia\nnome: Doppia\ndescrizione: Doppia.\ncategoria: generico\nsezioneArea:\n  id: base\n  componente: app/Sezione.astro\n  ordine: 1\n  gruppi: [partecipante]\n",
    );
    const doppia = leggiManifesto(join(radice, "moduli", "doppia"));
    expect(() => componiRegistro(radice, [doppia])).toThrow("due sezioni hanno lo stesso id «base»");
  });

  it("rifiuta un ruolo duplicato", () => {
    const radice = creaRadiceFinta({ moduli: [] });
    scriviManifesto(
      radice,
      "ruoli",
      "id: ruoli\nnome: Ruoli\ndescrizione: Ruoli.\ncategoria: generico\nruoli: [comunicazione]\n",
    );
    const ruoli = leggiManifesto(join(radice, "moduli", "ruoli"));
    expect(() => componiRegistro(radice, [ruoli])).toThrow("il ruolo «comunicazione» compare due volte nel registro");
  });

  it("rifiuta una sezione degli avvisi che non esiste", () => {
    const radice = creaRadiceFinta();
    writeFileSync(
      join(radice, "edizione", "registro.yaml"),
      leggiRegistro(radice).replace("sezioniAvviso: [base]", "sezioniAvviso: [inesistente]"),
    );
    expect(() => componiRegistro(radice, [])).toThrow("la sezione «inesistente» degli avvisi non esiste nel registro");
  });
});