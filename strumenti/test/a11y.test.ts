import { chmodSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chromium } from "playwright-core";
import { homedir } from "node:os";
import { LARGHEZZE, messaggioSenzaChromium, elencoPagine, gravi, haOverflowOrizzontale, percorsoChromium, type Violazione } from "../lib/a11y.js";

const v = (impatto: Violazione["impatto"]): Violazione => ({ regola: "r", impatto, nodi: 1, pagina: "/", larghezza: 360 });

describe("controllo di accessibilità: regole pure", () => {
  it("controlla a 360, 768 e 1280 px", () => {
    expect([...LARGHEZZE]).toEqual([360, 768, 1280]);
  });

  it("gravi tiene solo serious e critical", () => {
    const tutte = [v("minor"), v("moderate"), v("serious"), v("critical"), v(null)];
    expect(gravi(tutte).map((x) => x.impatto)).toEqual(["serious", "critical"]);
  });

  it("con il modulo flappy spento la pagina gioco è «non provata», mai provata", () => {
    const r = elencoPagine(["sigle"]);
    expect(r.provate.map((p) => p.percorso)).not.toContain("/gioco");
    expect(r.nonProvate.filter((n) => n.percorso === "/gioco")).toEqual([{ percorso: "/gioco", motivo: expect.stringContaining("flappy") }]);
  });

  it("con il modulo flappy acceso la pagina gioco si prova", () => {
    const r = elencoPagine(["flappy"]);
    expect(r.provate.map((p) => p.percorso)).toContain("/gioco");
    expect(r.nonProvate.map((n) => n.percorso)).not.toContain("/gioco");
  });

  it("le pagine pubbliche e quelle con accesso ci sono sempre", () => {
    const r = elencoPagine([]);
    expect([...new Set(r.provate.map((p) => p.percorso))]).toEqual(["/", "/accesso", "/area", "/admin"]);
  });

  it("prova anche le schermate di accesso (area e pannello prima di entrare), non solo quelle dopo l'accesso", () => {
    const anonime = elencoPagine([]).provate.filter((p) => p.accesso === "pubblica" && (p.percorso === "/area" || p.percorso === "/admin"));
    expect(anonime.map((p) => p.etichetta)).toEqual(["/area (non collegato)", "/admin (non collegato)"]);
    expect(anonime.every((p) => p.attendi === "#login:not([hidden])")).toBe(true);
  });

  it("dichiara «non provate» le schermate che gli account di prova non raggiungono (consenso al primo accesso, scelta della password)", () => {
    const motivi = elencoPagine([]).nonProvate.map((n) => n.percorso);
    expect(motivi).toEqual(expect.arrayContaining(["/area (consenso al primo accesso)", "/accesso (scelta della password)"]));
  });
});

describe("percorsoChromium", () => {
  it("senza browser nella cache restituisce null", () => {
    const cache = mkdtempSync(join(tmpdir(), "pw-vuota-"));
    expect(percorsoChromium(cache)).toBeNull();
  });

  it("trova l'eseguibile della versione più recente", () => {
    const cache = mkdtempSync(join(tmpdir(), "pw-piena-"));
    for (const rev of ["1200", "1255"]) {
      const cartella = join(cache, `chromium_headless_shell-${rev}`, "chrome-headless-shell-linux64");
      mkdirSync(cartella, { recursive: true });
      writeFileSync(join(cartella, "chrome-headless-shell"), "#!/bin/sh\n");
      chmodSync(join(cartella, "chrome-headless-shell"), 0o755);
    }
    expect(percorsoChromium(cache)).toBe(join(cache, "chromium_headless_shell-1255", "chrome-headless-shell-linux64", "chrome-headless-shell"));
  });

  it("salta una versione scaricata a metà (senza eseguibile) e le cartelle di altri browser", () => {
    const cache = mkdtempSync(join(tmpdir(), "pw-mista-"));
    mkdirSync(join(cache, "chromium_headless_shell-1300", "chrome-headless-shell-linux64"), { recursive: true });   // più recente ma vuota
    mkdirSync(join(cache, "firefox-1200"), { recursive: true });                                                      // altro browser
    const buona = join(cache, "chromium_headless_shell-1200", "chrome-headless-shell-linux64");
    mkdirSync(buona, { recursive: true });
    writeFileSync(join(buona, "chrome-headless-shell"), "#!/bin/sh\n");
    expect(percorsoChromium(cache)).toBe(join(buona, "chrome-headless-shell"));
  });
});

describe("haOverflowOrizzontale", () => {
  const finta = (scrollWidth: number, clientWidth: number) => ({
    evaluate: async <T>(f: () => T): Promise<T> => {
      const vecchio = (globalThis as { document?: unknown }).document;
      (globalThis as { document?: unknown }).document = { documentElement: { scrollWidth, clientWidth }, body: { querySelectorAll: () => [] } };
      try { return f(); } finally { (globalThis as { document?: unknown }).document = vecchio; }
    },
  });

  it("è vero se la pagina è più larga della finestra", async () => {
    expect(await haOverflowOrizzontale(finta(400, 360))).toBe(true);
  });

  it("è falso se la pagina sta nella finestra", async () => {
    expect(await haOverflowOrizzontale(finta(360, 360))).toBe(false);
  });
});

// Prova con un vero Chromium (quello già in cache): senza, il test si salta e il comando a11y dice la stessa cosa.
const cacheChromium = join(process.env.PLAYWRIGHT_BROWSERS_PATH ?? join(homedir(), "Library", "Caches", "ms-playwright"));
const eseguibile = percorsoChromium(cacheChromium);
describe.skipIf(!eseguibile)("haOverflowOrizzontale in un browser vero", () => {
  const prova = async (corpo: string): Promise<boolean> => {
    const browser = await chromium.launch({ executablePath: eseguibile! });
    try {
      const pagina = await browser.newPage({ viewport: { width: 360, height: 640 } });
      await pagina.setContent(`<!doctype html><body style="margin:0">${corpo}</body>`);
      return await haOverflowOrizzontale(pagina);
    } finally { await browser.close(); }
  };

  it("vede un blocco largo tagliato da un contenitore con overflow-x: hidden (la barra non compare, ma il contenuto si perde)", async () => {
    expect(await prova('<div style="overflow-x:hidden"><div style="width:600px;height:20px">tabella</div></div>')).toBe(true);
  });

  it("accetta un blocco largo dentro un contenitore che scorre da solo (overflow-x: auto)", async () => {
    expect(await prova('<div style="overflow-x:auto"><div style="width:600px;height:20px">tabella</div></div>')).toBe(false);
  });

  it("ignora le decorazioni nascoste ai lettori di schermo (aria-hidden), come l'uccellino che vola oltre il bordo", async () => {
    expect(await prova('<div style="overflow-x:hidden"><span aria-hidden="true" style="display:block;width:600px;height:20px">decorazione</span></div>')).toBe(false);
  });

  it("ignora il testo nascosto alla vista, fuori dallo schermo a sinistra", async () => {
    expect(await prova('<span style="position:absolute;left:-9999px">solo per i lettori di schermo</span><p>ciao</p>')).toBe(false);
  });
}, 60_000);

describe("messaggio quando manca il Chromium", () => {
  it("dice cosa fare con il pacchetto che il progetto ha davvero (playwright-core) e non nomina una persona", () => {
    const m = messaggioSenzaChromium();
    expect(m).toContain("npx playwright-core install chromium-headless-shell");
    expect(m).not.toContain("npx playwright install");
    expect(m).not.toMatch(/Mario/);
    expect(m).toMatch(/non lo scarico/i);
  });
});
