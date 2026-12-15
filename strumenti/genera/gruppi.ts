// Genera le costanti dei gruppi da edizione/gruppi.yaml: app e Functions leggono le stesse.
import { dirname, join } from "node:path";
import { mkdirSync, writeFileSync } from "node:fs";
import { leggiEdizione } from "./edizione.js";

const normalizza = (categoria: string): string => categoria.toUpperCase().replace(/\s+/g, " ").trim();

/** Restituisce il sorgente TypeScript con GRUPPI, CATEGORIE, COLORE_GRUPPO e gruppoDa. */
export const componiGruppi = (radice: string): string => {
  const { gruppi } = leggiEdizione(radice);
  for (const fisso of ["partecipante", "oc"]) {
    if (!gruppi.some((g) => g.id === fisso)) {
      throw new Error(`edizione/gruppi.yaml: manca il gruppo fisso «${fisso}»`);
    }
  }
  const categorie: Record<string, string> = {};
  for (const gruppo of gruppi) {
    for (const categoria of gruppo.categorie) {
      const chiave = normalizza(categoria);
      if (categorie[chiave] && categorie[chiave] !== gruppo.id) {
        throw new Error(`edizione/gruppi.yaml: la categoria «${categoria}» compare in due gruppi`);
      }
      categorie[chiave] = gruppo.id;
    }
  }
  const ids = gruppi.map((g) => g.id);
  const colori = Object.fromEntries(gruppi.map((g) => [g.id, g.colore]));
  return `// File generato da npm run genera: non modificare a mano.
export const GRUPPI = ${JSON.stringify(ids)} as const;
export type Gruppo = (typeof GRUPPI)[number];
export const CATEGORIE: Record<string, Gruppo> = ${JSON.stringify(categorie, null, 2)};
export const COLORE_GRUPPO: Record<Gruppo, string> = ${JSON.stringify(colori, null, 2)};

export const gruppoDa = (categoria: string): Gruppo => {
  const c = String(categoria ?? "").toUpperCase().replace(/\\s+/g, " ").trim();
  return CATEGORIE[c] ?? "partecipante";
};
`;
};

export const scriviGruppi = (o: { contenuto: string; cartella: string }): void => {
  mkdirSync(o.cartella, { recursive: true });
  writeFileSync(join(o.cartella, "gruppi.generati.ts"), o.contenuto);
};
