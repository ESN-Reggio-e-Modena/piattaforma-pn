import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { genera } from "../../genera/index.js";
import { creaRadiceFinta } from "./fixture.js";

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
});