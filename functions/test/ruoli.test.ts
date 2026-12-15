// Scheda «Ruoli» del pannello: impostaRuoli ed elencoRuoli per organizzatore e dev.
import { beforeEach, describe, expect, it } from "vitest";
import { elencoRuoliGestore, impostaRuoliGestore } from "../src/impostaRuoli.js";
import { auth, db } from "../src/lib/admin.js";
import { uidDa } from "../src/lib/uid.js";
import { pulisci, richiesta } from "./aiuti/emulatori.js";

const iscrivi = async (email: string, nome = "Nome", cognome = "Cognome", gruppo = "oc") => {
  const uid = uidDa(email);
  await auth.createUser({ uid, email });
  await db.doc(`partecipanti/${uid}`).set({ email, nome, cognome, gruppo, attivo: true });
  return uid;
};

describe("impostaRuoli dalla scheda Ruoli", () => {
  beforeEach(pulisci);

  it("un organizzatore dà e toglie ruoli a un iscritto", async () => {
    const uid = await iscrivi("staff@example.com");
    await impostaRuoliGestore(richiesta({ organizzatore: true }, { email: "staff@example.com", ruoli: { iscrizioni: true, comunicazione: true } }));
    expect((await auth.getUser(uid)).customClaims).toEqual({ iscrizioni: true, comunicazione: true });
    await impostaRuoliGestore(richiesta({ organizzatore: true }, { email: "staff@example.com", ruoli: { iscrizioni: false, comunicazione: true } }));
    expect((await auth.getUser(uid)).customClaims).toEqual({ comunicazione: true });
  });

  it("un organizzatore non può dare né togliere dev", async () => {
    await iscrivi("staff@example.com");
    await expect(impostaRuoliGestore(richiesta({ organizzatore: true }, { email: "staff@example.com", ruoli: { dev: true } }))).rejects.toThrow(/solo un dev/);
    await expect(impostaRuoliGestore(richiesta({ organizzatore: true }, { email: "staff@example.com", ruoli: { dev: false } }))).rejects.toThrow(/solo un dev/);
  });

  it("un organizzatore non crea account: l'email deve essere tra gli iscritti", async () => {
    await expect(impostaRuoliGestore(richiesta({ organizzatore: true }, { email: "sconosciuto@example.com", ruoli: { comunicazione: true } }))).rejects.toThrow(/iscritti/);
    await expect(auth.getUser(uidDa("sconosciuto@example.com"))).rejects.toBeTruthy();
  });

  it("a un partecipante un organizzatore non dà ruoli nuovi, ma può togliere quelli che ha", async () => {
    const uid = await iscrivi("delegato@example.com", "Dario", "Delegato", "partecipante");
    await expect(impostaRuoliGestore(richiesta({ organizzatore: true }, { email: "delegato@example.com", ruoli: { comunicazione: true } }))).rejects.toThrow(/OC e Staff/);
    await auth.setCustomUserClaims(uid, { iscritto: true, comunicazione: true });
    await impostaRuoliGestore(richiesta({ organizzatore: true }, { email: "delegato@example.com", ruoli: { comunicazione: false } }));
    expect((await auth.getUser(uid)).customClaims).toEqual({ iscritto: true });
  });

  it("un dev dà anche il ruolo dev", async () => {
    const uid = await iscrivi("staff@example.com");
    await impostaRuoliGestore(richiesta({ dev: true }, { email: "staff@example.com", ruoli: { dev: true } }));
    expect((await auth.getUser(uid)).customClaims).toEqual({ dev: true });
  });

  it("gli altri ruoli (comunicazione e iscrizioni) non possono", async () => {
    await iscrivi("staff@example.com");
    for (const r of ["comunicazione", "iscrizioni"]) {
      await expect(impostaRuoliGestore(richiesta({ [r]: true }, { email: "staff@example.com", ruoli: { comunicazione: true } }))).rejects.toThrow(/permessi/);
    }
  });
});

describe("elencoRuoli", () => {
  beforeEach(pulisci);

  it("elenca chi ha un ruolo (con nome e gruppo) e, tra gli iscritti, solo OC e Staff; dice se chi chiede è dev", async () => {
    const uid = await iscrivi("staff@example.com", "Sara", "Staff");
    await iscrivi("senza@example.com");
    await iscrivi("delegato@example.com", "Dario", "Delegato", "partecipante");
    await auth.setCustomUserClaims(uid, { iscritto: true, comunicazione: true });
    const r = await elencoRuoliGestore(richiesta({ organizzatore: true }, {}));
    expect(r.conRuoli).toEqual([{ email: "staff@example.com", nome: "Sara Staff", gruppo: "oc", ruoli: ["comunicazione"] }]);
    expect(r.iscritti.map((p) => p.email).sort()).toEqual(["senza@example.com", "staff@example.com"]);
    expect(r.sonoDev).toBe(false);
  });

  it("chi non è organizzatore o dev non lo vede", async () => {
    await expect(elencoRuoliGestore(richiesta({ comunicazione: true }, {}))).rejects.toThrow(/permessi/);
  });
});
