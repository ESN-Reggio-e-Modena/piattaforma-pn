// Compone firebase.json, gli indici Firestore e .firebaserc dai manifesti e da edizione/firebase.yaml.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { Manifesto } from "./manifesto.js";

export type ConfigFirebase = {
  firebase: Record<string, unknown>;
  indici: { indexes: unknown[]; fieldOverrides: unknown[] };
  firebaserc: { projects: { default: string } };
};

const leggiJson = (file: string): Record<string, unknown> => {
  if (!existsSync(file)) throw new Error(`${file}: il file non esiste`);
  try {
    return JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;
  } catch {
    throw new Error(`${file}: non è JSON valido`);
  }
};

const comeArray = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** Aggiunge header, indici e percorsi generati senza duplicare le voci già presenti. */
export const componiFirebase = (o: {
  radice: string;
  moduli: Manifesto[];
  edizione: { progetto: string };
}): ConfigFirebase => {
  const firebase = leggiJson(join(o.radice, "firebase.json"));
  const indici = leggiJson(join(o.radice, "firebase", "firestore.indexes.json")) as {
    indexes?: unknown[];
    fieldOverrides?: unknown[];
  };
  const hosting = (firebase.hosting && typeof firebase.hosting === "object" ? firebase.hosting : {}) as Record<string, unknown>;
  const headers = comeArray(hosting.headers);
  const vistiHeader = new Set(headers.map((h) => JSON.stringify(h)));
  for (const modulo of o.moduli) {
    for (const header of comeArray(modulo.headerHosting)) {
      const chiave = JSON.stringify(header);
      if (!vistiHeader.has(chiave)) {
        vistiHeader.add(chiave);
        headers.push(header);
      }
    }
  }
  hosting.headers = headers;
  firebase.hosting = hosting;

  const elencoIndici = comeArray(indici.indexes);
  const vistiIndici = new Set(elencoIndici.map((i) => JSON.stringify(i)));
  for (const modulo of o.moduli) {
    for (const indice of comeArray(modulo.indici)) {
      const chiave = JSON.stringify(indice);
      if (!vistiIndici.has(chiave)) {
        vistiIndici.add(chiave);
        elencoIndici.push(indice);
      }
    }
  }
  indici.indexes = elencoIndici;
  indici.fieldOverrides = comeArray(indici.fieldOverrides);

  firebase.firestore = {
    ...(firebase.firestore && typeof firebase.firestore === "object" ? firebase.firestore : {}),
    rules: "generato/firestore.rules",
    indexes: "generato/firestore.indexes.json",
  };
  firebase.storage = {
    ...(firebase.storage && typeof firebase.storage === "object" ? firebase.storage : {}),
    rules: "generato/storage.rules",
  };
  const funzioni = comeArray(firebase.functions);
  firebase.functions = funzioni.length
    ? [{ ...(funzioni[0] as Record<string, unknown>), source: "generato/functions" }, ...funzioni.slice(1)]
    : [{ source: "generato/functions" }];

  return {
    firebase,
    indici: { indexes: elencoIndici, fieldOverrides: indici.fieldOverrides },
    firebaserc: { projects: { default: o.edizione.progetto } },
  };
};

/** Scrive i tre file composti in <uscita> (di solito generato/). */
export const scriviFirebase = (o: { config: ConfigFirebase; uscita: string }): void => {
  mkdirSync(o.uscita, { recursive: true });
  writeFileSync(join(o.uscita, "firebase.json"), JSON.stringify(o.config.firebase, null, 2) + "\n");
  writeFileSync(join(o.uscita, "firestore.indexes.json"), JSON.stringify(o.config.indici, null, 2) + "\n");
  writeFileSync(join(o.uscita, ".firebaserc"), JSON.stringify(o.config.firebaserc, null, 2) + "\n");
};
