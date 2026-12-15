import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { componiFirebase, scriviFirebase } from "../../genera/firebase.js";
import { leggiManifesto } from "../../genera/manifesto.js";
import { creaRadiceFinta, scriviManifesto } from "./fixture.js";

const prova = (radice: string) => leggiManifesto(join(radice, "moduli", "prova"));

describe("configurazione Firebase composta", () => {
  it("aggiunge header e indici del modulo e tiene quelli del nucleo", () => {
    const radice = creaRadiceFinta();
    const config = componiFirebase({ radice, moduli: [prova(radice)], edizione: { progetto: "demo-pn" } });
    const hosting = config.firebase.hosting as { headers: { source?: string }[] };
    expect(hosting.headers.some((h) => h.source === "/prova")).toBe(true);
    expect(config.indici.indexes).toEqual(
      expect.arrayContaining([expect.objectContaining({ collectionGroup: "avvisi" }), expect.objectContaining({ collectionGroup: "prova" })]),
    );
    expect(config.firebaserc).toEqual({ projects: { default: "demo-pn" } });
    expect((config.firebase.firestore as { rules: string }).rules).toBe("generato/firestore.rules");
    expect((config.firebase.functions as { source: string }[])[0].source).toBe("generato/functions");
  });

  it("non duplica un indice gia presente", () => {
    const radice = creaRadiceFinta();
    scriviManifesto(
      radice,
      "doppia",
      "id: doppia\nnome: Doppia\ndescrizione: Doppia.\ncategoria: generico\nindici:\n  - collectionGroup: prova\n  - collectionGroup: prova\n",
    );
    const config = componiFirebase({
      radice,
      moduli: [prova(radice), leggiManifesto(join(radice, "moduli", "doppia"))],
      edizione: { progetto: "demo-pn" },
    });
    expect(config.indici.indexes.filter((i) => (i as { collectionGroup?: string }).collectionGroup === "prova")).toHaveLength(1);
  });

  it("scrive firebase.json, indici e .firebaserc", () => {
    const radice = creaRadiceFinta();
    const uscita = join(radice, "generato");
    const config = componiFirebase({ radice, moduli: [prova(radice)], edizione: { progetto: "demo-pn" } });
    scriviFirebase({ config, uscita });
    expect(existsSync(join(uscita, "firebase.json"))).toBe(true);
    expect(existsSync(join(uscita, "firestore.indexes.json"))).toBe(true);
    expect(JSON.parse(readFileSync(join(uscita, ".firebaserc"), "utf8"))).toEqual({ projects: { default: "demo-pn" } });
  });
});
