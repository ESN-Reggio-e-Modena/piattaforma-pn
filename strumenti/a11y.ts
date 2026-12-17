// Uso: npm run a11y
// Con opzioni: firebase emulators:exec --project demo-pn --only auth,firestore,storage "npx tsx strumenti/a11y.ts --profilo=neutro --dettagli"
// Opzioni: --profilo=neutro|tutti  --dettagli (per ogni violazione grave mostra gli elementi e il motivo)  --json
// Controlla accessibilità (axe-core) e responsive (nessuna barra di scorrimento orizzontale) di tutte le pagine
// a 360, 768 e 1280 px, con un Chromium headless sull'emulatore Firebase (progetto demo-pn, account finti di
// semina-emulatore.ts: nessun dato vero, nessun accesso a Firebase di produzione). Prova anche che una password
// sbagliata produca un messaggio d'errore annunciato dallo screen reader.
// Senza --profilo prova prima i moduli accesi dell'edizione e poi TUTTI i moduli. Esce con 0 se non ci sono
// violazioni serious o critical, overflow o errori di accesso muti; con 1 altrimenti; con 2 se manca il Chromium.
// Serve Java 21 per gli emulatori (PATH=/opt/homebrew/opt/openjdk@21/bin:$PATH): va sempre lanciato dentro gli emulatori.
import "./lib/aiuto.mjs";
import { spawnSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { homedir } from "node:os";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Page } from "playwright-core";
import { LARGHEZZE, elencoPagine, messaggioSenzaChromium, gravi, descriviOverflow, percorsoChromium, type Violazione } from "./lib/a11y.js";

const radice = fileURLToPath(new URL("../", import.meta.url));
const argomenti = process.argv.slice(2);
const profiloDato = argomenti.find((a) => a.startsWith("--profilo="))?.split("=")[1];
const comeJson = argomenti.includes("--json");
const dettagli = argomenti.includes("--dettagli");
const profili = profiloDato === "neutro" ? ["neutro"] : profiloDato === "tutti" ? ["tutti"] : ["neutro", "tutti"];

const PASSWORD = "password-prova"; // la stessa di strumenti/semina-emulatore.ts
// /area si prova con un account per colore di area: blu (partecipante), rosso (OC), giallo (Fee Feste)
const ACCOUNT: Record<string, string[]> = {
  "/area": ["prova-partecipante", "prova-oc", "prova-fee"],
  "/gioco": ["prova-partecipante"],
  "/admin": ["prova-dev"],
};

const esegui = (comando: string, args: string[], env: Record<string, string> = {}) => {
  const r = spawnSync(comando, args, { cwd: radice, env: { ...process.env, ...env }, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`${comando} ${args.join(" ")} è fallito:\n${r.stdout}\n${r.stderr}`);
};

const TIPI: Record<string, string> = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json", ".pdf": "application/pdf", ".mp3": "audio/mpeg" };
/** Serve app/dist come Firebase Hosting con cleanUrls: /area → area.html. */
const servi = (): Promise<{ server: Server; porta: number }> => new Promise((ok) => {
  const dist = join(radice, "app", "dist");
  const server = createServer((req, res) => {
    const percorso = normalize(decodeURIComponent((req.url ?? "/").split("?")[0]!)).replace(/^(\.\.[/\\])+/, "");
    const candidati = [percorso, `${percorso}.html`, join(percorso, "index.html")].map((p) => join(dist, p));
    const file = candidati.find((p) => existsSync(p) && extname(p) !== "");
    if (!file) { res.writeHead(404).end("non trovato"); return; }
    res.writeHead(200, { "content-type": TIPI[extname(file)] ?? "application/octet-stream" }).end(readFileSync(file));
  });
  server.listen(0, "127.0.0.1", () => ok({ server, porta: (server.address() as { port: number }).port }));
});

const accedi = async (pagina: Page, base: string, utente: string): Promise<void> => {
  await pagina.goto(`${base}/area`);
  await pagina.fill("#email", `${utente}@example.com`);
  await pagina.fill("#password", PASSWORD);
  await pagina.click("#f-login button[type=submit]");
  await pagina.waitForSelector("#riservata:not([hidden])", { timeout: 20_000 });
};

const axeSorgente = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
type NodoAxe = { target: unknown[]; html: string; failureSummary?: string };
type RisultatoAxe = { violations: { id: string; impact: Violazione["impatto"]; nodes: NodoAxe[] }[] };

const percorsoBrowser = percorsoChromium(join(homedir(), "Library", "Caches", "ms-playwright")) ?? percorsoChromium(join(homedir(), ".cache", "ms-playwright"));
if (!percorsoBrowser) {
  console.error(messaggioSenzaChromium());
  process.exit(2);
}
const browser = await chromium.launch({ executablePath: percorsoBrowser });

const violazioni: Violazione[] = [];
const problemi: string[] = [];
const dichiarate: string[] = [];
const righe: string[] = [];

try {
  esegui("npx", ["tsx", "strumenti/semina-emulatore.ts"]);
  for (const profilo of profili) {
    esegui("npx", ["tsx", "strumenti/genera/index.ts", ...(profilo === "tutti" ? ["--tutti"] : [])]);
    const accesi: string[] = JSON.parse(readFileSync(join(radice, "generato", "elenco.json"), "utf8")).acceso;
    esegui("npm", ["--workspace", "app", "run", "build"], { PUBLIC_AMBIENTE: "locale" });
    const { server, porta } = await servi();
    const base = `http://127.0.0.1:${porta}`;
    const { provate, nonProvate } = elencoPagine(accesi);
    for (const n of nonProvate) dichiarate.push(`[${profilo}] ${n.percorso}: NON PROVATA (${n.motivo})`);

    for (const larghezza of LARGHEZZE) {
      for (const p of provate) {
        for (const utente of p.accesso === "pubblica" ? [null] : ACCOUNT[p.percorso]!) {
          const nome = `[${profilo}] ${p.etichetta ?? p.percorso}${utente ? ` (${utente})` : ""} @${larghezza}`;
          const contesto = await browser.newContext({ viewport: { width: larghezza, height: 800 } });
          const pagina = await contesto.newPage();
          pagina.setDefaultTimeout(15_000);
          process.stderr.write(`… ${nome}\n`);
          try {
            if (utente) await accedi(pagina, base, utente);
            await pagina.goto(`${base}${p.percorso}`, { waitUntil: "load" });
            if (utente && p.percorso === "/area") await pagina.waitForSelector("#riservata:not([hidden])", { timeout: 20_000 });
            if (p.attendi) await pagina.waitForSelector(p.attendi, { timeout: 20_000 });
            await pagina.waitForTimeout(600);
            await pagina.evaluate(axeSorgente);
            const esito = (await pagina.evaluate("axe.run()")) as RisultatoAxe;
            const trovate = esito.violations.map((v) => ({ regola: v.id, impatto: v.impact, nodi: v.nodes.length, pagina: nome, larghezza }));
            violazioni.push(...trovate);
            const sfora = await descriviOverflow(pagina);
            const overflow = sfora !== null;
            if (sfora) problemi.push(`${nome}: ${sfora}`);
            const g = gravi(trovate);
            righe.push(`${nome.padEnd(48)} gravi:${g.length}  altre:${trovate.length - g.length}  overflow:${overflow ? "SÌ" : "no"}${g.length ? "  → " + g.map((x) => `${x.regola}(${x.nodi})`).join(", ") : ""}`);
            if (dettagli) {
              for (const v of esito.violations.filter((x) => x.impact === "serious" || x.impact === "critical")) {
                for (const n of v.nodes.slice(0, 3)) righe.push(`      ${v.id}: ${n.target.join(" ")} — ${(n.failureSummary ?? "").split("\n").slice(1, 2).join("").trim()}`);
              }
            }
          } catch (e) {
            problemi.push(`${nome}: la pagina non si è potuta provare (${(e as Error).message.split("\n")[0]})`);
          }
          await contesto.close();
        }
      }
    }

    // password sbagliata: il messaggio deve comparire ed essere annunciato (role=alert o aria-live)
    const contesto = await browser.newContext({ viewport: { width: 360, height: 800 } });
    const pagina = await contesto.newPage();
    await pagina.goto(`${base}/area`);
    await pagina.fill("#email", "prova-partecipante@example.com");
    await pagina.fill("#password", "password-sbagliata");
    await pagina.click("#f-login button[type=submit]");
    const annunciato = await pagina.waitForFunction(() => {
      const m = document.querySelector("#msg");
      return !!m && (m.textContent ?? "").trim().length > 0 && (["alert", "status"].includes(m.getAttribute("role") ?? "") || ["polite", "assertive"].includes(m.getAttribute("aria-live") ?? "")) && m.getClientRects().length > 0;
    }, undefined, { timeout: 10_000 }).then(() => true, () => false);
    righe.push(`[${profilo}] accesso con password sbagliata: messaggio annunciato → ${annunciato ? "sì" : "NO"}`);
    if (!annunciato) problemi.push(`[${profilo}] accesso con password sbagliata: nessun messaggio annunciato dallo screen reader`);
    await contesto.close();
    server.close();
  }
} finally {
  await browser.close();
  esegui("npx", ["tsx", "strumenti/genera/index.ts"]); // rimette generato/ come l'edizione lo vuole
}

const bloccanti = gravi(violazioni);
if (comeJson) console.log(JSON.stringify({ gravi: bloccanti, problemi, nonProvate: dichiarate, violazioni }, null, 2));
else {
  console.log(righe.join("\n"));
  for (const d of dichiarate) console.log(d);
  for (const p of problemi) console.log(`PROBLEMA: ${p}`);
  console.log(`\nRiepilogo: ${bloccanti.length} violazioni serious/critical, ${problemi.length} problemi, ${dichiarate.length} pagine non provate.`);
}
process.exit(bloccanti.length || problemi.length ? 1 : 0);
