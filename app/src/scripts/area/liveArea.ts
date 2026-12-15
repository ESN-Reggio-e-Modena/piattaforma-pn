// Parti dell'area che si aggiornano in tempo reale (Firestore): contenuti live, turni dell'OC, avvisi e «adesso / dopo».
import { auth } from "../../lib/firebase";
import { EDIZIONE } from "../../lib/edizione";
import { oraLocale } from "../../lib/date";
import { adessoEDopo } from "./adessoDopo";
import { htmlAlloggio, htmlAlloggiOc, htmlNavetta } from "./moduli";
import { $, ascolti, coppia, coppiaLink, dati, en, esc } from "./contesto";
import { linkDocumenti, sezioneSpenta, vistaLive } from "./live";
import { calendarioTurni, colleghi, raggruppaTurni, romaOra, serataDi, statoTurno, type Turno } from "../turni";
import { C } from "./contesto";
import { costruisciMenu } from "./menu";
import { moduloAcceso } from "../../../../generato/moduli.generati";

// Firestore (il pezzo più pesante dell'SDK) arriva solo dopo l'accesso: prima basta Auth per il login.
export const firestore = () => Promise.all([import("firebase/firestore"), import("../../lib/db")]).then(([f, { db }]) => ({ ...f, db }));
export type Fs = Awaited<ReturnType<typeof firestore>>;

/** Accende gli ascolti live; la promessa si risolve quando sono arrivati i primi dati (o un errore) di entrambi. */
export const avviaLive = ({ db, collection, doc, limit, onSnapshot, orderBy, query, where }: Fs, p: Record<string, any>, gruppo: string): Promise<unknown> => {
  const primo = () => { let fatto: () => void = () => {}; const pr = new Promise<void>((ok) => (fatto = ok)); return { pr, fatto }; };
  const liveArrivato = primo(), avvisiArrivati = primo();
  // contenuti live: rooming. Dal pannello si può spegnere (roomingPubblicato = false):
  // in quel caso torna il riquadro "in arrivo" originale.
  const originale: Record<string, string> = {};
  const sostituisci = (id: string, html: string | null) => {
    const el = document.getElementById(id); if (!el) return;
    originale[id] ??= el.outerHTML;
    const nuovo = html ?? originale[id];
    if (el.outerHTML !== nuovo) el.outerHTML = nuovo;
  };
  ascolti.aggiungi(onSnapshot(doc(db, "live", "area"), (s) => {
    const live = { ...vistaLive(s.data() ?? {}) };
    // documenti su Canva: il link del pannello, se c'è; altrimenti resta quello della pagina
    const doc_ = linkDocumenti(s.data() ?? {});
    C().querySelectorAll<HTMLAnchorElement>("a[data-link-live]").forEach((a) => {
      a.dataset.hrefOriginale ??= a.getAttribute("href") ?? "";
      a.href = doc_[a.dataset.linkLive ?? ""] || a.dataset.hrefOriginale;
    });
    sostituisci("rooming-off", live.roomingPubblicato ? htmlAlloggio(p, (k) => coppia(dati.testi[k]!), (v) => esc(String(v ?? ""))) : null);
    // sezioni spente dal pannello per la mia area (chi ha un ruolo organizzativo le vede sempre, per controllarle)
    void auth.currentUser?.getIdTokenResult().then(({ claims }) => {
      const staff = ["comunicazione", "organizzatore", "dev"].some((r) => claims[r] === true);
      document.querySelectorAll<HTMLElement>("#riservata [data-sezione]").forEach((el) => el.classList.toggle("spenta", !staff && sezioneSpenta(s.data() ?? {}, el.dataset.sezione!, gruppo)));
      costruisciMenu();
    });
    liveArrivato.fatto();
  }, liveArrivato.fatto));

  // la tua navetta del sabato (tutti i gruppi): dal profilo già letto, nei box di sabato del Social Programme
  // Si ascolta il profilo: chi ha l'app aperta da prima della sincronizzazione del foglio vede la navetta senza ricaricare.
  // Una chiave mancante in area.yaml mostra la chiave, non ferma l'area.
  let navettaDisegnata = "";
  const disegnaNavetta = (prof: Record<string, any>) => {
    // «navetta-pickup» contiene un link: viene dal nostro area.yaml, quindi si mette come html (le altre voci restano testo)
    const html = htmlNavetta(prof, (k) => { const v = dati.testi[k] ?? { it: k, en: k }; return k === "navetta-pickup" ? `<span class="it">${v.it}</span><span class="en" lang="en">${v.en}</span>` : coppia(v); }, (v) => esc(String(v ?? "")));
    if (html === navettaDisegnata) return;
    navettaDisegnata = html;
    document.querySelectorAll<HTMLElement>("#riservata [data-navetta]").forEach((el) => { el.innerHTML = html; el.hidden = !html; });
  };
  disegnaNavetta(p);
  if (auth.currentUser) ascolti.aggiungi(onSnapshot(doc(db, "partecipanti", auth.currentUser.uid), (s) => disegnaNavetta(s.data() ?? {}), () => {}));

  // alloggio e cene OC: solo se il modulo alloggi-oc è acceso.
  if (gruppo === "oc" && moduloAcceso("alloggi-oc")) {
    // dal profilo già letto (li scrive strumenti/importa-alloggi-oc.ts), non serve un ascolto in più
    const alloggiOc = htmlAlloggiOc(p, (k) => coppia(dati.testi[k]!), (v) => esc(String(v ?? "")));
    $("alloggi-oc").innerHTML = alloggiOc ?? "";
    $("alloggi-oc-vuoto").hidden = !!alloggiOc;
  }

  // turni (R18): solo il gruppo oc li può leggere e solo se il modulo turni è acceso.
  if (gruppo === "oc" && moduloAcceso("turni")) {
    const uid = auth.currentUser!.uid;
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
  }

  // bacheca: gli avvisi in tempo reale (ultimi 20 del mio gruppo), ognuno con il titolo e sotto il testo
  const q = query(collection(db, "avvisi"), where("pubblicato", "==", true), where("visibileA", "array-contains", gruppo), orderBy("creato", "desc"), limit(20));
  ascolti.aggiungi(onSnapshot(q, (s) => {
    const ul = $("avvisi");
    ul.innerHTML = s.docs.map((d) => {
      const a = d.data();
      const testo = a.testo && (String(a.testo.it ?? "").trim() || String(a.testo.en ?? "").trim()) ? `<p class="av-testo">${coppiaLink(a.testo)}</p>` : "";   // il testo solo se c'è
      // un avviso con una sezione (es. «social») si può toccare per andarci
      const vai = typeof a.url === "string" && /^\/[A-Za-z0-9/_#?=&.-]{0,100}$/.test(a.url) && !a.url.startsWith("//") ? ` data-vai-url="${esc(a.url)}" role="link" tabindex="0"`   // es. la locandina nell'area pubblica
        : typeof a.sezione === "string" && /^[a-z0-9-]+$/.test(a.sezione) ? ` data-vai="sez-${a.sezione}" role="link" tabindex="0"` : "";
      return `<li class="${a.priorita === "alta" ? "alta" : ""}${vai ? " av-link" : ""}"${vai}><b class="av-titolo">${coppia(a.titolo)}</b>${testo}</li>`;
    }).join("");
    $("avvisi-box").hidden = s.empty;
    aggiornaLive(); avvisiArrivati.fatto();
  }, avvisiArrivati.fatto));

  // adesso / dopo
  const aggiornaAdesso = () => {
    const { adesso, dopo } = adessoEDopo(dati.programma, new Date());
    $("ad-adesso").innerHTML = adesso ? `${esc(adesso.inizio)} · ${coppia(adesso.titolo)}` : "—";
    $("ad-dopo").innerHTML = dopo ? `${esc(dopo.inizio)} · ${coppia(dopo.titolo)}` : coppia(dati.testi["programma-finito"]);
    // si mostra solo dal primo giorno della PN in poi
    $("adesso-dopo").hidden = new Date() < oraLocale(EDIZIONE.inizio, "00:00");
    aggiornaLive();
  };
  aggiornaAdesso();
  const timer = setInterval(aggiornaAdesso, 60_000);
  ascolti.aggiungi(() => clearInterval(timer));
  return Promise.all([liveArrivato.pr, avvisiArrivati.pr]);
};
const aggiornaLive = () => { $("sez-live").hidden = $("adesso-dopo").hidden && $("avvisi-box").hidden; };
