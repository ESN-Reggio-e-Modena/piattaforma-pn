import { describe, expect, it, vi } from "vitest";
import { GIORNI_TURNI, giornoDeiTurni } from "../../../src/moduli/turni/turni.js";
import { dataDaGiorno, giornoNelTesto } from "../../../src/moduli/turni/turniBibbia.js";

// Un'edizione a cavallo di due mesi, in primavera: i giorni dei turni non devono dipendere dal 2026.
vi.mock("../../../src/lib/edizione.js", () => ({ EDIZIONE: { inizio: "2027-03-30", fine: "2027-04-01", fuso: "Europe/Rome" } }));

describe("giorni dei turni dall'edizione", () => {
  it("vanno da due giorni prima a un giorno dopo l'evento, anche a cavallo di due mesi", () => {
    expect(GIORNI_TURNI).toEqual(["2027-03-28", "2027-03-29", "2027-03-30", "2027-03-31", "2027-04-01", "2027-04-02"]);
  });

  it("trovano la data dal numero del giorno, con il mese se c'è", () => {
    expect(giornoDeiTurni(31)).toBe("2027-03-31");
    expect(giornoDeiTurni(1, 4)).toBe("2027-04-01");
    expect(giornoDeiTurni(1, 3)).toBeNull();
    expect(giornoDeiTurni(20)).toBeNull();
  });

  it("la Bibbia legge «Mercoledì 31» e «Giovedì 1» come date dell'edizione", () => {
    expect(dataDaGiorno("Mercoledì 31")).toBe("2027-03-31");
    expect(dataDaGiorno("GIOVEDÌ 1")).toBe("2027-04-01");
    expect(giornoNelTesto("TURNI NAVETTE – VENERDÌ 2 APRILE")).toBe("2027-04-02");
    expect(dataDaGiorno("Sabato 20")).toBeNull();
  });
});
