import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { genera } from "../../genera/index.js";
import { creaRadiceFinta, scriviManifesto } from "./fixture.js";

const regole = (radice: string) => readFileSync(join(radice, "generato", "firestore.rules"), "utf8");

describe("comando genera", () => {
  it("scrive regole, Functions, registro ed elenco per il modulo acceso", () => {
    const radice = creaRadiceFinta();
    expect(genera({ radice, acceso: ["prova"] })).toEqual({ acceso: ["prova"] });
    const elenco = JSON.parse(readFileSync(join(radice, "generato", "elenco.json"), "utf8")) as {
      acceso: string[];
      sezioni: { modulo: string; id: string }[];
    };
    expect(elenco).toEqual({ acceso: ["prova"], sezioni: [{ modulo: "prova", id: "prova" }] });
    expect(regole(radice)).toContain("match /prova/{id}");
  });

  it("con nessuno non lascia il modulo né nelle regole né nelle Functions", () => {
    const radice = creaRadiceFinta();
    genera({ radice, acceso: "nessuno" });
    expect(regole(radice)).not.toContain("/prova/");
    expect(regole(radice).trimEnd()).toContain("match /{document=**} { allow read, write: if false; }");
    expect(existsSync(join(radice, "generato", "functions", "src", "moduli"))).toBe(false);
    expect(readFileSync(join(radice, "generato", "registro-componenti.mjs"), "utf8")).toContain(
      "export const sezioni = [];",
    );
  });

  it("rigenerando senza moduli non resta nessun file del modulo", () => {
    const radice = creaRadiceFinta();
    genera({ radice, acceso: ["prova"] });
    genera({ radice, acceso: "nessuno" });
    expect(existsSync(join(radice, "generato", "functions", "src", "moduli", "prova"))).toBe(false);
    expect(existsSync(join(radice, "firebase", "test", "generati", "prova.test.ts"))).toBe(false);
  });

  it("un modulo inesistente non lascia un generato a metà", () => {
    const radice = creaRadiceFinta();
    writeFileSync(join(radice, "edizione", "moduli.yaml"), "moduli:\n  xyz:\n    acceso: true\n");
    expect(() => genera({ radice })).toThrow("edizione/moduli.yaml: il modulo «xyz» non esiste in moduli/");
    expect(existsSync(join(radice, "generato"))).toBe(false);
  });

  it("una fonte Drive sbagliata ferma genera prima di cancellare: il generato/ di prima resta intero", () => {
    const radice = creaRadiceFinta({ moduli: [] });
    genera({ radice, acceso: "nessuno" });
    const prima = regole(radice);
    const scrivi = (p: string, t: string) => { mkdirSync(join(radice, p, ".."), { recursive: true }); writeFileSync(join(radice, p), t); };
    scriviManifesto(radice, "drive-sync", "id: drive-sync\nnome: Motore\ndescrizione: Il motore.\ncategoria: generico\nfunctions:\n  indice: index\n");
    scrivi("moduli/drive-sync/functions/index.ts", "export {};\n");
    for (const id of ["uno", "due"]) {
      scriviManifesto(radice, id, `id: ${id}\nnome: ${id}\ndescrizione: X.\ncategoria: generico\nfontiDrive:\n  - id: stessa\n    file: drive/stessa.ts\n`);
      scrivi(`moduli/${id}/functions/drive/stessa.ts`, "export const fonte = {};\n");
    }
    expect(() => genera({ radice, acceso: ["drive-sync", "uno", "due"] })).toThrow("la fonte «stessa» è dichiarata da due moduli");
    expect(regole(radice)).toBe(prima);
    expect(existsSync(join(radice, "generato", "elenco.json"))).toBe(true);
  });
});
