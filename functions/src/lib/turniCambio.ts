// Chi deve essere avvisato quando un turno cambia (logica pura). Un turno ha: giorno, inizio, fine, attività, luogo e le persone (uid).
// Se cambia qualcosa di visibile (orario, giorno, attività, luogo) sono avvisate tutte le persone del turno, prima e dopo;
// se cambia solo chi lo fa, solo chi entra o esce. Un turno riscritto uguale (il sync dal file lo riscrive a ogni giro) non avvisa nessuno.
type Turno = { giorno?: unknown; inizio?: unknown; fine?: unknown; attivita?: unknown; luogo?: unknown; persone?: unknown } | undefined | null;
const CAMPI = ["giorno", "inizio", "fine", "attivita", "luogo"] as const;
const persone = (t: Turno): string[] => (Array.isArray(t?.persone) ? (t!.persone as unknown[]).filter((u): u is string => typeof u === "string" && !!u) : []);

export const chiCambia = (prima: Turno, dopo: Turno): string[] => {
  const a = persone(prima), b = persone(dopo);
  const visibile = !prima || !dopo || CAMPI.some((k) => String(prima[k] ?? "") !== String(dopo[k] ?? ""));
  if (visibile) return [...new Set([...a, ...b])];
  const sa = new Set(a), sb = new Set(b);
  return [...a.filter((u) => !sb.has(u)), ...b.filter((u) => !sa.has(u))];
};

/** Aspetta che il file finisca di scrivere (un import tocca molti turni) prima di avvisare, e manda una sola notifica per persona. */
export const QUIETE_MS = 30_000;
export const MAX_PER_GIRO = 40;
