import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/lib/admin.js", async () => {
  const { creaDbFinto } = await import("./aiuti/dbFinto.js");
  return { db: creaDbFinto() };
});

import { db } from "../src/lib/admin.js";
import { traduciAvvisoGestore } from "../src/avvisiTraduzione.js";

const finto = db as unknown as { archivio: Map<string, Record<string, unknown>> };

beforeEach(() => finto.archivio.clear());

describe("traduzione automatica degli avvisi", () => {
  it("salva il titolo e il testo inglesi nell'avviso", async () => {
    await db.doc("avvisi/a1").set({ titolo: { it: "Ciao", en: "Ciao" }, testo: { it: "Testo", en: "Testo" }, traduci: true });
    await traduciAvvisoGestore("a1", { titolo: { it: "Ciao" }, testo: { it: "Testo" }, traduci: true }, async () => ["Hello", "Text"]);
    expect(finto.archivio.get("avvisi/a1")).toMatchObject({
      titolo: { it: "Ciao", en: "Hello" },
      testo: { it: "Testo", en: "Text" },
      traduci: false,
    });
  });

  it("non traduce un avviso senza traduci", async () => {
    await db.doc("avvisi/a2").set({ titolo: { it: "Ciao", en: "Ciao" }, traduci: false });
    await traduciAvvisoGestore("a2", { titolo: { it: "Ciao" }, traduci: false }, async () => ["Hello", ""]);
    expect(finto.archivio.get("avvisi/a2")).toMatchObject({ titolo: { it: "Ciao", en: "Ciao" }, traduci: false });
  });

  it("se la traduzione fallisce l'italiano resta", async () => {
    await db.doc("avvisi/a3").set({ titolo: { it: "Ciao", en: "Ciao" }, traduci: true });
    await traduciAvvisoGestore("a3", { titolo: { it: "Ciao" }, traduci: true }, async () => { throw new Error("rete"); });
    expect(finto.archivio.get("avvisi/a3")).toMatchObject({ titolo: { it: "Ciao", en: "Ciao" }, traduci: true });
  });
});
