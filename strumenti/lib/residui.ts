// Il cacciatore di residui: cerca ciò che una squadra nuova ha dimenticato di cambiare
// (valori d'esempio, segnaposto, nomi e link del 2026, telefoni ed email personali).
// Non legge mai la rete e non scrive nulla: legge file e dice dove guardare.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { parse } from "yaml";
import { chiaviNonUsate } from "../genera/testi.js";
import { leggiModuliAccesi } from "../genera/moduli.js";

export type TipoResiduo = "segnaposto" | "valore-esempio" | "parola-2026" | "contatto" | "link";

export type Trovato = {
  tipo: TipoResiduo;
  file: string; // percorso relativo alla radice, con "/"
  riga: number; // da 1; 0 se riguarda il file intero
  frammento: string; // il pezzo di testo che ha fatto scattare la regola
  dettaglio?: string; // solo per i valori d'esempio: quale campo
};

/** I domini che si possono citare liberamente: quello dell'edizione e quello della sua email. */
export type Contesto = { domini: string[] };

/** Per silenziare una riga che è giusta così, scrivi in un commento (non nei file JSON): vedi sotto. */
export const MARCATORE = "controlla-edizione: ok";

// Il segnaposto vero è scritto in maiuscolo: «modulo da compilare entro venerdì» è una frase normale.
const SEGNAPOSTO = /\bDA (?:FORNIRE|COMPILARE)\b/;
// Parole intere e con le maiuscole giuste («more» in inglese non è un residuo); il 2026 non dentro un numero.
const NOMI_ESATTI = /(?<![\d.])2026(?!\d)|\b(?:Modena|Reggio|MoRe|aMoRe)\b/;
const NOMI_QUALSIASI_CASO = /\besnmore|pn-2026|\bmodena\b|\breggio emilia\b/i;
const TELEFONO = /(?:\+39|\b0039)[\s.-]?\d[\d\s.-]{6,}|\b3\d{2}[ .-]\d{3}[ .-]?\d{4}\b|\b0\d{1,3}[ .-]\d{6,8}\b/;
const EMAIL = /(?<![\w.+-])[\w.+-]+@([\w-]+(?:\.[a-z][\w-]*)+)/gi;
const NON_EMAIL = /\.(?:png|jpe?g|webp|svg|gif|ico|js|ts|css|woff2?)$/i; // «logo@2x.png»
const ID = "[\\w-]{10,}";
const LINK_ESTERNI: RegExp[] = [
  /canva\.com\/design\/[\w-]+/i,
  new RegExp(`docs\\.google\\.com/(?:forms|spreadsheets|document|presentation)/d/(?:e/)?${ID}`, "i"),
  new RegExp(`drive\\.google\\.com/(?:drive/(?:u/\\d+/)?folders/|file/(?:u/\\d+/)?d/|open\\?id=|uc\\?(?:export=\\w+&)?id=)${ID}`, "i"),
  /forms\.gle\/\w+/i,
  /chat\.whatsapp\.com\/\w+/i,
  /wa\.me\/\d+/i,
  /open\.spotify\.com\/\w+/i,
  /instagram\.com\/[\w.]+/i,
];

const dominioDi = (email: string) => (email.split("@")[1] ?? "").toLowerCase();
const dominioDiEsempio = (dominio: string) => /(^|\.)(?:example\.(?:com|org|net)|esempio\.it)$/.test(dominio);
const dominioDellEdizione = (dominio: string, ctx: Contesto) =>
  ctx.domini.some((d) => d !== "" && (dominio === d || dominio.endsWith("." + d)));

/** I residui di una sola riga: al massimo uno per tipo. */
const cercaInRiga = (file: string, riga: number, testo: string, ctx: Contesto): Trovato[] => {
  if (testo.includes(MARCATORE)) return [];
  testo = testo.replace(/esempio-2026/g, "esempio"); // la categoria dei moduli d'esempio non è un residuo
  const trovati: Trovato[] = [];
  const aggiungi = (tipo: TipoResiduo, frammento: string) => trovati.push({ tipo, file, riga, frammento });

  const segnaposto = testo.match(SEGNAPOSTO);
  if (segnaposto) aggiungi("segnaposto", segnaposto[0]);

  const nome = testo.match(NOMI_ESATTI) ?? testo.match(NOMI_QUALSIASI_CASO);
  if (nome) aggiungi("parola-2026", nome[0]);

  const telefono = testo.match(TELEFONO);
  if (telefono) aggiungi("contatto", telefono[0].trim());
  if (testo.includes("@")) {
    for (const m of testo.matchAll(EMAIL)) {
      const dominio = m[1]!.toLowerCase();
      if (NON_EMAIL.test(m[0]) || dominioDiEsempio(dominio) || dominioDellEdizione(dominio, ctx)) continue;
      aggiungi("contatto", m[0]);
      break;
    }
  }

  const link = LINK_ESTERNI.map((re) => testo.match(re)).find((m) => m);
  if (link) aggiungi("link", link[0]);
  return trovati;
};

export const cercaInTesto = (file: string, testo: string, ctx: Contesto): Trovato[] =>
  testo.split("\n").flatMap((riga, i) => cercaInRiga(file, i + 1, riga, ctx));

// --- quali file guardare ---

const CARTELLE_ESCLUSE = new Set(["node_modules", "generato", "dist", ".astro", "test", "__tests__"]);
const ESTENSIONI = /\.(?:ya?ml|json|ts|js|mjs|astro|css|html|rules)$/;
const FILE_DI_TEST = /\.(?:test|spec)\.[tj]s$/;

/** I file di una cartella, a ogni livello. Salta i collegamenti simbolici (rotti o circolari). */
const percorsi = (radice: string, cartella: string): string[] => {
  const trovati: string[] = [];
  const visita = (dir: string) => {
    if (!existsSync(dir)) return;
    for (const voce of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, voce.name);
      if (voce.isDirectory()) {
        if (!CARTELLE_ESCLUSE.has(voce.name)) visita(p);
      } else if (voce.isFile() && ESTENSIONI.test(voce.name) && !FILE_DI_TEST.test(voce.name) && voce.name !== "package-lock.json") {
        trovati.push(relative(radice, p).split(sep).join("/"));
      }
    }
  };
  visita(join(radice, cartella));
  return trovati;
};

/** Legge un YAML di edizione/ e dice chiaro se manca o non si legge: un file rotto non vuol dire «nessun residuo». */
const leggiYaml = (radice: string, file: string): Record<string, unknown> => {
  if (!existsSync(join(radice, file))) {
    throw new Error(`${file}: il file non esiste (sei nella cartella del progetto?)`);
  }
  let dati: unknown;
  try {
    dati = parse(readFileSync(join(radice, file), "utf8"));
  } catch {
    throw new Error(`${file}: il file non è YAML valido`);
  }
  if (!dati || typeof dati !== "object" || Array.isArray(dati)) throw new Error(`${file}: il contenuto non è un elenco di valori`);
  return dati as Record<string, unknown>;
};

/** I valori del profilo neutro che una squadra nuova deve sostituire. */
const VALORI_ESEMPIO: { file: string; campo: string; valore: (v: unknown) => boolean; dettaglio: string }[] = [
  { file: "edizione/edizione.yaml", campo: "citta", valore: (v) => [v].flat().includes("La tua città"), dettaglio: "città" },
  { file: "edizione/edizione.yaml", campo: "dominio", valore: (v) => typeof v === "string" && dominioDiEsempio(v), dettaglio: "dominio" },
  { file: "edizione/edizione.yaml", campo: "email", valore: (v) => typeof v === "string" && dominioDiEsempio(dominioDi(v)), dettaglio: "email" },
  { file: "edizione/firebase.yaml", campo: "progetto", valore: (v) => v === "demo-pn", dettaglio: "progetto Firebase" },
];

// I testi di area.yaml sono di tutti i moduli: contano solo le chiavi che il codice controllato (moduli accesi e app) cita davvero.
const AREA_YAML = "comunicazione/contenuti/area.yaml";

/** Le chiavi di primo livello citate dai sorgenti; null se il file non è una mappa leggibile (allora non si filtra). */
const chiaviCitate = (yaml: string, sorgenti: string[]): Set<string> | null => {
  let chiavi: unknown;
  try {
    chiavi = parse(yaml);
  } catch {
    return null;
  }
  if (!chiavi || typeof chiavi !== "object" || Array.isArray(chiavi)) return null;
  const nonUsate = new Set(chiaviNonUsate(chiavi as Record<string, unknown>, sorgenti));
  return new Set(Object.keys(chiavi).filter((k) => !nonUsate.has(k)));
};

// Una chiave di primo livello: senza rientro, anche tra virgolette (e allora può contenere i due punti).
const CHIAVE_PRIMO_LIVELLO = /^(?:"((?:[^"\\]|\\.)*)"|'([^']*)'|([^\s#"'-][^:]*?))\s*:(?:\s|$)/;

/** La chiave di primo livello a cui appartiene una riga (le righe indentate o «- » seguono la chiave sopra di loro). */
const chiaveDellaRiga = (yaml: string, riga: number): string => {
  const righe = yaml.split("\n");
  for (let i = riga - 1; i >= 0; i--) {
    const m = righe[i]!.match(CHIAVE_PRIMO_LIVELLO);
    if (m) return m[1] ?? m[2] ?? m[3] ?? "";
  }
  return "";
};

export const controllaEdizione = (radice: string): Trovato[] => {
  const edizione = leggiYaml(radice, "edizione/edizione.yaml");
  const ctx: Contesto = {
    domini: [String(edizione.dominio ?? ""), dominioDi(String(edizione.email ?? ""))].map((d) => d.toLowerCase()),
  };
  const accesi = leggiModuliAccesi(join(radice, "edizione", "moduli.yaml"));

  const trovati: Trovato[] = [];
  for (const { file, campo, valore, dettaglio } of VALORI_ESEMPIO) {
    const v = leggiYaml(radice, file)[campo];
    if (valore(v)) trovati.push({ tipo: "valore-esempio", file, riga: 0, frammento: String(v), dettaglio });
  }

  const file = new Set<string>([
    ...percorsi(radice, "edizione"),
    ...percorsi(radice, "comunicazione/contenuti"),
    ...percorsi(radice, "comunicazione/tema"),
    ...percorsi(radice, "app/src"),
    ...percorsi(radice, "functions/src"),
    ...accesi.flatMap((id) => percorsi(radice, `moduli/${id}`)),
  ]);
  const testi = new Map([...file].sort().map((f) => [f, readFileSync(join(radice, f), "utf8")]));
  const sorgenti = [...testi].filter(([f]) => f !== AREA_YAML).map(([, t]) => t);
  for (const [f, testo] of testi) {
    const righe = cercaInTesto(f, testo, ctx);
    const citate = f === AREA_YAML ? chiaviCitate(testo, sorgenti) : null;
    trovati.push(...(citate ? righe.filter((t) => citate.has(chiaveDellaRiga(testo, t.riga))) : righe));
  }
  return trovati;
};

// --- come si presenta il risultato ---

/**
 * Quanto pesa ogni tipo di residuo: «errore» blocca (esito 1), «avviso» si mostra ma non blocca.
 *
 * TODO(human): decidi la gravità di ciascun tipo. Per ora tutti bloccano, che è la scelta più prudente:
 * chi pubblica con un telefono del 2026 o un segnaposto lo fa solo di proposito.
 */
export const gravita = (_tipo: TipoResiduo): "errore" | "avviso" => "errore";

const COSA: Record<TipoResiduo, string> = {
  segnaposto: "segnaposto da compilare",
  "valore-esempio": "valore d'esempio da cambiare",
  "parola-2026": "nome o dato del 2026",
  contatto: "contatto personale",
  link: "link a un servizio esterno",
};

/** «riga 4: nome o dato del 2026 («Modena»)», senza il nome del file (si stampa a parte, raggruppato). */
export const dettaglioResiduo = (t: Trovato): string =>
  `${t.riga ? `riga ${t.riga}: ` : ""}${COSA[t.tipo]} («${t.frammento}»${t.dettaglio ? `, ${t.dettaglio}` : ""})`;

export const testoResiduo = (t: Trovato): string => `${t.file}${t.riga ? " " : ": "}${dettaglioResiduo(t)}`;

export const esito = (trovati: Trovato[]): 0 | 1 => (trovati.some((t) => gravita(t.tipo) === "errore") ? 1 : 0);
