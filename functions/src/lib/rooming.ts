// Rooming dal foglio del WG Alloggi: logica pura (la lettura dell'Excel e la scrittura su Firestore stanno in strumenti/importa-rooming.ts).
// Il foglio ha una scheda per struttura («DAUNIA», «MODERNO», «MODERNO (PRE)», «B&B (POST)»…) e una tabella con le colonne
// «Nome e Cognome», «Tipo stanza», «N° stanza». Le colonne dei documenti d'identità non si leggono mai: si cercano solo queste tre.
import type { Alloggio } from "./lista.js";
import { chiaveNome, indicePersone, trovaPersona, type Alias, type Persona } from "./nomi.js";

export type Periodo = "pre" | "main" | "post";
export type Foglio = { nome: string; righe: string[][] };
export type RigaRooming = { scheda: string; periodo: Periodo; hotel: string; nome: string; tipo: string; stanza: string; riga: number };

/** Dove va scritto il soggiorno nel profilo: il principale (11–13 dicembre) in `alloggio`, gli altri in due campi a parte. */
export const CAMPO_ALLOGGIO: Record<Periodo, "alloggio" | "alloggioPre" | "alloggioPost"> = { main: "alloggio", pre: "alloggioPre", post: "alloggioPost" };
export type AlloggiDi = Partial<Record<(typeof CAMPO_ALLOGGIO)[Periodo], Alloggio>>;

const CAPIENZA: Record<string, number> = { singola: 1, doppia: 2, matrimoniale: 2, twin: 2, tripla: 3, quadrupla: 4 };

/** «MODERNO (PRE)» → hotel «Moderno», periodo pre; «B&B» resta «B&B». Vale anche senza parentesi («MODERNO PRE», «MODERNO - POST»):
 *  una scheda rinominata non deve far finire il soggiorno PRE al posto di quello principale. */
const PERIODO = /[\s(\-–_]+(pre|post)\s*\)?\s*$/i;
export const schedaHotel = (scheda: string): { hotel: string; periodo: Periodo } => {
  const m = PERIODO.exec(scheda);
  const base = scheda.replace(PERIODO, "").trim();
  const hotel = /&/.test(base) || /[a-z]/.test(base) ? base : base.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
  return { hotel, periodo: m ? (m[1]!.toLowerCase() as Periodo) : "main" };
};

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[°º]/g, "").trim();

/** Legge le schede: per ognuna trova la riga di intestazione e raccoglie le persone. Una scheda illeggibile finisce negli errori. */
export const leggiRoomingDaFogli = (fogli: readonly Foglio[]): { righe: RigaRooming[]; errori: string[] } => {
  const righe: RigaRooming[] = [], errori: string[] = [];
  for (const f of fogli) {
    const celle = f.righe.map((r) => r.map((c) => norm(String(c ?? ""))));
    const testa = celle.findIndex((r) => r.some((c) => c.includes("nome") && c.includes("cognome")));
    if (testa < 0) { errori.push(`Scheda «${f.nome}»: non trovo la colonna «Nome e Cognome».`); continue; }
    const h = celle[testa]!;
    const iNome = h.findIndex((c) => c.includes("nome") && c.includes("cognome"));
    const iTipo = h.findIndex((c) => c.includes("tipo") && c.includes("stanza"));
    const iStanza = h.findIndex((c) => c.includes("stanza") && !c.includes("tipo"));
    if (iStanza < 0) { errori.push(`Scheda «${f.nome}»: non trovo la colonna «N° stanza».`); continue; }
    const { hotel, periodo } = schedaHotel(f.nome);
    f.righe.slice(testa + 1).forEach((r, i) => {
      const nome = String(r[iNome] ?? "").trim();
      if (!nome) return;
      const tipo = iTipo >= 0 ? String(r[iTipo] ?? "").trim() : "";
      righe.push({ scheda: f.nome, periodo, hotel, nome, tipo: tipo ? tipo[0]!.toUpperCase() + tipo.slice(1).toLowerCase() : "", stanza: String(r[iStanza] ?? "").trim(), riga: testa + 2 + i });
    });
  }
  return { righe, errori };
};

export type RoomingCalcolato = {
  perUid: Map<string, AlloggiDi>;
  nonAbbinati: { nome: string; scheda: string }[];
  ambigui: { nome: string; scheda: string; uids: string[] }[];
  avvisi: string[];
};

/** Da righe e iscritti a: per ogni persona abbinata il suo soggiorno, con i compagni di stanza (nomi come scritti nel foglio). */
export const calcolaRooming = (righe: readonly RigaRooming[], persone: readonly Persona[], alias?: Alias): RoomingCalcolato => {
  const indice = indicePersone(persone);
  const out: RoomingCalcolato = { perUid: new Map(), nonAbbinati: [], ambigui: [], avvisi: [] };
  // Nel foglio il «N° stanza» riparte da 1 per ogni tipo (Singola 1, Doppia 1, Tripla 1…): la stanza è scheda + tipo + numero.
  const chiaveStanza = (r: RigaRooming) => `${r.scheda}\u0000${r.tipo.toLowerCase()}\u0000${r.stanza}`;
  const stanze = new Map<string, RigaRooming[]>();   // chi ci dorme
  for (const r of righe) if (r.stanza) stanze.set(chiaveStanza(r), [...(stanze.get(chiaveStanza(r)) ?? []), r]);

  for (const [, gruppo] of stanze) {
    const cap = CAPIENZA[gruppo[0]!.tipo.toLowerCase()];
    if (cap && gruppo.length > cap) out.avvisi.push(`Scheda «${gruppo[0]!.scheda}», ${gruppo[0]!.tipo.toLowerCase() || "stanza"} ${gruppo[0]!.stanza}: ${gruppo.length} persone in una ${gruppo[0]!.tipo.toLowerCase()}.`);
  }

  const viste = new Set<string>();
  for (const r of righe) {
    const chiaveDoppia = `${r.scheda}\u0000${chiaveNome(r.nome)}`;
    if (viste.has(chiaveDoppia)) { out.avvisi.push(`Scheda «${r.scheda}», riga ${r.riga}: «${r.nome}» compare due volte (uso la prima).`); continue; }
    viste.add(chiaveDoppia);
    if (!r.stanza) out.avvisi.push(`Scheda «${r.scheda}», riga ${r.riga}: «${r.nome}» senza numero di stanza.`);
    const trovato = trovaPersona(indice, r.nome, alias);
    if (!trovato) { out.nonAbbinati.push({ nome: r.nome, scheda: r.scheda }); continue; }
    if ("ambiguo" in trovato) { out.ambigui.push({ nome: r.nome, scheda: r.scheda, uids: trovato.ambiguo }); continue; }
    const compagni = r.stanza ? (stanze.get(chiaveStanza(r)) ?? []).filter((x) => chiaveNome(x.nome) !== chiaveNome(r.nome)).map((x) => x.nome) : [];
    const soggiorno: Alloggio = { hotel: r.hotel, camera: r.stanza, compagni, ...(r.tipo ? { tipo: r.tipo } : {}) };
    const attuale = out.perUid.get(trovato.uid) ?? {};
    const campo = CAMPO_ALLOGGIO[r.periodo];
    if (attuale[campo]) { out.avvisi.push(`«${r.nome}» ha due soggiorni nello stesso periodo (${attuale[campo]!.hotel} e ${r.hotel}): uso il primo.`); continue; }
    out.perUid.set(trovato.uid, { ...attuale, [campo]: soggiorno });
  }
  return out;
};
