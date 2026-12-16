// Comandi guidati per lavorare con Git senza errori (pensati per chi non è programmatore e lavora con Claude).
// Si usano da terminale, dalla cartella del progetto:
//   npm run stato                              dove sei e cosa fare adesso
//   npm run nuovo -- "cosa vuoi fare"          inizia un lavoro nuovo su un ramo tutto suo (mai su main)
//   npm run controlla                          controlli completi (contenuti, tipi, test rapidi, build)
//   npm run salva -- "cosa hai cambiato"       controlla e salva le modifiche (commit)
//   npm run pubblica                           manda il lavoro su GitHub e dice come aprire la richiesta di unione
//   npm run aggiorna                           porta nel tuo ramo le novità di main
// La logica (cosa è vietato, nomi dei rami, messaggi) è in regole.mjs, provata in strumenti/test/flusso.test.ts.
import { spawnSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  MAX_BYTE, consiglio, fileDaFermare, leggiTestoSicuro, motivoContenutoVietato, nomeRamo, problemaMessaggio, puoPubblicareSuMain, ramoProtetto,
} from "./regole.mjs";

const radice = fileURLToPath(new URL("../../", import.meta.url));
const IN_WINDOWS = process.platform === "win32";

const git = (...args) => {
  const r = spawnSync("git", args, { cwd: radice, encoding: "utf8" });
  return { ok: r.status === 0, out: (r.stdout ?? "").trim(), err: (r.stderr ?? "").trim() };
};
const npm = (...args) => spawnSync("npm", args, { cwd: radice, stdio: "inherit", shell: IN_WINDOWS }).status === 0;

const dillo = (...righe) => console.log(righe.join("\n"));
const fermati = (...righe) => { console.error(["", "ERRORE", ...righe, ""].join("\n")); process.exit(1); };

const ramoAttuale = () => git("rev-parse", "--abbrev-ref", "HEAD").out;

/** Chi sta lavorando (nome ed email impostati in Git) e se può pubblicare direttamente su main. */
const identita = () => ({ nome: git("config", "user.name").out, email: git("config", "user.email").out });
const autorizzato = () => puoPubblicareSuMain(identita());

/** File cambiati (anche nuovi) con il loro stato, secondo Git: rispetta già `.gitignore`. */
const fileCambiati = () => {
  const r = spawnSync("git", ["status", "--porcelain=v1", "-z", "-uall"], { cwd: radice, encoding: "utf8" });
  const voci = (r.stdout ?? "").split("\0").filter(Boolean);
  const risultato = [];
  for (let i = 0; i < voci.length; i++) {
    const stato = voci[i].slice(0, 2), percorso = voci[i].slice(3);
    if (stato[0] === "R" || stato[0] === "C") i++;           // dopo un rinominato c'è il vecchio nome
    risultato.push({ stato, percorso });
  }
  return risultato;
};

const segnalaSeNonSiPuo = () => {
  if (!git("rev-parse", "--git-dir").ok) fermati("Questa non è una cartella di lavoro Git. Apri il terminale nella cartella del progetto.");
};

const stato = () => {
  const ramo = ramoAttuale();
  const modifiche = fileCambiati().length;
  const upstream = git("rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}");
  const pubblicato = upstream.ok;
  const avanti = Number(pubblicato ? git("rev-list", "--count", "@{u}..HEAD").out : git("rev-list", "--count", "origin/main..HEAD").out) || 0;
  const dietro = Number(git("rev-list", "--count", "HEAD..origin/main").out) || 0;
  const righe = consiglio({ ramo, modifiche, avanti, dietro, pubblicato, autorizzato: autorizzato() });
  // senza `npm install` (o `npm run configura`) gli hook di Git non sono attivi: nulla ferma un Excel o una chiave salvati per sbaglio
  if (git("config", "core.hooksPath").out !== ".githooks") righe.push("", "Attenzione: i controlli automatici di Git NON sono attivi su questo computer. Per attivarli (una volta sola): npm run configura");
  dillo("", ...righe, "");
};

const nuovo = (descrizione) => {
  const nome = nomeRamo(descrizione);
  if (!nome) fermati('Scrivi cosa vuoi fare, per esempio: npm run nuovo -- "correggo il programma di sabato"');
  if (git("rev-parse", "--verify", "--quiet", nome).ok) fermati(`Il ramo «${nome}» esiste già. Per tornarci: git switch ${nome}`);
  dillo("Scarico le ultime novità da GitHub...");
  if (!git("fetch", "origin").ok) fermati("Non riesco a collegarmi a GitHub. Controlla la connessione e riprova.");
  const conModifiche = fileCambiati().length > 0;
  if (conModifiche) {
    // modifiche fatte per sbaglio su un altro ramo: si portano con sé nel ramo nuovo
    if (!git("stash", "push", "--include-untracked", "-m", `pn-nuovo ${nome}`).ok) fermati("Non riesco a mettere da parte le tue modifiche. Chiedi aiuto a Claude.");
  }
  const sw = git("switch", "-c", nome, "origin/main");
  if (!sw.ok) fermati("Non riesco a creare il ramo nuovo.", sw.err);
  if (conModifiche) {
    const pop = git("stash", "pop");
    if (!pop.ok) fermati("Le tue modifiche sono al sicuro (si vedono con: git stash list) ma non si sono ripristinate da sole.", "Non cancellare nulla e chiedi aiuto a Claude.");
  }
  dillo("", `Pronto: lavori sul ramo «${nome}», partito dall'ultima versione di main.`,
    conModifiche ? "Le modifiche che avevi già fatto sono state portate qui." : "", "Quando hai finito: npm run salva -- \"cosa hai cambiato\"", "");
};

const controlla = (senzaBuild = false) => {
  const passi = [
    ["generazione dei moduli", ["run", "-s", "genera"]],
    ["contenuti (testi e immagini del WG)", ["run", "-s", "valida"]],
    ["tipi del codice", ["run", "-s", "tipi"]],
    ["test rapidi", ["run", "-s", "test:veloci"]],
    ...(senzaBuild ? [] : [["costruzione del sito", ["run", "-s", "build"]]]),
  ];
  for (const [nome, args] of passi) {
    dillo(`\n== ${nome}`);
    if (!npm(...args)) fermati(`Il controllo «${nome}» non è riuscito.`, "Copia il messaggio d'errore qui sopra e incollalo a Claude: ti dice cosa correggere.");
  }
  dillo("\nTutti i controlli sono passati.\n");
};

const salva = (messaggio) => {
  if (ramoProtetto(ramoAttuale()) && !autorizzato()) fermati(`Sei sul ramo «${ramoAttuale()}»: qui non si salva.`, 'Inizia un lavoro nuovo con: npm run nuovo -- "cosa vuoi fare"');
  const errMsg = problemaMessaggio(messaggio);
  if (errMsg) fermati(errMsg, 'Esempio: npm run salva -- "Corretto il testo del programma di sabato"');
  const cambiati = fileCambiati();
  if (!cambiati.length) fermati("Non c'è nulla da salvare: nessun file è cambiato.");
  const presenti = cambiati.filter((f) => !f.stato.includes("D")).map((f) => f.percorso);
  const vietati = fileDaFermare(presenti);
  if (vietati.length) fermati("Questi file NON vanno salvati:", ...vietati.map((v) => `  - ${v.percorso}: ${v.motivo}`), "Toglili dalla cartella (o chiedi a Claude come fare) e riprova.");
  for (const p of presenti) {
    let peso = 0;
    try { peso = statSync(join(radice, p)).size; } catch { continue; }
    if (peso > MAX_BYTE) fermati(`Il file ${p} è troppo grande (${Math.round(peso / 1048576)} MB).`, "Chiedi a Claude se va ridotto o se serve un altro posto.");
    if (peso < 1048576) {
      const testo = leggiTestoSicuro((x) => readFileSync(join(radice, x), "utf8"), p);
      const cosa = testo === null ? null : motivoContenutoVietato(p, testo);
      if (cosa) fermati(`Il file ${p} ${cosa}: non va salvato.`, "Rimuovi quel contenuto e riprova.");
    }
  }
  dillo(`Salvo ${cambiati.length} ${cambiati.length === 1 ? "modifica" : "modifiche"}. Prima i controlli rapidi...`);
  controlla(true);
  if (!git("add", "-A").ok) fermati("Non riesco a preparare i file per il salvataggio.");
  const c = spawnSync("git", ["commit", "-m", messaggio.trim()], { cwd: radice, stdio: "inherit" });
  if (c.status !== 0) fermati("Il salvataggio non è riuscito: leggi il messaggio qui sopra.");
  dillo("", "Salvato. Per mandarlo su GitHub: npm run pubblica", "");
};

const indirizzoGitHub = () => {
  const m = git("remote", "get-url", "origin").out.match(/github\.com[:/]([^/]+\/[^/.]+)(?:\.git)?$/);
  return m ? m[1] : null;
};

const pubblica = () => {
  const ramo = ramoAttuale();
  const direttoSuMain = ramoProtetto(ramo);
  if (direttoSuMain && !autorizzato()) fermati(`Sei sul ramo «${ramo}»: da qui non si pubblica.`, 'Inizia un lavoro nuovo con: npm run nuovo -- "cosa vuoi fare"');
  if (fileCambiati().length) fermati("Hai modifiche non ancora salvate.", 'Prima: npm run salva -- "cosa hai cambiato"');
  const p = spawnSync("git", ["push", "-u", "origin", "HEAD"], { cwd: radice, stdio: "inherit" });
  if (p.status !== 0) fermati("La pubblicazione su GitHub non è riuscita: leggi il messaggio qui sopra.", "Se parla di «rejected», non forzare: chiedi aiuto a Claude.");
  if (direttoSuMain) {
    return dillo("", "Pubblicato su main: GitHub ora esegue i controlli. Se passano tutti, la modifica è su main.",
      "Se un controllo fallisce il sito resta com'era: lo vedi nella pagina Actions di GitHub.", "");
  }
  const repo = indirizzoGitHub();
  dillo("", "Pubblicato su GitHub: il ramo non entra in main finché la richiesta di unione non viene unita.");
  // se la richiesta di unione esiste già si aggiorna da sola: basta dirlo (serve il programma `gh`; se manca si dà l'indirizzo per crearla)
  const gia = spawnSync("gh", ["pr", "view", "--json", "url", "-q", ".url"], { cwd: radice, encoding: "utf8", shell: IN_WINDOWS });
  const urlEsistente = gia.status === 0 ? (gia.stdout ?? "").trim() : "";
  if (urlEsistente) dillo("La richiesta di unione (Pull Request) esiste già e si è aggiornata da sola:", urlEsistente);
  else if (repo) dillo("Apri questo indirizzo per creare la richiesta di unione (Pull Request):", `https://github.com/${repo}/compare/${ramo}?expand=1`);
  dillo("Poi chiedi a chi gestisce il repository di unirla.", "");
};

const aggiorna = () => {
  if (fileCambiati().length) fermati("Hai modifiche non ancora salvate.", 'Prima: npm run salva -- "cosa hai cambiato"');
  if (!git("fetch", "origin").ok) fermati("Non riesco a collegarmi a GitHub. Controlla la connessione e riprova.");
  const ramo = ramoAttuale();
  if (ramoProtetto(ramo)) {
    const r = git("merge", "--ff-only", "origin/main");
    if (!r.ok) fermati("Il tuo main locale non è allineato a quello di GitHub.", "Non toccare nulla e chiedi aiuto a Claude.");
    return dillo("", "Il tuo main ora è identico a quello di GitHub.", "");
  }
  const m = git("merge", "--no-edit", "origin/main");
  if (!m.ok) {
    git("merge", "--abort");
    fermati("Le novità di main toccano gli stessi punti delle tue modifiche (conflitto).", "Ho annullato l'unione: il tuo lavoro è intatto.", "Chiedi a chi gestisce il repository o a Claude di risolvere il conflitto.");
  }
  dillo("", "Fatto: il tuo ramo ora contiene le ultime novità di main.", "");
};

const aiuto = () => dillo("",
  "Comandi (si scrivono nel terminale, dentro la cartella del progetto):",
  "  npm run stato                          dove sei e cosa fare adesso",
  '  npm run nuovo -- "cosa vuoi fare"      inizia un lavoro nuovo',
  "  npm run controlla                      controlla che tutto sia a posto",
  '  npm run salva -- "cosa hai cambiato"   controlla e salva',
  "  npm run pubblica                       manda su GitHub",
  "  npm run aggiorna                       prende le novità di main",
  "", "Guida completa: docs/GUIDA-LAVORO.md", "");

const argomenti = process.argv.slice(2);
if (argomenti.includes("--help") || argomenti.includes("-h") || argomenti.includes("--aiuto")) { aiuto(); process.exit(0); }
const [comando = "aiuto", ...resto] = argomenti;
segnalaSeNonSiPuo();
switch (comando) {
  case "stato": stato(); break;
  case "nuovo": nuovo(resto.join(" ")); break;
  case "controlla": controlla(resto.includes("--senza-build")); break;
  case "salva": salva(resto.join(" ")); break;
  case "pubblica": pubblica(); break;
  case "aggiorna": aggiorna(); break;
  default: aiuto();
}
