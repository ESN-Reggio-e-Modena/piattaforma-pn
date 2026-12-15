// «Riassunto ISCRIZIONI» del WG Alloggi & Iscrizioni → lista piatta per importa-iscritti.ts.
// Il file ha una scheda per tipologia, intestazione su due righe (WG sopra, campo sotto) e, nei delegati,
// la sezione scritta una volta sola per coppia (celle unite). Qui teniamo solo i campi che servono all'app:
// telefono, nascita e documento restano fuori (minimizzazione).

export type Foglio = { sheet: string; data: unknown[][] };
export type RigaLista = {
  email: string; nome: string; cognome: string; sezione: string; categoria: string; intolleranze: string; pre: string; post: string;
  /** Solo Fee Feste: cella «Pacchetto» così com'è (es. «PACK 5»); l'import la legge con numeroPack. */
  pack: string;
  scheda: string; riga: number;
};

/** Scheda del Riassunto → categoria dell'app (vedi gruppi.ts: tutte nel gruppo "partecipante", tranne FESTE nel gruppo "fee"). */
export const CATEGORIA_PER_SCHEDA: Record<string, string> = {
  "DELEGATI": "DELEGATO DI SEZIONE",
  "CD & SGT": "CONSIGLIO DIRETTIVO",
  "CT": "CHAIRING TEAM",
  "PTI": "PARTECIPANTE A TITOLO INDIVIDUALE",
  "ALUMNI": "ALUMNO",
  "BS": "BOARD SUPPORTER",
  "IG": "INTERNATIONAL GUEST",
  "RELAX": "FEE RELAX",
  "FESTE": "FEE FESTE",
};
/** Schede in cui la colonna A è un ruolo e non una sezione. */
const SCHEDE_CON_RUOLO = new Set(["CD & SGT", "CT"]);

const testo = (v: unknown) => String(v ?? "").replace(/​/g, "").replace(/\s+/g, " ").trim();
/** «/», «-» e simili valgono come vuoto. */
const vuotoSeSegnaposto = (v: string) => (/^[\/\-–—.]*$/.test(v) ? "" : v);

/** Categoria di una riga: nel CD la riga del Segretariato ha una categoria propria. */
export const categoriaDi = (scheda: string, colonnaA: string): string | null => {
  const base = CATEGORIA_PER_SCHEDA[scheda.trim().toUpperCase()];
  if (!base) return null;
  if (base === "CONSIGLIO DIRETTIVO" && /segretariat/i.test(colonnaA)) return "SEGRETARIATO";
  return base;
};

export const convertiRiassunto = (fogli: Foglio[]): { righe: RigaLista[]; avvisi: string[] } => {
  const righe: RigaLista[] = [];
  const avvisi: string[] = [];
  for (const f of fogli) {
    const scheda = f.sheet.trim();
    if (!CATEGORIA_PER_SCHEDA[scheda.toUpperCase()]) { avvisi.push(`Scheda «${scheda}» ignorata: non è una tipologia nota`); continue; }
    const campi = (f.data[1] ?? []).map((h) => testo(h).toLowerCase());
    const col = (nome: string) => campi.findIndex((h) => h === nome);
    const c = { mail: col("mail"), esigenze: col("esigenze alimentari"), pre: col("pre"), post: col("post"), pack: col("pacchetto") };
    if (c.mail < 0) { avvisi.push(`Scheda «${scheda}»: manca la colonna «Mail» nella seconda riga`); continue; }
    let sezionePrecedente = "";
    f.data.slice(2).forEach((r, i) => {
      const v = (k: number) => (k >= 0 ? testo(r[k]) : "");
      const nomeCompleto = v(1), email = v(c.mail).toLowerCase();
      if (!nomeCompleto && !email) return;
      const colonnaA = v(0);
      const conRuolo = SCHEDE_CON_RUOLO.has(scheda.toUpperCase());
      // celle unite: la sezione vale anche per la riga sotto
      const sezione = conRuolo ? "ESN Italia" : (colonnaA || sezionePrecedente);
      if (!conRuolo && colonnaA) sezionePrecedente = colonnaA;
      if (!conRuolo && !sezione) avvisi.push(`${scheda}, riga ${i + 3}: sezione mancante`);
      righe.push({
        email, nome: nomeCompleto, cognome: "", sezione,
        categoria: categoriaDi(scheda, colonnaA)!,
        intolleranze: vuotoSeSegnaposto(v(c.esigenze)), pre: vuotoSeSegnaposto(v(c.pre)), post: vuotoSeSegnaposto(v(c.post)),
        pack: vuotoSeSegnaposto(v(c.pack)), scheda, riga: i + 3,
      });
    });
  }
  return { righe, avvisi };
};

/** Lista piatta già nel formato dell'import (es. OC e Staff da iscritti.xlsx): prima scheda, intestazione su una riga. */
export const leggiListaPiatta = (f: Foglio): RigaLista[] => {
  const testa = (f.data[0] ?? []).map((h) => testo(h).toLowerCase());
  const col = (...n: string[]) => testa.findIndex((h) => n.some((x) => h === x || h.includes(x)));
  const c = { email: col("email", "mail"), nome: col("nome"), cognome: col("cognome"), sezione: col("sezione"), categoria: col("categoria"), intolleranze: col("intolleranz") };
  return f.data.slice(1).map((r, i) => {
    const v = (k: number) => (k >= 0 ? testo(r[k]) : "");
    return { email: v(c.email).toLowerCase(), nome: v(c.nome), cognome: v(c.cognome), sezione: v(c.sezione), categoria: v(c.categoria),
      intolleranze: vuotoSeSegnaposto(v(c.intolleranze)), pre: "", post: "", pack: "", scheda: f.sheet, riga: i + 2 };
  }).filter((r) => r.email || r.nome);
};

/** Email ripetute tra le liste unite: le segnala con scheda e riga (l'import le rifiuterebbe comunque). */
export const doppioni = (righe: RigaLista[]): string[] => {
  const viste = new Map<string, RigaLista>();
  const out: string[] = [];
  for (const r of righe) {
    const p = viste.get(r.email);
    if (r.email && p) out.push(`Email ripetuta: ${p.scheda} riga ${p.riga} e ${r.scheda} riga ${r.riga}`);
    else viste.set(r.email, r);
  }
  return out;
};

const nomeConfrontabile = (r: Pick<RigaLista, "nome" | "cognome">) =>
  `${r.nome} ${r.cognome}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

/**
 * Unisce una lista aggiunta (OC e Staff) al Riassunto. Chi è già nel Riassunto con lo stesso nome ma un'altra email
 * (es. il CD con l'indirizzo @esn.it di ruolo) viene saltato: vale l'email dell'iscrizione ufficiale.
 */
export const unisci = (base: RigaLista[], aggiunte: RigaLista[]): { righe: RigaLista[]; avvisi: string[] } => {
  const nomi = new Map(base.map((r) => [nomeConfrontabile(r), r]));
  const avvisi: string[] = [];
  const tenute = aggiunte.filter((r) => {
    const gia = nomi.get(nomeConfrontabile(r));
    if (gia && gia.email !== r.email) { avvisi.push(`${r.scheda} riga ${r.riga}: già nel Riassunto (${gia.scheda} riga ${gia.riga}) con un'altra email, saltata`); return false; }
    if (!r.categoria) avvisi.push(`${r.scheda} riga ${r.riga}: senza categoria, finirà nel gruppo "partecipante"`);
    return true;
  });
  return { righe: [...base, ...tenute], avvisi };
};
