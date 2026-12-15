// "Adesso / dopo" dal programma, con l'ora di Roma (anche se il telefono è in un altro fuso).
import type { Programma } from "../../schemi";

type Giorno = Programma["giorni"][number];
export type Voce = Giorno["voci"][number] & { data: string };

const minuti = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };

/** Data (AAAA-MM-GG) e minuti dalla mezzanotte, nel fuso di Roma. */
const romaOra = (ora: Date) => {
  const parti = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(ora).map((p) => [p.type, p.value]));
  return { data: `${parti.year}-${parti.month}-${parti.day}`, min: Number(parti.hour) * 60 + Number(parti.minute) };
};

export const adessoEDopo = (giorni: Giorno[], ora: Date): { adesso: Voce | null; dopo: Voce | null } => {
  const voci: Voce[] = giorni.flatMap((g) => g.voci.map((v) => ({ ...v, data: g.data })))
    .sort((a, b) => a.data.localeCompare(b.data) || minuti(a.inizio) - minuti(b.inizio));
  const r = romaOra(ora);
  const chiave = (v: Voce) => `${v.data} ${String(minuti(v.inizio)).padStart(4, "0")}`;
  const adessoK = `${r.data} ${String(r.min).padStart(4, "0")}`;
  const iniziate = voci.filter((v) => chiave(v) <= adessoK);
  const ultima = iniziate.at(-1) ?? null;
  // una voce resta "adesso" fino all'inizio della successiva, o fino a "fine", e solo nello stesso giorno
  const adesso = ultima && ultima.data === r.data && (!ultima.fine || minuti(ultima.fine) > r.min) ? ultima : null;
  const dopo = voci.find((v) => chiave(v) > adessoK) ?? null;
  return { adesso, dopo };
};
