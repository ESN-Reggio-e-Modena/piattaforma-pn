// Prepara la lista unica per l'import a partire dal «Riassunto ISCRIZIONI» (più, facoltativo, la lista di OC e Staff).
//
//   npx tsx strumenti/converti-riassunto.ts --file riassunto.xlsx [--aggiungi oc-staff.xlsx] --uscita lista.xlsx
//
// Tutti i file stanno FUORI dalla repo (dati personali). L'uscita ha le colonne che legge importa-iscritti.ts:
// Email, Nome, Cognome, Sezione, Categoria, Intolleranze, Pre, Post, Pack (solo Fee Feste).
import "./lib/aiuto.mjs";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import readXlsxFile from "read-excel-file/node";
import writeXlsxFile from "write-excel-file/node";
import { argomento } from "./lib/progetto.js";
import { convertiRiassunto, doppioni, leggiListaPiatta, unisci, type Foglio } from "./lib/convertiRiassunto.js";

const file = argomento("file"), uscita = argomento("uscita"), aggiungi = argomento("aggiungi");
if (!file || !uscita) throw new Error("Indica --file (Riassunto ISCRIZIONI .xlsx) e --uscita (file da creare)");
if (resolve(uscita).startsWith(resolve(import.meta.dirname, ".."))) throw new Error("L'uscita contiene dati personali: mettila fuori dalla repo");

const fogli = (await readXlsxFile(readFileSync(file))) as unknown as Foglio[];
const convertito = convertiRiassunto(fogli);
let righe = convertito.righe;
const avvisi = [...convertito.avvisi];
if (aggiungi) {
  const u = unisci(righe, leggiListaPiatta(((await readXlsxFile(readFileSync(aggiungi))) as unknown as Foglio[])[0]));
  righe = u.righe; avvisi.push(...u.avvisi);
}
avvisi.push(...doppioni(righe));

const conta = (k: "categoria") => Object.entries(righe.reduce<Record<string, number>>((m, r) => ({ ...m, [r[k] || "(vuota)"]: (m[r[k] || "(vuota)"] ?? 0) + 1 }), {}));
console.log(`Righe: ${righe.length}`);
for (const [k, n] of conta("categoria")) console.log(`  ${k}: ${n}`);
console.log(`Con intolleranze: ${righe.filter((r) => r.intolleranze).length}   Con Pre: ${righe.filter((r) => r.pre).length}   Con Post: ${righe.filter((r) => r.post).length}   Con Pack: ${righe.filter((r) => r.pack).length}`);
if (avvisi.length) { console.log(`\nAvvisi (${avvisi.length}):`); for (const a of avvisi) console.log(`  ${a}`); }

const intestazione = ["Email", "Nome", "Cognome", "Sezione", "Categoria", "Intolleranze", "Pre", "Post", "Pack"];
const dati = [intestazione, ...righe.map((r) => [r.email, r.nome, r.cognome, r.sezione, r.categoria, r.intolleranze, r.pre, r.post, r.pack])]
  .map((r) => r.map((v) => ({ value: v })));
writeFileSync(uscita, Buffer.from(await writeXlsxFile(dati as never).toBuffer()), { mode: 0o600 });
console.log(`\nScritto ${uscita}. Prossimo passo: npx tsx strumenti/importa-iscritti.ts --progetto prod --file "${uscita}"`);
