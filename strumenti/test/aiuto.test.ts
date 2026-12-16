import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Ogni comando di strumenti/ risponde a --help con il suo commento di testa, senza toccare Firebase né chiedere --progetto.
const cartella = fileURLToPath(new URL("../", import.meta.url));
const comandi = readdirSync(cartella).filter((f) => /\.(ts|mjs)$/.test(f) && !f.startsWith("vitest") && f !== "installa-hook.mjs").concat(["flusso/pn.mjs"]);

describe("--help dei comandi", () => {
  it.each(comandi)("%s stampa l'aiuto ed esce con 0", (file) => {
    const r = spawnSync(process.execPath, ["--import", "tsx", file, "--help"], { cwd: cartella, encoding: "utf8", timeout: 60_000 });
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout.trim().length).toBeGreaterThan(20);
  });
});
