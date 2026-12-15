// Uso: npm run nuova-edizione
// Fa le domande una alla volta (con un valore proposto tra parentesi: premi Invio per accettarlo) e scrive
// edizione/edizione.yaml, edizione/firebase.yaml e .firebaserc. Si può anche dare tutto da riga di comando,
// per esempio:  npm run nuova-edizione -- --nome="PN Bologna" --sigla=PN --inizio=2027-12-10 ... --conferma
// Non tocca nient'altro: moduli, testi e grafica si cambiano dopo (docs/NUOVA-EDIZIONE.md).
import "./lib/aiuto.mjs";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { parse } from "yaml";
import {
  CAMPI,
  DOMANDE,
  controllaCampo,
  istruzioni,
  proponi,
  risposteDaArgomenti,
  scriviEdizione,
  type Campo,
  type Risposte,
} from "./lib/nuovaEdizione.js";

const fine = (messaggio: string, codice: number): never => {
  console.log(messaggio);
  process.exit(codice);
};

const radice = resolve(process.cwd());
if (!existsSync(join(radice, "edizione", "edizione.yaml"))) {
  fine("Non trovo edizione/edizione.yaml: lancia il comando dalla cartella del progetto.", 2);
}

const { risposte: date, conferma, sconosciuti } = risposteDaArgomenti(process.argv.slice(2));
if (sconosciuti.length) fine(`Non conosco: ${sconosciuti.join(", ")}. Le domande sono: ${CAMPI.map((c) => `--${c}`).join(" ")} --conferma`, 2);

const interattivo = Boolean(process.stdin.isTTY && process.stdout.isTTY);
const risposte: Partial<Risposte> = {};
const rl = interattivo ? createInterface({ input: process.stdin, output: process.stdout }) : null;

try {
  if (interattivo) {
    console.log("Nuova edizione: ti faccio qualche domanda. Tra parentesi quadre c'è il valore proposto: Invio per accettarlo.\n");
  }
  for (const campo of CAMPI) {
    let valore = date[campo];
    if (valore === undefined) {
      if (!rl) fine(`Manca --${campo}: senza un terminale non posso farti la domanda.`, 2);
      const proposta = proponi(campo, risposte);
      const { domanda, esempio } = DOMANDE[campo];
      for (;;) {
        const detto = (await rl!.question(`${domanda}${proposta ? ` [${proposta}]` : ` (es. ${esempio})`}: `)).trim();
        valore = detto || proposta || "";
        const problema = controllaCampo(campo, valore, risposte);
        if (!problema) break;
        console.log(`  ✗ ${problema}`);
      }
    } else {
      const problema = controllaCampo(campo, valore, risposte);
      if (problema) fine(`--${campo}: ${problema}`, 1);
    }
    risposte[campo as Campo] = valore;
  }

  const tutte = risposte as Risposte;
  let attuale = "";
  try {
    attuale = String((parse(readFileSync(join(radice, "edizione", "edizione.yaml"), "utf8")) as { nome?: unknown })?.nome ?? "");
  } catch {
    // un file rotto verrà comunque riscritto
  }

  console.log("\nScrivo questi valori:");
  for (const campo of CAMPI) console.log(`  ${campo.padEnd(9)} ${tutte[campo]}`);
  if (attuale) console.log(`\nSostituisco quelli di ora (edizione «${attuale}»).`);

  if (!conferma) {
    if (!rl) fine("Senza un terminale serve --conferma per scrivere i file.", 2);
    const sì = (await rl!.question("Va bene? (s/n): ")).trim().toLowerCase();
    if (sì !== "s" && sì !== "si" && sì !== "sì") fine("Non ho scritto niente.", 0);
  }

  scriviEdizione(radice, tutte);
  console.log(`\n${istruzioni(tutte)}`);
} catch (e) {
  if (e instanceof Error && /abort|closed/i.test(`${e.name} ${e.message}`)) fine("\nInterrotto: non ho scritto niente.", 1);
  fine(`Non riesco: ${e instanceof Error ? e.message : String(e)}`, 1);
} finally {
  rl?.close();
}
