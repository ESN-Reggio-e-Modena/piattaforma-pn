import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-pn",
    firestore: {
      rules: readFileSync(new URL("../../../generato/firestore.rules", import.meta.url), "utf8"),
      host: "127.0.0.1",
      port: 8080,
    },
  });
});
afterAll(async () => env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), "prova/p1"), { x: 1 });
  });
});

describe("regole del modulo prova", () => {
  it("un iscritto con consenso legge", async () => {
    const db = env.authenticatedContext("anna", { iscritto: true, consenso: true }).firestore();
    await assertSucceeds(getDoc(doc(db, "prova/p1")));
  });

  it("un anonimo non legge", async () => {
    const db = env.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(db, "prova/p1")));
  });

  it("nessuno scrive", async () => {
    const db = env.authenticatedContext("anna", { iscritto: true, consenso: true }).firestore();
    await assertFails(setDoc(doc(db, "prova/p2"), { x: 1 }));
  });
});
