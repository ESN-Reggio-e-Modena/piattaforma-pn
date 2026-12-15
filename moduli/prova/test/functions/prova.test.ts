import { HttpsError } from "firebase-functions/v2/https";
import { describe, expect, it } from "vitest";
import { provaCiaoGestore } from "../../../src/moduli/prova/index.js";

const richiesta = (token: Record<string, unknown>) => ({ auth: { token } }) as never;

describe("modulo prova", () => {
  it("risponde a un iscritto", () => {
    expect(provaCiaoGestore(richiesta({ iscritto: true }))).toEqual({
      ok: true,
      messaggio: "ciao dal modulo prova",
    });
  });

  it("rifiuta chi non è iscritto con permission-denied", () => {
    try {
      provaCiaoGestore(richiesta({}));
      expect.fail("doveva lanciare HttpsError");
    } catch (e) {
      expect(e).toBeInstanceOf(HttpsError);
      expect((e as HttpsError).code).toBe("permission-denied");
    }
  });
});
