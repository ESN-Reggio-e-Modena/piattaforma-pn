// Chi, tra gli iscritti all'evento, ha fatto almeno un accesso (logica pura, per il pannello admin).
export type Iscritto = { uid: string; email?: string; nome?: string; cognome?: string; sezione?: string; categoria?: string; gruppo?: string; pack?: number | null; badge?: boolean; intolleranze?: string[]; alloggi?: Alloggio[] };
/** Dove dorme una persona: un periodo (Pre, principale, Post; per OC e Staff una notte), l'hotel o la casa, la camera e i compagni. */
export type Alloggio = { periodo: string; hotel: string; camera: string; con: string[] };
/** Gli account di prova (strumenti/account-prova-prod.ts): stanno a parte nel pannello e non contano nei totali. */
export const eAccountProva = (email: unknown): boolean => /^prova-[a-z]+@example\.com$/i.test(String(email ?? ""));
export type AccessoUtente = { uid: string; ultimoAccesso: number | null };
export type RigaAccessi = {
  uid: string; email: string; nome: string; cognome: string; sezione: string; categoria: string; gruppo: string;
  acceduto: boolean; ultimoAccesso: number | null; consenso: boolean; badge: boolean;
  pack: number | null;   // pack Fee Feste acquistato (1–6), null per gli altri o se non ancora noto
  prova: boolean;   // account di prova
  alloggi: Alloggio[];   // rooming dei partecipanti (hotel, camera, compagni) e notti di OC e Staff
  intolleranze: string[];   // dal file iscritti, già in forma normalizzata («gluten-free»): il pannello le mostra e permette di filtrarle
};
export type Riepilogo = { totale: number; acceduti: number; nonAcceduti: number; badge: number; righe: RigaAccessi[] };

type Soggiorno = { hotel?: string; camera?: string; tipo?: string; compagni?: string[] };
type NotteOc = { notte?: string; dove?: string; con?: string[] };
const testi = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && !!x.trim()) : []);
/** Mette in un solo elenco il rooming (Pre, principale, Post) e le notti di OC e Staff, come sono nel profilo. */
export const alloggiDelProfilo = (d: { alloggioPre?: Soggiorno | null; alloggio?: Soggiorno | null; alloggioPost?: Soggiorno | null; ocNotti?: NotteOc[] | null }): Alloggio[] => {
  const da = (periodo: string, s?: Soggiorno | null): Alloggio[] => (s?.hotel ? [{ periodo, hotel: s.hotel.trim(), camera: [s.tipo, s.camera].filter(Boolean).join(" "), con: testi(s.compagni) }] : []);
  const notti = (Array.isArray(d.ocNotti) ? d.ocNotti : []).filter((n) => n?.dove).map((n): Alloggio => ({ periodo: String(n.notte ?? ""), hotel: String(n.dove).trim(), camera: "", con: testi(n.con) }));
  return [...da("Pre", d.alloggioPre), ...da("", d.alloggio), ...da("Post", d.alloggioPost), ...notti];
};

/** Un account creato dall'import non ha un ultimo accesso finché la persona non entra; i consensi si danno al primo ingresso. */
export const riepilogoAccessi = (iscritti: Iscritto[], utenti: AccessoUtente[], conConsenso: Set<string>): Riepilogo => {
  const ultimo = new Map(utenti.map((u) => [u.uid, u.ultimoAccesso]));
  const righe = iscritti.map((p): RigaAccessi => {
    const quando = ultimo.get(p.uid) ?? null;
    return {
      uid: p.uid, email: p.email ?? "", nome: p.nome ?? "", cognome: p.cognome ?? "", sezione: p.sezione ?? "", categoria: p.categoria ?? "", gruppo: p.gruppo ?? "",
      acceduto: quando !== null, ultimoAccesso: quando, consenso: conConsenso.has(p.uid), prova: eAccountProva(p.email), badge: p.badge === true, pack: typeof p.pack === "number" ? p.pack : null, alloggi: Array.isArray(p.alloggi) ? p.alloggi : [], intolleranze: Array.isArray(p.intolleranze) ? p.intolleranze.filter((x): x is string => typeof x === "string" && !!x) : [],
    };
  }).sort((a, b) => `${a.cognome} ${a.nome}`.localeCompare(`${b.cognome} ${b.nome}`, "it"));
  const vere = righe.filter((r) => !r.prova);   // i totali non contano gli account di prova
  const acceduti = vere.filter((r) => r.acceduto).length;
  return { totale: vere.length, acceduti, nonAcceduti: vere.length - acceduti, badge: vere.filter((r) => r.badge).length, righe };
};
