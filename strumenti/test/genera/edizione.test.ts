import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { leggiEdizione, scriviEdizioneGenerata } from "../../genera/edizione.js";
import { creaRadiceFinta } from "./fixture.js";

const file = (radice: string, nome: string) => join(radice, "edizione", nome);
const cambia = (radice: string, nome: string, da: string, a: string) => {
  const percorso = file(radice, nome);
  writeFileSync(percorso, readFileSync(percorso, "utf8").replace(da, a));
};

describe("edizione", () => {
  it("legge l'edizione di prova", () => {
    const dati = leggiEdizione(creaRadiceFinta());
    expect(dati.edizione.anno).toBe(2026);
    expect(dati.edizione.fuso).toBe("Europe/Rome");
    expect(dati.gruppi).toHaveLength(3);
    expect(dati.firebase.progetto).toBe("demo-pn");
  });

  it("segnala il nome mancante", () => {
    const radice = creaRadiceFinta();
    cambia(radice, "edizione.yaml", "nome: IV Piattaforma Nazionale\n", "");
    expect(() => leggiEdizione(radice)).toThrow("edizione/edizione.yaml: manca il nome");
  });

  it("rifiuta una data che non esiste", () => {
    const radice = creaRadiceFinta();
    cambia(radice, "edizione.yaml", "inizio: 2026-12-11", "inizio: 2026-12-32");
    expect(() => leggiEdizione(radice)).toThrow("la data deve essere nel formato AAAA-MM-GG");
  });

  it("rifiuta un fuso non IANA", () => {
    const radice = creaRadiceFinta();
    cambia(radice, "edizione.yaml", "fuso: Europe/Rome", "fuso: Europa/Roma");
    expect(() => leggiEdizione(radice)).toThrow("il fuso deve essere un nome IANA, per esempio Europe/Rome");
  });

  it("rifiuta due gruppi con lo stesso id", () => {
    const radice = creaRadiceFinta();
    writeFileSync(
      file(radice, "gruppi.yaml"),
      `gruppi:
  - id: oc
    nome: { it: OC, en: OC }
    colore: rosso
    categorie: [OC]
  - id: oc
    nome: { it: Altro OC, en: Other OC }
    colore: rosso
    categorie: [STAFF]
`,
    );
    expect(() => leggiEdizione(radice)).toThrow("edizione/gruppi.yaml: due gruppi hanno lo stesso id «oc»");
  });

  it("rifiuta un campo sconosciuto", () => {
    const radice = creaRadiceFinta();
    cambia(radice, "edizione.yaml", "lingue: [it, en]", "lingue: [it, en]\nqualcosa: 1");
    expect(() => leggiEdizione(radice)).toThrow();
  });

  it("scrive le costanti generate per app e Functions", () => {
    const radice = creaRadiceFinta();
    const uscita = join(radice, "generato", "edizione.generata.ts");
    mkdirSync(join(radice, "generato"), { recursive: true });
    scriviEdizioneGenerata({ radice, uscita });
    const testo = readFileSync(uscita, "utf8");
    expect(testo).toContain("export const EDIZIONE");
    expect(testo).toContain("export const GRUPPI_EDIZIONE");
    expect(testo).toContain('"fuso": "Europe/Rome"');
  });
});
