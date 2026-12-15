// Alloggio e cene di OC e Staff nell'area: dal profilo partecipanti/{uid} (ocNotti, ocOspiti, ocCene), scritti da
// strumenti/importa-alloggi-oc.ts. Modulo puro: testi ed escape arrivano da fuori (testi IT/EN in comunicazione/contenuti/area.yaml).

export type ProfiloOc = {
  ocNotti?: { notte: string; dove: string; note?: string; con?: string[] }[];
  ocOspiti?: { notte: string; nomi: string[] }[];
  ocCene?: { cena: string; stato: "turno" | "invitato" | "pagaTu"; nota?: string }[];
};

const STATO = { turno: "oc-cena-turno", invitato: "oc-cena-invitato", pagaTu: "oc-cena-paga" } as const;

/** L'html dentro la sezione, o null se la persona non ha né alloggi né cene (si mostra il testo «niente»). */
export const htmlAlloggiOc = (p: ProfiloOc, testo: (chiave: string) => string, esc: (v: unknown) => string): string | null => {
  const notti = p.ocNotti ?? [], ospiti = p.ocOspiti ?? [], cene = p.ocCene ?? [];
  if (!notti.length && !ospiti.length && !cene.length) return null;
  const li = (titolo: string, ...sotto: string[]) => `<li><b class="turni-att">${titolo}</b>${sotto.filter(Boolean).map((s) => `<small>${s}</small>`).join("")}</li>`;
  const blocco = (chiave: string, voci: string[]) => (voci.length ? `<h3 class="turni-giorno${chiave === "oc-cene" ? " titolo-cene" : ""}">${testo(chiave)}</h3><ul class="turni-lista">${voci.join("")}</ul>` : "");
  return blocco("oc-dormi", notti.map((n) => li(
    `${esc(n.notte)} · ${testo("oc-dormi-da")} ${esc(n.dove)}`,
    n.con?.length ? `${testo("turni-con")}: ${esc(n.con.join(", "))}` : "",
    n.note ? esc(n.note) : "",
  )))
    + blocco("oc-ospiti", ospiti.map((o) => li(esc(o.notte), esc(o.nomi.join(", ")))))
    + blocco("oc-cene", cene.map((c) => li(esc(c.cena), testo(STATO[c.stato]), c.nota && c.stato !== "pagaTu" ? esc(c.nota) : "")));
};
