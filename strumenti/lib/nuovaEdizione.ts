// Le domande, i controlli e la scrittura di `npm run nuova-edizione`. Logica pura (nessuna domanda al terminale,
// che sta in strumenti/nuova-edizione.ts): così ogni risposta si prova con un test.
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { stringify } from "yaml";
import { leggiEdizione } from "../genera/edizione.js";

export const CAMPI = [
  "nome", "sigla", "citta", "inizio", "fine", "anno", "fuso", "dominio", "email", "progetto", "regione", "bucket",
] as const;
export type Campo = (typeof CAMPI)[number];
export type Risposte = Record<Campo, string>;

export const DOMANDE: Record<Campo, { domanda: string; esempio: string }> = {
  nome: { domanda: "Come si chiama l'edizione?", esempio: "IV Piattaforma Nazionale" },
  sigla: { domanda: "Sigla breve (per il titolo del sito)", esempio: "PN" },
  anno: { domanda: "Anno dell'evento", esempio: "2027" },
  citta: { domanda: "Città dell'evento (più città: separale con una virgola)", esempio: "Bologna" },
  inizio: { domanda: "Primo giorno dell'evento (AAAA-MM-GG)", esempio: "2027-12-10" },
  fine: { domanda: "Ultimo giorno dell'evento (AAAA-MM-GG)", esempio: "2027-12-12" },
  fuso: { domanda: "Fuso orario dell'evento", esempio: "Europe/Rome" },
  dominio: { domanda: "Indirizzo del sito, senza https://", esempio: "pn.miaesn.it" },
  email: { domanda: "Email dell'organizzazione (la vedono i partecipanti)", esempio: "organizzazione@miaesn.it" },
  progetto: { domanda: "Id del progetto Firebase (lo scegli tu: lo creerai al passo successivo)", esempio: "pn-2027" },
  regione: { domanda: "Regione delle Cloud Functions", esempio: "europe-west1" },
  bucket: { domanda: "Nome del bucket di Storage (lo vedi in Firebase → Storage)", esempio: "pn-2027.firebasestorage.app" },
};

// --- controlli ---

const dataValida = (v: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};
const MSG_DATA = "scrivi la data come AAAA-MM-GG, per esempio 2027-12-10";
const ESEMPIO_MODELLO = "è il valore d'esempio del modello: scrivi quello della tua edizione";
const elencoCitta = (v: string) => v.split(",").map((c) => c.trim()).filter(Boolean);

/** Dice in italiano cosa non va nella risposta, oppure null se va bene. `altre` serve ai controlli che guardano un altro campo. */
export const controllaCampo = (campo: Campo, valore: string, altre: Partial<Risposte>): string | null => {
  const v = valore.trim();
  switch (campo) {
    case "nome":
      return v ? null : "manca il nome dell'edizione";
    case "sigla":
      return v ? null : "manca la sigla";
    case "anno":
      if (!(/^\d{4}$/.test(v) && +v >= 2000 && +v <= 2100)) return "l'anno deve avere quattro cifre, per esempio 2027";
      return altre.inizio && dataValida(altre.inizio) && altre.inizio.slice(0, 4) !== v ? `l'anno deve essere quello dell'inizio (${altre.inizio.slice(0, 4)})` : null;
    case "citta":
      if (!elencoCitta(v).length) return "manca la città";
      return elencoCitta(v).includes("La tua città") ? `«La tua città» ${ESEMPIO_MODELLO}` : null;
    case "inizio":
      return dataValida(v) ? null : MSG_DATA;
    case "fine":
      if (!dataValida(v)) return MSG_DATA;
      return altre.inizio && dataValida(altre.inizio) && v < altre.inizio ? "la fine non può essere prima dell'inizio" : null;
    case "fuso":
      try {
        new Intl.DateTimeFormat("it-IT", { timeZone: v }).format();
        return null;
      } catch {
        return "il fuso deve essere un nome come Europe/Rome";
      }
    case "dominio":
      if (/example\.(com|org|net)$/.test(v)) return `${v} ${ESEMPIO_MODELLO}`;
      return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(v) ? null : "il dominio va scritto in minuscolo e senza https://, per esempio pn.miaesn.it";
    case "email":
      if (/@(?:[\w-]+\.)*example\.(com|org|net)$/.test(v)) return `${v} ${ESEMPIO_MODELLO}`;
      return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) ? null : "l'email non è valida, per esempio organizzazione@miaesn.it";
    case "progetto":
      if (v.startsWith("demo-")) return "gli id che iniziano per «demo-» sono progetti di prova degli emulatori e non esistono su Firebase";
      if (!/^[a-z][a-z0-9-]*$/.test(v)) return "l'id può avere solo lettere minuscole, numeri e trattini, e deve iniziare con una lettera";
      if (v.length < 6 || v.length > 30) return "l'id deve essere lungo da 6 a 30 caratteri";
      return v.endsWith("-") ? "l'id non può finire con un trattino" : null;
    case "regione":
      return /^[a-z]+-[a-z]+\d+$/.test(v) ? null : "la regione si scrive come europe-west1";
    case "bucket":
      return /^[a-z0-9][a-z0-9._-]{2,}$/.test(v) ? null : "il nome del bucket può avere solo minuscole, numeri, punti, trattini e trattini bassi";
  }
};

// --- valori proposti ---

const slug = (testo: string) =>
  testo.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** Il valore da proporre per un campo, in base a ciò che è già stato risposto (undefined = nessuna proposta). */
export const proponi = (campo: Campo, gia: Partial<Risposte>): string | undefined => {
  switch (campo) {
    case "anno":
      return gia.inizio && dataValida(gia.inizio) ? gia.inizio.slice(0, 4) : undefined;
    case "fine": {
      if (!gia.inizio || !dataValida(gia.inizio)) return undefined;
      const d = new Date(`${gia.inizio}T12:00:00Z`);
      d.setUTCDate(d.getUTCDate() + 2);
      return d.toISOString().slice(0, 10);
    }
    case "fuso":
      return "Europe/Rome";
    case "regione":
      return "europe-west1";
    case "progetto": {
      const base = slug(gia.sigla ?? "") || "pn";
      return `${/^[a-z]/.test(base) ? base : `pn-${base}`}-${gia.anno ?? "2027"}`;
    }
    case "bucket":
      return gia.progetto ? `${gia.progetto}.firebasestorage.app` : undefined;
    default:
      return undefined;
  }
};

// --- argomenti da terminale ---

/** `--campo=valore` oppure `--campo valore`; `--conferma` salta la domanda finale. Chi non è un campo finisce in `sconosciuti`. */
export const risposteDaArgomenti = (argv: string[]): { risposte: Partial<Risposte>; conferma: boolean; sconosciuti: string[] } => {
  const risposte: Partial<Risposte> = {};
  const sconosciuti: string[] = [];
  let conferma = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (!a.startsWith("--")) continue;
    const [nome, dentro] = a.slice(2).split(/=(.*)/s, 2) as [string, string | undefined];
    if (nome === "conferma") {
      conferma = true;
      continue;
    }
    if (!(CAMPI as readonly string[]).includes(nome)) {
      sconosciuti.push(`--${nome}`);
      continue;
    }
    const valore = dentro ?? (argv[i + 1] && !argv[i + 1]!.startsWith("--") ? argv[++i]! : "");
    risposte[nome as Campo] = valore;
  }
  return { risposte, conferma, sconosciuti };
};

// --- scrittura ---

const q = (v: string) => stringify(v).trim();

const edizioneYaml = (r: Risposte) =>
  [
    "# I valori dell'edizione: li ha scritti `npm run nuova-edizione`, si possono cambiare anche a mano.",
    `nome: ${q(r.nome.trim())}`,
    `sigla: ${q(r.sigla.trim())}`,
    `anno: ${Number(r.anno)}`,
    `citta: [${elencoCitta(r.citta).map(q).join(", ")}]`,
    `inizio: ${r.inizio.trim()}`,
    `fine: ${r.fine.trim()}`,
    `fuso: ${r.fuso.trim()}`,
    `dominio: ${r.dominio.trim()}`,
    "lingue: [it, en]",
    `email: ${r.email.trim()}`,
    "",
  ].join("\n");

const firebaseYaml = (r: Risposte) =>
  [
    "# Il progetto Firebase dell'edizione: solo identificativi, nessun segreto.",
    `progetto: ${r.progetto.trim()}`,
    `regione: ${r.regione.trim()}`,
    `bucket: ${r.bucket.trim()}`,
    "",
  ].join("\n");

/** Controlla tutte le risposte e, solo se vanno bene, scrive edizione/edizione.yaml, edizione/firebase.yaml e .firebaserc. */
export const scriviEdizione = (radice: string, r: Risposte): void => {
  if (!existsSync(join(radice, "edizione"))) throw new Error("manca la cartella edizione/ (sei nella cartella del progetto?)");
  for (const campo of CAMPI) {
    const problema = controllaCampo(campo, r[campo] ?? "", r);
    if (problema) throw new Error(`${campo}: ${problema}`);
  }
  writeFileSync(join(radice, "edizione", "edizione.yaml"), edizioneYaml(r));
  writeFileSync(join(radice, "edizione", "firebase.yaml"), firebaseYaml(r));
  writeFileSync(join(radice, ".firebaserc"), JSON.stringify({ projects: { default: r.progetto.trim() } }, null, 2) + "\n");
  leggiEdizione(radice); // rilegge con lo schema vero: se qualcosa non torna, lo dice subito
};

export const istruzioni = (r: Risposte): string =>
  [
    "Fatto: ho scritto edizione/edizione.yaml, edizione/firebase.yaml e .firebaserc.",
    "",
    "Adesso, in quest'ordine:",
    `1. Crea il progetto Firebase «${r.progetto}» (console.firebase.google.com) con il piano Blaze e attiva Authentication`,
    `   (email e password), Firestore (sede in Europa), Storage, Functions (regione ${r.regione}) e Hosting.`,
    `2. In Firebase → Storage guarda il nome del bucket: deve essere «${r.bucket}». Se è diverso, correggilo in edizione/firebase.yaml.`,
    "3. npm run genera — ricompone regole, Functions e .firebaserc con i valori nuovi.",
    "4. Cambia logo, colori, foto e testi (docs/NUOVA-EDIZIONE.md, parti 3 e 4).",
    "5. npm run moduli — mostra i moduli; accendi o spegni quelli che ti servono in edizione/moduli.yaml.",
    "6. npm run controlla-edizione — elenca ciò che hai dimenticato di cambiare.",
    "",
    "Per la pubblicazione guarda docs/NUOVA-EDIZIONE.md, parte 6.",
  ].join("\n");
