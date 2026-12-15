// Turni navette del sabato (Social Programme, 12/12): dal foglio del WG a «la tua navetta» nel profilo di ognuno. Logica pura.
//
// Il foglio (una scheda, di solito «Turni navette»):
//   «NAVETTA 1 h 20:35» | … | «NAVETTA 2 h 20:55» …   una colonna di partenza per ogni navetta (ogni 4 colonne)
//   «Gruppo: …» / «Staff: …»                           sotto, nella stessa colonna (il gruppo si mostra, lo staff no)
//   «Nome» | «Ruolo» | «Sezione» | «CHECK SALITA»      intestazione dell'elenco, poi una persona per riga in ogni colonna
//   «NAVETTE DI RITORNO», poi righe «01:20 | Navetta 1 | Nome, Nome»   orari dei ritorni, facoltativi (partono a riempimento)
// Sezione e caselle di salita non si leggono: all'app servono solo chi sale su quale navetta e i responsabili OC a bordo.
import { chiaveNome, indicePersone, trovaPersona, type Alias, type Persona } from "./nomi.js";
import { compatto } from "./turni.js";
import { hhmm, minutiDa } from "./turniBibbia.js";

export type Ritorno = { numero: number; ora: string };
export type Corsa = { numero: number; ora: string; gruppo: string };
export type Salita = { nome: string; ruolo: string; sezione: string; numero: number };
export type Navette = { corse: Corsa[]; ritorni: Ritorno[]; salite: Salita[]; errori: string[]; avvisi: string[] };
/** Il campo `navettaSab` del profilo partecipanti/{uid}: lo legge l'area, lo scrive solo la Function. */
export type NavettaSab = { numero: number; ora: string; gruppo: string; responsabili: string[]; ritorni: Ritorno[] };

const PARTENZA = /^navetta\s*(\d+)\s*(?:h|ore|alle)?\s*(\d{1,2}[:.]\d{2})$/i;

/** Chi, tra le persone in elenco su una navetta, è un responsabile da mostrare agli altri di quella navetta (dal «Ruolo» del foglio). */
export const eResponsabile = (ruolo: string): boolean => {
  // parola intera: «OC», «oc », «Vice capo OC», «Capo OC» sì; «SOCIAL», «LOCALE», «STAFF» no
  return /\boc\b/i.test(ruolo);
};

/** La scheda dei turni navette: quella che ha le colonne «NAVETTA n h HH:MM» (preferita quella con «navett» nel nome). */
const schedaNavette = (fogli: readonly { nome: string; righe: string[][] }[]) => {
  const conPartenze = fogli.filter((f) => f.righe.some((r) => r.some((v) => PARTENZA.test(compatto(v)))));
  return conPartenze.find((f) => /navett/i.test(f.nome)) ?? conPartenze[0] ?? null;
};

export const leggiNavette = (fogli: readonly { nome: string; righe: string[][] }[]): Navette => {
  const vuoto: Navette = { corse: [], ritorni: [], salite: [], errori: [], avvisi: [] };
  const f = schedaNavette(fogli);
  if (!f) return { ...vuoto, errori: ["Nessuna scheda con le colonne «NAVETTA 1 h 20:35»: cambiato il formato del foglio?"] };
  const righe = f.righe.map((r) => r.map((v) => compatto(v)));
  const iTesta = righe.findIndex((r) => r.some((v) => PARTENZA.test(v)));
  // colonne delle navette: numero e ora di partenza, gruppo nelle righe subito sotto
  const colonne = righe[iTesta]!.flatMap((v, c) => {
    const m = PARTENZA.exec(v);
    if (!m) return [];
    const min = minutiDa(m[2]!);
    if (min == null) return [];
    const gruppo = righe.slice(iTesta + 1, iTesta + 4).map((r) => /^gruppo:\s*(.+)$/i.exec(r[c] ?? "")?.[1]).find(Boolean) ?? "";
    // «… – tot. 46/50»: il conteggio non serve a chi legge
    return [{ c, corsa: { numero: Number(m[1]), ora: hhmm(min), gruppo: gruppo.replace(/\s*[–-]\s*tot\..*$/i, "").trim() } }];
  });
  const numeri = colonne.map((x) => x.corsa.numero);
  const errori = numeri.filter((n, i) => numeri.indexOf(n) !== i).map((n) => `La navetta ${n} compare due volte nell'intestazione.`);
  // una navetta scritta in un altro modo («NAVETTA 3 – h 21:15») non deve sparire in silenzio con tutte le sue persone
  righe[iTesta]!.forEach((v) => { if (/^navetta\s*\d+/i.test(v) && !PARTENZA.test(v)) errori.push(`Intestazione non letta: «${v}» (scrivila come «NAVETTA 1 h 20:35»).`); });
  // un secondo blocco di navette più in basso verrebbe letto come elenco della prima: le persone finirebbero sulla navetta sbagliata
  if (righe.some((r, i) => i > iTesta && r.some((v) => PARTENZA.test(v)))) errori.push("C'è un secondo blocco «NAVETTA n h HH:MM» sotto il primo: metti tutte le navette nella stessa riga.");

  // elenco: dalla riga «Nome» fino a «NAVETTE DI RITORNO» (o alla fine)
  const iNomi = righe.findIndex((r, i) => i > iTesta && colonne.some(({ c }) => /^nome$/i.test(r[c] ?? "")));
  const iRitorno = righe.findIndex((r) => /^navett[ae]\s+di\s+ritorno/i.test(r[0] ?? ""));
  if (iNomi < 0) errori.push("Manca la riga d'intestazione «Nome | Ruolo» sotto le navette.");
  const salite: Salita[] = [];
  if (iNomi >= 0) {
    righe.slice(iNomi + 1, iRitorno > iNomi ? iRitorno : undefined).forEach((r) => {
      for (const { c, corsa } of colonne) {
        const nome = r[c] ?? "";
        if (nome && !/^nome$/i.test(nome)) salite.push({ nome, ruolo: r[c + 1] ?? "", sezione: r[c + 2] ?? "", numero: corsa.numero });
      }
    });
  }
  const avvisi: string[] = [];
  const ritorni: Ritorno[] = iRitorno < 0 ? [] : righe.slice(iRitorno + 1).flatMap((r) => {
    const min = /^\d{1,2}[:.]\d{2}$/.test(r[0] ?? "") ? minutiDa(r[0]!) : null, n = /navetta\s*(\d+)/i.exec(r[1] ?? "")?.[1];
    if (n && min == null) avvisi.push(`Ritorno della navetta ${n} senza un orario leggibile («${r[0] ?? ""}»): non compare.`);
    return min != null && n ? [{ numero: Number(n), ora: hhmm(min) }] : [];
  });
  // i ritorni partono a riempimento: la sezione «NAVETTE DI RITORNO» è facoltativa, se manca non è un avviso
  if (!colonne.length) errori.push("Nessuna navetta letta dall'intestazione.");
  else if (!salite.length) errori.push("Nessun nome sotto le navette: cambiato il formato del foglio?");
  return { corse: colonne.map((x) => x.corsa), ritorni, salite, errori, avvisi };
};

/** Da chi sale su quale navetta a uid → NavettaSab. Chi è scritto su due navette prende la prima e si segnala.
 *  Due iscritti con lo stesso nome (un alias sul nome non li separa) si distinguono dalla colonna «Sezione», se coincide con una sola iscrizione. */
export const calcolaNavette = (n: Navette, persone: readonly (Persona & { sezione?: string })[], alias?: Alias) => {
  const indice = indicePersone(persone);
  const perUid = new Map<string, NavettaSab>();
  const nonAbbinati: string[] = [], ambigui: string[] = [], doppi: string[] = [];
  const nomeDi = new Map(persone.map((p) => [p.uid, `${p.nome} ${p.cognome}`.trim()]));
  const sezioneDi = new Map(persone.map((p) => [p.uid, chiaveNome(p.sezione ?? "")]));
  const abbinati = n.salite.map((s) => {
    let a = trovaPersona(indice, s.nome, alias);
    if (a && "ambiguo" in a && chiaveNome(s.sezione)) {
      const stessa = a.ambiguo.filter((u) => sezioneDi.get(u) === chiaveNome(s.sezione));
      if (stessa.length === 1) a = { uid: stessa[0]! };
    }
    if (!a) nonAbbinati.push(`${s.nome} (navetta ${s.numero})`);
    else if ("ambiguo" in a) ambigui.push(`${s.nome} (navetta ${s.numero})`);
    return { ...s, uid: a && "uid" in a ? a.uid : null };
  });
  // responsabili di ogni navetta, con il nome dell'iscrizione (nel foglio sono spesso in maiuscolo e con spazi in più)
  const responsabili = new Map<number, { uid: string | null; nome: string }[]>();
  for (const s of abbinati) {
    if (!eResponsabile(s.ruolo) || (s.uid && responsabili.get(s.numero)?.some((r) => r.uid === s.uid))) continue;
    responsabili.set(s.numero, [...(responsabili.get(s.numero) ?? []), { uid: s.uid, nome: (s.uid && nomeDi.get(s.uid)) || s.nome }]);
  }
  for (const s of abbinati) {
    if (!s.uid) continue;
    const prima = perUid.get(s.uid);
    if (prima) { if (prima.numero !== s.numero) doppi.push(`${s.nome}: navetta ${prima.numero} e ${s.numero} (vale la ${prima.numero})`); continue; }
    const corsa = n.corse.find((c) => c.numero === s.numero)!;
    perUid.set(s.uid, {
      numero: corsa.numero, ora: corsa.ora, gruppo: corsa.gruppo.slice(0, 200), ritorni: n.ritorni,
      responsabili: (responsabili.get(s.numero) ?? []).filter((r) => r.uid !== s.uid).map((r) => r.nome.slice(0, 80)),
    });
  }
  return { perUid, nonAbbinati, ambigui, doppi };
};
