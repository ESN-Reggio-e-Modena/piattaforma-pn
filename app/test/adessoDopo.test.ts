import { describe, expect, it } from "vitest";
import { adessoEDopo } from "../src/scripts/area/adessoDopo";

const t = (it: string) => ({ it, en: it });
const giorni = [
  { data: "2026-12-11", giorno: t("Ven"), mese: t("dic"), voci: [{ inizio: "9:00", titolo: t("Accoglienza") }] },
  { data: "2026-12-12", giorno: t("Sab"), mese: t("dic"), voci: [{ inizio: "10:00", fine: "11:00", titolo: t("Plenaria") }, { inizio: "11:30", titolo: t("Pausa") }] },
  { data: "2026-12-13", giorno: t("Dom"), mese: t("dic"), voci: [{ inizio: "9:00", titolo: t("Chiusura") }] },
];

describe("adessoEDopo", () => {
  it("12/12 alle 10:15 (Roma): adesso la plenaria, dopo la pausa", () => {
    const r = adessoEDopo(giorni, new Date("2026-12-12T10:15:00+01:00"));
    expect(r.adesso?.titolo.it).toBe("Plenaria");
    expect(r.dopo?.titolo.it).toBe("Pausa");
  });
  it("tra la fine di una voce e l'inizio della successiva non c'è 'adesso'", () => {
    const r = adessoEDopo(giorni, new Date("2026-12-12T11:10:00+01:00"));
    expect(r.adesso).toBeNull();
    expect(r.dopo?.titolo.it).toBe("Pausa");
  });
  it("il 10/12: nessun adesso, dopo è la prima voce dell'11", () => {
    const r = adessoEDopo(giorni, new Date("2026-12-10T18:00:00+01:00"));
    expect(r.adesso).toBeNull();
    expect(r.dopo?.titolo.it).toBe("Accoglienza");
  });
  it("usa l'ora di Roma anche se il telefono è in UTC", () => {
    const r = adessoEDopo(giorni, new Date("2026-12-12T09:15:00Z")); // 10:15 a Roma
    expect(r.adesso?.titolo.it).toBe("Plenaria");
  });
  it("la sera del 13 non c'è niente dopo", () => {
    expect(adessoEDopo(giorni, new Date("2026-12-13T23:00:00+01:00")).dopo).toBeNull();
  });
});
