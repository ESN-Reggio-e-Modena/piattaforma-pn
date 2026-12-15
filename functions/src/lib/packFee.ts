// Pack delle Fee Feste dalla scheda «FESTE» del file di check-in: logica pura (la lettura dell'Excel e la scrittura su Firestore
// stanno in strumenti/aggiorna-pack-fee.ts). La scheda ha «NOME e COGNOME» e «PACCHETTO» («PACK 5»), senza email: si abbina per nome.
import { numeroPack } from "./lista.js";
import { indicePersone, trovaPersona, type Alias, type Persona } from "./nomi.js";
import type { Foglio } from "./rooming.js";

export type RigaPack = { nome: string; sezione: string; pack: number | null; testo: string };
export type PersonaFee = Persona & { pack: number | null };

const pulito = (v: unknown) => String(v ?? "").replace(/\s+/g, " ").trim();

/** Trova la scheda con le colonne «NOME e COGNOME» e «PACCHETTO» (di solito «FESTE») e ne legge le righe con un nome. */
export const leggiPackFee = (fogli: readonly Foglio[]): { righe: RigaPack[]; errori: string[] } => {
  for (const f of fogli) {
    const testa = (f.righe[0] ?? []).map((h) => pulito(h).toLowerCase());
    const iN = testa.findIndex((h) => h.includes("nome"));
    const iP = testa.findIndex((h) => h === "pacchetto" || h === "pack");
    if (iN < 0 || iP < 0) continue;
    const iS = testa.findIndex((h) => h.includes("sezione"));
    const righe = f.righe.slice(1)
      .filter((r) => pulito(r[iN]))
      .map((r) => ({ nome: pulito(r[iN]), sezione: iS >= 0 ? pulito(r[iS]) : "", pack: numeroPack(pulito(r[iP])), testo: pulito(r[iP]) }));
    return { righe, errori: [] };
  }
  return { righe: [], errori: ["Non trovo una scheda con le colonne «NOME e COGNOME» e «PACCHETTO»."] };
};

export type EsitoPack = {
  /** Chi ha un pack diverso da quello nel database (o non ne ha ancora). */
  daScrivere: { uid: string; nome: string; prima: number | null; dopo: number }[];
  /** Chi ha già il pack giusto. */
  giaGiusti: number;
  nonAbbinati: RigaPack[];
  ambigui: { riga: RigaPack; uids: string[] }[];
  /** Righe del file senza un numero di pack valido (1–6). */
  senzaPack: RigaPack[];
  /** Fee Feste nel database che non compaiono nel file: restano come sono. */
  nonNelFile: PersonaFee[];
};

export const calcolaPackFee = (righe: readonly RigaPack[], fee: readonly PersonaFee[], alias?: Alias): EsitoPack => {
  const indice = indicePersone(fee);
  const perUid = new Map(fee.map((p) => [p.uid, p]));
  const esito: EsitoPack = { daScrivere: [], giaGiusti: 0, nonAbbinati: [], ambigui: [], senzaPack: [], nonNelFile: [] };
  const visti = new Set<string>();
  for (const r of righe) {
    if (r.pack == null) { esito.senzaPack.push(r); continue; }
    const a = trovaPersona(indice, r.nome, alias);
    if (!a) { esito.nonAbbinati.push(r); continue; }
    if ("ambiguo" in a) { esito.ambigui.push({ riga: r, uids: a.ambiguo }); continue; }
    visti.add(a.uid);
    const p = perUid.get(a.uid)!;
    if (p.pack === r.pack) esito.giaGiusti++;
    else esito.daScrivere.push({ uid: a.uid, nome: `${p.nome} ${p.cognome}`, prima: p.pack, dopo: r.pack });
  }
  esito.nonNelFile = fee.filter((p) => !visti.has(p.uid));
  return esito;
};
