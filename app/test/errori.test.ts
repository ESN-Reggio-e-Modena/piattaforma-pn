import { describe, expect, it } from "vitest";
import { chiaveErroreConsenso } from "../src/scripts/area/errori";

// Un errore che «riprova» non risolve (es. account non in lista) non deve dire «Connessione assente o lenta: riprova».
describe("messaggio quando il consenso non si registra", () => {
  it.each(["functions/unavailable", "functions/deadline-exceeded", "functions/resource-exhausted", "functions/internal", "auth/network-request-failed"])("%s è un problema di rete: riprova", (code) => {
    expect(chiaveErroreConsenso({ code })).toBe("errore-rete");
  });

  // Dopo il consenso la pagina rilegge Firestore (e rinnova il token): lì i codici non hanno il prefisso «functions/».
  it.each(["unavailable", "deadline-exceeded", "resource-exhausted", "auth/too-many-requests", "functions/cancelled"])("%s (lettura dopo il consenso, o troppe richieste) si risolve riprovando", (code) => {
    expect(chiaveErroreConsenso({ code })).toBe("errore-rete");
  });

  it.each(["functions/permission-denied", "functions/invalid-argument", "functions/failed-precondition"])("%s non si risolve riprovando: scrivi all'organizzazione", (code) => {
    expect(chiaveErroreConsenso({ code })).toBe("errore-consenso");
  });

  it("un errore senza codice si tratta come di rete (può essere la connessione caduta)", () => {
    expect(chiaveErroreConsenso(new Error("boom"))).toBe("errore-rete");
  });
});
