// Aggiunge (o aggiorna) persone alla lista iscritti SENZA toglierne nessuna: a differenza di importa-iscritti.ts
// non disattiva chi manca dal file. Serve per OC, Staff e arrivi dell'ultimo minuto, con un Excel di sole poche righe.
//
//   npx tsx strumenti/aggiungi-iscritti.ts --progetto prod --file oc-staff.xlsx              → solo anteprima
//   npx tsx strumenti/aggiungi-iscritti.ts --progetto prod --file oc-staff.xlsx --conferma   → scrive account e claim
//
// Le righe senza email valida vengono saltate e stampate: si aggiungono dopo. Il file non va mai nella repo (regola 2).
import "./lib/aiuto.mjs";
import { readFileSync } from "node:fs";
import { userInfo } from "node:os";
import { basename } from "node:path";
import { argomento, preparaProgetto } from "./lib/progetto.js";

const progetto = preparaProgetto();
const file = argomento("file");
if (!file) throw new Error("Indica --file con il percorso dell'Excel");
const conferma = process.argv.includes("--conferma");

const { analizzaContenuto } = await import("../functions/src/lib/analisiImport.js");
const a = await analizzaContenuto(readFileSync(file));
const { nuovi, modificati } = a.differenze;

console.log(`\nProgetto: ${progetto}${process.env.FIRESTORE_EMULATOR_HOST ? " (EMULATORE)" : " (DATI VERI)"}   File: ${basename(file)}`);
console.log(`Righe valide: ${a.righe.length}   Nuovi: ${nuovi.length}   Già presenti e modificati: ${modificati.length}   Nessuno verrà disattivato.`);
if (a.errori.length) {
  console.log(`\nRighe saltate (${a.errori.length}):`);
  for (const e of a.errori) console.log(`  riga ${e.riga}: ${e.messaggio}`);
}
if (!conferma) { console.log("\nSolo anteprima: nulla è stato scritto. Rilancia con --conferma.\n"); process.exit(0); }

const { applicaImport } = await import("../functions/src/confermaImport.js");
const senzaErrori = { ...a, errori: [], richiedeConferma: false, differenze: { nuovi, modificati, rimossi: [] } };
const esito = await applicaImport(senzaErrori, { confermaRimozioni: false, file: `aggiunta:${basename(file)}`, autore: `terminale:${userInfo().username}` });
console.log(`\nFatto: ${esito.creati} nuovi, ${esito.aggiornati} aggiornati, ${esito.riabilitati} riattivati.\n`);
