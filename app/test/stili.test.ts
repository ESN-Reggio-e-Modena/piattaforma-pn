import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Regressione: area.css era una copia intera di sito.css (già caricato da Base.astro) più le regole dell'area:
// ~40 KB di CSS bloccante in più su /area, /accesso e /admin.
const righe = (f: string) => readFileSync(new URL(`../src/styles/${f}`, import.meta.url), "utf8")
  .split("\n").map((r) => r.trim()).filter((r) => r.length > 40 && !r.startsWith("/*"));

describe("fogli di stile", () => {
  it("area.css non ricopia le regole di sito.css", () => {
    const sito = new Set(righe("sito.css"));
    const doppie = righe("area.css").filter((r) => sito.has(r));
    expect(doppie.length).toBeLessThan(10);
  });
});
