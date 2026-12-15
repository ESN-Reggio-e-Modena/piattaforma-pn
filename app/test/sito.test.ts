import { describe, expect, it } from "vitest";
import { BLOCCHI } from "../src/lib/sito";

describe("blocchi del sito", () => {
  it("l'edizione sceglie i blocchi, senza duplicati", () => {
    expect(BLOCCHI.length).toBeGreaterThan(0);
    expect(BLOCCHI[0]).toBe("hero");
    expect(new Set(BLOCCHI).size).toBe(BLOCCHI.length);
  });
});
