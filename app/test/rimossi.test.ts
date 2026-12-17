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

  it("sito.js non contiene più i blocchi delle sezioni tolte (oggi, carosello, mappa, volo)", () => {
    const js = readFileSync(new URL("../public/sito.js", import.meta.url), "utf8");
    for (const pezzo of ["oggi-box", "carosello", "logo-mappa", "ta-volo", "data-par", ".menu-btn", '"tile, .valore']) {
      expect(js, pezzo).not.toContain(pezzo);
    }
  });

  it("area-effetti.js non contiene più il canarino in volo della vecchia area", () => {
    const js = readFileSync(new URL("../public/area-effetti.js", import.meta.url), "utf8");
    expect(js).not.toContain("window.atterraggio");
    expect(js).not.toContain("volo-in");
  });

  it("schemi.ts non contiene più lo schema delle sezioni dell'area (non usato)", () => {
    const s = readFileSync(new URL("../src/schemi.ts", import.meta.url), "utf8");
    expect(s).not.toMatch(/export const area\b/);
    expect(s).not.toContain("SezioneArea");
  });

  it("admin.astro non contiene più gli stili delle schede Presenze e Notifiche", () => {
    const a = readFileSync(new URL("../src/pages/admin.astro", import.meta.url), "utf8");
    for (const x of ["#pres-corpo", "#nt-corpo", "#scheda-notifiche", ".tg-modulo"]) expect(a, x).not.toContain(x);
  });
});
