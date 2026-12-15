import { describe, expect, it } from "vitest";
import { GIORNI_PACK } from "../../moduli/pack-fee/app/pack";

// Legenda del file di check-in (scheda FESTE): se cambia, cambia qui e in pack.ts
describe("Pack Fee Feste", () => {
  it("ogni pack comprende le serate della legenda del file di check-in", () => {
    expect(GIORNI_PACK[1]).toEqual(["ven"]);
    expect(GIORNI_PACK[2]).toEqual(["sab"]);
    expect(GIORNI_PACK[3]).toEqual(["dom"]);
    expect(GIORNI_PACK[4]).toEqual(["ven", "sab", "dom"]);   // 1 + 2 + 3
    expect(GIORNI_PACK[5]).toEqual(["ven", "sab"]);          // 1 + 2
    expect(GIORNI_PACK[6]).toEqual(["sab", "dom"]);          // 2 + 3
  });
  it("ci sono solo i pack da 1 a 6", () => {
    expect(Object.keys(GIORNI_PACK)).toEqual(["1", "2", "3", "4", "5", "6"]);
  });
});
