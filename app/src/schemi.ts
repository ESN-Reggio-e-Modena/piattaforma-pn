// Schemi dei file in comunicazione/contenuti/. Li usano sia il build (lib/contenuti.ts) sia il validatore
// (strumenti/valida.ts): se il WG Comunicazione scrive un campo sbagliato, il deploy si ferma con un messaggio in italiano.
import { z } from "zod";
import { giorniEvento } from "./lib/date";

export const GRUPPI = ["oc", "fee", "partecipante"] as const;

const nonVuoto = (cosa: string) => z.string({ error: `manca ${cosa}` }).trim().min(1, `manca ${cosa}`);

/** Un testo in due lingue. Può contenere solo HTML semplice (<strong>, <b>, <em>, <i>, <br>, <a>). */
export const testo = z.object({
  it: nonVuoto("il testo in italiano"),
  en: nonVuoto("il testo in inglese"),
}).strict();
export type Testo = z.infer<typeof testo>;

const https = z.string().regex(/^https:\/\/\S+$/, "il link deve iniziare con https://");
const ora = z.string().regex(/^([01]?\d|2[0-3]):[0-5]\d$/, "l'orario deve essere nel formato HH:MM");

/** File generico: chiave → testo IT/EN (home, conferenza, città, oc, …). */
export const testi = z.record(z.string(), testo);

export const programma = z.object({
  giorni: z.array(z.object({
    data: z.string().refine((d) => giorniEvento().includes(d), "la data deve essere una delle date dell'edizione"),
    giorno: testo,
    mese: testo,
    voci: z.array(z.object({
      inizio: ora,
      fine: ora.optional(),
      titolo: testo,
      luogo: testo.optional(),
      link: z.string().regex(/^(#[\w-]+|https:\/\/\S+)$/, "il link deve essere #sezione oppure https://…").optional(),
    }).strict()).min(1, "ogni giorno deve avere almeno una voce"),
    nota: testo.optional(),
  }).strict()).length(giorniEvento().length, "servono esattamente i giorni dell'edizione"),
}).strict();
export type Programma = z.infer<typeof programma>;

/** Formato strutturato delle sezioni dell'area (non usato: l'area è portata 1:1 dalla vecchia versione, i testi stanno in area.yaml come `testi`). */
export const area = z.array(z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, "l'id può contenere solo lettere minuscole, numeri e trattini"),
  titolo: testo,
  testo: testo.optional(),
  immagine: z.string().optional(),
  pulsante: testo.optional(),
  link: https.optional(),
  file: z.string().regex(/^[\w.-]+\.pdf$/, "il file deve essere un PDF in comunicazione/materiali").optional(),
  visibileA: z.array(z.enum(GRUPPI, { error: "visibileA accetta solo oc, fee, partecipante" })).min(1, "visibileA non può essere vuoto"),
  inArrivo: z.boolean().optional(),
}).strict());
export type SezioneArea = z.infer<typeof area>[number];

export const accesso = z.object({
  versioneInformativa: nonVuoto("la versione dell'informativa"),
  testi,
}).strict();

export const sigle = z.array(z.object({ sigla: nonVuoto("la sigla"), it: nonVuoto("il significato in italiano"), en: nonVuoto("il significato in inglese") }).strict());

export const hotel = z.array(z.object({ nome: nonVuoto("il nome dell'hotel"), indirizzo: z.string().optional(), link: https.optional() }).strict());

export const colori = z.record(z.string().regex(/^[a-z-]+$/), z.string().regex(/^#[0-9A-Fa-f]{6}$/, "il colore deve essere nel formato #RRGGBB"));

/** Quale schema usare per ogni file (percorso relativo a comunicazione/contenuti). Gli altri sono `testi`. */
export const SCHEMI: Record<string, z.ZodType> = {
  "programma.yaml": programma,
  "accesso.yaml": accesso,
  "sigle.yaml": sigle,
  "hotel.yaml": hotel,
};
export const schemaPer = (nome: string): z.ZodType => SCHEMI[nome] ?? testi;
