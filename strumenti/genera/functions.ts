// Assembla la cartella autosufficiente delle Cloud Functions: il nucleo più i moduli accesi.
// Cloud Build non vede la radice, quindi generato/functions deve avere package.json e lock suoi.
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import type { Manifesto } from "./manifesto.js";

const FILE_RADICE = ["package.json", "package-lock.json", "tsconfig.json", "vitest.config.ts", "vitest.veloce.config.ts"];

export type EsitoFunctions = { moduli: string[] };

/** Ricrea <uscita> da zero: nucleo, moduli con Functions, export in index.ts e link a node_modules. */
export const assemblaFunctions = (o: {
  radice: string;
  moduli: Manifesto[];
  uscita: string;
}): EsitoFunctions => {
  rmSync(o.uscita, { recursive: true, force: true });
  mkdirSync(o.uscita, { recursive: true });
  const sorgente = join(o.radice, "functions");

  for (const nome of FILE_RADICE) {
    const file = join(sorgente, nome);
    if (existsSync(file)) cpSync(file, join(o.uscita, nome));
  }
  for (const nome of readdirSync(sorgente).filter((n) => n.startsWith(".env"))) {
    const file = join(sorgente, nome);
    if (statSync(file).isFile()) cpSync(file, join(o.uscita, nome));
  }
  for (const cartella of ["src", "test"]) {
    const da = join(sorgente, cartella);
    if (existsSync(da)) cpSync(da, join(o.uscita, cartella), { recursive: true });
  }

  const indice = join(o.uscita, "src", "index.ts");
  if (!existsSync(indice)) throw new Error(`${indice}: manca il punto d'ingresso delle Functions`);

  const moduli: string[] = [];
  for (const modulo of o.moduli) {
    if (!modulo.functions) continue;
    const da = join(modulo.cartella, "functions");
    if (!existsSync(da)) {
      throw new Error(`${modulo.cartella}: il modulo «${modulo.id}» dichiara Functions ma manca la cartella functions/`);
    }
    const a = join(o.uscita, "src", "moduli", modulo.id);
    mkdirSync(a, { recursive: true });
    cpSync(da, a, { recursive: true });

    const testDa = join(modulo.cartella, "test", "functions");
    if (existsSync(testDa)) {
      const testA = join(o.uscita, "test", "moduli", modulo.id);
      mkdirSync(testA, { recursive: true });
      cpSync(testDa, testA, { recursive: true });
    }
    moduli.push(modulo.id);
  }

  if (moduli.length) {
    let testo = readFileSync(indice, "utf8");
    if (!testo.endsWith("\n")) testo += "\n";
    for (const id of moduli) {
      const modulo = o.moduli.find((m) => m.id === id)!;
      testo += `export * from "./moduli/${id}/${modulo.functions!.indice}.js";\n`;
    }
    writeFileSync(indice, testo);
  }

  const link = join(o.uscita, "node_modules");
  rmSync(link, { recursive: true, force: true });
  symlinkSync(join(sorgente, "node_modules"), link, process.platform === "win32" ? "junction" : "dir");
  return { moduli };
};
