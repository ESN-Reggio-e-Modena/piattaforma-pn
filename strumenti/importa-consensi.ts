// Uso: npx tsx strumenti/importa-consensi.ts --progetto prod --file iscritti-consensi-AAAAMMGGhhmm.xlsx
// Il giorno del cutover porta i consensi del vecchio sito in consensi/{uid}, con la data originale.
import "./lib/aiuto.mjs";
import { readFileSync } from "node:fs";
import { argomento, preparaProgetto } from "./lib/progetto.js";

const progetto = preparaProgetto();
const file = argomento("file");
if (!file) throw new Error("Indica --file");
const { importaConsensi } = await import("./lib/importaConsensi.js");
const r = await importaConsensi(readFileSync(file));
console.log(`${progetto}: righe ${r.righe}, consensi importati ${r.importati}, email non trovate ${r.nonTrovati.length}`);
if (r.nonTrovati.length) console.log(r.nonTrovati.join("\n"));
