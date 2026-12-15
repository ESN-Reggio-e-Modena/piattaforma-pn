// Flappy Canary nell'area: l'anteprima si tocca e il gioco si apre a tutto schermo (sopra l'area, nella stessa sessione).
// Dentro c'è la pagina /gioco in un iframe: il pulsante «Chiudi» del gioco avvisa qui con un messaggio.
// Il gioco EREDITA dall'area: chi è (uid e ruoli, già verificati con l'accesso), le istanze di Firebase già avviate (window.__pnGioco)
// e la lingua. Così nell'iframe non si scarica né si avvia di nuovo Firebase. Se /gioco si apre da solo (app sulla Home) si arrangia da sé.
import { puoGestire, type PonteArea } from "./gioco/accesso";

declare global { interface Window { __pnGioco?: PonteArea } }

const ID = "flappy-overlay";

/** Da chiamare appena l'area è aperta (utente verificato): prepara il ponte che il gioco userà. */
export const preparaGioco = (uid: string, claims: Record<string, unknown>) => {
  window.__pnGioco = { uid, isAdmin: puoGestire(claims), dati: () => import("./gioco/dati/datiGioco") };
  osservaClassifica();
};

/** I primi 3 della classifica in tabella accanto al gioco. Si legge solo quando la sezione sta per entrare nello schermo
 *  (e di nuovo quando si chiude il gioco, per vedere il proprio punteggio). Se l'admin ha nascosto la classifica, la tabella non compare. */
const caricaClassifica = async () => {
  const box = document.getElementById("flappy-top"), righe = document.getElementById("flappy-top-righe"), vuota = document.getElementById("flappy-top-vuota");
  if (!box || !righe || !vuota) return;
  try {
    const [{ doc, getDoc }, { db }] = await Promise.all([import("firebase/firestore"), import("../../../app/src/lib/db")]);
    const imp = (await getDoc(doc(db, "flappy/impostazioni"))).data();
    if (imp?.classificaVisibile === false) { box.hidden = true; return; }
    const top = (((await getDoc(doc(db, "flappy/classifica"))).data()?.top ?? []) as { n?: string; c?: number }[]).slice(0, 3);
    righe.replaceChildren(...top.map((v, i) => {
      const tr = document.createElement("tr");
      for (const testo of [String(i + 1), String(v.n ?? ""), String(v.c ?? 0)]) { const td = document.createElement("td"); td.textContent = testo; tr.appendChild(td); }
      if (i < 3) tr.className = `podio p${i + 1}`;
      return tr;
    }));
    vuota.hidden = top.length > 0;
    box.hidden = false;
  } catch { box.hidden = true; }   // regole che non lo permettono o rete assente: niente tabella
};
let classificaOsservata = false;
const osservaClassifica = () => {
  const sez = document.getElementById("sez-flappy");
  if (classificaOsservata || !sez) return;
  classificaOsservata = true;
  if (typeof IntersectionObserver === "undefined") { void caricaClassifica(); return; }
  const io = new IntersectionObserver((voci) => { if (voci.some((v) => v.isIntersecting)) { io.disconnect(); void caricaClassifica(); } }, { rootMargin: "300px" });
  io.observe(sez);
};

/** Quando l'anteprima sta per entrare nello schermo, un iframe nascosto scarica e interpreta il gioco in anticipo (senza avviarlo) e poi sparisce:
 *  al tocco su «Gioca» il codice è già in cache. Non si fa con il risparmio dati attivo. */
const precarica = () => {
  const rete = (navigator as { connection?: { saveData?: boolean } }).connection;
  if (rete?.saveData || document.getElementById(ID)) return;
  const f = document.createElement("iframe");
  f.src = "/gioco?precarica=1"; f.hidden = true; f.tabIndex = -1; f.title = "";
  f.setAttribute("aria-hidden", "true");
  document.body.appendChild(f);
  const toglila = () => f.remove();
  window.addEventListener("message", (e) => { if (e.source === f.contentWindow && (e.data as { fc?: string } | null)?.fc === "pronto") toglila(); });
  setTimeout(toglila, 30_000);   // in ogni caso non resta lì
};
const sezione = document.getElementById("sez-flappy");
if (sezione && typeof IntersectionObserver !== "undefined") {
  const io = new IntersectionObserver((voci) => {
    if (!voci.some((v) => v.isIntersecting)) return;
    io.disconnect();
    (window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 1500)))(precarica);
  }, { rootMargin: "600px" });
  io.observe(sezione);
}

const chiudi = () => {
  document.getElementById(ID)?.remove();
  document.documentElement.classList.remove("flappy-aperto");
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => { /* già uscito */ });
  if (classificaOsservata) void caricaClassifica();   // il punteggio appena fatto
};

const apri = () => {
  if (document.getElementById(ID)) return;
  const o = document.createElement("div");
  o.id = ID;
  const f = document.createElement("iframe");
  f.src = "/gioco";
  f.title = "Flappy Canary";
  f.allow = "fullscreen; autoplay";
  o.appendChild(f);
  document.body.appendChild(o);
  document.documentElement.classList.add("flappy-aperto");
  // schermo intero vero dove il browser lo permette (non sull'iPhone: lì l'overlay copre comunque tutta la pagina)
  void o.requestFullscreen?.({ navigationUI: "hide" }).catch(() => { /* resta l'overlay a pagina intera */ });
};

document.addEventListener("click", (e) => { if ((e.target as HTMLElement).closest("[data-flappy-gioca]")) apri(); });
window.addEventListener("message", (e) => { if (e.origin === location.origin && (e.data as { fc?: string } | null)?.fc === "chiudi") chiudi(); });
// uscendo dallo schermo intero (tasto Esc o gesto del browser) si torna all'area
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) chiudi(); });

// «Aggiungi il gioco alla Home»: il pulsante è un link normale a /gioco (si apre nel browser, e da lì si aggiunge alla Home).
// Dentro l'app del sito sulla Home (finestra «standalone») un link del nostro dominio si aprirebbe di nuovo nell'app: lì il tocco copia
// il link e dice di incollarlo nel browser (Chrome su Android, Safari su iPhone).
const nellAppDelSito = (window.matchMedia?.("(display-mode: standalone)").matches ?? false) || (navigator as { standalone?: boolean }).standalone === true;
if (nellAppDelSito) {
  const a = document.getElementById("flappy-home") as HTMLAnchorElement | null, msg = document.getElementById("flappy-home-msg");
  a?.addEventListener("click", (ev) => {
    ev.preventDefault();
    void navigator.clipboard?.writeText(new URL("/gioco", location.origin).href).catch(() => undefined);
    if (msg) msg.hidden = false;
  });
}
