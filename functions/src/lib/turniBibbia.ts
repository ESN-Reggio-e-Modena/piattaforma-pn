// Lettura della «Bibbia OC Staff» (Excel dell'OC) per l'import dei turni (strumenti/importa-turni.ts). Logica pura.
//
// Schede giornaliere («Mercoledì 9» … «Lunedì 14»): una riga per persona (A ruolo, B nome), una colonna ogni 15 minuti
// (la riga con «NOME» porta l'ora ogni tanto: «08:00», «09:00»…). Ogni turno è una cella con l'etichetta, unita sulle colonne
// che dura: la larghezza dell'unione è la durata. Le colonne dopo mezzanotte appartengono al giorno dopo.
// Scheda «Spiegazioni»: GIORNO | TURNO | COSA FARE | ORARIO | CHI → la descrizione di ogni turno.
// «Turni navette» e «Ritiri» (solo luogo e note) si leggono in turniAltriFogli.ts (dei partecipanti sotto le corse non si legge nulla).
import { chiaveNome, indicePersone, trovaPersona, type Alias, type Persona } from "./nomi.js";
import { compatto, giornoDeiTurni, idTurno, type Turno } from "./turni.js";

export type FoglioBibbia = { nome: string; righe: string[][]; unioni: string[] };
// descrizione/luogo/note: già decisi da chi crea il blocco (navette, ritiri); se mancano la descrizione viene da «Spiegazioni»
export type Blocco = { scheda: string; giornoScheda: string; giorno: string; inizio: string; fine: string; etichetta: string; nome: string; riga: number; descrizione?: string; luogo?: string; note?: string };
export type Spiegazione = { giorno: string; turno: string; cosaFare: string; orario: string; chi: string };

const pulito = (v: unknown) => compatto(v).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** «Venerdì 11», «VENERDÌ 11» → "AAAA-MM-11" (la data dei turni con quel numero); null se non è un giorno dei turni. */
export const dataDaGiorno = (testo: string): string | null => {
  const m = /^(lunedi|martedi|mercoledi|giovedi|venerdi|sabato|domenica)\s+(\d{1,2})$/.exec(pulito(testo));
  return m ? giornoDeiTurni(Number(m[2])) : null;
};
/** Il giorno scritto dentro un titolo («TURNI NAVETTE – SABATO 12 DICEMBRE» → la data di quel sabato). */
export const giornoNelTesto = (testo: string): string | null => {
  const m = /(lunedi|martedi|mercoledi|giovedi|venerdi|sabato|domenica)\s+(\d{1,2})\b/.exec(pulito(testo));
  return m ? dataDaGiorno(`${m[1]} ${m[2]}`) : null;
};

export const minutiDa = (v: string): number | null => {
  const m = /(?:^|\D)([01]?\d|2[0-3])[:.]([0-5]\d)(?!\d)/.exec(v);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};
export const hhmm = (min: number) => { const m = ((min % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
export const piuGiorni =(data: string, n: number) => (n ? new Date(Date.parse(`${data}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10) : data);

/** "BC" → 54 (colonne da 0); "C5" → { riga: 4, col: 2 }. */
const colonna = (lettere: string) => [...lettere].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
const cella = (ref: string) => { const m = /^([A-Z]+)(\d+)$/.exec(ref)!; return { riga: Number(m[2]) - 1, col: colonna(m[1]!) }; };

/** Una scheda giornaliera → i blocchi (persona, orario, etichetta). Null se la scheda non è una griglia di turni. */
export const leggiGriglia = (f: FoglioBibbia): { blocchi: Blocco[]; errore?: string } | null => {
  const giornoScheda = dataDaGiorno(f.nome);
  if (!giornoScheda) return null;
  const iTesta = f.righe.findIndex((r) => pulito(r[1]) === "nome");
  if (iTesta < 0) return { blocchi: [], errore: `${f.nome}: manca la riga con «NOME» e gli orari` };
  const ore = (f.righe[iTesta] ?? []).flatMap((v, c) => { const m = c >= 2 ? minutiDa(String(v ?? "")) : null; return m == null ? [] : [[c, m] as const]; });
  if (ore.length < 2) return { blocchi: [], errore: `${f.nome}: servono almeno due orari nella riga di «NOME»` };
  const [[c0, m0], [c1, m1]] = ore as [readonly [number, number], readonly [number, number]];
  const passo = (m1 - m0 + (m1 <= m0 ? 1440 : 0)) / (c1 - c0);
  if (!Number.isInteger(passo) || passo <= 0) return { blocchi: [], errore: `${f.nome}: gli orari della riga di «NOME» non hanno un passo regolare` };
  const minuti = (c: number) => m0 + (c - c0) * passo;

  const larghezza = new Map<string, number>();
  for (const u of f.unioni) {
    const [a, b] = u.split(":").map(cella) as [ReturnType<typeof cella>, ReturnType<typeof cella>];
    if (a.riga === b.riga) larghezza.set(`${a.riga},${a.col}`, b.col - a.col + 1);
  }

  const blocchi: Blocco[] = [];
  f.righe.forEach((r, i) => {
    // le persone hanno sempre il ruolo in colonna A (OC, Staff, Interprete): così si saltano «Programma» e i conteggi in fondo
    const nome = compatto(r[1]);
    if (i <= iTesta || !nome || !compatto(r[0])) return;
    for (let c = c0; c < r.length; c++) {
      const etichetta = compatto(r[c]);
      if (!etichetta) continue;
      const da = minuti(c), a = minuti(c + (larghezza.get(`${i},${c}`) ?? 1));
      blocchi.push({ scheda: f.nome, giornoScheda, giorno: piuGiorni(giornoScheda, Math.floor(da / 1440)), inizio: hhmm(da % 1440), fine: hhmm(a % 1440), etichetta, nome, riga: i + 1 });
    }
  });
  return { blocchi };
};

/** Scheda «Spiegazioni» → una voce per riga (il giorno vale anche per le righe sotto, finché non cambia). */
export const leggiSpiegazioni = (righe: string[][]): Spiegazione[] => {
  const iTesta = righe.findIndex((r) => r.some((v) => pulito(v) === "giorno") && r.some((v) => pulito(v) === "chi"));
  if (iTesta < 0) return [];
  const testa = righe[iTesta]!.map(pulito);
  const k = { giorno: testa.indexOf("giorno"), turno: testa.indexOf("turno"), cosaFare: testa.indexOf("cosa fare"), orario: testa.indexOf("orario"), chi: testa.indexOf("chi") };
  const voci: Spiegazione[] = [];
  let giorno = "";
  for (const r of righe.slice(iTesta + 1)) {
    giorno = dataDaGiorno(String(r[k.giorno] ?? "")) ?? giorno;
    const turno = compatto(r[k.turno]);
    if (giorno && turno) voci.push({ giorno, turno, cosaFare: String(r[k.cosaFare] ?? "").trim(), orario: compatto(r[k.orario]), chi: String(r[k.chi] ?? "") });
  }
  return voci;
};

/** Parole significative di un testo, per confrontare etichette («NAVETTA 5 – CONTROLLO NOMI» ~ «NAVETTE – CONTROLLO NOMI E BRACCIALI»). */
export const parole = (testo: string): Set<string> =>
  new Set(pulito(testo).replace(/[^a-z0-9]+/g, " ").split(" ").filter((p) => p.length > 2 && !/^\d+$/.test(p)).map((p) => p.slice(0, 6)));

/** La descrizione («cosa fare») di un blocco della griglia, presa dalla riga giusta di «Spiegazioni»; "" se non si trova. */
// Nella Bibbia vera il 95% dei blocchi ha il suo orario esatto («16:30-17:15») nella colonna ORARIO di una riga dello stesso giorno;
// gli altri sono turni «vedi griglia» (Jolly, Microfoni, navette di ritorno del sabato) da riconoscere dall'etichetta.
// In CHI i nomi possono essere scritti al contrario («Rossi Luca») o con un'etichetta davanti («NAVETTA 5 – …: Nome …»):
// chiaveNome() di nomi.ts e parole() qui sopra aiutano a confrontarli.
// Prima il NOME del turno, poi l'orario: righe diverse possono avere lo stesso orario (FOTO PLENARIA 08:00-11:00 e un turno
// MICROFONI 08:00-11:00, la cui riga dice solo «vedi griglia»): se l'orario pesasse di più, MICROFONI prenderebbe la descrizione delle foto.
const solo = (s: string) => pulito(s).replace(/[^a-z0-9]+/g, " ").trim();
/** I nomi con cui una riga di Spiegazioni chiama i suoi turni: TURNO e le etichette davanti ai nomi in CHI («NAVETTA 5 – …: Nome»). */
const nomiDellaRiga = (s: Spiegazione) => [s.turno, ...s.chi.split("\n").flatMap((r) => (r.includes(":") ? [r.slice(0, r.lastIndexOf(":"))] : []))];

export const descrizioneDi = (b: Blocco, spiegazioni: readonly Spiegazione[]): string => {
  const candidate = spiegazioni.filter((s) => s.giorno === b.giornoScheda);   // il giorno della scheda, anche dopo mezzanotte
  const chiave = chiaveNome(b.nome), mie = parole(b.etichetta);
  // somiglianza del nome: identico = 50, altrimenti le parole in comune (MICROFONI ~ «MICROFONI (+ SUPPORTO CT)» = 1)
  const somiglianza = (nome: string) => (solo(nome) === solo(b.etichetta) ? 50 : [...parole(nome)].filter((p) => mie.has(p)).length);
  const punti = (s: Spiegazione) => {
    const orario = s.orario.includes(`${b.inizio}-${b.fine}`) ? 10 : 0;
    // senza il suo orario nella riga, una parola in comune non basta («RITIRO PIZZERIA» non è «RITIRO MELLI», «SERVIZIO CENA BUFFET»
    // non è «CONTROLLO INGRESSI + LISTA CENA»): il nome della riga deve contenere tutte le parole del turno (MICROFONI ~ «MICROFONI (+ SUPPORTO CT)»)
    const nomi = orario ? nomiDellaRiga(s) : nomiDellaRiga(s).filter((n) => solo(n) === solo(b.etichetta) || [...mie].every((p) => parole(n).has(p)));
    const nomeTurno = Math.max(0, ...nomi.map(somiglianza));
    if (!nomeTurno) return 0;   // nessuna parola in comune: meglio senza descrizione che con quella di un altro turno
    const persona = s.chi.split(/[\n,:]+/).some((n) => chiaveNome(n) === chiave) ? 4 : 0;
    return nomeTurno * 20 + orario + persona;   // una parola in più nel nome (20) vale più di orario e persona insieme (14)
  };
  const migliore = candidate.map((s) => ({ s, p: punti(s) })).filter((x) => x.p > 0).sort((x, y) => y.p - x.p)[0];
  if (migliore) return migliore.s.cosaFare;
  // nessuna riga quel giorno: la riga con lo stesso identico nome di un altro giorno, il più vicino
  // (CREAZIONE MATERIALE PER SPONSOR di domenica ha la riga solo venerdì e sabato)
  const distanza = (s: Spiegazione) => Math.abs(Date.parse(s.giorno) - Date.parse(b.giornoScheda));
  const stessoNome = spiegazioni.filter((s) => s.giorno !== b.giornoScheda && solo(s.turno) === solo(b.etichetta) && s.cosaFare).sort((x, y) => distanza(x) - distanza(y))[0];
  return stessoNome?.cosaFare ?? "";
};

export type TurniCalcolati = {
  turni: (Turno & { id: string })[];
  nonAbbinati: string[];                          // nomi della griglia che non sono tra gli iscritti OC/Staff
  ambigui: { nome: string; uids: string[] }[];    // omonimi: si sceglie con --alias "Nome=email"
  senzaDescrizione: string[];                     // «AAAA-MM-GG COFFEE BREAK»
};

/** Blocchi → turni (un documento per giorno, orario e attività, con tutte le sue persone). */
export const calcolaTurni = (blocchi: readonly Blocco[], spiegazioni: readonly Spiegazione[], persone: readonly Persona[], alias?: Alias): TurniCalcolati => {
  const indice = indicePersone(persone);
  const nomeDi = new Map(persone.map((p) => [p.uid, compatto(`${p.nome} ${p.cognome}`)]));
  const perId = new Map<string, Turno & { id: string }>();
  const nonAbbinati = new Set<string>(), ambigui = new Map<string, string[]>(), senzaDescrizione = new Set<string>();
  // stesso giorno, orario e attività ma luoghi diversi (due ritiri in posti diversi): turni separati, altrimenti tutti vedrebbero
  // il luogo del primo. Solo in quel caso il luogo entra nell'id, così gli altri turni tengono l'id di sempre.
  const base = (b: Blocco) => idTurno(b.giorno, b.inizio, b.fine, b.etichetta);
  const luoghi = new Map<string, Set<string>>();
  for (const b of blocchi) if (b.luogo) luoghi.set(base(b), (luoghi.get(base(b)) ?? new Set()).add(b.luogo));
  for (const b of blocchi) {
    const id = (luoghi.get(base(b))?.size ?? 0) > 1 ? idTurno(b.giorno, b.inizio, b.fine, `${b.etichetta}@${b.luogo ?? ""}`) : base(b);
    let t = perId.get(id);
    if (!t) {
      t = { id, giorno: b.giorno, inizio: b.inizio, fine: b.fine, attivita: b.etichetta, descrizione: b.descrizione ?? descrizioneDi(b, spiegazioni), luogo: b.luogo ?? "", note: b.note ?? "", persone: [], nomi: [], origine: "foglio" };
      perId.set(id, t);
      if (!t.descrizione) senzaDescrizione.add(`${b.giorno} ${b.inizio} ${b.etichetta}`);
    }
    const a = trovaPersona(indice, b.nome, alias);
    if (!a) nonAbbinati.add(b.nome);
    else if ("ambiguo" in a) ambigui.set(b.nome, a.ambiguo);
    else if (!t.persone.includes(a.uid)) { t.persone.push(a.uid); t.nomi.push(nomeDi.get(a.uid) ?? b.nome); }
  }
  const ordine = (x: Turno) => `${x.giorno} ${x.inizio} ${x.attivita}`;
  return {
    turni: [...perId.values()].sort((x, y) => ordine(x).localeCompare(ordine(y))),
    nonAbbinati: [...nonAbbinati].sort(),
    ambigui: [...ambigui].map(([nome, uids]) => ({ nome, uids })),
    senzaDescrizione: [...senzaDescrizione].sort(),
  };
};

/** Persone con due turni nello stesso momento (segno di un errore nel file o nella lettura): «Nome: 12/12 21:00–22:00 A ↔ 21:30–22:15 B». */
export const sovrapposizioni = (turni: readonly Pick<Turno, "giorno" | "inizio" | "fine" | "attivita" | "persone" | "nomi">[]): string[] => {
  const assoluti = (t: (typeof turni)[number]) => {
    const giorni = Math.round((Date.parse(`${t.giorno}T12:00:00Z`) - Date.parse("2000-01-01T12:00:00Z")) / 864e5);
    const da = giorni * 1440 + minutiDa(t.inizio)!, a0 = giorni * 1440 + minutiDa(t.fine)!;
    return { da, a: a0 <= da ? a0 + 1440 : a0 };
  };
  const perPersona = new Map<string, { nome: string; turni: (typeof turni)[number][] }>();
  for (const t of turni) t.persone.forEach((u, i) => { const p = perPersona.get(u) ?? { nome: t.nomi?.[i] ?? u, turni: [] }; p.turni.push(t); perPersona.set(u, p); });
  const esito: string[] = [];
  for (const { nome, turni: suoi } of perPersona.values()) {
    const ordinati = suoi.map((t) => ({ t, ...assoluti(t) })).sort((x, y) => x.da - y.da);
    ordinati.forEach((x, i) => ordinati.slice(i + 1).filter((y) => y.da < x.a).forEach((y) =>
      esito.push(`${nome}: ${x.t.giorno.slice(8)}/12 ${x.t.inizio}–${x.t.fine} ${x.t.attivita} ↔ ${y.t.inizio}–${y.t.fine} ${y.t.attivita}`)));
  }
  return esito.sort();
};
