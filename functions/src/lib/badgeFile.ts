// Badge esportati da Canva: dalle cartelle («Nome Cognome» con fronte e retro, anche dentro zip) a un elenco persona → file. Logica pura.
// Canva non dà nomi fissi: il lato si riconosce dalle parole «fronte/front» e «retro/back» nel nome del file o della cartella;
// se non ci sono, il primo file della persona (in ordine di nome) è il fronte e il secondo il retro, e l'anteprima lo segnala.

export type BadgePersona = { nome: string; fronte?: string; retro?: string; dubbi: string[] };

const IMMAGINE = /\.(png|jpe?g|webp)$/i;
const GENERICO = /^(fronte|retro|front|back|rear|pagina\s*\d+|page\s*\d+|\d+|badge|badges)$/i;
const LATO_FRONTE = /\b(fronte|front)\b/i;
const LATO_RETRO = /\b(retro|back|rear)\b/i;

const ordineNaturale = (a: string, b: string) => a.localeCompare(b, "it", { numeric: true, sensitivity: "base" });

/** Toglie dal nome della persona le parole del lato e i numeri di pagina: «Mario Rossi - Fronte (1)» → «Mario Rossi». */
const pulisciNome = (s: string): string =>
  s.replace(/^\s*\d+\s*[_.\-–]\s*/, "")   // prefisso numerico dell'esportazione: «10_Mario Rossi» → «Mario Rossi»
    .replace(/\b(fronte|retro|front|back|rear|badge)\b/gi, " ").replace(/[\s_-]*\(?\bpagina\s*\d+\)?|[\s_-]*\(\d+\)\s*$|[\s_-]+\d+\s*$/gi, " ").replace(/[_\-–]+/g, " ").replace(/\s+/g, " ").trim();

/** Percorsi relativi alla cartella scelta (con «/») → una voce per persona. File che non sono immagini si ignorano. */
export const raggruppaBadge = (percorsi: readonly string[]): { persone: BadgePersona[]; ignorati: string[] } => {
  const gruppi = new Map<string, { nome: string; file: { percorso: string; lato?: "fronte" | "retro" }[] }>();
  const ignorati: string[] = [];
  for (const percorso of [...percorsi].sort(ordineNaturale)) {
    // file spazzatura di macOS (cartella __MACOSX, «._qualcosa», .DS_Store) e zip rimasti: non sono badge e non si segnalano
    if (/(^|\/)(__MACOSX|\.[^/]*)(\/|$)|\.zip$/i.test(percorso)) continue;
    if (!IMMAGINE.test(percorso)) { ignorati.push(percorso); continue; }
    const pezzi = percorso.split("/"), base = pezzi.pop()!.replace(IMMAGINE, "");
    // il nome è la cartella più vicina che non sia «Fronte», «Retro» o un numero; se non c'è, il nome del file senza il lato
    const cartella = [...pezzi].reverse().find((p) => p && !GENERICO.test(p.trim()) && !/^__MACOSX$/i.test(p));
    const nome = pulisciNome(cartella ?? base);
    if (!nome) { ignorati.push(percorso); continue; }
    const lato = [base, ...[...pezzi].reverse()].map((t) => (LATO_FRONTE.test(t) ? "fronte" : LATO_RETRO.test(t) ? "retro" : undefined)).find(Boolean);
    const chiave = nome.toLowerCase();
    const g = gruppi.get(chiave) ?? { nome, file: [] };
    g.file.push({ percorso, lato });
    gruppi.set(chiave, g);
  }
  const persone: BadgePersona[] = [];
  for (const { nome, file } of gruppi.values()) {
    const p: BadgePersona = { nome, dubbi: [] };
    const senzaLato = file.filter((f) => !f.lato);
    for (const f of file) if (f.lato && !p[f.lato]) p[f.lato] = f.percorso;
    else if (f.lato) p.dubbi.push(`due file «${f.lato}»: uso il primo (${p[f.lato]})`);
    // senza parole del lato: l'ordine decide, e si segnala
    for (const f of senzaLato) {
      const libero = !p.fronte ? "fronte" : !p.retro ? "retro" : null;
      if (libero) { p[libero] = f.percorso; p.dubbi.push(`lato non indicato: «${f.percorso}» preso come ${libero} per l'ordine`); }
      else p.dubbi.push(`file in più ignorato: ${f.percorso}`);
    }
    persone.push(p);
  }
  return { persone: persone.sort((a, b) => ordineNaturale(a.nome, b.nome)), ignorati };
};
