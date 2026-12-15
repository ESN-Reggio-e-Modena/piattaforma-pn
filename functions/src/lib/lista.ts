// Lettura dell'Excel del WG Iscrizioni e confronto con la lista attuale.
// Le colonne si riconoscono dall'intestazione, comprese quelle del rooming.
import readXlsxFile from "read-excel-file/node";
import { gruppoDa, type Gruppo } from "./gruppi.js";
import { COLONNE } from "./import.generato.js";
import { normalizzaEmail, uidDa } from "./uid.js";

/** Un soggiorno: hotel, numero di camera, tipo (Singola, Doppia, Tripla…) e i nomi di chi la condivide. `tipo` arriva solo dal rooming. */
export type Alloggio = { hotel: string; camera: string; compagni: string[]; tipo?: string };
export type Riga = {
  riga: number; email: string; uid: string; nome: string; cognome: string; sezione: string;
  categoria: string; gruppo: Gruppo; intolleranze: string[]; alloggio: Alloggio | null; pacchetti: string[]; pack: number | null;
  off: boolean | null;   // colonna «OFF» (SI/NO): ha acquistato i biglietti OFF; null = il file non ha la colonna (il campo non si tocca)
  presenti?: string[];   // quali colonne opzionali c'erano nel file: le altre non si toccano
};
export type ErroreRiga = { riga: number; messaggio: string };
export type Differenze = {
  nuovi: Riga[];
  modificati: { riga: Riga; campi: string[] }[];
  rimossi: { uid: string; email: string }[];
};

/** Oltre questa quota di iscritti tolti, la conferma dell'import chiede una spunta esplicita (R8). */
export const SOGLIA_RIMOZIONI = 0.1;

const EMAIL_VALIDA = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
// "Gluten free, Lactose free" → due intolleranze
const SEPARATORI_INTOLLERANZE = /[,;/+]|\be\b|\band\b/i;

export const slugIntolleranza = (testo: string): string =>
  String(testo ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/**
 * Cella "Pre" o "Post" dell'Excel → codice del pacchetto (R20), oppure null se la persona non ne ha.
 * Esempi visti nei file: "PACKAGE 2: Dinner + Accommodation (if you arrive after 17)", "Package 7", "/", "".
 */
export const codicePacchetto = (testo: string, tipo: "PRE" | "POST"): string | null => {
  // il numero conta solo se segue «package»: in «arrive after 17» il 17 non è un pacchetto
  const m = /\bpackage\s*(\d+)/i.exec(String(testo ?? ""));
  if (!m) return null;
  const n = Number(m[1]);
  // catalogo della PN: Pre 1–5, Post 6–8; un numero fuori catalogo è un errore di battitura, non un pacchetto
  const [min, max] = tipo === "PRE" ? [1, 5] : [6, 8];
  return n >= min && n <= max ? `${tipo}_${n}` : null;
};

/** Cella «Pack» delle Fee Feste ("Pack 4", "PACK 2: …", "4") → numero da 1 a 6, altrimenti null. */
export const numeroPack = (testo: string): number | null => {
  const m = /\b([1-6])\b/.exec(String(testo ?? ""));
  return m ? Number(m[1]) : null;
};

const dividi = (testo: string, sep: RegExp) => testo.split(sep).map((v) => v.trim()).filter(Boolean);

/** Primo foglio dell'Excel → righe valide ed errori per riga. Lancia un errore se manca la colonna email. */
export const leggiLista = async (file: Buffer): Promise<{ righe: Riga[]; errori: ErroreRiga[] }> => {
  const letto = (await readXlsxFile(file)) as unknown;
  const fogli = letto as { data?: unknown[][] }[] | unknown[][];
  const dati = (Array.isArray((fogli[0] as { data?: unknown[][] })?.data)
    ? (fogli[0] as { data: unknown[][] }).data
    : fogli) as unknown[][];
  const tabella = dati.map((r) => r.map((c) => (c == null ? "" : String(c).trim())));

  const testa = (tabella[0] ?? []).map((h) => h.toLowerCase());
  const ESATTI = new Set(["pre", "post"]);
  const trova = (campo: string): number => {
    const alias = COLONNE[campo] ?? [];
    // prima l'intestazione esatta: «Pre» non deve perdere contro «Check pagamenti PRE & POST»
    const esatta = testa.findIndex((h) => alias.includes(h));
    if (esatta >= 0 || ESATTI.has(campo)) return esatta;
    return testa.findIndex((h) => alias.some((x) => h.includes(x)));
  };
  const iE = trova("email");
  if (iE < 0) throw new Error("Nella lista manca una colonna con 'email' nell'intestazione");
  const iC = trova("cognome");
  const iN = testa.findIndex((h, i) => i !== iC && (COLONNE.nome ?? []).some((x) => h === x || h.includes(x)));
  const iS = trova("sezione");
  const iK = trova("categoria");
  const iI = trova("intolleranze");
  const iH = trova("hotel");
  const iM = trova("compagni");
  const iPre = trova("pre");
  const iPost = trova("post");
  const iPack = trova("pack");
  const iOff = trova("off");
  const iR = trova("camera");
  const presenti = [
    ...(["nome", "cognome", "sezione", "categoria"] as const).filter((c) => trova(c) >= 0),
    ...(iK >= 0 ? ["gruppo"] : []),
    ...(iI >= 0 ? ["intolleranze"] : []),
    ...(iH >= 0 ? ["alloggio"] : []),
    ...(iPre >= 0 || iPost >= 0 ? ["pacchetti"] : []),
    ...(iPack >= 0 ? ["pack"] : []),
    ...(iOff >= 0 ? ["off"] : []),
  ];

  const righe: Riga[] = [];
  const errori: ErroreRiga[] = [];
  const viste = new Map<string, number>();

  tabella.slice(1).forEach((c, i) => {
    const numero = i + 2;
    if (!c.some((v) => v)) return; // riga vuota
    const v = (k: number) => (k >= 0 ? c[k] ?? "" : "");
    const email = normalizzaEmail(v(iE));
    if (!EMAIL_VALIDA.test(email)) return void errori.push({ riga: numero, messaggio: "Email non valida" });
    const prima = viste.get(email);
    if (prima) return void errori.push({ riga: numero, messaggio: `Email ripetuta (già alla riga ${prima})` });
    viste.set(email, numero);
    const hotel = v(iH);
    righe.push({
      riga: numero, email, uid: uidDa(email), nome: v(iN), cognome: v(iC), sezione: v(iS),
      categoria: v(iK), gruppo: gruppoDa(v(iK)),
      intolleranze: [...new Set(dividi(v(iI), SEPARATORI_INTOLLERANZE).map(slugIntolleranza).filter(Boolean))],
      alloggio: hotel ? { hotel, camera: v(iR), compagni: dividi(v(iM), /[,;]/) } : null,
      pacchetti: [codicePacchetto(v(iPre), "PRE"), codicePacchetto(v(iPost), "POST")].filter((x): x is string => !!x),
      pack: gruppoDa(v(iK)) === "fee" ? numeroPack(v(iPack)) : null,
      off: iOff >= 0 ? /^(si|sì|s|yes|y|x|true|1)$/i.test(v(iOff).trim()) : null,
      presenti,
    });
  });
  return { righe, errori };
};

const CAMPI = ["nome", "cognome", "sezione", "categoria", "gruppo", "intolleranze", "alloggio", "pacchetti", "pack", "off"] as const;
const uguale = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/** Confronta la lista attuale (uid → documento partecipanti) con le righe nuove. */
export const calcolaDifferenze = (attuali: Map<string, Record<string, unknown>>, nuove: Riga[]): Differenze => {
  const d: Differenze = { nuovi: [], modificati: [], rimossi: [] };
  const presenti = new Set<string>();
  for (const riga of nuove) {
    presenti.add(riga.uid);
    const doc = attuali.get(riga.uid);
    if (!doc) { d.nuovi.push(riga); continue; }
    // pacchetti è arrivato il 24/11: un documento senza il campo vale come "nessun pacchetto"
    const attuale = (k: (typeof CAMPI)[number]) => (k === "pacchetti" ? doc[k] ?? [] : k === "pack" ? doc[k] ?? null : k === "off" ? doc[k] === true : doc[k]);
    // L'alloggio arriva dallo strumento del rooming (strumenti/importa-rooming.ts): se l'Excel degli iscritti non ha
    // la colonna hotel (alloggio null) non lo tocca e non lo conta come modifica, così un nuovo import non cancella il rooming.
    const colonne = new Set(riga.presenti ?? CAMPI);
    const campi: string[] = CAMPI.filter((k) => colonne.has(k) && !(k === "alloggio" && riga.alloggio === null) && !(k === "off" && (riga.off ?? null) === null) && !uguale(attuale(k), riga[k]));
    if (doc.attivo === false) campi.push("attivo");
    if (campi.length) d.modificati.push({ riga, campi });
  }
  for (const [uid, doc] of attuali) {
    if (!presenti.has(uid) && doc.attivo !== false) d.rimossi.push({ uid, email: String(doc.email ?? "") });
  }
  return d;
};
