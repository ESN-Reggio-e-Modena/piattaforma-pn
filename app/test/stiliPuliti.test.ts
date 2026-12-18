import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";

// Controllo statico dei fogli di stile: ogni classe e ogni id usati nei selettori (fogli in app/src/styles,
// moduli e blocchi <style> delle pagine) deve comparire in un contesto che la usa davvero — attributo class/id,
// stringa passata a classList/className/querySelector, id cercato con getElementById/$ — oppure essere
// costruito da un'istanza dinamica nota (sezioni dei moduli, colori dei gruppi, classi acc-*/area-*).
// Testo nei paragrafi e nomi di variabili NON contano: una classe morta come `.giorno.oggi` o `.btn-torna .lungo`
// non deve passare solo perché «oggi» o «lungo» compaiono come parola o parametro altrove nel codice.

const radice = fileURLToPath(new URL("../../", import.meta.url));
const ignora = new Set(["node_modules", "dist", "generato", ".astro", "test", "tests", ".git"]);

const elenca = (cartella: string, filtro: (p: string) => boolean): string[] => {
  const trovati: string[] = [];
  const visita = (dir: string) => {
    if (!statSync(dir).isDirectory()) return;
    for (const nome of readdirSync(dir)) {
      if (ignora.has(nome)) continue;
      const p = join(dir, nome);
      if (statSync(p).isDirectory()) visita(p);
      else if (filtro(p)) trovati.push(p);
    }
  };
  visita(cartella);
  return trovati;
};

const nomi = (s: string): string[] => s.match(/[A-Za-z_][\w-]*/g) ?? [];
// Elenco di classi/id o selettore semplice: «av-link», «podio p1», «.sigle-tab», «#sigle-cerca».
const SEMPLICE = /^[#.]?[A-Za-z_][\w-]*(?:\s+[#.]?[A-Za-z_][\w-]*)*$/;

/** Attributi class/id dentro una stringa o un pezzo di template, più i selettori CSS tra virgolette. */
const aggiungiAttributi = (testo: string, vivi: Set<string>): void => {
  for (const m of testo.matchAll(/(?:class|id)\s*=\s*\\?["']([^"']*)["']/g)) for (const x of nomi(m[1]!)) vivi.add(x);
  for (const m of testo.matchAll(/(?<![\w-])[.#]([A-Za-z_][\w-]*)/g)) vivi.add(m[1]!);
};

/** Una stringa semplice («av-link», «msg err», «.classe») vale come classe; il testo normale no. */
const aggiungiStringa = (testo: string, vivi: Set<string>): void => {
  if (SEMPLICE.test(testo.trim())) for (const x of nomi(testo)) vivi.add(x);
  else aggiungiAttributi(testo, vivi);
};

/** Pezzo statico di un template letterale: può contenere l'inizio di un attributo class="… (senza chiusura). */
const aggiungiFrammento = (testo: string, vivi: Set<string>): void => {
  for (const m of testo.matchAll(/(?:class|id)\s*=\s*["']([^"']*?)(?:["']|$)/g)) for (const x of nomi(m[1]!)) vivi.add(x);
  if (SEMPLICE.test(testo.trim())) for (const x of nomi(testo)) vivi.add(x);
};

/** Legge una stringa '…' o "…" con gli escape; `i` è subito dopo l'apice. */
const leggiStringa = (t: string, i: number, q: string): [string, number] => {
  let s = "";
  while (i < t.length) {
    const c = t[i]!;
    if (c === "\\") { s += t[i + 1] ?? ""; i += 2; continue; }
    if (c === q) return [s, i + 1];
    s += c; i++;
  }
  return [s, i];
};

/** Legge un'espressione fino alla graffa corrispondente, raccogliendo le stringhe che contengono classi. */
const leggiEspressione = (t: string, i: number, vivi: Set<string>): number => {
  let prof = 0;
  while (i < t.length) {
    const c = t[i]!;
    if (c === "/" && t[i + 1] === "/") { while (i < t.length && t[i] !== "\n") i++; continue; }
    if (c === "/" && t[i + 1] === "*") { i += 2; while (i < t.length && !(t[i] === "*" && t[i + 1] === "/")) i++; i += 2; continue; }
    if (c === '"' || c === "'") { const [s, ni] = leggiStringa(t, i + 1, c); aggiungiStringa(s, vivi); i = ni; continue; }
    if (c === "`") { i = leggiTemplate(t, i + 1, vivi); continue; }
    if (c === "{") { prof++; i++; continue; }
    if (c === "}") { if (prof === 0) return i + 1; prof--; i++; continue; }
    i++;
  }
  return i;
};

/** Legge un template letterale (`…${espressione}…`): i pezzi statici e le stringhe dentro le espressioni. */
const leggiTemplate = (t: string, i: number, vivi: Set<string>): number => {
  let frammento = "";
  while (i < t.length) {
    const c = t[i]!;
    if (c === "\\") { frammento += t[i + 1] ?? ""; i += 2; continue; }
    if (c === "`") { aggiungiFrammento(frammento, vivi); return i + 1; }
    if (c === "$" && t[i + 1] === "{") { aggiungiFrammento(frammento, vivi); frammento = ""; i = leggiEspressione(t, i + 2, vivi); continue; }
    frammento += c; i++;
  }
  aggiungiFrammento(frammento, vivi);
  return i;
};

/** Scansiona gli attributi class/id/class:list del testo (markup .astro, stringhe, template) con le loro espressioni. */
const scansioneAttributi = (t: string, vivi: Set<string>): void => {
  const re = /(?<![\w:.-])(?:class|id|class:list)\s*=\s*/g;
  while (re.exec(t)) {
    let i = re.lastIndex;
    let escape = false;
    if (t[i] === "\\") { escape = true; i++; }
    const q = t[i];
    if (q === '"' || q === "'") {
      i++;
      let acc = "";
      while (i < t.length) {
        const c = t[i]!;
        if (escape && c === "\\" && t[i + 1] === q) { i += 2; break; }
        if (!escape && c === "\\") { acc += t[i + 1] ?? ""; i += 2; continue; }
        if (!escape && c === q) { i++; break; }
        if (c === "$" && t[i + 1] === "{") { for (const x of nomi(acc)) vivi.add(x); acc = ""; i = leggiEspressione(t, i + 2, vivi); continue; }
        acc += c; i++;
      }
      for (const x of nomi(acc)) vivi.add(x);
      re.lastIndex = i;
    } else if (q === "{") {
      re.lastIndex = leggiEspressione(t, i + 1, vivi);
    }
  }
};

/** Nomi usati come classe o id in un sorgente (TS/JS, markup .astro, HTML). Prosa e nomi di variabili non contano. */
const raccogliDaCodice = (sorgente: string, vivi: Set<string>): void => {
  const t = sorgente
    .replace(/<style[^>]*>[\s\S]*?<\/style>/g, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/(^|[ \t])\/\/[^\n]*/gm, "$1");
  scansioneAttributi(t, vivi);
  // stringhe e template semplici: classList.add("x"), className = "msg err", tendina(…, "acc-cat"), const ID = "flappy-overlay"
  for (const m of t.matchAll(/(["'`])([#.]?[A-Za-z_][\w-]*(?:\s+[#.]?[A-Za-z_][\w-]*)*)\1/g)) for (const x of nomi(m[2]!)) vivi.add(x);
  // inizio di un template semplice: `podio p${i + 1}` → podio, p; `msg ${errore ? "err" : ""}` → msg
  for (const m of t.matchAll(/`([#.]?[A-Za-z_][\w-]*(?:\s+[#.]?[A-Za-z_][\w-]*)*)\$\{/g)) for (const x of nomi(m[1]!)) vivi.add(x);
  // selettori passati al DOM e id cercati: querySelector(".x y"), getElementById("sigle-cerca"), $("dati-pagina")
  for (const m of t.matchAll(/(?:querySelector(?:All)?|closest|matches)(?:<[^>]*>)?\(\s*["'`]([^"'`]+)["'`]/g)) {
    for (const c of m[1]!.matchAll(/(?<![\w-])[.#]([A-Za-z_][\w-]*)/g)) vivi.add(c[1]!);
  }
  for (const m of t.matchAll(/(?:getElementById|\$)(?:<[^>]*>)?\(\s*["'`]([\w-]+)["'`]/g)) vivi.add(m[1]!);
};

/** Tutti i nomi di classe/id che l'app può davvero mettere nel DOM. */
const nomiVivi = (): Set<string> => {
  const vivi = new Set<string>();
  const codice = [...elenca(join(radice, "app/src"), (p) => /\.(ts|js|mjs|astro|html)$/.test(p)),
    ...elenca(join(radice, "app/public"), (p) => /\.(js|mjs)$/.test(p)),
    ...elenca(join(radice, "moduli"), (p) => /\.(ts|js|mjs|astro|html)$/.test(p))];
  for (const f of codice) raccogliDaCodice(readFileSync(f, "utf8"), vivi);
  // configurazione: classi dichiarate dai moduli, class="…" nei contenuti, colori e gruppi dell'edizione
  for (const f of elenca(join(radice, "moduli"), (p) => p.endsWith("modulo.yaml"))) {
    const t = readFileSync(f, "utf8");
    for (const m of t.matchAll(/classi:\s*\[([^\]]*)\]/g)) for (const x of nomi(m[1]!)) vivi.add(x);
    // sezioneArea: <id> → SezioniModuli.astro mette id="sez-<id>" (solo per i moduli che hanno una sezione)
    const id = /^id:\s*([\w-]+)/m.exec(t)?.[1];
    if (id && /^sezioneArea:/m.test(t)) vivi.add(`sez-${id}`);
  }
  for (const f of elenca(join(radice, "comunicazione"), (p) => /\.(yaml|yml)$/.test(p))) {
    for (const m of readFileSync(f, "utf8").matchAll(/class="([^"]*)"/g)) for (const x of nomi(m[1]!)) vivi.add(x);
  }
  const gruppi = (parse(readFileSync(join(radice, "edizione", "gruppi.yaml"), "utf8")) as { gruppi: { id: string; colore: string }[] }).gruppi;
  for (const g of gruppi) {
    // ar-cat ${colore}, t-${colore}, c-${colore} (avvio.ts), area-${id} (admin.ts), acc-${gruppo} (accessiAdmin.ts)
    for (const x of [g.colore, `t-${g.colore}`, `c-${g.colore}`, `area-${g.id}`, `acc-${g.id}`]) vivi.add(x);
  }
  vivi.add("acc-prova"); // gruppo «Account di prova» della scheda Accessi
  vivi.add("sez-live"); vivi.add("sez-badge");
  return vivi;
};

type Regola = { selettore: string; corpo: string };
/** Regole di un foglio, comprese quelle dentro @media: i corpi di @keyframes non sono selettori. */
const regole = (css: string): Regola[] => {
  const out: Regola[] = [];
  const t = css.replace(/\/\*[\s\S]*?\*\//g, " ");
  const visita = (da: number, a: number) => {
    let i = da;
    while (i < a) {
      while (i < a && /\s/.test(t[i]!)) i++;
      if (i >= a) break;
      let j = i, parentesi = 0, virgolette: string | null = null;
      while (j < a) {
        const c = t[j]!;
        if (virgolette) { if (c === virgolette && t[j - 1] !== "\\") virgolette = null; j++; continue; }
        if (c === '"' || c === "'") virgolette = c;
        else if (c === "(" || c === "[") parentesi++;
        else if (c === ")" || c === "]") parentesi--;
        else if ((c === "{" || c === ";") && parentesi === 0) break;
        j++;
      }
      if (j >= a) break;
      if (t[j] === ";") { i = j + 1; continue; }
      let prof = 1, k = j + 1, q: string | null = null;
      while (k < a && prof > 0) {
        const c = t[k]!;
        if (q) { if (c === q && t[k - 1] !== "\\") q = null; }
        else if (c === '"' || c === "'") q = c;
        else if (c === "{") prof++;
        else if (c === "}") prof--;
        k++;
      }
      const preludio = t.slice(i, j).trim();
      if (preludio.startsWith("@")) {
        const nome = preludio.split(/\s+/)[0]!.toLowerCase();
        if (!nome.includes("keyframes")) visita(j + 1, k - 1);
      } else {
        out.push({ selettore: preludio, corpo: t.slice(j + 1, k - 1) });
      }
      i = k;
    }
  };
  visita(0, t.length);
  return out;
};

const sorgentiCss = (): { file: string; css: string }[] => {
  const out: { file: string; css: string }[] = [];
  for (const f of elenca(join(radice, "app/src"), (p) => p.endsWith(".css"))) out.push({ file: relative(radice, f), css: readFileSync(f, "utf8") });
  for (const f of elenca(join(radice, "moduli"), (p) => p.endsWith(".css"))) out.push({ file: relative(radice, f), css: readFileSync(f, "utf8") });
  for (const f of elenca(join(radice, "app/src"), (p) => p.endsWith(".astro"))) {
    const t = readFileSync(f, "utf8");
    for (const m of t.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) out.push({ file: relative(radice, f), css: m[1]! });
  }
  return out;
};

describe("fogli di stile puliti", () => {
  it("nessuna classe o id nei selettori CSS è usato solo dal foglio (regole delle funzioni tolte)", () => {
    const vivi = nomiVivi();
    const morti: string[] = [];
    for (const { file, css } of sorgentiCss()) {
      for (const r of regole(css)) {
        for (const sel of r.selettore.split(",")) {
          const classi = [...sel.matchAll(/\.([A-Za-z_][\w-]*)/g)].map((m) => m[1]!);
          const ids = [...sel.matchAll(/#([A-Za-z_][\w-]*)/g)].map((m) => m[1]!);
          for (const x of [...classi, ...ids]) {
            if (vivi.has(x)) continue;
            if (/^[0-9A-Fa-f]{3,8}$/.test(x)) continue;
            morti.push(`${file}: ${sel.trim()} → «${x}»`);
          }
        }
      }
    }
    expect([...new Set(morti)]).toEqual([]);
  });

  it("ogni @keyframes è usato da qualche animazione", () => {
    const vivi = nomiVivi();
    const usati = new Set<string>();
    const animati: { file: string; nome: string }[] = [];
    for (const { file, css } of sorgentiCss()) {
      for (const r of regole(css)) {
        for (const m of r.corpo.matchAll(/animation(?:-name)?\s*:\s*([^;]+)/g)) for (const x of nomi(m[1]!)) usati.add(x);
      }
      for (const m of css.replace(/\/\*[\s\S]*?\*\//g, " ").matchAll(/@keyframes\s+([A-Za-z_][\w-]*)/g)) animati.push({ file, nome: m[1]! });
    }
    const orfani = animati.filter(({ nome }) => !usati.has(nome) && !vivi.has(nome)).map(({ file, nome }) => `${file}: ${nome}`);
    expect([...new Set(orfani)]).toEqual([]);
  });

  it("ogni variabile CSS --x definita è letta da qualche var()", () => {
    // Regressione: togliendo per sbaglio le regole che usavano --tema-grassetto la variabile restava definita ma senza lettori.
    const sorgenti = sorgentiCss();
    const definite = new Map<string, string>();
    for (const { file, css } of sorgenti) for (const m of css.matchAll(/(--[A-Za-z_][\w-]*)\s*:/g)) if (!definite.has(m[1]!)) definite.set(m[1]!, file);
    const letture: string[] = sorgenti.map(({ css }) => css);
    for (const f of [...elenca(join(radice, "app/src"), (p) => /\.(ts|astro|html)$/.test(p)),
      ...elenca(join(radice, "moduli"), (p) => /\.(ts|js|astro|html)$/.test(p))]) letture.push(readFileSync(f, "utf8"));
    const lette = new Set<string>();
    for (const testo of letture) for (const m of testo.matchAll(/var\(\s*(--[A-Za-z_][\w-]*)/g)) lette.add(m[1]!);
    const orfane = [...definite].filter(([nome]) => !lette.has(nome)).map(([nome, file]) => `${file}: ${nome}`);
    expect(orfane).toEqual([]);
  });

  it("parole del testo e nomi di variabili non rendono viva una classe", () => {
    const daTs = new Set<string>();
    raccogliDaCodice("const oggi = new Date(); const testo = 'oggi, alla PN!'; const f = (lungo: number) => lungo;", daTs);
    expect(daTs.has("oggi")).toBe(false);
    expect(daTs.has("lungo")).toBe(false);
    const daMarkup = new Set<string>();
    raccogliDaCodice("<p>oggi alla PN</p>", daMarkup);
    expect(daMarkup.has("oggi")).toBe(false);
    const daClasse = new Set<string>();
    raccogliDaCodice('document.querySelector(".giorno")!.classList.add("oggi");', daClasse);
    expect(daClasse.has("giorno")).toBe(true);
    expect(daClasse.has("oggi")).toBe(true);
    const daAttributo = new Set<string>();
    raccogliDaCodice('<article class={`giorno ${attivo ? "oggi" : ""}`}>', daAttributo);
    expect(daAttributo.has("giorno")).toBe(true);
    expect(daAttributo.has("oggi")).toBe(true);
  });
});
