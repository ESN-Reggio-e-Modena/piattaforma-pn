// Uso: npm run valida  (VALIDA_SENZA_RETE=1 per saltare il controllo dei link)
import "./lib/aiuto.mjs";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { chiaviNonUsate } from "./genera/testi.js";
import { valida } from "./lib/valida.js";

const cartella = fileURLToPath(new URL("../comunicazione/", import.meta.url));
const { errori, avvisi } = await valida(cartella, { rete: !process.env.VALIDA_SENZA_RETE });

const areaGenerata = fileURLToPath(new URL("../generato/contenuti/area.yaml", import.meta.url));
if (existsSync(areaGenerata)) {
  const testi = parse(readFileSync(areaGenerata, "utf8")) as Record<string, unknown>;
  const cartelle = [
    fileURLToPath(new URL("../app/src/", import.meta.url)),
    fileURLToPath(new URL("../moduli/", import.meta.url)),
  ];
  const sorgenti = cartelle.flatMap((cartella) =>
    readdirSync(cartella, { recursive: true, encoding: "utf8" })
      .filter((f) => /\.(ts|astro|js)$/.test(f))
      .map((f) => readFileSync(join(cartella, f), "utf8")),
  );
  avvisi.push(...chiaviNonUsate(testi, sorgenti).map((k) => `area.yaml: la chiave '${k}' non è usata`));
}

for (const a of avvisi) console.log(`Avviso: ${a}`);
for (const e of errori) console.log(`Errore: ${e}`);
console.log(errori.length ? `\n${errori.length} errori: non si pubblica nulla.` : "\nContenuti validi.");
process.exit(errori.length ? 1 : 0);
