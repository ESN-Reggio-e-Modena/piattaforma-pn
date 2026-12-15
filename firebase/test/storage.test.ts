// Test delle regole Storage (R3, R7): solo iscritti con consenso, badge solo al proprietario.
import { readFileSync } from "node:fs";
import {
  assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { getBytes, ref, uploadBytes } from "firebase/storage";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

let env: RulesTestEnvironment;
const ISCRITTO = { iscritto: true, consenso: true };
const MB = 1024 * 1024;

const st = (uid: string | null, token: Record<string, unknown> = {}) =>
  uid ? env.authenticatedContext(uid, token).storage() : env.unauthenticatedContext().storage();

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-pn",
    storage: { rules: readFileSync(new URL("../../generato/storage.rules", import.meta.url), "utf8"), host: "127.0.0.1", port: 9199 },
  });
});
afterAll(async () => env.cleanup());

beforeEach(async () => {
  await env.clearStorage();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const s = ctx.storage();
    for (const p of ["badge/anna/fronte.webp", "badge/oc1/fronte.webp", "badge/retro-blu.webp", "materiali/survival-guide.pdf"]) {
      await uploadBytes(ref(s, p), new Uint8Array([1, 2, 3]));
    }
  });
});

const anna = () => st("anna", { ...ISCRITTO, gruppo: "partecipante" });
const bea = () => st("bea", { iscritto: true });
const estraneo = () => st("estraneo");
const com = () => st("com", { comunicazione: true });
const isc = () => st("isc", { iscrizioni: true });

describe("badge", () => {
  it("il partecipante legge solo il proprio", async () => {
    await assertSucceeds(getBytes(ref(anna(), "badge/anna/fronte.webp")));
    await assertFails(getBytes(ref(anna(), "badge/oc1/fronte.webp")));
    await assertFails(getBytes(ref(bea(), "badge/bea/fronte.webp")));
  });
  it("il retro comune lo legge chi ha accesso all'area, non un estraneo", async () => {
    await assertSucceeds(getBytes(ref(anna(), "badge/retro-blu.webp")));
    await assertFails(getBytes(ref(estraneo(), "badge/retro-blu.webp")));
    await assertFails(uploadBytes(ref(com(), "badge/retro-blu.webp"), new Uint8Array(10), { contentType: "image/webp" }));
  });
  it("nessuno scrive direttamente in badge/", async () => {
    await assertFails(uploadBytes(ref(com(), "badge/anna/fronte.webp"), new Uint8Array(10), { contentType: "image/webp" }));
  });
});

describe("materiali", () => {
  it("non li legge chi non è iscritto o non ha il consenso", async () => {
    await assertSucceeds(getBytes(ref(anna(), "materiali/survival-guide.pdf")));
    await assertFails(getBytes(ref(estraneo(), "materiali/survival-guide.pdf")));
    await assertFails(getBytes(ref(bea(), "materiali/survival-guide.pdf")));
  });
  it("i ticket pasti sono cartacei: non c'è più una cartella ticket/ né per leggere né per scrivere", async () => {
    await assertFails(getBytes(ref(anna(), "ticket/vegan.webp")));
    await assertFails(uploadBytes(ref(com(), "ticket/gluten-free.webp"), new Uint8Array(10), { contentType: "image/webp" }));
  });
  it("nessuno carica materiali dal client", async () => {
    await assertFails(uploadBytes(ref(com(), "materiali/x.pdf"), new Uint8Array(10), { contentType: "application/pdf" }));
  });
});

describe("badge-in-arrivo (tolto)", () => {
  it("nessuno carica più file in blocco: la cartella è chiusa anche a comunicazione", async () => {
    await assertFails(uploadBytes(ref(com(), "badge-in-arrivo/a@example.com__fronte.png"), new Uint8Array(MB), { contentType: "image/png" }));
  });
});

describe("import", () => {
  it("solo il ruolo iscrizioni carica la lista", async () => {
    await assertSucceeds(uploadBytes(ref(isc(), "import/123.xlsx"), new Uint8Array(10)));
    await assertFails(uploadBytes(ref(anna(), "import/123.xlsx"), new Uint8Array(10)));
    await assertFails(getBytes(ref(isc(), "import/123.xlsx")));
  });
});
