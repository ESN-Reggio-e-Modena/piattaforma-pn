import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { leggiModuliAccesi } from "../genera/moduli.js";
import { leggiManifesto } from "../genera/manifesto.js";
import { accendiModulo, creaModulo, idDaNome, istruzioniModulo, nomeDaId } from "../lib/nuovoModulo.js";

describe("nuovo-modulo: id e nome", () => {
  it("ricava l'id dal nome, senza accenti né spazi", () => {
    expect(idDaNome("mensa")).toBe("mensa");
    expect(idDaNome("Mensa Sociale")).toBe("mensa-sociale");
    expect(idDaNome("Città e Cultura!")).toBe("citta-e-cultura");
  });

  it("rifiuta nomi che non danno un id valido", () => {
    expect(() => idDaNome("   ")).toThrow(/nome/);
    expect(() => idDaNome("2027")).toThrow(/lettera/);
    expect(() => idDaNome("a")).toThrow(/almeno 2/);
  });

  it("ricava un nome leggibile dall'id", () => {
    expect(nomeDaId("mensa-sociale")).toBe("Mensa sociale");
  });
});

const MODULO_ESISTENTE = `id: esistente
nome: Esistente
descrizione: Un modulo già presente.
categoria: generico
sezioneArea:
  id: esistente
  componente: app/Sezione.astro
  ordine: 140
  gruppi: [partecipante]
`;

const progetto = (moduliYaml = "moduli:\n  esistente:\n    acceso: true\n") => {
  const radice = mkdtempSync(join(tmpdir(), "nuovo-modulo-"));
  mkdirSync(join(radice, "moduli", "esistente"), { recursive: true });
  writeFileSync(join(radice, "moduli", "esistente", "modulo.yaml"), MODULO_ESISTENTE);
  mkdirSync(join(radice, "edizione"));
  writeFileSync(join(radice, "edizione", "moduli.yaml"), moduliYaml);
  return radice;
};

describe("nuovo-modulo: creazione", () => {
  it("crea modulo.yaml, testi, sezione e LEGGIMI, e il manifesto è valido", () => {
    const radice = progetto();
    const r = creaModulo(radice, { nome: "Mensa Sociale" });
    expect(r.id).toBe("mensa-sociale");
    for (const f of ["modulo.yaml", "testi.yaml", "app/Sezione.astro", "LEGGIMI.md"]) {
      expect(existsSync(join(radice, "moduli", "mensa-sociale", f)), f).toBe(true);
    }
    const m = leggiManifesto(join(radice, "moduli", "mensa-sociale"));
    expect(m).toMatchObject({
      id: "mensa-sociale",
      nome: "Mensa Sociale",
      categoria: "generico",
      sezioneArea: { id: "mensa-sociale", componente: "app/Sezione.astro", gruppi: ["partecipante", "oc", "fee"], etichetta: "Mensa Sociale" },
    });
  });

  it("mette la sezione dopo le altre, e rispetta ordine e gruppi se glieli dai", () => {
    const radice = progetto();
    creaModulo(radice, { nome: "uno" });
    expect(leggiManifesto(join(radice, "moduli", "uno")).sezioneArea?.ordine).toBe(150);
    expect(leggiManifesto(join(radice, "moduli", "uno")).nome).toBe("Uno");
    creaModulo(radice, { nome: "due", ordine: 35, gruppi: ["oc"], descrizione: "Solo per l'OC." });
    expect(leggiManifesto(join(radice, "moduli", "due"))).toMatchObject({ descrizione: "Solo per l'OC.", sezioneArea: { ordine: 35, gruppi: ["oc"] } });
  });

  it("scrive testi in italiano e inglese, che la sezione usa", () => {
    const radice = progetto();
    creaModulo(radice, { nome: "mensa" });
    const testi = parse(readFileSync(join(radice, "moduli", "mensa", "testi.yaml"), "utf8")) as Record<string, { it: string; en: string }>;
    expect(Object.keys(testi)).toEqual(["mensa-titolo", "mensa-testo"]);
    for (const v of Object.values(testi)) expect([typeof v.it, typeof v.en]).toEqual(["string", "string"]);
    const sezione = readFileSync(join(radice, "moduli", "mensa", "app", "Sezione.astro"), "utf8");
    expect(sezione).toContain('"mensa-titolo"');
    expect(sezione).toContain('"mensa-testo"');
  });

  it("tiene gli accenti del nome e non conta i moduli d'esempio per l'ordine", () => {
    const radice = progetto();
    mkdirSync(join(radice, "moduli", "esempio"));
    writeFileSync(join(radice, "moduli", "esempio", "modulo.yaml"), MODULO_ESISTENTE.replace(/esistente/g, "esempio").replace("generico", "esempio-2026").replace("140", "900"));
    creaModulo(radice, { nome: "Città e Cultura" });
    expect(leggiManifesto(join(radice, "moduli", "citta-e-cultura"))).toMatchObject({ nome: "Città e Cultura", sezioneArea: { ordine: 150 } });
  });

  it("non sovrascrive un modulo che c'è già e non crea niente se qualcosa non va", () => {
    const radice = progetto();
    expect(() => creaModulo(radice, { nome: "esistente" })).toThrow(/esiste già/);
    expect(() => creaModulo(radice, { nome: "x1", gruppi: ["capo" as never] })).toThrow(/gruppi/);
    expect(() => creaModulo(radice, { nome: "x2", ordine: 1.5 })).toThrow(/ordine/);
    expect(existsSync(join(radice, "moduli", "x1"))).toBe(false);
    expect(existsSync(join(radice, "moduli", "x2"))).toBe(false);
  });

  it("dice chiaro se non è nella cartella del progetto", () => {
    expect(() => creaModulo(mkdtempSync(join(tmpdir(), "vuota-")), { nome: "mensa" })).toThrow(/cartella del progetto/);
  });
});

describe("nuovo-modulo: accensione", () => {
  it("aggiunge il modulo a edizione/moduli.yaml, acceso, senza toccare il resto", () => {
    const radice = progetto("# i moduli\nmoduli:\n  esistente:\n    acceso: true");
    creaModulo(radice, { nome: "mensa" });
    accendiModulo(radice, "mensa");
    const testo = readFileSync(join(radice, "edizione", "moduli.yaml"), "utf8");
    expect(testo.startsWith("# i moduli\nmoduli:\n  esistente:\n    acceso: true\n")).toBe(true);
    expect(leggiModuliAccesi(join(radice, "edizione", "moduli.yaml"))).toEqual(["esistente", "mensa"]);
  });

  it("se il modulo è già nell'elenco lo mette acceso, senza duplicarlo", () => {
    const radice = progetto("moduli:\n  mensa:\n    acceso: false\n");
    creaModulo(radice, { nome: "mensa" });
    accendiModulo(radice, "mensa");
    expect(leggiModuliAccesi(join(radice, "edizione", "moduli.yaml"))).toEqual(["mensa"]);
    expect(readFileSync(join(radice, "edizione", "moduli.yaml"), "utf8").match(/mensa:/g)).toHaveLength(1);
  });
});

describe("nuovo-modulo: cosa fare dopo", () => {
  it("spiega come accenderlo se non lo è, e come vederlo", () => {
    const testo = istruzioniModulo({ id: "mensa", acceso: false });
    expect(testo).toContain("moduli/mensa/");
    expect(testo).toContain("edizione/moduli.yaml");
    expect(testo).toContain("npm run dev");
    expect(istruzioniModulo({ id: "mensa", acceso: true })).not.toContain("acceso: true");
  });
});
