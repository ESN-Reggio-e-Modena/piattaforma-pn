import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Il fuso e le date dell'edizione si calcolano in due copie (sito e Functions non condividono codice: si pubblicano separate).
// Questo test le tiene uguali: se cambia una e non l'altra, fallisce.
const radice = new URL("../../", import.meta.url);
const leggi = (percorso: string) => readFileSync(new URL(percorso, radice), "utf8").replace(/from "\.\/edizione\.js"/, 'from "./edizione"').trim();

describe("date dell'edizione: sito e Functions", () => {
  it("app/src/lib/date.ts e functions/src/lib/date.ts hanno lo stesso codice (salvo il suffisso .js dell'import)", () => {
    expect(leggi("app/src/lib/date.ts")).toBe(leggi("functions/src/lib/date.ts"));
  });
});
