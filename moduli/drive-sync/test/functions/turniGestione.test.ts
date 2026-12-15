import { beforeEach, describe, expect, it } from "vitest";
import { turniGestioneGestore } from "../../../src/moduli/drive-sync/turniGestione.js";
import { db } from "../../../src/lib/admin.js";
import { pulisci, richiesta } from "../../aiuti/emulatori.js";

const ORG = { iscritto: true, consenso: true, gruppo: "oc", organizzatore: true };
const chiama = (dati: Record<string, unknown>, token: Record<string, unknown> | null = ORG) =>
  turniGestioneGestore(richiesta(token, dati as never)) as Promise<Record<string, unknown>>;

describe("turniGestione", () => {
  beforeEach(async () => {
    await pulisci();
    await db.doc("partecipanti/u-anna").set({ nome: "Anna", cognome: "Bianchi", gruppo: "oc", attivo: true });
    await db.doc("partecipanti/u-luca").set({ nome: "Luca", cognome: "Rossi", gruppo: "oc", attivo: true });
    await db.doc("partecipanti/u-mia").set({ nome: "Mia", cognome: "Verdi", gruppo: "partecipante", attivo: true });
    await db.doc("partecipanti/u-ex").set({ nome: "Ex", cognome: "Staff", gruppo: "oc", attivo: false });
  });

  it("serve il ruolo organizzatore (comunicazione e OC semplici no)", async () => {
    await expect(chiama({ azione: "elenco" }, null)).rejects.toMatchObject({ code: "unauthenticated" });
    await expect(chiama({ azione: "elenco" }, { iscritto: true, gruppo: "oc" })).rejects.toMatchObject({ code: "permission-denied" });
    await expect(chiama({ azione: "elenco" }, { iscritto: true, comunicazione: true })).rejects.toMatchObject({ code: "permission-denied" });
  });

  it("elenca i turni e le persone OC/Staff attive; salva ed elimina non esistono più", async () => {
    await db.doc("turni/t1").set({ giorno: "2026-12-12", inizio: "21:00", fine: "23:00", attivita: "SAFE TEAM", persone: ["u-anna"], nomi: ["Anna Bianchi"], origine: "foglio" });
    const elenco = await chiama({ azione: "elenco" }) as { turni: { id: string }[]; persone: { nome: string }[] };
    expect(elenco.turni.map((t) => t.id)).toEqual(["t1"]);
    expect(elenco.persone.map((p) => p.nome)).toEqual(["Anna Bianchi", "Luca Rossi"]);   // solo OC/Staff attivi
    await expect(chiama({ azione: "salva", turno: {} })).rejects.toMatchObject({ code: "invalid-argument" });
    await expect(chiama({ azione: "elimina", id: "t1" })).rejects.toMatchObject({ code: "invalid-argument" });
    expect((await db.doc("turni/t1").get()).exists).toBe(true);
  });
});
