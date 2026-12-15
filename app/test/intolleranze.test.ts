import { describe, expect, it } from "vitest";
import { etichettaIntolleranza as e } from "../../moduli/intolleranze/app/modulo";

describe("etichetta intolleranza", () => {
  it("un alimento ha sempre «no» davanti", () => {
    expect(e("tomato")).toBe("NO tomato");
    expect(e("frutta-a-guscio")).toBe("NO frutta a guscio");
    expect(e("fish")).toBe("NO fish");
  });
  it("diete e forme già complete restano come sono", () => {
    for (const [i, o] of [["vegan", "vegan"], ["vegetarian", "vegetarian"], ["gluten-free", "gluten free"], ["lactose-free", "lactose free"], ["no-pork", "no pork"], ["senza-glutine", "senza glutine"], ["halal", "halal"], ["lacto-ovo-vegetarian", "lacto ovo vegetarian"], ["flexitarian", "flexitarian"]]) expect(e(i!)).toBe(o);
  });
  it("vuoto resta vuoto", () => expect(e("")).toBe(""));
});
