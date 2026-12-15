// Regole di accesso al gioco e dati ereditati dall'area (file puro: niente Firebase).
import { describe, expect, it } from "vitest";
import { linguaEreditata, puoGestire, puoGiocare } from "../../moduli/flappy/app/gioco/accesso";

describe("chi può giocare", () => {
  it("serve essere iscritti E aver dato il consenso", () => {
    expect(puoGiocare({ iscritto: true, consenso: true, gruppo: "partecipante" })).toBe(true);
    expect(puoGiocare({ iscritto: true })).toBe(false);
    expect(puoGiocare({ consenso: true })).toBe(false);
    expect(puoGiocare({ iscritto: "true", consenso: true })).toBe(false);   // solo il booleano vero conta
  });
  it("senza claim (sessione non letta) non si gioca", () => {
    expect(puoGiocare(null)).toBe(false);
    expect(puoGiocare(undefined)).toBe(false);
    expect(puoGiocare({})).toBe(false);
  });
});

describe("chi gestisce il gioco", () => {
  it("dev, comunicazione e organizzatore sì; iscrizioni e gli altri no", () => {
    for (const r of ["dev", "comunicazione", "organizzatore"]) expect(puoGestire({ [r]: true })).toBe(true);
    expect(puoGestire({ iscrizioni: true })).toBe(false);
    expect(puoGestire({ iscritto: true, consenso: true })).toBe(false);
    expect(puoGestire(null)).toBe(false);
  });
});

describe("lingua ereditata dall'area", () => {
  it("la prima volta il gioco prende quella dell'area", () => {
    expect(linguaEreditata(null, "en")).toBe("en");
    expect(linguaEreditata(null, "it")).toBe("it");
  });
  it("se chi gioca l'ha già scelta nel gioco, non si cambia", () => {
    expect(linguaEreditata("it", "en")).toBeNull();
    expect(linguaEreditata("en", "it")).toBeNull();
  });
  it("valori strani o assenti non impostano nulla", () => {
    expect(linguaEreditata(null, null)).toBeNull();
    expect(linguaEreditata(null, "fr")).toBeNull();
  });
});
