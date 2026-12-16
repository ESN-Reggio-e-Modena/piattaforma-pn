// Piccoli attrezzi su testi e orari, comuni a chi legge i fogli (turni, navette…). Logica pura.

/** Testo senza spazi doppi e senza spazi ai lati. */
export const compatto = (v: unknown): string => String(v ?? "").replace(/\s+/g, " ").trim();

/** Minuti dalla mezzanotte da un testo con un orario («20:35», «ore 9.05»); null se non c'è. */
export const minutiDa = (v: string): number | null => {
  const m = /(?:^|\D)([01]?\d|2[0-3])[:.]([0-5]\d)(?!\d)/.exec(v);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

/** «HH:MM» dai minuti dalla mezzanotte (anche oltre 24 ore o negativi: si torna nel giorno). */
export const hhmm = (min: number) => { const m = ((min % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
