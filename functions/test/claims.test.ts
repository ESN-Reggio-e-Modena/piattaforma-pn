import { beforeEach, describe, expect, it } from "vitest";
import { auth } from "../src/lib/admin.js";
import { aggiornaClaims } from "../src/lib/claims.js";
import { richiediIscritto, richiediRuolo } from "../src/lib/permessi.js";

const UID = "utente-claims";

describe("aggiornaClaims", () => {
  beforeEach(async () => {
    await auth.deleteUser(UID).catch(() => {});
    await auth.createUser({ uid: UID, email: "claims@example.com" });
  });

  it("unisce i claim invece di sostituirli", async () => {
    await aggiornaClaims(UID, { gruppo: "oc" });
    await aggiornaClaims(UID, { consenso: true });
    expect((await auth.getUser(UID)).customClaims).toEqual({ gruppo: "oc", consenso: true });
  });

  it("toglie una chiave con null", async () => {
    await aggiornaClaims(UID, { gruppo: "oc", consenso: true });
    const risultato = await aggiornaClaims(UID, { consenso: null });
    expect(risultato).toEqual({ gruppo: "oc" });
    expect((await auth.getUser(UID)).customClaims).toEqual({ gruppo: "oc" });
  });
});

const req = (token: Record<string, unknown> | null) =>
  ({ auth: token ? { uid: "x", token } : undefined }) as never;

describe("permessi", () => {
  it("richiediRuolo accetta il ruolo giusto e sempre dev", () => {
    expect(() => richiediRuolo(req({ iscrizioni: true }), "iscrizioni")).not.toThrow();
    expect(() => richiediRuolo(req({ dev: true }), "iscrizioni")).not.toThrow();
  });
  it("richiediRuolo rifiuta chi non ha il ruolo o non è loggato", () => {
    expect(() => richiediRuolo(req({ comunicazione: true }), "iscrizioni")).toThrow("Non hai i permessi per questa operazione.");
    expect(() => richiediRuolo(req(null), "iscrizioni")).toThrow();
  });
  it("richiediIscritto vuole il claim iscritto", () => {
    expect(() => richiediIscritto(req({ iscritto: true }))).not.toThrow();
    expect(() => richiediIscritto(req({}))).toThrow();
  });
});
