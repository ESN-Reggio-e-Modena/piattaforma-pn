// Turni colazione: dati inventati, nessun dato vero.
import { describe, expect, it } from "vitest";
import { calcolaColazioni, conUnSoloGiorno, leggiColazioniDaFogli } from "../src/lib/colazioni.js";
import type { Foglio } from "../src/lib/rooming.js";

const sabato: Foglio = { nome: "Sabato 1212", righe: [
  ["SABATO 12/12 - TURNO 1 (7:00 - 7:30)", "", "SABATO 12/12 - TURNO 2 (7:30 - 8:00)", ""],
  ["NOME e COGNOME", "RUOLO", "NOME e COGNOME", "RUOLO"],
  ["Anna Bianchi", "DELEGATO", "Luca Verdi", "PTI"],
  ["Paolo Neri", "DELEGATO", "", ""],
  ["Ugo Sconosciuto", "RELAX", "", ""],
] };
const domenica: Foglio = { nome: "Domenica 1312", righe: [
  ["DOMENICA 13/12 - TURNO 1 (7:00 - 7:30)", "", "DOMENICA 13/12 - TURNO 3 (8:00 - 8:30)", ""],
  ["NOME e COGNOME", "RUOLO", "NOME e COGNOME", "RUOLO"],
  ["Luca Verdi", "PTI", "Anna Bianchi", "DELEGATO"],
] };
const persone = [
  { uid: "anna", nome: "Anna", cognome: "Bianchi" }, { uid: "luca", nome: "Luca", cognome: "Verdi" }, { uid: "paolo", nome: "Paolo", cognome: "Neri" },
  { uid: "m1", nome: "Maria", cognome: "Rossi" }, { uid: "m2", nome: "Maria", cognome: "Rossi" },
];

describe("lettura delle schede", () => {
  it("trova una tabella per ogni titolo, con giorno, turno e orario", () => {
    const { righe, errori } = leggiColazioniDaFogli([sabato, domenica]);
    expect(errori).toEqual([]);
    expect(righe).toHaveLength(6);
    expect(righe[0]).toMatchObject({ nome: "Anna Bianchi", ruolo: "DELEGATO", giorno: "sab", turno: 1, inizio: "07:00", fine: "07:30" });
    expect(righe.find((r) => r.nome === "Luca Verdi" && r.giorno === "sab")).toMatchObject({ turno: 2, inizio: "07:30", fine: "08:00" });
    expect(righe.find((r) => r.nome === "Anna Bianchi" && r.giorno === "dom")).toMatchObject({ turno: 3, inizio: "08:00", fine: "08:30" });
  });
  it("una scheda senza titoli è un errore, non un file vuoto", () => {
    expect(leggiColazioniDaFogli([{ nome: "Foglio1", righe: [["ciao", ""]] }]).errori).toHaveLength(1);
  });
});

describe("abbinamento", () => {
  const { righe } = leggiColazioniDaFogli([sabato, domenica]);
  it("scrive sabato e domenica di chi è iscritto e segnala gli altri", () => {
    const c = calcolaColazioni(righe, persone);
    expect(c.perUid.get("anna")).toEqual([{ giorno: "sab", turno: 1, inizio: "07:00", fine: "07:30" }, { giorno: "dom", turno: 3, inizio: "08:00", fine: "08:30" }]);
    expect(c.perUid.get("paolo")).toHaveLength(1);
    expect(c.nonAbbinati).toEqual([{ nome: "Ugo Sconosciuto", scheda: "Sabato 1212" }]);
    expect(conUnSoloGiorno(c, (u) => u)).toEqual(["paolo: solo sabato"]);
  });
  it("gli omonimi non si abbinano da soli, l'alias sceglie", () => {
    const r = [{ scheda: "S", nome: "Maria Rossi", ruolo: "", giorno: "sab" as const, turno: 1, inizio: "07:00", fine: "07:30" }];
    expect(calcolaColazioni(r, persone).ambigui).toHaveLength(1);
    expect(calcolaColazioni(r, persone, new Map([["maria rossi", "uid:m2"]])).perUid.get("m2")).toHaveLength(1);
  });
  it("due turni lo stesso giorno: vale il primo e c'è un avviso", () => {
    const doppio = [...righe, { ...righe[0]!, turno: 3, inizio: "08:00", fine: "08:30" }];
    const c = calcolaColazioni(doppio, persone);
    expect(c.avvisi).toHaveLength(1);
    expect(c.perUid.get("anna")![0]).toMatchObject({ giorno: "sab", turno: 1 });
  });
});
