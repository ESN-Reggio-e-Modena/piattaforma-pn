// Il rooming nell'area: dove dormi e con chi (profilo partecipanti/{uid}: alloggio, e per chi ha le notti extra alloggioPre / alloggioPost).
// Modulo puro: i testi e l'escape arrivano da fuori, così si prova senza pagina. I testi IT/EN stanno in comunicazione/contenuti/area.yaml.

export type Soggiorno = { hotel?: string; camera?: string; compagni?: string[]; tipo?: string };
/** Turno colazione dell'hotel (strumenti/importa-colazioni.ts): sabato e domenica, con l'orario del turno. */
export type Colazione = { giorno: "sab" | "dom"; turno?: number; inizio: string; fine: string };
export type ProfiloAlloggio = { alloggio?: Soggiorno | null; alloggioPre?: Soggiorno | null; alloggioPost?: Soggiorno | null; colazione?: Colazione[] | null };

const TIPO_EN: Record<string, string> = { singola: "Single", doppia: "Double", matrimoniale: "Double", twin: "Twin", tripla: "Triple", quadrupla: "Quadruple" };

/** Un soggiorno: hotel, camera (con il tipo) e «sei in camera singola» oppure «sei in camera con…». */
const soggiorno = (s: Soggiorno, testo: (chiave: string) => string, esc: (v: unknown) => string): string => {
  const tipo = (s.tipo ?? "").trim(), tipoKey = tipo.toLowerCase();
  // Il numero riparte da 1 per ogni tipo di stanza (come nel foglio del WG): si mostra «Tripla 2», non un numero di porta.
  const nome = tipo ? `<span class="it">${esc(tipo)}</span><span class="en" lang="en">${esc(TIPO_EN[tipoKey] ?? tipo)}</span>${s.camera ? ` ${esc(s.camera)}` : ""}` : esc(s.camera);
  const compagni = (s.compagni ?? []).filter(Boolean);
  const riga = (html: string) => `<p>${html}</p>`;
  return riga(`<b>${testo("rooming-hotel")}:</b> ${esc(s.hotel)}`)
    + (s.camera || tipo ? riga(`<b>${testo("rooming-camera")}:</b> ${nome}`) : "")
    + (compagni.length ? riga(`<b>${testo("rooming-con")}</b> ${compagni.map(esc).join(", ")}`) : tipoKey === "singola" ? riga(testo("rooming-singola")) : "");
};

/** Una riga per giorno: «Colazione di sabato 12/12: 07:30–08:00». I giorni sconosciuti si saltano. */
const colazioni = (c: readonly Colazione[], testo: (chiave: string) => string, esc: (v: unknown) => string): string =>
  c.filter((x) => x.giorno === "sab" || x.giorno === "dom").map((x) => `<p class="rooming-colazione"><b>${testo(`colazione-${x.giorno}`)}:</b> ${esc(x.inizio)}–${esc(x.fine)}</p>`).join("");

/** L'html del riquadro (stesso id del segnaposto «File in arrivo»), o null se la persona non ha né un alloggio né una colazione. */
export const htmlAlloggio = (p: ProfiloAlloggio, testo: (chiave: string) => string, esc: (v: unknown) => string): string | null => {
  const tappe: [string, Soggiorno | null | undefined][] = [["rooming-pre", p.alloggioPre], ["rooming-principale", p.alloggio], ["rooming-post", p.alloggioPost]];
  const presenti = tappe.filter((t): t is [string, Soggiorno] => !!t[1]?.hotel);
  const colazione = colazioni(p.colazione ?? [], testo, esc);
  if (!presenti.length && !colazione) return null;
  // un solo soggiorno: niente titoli; con le notti extra ognuno ha il suo periodo
  const corpo = presenti.map(([chiave, s]) => (presenti.length > 1 ? `<h4 class="rooming-periodo">${testo(chiave)}</h4>` : "") + soggiorno(s, testo, esc)).join("");
  return `<div class="rooming-dati" id="rooming-off">${corpo}${colazione}</div>`;
};
