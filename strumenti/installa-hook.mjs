// Attiva i controlli automatici di Git (cartella .githooks). Parte da solo con `npm install`; si può rilanciare con `npm run configura`.
import "./lib/aiuto.mjs";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const radice = fileURLToPath(new URL("../", import.meta.url));
if (process.env.CI || !existsSync(`${radice}.git`)) process.exit(0);   // su GitHub Actions o senza Git non serve
const r = spawnSync("git", ["config", "core.hooksPath", ".githooks"], { cwd: radice });
if (r.status !== 0) { console.warn("Non sono riuscito ad attivare i controlli di Git (git config)."); process.exit(0); }
for (const f of readdirSync(`${radice}.githooks`)) { try { chmodSync(`${radice}.githooks/${f}`, 0o755); } catch { /* Windows */ } }
console.log("Controlli automatici di Git attivi (cartella .githooks).");
