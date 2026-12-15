// Sezioni dell'area che compaiono solo a certe ore (fuso dell'edizione):
// il gate è nel nucleo, così un modulo con data-orario funziona anche senza il modulo social.
// Da localhost, /area?giorno=AAAA-MM-GGTHH:MM fa vedere l'area come in quel momento.
import { EDIZIONE } from "../../lib/edizione";
import { costruisciMenu } from "./menu";

/** «AAAA-MM-GGTHH:MM» di adesso nel fuso dell'edizione. */
const adessoLocale = (): string => {
  if (["localhost", "127.0.0.1"].includes(location.hostname)) {
    const prova = new URLSearchParams(location.search).get("giorno");
    if (prova && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(prova)) return prova;
  }
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: EDIZIONE.fuso, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
};

/** Chi ha il ruolo dev o comunicazione vede sempre tutte le sezioni, anche quelle a orario. */
let vediTutto = false;
export const mostraTutteLeSezioni = (si: boolean) => { vediTutto = si; aggiornaOrari(); };

const aggiornaOrari = () => {
  const ora = vediTutto ? "" : adessoLocale();
  let cambiato = false;
  document.querySelectorAll<HTMLElement>("#riservata [data-orario]").forEach((s) => {
    let dentro: boolean;
    const box = s.querySelectorAll<HTMLElement>("[data-finestra]");
    if (box.length) {
      box.forEach((t) => { t.hidden = !vediTutto && !((!t.dataset.dal || ora >= t.dataset.dal) && (!t.dataset.al || ora < t.dataset.al)); });
      dentro = vediTutto || [...box].some((t) => !t.hidden && !t.classList.contains("fuori-pack"));
    } else dentro = vediTutto || (!s.dataset.dal || ora >= s.dataset.dal) && (!s.dataset.al || ora <= s.dataset.al);
    if (s.classList.contains("fuori-orario") === dentro) { s.classList.toggle("fuori-orario", !dentro); cambiato = true; }
  });
  if (cambiato) costruisciMenu();
};

export const avviaOrari = () => { aggiornaOrari(); setInterval(aggiornaOrari, 60_000); window.addEventListener("pn-pack", aggiornaOrari); };
