// Le schede della «Bibbia» oltre alla griglia: «Turni navette», «Ritiri» e i nomi scritti solo in «Spiegazioni». Logica pura.
// Producono gli stessi Blocco della griglia, così raggruppamento, id e abbinamento dei nomi restano in calcolaTurni (turniBibbia.ts).
//
// «Turni navette» (usata solo con `importa-turni --navette foglio`: il 6/12 era più vecchia della griglia del sabato):
//   «A terra al punto di partenza (20:15-22:15): Nome, Nome + coordinamento OC Nome»
//   «CORSA 1 – NAVETTA 1 h 20:35» con sotto «Gruppo: …» e «Staff: Nome, Nome»
//   «NAVETTE DI RITORNO», poi righe «01:00 | Navetta 1 | Nome, Nome»
//   Gli elenchi dei partecipanti sotto le corse NON si leggono (dati personali che all'app non servono).
//   Il foglio dà solo l'ora di partenza: il turno va da MARGINE_PRIMA minuti prima a MARGINE_DOPO minuti dopo.
// «Ritiri»: per ogni ritiro il luogo («Dove») e le note («Cosa», «Note»), aggiunti ai turni RITIRO… della griglia.
import { chiaveNome } from "../../lib/nomi.js";
import { compatto, hhmm, minutiDa } from "../../lib/orari.js";
import { giornoDeiTurni } from "./turni.js";
import { descrizioneDi, giornoNelTesto, parole, piuGiorni, type Blocco, type Spiegazione } from "./turniBibbia.js";

export const MARGINE_PRIMA = 15, MARGINE_DOPO = 30;
const nomiIn = (testo: string) => testo.split(",").map((n) => compatto(n)).filter(Boolean);

/** Blocco con orari in minuti dalla mezzanotte del giorno della scheda (oltre 1440 = giorno dopo). */
const blocco = (scheda: string, giornoScheda: string, da: number, a: number, etichetta: string, nome: string, riga: number, descrizione: string): Blocco =>
  ({ scheda, giornoScheda, giorno: piuGiorni(giornoScheda, Math.floor(da / 1440)), inizio: hhmm(da), fine: hhmm(a), etichetta, nome, riga, descrizione });

/** Le corse prima delle 6 sono della notte: appartengono al giorno dopo quello della scheda. */
const notte = (min: number) => (min < 6 * 60 ? min + 1440 : min);

export const leggiNavette = (f: { nome: string; righe: string[][] }, spiegazioni: readonly Spiegazione[]): { blocchi: Blocco[]; giorno: string | null; errore?: string } => {
  const giorno = f.righe.flat().map((v) => giornoNelTesto(String(v ?? ""))).find(Boolean) ?? null;
  if (!giorno) return { blocchi: [], giorno, errore: `${f.nome}: manca il giorno nel titolo (es. «TURNI NAVETTE – SABATO 12 DICEMBRE»)` };
  // la descrizione generale viene da «Spiegazioni» (stesso testo che l'OC ha scritto per le navette)
  const cosa = (etichetta: string, ...altre: string[]) => [etichetta, ...altre].map((e) => descrizioneDi({ scheda: f.nome, giornoScheda: giorno, giorno, inizio: "", fine: "", etichetta: e, nome: "", riga: 0 }, spiegazioni)).filter(Boolean);
  const unisci = (...parti: string[]) => [...new Set(parti.filter(Boolean))].join(" ");
  const blocchi: Blocco[] = [];
  let ritorno = false;

  f.righe.forEach((r, i) => {
    const prima = compatto(r[0]);
    // a terra al punto di partenza
    const terra = /^a terra[^(]*\((\d{1,2}[:.]\d{2})\s*[-–]\s*(\d{1,2}[:.]\d{2})\)\s*:\s*(.+)$/i.exec(prima);
    if (terra) {
      const [da, a] = [minutiDa(terra[1]!)!, minutiDa(terra[2]!)!];
      for (const parte of terra[3]!.split("+")) {
        const coord = /coordinamento/i.test(parte);
        const etichetta = coord ? "NAVETTE – COORDINAMENTO A TERRA" : "NAVETTE – A TERRA AL PUNTO DI PARTENZA";
        const descr = unisci(`Al punto di partenza delle navette dalle ${hhmm(da)} alle ${hhmm(a)}.`, ...cosa("COORDINAMENTO PARTENZE NAVETTE"));
        for (const nome of nomiIn(parte.replace(/coordinamento\s*(oc)?/i, ""))) blocchi.push(blocco(f.nome, giorno, da, a < da ? a + 1440 : a, etichetta, nome, i + 1, descr));
      }
      return;
    }
    // corse di andata: «CORSA 1 – NAVETTA 1 h 20:35» con «Gruppo:» e «Staff:» sotto, nella stessa colonna
    r.forEach((v, c) => {
      const corsa = /CORSA\s*(\d+)\s*[–-]\s*NAVETTA\s*(\d+)\s*h\s*(\d{1,2}[:.]\d{2})/i.exec(compatto(v));
      if (!corsa) return;
      const partenza = notte(minutiDa(corsa[3]!)!);
      const sotto = f.righe.slice(i + 1, i + 4).map((x) => compatto(x[c]));
      const gruppo = sotto.map((x) => /^gruppo:\s*(.+)$/i.exec(x)?.[1]).find(Boolean) ?? "";
      const staff = sotto.map((x) => /^staff:\s*(.+)$/i.exec(x)?.[1]).find(Boolean) ?? "";
      const etichetta = `NAVETTA ${corsa[2]} – CORSA ${corsa[1]} (partenza ${hhmm(partenza)})`;
      const descr = unisci(`Corsa ${corsa[1]} con la navetta ${corsa[2]}: partenza alle ${hhmm(partenza)}${gruppo ? `, gruppo ${gruppo.replace(/\s*[–-]\s*tot\.?\s*(\d+)/i, " ($1 persone)")}` : ""}.`,
        ...cosa("NAVETTE – CONTROLLO NOMI E BRACCIALI", "NAVETTE – CONTROLLO ALCOL"));
      for (const nome of nomiIn(staff)) blocchi.push(blocco(f.nome, giorno, partenza - MARGINE_PRIMA, partenza + MARGINE_DOPO, etichetta, nome, i + 1, descr));
    });
    // corse di ritorno: dopo il titolo «NAVETTE DI RITORNO», righe «01:00 | Navetta 1 | Nome, Nome»
    if (/^navette di ritorno$/i.test(prima)) { ritorno = true; return; }
    if (ritorno) {
      const ora = minutiDa(prima), navetta = /navetta\s*(\d+)/i.exec(compatto(r[1]))?.[1];
      if (ora == null || !navetta) return;
      const partenza = notte(ora);
      const etichetta = `NAVETTA ${navetta} – RITORNO ${hhmm(partenza)}`;
      const descr = unisci(`Corsa di ritorno con la navetta ${navetta}: partenza alle ${hhmm(partenza)}.`, ...cosa("NAVETTE DI RITORNO"));
      for (const nome of nomiIn(compatto(r[2]))) blocchi.push(blocco(f.nome, giorno, partenza - MARGINE_PRIMA, partenza + MARGINE_DOPO, etichetta, nome, i + 1, descr));
    }
  });
  if (!blocchi.length) return { blocchi, giorno, errore: `${f.nome}: nessuna corsa letta (cambiato il formato?)` };
  return { blocchi, giorno };
};

/** I turni navette della griglia che «Turni navette» sostituisce (stesso giorno): NAVETTA…/NAVETTE… e il coordinamento delle partenze. */
const eNavetta = (etichetta: string) => /^navett|partenz\w*\s+navett/i.test(compatto(etichetta));
export const sostituisciNavette = (griglia: readonly Blocco[], navette: readonly Blocco[], giorno: string | null) => {
  if (!navette.length || !giorno) return { blocchi: [...griglia], tolti: [] as Blocco[] };
  const tolti = griglia.filter((b) => b.giornoScheda === giorno && eNavetta(b.etichetta));
  return { blocchi: [...griglia.filter((b) => !tolti.includes(b)), ...navette], tolti };
};

/** Chi è scritto in CHI di «Spiegazioni» (riga con un solo orario preciso) ma nella griglia è libero in quell'orario: prende il turno.
 *  Succede quando l'OC aggiorna «Spiegazioni» e non la griglia (venerdì: ritiro del Forno del Borgo con le due di Casalgrande).
 *  Se nella griglia in quell'orario ha già un turno (anche scritto un po' diverso, «CHECK PULIZIA POST CB») decide la griglia. */
export const bloccoDaSpiegazioni = (spiegazioni: readonly Spiegazione[], griglia: readonly Blocco[]): Blocco[] => {
  const giorni = new Set(griglia.map((b) => b.giornoScheda));
  // minuti dalla mezzanotte del giorno della scheda (dopo mezzanotte > 1440)
  const occupato = new Map<string, [number, number][]>();
  for (const b of griglia) {
    const da = minutiDa(b.inizio)! + (b.giorno === b.giornoScheda ? 0 : 1440), a0 = minutiDa(b.fine)! + (b.giorno === b.giornoScheda ? 0 : 1440);
    const k = `${b.giornoScheda}|${chiaveNome(b.nome)}`;
    occupato.set(k, [...(occupato.get(k) ?? []), [da, a0 <= da ? a0 + 1440 : a0]]);
  }
  const libero = (giorno: string, n: string, da: number, a: number) => !(occupato.get(`${giorno}|${chiaveNome(n)}`) ?? []).some(([x, y]) => x < a && da < y);
  return spiegazioni.flatMap((s) => {
    const orario = /^(\d{1,2}[:.]\d{2})\s*[-–]\s*(\d{1,2}[:.]\d{2})$/.exec(s.orario);
    if (!giorni.has(s.giorno) || !orario) return [];   // più orari o «vedi griglia»: non si sa quale tocca a chi
    const da = notte(minutiDa(orario[1]!)!), a0 = minutiDa(orario[2]!)! + Math.floor(da / 1440) * 1440, a = a0 <= da ? a0 + 1440 : a0;
    return s.chi.split("\n").flatMap((riga) => {
      const due = riga.lastIndexOf(":"), etichetta = due > 0 ? compatto(riga.slice(0, due)) : s.turno;
      return nomiIn(due > 0 ? riga.slice(due + 1) : riga)
        .filter((n) => !/\bpersone\b/i.test(n) && libero(s.giorno, n, da, a))
        .map((n) => blocco("Spiegazioni", s.giorno, da, a, etichetta, n, 0, s.cosaFare));
    });
  });
};

/** Parole intere (senza accenti, almeno 3 lettere) per confrontare il fornitore di «Ritiri» con l'etichetta della griglia. */
const paroleIntere = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().split(/[^a-z0-9]+/).filter((p) => p.length > 2 && !/^\d+$/.test(p));
/** Stessa parola, o scritta con una lettera in più, in meno o diversa («Bagleria» / «Baglieria»), solo per parole di almeno 6 lettere. */
const simili = (a: string, b: string): boolean => {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 6 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, diverse = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++diverse > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return diverse + (a.length - i) + (b.length - j) <= 1;
};

/** «Ritiri»: luogo e note dei turni RITIRO… (stesso giorno, fornitore nell'etichetta, persona tra chi ritira se le righe sono più d'una). */
export const arricchisciRitiri = (blocchi: readonly Blocco[], righe: readonly string[][]): Blocco[] => {
  const iTesta = righe.findIndex((r) => r.some((v) => /^fornitore$/i.test(compatto(v))));
  if (iTesta < 0) return [...blocchi];
  const testa = righe[iTesta]!.map((v) => compatto(v).toLowerCase());
  const k = (nome: string) => testa.findIndex((t) => t.startsWith(nome));
  const ritiri = righe.slice(iTesta + 1).flatMap((r) => {
    const gm = /(\d{1,2})\s*\/\s*(\d{1,2})/.exec(compatto(r[k("giorno")]));
    const giorno = gm ? giornoDeiTurni(Number(gm[1]), Number(gm[2])) : null;
    const fornitore = compatto(r[k("fornitore")]);
    if (!giorno || !fornitore) return [];
    const note = [compatto(r[k("cosa")]), compatto(r[k("note")])].filter(Boolean).join(". ");
    return [{ giorno, fornitore, dove: compatto(r[k("dove")]), note, chi: String(r[k("chi")] ?? "") }];
  });
  return blocchi.map((b) => {
    if (!/ritiro/i.test(b.etichetta)) return b;
    const mie = paroleIntere(b.etichetta);
    const adatti = ritiri.filter((x) => x.giorno === b.giornoScheda && paroleIntere(x.fornitore).some((p) => mie.some((m) => simili(m, p))));
    const r = adatti.length === 1 ? adatti[0] : adatti.find((x) => nomiIn(x.chi.replace(/\([^)]*\)/g, "")).some((n) => chiaveNome(n) === chiaveNome(b.nome)));
    return r ? { ...b, luogo: b.luogo ?? r.dove.slice(0, 120), note: b.note ?? r.note.slice(0, 500) } : b;
  });
};
