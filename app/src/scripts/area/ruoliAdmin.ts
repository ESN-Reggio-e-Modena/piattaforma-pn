// Scheda «Ruoli» del pannello (organizzatore e dev): prima si cerca la persona (nome, email, filtro per ruolo),
// poi dalla sua riga si aprono le caselle dei ruoli e si salva. In elenco ci sono OC e Staff (gli unici a cui si danno ruoli)
// più chi ha già un ruolo: a chi non è OC/Staff i ruoli si possono solo togliere. Parla con le callable elencoRuoli e impostaRuoli,
// che ricontrollano il ruolo; «dev» lo tocca solo un dev.
import { httpsCallable } from "firebase/functions";
import { auth, functions } from "../../lib/firebase";

type Persona = { email: string; nome: string; gruppo: string; ruoli: string[] };
type Elenco = {
  conRuoli: { email: string; nome: string; gruppo: string; ruoli: string[] }[];
  iscritti: { email: string; nome: string; gruppo: string }[];
  sonoDev: boolean; ruoli: string[];
};

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const motivo = (e: unknown) => {
  const c = e as { code?: string; message?: string };
  return c.code?.endsWith("invalid-argument") || c.code?.endsWith("permission-denied") ? String(c.message).replace(/\s*\[\d+\]$/, "") : "Operazione non riuscita: riprova tra poco.";
};
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
/** Cosa sblocca ogni ruolo nel pannello (le schede in src/pages/admin.astro, data-ruolo). */
const DESCRIZIONI: Record<string, string> = {
  comunicazione: "Bacheca, sezioni dell'area, contenuti live, accessi, Flappy Canary",
  organizzatore: "Accessi, turni, file da Drive, Flappy Canary, ruoli",
  iscrizioni: "File da Drive",
  dev: "Tutto; è l'unico che può dare o togliere il ruolo dev",
};
const MAX = 60;   // righe mostrate senza ricerca: con la ricerca si arriva a chiunque

export const avviaRuoliAdmin = (radice: HTMLElement): void => {
  let dati: Elenco | null = null, persone: Persona[] = [], msg = "Caricamento…";
  let cerca = "", filtroRuolo = "__con";
  let aperta = "", bozza = new Set<string>(), revoca = false, occupato = false;
  const esiti = new Map<string, { testo: string; errore: boolean }>();

  // OC e Staff attivi più chi ha già un ruolo (anche un partecipante, o un account dev non iscritto): una riga per email
  const unisci = (d: Elenco): Persona[] => {
    const m = new Map<string, Persona>();
    for (const p of d.iscritti) m.set(p.email.toLowerCase(), { email: p.email, nome: p.nome, gruppo: p.gruppo, ruoli: [] });
    for (const p of d.conRuoli) {
      const k = p.email.toLowerCase(), gia = m.get(k);
      if (gia) gia.ruoli = p.ruoli; else m.set(k, { email: p.email, nome: p.nome, gruppo: p.gruppo, ruoli: p.ruoli });
    }
    return [...m.values()].sort((a, b) => (a.nome || a.email).localeCompare(b.nome || b.email, "it"));
  };
  const carica = async () => {
    try { dati = (await httpsCallable(functions, "elencoRuoli")({})).data as Elenco; persone = unisci(dati); msg = ""; }
    catch (e) { msg = motivo(e); }
    disegna();
  };

  const filtrate = () => {
    const q = norm(cerca.trim());
    return persone.filter((p) => (!q || norm(`${p.nome} ${p.email}`).includes(q))
      && (!filtroRuolo || (filtroRuolo === "__con" ? p.ruoli.length > 0 : filtroRuolo === "__senza" ? !p.ruoli.length : p.ruoli.includes(filtroRuolo))));
  };

  const editor = (p: Persona) => {
    const d = dati!;
    const caselle = d.ruoli.map((r) => {
      const soloDev = r === "dev" && !d.sonoDev;
      const soloTogliere = !soloDev && p.gruppo !== "oc" && !d.sonoDev && !p.ruoli.includes(r);   // a chi non è OC/Staff non se ne aggiungono
      return `<label class="ru-casella"><input type="checkbox" data-ruolo-casella="${esc(r)}"${bozza.has(r) ? " checked" : ""}${soloDev || soloTogliere || occupato ? " disabled" : ""}>
        <span><b>${esc(r)}</b><small>${esc(DESCRIZIONI[r] ?? "")}${soloDev ? " · solo un dev può cambiarlo" : soloTogliere ? " · si dà solo a OC e Staff" : ""}</small></span></label>`;
    }).join("");
    return `<div class="ru-editor">
      <fieldset class="ru-ruoli"><legend>Ruoli di ${esc(p.nome || p.email)}</legend>${caselle}</fieldset>
      <label class="ru-casella"><input type="checkbox" data-revoca${revoca ? " checked" : ""}${occupato ? " disabled" : ""}><span><b>Chiudi le sessioni aperte</b><small>deve rifare l'accesso; senza, i ruoli nuovi valgono dal prossimo accesso</small></span></label>
      <div class="ru-azioni"><button type="button" data-salva="${esc(p.email)}"${occupato ? " disabled" : ""}>${occupato ? "Salvataggio…" : "Salva"}</button>
      <button type="button" data-annulla${occupato ? " disabled" : ""}>Annulla</button></div></div>`;
  };

  const disegna = () => {
    if (!dati) { radice.innerHTML = `<p class="fa-nota">${esc(msg)}</p>`; return; }
    const tutte = filtrate(), mostrate = cerca.trim() ? tutte : tutte.slice(0, MAX);
    const menu = (id: string, nome: string, val: string, voci: [string, string][]) => `<label class="acc-menu">${nome} <select data-filtro="${id}">${voci.map(([v, n]) => `<option value="${esc(v)}"${v === val ? " selected" : ""}>${esc(n)}</option>`).join("")}</select></label>`;
    const conta = (r: string) => persone.filter((p) => p.ruoli.includes(r)).length;
    const ETICHETTE: Record<string, string> = { "": " · non iscritto: lo cambia solo un dev", partecipante: " · partecipante: i ruoli si possono solo togliere", fee: " · Fee Feste: i ruoli si possono solo togliere" };
    // un non iscritto non è modificabile da chi non è dev (impostaRuoli lo rifiuta): niente tasto
    const modificabile = (p: Persona) => dati!.sonoDev || p.gruppo !== "";
    const riga = (p: Persona) => {
      const e = esiti.get(p.email.toLowerCase());
      return `<li class="ru-persona${aperta === p.email ? " aperta" : ""}"><div class="ru-testa"><span><b>${esc(p.nome || p.email)}</b><small>${esc(p.email)}${esc(ETICHETTE[p.gruppo] ?? "")}</small></span>
        <span class="ru-chip">${p.ruoli.length ? p.ruoli.map((r) => `<b>${esc(r)}</b>`).join(" ") : "<small>nessun ruolo</small>"}</span>
        ${aperta === p.email || !modificabile(p) ? "" : `<button type="button" data-apri="${esc(p.email)}">${p.ruoli.length ? "Modifica ruoli" : "Assegna ruoli"}</button>`}</div>
        ${e ? `<p class="msg ${e.errore ? "err" : "ok"}">${esc(e.testo)}</p>` : ""}${aperta === p.email ? editor(p) : ""}</li>`;
    };
    radice.innerHTML = `
      <div class="acc-filtri">
        ${menu("ruolo", "Ruolo", filtroRuolo, [["", "Tutti"], ["__con", "Con almeno un ruolo"], ["__senza", "Senza ruoli"], ...dati.ruoli.map((r) => [r, `${r} (${conta(r)})`] as [string, string])])}
        <button type="button" data-reset>Reset filtri</button>
      </div>
      <label class="acc-cerca">Cerca <input id="ru-cerca" type="search" value="${esc(cerca)}" placeholder="nome, cognome o email" autocomplete="off"></label>
      <p class="fa-nota">${tutte.length} ${tutte.length === 1 ? "persona" : "persone"}${mostrate.length < tutte.length ? ` · ne vedi ${mostrate.length}: cerca per nome o email per trovare le altre` : ""}${msg ? ` · ${esc(msg)}` : ""}</p>
      ${mostrate.length ? `<ul class="avvisi lista-rapida ru-elenco">${mostrate.map(riga).join("")}</ul>` : `<p class="fa-nota">Nessuno con questi filtri.</p>`}`;
  };

  radice.addEventListener("input", (e) => {
    const t = e.target as HTMLInputElement;
    if (t.id !== "ru-cerca") return;
    cerca = t.value; const pos = t.selectionStart; disegna();
    const nuovo = radice.querySelector<HTMLInputElement>("#ru-cerca"); nuovo?.focus(); if (pos !== null) nuovo?.setSelectionRange(pos, pos);
  });
  radice.addEventListener("change", (e) => {
    const t = e.target as HTMLInputElement & HTMLSelectElement;
    if (t.dataset.filtro === "ruolo") { filtroRuolo = t.value; disegna(); }
    else if (t.dataset.ruoloCasella) { if (t.checked) bozza.add(t.dataset.ruoloCasella); else bozza.delete(t.dataset.ruoloCasella); }
    else if (t.hasAttribute("data-revoca")) revoca = t.checked;
  });
  radice.addEventListener("click", async (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>("button");
    if (!b || !dati) return;
    if (b.hasAttribute("data-reset")) { cerca = ""; filtroRuolo = "__con"; disegna(); return; }
    if (b.dataset.apri) {
      aperta = b.dataset.apri; bozza = new Set(persone.find((p) => p.email === aperta)?.ruoli ?? []); revoca = false;
      esiti.delete(aperta.toLowerCase()); disegna(); return;
    }
    if (b.hasAttribute("data-annulla")) { aperta = ""; disegna(); return; }
    if (b.dataset.salva) {
      const email = b.dataset.salva.toLowerCase();
      // si mandano tutti i ruoli che si possono cambiare, accesi o spenti: così quello che si vede è quello che resta
      const ruoli = Object.fromEntries(dati.ruoli.filter((r) => r !== "dev" || dati!.sonoDev).map((r) => [r, bozza.has(r)]));
      occupato = true; disegna();
      try {
        await httpsCallable(functions, "impostaRuoli")({ email, ruoli, revocaSessioni: revoca });
        let testo = "Ruoli salvati.";
        if (auth.currentUser?.email?.toLowerCase() === email) { await auth.currentUser.getIdToken(true); testo += " Sono i tuoi: ricarica la pagina per vedere le schede giuste."; }
        esiti.set(email, { testo, errore: false }); aperta = "";
        await carica();
      } catch (err) { esiti.set(email, { testo: motivo(err), errore: true }); }
      occupato = false; disegna();
    }
  });

  void carica();
};
