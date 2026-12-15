// Test della logica pura di Flappy Canary (senza emulatori).
import { describe, expect, it } from "vitest";
import { normalizzaImpostazioni, ordinaClassifica, plausibile, statoGioco, stopPN, tempoMinimo, unisciStop } from "../../../src/moduli/flappy/lib/flappyLogica.js";
import { chiaveNome, formatoValido, nomeVietato, pulisciNome } from "../../../src/moduli/flappy/lib/flappyNomi.js";

describe("stato del gioco", () => {
  const imp = normalizzaImpostazioni({ giocoAttivo: true, periodiStop: [{ inizio: 1000, fine: 2000, etichetta: " Pranzo " }] });
  it("è attivo fuori dagli stop e fermo dentro", () => {
    expect(statoGioco(imp, 500).attivo).toBe(true);
    expect(statoGioco(imp, 1500)).toEqual({ attivo: false, motivo: "gioco-in-pausa", ripresa: 2000 });
    expect(statoGioco(imp, 2000).attivo).toBe(true);                       // la fine è esclusa
  });
  it("l'interruttore spento ferma sempre", () => {
    expect(statoGioco({ ...imp, giocoAttivo: false }, 500)).toEqual({ attivo: false, motivo: "gioco-disattivato", ripresa: null });
  });
  it("normalizza: default, periodi non validi scartati, etichetta ripulita", () => {
    expect(normalizzaImpostazioni(undefined)).toEqual({ classificaVisibile: true, giocoAttivo: true, periodiStop: [] });
    const n = normalizzaImpostazioni({ periodiStop: [{ inizio: 5, fine: 5 }, { inizio: "x", fine: 9 }, { inizio: 1, fine: 2 }, null] });
    expect(n.periodiStop).toEqual([{ inizio: 1, fine: 2 }]);
    expect(imp.periodiStop[0]!.etichetta).toBe("Pranzo");
    expect(normalizzaImpostazioni({ periodiStop: Array.from({ length: 80 }, (_, i) => ({ inizio: i, fine: i + 1 })) }).periodiStop).toHaveLength(50);
  });
});

describe("plausibilità dei punteggi", () => {
  it("una colonna è sempre possibile", () => expect(plausibile(1, 0)).toBe(true));
  it("rifiuta chi fa 100 colonne in 5 secondi", () => expect(plausibile(100, 5)).toBe(false));
  it("accetta un tempo realistico", () => expect(plausibile(100, tempoMinimo(100) + 10)).toBe(true));
});

describe("classifica", () => {
  it("più colonne prima; a parità prevale il record più vecchio", () => {
    const l = [{ c: 5, t: 30 }, { c: 9, t: 50 }, { c: 5, t: 10 }].sort(ordinaClassifica);
    expect(l).toEqual([{ c: 9, t: 50 }, { c: 5, t: 10 }, { c: 5, t: 30 }]);
  });
});

describe("nomi", () => {
  it("pulisce e uniforma", () => {
    expect(pulisciNome("  mario   rossi ")).toBe("MARIO ROSSI");
    expect(chiaveNome("Màrio.")).toBe(chiaveNome("MARIO"));
  });
  it("accetta nomi di 3-12 caratteri con i segni ammessi", () => {
    expect(formatoValido("PAOLA")).toBe(true);
    expect(formatoValido("AB")).toBe(false);
    expect(formatoValido("NOMETROPPOLUNGO")).toBe(false);
    expect(formatoValido("CIAO@@")).toBe(false);
  });
  it("blocca parolacce anche camuffate, non nomi normali", () => {
    expect(nomeVietato("MERDA")).toBe(true);
    expect(nomeVietato("M3RD4")).toBe(true);
    expect(nomeVietato("PENELOPE")).toBe(false);
    expect(nomeVietato("MARIA")).toBe(false);
  });
});


describe("stop della PN (11-13 dicembre, orario di Modena)", () => {
  const imp = normalizzaImpostazioni({ periodiStop: stopPN() });
  const ora = (g: number, hhmm: string) => { const [h, m] = hhmm.split(":").map(Number) as [number, number]; return Date.UTC(2026, 11, g, h - 1, m); };   // Modena = UTC+1
  it("sono 8, validi e in ordine", () => {
    expect(imp.periodiStop).toHaveLength(8);
    expect(imp.periodiStop.every((p, i, a) => p.fine > p.inizio && (i === 0 || p.inizio >= a[i - 1]!.fine))).toBe(true);
  });
  it("il gioco è fermo durante le sessioni e attivo tra una e l'altra", () => {
    for (const [g, h] of [[11, "10:30"], [11, "12:59"], [11, "14:00"], [11, "17:30"], [12, "08:00"], [12, "09:00"], [12, "15:00"], [13, "11:45"], [13, "16:30"]] as [number, string][]) {
      expect(statoGioco(imp, ora(g, h)).attivo, `${g}/12 ${h}`).toBe(false);
    }
    for (const [g, h] of [[11, "10:00"], [11, "16:30"], [11, "20:00"], [12, "07:59"], [12, "10:40"], [12, "13:00"], [12, "16:50"], [12, "19:30"], [13, "11:00"], [13, "16:45"], [13, "17:00"]] as [number, string][])
      expect(statoGioco(imp, ora(g, h)).attivo, `${g}/12 ${h}`).toBe(true);
  });
  it("unisce senza doppioni e in ordine", () => {
    const extra = { inizio: ora(14, "10:00"), fine: ora(14, "11:00") };
    const unito = unisciStop([extra, ...stopPN().slice(0, 2)], stopPN());
    expect(unito).toHaveLength(9);
    expect(unito[0]!.inizio).toBeLessThan(unito[8]!.inizio);
    expect(unisciStop(unito, stopPN())).toHaveLength(9);
  });
});
