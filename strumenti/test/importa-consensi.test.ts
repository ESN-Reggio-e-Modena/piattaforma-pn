import writeXlsxFile from "write-excel-file/node";
import { beforeEach, describe, expect, it } from "vitest";
import { auth, db } from "../../functions/src/lib/admin.js";
import { uidDa } from "../../functions/src/lib/uid.js";
import { dataRoma, importaConsensi } from "../lib/importaConsensi.js";

const excel = async (righe: string[][]) =>
  Buffer.from(await writeXlsxFile(righe.map((r) => r.map((value) => ({ value })))).toBuffer());

const TESTA = ["email", "nome", "cognome", "sezione", "categoria", "intolleranze", "informativa privacy", "liberatoria immagini", "data consenso"];

describe("importaConsensi", () => {
  beforeEach(async () => {
    await fetch(`http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/demo-pn/databases/(default)/documents`, { method: "DELETE" });
    await fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/emulator/v1/projects/demo-pn/accounts`, { method: "DELETE" });
    for (const e of ["a@example.com", "b@example.com", "c@example.com"]) {
      await auth.createUser({ uid: uidDa(e), email: e });
      await auth.setCustomUserClaims(uidDa(e), { iscritto: true, gruppo: "partecipante" });
    }
  });

  it("importa solo chi aveva accettato, con la data originale, e imposta il claim", async () => {
    const file = await excel([TESTA,
      ["a@example.com", "A", "", "", "", "", "Sì", "No", "20/11/2026, 10:30:00"],
      ["b@example.com", "B", "", "", "", "", "Sì", "Sì", "21/11/2026, 18:05:12"],
      ["c@example.com", "C", "", "", "", "", "non ancora", "non ancora", ""],
      ["zz@example.com", "Z", "", "", "", "", "Sì", "No", "22/11/2026, 09:00:00"],
      [], ["Totale iscritti: 4", "", "", "", "", "", "", "", ""]]);
    const r = await importaConsensi(file);
    expect(r).toEqual({ righe: 4, importati: 2, nonTrovati: ["zz@example.com"] });
    const a = (await db.doc(`consensi/${uidDa("a@example.com")}`).get()).data();
    expect(a).toMatchObject({ privacy: true, immagini: false, origine: "sito-precedente" });
    expect(a?.data.toDate().toISOString()).toBe("2026-11-20T09:30:00.000Z");
    expect((await auth.getUser(uidDa("b@example.com"))).customClaims).toEqual({ iscritto: true, gruppo: "partecipante", consenso: true });
    expect((await db.doc(`consensi/${uidDa("c@example.com")}`).get()).exists).toBe(false);
  });

  it("converte l'ora di Roma anche d'estate", () => {
    expect(dataRoma("01/07/2026, 12:00:00")?.toISOString()).toBe("2026-07-01T10:00:00.000Z");
    expect(dataRoma("")).toBeNull();
  });
});
