// Prepara l'Admin SDK sul progetto indicato in edizione/firebase.yaml.
// `--progetto prod` resta obbligatorio per ricordare che si toccano i dati veri.
// Credenziali: `gcloud auth application-default login`, mai file di chiavi.
import "./aiuto.mjs";
import { readFileSync } from "node:fs";
import { parse } from "yaml";

const PROGETTO = (parse(readFileSync(new URL("../../edizione/firebase.yaml", import.meta.url), "utf8")) as { progetto: string }).progetto;

export const argomento = (nome: string): string | undefined => {
  const i = process.argv.indexOf(`--${nome}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
};

export const preparaProgetto = () => {
  if (argomento("progetto") !== "prod") throw new Error("Indica --progetto prod (si lavora sui dati veri)");
  process.env.GCLOUD_PROJECT = PROGETTO;
  process.env.FIREBASE_STORAGE_BUCKET ??= `${PROGETTO}.firebasestorage.app`;
  return PROGETTO;
};
