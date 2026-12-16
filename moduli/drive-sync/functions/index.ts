// File dell'OC e del WG su Drive → Firestore, in automatico ogni 5 minuti (R18 e R20). Questo è il motore: parla con Drive,
// tiene il blocco di sicurezza, il lease e il pannello. Cosa si legge e cosa si scrive lo decidono le fonti dei moduli
// (turni, rooming, alloggi OC, navette…): ognuna sta in moduli/<modulo>/functions/drive/ e si dichiara in `fontiDrive`.
// A ogni giro si chiede a Drive solo quando il file è stato modificato; se è cambiato lo si scarica come .xlsx e lo si legge
// con lo stesso codice degli script del terminale (che restano il piano B). Va bene sia un Foglio Google sia un .xlsx su Drive.
// I file si leggono in sola lettura: all'account di servizio delle Functions basta l'accesso «Visualizzatore».
// Configurazione e ultimo esito in impostazioni/{fonte} (chiuso ai client): il pannello passa dalla callable sincronizzaFile.
import { FieldValue } from "firebase-admin/firestore";
import { HttpsError, onCall, type CallableRequest } from "firebase-functions/v2/https";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { GoogleAuth } from "google-auth-library";
import { db } from "../../lib/admin.js";
import { leggiAlias } from "../../lib/nomi.js";
import { richiediRuolo } from "../../lib/permessi.js";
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
// Le fonti (turni, rooming, alloggi OC, navette…) le portano i moduli: fonti.generata.ts le elenca, generato da `npm run genera`.
// `FONTI` è modificabile apposta: i test del motore ci mettono una fonte finta.
import { FONTI_DEI_MODULI } from "./fonti.generata.js";
import type { Fonte, Lettura } from "./aiuti.js";

export type { Fonte, Lettura } from "./aiuti.js";
export const FONTI: Record<string, Fonte> = { ...FONTI_DEI_MODULI };
export type ChiaveFonte = string;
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
    const recente = typeof imp.lettoIl === "number" && (FONTI[chiave]!.rilettura === false || adesso - imp.lettoIl < RILETTURA);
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
    letto = await FONTI[chiave]!.leggi(contenuto, leggiAlias(voci, (e) => uidDa(normalizzaEmail(e))), imp);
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
/** Una fonte con `soloOrganizzatore` (la Bibbia dei turni) la gestisce solo l'organizzazione: `iscrizioni` non la legge. */
const puoGestire = (req: CallableRequest<unknown>, k: ChiaveFonte) =>
  !FONTI[k]!.soloOrganizzatore || req.auth?.token.organizzatore === true || req.auth?.token.dev === true;

const stato = async (req: CallableRequest<unknown>) => {
  const fonti = await Promise.all((Object.keys(FONTI) as ChiaveFonte[]).map(async (k) => {
    const tutto = (await db.doc(docImpostazioni(k)).get()).data() ?? {};
    // chi non gestisce il file vede solo se e quando si è aggiornato: niente link, alias né avvisi con i nomi
    const d = puoGestire(req, k) ? tutto
      : { attiva: tutto.attiva, esito: tutto.esito, nomeFile: tutto.nomeFile, link: tutto.link ? "configurato" : "", ultimaSincronizzazione: tutto.ultimaSincronizzazione, ultimoControllo: tutto.ultimoControllo };
    return {
      // il link per «apri il file» si ricostruisce dall'id: quello digitato potrebbe puntare altrove
      chiave: k, nome: FONTI[k]!.nome, modificabile: puoGestire(req, k), link: String(d.link ?? ""), apri: typeof d.fileId === "string" && d.fileId ? `https://drive.google.com/open?id=${d.fileId}` : "",
      forzabile: d.esito === "bloccata" && d.forzabile === true, usaAlias: !FONTI[k]!.senzaAlias, alias: Array.isArray(d.alias) ? d.alias.map(String) : [], attiva: d.attiva === true,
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
