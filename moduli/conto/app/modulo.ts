// Conto alla rovescia in cima all'area riservata: stesso conteggio e stessi momenti del timer della pagina pubblica (public/sito.js).
// Prima dell'accoglienza (venerdì 11 dicembre, 10:30 ora di Roma) conta i giorni, le ore, i minuti e i secondi; poi dice «Giorno 1/2/3»;
// dalla mezzanotte di domenica 13 (cioè 00:00 del 14, ora di Roma) dice che la PN si è conclusa.
// Per vederlo in anteprima, come nella pagina pubblica: /area?anteprima=1|2|3 (giorno) oppure 4 (conclusa).
import { EDIZIONE } from "../../../app/src/lib/edizione";
import { oraLocale } from "../../../app/src/lib/date";
import { coppia } from "../../../app/src/scripts/area/contesto";

const START = oraLocale(EDIZIONE.inizio, "00:00").getTime();
const ACCOGLIENZA = oraLocale(EDIZIONE.inizio, "10:30").getTime();
const END = oraLocale(EDIZIONE.fine, "23:59").getTime() + 60_000;   // mezzanotte del giorno dopo
const PROVA = parseInt(new URLSearchParams(location.search).get("anteprima") ?? "", 10);

type Stato = { fase: "prima"; d: number; h: number; m: number; s: number } | { fase: "giorno"; g: number } | { fase: "fine" };

const stato = (adesso: number): Stato => {
  if (PROVA >= 1 && PROVA <= 3) return { fase: "giorno", g: PROVA };
  if (PROVA === 4 || adesso >= END) return { fase: "fine" };
  if (adesso >= ACCOGLIENZA) return { fase: "giorno", g: Math.min(3, Math.floor((adesso - START) / 86_400_000) + 1) };
  const s = Math.floor((ACCOGLIENZA - adesso) / 1000);
  return { fase: "prima", d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
};

const due = (n: number) => String(n).padStart(2, "0");

/** Il canarino dell'area pubblica (public/sito.js): arriva in volo da destra, rallenta, chiude le ali e si ferma sul timer. */
const avviaVolo = (box: HTMLElement) => {
  const sede = box;
  const v = sede.querySelector<HTMLElement>(".conto-volo"); if (!v) return;
  const near = v.querySelector<HTMLElement>(".l-near")!, far = v.querySelector<HTMLElement>(".l-far")!, body = v.querySelector<HTMLElement>(".l-body")!;
  const chiudiAli = (ms: number) => {
    [near, far, body].forEach((im) => im.getAnimations().forEach((a) => a.cancel()));
    near.animate([{ transform: "rotate(-10deg)" }, { transform: "rotate(30deg) scale(0.7, 0.5)", opacity: 0.6 }], { duration: ms, easing: "ease-in-out", fill: "forwards" });
    far.animate([{ transform: "rotate(10deg)" }, { transform: "rotate(-24deg) scale(0.6, 0.45)", opacity: 0 }], { duration: ms, easing: "ease-in-out", fill: "forwards" });
  };
  const posato = sede.querySelector<HTMLElement>(".conto-posato");
  if (!v.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) { v.hidden = true; return; }
  const w = v.getBoundingClientRect().width || 58, partenza = Math.max(260, innerWidth - v.getBoundingClientRect().left + w);
  const P: [number, number][] = [[partenza, -60], [partenza * 0.66, -130], [w * 1.3, -60], [0, 0]];
  const bez = (t: number, k: 0 | 1) => { const u = 1 - t; return u * u * u * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t ** 3 * P[3][k]; };
  const N = 120, ARR = 0.86, FIN = 16, frames: Keyframe[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, tt = Math.min(1, t / ARR), s = 1 - Math.pow(1 - tt, 2.4);
    const x = bez(s, 0), y = bez(s, 1), s2 = Math.min(1, s + 0.01), dx = bez(s2, 0) - x, dy = bez(s2, 1) - y;
    let ang = dx === 0 && dy === 0 ? FIN : Math.atan2(dy, -dx) * 180 / Math.PI * 0.45;
    let e = tt < 0.7 ? 0 : (tt - 0.7) / 0.3; e = e * e * (3 - 2 * e); ang = ang * (1 - e) + FIN * e;
    const bob = Math.sin(tt * 2 * Math.PI * 6.5) * 4 * (1 - tt);
    frames.push({ offset: t, opacity: t < 0.05 ? t / 0.05 : t < 0.9 ? 1 : Math.max(0, 1 - (t - 0.9) / 0.1), transform: `translate(${x.toFixed(1)}px, ${(y + bob).toFixed(1)}px) rotate(${ang.toFixed(1)}deg)` });
  }
  const D = 600, T = 2200, anim = v.animate(frames, { duration: T, delay: D, easing: "linear", fill: "both" });
  // il canarino posato compare mentre quello in volo chiude le ali: dissolvenza incrociata (come nella pagina pubblica)
  posato?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: T * 0.12, delay: D + T * 0.88, easing: "ease-in-out", fill: "backwards" });
  const rallenta = () => {
    const t = anim.currentTime == null ? 0 : (Number(anim.currentTime) - D) / T;
    if (t < 0.74) {
      const rate = t < 0.6 ? 1 : Math.max(0.45, 1 - (t - 0.6) * 2.4);
      [near, far, body].forEach((im) => im.getAnimations().forEach((a) => { a.playbackRate = rate; }));
      requestAnimationFrame(rallenta);
    } else chiudiAli(280);
  };
  requestAnimationFrame(rallenta);
};

export const avviaConto = () => {
  const box = document.getElementById("conto-area"); if (!box) return;
  const num = (id: string) => document.getElementById(id)!;
  const celle = box.querySelector<HTMLElement>(".cells")!, etichetta = box.querySelector<HTMLElement>(".label")!, msg = box.querySelector<HTMLElement>(".msg")!;
  avviaVolo(box);
  const originale = etichetta.innerHTML;
  let ultimo = "";
  const tick = () => {
    const st = stato(Date.now());
    if (st.fase === "prima") {
      if (ultimo !== "prima") { ultimo = "prima"; box.classList.remove("cd-stato", "cd-fine"); etichetta.innerHTML = originale; celle.hidden = false; msg.hidden = true; }
      num("cda-d").textContent = String(st.d); num("cda-h").textContent = due(st.h); num("cda-m").textContent = due(st.m); num("cda-s").textContent = due(st.s);
      return;
    }
    const chiave = st.fase + (st.fase === "giorno" ? st.g : "");
    if (chiave === ultimo) return; ultimo = chiave;
    box.classList.add("cd-stato"); celle.hidden = true; msg.hidden = false; box.classList.toggle("cd-fine", st.fase === "fine");
    if (st.fase === "giorno") {
      etichetta.innerHTML = coppia({ it: "La PN è iniziata", en: "The PN has started" });
      msg.innerHTML = coppia({ it: `Giorno ${st.g}`, en: `Day ${st.g}` });
    } else {
      msg.innerHTML = coppia({ it: "La PN si è conclusa", en: "The PN is over" });
      etichetta.innerHTML = coppia({ it: "Grazie a tutte le sezioni!", en: "Thank you, sections!" });
    }
  };
  tick(); setInterval(tick, 1000);
};
