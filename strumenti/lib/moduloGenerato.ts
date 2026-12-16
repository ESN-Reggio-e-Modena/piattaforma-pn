// Il codice di un modulo (Functions) usa percorsi relativi al nucleo (`../../lib/…`) che esistono solo nella cartella
// generata: i comandi da terminale lo caricano da lì. Serve avere lanciato `npm run genera` con il modulo acceso.
import { existsSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const RADICE = fileURLToPath(new URL("../../", import.meta.url));

export const percorsoModuloGenerato = (radice: string, modulo: string, file: string): string =>
  join(radice, "generato", "functions", "src", "moduli", modulo, `${file}.ts`);

/** Carica `generato/functions/src/moduli/<modulo>/<file>.ts`. Il tipo `T` lo scrive chi chiama (quello che gli serve). */
export const importaDalModulo = async <T>(modulo: string, file: string, radice: string = RADICE): Promise<T> => {
  const percorso = percorsoModuloGenerato(radice, modulo, file);
  if (!existsSync(percorso)) {
    throw new Error(
      `Il modulo «${modulo}» non è nei file generati (${relative(radice, percorso)}): accendilo in edizione/moduli.yaml e lancia npm run genera.`,
    );
  }
  return (await import(pathToFileURL(percorso).href)) as T;
};
