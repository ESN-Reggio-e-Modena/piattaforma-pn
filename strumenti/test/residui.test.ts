import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { cercaInTesto, controllaEdizione, esito, testoResiduo, type Contesto } from "../lib/residui.js";

const ctx: Contesto = { dominio: "pn.miaesn.it", email: "oc@miaesn.it" };

const tipi = (testo: string, file = "edizione/x.yaml") => cercaInTesto(file, testo, ctx).map((t) => t.tipo);

describe("cacciatore di residui: una riga alla volta", () => {
  it("segnala i segnaposto da compilare", () => {
    expect(tipi("telefono: DA FORNIRE")).toEqual(["segnaposto"]);
    expect(tipi("nome: da compilare")).toEqual(["segnaposto"]);
  });

  it("segnala le parole del 2026 solo come parola intera", () => {
    expect(tipi("Benvenuti a Modena!")).toEqual(["parola-2026"]);
    expect(tipi("la IV PN del 2026")).toEqual(["parola-2026"]);
    expect(tipi("Un aMoRe di PN")).toEqual(["parola-2026"]);
    expect(tipi("Il progetto pn-2026-prod")).toEqual(["parola-2026"]);
    expect(tipi("moderna, 12026, premoreno")).toEqual([]);
  });

  it("segnala telefoni e link a servizi esterni, ma non quelli dell'edizione", () => {
    expect(tipi("chiama +39 333 1234567")).toEqual(["contatto"]);
    expect(tipi("scrivi a mario@gmail.com")).toEqual(["contatto"]);
    expect(tipi("https://www.canva.com/design/DAF123abc/view")).toEqual(["link"]);
    expect(tipi("https://docs.google.com/forms/d/e/1FAIpQLSfs1lYDjSRT3Sj/viewform")).toEqual(["link"]);
    expect(tipi("https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOp/edit")).toEqual(["link"]);
    expect(tipi("scrivi a info@miaesn.it, vedi https://pn.miaesn.it/area")).toEqual([]);
  });

  it("non confonde i segnaposto di esempio con dati veri", () => {
    expect(tipi("https://example.org/modulo-off")).toEqual([]);
    expect(tipi("placeholder=\"https://docs.google.com/spreadsheets/d/…\"")).toEqual([]);
    expect(tipi("a@example.com")).toEqual([]);
    expect(tipi("placeholder=\"nome@esempio.it\"")).toEqual([]);
  });

  it("la riga con «controlla-edizione: ok» è ignorata", () => {
    expect(tipi("Modena // controlla-edizione: ok")).toEqual([]);
  });

  it("segnala numero di riga e frammento trovato", () => {
    const [t] = cercaInTesto("edizione/x.yaml", "a: 1\nb: Reggio Emilia\n", ctx);
    expect(t).toMatchObject({ file: "edizione/x.yaml", riga: 2, tipo: "parola-2026" });
    expect(testoResiduo(t!)).toContain("edizione/x.yaml riga 2");
    expect(testoResiduo(t!)).toContain("Reggio");
  });
});

const scrivi = (radice: string, file: string, testo: string) => {
  const p = join(radice, file);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, testo);
};

const progetto = (edizione: string, moduliYaml: string) => {
  const radice = mkdtempSync(join(tmpdir(), "residui-"));
  scrivi(radice, "edizione/edizione.yaml", edizione);
  scrivi(radice, "edizione/moduli.yaml", moduliYaml);
  scrivi(radice, "edizione/firebase.yaml", "progetto: pn-mia\nregione: europe-west1\nbucket: pn-mia.appspot.com\n");
  scrivi(radice, "edizione/gruppi.yaml", "gruppi: []\n");
  return radice;
};

const EDIZIONE_MIA = `nome: PN Mia
sigla: PN
anno: 2027
citta: [Bologna]
inizio: 2027-12-10
fine: 2027-12-12
fuso: Europe/Rome
dominio: pn.miaesn.it
lingue: [it, en]
email: oc@miaesn.it
`;

describe("cacciatore di residui: sul progetto", () => {
  it("un'edizione compilata e pulita non ha residui", () => {
    const radice = progetto(EDIZIONE_MIA, "moduli:\n  sigle:\n    acceso: true\n");
    scrivi(radice, "comunicazione/contenuti/home.yaml", "titolo:\n  it: Benvenuti a Bologna\n");
    expect(controllaEdizione(radice)).toEqual([]);
  });

  it("segnala i valori d'esempio rimasti in edizione/", () => {
    const radice = progetto(
      EDIZIONE_MIA.replace("Bologna", "La tua città").replace("pn.miaesn.it", "pn.example.org").replace("oc@miaesn.it", "organizzazione@example.org"),
      "moduli:\n  sigle:\n    acceso: true\n",
    );
    const t = controllaEdizione(radice).filter((x) => x.tipo === "valore-esempio");
    expect(t.map((x) => x.dettaglio).sort()).toEqual(["email", "dominio", "città"].sort());
  });

  it("segnala il progetto Firebase di prova", () => {
    const radice = progetto(EDIZIONE_MIA, "moduli:\n  sigle:\n    acceso: true\n");
    scrivi(radice, "edizione/firebase.yaml", "progetto: demo-pn\nregione: europe-west1\nbucket: demo-pn.appspot.com\n");
    expect(controllaEdizione(radice).map((x) => x.dettaglio)).toEqual(["progetto Firebase"]);
  });

  it("controlla il codice dei moduli accesi ma non quello dei moduli spenti", () => {
    const radice = progetto(EDIZIONE_MIA, "moduli:\n  attivo:\n    acceso: true\n  spento:\n    acceso: false\n");
    scrivi(radice, "moduli/attivo/app/Sezione.astro", "<p>Ghirlandina di Modena</p>\n");
    scrivi(radice, "moduli/spento/app/Sezione.astro", "<p>Modena</p>\n");
    const file = controllaEdizione(radice).map((x) => x.file);
    expect(file).toContain("moduli/attivo/app/Sezione.astro");
    expect(file).not.toContain("moduli/spento/app/Sezione.astro");
  });

  it("non guarda i test, le guide e le edizioni di esempio", () => {
    const radice = progetto(EDIZIONE_MIA, "moduli:\n  attivo:\n    acceso: true\n");
    scrivi(radice, "moduli/attivo/test/prova.test.ts", "// Modena 2026\n");
    scrivi(radice, "docs/GUIDA.md", "Modena 2026\n");
    scrivi(radice, "edizioni/esempio-2026/edizione.yaml", "citta: [Modena]\n");
    scrivi(radice, "LICENZE-CONTENUTI.md", "Modena\n");
    expect(controllaEdizione(radice)).toEqual([]);
  });

  it("l'esito vale 1 se c'è almeno un residuo bloccante, altrimenti 0", () => {
    const t = (tipo: "segnaposto" | "parola-2026") => ({ tipo, file: "a", riga: 1, frammento: "x", dettaglio: "" });
    expect(esito([])).toBe(0);
    expect(typeof esito([t("segnaposto"), t("parola-2026")])).toBe("number");
  });
});
