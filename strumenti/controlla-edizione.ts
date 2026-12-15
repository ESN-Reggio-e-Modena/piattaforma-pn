// Uso: npm run controlla-edizione
// Cerca i residui di un'altra edizione (valori d'esempio, segnaposto, nomi e link del 2026, telefoni ed email
// personali) in edizione/, nei contenuti, nel codice dell'app e nei moduli accesi. Non scrive nulla e non blocca
// mai: è un avviso. Esce con 2 solo se non riesce a leggere i file di configurazione.
// Per una riga che è giusta così, scrivi in un commento: controlla-edizione: ok
import "./lib/aiuto.mjs";
import { resolve } from "node:path";
import { controllaEdizione, dettaglioResiduo, MARCATORE, type Trovato } from "./lib/residui.js";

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
  for (const t of righe) console.log(`  ! ${dettaglioResiduo(t)}`);
}

if (!trovati.length) console.log("Nessun residuo: l'edizione è pronta.");
else console.log(`\nAvviso: ${trovati.length} cose da guardare prima di pubblicare. Per una riga giusta così: scrivi «${MARCATORE}» in un commento (non nei file JSON).`);
