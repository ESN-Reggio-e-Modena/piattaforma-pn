// Scheda «Accessi» del pannello /admin: tutti gli iscritti all'evento e chi ha già fatto l'accesso.
// Parla con la callable statoAccessi (functions/src/statoAccessi.ts), che ricontrolla il ruolo.
import { httpsCallable } from "firebase/functions";
import { functions } from "../../lib/firebase";
import { etichettaIntolleranza } from "../../../../moduli/intolleranze/app/modulo";
import { GIORNI_PACK } from "../../../../moduli/pack-fee/app/pack";

type Riga = { uid: string; email: string; nome: string; cognome: string; sezione: string; categoria: string; gruppo: string; acceduto: boolean; ultimoAccesso: number | null; consenso: boolean; badge: boolean; prova: boolean; pack: number | null; intolleranze: string[]; alloggi: { periodo: string; hotel: string; camera: string; con: string[] }[] };
type Riepilogo = { totale: number; acceduti: number; nonAcceduti: number; badge: number; righe: Riga[] };
const SEZIONI: [string, string][] = [["partecipante", "Partecipanti"], ["oc", "OC e Staff"], ["fee", "Fee Feste"], ["prova", "Account di prova"]];
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
// serate comprese in ogni pack Fee Feste: legenda in ./pack.ts
const SERATE: Record<string, string> = { ven: "Ven 11 · Rezdore e Umarell", sab: "Sab 12 · More Than Red (cena a buffet, 1 drink, navetta)", dom: "Dom 13 · City tour e apericena con DJ set a Taglio" };
const testoPack = (r: Riga) => {
  if (r.gruppo !== "fee") return "";
  if (!r.pack) return "<small>pack non ancora noto</small>";
  return `<small><b>Pack ${r.pack}</b> comprende: ${(GIORNI_PACK[r.pack] ?? []).map((g) => SERATE[g]).join(" + ")}</small>`;
};
const nomeIntol = etichettaIntolleranza;
// dove dorme: una riga per periodo (Pre / Post / notte di OC e Staff), con camera e compagni
const testoAlloggi = (r: Riga) => (r.alloggi.length
  ? r.alloggi.map((a) => `<small>${a.periodo ? `<i>${esc(a.periodo)}</i> · ` : ""}<b>${esc(a.hotel)}</b>${a.camera ? ` · ${esc(a.camera)}` : ""}${a.con.length ? ` · con ${esc(a.con.join(", "))}` : ""}</small>`).join("")
  : "<small>alloggio non ancora assegnato</small>");
const data = (t: number) => new Date(t).toLocaleString("it-IT", { timeZone: "Europe/Rome", dateStyle: "short", timeStyle: "short" });

export const avviaAccessiAdmin = (radice: HTMLElement): void => {
  let dati: Riepilogo | null = null, filtro: "tutti" | "si" | "no" = "tutti", cat = "tutte", sub = "", intol = "", hotel = "", badge = "", cerca = "", msg = "Caricamento…";
  const aperte = new Set<string>();   // tendine aperte (chiuse di default); si ricordano anche quando la lista si ridisegna
  const carica = async () => {
    msg = "Caricamento…"; disegna();
    try { dati = (await httpsCallable(functions, "statoAccessi")({})).data as Riepilogo; msg = ""; dati.righe.forEach((r) => { if (r.prova) r.gruppo = "prova"; }); }
    catch (e) { msg = (e as { code?: string }).code?.endsWith("permission-denied") ? "Non hai i permessi per questa operazione." : "Non riesco a caricare l'elenco: riprova tra poco."; }
    disegna();
  };
  const disegna = () => {
    if (!dati) { radice.innerHTML = `<p class="fa-nota">${esc(msg)}</p>`; return; }
    const q = cerca.trim().toLowerCase();
    const righe = dati.righe.filter((r) => (cat === "tutte" || r.gruppo === cat) && (!sub || (r.categoria || "—") === sub)
      && (!intol || (intol === "__qualsiasi" ? r.intolleranze.length > 0 : intol === "__nessuna" ? r.intolleranze.length === 0 : r.intolleranze.includes(intol))) && (!hotel || (hotel === "__nessuno" ? r.alloggi.length === 0 : r.alloggi.some((a) => a.hotel === hotel))) && (!badge || (r.gruppo !== "fee" && (badge === "si") === r.badge)) && (filtro === "tutti" || (filtro === "si") === r.acceduto)
      && (!q || `${r.nome} ${r.cognome} ${r.email} ${r.sezione} ${r.intolleranze.join(" ")} ${r.alloggi.map((a) => `${a.hotel} ${a.con.join(" ")}`).join(" ")}`.toLowerCase().includes(q)));
    const subs = [...new Set(dati.righe.filter((r) => cat === "tutte" || r.gruppo === cat).map((r) => r.categoria || "—"))].sort((a, b) => a.localeCompare(b, "it"));
    if (sub && !subs.includes(sub)) sub = "";
    if (cat === "fee") badge = "";   // le Fee Feste non hanno il badge: niente filtro
    // le intolleranze presenti tra le persone dell'area scelta, con quante persone ciascuna
    const conta = new Map<string, number>();
    for (const r of dati.righe.filter((x) => cat === "tutte" || x.gruppo === cat)) for (const i of r.intolleranze) conta.set(i, (conta.get(i) ?? 0) + 1);
    const elencoIntol = [...conta].sort((a, b) => a[0].localeCompare(b[0], "it"));
    if (intol && !intol.startsWith("__") && !conta.has(intol)) intol = "";
    // gli hotel (e le case di OC e Staff) delle persone dell'area scelta, con quante persone ciascuno
    const contaH = new Map<string, number>();
    for (const r of dati.righe.filter((x) => cat === "tutte" || x.gruppo === cat)) for (const h of new Set(r.alloggi.map((a) => a.hotel))) contaH.set(h, (contaH.get(h) ?? 0) + 1);
    const elencoHotel = [...contaH].sort((a, b) => a[0].localeCompare(b[0], "it"));
    if (hotel && hotel !== "__nessuno" && !contaH.has(hotel)) hotel = "";
    const totIntol = dati.righe.filter((r) => r.intolleranze.length).length;
    const menu = (id: string, nome: string, val: string, voci: [string, string][]) => `<label class="acc-menu">${nome} <select data-menu="${id}">${voci.map(([v, n]) => `<option value="${esc(v)}"${v === val ? " selected" : ""}>${esc(n)}</option>`).join("")}</select></label>`;
    radice.innerHTML = `
      <div class="fa-stat"><div><b>${dati.totale}</b>iscritti</div><div><b>${dati.acceduti}</b>hanno fatto l'accesso</div><div><b>${dati.nonAcceduti}</b>non ancora</div><div><b>${dati.badge}</b>badge caricati</div><div><b>${totIntol}</b>con intolleranze</div></div>
      <div class="acc-filtri">
        ${menu("f", "Accesso", filtro, [["tutti", "Tutti"], ["si", "Hanno fatto l'accesso"], ["no", "Non ancora"]])}
        ${menu("cat", "Area", cat, [["tutte", "Tutte"], ...SEZIONI])}
        ${menu("sub", "Categoria", sub, [["", "Tutte"], ...subs.map((c) => [c, c] as [string, string])])}
        ${menu("intol", "Intolleranza", intol, [["", "Tutte"], ["__qualsiasi", "Ne hanno almeno una"], ["__nessuna", "Nessuna"], ...elencoIntol.map(([i, n]) => [i, `${nomeIntol(i)} (${n})`] as [string, string])])}
        ${menu("hotel", "Hotel", hotel, [["", "Tutti"], ["__nessuno", "Senza alloggio"], ...elencoHotel.map(([h, n]) => [h, `${h} (${n})`] as [string, string])])}
        ${cat === "fee" ? "" : menu("badge", "Badge", badge, [["", "Tutti"], ["si", "Badge caricato"], ["no", "Badge non caricato"]])}
        <button type="button" data-reset>Reset filtri</button>
        <button type="button" data-aggiorna>Aggiorna</button>
      </div>
      <label class="acc-cerca">Cerca <input id="acc-cerca" type="search" value="${esc(cerca)}" placeholder="nome, cognome, email, sezione o hotel" autocomplete="off"></label>
      <p class="fa-nota">${righe.length} ${righe.length === 1 ? "persona" : "persone"}${msg ? ` · ${esc(msg)}` : ""}</p>
      ${SEZIONI.map(([g, nome]) => {
        if (cat !== "tutte" && cat !== g) return "";
        const tutti = dati!.righe.filter((r) => r.gruppo === g), mie = righe.filter((r) => r.gruppo === g);
        if (!tutti.length) return "";
        const riga = (r: Riga) => `<li class="${r.acceduto ? "" : "non-ancora"}"><span><b>${esc(r.nome)} ${esc(r.cognome)}</b><small>${esc(r.email)}</small><small>${esc(r.sezione)} · categoria nel file: ${esc(r.categoria) || "—"}</small>${testoAlloggi(r)}</span><span><small>${r.acceduto ? `ultimo accesso ${esc(data(r.ultimoAccesso!))}` : "non ha ancora fatto l'accesso"}</small><small>${r.consenso ? "consensi dati" : "consensi non ancora"}</small>${r.gruppo === "fee" ? "" : `<small>${r.badge ? "badge caricato" : "badge non caricato"}</small>`}${testoPack(r)}<small>Intolleranze: ${r.intolleranze.length ? `<b>${esc(r.intolleranze.map(nomeIntol).join(", "))}</b>` : "nessuna"}</small></span></li>`;
        // categorie (quelle scritte nel file) in tendine, chiuse di default; si ricorda quali sono aperte
        const perCat = new Map<string, Riga[]>();
        for (const r of mie) perCat.set(r.categoria || "—", [...(perCat.get(r.categoria || "—") ?? []), r]);
        const tendina = (chiave: string, titolo: string, n: number, corpo: string, classe: string) => `<details class="acc-tendina ${classe}" data-tendina="${esc(chiave)}"${aperte.has(chiave) ? " open" : ""}><summary><span>${esc(titolo)}</span><em>${n}</em></summary>${corpo}</details>`;
        const corpo = [...perCat].sort((x, y) => x[0].localeCompare(y[0], "it")).map(([c, rr]) => tendina(`${g}|${c}`, c, rr.length, `<ul class="avvisi lista-rapida">${rr.map(riga).join("")}</ul>`, "acc-cat")).join("") || "<p class=\"fa-nota\">Nessuno con questi filtri.</p>";
        return `<section class="acc-gruppo acc-${g}"><h3 class="acc-banner">${esc(nome)}<small>${tutti.filter((r) => r.acceduto).length} su ${tutti.length} hanno fatto l'accesso${g === "fee" ? "" : ` · ${tutti.filter((r) => r.badge).length} badge caricati`}</small></h3>
          ${tendina(g, `${nome}`, mie.length, corpo, "acc-grp")}</section>`;
      }).join("")}`;
  };
  radice.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>("button"); if (!b) return;
    if (b.hasAttribute("data-aggiorna")) void carica();
    else if (b.hasAttribute("data-reset")) { filtro = "tutti"; cat = "tutte"; sub = ""; intol = ""; hotel = ""; badge = ""; cerca = ""; disegna(); }
  });
  // tendine: ricorda aperta/chiusa (l'evento «toggle» non risale, lo si ascolta in cattura)
  radice.addEventListener("toggle", (e) => {
    const d = e.target as HTMLDetailsElement, k = d.dataset?.tendina; if (!k) return;
    if (d.open) aperte.add(k); else aperte.delete(k);
  }, true);
  radice.addEventListener("change", (e) => {
    const t = e.target as HTMLSelectElement, m = t.dataset?.menu; if (!m) return;
    if (m === "cat") { cat = t.value; sub = ""; } else if (m === "sub") sub = t.value; else if (m === "intol") intol = t.value; else if (m === "hotel") hotel = t.value; else if (m === "badge") badge = t.value; else filtro = t.value as typeof filtro;
    disegna();
  });
  radice.addEventListener("input", (e) => {
    const t = e.target as HTMLInputElement; if (t.id !== "acc-cerca") return;
    cerca = t.value; const pos = t.selectionStart; disegna();
    const nuovo = radice.querySelector<HTMLInputElement>("#acc-cerca"); nuovo?.focus(); if (pos !== null) nuovo?.setSelectionRange(pos, pos);
  });
  void carica();
};
