// I3 della revisione: offline il token scaduto non si può rinnovare e getIdTokenResult() fallisce.
// Ricordiamo gli ultimi claim buoni dello stesso utente per aprire l'area dalla cache (Firestore e badge sono già offline).
type Memoria = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type Utente = { uid: string; getIdTokenResult: () => Promise<{ claims: Record<string, unknown> }> };
const CHIAVE = "pn-claims";

export const leggiClaims = async (u: Utente, memoria: Memoria | null): Promise<Record<string, unknown>> => {
  try {
    const { claims } = await u.getIdTokenResult();
    try { memoria?.setItem(CHIAVE, JSON.stringify({ uid: u.uid, claims })); } catch { /* memoria piena o vietata */ }
    return claims;
  } catch (e) {
    if ((e as { code?: string }).code !== "auth/network-request-failed") throw e;
    let salvato: { uid?: string; claims?: Record<string, unknown> } | null = null;
    try { salvato = JSON.parse(memoria?.getItem(CHIAVE) ?? "null"); } catch { salvato = null; }
    if (salvato?.uid === u.uid && salvato.claims) return salvato.claims;
    throw e;
  }
};

const CHIAVE_PROFILO = "pn-profilo";
export type Profilo = { nome: string; cognome: string; sezione: string; categoria: string; pacchetti: string[]; pack: number | null };

/** Ricorda i soli dati che l'area mostra in cima al profilo (niente alloggio, email o telefono), per l'anteprima con rete lenta. */
export const salvaProfilo = (uid: string, p: Record<string, unknown>, memoria: Memoria | null) => {
  const testo = (v: unknown) => (typeof v === "string" ? v : "");
  const profilo: Profilo = {
    nome: testo(p.nome), cognome: testo(p.cognome), sezione: testo(p.sezione), categoria: testo(p.categoria),
    pacchetti: Array.isArray(p.pacchetti) ? p.pacchetti.filter((x): x is string => typeof x === "string") : [],
    pack: typeof p.pack === "number" && p.pack >= 1 && p.pack <= 6 ? p.pack : null,
  };
  try { memoria?.setItem(CHIAVE_PROFILO, JSON.stringify({ uid, profilo })); } catch { /* memoria piena o vietata */ }
};

/** Con rete lenta Firebase Auth può restare in attesa del server per decine di secondi prima di dire chi sei: chi ha già
 *  aperto l'area su questo telefono vede intanto gruppo e profilo ricordati. Solo se i claim e il profilo ricordati sono
 *  dello stesso utente e dicevano iscritto con consenso; il flusso normale poi conferma o riporta al login. */
export const leggiAnteprima = (memoria: Memoria | null): { gruppo: string; profilo: Profilo } | null => {
  try {
    const c = JSON.parse(memoria?.getItem(CHIAVE) ?? "null"), p = JSON.parse(memoria?.getItem(CHIAVE_PROFILO) ?? "null");
    if (!c?.uid || c.uid !== p?.uid) return null;
    if (c.claims?.iscritto !== true || c.claims?.consenso !== true) return null;
    return { gruppo: String(c.claims.gruppo ?? "partecipante"), profilo: p.profilo };
  } catch { return null; }
};

export const dimenticaClaims = (memoria: Memoria | null) => { try { memoria?.removeItem(CHIAVE); memoria?.removeItem(CHIAVE_PROFILO); } catch { /* niente */ } };
