// Registro unico delle sezioni dell'area, delle schede del pannello, degli interruttori, dei link e dei ruoli.
// Fino alla Fase 3 le sezioni del 2026 stanno in edizione/registro.yaml; i moduli aggiungono le loro da modulo.yaml.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { parse } from "yaml";
import { z } from "zod";
import type { Manifesto } from "./manifesto.js";

const GRUPPI = ["partecipante", "oc", "fee"] as const;
const testo = (cosa: string) => z.string({ error: `manca ${cosa}` }).trim().min(1, `manca ${cosa}`);
const gruppo = z.enum(GRUPPI, { error: "i gruppi ammessi sono partecipante, oc, fee" });

const sezioneBase = z
  .object({ id: z.string().regex(/^[a-z][a-z0-9-]*$/), etichetta: testo("l'etichetta"), gruppi: z.array(gruppo).min(1) })
  .strict();
const area = z.object({ id: gruppo, nome: testo("il nome dell'area") }).strict();
const interruttore = z
  .object({ campo: testo("il campo"), etichetta: testo("l'etichetta"), link: z.string().nullable(), chi: testo("chi lo vede") })
  .strict();
const link = z
  .object({
    campo: testo("il campo"),
    etichetta: testo("l'etichetta"),
    predefinito: z.string().regex(/^https:\/\/\S+$/, "il link deve iniziare con https://"),
  })
  .strict();
const baseSchema = z
  .object({
    aree: z.array(area).min(1),
    sezioni: z.array(sezioneBase).min(1),
    interruttori: z.array(interruttore).default([]),
    linkDocumenti: z.array(link).default([]),
    ruoliPannello: z.array(testo("il ruolo")).default([]),
    sezioniAvviso: z.array(testo("la sezione")).default([]),
  })
  .strict();

export type SezioneRegistro = {
  id: string;
  etichetta: string;
  gruppi: (typeof GRUPPI)[number][];
  ordine: number;
  modulo?: string;
  componente?: string;
  cartella?: string;
  attributi?: Record<string, string>;
  classi?: string[];
};
export type Registro = {
  sezioni: SezioneRegistro[];
  aree: { id: (typeof GRUPPI)[number]; nome: string }[];
  interruttori: { campo: string; etichetta: string; link: string | null; chi: string }[];
  linkDocumenti: { campo: string; etichetta: string; predefinito: string }[];
  ruoliPannello: string[];
  sezioniAvviso: string[];
};

const leggiBase = (radice: string) => {
  const file = join(radice, "edizione", "registro.yaml");
  if (!existsSync(file)) throw new Error("edizione/registro.yaml: il file non esiste");
  let dati: unknown;
  try {
    dati = parse(readFileSync(file, "utf8"));
  } catch {
    throw new Error("edizione/registro.yaml: il file non è YAML valido");
  }
  const esito = baseSchema.safeParse(dati);
  if (!esito.success) {
    const issue = esito.error.issues[0];
    const dove = issue.message.startsWith("manca") ? "" : issue.path.length ? `${issue.path.join(".")}: ` : "";
    throw new Error(`edizione/registro.yaml: ${dove}${issue.message}`);
  }
  return esito.data;
};

const controllaDuplicati = (valori: string[], cosa: string): void => {
  const visti = new Set<string>();
  for (const valore of valori) {
    if (visti.has(valore)) throw new Error(`${cosa} «${valore}» compare due volte nel registro`);
    visti.add(valore);
  }
};

/** Unisce il registro base con le sezioni, i ruoli, gli interruttori e i link dei moduli accesi. */
export const componiRegistro = (radice: string, moduli: Manifesto[]): Registro => {
  const base = leggiBase(radice);
  const sezioni: SezioneRegistro[] = base.sezioni.map((s, i) => ({ ...s, ordine: i }));
  for (const modulo of moduli) {
    const sezione = modulo.sezioneArea;
    if (!sezione) continue;
    if (sezioni.some((s) => s.id === sezione.id)) throw new Error(`due sezioni hanno lo stesso id «${sezione.id}»`);
    sezioni.push({
      id: sezione.id,
      etichetta: sezione.etichetta ?? modulo.nome,
      gruppi: [...sezione.gruppi],
      ordine: sezione.ordine,
      modulo: modulo.id,
      componente: sezione.componente,
      cartella: modulo.cartella,
      attributi: sezione.attributi,
      classi: sezione.classi,
    });
  }
  sezioni.sort((a, b) => a.ordine - b.ordine || a.id.localeCompare(b.id));

  const ruoliPannello = [...base.ruoliPannello];
  for (const modulo of moduli) ruoliPannello.push(...modulo.ruoli);
  controllaDuplicati(ruoliPannello, "il ruolo");

  const interruttori = [...base.interruttori];
  for (const modulo of moduli) interruttori.push(...modulo.interruttori.map((i) => ({ ...i, link: null })));
  controllaDuplicati(interruttori.map((i) => i.campo), "l'interruttore");

  const linkDocumenti = [...base.linkDocumenti];
  for (const modulo of moduli) linkDocumenti.push(...modulo.linkLive);
  controllaDuplicati(linkDocumenti.map((l) => l.campo), "il link");

  const ids = new Set(sezioni.map((s) => s.id));
  for (const id of base.sezioniAvviso) {
    if (!ids.has(id)) throw new Error(`la sezione «${id}» degli avvisi non esiste nel registro`);
  }

  return {
    sezioni,
    aree: base.aree,
    interruttori,
    linkDocumenti,
    ruoliPannello,
    sezioniAvviso: base.sezioniAvviso,
  };
};

/** Scrive generato/registro-app.mjs (letto dall'app) e le sue dichiarazioni TypeScript. */
export const scriviRegistroApp = (o: { registro: Registro; uscita: string }): void => {
  const sezioni = o.registro.sezioni.map((s) => ({
    chiave: s.id,
    etichetta: s.etichetta,
    aree: s.gruppi,
    ...(s.modulo ? { modulo: s.modulo } : {}),
  }));

  const conComponente = o.registro.sezioni.filter((s) => s.componente && s.cartella);
  const importazioni: string[] = [];
  const componenti: string[] = [];
  conComponente.forEach((s, i) => {
    const percorso = relative(dirname(o.uscita), join(s.cartella!, s.componente!)).replace(/\\/g, "/");
    const relativo = percorso.startsWith(".") ? percorso : `./${percorso}`;
    importazioni.push(`import Componente${i} from "${relativo}";`);
    componenti.push(`  { id: ${JSON.stringify(s.id)}, gruppi: ${JSON.stringify(s.gruppi)}, attributi: ${JSON.stringify(s.attributi ?? {})}, classi: ${JSON.stringify(s.classi ?? [])}, Componente: Componente${i} },`);
  });
  const bloccoSezioni = conComponente.length
    ? `export const sezioni = [\n${componenti.join("\n")}\n];`
    : "export const sezioni = [];";
  const componentiMjs = `// File generato da npm run genera: non modificare a mano.
${importazioni.length ? importazioni.join("\n") + "\n\n" : ""}${bloccoSezioni}
`;

  const mjs = `// File generato da npm run genera: non modificare a mano.
export const AREE = ${JSON.stringify(o.registro.aree, null, 2)};
export const SEZIONI = ${JSON.stringify(sezioni, null, 2)};
export const INTERRUTTORI = ${JSON.stringify(o.registro.interruttori, null, 2)};
export const LINK_DOCUMENTI = ${JSON.stringify(o.registro.linkDocumenti, null, 2)};
export const RUOLI_PANNELLO = ${JSON.stringify(o.registro.ruoliPannello, null, 2)};
export const SEZIONI_AVVISO = ${JSON.stringify(o.registro.sezioniAvviso, null, 2)};
`;
  const dts = `export declare const AREE: { id: "partecipante" | "oc" | "fee"; nome: string }[];
export declare const SEZIONI: { chiave: string; etichetta: string; aree: string[]; modulo?: string }[];
export declare const INTERRUTTORI: { campo: string; etichetta: string; link: string | null; chi: string }[];
export declare const LINK_DOCUMENTI: { campo: string; etichetta: string; predefinito: string }[];
export declare const RUOLI_PANNELLO: string[];
export declare const SEZIONI_AVVISO: string[];
`;
  mkdirSync(dirname(o.uscita), { recursive: true });
  writeFileSync(o.uscita, mjs);
  writeFileSync(o.uscita.replace(/\.mjs$/, ".d.mts"), dts);
  writeFileSync(join(dirname(o.uscita), "registro-componenti.mjs"), componentiMjs);
};
