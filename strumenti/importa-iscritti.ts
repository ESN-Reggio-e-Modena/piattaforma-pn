// Import degli iscritti a mano, dal terminale degli informatici (dal 24/11 non più dal pannello /admin).
//
//   npx tsx strumenti/importa-iscritti.ts --progetto prod --file lista.xlsx              → solo anteprima, non scrive nulla
//   npx tsx strumenti/importa-iscritti.ts --progetto prod --file lista.xlsx --conferma   → scrive account, claim e partecipanti
//
// Se il file toglie più del 10% degli iscritti serve anche --conferma-rimozioni (R8).
// Il file resta sul computer di chi importa: non va mai nella repo (regola 2 di CLAUDE.md).
// Credenziali: `gcloud auth application-default login` con un account che ha accesso al progetto indicato in edizione/firebase.yaml.
import "./lib/aiuto.mjs";
import { readFileSync } from "node:fs";
import { userInfo } from "node:os";
import { basename } from "node:path";
import { argomento, preparaProgetto } from "./lib/progetto.js";

const progetto = preparaProgetto();
const file = argomento("file");
if (!file) throw new Error("Indica --file con il percorso dell'Excel");
const conferma = process.argv.includes("--conferma");
const confermaRimozioni = process.argv.includes("--conferma-rimozioni");

const { analizzaContenuto } = await import("../functions/src/lib/analisiImport.js");
const a = await analizzaContenuto(readFileSync(file));
const { nuovi, modificati, rimossi } = a.differenze;

const perGruppo = (righe: { gruppo: string }[]) =>
  Object.entries(righe.reduce<Record<string, number>>((m, r) => ({ ...m, [r.gruppo]: (m[r.gruppo] ?? 0) + 1 }), {}))
    .map(([g, n]) => `${g} ${n}`).join(", ") || "—";

console.log(`\nProgetto: ${progetto}${process.env.FIRESTORE_EMULATOR_HOST ? " (EMULATORE)" : " (DATI VERI)"}   File: ${basename(file)}`);
console.log(`Righe valide: ${a.righe.length} (${perGruppo(a.righe)})   Iscritti attivi adesso: ${a.attivi}`);
console.log(`Nuovi: ${nuovi.length}   Modificati: ${modificati.length}   Tolti dalla lista (verranno disattivati): ${rimossi.length}`);
const campi = modificati.flatMap((m) => m.campi);
if (campi.length) console.log(`Campi modificati: ${[...new Set(campi)].map((c) => `${c} ${campi.filter((x) => x === c).length}`).join(", ")}`);
const senzaCategoria = a.righe.filter((r) => !r.categoria).length;
if (senzaCategoria) console.log(`Attenzione: ${senzaCategoria} righe senza categoria finiscono nel gruppo "partecipante".`);
if (a.errori.length) {
  console.log(`\nErrori da correggere nell'Excel (${a.errori.length}):`);
  for (const e of a.errori) console.log(`  riga ${e.riga}: ${e.messaggio}`);
}
if (rimossi.length) console.log(`\nVerranno disattivati: ${rimossi.length} account (email non stampate: controllale nel file).`);
if (a.richiedeConferma) console.log("\nIl file toglie più del 10% degli iscritti: per procedere serve anche --conferma-rimozioni.");

if (!conferma) {
  console.log("\nSolo anteprima: nulla è stato scritto. Rilancia con --conferma per importare.\n");
  process.exit(0);
}
if (a.errori.length) { console.log("\nImport annullato: correggi gli errori.\n"); process.exit(1); }

const { applicaImport } = await import("../functions/src/confermaImport.js");
const esito = await applicaImport(a, { confermaRimozioni, file: basename(file), autore: `terminale:${userInfo().username}` });
console.log(`\nFatto: ${esito.creati} nuovi, ${esito.aggiornati} aggiornati, ${esito.disabilitati} disattivati, ${esito.riabilitati} riattivati, ${esito.emailLiberate.length} email liberate.`);
console.log("Nessuna email è partita: gli inviti al primo accesso sono un passo a parte.\n");
