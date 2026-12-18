// Logica dell'area riservata:
// Firebase Auth al posto di codici e PIN, dati da Firestore e Storage protetti dalle regole.
import { onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, type User } from "firebase/auth";
import { httpsCallable } from "firebase/functions";
import { auth, functions } from "../../lib/firebase";
import { caricaBadge } from "./moduli";
import { chiaveErroreConsenso } from "./errori";
import { $, C, ascolti, campo, coppia, dati, en, testo } from "./contesto";
import { fileProtetto } from "./fileProtetti";
import { preparaGioco } from "./moduli";
import { avviaVaiAllaSezione, vaiAllaSezioneDelLink } from "./vaiSezione";
import { avviaMenu, costruisciMenu } from "./menu";
import { avviaLive, firestore } from "./liveArea";
import { RUOLI_PANNELLO } from "./live";
import { COLORE_GRUPPO, gruppoDa } from "../../lib/gruppi";
import { dimenticaClaims, leggiAnteprima, leggiClaims, salvaProfilo, type Profilo } from "./stato";
import { avviaBigliettoGrande, mostraPack, scriviIntolleranze, scriviNomeBiglietto } from "./moduli";
import { avviaConto } from "./moduli";
import { avviaModuli } from "./moduli";
import { avviaOrari, mostraTutteLeSezioni } from "./orari";

// Email "Reimposta password": finché il modello in console è bloccato (todolist, voce 1)
// parte il testo di default di Firebase, che languageCode porta nella lingua della pagina.
const inviaReset = (email: string) => {
  auth.languageCode = en() ? "en" : "it";
  return sendPasswordResetEmail(auth, email, { url: `${location.origin}/area` });
};

const FORM = ["f-login", "f-recupero", "f-consenso", "f-estraneo"];
const memoria = () => { try { return window.localStorage; } catch { return null; } };

// ---------- viste ----------
const messaggio = (k: string, tipo: "ok" | "err" | "" = "") => { const m = $("msg"); m.textContent = k ? testo(k) : ""; m.className = `msg ${tipo}`; };
// Rete lenta: dopo ANTEPRIMA_MS di «caricamento» chi ha già aperto l'area su questo telefono la vede dai dati ricordati
// (vedi leggiAnteprima in stato.ts), mentre Firebase finisce di partire. Si spegne appena il flusso normale decide una vista.
const ANTEPRIMA_MS = 2500;
let timerAnteprima: ReturnType<typeof setTimeout> | undefined;
let anteprimaAperta = false;
avviaMenu();
const vista = (v: "login" | "area" | "caricamento") => {
  if (v !== "caricamento") clearTimeout(timerAnteprima);
  $("caricamento").hidden = v !== "caricamento";
  $("login").hidden = v !== "login";
  $("banner-login").hidden = v !== "login";
  $("riservata").hidden = v !== "area";
  $("esci-top").hidden = v !== "area";
  const ah = document.getElementById("app-home"); if (ah) ah.hidden = v !== "area";
  { const m = document.getElementById("ar-menu"); if (m) m.hidden = v !== "area"; }   // menù a tendina delle sezioni
};
const passo = (id: string) => {
  vista("login"); FORM.forEach((f) => ($(f).hidden = f !== id)); messaggio("");
};

// ---------- stato di accesso ----------
// Ruoli del pannello: arrivano dal registro generato (RUOLI_PANNELLO).
const valuta = async (u: User | null) => {
  ascolti.stacca();
  if (!u) return passo("f-login");
  if (!anteprimaAperta) vista("caricamento");   // con l'anteprima già aperta l'area resta visibile mentre si conferma
  const claims = await leggiClaims(u, memoria());
  if (claims.iscritto !== true) {
    const staff = RUOLI_PANNELLO.some((r) => claims[r] === true);
    if (staff) { location.href = "/admin"; return; }
    return passo("f-estraneo");
  }
  if (claims.consenso !== true) return passo("f-consenso");
  await apriArea(u, String(claims.gruppo ?? "partecipante"), claims);
};
onAuthStateChanged(auth, (u) => {
  valuta(u).catch(() => {
    if (!u) return passo("f-login");
    if (anteprimaAperta) return;   // l'area ricordata resta visibile: non la si nasconde per un errore di rete
    // collegato ma senza rete e senza dati in cache: niente schermata di login, si riprova al ritorno della rete
    vista("caricamento");
    $("caricamento").textContent = testo("offline-riprova");
    window.addEventListener("online", () => location.reload(), { once: true });
  });
});

// ---------- login e recupero ----------
const errore = (e: unknown) => {
  const c = (e as { code?: string }).code ?? "";
  if (c === "auth/too-many-requests") return "errore-troppi";
  if (c === "auth/network-request-failed") return "errore-rete";
  return "errore-credenziali";
};
$("f-login").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = $<HTMLInputElement>("email").value.trim(), pw = $<HTMLInputElement>("password").value;
  if (!email || !pw) return messaggio("errore-credenziali", "err");
  const b = (e.target as HTMLFormElement).querySelector("button[type=submit]") as HTMLButtonElement;
  b.disabled = true; messaggio("");
  try { await signInWithEmailAndPassword(auth, email, pw); }
  catch (er) { messaggio(errore(er), "err"); }
  finally { b.disabled = false; }
});
$("vai-recupero").addEventListener("click", () => { $<HTMLInputElement>("email-recupero").value = $<HTMLInputElement>("email").value; passo("f-recupero"); });
document.querySelectorAll(".torna-login").forEach((b) => b.addEventListener("click", () => passo("f-login")));
$("f-recupero").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = $<HTMLInputElement>("email-recupero").value.trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return messaggio("errore-credenziali", "err");
  try { await inviaReset(email); }
  catch (er) { if ((er as { code?: string }).code === "auth/network-request-failed") return messaggio("errore-rete", "err"); }
  messaggio("recupero-inviato", "ok"); // sempre lo stesso messaggio: non riveliamo chi è iscritto
});

// ---------- consensi al primo accesso ----------
const privacy = $<HTMLInputElement>("c-privacy"), invia = $<HTMLButtonElement>("c-invia");
// caselle e pulsante restano bloccati finché non si apre l'informativa (PDF in una nuova scheda)
let informativaLetta = false;
$("c-informativa-link").addEventListener("click", () => {
  informativaLetta = true;
  privacy.disabled = false; $<HTMLInputElement>("c-immagini").disabled = false;
  $("c-suggerimento").hidden = true;
  $("f-consenso").classList.add("letta");
});
privacy.addEventListener("change", () => { invia.classList.toggle("spento", !privacy.checked); invia.setAttribute("aria-disabled", String(!privacy.checked)); });
$("f-consenso").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!informativaLetta || !privacy.checked) return;
  invia.disabled = true;
  try {
    await httpsCallable(functions, "registraConsensi")({ privacy: true, immagini: $<HTMLInputElement>("c-immagini").checked, versioneInformativa: dati.versioneInformativa });
    await auth.currentUser!.getIdToken(true); // il nuovo claim `consenso` serve subito alle regole
    await valuta(auth.currentUser);
  } catch (er) { messaggio(chiaveErroreConsenso(er), "err"); }
  finally { invia.disabled = false; }
});

// ---------- esci ----------
const esci = async () => {
  dimenticaClaims(memoria());
  try { await caches.delete("badge-v1"); await caches.delete("materiali-v1"); } catch { /* cache non disponibile */ }
  await signOut(auth);
};
document.querySelectorAll(".esci, #esci-top").forEach((b) => b.addEventListener("click", esci));

// ---------- area ----------

const finestra = (f: HTMLElement, dopo?: () => void) => {
  const prima = document.activeElement as HTMLElement | null;
  if (f.parentNode !== document.body) document.body.appendChild(f);
  f.hidden = false; document.body.style.overflow = "hidden";
  const chiudi = () => { f.hidden = true; document.body.style.overflow = ""; dopo?.(); document.removeEventListener("keydown", tasto); prima?.focus(); };
  const tasto = (e: KeyboardEvent) => { if (e.key === "Escape") chiudi(); };
  document.addEventListener("keydown", tasto);
  f.querySelectorAll<HTMLElement>("[data-chiudi]").forEach((b) => (b.onclick = chiudi));
  f.onclick = (e) => { if (e.target === f) chiudi(); };
  f.querySelector<HTMLElement>(".fin-chiudi")?.focus();
};

const coloreCategoria = (cat: string) => COLORE_GRUPPO[gruppoDa(cat)];


let attivata = false;
const attivaUnaVolta = () => {
  if (attivata) return; attivata = true;
  // badge: sempre visibile nella sezione (fronte); toccandolo si gira sul retro
  const bt = C().querySelector<HTMLElement>(".badge");
  bt?.addEventListener("click", () => bt.setAttribute("aria-pressed", bt.getAttribute("aria-pressed") === "true" ? "false" : "true"));
  // lettera
  const busta = C().querySelector<HTMLElement>(".busta"), fl = C().querySelector<HTMLElement>("#fin-lettera");
  const la = fl?.querySelector<HTMLElement>(".lettera-aperta");
  if (busta && fl && la) {
    const mostraLettera = () => { la.classList.remove("su"); void la.offsetWidth; finestra(fl, () => busta.classList.remove("aperta")); requestAnimationFrame(() => la.classList.add("su")); };
    busta.addEventListener("click", () => {
      if (busta.classList.contains("aperta")) return mostraLettera();
      if (busta.dataset.occupata) return; busta.dataset.occupata = "1";
      busta.classList.add("aperta");
      setTimeout(() => { delete busta.dataset.occupata; mostraLettera(); }, 1500);
    });
  }
  // cambia password = email di reimpostazione
  C().querySelector(".btn-cambia-pin")?.addEventListener("click", async () => {
    const u = auth.currentUser; if (!u?.email) return;
    try { await inviaReset(u.email); alert(testo("cambia-password-inviato")); }
    catch { alert(testo("errore-rete")); }
  });
  // PDF in Storage (solo per iscritti)
  C().querySelectorAll<HTMLAnchorElement>("[data-materiale]").forEach((a) => a.addEventListener("click", async (e) => {
    e.preventDefault();
    const finestraNuova = window.open("", "_blank");
    try {
      const url = await fileProtetto(`materiali/${a.dataset.materiale}`, "materiali-v1", undefined, true);
      if (finestraNuova) finestraNuova.location.href = url; else location.href = url;
    } catch { finestraNuova?.close(); alert(testo("errore-rete")); }
  }));
  const w = window as unknown as { attivaSigle?: (c: HTMLElement) => void };
  w.attivaSigle?.(C());
};

avviaConto();   // timer in cima all'area (come nella pagina pubblica)
avviaBigliettoGrande();
avviaOrari();   // sezioni a orario nel fuso dell'edizione
avviaModuli();

const mostraPerGruppo = (gruppo: string) => {
  document.querySelectorAll<HTMLElement>("[data-visibile-a]").forEach((el) => {
    el.hidden = !(el.dataset.visibileA ?? "").split(/\s+/).includes(gruppo);
  });
};

// Anteprima delle tre viste: /area?vista=partecipante|oc|fee cambia solo quello che si vede, e solo da localhost.
const vistaDiProva = () => {
  if (!["localhost", "127.0.0.1"].includes(location.hostname)) return null;
  const v = new URLSearchParams(location.search).get("vista");
  return v === "partecipante" || v === "oc" || v === "fee" ? v : null;
};
/** Nome, sezione, categoria (con il colore dell'area) e pacchetti in cima al profilo: dal documento Firestore o dai dati ricordati. */
const mostraProfilo = (p: Partial<Profilo>, email: string) => {
  campo("nome")!.textContent = [p.nome, p.cognome].filter(Boolean).join(" ") || email;
  scriviNomeBiglietto([p.nome, p.cognome].filter(Boolean).join(" "));
  campo("email")!.textContent = email;
  campo("sezione")!.textContent = p.sezione ?? "";
  const cat = String(p.categoria ?? "").trim(), ce = campo("categoria")!;
  if (cat) {
    const col = coloreCategoria(cat);
    ce.textContent = cat.toUpperCase(); ce.className = `ar-cat ${col}`; ce.hidden = false;
    C().querySelector(".ar-profilo")?.classList.add(`c-${col}`);
    $("riservata").classList.remove("t-rosso", "t-blu", "t-giallo"); $("riservata").classList.add(`t-${col}`);
  }
  const pk = campo("pacchetti");
  const pacchetti: string[] = Array.isArray(p.pacchetti) ? p.pacchetti : [];
  if (pk) {
    const etichette = pacchetti.map((c) => dati.testi[`pacchetto-${c.toLowerCase().replace("_", "-")}`] ?? { it: c, en: c });
    pk.innerHTML = etichette.length ? `<b>${coppia(dati.testi["pacchetti"])}:</b> ${etichette.map((e) => coppia(e)).join(" · ")}` : "";
    pk.hidden = !etichette.length;
  }
  mostraPack(p.pack ?? null, pk);
  scriviIntolleranze(p);
};

/** Area dai dati ricordati, per la rete lenta: niente Firebase, solo il contenuto già nella pagina e il profilo salvato. */
const mostraAnteprima = () => {
  if ($("caricamento").hidden) return;   // il flusso normale ha già deciso
  const a = leggiAnteprima(memoria()); if (!a) return;
  anteprimaAperta = true;
  mostraPerGruppo(vistaDiProva() ?? a.gruppo);
  mostraProfilo(a.profilo, "");
  attivaUnaVolta();
  vista("area");
  costruisciMenu();
};
if (leggiAnteprima(memoria())) timerAnteprima = setTimeout(mostraAnteprima, ANTEPRIMA_MS);

const apriArea = async (u: User, gruppo: string, claims: Record<string, unknown>) => {
  mostraPerGruppo(vistaDiProva() ?? gruppo);
  mostraTutteLeSezioni(["comunicazione", "dev"].some((r) => claims[r] === true));   // solo dev e comunicazione vedono sempre le sezioni a orario; gli altri OC/Staff le vedono all'orario stabilito
  preparaGioco(u.uid, claims);   // il gioco eredita da qui chi è e le connessioni a Firebase (vedi flappyGioca.ts)
  $("link-pannello").hidden = !RUOLI_PANNELLO.some((r) => claims[r] === true);
  const fs = await firestore();
  const p = (await fs.getDoc(fs.doc(fs.db, "partecipanti", u.uid))).data() ?? {};
  salvaProfilo(u.uid, p, memoria());
  mostraProfilo(p as Partial<Profilo>, u.email ?? "");
  attivaUnaVolta();
  // avvisi e contenuti live stanno sopra e dentro il profilo: si mostra l'area col primo elenco (dalla cache è
  // immediato), così la pagina non salta quando arrivano; al massimo 1,5 s di attesa con rete lenta
  await Promise.race([avviaLive(fs, p, gruppo), new Promise((ok) => setTimeout(ok, 1500))]);
  anteprimaAperta = false;
  vista("area"); window.scrollTo(0, 0); // il badge arriva dopo, senza bloccare
  costruisciMenu();
  avviaVaiAllaSezione(); vaiAllaSezioneDelLink();   // toccando un avviso o aprendo /area#sez-… si arriva alla sezione

  void caricaBadge(p, gruppo);
};

