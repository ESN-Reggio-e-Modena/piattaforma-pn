// Controlli automatici di Git (li chiamano gli script in .githooks/): scattano da soli a ogni commit e a ogni push.
// Servono a fermare gli errori tipici prima che facciano danni: lavorare su main o pubblicarci per sbaglio, salvare dati personali o chiavi.
// Chi è nell'elenco degli autorizzati (AUTORIZZATI_SU_MAIN in regole.mjs: oggi tutti) può salvare e pubblicare su main; gli altri controlli valgono per tutti.
// Chiunque sappia cosa sta facendo può anche dichiararlo per una volta sola:  PN_PUBBLICA=si git push
import { spawnSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { MAX_BYTE, fileDaFermare, leggiTestoSicuro, motivoContenutoVietato, problemaMessaggio, puoPubblicareSuMain, ramoProtetto } from "./regole.mjs";

const radice = fileURLToPath(new URL("../../", import.meta.url));
const git = (...a) => spawnSync("git", a, { cwd: radice, encoding: "utf8" });
/** Chi può pubblicare su main: chi lo dichiara (PN_PUBBLICA=si) o è nell'elenco degli autorizzati (strumenti/flusso/regole.mjs).
 *  PN_IDENTITA="nome|email" sostituisce l'identità di Git: serve solo ai test. */
const identita = () => {
  if (process.env.PN_IDENTITA) { const [nome = "", email = ""] = process.env.PN_IDENTITA.split("|"); return { nome, email }; }
  return { nome: git("config", "user.name").stdout.trim(), email: git("config", "user.email").stdout.trim() };
};
/** PN_AUTORIZZATI="nome1,nome2" sostituisce l'elenco di regole.mjs: serve solo ai test. */
const autorizzati = process.env.PN_AUTORIZZATI ? process.env.PN_AUTORIZZATI.split(",") : undefined;
const PUO_PUBBLICARE = process.env.PN_PUBBLICA === "si" || puoPubblicareSuMain(identita(), autorizzati);
const blocca = (...righe) => { console.error(["", "STOP", ...righe, ""].join("\n")); process.exit(1); };

const [hook, ...args] = process.argv.slice(2);

if (hook === "pre-commit") {
  const ramo = git("rev-parse", "--abbrev-ref", "HEAD").stdout.trim();
  const inMerge = git("rev-parse", "-q", "--verify", "MERGE_HEAD").status === 0;
  if (ramoProtetto(ramo) && !PUO_PUBBLICARE && !inMerge) {
    blocca(`Stai salvando sul ramo «${ramo}»: ogni modifica lì va subito online.`,
      'Inizia un lavoro nuovo con:  npm run nuovo -- "cosa vuoi fare"   (porta con sé le modifiche che hai già fatto)');
  }
  const staged = git("diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z").stdout.split("\0").filter(Boolean);
  const vietati = fileDaFermare(staged);
  if (vietati.length) blocca("Questi file NON vanno salvati:", ...vietati.map((v) => `  - ${v.percorso}: ${v.motivo}`),
    "Toglili dal salvataggio con:  git restore --staged <file>   (o chiedi a Claude)");
  for (const p of staged) {
    let peso = 0;
    try { peso = statSync(join(radice, p)).size; } catch { continue; }
    if (peso > MAX_BYTE) blocca(`Il file ${p} è troppo grande (${Math.round(peso / 1048576)} MB). Chiedi a Claude cosa fare.`);
    if (peso < 1048576) {
      const testo = leggiTestoSicuro((x) => readFileSync(join(radice, x), "utf8"), p);
      const cosa = testo === null ? null : motivoContenutoVietato(p, testo);
      if (cosa) blocca(`Il file ${p} ${cosa}: non va salvato.`);
    }
  }
} else if (hook === "commit-msg") {
  const problema = problemaMessaggio(readFileSync(args[0], "utf8").split("\n").filter((r) => !r.startsWith("#"))[0] ?? "");
  if (problema) blocca(problema);
} else if (hook === "pre-push") {
  // Git passa su stdin una riga per ogni ramo da mandare: <rif locale> <sha locale> <rif remoto> <sha remoto>
  const righe = readFileSync(0, "utf8").split("\n").filter(Boolean);
  for (const r of righe) {
    const remoto = r.split(" ")[2] ?? "";
    const ramo = remoto.replace(/^refs\/heads\//, "");
    if (remoto.startsWith("refs/heads/") && ramoProtetto(ramo) && !PUO_PUBBLICARE) {
      blocca(`Stai per mandare modifiche direttamente su «${ramo}»: il sito online cambierebbe subito.`,
        "Il lavoro si pubblica così:  npm run pubblica   e poi si apre la richiesta di unione, che unisce il responsabile.",
        "(L'elenco di chi può pubblicare direttamente su main è AUTORIZZATI_SU_MAIN in strumenti/flusso/regole.mjs)");
    }
  }
}
