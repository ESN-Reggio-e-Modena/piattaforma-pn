// Turni OC/Staff nell'area (R18): li scrive l'import della Bibbia (strumenti/importa-turni.ts) o il pannello (turniGestione).
// Qui solo la logica pura per mostrarli: per giorno, con quello in corso e il prossimo in evidenza e i finiti in fondo.

import { giorniEvento } from "../../../app/src/lib/date";
import { EDIZIONE } from "../../../app/src/lib/edizione";

export type Turno = {
  giorno: string; inizio: string; fine: string; attivita: string; descrizione?: string; luogo?: string; note?: string;
  persone: string[]; nomi?: string[];
};
export type Stato = "finito" | "inCorso" | "futuro";
type Base = Pick<Turno, "giorno" | "inizio" | "fine">;

const giornoDopo = (g: string) => new Date(Date.parse(`${g}T12:00:00Z`) + 864e5).toISOString().slice(0, 10);
/** "AAAA-MM-GG HH:MM" nell'ora dell'edizione. */
export const romaOra = (adesso: Date) => new Intl.DateTimeFormat("sv-SE", { timeZone: EDIZIONE.fuso, dateStyle: "short", timeStyle: "short" }).format(adesso);
/** Fine vera del turno: se finisce prima di quando comincia (23:00–01:00) è il giorno dopo. */
const fineDi = (t: Base) => `${t.fine > t.inizio ? t.giorno : giornoDopo(t.giorno)} ${t.fine}`;
/** La sera a cui appartiene il turno: quelli che cominciano prima delle 6 sono della notte prima (nella Bibbia stanno nella scheda del giorno prima). */
export const serataDi = (t: Pick<Turno, "giorno" | "inizio">) => (t.inizio < "06:00" ? new Date(Date.parse(`${t.giorno}T12:00:00Z`) - 864e5).toISOString().slice(0, 10) : t.giorno);
export const statoTurno = (t: Base, ora: string): Stato => (fineDi(t) <= ora ? "finito" : `${t.giorno} ${t.inizio}` <= ora ? "inCorso" : "futuro");

export type TurniRaggruppati<T extends Base> = {
  inCorso: (T & { stato: Stato })[];
  prossimo: (T & { stato: Stato }) | null;
  giorni: { giorno: string; turni: (T & { stato: Stato })[] }[];   // turni non ancora finiti, per giorno (la notte con la sera prima)
  finiti: (T & { stato: Stato })[];
};

export const raggruppaTurni = <T extends Base>(turni: readonly T[], adesso: Date): TurniRaggruppati<T> => {
  const ora = romaOra(adesso);
  const tutti = turni.map((t) => ({ ...t, stato: statoTurno(t, ora) })).sort((a, b) => `${a.giorno} ${a.inizio} ${a.fine}`.localeCompare(`${b.giorno} ${b.inizio} ${b.fine}`));
  const aperti = tutti.filter((t) => t.stato !== "finito");
  const giorni: TurniRaggruppati<T>["giorni"] = [];
  for (const t of aperti) {
    if (giorni.at(-1)?.giorno !== serataDi(t)) giorni.push({ giorno: serataDi(t), turni: [] });
    giorni.at(-1)!.turni.push(t);
  }
  return { inCorso: aperti.filter((t) => t.stato === "inCorso"), prossimo: aperti.find((t) => t.stato === "futuro") ?? null, giorni, finiti: tutti.filter((t) => t.stato === "finito") };
};

/** Con chi sono di turno: i nomi degli altri (senza me), nell'ordine del turno. */
export const colleghi = (t: Pick<Turno, "persone" | "nomi">, mioUid: string): string[] =>
  (t.nomi ?? []).filter((n, i) => n && t.persone[i] !== mioUid);

/** I giorni dell'edizione, per il calendario dei turni. */
export const GIORNI_PN: readonly string[] = giorniEvento();
const minuti = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
export type Blocco<T> = { turno: T; da: number; a: number; corsia: number; corsie: number };
export type Calendario<T> = { da: number; a: number; giorni: { giorno: string; blocchi: Blocco<T>[] }[] };
/** Calendario dei miei turni nei giorni dell'edizione: ogni turno è un blocco con inizio e fine in minuti dalla mezzanotte della sua serata
 *  (un turno dopo mezzanotte sta con la sera prima, oltre le 24:00); turni sovrapposti si affiancano in corsie. null se non ce ne sono. */
export const calendarioTurni = <T extends Pick<Turno, "giorno" | "inizio" | "fine">>(turni: readonly T[], giornate: readonly string[] = GIORNI_PN): Calendario<T> | null => {
  const giorni = giornate.map((giorno) => {
    const blocchi: Blocco<T>[] = turni.filter((t) => serataDi(t) === giorno).map((turno) => {
      const da = minuti(turno.inizio) + (turno.inizio < "06:00" ? 1440 : 0);
      const durata = (minuti(turno.fine) - minuti(turno.inizio) + 1440) % 1440 || 1440;
      return { turno, da, a: da + durata, corsia: 0, corsie: 1 };
    }).sort((x, y) => x.da - y.da || x.a - y.a);
    // corsie: ogni blocco va nella prima libera; i blocchi che si toccano nel tempo condividono lo stesso numero di corsie
    const fine: number[] = [];
    for (const b of blocchi) { let c = fine.findIndex((f) => f <= b.da); if (c < 0) c = fine.length; fine[c] = b.a; b.corsia = c; }
    for (const b of blocchi) b.corsie = Math.max(...blocchi.filter((o) => o.da < b.a && o.a > b.da).map((o) => o.corsia + 1), b.corsia + 1);
    return { giorno, blocchi };
  });
  const tutti = giorni.flatMap((g) => g.blocchi);
  if (!tutti.length) return null;
  return { da: Math.floor(Math.min(...tutti.map((b) => b.da)) / 60) * 60, a: Math.ceil(Math.max(...tutti.map((b) => b.a)) / 60) * 60, giorni };
};
