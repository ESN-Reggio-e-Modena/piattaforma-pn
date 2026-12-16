import { describe, expect, it, vi } from "vitest";
import { calendarioTurni, colleghi, raggruppaTurni, serataDi, statoTurno } from "../../moduli/turni/app/turni";

// I turni di prova sono quelli del 2026 (11–13 dicembre): il calendario usa i giorni dell'edizione, quindi la si fissa qui.
vi.mock("../src/lib/edizione", () => ({ EDIZIONE: { inizio: "2026-12-11", fine: "2026-12-13", fuso: "Europe/Rome" } }));

const t = (giorno: string, inizio: string, fine: string, attivita = "X") => ({ giorno, inizio, fine, attivita, persone: [] as string[] });

describe("turni nell'area", () => {
  it("per giorno, con quello in corso, il prossimo e i finiti in fondo", () => {
    const turni = [t("2026-12-12", "14:00", "15:00", "B"), t("2026-12-11", "08:00", "09:00", "A"), t("2026-12-12", "10:00", "11:00", "C"), t("2026-12-13", "09:00", "10:00", "D")];
    const r = raggruppaTurni(turni, new Date("2026-12-12T10:30:00+01:00"));
    expect(r.inCorso.map((x) => x.attivita)).toEqual(["C"]);
    expect(r.prossimo?.attivita).toBe("B");
    expect(r.giorni.map((g) => `${g.giorno}:${g.turni.map((x) => x.attivita).join("")}`)).toEqual(["2026-12-12:CB", "2026-12-13:D"]);
    expect(r.finiti.map((x) => x.attivita)).toEqual(["A"]);
  });

  it("un turno a cavallo della mezzanotte è in corso fino al giorno dopo", () => {
    const notte = t("2026-12-12", "23:00", "01:00");
    expect(statoTurno(notte, "2026-12-12 22:59")).toBe("futuro");
    expect(statoTurno(notte, "2026-12-13 00:30")).toBe("inCorso");
    expect(statoTurno(notte, "2026-12-13 01:00")).toBe("finito");
  });

  it("usa l'ora di Roma", () => {
    const r = raggruppaTurni([t("2026-12-12", "00:00", "01:00")], new Date("2026-12-11T23:30:00Z"));   // 00:30 a Roma
    expect(r.inCorso).toHaveLength(1);
  });

  it("i turni della notte stanno sotto la sera prima, come nella Bibbia (dopo quelli della sera)", () => {
    expect(serataDi(t("2026-12-13", "01:00", "03:00"))).toBe("2026-12-12");
    expect(serataDi(t("2026-12-13", "07:30", "09:00"))).toBe("2026-12-13");
    const r = raggruppaTurni([t("2026-12-13", "09:00", "10:00", "D"), t("2026-12-13", "01:00", "03:00", "N"), t("2026-12-12", "21:00", "23:00", "S")], new Date("2026-12-12T12:00:00+01:00"));
    expect(r.giorni.map((g) => `${g.giorno}:${g.turni.map((x) => x.attivita).join("")}`)).toEqual(["2026-12-12:SN", "2026-12-13:D"]);
  });

  it("colleghi: gli altri del turno, senza di me", () => {
    expect(colleghi({ persone: ["a", "b", "c"], nomi: ["Anna", "Bea", "Carlo"] }, "b")).toEqual(["Anna", "Carlo"]);
    expect(colleghi({ persone: ["a"] }, "a")).toEqual([]);
  });

  it("calendario: tre giorni, la notte con la sera prima, sovrapposti in corsie", () => {
    const c = calendarioTurni([t("2026-12-11", "10:00", "12:00", "A"), t("2026-12-11", "11:00", "13:00", "B"), t("2026-12-12", "23:00", "01:00", "N"), t("2026-12-13", "02:00", "03:00", "X"), t("2026-12-09", "10:00", "11:00", "FUORI")])!;
    expect(c.giorni.map((g) => g.giorno)).toEqual(["2026-12-11", "2026-12-12", "2026-12-13"]);
    expect(c.giorni[0]!.blocchi.map((b) => [b.turno.attivita, b.corsia, b.corsie])).toEqual([["A", 0, 2], ["B", 1, 2]]);
    expect(c.giorni[1]!.blocchi.map((b) => [b.turno.attivita, b.da, b.a])).toEqual([["N", 1380, 1500], ["X", 1560, 1620]]);
    expect([c.da, c.a]).toEqual([600, 1620]);
    expect(calendarioTurni([t("2026-12-09", "10:00", "11:00", "FUORI")])).toBeNull();
  });
});

describe("calendario con giorni a scelta (pannello admin)", () => {
  it("usa i giorni indicati, con la notte nella sera prima", () => {
    const c = calendarioTurni([t("2026-12-10", "20:00", "22:00", "A"), t("2026-12-12", "01:00", "03:00", "N")], ["2026-12-10", "2026-12-11"])!;
    expect(c.giorni.map((g) => [g.giorno, g.blocchi.map((b) => b.turno.attivita)])).toEqual([["2026-12-10", ["A"]], ["2026-12-11", ["N"]]]);
    expect(c.da).toBe(20 * 60);
  });
});

