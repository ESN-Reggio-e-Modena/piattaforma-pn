import { describe, expect, it, vi } from "vitest";

// Regressione: il pannello /admin con i moduli accesi importa i moduli client, che importano scripts/area/contesto.ts.
// Lì #dati-pagina non esiste: importare gli aiutanti dell'area fuori dall'area non deve far cadere la pagina.
describe("contesto dell'area importato fuori dall'area", () => {
  it("senza #dati-pagina non lancia errori e i dati restano vuoti", async () => {
    vi.stubGlobal("document", { getElementById: () => null });
    try {
      vi.resetModules();
      const contesto = await import("../src/scripts/area/contesto");
      expect(contesto.dati).toEqual({ testi: {}, versioneInformativa: "", programma: [] });
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
