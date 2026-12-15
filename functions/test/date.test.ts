import { describe, expect, it } from "vitest";
import { dataInFuso, giorniEvento, giorniIntorno, oraLocale, oraLocaleIn } from "../src/lib/date.js";
import { EDIZIONE } from "../src/lib/edizione.js";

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
  it("giorniIntorno aggiunge i giorni prima e dopo l'evento", () => {
    const evento = giorniEvento();
    const intorno = giorniIntorno(2, 1);
    expect(intorno).toHaveLength(evento.length + 3);
    expect(intorno.slice(2, 2 + evento.length)).toEqual(evento);
    expect(giorniIntorno(0, 0)).toEqual(evento);
  });
});
