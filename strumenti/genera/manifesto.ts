// Manifesto di un modulo: un solo file (moduli/<id>/modulo.yaml) dichiara tutti i punti di aggancio.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parse } from "yaml";
import { z } from "zod";

export const GRUPPI_MODULO = ["partecipante", "oc", "fee"] as const;
export type GruppoModulo = (typeof GRUPPI_MODULO)[number];

const id = z
  .string({ error: "manca l'id del modulo" })
  .regex(/^[a-z][a-z0-9-]*$/, "l'id del modulo può contenere solo lettere minuscole, numeri e trattini");
const testo = (cosa: string) => z.string({ error: `manca ${cosa}` }).trim().min(1, `manca ${cosa}`);
const lista = <T extends z.ZodTypeAny>(schema: T, cosa: string) => z.array(schema).default([]);

const schedaPannello = z
  .object({
    nome: testo("il nome della scheda"),
    ruoli: lista(testo("il ruolo"), "i ruoli").default([]),
    script: z.string().optional(),
  })
  .strict();

const campoProfilo = z
  .object({
    campo: testo("il campo del profilo"),
    regola: z.enum(["sempre", "solo-se-presente"], {
      error: "la regola deve essere «sempre» oppure «solo-se-presente»",
    }),
  })
  .strict();

const interruttore = z
  .object({ campo: testo("il campo dell'interruttore"), etichetta: testo("l'etichetta"), chi: testo("chi lo vede") })
  .strict();

const linkLive = z
  .object({
    campo: testo("il campo del link"),
    etichetta: testo("l'etichetta"),
    predefinito: z.string().regex(/^https:\/\/\S+$/, "il link deve iniziare con https://"),
  })
  .strict();

/** Una fonte che drive-sync può leggere da Drive: `file` sta in functions/drive/ del modulo ed esporta `fonte`. */
const fonteDrive = z
  .object({
    // l'id diventa il nome di una proprietà e del documento impostazioni/{id}: lettere e cifre, senza trattini
    id: z
      .string({ error: "manca l'id della fonte" })
      .regex(/^[A-Za-z][A-Za-z0-9]*$/, "l'id della fonte deve avere solo lettere e cifre, senza trattini (per esempio alloggiOc)"),
    file: z
      .string({ error: "manca il file della fonte" })
      .regex(/^drive\/[\w.-]+\.ts$/, "il file della fonte deve stare in drive/ ed essere un .ts, per esempio drive/turni.ts"),
  })
  .strict();

const testoModulo = z
  .object({ chiave: testo("la chiave del testo"), it: testo("il testo italiano"), en: testo("il testo inglese") })
  .strict();

const schema = z
  .object({
    id,
    nome: testo("il nome del modulo"),
    descrizione: testo("la descrizione del modulo"),
    categoria: z.enum(["generico", "esempio-2026"], {
      error: "la categoria deve essere «generico» oppure «esempio-2026»",
    }),
    richiede: lista(id, "le dipendenze"),
    richiedeGruppi: lista(id, "i gruppi richiesti"),
    sezioneArea: z
      .object({
        id,
        componente: testo("il componente della sezione"),
        ordine: z
          .number({ error: "l'ordine della sezione deve essere un numero" })
          .int("l'ordine della sezione deve essere un numero intero"),
        gruppi: z
          .array(z.enum(GRUPPI_MODULO, { error: "i gruppi ammessi sono partecipante, oc, fee" }))
          .min(1, "la sezione deve essere visibile ad almeno un gruppo"),
        etichetta: z.string().optional(),
        attributi: z.record(z.string(), z.string()).default({}),
        classi: z.array(z.string()).default([]),
      })
      .strict()
      .optional(),
    schedaPannello: schedaPannello.optional(),
    app: z.object({ modulo: testo("il modulo client") }).strict().optional(),
    // `indice`: il file che esporta le Function del modulo; senza (`functions: {}`) il modulo porta solo librerie
    functions: z.object({ indice: testo("l'indice delle Functions").optional() }).strict().optional(),
    regole: z.object({ firestore: z.string().optional(), storage: z.string().optional() }).strict().optional(),
    collezioni: lista(testo("la collezione"), "le collezioni"),
    campiProfilo: lista(campoProfilo, "i campi del profilo"),
    ruoli: lista(testo("il ruolo"), "i ruoli"),
    interruttori: lista(interruttore, "gli interruttori"),
    linkLive: lista(linkLive, "i link live"),
    fontiDrive: lista(fonteDrive, "le fonti Drive"),
    testi: lista(testoModulo, "i testi"),
    opzioni: z.record(z.string(), z.unknown()).default({}),
    indici: lista(z.unknown(), "gli indici"),
    headerHosting: lista(z.unknown(), "gli header di Hosting"),
    dipendenzeNpm: lista(testo("la dipendenza"), "le dipendenze npm"),
  })
  .strict();

export type Manifesto = z.infer<typeof schema> & { cartella: string };

/** Legge e valida <cartella>/modulo.yaml. Lancia un errore in italiano con il file e il campo sbagliato. */
export const leggiManifesto = (cartella: string): Manifesto => {
  const file = join(cartella, "modulo.yaml");
  if (!existsSync(file)) throw new Error(`${file}: manca il file modulo.yaml`);
  let dati: unknown;
  try {
    dati = parse(readFileSync(file, "utf8"));
  } catch {
    throw new Error(`${file}: il file non è YAML valido`);
  }
  const esito = schema.safeParse(dati);
  if (!esito.success) {
    const issue = esito.error.issues[0];
    const dove = issue.path.length ? `${issue.path.join(".")}: ` : "";
    throw new Error(`${file}: ${dove}${issue.message}`);
  }
  return { ...esito.data, cartella: resolve(cartella) };
};

/** Tutti i manifesti sotto <radice>/moduli/, in ordine di id. Una cartella senza modulo.yaml viene ignorata. */
export const trovaManifesti = (radice: string): Manifesto[] => {
  const cartellaModuli = join(radice, "moduli");
  if (!existsSync(cartellaModuli)) return [];
  return readdirSync(cartellaModuli, { withFileTypes: true })
    .filter((voce) => voce.isDirectory() && existsSync(join(cartellaModuli, voce.name, "modulo.yaml")))
    .map((voce) => leggiManifesto(join(cartellaModuli, voce.name)))
    .sort((a, b) => a.id.localeCompare(b.id));
};
