// Il periodo dell'edizione scritto per esteso (solo sito: le Functions non lo usano, quindi sta fuori da date.ts, che è uguale nelle due copie).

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
