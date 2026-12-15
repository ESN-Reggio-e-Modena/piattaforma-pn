import { describe, expect, it } from "vitest";
import { dimenticaClaims, leggiAnteprima, leggiClaims, salvaProfilo } from "../src/scripts/area/stato";

const memoria = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };
const online = (uid: string, claims: Record<string, unknown>) => ({ uid, getIdTokenResult: async () => ({ claims }) });
const offline = (uid: string, code = "auth/network-request-failed") => ({ uid, getIdTokenResult: async () => { throw Object.assign(new Error("x"), { code }); } });

describe("leggiClaims (I3: area offline con token scaduto)", () => {
  it("online restituisce i claim e li ricorda", async () => {
    const m = memoria();
    expect(await leggiClaims(online("a", { iscritto: true, gruppo: "oc" }), m)).toEqual({ iscritto: true, gruppo: "oc" });
    expect(await leggiClaims(offline("a"), m)).toEqual({ iscritto: true, gruppo: "oc" });
  });
  it("offline senza memoria, o con la memoria di un altro utente, rilancia l'errore", async () => {
    const m = memoria();
    await expect(leggiClaims(offline("a"), m)).rejects.toMatchObject({ code: "auth/network-request-failed" });
    await leggiClaims(online("b", { iscritto: true }), m);
    await expect(leggiClaims(offline("a"), m)).rejects.toBeTruthy();
  });
  it("un errore che non è di rete non usa la memoria", async () => {
    const m = memoria();
    await leggiClaims(online("a", { iscritto: true }), m);
    await expect(leggiClaims(offline("a", "auth/user-token-expired"), m)).rejects.toMatchObject({ code: "auth/user-token-expired" });
  });
  it("funziona anche senza localStorage (navigazione privata)", async () => {
    expect(await leggiClaims(online("a", { iscritto: true }), null)).toEqual({ iscritto: true });
  });
});

describe("anteprima dell'area con rete lenta", () => {
  const profilo = { nome: "Paola", cognome: "Partecipante", sezione: "ESN Prova", categoria: "DELEGATO DI SEZIONE", pacchetti: ["PRE"], alloggio: { hotel: "segreto" }, email: "x@example.com" };
  const claimsBuoni = { iscritto: true, consenso: true, gruppo: "oc" };
  it("chi ha già aperto l'area vede gruppo e profilo ricordati, senza alloggio né email", async () => {
    const m = memoria();
    await leggiClaims(online("a", claimsBuoni), m);
    salvaProfilo("a", profilo, m);
    expect(leggiAnteprima(m)).toEqual({ gruppo: "oc", profilo: { nome: "Paola", cognome: "Partecipante", sezione: "ESN Prova", categoria: "DELEGATO DI SEZIONE", pacchetti: ["PRE"], pack: null } });
  });
  it("niente anteprima senza profilo, con claim di un altro utente o senza iscrizione e consenso", async () => {
    const m = memoria();
    expect(leggiAnteprima(m)).toBeNull();
    await leggiClaims(online("a", claimsBuoni), m);
    expect(leggiAnteprima(m)).toBeNull();                       // manca il profilo
    salvaProfilo("b", profilo, m);
    expect(leggiAnteprima(m)).toBeNull();                       // profilo di un altro utente
    const n = memoria();
    await leggiClaims(online("a", { iscritto: true, gruppo: "oc" }), n); salvaProfilo("a", profilo, n);
    expect(leggiAnteprima(n)).toBeNull();                       // senza consenso l'area è chiusa
  });
  it("«Esci» dimentica anche il profilo; senza localStorage non succede nulla", async () => {
    const m = memoria();
    await leggiClaims(online("a", claimsBuoni), m); salvaProfilo("a", profilo, m);
    dimenticaClaims(m);
    expect(leggiAnteprima(m)).toBeNull();
    expect(m.getItem("pn-profilo")).toBeNull();
    expect(() => salvaProfilo("a", profilo, null)).not.toThrow();
    expect(leggiAnteprima(null)).toBeNull();
  });
});
