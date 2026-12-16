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
import { join, relative, sep } from "node:path";
import type { Manifesto } from "./manifesto.js";

const FILE_RADICE = ["package.json", "package-lock.json", "tsconfig.json", "vitest.config.ts", "vitest.veloce.config.ts"];

export type EsitoFunctions = { moduli: string[] };

/** Il modulo che legge i fogli da Drive: le fonti dichiarate dagli altri moduli (`fontiDrive`) si agganciano a lui solo se è acceso. */
export const MODULO_DRIVE = "drive-sync";

const dentroDrive = (percorsoRelativo: string): boolean => percorsoRelativo.split(sep)[0] === "drive";

type FonteDichiarata = { chiave: string; modulo: string; file: string };

/** Le fonti Drive di tutti i moduli accesi, controllate: stesso id solo una volta e file che esiste. */
export const raccogliFonti = (moduli: Manifesto[]): FonteDichiarata[] => {
  const viste = new Map<string, string>();
  const fonti: FonteDichiarata[] = [];
  for (const modulo of moduli) {
    for (const f of modulo.fontiDrive) {
      const altro = viste.get(f.id);
      if (altro === modulo.id) throw new Error(`la fonte «${f.id}» è dichiarata due volte dal modulo «${modulo.id}»`);
      if (altro) throw new Error(`la fonte «${f.id}» è dichiarata da due moduli (${altro} e ${modulo.id})`);
      viste.set(f.id, modulo.id);
      if (!existsSync(join(modulo.cartella, "functions", f.file))) {
        throw new Error(`il modulo «${modulo.id}» dichiara la fonte «${f.id}» ma manca ${f.file}`);
      }
      fonti.push({ chiave: f.id, modulo: modulo.id, file: f.file });
    }
  }
  return fonti;
};

/** Scrive fonti.generata.ts accanto al motore: un import per fonte e la mappa che il motore legge. */
const scriviRegistroFonti = (cartellaMotore: string, fonti: FonteDichiarata[]): void => {
  mkdirSync(cartellaMotore, { recursive: true });
  const righe = [
    "// Generato da `npm run genera`: le fonti Drive dei moduli accesi. Non modificarlo.",
    'import type { Fonte } from "./aiuti.js";',
    ...fonti.map((f, i) => `import { fonte as f${i} } from "../${f.modulo}/${f.file.replace(/\.ts$/, ".js")}";`),
    "",
    "export const FONTI_DEI_MODULI: Record<string, Fonte> = {",
    ...fonti.map((f, i) => `  ${JSON.stringify(f.chiave)}: f${i},`),
    "};",
    "",
  ];
  writeFileSync(join(cartellaMotore, "fonti.generata.ts"), righe.join("\n"));
};

/** Controlla le fonti Drive PRIMA che `genera` cancelli generato/ (conta solo se drive-sync è acceso). */
export const controllaFonti = (moduli: Manifesto[]): void => {
  if (moduli.some((m) => m.id === MODULO_DRIVE)) raccogliFonti(moduli);
};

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
  const motore = o.moduli.some((m) => m.id === MODULO_DRIVE);
  const fonti = motore ? raccogliFonti(o.moduli) : [];

  for (const modulo of o.moduli) {
    const haFonti = motore && modulo.fontiDrive.length > 0;
    if (!modulo.functions && !haFonti) continue;
    const a = join(o.uscita, "src", "moduli", modulo.id);

    if (modulo.functions) {
      const da = join(modulo.cartella, "functions");
      if (!existsSync(da)) {
        throw new Error(`${modulo.cartella}: il modulo «${modulo.id}» dichiara Functions ma manca la cartella functions/`);
      }
      mkdirSync(a, { recursive: true });
      // la cartella drive/ (le fonti per drive-sync) vale solo se drive-sync è acceso: senza, importerebbe un modulo che non c'è
      cpSync(da, a, { recursive: true, filter: (src) => motore || !dentroDrive(relative(da, src)) });
      moduli.push(modulo.id);
    } else {
      const da = join(modulo.cartella, "functions", "drive");
      if (existsSync(da)) cpSync(da, join(a, "drive"), { recursive: true });
    }

    const testDa = join(modulo.cartella, "test", "functions");
    if (modulo.functions && existsSync(testDa)) cpSync(testDa, join(o.uscita, "test", "moduli", modulo.id), { recursive: true });
    const testDrive = join(modulo.cartella, "test", "drive");
    if (haFonti && existsSync(testDrive)) cpSync(testDrive, join(o.uscita, "test", "moduli", modulo.id, "drive"), { recursive: true });
  }

  if (motore) scriviRegistroFonti(join(o.uscita, "src", "moduli", MODULO_DRIVE), fonti);

  const conIndice = moduli.filter((id) => o.moduli.find((m) => m.id === id)!.functions!.indice);
  if (conIndice.length) {
    let testo = readFileSync(indice, "utf8");
    if (!testo.endsWith("\n")) testo += "\n";
    for (const id of conIndice) {
      testo += `export * from "./moduli/${id}/${o.moduli.find((m) => m.id === id)!.functions!.indice}.js";\n`;
    }
    writeFileSync(indice, testo);
  }

  const link = join(o.uscita, "node_modules");
  rmSync(link, { recursive: true, force: true });
  symlinkSync(join(sorgente, "node_modules"), link, process.platform === "win32" ? "junction" : "dir");
  return { moduli };
};
