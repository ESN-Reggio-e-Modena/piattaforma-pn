import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { cercaInTesto, controllaEdizione, esito, testoResiduo, type Contesto } from "../lib/residui.js";

const ctx: Contesto = { domini: ["pn.miaesn.it", "miaesn.it"] };

const tipi = (testo: string, file = "edizione/x.yaml") => cercaInTesto(file, testo, ctx).map((t) => t.tipo);

describe("cacciatore di residui: una riga alla volta", () => {
  it("segnala i segnaposto scritti in maiuscolo, non le frasi normali", () => {
    expect(tipi("telefono: DA FORNIRE")).toEqual(["segnaposto"]);
    expect(tipi("nome: DA COMPILARE")).toEqual(["segnaposto"]);
    expect(tipi("Modulo da compilare entro venerdì")).toEqual([]);
  });

  it("segnala le parole del 2026 solo come parola intera", () => {
    expect(tipi("Benvenuti a Modena!")).toEqual(["parola-2026"]);
    expect(tipi("BENVENUTI A MODENA")).toEqual(["parola-2026"]);
    expect(tipi("la IV PN del 2026")).toEqual(["parola-2026"]);
    expect(tipi("Un aMoRe di PN")).toEqual(["parola-2026"]);
    expect(tipi("Il progetto pn-2026-prod")).toEqual(["parola-2026"]);
    expect(tipi("moderna, 12026, premoreno, version 0.2026, more info")).toEqual([]);
  });

  it("segnala i telefoni, anche fissi e con i trattini, ma non un numero qualunque", () => {
    expect(tipi("chiama +39 333 1234567")).toEqual(["contatto"]);
    expect(tipi("chiama +39-333-1234567")).toEqual(["contatto"]);
    expect(tipi("chiama 333 123 4567")).toEqual(["contatto"]);
    expect(tipi("segreteria 059 1234567")).toEqual(["contatto"]);
    expect(tipi("const MAX = 3145728000;")).toEqual([]);
  });

  it("segnala le email di altri, non quelle dell'edizione (sottodomini compresi)", () => {
    expect(tipi("scrivi a mario@gmail.com")).toEqual(["contatto"]);
    expect(tipi("scrivi a info@miaesn.it o a info@pn.miaesn.it")).toEqual([]);
  });

  it("segnala i link a servizi esterni, nelle forme più comuni", () => {
    for (const url of [
      "https://www.canva.com/design/DAF123abc/view",
      "https://docs.google.com/forms/d/e/1FAIpQLSfs1lYDjSRT3Sj/viewform",
      "https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOp/edit",
      "https://docs.google.com/spreadsheets/d/e/2PACX-1vAbCdEfGhIjKl/pubhtml",
      "https://drive.google.com/drive/u/0/folders/1AbCdEfGhIjKlMnOp",
      "https://drive.google.com/file/u/0/d/1AbCdEfGhIjKlMnOp/view",
      "https://drive.google.com/uc?id=1AbCdEfGhIjKlMnOp",
    ]) {
      expect(tipi(url), url).toEqual(["link"]);
    }
    expect(tipi("vedi https://pn.miaesn.it/area")).toEqual([]);
  });

  it("non confonde i segnaposto di esempio con dati veri", () => {
    expect(tipi("https://example.org/modulo-off")).toEqual([]);
    expect(tipi("placeholder=\"https://docs.google.com/spreadsheets/d/…\"")).toEqual([]);
    expect(tipi("a@example.com e placeholder=\"nome@esempio.it\" e logo@2x.png")).toEqual([]);
    expect(tipi("categoria: esempio-2026")).toEqual([]);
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

  it("una riga lunghissima senza chiocciole non rallenta", () => {
    const inizio = Date.now();
    cercaInTesto("a.js", "x".repeat(200_000), ctx);
    expect(Date.now() - inizio).toBeLessThan(1000);
  });
});

const scrivi = (radice: string, file: string, testo: string) => {
  const p = join(radice, file);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, testo);
};

const MODULI_SIGLE = "moduli:\n  sigle:\n    acceso: true\n";

const progetto = (edizione: string, moduliYaml = MODULI_SIGLE) => {
  const radice = mkdtempSync(join(tmpdir(), "residui-"));
  scrivi(radice, "edizione/edizione.yaml", edizione);
  scrivi(radice, "edizione/moduli.yaml", moduliYaml);
  scrivi(radice, "edizione/firebase.yaml", "progetto: pn-mia\nregione: europe-west1\nbucket: pn-mia.appspot.com\n");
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
    const radice = progetto(EDIZIONE_MIA);
    scrivi(radice, "comunicazione/contenuti/home.yaml", "titolo:\n  it: Benvenuti a Bologna\n");
    expect(controllaEdizione(radice)).toEqual([]);
  });

  it("segnala i valori d'esempio rimasti in edizione/", () => {
    const radice = progetto(
      EDIZIONE_MIA.replace("Bologna", "La tua città").replace("pn.miaesn.it", "pn.example.org").replace("oc@miaesn.it", "organizzazione@example.org"),
    );
    const t = controllaEdizione(radice).filter((x) => x.tipo === "valore-esempio");
    expect(t.map((x) => x.dettaglio).sort()).toEqual(["città", "dominio", "email"]);
  });

  it("segnala «La tua città» anche scritta come testo e non come elenco", () => {
    const radice = progetto(EDIZIONE_MIA.replace("[Bologna]", "La tua città"));
    expect(controllaEdizione(radice).map((x) => x.dettaglio)).toEqual(["città"]);
  });

  it("segnala il progetto Firebase di prova", () => {
    const radice = progetto(EDIZIONE_MIA);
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

  it("non guarda i file di test, nemmeno dentro app/src", () => {
    const radice = progetto(EDIZIONE_MIA);
    scrivi(radice, "app/src/lib/x.test.ts", "// Modena 2026\n");
    scrivi(radice, "app/src/lib/__tests__/y.ts", "// Modena 2026\n");
    scrivi(radice, "app/src/lib/z.ts", "// Modena 2026\n");
    expect(controllaEdizione(radice).map((x) => x.file)).toEqual(["app/src/lib/z.ts"]);
  });

  it("non si ferma su un collegamento simbolico rotto", () => {
    const radice = progetto(EDIZIONE_MIA);
    mkdirSync(join(radice, "app/src"), { recursive: true });
    symlinkSync(join(radice, "non-esiste"), join(radice, "app/src/rotto.ts"));
    expect(controllaEdizione(radice)).toEqual([]);
  });

  describe("testi di area.yaml", () => {
    const area = (testo: string, citata = "usata") => {
      const radice = progetto(EDIZIONE_MIA);
      scrivi(radice, "comunicazione/contenuti/area.yaml", testo);
      scrivi(radice, "app/src/x.ts", `t("area.yaml", "${citata}");\n`);
      return controllaEdizione(radice).filter((x) => x.file.endsWith("area.yaml")).map((x) => x.riga);
    };

    it("conta solo chi appartiene a chiavi citate dal codice", () => {
      expect(area("usata:\n  it: Modena\ninutile:\n  it: Modena\n")).toEqual([2]);
    });

    it("riconosce la chiave anche con elenchi a colonna 0 e chiavi tra virgolette", () => {
      expect(area("usata:\n- it: Modena\n")).toEqual([2]);
      expect(area('"a: b":\n  it: Modena\n', "a: b")).toEqual([2]);
    });

    it("se il file è vuoto o rotto non si ferma e controlla tutte le righe", () => {
      expect(area("# solo un commento\n")).toEqual([]);
      expect(area("usata: [\n  Modena\n")).toEqual([2]);
    });
  });

  describe("file di configurazione rotti o mancanti", () => {
    it("dice chiaro che edizione.yaml manca, invece di «nessun residuo»", () => {
      const radice = mkdtempSync(join(tmpdir(), "residui-vuota-"));
      expect(() => controllaEdizione(radice)).toThrow(/edizione\/edizione\.yaml: il file non esiste/);
    });

    it("dice chiaro che un YAML non è valido", () => {
      expect(() => controllaEdizione(progetto("nome: [rotto"))).toThrow(/edizione\.yaml: il file non è YAML valido/);
      expect(() => controllaEdizione(progetto(EDIZIONE_MIA, "moduli: [rotto"))).toThrow(/moduli\.yaml/);
    });
  });

  it("l'esito vale 0 senza residui e 1 con un residuo bloccante", () => {
    const t = { tipo: "segnaposto", file: "a", riga: 1, frammento: "x" } as const;
    expect(esito([])).toBe(0);
    expect(esito([t])).toBe(1);
  });
});
