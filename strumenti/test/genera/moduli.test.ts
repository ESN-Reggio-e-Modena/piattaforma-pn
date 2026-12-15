import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { leggiManifesto, trovaManifesti, type Manifesto } from "../../genera/manifesto.js";
import { leggiModuliAccesi, risolviModuli } from "../../genera/moduli.js";
import { creaRadiceFinta, scriviManifesto } from "./fixture.js";

const manifesto = (radice: string, cartella: string, id: string, richiede: string[] = [], sezione = id): Manifesto => {
  scriviManifesto(radice, cartella, `id: ${id}
nome: ${id}
descrizione: descrizione
categoria: generico
richiede: [${richiede.join(", ")}]
sezioneArea:
  id: ${sezione}
  componente: app/Sezione.astro
  ordine: 10
  gruppi: [partecipante]
`);
  return leggiManifesto(join(radice, "moduli", cartella));
};

const scriviElenco = (radice: string, acceso: Record<string, boolean>) => {
  const righe = ["moduli:"];
  for (const [id, si] of Object.entries(acceso)) righe.push(`  ${id}:`, `    acceso: ${si}`);
  writeFileSync(join(radice, "edizione", "moduli.yaml"), righe.join("\n") + "\n");
};

describe("moduli accesi e dipendenze", () => {
  it("legge i moduli accesi", () => {
    const radice = creaRadiceFinta();
    expect(leggiModuliAccesi(join(radice, "edizione", "moduli.yaml"))).toEqual(["prova"]);
  });

  it("segnala un file senza l'elenco dei moduli", () => {
    const radice = creaRadiceFinta();
    writeFileSync(join(radice, "edizione", "moduli.yaml"), "altro: 1\n");
    expect(() => leggiModuliAccesi(join(radice, "edizione", "moduli.yaml"))).toThrow(
      "edizione/moduli.yaml: manca l'elenco «moduli»",
    );
  });

  it("segnala un modulo acceso che non esiste", () => {
    const radice = creaRadiceFinta();
    expect(() => risolviModuli(trovaManifesti(radice), ["xyz"])).toThrow(
      "edizione/moduli.yaml: il modulo «xyz» non esiste in moduli/",
    );
  });

  it("rifiuta un modulo che richiede un modulo spento", () => {
    const radice = creaRadiceFinta({ moduli: [] });
    manifesto(radice, "a", "a", ["b"]);
    manifesto(radice, "b", "b");
    scriviElenco(radice, { a: true, b: false });
    expect(() => risolviModuli(trovaManifesti(radice), ["a"])).toThrow("il modulo «a» richiede «b», che è spento");
  });

  it("mette le dipendenze prima di chi le richiede", () => {
    const radice = creaRadiceFinta({ moduli: [] });
    manifesto(radice, "b", "b");
    manifesto(radice, "a", "a", ["b"]);
    scriviElenco(radice, { a: true, b: true });
    const accesi = leggiModuliAccesi(join(radice, "edizione", "moduli.yaml"));
    expect(risolviModuli(trovaManifesti(radice), accesi).map((m) => m.id)).toEqual(["b", "a"]);
  });

  it("rifiuta due moduli con lo stesso id", () => {
    const radice = creaRadiceFinta({ moduli: [] });
    manifesto(radice, "uno", "prova", [], "uno");
    manifesto(radice, "due", "prova", [], "due");
    expect(() => risolviModuli(trovaManifesti(radice), ["prova"])).toThrow("due moduli hanno lo stesso id «prova»");
  });

  it("rifiuta due moduli con la stessa sezione", () => {
    const radice = creaRadiceFinta({ moduli: [] });
    manifesto(radice, "a", "a", [], "prova");
    manifesto(radice, "b", "b", [], "prova");
    expect(() => risolviModuli(trovaManifesti(radice), ["a"])).toThrow("due moduli hanno la stessa sezione «prova»");
  });
});
