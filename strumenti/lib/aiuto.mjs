// Aiuto di ogni comando: con --help (o -h, --aiuto) stampa il commento di testa dello script (a cosa serve e come si usa)
// ed esce SENZA fare altro (niente Firebase, niente file letti o scritti). Si usa con `import "./lib/aiuto.mjs"` come prima riga.
import { readFileSync } from "node:fs";

if (process.argv.slice(2).some((a) => a === "--help" || a === "-h" || a === "--aiuto")) {
  const riga = (r) => r.replace(/^\/\/ ?/, "");
  const testa = [];
  try {
    for (const r of readFileSync(process.argv[1], "utf8").split("\n")) {
      if (r.startsWith("#!")) continue;
      if (!r.startsWith("//")) break;
      testa.push(riga(r));
    }
  } catch { /* script non leggibile: resta solo l'avviso sotto */ }
  console.log(testa.length ? testa.join("\n") : "Nessuna descrizione: guarda il commento in cima al file.");
  process.exit(0);
}
