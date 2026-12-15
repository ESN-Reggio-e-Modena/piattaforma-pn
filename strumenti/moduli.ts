// Elenca i moduli del progetto, accesi e spenti, con dipendenze e gruppi richiesti.
import "./lib/aiuto.mjs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { trovaManifesti } from "./genera/manifesto.js";
import { leggiModuliAccesi } from "./genera/moduli.js";

export type VoceModulo = {
  id: string;
  categoria: string;
  acceso: boolean;
  richiede: string[];
  richiedeGruppi: string[];
};

export const elencaModuli = (radice: string): VoceModulo[] => {
  const accesi = new Set(leggiModuliAccesi(join(radice, "edizione", "moduli.yaml")));
  return trovaManifesti(radice)
    .map((m) => ({
      id: m.id,
      categoria: m.categoria,
      acceso: accesi.has(m.id),
      richiede: m.richiede,
      richiedeGruppi: m.richiedeGruppi,
    }))
    .sort((a, b) => a.id.localeCompare(b.id));
};

export const testoModuli = (voci: VoceModulo[]): string => {
  const righe = voci.map((v) => {
    const extra: string[] = [];
    if (v.richiede.length) extra.push(`richiede: ${v.richiede.join(", ")}`);
    if (v.richiedeGruppi.length) extra.push(`gruppi: ${v.richiedeGruppi.join(", ")}`);
    return `${v.acceso ? "✓" : "✗"} ${v.id} (${v.categoria})${extra.length ? " — " + extra.join("; ") : ""}`;
  });
  const accesi = voci.filter((v) => v.acceso).map((v) => v.id);
  righe.push("", `Accesi: ${accesi.length ? accesi.join(", ") : "nessuno"}`);
  return righe.join("\n");
};

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(testoModuli(elencaModuli(resolve(process.cwd()))));
}
