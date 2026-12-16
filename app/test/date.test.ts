import { describe, expect, it } from "vitest";
import { dataInFuso, giorniEvento, giorniIntorno, oraLocale, oraLocaleIn } from "../src/lib/date";
import { formattaPeriodo } from "../src/lib/periodo";
import { EDIZIONE } from "../src/lib/edizione";

describe("date dell'edizione", () => {
  it("traduce un'ora locale d'inverno", () => {
    expect(oraLocaleIn("Europe/Rome", "2026-12-11", "10:30").toISOString()).toBe("2026-12-11T09:30:00.000Z");
  });
  it("traduce un'ora locale d'estate con l'ora legale", () => {
    expect(oraLocaleIn("Europe/Rome", "2027-07-01", "10:30").toISOString()).toBe("2027-07-01T08:30:00.000Z");
  });
  it("oraLocale usa il fuso dell'edizione", () => {
    expect(oraLocale(EDIZIONE.inizio, "10:30").toISOString()).toBe(oraLocaleIn(EDIZIONE.fuso, EDIZIONE.inizio, "10:30").toISOString());
  });
  it("conosce i giorni dell'edizione, uno per giorno da inizio a fine", () => {
    const giorni = giorniEvento();
    expect(giorni[0]).toBe(EDIZIONE.inizio);
    expect(giorni.at(-1)).toBe(EDIZIONE.fine);
    const [a, m, g] = giorni[0]!.split("-").map(Number);
    expect(giorni).toEqual(giorni.map((_, i) => new Date(Date.UTC(a!, m! - 1, g! + i)).toISOString().slice(0, 10)));
  });
  it("calcola la data civile nel fuso dell'edizione", () => {
    expect(dataInFuso(new Date(`${EDIZIONE.inizio}T23:30:00Z`))).toBe(giorniEvento()[1]);
  });
});

describe("periodo leggibile dell'edizione", () => {
  it("scrive un intervallo nello stesso mese in italiano e in inglese", () => {
    expect(formattaPeriodo("2027-12-10", "2027-12-12")).toEqual({
      it: "10–12 dicembre 2027",
      en: "10–12 December 2027",
    });
  });
  it("gestisce mesi, anni diversi e giornate singole", () => {
    expect(formattaPeriodo("2027-11-30", "2027-12-02").it).toBe("30 novembre–2 dicembre 2027");
    expect(formattaPeriodo("2027-12-31", "2028-01-02").en).toBe("31 December 2027–2 January 2028");
    expect(formattaPeriodo("2027-12-10", "2027-12-10").it).toBe("10 dicembre 2027");
  });
  it("giorniIntorno aggiunge i giorni prima e dopo l'evento", () => {
    const evento = giorniEvento();
    const intorno = giorniIntorno(2, 1);
    expect(intorno).toHaveLength(evento.length + 3);
    expect(intorno.slice(2, 2 + evento.length)).toEqual(evento);
    expect(giorniIntorno(0, 0)).toEqual(evento);
  });
});
