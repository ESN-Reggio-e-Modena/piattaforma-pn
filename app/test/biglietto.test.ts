import { describe, expect, it } from "vitest";
import { etichettaBiglietto } from "../../moduli/social/app/biglietto";

// Regola axe «label-content-name-mismatch» (WCAG 2.5.3): il nome accessibile del biglietto deve contenere il testo che si vede,
// cioè il nome della persona scritto sul biglietto.
describe("nome accessibile del biglietto del buffet", () => {
  it("contiene il testo dell'immagine, il nome scritto sul biglietto e dice che si apre a schermo intero", () => {
    const nome = etichettaBiglietto("Biglietto del buffet · More than Red", "Oscar Oc");
    expect(nome).toContain("Biglietto del buffet · More than Red");
    expect(nome).toContain("Oscar Oc");
    expect(nome).toMatch(/schermo intero/i);
  });

  it("senza testo dell'immagine e senza nome usa il nome generico", () => {
    expect(etichettaBiglietto("", "")).toBe("Apri il biglietto a schermo intero · Open the ticket full screen");
  });
});
