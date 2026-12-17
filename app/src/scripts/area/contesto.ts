// Aiutanti comuni dell'area riservata: i dati della pagina (testi IT/EN), scorciatoie per il DOM e gli ascolti da staccare all'uscita.
// Non importa Firebase: è il pezzo che tutti gli altri file dell'area possono usare senza costi.
import type { Programma } from "../../schemi";

export type Testo = { it: string; en: string };
type DatiPagina = { testi: Record<string, Testo>; versioneInformativa: string; programma: Programma["giorni"] };
// Il pannello /admin importa i moduli accesi (che a loro volta importano questo file) e lì #dati-pagina non esiste:
// si legge solo se c'è, così importare gli aiutanti dell'area fuori dall'area non fa errori.
const sorgenteDati = document.getElementById("dati-pagina")?.textContent;
export const dati: DatiPagina = sorgenteDati
  ? (JSON.parse(sorgenteDati) as DatiPagina)
  : { testi: {}, versioneInformativa: "", programma: [] };
export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
export const en = () => document.documentElement.getAttribute("data-lang") === "en";
export const testo = (k: string) => (dati.testi[k] ? (en() ? dati.testi[k].en : dati.testi[k].it) : k).replace(/<[^>]*>/g, "");
import { collegaLink, esc } from "./testo";
export const coppia = (v: Testo) => `<span class="it">${esc(v.it)}</span><span class="en" lang="en">${esc(v.en)}</span>`;
export { esc };
/** Come coppia(), ma i link https nel testo sono cliccabili (avvisi con Google Maps). */
export const coppiaLink = (v: Testo) => `<span class="it">${collegaLink(esc(v.it))}</span><span class="en" lang="en">${collegaLink(esc(v.en))}</span>`;
/** Riquadro dei contenuti dell'area e un suo campo (`data-campo`). */
export const C = () => $("contenuto");
export const campo = (n: string) => C().querySelector<HTMLElement>(`[data-campo="${n}"]`);

/** Gli ascolti in tempo reale aperti (Firestore): si chiudono tutti insieme quando la persona esce. */
export const ascolti = {
  lista: [] as (() => void)[],
  aggiungi(stacca: () => void) { this.lista.push(stacca); },
  stacca() { this.lista.forEach((f) => f()); this.lista = []; },
};
