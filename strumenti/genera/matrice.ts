// Matrice acceso/spento: per ogni combinazione genera, controlla i tipi, esegue i test veloci
// e costruisce il sito, poi verifica che le sezioni nell'area corrispondano ai moduli accesi.
import "../lib/aiuto.mjs";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { genera } from "./index.js";
import { trovaManifesti } from "./manifesto.js";

export type Combinazione = { nome: string; acceso: string[] };
export type Elenco = { acceso: string[]; sezioni: { modulo: string; id: string }[] };

/** Tutti, solo nucleo e, per ogni modulo, la combinazione senza quel modulo (senza duplicati). */
export const combinazioni = (moduli: string[]): Combinazione[] => {
  const soloNucleo: Combinazione = { nome: "solo-nucleo", acceso: [] };
  if (moduli.length === 0) return [soloNucleo];
  const risultato: Combinazione[] = [{ nome: "tutti", acceso: [...moduli] }, soloNucleo];
  for (const id of moduli) {
    const senza = moduli.filter((m) => m !== id);
    if (senza.length === 0) continue;
    risultato.push({ nome: `senza-${id}`, acceso: senza });
  }
  return risultato;
};

/** Confronta le sezioni attese (elenco generato) con quelle davvero presenti in app/dist/area.html. */
export const verificaDist = (elenco: Elenco, tutteLeSezioni: string[], html: string): string[] => {
  const accesi = new Set(elenco.acceso);
  const sezioniAccese = new Map(elenco.sezioni.map((s) => [s.id, s.modulo]));
  const errori: string[] = [];
  for (const [id, modulo] of sezioniAccese) {
    if (!accesi.has(modulo)) continue;
    if (!html.includes(`data-sezione="${id}"`)) {
      errori.push(`la sezione «${id}» manca nell'area ma il modulo è acceso`);
    }
  }
  for (const id of tutteLeSezioni) {
    if (sezioniAccese.has(id)) continue;
    if (html.includes(`data-sezione="${id}"`)) {
      errori.push(`la sezione «${id}» c'è nell'area ma il modulo è spento`);
    }
  }
  return errori;
};

const esegui = (comando: string, argomenti: string[], cwd: string): number => {
  const inizio = Date.now();
  execFileSync(comando, argomenti, { cwd, stdio: "pipe" });
  return (Date.now() - inizio) / 1000;
};

const eseguitoDirettamente =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;

if (eseguitoDirettamente) {
  const radice = resolve(process.cwd());
  const manifesti = trovaManifesti(radice);
  const tutteLeSezioni = manifesti.flatMap((m) => (m.sezioneArea ? [m.sezioneArea.id] : []));
  const prove = combinazioni(manifesti.map((m) => m.id));
  let verde = true;
  try {
    for (const combinazione of prove) {
      try {
        const inizio = Date.now();
        const inizioGenera = Date.now();
        genera({ radice, acceso: combinazione.acceso });
        const g = (Date.now() - inizioGenera) / 1000;
        const t = esegui(join(radice, "node_modules", ".bin", "tsc"), ["-p", join(radice, "generato", "functions"), "--noEmit"], radice);
        const v = esegui("npm", ["--prefix", "generato/functions", "run", "-s", "test:veloci"], radice);
        const b = esegui("npm", ["--workspace", "app", "run", "build"], radice);
        const elenco = JSON.parse(readFileSync(join(radice, "generato", "elenco.json"), "utf8")) as Elenco;
        const html = readFileSync(join(radice, "app", "dist", "area.html"), "utf8");
        const errori = verificaDist(elenco, tutteLeSezioni, html);
        if (errori.length) throw new Error(errori.join("; "));
        console.log(
          `✓ ${combinazione.nome} (genera ${g.toFixed(1)}s, tsc ${t.toFixed(1)}s, test ${v.toFixed(1)}s, build ${b.toFixed(1)}s, totale ${((Date.now() - inizio) / 1000).toFixed(1)}s)`,
        );
      } catch (e) {
        const dettaglio = (e as { stderr?: Buffer }).stderr?.toString().trim();
        console.error(`✗ ${combinazione.nome}: ${(e as Error).message}${dettaglio ? `\n${dettaglio}` : ""}`);
        verde = false;
        break;
      }
    }
  } finally {
    genera({ radice });
  }
  if (!verde) process.exitCode = 1;
}
