import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";

// Controllo statico dei fogli di stile: ogni classe e ogni id usati nei selettori (fogli in app/src/styles,
// moduli e blocchi <style> delle pagine) deve comparire in codice, markup o configurazione, oppure essere
// costruito da un'istanza dinamica nota (sezioni dei moduli, colori dei gruppi, classi acc-*/area-*).
// Le regole delle sezioni tolte dal modello non devono restare nei CSS a gonfiarli.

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

const token = (s: string): string[] => s.match(/[A-Za-z_][\w-]*/g) ?? [];

const pulisciCodice = (t: string): string => t
  .replace(/<style[^>]*>[\s\S]*?<\/style>/g, " ")
  .replace(/<!--[\s\S]*?-->/g, " ")
  .replace(/\/\*[\s\S]*?\*\//g, " ")
  .replace(/(^|[ \t])\/\/[^\n]*/gm, "$1");

/** I nomi richiamati da stringhe, attributi e template (dentro le graffe dei template restano le stringhe). */
const nomiVivi = (): Set<string> => {
  const vivi = new Set<string>();
  const codice = [...elenca(join(radice, "app/src"), (p) => /\.(ts|astro|html)$/.test(p)),
    ...elenca(join(radice, "app/public"), (p) => /\.(js|mjs)$/.test(p)),
    ...elenca(join(radice, "moduli"), (p) => /\.(ts|js|mjs|astro|html)$/.test(p))];
  for (const f of codice) {
    // Tutti i nomi del codice e del markup, non solo quelli tra virgolette: le classi possono nascere dentro
    // espressioni di template annidate (es. `${cond ? "fa-passato" : ""}`), che un semplice cercatore di stringhe salta.
    const t = pulisciCodice(readFileSync(f, "utf8"));
    for (const x of token(t)) vivi.add(x);
  }
  // configurazione: le classi dichiarate dai moduli (classi: [...]) e i colori/gruppi dell'edizione
  for (const f of elenca(join(radice, "moduli"), (p) => p.endsWith("modulo.yaml"))) {
    const t = readFileSync(f, "utf8");
    for (const m of t.matchAll(/classi:\s*\[([^\]]*)\]/g)) for (const x of token(m[1] ?? "")) vivi.add(x);
  }
  const gruppi = (parse(readFileSync(join(radice, "edizione", "gruppi.yaml"), "utf8")) as { gruppi: { id: string; colore: string }[] }).gruppi;
  for (const g of gruppi) {
    // ar-cat ${colore}, t-${colore}, c-${colore} (avvio.ts), area-${id} (admin.ts), acc-${gruppo} (accessiAdmin.ts)
    for (const x of [g.colore, `t-${g.colore}`, `c-${g.colore}`, `area-${g.id}`, `acc-${g.id}`]) vivi.add(x);
  }
  vivi.add("acc-prova"); // gruppo «Account di prova» della scheda Accessi
  for (const modulo of readdirSync(join(radice, "moduli"))) {
    // SezioniModuli.astro e menu.ts: id `sez-<id modulo>`
    if (statSync(join(radice, "moduli", modulo)).isDirectory()) vivi.add(`sez-${modulo}`);
  }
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
  for (const f of elenca(join(radice, "app/src/pages"), (p) => p.endsWith(".astro"))) {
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
        for (const m of r.corpo.matchAll(/animation(?:-name)?\s*:\s*([^;]+)/g)) for (const x of token(m[1]!)) usati.add(x);
        for (const m of r.selettore.matchAll(/@keyframes\s+([A-Za-z_][\w-]*)/g)) animati.push({ file, nome: m[1]! });
      }
      for (const m of css.matchAll(/@keyframes\s+([A-Za-z_][\w-]*)/g)) animati.push({ file, nome: m[1]! });
    }
    const orfani = animati.filter(({ nome }) => !usati.has(nome) && !vivi.has(nome)).map(({ file, nome }) => `${file}: ${nome}`);
    expect([...new Set(orfani)]).toEqual([]);
  });
});
