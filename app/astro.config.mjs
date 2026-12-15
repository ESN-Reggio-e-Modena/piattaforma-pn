import { readFileSync } from "node:fs";
import { defineConfig } from "astro/config";
import { parse } from "yaml";

// Sito statico per Firebase Hosting (R14: niente adattatori server).
const edizione = parse(readFileSync(new URL("../edizione/edizione.yaml", import.meta.url), "utf8"));
export default defineConfig({
  output: "static",
  site: `https://${edizione.dominio}`,
  build: { format: "file" },
  trailingSlash: "never",
  // il motore del gioco è un pezzo unico di ~650 KB (233 KB compressi) di proposito: si scarica solo aprendo il gioco
  vite: { build: { chunkSizeWarningLimit: 700 } },
});
