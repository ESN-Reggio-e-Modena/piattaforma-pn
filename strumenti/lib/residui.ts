// Il cacciatore di residui: cerca ciò che una squadra nuova ha dimenticato di cambiare
// (valori d'esempio, segnaposto, nomi e link del 2026, telefoni ed email personali).
// Non legge mai la rete e non scrive nulla: legge file e dice dove guardare.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { parse } from "yaml";
import { chiaviNonUsate } from "../genera/testi.js";

export type TipoResiduo = "segnaposto" | "valore-esempio" | "parola-2026" | "contatto" | "link";

export type Trovato = {
  tipo: TipoResiduo;
  file: string; // percorso relativo alla radice, con "/"
  riga: number; // da 1; 0 se riguarda il file intero
  frammento: string; // il pezzo di testo che ha fatto scattare la regola
  dettaglio: string;
};

export type Contesto = { dominio: string; email: string };

/** Per silenziare una riga che è giusta così, scrivi in un commento: controlla-edizione: ok */
const MARCATORE = "controlla-edizione: ok";

const SEGNAPOSTO = /\bda (?:fornire|compilare)\b/i;
// Parole intere e con le maiuscole giuste («more» in inglese non è un residuo); esnmore e pn-2026 in qualunque forma.
const PAROLE_2026_CASE = /\b(?:2026|Modena|Reggio|MoRe|aMoRe)\b|esnmore|pn-2026/;
const TELEFONO = /\+39[\s\d]{6,}|\b3\d{2}[ .]?\d{3}[ .]?\d{4}\b/;
const EMAIL = /[\w.+-]+@([\w-]+(?:\.[a-z][\w-]*)+)/gi;
const NON_EMAIL = /\.(?:png|jpe?g|webp|svg|gif|ico|js|ts|css|woff2?)$/i; // «logo@2x.png»
const ID = "[\\w-]{10,}";
const LINK_ESTERNI: RegExp[] = [
  /canva\.com\/design\/[\w-]+/i,
  new RegExp(`docs\\.google\\.com/(?:forms/d/(?:e/)?|spreadsheets/d/|document/d/|presentation/d/)${ID}`, "i"),
  new RegExp(`drive\\.google\\.com/(?:file/d/|open\\?id=|drive/folders/)${ID}`, "i"),
  /forms\.gle\/\w+/i,
  /chat\.whatsapp\.com\/\w+/i,
  /wa\.me\/\d+/i,
  /open\.spotify\.com\/\w+/i,
  /instagram\.com\/[\w.]+/i,
];

const dominioDi = (email: string) => (email.split("@")[1] ?? "").toLowerCase();
const esempio = (dominio: string) => /(^|\.)(?:example\.(?:com|org|net)|esempio\.it)$/.test(dominio);

/** I residui di una sola riga: al massimo uno per tipo. */
const cercaInRiga = (file: string, riga: number, testo: string, ctx: Contesto): Trovato[] => {
  if (testo.includes(MARCATORE)) return [];
  testo = testo.replace(/esempio-2026/g, "esempio"); // la categoria dei moduli d'esempio non è un residuo
  const trovati: Trovato[] = [];
  const aggiungi = (tipo: TipoResiduo, frammento: string, dettaglio: string) =>
    trovati.push({ tipo, file, riga, frammento, dettaglio });

  const segnaposto = testo.match(SEGNAPOSTO);
  if (segnaposto) aggiungi("segnaposto", segnaposto[0], "da compilare");

  // La regola «esnmore/pn-2026» è insensibile alle maiuscole, le altre no: si cerca con quella esatta e si ripiega sulla prima.
  const parola = testo.match(PAROLE_2026_CASE) ?? testo.match(/esnmore|pn-2026/i);
  if (parola) aggiungi("parola-2026", parola[0], "nome o dato dell'edizione 2026");

  const telefono = testo.match(TELEFONO);
  if (telefono) aggiungi("contatto", telefono[0].trim(), "numero di telefono");
  const dominioEmail = dominioDi(ctx.email);
  for (const m of testo.matchAll(EMAIL)) {
    const d = m[1]!.toLowerCase();
    if (NON_EMAIL.test(m[0]) || esempio(d) || d === dominioEmail) continue;
    aggiungi("contatto", m[0], "indirizzo email diverso da quello dell'edizione");
    break;
  }

  for (const re of LINK_ESTERNI) {
    const m = testo.match(re);
    if (m) {
      aggiungi("link", m[0], "link a un servizio esterno");
      break;
    }
  }
  return trovati;
};

export const cercaInTesto = (file: string, testo: string, ctx: Contesto): Trovato[] =>
  testo.split("\n").flatMap((riga, i) => cercaInRiga(file, i + 1, riga, ctx));

// --- quali file guardare ---

const CARTELLE_ESCLUSE = new Set(["node_modules", "generato", "dist", ".astro", ".git", "test", "tests", "lib-generata"]);
const ESTENSIONI = /\.(?:ya?ml|json|ts|js|mjs|astro|css|html|rules)$/;

const percorsi = (radice: string, cartella: string): string[] => {
  const base = join(radice, cartella);
  try {
    if (!statSync(base).isDirectory()) return [];
  } catch {
    return [];
  }
  const fuori: string[] = [];
  const visita = (dir: string) => {
    for (const nome of readdirSync(dir)) {
      const p = join(dir, nome);
      if (statSync(p).isDirectory()) {
        if (!CARTELLE_ESCLUSE.has(nome)) visita(p);
      } else if (ESTENSIONI.test(nome) && !/\.test\.[tj]s$/.test(nome) && nome !== "package-lock.json") {
        fuori.push(relative(radice, p).split(sep).join("/"));
      }
    }
  };
  visita(base);
  return fuori;
};

const leggiYaml = (radice: string, file: string): Record<string, unknown> => {
  try {
    const v = parse(readFileSync(join(radice, file), "utf8")) as unknown;
    return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
};

const moduliAccesi = (radice: string): string[] => {
  const moduli = leggiYaml(radice, "edizione/moduli.yaml").moduli;
  if (!moduli || typeof moduli !== "object") return [];
  return Object.entries(moduli as Record<string, { acceso?: boolean }>)
    .filter(([, v]) => v?.acceso === true)
    .map(([id]) => id);
};

/** I valori del profilo neutro che una squadra nuova deve sostituire. */
const VALORI_ESEMPIO: { file: string; campo: string; valore: (v: unknown) => boolean; dettaglio: string }[] = [
  { file: "edizione/edizione.yaml", campo: "citta", valore: (v) => Array.isArray(v) && v.includes("La tua città"), dettaglio: "città" },
  { file: "edizione/edizione.yaml", campo: "dominio", valore: (v) => typeof v === "string" && esempio(v), dettaglio: "dominio" },
  { file: "edizione/edizione.yaml", campo: "email", valore: (v) => typeof v === "string" && esempio(dominioDi(v)), dettaglio: "email" },
  { file: "edizione/firebase.yaml", campo: "progetto", valore: (v) => v === "demo-pn", dettaglio: "progetto Firebase" },
];

// I testi di area.yaml sono di tutti i moduli: contano solo le chiavi che il codice controllato (moduli accesi e app) cita davvero.
const AREA_YAML = "comunicazione/contenuti/area.yaml";

const chiaviCitate = (yaml: string, sorgenti: string[]): Set<string> => {
  const chiavi = parse(yaml) as Record<string, unknown>;
  const nonUsate = new Set(chiaviNonUsate(chiavi, sorgenti));
  return new Set(Object.keys(chiavi).filter((k) => !nonUsate.has(k)));
};

/** La chiave di primo livello a cui appartiene una riga (le righe indentate seguono la chiave sopra di loro). */
const chiaveDellaRiga = (yaml: string, riga: number): string => {
  const righe = yaml.split("\n");
  for (let i = riga - 1; i >= 0; i--) {
    const m = righe[i]!.match(/^([^\s#][^:]*):/);
    if (m) return m[1]!.replace(/^["']|["']$/g, "");
  }
  return "";
};

export const controllaEdizione = (radice: string): Trovato[] => {
  const edizione = leggiYaml(radice, "edizione/edizione.yaml");
  const ctx: Contesto = { dominio: String(edizione.dominio ?? ""), email: String(edizione.email ?? "") };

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
    ...moduliAccesi(radice).flatMap((id) => percorsi(radice, `moduli/${id}`)),
  ]);
  const testi = new Map([...file].sort().map((f) => [f, readFileSync(join(radice, f), "utf8")]));
  for (const [f, testo] of testi) {
    const dellArea = f === AREA_YAML ? chiaviCitate(testo, [...testi.entries()].filter(([g]) => g !== AREA_YAML).map(([, t]) => t)) : null;
    const righe = cercaInTesto(f, testo, ctx);
    trovati.push(...(dellArea ? righe.filter((t) => dellArea.has(chiaveDellaRiga(testo, t.riga))) : righe));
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
  `${t.riga ? `riga ${t.riga}: ` : ""}${COSA[t.tipo]} («${t.frammento}»${t.dettaglio && t.tipo === "valore-esempio" ? `, ${t.dettaglio}` : ""})`;

export const testoResiduo = (t: Trovato): string => `${t.file}${t.riga ? " " : ": "}${dettaglioResiduo(t)}`;

export const esito = (trovati: Trovato[]): 0 | 1 => (trovati.some((t) => gravita(t.tipo) === "errore") ? 1 : 0);
