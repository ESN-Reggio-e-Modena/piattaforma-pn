import { existsSync, lstatSync, mkdirSync, readFileSync, readlinkSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { assemblaFunctions, controllaFonti } from "../../genera/functions.js";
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

  it("un modulo con solo librerie (functions: {}) copia i file ma non aggiunge export a index.ts", () => {
    const radice = creaRadiceFinta({ moduli: [] });
    scriviManifesto(radice, "libri", "id: libri\nnome: Libri\ndescrizione: Solo librerie.\ncategoria: generico\nfunctions: {}\n");
    mkdirSync(join(radice, "moduli", "libri", "functions"), { recursive: true });
    writeFileSync(join(radice, "moduli", "libri", "functions", "lib.ts"), "export const x = 1;\n");
    const modulo = leggiManifesto(join(radice, "moduli", "libri"));
    assemblaFunctions({ radice, moduli: [modulo], uscita: uscita(radice) });
    expect(existsSync(join(uscita(radice), "src", "moduli", "libri", "lib.ts"))).toBe(true);
    expect(readFileSync(join(uscita(radice), "src", "index.ts"), "utf8")).toBe(indice(radice));
  });

  describe("fonti Drive dei moduli", () => {
    const scrivi = (radice: string, rel: string, testo: string) => {
      const file = join(radice, rel);
      mkdirSync(join(file, ".."), { recursive: true });
      writeFileSync(file, testo);
    };
    const motore = (radice: string) => {
      scriviManifesto(radice, "drive-sync", "id: drive-sync\nnome: Motore\ndescrizione: Il motore.\ncategoria: generico\nfunctions:\n  indice: index\n");
      scrivi(radice, "moduli/drive-sync/functions/index.ts", "export {};\n");
      scrivi(radice, "moduli/drive-sync/functions/aiuti.ts", "export type Fonte = unknown;\n");
    };
    const conFonte = (radice: string, id: string, fonte: string, opzioni: { functions?: boolean } = {}) => {
      scriviManifesto(
        radice, id,
        `id: ${id}\nnome: ${id}\ndescrizione: Con una fonte.\ncategoria: generico\n${opzioni.functions ? "functions:\n  indice: index\n" : ""}fontiDrive:\n  - id: ${fonte}\n    file: drive/${fonte}.ts\n`,
      );
      scrivi(radice, `moduli/${id}/functions/drive/${fonte}.ts`, "export const fonte = {};\n");
      scrivi(radice, `moduli/${id}/test/drive/${fonte}.test.ts`, "export {};\n");
      if (opzioni.functions) scrivi(radice, `moduli/${id}/functions/index.ts`, "export {};\n");
    };
    const tutti = (radice: string, ...ids: string[]) => ids.map((i) => leggiManifesto(join(radice, "moduli", i)));
    const src = (radice: string, ...p: string[]) => join(uscita(radice), "src", "moduli", ...p);

    it("con drive-sync acceso copia la fonte e il suo test e le registra in fonti.generata.ts", () => {
      const radice = creaRadiceFinta({ moduli: [] });
      motore(radice);
      conFonte(radice, "alfa", "alfa");
      conFonte(radice, "beta", "betaDue", { functions: true });
      assemblaFunctions({ radice, moduli: tutti(radice, "alfa", "beta", "drive-sync"), uscita: uscita(radice) });
      expect(existsSync(src(radice, "alfa", "drive", "alfa.ts"))).toBe(true);
      expect(existsSync(src(radice, "beta", "drive", "betaDue.ts"))).toBe(true);
      expect(existsSync(join(uscita(radice), "test", "moduli", "alfa", "drive", "alfa.test.ts"))).toBe(true);
      const registro = readFileSync(src(radice, "drive-sync", "fonti.generata.ts"), "utf8");
      expect(registro).toContain('import { fonte as f0 } from "../alfa/drive/alfa.js";');
      expect(registro).toContain('import { fonte as f1 } from "../beta/drive/betaDue.js";');
      expect(registro).toContain('"alfa": f0');
      expect(registro).toContain('"betaDue": f1');
      // un modulo che ha solo la fonte non aggiunge export a index.ts
      const indiceGenerato = readFileSync(join(uscita(radice), "src", "index.ts"), "utf8");
      expect(indiceGenerato).not.toContain("alfa");
      expect(indiceGenerato).toContain('export * from "./moduli/beta/index.js";');
    });

    it("senza fonti il registro è vuoto ma c'è", () => {
      const radice = creaRadiceFinta({ moduli: [] });
      motore(radice);
      assemblaFunctions({ radice, moduli: tutti(radice, "drive-sync"), uscita: uscita(radice) });
      const registro = readFileSync(src(radice, "drive-sync", "fonti.generata.ts"), "utf8");
      expect(registro).toContain("export const FONTI_DEI_MODULI");
      expect(registro).not.toContain("import { fonte");
    });

    it("con drive-sync spento la cartella drive/ dei moduli non viene copiata", () => {
      const radice = creaRadiceFinta({ moduli: [] });
      conFonte(radice, "alfa", "alfa");
      conFonte(radice, "beta", "beta", { functions: true });
      assemblaFunctions({ radice, moduli: tutti(radice, "alfa", "beta"), uscita: uscita(radice) });
      expect(existsSync(src(radice, "alfa"))).toBe(false);
      expect(existsSync(src(radice, "beta", "index.ts"))).toBe(true);
      expect(existsSync(src(radice, "beta", "drive"))).toBe(false);
      expect(existsSync(join(uscita(radice), "test", "moduli", "beta", "drive"))).toBe(false);
      expect(existsSync(src(radice, "drive-sync"))).toBe(false);
    });

    it("un id di fonte con il trattino si rifiuta già nel manifesto, con un messaggio chiaro", () => {
      const radice = creaRadiceFinta({ moduli: [] });
      scriviManifesto(radice, "x", "id: x\nnome: X\ndescrizione: X.\ncategoria: generico\nfontiDrive:\n  - id: mia-fonte\n    file: drive/x.ts\n");
      expect(() => leggiManifesto(join(radice, "moduli", "x"))).toThrow(/l'id della fonte deve avere solo lettere e cifre/);
    });

    it("la stessa fonte due volte nello stesso modulo dà un messaggio che non parla di «due moduli»", () => {
      const radice = creaRadiceFinta({ moduli: [] });
      motore(radice);
      scriviManifesto(radice, "x", "id: x\nnome: X\ndescrizione: X.\ncategoria: generico\nfontiDrive:\n  - id: uno\n    file: drive/uno.ts\n  - id: uno\n    file: drive/uno.ts\n");
      scrivi(radice, "moduli/x/functions/drive/uno.ts", "export const fonte = {};\n");
      expect(() => controllaFonti(tutti(radice, "x", "drive-sync"))).toThrow("dichiarata due volte dal modulo «x»");
    });

    it("rifiuta due fonti con lo stesso id e un file che non esiste", () => {
      const radice = creaRadiceFinta({ moduli: [] });
      motore(radice);
      conFonte(radice, "alfa", "uguale");
      conFonte(radice, "beta", "uguale");
      expect(() => assemblaFunctions({ radice, moduli: tutti(radice, "alfa", "beta", "drive-sync"), uscita: uscita(radice) })).toThrow(
        "la fonte «uguale» è dichiarata da due moduli (alfa e beta)",
      );
      const radice2 = creaRadiceFinta({ moduli: [] });
      motore(radice2);
      conFonte(radice2, "gamma", "gamma");
      rmSync(join(radice2, "moduli", "gamma", "functions", "drive", "gamma.ts"));
      expect(() => assemblaFunctions({ radice: radice2, moduli: tutti(radice2, "gamma", "drive-sync"), uscita: uscita(radice2) })).toThrow(
        "il modulo «gamma» dichiara la fonte «gamma» ma manca drive/gamma.ts",
      );
    });
  });
});
