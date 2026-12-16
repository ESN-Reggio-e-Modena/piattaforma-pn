import { describe, expect, it } from "vitest";
import { motivoBloccoAuto } from "../../../src/moduli/drive-sync/bloccoAuto.js";

describe("blocco della sincronizzazione automatica", () => {
  it("il primo giro (nessun dato attuale) non blocca", () => {
    expect(motivoBloccoAuto({ attuali: 0, nuovi: 0 })).toBeNull();
    expect(motivoBloccoAuto({ attuali: 0, nuovi: 12 })).toBeNull();
  });

  it("blocca sotto la metà dei dati attuali e dice i numeri", () => {
    expect(motivoBloccoAuto({ attuali: 10, nuovi: 4 })).toContain("4 contro 10");
    expect(motivoBloccoAuto({ attuali: 3, nuovi: 1 })).toContain("meno della metà");
  });

  it("esattamente la metà, o di più, passa", () => {
    expect(motivoBloccoAuto({ attuali: 10, nuovi: 5 })).toBeNull();
    expect(motivoBloccoAuto({ attuali: 10, nuovi: 40 })).toBeNull();
  });
});
