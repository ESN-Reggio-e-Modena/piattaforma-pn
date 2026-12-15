// Turni colazione dal file del B&B Hotel («TURNI COLAZIONE»): logica pura (la lettura dell'Excel e la scrittura su Firestore
// stanno in strumenti/importa-colazioni.ts). Ogni scheda è un giorno («Sabato 1212», «Domenica 1312») con una tabella per turno,
// affiancate: sopra ogni coppia di colonne il titolo «SABATO 12/12 - TURNO 1 (7:00 - 7:30)», poi «NOME e COGNOME | RUOLO».
import { indicePersone, trovaPersona, type Alias, type Persona } from "./nomi.js";
import type { Foglio } from "./rooming.js";

export type GiornoColazione = "sab" | "dom";
/** Una colazione di una persona: il giorno, il turno (1, 2, 3) e l'orario («07:30»–«08:00»). */
export type Colazione = { giorno: GiornoColazione; turno: number; inizio: string; fine: string };
export const CAMPO_COLAZIONE = "colazione";

export type RigaColazione = { scheda: string; nome: string; ruolo: string } & Colazione;

const GIORNI: Record<string, GiornoColazione> = { sabato: "sab", domenica: "dom" };
// «SABATO 12/12 - TURNO 1 (7:00 - 7:30)»: il trattino può essere lungo, le ore con i due punti o il punto
const TITOLO = /^\s*(sabato|domenica)\b.*?\bturno\s*(\d+)\s*\(\s*(\d{1,2})[:.](\d{2})\s*[-–]\s*(\d{1,2})[:.](\d{2})\s*\)/i;
const ora = (h: string, m: string) => `${h.padStart(2, "0")}:${m}`;
const pulito = (v: unknown) => String(v ?? "").replace(/\s+/g, " ").trim();

/** Legge le schede: ogni cella-titolo apre una colonna di nomi (il ruolo sta nella colonna a destra) fino al titolo seguente o alla fine. */
export const leggiColazioniDaFogli = (fogli: readonly Foglio[]): { righe: RigaColazione[]; errori: string[] } => {
  const righe: RigaColazione[] = [], errori: string[] = [];
  for (const f of fogli) {
    let titoli = 0;
    f.righe.forEach((r, i) => r.forEach((cella, col) => {
      const m = TITOLO.exec(pulito(cella));
      if (!m) return;
      titoli++;
      const t: Colazione = { giorno: GIORNI[m[1]!.toLowerCase()]!, turno: Number(m[2]), inizio: ora(m[3]!, m[4]!), fine: ora(m[5]!, m[6]!) };
      for (let k = i + 1; k < f.righe.length; k++) {
        const nome = pulito(f.righe[k]?.[col]);
        if (!nome) continue;
        if (/^nome\b/i.test(nome) || TITOLO.test(nome)) continue;   // intestazione «NOME e COGNOME»
        righe.push({ scheda: f.nome, nome, ruolo: pulito(f.righe[k]?.[col + 1]), ...t });
      }
    }));
    if (!titoli) errori.push(`Scheda «${f.nome}»: non trovo nessun titolo tipo «SABATO 12/12 - TURNO 1 (7:00 - 7:30)».`);
  }
  return { righe, errori };
};

export type ColazioniCalcolate = {
  perUid: Map<string, Colazione[]>;
  nonAbbinati: { nome: string; scheda: string }[];
  ambigui: { nome: string; scheda: string; uids: string[] }[];
  avvisi: string[];
};

/** Da righe e iscritti a: per ogni persona abbinata le sue colazioni (sabato, poi domenica). Nomi omonimi o scritti in modo diverso non si abbinano. */
export const calcolaColazioni = (righe: readonly RigaColazione[], persone: readonly Persona[], alias?: Alias): ColazioniCalcolate => {
  const indice = indicePersone(persone);
  const out: ColazioniCalcolate = { perUid: new Map(), nonAbbinati: [], ambigui: [], avvisi: [] };
  for (const r of righe) {
    const trovato = trovaPersona(indice, r.nome, alias);
    if (!trovato) { out.nonAbbinati.push({ nome: r.nome, scheda: r.scheda }); continue; }
    if ("ambiguo" in trovato) { out.ambigui.push({ nome: r.nome, scheda: r.scheda, uids: trovato.ambiguo }); continue; }
    const attuali = out.perUid.get(trovato.uid) ?? [];
    if (attuali.some((c) => c.giorno === r.giorno)) { out.avvisi.push(`«${r.nome}» ha due turni colazione lo stesso giorno (${r.giorno === "sab" ? "sabato" : "domenica"}): uso il primo.`); continue; }
    out.perUid.set(trovato.uid, [...attuali, { giorno: r.giorno, turno: r.turno, inizio: r.inizio, fine: r.fine }].sort((a, b) => (a.giorno === b.giorno ? 0 : a.giorno === "sab" ? -1 : 1)));
  }
  return out;
};

/** Chi ha un solo giorno su due (probabile dimenticanza nel file): per l'anteprima. */
export const conUnSoloGiorno = (c: ColazioniCalcolate, nomeDi: (uid: string) => string): string[] =>
  [...c.perUid].filter(([, v]) => v.length === 1).map(([uid, v]) => `${nomeDi(uid)}: solo ${v[0]!.giorno === "sab" ? "sabato" : "domenica"}`);
