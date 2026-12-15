// Date e orari dell'edizione: l'unico punto in cui "10:30" diventa un istante nel fuso dell'edizione.
import { EDIZIONE } from "./edizione";

const parti = (d: Date, fuso: string) => {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: fuso,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const valori: Record<string, string> = {};
  for (const p of fmt.formatToParts(d)) valori[p.type] = p.value;
  return {
    anno: Number(valori.year),
    mese: Number(valori.month),
    giorno: Number(valori.day),
    ore: Number(valori.hour),
    minuti: Number(valori.minute),
    secondi: Number(valori.second),
  };
};

const scarto = (d: Date, fuso: string): number => {
  const p = parti(d, fuso);
  return Date.UTC(p.anno, p.mese - 1, p.giorno, p.ore, p.minuti, p.secondi) - d.getTime();
};

/** L'istante di un orario locale nel fuso indicato (gestisce ora legale e solare). */
export const oraLocaleIn = (fuso: string, giorno: string, ora: string): Date => {
  const [anno, mese, numeroGiorno] = giorno.split("-").map(Number);
  const [ore, minuti] = ora.split(":").map(Number);
  const target = Date.UTC(anno, mese - 1, numeroGiorno, ore, minuti);
  let d = new Date(target - scarto(new Date(target), fuso));
  d = new Date(target - scarto(d, fuso));
  return d;
};

/** L'istante di un orario locale nell'edizione corrente. */
export const oraLocale = (giorno: string, ora: string): Date => oraLocaleIn(EDIZIONE.fuso, giorno, ora);

/** Tutti i giorni dell'edizione, da inizio a fine. */
export const giorniEvento = (): string[] => giorniIntorno(0, 0);

/** I giorni da `prima` giorni prima dell'inizio a `dopo` giorni dopo la fine dell'edizione (per esempio i giorni dei turni). */
export const giorniIntorno = (prima: number, dopo: number): string[] => {
  const inizio = new Date(`${EDIZIONE.inizio}T12:00:00Z`);
  inizio.setUTCDate(inizio.getUTCDate() - prima);
  const fine = new Date(`${EDIZIONE.fine}T12:00:00Z`);
  fine.setUTCDate(fine.getUTCDate() + dopo);
  const giorni: string[] = [];
  for (const d = new Date(inizio); d <= fine; d.setUTCDate(d.getUTCDate() + 1)) {
    giorni.push(d.toISOString().slice(0, 10));
  }
  return giorni;
};

/** La data civile (AAAA-MM-GG) di un istante nel fuso dell'edizione. */
export const dataInFuso = (d: Date): string => {
  const p = parti(d, EDIZIONE.fuso);
  return `${p.anno}-${String(p.mese).padStart(2, "0")}-${String(p.giorno).padStart(2, "0")}`;
};

/** Il periodo dell'edizione in italiano e in inglese, per titoli, date e banner. */
export const formattaPeriodo = (inizio: string, fine: string): { it: string; en: string } => {
  const formatta = (lang: "it" | "en", iso: string, opzioni: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "it-IT", { timeZone: "UTC", ...opzioni }).format(new Date(`${iso}T12:00:00Z`));
  const periodo = (lang: "it" | "en"): string => {
    if (inizio === fine) return formatta(lang, inizio, { day: "numeric", month: "long", year: "numeric" });
    const a = new Date(`${inizio}T12:00:00Z`);
    const b = new Date(`${fine}T12:00:00Z`);
    const stessoAnno = a.getUTCFullYear() === b.getUTCFullYear();
    const stessoMese = stessoAnno && a.getUTCMonth() === b.getUTCMonth();
    if (stessoMese) {
      return `${formatta(lang, inizio, { day: "numeric" })}–${formatta(lang, fine, { day: "numeric", month: "long", year: "numeric" })}`;
    }
    if (stessoAnno) {
      return `${formatta(lang, inizio, { day: "numeric", month: "long" })}–${formatta(lang, fine, { day: "numeric", month: "long", year: "numeric" })}`;
    }
    return `${formatta(lang, inizio, { day: "numeric", month: "long", year: "numeric" })}–${formatta(lang, fine, { day: "numeric", month: "long", year: "numeric" })}`;
  };
  return { it: periodo("it"), en: periodo("en") };
};
