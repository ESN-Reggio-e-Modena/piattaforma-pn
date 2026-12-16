// Turni di OC e Staff nell'area (R18): solo il gruppo oc li può leggere (le regole del modulo lo impongono).
// Si ascoltano in tempo reale i turni dove compare il mio uid e si disegnano nella sezione «Turni» (app/Sezione.astro).
import { auth } from "../../../app/src/lib/firebase";
import { $, ascolti, coppia, dati, en, esc } from "../../../app/src/scripts/area/contesto";
import type { Fs } from "../../../app/src/scripts/area/liveArea";
import { calendarioTurni, colleghi, raggruppaTurni, romaOra, serataDi, statoTurno, type Turno } from "./turni";

export const avviaTurniLive = ({ db, collection, onSnapshot, query, where }: Fs, uid: string): void => {
  if (auth.currentUser?.uid !== uid) return;   // il codice arriva a scaricamento finito: se nel frattempo la persona è uscita, non si ascolta nulla
  let ultimi: Turno[] = [], disegnato = "";
  let sceltoKey = "";   // turno toccato nel calendario: le sue info compaiono sotto il calendario
  const chiave = (t: Turno) => `${t.giorno}|${t.inizio}|${t.fine}|${t.attivita}`;
  let apertiGiorni: Set<string> | null = null;   // tendine dei giorni aperte (all'inizio tutte chiuse); si ricorda anche quando l'elenco si ridisegna
  const T = (k: string) => coppia(dati.testi[k]!);
  const data = (g: string, lungo = false) => new Date(`${g}T12:00:00`).toLocaleDateString(en() ? "en-GB" : "it-IT", lungo ? { weekday: "long", day: "numeric", month: "long" } : { weekday: "short", day: "numeric", month: "short" });
  const voce = (t: Turno & { stato: string }) => {
    const con = colleghi(t, uid);
    const sotto = [con.length ? `${T("turni-con")}: ${esc(con.join(", "))}` : "", ...[t.luogo, t.note].filter(Boolean).map((x) => esc(String(x)))].filter(Boolean).join(" · ");
    return `<li class="${t.stato === "inCorso" ? "in-corso" : t.stato === "finito" ? "finito" : ""}"><span class="turni-ora">${esc(t.inizio)}–${esc(t.fine)}${serataDi(t) !== t.giorno ? ` (${T("turni-notte")})` : ""}</span>`
      + `${t.stato === "inCorso" ? ` · ${T("turni-in-corso")}` : ""}<b class="turni-att">${esc(t.attivita)}</b>`
      + `${t.descrizione ? `<span class="turni-cosa">${esc(t.descrizione).replace(/\n/g, "<br>")}</span>` : ""}${sotto ? `<small>${sotto}</small>` : ""}</li>`;
  };
  const ore = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  /** Calendario dei miei turni nei tre giorni: colonne = giorni, righe = ore, un blocco per turno (la notte sta con la sera prima). */
  const calendario = () => {
    const c = calendarioTurni(ultimi);
    if (!c) return "";
    const scelto = ultimi.find((t) => chiave(t) === sceltoKey);
    const info = scelto ? `<div class="cal-info"><button type="button" class="cal-chiudi" aria-label="Chiudi">×</button><ul class="turni-lista">${voce({ ...scelto, stato: statoTurno(scelto, romaOra(new Date())) })}</ul></div>` : "";
    const PX = 30, alto = ((c.a - c.da) / 60) * PX, ora = romaOra(new Date());
    const righe = Array.from({ length: (c.a - c.da) / 60 }, (_, i) => `<i style="top:${i * PX}px"><span>${ore(c.da + i * 60)}</span></i>`).join("");
    // barra dell'ora attuale: sta nella colonna del giorno in corso (la notte dopo mezzanotte è ancora della sera prima) e scorre con il tempo
    const [dRoma, hRoma] = ora.split(" "), mRoma = Number(hRoma!.slice(0, 2)) * 60 + Number(hRoma!.slice(3, 5));
    const adesso = hRoma! < "06:00" ? { giorno: new Date(Date.parse(`${dRoma}T12:00:00Z`) - 864e5).toISOString().slice(0, 10), min: mRoma + 1440 } : { giorno: dRoma!, min: mRoma };
    const barra = (giorno: string) => (adesso.giorno === giorno && adesso.min >= c.da && adesso.min <= c.a ? `<div class="cal-adesso" style="top:${((adesso.min - c.da) / 60) * PX}px" aria-hidden="true"></div>` : "");
    const etichetta = adesso.min >= c.da && adesso.min <= c.a && c.giorni.some((g) => g.giorno === adesso.giorno) ? `<em class="cal-adesso-ora" style="top:${((adesso.min - c.da) / 60) * PX}px">${esc(hRoma!)}</em>` : "";
    const colonne = c.giorni.map((g) => `<div class="cal-col"><b class="cal-giorno">${esc(data(g.giorno))}</b><div class="cal-corpo" style="height:${alto}px">${barra(g.giorno)}`
      + g.blocchi.map((b) => {
        const h = Math.max(((b.a - b.da) / 60) * PX - 2, 16), stato = statoTurno(b.turno, ora);
        return `<button type="button" class="cal-turno ${stato === "inCorso" ? "in-corso" : stato === "finito" ? "finito" : ""}${chiave(b.turno) === sceltoKey ? " scelto" : ""}" data-k="${esc(chiave(b.turno))}" aria-expanded="${chiave(b.turno) === sceltoKey}" style="top:${((b.da - c.da) / 60) * PX}px;height:${h}px;left:${(b.corsia / b.corsie) * 100}%;width:${100 / b.corsie}%" title="${esc(b.turno.inizio)}–${esc(b.turno.fine)} ${esc(b.turno.attivita)}">`
          + `${h >= 30 ? `<small>${esc(b.turno.inizio)}–${esc(b.turno.fine)}</small>` : ""}<span>${esc(b.turno.attivita)}</span></button>`;
      }).join("") + "</div></div>").join("");
    return `<div class="turni-cal"><h3 class="turni-giorno">${T("turni-calendario")}</h3><div class="cal-wrap"><div class="cal-griglia"><div class="cal-ore"><b class="cal-giorno">&nbsp;</b><div class="cal-corpo" style="height:${alto}px">${righe}${etichetta}</div></div>${colonne}</div>${info}</div></div>`;
  };
  const disegna = () => {
    const r = raggruppaTurni(ultimi, new Date());
    const ora = r.inCorso[0], dopo = r.prossimo;
    const evid = ora ? `<p class="evidenzia">${T("turni-adesso")}: <b>${esc(ora.attivita)}</b>, ${T("turni-fino")} ${esc(ora.fine)}.</p>`
      : dopo ? `<p class="evidenzia">${T("turni-prossimo")}: <b>${esc(dopo.attivita)}</b>, ${esc(data(dopo.giorno))} ${T("turni-alle")} ${esc(dopo.inizio)}.</p>` : "";
    const html = evid + calendario() + r.giorni.map((g) => `<details class="turni-tendina" data-g="${g.giorno}"${(apertiGiorni ? apertiGiorni.has(g.giorno) : false) ? " open" : ""}><summary><span>${esc(data(g.giorno, true))}</span><em>${g.turni.length}</em></summary><ul class="turni-lista">${g.turni.map(voce).join("")}</ul></details>`).join("")
      + (r.finiti.length ? `<details class="turni-finiti turni-tendina"><summary><span>${T("turni-finiti")}</span><em>${r.finiti.length}</em></summary><ul class="turni-lista">${r.finiti.map((t) => voce(t).replace('<span class="turni-ora">', `<span class="turni-ora">${esc(data(serataDi(t)))} · `)).join("")}</ul></details>` : "");
    const el = $("turni-lista");
    if (disegnato !== html) {   // confronto con l'ultimo HTML scritto (innerHTML riletto dal browser non è mai identico)
      disegnato = html;
      const aperto = el.querySelector("details.turni-finiti")?.hasAttribute("open");
      el.innerHTML = html;
      if (aperto) el.querySelector("details.turni-finiti")?.setAttribute("open", "");
    }
    $("turni-vuoto").hidden = ultimi.length > 0;
    posizionaInfo();
  };
  /** Il box con le info sta sopra il calendario, vicino al turno toccato (sotto di lui, o sopra se non c'è posto). */
  const posizionaInfo = () => {
    const el = $("turni-lista"), info = el.querySelector<HTMLElement>(".cal-info"), blocco = el.querySelector<HTMLElement>(".cal-turno.scelto"), wrap = el.querySelector<HTMLElement>(".cal-wrap");
    if (!info || !blocco || !wrap) return;
    const w = wrap.getBoundingClientRect(), b = blocco.getBoundingClientRect(), h = info.offsetHeight;
    let top = b.bottom - w.top + 6;
    if (top + h > w.height) top = b.top - w.top - h - 6;
    info.style.top = `${Math.max(0, Math.min(top, w.height - h))}px`;
  };
  // toccando un turno nel calendario si vedono le sue info (di nuovo, o la ×, le chiude)
  $("turni-lista").addEventListener("click", (e) => {
    const t = e.target as HTMLElement, b = t.closest<HTMLElement>(".cal-turno");
    if (b) sceltoKey = sceltoKey === b.dataset.k ? "" : b.dataset.k ?? "";
    else if (t.closest(".cal-chiudi")) sceltoKey = "";
    else return;
    disegna();
    if (sceltoKey) $("turni-lista").querySelector(".cal-info")?.scrollIntoView({ block: "nearest", behavior: "smooth" });   // le info compaiono sotto il calendario: si porta in vista
  });
  // l'apertura delle tendine dei giorni si ricorda (toggle non risale: si ascolta in cattura)
  $("turni-lista").addEventListener("toggle", () => { apertiGiorni = new Set([...$("turni-lista").querySelectorAll<HTMLDetailsElement>("details[data-g]")].filter((d) => d.open).map((d) => d.dataset.g!)); }, true);
  ascolti.aggiungi(onSnapshot(query(collection(db, "turni"), where("persone", "array-contains", uid)), (s) => {
    ultimi = s.docs.map((d) => d.data() as Turno);
    disegna();
  }, () => {}));
  // il turno «in corso» cambia con l'ora anche senza modifiche nel database
  const giro = window.setInterval(disegna, 60_000);
  ascolti.aggiungi(() => window.clearInterval(giro));
};
