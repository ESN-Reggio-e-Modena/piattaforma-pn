// Alloggi e cene di OC e Staff, dal file dell'OC «Alloggi e cene OC Staff» (strumenti/importa-alloggi-oc.ts). Logica pura.
//
// Scheda «Alloggi»: blocchi con un titolo («Mercoledì 9 – case varie»), l'intestazione «Ospite | Ruolo | Dorme da | Note»
// e una riga per ospite. Le altre schede sono una cena ciascuna: in A1 il titolo («Cena Bocciofila – venerdì 11/12 · …»),
// poi blocchi con un titolo («In turno in serata», «Non in turno…», «Interpreti», «Senza turno – possono venire pagando…»),
// l'intestazione «Nome | Ruolo | …» e una riga per persona. Le righe con un numero in B sono i totali e si saltano.
import { chiaveNome, indicePersone, trovaPersona, type Alias, type Persona } from "../../lib/nomi.js";
import type { Foglio } from "../../lib/rooming.js";

/** Una notte (o più notti nello stesso posto) di chi viene ospitato. */
export type NotteOc = { notte: string; dove: string; note: string; con: string[] };
/** Gli ospiti a casa di chi ospita, per notte. */
export type OspitiOc = { notte: string; nomi: string[] };
/** turno = in turno alla cena; invitato = non in turno, paga l'OC (anche gli interpreti); pagaTu = può venire pagando sul posto. */
export type StatoCena = "turno" | "invitato" | "pagaTu";
export type CenaOc = { cena: string; stato: StatoCena; nota: string };
export type DatiOc = { ocNotti: NotteOc[]; ocOspiti: OspitiOc[]; ocCene: CenaOc[] };
export const CAMPI_OC = ["ocNotti", "ocOspiti", "ocCene"] as const;

const pulito = (v: unknown) => String(v ?? "").replace(/\s+/g, " ").trim();
/** «Mercoledì 9 – case varie» → «Mercoledì 9»; «Cena 212 – sabato 12/12 · Cena OC…» → «Cena 212 – sabato 12/12». */
const primaParte = (titolo: string, sep: string | RegExp) => pulito(titolo.split(sep)[0]);
/** Il titolo di una notte divide il giorno dal resto con «–» o, scritto a mano, con un trattino normale: «Sabato 12 - case varie». */
const SEPARATORE_NOTTE = /\s[–-]\s/;
/** «Nome Cognome (Cognento)» → «Nome Cognome»: chi ospita, senza l'indirizzo tra parentesi. */
const senzaParentesi = (t: string) => pulito(t.replace(/\(.*?\)/g, ""));

type RigaAlloggio = { notte: string; ospite: string; dove: string; note: string };
type RigaCena = { cena: string; nome: string; stato: StatoCena; nota: string };

export const leggiAlloggi = (righe: readonly string[][]): RigaAlloggio[] => {
  const fuori: RigaAlloggio[] = [];
  let notte = "";
  for (const r of righe) {
    const [a, b, c, d] = [0, 1, 2, 3].map((i) => pulito(r[i]));
    if (!a || a === "Ospite") continue;
    if (!b && !c) { if (/\d/.test(a)) notte = primaParte(a, SEPARATORE_NOTTE); continue; }   // titolo di un blocco (la prima riga «Chi dorme dove» non ha numeri)
    if (notte && c) fuori.push({ notte, ospite: a, dove: c, note: d });
  }
  return fuori;
};

const statoDa = (titoloBlocco: string): StatoCena | null => {
  const t = titoloBlocco.toLowerCase();
  // «pagando per sé», «pagano la cena in autonomia» (ma non «pagano l'OC»: chi è invitato)
  if (/senza turno|pagando|pagano(?!\s+l.oc)/.test(t)) return "pagaTu";
  if (/non in turno|interpret/.test(t)) return "invitato";
  if (/in turno/.test(t)) return "turno";
  return null;
};

/** `saltate` raccoglie le righe con un nome ma senza «Ruolo» che non sono il titolo di un blocco: senza avviso sparirebbero. */
export const leggiCena = (righe: readonly string[][], saltate: string[] = []): RigaCena[] => {
  const cena = primaParte(pulito(righe[0]?.[0]), "·");
  const fuori: RigaCena[] = [];
  let stato: StatoCena | null = null;
  for (const r of righe.slice(1)) {
    const [a, b, c] = [0, 1, 2].map((i) => pulito(r[i]));
    if (!a || a === "Nome") continue;
    if (!b) {   // titolo di un blocco, oppure una persona con il «Ruolo» vuoto
      const nuovo = statoDa(a);
      if (nuovo) stato = nuovo; else if (stato) saltate.push(a);
      continue;
    }
    if (/^\d+$/.test(b)) continue;                      // «Totale pagati dall'OC | 28»
    // la colonna C ripete il blocco («In turno»): si tiene solo se è una nota vera
    if (stato) fuori.push({ cena, nome: a, stato, nota: /^(non )?in turno$/i.test(c) ? "" : c });
  }
  return fuori;
};

const senzaAccenti = (t: string) => pulito(t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Due schede con lo stesso titolo in A1 (si copia una scheda e si dimentica di cambiarlo: «Embassy» ripeteva «Bocciofila») sarebbero
 *  la stessa cena, e chi è in entrambe terrebbe lo stato di una sola. Il titolo resta alla scheda che ha il suo nome dentro
 *  («Bocciofila - Venerdì 11» ~ «Cena Bocciofila – …»); le altre prendono il nome della loro scheda («Cena Embassy – Giovedì 10»).
 *  Se nessuna (o più d'una) ha il suo nome nel titolo, non si sa quale sia l'originale: tutte prendono il nome della scheda. */
export const titoliDistinti = (schede: readonly { nome: string; cena: string }[]): { cena: string; corretto: boolean }[] => {
  const chiave = (s: { cena: string }) => senzaAccenti(s.cena);
  const delNome = (s: { nome: string; cena: string }) => {
    const primaParola = senzaAccenti(s.nome).split(/[^a-z0-9]+/).find((p) => p.length > 2);
    return !!primaParola && chiave(s).includes(primaParola);
  };
  const dalNome = (nome: string) => { const t = pulito(nome).replace(/\s[–-]\s/, " – "); return /cena/i.test(t) ? t : `Cena ${t}`; };
  return schede.map((s) => {
    const uguali = schede.filter((x) => x.cena && chiave(x) === chiave(s));
    if (uguali.length < 2) return { cena: s.cena, corretto: false };
    const proprietarie = uguali.filter(delNome);
    return proprietarie.length === 1 && proprietarie[0] === s ? { cena: s.cena, corretto: false } : { cena: dalNome(s.nome), corretto: true };
  });
};

export type RisultatoOc = {
  perUid: Map<string, DatiOc>;
  nonAbbinati: string[];          // «Nome  [scheda]»
  ambigui: { nome: string; uids: string[] }[];
  cene: string[];
  errori: string[];
  saltate: string[];              // «Nome  [scheda]»: righe senza «Ruolo», non lette
  ignorate: string[];             // schede d'appoggio (né «Alloggi» né una cena): non lette
  titoliCorretti: string[];       // «Scheda: titolo in A1 uguale a quello di un'altra cena → …»: la cena è stata distinta lo stesso
};

export const calcolaAlloggiCeneOc = (fogli: readonly Foglio[], persone: readonly Persona[], alias?: Alias): RisultatoOc => {
  const indice = indicePersone(persone);
  const errori: string[] = [];
  const schedaAlloggi = fogli.find((f) => f.nome.trim().toLowerCase() === "alloggi");
  if (!schedaAlloggi) errori.push("Manca la scheda «Alloggi»");
  const alloggi = leggiAlloggi(schedaAlloggi?.righe ?? []);
  // una scheda «Alloggi» da cui non si legge nulla (svuotata, titoli senza giorno) toglierebbe le notti a tutti
  if (schedaAlloggi && !alloggi.length) errori.push("Alloggi: nessun pernottamento letto (ogni blocco ha un titolo con il giorno, es. «Venerdì 11»?)");
  // una cena ha sempre l'intestazione «Nome»: le altre schede («Riepilogo», «Foglio1») non si leggono come cene.
  // Una cena svuotata la tiene, quindi resta un errore («nessuna persona letta»)
  const eCena = (f: Foglio) => f.righe.some((r) => pulito(r[0]) === "Nome");
  const fogliCene = fogli.filter((f) => f !== schedaAlloggi && eCena(f));
  const ignorate = fogli.filter((f) => f !== schedaAlloggi && !eCena(f)).map((f) => f.nome);
  const saltate: string[] = [];
  const cene = fogliCene.map((f) => { const s: string[] = []; const r = leggiCena(f.righe, s); saltate.push(...s.map((n) => `${n}  [${f.nome}]`)); return r; });
  fogliCene.forEach((f, i) => { if (!cene[i]!.length) errori.push(`${f.nome}: nessuna persona letta`); });
  // titoli uguali in A1 → cene diverse (vedi titoliDistinti): senza, chi è in entrambe terrebbe lo stato di una sola
  const titoliCorretti: string[] = [];
  titoliDistinti(fogliCene.map((f, i) => ({ nome: f.nome, cena: cene[i]![0]?.cena ?? "" }))).forEach((t, i) => {
    if (!t.corretto) return;
    titoliCorretti.push(`${pulito(fogliCene[i]!.nome)}: il titolo in A1 è uguale a quello di un'altra scheda, letta come «${t.cena}»`);
    cene[i] = cene[i]!.map((r) => ({ ...r, cena: t.cena }));
  });

  const perUid = new Map<string, DatiOc>();
  const nonAbbinati = new Set<string>(), ambigui = new Map<string, string[]>();
  const uidDi = (nome: string, scheda: string): string | null => {
    const a = trovaPersona(indice, nome, alias);
    if (a && "uid" in a) return a.uid;
    if (a) ambigui.set(nome, a.ambiguo); else nonAbbinati.add(`${nome}  [${scheda}]`);
    return null;
  };
  const di = (uid: string) => { let d = perUid.get(uid); if (!d) perUid.set(uid, (d = { ocNotti: [], ocOspiti: [], ocCene: [] })); return d; };

  for (const r of alloggi) {
    const uid = uidDi(r.ospite, "Alloggi");
    const con = alloggi.filter((x) => x !== r && x.notte === r.notte && x.dove === r.dove).map((x) => x.ospite);
    if (uid) di(uid).ocNotti.push({ notte: r.notte, dove: r.dove, note: r.note, con });
  }
  // chi ospita: «Dorme da» è una persona iscritta (le case, «Casa OC», non si abbinano a nessuno e si saltano)
  const perCasa = new Map<string, { notte: string; dove: string; nomi: string[] }>();
  for (const r of alloggi) {
    const k = `${r.notte}|${r.dove}`;
    perCasa.set(k, { notte: r.notte, dove: r.dove, nomi: [...(perCasa.get(k)?.nomi ?? []), r.ospite] });
  }
  for (const c of perCasa.values()) {
    const a = trovaPersona(indice, senzaParentesi(c.dove), alias);
    if (a && "uid" in a) di(a.uid).ocOspiti.push({ notte: c.notte, nomi: c.nomi });
  }
  cene.forEach((righe, i) => {
    for (const r of righe) {
      const uid = uidDi(r.nome, fogliCene[i]!.nome);
      if (uid && !di(uid).ocCene.some((x) => x.cena === r.cena)) di(uid).ocCene.push({ cena: r.cena, stato: r.stato, nota: r.nota });
    }
  });
  return { perUid, nonAbbinati: [...nonAbbinati], ambigui: [...ambigui].map(([nome, uids]) => ({ nome, uids })), cene: [...new Set(cene.flat().map((r) => r.cena))], errori, saltate, ignorate, titoliCorretti };
};

/** Per il riepilogo dell'anteprima: chi dorme in una casa che non è né una persona iscritta né una «Casa …». */
export const caseSconosciute = (fogli: readonly Foglio[], persone: readonly Persona[], alias?: Alias): string[] => {
  const indice = indicePersone(persone);
  const alloggi = leggiAlloggi(fogli.find((f) => f.nome.trim().toLowerCase() === "alloggi")?.righe ?? []);
  return [...new Set(alloggi.map((r) => r.dove))].filter((d) => !/^casa\b/i.test(d) && !trovaPersona(indice, senzaParentesi(d), alias) && chiaveNome(d));
};
