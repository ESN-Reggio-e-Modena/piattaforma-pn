// Logica del pannello /admin. Ogni azione passa dalle regole o da una callable che controlla il ruolo.
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import {
  doc, onSnapshot, serverTimestamp, setDoc,
} from "firebase/firestore";
import { db } from "../lib/db";
import { auth } from "../lib/firebase";
import { avviaMessaggi } from "./admin-messaggi";
import { AREE, INTERRUTTORI, LINK_DOCUMENTI, SEZIONI, scritturaInterruttore, scritturaSezione, sezioneSpenta, statoInterruttore, type CampoInterruttore } from "./area/live";
import { moduloAcceso } from "../../../generato/moduli.generati";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const scrivi = (id: string, testo: string, errore = false) => { const m = $(id); m.textContent = testo; m.className = `msg ${errore ? "err" : "ok"}`; };
const motivo = (e: unknown) => (e as { message?: string }).message?.replace(/^.*?:\s*/, "") || "Operazione non riuscita.";

// ---------- accesso e schede ----------
$("f-login").addEventListener("submit", async (e) => {
  e.preventDefault();
  try { await signInWithEmailAndPassword(auth, $<HTMLInputElement>("email").value.trim(), $<HTMLInputElement>("password").value); }
  catch { scrivi("msg-login", "Email o password non corretti.", true); }
});
$("esci").addEventListener("click", async () => {
  try { localStorage.removeItem("pn-claims"); await caches.delete("badge-v1"); await caches.delete("materiali-v1"); } catch { /* niente */ }
  await signOut(auth);
});

let ascolti: (() => void)[] = [];
onAuthStateChanged(auth, async (u) => {
  ascolti.forEach((f) => f()); ascolti = [];
  $("login").hidden = !!u; $("esci").hidden = !u;
  if (!u) { document.querySelectorAll<HTMLElement>(".scheda, #schede, #nessun-ruolo").forEach((s) => (s.hidden = true)); return; }
  const { claims } = await u.getIdTokenResult(true);
  const ha = (r: string) => claims.dev === true || claims[r] === true;
  const schede = [...document.querySelectorAll<HTMLElement>(".scheda")].filter((s) => s.dataset.ruolo!.split(" ").some(ha));   // una scheda può servire più ruoli
  $("nessun-ruolo").hidden = schede.length > 0;
  const nav = $("schede"); nav.hidden = !schede.length; nav.innerHTML = "";
  const mostra = (s: HTMLElement) => {
    schede.forEach((x) => (x.hidden = x !== s));
    nav.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.textContent === s.dataset.nome)));
  };
  schede.forEach((s) => { const b = document.createElement("button"); b.type = "button"; b.textContent = s.dataset.nome!; b.onclick = () => mostra(s); nav.appendChild(b); });
  if (schede[0]) mostra(schede[0]);
  if (ha("comunicazione")) { disegnaInterruttori(); ascolti.push(avviaMessaggi({ $, esc, scrivi, motivo }), ascoltaLive()); }
  // gestione di Flappy Canary (si carica solo per chi ha il ruolo; la callable ricontrolla)
  if (moduloAcceso("flappy") && (ha("comunicazione") || ha("organizzatore")) && !flappyAvviato) { flappyAvviato = true; void import("./area/moduli").then((m) => m.avviaFlappyAdmin($("fa-corpo"))); }
  if ((ha("comunicazione") || ha("organizzatore")) && !accessiAvviati) { accessiAvviati = true; void import("./area/accessiAdmin").then((m) => m.avviaAccessiAdmin($("acc-corpo"))); }
  if (moduloAcceso("turni") && ha("organizzatore") && !turniAvviati) { turniAvviati = true; void import("./area/turniAdmin").then((m) => m.avviaTurniAdmin($("tg-corpo"))); }
  if (ha("organizzatore") && !ruoliAvviati) { ruoliAvviati = true; void import("./area/ruoliAdmin").then((m) => m.avviaRuoliAdmin($("ru-corpo"))); }
  if (moduloAcceso("drive-sync") && (ha("organizzatore") || ha("iscrizioni")) && !fileDriveAvviati) { fileDriveAvviati = true; void import("./area/fileDriveAdmin").then((m) => m.avviaFileDriveAdmin($("fd-corpo"))); }
});
let flappyAvviato = false, accessiAvviati = false, turniAvviati = false, fileDriveAvviati = false, ruoliAvviati = false;

// ---------- live ----------
// Il documento live/area si ascolta in tempo reale: gli interruttori rapidi e il modulo restano allineati anche se
// un'altra persona del WG cambia qualcosa da un altro telefono. I campi del modulo non si sovrascrivono mentre li modifichi.
let liveAttuale: Record<string, unknown> = {};
let moduloLiveToccato = false;
$("live-form").addEventListener("input", () => (moduloLiveToccato = true));
const ascoltaLive = () => onSnapshot(doc(db, "live", "area"), (s) => {
  liveAttuale = s.data() ?? {};
  if (!moduloLiveToccato) {
    for (const l of LINK_DOCUMENTI) {
      const campo = document.querySelector<HTMLInputElement>(`#live-form [data-link-campo="${l.campo}"]`);
      if (campo) campo.value = String(liveAttuale[l.campo] ?? "");
    }
  }
  disegnaInterruttori();
}, (e) => scrivi("rap-live-msg", motivo(e), true));
const disegnaInterruttori = () => {
  const riga = (i: (typeof INTERRUTTORI)[number]) => {
    const acceso = statoInterruttore(liveAttuale, i.campo);
    const senzaLink = i.link && !liveAttuale[i.link];
    const nota = senzaLink ? "<small>Nessun link inserito: aggiungilo nella scheda \"Contenuti live\".</small>" : `<small>${acceso ? "Visibile" : "Nascosto"} ${i.chi}</small>`;
    return `<label class="interruttore"><span>${esc(i.etichetta)}${nota}</span><input type="checkbox" role="switch" data-campo="${i.campo}" ${acceso ? "checked" : ""}></label>`;
  };
  const fisse = INTERRUTTORI.filter((i) => i.campo !== "roomingPubblicato").map(riga).join("");
  const rooming = INTERRUTTORI.find((i) => i.campo === "roomingPubblicato");   // il rooming è solo dei partecipanti: sta nel loro blocco
  // tutte le sezioni, divise per area riservata: spenta = sparisce solo da quell'area (e dal suo menu)
  const aperte = new Set([...document.querySelectorAll<HTMLDetailsElement>("#rap-interruttori details[open]")].map((d) => d.dataset.area));
  const perArea = AREE.map((a) => {
    const sez = SEZIONI.filter((x) => x.aree.includes(a.id)), nascoste = sez.filter((x) => sezioneSpenta(liveAttuale, x.chiave, a.id)).length;
    return `<details class="sez-area area-${a.id}" data-area="${a.id}"${aperte.has(a.id) ? " open" : ""}><summary>${esc(a.nome)}<small>${sez.length} sezioni${nascoste ? ` · ${nascoste} nascoste` : ""}</small></summary><div class="sez-griglia">` + (a.id === "partecipante" && rooming ? riga(rooming).replace('class="interruttore"', 'class="interruttore compatto"').replace(/<small>.*?<\/small>/, "") : "") + sez.map((x) => {
      const acceso = !sezioneSpenta(liveAttuale, x.chiave, a.id);
      return `<label class="interruttore compatto${acceso ? "" : " spento"}"><span>${esc(x.etichetta)}</span><input type="checkbox" role="switch" data-sez="${x.chiave}" data-area="${a.id}" aria-label="${esc(x.etichetta)}: ${acceso ? "visibile" : "nascosta"}" ${acceso ? "checked" : ""}></label>`;
    }).join("") + "</div></details>";
  }).join("");
  $("rap-interruttori").innerHTML = `<h4>Pubblicazioni</h4>${fisse}${perArea}`;
};
$("rap-interruttori").addEventListener("change", async (e) => {
  const c = e.target as HTMLInputElement;
  if (c.dataset.sez) {
    const x = SEZIONI.find((i) => i.chiave === c.dataset.sez), a = AREE.find((i) => i.id === c.dataset.area); if (!x || !a) return;
    c.disabled = true;
    try {
      await setDoc(doc(db, "live", "area"), { ...scritturaSezione(x.chiave, a.id, c.checked), aggiornatoDa: auth.currentUser?.email ?? "", aggiornato: serverTimestamp() }, { merge: true });
      scrivi("rap-live-msg", `${x.etichetta} (${a.nome}): ${c.checked ? "visibile" : "nascosta"}.`);
    } catch (er) { c.checked = !c.checked; c.disabled = false; scrivi("rap-live-msg", motivo(er), true); }
    return;
  }
  if (!c.dataset.campo) return;
  const etichetta = INTERRUTTORI.find((i) => i.campo === c.dataset.campo)?.etichetta ?? c.dataset.campo;
  c.disabled = true;
  try {
    await setDoc(doc(db, "live", "area"), { ...scritturaInterruttore(c.dataset.campo as CampoInterruttore, c.checked), aggiornatoDa: auth.currentUser?.email ?? "", aggiornato: serverTimestamp() }, { merge: true });
    scrivi("rap-live-msg", `${etichetta}: ${c.checked ? "acceso" : "spento"}. I partecipanti lo vedono subito.`);
  } catch (er) { c.checked = !c.checked; c.disabled = false; scrivi("rap-live-msg", motivo(er), true); }
});
$("live-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const campi: Record<string, string> = {};
  for (const input of document.querySelectorAll<HTMLInputElement>("#live-form [data-link-campo]")) {
    const valore = input.value.trim();
    if (valore && !/^https:\/\//.test(valore)) return scrivi("live-msg", "I link devono iniziare con https://", true);
    campi[input.dataset.linkCampo!] = valore;
  }
  try {
    await setDoc(doc(db, "live", "area"), { ...campi, aggiornatoDa: auth.currentUser?.email ?? "", aggiornato: serverTimestamp() }, { merge: true });
    moduloLiveToccato = false;
    scrivi("live-msg", "Salvato: i partecipanti lo vedono subito.");
  } catch (er) { scrivi("live-msg", motivo(er), true); }
});

