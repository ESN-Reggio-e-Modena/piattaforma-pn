import { describe, expect, it } from "vitest";
import { COLORE_GRUPPO, GRUPPI, gruppoDa } from "../src/lib/gruppi";

describe("gruppi generati", () => {
  it("usa la stessa categoria del server", () => {
    expect(gruppoDa("FEE FESTE")).toBe("fee");
    expect(gruppoDa("Fotografi")).toBe("oc");
    expect(gruppoDa("sconosciuta")).toBe("partecipante");
  });
  it("ha i colori dell'edizione", () => {
    expect([...GRUPPI]).toEqual(["partecipante", "oc", "fee"]);
    expect(COLORE_GRUPPO.fee).toBe("giallo");
  });
});
