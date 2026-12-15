// La fisica di Flappy Canary è un insieme di funzioni pure: si prova senza browser, canvas o Firebase.
import { describe, expect, it } from "vitest";
import { FISICA, TOLLERANZA_SPAZIATURA, TOUR_COLONNE } from "../../../src/moduli/flappy/lib/flappyConfig.js";
import { cadutaVerticale, tempoMinimoCorsa, velocita } from "../../../src/moduli/flappy/lib/flappyFisica.js";
import { plausibile, tempoMinimo } from "../../../src/moduli/flappy/lib/flappyLogica.js";

describe("velocità di scorrimento", () => {
  it("parte dal valore iniziale e cresce a ogni colonna", () => {
    expect(velocita(0)).toBe(FISICA.velocitaIniziale);
    expect(velocita(10)).toBeCloseTo(1.25 + 10 * 0.012, 10);
    expect(velocita(11)).toBeGreaterThan(velocita(10));
  });
  it("non supera mai il massimo", () => {
    expect(velocita(1000)).toBe(FISICA.velocitaMax);
    expect(velocita(TOUR_COLONNE)).toBe(FISICA.velocitaMax);
  });
});

describe("caduta", () => {
  it("la gravità accelera il canarino a ogni fotogramma", () => {
    expect(cadutaVerticale(0)).toBeCloseTo(FISICA.gravita, 10);
    expect(cadutaVerticale(FISICA.salto)).toBeCloseTo(FISICA.salto + FISICA.gravita, 10);
  });
  it("la velocità di caduta ha un limite", () => {
    expect(cadutaVerticale(FISICA.velocitaCadutaMax)).toBe(FISICA.velocitaCadutaMax);
    expect(cadutaVerticale(100)).toBe(FISICA.velocitaCadutaMax);
  });
});

describe("tempo minimo di una partita (controllo del server)", () => {
  it("una colonna è sempre possibile; il tempo cresce con le colonne", () => {
    expect(tempoMinimoCorsa(0)).toBe(0);
    expect(tempoMinimoCorsa(1)).toBe(0);
    expect(tempoMinimoCorsa(101)).toBeGreaterThan(tempoMinimoCorsa(100));
  });
  it("deriva dalla stessa configurazione del gioco: spaziatura meno tolleranza, alla velocità massima", () => {
    const attesa = (99 * (FISICA.spaziatura - TOLLERANZA_SPAZIATURA)) / (FISICA.velocitaMax * FISICA.fps);
    expect(tempoMinimoCorsa(100)).toBeCloseTo(attesa, 10);
    expect(tempoMinimoCorsa(100)).toBeCloseTo(190, 6);       // valori di oggi: 198 - 8 = 190 px, 1,65 px/fotogramma a 60 fps
  });
  it("il server usa la stessa funzione", () => {
    expect(tempoMinimo(250)).toBe(tempoMinimoCorsa(250));
    expect(plausibile(100, 5)).toBe(false);
    expect(plausibile(100, tempoMinimoCorsa(100) + 10)).toBe(true);
  });
  it("la tolleranza resta piccola rispetto alla spaziatura", () => {
    expect(TOLLERANZA_SPAZIATURA).toBeGreaterThanOrEqual(0);
    expect(TOLLERANZA_SPAZIATURA).toBeLessThan(FISICA.spaziatura / 10);
  });
});
