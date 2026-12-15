import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SEZIONI } from "../src/scripts/area/live";

const pagina = readFileSync(new URL("../src/components/area/Contenuto.astro", import.meta.url), "utf8");
const ids = new Set(SEZIONI.map((s) => s.chiave));

describe("funzioni tolte dal modello", () => {
  it("mappa, aiuto e playlist non sono più sezioni", () => {
    for (const id of ["mappa", "aiuto", "playlist"]) {
      expect(pagina, id).not.toContain(`data-sezione="${id}"`);
      expect(ids.has(id), id).toBe(false);
    }
  });

  it("il caricatore pigro degli iframe della mappa è sparito", () => {
    expect(existsSync(new URL("../src/scripts/area/pigro.ts", import.meta.url))).toBe(false);
  });
});
