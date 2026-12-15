import { existsSync, lstatSync, readFileSync, readlinkSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { assemblaFunctions } from "../../genera/functions.js";
import { leggiManifesto } from "../../genera/manifesto.js";
import { creaRadiceFinta, scriviManifesto } from "./fixture.js";

const uscita = (radice: string) => join(radice, "generato", "functions");
const indice = (radice: string) => readFileSync(join(radice, "functions", "src", "index.ts"), "utf8");
const modules = (radice: string) => [leggiManifesto(join(radice, "moduli", "prova"))];

describe("assemblaggio delle Functions", () => {
  it("copia il modulo e aggiunge l'export in fondo a index.ts", () => {
    const radice = creaRadiceFinta();
    assemblaFunctions({ radice, moduli: modules(radice), uscita: uscita(radice) });
    expect(existsSync(join(uscita(radice), "src", "moduli", "prova", "index.ts"))).toBe(true);
    expect(existsSync(join(uscita(radice), "test", "moduli", "prova", "prova.test.ts"))).toBe(true);
    expect(readFileSync(join(uscita(radice), "src", "index.ts"), "utf8")).toContain(
      'export * from "./moduli/prova/index.js";',
    );
  });

  it("senza moduli lascia index.ts com'era e non crea src/moduli", () => {
    const radice = creaRadiceFinta();
    assemblaFunctions({ radice, moduli: [], uscita: uscita(radice) });
    expect(readFileSync(join(uscita(radice), "src", "index.ts"), "utf8")).toBe(indice(radice));
    expect(existsSync(join(uscita(radice), "src", "moduli"))).toBe(false);
  });

  it("rigenerando senza moduli non resta nessun file del modulo", () => {
    const radice = creaRadiceFinta();
    assemblaFunctions({ radice, moduli: modules(radice), uscita: uscita(radice) });
    assemblaFunctions({ radice, moduli: [], uscita: uscita(radice) });
    expect(existsSync(join(uscita(radice), "src", "moduli", "prova"))).toBe(false);
    expect(existsSync(join(uscita(radice), "test", "moduli", "prova"))).toBe(false);
    expect(readFileSync(join(uscita(radice), "src", "index.ts"), "utf8")).toBe(indice(radice));
  });

  it("un modulo senza Functions non aggiunge cartelle né righe", () => {
    const radice = creaRadiceFinta({ moduli: [] });
    scriviManifesto(
      radice,
      "senza",
      "id: senza\nnome: Senza\ndescrizione: Un modulo senza Functions.\ncategoria: generico\n",
    );
    const modulo = leggiManifesto(join(radice, "moduli", "senza"));
    assemblaFunctions({ radice, moduli: [modulo], uscita: uscita(radice) });
    expect(existsSync(join(uscita(radice), "src", "moduli"))).toBe(false);
    expect(readFileSync(join(uscita(radice), "src", "index.ts"), "utf8")).toBe(indice(radice));
  });

  it("collega node_modules alla cartella originale", () => {
    const radice = creaRadiceFinta();
    assemblaFunctions({ radice, moduli: modules(radice), uscita: uscita(radice) });
    const link = join(uscita(radice), "node_modules");
    expect(lstatSync(link).isSymbolicLink()).toBe(true);
    expect(readlinkSync(link)).toBe(join(radice, "functions", "node_modules"));
  });
});
