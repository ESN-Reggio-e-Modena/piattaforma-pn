// «La tua navetta» nel Social Programme di sabato: dal profilo partecipanti/{uid} (campo navettaSab), scritto dalla fonte
// «Turni navette del sabato» di moduli/navette/functions/drive/navette.ts. Modulo puro: testi ed escape arrivano da fuori (area.yaml).

export type ProfiloNavetta = {
  navettaSab?: { numero: number; ora: string; gruppo?: string; responsabili?: string[]; ritorni?: { numero: number; ora: string }[] };
};

/** L'html del riquadro; vuoto per chi non ha (ancora) una navetta: prima della sincronizzazione del foglio, o chi non è nel foglio,
 *  non deve leggere «non trovo la tua navetta». Il testo «navetta-niente» resta per chi un giorno lo vorrà mostrare. */
export const htmlNavetta = (p: ProfiloNavetta, testo: (chiave: string) => string, esc: (v: unknown) => string): string => {
  const n = p.navettaSab;
  const titolo = `<h3 class="tema-sez">${testo("navetta-titolo")}</h3>`;
  if (!n || !Number.isFinite(n.numero)) return "";
  const resp = n.responsabili?.length ? `<p class="festa-dove"><b>${testo("navetta-responsabili")}:</b> ${esc(n.responsabili.join(", "))}</p>` : "";
  const pickup = `<p class="festa-dove">${testo("navetta-pickup")}</p>`;
  const gruppo = n.gruppo ? `<p class="festa-dove"><b>${testo("navetta-gruppo")}:</b> ${esc(n.gruppo)}</p>` : "";
  const nota = `<p class="festa-dove">${testo("navetta-ritorni-nota")}</p>`;   // il ritorno è a riempimento e gli orari si comunicano sul gruppo: niente orari di ritorno qui
  // l'evidenza (con «Attenzione!» davanti, regola 12) va sull'avviso vero, non sul numero della navetta
  return `${titolo}<p class="navetta-corsa"><b>${testo("navetta-numero")} ${esc(n.numero)}</b> · ${testo("navetta-partenza")} <b>${esc(n.ora)}</b></p>`
    + `${pickup}${gruppo}${resp}<p class="evidenzia" role="note">${testo("navetta-puntuale")}</p>${nota}`;
};
