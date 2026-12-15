import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SEZIONI } from "../src/scripts/area/live";

const pagina = readFileSync(new URL("../src/components/area/Contenuto.astro", import.meta.url), "utf8");
const moduli = readFileSync(new URL("../src/components/area/SezioniModuli.astro", import.meta.url), "utf8");
const ids = new Set(SEZIONI.map((s) => s.chiave));

describe("registro unico delle sezioni", () => {
  it("ogni data-sezione scritta a mano è nel registro", () => {
    for (const m of pagina.matchAll(/data-sezione="([^"]+)"/g)) expect(ids.has(m[1]), m[1]).toBe(true);
  });

  it("ogni sezione base del registro è nella pagina", () => {
    const nellaPagina = new Set([...pagina.matchAll(/data-sezione="([^"]+)"/g)].map((m) => m[1]));
    for (const s of SEZIONI.filter((x) => !x.modulo)) expect(nellaPagina.has(s.chiave), s.chiave).toBe(true);
  });

  it("le sezioni dei moduli sono renderizzate da SezioniModuli", () => {
    expect(moduli).toContain("data-sezione={id}");
    for (const s of SEZIONI.filter((x) => x.modulo)) expect(s.modulo, s.chiave).toBeTruthy();
  });
});
