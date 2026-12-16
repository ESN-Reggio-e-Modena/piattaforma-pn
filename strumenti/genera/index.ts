// Comando «genera»: legge edizione/moduli.yaml e i manifesti, poi ricompone generato/.
// Tutto viene validato PRIMA di cancellare, così un errore non lascia un generato/ a metà.
import "../lib/aiuto.mjs";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { leggiEdizione, scriviEdizioneGenerata } from "./edizione.js";
import { componiFirebase, scriviFirebase } from "./firebase.js";
import { componiGruppi, scriviGruppi } from "./gruppi.js";
import { componiImport } from "./importa.js";
import { componiSito } from "./sito.js";
import { componiClienti } from "./clienti.js";
import { assemblaFunctions, controllaFonti } from "./functions.js";
import { leggiManifesto, trovaManifesti, type Manifesto } from "./manifesto.js";
import { leggiModuliAccesi, risolviModuli } from "./moduli.js";
import { componiRegistro, scriviRegistroApp } from "./registro.js";
import { componiRegole, type FrammentoRegole } from "./regole.js";
import { unisciTesti } from "./testi.js";

export type OpzioniGenera = { radice?: string; acceso?: string[] | "tutti" | "nessuno" };
export type EsitoGenera = { acceso: string[] };

const regolaModulo = (radice: string, modulo: Manifesto, tipo: "firestore" | "storage"): FrammentoRegole | null => {
  const file = modulo.regole?.[tipo];
  if (!file) return null;
  const percorso = join(modulo.cartella, file);
  if (!existsSync(percorso)) throw new Error(`${modulo.cartella}: manca il file ${file} del modulo «${modulo.id}»`);
  return { id: modulo.id, testo: readFileSync(percorso, "utf8") };
};

const controllaFunctions = (modulo: Manifesto): void => {
  if (!modulo.functions) return;
  const cartella = join(modulo.cartella, "functions");
  if (!existsSync(cartella)) {
    throw new Error(`${modulo.cartella}: il modulo «${modulo.id}» dichiara Functions ma manca la cartella functions/`);
  }
  if (!modulo.functions.indice) return;   // solo librerie: nessun file da esportare
  const indice = join(cartella, `${modulo.functions.indice}.ts`);
  if (!existsSync(indice)) {
    throw new Error(`${modulo.cartella}: manca ${modulo.functions.indice}.ts nel modulo «${modulo.id}»`);
  }
};

/** Ricompone generato/ e firebase/test/generati/ per i moduli accesi. */
export const genera = (o: OpzioniGenera = {}): EsitoGenera => {
  const radice = resolve(o.radice ?? process.cwd());
  const manifesti = trovaManifesti(radice);

  let accesi: string[];
  if (o.acceso === "tutti") accesi = manifesti.map((m) => m.id);
  else if (o.acceso === "nessuno") accesi = [];
  else if (Array.isArray(o.acceso)) accesi = o.acceso;
  else accesi = leggiModuliAccesi(join(radice, "edizione", "moduli.yaml"));

  const moduli = risolviModuli(manifesti, accesi);
  const datiEdizione = leggiEdizione(radice);
  const configFirebase = componiFirebase({ radice, moduli, edizione: datiEdizione.firebase });
  const registro = componiRegistro(radice, moduli);
  const gruppiGenerati = componiGruppi(radice);
  const importGenerato = componiImport(radice);
  const sitoGenerato = componiSito(radice);
  const clientiGenerati = componiClienti(moduli);

  const firestoreSorgente = readFileSync(join(radice, "firebase", "firestore.rules"), "utf8");
  const storageSorgente = readFileSync(join(radice, "firebase", "storage.rules"), "utf8");
  const firestore = componiRegole(
    firestoreSorgente,
    moduli.map((m) => regolaModulo(radice, m, "firestore")).filter((f): f is FrammentoRegole => f !== null),
  );
  const storage = componiRegole(
    storageSorgente,
    moduli.map((m) => regolaModulo(radice, m, "storage")).filter((f): f is FrammentoRegole => f !== null),
  );
  for (const modulo of moduli) controllaFunctions(modulo);
  controllaFonti(moduli);

  const generato = join(radice, "generato");
  const generatiTest = join(radice, "firebase", "test", "generati");
  rmSync(generato, { recursive: true, force: true });
  rmSync(generatiTest, { recursive: true, force: true });
  mkdirSync(generato, { recursive: true });

  writeFileSync(join(generato, "firestore.rules"), firestore);
  writeFileSync(join(generato, "storage.rules"), storage);
  scriviEdizioneGenerata({ radice, uscita: join(generato, "edizione.generata.ts") });
  scriviFirebase({ config: configFirebase, uscita: generato });
  scriviGruppi({ contenuto: gruppiGenerati, cartella: generato });
  writeFileSync(join(generato, "import.generato.ts"), importGenerato);
  writeFileSync(join(generato, "sito.generato.ts"), sitoGenerato);
  writeFileSync(join(generato, "moduli-clienti.generati.ts"), clientiGenerati);
  writeFileSync(join(radice, "functions", "src", "lib", "import.generato.ts"), importGenerato);
  // Anche la cartella functions/ della radice (che gli strumenti da terminale importano) ha bisogno delle costanti dell'edizione.
  cpSync(join(generato, "edizione.generata.ts"), join(radice, "functions", "src", "lib", "edizione.generata.ts"));
  assemblaFunctions({ radice, moduli, uscita: join(generato, "functions") });
  cpSync(join(generato, "edizione.generata.ts"), join(generato, "functions", "src", "lib", "edizione.generata.ts"));
  scriviRegistroApp({ registro, uscita: join(generato, "registro-app.mjs") });

  const sezioni = moduli
    .filter((m) => m.sezioneArea)
    .map((m) => ({ modulo: m.id, id: m.sezioneArea!.id }));
  const ids = moduli.map((m) => m.id);
  writeFileSync(join(generato, "elenco.json"), JSON.stringify({ acceso: ids, sezioni }, null, 2) + "\n");
  writeFileSync(
    join(generato, "moduli.generati.ts"),
    `// File generato da npm run genera: non modificare a mano.
export const MODULI_ACCESI = ${JSON.stringify(ids)} as const;
export const moduloAcceso = (id: string): boolean => (MODULI_ACCESI as readonly string[]).includes(id);
`,
  );

  try {
    unisciTesti({
      base: join(radice, "comunicazione", "contenuti"),
      edizione: join(radice, "edizione", "contenuti"),
      moduli,
      uscita: join(generato, "contenuti"),
    });
  } catch (e) {
    rmSync(generato, { recursive: true, force: true });
    throw e;
  }

  for (const modulo of moduli) {
    const da = join(modulo.cartella, "test", "regole");
    if (!existsSync(da)) continue;
    for (const file of readdirSync(da).filter((f) => f.endsWith(".test.ts"))) {
      mkdirSync(generatiTest, { recursive: true });
      cpSync(join(da, file), join(generatiTest, `${modulo.id}.test.ts`));
    }
  }

  console.log(ids.length ? `Moduli accesi: ${ids.join(", ")}` : "Moduli accesi: nessuno");
  return { acceso: ids };
};

const leggiArgomenti = (argomenti: string[]): OpzioniGenera => {
  const opzioni: OpzioniGenera = {};
  for (const argomento of argomenti) {
    if (argomento === "--nessuno") opzioni.acceso = "nessuno";
    else if (argomento === "--tutti") opzioni.acceso = "tutti";
    else if (argomento.startsWith("--acceso=")) {
      opzioni.acceso = argomento
        .slice("--acceso=".length)
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean);
    } else {
      throw new Error(`opzione sconosciuta: ${argomento}`);
    }
  }
  return opzioni;
};

const eseguitoDirettamente =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (eseguitoDirettamente) {
  try {
    genera(leggiArgomenti(process.argv.slice(2)));
  } catch (e) {
    console.error(`Errore: ${(e as Error).message}`);
    process.exitCode = 1;
  }
}
