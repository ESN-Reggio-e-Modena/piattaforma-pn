// Regole del flusso di lavoro con Git (per chi non è programmatore): cosa non si salva mai, come si chiamano i rami, quali messaggi vanno bene.
// File puro e provato (strumenti/test/flusso.test.ts): lo usano i comandi `npm run nuovo | salva | pubblica | stato` e gli hook in .githooks/.
// Tutto ciò che si dice all'utente è in italiano semplice.

/** Rami su cui di norma non si lavora e non si fa push: `main` pubblica subito in produzione. */
export const RAMI_PROTETTI = ["main"];
export const ramoProtetto = (ramo) => RAMI_PROTETTI.includes(ramo);

/** Chi può salvare e pubblicare direttamente su `main` senza passare da una Pull Request.
 *  `"*"` = tutti (oggi). Per limitarlo a certe persone, sostituisci il `"*"` con i loro nomi utente GitHub, per esempio ["utente1", "utente2"].
 *  Gli altri controlli (dati personali, chiavi, file enormi, messaggi vuoti) valgono per tutti, in ogni caso. */
export const AUTORIZZATI_SU_MAIN = ["*"];

const pulito = (t) => String(t ?? "").toLowerCase().replace(/\s+/g, "");

/** Nome utente GitHub di chi sta lavorando: dall'email «noreply» di GitHub (`123+nome@users.noreply.github.com`) oppure dal nome impostato in Git. */
export const loginDa = ({ nome, email } = {}) => {
  const m = String(email ?? "").match(/^\d+\+([^@]+)@users\.noreply\.github\.com$/i);
  return pulito(m ? m[1] : nome);
};

/** `true` se questa persona può pubblicare direttamente su `main`. Si riconosce dal nome utente GitHub o dal nome impostato in Git (maiuscole e spazi non contano). */
export const puoPubblicareSuMain = (identita, autorizzati = AUTORIZZATI_SU_MAIN) => {
  if (autorizzati.includes("*")) return true;
  const candidati = new Set([loginDa(identita), pulito(identita?.nome)].filter(Boolean));
  return autorizzati.some((a) => candidati.has(pulito(a)));
};

const VIETATI = [
  [/(^|\/)node_modules(\/|$)/, "è una cartella di librerie (node_modules): si ricrea da sola"],
  [/^app\/dist\//, "sono i file generati dalla build (app/dist): si ricreano da soli"],
  [/(^|\/)\.vitest\//, "sono file temporanei dei test: si ricreano da soli"],
  [/^functions\/lib\//, "sono i file generati dalla build delle Functions: si ricreano da soli"],
  [/^(badge|private)\//, "contiene dati personali dei partecipanti: non va mai in repo"],
  [/^public\/b\//, "contiene dati personali dei partecipanti: non va mai in repo"],
  [/(^|\/)\.env(\..+)?$/, "un file .env può contenere segreti (solo .env.example alla radice, senza valori, si può salvare)"],
  [/\.(xlsx|xls|xlsm|csv)$/i, "un foglio Excel o CSV può contenere dati personali dei partecipanti"],
  [/\.(pem|p12|pfx|key)$/i, "sembra una chiave privata"],
  [/(chiave|service-?account|credentials|secret)[^/]*\.json$/i, "sembra un file di chiavi o credenziali"],
  [/(^|\/)\.DS_Store$/, "è un file di sistema del computer"],
];

/** Limite oltre il quale un file non va salvato in repo senza chiedere (foto e audio del gioco restano sotto). */
export const MAX_BYTE = 8 * 1024 * 1024;

/** `null` se il file può essere salvato, altrimenti il motivo (in italiano). */
export const motivoFileVietato = (percorso) => {
  const p = percorso.replace(/\\/g, "/");
  if (p === ".env.example") return null;   // l'unico .env ammesso: solo alla radice, e il suo contenuto è controllato qui sotto
  for (const [re, motivo] of VIETATI) if (re.test(p)) return motivo;
  return null;
};

const ESTENSIONI_TESTO = /(\.(m?[jt]s|json|md|ya?ml|html?|astro|css|txt|sh|bat)|^\.env\.example)$/i;
const SEGRETI = [
  [/-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/, "una chiave privata"],
  [/"private_key"\s*:\s*"/, "le credenziali di un account di servizio"],
  [/\bghp_[A-Za-z0-9]{36}\b/, "un token di GitHub"],
  [/\bxox[bpa]-[A-Za-z0-9-]{10,}/, "un token di Slack"],
  [/\bAKIA[0-9A-Z]{16}\b/, "una chiave di Amazon"],
  [/\bAIza[0-9A-Za-z_-]{35}\b/, "una chiave di Google"],
];

/** `null` se il contenuto di un file di testo è a posto, altrimenti cosa sembra contenere. */
export const motivoContenutoVietato = (percorso, testo) => {
  if (!ESTENSIONI_TESTO.test(percorso)) return null;
  for (const [re, cosa] of SEGRETI) if (re.test(testo)) return `sembra contenere ${cosa}`;
  return null;
};

/** Contenuto di un file di testo piccolo, o `null` se non si può leggere (cartella, collegamento, file sparito): in quel caso non c'è nulla da controllare. */
export const leggiTestoSicuro = (leggi, percorso) => {
  try { return leggi(percorso); } catch { return null; }
};

/** `{ percorso, motivo }` per ogni file che non va salvato. */
export const fileDaFermare = (percorsi) =>
  percorsi.map((percorso) => ({ percorso, motivo: motivoFileVietato(percorso) })).filter((x) => x.motivo);

const GENERICI = new Set(["fix", "test", "prova", "aggiornamento", "aggiornamenti", "modifiche", "modifica", "update", "wip", "ok", "."]);

/** `null` se il messaggio va bene, altrimenti cosa correggere. I messaggi automatici di Git (merge, revert) passano. */
export const problemaMessaggio = (messaggio) => {
  const m = (messaggio ?? "").trim();
  if (/^(Merge|Revert) /.test(m)) return null;
  if (m.length < 10) return "Il messaggio è troppo corto: scrivi in una frase cosa hai cambiato e perché (almeno 10 caratteri).";
  if (GENERICI.has(m.toLowerCase())) return "Il messaggio è troppo generico: scrivi cosa hai cambiato, per esempio «Corretto il testo del programma di sabato».";
  return null;
};

/** `lavoro/<parole-senza-accenti>` dalla descrizione di cosa si vuole fare, o `null` se non resta nulla. */
export const nomeRamo = (descrizione) => {
  const s = String(descrizione ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");
  return s ? `lavoro/${s}` : null;
};

/** Cosa fare adesso, in parole semplici, dato lo stato del lavoro. `modifiche` = file non ancora salvati, `avanti` = salvataggi non ancora pubblicati,
 *  `dietro` = novità arrivate su main che il ramo non ha, `pubblicato` = il ramo esiste già su GitHub. */
export const consiglio = ({ ramo, modifiche, avanti, dietro, pubblicato, autorizzato = false }) => {
  const righe = [];
  if (ramoProtetto(ramo) && autorizzato) {
    righe.push(`Sei sul ramo «${ramo}» e sei autorizzato a pubblicarci direttamente: ogni pubblicazione passa i controlli di GitHub.`);
    if (modifiche > 0) {
      righe.push(`Hai ${modifiche} ${modifiche === 1 ? "file modificato non ancora salvato" : "file modificati non ancora salvati"}.`);
      righe.push('Per salvarli: npm run salva -- "cosa hai cambiato"');
    } else if (avanti > 0) {
      righe.push(avanti === 1 ? "Hai 1 salvataggio non ancora pubblicato." : `Hai ${avanti} salvataggi non ancora pubblicati.`);
      righe.push("Per pubblicarli su GitHub: npm run pubblica");
    } else {
      righe.push("Tutto è salvato e pubblicato.");
    }
    if (dietro > 0) righe.push(`Su GitHub ci sono ${dietro} novità che non hai: prima di pubblicare, npm run aggiorna`);
    righe.push("Se preferisci far rivedere il lavoro prima di unirlo: npm run nuovo -- \"cosa vuoi fare\"");
    return righe;
  }
  if (ramoProtetto(ramo)) {
    righe.push(`Sei sul ramo «${ramo}»: qui non si lavora, perché ogni modifica finisce subito su main.`);
    righe.push('Per iniziare un lavoro nuovo: npm run nuovo -- "cosa vuoi fare"');
    return righe;
  }
  righe.push(`Stai lavorando sul ramo «${ramo}».`);
  if (modifiche > 0) {
    righe.push(`Hai ${modifiche} ${modifiche === 1 ? "file modificato" : "file modificati"} non ancora salvat${modifiche === 1 ? "o" : "i"}.`);
    righe.push('Per salvarli: npm run salva -- "cosa hai cambiato"');
  } else if (avanti > 0 || !pubblicato) {
    righe.push(avanti === 1 ? "Hai 1 salvataggio non ancora pubblicato su GitHub." : `Hai ${avanti} salvataggi non ancora pubblicati su GitHub.`);
    righe.push("Per pubblicarli: npm run pubblica");
  } else {
    righe.push("Tutto è salvato e pubblicato su GitHub.");
    righe.push("Ora apri la richiesta di unione (Pull Request) e chiedi a chi gestisce il repository di unirla: solo allora entra in main.");
  }
  if (dietro > 0) righe.push(`Attenzione: su main ci sono ${dietro} novità che il tuo ramo non ha. Per portarle: npm run aggiorna`);
  return righe;
};
