// Pannello «Gestione Flappy Canary», in fondo all'area: lo vedono solo i ruoli del pannello (comunicazione, organizzatore, dev).
// Parla con la callable flappyGestione del modulo flappy, che ricontrolla il ruolo: nascondere il pannello non è la sicurezza.
import { httpsCallable } from "firebase/functions";
import { functions } from "../../../app/src/lib/firebase";

type Periodo = { inizio: number; fine: number; etichetta?: string };
type Impostazioni = { classificaVisibile: boolean; giocoAttivo: boolean; periodiStop: Periodo[] };
type Colpo = { colonne: number; d: number; t: number };
type Giocatore = {
  id: string; nome: string; email: string | null; best: number; bestAt: number | null; bestDur: number | null; minimo: number;
  partite: number; rifiutati: number; ultimoRifiuto: Colpo | null; creato: number; ultima: number | null; storico: Colpo[]; bloccato: boolean;
  terminiVersione: string | null; terminiAt: number | null;
};
type Filtro = "tutti" | "punteggio" | "avvisi" | "bloccati" | "senza";
type Ordine = "classifica" | "ultima" | "nome" | "partite";
const PAGINA = 25;
type Elenco = {
  giocatori: Giocatore[]; impostazioni: Impostazioni; stato: { attivo: boolean; motivo: string | null; ripresa: number | null };
  ora: number;
};

// tutti i luoghi del tour, nell'ordine in cui si incontrano nel gioco (ROUTE in app/src/gioco/gioco.js)
const LUOGHI: [string, string][] = [
  ["stazione","Stazione di Modena"], ["aulaMagna","Aula Plenaria"],
  ["coffee","Coffee break in plenaria"], ["mefFuori","Museo Enzo Ferrari – esterno"],
  ["mef","Museo Ferrari – interno"], ["novisad","Parco Novi Sad"], ["osteria","Social Programme venerdì – Osteria Modenese"],
  ["museiFuori","Palazzo dei Musei – esterno"], ["museiDentro","Palazzo dei Musei – interno"],
  ["viaemilia","Via Emilia"], ["pomposa","Piazza della Pomposa"],
  ["gallucci","Via Gallucci"], ["club212","Social programme sabato"],
  ["canalino","Via Canalino"], ["taglio","Via Taglio"],
  ["esn","Sede ESN More"], ["matteotti","Piazza Matteotti"],
  ["duomoFuori","Il Duomo – esterno"], ["duomo","Duomo – interno"],
  ["piazza","Piazza Grande"], ["tetti","Sopra i tetti"],
  ["battisti","Via Cesare Battisti"], ["xxsettembre","Piazza XX Settembre"],
  ["albinelliFuori","Mercato Albinelli – esterno"], ["albinelli","Mercato Albinelli – interno"],
  ["mazzini","Piazza Mazzini"], ["farini","Via Farini"],
  ["ducale","Accademia Militare"], ["accademia","Accademia – interno"],
  ["giardini","Giardini Ducali"], ["garibaldi","Largo Garibaldi"],
  ["storchi","Teatro Storchi – esterno"], ["storchiDentro","Teatro Storchi – interno"],
  ["viaTeatro","Via del Teatro"], ["teatro","Teatro Comunale Pavarotti-Freni – esterno"],
  ["teatroDentro","Teatro Comunale – interno"], ["viali","I Viali"],
  ["rotonda","Rotonda dell'Uva"], ["acetaiaFuori","Acetaia Giusti – esterno"],
  ["acetaia","Acetaia Giusti – interno"], ["resistenza","Parco della Resistenza"],
  ["stadio","Stadio Braglia"], ["maseratiFuori","Maserati – esterno"],
  ["maserati","Maserati – fabbrica"], ["parco","Parco Ferrari"],
  ["circuito","Autodromo di Modena"],
];
const ERRORI: Record<string, string> = {
  "nome-non-valido": "Nome non valido (3-12 caratteri, lettere e numeri).", "nome-vietato": "Nome non ammesso.", "nome-preso": "Nome già usato.",
  "non-trovato": "Giocatore non trovato.", "conferma-mancante": "Conferma mancante.", "id-non-valido": "Giocatore non valido.",
};

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const data = (t: number | null) => (t ? new Date(t).toLocaleString("it-IT", { dateStyle: "short", timeStyle: "short" }) : "–");
const chiama = async <T,>(dati: Record<string, unknown>): Promise<T> => (await httpsCallable(functions, "flappyGestione")(dati)).data as T;
const messaggioErrore = (e: unknown) => {
  const { message = "", code = "" } = e as { message?: string; code?: string };
  if (code.endsWith("permission-denied")) return "Non hai i permessi per questa operazione.";
  return ERRORI[message] ?? "Qualcosa non ha funzionato: riprova tra poco.";
};

export const avviaFlappyAdmin = (radice: HTMLElement): void => {
  let dati: Elenco | null = null;
  const aperti = new Set<string>();
  let cerca = "", filtro: Filtro = "tutti", ordine: Ordine = "classifica", visibili = PAGINA, msg = "", msgOk = true;

  const salva = async (parti: Record<string, unknown>) => {
    try { const r = await chiama<{ impostazioni: Impostazioni }>({ azione: "impostazioni", ...parti }); if (dati) dati.impostazioni = r.impostazioni; msg = "Salvato."; msgOk = true; await carica(); }
    catch (e) { msg = messaggioErrore(e); msgOk = false; disegna(); }
  };
  const azione = async (dati_: Record<string, unknown>, ok = "Fatto.") => {
    try { await chiama(dati_); msg = ok; msgOk = true; await carica(); }
    catch (e) { msg = messaggioErrore(e); msgOk = false; disegna(); }
  };

  const carica = async () => {
    try { dati = await chiama<Elenco>({ azione: "elenco" }); }
    catch (e) { msg = messaggioErrore(e); msgOk = false; }
    disegna();
  };

  const disegna = () => {
    if (!dati) { radice.innerHTML = `<p class="fa-nota">${esc(msg || "Caricamento…")}</p>`; return; }
    const { impostazioni: imp, stato, giocatori } = dati;
    const stato_ = stato.attivo ? `<b class="fa-ok">Attivo</b>` : stato.motivo === "gioco-in-pausa" ? `<b class="fa-no">In pausa fino alle ${esc(data(stato.ripresa))}</b>` : `<b class="fa-no">Disattivato</b>`;
    radice.innerHTML = `
      <div class="fa-blocco">
        <h3>Controllo del gioco</h3>
        <p class="fa-nota">Stato adesso: ${stato_}</p>
        <label class="fa-int"><input type="checkbox" data-imp="giocoAttivo" ${imp.giocoAttivo ? "checked" : ""}><span><b>Gioco attivo</b><br>Se disattivato nessuno può iniziare una partita e quelle in corso si fermano.</span></label>
        <label class="fa-int"><input type="checkbox" data-imp="classificaVisibile" ${imp.classificaVisibile ? "checked" : ""}><span><b>Classifica visibile ai giocatori</b><br>Se nascosta, nel gioco compare «classifica non ancora disponibile».</span></label>
      </div>
      <div class="fa-blocco">
        <h3>Periodi di stop programmati</h3>
        <div class="fa-riga">
          <label>Inizio <input type="datetime-local" id="fa-inizio"></label>
          <label>Fine <input type="datetime-local" id="fa-fine"></label>
          <input id="fa-motivo" placeholder="Motivo (facoltativo)" maxlength="80">
          <button type="button" class="ar-btn" data-a="stop-aggiungi">Aggiungi stop</button>
        </div>
        <div class="fa-riga"><button type="button" class="ar-btn" data-a="stop-pn">Aggiungi gli stop della PN (11–13 dicembre)</button><span class="fa-nota">Le sessioni di venerdì, sabato e domenica: il gioco si ferma e riparte tra una e l'altra.</span></div>
        <ul class="fa-lista">${imp.periodiStop.length ? imp.periodiStop.map((p, i) => `<li class="${p.fine < dati!.ora ? "fa-passato" : ""}"><span><b>${esc(p.etichetta || "Stop")}</b> · ${esc(data(p.inizio))} → ${esc(data(p.fine))}${p.fine < dati!.ora ? " (finito)" : ""}</span><button type="button" data-a="stop-rimuovi" data-i="${i}">Rimuovi</button></li>`).join("") : `<li class="fa-nota">Nessuno stop programmato.</li>`}</ul>
      </div>
      <div class="fa-blocco">
        <h3>Teletrasporto amministratore</h3>
        <p class="fa-nota">Apre il gioco direttamente in un luogo del tour. Le partite di prova degli admin non entrano in classifica.</p>
        <div class="fa-riga fa-tele">
          <select id="fa-luogo">${LUOGHI.map(([v, n]) => `<option value="${v}">${esc(n)}</option>`).join("")}</select>
          <button type="button" class="ar-btn" data-a="teletrasporta">Teletrasporta</button>
          <a class="ar-btn" href="/gioco">Apri il gioco</a>
        </div>
      </div>
      <div class="fa-blocco">
        <h3>Giocatori e classifica</h3>
        <div class="fa-stat">
          <div><b>${giocatori.length}</b>iscritti</div>
          <div><b>${giocatori.filter((g) => g.best > 0 && !g.bloccato).length}</b>in classifica</div>
          <div><b>${giocatori.reduce((s, g) => s + g.partite, 0)}</b>partite salvate</div>
          <div><b>${giocatori.filter((g) => g.rifiutati > 0).length}</b>da controllare</div>
          <div><b>${giocatori.filter((g) => g.bloccato).length}</b>bloccati</div>
        </div>
        <div class="fa-riga">
          <button type="button" class="ar-btn" data-a="aggiorna">Aggiorna</button>
          <button type="button" class="ar-btn" data-a="csv">Scarica CSV</button>
          <button type="button" class="fa-pericolo" data-a="azzera-tutti">Azzera tutti i punteggi</button>
        </div>
        <div class="fa-filtri">
          <input type="search" id="fa-cerca" placeholder="Cerca per nome o email" value="${esc(cerca)}" aria-label="Cerca giocatore">
          <select id="fa-filtro" aria-label="Mostra">
            <option value="tutti">Tutti</option><option value="punteggio">Con punteggio</option><option value="senza">Senza punteggio</option>
            <option value="avvisi">Da controllare</option><option value="bloccati">Bloccati</option>
          </select>
          <select id="fa-ordine" aria-label="Ordina per">
            <option value="classifica">Per classifica</option><option value="ultima">Ultima partita</option>
            <option value="partite">Più partite</option><option value="nome">Per nome</option>
          </select>
        </div>
        <div id="fa-giocatori" class="fa-giocatori" aria-live="polite"></div>
      </div>
      <p class="fa-msg ${msgOk ? "ok" : "err"}" role="status">${esc(msg)}</p>`;
    (document.getElementById("fa-filtro") as HTMLSelectElement).value = filtro;
    (document.getElementById("fa-ordine") as HTMLSelectElement).value = ordine;
    disegnaGiocatori();
  };

  /** Elenco giocatori: schede su telefono, righe in tabella su schermi larghi (solo CSS). Si ridisegna da solo, senza toccare il resto. */
  const disegnaGiocatori = () => {
    const box = document.getElementById("fa-giocatori");
    if (!box || !dati) return;
    const { giocatori } = dati;
    let pos = 0;
    const posizione = new Map(giocatori.map((g) => [g.id, g.best > 0 && !g.bloccato ? ++pos : 0]));   // la classifica vera, a prescindere dall'ordine scelto
    const q = cerca.trim().toLowerCase();
    const passa = (g: Giocatore) =>
      (filtro === "tutti" || (filtro === "punteggio" && g.best > 0) || (filtro === "senza" && g.best === 0) || (filtro === "avvisi" && g.rifiutati > 0) || (filtro === "bloccati" && g.bloccato))
      && (!q || `${g.nome} ${g.email ?? ""}`.toLowerCase().includes(q));
    const ordinamenti: Record<Ordine, (a: Giocatore, b: Giocatore) => number> = {
      classifica: (a, b) => (posizione.get(a.id) || 1e9) - (posizione.get(b.id) || 1e9) || a.nome.localeCompare(b.nome),
      ultima: (a, b) => (b.ultima ?? 0) - (a.ultima ?? 0),
      partite: (a, b) => b.partite - a.partite,
      nome: (a, b) => a.nome.localeCompare(b.nome),
    };
    const righe = giocatori.filter(passa).sort(ordinamenti[ordine]);
    const medaglia = (n: number) => (n === 1 ? "🥇" : n === 2 ? "🥈" : n === 3 ? "🥉" : String(n || "–"));
    const scheda = (g: Giocatore) => {
      const n = posizione.get(g.id) ?? 0;
      return `<article class="fa-g ${g.bloccato ? "fa-bloccato" : ""} ${n > 0 && n <= 3 ? "fa-podio" : ""}">
        <div class="fa-g-pos" title="Posizione in classifica">${medaglia(n)}</div>
        <div class="fa-g-nome"><b>${esc(g.nome)}</b><span class="fa-nota">${esc(g.email ?? "")}</span>
          <span class="fa-etichette">${g.bloccato ? `<i class="fa-no">bloccato</i>` : ""}${g.rifiutati ? `<i class="fa-no">${g.rifiutati} scartat${g.rifiutati === 1 ? "o" : "i"}</i>` : ""}${g.terminiVersione ? "" : `<i>senza termini</i>`}</span></div>
        <div class="fa-g-rec"><b>${g.best}</b><span>colonne</span></div>
        <dl class="fa-g-dati">
          <div><dt>Partite</dt><dd>${g.partite}</dd></div>
          <div><dt>Tempo record</dt><dd>${g.bestDur ? `${g.bestDur}s` : "–"}</dd></div>
          <div><dt>Ultima</dt><dd>${esc(data(g.ultima))}</dd></div>
        </dl>
        <div class="fa-azioni">
          <button type="button" data-a="storico" data-id="${g.id}">${aperti.has(g.id) ? "Chiudi" : "Partite"}</button>
          <button type="button" data-a="rinomina" data-id="${g.id}">Rinomina</button>
          <button type="button" data-a="azzera" data-id="${g.id}">Azzera</button>
          <button type="button" data-a="blocca" data-id="${g.id}" data-b="${g.bloccato ? "0" : "1"}">${g.bloccato ? "Sblocca" : "Blocca"}</button>
          <button type="button" class="fa-pericolo" data-a="elimina" data-id="${g.id}">Elimina</button>
        </div>
        ${aperti.has(g.id) ? `<div class="fa-g-storico">${g.storico.length ? g.storico.map((c) => `<span>${c.colonne} colonne in ${c.d}s · ${esc(data(c.t))}</span>`).join("") : `<span>Nessuna partita salvata.</span>`}${g.ultimoRifiuto ? `<span class="fa-no">Ultimo scartato: ${g.ultimoRifiuto.colonne} colonne in ${g.ultimoRifiuto.d}s · ${esc(data(g.ultimoRifiuto.t))} (minimo ${g.minimo}s per il record)</span>` : ""}</div>` : ""}
      </article>`;
    };
    const mostrate = righe.slice(0, visibili);
    box.innerHTML = righe.length
      ? `<p class="fa-nota">${righe.length === giocatori.length ? `${righe.length} giocatori` : `${righe.length} di ${giocatori.length} giocatori`}</p>${mostrate.map(scheda).join("")}${righe.length > mostrate.length ? `<button type="button" class="ar-btn fa-altri" data-a="altri">Mostra altri ${Math.min(PAGINA, righe.length - mostrate.length)} (${righe.length - mostrate.length} nascosti)</button>` : ""}`
      : `<p class="fa-nota">Nessun giocatore con questi filtri.</p>`;
  };


  radice.addEventListener("change", (e) => {
    const t = e.target as HTMLInputElement | HTMLSelectElement;
    if ((t as HTMLInputElement).dataset.imp) void salva({ [(t as HTMLInputElement).dataset.imp!]: (t as HTMLInputElement).checked });
    else if (t.id === "fa-filtro") { filtro = t.value as Filtro; visibili = PAGINA; disegnaGiocatori(); }
    else if (t.id === "fa-ordine") { ordine = t.value as Ordine; visibili = PAGINA; disegnaGiocatori(); }
  });
  let attesa = 0;
  radice.addEventListener("input", (e) => {
    const t = e.target as HTMLInputElement;
    if (t.id !== "fa-cerca") return;
    cerca = t.value; visibili = PAGINA;
    clearTimeout(attesa); attesa = window.setTimeout(disegnaGiocatori, 150);   // un colpo solo mentre si scrive
  });
  radice.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-a]");
    if (!b || !dati) return;
    const id = b.dataset.id ?? "";
    const g = dati.giocatori.find((x) => x.id === id);
    switch (b.dataset.a) {
      case "aggiorna": void carica(); break;
      case "altri": visibili += PAGINA; disegnaGiocatori(); break;
      case "stop-aggiungi": {
        const inizio = new Date((document.getElementById("fa-inizio") as HTMLInputElement).value).getTime();
        const fine = new Date((document.getElementById("fa-fine") as HTMLInputElement).value).getTime();
        if (!Number.isFinite(inizio) || !Number.isFinite(fine) || fine <= inizio) { msg = "Scegli un inizio e una fine valide (la fine dopo l'inizio)."; msgOk = false; disegna(); break; }
        const etichetta = (document.getElementById("fa-motivo") as HTMLInputElement).value.trim();
        void salva({ periodiStop: [...dati.impostazioni.periodiStop, { inizio, fine, ...(etichetta ? { etichetta } : {}) }] });
        break;
      }
      case "stop-pn": void azione({ azione: "stop-pn" }, "Stop della PN aggiunti."); break;
      case "stop-rimuovi": void salva({ periodiStop: dati.impostazioni.periodiStop.filter((_, i) => i !== Number(b.dataset.i)) }); break;
      case "teletrasporta": {
        const luogo = (document.getElementById("fa-luogo") as HTMLSelectElement).value;
        try { sessionStorage.setItem("fc_teleport_target", luogo); } catch { /* senza memoria di sessione il gioco si apre e basta */ }
        location.href = "/gioco";
        break;
      }
      case "csv": {
        const q = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
        let pos = 0;
        const r = [["posizione", "nome", "email", "record", "partite", "tempo_record_s", "minimo_s", "scartati", "bloccato", "ultima_partita", "iscritto", "termini"]]
          .concat(dati.giocatori.map((x) => [String(x.best > 0 && !x.bloccato ? ++pos : ""), x.nome, x.email ?? "", String(x.best), String(x.partite), String(x.bestDur ?? ""), String(x.minimo), String(x.rifiutati), x.bloccato ? "si" : "no", x.ultima ? new Date(x.ultima).toLocaleString("it-IT") : "", new Date(x.creato).toLocaleString("it-IT"), x.terminiVersione ?? ""]));
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob(["﻿" + r.map((x) => x.map(q).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
        a.download = `classifica-flappy-canary-${new Date().toISOString().slice(0, 10)}.csv`;
        a.click(); URL.revokeObjectURL(a.href);
        break;
      }
      case "azzera-tutti":
        if (prompt("Azzera i punteggi di TUTTI i giocatori (restano iscritti con il loro nome).\nScrivi AZZERA per confermare:") === "AZZERA") void azione({ azione: "azzera-tutti", conferma: "AZZERA" }, "Punteggi azzerati.");
        break;
      case "storico": if (aperti.has(id)) aperti.delete(id); else aperti.add(id); disegnaGiocatori(); break;
      case "rinomina": {
        const nuovo = g && prompt(`Nuovo nome per ${g.nome} (3-12 caratteri):`, g.nome);
        if (nuovo) void azione({ azione: "rinomina", id, nome: nuovo }, "Nome cambiato.");
        break;
      }
      case "azzera": if (g && confirm(`Azzerare il punteggio di ${g.nome}?`)) void azione({ azione: "azzera", id }, "Punteggio azzerato."); break;
      case "blocca": void azione({ azione: "blocca", id, bloccato: b.dataset.b === "1" }, b.dataset.b === "1" ? "Giocatore bloccato." : "Giocatore sbloccato."); break;
      case "elimina": if (g && confirm(`Eliminare ${g.nome}? Perde nome e punteggio.`)) void azione({ azione: "elimina", id }, "Giocatore eliminato."); break;
    }
  });

  void carica();
};
