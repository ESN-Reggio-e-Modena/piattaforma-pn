// Mini-repo finto per i test del generatore: non tocca il disco del progetto, vive in una cartella temporanea.
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const MODULO_PROVA = {
  "modulo.yaml": `id: prova
nome: Modulo di prova
descrizione: Un modulo finto per i test del generatore.
categoria: esempio-2026
sezioneArea:
  id: prova
  componente: app/Sezione.astro
  ordine: 900
  gruppi: [partecipante, oc, fee]
richiedeGruppi: [partecipante]
schedaPannello:
  nome: Prova
  ruoli: [dev]
collezioni: [prova]
campiProfilo:
  - campo: nome
    regola: sempre
ruoli: []
interruttori:
  - campo: prova
    etichetta: Prova
    chi: a tutti
linkLive:
  - campo: provaUrl
    etichetta: Prova
    predefinito: https://example.com
fontiDrive:
  - id: prova
    parser: leggiProva
    scrittura: scriviProva
testi:
  - chiave: prova-titolo
    it: Prova
    en: Test
opzioni:
  colore: blu
indici:
  - collectionGroup: prova
headerHosting:
  - source: /prova
dipendenzeNpm: [prova]
functions:
  indice: index
regole:
  firestore: regole/firestore.rules
`,
  "app/Sezione.astro": `<section><h2>Modulo di prova</h2><p>Contenuto finto.</p></section>
`,
  "functions/index.ts": `import { onCall } from "firebase-functions/v2/https";
import { richiediIscritto } from "../../lib/permessi.js";

export const provaCiaoGestore = (req: Parameters<typeof richiediIscritto>[0]) => {
  richiediIscritto(req);
  return { ok: true, messaggio: "ciao dal modulo prova" };
};

export const provaCiao = onCall({ region: "europe-west1", cors: true, invoker: "public" }, provaCiaoGestore);
`,
  "regole/firestore.rules": `match /prova/{id} {
  allow read: if iscritto();
  allow write: if false;
}
`,
  "testi.yaml": `prova-titolo:
  it: Modulo di prova
  en: Test module
`,
  "test/functions/prova.test.ts": `import { describe, expect, it } from "vitest";
describe("modulo prova", () => { it("esiste", () => expect(true).toBe(true)); });
`,
  "test/regole/prova.test.ts": `import { describe, expect, it } from "vitest";
describe("regole del modulo prova", () => { it("esiste", () => expect(true).toBe(true)); });
`,
};

/** Crea una mini-repo in una cartella temporanea e restituisce il percorso. */
export const creaRadiceFinta = (opzioni: { moduli?: string[] } = {}): string => {
  const radice = mkdtempSync(join(tmpdir(), "pn-genera-"));
  const moduli = opzioni.moduli ?? ["prova"];
  const scrivi = (rel: string, contenuto: string) => {
    const file = join(radice, rel);
    mkdirSync(join(file, ".."), { recursive: true });
    writeFileSync(file, contenuto);
  };

  scrivi("functions/src/index.ts", `// punto d'ingresso finto
export {};
`);
  scrivi("functions/package.json", JSON.stringify({ name: "functions", private: true, type: "module" }, null, 2));
  scrivi("functions/package-lock.json", JSON.stringify({ name: "functions", lockfileVersion: 3, requires: true, packages: {} }, null, 2));
  scrivi("functions/tsconfig.json", JSON.stringify({ compilerOptions: { strict: true, module: "NodeNext", moduleResolution: "NodeNext" }, include: ["src"] }, null, 2));
  scrivi("functions/vitest.config.ts", "export default {};\n");
  scrivi("functions/vitest.veloce.config.ts", "export default {};\n");
  scrivi("functions/.env.demo-pn", "PROGETTO=demo-pn\n");
  mkdirSync(join(radice, "functions/node_modules"), { recursive: true });
  mkdirSync(join(radice, "functions/test"), { recursive: true });
  mkdirSync(join(radice, "functions/src/lib"), { recursive: true });

  scrivi("firebase/firestore.rules", `rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    // @@MODULI@@
    match /{document=**} { allow read, write: if false; }
  }
}
`);
  scrivi(
    "firebase.json",
    JSON.stringify(
      {
        hosting: { public: "app/dist", headers: [] },
        firestore: { rules: "generato/firestore.rules", indexes: "generato/firestore.indexes.json" },
        storage: { rules: "generato/storage.rules" },
        functions: [{ source: "generato/functions" }],
        emulators: {},
      },
      null,
      2,
    ),
  );
  scrivi("firebase/firestore.indexes.json", JSON.stringify({ indexes: [{ collectionGroup: "avvisi" }], fieldOverrides: [] }, null, 2));
  scrivi("firebase/storage.rules", `rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    // @@MODULI@@
    match /{all=**} { allow read, write: if false; }
  }
}
`);

  for (const id of moduli) {
    if (id === "prova") {
      for (const [rel, contenuto] of Object.entries(MODULO_PROVA)) scrivi(`moduli/prova/${rel}`, contenuto);
    }
  }

  scrivi("edizione/edizione.yaml", `nome: IV Piattaforma Nazionale
sigla: PN
anno: 2026
citta: [Città di prova]
inizio: 2026-12-11
fine: 2026-12-13
fuso: Europe/Rome
dominio: pn.example.org
lingue: [it, en]
email: organizzazione@example.org
`);
  scrivi("edizione/firebase.yaml", `progetto: demo-pn
regione: europe-west1
bucket: demo-pn.appspot.com
`);
  scrivi("edizione/gruppi.yaml", `gruppi:
  - id: partecipante
    nome: { it: Partecipanti, en: Participants }
    colore: blu
    categorie: [DELEGATO DI SEZIONE]
  - id: oc
    nome: { it: OC e Staff, en: OC and Staff }
    colore: rosso
    categorie: [ORGANISING COMMITTEE]
  - id: fee
    nome: { it: Fee Feste, en: Fee Feste }
    colore: giallo
    categorie: [FEE FESTE]
`);
  scrivi("edizione/sito.yaml", `blocchi: [hero, programma]
`);
  scrivi("edizione/import.yaml", `colonne:
  email: [email]
  nome: [nome]
  cognome: [cognome]
  sezione: [sezione]
  categoria: [categoria]
  intolleranze: [intolleranze]
  hotel: [hotel]
  camera: [camera]
  compagni: [compagni]
  pre: [pre]
  post: [post]
  pack: [pack]
  off: [off]
`);
  scrivi("edizione/registro.yaml", `aree:
  - { id: partecipante, nome: Partecipanti }
  - { id: oc, nome: OC }
  - { id: fee, nome: Fee }
sezioni:
  - { id: base, etichetta: Base, gruppi: [partecipante, oc, fee] }
interruttori: []
linkDocumenti: []
ruoliPannello: [comunicazione]
sezioniAvviso: [base]
`);

  const elenco = ["moduli:"];
  for (const id of moduli) elenco.push(`  ${id}:`, "    acceso: true");
  if (moduli.length === 0) elenco.push("  {}");
  scrivi("edizione/moduli.yaml", elenco.join("\n") + "\n");

  return radice;
};

/** Scrive un manifesto minimo in moduli/<cartella>/modulo.yaml. */
export const scriviManifesto = (radice: string, cartella: string, testo: string): void => {
  const file = join(radice, "moduli", cartella, "modulo.yaml");
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, testo);
};
