import { describe, expect, it } from "vitest";
import { LINK_DOCUMENTI, LINK_PREDEFINITI, linkDocumenti, scritturaInterruttore, statoInterruttore, vistaLive } from "../src/scripts/area/live";

describe("vistaLive (rooming)", () => {
  it("documento vecchio senza interruttori: il rooming resta spento", () => {
    expect(vistaLive({})).toEqual({ roomingPubblicato: false });
  });
  it("il rooming si accende solo con roomingPubblicato: true", () => {
    expect(vistaLive({ roomingPubblicato: true })).toEqual({ roomingPubblicato: true });
  });
  it("stato degli interruttori: rooming mancante = spento", () => {
    expect(statoInterruttore({}, "roomingPubblicato")).toBe(false);
    expect(statoInterruttore({ roomingPubblicato: true }, "roomingPubblicato")).toBe(true);
  });
  it("scrittura: rooming nel suo campo", () => {
    expect(scritturaInterruttore("roomingPubblicato", true)).toEqual({ roomingPubblicato: true });
  });
});

describe("link predefiniti dei documenti", () => {
  it("ogni documento ha un link https di partenza, e linkDocumenti lo restituisce se è nel documento live/area", () => {
    for (const l of LINK_DOCUMENTI) expect(l.predefinito).toMatch(/^https:\/\//);
    expect(linkDocumenti(LINK_PREDEFINITI)).toEqual(LINK_PREDEFINITI);
    expect(Object.keys(LINK_PREDEFINITI)).toEqual(
      expect.arrayContaining(["navetteUrl", "roomingUrl", "scontiUrl", "survivalEnUrl", "survivalFeeUrl", "survivalUrl", "turniUrl", "vademecumUrl"]),
    );
    expect(linkDocumenti({ survivalUrl: "https://canva.link/x", vademecumUrl: "javascript:1" })).toMatchObject({ survivalUrl: "https://canva.link/x", vademecumUrl: "" });
  });
});
