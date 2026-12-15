import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { leggiEdizione } from "../genera/edizione.js";
import {
  CAMPI,
  controllaCampo,
  istruzioni,
  proponi,
  risposteDaArgomenti,
  scriviEdizione,
  type Risposte,
} from "../lib/nuovaEdizione.js";

const BUONE: Risposte = {
  nome: "Piattaforma Nazionale Bologna",
  sigla: "PN",
  anno: "2027",
  citta: "Bologna, Reggio Emilia",
  inizio: "2027-12-10",
  fine: "2027-12-12",
  fuso: "Europe/Rome",
  dominio: "pn.miaesn.it",
  email: "organizzazione@miaesn.it",
  progetto: "pn-bologna-2027",
  regione: "europe-west1",
  bucket: "pn-bologna-2027.firebasestorage.app",
};

describe("nuova-edizione: controllo di ogni risposta", () => {
  it("accetta le risposte buone", () => {
    for (const campo of CAMPI) expect(controllaCampo(campo, BUONE[campo], BUONE), campo).toBeNull();
  });

  it("spiega in italiano cosa non va", () => {
    expect(controllaCampo("nome", "  ", BUONE)).toMatch(/nome/);
    expect(controllaCampo("anno", "27", BUONE)).toMatch(/anno/);
    expect(controllaCampo("anno", "2028", BUONE)).toMatch(/quello dell'inizio \(2027\)/);
    expect(controllaCampo("citta", " , ", BUONE)).toMatch(/città/);
    expect(controllaCampo("inizio", "10/12/2027", BUONE)).toMatch(/AAAA-MM-GG/);
    expect(controllaCampo("inizio", "2027-02-30", BUONE)).toMatch(/AAAA-MM-GG/);
    expect(controllaCampo("fine", "2027-12-09", BUONE)).toMatch(/dopo l'inizio|prima dell'inizio/);
    expect(controllaCampo("fuso", "Roma", BUONE)).toMatch(/Europe\/Rome/);
    expect(controllaCampo("dominio", "https://pn.miaesn.it", BUONE)).toMatch(/dominio/);
    expect(controllaCampo("email", "organizzazione", BUONE)).toMatch(/email/);
    expect(controllaCampo("regione", "Italia", BUONE)).toMatch(/europe-west1/);
  });

  it("rifiuta i progetti Firebase che non possono funzionare", () => {
    expect(controllaCampo("progetto", "demo-pn", BUONE)).toMatch(/demo/);
    expect(controllaCampo("progetto", "PN Bologna", BUONE)).toMatch(/minuscole/);
    expect(controllaCampo("progetto", "pn", BUONE)).toMatch(/6/);
    expect(controllaCampo("progetto", "pn-bologna-", BUONE)).toMatch(/trattino/);
  });

  it("rifiuta di tenere i valori d'esempio del modello", () => {
    expect(controllaCampo("dominio", "pn.example.org", BUONE)).toMatch(/esempio/);
    expect(controllaCampo("email", "organizzazione@example.org", BUONE)).toMatch(/esempio/);
    expect(controllaCampo("citta", "La tua città", BUONE)).toMatch(/esempio/);
  });
});

describe("nuova-edizione: valori proposti", () => {
  it("ricava anno, fine, progetto e bucket da ciò che è già stato risposto", () => {
    expect(proponi("anno", { inizio: "2027-12-10" })).toBe("2027");
    expect(proponi("fine", { inizio: "2027-12-10" })).toBe("2027-12-12");
    expect(proponi("progetto", { sigla: "PN", anno: "2027" })).toBe("pn-2027");
    expect(proponi("bucket", { progetto: "pn-2027" })).toBe("pn-2027.firebasestorage.app");
    expect(proponi("fuso", {})).toBe("Europe/Rome");
    expect(proponi("regione", {})).toBe("europe-west1");
    expect(proponi("nome", {})).toBeUndefined();
  });

  it("la sigla con spazi o accenti dà comunque un progetto valido", () => {
    const p = proponi("progetto", { sigla: "P.N. Così", anno: "2027" })!;
    expect(controllaCampo("progetto", p, BUONE)).toBeNull();
  });
});

describe("nuova-edizione: argomenti da terminale", () => {
  it("legge --campo=valore e --campo valore, e dice quali sono sconosciuti", () => {
    const { risposte, conferma, sconosciuti } = risposteDaArgomenti(["--nome=PN Bo", "--sigla", "PN", "--conferma", "--colore=blu"]);
    expect(risposte).toEqual({ nome: "PN Bo", sigla: "PN" });
    expect(conferma).toBe(true);
    expect(sconosciuti).toEqual(["--colore"]);
  });
});

/** Una cartella di progetto finta, con gli altri file di edizione/ già presenti. */
const progetto = () => {
  const radice = mkdtempSync(join(tmpdir(), "nuova-ed-"));
  mkdirSync(join(radice, "edizione"));
  for (const f of ["gruppi.yaml", "sito.yaml", "moduli.yaml"]) cpSync(fileURLToPath(new URL(`../../edizione/${f}`, import.meta.url)), join(radice, "edizione", f));
  writeFileSync(join(radice, "edizione", "edizione.yaml"), "nome: vecchio\n");
  writeFileSync(join(radice, "edizione", "firebase.yaml"), "progetto: demo-pn\n");
  return radice;
};

describe("nuova-edizione: scrittura", () => {
  it("scrive edizione.yaml, firebase.yaml e .firebaserc, e il progetto si legge come edizione valida", () => {
    const radice = progetto();
    scriviEdizione(radice, BUONE);
    const { edizione, firebase } = leggiEdizione(radice);
    expect(edizione).toMatchObject({
      nome: "Piattaforma Nazionale Bologna",
      sigla: "PN",
      anno: 2027,
      citta: ["Bologna", "Reggio Emilia"],
      inizio: "2027-12-10",
      fine: "2027-12-12",
      fuso: "Europe/Rome",
      dominio: "pn.miaesn.it",
      email: "organizzazione@miaesn.it",
    });
    expect(edizione.lingue).toEqual(["it", "en"]);
    expect(firebase).toEqual({ progetto: "pn-bologna-2027", regione: "europe-west1", bucket: "pn-bologna-2027.firebasestorage.app" });
    expect(JSON.parse(readFileSync(join(radice, ".firebaserc"), "utf8"))).toEqual({ projects: { default: "pn-bologna-2027" } });
  });

  it("tiene giuste anche le città o i nomi con caratteri speciali", () => {
    const radice = progetto();
    scriviEdizione(radice, { ...BUONE, nome: "PN: «La grande»", citta: "Forlì-Cesena, L'Aquila" });
    const { edizione } = leggiEdizione(radice);
    expect(edizione.nome).toBe("PN: «La grande»");
    expect(edizione.citta).toEqual(["Forlì-Cesena", "L'Aquila"]);
  });

  it("non tocca gli altri file di edizione/", () => {
    const radice = progetto();
    const prima = readFileSync(join(radice, "edizione", "moduli.yaml"), "utf8");
    scriviEdizione(radice, BUONE);
    expect(readFileSync(join(radice, "edizione", "moduli.yaml"), "utf8")).toBe(prima);
  });

  it("rifiuta risposte sbagliate senza scrivere niente", () => {
    const radice = progetto();
    expect(() => scriviEdizione(radice, { ...BUONE, inizio: "domani" })).toThrow(/AAAA-MM-GG/);
    expect(readFileSync(join(radice, "edizione", "edizione.yaml"), "utf8")).toBe("nome: vecchio\n");
    expect(existsSync(join(radice, ".firebaserc"))).toBe(false);
  });
});

describe("nuova-edizione: cosa fare dopo", () => {
  it("elenca i passi con i valori scelti", () => {
    const testo = istruzioni(BUONE);
    expect(testo).toContain("pn-bologna-2027");
    expect(testo).toContain("europe-west1");
    expect(testo).toContain("npm run controlla-edizione");
    expect(testo).toContain("npm run genera");
  });
});
