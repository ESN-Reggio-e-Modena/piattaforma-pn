// Alloggio e cene di OC e Staff nell'area: dati inventati.
import { describe, expect, it } from "vitest";
import { htmlAlloggiOc } from "../../moduli/alloggi-oc/app/modulo";

const testo = (k: string) => `[${k}]`;
const esc = (v: unknown) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

describe("htmlAlloggiOc", () => {
  it("niente alloggi né cene: null", () => {
    expect(htmlAlloggiOc({}, testo, esc)).toBeNull();
    expect(htmlAlloggiOc({ ocNotti: [], ocCene: [] }, testo, esc)).toBeNull();
  });
  it("notti con chi e note, ospiti, cene con lo stato", () => {
    const h = htmlAlloggiOc({
      ocNotti: [{ notte: "Giovedì 10", dove: "Luca Verdi (via Roma)", note: "Arriva tardi", con: ["Anna Bianchi"] }],
      ocOspiti: [{ notte: "Mercoledì 9", nomi: ["Paolo Neri", "Sara Gialli"] }],
      ocCene: [{ cena: "Cena X – venerdì 11/12", stato: "turno", nota: "" }, { cena: "Apericena <Y>", stato: "pagaTu", nota: "Può venire pagando" }],
    }, testo, esc)!;
    expect(h).toContain("Giovedì 10 · [oc-dormi-da] Luca Verdi (via Roma)");
    expect(h).toContain("[turni-con]: Anna Bianchi");
    expect(h).toContain("<small>Arriva tardi</small>");
    expect(h).toContain("[oc-ospiti]");
    expect(h).toContain("Paolo Neri, Sara Gialli");
    expect(h).toContain("[oc-cena-turno]");
    expect(h).toContain("[oc-cena-paga]");
    expect(h).toContain("Apericena &lt;Y&gt;");
    expect(h).not.toContain("Può venire pagando");   // la nota ripete lo stato: non si mostra due volte
  });
  it("chi ha solo cene non vede i titoli degli alloggi", () => {
    const h = htmlAlloggiOc({ ocCene: [{ cena: "Cena X", stato: "invitato" }] }, testo, esc)!;
    expect(h).not.toContain("[oc-dormi]");
    expect(h).not.toContain("[oc-ospiti]");
    expect(h).toContain("[oc-cena-invitato]");
  });
});
