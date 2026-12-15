import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { valida } from "../lib/valida.js";
import { EDIZIONE } from "../../generato/edizione.generata.js";

const giorniEdizione = (): string[] => { const out: string[] = []; const d = new Date(EDIZIONE.inizio + "T12:00:00Z"); const fine = new Date(EDIZIONE.fine + "T12:00:00Z"); while (d <= fine) { out.push(d.toISOString().slice(0, 10)); d.setUTCDate(d.getUTCDate() + 1); } return out; };

const PROGRAMMA = (enCena = "en: Dinner") => {
  const giorni = giorniEdizione();
  const voci = giorni.map((data, i) => [
    "  - data: " + data,
    "    giorno: { it: Venerdì, en: Friday }",
    "    mese: { it: dicembre, en: December }",
    "    voci:",
    "      - inizio: \"9:00\"",
    "        titolo:",
    "          it: Cena",
    "          " + (i === 1 ? enCena : "en: Dinner"),
  ].join("\n")).join("\n");
  return "giorni:\n" + voci + "\n";
};

/** Crea una cartella comunicazione/ di prova e restituisce il percorso. */
const caso = (file: Record<string, string | Buffer>) => {
  const dir = mkdtempSync(join(tmpdir(), "valida-"));
  for (const sub of ["contenuti", "immagini", "materiali", "tema"]) mkdirSync(join(dir, sub), { recursive: true });
  for (const [nome, contenuto] of Object.entries({ "contenuti/programma.yaml": PROGRAMMA(), ...file })) {
    mkdirSync(join(dir, nome, ".."), { recursive: true });
    writeFileSync(join(dir, nome), contenuto);
  }
  return dir;
};
const senzaRete = { rete: false };

describe("valida", () => {
  it("accetta un caso valido", async () => {
    const r = await valida(caso({ "contenuti/home.yaml": "titolo:\n  it: Ciao\n  en: Hello\n" }), senzaRete);
    expect(r.errori).toEqual([]);
  });

  it("indica file, riga e testo quando manca l'inglese", async () => {
    const r = await valida(caso({ "contenuti/programma.yaml": PROGRAMMA("") }), senzaRete);
    expect(r.errori).toHaveLength(1);
    expect(r.errori[0]).toMatch(/^programma\.yaml riga \d+: manca il testo in inglese di 'Cena'$/);
  });

  it("rifiuta YAML scritto male", async () => {
    const r = await valida(caso({ "contenuti/home.yaml": "titolo:\n  it: [aperta\n" }), senzaRete);
    expect(r.errori[0]).toMatch(/^home\.yaml riga \d+: il file non è YAML valido/);
  });

  it("rifiuta PDF oltre 3 MB", async () => {
    const r = await valida(caso({ "materiali/x.pdf": Buffer.alloc(4 * 1024 * 1024) }), senzaRete);
    expect(r.errori).toContain("materiali/x.pdf pesa 4,0 MB: il massimo è 3 MB");
  });

  it("rifiuta immagini oltre 2 MB e immagini citate che mancano", async () => {
    const r = await valida(caso({
      "immagini/grande.webp": Buffer.alloc(3 * 1024 * 1024),
      "contenuti/area.yaml": "- id: playlist\n  titolo: { it: A, en: A }\n  immagine: area/manca.webp\n  visibileA: [oc]\n",
    }), senzaRete);
    expect(r.errori).toContain("immagini/grande.webp pesa 3,0 MB: il massimo è 2 MB");
    expect(r.errori).toContain("area.yaml: l'immagine 'area/manca.webp' non esiste in comunicazione/immagini");
  });

  it("rifiuta file di codice dentro comunicazione/", async () => {
    const r = await valida(caso({ "contenuti/script.js": "alert(1)" }), senzaRete);
    expect(r.errori).toContain("contenuti/script.js: in comunicazione/ non si mettono file .js");
  });

  it("rifiuta email personali e numeri di telefono, ma ammette il dominio dell'edizione", async () => {
    const dominio = EDIZIONE.email.split("@")[1]!;
    const r = await valida(caso({ "contenuti/home.yaml": `a:\n  it: scrivi a mario@gmail.com o organizzazione@${dominio}\n  en: call +39 333 1234567\n` }), senzaRete);
    expect(r.errori).toContain("contenuti/home.yaml riga 2: contiene un indirizzo email personale (mario@gmail.com)");
    expect(r.errori).toContain("contenuti/home.yaml riga 3: contiene un numero di telefono");
    expect(r.errori.join()).not.toContain(dominio);
  });

  it("rifiuta HTML pericoloso nei testi", async () => {
    const r = await valida(caso({ "contenuti/home.yaml": "a:\n  it: ciao <script>x</script>\n  en: <b>hi</b>\n" }), senzaRete);
    expect(r.errori).toContain("contenuti/home.yaml riga 2: contiene HTML non ammesso (<script>)");
    expect(r.errori).toHaveLength(1);
  });

  it("un link che non risponde è solo un avviso", async () => {
    const r = await valida(caso({ "contenuti/home.yaml": "a:\n  it: <a href=\"https://127.0.0.1:9/\">x</a>\n  en: x\n" }), { rete: true });
    expect(r.errori).toEqual([]);
    expect(r.avvisi[0]).toMatch(/^home\.yaml: il link https:\/\/127\.0\.0\.1:9\/ non risponde/);
  });
});
