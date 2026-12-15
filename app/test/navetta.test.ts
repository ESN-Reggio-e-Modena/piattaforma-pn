// «La tua navetta» nell'area: dati inventati.
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { htmlNavetta } from "../../moduli/navette/app/modulo";

const testo = (k: string) => `[${k}]`;
const esc = (v: unknown) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

describe("htmlNavetta", () => {
  it("senza navetta: niente riquadro (né prima della sincronizzazione né per chi non è nel foglio)", () => {
    expect(htmlNavetta({}, testo, esc)).toBe("");
  });
  it("ogni etichetta usata esiste in area.yaml", () => {
    const area = parse(readFileSync(new URL("../../comunicazione/contenuti/area.yaml", import.meta.url), "utf8")) as Record<string, unknown>;
    const usate = [...readFileSync(new URL("../../moduli/navette/app/modulo.ts", import.meta.url), "utf8").matchAll(/testo\("([\w-]+)"\)/g)].map((m) => m[1]!);
    expect(usate.length).toBeGreaterThan(5);
    expect(usate.filter((k) => !area[k])).toEqual([]);
  });
  it("navetta, ora in evidenza, gruppo, OC a bordo e nota sul ritorno", () => {
    const h = htmlNavetta({ navettaSab: { numero: 3, ora: "21:20", gruppo: "DELEGATI <1>", responsabili: ["Luca Rossi", "Mia Verdi"], ritorni: [{ numero: 1, ora: "01:20" }] } }, testo, esc);
    expect(h).toContain("<b>[navetta-numero] 3</b> · [navetta-partenza] <b>21:20</b>");
    expect(h).toContain('<p class="evidenzia" role="note">[navetta-puntuale]</p>');
    expect(h).toContain("DELEGATI &lt;1&gt;");
    expect(h).toContain("[navetta-responsabili]:</b> Luca Rossi, Mia Verdi");
    expect(h).not.toContain("01:20");   // gli orari di ritorno non si mostrano: si comunicano sul gruppo
    expect(h).toContain("[navetta-ritorni-nota]");
  });
});
