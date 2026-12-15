// Lettura e validazione di edizione/*.yaml: l'unico posto dove vivono i valori dell'edizione.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { parse } from "yaml";
import { z } from "zod";

const testo = (cosa: string) => z.string({ error: `manca ${cosa}` }).trim().min(1, `manca ${cosa}`);

const giorno = z.string().refine((v) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}, "la data deve essere nel formato AAAA-MM-GG");

const fuso = z.string().refine((v) => {
  try {
    new Intl.DateTimeFormat("it-IT", { timeZone: v }).format();
    return true;
  } catch {
    return false;
  }
}, "il fuso deve essere un nome IANA, per esempio Europe/Rome");

const edizioneSchema = z
  .object({
    nome: testo("il nome"),
    sigla: testo("la sigla"),
    anno: z.number({ error: "manca l'anno" }).int("l'anno deve essere un numero intero").min(2000).max(2100),
    citta: z.array(testo("la città")).min(1, "manca la città"),
    inizio: giorno,
    fine: giorno,
    fuso,
    dominio: z.string().regex(/^[a-z0-9.-]+\.[a-z]{2,}$/, "il dominio non è valido"),
    lingue: z.array(z.enum(["it", "en"], { error: "le lingue ammesse sono it ed en" })).min(1, "manca la lingua"),
    email: z.string().regex(/^[^@\s]+@[^@\s]+\.[^@\s]+$/, "l'email non è valida"),
  })
  .strict();

const gruppoSchema = z
  .object({
    id: z.string().regex(/^[a-z][a-z0-9-]*$/, "l'id del gruppo può contenere solo lettere minuscole, numeri e trattini"),
    nome: z.object({ it: testo("il nome italiano"), en: testo("il nome inglese") }).strict(),
    colore: testo("il colore"),
    categorie: z.array(testo("la categoria")).min(1, "manca la categoria"),
  })
  .strict();

const gruppiSchema = z.object({ gruppi: z.array(gruppoSchema).min(1, "manca l'elenco dei gruppi") }).strict();
const firebaseSchema = z
  .object({ progetto: testo("il progetto Firebase"), regione: testo("la regione"), bucket: testo("il bucket") })
  .strict();
const sitoSchema = z.object({ blocchi: z.array(testo("il blocco")).min(1, "manca l'elenco dei blocchi") }).strict();

export type Edizione = z.infer<typeof edizioneSchema>;
export type FirebaseEdizione = z.infer<typeof firebaseSchema>;
export type GruppoEdizione = z.infer<typeof gruppoSchema>;
export type Sito = z.infer<typeof sitoSchema>;

const mostra = (percorso: string): string => {
  const parti = percorso.replace(/\\/g, "/").split("/");
  const i = parti.lastIndexOf("edizione");
  return i >= 0 ? parti.slice(i).join("/") : percorso;
};

const leggi = <T>(percorso: string, schema: z.ZodType<T>): T => {
  const nome = mostra(percorso);
  if (!existsSync(percorso)) throw new Error(`${nome}: il file non esiste`);
  let dati: unknown;
  try {
    dati = parse(readFileSync(percorso, "utf8"));
  } catch {
    throw new Error(`${nome}: il file non è YAML valido`);
  }
  const esito = schema.safeParse(dati);
  if (!esito.success) {
    const issue = esito.error.issues[0];
    const dove = issue.message.startsWith("manca") ? "" : issue.path.length ? `${issue.path.join(".")}: ` : "";
    throw new Error(`${nome}: ${dove}${issue.message}`);
  }
  return esito.data;
};

/** Legge e valida i quattro file di edizione/ (edizione, firebase, gruppi, sito). */
export const leggiEdizione = (radice: string): {
  edizione: Edizione;
  firebase: FirebaseEdizione;
  gruppi: GruppoEdizione[];
  sito: Sito;
} => {
  const edizione = leggi(`${radice}/edizione/edizione.yaml`, edizioneSchema);
  const firebase = leggi(`${radice}/edizione/firebase.yaml`, firebaseSchema);
  const gruppi = leggi(`${radice}/edizione/gruppi.yaml`, gruppiSchema).gruppi;
  const sito = leggi(`${radice}/edizione/sito.yaml`, sitoSchema);
  const visti = new Set<string>();
  for (const gruppo of gruppi) {
    if (visti.has(gruppo.id)) throw new Error(`edizione/gruppi.yaml: due gruppi hanno lo stesso id «${gruppo.id}»`);
    visti.add(gruppo.id);
  }
  return { edizione, firebase, gruppi, sito };
};

/** Scrive generato/edizione.generata.ts: le costanti che leggono app e Functions. */
export const scriviEdizioneGenerata = (o: { radice: string; uscita: string }): void => {
  const dati = leggiEdizione(o.radice);
  const contenuto = `// File generato da npm run genera: non modificare a mano.
export type Edizione = { nome: string; sigla: string; anno: number; citta: string[]; inizio: string; fine: string; fuso: string; dominio: string; lingue: ("it" | "en")[]; email: string };
export type FirebaseEdizione = { progetto: string; regione: string; bucket: string };
export type GruppoEdizione = { id: string; nome: { it: string; en: string }; colore: string; categorie: string[] };
export type Sito = { blocchi: string[] };

export const EDIZIONE: Edizione = ${JSON.stringify(dati.edizione, null, 2)};
export const FIREBASE: FirebaseEdizione = ${JSON.stringify(dati.firebase, null, 2)};
export const GRUPPI_EDIZIONE: GruppoEdizione[] = ${JSON.stringify(dati.gruppi, null, 2)};
export const SITO: Sito = ${JSON.stringify(dati.sito, null, 2)};
`;
  mkdirSync(dirname(o.uscita), { recursive: true });
  writeFileSync(o.uscita, contenuto);
};
