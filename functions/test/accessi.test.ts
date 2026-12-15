import { describe, expect, it } from "vitest";
import { alloggiDelProfilo, eAccountProva, riepilogoAccessi } from "../src/lib/accessi.js";

describe("account di prova", () => {
  it("si riconoscono dall'indirizzo e non contano nei totali", () => {
    expect(eAccountProva("prova-fee@example.com")).toBe(true);
    expect(eAccountProva("mario.rossi@example.com")).toBe(false);
    expect(eAccountProva("prova-fee@example.org")).toBe(false);
    const r = riepilogoAccessi([{ uid: "a", email: "prova-oc@example.com", badge: true }, { uid: "b", email: "vero@example.org" }], [{ uid: "a", ultimoAccesso: 5 }], new Set());
    expect(r).toMatchObject({ totale: 1, acceduti: 0, nonAcceduti: 1, badge: 0 });
    expect(r.righe.find((x) => x.uid === "a")?.prova).toBe(true);
    expect(r.righe).toHaveLength(2);
  });
});

describe("chi ha fatto l'accesso", () => {
  it("conta acceduti e non, con ordine per cognome e consenso", () => {
    const r = riepilogoAccessi(
      [{ uid: "b", cognome: "Verdi", nome: "Anna", badge: true, pack: 4, intolleranze: ["gluten-free", "lactose-free"] }, { uid: "a", cognome: "Bianchi", nome: "Luca" }, { uid: "c", cognome: "Rossi", nome: "Mia" }],
      [{ uid: "a", ultimoAccesso: 1000 }, { uid: "b", ultimoAccesso: null }],
      new Set(["a"]),
    );
    expect(r).toMatchObject({ totale: 3, acceduti: 1, nonAcceduti: 2, badge: 1 });
    expect(r.righe.map((x) => x.uid)).toEqual(["a", "c", "b"]);
    expect(r.righe[0]).toMatchObject({ acceduto: true, ultimoAccesso: 1000, consenso: true });
    expect(r.righe[1]).toMatchObject({ acceduto: false, ultimoAccesso: null, consenso: false, badge: false });
    expect(r.righe[2].badge).toBe(true);
    expect(r.righe.map((x) => x.pack)).toEqual([null, null, 4]);
    expect(r.righe.map((x) => x.intolleranze)).toEqual([[], [], ["gluten-free", "lactose-free"]]);
  });
});

describe("dove dormono", () => {
  it("unisce rooming (Pre, principale, Post) e notti di OC e Staff", () => {
    expect(alloggiDelProfilo({ alloggio: { hotel: "Hotel Uno", camera: "2", tipo: "Doppia", compagni: ["Anna Verdi", ""] }, alloggioPost: { hotel: "B&B Due" }, ocNotti: [{ notte: "Giovedì 10", dove: "Casa di prova", con: ["Luca Bianchi"] }] }))
      .toEqual([
        { periodo: "", hotel: "Hotel Uno", camera: "Doppia 2", con: ["Anna Verdi"] },
        { periodo: "Post", hotel: "B&B Due", camera: "", con: [] },
        { periodo: "Giovedì 10", hotel: "Casa di prova", camera: "", con: ["Luca Bianchi"] },
      ]);
  });
  it("senza alloggio l'elenco è vuoto", () => { expect(alloggiDelProfilo({})).toEqual([]); });
  it("arriva nelle righe del riepilogo", () => {
    const r = riepilogoAccessi([{ uid: "a", alloggi: [{ periodo: "", hotel: "Hotel Uno", camera: "1", con: [] }] }, { uid: "b" }], [], new Set());
    expect(r.righe.map((x) => x.alloggi.length)).toEqual([1, 0]);
  });
});

