import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { elencaModuli, testoModuli } from "../moduli.js";
import { creaRadiceFinta, scriviManifesto } from "./genera/fixture.js";

const scriviElenco = (radice: string, acceso: Record<string, boolean>) => {
  const righe = ["moduli:"];
  for (const [id, si] of Object.entries(acceso)) righe.push(`  ${id}:`, `    acceso: ${si}`);
  writeFileSync(join(radice, "edizione", "moduli.yaml"), righe.join("\n") + "\n");
};

describe("comando moduli", () => {
  it("elenca il modulo acceso con la sua categoria", () => {
    const radice = creaRadiceFinta();
    const voci = elencaModuli(radice);
    expect(voci).toEqual([{ id: "prova", categoria: "esempio-2026", acceso: true, richiede: [], richiedeGruppi: ["partecipante"] }]);
    expect(testoModuli(voci)).toContain("✓ prova (esempio-2026)");
    expect(testoModuli(voci)).toContain("Accesi: prova");
  });

  it("mostra un modulo spento e le dipendenze", () => {
    const radice = creaRadiceFinta({ moduli: [] });
    scriviManifesto(radice, "b", "id: b\nnome: B\ndescrizione: B.\ncategoria: generico\n");
    scriviManifesto(radice, "a", "id: a\nnome: A\ndescrizione: A.\ncategoria: generico\nrichiede: [b]\n");
    scriviElenco(radice, { a: true, b: false });
    const testo = testoModuli(elencaModuli(radice));
    expect(testo).toContain("✓ a (generico) — richiede: b");
    expect(testo).toContain("✗ b (generico)");
    expect(testo).toContain("Accesi: a");
  });

  it("senza moduli accesi dice nessuno", () => {
    const radice = creaRadiceFinta();
    scriviElenco(radice, { prova: false });
    expect(testoModuli(elencaModuli(radice))).toContain("Accesi: nessuno");
  });
});
