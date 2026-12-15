// Pannello /admin: messaggi in bacheca, con crea / modifica / elimina.
// La traduzione automatica dell'inglese avviene nel trigger traduciAvviso: qui si salva solo l'italiano
// (o l'inglese scritto a mano), e l'avviso resta pubblicato nella Bacheca.
import { addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "../lib/db";
import { auth } from "../lib/firebase";

type Utili = { $: <T extends HTMLElement = HTMLElement>(id: string) => T; esc: (s: unknown) => string; scrivi: (id: string, t: string, errore?: boolean) => void; motivo: (e: unknown) => string };
type Doc = Record<string, any>;   // eslint-disable-line @typescript-eslint/no-explicit-any
const NOMI: Record<string, string> = { partecipante: "Partecipanti", oc: "OC/Staff", fee: "Fee Feste" };

export const avviaMessaggi = ({ $, esc, scrivi, motivo }: Utili): (() => void) => {
  const ac = new AbortController();
  const su = (el: HTMLElement, ev: string, f: (e: Event) => void) => el.addEventListener(ev, f, { signal: ac.signal });
  const val = (id: string) => $<HTMLInputElement>(id).value.trim();
  const gruppi = (pre: string) => [...document.querySelectorAll<HTMLInputElement>(`input[name="${pre}-gruppo"]:checked`)].map((c) => c.value);
  const imposta = (pre: string, g: string[]) => document.querySelectorAll<HTMLInputElement>(`input[name="${pre}-gruppo"]`).forEach((c) => (c.checked = g.includes(c.value)));
  const campi = (pre: string, d: Doc | null) => {
    $<HTMLInputElement>(`${pre}-titolo`).value = d?.titolo?.it ?? ""; $<HTMLInputElement>(`${pre}-testo`).value = d?.testo?.it ?? "";
    const uguale = d && d.titolo?.en === d.titolo?.it && d.testo?.en === d.testo?.it;
    $<HTMLInputElement>(`${pre}-titolo-en`).value = d && !uguale ? d.titolo?.en ?? "" : ""; $<HTMLInputElement>(`${pre}-testo-en`).value = d && !uguale ? d.testo?.en ?? "" : "";
    scrivi(`${pre}-msg`, "");
  };
  const apri = (pre: string, nome: string) => { const f = $(`${pre}-form`); f.closest("details")?.setAttribute("open", ""); f.hidden = false; $(`${pre}-nome`).textContent = nome; f.scrollIntoView({ behavior: "smooth", block: "nearest" }); };
  const chiudi = (pre: string) => { $(`${pre}-form`).hidden = true; delete $(`${pre}-form`).dataset.id; };

  let avvisi: { id: string; d: Doc }[] = [];
  const pulsante = (id: string, pubblicato: boolean) =>
    `<button type="button" class="${pubblicato ? "nascondi" : ""}" data-avviso="${esc(id)}" data-az="${pubblicato ? "nascondi" : "ripubblica"}">${pubblicato ? "Nascondi" : "Ripubblica"}</button>`;
  const ascoltaAvvisi = onSnapshot(query(collection(db, "avvisi"), orderBy("creato", "desc")), (s) => {
    avvisi = s.docs.map((d) => ({ id: d.id, d: d.data() }));
    const visibili = [...avvisi.filter((a) => a.d.pubblicato === true), ...avvisi.filter((a) => a.d.pubblicato !== true).slice(0, 3)];
    $("rap-avvisi").innerHTML = visibili.map(({ id, d }) =>
      `<li class="${d.priorita === "alta" ? "alta" : ""}"><span><b>${esc(d.titolo?.it)}</b><small>${d.pubblicato ? "pubblicato" : "nascosto"} · ${esc((d.visibileA ?? []).map((g: string) => NOMI[g] ?? g).join(", "))}</small></span>`
      + `<span class="azioni">${pulsante(id, d.pubblicato === true)}<button type="button" data-avviso="${esc(id)}" data-az="modifica">Modifica</button><button type="button" class="elimina" data-avviso="${esc(id)}" data-az="elimina">Elimina</button></span></li>`).join("") || "<li>Nessun messaggio.</li>";
  }, () => {});

  su($("bach-nuovo"), "click", () => {
    $("bach-form").dataset.id = ""; campi("bach", null); imposta("bach", ["partecipante", "oc", "fee"]);
    $<HTMLInputElement>("bach-alta").checked = false; apri("bach", "Nuovo messaggio");
  });
  su($("bach-annulla"), "click", () => chiudi("bach"));
  su($("rap-avvisi"), "click", async (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-avviso]"); if (!b) return;
    const id = b.dataset.avviso!, a = avvisi.find((x) => x.id === id); if (!a) return;
    if (b.dataset.az === "modifica") {
      $("bach-form").dataset.id = id; campi("bach", a.d); imposta("bach", a.d.visibileA ?? []);
      $<HTMLInputElement>("bach-alta").checked = a.d.priorita === "alta";
      apri("bach", "Modifica messaggio");
    } else if (b.dataset.az === "elimina") {
      if (!confirm(`Eliminare il messaggio «${a.d.titolo?.it}» dalla bacheca?`)) return;
      b.disabled = true;
      try { await deleteDoc(doc(db, "avvisi", id)); } catch (er) { b.disabled = false; alert(motivo(er)); }
    } else {
      b.disabled = true;
      try { await updateDoc(doc(db, "avvisi", id), { pubblicato: b.dataset.az === "ripubblica" }); } catch (er) { b.disabled = false; alert(motivo(er)); }
    }
  });
  su($("bach-form"), "submit", async (e) => {
    e.preventDefault();
    const g = gruppi("bach"), id = $("bach-form").dataset.id;
    if (!g.length) return scrivi("bach-msg", "Scegli almeno un tipo di utente.", true);
    const it = { titolo: val("bach-titolo"), testo: val("bach-testo") }, en = { titolo: val("bach-titolo-en"), testo: val("bach-testo-en") };
    const traduci = !en.titolo && !en.testo;
    const comune = { titolo: { it: it.titolo, en: en.titolo || it.titolo }, testo: { it: it.testo, en: en.testo || it.testo }, visibileA: g, priorita: $<HTMLInputElement>("bach-alta").checked ? "alta" : "normale" };
    try {
      if (id) await updateDoc(doc(db, "avvisi", id), { ...comune, ...(traduci ? { traduci: true } : {}) });
      else await addDoc(collection(db, "avvisi"), { ...comune, ...(traduci ? { traduci: true } : {}), pubblicato: true, creato: serverTimestamp(), autore: auth.currentUser?.email ?? "" });
      chiudi("bach");
    } catch (er) { scrivi("bach-msg", motivo(er), true); }
  });

  return () => { ac.abort(); ascoltaAvvisi(); };
};
