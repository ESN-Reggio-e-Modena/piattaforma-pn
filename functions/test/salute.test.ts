import { describe, expect, it } from "vitest";
import { db } from "../src/lib/admin.js";

describe("emulatore Firestore", () => {
  it("scrive e rilegge un documento", async () => {
    await db.doc("prova/salute").set({ ok: true });
    const letto = await db.doc("prova/salute").get();
    expect(letto.data()).toEqual({ ok: true });
  });
});
