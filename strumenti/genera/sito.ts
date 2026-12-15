// Blocchi del sito pubblico: l'edizione sceglie quali e in che ordine. Un blocco sconosciuto ferma la generazione.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { z } from "zod";

export const BLOCCHI_NOTI = ["hero", "programma"] as const;

const schema = z.object({
  blocchi: z.array(z.enum(BLOCCHI_NOTI, { error: "blocco del sito sconosciuto" })).min(1, "serve almeno un blocco"),
}).strict();

export const componiSito = (radice: string): string => {
  const file = join(radice, "edizione", "sito.yaml");
  if (!existsSync(file)) throw new Error("edizione/sito.yaml: il file non esiste");
  let dati: unknown;
  try { dati = parse(readFileSync(file, "utf8")); }
  catch { throw new Error("edizione/sito.yaml: il file non è YAML valido"); }
  const esito = schema.safeParse(dati);
  if (!esito.success) {
    const issue = esito.error.issues[0];
    throw new Error(`edizione/sito.yaml: ${issue.path.join(".")}: ${issue.message}`);
  }
  return `// File generato da npm run genera: non modificare a mano.
export const BLOCCHI = ${JSON.stringify(esito.data.blocchi)} as const;
`;
};
