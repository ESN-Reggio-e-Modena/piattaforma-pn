// Regole di dipendenza di Flappy Canary (vedi moduli/flappy/FLAPPY-CANARY.md): se qualcuno le rompe, `npm test` lo dice.
//  1. La logica e i valori del gioco (flappyConfig, flappyFisica, flappyLogica, flappyNomi) non importano nulla di esterno:
//     niente Firebase, niente DOM, solo altri file puri della stessa cartella.
//  2. Solo gioco/dati/datiGioco.ts importa Firebase tra i file del gioco nell'app.
//  3. gioco.js non importa Firebase, non chiama server e non ripete i numeri della fisica (li riceve da FC).
//  4. La versione di gioco.js non si cambia a mano.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const radice = fileURLToPath(new URL("../../", import.meta.url));
const leggi = (p: string) => readFileSync(join(radice, p), "utf8");
const importi = (testo: string): string[] =>
  [...testo.matchAll(/^\s*(?:import|export)\b[^;]*?\bfrom\s+["']([^"']+)["']/gm)].map((m) => m[1]!)
    .concat([...testo.matchAll(/\bimport\(\s*["']([^"']+)["']\s*\)/g)].map((m) => m[1]!));
const elenca = (cartella: string): string[] =>
  readdirSync(join(radice, cartella)).flatMap((n) => {
    const p = join(cartella, n);
    return statSync(join(radice, p)).isDirectory() ? elenca(p) : [p];
  });

describe("logica pura del gioco", () => {
  for (const f of ["flappyConfig", "flappyFisica", "flappyLogica", "flappyNomi"]) {
    it(`${f}.ts importa solo file puri della stessa cartella`, () => {
      const esterni = importi(leggi(`moduli/flappy/functions/lib/${f}.ts`)).filter((i) => !/^\.\/flappy(Config|Fisica|Logica|Nomi)\.js$/.test(i));
      expect(esterni).toEqual([]);
    });
  }
});

describe("accesso a Firebase", () => {
  const FIREBASE = /^firebase(\/|$)|\/lib\/(firebase|db)$/;
  const file = [...elenca("moduli/flappy/app/gioco"), "app/src/scripts/gioco.ts"].filter((p) => p.endsWith(".ts"));
  it("c'è almeno il modulo dati", () => {
    expect(file).toContain(join("moduli/flappy/app/gioco/dati/datiGioco.ts"));
  });
  for (const p of file) {
    it(`${relative("app/src", p)} ${p.endsWith("datiGioco.ts") ? "è l'unico che può importare Firebase" : "non importa Firebase"}`, () => {
      const usaFirebase = importi(leggi(p)).some((i) => FIREBASE.test(i));
      expect(usaFirebase).toBe(p.endsWith("datiGioco.ts"));
    });
  }
});

describe("il motore del gioco (moduli/flappy/app/gioco/gioco.js e motore/)", () => {
  const MOTORE = "moduli/flappy/app/gioco/motore";
  const moduli = readdirSync(join(radice, MOTORE)).filter((n) => n.endsWith(".js")).sort();
  const js = [leggi("moduli/flappy/app/gioco/gioco.js"), ...moduli.map((n) => leggi(`${MOTORE}/${n}`))].join("\n");
  it("ogni file ha meno di 600 righe", () => {
    const lunghi = ["moduli/flappy/app/gioco/gioco.js", ...moduli.map((n) => `${MOTORE}/${n}`)].filter((p) => leggi(p).split("\n").length >= 600);
    expect(lunghi).toEqual([]);
  });
  it("il motore è fatto di moduli numerati, uno per tema", () => {
    expect(moduli.length).toBeGreaterThan(20);
    for (const n of moduli) expect(n, `nome non valido: ${n}`).toMatch(/^\d\d-[a-z0-9-]+\.js$/);
  });
  it("i moduli si importano solo tra loro: nessuna libreria, nessun Firebase", () => {
    for (const n of moduli) for (const i of importi(leggi(`${MOTORE}/${n}`))) expect(i, `${n} importa ${i}`).toMatch(/^\.\/\d\d-[a-z0-9-]+\.js$/);
    for (const i of importi(leggi("moduli/flappy/app/gioco/gioco.js"))) expect(i).toMatch(/^\.\/motore\/\d\d-[a-z0-9-]+\.js$/);
  });
  it("il gioco parte solo con avviaGioco(): importare i moduli non esegue nulla (nemmeno senza pagina)", async () => {
    // in questo ambiente non esistono document, window né FC: se un modulo li usasse all'importazione, qui andrebbe in errore
    const m = await import("../../moduli/flappy/app/gioco/gioco.js");
    expect(typeof m.avviaGioco).toBe("function");
  });
  it("avviaGioco() chiama l'avvio di ogni modulo, una volta, nell'ordine dei file", () => {
    // le funzioni di avvio sono quelle precedute dal commento «Esegue ciò che va fatto all'avvio» (altre funzioni del gioco, come iniziaCorsa, non c'entrano)
    const esportate = moduli.flatMap((n) => [...leggi(`${MOTORE}/${n}`).matchAll(/Esegue ciò che va fatto all'avvio[^\n]*\nexport function (inizia\w+)\(\)/g)].map((m) => m[1]!));
    const ingresso = leggi("moduli/flappy/app/gioco/gioco.js");
    const importate = [...ingresso.matchAll(/import \{ (inizia\w+) \}/g)].map((m) => m[1]!);
    const chiamate = [...ingresso.matchAll(/^ {2}(inizia\w+)\(\);/gm)].map((m) => m[1]!);
    expect(esportate.length).toBeGreaterThan(20);
    expect(importate).toEqual(esportate);       // nessun avvio dimenticato
    expect(chiamate).toEqual(esportate);        // chiamati tutti, nell'ordine dei moduli
  });
  it("non parla con Firebase né con un server: passa da FC.api", () => {
    expect(js).not.toMatch(/firebase|getDoc\(|httpsCallable|XMLHttpRequest/);
    expect(js).not.toMatch(/fetch\(\s*['"`]\/api\//);
  });
  it("non ripete i valori della fisica: li riceve da FC.config e FC.fisica", () => {
    expect(js).not.toMatch(/\bGRAV\b|\bMAXV\b/);
    expect(js).not.toMatch(/Math\.min\(\s*1\.65/);
    expect(js).not.toMatch(/speed\s*=\s*1\.25/);
    expect(js).toContain("FC.config.fisica");
    expect(js).toContain("FC.fisica.velocita");
  });
  it("le scorciatoie di prova (#debug) esistono solo con FC.debug e non usano eval", () => {
    expect(js).toContain("FC.debug && location.hash");
    expect(js).not.toMatch(/\beval\(/);
  });
});

describe("il gioco eredita dall'area", () => {
  it("l'area prepara il ponte e il gioco lo usa se è dentro l'area", () => {
    expect(leggi("moduli/flappy/app/flappyGioca.ts")).toContain("window.__pnGioco");
    expect(leggi("app/src/scripts/area/avvio.ts")).toContain("preparaGioco(u.uid, claims)");
    expect(leggi("app/src/scripts/gioco.ts")).toContain("__pnGioco");
  });
  it("gioco.ts carica il modulo dati solo quando serve (non è nel suo codice di avvio)", () => {
    const statici = importi(leggi("app/src/scripts/gioco.ts")).filter((i) => i.includes("datiGioco"));
    // solo gli import dinamici o di tipo: nessuna riga `import ... from ".../datiGioco"` che lo porti sempre nel pacchetto
    expect(leggi("app/src/scripts/gioco.ts")).not.toMatch(/^import\s+(?!type)[^;]*from\s+["'][^"']*datiGioco["']/m);
    expect(statici.length).toBeGreaterThan(0);
  });
});

describe("cache di Hosting per il gioco", () => {
  const headers = JSON.parse(leggi("firebase.json")).hosting.headers as { source: string; headers: { key: string; value: string }[] }[];
  const cache = (src: string) => headers.find((h) => h.source === src)?.headers.find((x) => x.key === "Cache-Control")?.value;
  it("il gioco compilato (/_astro, con l'impronta nel nome) resta in cache a lungo", () => {
    expect(cache("/_astro/**")).toMatch(/max-age=31536000.*immutable/);
  });
  it("la pagina /gioco non si tiene in cache, così prende sempre la versione nuova", () => {
    const sorgente = headers.find((h) => h.source.includes("/gioco") && h.source.startsWith("{"));
    expect(sorgente?.headers.find((x) => x.key === "Cache-Control")?.value).toBe("no-cache");
  });
  it("audio e immagini del gioco hanno una scadenza", () => {
    expect(cache("/gioco/audio/**")).toMatch(/max-age=\d+/);
    expect(cache("/gioco/*.@(png|webp)")).toMatch(/max-age=\d+/);
  });
});

describe("il gioco è un modulo nativo dell'app, senza meccanismi di aggiornamento", () => {
  const esiste = (p: string) => existsSync(join(radice, p));
  it("il codice del gioco sta nel sorgente dell'app, non in public/", () => {
    expect(esiste("moduli/flappy/app/gioco/gioco.js")).toBe(true);
    expect(esiste("moduli/flappy/app/gioco/motore")).toBe(true);
    expect(esiste("moduli/flappy/app/gioco/gioco.css")).toBe(true);
    expect(esiste("app/public/gioco/gioco.js")).toBe(false);
    expect(esiste("app/public/gioco/gioco.css")).toBe(false);
  });
  it("non esistono script che rigenerano o rimpiccioliscono il gioco, né frammenti da incollare", () => {
    expect(esiste("strumenti/aggiorna-flappy.mjs")).toBe(false);
    expect(esiste("strumenti/flappy")).toBe(false);
    expect(esiste("strumenti/minimizza-gioco.mjs")).toBe(false);
  });
  it("la versione è l'impronta che dà la build: nessun numero scritto a mano", () => {
    expect(leggi("app/src/scripts/gioco.ts")).not.toMatch(/gioco\.js\?v=|__GIOCO_VERSIONE__/);
    expect(leggi("app/astro.config.mjs")).not.toContain("__GIOCO_VERSIONE__");
    expect(leggi("app/src/pages/gioco.astro")).toContain('import "../../../moduli/flappy/app/gioco/gioco.css"');
  });
  it("l'avvio importa il gioco come modulo e lo avvia con avviaGioco", () => {
    const ts = leggi("app/src/scripts/gioco.ts");
    expect(ts).toContain('import("../../../moduli/flappy/app/gioco/gioco.js")');
    expect(ts).toContain("avviaGioco");
    expect(ts).toContain("precarica");
  });
});

describe("documentazione allineata ai comandi", () => {
  const scripts = Object.keys(JSON.parse(leggi("package.json")).scripts) as string[];
  const readme = leggi("README.md");
  it("il README elenca i comandi del flusso e quelli di controllo", () => {
    for (const c of ["stato", "nuovo", "controlla", "salva", "pubblica", "aggiorna", "valida", "tipi", "test:veloci", "build"]) {
      expect(scripts, `manca lo script ${c}`).toContain(c);
      expect(readme, `il README non cita npm run ${c}`).toContain(`npm run ${c}`);
    }
  });
  it("CLAUDE.md ricorda le regole di base del progetto", () => {
    const testo = leggi("CLAUDE.md");
    expect(testo).toContain("moduli/");
    expect(testo).toContain("generato/");
    expect(testo).toContain("italiano");
  });
});
