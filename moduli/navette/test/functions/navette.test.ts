// Turni navette del sabato: lettura del foglio e abbinamento ai profili. Nomi inventati: nessun dato vero nella repo.
import { describe, expect, it } from "vitest";
import { calcolaNavette, eResponsabile, leggiNavette } from "../../../src/moduli/navette/navette.js";
import { nomiSimili } from "../../../src/lib/nomi.js";

const v = "";
const FOGLIO = { nome: "Turni navette", righe: [
  ["TURNI NAVETTE – SABATO 12 DICEMBRE"],
  ["A terra al punto di partenza (20:15-22:45): Anna Bianchi"],
  ["NAVETTA 1 h 20:35", v, v, v, "NAVETTA 2 h 20:55"],
  ["Gruppo: ALUMNI, PTI  –  tot. 46/50", v, v, v, "Gruppo: DELEGATI 2  –  tot. 50/50"],
  ["Staff: Controllo nomi: Luca Rossi", v, v, v, "Staff: Controllo alcol: Mia Verdi"],
  ["Nome", "Ruolo", "Sezione", "CHECK SALITA ", "Nome", "Ruolo", "Sezione", "CHECK SALITA "],
  ["LUCA ROSSI ", "OC ", v, "false", "MIA VERDI", "VICE CAPO OC", v, "false"],
  ["Paolo Neri", "STAFF", v, "false", "Sara Gialli", "Delegato", "ESN Finta", "false"],
  ["Carla Blu", "PTI", "ESN Finta", "false", "Ugo Ignoto", "Delegato", v, "false"],
  [v, v, v, "false", "Carla Blu", "Delegato", v, "false"],
  ["NAVETTE DI RITORNO"],
  ["01:20", "Navetta 1", "Paolo Neri"],
  ["01:40", "Navetta 2", "Mia Verdi"],
  ["01:15-03:15", "A terra", "Coordinamento ritorni: Anna Bianchi"],
] };
const PERSONE = [
  { uid: "u-luca", nome: "Luca", cognome: "Rossi" }, { uid: "u-mia", nome: "Mia", cognome: "Verdi" }, { uid: "u-paolo", nome: "Paolo", cognome: "Neri" },
  { uid: "u-sara", nome: "Sara", cognome: "Gialli" }, { uid: "u-carla", nome: "Carla", cognome: "Blu" },
];

describe("turni navette del sabato", () => {
  it("legge corse, gruppi, chi sale e i ritorni (senza la riga «a terra»)", () => {
    const n = leggiNavette([{ nome: "Altro", righe: [["niente"]] }, FOGLIO]);
    expect(n.errori).toEqual([]);
    expect(n.corse).toEqual([{ numero: 1, ora: "20:35", gruppo: "ALUMNI, PTI" }, { numero: 2, ora: "20:55", gruppo: "DELEGATI 2" }]);
    expect(n.ritorni).toEqual([{ numero: 1, ora: "01:20" }, { numero: 2, ora: "01:40" }]);
    expect(n.salite.map((s) => `${s.numero}:${s.nome}`)).toEqual(["1:LUCA ROSSI", "2:MIA VERDI", "1:Paolo Neri", "2:Sara Gialli", "1:Carla Blu", "2:Ugo Ignoto", "2:Carla Blu"]);
  });

  it("responsabili: solo chi è OC", () => {
    expect(["OC", "OC ", "Vice capo OC", "Capo OC"].every(eResponsabile)).toBe(true);
    expect(["STAFF", "Delegato", "PTI", "Board Supporter", "FESTE", ""].some(eResponsabile)).toBe(false);
  });

  it("abbina i nomi: navetta, ora, responsabili (non sé stessi), ritorni; segnala doppi e non abbinati", () => {
    const r = calcolaNavette(leggiNavette([FOGLIO]), PERSONE);
    expect(r.perUid.get("u-sara")).toEqual({ numero: 2, ora: "20:55", gruppo: "DELEGATI 2", responsabili: ["Mia Verdi"], ritorni: [{ numero: 1, ora: "01:20" }, { numero: 2, ora: "01:40" }] });
    expect(r.perUid.get("u-paolo")!.responsabili).toEqual(["Luca Rossi"]);   // nome dell'iscrizione, non il maiuscolo del foglio
    expect(r.perUid.get("u-luca")!.responsabili).toEqual([]);
    expect(r.perUid.get("u-carla")!.numero).toBe(1);
    expect(r.doppi).toEqual(["Carla Blu: navetta 1 e 2 (vale la 1)"]);
    expect(r.nonAbbinati).toEqual(["Ugo Ignoto (navetta 2)"]);
  });

  it("omonimi: li separa la sezione del foglio, se coincide con una sola iscrizione", () => {
    const righe = FOGLIO.righe.map((r) => [...r]);
    righe[8]![6] = "ESN Uno";   // Ugo Ignoto → omonimo con la sezione
    righe[8]![4] = "Ugo Ignoto";
    const persone = [...PERSONE, { uid: "u-ugo1", nome: "Ugo", cognome: "Ignoto", sezione: "ESN Uno" }, { uid: "u-ugo2", nome: "Ugo", cognome: "Ignoto", sezione: "ESN Due" }];
    const r = calcolaNavette(leggiNavette([{ nome: "Turni navette", righe }]), persone);
    expect(r.perUid.get("u-ugo1")!.numero).toBe(2);
    expect(r.perUid.has("u-ugo2")).toBe(false);
    expect(r.ambigui).toEqual([]);
    // senza sezione nel foglio restano omonimi da segnalare
    righe[8]![6] = "";
    expect(calcolaNavette(leggiNavette([{ nome: "Turni navette", righe }]), persone).ambigui).toEqual(["Ugo Ignoto (navetta 2)"]);
  });

  it("intestazioni scritte male, secondo blocco o ritorni senza orario: errore o avviso, mai in silenzio", () => {
    const righe = FOGLIO.righe.map((r) => [...r]);
    righe[2]![4] = "NAVETTA 2 – h 20:55";
    expect(leggiNavette([{ nome: "Turni navette", righe }]).errori).toContain("Intestazione non letta: «NAVETTA 2 – h 20:55» (scrivila come «NAVETTA 1 h 20:35»).");
    expect(leggiNavette([{ nome: "Turni navette", righe: [...FOGLIO.righe.slice(0, 10), ["NAVETTA 6 h 23:00"]] }]).errori[0]).toMatch(/secondo blocco/);
    const senzaOra = leggiNavette([{ nome: "Turni navette", righe: [...FOGLIO.righe, ["boh", "Navetta 3", "x"]] }]);
    expect(senzaOra.avvisi).toEqual(["Ritorno della navetta 3 senza un orario leggibile («boh»): non compare."]);
    // i ritorni sono facoltativi (partono a riempimento): senza la riga «NAVETTE DI RITORNO» nessun avviso e nessun errore
    const senzaRitorni = leggiNavette([{ nome: "Turni navette", righe: FOGLIO.righe.slice(0, 10) }]);
    expect(senzaRitorni.avvisi).toEqual([]);
    expect(senzaRitorni.errori).toEqual([]);
    expect(senzaRitorni.ritorni).toEqual([]);
  });

  it("nomiSimili: chi manca dal foglio ma somiglia a un nome non abbinato è solo scritto male; gli altri sono usciti davvero", () => {
    const dubbi = ["Rita Galli (navetta 5)", "Nora Paolini (navetta 2)", "Gabriele Renzo Corsi (navetta 1)"];
    expect(nomiSimili("Elena Neri", dubbi)).toEqual([]);                                          // nessuna parola in comune
    expect(nomiSimili("Anna Paolini", dubbi)).toEqual(["Nora Paolini (navetta 2)"]);                // stesso cognome
    expect(nomiSimili("Renzo Gabriele Corsa", dubbi)).toEqual(["Gabriele Renzo Corsi (navetta 1)"]);   // un refuso e ordine invertito
    expect(nomiSimili("Alessandro Rossi", ["Ale Rossi (navetta 3)"])).toEqual(["Ale Rossi (navetta 3)"]);       // nome abbreviato
    expect(nomiSimili("Anna De Rossi", ["Marco De Bianchi (navetta 1)"])).toEqual([]);                          // «De» da solo non basta
    expect(nomiSimili("Anna Paolini", ["Nora Paolini  [Alloggi]"])).toEqual(["Nora Paolini  [Alloggi]"]);       // scheda in coda: non è parte del nome
    expect(nomiSimili("Elena Neri", ["Qualcuno [Alloggi]"])).toEqual([]);
    expect(nomiSimili("Elena Neri", [])).toEqual([]);
  });

  it("foglio senza navette o senza nomi: errore, così la sincronizzazione non scrive nulla", () => {
    expect(leggiNavette([{ nome: "Turni navette", righe: [["boh"]] }]).errori[0]).toMatch(/NAVETTA 1 h 20:35/);
    expect(leggiNavette([{ nome: "Turni navette", righe: FOGLIO.righe.slice(0, 5) }]).errori[0]).toMatch(/Nome \| Ruolo/);
  });
});
