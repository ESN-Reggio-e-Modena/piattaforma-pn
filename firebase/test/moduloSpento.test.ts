// La prova che «modulo spento = tutto chiuso»: le regole composte con zero frammenti
// non aprono la collezione del modulo di prova.
import { readFileSync } from "node:fs";
import {
  assertFails,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { afterAll, beforeAll, describe, it } from "vitest";
import { componiRegole } from "../../strumenti/genera/regole";

let env: RulesTestEnvironment;

beforeAll(async () => {
  const sorgente = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
  env = await initializeTestEnvironment({
    projectId: "demo-pn-spento",
    firestore: { rules: componiRegole(sorgente, []), host: "127.0.0.1", port: 8080 },
  });
});
afterAll(async () => env.cleanup());

describe("modulo spento", () => {
  it("un modulo spento non lascia aperta la sua collezione", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), "prova/p1"), { x: 1 });
    });
    const db = env.authenticatedContext("anna", { iscritto: true, consenso: true }).firestore();
    await assertFails(getDoc(doc(db, "prova/p1")));
  });
});
