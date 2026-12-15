// Uso: npm run controlla-edizione
// Cerca i residui di un'altra edizione (valori d'esempio, segnaposto, nomi e link del 2026, telefoni ed email
// personali) in edizione/, nei contenuti, nel codice dell'app e nei moduli accesi. Non scrive nulla.
// Per una riga che è giusta così, scrivi in un commento: controlla-edizione: ok
import { resolve } from "node:path";
import { controllaEdizione, dettaglioResiduo, esito, gravita, MARCATORE, type Trovato } from "./lib/residui.js";

let trovati: Trovato[];
try {
  trovati = controllaEdizione(resolve(process.cwd()));
} catch (e) {
  console.log(`Non riesco a controllare: ${e instanceof Error ? e.message : String(e)}`);
  process.exit(2);
}

const perFile = new Map<string, Trovato[]>();
for (const t of trovati) perFile.set(t.file, [...(perFile.get(t.file) ?? []), t]);
for (const [file, righe] of perFile) {
  console.log(file);
  for (const t of righe) console.log(`  ${gravita(t.tipo) === "errore" ? "✗" : "!"} ${dettaglioResiduo(t)}`);
}

const errori = trovati.filter((t) => gravita(t.tipo) === "errore").length;
const avvisi = trovati.length - errori;
if (!trovati.length) console.log("Nessun residuo: l'edizione è pronta.");
else console.log(`\n${errori} da sistemare${avvisi ? `, ${avvisi} avvisi` : ""}. Per una riga giusta così: scrivi «${MARCATORE}» in un commento (non nei file JSON).`);
process.exit(esito(trovati));
