// Uso: npm run nuovo-modulo -- "Mensa sociale"
// Crea moduli/<id>/ con un modulo che il generatore accetta subito (sezione dell'area, testi IT/EN, LEGGIMI).
// Opzioni: --descrizione="…"  --ordine=150  --gruppi=partecipante,oc,fee  --accendi (lo accende in edizione/moduli.yaml)
// Senza il nome chiede tutto a voce; con un terminale chiede anche se accenderlo subito.
import "./lib/aiuto.mjs";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import type { GruppoModulo } from "./genera/manifesto.js";
import { accendiModulo, creaModulo, idDaNome, istruzioniModulo } from "./lib/nuovoModulo.js";

const fine = (messaggio: string, codice: number): never => {
  console.log(messaggio);
  process.exit(codice);
};

const radice = resolve(process.cwd());
if (!existsSync(join(radice, "moduli")) || !existsSync(join(radice, "edizione"))) {
  fine("Non trovo moduli/ e edizione/: lancia il comando dalla cartella del progetto.", 2);
}

const argomenti = process.argv.slice(2);
const opzioni: Record<string, string | true> = {};
const posizionali: string[] = [];
for (const a of argomenti) {
  if (!a.startsWith("--")) {
    posizionali.push(a);
    continue;
  }
  const [nome, valore] = a.slice(2).split(/=(.*)/s, 2) as [string, string | undefined];
  opzioni[nome] = valore ?? true;
}
const noti = ["descrizione", "ordine", "gruppi", "accendi", "nome"];
const sconosciuti = Object.keys(opzioni).filter((o) => !noti.includes(o));
if (sconosciuti.length) fine(`Non conosco: ${sconosciuti.map((o) => `--${o}`).join(", ")}. Opzioni: ${noti.map((o) => `--${o}`).join(" ")}`, 2);

const testo = (v: string | true | undefined) => (typeof v === "string" ? v : undefined);
const interattivo = Boolean(process.stdin.isTTY && process.stdout.isTTY);
const rl = interattivo ? createInterface({ input: process.stdin, output: process.stdout }) : null;

try {
  let nome = testo(opzioni.nome) ?? posizionali.join(" ").trim();
  while (!nome) {
    if (!rl) fine('Manca il nome del modulo: npm run nuovo-modulo -- "Mensa sociale"', 2);
    const detto = (await rl!.question("Come si chiama il modulo? (es. Mensa sociale): ")).trim();
    try {
      idDaNome(detto);
      nome = detto;
    } catch (e) {
      console.log(`  ✗ ${(e as Error).message}`);
    }
  }

  const gruppiDati = testo(opzioni.gruppi)?.split(",").map((g) => g.trim()).filter(Boolean);
  const ordineDato = testo(opzioni.ordine);
  const r = creaModulo(radice, {
    nome,
    descrizione: testo(opzioni.descrizione),
    gruppi: gruppiDati as GruppoModulo[] | undefined,
    ordine: ordineDato === undefined ? undefined : Number(ordineDato),
  });

  let acceso = opzioni.accendi === true;
  if (!acceso && rl) {
    const risposta = (await rl.question("Lo accendo subito in edizione/moduli.yaml, per vederlo con npm run dev? (s/n): ")).trim().toLowerCase();
    acceso = ["s", "si", "sì"].includes(risposta);
  }
  if (acceso) accendiModulo(radice, r.id);
  console.log(`${istruzioniModulo({ id: r.id, acceso })}`);
} catch (e) {
  if (e instanceof Error && /abort|closed/i.test(`${e.name} ${e.message}`)) fine("\nInterrotto.", 1);
  fine(`Non riesco: ${e instanceof Error ? e.message : String(e)}`, 1);
} finally {
  rl?.close();
}
