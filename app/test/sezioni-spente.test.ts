import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SEZIONI, scritturaSezione, sezioneSpenta } from "../src/scripts/area/live";

const pagina = readFileSync(new URL("../src/components/area/Contenuto.astro", import.meta.url), "utf8");

describe("sezioni che il pannello può spegnere", () => {
  const base = SEZIONI.filter((s) => !s.modulo);
  it("ogni voce del pannello corrisponde a una sezione della pagina, e viceversa", () => {
    const nellaPagina = [...pagina.matchAll(/data-sezione="([^"]+)"/g)].map((m) => m[1]).sort();
    expect(base.map((s) => s.chiave).sort()).toEqual(nellaPagina);
  });
  it("le aree del pannello coincidono con chi vede la sezione", () => {
    for (const s of base) {
      const tag = pagina.match(new RegExp(`<section[^>]*data-sezione="${s.chiave}"[^>]*>`))![0];
      const vis = /data-visibile-a="([^"]+)"/.exec(tag)?.[1].split(/\s+/) ?? ["partecipante", "oc", "fee"];
      expect([...s.aree].sort(), s.chiave).toEqual([...vis].sort());
    }
  });
  it("mancante = accesa; false = spenta solo per quell'area", () => {
    const d = { sezioni: { social_oc: false } };
    expect(sezioneSpenta(d, "social", "oc")).toBe(true);
    expect(sezioneSpenta(d, "social", "partecipante")).toBe(false);
    expect(sezioneSpenta({}, "social", "oc")).toBe(false);
    expect(scritturaSezione("pre", "fee", false)).toEqual({ sezioni: { pre_fee: false } });
  });
});