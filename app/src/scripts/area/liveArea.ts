// Parti dell'area che si aggiornano in tempo reale (Firestore): contenuti live, avvisi e «adesso / dopo» (i turni dell'OC li disegna il modulo turni).
import { auth } from "../../lib/firebase";
import { EDIZIONE } from "../../lib/edizione";
import { oraLocale } from "../../lib/date";
import { adessoEDopo } from "./adessoDopo";
import { avviaTurniLive as avviaTurni, htmlAlloggio, htmlAlloggiOc, htmlNavetta } from "./moduli";
import { $, ascolti, coppia, coppiaLink, dati, esc } from "./contesto";
import { linkDocumenti, sezioneSpenta, vistaLive } from "./live";
import { C } from "./contesto";
import { costruisciMenu } from "./menu";
import { moduloAcceso } from "../../../../generato/moduli.generati";

// Firestore (il pezzo più pesante dell'SDK) arriva solo dopo l'accesso: prima basta Auth per il login.
export const firestore = () => Promise.all([import("firebase/firestore"), import("../../lib/db")]).then(([f, { db }]) => ({ ...f, db }));
export type Fs = Awaited<ReturnType<typeof firestore>>;

/** Accende gli ascolti live; la promessa si risolve quando sono arrivati i primi dati (o un errore) di entrambi. */
export const avviaLive = (fs: Fs, p: Record<string, any>, gruppo: string): Promise<unknown> => {
  const { db, collection, doc, limit, onSnapshot, orderBy, query, where } = fs;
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

  // turni (R18): solo il gruppo oc li legge; il codice sta nel modulo turni (se è spento, l'aggancio non fa nulla)
  if (gruppo === "oc") avviaTurni(fs, auth.currentUser!.uid);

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
