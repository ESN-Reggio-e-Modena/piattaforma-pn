// Colonne dell'Excel iscritti, lette da edizione/import.yaml: ogni PN può cambiare le intestazioni senza toccare il codice.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { z } from "zod";

const schema = z
  .object({
    colonne: z.record(z.string(), z.array(z.string().min(1)).min(1)),
  })
  .strict();

/** Costruisce il sorgente TypeScript con la mappa delle colonne. */
export const componiImport = (radice: string): string => {
  const file = join(radice, "edizione", "import.yaml");
  if (!existsSync(file)) throw new Error("edizione/import.yaml: il file non esiste");
  let dati: unknown;
  try {
    dati = parse(readFileSync(file, "utf8"));
  } catch {
    throw new Error("edizione/import.yaml: il file non è YAML valido");
  }
  const esito = schema.safeParse(dati);
  if (!esito.success) {
    const issue = esito.error.issues[0];
    throw new Error(`edizione/import.yaml: ${issue.path.join(".")}: ${issue.message}`);
  }
  return `// File generato da npm run genera: non modificare a mano.
export const COLONNE: Record<string, string[]> = ${JSON.stringify(esito.data.colonne, null, 2)};
`;
};
