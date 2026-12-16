import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { importaDalModulo, percorsoModuloGenerato } from "../lib/moduloGenerato.js";

const radiceFinta = () => mkdtempSync(join(tmpdir(), "mod-gen-"));

describe("codice di un modulo dalla cartella generata", () => {
  it("il percorso sta in generato/functions/src/moduli/<modulo>/", () => {
    expect(percorsoModuloGenerato("/r", "turni", "turniImport")).toBe(join("/r", "generato", "functions", "src", "moduli", "turni", "turniImport.ts"));
  });

  it("se il modulo non è stato generato dice cosa fare, in italiano", async () => {
    await expect(importaDalModulo("turni", "turniImport", radiceFinta())).rejects.toThrow(/«turni».*edizione\/moduli\.yaml.*npm run genera/s);
  });

  it("carica il file generato e restituisce ciò che esporta", async () => {
    const radice = radiceFinta();
    const cartella = join(radice, "generato", "functions", "src", "moduli", "prova");
    mkdirSync(cartella, { recursive: true });
    writeFileSync(join(cartella, "cose.ts"), "export const saluto = (n: string) => `ciao ${n}`;\n");
    const { saluto } = await importaDalModulo<{ saluto: (n: string) => string }>("prova", "cose", radice);
    expect(saluto("Mario")).toBe("ciao Mario");
  });
});
