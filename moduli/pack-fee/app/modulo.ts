import { $, C } from "../../../app/src/scripts/area/contesto";
import { GIORNI_PACK } from "./pack.js";

// Pack delle Fee Feste: quali serate hanno acquistato (legenda in ./pack.ts, dal file di check-in)
/** Sotto il nome scrive «Pack N» e, nella sezione Social Programme delle Fee Feste, lascia solo le serate del loro pack
 *  (se il pack non è ancora noto le mostra tutte). */
export const mostraPack = (pack: number | null, pk: HTMLElement | null) => {
  const giorni = pack ? GIORNI_PACK[pack] : null;
  document.querySelectorAll<HTMLElement>("[data-giorno-fee]").forEach((el) => { el.classList.toggle("fuori-pack", !!giorni && !giorni.includes(el.dataset.giornoFee ?? "")); });   // classe e non hidden: hidden lo gestiscono gli orari
  window.dispatchEvent(new Event("pn-pack"));
  if (pack && pk && !$("riservata").classList.contains("t-rosso") && C().querySelector(".ar-profilo")?.classList.contains("c-giallo")) {
    // «Pack N» e, sotto, cosa comprende (le serate del pack, nelle due lingue)
    const NOMI: Record<string, [string, string]> = { ven: ["Ven 11 · Rezdore e Umarell", "Fri 11 · Rezdore & Umarell"], sab: ["Sab 12 · More Than Red", "Sat 12 · More Than Red"], dom: ["Dom 13 · City tour e apericena a Taglio", "Sun 13 · City tour and aperitif dinner at Taglio"] };
    const serate = (giorni ?? []).map((g) => NOMI[g]);
    const voci = serate.map((n) => `<li><span class="it">${n[0]}</span><span class="en" lang="en">${n[1]}</span></li>`).join("");
    pk.innerHTML = `<b>Pack ${pack}</b><small><span class="it">Comprende:</span><span class="en" lang="en">Includes:</span></small><ul class="ar-pack-elenco">${voci}</ul>`; pk.hidden = false;
  }
};
