// Crea l'ambiente demo locale per gli emulatori, se manca. Non contiene segreti:
// la chiave web dell'emulatore è finta e la soglia è quella di prova.
import "./lib/aiuto.mjs";
import { existsSync, writeFileSync } from "node:fs";

const file = new URL("../functions/.env.demo-pn", import.meta.url);
if (!existsSync(file)) {
  writeFileSync(file, "REGISTRA_MIN_ISTANZE=0\nWEB_API_KEY=chiave-emulatore\n");
}
