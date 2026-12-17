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

  it("le aree toccabili della testata sono di almeno 44 px (strato invisibile)", () => {
    const css = readFileSync(new URL("app/src/styles/sito.css", radice), "utf8") + readFileSync(new URL("app/src/styles/area.css", radice), "utf8");
    for (const regola of [".lingua button::before", ".btn-area::before", ".btn-esci::before", ".ar-menu-btn::before", "max(100%, 44px)"])
      expect(css, regola).toContain(regola);
  });
});

// Difetti trovati da `npm run a11y` (axe-core): restano corretti.
describe("accessibilità dell'area (regole di axe-core)", () => {
  const css = readFileSync(new URL("app/src/styles/area.css", radice), "utf8");

  it("il giallo dei titoli dell'area gialla ha contrasto almeno 4,5:1 su bianco, crema e riquadro degli avvisi", () => {
    const giallo = /#riservata\.t-giallo \{[^}]*--tema-titolo: (#[0-9A-Fa-f]{6})/.exec(css)?.[1];
    expect(giallo, "manca --tema-titolo nel tema giallo").toBeDefined();
    for (const fondo of ["#FFFFFF", tema.crema, "#FEF7E2"]) expect(contrasto(giallo!, fondo), fondo).toBeGreaterThanOrEqual(4.5);
  });

  it("il giallo del grassetto dell'area gialla ha contrasto almeno 4,5:1 su bianco, crema e riquadro degli avvisi", () => {
    const giallo = /#riservata\.t-giallo \{[^}]*--tema-grassetto: (#[0-9A-Fa-f]{6})/.exec(css)?.[1];
    expect(giallo, "manca --tema-grassetto nel tema giallo").toBeDefined();
    for (const fondo of ["#FFFFFF", tema.crema, "#FEF7E2"]) expect(contrasto(giallo!, fondo), fondo).toBeGreaterThanOrEqual(4.5);
  });

  it("il giallo delle evidenziazioni (--evid) ha contrasto almeno 4,5:1 sul riquadro .evidenzia (giallo al 12 %) su bianco, crema e fondo degli avvisi", () => {
    const evid = /#riservata\.t-giallo \{ --evid: (#[0-9A-Fa-f]{6})/.exec(css)?.[1];
    expect(evid, "manca --evid nel tema giallo").toBeDefined();
    const base = /#riservata\.t-giallo \{ --tema: (#[0-9A-Fa-f]{6});/.exec(css)?.[1];
    expect(base, "manca --tema nel tema giallo").toBeDefined();
    // il riquadro è color-mix(--tema 12 %, trasparente): sul fondo diventa 12 % di --tema + 88 % di fondo
    const sopra = (fondo: string) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(base!.slice(i, i + 2), 16) * 0.12 + parseInt(fondo.slice(i, i + 2), 16) * 0.88).toString(16).padStart(2, "0")).join("");
    for (const fondo of ["#FFFFFF", tema.crema, "#FEF7E2"]) expect(contrasto(evid!, sopra(fondo)), fondo).toBeGreaterThanOrEqual(4.5);
  });

  it("i titoli grandi dell'area (nome e titoli di sezione) vanno a capo anche in mezzo a una parola lunga, invece di uscire dalla finestra a 360 px", () => {
    expect(css).toMatch(/\.ar-nome \{[^}]*overflow-wrap: anywhere/);
    expect(css).toMatch(/\.ar-sez > h2 \{[^}]*overflow-wrap: anywhere/);
  });

  it("nell'area non resta il giallo chiaro #E9B300 usato come colore del testo (1,9:1 su bianco)", () => {
    expect(css).not.toMatch(/#E9B300/i);
  });

  it("il pulsante del menu dell'area non perde il nome sotto i 600 px (testo nascosto solo alla vista)", () => {
    expect(css).not.toMatch(/\.ar-menu-testo \{ display: none; \}/);
    expect(css).toMatch(/@media \(max-width: 600px\) \{ \.ar-menu-testo \{ position: absolute;/);
  });
});
