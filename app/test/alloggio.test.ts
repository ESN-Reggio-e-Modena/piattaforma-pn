// Rooming nell'area: dati inventati.
import { describe, expect, it } from "vitest";
import { htmlAlloggio } from "../../moduli/rooming/app/modulo";

const testo = (k: string) => `[${k}]`;
const esc = (v: unknown) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

describe("htmlAlloggio", () => {
  it("nessun alloggio: niente riquadro", () => {
    expect(htmlAlloggio({}, testo, esc)).toBeNull();
    expect(htmlAlloggio({ alloggio: null }, testo, esc)).toBeNull();
  });
  it("camera condivisa: hotel, camera con il tipo e «sei in camera con» + i nomi", () => {
    const h = htmlAlloggio({ alloggio: { hotel: "Moderno", camera: "2", tipo: "Tripla", compagni: ["Anna Bianchi", "Luca Verdi"] } }, testo, esc)!;
    expect(h).toContain("[rooming-hotel]:</b> Moderno");
    expect(h).toContain('[rooming-camera]:</b> <span class="it">Tripla</span><span class="en" lang="en">Triple</span> 2');
    expect(h).toContain("[rooming-con]</b> Anna Bianchi, Luca Verdi");
    expect(h).not.toContain("rooming-singola");
    expect(h).not.toContain("rooming-periodo");   // un solo soggiorno: niente titoli di periodo
  });
  it("camera singola: lo dice, senza compagni", () => {
    const h = htmlAlloggio({ alloggio: { hotel: "Daunia", camera: "7", tipo: "Singola", compagni: [] } }, testo, esc)!;
    expect(h).toContain("[rooming-singola]");
    expect(h).not.toContain("rooming-con");
  });
  it("senza tipo e senza compagni (vecchio import): solo hotel e camera, nessuna affermazione", () => {
    const h = htmlAlloggio({ alloggio: { hotel: "Hotel Real Fini", camera: "12", compagni: [] } }, testo, esc)!;
    expect(h).not.toContain("rooming-singola");
    expect(h).not.toContain("rooming-con");
  });
  it("notti extra: un titolo per periodo, in ordine prima / durante / dopo", () => {
    const h = htmlAlloggio({
      alloggioPost: { hotel: "B&B", camera: "A1", tipo: "Doppia", compagni: ["Zoe Neri"] },
      alloggio: { hotel: "Moderno", camera: "2", tipo: "Singola", compagni: [] },
      alloggioPre: { hotel: "Moderno", camera: "1", tipo: "Singola", compagni: [] },
    }, testo, esc)!;
    expect(h.indexOf("[rooming-pre]")).toBeLessThan(h.indexOf("[rooming-principale]"));
    expect(h.indexOf("[rooming-principale]")).toBeLessThan(h.indexOf("[rooming-post]"));
    expect(h).toContain("B&amp;B");
  });
  it("i nomi sono sempre protetti da html", () => {
    const h = htmlAlloggio({ alloggio: { hotel: "<b>x</b>", camera: "1", compagni: ["<img src=x>"] } }, testo, esc)!;
    expect(h).not.toContain("<img");
    expect(h).toContain("&lt;img");
  });
  it("colazione: una riga per giorno con l'orario del turno, anche per chi non ha un soggiorno", () => {
    const col = [{ giorno: "sab" as const, turno: 2, inizio: "07:30", fine: "08:00" }, { giorno: "dom" as const, turno: 3, inizio: "08:00", fine: "08:30" }];
    const h = htmlAlloggio({ alloggio: { hotel: "B&B", camera: "5", compagni: [] }, colazione: col }, testo, esc)!;
    expect(h).toContain("[colazione-sab]:</b> 07:30–08:00");
    expect(h).toContain("[colazione-dom]:</b> 08:00–08:30");
    expect(h.indexOf("[rooming-hotel]")).toBeLessThan(h.indexOf("[colazione-sab]"));
    expect(htmlAlloggio({ colazione: col }, testo, esc)).toContain("[colazione-sab]");
    expect(htmlAlloggio({ colazione: [] }, testo, esc)).toBeNull();
  });
});
