// Unisce i testi base del 2026, i default dei moduli e le sovrascritture dell'edizione.
// L'edizione vince sempre; un default del modulo riempie solo una chiave che manca.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { parse, stringify } from "yaml";
import type { Manifesto } from "./manifesto.js";

const yaml = (cartella: string, prefisso = ""): string[] => {
  if (!existsSync(cartella)) return [];
  return readdirSync(cartella, { withFileTypes: true })
    .flatMap((voce) =>
      voce.isDirectory()
        ? yaml(join(cartella, voce.name), `${prefisso}${voce.name}/`)
        : /\.ya?ml$/.test(voce.name)
          ? [`${prefisso}${voce.name}`]
          : [],
    )
    .sort();
};

const leggi = (file: string): unknown => {
  try {
    return parse(readFileSync(file, "utf8"));
  } catch {
    throw new Error(`${basename(file)}: il file non è YAML valido`);
  }
};

const record = (v: unknown): v is Record<string, unknown> =>
  Boolean(v) && typeof v === "object" && !Array.isArray(v);

/** Copia i testi base in <uscita>, applica i default dei moduli e poi le sovrascritture di edizione/contenuti. */
export const unisciTesti = (o: {
  base: string;
  edizione: string;
  moduli: Manifesto[];
  uscita: string;
}): { chiavi: string[] } => {
  const file: Record<string, unknown> = {};
  for (const nome of yaml(o.base)) file[nome] = leggi(join(o.base, nome));

  const area = record(file["area.yaml"]) ? file["area.yaml"] : {};
  for (const modulo of o.moduli) {
    const percorso = join(modulo.cartella, "testi.yaml");
    if (!existsSync(percorso)) continue;
    const defaultModulo = leggi(percorso);
    if (!record(defaultModulo)) throw new Error(`${modulo.id}/testi.yaml: deve essere una mappa chiave → testo`);
    for (const [chiave, valore] of Object.entries(defaultModulo)) {
      if (!(chiave in area)) area[chiave] = valore;
    }
  }
  if (Object.keys(area).length) file["area.yaml"] = area;

  for (const nome of yaml(o.edizione)) {
    const sovrascrittura = leggi(join(o.edizione, nome));
    if (nome === "area.yaml" && record(sovrascrittura) && record(file["area.yaml"])) {
      Object.assign(file["area.yaml"], sovrascrittura);
    } else {
      file[nome] = sovrascrittura;
    }
  }

  for (const [nome, dati] of Object.entries(file)) {
    const fileUscita = join(o.uscita, nome);
    mkdirSync(dirname(fileUscita), { recursive: true });
    writeFileSync(fileUscita, stringify(dati));
  }
  return { chiavi: Object.keys(record(file["area.yaml"]) ? file["area.yaml"] : {}) };
};

/** Chiavi di area.yaml che nessun sorgente dell'app o dei moduli cita. */
export const chiaviNonUsate = (testi: Record<string, unknown>, sorgenti: string[]): string[] => {
  const citata = (sorgente: string, chiave: string) =>
    sorgente.includes(`"${chiave}"`) || sorgente.includes(`'${chiave}'`) || sorgente.includes(`\`${chiave}\``) ||
    // chiave costruita da un pezzo di template: `colazione-${giorno}`, `pacchetto-${codice}`
    [...sorgente.matchAll(/`([^`$]*)\$\{/g)].some((m) => m[1]!.endsWith("-") && chiave.startsWith(m[1]!));
  return Object.keys(testi).filter((chiave) => !sorgenti.some((s) => citata(s, chiave)));
};
