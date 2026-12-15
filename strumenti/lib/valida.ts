// Validatore della cartella comunicazione/: lo esegue la GitHub Action prima di ogni deploy.
// Gli errori fermano la pubblicazione; gli avvisi (link che non rispondono) no.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";
import { LineCounter, parseDocument, isMap } from "yaml";
import { schemaPer } from "../../app/src/schemi.js";
import { EDIZIONE } from "../../generato/edizione.generata.js";

export type Esito = { errori: string[]; avvisi: string[] };

const MB = 1024 * 1024;
const VIETATI = [".js", ".mjs", ".cjs", ".ts", ".html", ".htm", ".css", ".bat", ".sh", ".zip", ".xlsx", ".csv", ".exe"];
const TAG_AMMESSI = new Set(["strong", "b", "em", "i", "br", "a", "span", "small", "u"]);
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const TELEFONO = /\+?\d[\d \t]{8,}\d/;
const URL = /https:\/\/[^\s"'<>)]+/g;
const DOMINIO_EDIZIONE = EDIZIONE.email.split("@")[1]!.toLowerCase();

const mb = (byte: number) => (byte / MB).toFixed(1).replace(".", ",");

const elenca = (dir: string): string[] =>
  !existsSync(dir) ? [] : readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? elenca(join(dir, e.name)) : e.name.startsWith(".") ? [] : [join(dir, e.name)]);

const togliHtml = (s: string) => s.replace(/<[^>]*>/g, "").trim();

/** Controlla schema e contenuto di un file YAML; restituisce gli errori con il numero di riga. */
const validaYaml = (nome: string, sorgente: string): string[] => {
  const righe = new LineCounter();
  const doc = parseDocument(sorgente, { lineCounter: righe, prettyErrors: false });
  if (doc.errors.length) {
    const riga = righe.linePos(doc.errors[0].pos[0]).line;
    return [`${nome} riga ${riga}: il file non è YAML valido (${doc.errors[0].code})`];
  }
  const dati = doc.toJS();
  const esito = schemaPer(nome).safeParse(dati);
  if (esito.success) return [];
  return esito.error.issues.map((issue) => {
    const percorso = issue.path as (string | number)[];
    // il nodo più profondo che esiste davvero nel file, per dare la riga
    let nodo: unknown = null;
    for (let i = percorso.length; i >= 0 && !nodo; i--) nodo = i === 0 ? doc.contents : doc.getIn(percorso.slice(0, i), true);
    const inizio = (nodo as { range?: [number] } | null)?.range?.[0] ?? 0;
    const riga = righe.linePos(inizio).line;
    let messaggio = issue.message;
    if (/^manca il testo in (inglese|italiano)/.test(messaggio) && percorso.length) {
      const genitore = doc.getIn(percorso.slice(0, -1));
      const altro = isMap(genitore) ? String(genitore.get(percorso.at(-1) === "en" ? "it" : "en") ?? "") : "";
      if (altro) messaggio += ` di '${togliHtml(altro)}'`;
    } else if (percorso.length) {
      messaggio = `${percorso.join(".")}: ${messaggio}`;
    }
    return `${nome} riga ${riga}: ${messaggio}`;
  });
};

/** Controlli sul testo grezzo di un file: email personali, telefoni, HTML non ammesso. */
const validaTesto = (nome: string, sorgente: string): string[] => {
  const errori: string[] = [];
  sorgente.split("\n").forEach((riga, i) => {
    const pulita = riga.replace(URL, "");
    for (const email of pulita.match(EMAIL) ?? []) {
      if (!email.toLowerCase().endsWith("@" + DOMINIO_EDIZIONE)) errori.push(`${nome} riga ${i + 1}: contiene un indirizzo email personale (${email})`);
    }
    if (TELEFONO.test(pulita)) errori.push(`${nome} riga ${i + 1}: contiene un numero di telefono`);
    for (const m of riga.matchAll(/<\/?([a-zA-Z][\w-]*)/g)) {
      if (!TAG_AMMESSI.has(m[1].toLowerCase())) { errori.push(`${nome} riga ${i + 1}: contiene HTML non ammesso (<${m[1]}>)`); break; }
    }
    if (/\son\w+\s*=|javascript:/i.test(riga)) errori.push(`${nome} riga ${i + 1}: contiene HTML non ammesso (script)`);
  });
  return errori;
};

const linkRisponde = async (url: string): Promise<string | null> => {
  const prova = async (metodo: string) => {
    const r = await fetch(url, { method: metodo, redirect: "follow", signal: AbortSignal.timeout(5000) });
    return r.status < 400 ? null : `stato ${r.status}`;
  };
  try {
    return (await prova("HEAD")) && (await prova("GET"));
  } catch (e) {
    return (e as Error).name === "TimeoutError" ? "nessuna risposta in 5 secondi" : "connessione non riuscita";
  }
};

export const valida = async (cartella: string, opzioni: { rete: boolean } = { rete: true }): Promise<Esito> => {
  const errori: string[] = [];
  const avvisi: string[] = [];
  const file = elenca(cartella);
  const link = new Map<string, string>(); // url → file che lo cita

  for (const percorso of file) {
    const rel = relative(cartella, percorso).split(sep).join("/");   // sempre con «/», anche su Windows
    const ext = extname(percorso).toLowerCase();
    const peso = statSync(percorso).size;
    if (VIETATI.includes(ext)) { errori.push(`${rel}: in comunicazione/ non si mettono file ${ext}`); continue; }
    if (rel.startsWith("materiali/") && ext === ".pdf" && peso > 3 * MB) errori.push(`${rel} pesa ${mb(peso)} MB: il massimo è 3 MB`);
    if (rel.startsWith("immagini/") && peso > 2 * MB) errori.push(`${rel} pesa ${mb(peso)} MB: il massimo è 2 MB`);
    if ([".yaml", ".yml", ".md"].includes(ext)) {
      const sorgente = readFileSync(percorso, "utf8");
      errori.push(...validaTesto(rel, sorgente));
      if (rel.startsWith("contenuti/") && ext !== ".md") {
        const nome = relative(join(cartella, "contenuti"), percorso).split(sep).join("/");
        errori.push(...validaYaml(nome, sorgente));
        for (const url of sorgente.match(URL) ?? []) if (!link.has(url)) link.set(url, nome);
      }
    }
  }

  // immagini e PDF citati da area.yaml
  const areaFile = join(cartella, "contenuti", "area.yaml");
  if (existsSync(areaFile)) {
    const sezioni = parseDocument(readFileSync(areaFile, "utf8")).toJS();
    if (Array.isArray(sezioni)) for (const s of sezioni) {
      if (s?.immagine && !existsSync(join(cartella, "immagini", s.immagine))) errori.push(`area.yaml: l'immagine '${s.immagine}' non esiste in comunicazione/immagini`);
      if (s?.file && !existsSync(join(cartella, "materiali", s.file))) errori.push(`area.yaml: il PDF '${s.file}' non esiste in comunicazione/materiali`);
    }
  }

  if (opzioni.rete) {
    const risposte = await Promise.all([...link].map(async ([url, nome]) => [url, nome, await linkRisponde(url)] as const));
    for (const [url, nome, problema] of risposte) if (problema) avvisi.push(`${nome}: il link ${url} non risponde (${problema})`);
  }
  return { errori, avvisi };
};
