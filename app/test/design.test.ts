import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

// Regole del design system ESN (~/ESN/design-system/DESIGN.md): contrasti AA, colori ufficiali, logo e font.
const radice = new URL("../../", import.meta.url);
const tema = parse(readFileSync(new URL("comunicazione/tema/colori.yaml", radice), "utf8")) as Record<string, string>;

const luce = (hex: string): number => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrasto = (a: string, b: string): number => {
  const [chiaro, scuro] = [luce(a), luce(b)].sort((x, y) => y - x);
  return (chiaro + 0.05) / (scuro + 0.05);
};

describe("design ESN", () => {
  it("i colori ESN ufficiali sono nel tema", () => {
    expect(tema["esn-cyan"]).toBe("#00AEEF");
    expect(tema["esn-magenta"]).toBe("#EC008C");
    expect(tema["esn-verde"]).toBe("#7AC143");
    expect(tema["esn-arancio"]).toBe("#F47B20");
    expect(tema["esn-blu"]).toBe("#2E3192");
  });

  it.each([
    ["inchiostro", "crema"], ["inchiostro", "carta"], ["blu", "crema"], ["blu", "carta"],
    ["rosso", "crema"], ["rosso", "carta"], ["cuore", "crema"], ["cuore", "carta"],
    ["blu", "giallo"], ["rosso", "giallo"], ["giallo", "blu"],
  ])("testo %s su %s: contrasto almeno 4,5:1 (WCAG AA)", (testo, fondo) => {
    expect(contrasto(tema[testo], tema[fondo])).toBeGreaterThanOrEqual(4.5);
  });

  it("testo bianco su blu e su rosso: contrasto almeno 4,5:1", () => {
    expect(contrasto("#FFFFFF", tema.blu)).toBeGreaterThanOrEqual(4.5);
    expect(contrasto("#FFFFFF", tema.rosso)).toBeGreaterThanOrEqual(4.5);
  });

  it("logo e font ESN sono presenti", () => {
    for (const f of ["immagini/esn-logo.svg", "immagini/esn-logo-dark.svg", "tema/font/Lato-Regular.woff2", "tema/font/Lato-Bold.woff2"])
      expect(existsSync(new URL(`comunicazione/${f}`, radice)), f).toBe(true);
  });

  it("il piè di pagina mostra il logo ESN", () => {
    const fine = readFileSync(new URL("app/src/components/comuni/SocialFine.astro", radice), "utf8");
    expect(fine).toContain("/assets/esn-logo.svg");
  });

  it("le aree toccabili della testata sono di almeno 44 px", () => {
    const css = readFileSync(new URL("app/src/styles/sito.css", radice), "utf8") + readFileSync(new URL("app/src/styles/area.css", radice), "utf8");
    for (const regola of [".btn-area { min-height: 44px", ".lingua button { min-width: 44px; min-height: 44px", ".btn-esci, .btn-torna { min-height: 44px", ".ar-menu-btn { min-height: 44px"])
      expect(css, regola).toContain(regola);
  });
});
