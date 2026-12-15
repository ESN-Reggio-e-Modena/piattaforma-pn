// File dell'OC e del WG su Drive → Firestore, in automatico ogni 5 minuti (R18 e R20): Bibbia dei turni, rooming, alloggi e cene OC/Staff,
// ordine del giorno dell'Assemblea, turni navette del sabato.
// A ogni giro si chiede a Drive solo quando il file è stato modificato; se è cambiato lo si scarica come .xlsx e lo si legge
// con lo stesso codice degli script del terminale (che restano il piano B). Va bene sia un Foglio Google sia un .xlsx su Drive.
// I file si leggono in sola lettura: all'account di servizio delle Functions basta l'accesso «Visualizzatore».
// Configurazione e ultimo esito in impostazioni/{fonte} (chiuso ai client): il pannello passa dalla callable sincronizzaFile.
import { FieldValue } from "firebase-admin/firestore";
import { HttpsError, onCall, type CallableRequest } from "firebase-functions/v2/https";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { GoogleAuth } from "google-auth-library";
import { db } from "../../lib/admin.js";
import { CAMPI_OC, calcolaAlloggiCeneOc, caseSconosciute } from "../../lib/alloggiCeneOc.js";
import { calcolaNavette, leggiNavette } from "../../lib/navette.js";
import { leggiAlias, nomiSimili, type Alias } from "../../lib/nomi.js";
import { richiediRuolo } from "../../lib/permessi.js";
import { CAMPO_ALLOGGIO, calcolaRooming, leggiRoomingDaFogli } from "../../lib/rooming.js";
import { leggiFogliExcel, leggiFogliRooming } from "../../lib/roomingExcel.js";
import { leggiBibbia, motivoBloccoAuto } from "../../lib/turniImport.js";
import { normalizzaEmail, uidDa } from "../../lib/uid.js";

const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

// ---------- Drive ----------
export type InfoFile = { nome: string; modificato: string; tipo: string; byte?: number; cestino?: boolean };
/** Oltre questa dimensione un .xlsx non si scarica: riempirebbe la memoria della Function e fermerebbe anche gli altri file. */
const MAX_BYTE = 25 * 1024 * 1024;
/** Accesso a Drive (sostituibile nei test). */
export type LettoreDrive = { info: (id: string) => Promise<InfoFile>; scarica: (id: string, tipo: string) => Promise<Buffer> };

const auth = new GoogleAuth({ scopes: ["https://www.googleapis.com/auth/drive.readonly"] });
const API = "https://www.googleapis.com/drive/v3/files";
const lettoreGoogle: LettoreDrive = {
  info: async (id) => {
    const r = await (await auth.getClient()).request<{ name?: string; modifiedTime?: string; mimeType?: string; size?: string; trashed?: boolean }>({
      url: `${API}/${encodeURIComponent(id)}?fields=name,modifiedTime,mimeType,size,trashed&supportsAllDrives=true`,
    });
    // `size` c'è solo per i file caricati (.xlsx), non per i Fogli Google
    return { nome: r.data.name ?? "", modificato: r.data.modifiedTime ?? "", tipo: r.data.mimeType ?? "", byte: r.data.size ? Number(r.data.size) : undefined, cestino: r.data.trashed === true };
  },
  scarica: async (id, tipo) => {
    // un Foglio Google si esporta in .xlsx; un .xlsx caricato su Drive si scarica così com'è
    const url = tipo === "application/vnd.google-apps.spreadsheet"
      ? `${API}/${encodeURIComponent(id)}/export?mimeType=${encodeURIComponent(XLSX)}`
      : `${API}/${encodeURIComponent(id)}?alt=media&supportsAllDrives=true`;
    const r = await (await auth.getClient()).request<ArrayBuffer>({ url, responseType: "arraybuffer" });
    return Buffer.from(r.data);
  },
};

/** L'email con cui condividere i file (la mostra il pannello). */
export const emailServizio = async (): Promise<string> => {
  try { return (await auth.getCredentials()).client_email ?? ""; } catch { return ""; }
};

/** L'id del file da un link di Drive o Fogli («/d/<id>/», «?id=<id>») o l'id stesso. */
export const idDaLink = (link: string): string | null => {
  const s = link.trim();
  const m = /\/d\/([\w-]{20,})/.exec(s) ?? /[?&]id=([\w-]{20,})/.exec(s) ?? /^([\w-]{20,})$/.exec(s);
  return m?.[1] ?? null;
};

// ---------- le fonti ----------
/** Cosa una fonte ha letto dal file: se `blocco` o `errori` non sono vuoti non si scrive nulla. */
type Lettura = { errori: string[]; avvisi: string[]; blocco?: string | null; scrivi: () => Promise<string>; totale: number };
/** `rilettura: false`: il file si rilegge solo quando cambia, non anche ogni RILETTURA ore. `senzaAlias`: il file non ha nomi da abbinare. */
type Fonte = { nome: string; rilettura?: false; senzaAlias?: true; leggi: (contenuto: Buffer, alias: Alias, imp: Record<string, unknown>) => Promise<Lettura> };

const persone = async (soloOc: boolean) => {
  const q = soloOc ? db.collection("partecipanti").where("gruppo", "==", "oc") : db.collection("partecipanti");
  return (await q.get()).docs.filter((d) => d.get("attivo") !== false);
};
const nomiDi = (docs: FirebaseFirestore.QueryDocumentSnapshot[]) => docs.map((d) => ({ uid: d.id, nome: String(d.get("nome") ?? ""), cognome: String(d.get("cognome") ?? "") }));
/** Un lotto di Firestore è atomico fino a 500 scritture: fino a quel numero o passa tutto o niente. Oltre, si spezza nell'ordine dato. */
export const LOTTO = 500;
const aLotti = async (op: ((b: FirebaseFirestore.WriteBatch) => void)[]) => {
  for (let i = 0; i < op.length; i += LOTTO) { const b = db.batch(); op.slice(i, i + LOTTO).forEach((f) => f(b)); await b.commit(); }
};

const turni: Fonte = {
  nome: "Bibbia dei turni OC/Staff",
  rilettura: false,
  leggi: async (contenuto, alias, imp) => {
    const letto = await leggiBibbia(contenuto, nomiDi(await persone(true)), { alias, navetteDaGriglia: imp.navette !== "foglio" });
    const avvisi = [...letto.nonAbbinati.map((n) => `Non abbinato (non vedrà i suoi turni): ${n}`), ...letto.ambigui.map((a) => `Omonimi, non abbinati: ${a.nome}`)];
    const attuali = await db.collection("turni").get();
    return {
      // un alias verso chi non è OC/Staff è un errore, non un blocco: «Aggiorna comunque» non deve poterlo scavalcare
      errori: [...letto.errori, ...(letto.estranei.length ? ["Un alias punta a chi non è OC/Staff attivo: correggilo nel pannello."] : [])],
      avvisi, totale: letto.turni.length, blocco: motivoBloccoAuto({ attuali: attuali.size, nuovi: letto.turni.length }),
      scrivi: async () => {
        // turni nuovi e cancellati nello stesso lotto atomico: se la scrittura si ferma non restano turni doppi
        // (un turno con l'orario cambiato ha un id nuovo: senza atomicità comparirebbe sia col vecchio sia col nuovo orario).
        // Solo oltre LOTTO operazioni si spezza, e allora prima i nuovi e poi le cancellazioni: nessuno resta senza turni.
        const nuovi = new Set(letto.turni.map((t) => t.id));
        const tolti = attuali.docs.filter((d) => !nuovi.has(d.id));
        await aLotti([
          ...letto.turni.map(({ id, ...t }) => (b: FirebaseFirestore.WriteBatch) => { b.set(db.doc(`turni/${id}`), { ...t, aggiornato: FieldValue.serverTimestamp() }); }),
          ...tolti.map((d) => (b: FirebaseFirestore.WriteBatch) => { b.delete(d.ref); }),
        ]);
        if (letto.turni.length + tolti.length > LOTTO) console.warn(`turni: ${letto.turni.length + tolti.length} scritture, oltre un lotto atomico`);
        return `${letto.turni.length} turni, tolti ${tolti.length}.`;
      },
    };
  },
};

const rooming: Fonte = {
  nome: "Rooming dei partecipanti",
  leggi: async (contenuto, alias) => {
    const { righe, errori } = leggiRoomingDaFogli(await leggiFogliRooming(contenuto));
    const attivi = await persone(false);
    const calcolato = calcolaRooming(righe, nomiDi(attivi), alias);
    const idAttivi = new Set(attivi.map((d) => d.id));
    const campi = Object.values(CAMPO_ALLOGGIO);
    const conAlloggio = attivi.filter((d) => campi.some((c) => d.get(c))).length;
    // come nello script: chi non è più nel foglio non si tocca (il WG lo svuota a mano), si segnala soltanto
    const rimasti = attivi.filter((d) => !calcolato.perUid.has(d.id) && campi.some((c) => d.get(c)));
    const avvisi = [
      ...calcolato.nonAbbinati.map((n) => `Non abbinato: ${n.nome} [${n.scheda}]`), ...calcolato.ambigui.map((n) => `Omonimi, non abbinati: ${n.nome} [${n.scheda}]`),
      ...calcolato.avvisi, ...rimasti.map((d) => `Non più nel foglio, il soggiorno vecchio resta: ${d.get("nome")} ${d.get("cognome")}`),
    ];
    return {
      errori: [...errori, ...([...calcolato.perUid.keys()].some((u) => !idAttivi.has(u)) ? ["Un alias punta a chi non è iscritto: correggilo nel pannello."] : [])],
      avvisi, totale: calcolato.perUid.size, blocco: motivoBloccoAuto({ attuali: conAlloggio, nuovi: calcolato.perUid.size }),
      scrivi: async () => {
        await aLotti([...calcolato.perUid].map(([uid, dati]) => (b) => {
          const agg: Record<string, unknown> = { aggiornato: FieldValue.serverTimestamp() };
          for (const c of campi) agg[c] = dati[c] ?? FieldValue.delete();
          b.set(db.doc(`partecipanti/${uid}`), agg, { mergeFields: [...campi, "aggiornato"] });
        }));
        return `${calcolato.perUid.size} profili aggiornati.`;
      },
    };
  },
};

const quanti = (docs: FirebaseFirestore.QueryDocumentSnapshot[], c: string) =>
  docs.reduce((n, d) => n + (Array.isArray(d.get(c)) ? (d.get(c) as unknown[]).length : 0), 0);
const quantiNuovi = (perUid: Map<string, Record<string, unknown[]>>, c: string) => [...perUid.values()].reduce((n, d) => n + (d[c]?.length ?? 0), 0);

const alloggiOc: Fonte = {
  nome: "Alloggi e cene OC/Staff",
  leggi: async (contenuto, alias) => {
    const fogli = await leggiFogliExcel(contenuto);
    const oc = await persone(true);
    const calcolato = calcolaAlloggiCeneOc(fogli, nomiDi(oc), alias);
    const idOc = new Set(oc.map((d) => d.id));
    const conDati = oc.filter((d) => CAMPI_OC.some((c) => d.get(c) !== undefined));
    const mancanti = conDati.filter((d) => !calcolato.perUid.has(d.id));
    const nome = (d: FirebaseFirestore.QueryDocumentSnapshot) => `${d.get("nome") ?? ""} ${d.get("cognome") ?? ""}`.trim();
    // chi manca dal file perde alloggi e cene, a meno che non sia solo scritto male: se somiglia a un nome del file rimasto senza
    // abbinamento (o a una riga non letta) la persona «manca» solo in apparenza, e svuotarla le toglierebbe i dati veri.
    // Chi non somiglia a nessuno è uscito davvero e si svuota subito, anche se altri nomi del file sono ancora da abbinare.
    const dubbi = [...calcolato.nonAbbinati, ...calcolato.ambigui.map((a) => a.nome), ...calcolato.saltate];
    const simili = new Map(mancanti.map((d) => [d.id, nomiSimili(nome(d), dubbi)]));
    const daSvuotare = mancanti.filter((d) => !simili.get(d.id)!.length);
    const avvisi = [
      ...calcolato.nonAbbinati.map((n) => `Non abbinato: ${n}`), ...calcolato.ambigui.map((a) => `Omonimi, non abbinati: ${a.nome}`),
      ...calcolato.saltate.map((n) => `Senza «Ruolo», riga non letta: ${n}`),
      ...calcolato.ignorate.map((n) => `Scheda «${n}» ignorata: non ha la colonna «Nome» di una cena`),
      ...calcolato.titoliCorretti.map((t) => `Titolo duplicato, cena distinta lo stesso: ${t}`),
      ...caseSconosciute(fogli, nomiDi(oc), alias).map((c) => `«Dorme da» sconosciuto: ${c}`),
      ...mancanti.map((d) => simili.get(d.id)!.length
        ? `Non più nel file, NON svuotato: somiglia a un nome non abbinato (${simili.get(d.id)!.join("; ")}). Se è la stessa persona, aggiungi l'alias nel pannello: ${nome(d)}`
        : `Non più nel file, svuotato: ${nome(d)}`),
    ];
    return {
      errori: [...calcolato.errori, ...([...calcolato.perUid.keys()].some((u) => !idOc.has(u)) ? ["Un alias punta a chi non è OC/Staff attivo: correggilo nel pannello."] : [])],
      // la regola della metà sulle persone e anche su notti e cene: chi è in una cena resta tra le persone anche se le notti spariscono
      avvisi, totale: calcolato.perUid.size,
      blocco: motivoBloccoAuto({ attuali: conDati.length, nuovi: calcolato.perUid.size })
        ?? motivoBloccoAuto({ attuali: quanti(oc, "ocNotti"), nuovi: quantiNuovi(calcolato.perUid, "ocNotti") })
        ?? motivoBloccoAuto({ attuali: quanti(oc, "ocCene"), nuovi: quantiNuovi(calcolato.perUid, "ocCene") }),
      scrivi: async () => {
        const scritture = [...[...calcolato.perUid].map(([uid, d]) => ({ uid, d: d as Record<string, unknown> | null })), ...daSvuotare.map((d) => ({ uid: d.id, d: null }))];
        await aLotti(scritture.map(({ uid, d }) => (b) => {
          const agg: Record<string, unknown> = { aggiornato: FieldValue.serverTimestamp() };
          for (const c of CAMPI_OC) agg[c] = d?.[c] ?? FieldValue.delete();
          b.set(db.doc(`partecipanti/${uid}`), agg, { mergeFields: [...CAMPI_OC, "aggiornato"] });
        }));
        return `${calcolato.perUid.size} profili aggiornati, ${daSvuotare.length} svuotati.`;
      },
    };
  },
};

/** Turni navette del sabato (foglio del WG): ognuno trova nel profilo (`navettaSab`) la sua navetta, l'ora, il gruppo,
 *  i responsabili OC a bordo e gli orari dei ritorni. Vale per tutti i gruppi (partecipanti, OC/Staff, Fee Feste).
 *  Chi non è più nel foglio perde la navetta solo se tutti i nomi del foglio sono abbinati (come alloggi e cene OC). */
export const CAMPO_NAVETTA = "navettaSab";
const navette: Fonte = {
  nome: "Turni navette del sabato",
  leggi: async (contenuto, alias) => {
    const letto = leggiNavette(await leggiFogliExcel(contenuto));
    const attivi = await persone(false);
    const calcolato = calcolaNavette(letto, attivi.map((d) => ({ uid: d.id, nome: String(d.get("nome") ?? ""), cognome: String(d.get("cognome") ?? ""), sezione: String(d.get("sezione") ?? "") })), alias);
    const idAttivi = new Set(attivi.map((d) => d.id));
    const conNavetta = attivi.filter((d) => d.get(CAMPO_NAVETTA) !== undefined);
    const mancanti = conNavetta.filter((d) => !calcolato.perUid.has(d.id));
    const nome = (d: FirebaseFirestore.QueryDocumentSnapshot) => `${d.get("nome") ?? ""} ${d.get("cognome") ?? ""}`.trim();
    // Chi manca dal foglio perde la navetta, a meno che non sia solo scritto male: se somiglia a un nome del foglio rimasto senza
    // abbinamento (refuso, nome abbreviato, omonimo) la si tiene. Chi non somiglia a nessuno è uscito davvero e la perde subito,
    // anche se altri nomi del foglio sono ancora da abbinare (per esempio persone non iscritte): così una modifica al foglio non blocca le altre.
    const dubbi = [...calcolato.nonAbbinati, ...calcolato.ambigui];
    const simili = new Map(mancanti.map((d) => [d.id, nomiSimili(nome(d), dubbi)]));
    const daSvuotare = mancanti.filter((d) => !simili.get(d.id)!.length);
    return {
      errori: [...letto.errori, ...([...calcolato.perUid.keys()].some((u) => !idAttivi.has(u)) ? ["Un alias punta a chi non è iscritto: correggilo nel pannello."] : [])],
      avvisi: [
        ...letto.avvisi, ...calcolato.nonAbbinati.map((n) => `Non abbinato (non vedrà la sua navetta): ${n}`), ...calcolato.ambigui.map((n) => `Omonimi, non abbinati: ${n}`),
        ...calcolato.doppi.map((n) => `Su due navette: ${n}`),
        ...mancanti.map((d) => simili.get(d.id)!.length
          ? `Non più nel foglio, navetta NON tolta: somiglia a un nome non abbinato (${simili.get(d.id)!.join("; ")}). Se è la stessa persona, aggiungi l'alias nel pannello: ${nome(d)}`
          : `Non più nel foglio, navetta tolta: ${nome(d)}`),
      ],
      totale: calcolato.perUid.size, blocco: motivoBloccoAuto({ attuali: conNavetta.length, nuovi: calcolato.perUid.size }),
      scrivi: async () => {
        const scritture = [...[...calcolato.perUid].map(([uid, d]) => ({ uid, d: d as unknown })), ...daSvuotare.map((d) => ({ uid: d.id, d: null as unknown }))];
        await aLotti(scritture.map(({ uid, d }) => (b) => {
          b.set(db.doc(`partecipanti/${uid}`), { [CAMPO_NAVETTA]: d ?? FieldValue.delete(), aggiornato: FieldValue.serverTimestamp() }, { mergeFields: [CAMPO_NAVETTA, "aggiornato"] });
        }));
        return `${calcolato.perUid.size} persone con la navetta (${letto.corse.length} corse, ${letto.ritorni.length} ritorni), ${daSvuotare.length} tolte.`;
      },
    };
  },
};

export * from "./turniGestione.js";
export const FONTI = { turni, rooming, alloggiOc, navette } as const satisfies Record<string, Fonte>;
export type ChiaveFonte = keyof typeof FONTI;
const eFonte = (k: unknown): k is ChiaveFonte => typeof k === "string" && Object.hasOwn(FONTI, k);
export const docImpostazioni = (k: ChiaveFonte) => `impostazioni/${k}`;

// ---------- la sincronizzazione ----------
export type Esito = {
  esito: "ok" | "invariato" | "bloccata" | "errore" | "spenta" | "non-configurata";
  messaggio: string; totale: number; errori: string[]; avvisi: string[];
};

/** Una sincronizzazione di una fonte. Dal pannello: `rileggi` legge il file anche se non è cambiato (o se l'automatico è spento);
 *  `forza` scavalca anche il blocco di sicurezza (con conferma). */
const TIPI = ["application/vnd.google-apps.spreadsheet", XLSX];
const DURATA_LEASE = 5 * 60_000;
/** Ogni quanto si rilegge comunque il file: chi si iscrive o corregge il nome dopo l'ultima lettura viene abbinato anche se il file non cambia. */
const RILETTURA = 6 * 3600_000;

export const sincronizza = async (chiave: ChiaveFonte, o: { rileggi?: boolean; forza?: boolean; lettore?: LettoreDrive; autore?: string; adesso?: number } = {}): Promise<Esito> => {
  const rif = db.doc(docImpostazioni(chiave));
  const adesso = o.adesso ?? Date.now();
  // una sola esecuzione per fonte alla volta (job orario, «Aggiorna ora» di due persone): chi arriva secondo rinuncia
  // il valore del lease è di questa esecuzione: alla fine si toglie solo se è ancora il suo (un giro rimasto appeso oltre la
  // scadenza non deve liberare il lease di quello dopo)
  const mio = adesso + DURATA_LEASE + Math.random();
  const imp = await db.runTransaction(async (t) => {
    const d = (await t.get(rif)).data() ?? {};
    if (typeof d.inCorsoFino === "number" && d.inCorsoFino > adesso) return null;
    if (d.fileId) t.set(rif, { inCorsoFino: mio }, { merge: true });
    return d;
  });
  if (!imp) return { esito: "errore", messaggio: "Un aggiornamento di questo file è già in corso: riprova tra un minuto.", totale: 0, errori: [], avvisi: [] };
  try { return await esegui(chiave, rif, imp, adesso, o); } finally {
    if (imp.fileId) {
      await db.runTransaction(async (t) => { if ((await t.get(rif)).get("inCorsoFino") === mio) t.update(rif, { inCorsoFino: FieldValue.delete() }); });
    }
  }
};

const esegui = async (chiave: ChiaveFonte, rif: FirebaseFirestore.DocumentReference, imp: Record<string, unknown>, adesso: number,
  o: { rileggi?: boolean; forza?: boolean; lettore?: LettoreDrive; autore?: string }): Promise<Esito> => {
  const autore = o.autore ?? "automatica";
  const salva = async (e: Esito, extra: Record<string, unknown> = {}) => {
    await rif.set({ ...e, errori: e.errori.slice(0, 50), avvisi: e.avvisi.slice(0, 80), ultimaSincronizzazione: FieldValue.serverTimestamp(), ultimoControllo: FieldValue.serverTimestamp(), autore, ...extra }, { merge: true });
    return e;
  };
  const vuoto = { totale: 0, errori: [], avvisi: [] };
  const fileId = typeof imp.fileId === "string" ? imp.fileId : "";
  if (!fileId) return { esito: "non-configurata", messaggio: "Inserisci nel pannello il link del file.", ...vuoto };
  if (imp.attiva !== true && !o.rileggi) return { esito: "spenta", messaggio: "Aggiornamento automatico spento.", ...vuoto };

  const lettore = o.lettore ?? lettoreGoogle;
  let info: InfoFile, contenuto: Buffer;
  try {
    info = await lettore.info(fileId);
    // niente da fare se il file non è cambiato dall'ultima lettura: si annota solo l'ora del controllo
    if (!TIPI.includes(info.tipo)) {
      return salva({ esito: "errore", messaggio: "Il link non è un Foglio Google né un file Excel (.xlsx): controlla il link.", ...vuoto });
    }
    if (info.cestino) return salva({ esito: "errore", messaggio: "Il file è nel cestino di Drive: ripristinalo o metti il link di quello nuovo.", ...vuoto });
    if ((info.byte ?? 0) > MAX_BYTE) return salva({ esito: "errore", messaggio: "Il file è troppo grande (oltre 25 MB): togli le schede che non servono.", ...vuoto });
    const recente = typeof imp.lettoIl === "number" && (FONTI[chiave].rilettura === false || adesso - imp.lettoIl < RILETTURA);
    if (!o.rileggi && recente && info.modificato && info.modificato === imp.versioneLetta) {
      // dopo un errore passeggero (Drive non raggiungibile) il pannello non deve continuare a mostrare «Errore»
      await rif.set({ ultimoControllo: FieldValue.serverTimestamp(), ...(imp.esito === "errore" ? { esito: "invariato", messaggio: "Il file non è cambiato." } : {}) }, { merge: true });
      return { esito: "invariato", messaggio: "Il file non è cambiato.", totale: Number(imp.totale ?? 0), errori: [], avvisi: [] };
    }
    contenuto = await lettore.scarica(fileId, info.tipo);
  } catch (e) {
    const codice = (e as { response?: { status?: number; data?: unknown } }).response?.status;
    console.error(`sincronizzazione ${chiave}: lettura da Drive non riuscita`, codice, JSON.stringify((e as { response?: { data?: unknown } }).response?.data ?? String(e)).slice(0, 500));
    const troppo = JSON.stringify((e as { response?: { data?: unknown } }).response?.data ?? "").includes("exportSizeLimitExceeded");
    const messaggio = troppo ? "Il Foglio è troppo grande perché Drive lo esporti (oltre 10 MB): togli le schede che non servono."
      : codice === 403 || codice === 404
      ? "Non riesco ad aprire il file: controlla il link e che sia condiviso come «Visualizzatore» con l'account di servizio."
      : "Lettura del file non riuscita, riprovo al prossimo giro.";
    return salva({ esito: "errore", messaggio, ...vuoto });
  }

  let letto: Lettura;
  try {
    const voci = Array.isArray(imp.alias) ? imp.alias.map(String) : [];
    letto = await FONTI[chiave].leggi(contenuto, leggiAlias(voci, (e) => uidDa(normalizzaEmail(e))), imp);
  } catch (e) {
    return salva({ esito: "errore", messaggio: `Il file non si legge: ${(e as Error).message}`, ...vuoto });
  }
  const base = { totale: letto.totale, errori: letto.errori, avvisi: letto.avvisi };
  if (letto.errori.length) return salva({ esito: "bloccata", messaggio: "Da correggere prima di aggiornare: i dati attuali restano.", ...base }, { forzabile: false });
  // «Aggiorna comunque» vale solo per la versione del file che il pannello ha mostrato bloccata: se il file o il link sono cambiati
  // nel frattempo, si blocca di nuovo e si mostra il motivo nuovo
  const forzabile = imp.esito === "bloccata" && imp.forzabile === true && imp.versioneBloccata === info.modificato;
  if (letto.blocco && !(o.forza && forzabile)) {
    const nota = o.forza ? " (il file è cambiato dal blocco precedente: controlla il motivo e riprova)" : "";
    return salva({ esito: "bloccata", messaggio: letto.blocco + nota, ...base }, { forzabile: true, versioneBloccata: info.modificato });
  }

  let fatto: string;
  try { fatto = await letto.scrivi(); } catch (e) {
    // la scrittura a lotti può fermarsi a metà: versioneLetta non si salva, così al giro dopo si riscrive tutto
    console.error(`sincronizzazione ${chiave}: scrittura non riuscita`, e);
    return salva({ esito: "errore", messaggio: "Scrittura interrotta a metà: riprovo al prossimo giro (o premi «Aggiorna ora»).", ...base });
  }
  // il report lo leggono anche altri ruoli: niente email di chi ha premuto il pulsante (resta solo in impostazioni, chiuso)
  await db.doc(`report/${chiave}`).set({ file: info.nome, quando: FieldValue.serverTimestamp(), autore: o.autore ? "pannello" : "automatica", totale: letto.totale, avvisi: letto.avvisi.length });
  return salva({ esito: "ok", messaggio: `Aggiornati: ${fatto}`, ...base }, { versioneLetta: info.modificato, nomeFile: info.nome, lettoIl: adesso });
};

export const sincronizzaFileAuto = onSchedule(
  { schedule: "every 5 minutes", region: "europe-west1", timeZone: "Europe/Rome", retryCount: 0, memory: "512MiB", timeoutSeconds: 300 },
  async () => {
    // una fonte alla volta: un file rotto non ferma gli altri
    for (const k of Object.keys(FONTI) as ChiaveFonte[]) {
      try { await sincronizza(k); } catch (e) { console.error(`sincronizzazione ${k} non riuscita`, e); }
    }
  },
);

// ---------- pannello ----------
const ora = (v: unknown) => (v && typeof (v as { toMillis?: unknown }).toMillis === "function" ? (v as { toMillis: () => number }).toMillis() : null);
/** La Bibbia dei turni (link, «Aggiorna ora») la gestisce solo l'organizzazione: `iscrizioni` non legge i turni. */
const SOLO_ORGANIZZATORE: readonly ChiaveFonte[] = ["turni"];
const puoGestire = (req: CallableRequest<unknown>, k: ChiaveFonte) =>
  !SOLO_ORGANIZZATORE.includes(k) || req.auth?.token.organizzatore === true || req.auth?.token.dev === true;

const stato = async (req: CallableRequest<unknown>) => {
  const fonti = await Promise.all((Object.keys(FONTI) as ChiaveFonte[]).map(async (k) => {
    const tutto = (await db.doc(docImpostazioni(k)).get()).data() ?? {};
    // chi non gestisce il file vede solo se e quando si è aggiornato: niente link, alias né avvisi con i nomi
    const d = puoGestire(req, k) ? tutto
      : { attiva: tutto.attiva, esito: tutto.esito, nomeFile: tutto.nomeFile, link: tutto.link ? "configurato" : "", ultimaSincronizzazione: tutto.ultimaSincronizzazione, ultimoControllo: tutto.ultimoControllo };
    return {
      // il link per «apri il file» si ricostruisce dall'id: quello digitato potrebbe puntare altrove
      chiave: k, nome: FONTI[k].nome, modificabile: puoGestire(req, k), link: String(d.link ?? ""), apri: typeof d.fileId === "string" && d.fileId ? `https://drive.google.com/open?id=${d.fileId}` : "",
      forzabile: d.esito === "bloccata" && d.forzabile === true, usaAlias: !FONTI[k].senzaAlias, alias: Array.isArray(d.alias) ? d.alias.map(String) : [], attiva: d.attiva === true,
      esito: String(d.esito ?? ""), messaggio: String(d.messaggio ?? ""), errori: d.errori ?? [], avvisi: d.avvisi ?? [], nomeFile: String(d.nomeFile ?? ""),
      ultimaSincronizzazione: ora(d.ultimaSincronizzazione), ultimoControllo: ora(d.ultimoControllo),
    };
  }));
  return { fonti, emailServizio: await emailServizio() };
};

type Richiesta = { azione?: string; fonte?: string; link?: string; alias?: string; attiva?: boolean; forza?: boolean };

export const sincronizzaFileGestore = async (req: CallableRequest<Richiesta>) => {
  richiediRuolo(req, "organizzatore", "iscrizioni");
  const { azione, fonte } = req.data ?? {};
  if (azione === "stato") return stato(req);
  if (!eFonte(fonte)) throw new HttpsError("invalid-argument", "File sconosciuto.");
  if (!puoGestire(req, fonte)) throw new HttpsError("permission-denied", "Questo file lo gestisce solo l'organizzazione.");
  const chi = String(req.auth?.token.email ?? req.auth?.uid ?? "");

  if (azione === "configura") {
    const link = String(req.data?.link ?? "").trim().slice(0, 500);
    const fileId = link ? idDaLink(link) : "";
    const diGoogle = !link || /^[\w-]{20,}$/.test(link) || /^https:\/\/(docs|drive)\.google\.com\//.test(link);
    if (fileId === null || !diGoogle) throw new HttpsError("invalid-argument", "Link non valido: incolla il link del file di Drive o del Foglio Google.");
    const alias = String(req.data?.alias ?? "").split("\n").map((r) => r.trim()).filter(Boolean).slice(0, 100);
    if (alias.some((a) => a.length > 200)) throw new HttpsError("invalid-argument", "Alias troppo lungo: uno per riga, «Nome nel file=Nome nell'iscrizione».");
    try { leggiAlias(alias, (e) => e); } catch (e) { throw new HttpsError("invalid-argument", (e as Error).message); }
    const rif = db.doc(docImpostazioni(fonte));
    const prima = (await rif.get()).data() ?? {};
    // file nuovo o alias cambiati: al prossimo giro si rilegge anche se il file non è stato modificato
    const rileggi = prima.fileId !== fileId || JSON.stringify(prima.alias ?? []) !== JSON.stringify(alias);
    await rif.set({
      link, fileId, alias, attiva: req.data?.attiva === true && !!fileId,
      // file nuovo o alias cambiati: anche un «Aggiorna comunque» rimasto dal file di prima non vale più
      ...(rileggi ? { versioneLetta: FieldValue.delete(), forzabile: false, versioneBloccata: FieldValue.delete() } : {}), configuratoDa: chi, configurato: FieldValue.serverTimestamp(),
    }, { merge: true });
    return stato(req);
  }

  if (azione === "ora") {
    const ultimo = await sincronizza(fonte, { rileggi: true, forza: req.data?.forza === true, autore: chi });
    return { ...(await stato(req)), ultimo: { fonte, ...ultimo } };
  }

  throw new HttpsError("invalid-argument", "Azione sconosciuta.");
};

export const sincronizzaFile = onCall({ region: "europe-west1", cors: true, invoker: "public", memory: "512MiB", timeoutSeconds: 120 }, sincronizzaFileGestore);
