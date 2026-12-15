// Il modulo dati del gioco con Firebase simulato: stato, classifica, errori delle Functions e token dell'iscrizione.
import { beforeEach, describe, expect, it, vi } from "vitest";

const archivio = new Map<string, Record<string, unknown> | undefined>();
const chiamate: [string, Record<string, unknown>][] = [];
let esito: unknown = {};

const ascolti = new Map<string, (snap: { data: () => Record<string, unknown> | undefined }) => void>();
let lettureGetDoc = 0;

vi.mock("firebase/auth", () => ({ onAuthStateChanged: vi.fn() }));
vi.mock("firebase/firestore", () => ({
  doc: (_db: unknown, percorso: string) => percorso,
  getDoc: async (percorso: string) => { lettureGetDoc++; return { data: () => archivio.get(percorso) }; },
  onSnapshot: (percorso: string, cb: (snap: { data: () => Record<string, unknown> | undefined }) => void) => {
    ascolti.set(percorso, cb);
    cb({ data: () => archivio.get(percorso) });
    return () => { ascolti.delete(percorso); };
  },
}));
vi.mock("firebase/functions", () => ({
  httpsCallable: (_f: unknown, nome: string) => async (dati: Record<string, unknown>) => {
    chiamate.push([nome, dati]);
    if (esito instanceof Error) throw esito;
    return { data: esito };
  },
}));
vi.mock("../src/lib/db", () => ({ db: {} }));
vi.mock("../src/lib/firebase", () => ({ auth: {}, functions: {} }));
vi.mock("../src/scripts/area/stato", () => ({ leggiClaims: vi.fn() }));

import { creaApi } from "../../moduli/flappy/app/gioco/dati/datiGioco";

const T = Date.UTC(2026, 11, 12, 10, 0, 0);
const api = creaApi("anna", () => "v4", () => T);
const errore = (code: string, message = "") => Object.assign(new Error(message), { code, message });

beforeEach(() => {
  archivio.clear(); chiamate.length = 0; esito = {}; ascolti.clear(); lettureGetDoc = 0;
  vi.stubGlobal("navigator", { onLine: true });
});

describe("stato del gioco", () => {
  it("senza impostazioni il gioco è attivo", async () => {
    expect(await api("stato")).toEqual({ status: 200, d: { attivo: true, motivo: null, ripresa: null } });
  });
  it("durante uno stop programmato è in pausa e dice quando riprende", async () => {
    archivio.set("flappy/impostazioni", { giocoAttivo: true, classificaVisibile: true, periodiStop: [{ inizio: T - 1000, fine: T + 5000 }] });
    expect(await api("stato")).toEqual({ status: 200, d: { attivo: false, motivo: "gioco-in-pausa", ripresa: T + 5000 } });
  });
  it("l'interruttore spento ferma il gioco", async () => {
    archivio.set("flappy/impostazioni", { giocoAttivo: false });
    expect(await api("stato")).toMatchObject({ status: 200, d: { attivo: false, motivo: "gioco-disattivato" } });
  });
});

describe("classifica", () => {
  it("nascosta dall'admin: non si legge nemmeno", async () => {
    archivio.set("flappy/impostazioni", { classificaVisibile: false });
    archivio.set("flappy/classifica", { top: [{ n: "ANNA", c: 10 }] });
    expect(await api("classifica")).toEqual({ status: 200, d: { ok: true, visibile: false } });
  });
  it("visibile: nome e colonne per il gioco", async () => {
    archivio.set("flappy/classifica", { top: [{ n: "ANNA", c: 10, t: 1 }, { n: "BEA", c: 7, t: 2 }] });
    expect(await api("classifica")).toEqual({ status: 200, d: { ok: true, visibile: true, top: [{ nome: "ANNA", colonne: 10 }, { nome: "BEA", colonne: 7 }] } });
  });
  it("senza documento la classifica è vuota", async () => {
    expect(await api("classifica")).toEqual({ status: 200, d: { ok: true, visibile: true, top: [] } });
  });
});

describe("chiamate alle Functions", () => {
  it("l'iscrizione manda il nome e restituisce l'uid come gettone", async () => {
    esito = { ok: true, nome: "ANNA", best: 0 };
    expect(await api("iscrizione", { nome: "anna" })).toEqual({ status: 200, d: { ok: true, nome: "ANNA", best: 0, token: "anna" } });
    expect(chiamate).toEqual([["flappyNome", { nome: "anna" }]]);
  });
  it("il cambio nome usa il campo «nuovo»", async () => {
    await api("cambia-nome", { nuovo: "bea" });
    expect(chiamate[0]).toEqual(["flappyNome", { nome: "bea" }]);
  });
  it("i termini mandano la versione data dal gioco", async () => {
    await api("termini", {});
    expect(chiamate[0]).toEqual(["flappyConsenso", { versione: "v4" }]);
  });
  it("traduce i codici d'errore nello stato che il gioco si aspetta", async () => {
    esito = errore("functions/already-exists", "nome-preso");
    expect(await api("iscrizione", { nome: "x" })).toEqual({ status: 409, d: { errore: "nome-preso" } });
    esito = errore("functions/out-of-range", "troppo-veloce");
    expect(await api("punteggio", { run: "r", colonne: 5 })).toMatchObject({ status: 422 });
    esito = errore("functions/permission-denied", "bloccato");
    expect(await api("io")).toMatchObject({ status: 403 });
  });
  it("gioco fermo: 503 con il motivo; rete assente o scaduta: stato 0", async () => {
    esito = errore("functions/unavailable", "gioco-in-pausa");
    expect(await api("partita")).toEqual({ status: 503, d: { errore: "gioco-in-pausa" } });
    esito = errore("functions/unavailable", "qualcosa");
    expect(await api("partita")).toEqual({ status: 0, d: {} });
    esito = errore("functions/deadline-exceeded");
    expect(await api("partita")).toEqual({ status: 0, d: {} });
    vi.stubGlobal("navigator", { onLine: false });
    esito = errore("functions/internal", "x");
    expect(await api("partita")).toEqual({ status: 0, d: {} });
  });
  it("percorso sconosciuto: 404", async () => {
    expect(await api("boh")).toEqual({ status: 404, d: { errore: "non-trovato" } });
  });
  it("osserva-stato usa onSnapshot e alimenta la cache senza getDoc ripetute", async () => {
    const aggiornamenti: Record<string, unknown>[] = [];
    const apiLocale = creaApi("anna", () => "v4", () => T);
    await apiLocale("osserva-stato", { suCambio: (d: Record<string, unknown>) => aggiornamenti.push(d) });
    expect(aggiornamenti).toHaveLength(1);
    expect(aggiornamenti[0]).toEqual({ attivo: true, motivo: null, ripresa: null });
    lettureGetDoc = 0;
    await apiLocale("stato");
    expect(lettureGetDoc).toBe(0);
    ascolti.get("flappy/impostazioni")?.({ data: () => ({ giocoAttivo: false }) });
    expect(aggiornamenti.at(-1)).toMatchObject({ attivo: false, motivo: "gioco-disattivato" });
    expect(await apiLocale("stato")).toMatchObject({ status: 200, d: { attivo: false } });
    expect(lettureGetDoc).toBe(0);
  });
});
