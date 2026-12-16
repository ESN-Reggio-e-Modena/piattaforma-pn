// Il codice di un modulo (Functions) usa percorsi relativi al nucleo (`../../lib/…`) che esistono solo nella cartella
// generata: i comandi da terminale lo caricano da lì. Serve avere lanciato `npm run genera` con il modulo acceso.
import { existsSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const RADICE = fileURLToPath(new URL("../../", import.meta.url));

export const percorsoModuloGenerato = (radice: string, modulo: string, file: string): string =>
  join(radice, "generato", "functions", "src", "moduli", modulo, `${file}.ts`);

/** L'ora di modifica più recente di un file o di tutto ciò che sta in una cartella (0 se non esiste). */
const modificatoIl = (percorso: string): number => {
  if (!existsSync(percorso)) return 0;
  const s = statSync(percorso);
  if (!s.isDirectory()) return s.mtimeMs;
  return Math.max(0, ...readdirSync(percorso).map((n) => modificatoIl(join(percorso, n))));
};

/** Carica `generato/functions/src/moduli/<modulo>/<file>.ts`. Il tipo `T` lo scrive chi chiama (quello che gli serve). */
export const importaDalModulo = async <T>(modulo: string, file: string, radice: string = RADICE): Promise<T> => {
  const percorso = percorsoModuloGenerato(radice, modulo, file);
  if (!existsSync(percorso)) {
    throw new Error(
      `Il modulo «${modulo}» non è nei file generati (${relative(radice, percorso)}): accendilo in edizione/moduli.yaml e lancia npm run genera.`,
    );
  }
  // Se il codice del modulo è stato modificato dopo `npm run genera`, la copia generata è vecchia: meglio fermarsi che scrivere dati con codice superato.
  if (modificatoIl(join(radice, "moduli", modulo, "functions")) > statSync(percorso).mtimeMs) {
    throw new Error(`Il codice del modulo «${modulo}» è stato modificato dopo l'ultima generazione: lancia npm run genera e riprova.`);
  }
  return (await import(pathToFileURL(percorso).href)) as T;
};
