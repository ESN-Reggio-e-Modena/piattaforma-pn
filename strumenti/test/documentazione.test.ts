import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// La documentazione per chi riprende il progetto non deve mentire: .env.example, AGENTS.md e docs/audit.md si controllano da soli.
const radice = fileURLToPath(new URL("../../", import.meta.url));
const leggi = (percorso: string) => readFileSync(join(radice, percorso), "utf8");

/** Tutti i file di codice sotto le cartelle indicate, esclusi node_modules, test e codice generato. */
const file = (cartella: string): string[] =>
  readdirSync(join(radice, cartella)).flatMap((nome) => {
    const rel = `${cartella}/${nome}`;
    if (["node_modules", "test", "generato", "dist", ".astro"].includes(nome)) return [];
    if (statSync(join(radice, rel)).isDirectory()) return file(rel);
    return /\.(ts|mjs|js|astro)$/.test(nome) ? [rel] : [];
  });

const variabiliUsate = (): string[] => {
  const nomi = new Set<string>();
  for (const f of ["app/src", "functions/src", "strumenti", "moduli"].flatMap(file)) {
    const testo = leggi(f);
    for (const m of testo.matchAll(/(?:process\.env\.|import\.meta\.env\.)([A-Z][A-Z0-9_]+)/g)) nomi.add(m[1]!);
    for (const m of testo.matchAll(/define(?:String|Int)\("([A-Z][A-Z0-9_]+)"/g)) nomi.add(m[1]!);
  }
  return [...nomi].sort();
};

describe(".env.example", () => {
  it("elenca ogni variabile letta dal codice", () => {
    expect(existsSync(join(radice, ".env.example")), ".env.example manca").toBe(true);
    const esempio = leggi(".env.example");
    const mancanti = variabiliUsate().filter((n) => !new RegExp(`^#? ?${n}=`, "m").test(esempio));
    expect(mancanti).toEqual([]);
  });

  it("non contiene valori che sembrano chiavi o segreti", () => {
    const valori = leggi(".env.example").split("\n").filter((r) => /^[A-Z][A-Z0-9_]+=/.test(r)).map((r) => r.slice(r.indexOf("=") + 1).trim());
    for (const v of valori) {
      expect(v.length, `valore troppo lungo: ${v}`).toBeLessThanOrEqual(20);
      expect(v, "sembra una chiave Google").not.toMatch(/^AIza/);
    }
  });
});

describe("AGENTS.md", () => {
  const agenti = () => leggi("AGENTS.md");
  const radiceModuli = readdirSync(join(radice, "moduli")).filter((n) => statSync(join(radice, "moduli", n)).isDirectory());

  it("ha le sezioni richieste", () => {
    const testo = agenti();
    for (const titolo of ["Comandi", "Mappa dei moduli", "Convenzioni", "Aggiungere un modulo", "Aggiungere un test"])
      expect(testo, titolo).toMatch(new RegExp(`^#{1,3} ${titolo}`, "m"));
  });

  it("cita solo script npm che esistono", () => {
    const scripts = Object.keys(JSON.parse(leggi("package.json")).scripts);
    const citati = [...agenti().matchAll(/npm run ([a-z0-9:-]+)/g)].map((m) => m[1]!);
    expect(citati.length).toBeGreaterThan(5);
    expect(citati.filter((s) => !scripts.includes(s))).toEqual([]);
  });

  it("cita solo percorsi che esistono", () => {
    const percorsi = [...agenti().matchAll(/`((?:app|functions|moduli|strumenti|firebase|edizione|edizioni|comunicazione|docs)\/[A-Za-z0-9_./-]+)`/g)].map((m) => m[1]!);
    expect(percorsi.length).toBeGreaterThan(10);
    expect(percorsi.filter((p) => !existsSync(join(radice, p)))).toEqual([]);
  });

  it("nomina ogni modulo della cartella moduli/", () => {
    const testo = agenti();
    expect(radiceModuli.filter((id) => !testo.includes(`\`${id}\``))).toEqual([]);
  });

  it("è richiamato dal README", () => {
    expect(leggi("README.md")).toContain("AGENTS.md");
  });
});

describe("docs/audit.md", () => {
  const audit = () => leggi("docs/audit.md");

  it("ha le cinque aree, la checklist e il lint dichiarato", () => {
    const testo = audit();
    for (const titolo of ["Modularità", "Usabilità", "Accessibilità e responsive", "Documentazione per agenti", "Prontezza produzione", "Checklist di prontezza produzione"])
      expect(testo, titolo).toMatch(new RegExp(`^#{1,3} .*${titolo}`, "m"));
    expect(testo).toMatch(/ESLint/);
  });

  it("ha al massimo 600 parole di prosa, tabelle e titoli esclusi", () => {
    const prosa = audit().split("\n").filter((r) => !r.startsWith("|") && !r.startsWith("#") && !/^```/.test(r)).join(" ");
    const parole = prosa.split(/\s+/).filter(Boolean).length;
    expect(parole).toBeLessThanOrEqual(600);
  });
});
