// Test delle Functions di Flappy Canary con un Firestore finto in memoria (non servono gli emulatori).
import type { CallableRequest } from "firebase-functions/v2/https";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../../src/lib/admin.js", async () => {
  const { creaDbFinto } = await import("../../aiuti/dbFinto.js");
  // Auth finto: ogni uid ha l'email `<uid>@example.com`
  const auth = { getUsers: async (ids: { uid: string }[]) => ({ users: ids.map(({ uid }) => ({ uid, email: `${uid}@example.com` })) }) };
  return { db: creaDbFinto(), auth };
});

import { db } from "../../../src/lib/admin.js";
import {
  assicuraImpostazioni, flappyGestioneGestore, rifaiClassificaSeServe, flappyIoGestore, flappyNomeGestore, flappyPartitaGestore, flappyPunteggioGestore,
  flappyConsensoGestore,
} from "../../../src/moduli/flappy/index.js";
import { tempoMinimo } from "../../../src/moduli/flappy/lib/flappyLogica.js";

const finto = db as unknown as { archivio: Map<string, Record<string, any>> }; // eslint-disable-line @typescript-eslint/no-explicit-any
const T0 = Date.UTC(2026, 11, 12, 10, 0, 0);

const req = <D,>(uid: string | null, token: Record<string, unknown>, data?: D): CallableRequest<D> =>
  ({ auth: uid ? { uid, token } : undefined, data: data as D }) as unknown as CallableRequest<D>;
const giocatore = (uid: string) => req(uid, { iscritto: true, consenso: true, gruppo: "partecipante", email: `${uid}@example.com` });
const conRuolo = (ruolo: string, data: Record<string, unknown>) => req("admin1", { iscritto: true, consenso: true, [ruolo]: true }, data);
const erroreDi = async (p: Promise<unknown>) => p.then(() => null, (e: { code: string; message: string }) => ({ code: e.code, message: e.message }));

/** Giocatore con nome, partita iniziata e punteggio salvato `secondi` dopo. */
const gioca = async (uid: string, colonne: number, secondi: number) => {
  vi.setSystemTime(T0);
  const { run } = await flappyPartitaGestore(giocatore(uid));
  vi.setSystemTime(T0 + secondi * 1000);
  return flappyPunteggioGestore(req(uid, giocatore(uid).auth!.token as Record<string, unknown>, { run, colonne }));
};
const lenta = (colonne: number) => Math.ceil(tempoMinimo(colonne)) + 8;       // tempo credibile per quelle colonne
const classifica = () => (finto.archivio.get("flappy/classifica")?.top ?? []) as { n: string; c: number }[];

beforeEach(() => { finto.archivio.clear(); vi.useFakeTimers(); vi.setSystemTime(T0); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("accesso", () => {
  it("serve l'account dell'area: iscritto e con consenso", async () => {
    expect(await erroreDi(flappyIoGestore(req(null, {})))).toMatchObject({ code: "unauthenticated" });
    expect(await erroreDi(flappyIoGestore(req("a", { iscritto: false })))).toMatchObject({ code: "permission-denied" });
    expect(await erroreDi(flappyIoGestore(req("a", { iscritto: true })))).toMatchObject({ code: "permission-denied", message: "consenso-mancante" });
    expect(await flappyIoGestore(giocatore("a"))).toMatchObject({ ok: true, senzaNome: true, nome: "" });
  });
});

describe("nomi", () => {
  it("si sceglie un nome, uguale per tutti i modi di scriverlo, e non lo si ruba", async () => {
    expect(await flappyNomeGestore(req("anna", giocatore("anna").auth!.token, { nome: "  anna " }))).toMatchObject({ nome: "ANNA", best: 0 });
    expect(await flappyIoGestore(giocatore("anna"))).toMatchObject({ nome: "ANNA", senzaNome: false });
    expect(await erroreDi(flappyNomeGestore(req("bea", giocatore("bea").auth!.token, { nome: "Anna." })))).toMatchObject({ code: "already-exists", message: "nome-preso" });
    expect(await erroreDi(flappyNomeGestore(req("bea", giocatore("bea").auth!.token, { nome: "ab" })))).toMatchObject({ message: "nome-non-valido" });
    expect(await erroreDi(flappyNomeGestore(req("bea", giocatore("bea").auth!.token, { nome: "MERDA" })))).toMatchObject({ message: "nome-vietato" });
  });
  it("cambiando nome il vecchio si libera e il record resta", async () => {
    await flappyNomeGestore(req("anna", giocatore("anna").auth!.token, { nome: "ANNA" }));
    await gioca("anna", 5, lenta(5));
    await flappyNomeGestore(req("anna", giocatore("anna").auth!.token, { nome: "ANNALISA" }));
    expect(classifica()).toEqual([{ n: "ANNALISA", c: 5, t: expect.any(Number) }]);
    expect(finto.archivio.has("flappyNomi/ANNA")).toBe(false);
    expect(await flappyNomeGestore(req("bea", giocatore("bea").auth!.token, { nome: "ANNA" }))).toMatchObject({ nome: "ANNA" });
  });
});

describe("partite e punteggi", () => {
  beforeEach(async () => { await flappyNomeGestore(req("anna", giocatore("anna").auth!.token, { nome: "ANNA" })); });

  it("un risultato credibile entra in classifica come record, una partita si salva una volta sola", async () => {
    vi.setSystemTime(T0);
    const { run } = await flappyPartitaGestore(giocatore("anna"));
    vi.setSystemTime(T0 + lenta(8) * 1000);
    const dati = req("anna", giocatore("anna").auth!.token, { run, colonne: 8 });
    expect(await flappyPunteggioGestore(dati)).toMatchObject({ ok: true, nuovoRecord: true, best: 8 });
    expect(classifica()).toMatchObject([{ n: "ANNA", c: 8 }]);
    expect(await erroreDi(flappyPunteggioGestore(dati))).toMatchObject({ code: "aborted", message: "partita-gia-salvata" });
  });
  it("una partita peggiore salva la partita ma non cambia il record", async () => {
    await gioca("anna", 8, lenta(8));
    expect(await gioca("anna", 3, lenta(3))).toMatchObject({ nuovoRecord: false, best: 8 });
    expect(finto.archivio.get("flappyGiocatori/anna")).toMatchObject({ best: 8, partite: 2 });
  });
  it("un risultato impossibile è rifiutato (e conta come scartato)", async () => {
    expect(await erroreDi(gioca("anna", 150, 4))).toMatchObject({ code: "out-of-range", message: "troppo-veloce" });
    expect(finto.archivio.get("flappyGiocatori/anna")).toMatchObject({ best: 0, rifiutati: 1 });
    expect(classifica()).toEqual([]);
  });
  it("gettone sbagliato, scaduto o colonne assurde", async () => {
    vi.setSystemTime(T0);
    const { run } = await flappyPartitaGestore(giocatore("anna"));
    const t = giocatore("anna").auth!.token as Record<string, unknown>;
    expect(await erroreDi(flappyPunteggioGestore(req("anna", t, { run: "1.xx", colonne: 5 })))).toMatchObject({ message: "partita-non-valida" });
    expect(await erroreDi(flappyPunteggioGestore(req("anna", t, { run, colonne: 0 })))).toMatchObject({ message: "numero-colonne-non-valido" });
    vi.setSystemTime(T0 + 4 * 3600 * 1000);
    expect(await erroreDi(flappyPunteggioGestore(req("anna", t, { run, colonne: 5 })))).toMatchObject({ message: "partita-scaduta" });
  });
  it("la classifica ordina per colonne e, a parità, per chi ha fatto prima", async () => {
    await flappyNomeGestore(req("bea", giocatore("bea").auth!.token, { nome: "BEA" }));
    await flappyNomeGestore(req("ciro", giocatore("ciro").auth!.token, { nome: "CIRO" }));
    await gioca("anna", 6, lenta(6));
    vi.setSystemTime(T0 + 100000);
    await gioca("bea", 9, lenta(9));
    await gioca("ciro", 6, lenta(6));
    expect(classifica().map((v) => `${v.n}:${v.c}`)).toEqual(["BEA:9", "ANNA:6", "CIRO:6"]);
  });
  it("se la classifica non si aggiorna (troppi record insieme) il punteggio resta salvato e la rifà il controllo di ogni minuto", async () => {
    const vera = db.runTransaction.bind(db);
    vi.spyOn(db, "runTransaction")
      .mockImplementationOnce(vera)                                                    // salvataggio del punteggio
      .mockImplementationOnce(() => Promise.reject(new Error("ABORTED: too much contention")));  // classifica
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    expect(await gioca("anna", 7, lenta(7))).toMatchObject({ ok: true, nuovoRecord: true, best: 7 });
    expect(finto.archivio.get("flappyGiocatori/anna")).toMatchObject({ best: 7 });
    expect(classifica()).toEqual([]);
    expect(finto.archivio.has("flappy/classificaDaRifare")).toBe(true);
    vi.mocked(db.runTransaction).mockRestore();
    expect(await rifaiClassificaSeServe()).toBe(true);
    expect(classifica()).toMatchObject([{ n: "ANNA", c: 7 }]);
    expect(finto.archivio.has("flappy/classificaDaRifare")).toBe(false);
    expect(await rifaiClassificaSeServe()).toBe(false);                               // niente da rifare: nessuna lettura dei giocatori
  });
  it("una ricostruzione lenta non sovrascrive una classifica letta dopo", async () => {
    finto.archivio.set("flappy/classifica", { top: [{ n: "BEA", c: 12, t: 1 }], aggiornato: T0, letto: (T0 + 60000) * 1000 });
    await gioca("anna", 5, lenta(5));
    expect(classifica()).toEqual([{ n: "BEA", c: 12, t: 1 }]);
  });
});

describe("stop e interruttore", () => {
  beforeEach(async () => { await flappyNomeGestore(req("anna", giocatore("anna").auth!.token, { nome: "ANNA" })); });
  it("fermano le nuove partite con il motivo giusto", async () => {
    await flappyGestioneGestore(conRuolo("comunicazione", { azione: "impostazioni", giocoAttivo: false }));
    expect(await erroreDi(flappyPartitaGestore(giocatore("anna")))).toMatchObject({ code: "unavailable", message: "gioco-disattivato" });
    await flappyGestioneGestore(conRuolo("comunicazione", { azione: "impostazioni", giocoAttivo: true, periodiStop: [{ inizio: T0 - 1000, fine: T0 + 60000, etichetta: "Pranzo" }] }));
    expect(await erroreDi(flappyPartitaGestore(giocatore("anna")))).toMatchObject({ message: "gioco-in-pausa" });
    vi.setSystemTime(T0 + 61000);
    expect(await flappyPartitaGestore(giocatore("anna"))).toMatchObject({ ok: true });
  });
});

describe("gestione (admin)", () => {
  beforeEach(async () => {
    for (const [uid, nome] of [["anna", "ANNA"], ["bea", "BEA"]]) await flappyNomeGestore(req(uid, giocatore(uid).auth!.token, { nome }));
    await gioca("anna", 6, lenta(6)); await gioca("bea", 9, lenta(9));
  });
  it("solo i ruoli del pannello: comunicazione, organizzatore e dev", async () => {
    expect(await erroreDi(flappyGestioneGestore(giocatore("anna") as never))).toMatchObject({ code: "permission-denied" });
    expect(await erroreDi(flappyGestioneGestore(conRuolo("iscrizioni", { azione: "elenco" })))).toMatchObject({ code: "permission-denied" });
    for (const r of ["comunicazione", "organizzatore", "dev"]) expect(await flappyGestioneGestore(conRuolo(r, { azione: "elenco" }))).toMatchObject({ ok: true });
  });
  it("elenco: giocatori in ordine e stato", async () => {
    const r = await flappyGestioneGestore(conRuolo("comunicazione", { azione: "elenco" })) as { giocatori: { nome: string }[]; stato: { attivo: boolean } };
    expect(r.giocatori.map((g) => g.nome)).toEqual(["BEA", "ANNA"]);
    expect(r.stato.attivo).toBe(true);
  });
  it("l'email non è copiata in Firestore ma l'elenco la mostra, presa dall'account", async () => {
    expect(finto.archivio.get("flappyGiocatori/anna")).not.toHaveProperty("email");
    const r = await flappyGestioneGestore(conRuolo("comunicazione", { azione: "elenco" })) as { giocatori: { id: string; email: string | null }[] };
    expect(r.giocatori.map((g) => g.email)).toEqual(r.giocatori.map((g) => `${g.id}@example.com`));
  });
  it("blocca toglie dalla classifica e dal gioco; sblocca la rimette", async () => {
    await flappyGestioneGestore(conRuolo("organizzatore", { azione: "blocca", id: "bea", bloccato: true }));
    expect(classifica().map((v) => v.n)).toEqual(["ANNA"]);
    expect(await erroreDi(flappyIoGestore(giocatore("bea")))).toMatchObject({ message: "bloccato" });
    await flappyGestioneGestore(conRuolo("organizzatore", { azione: "blocca", id: "bea", bloccato: false }));
    expect(classifica().map((v) => v.n)).toEqual(["BEA", "ANNA"]);
  });
  it("azzera un giocatore, rinomina, elimina (e libera il nome)", async () => {
    await flappyGestioneGestore(conRuolo("dev", { azione: "azzera", id: "bea" }));
    expect(classifica().map((v) => v.n)).toEqual(["ANNA"]);
    await flappyGestioneGestore(conRuolo("dev", { azione: "rinomina", id: "anna", nome: "Annetta" }));
    expect(classifica()).toMatchObject([{ n: "ANNETTA", c: 6 }]);
    await flappyGestioneGestore(conRuolo("dev", { azione: "elimina", id: "anna" }));
    expect(classifica()).toEqual([]);
    expect(finto.archivio.has("flappyNomi/ANNETTA")).toBe(false);
    expect(await erroreDi(flappyGestioneGestore(conRuolo("dev", { azione: "elimina", id: "anna" })))).toMatchObject({ code: "not-found" });
  });
  it("azzera tutti solo con la parola di conferma", async () => {
    expect(await erroreDi(flappyGestioneGestore(conRuolo("dev", { azione: "azzera-tutti" })))).toMatchObject({ message: "conferma-mancante" });
    expect(await flappyGestioneGestore(conRuolo("dev", { azione: "azzera-tutti", conferma: "AZZERA" }))).toMatchObject({ azzerati: 2 });
    expect(classifica()).toEqual([]);
    expect(finto.archivio.get("flappyGiocatori/anna")).toMatchObject({ nome: "ANNA", best: 0, partite: 0 });
  });
  it("id e azioni non validi", async () => {
    expect(await erroreDi(flappyGestioneGestore(conRuolo("dev", { azione: "elimina", id: "../x" })))).toMatchObject({ message: "id-non-valido" });
    expect(await erroreDi(flappyGestioneGestore(conRuolo("dev", { azione: "boh" })))).toMatchObject({ message: "azione-sconosciuta" });
  });
});

describe("termini (primo avvio)", () => {
  it("il consenso si ricorda sul server, con versione, anche cambiando dispositivo", async () => {
    expect(await flappyIoGestore(giocatore("anna"))).toMatchObject({ terminiVersione: null });
    await flappyConsensoGestore(req("anna", giocatore("anna").auth!.token, { versione: "2026-11-27-v4" }));
    expect(await flappyIoGestore(giocatore("anna"))).toMatchObject({ terminiVersione: "2026-11-27-v4" });
    expect(finto.archivio.get("flappyConsensi/anna")).toMatchObject({ versione: "2026-11-27-v4", accettatiAt: T0 });
  });
  it("una versione nuova dei termini sostituisce la vecchia; versioni strane sono rifiutate", async () => {
    await flappyConsensoGestore(req("anna", giocatore("anna").auth!.token, { versione: "v3" }));
    vi.setSystemTime(T0 + 5000);
    await flappyConsensoGestore(req("anna", giocatore("anna").auth!.token, { versione: "v4" }));
    expect(finto.archivio.get("flappyConsensi/anna")).toMatchObject({ versione: "v4", accettatiAt: T0 + 5000 });
    expect(await erroreDi(flappyConsensoGestore(req("anna", giocatore("anna").auth!.token, { versione: "x".repeat(41) })))).toMatchObject({ message: "versione-non-valida" });
    expect(await erroreDi(flappyConsensoGestore(req("a", { iscritto: true }, { versione: "v4" })))).toMatchObject({ code: "permission-denied" });
  });
  it("l'admin vede nell'elenco chi ha accettato i termini", async () => {
    await flappyNomeGestore(req("anna", giocatore("anna").auth!.token, { nome: "ANNA" }));
    await flappyConsensoGestore(req("anna", giocatore("anna").auth!.token, { versione: "v4" }));
    const r = await flappyGestioneGestore(conRuolo("comunicazione", { azione: "elenco" })) as { giocatori: { terminiVersione: string }[] };
    expect(r.giocatori[0]).toMatchObject({ terminiVersione: "v4" });
  });
});

describe("stop della PN", () => {
  it("si programmano da soli la prima volta, una volta sola, e non sovrascrivono quello che l'admin ha scelto", async () => {
    expect(await assicuraImpostazioni()).toBe(true);
    const imp = finto.archivio.get("flappy/impostazioni")!;
    expect(imp).toMatchObject({ giocoAttivo: true, classificaVisibile: true });
    expect(imp.periodiStop).toHaveLength(8);
    await flappyGestioneGestore(conRuolo("comunicazione", { azione: "impostazioni", periodiStop: [] }));
    expect(await assicuraImpostazioni()).toBe(false);                                            // esiste già: niente di nuovo
    expect(finto.archivio.get("flappy/impostazioni")!.periodiStop).toEqual([]);
  });
  it("il pulsante del pannello li aggiunge a quelli già presenti, senza doppioni", async () => {
    await flappyGestioneGestore(conRuolo("comunicazione", { azione: "impostazioni", periodiStop: [{ inizio: T0, fine: T0 + 60000, etichetta: "Mio" }] }));
    const r1 = await flappyGestioneGestore(conRuolo("organizzatore", { azione: "stop-pn" })) as { impostazioni: { periodiStop: unknown[] } };
    expect(r1.impostazioni.periodiStop).toHaveLength(9);
    const r2 = await flappyGestioneGestore(conRuolo("organizzatore", { azione: "stop-pn" })) as { impostazioni: { periodiStop: unknown[] } };
    expect(r2.impostazioni.periodiStop).toHaveLength(9);
    expect(await erroreDi(flappyGestioneGestore(giocatore("anna") as never))).toMatchObject({ code: "permission-denied" });
  });
});
