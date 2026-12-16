import { describe, expect, it, vi } from "vitest";
import { arricchisciRitiri, bloccoDaSpiegazioni, leggiNavette, sostituisciNavette } from "../../../src/moduli/turni/turniAltriFogli.js";
import { sovrapposizioni, type Blocco, type Spiegazione } from "../../../src/moduli/turni/turniBibbia.js";

// I fogli di prova sono quelli del 2026 (11–13 dicembre): i giorni dei turni vengono dall'edizione, quindi la si fissa qui.
vi.mock("../../../src/lib/edizione.js", () => ({ EDIZIONE: { inizio: "2026-12-11", fine: "2026-12-13", fuso: "Europe/Rome" } }));

// Nomi inventati: nessun dato vero nella repo.
const SP: Spiegazione[] = [
  { giorno: "2026-12-12", turno: "NAVETTE – CONTROLLO NOMI E BRACCIALI", cosaFare: "Far salire solo chi è in lista.", orario: "20:15-21:00", chi: "" },
  { giorno: "2026-12-12", turno: "NAVETTE DI RITORNO", cosaFare: "Accompagnare il ritorno.", orario: "01:00 → 03:00 (vedi griglia)", chi: "" },
  { giorno: "2026-12-12", turno: "COORDINAMENTO PARTENZE NAVETTE", cosaFare: "Coordinare le corse.", orario: "20:15-22:45", chi: "" },
];
const NAVETTE = { nome: "Turni navette", righe: [
  [""], ["TURNI NAVETTE – SABATO 12 DICEMBRE"], [""],
  ["A terra al punto di partenza (20:15-22:15): Anna Bianchi + coordinamento OC Luca Rossi"], [""],
  ["CORSA 1 – NAVETTA 1 h 20:35", "", "", "CORSA 2 – NAVETTA 2 h 20:55"],
  ["Gruppo: DELEGATI  –  tot. 48", "", "", "Gruppo: FEE FESTE – tot. 12"],
  ["Staff: Anna Bianchi, Luca Rossi", "", "", "Staff: Mia Verdi"],
  ["Nome", "Ruolo", "Sezione"], ["Partecipante Inventato", "Delegato", "ESN Altrove"],
  [""], ["NAVETTE DI RITORNO"], ["01:30", "Navetta 2", "Mia Verdi"],
] };
const b = (nome: string, etichetta: string, inizio: string, fine: string, giorno = "2026-12-12", giornoScheda = "2026-12-12"): Blocco =>
  ({ scheda: "Sabato 12", giornoScheda, giorno, inizio, fine, etichetta, nome, riga: 5 });

describe("Turni navette", () => {
  it("legge a terra, corse di andata e di ritorno, senza i partecipanti", () => {
    const r = leggiNavette(NAVETTE, SP);
    expect(r.errore).toBeUndefined();
    expect(r.blocchi.map((x) => `${x.nome}|${x.giorno} ${x.inizio}-${x.fine}|${x.etichetta}`)).toEqual([
      "Anna Bianchi|2026-12-12 20:15-22:15|NAVETTE – A TERRA AL PUNTO DI PARTENZA",
      "Luca Rossi|2026-12-12 20:15-22:15|NAVETTE – COORDINAMENTO A TERRA",
      "Anna Bianchi|2026-12-12 20:20-21:05|NAVETTA 1 – CORSA 1 (partenza 20:35)",
      "Luca Rossi|2026-12-12 20:20-21:05|NAVETTA 1 – CORSA 1 (partenza 20:35)",
      "Mia Verdi|2026-12-12 20:40-21:25|NAVETTA 2 – CORSA 2 (partenza 20:55)",
      "Mia Verdi|2026-12-13 01:15-02:00|NAVETTA 2 – RITORNO 01:30",   // dopo mezzanotte: giorno dopo
    ]);
    expect(r.blocchi.some((x) => /Inventato/.test(x.nome))).toBe(false);
    const corsa = r.blocchi.find((x) => x.etichetta.startsWith("NAVETTA 1"))!;
    expect(corsa.descrizione).toBe("Corsa 1 con la navetta 1: partenza alle 20:35, gruppo DELEGATI (48 persone). Far salire solo chi è in lista.");
    expect(r.blocchi.at(-1)!.descrizione).toBe("Corsa di ritorno con la navetta 2: partenza alle 01:30. Accompagnare il ritorno.");
  });

  it("senza giorno nel titolo o senza corse segnala l'errore", () => {
    expect(leggiNavette({ nome: "Turni navette", righe: [["CORSA 1 – NAVETTA 1 h 20:35"]] }, SP).errore).toMatch(/giorno/);
    expect(leggiNavette({ nome: "Turni navette", righe: [["TURNI NAVETTE – SABATO 12"]] }, SP).errore).toMatch(/nessuna corsa/);
  });

  it("sostituisce le navette della griglia di quel giorno e lascia il resto (anche il coordinamento del ritorno)", () => {
    const griglia = [b("Anna Bianchi", "NAVETTA 1 –CONTROLLO LISTA NOMI", "20:15", "21:00"), b("Anna Bianchi", "COORDINAMENTO PARTENZE NAVETTE", "20:15", "22:45"),
      b("Anna Bianchi", "COORDINAMENTO RITORNO NAVETTE", "01:15", "03:15", "2026-12-13"), b("Anna Bianchi", "SAFE TEAM", "23:00", "01:00"),
      b("Luca Rossi", "NAVETTA 2 RITORNO", "01:00", "01:30", "2026-12-11", "2026-12-11")];
    const nuove = leggiNavette(NAVETTE, SP);
    const r = sostituisciNavette(griglia, nuove.blocchi, nuove.giorno);
    expect(r.tolti.map((x) => x.etichetta)).toEqual(["NAVETTA 1 –CONTROLLO LISTA NOMI", "COORDINAMENTO PARTENZE NAVETTE"]);
    expect(r.blocchi).toHaveLength(griglia.length - 2 + nuove.blocchi.length);
    expect(sostituisciNavette(griglia, [], nuove.giorno).blocchi).toEqual(griglia);   // --navette griglia
  });
});

describe("Spiegazioni e Ritiri", () => {
  it("chi è in CHI e nella griglia è libero prende il turno; chi è già occupato no", () => {
    const sp: Spiegazione[] = [
      { giorno: "2026-12-11", turno: "RITIRO FORNO", cosaFare: "Ritirare il gnocco.", orario: "14:00-16:00", chi: "Anna Bianchi, Luca Rossi" },
      { giorno: "2026-12-11", turno: "JOLLY", cosaFare: "A disposizione.", orario: "09:00-10:00, 14:00-15:00", chi: "Mia Verdi" },   // più orari: non si sa
      { giorno: "2026-12-11", turno: "PULIZIA", cosaFare: "Pulire.", orario: "23:30-00:30", chi: "PULIZIA SALA: Mia Verdi" },
      { giorno: "2026-12-09", turno: "CENA", cosaFare: "Cena.", orario: "20:00-23:00", chi: "Anna Bianchi" },                    // giorno senza griglia
    ];
    const griglia = [b("Luca Rossi", "CHECK RITIRO", "15:00", "17:00", "2026-12-11", "2026-12-11"), b("Mia Verdi", "JOLLY", "08:00", "09:00", "2026-12-11", "2026-12-11")];
    expect(bloccoDaSpiegazioni(sp, griglia).map((x) => `${x.nome}|${x.giorno} ${x.inizio}-${x.fine}|${x.etichetta}|${x.descrizione}`)).toEqual([
      "Anna Bianchi|2026-12-11 14:00-16:00|RITIRO FORNO|Ritirare il gnocco.",
      "Mia Verdi|2026-12-11 23:30-00:30|PULIZIA SALA|Pulire.",
    ]);
  });

  it("aggiunge luogo e note ai ritiri; con due righe dello stesso fornitore sceglie quella con la persona", () => {
    const righe = [["RITIRI DA FARE"], [""], ["Giorno", "Orario ritiro", "Fornitore", "Cosa", "Dove", "Chi ritira", "Turno in griglia", "Per", "Note"],
      ["Sab 12/12", "mattina", "Forno del Borgo", "Gnocco", "Casalgrande", "Anna Bianchi (09:00-11:00)", "09:00-11:00", "CB", ""],
      ["Sab 12/12", "pomeriggio", "Forno del Borgo", "Gnocco", "Casalgrande centro", "Luca Rossi", "15:00-17:00", "CB", "Portare le borse."]];
    const r = arricchisciRitiri([b("Anna Bianchi", "RITIRO FORNO DEL BORGO", "09:00", "11:00"), b("Luca Rossi", "RITIRO FORNO DEL BORGO", "15:00", "17:00"), b("Mia Verdi", "JOLLY", "09:00", "11:00")], righe);
    expect(r.map((x) => [x.luogo, x.note])).toEqual([["Casalgrande", "Gnocco"], ["Casalgrande centro", "Gnocco. Portare le borse."], [undefined, undefined]]);
  });

  it("ritiri: il fornitore scritto con una lettera diversa si abbina; l'orario resta quello della griglia", () => {
    const righe = [["Giorno", "Orario ritiro", "Fornitore", "Dove", "Cosa", "Chi ritira", "Note"], ["Ven 11/12", "10:00", "Bagel’s Corner (Baglieria)", "Via Finta 1", "Frutta", "Anna Bianchi", ""]];
    const [r] = arricchisciRitiri([b("Anna Bianchi", "RITIRO FRUTTA BAGLERIA", "10:45", "11:30", "2026-12-11", "2026-12-11")], righe);
    expect([r!.luogo, r!.note, r!.inizio, r!.fine]).toEqual(["Via Finta 1", "Frutta", "10:45", "11:30"]);
    expect(arricchisciRitiri([b("Anna Bianchi", "RITIRO FRUTTA BAGNO", "10:45", "11:30", "2026-12-11", "2026-12-11")], righe)[0]!.luogo).toBeUndefined();
  });

  it("trova chi è in due turni nello stesso momento, anche a cavallo della mezzanotte", () => {
    const t = (giorno: string, inizio: string, fine: string, attivita: string, persone: string[]) => ({ giorno, inizio, fine, attivita, persone, nomi: persone.map((p) => p.toUpperCase()) });
    expect(sovrapposizioni([t("2026-12-12", "23:00", "01:00", "SAFE", ["a"]), t("2026-12-13", "00:30", "01:30", "NAVETTA", ["a", "b"]), t("2026-12-13", "01:30", "02:00", "JOLLY", ["b"])]))
      .toEqual(["A: 12/12 23:00–01:00 SAFE ↔ 00:30–01:30 NAVETTA"]);
  });
});
