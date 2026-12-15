// Copia immagini e font di comunicazione/ dentro app/public prima di dev e build
// (le cartelle di destinazione sono ignorate da git).
import "./lib/aiuto.mjs";
import { cpSync, rmSync } from "node:fs";

const radice = new URL("../", import.meta.url);
for (const [da, a] of [["comunicazione/immagini", "app/public/assets"], ["comunicazione/tema/font", "app/public/font"]]) {
  rmSync(new URL(a, radice), { recursive: true, force: true });
  cpSync(new URL(da, radice), new URL(a, radice), { recursive: true, filter: (p) => !p.endsWith(".gitkeep") });
}
