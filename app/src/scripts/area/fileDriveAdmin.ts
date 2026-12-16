// Scheda «File da Drive» del pannello (organizzatore, iscrizioni): i file che si aggiornano da soli ogni 5 minuti
// (moduli/drive-sync/functions/index.ts). Per ogni file: ultimo esito, «Aggiorna ora» e impostazioni (link, alias, acceso/spento).
// Parla solo con la callable sincronizzaFile, che ricontrolla il ruolo.
import { httpsCallable } from "firebase/functions";
import { functions } from "../../lib/firebase";

type Fonte = {
  chiave: string; nome: string; modificabile: boolean; usaAlias: boolean; link: string; apri: string; forzabile: boolean; alias: string[]; attiva: boolean; esito: string; messaggio: string;
  errori: string[]; avvisi: string[]; nomeFile: string; ultimaSincronizzazione: number | null; ultimoControllo: number | null;
};
type Stato = { fonti: Fonte[]; emailServizio: string; ultimo?: { esito: string; messaggio: string } };
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const chiama = async (dati: Record<string, unknown>): Promise<Stato> => (await httpsCallable(functions, "sincronizzaFile", { timeout: 120_000 })(dati)).data as Stato;
const motivo = (e: unknown) => { const c = e as { code?: string; message?: string }; return c.code?.endsWith("invalid-argument") ? String(c.message) : c.code?.endsWith("permission-denied") ? "Non hai i permessi per questa operazione." : "Operazione non riuscita: riprova tra poco."; };
const quando = (ms: number | null) => (ms ? new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", weekday: "short", hour: "2-digit", minute: "2-digit" }).format(ms) : "mai");
const NOMI: Record<string, string> = { ok: "Aggiornato", invariato: "Nessun cambiamento", bloccata: "Bloccato", errore: "Errore" };

export const avviaFileDriveAdmin = (radice: HTMLElement): void => {
  let s: Stato | null = null, msg = "Caricamento…", occupato = "";
  const messaggi: Record<string, string> = {};

  const elenco = (titolo: string, voci: string[]) => voci.length
    ? `<details><summary>${esc(titolo)} (${voci.length})</summary><ul>${voci.map((v) => `<li>${esc(v)}</li>`).join("")}</ul></details>` : "";

  const riquadro = (f: Fonte) => {
    const stato = !f.link ? "Da configurare" : !f.attiva ? "Automatico spento" : `Automatico acceso, ogni 5 minuti · ultimo controllo ${quando(f.ultimoControllo)}`;
    const qui = occupato === f.chiave;
    if (!f.modificabile) {
      return `<div class="rap-avviso" data-fonte="${esc(f.chiave)}"><h3>${esc(f.nome)}</h3>
        <p class="fa-nota">${esc(stato)}${f.nomeFile ? ` · «${esc(f.nomeFile)}»` : ""} · lo gestisce l'organizzazione.</p>
        ${f.esito && NOMI[f.esito] ? `<p class="fa-nota"><b>${esc(NOMI[f.esito])}</b> (${quando(f.ultimaSincronizzazione)})</p>` : ""}</div>`;
    }
    return `<div class="rap-avviso" data-fonte="${esc(f.chiave)}">
      <h3>${esc(f.nome)}</h3>
      <p class="fa-nota">${esc(stato)}${f.nomeFile ? ` · «${esc(f.nomeFile)}»` : ""}${f.apri ? ` · <a href="${esc(f.apri)}" target="_blank" rel="noopener">apri il file</a>` : ""}</p>
      ${f.esito && NOMI[f.esito] ? `<p${f.esito === "bloccata" || f.esito === "errore" ? ` class="evidenzia"` : ""}><b>${esc(NOMI[f.esito])}</b> (${quando(f.ultimaSincronizzazione)}): ${esc(f.messaggio)}</p>` : ""}
      ${elenco("Da correggere nel file", f.errori)}${elenco("Avvisi", f.avvisi)}
      <div class="acc-filtri">
        <button type="button" data-ora ${occupato || !f.link ? "disabled" : ""}>${qui ? "Aggiorno…" : "Aggiorna ora"}</button>
        ${f.forzabile && !occupato ? `<button type="button" data-forza>Aggiorna comunque</button>` : ""}
      </div>
      ${messaggi[f.chiave] ? `<p class="fa-nota">${esc(messaggi[f.chiave])}</p>` : ""}
      <details${f.link ? "" : " open"}><summary>Impostazioni</summary>
        <form>
          <label>Link del file su Drive <input name="link" type="text" inputmode="url" autocomplete="off" value="${esc(f.link)}" placeholder="https://docs.google.com/spreadsheets/d/…"></label>
          <label${f.usaAlias ? "" : " hidden"}>Alias, uno per riga (Nome nel file=Nome nell'iscrizione, oppure =email)<textarea name="alias" rows="3">${esc(f.alias.join("\n"))}</textarea></label>
          <label class="riga"><input type="checkbox" name="attiva" ${f.attiva ? "checked" : ""}> Aggiorna in automatico ogni 5 minuti</label>
          <button type="submit" ${occupato ? "disabled" : ""}>Salva impostazioni</button>
        </form>
      </details>
    </div>`;
  };

  // ridisegnare tutta la scheda non deve far perdere ciò che si sta scrivendo nei moduli né chiudere i riquadri aperti
  const ricorda = () => {
    const moduli = new Map([...radice.querySelectorAll<HTMLFormElement>("[data-fonte] form")].map((f) => [f.closest<HTMLElement>("[data-fonte]")!.dataset.fonte!, f]));
    const aperti = new Set([...radice.querySelectorAll<HTMLDetailsElement>("[data-fonte] details[open]")].map((d) => `${d.closest<HTMLElement>("[data-fonte]")!.dataset.fonte} ${d.querySelector("summary")?.textContent}`));
    const valori = [...moduli].map(([k, f]) => [k, { link: f.link.value, alias: (f.alias as HTMLTextAreaElement).value, attiva: (f.attiva as HTMLInputElement).checked }] as const);
    return () => {
      for (const [k, v] of valori) {
        const f = radice.querySelector<HTMLFormElement>(`[data-fonte="${k}"] form`); if (!f || salvato === k) continue;
        (f.link as HTMLInputElement).value = v.link; (f.alias as HTMLTextAreaElement).value = v.alias; (f.attiva as HTMLInputElement).checked = v.attiva;
      }
      radice.querySelectorAll<HTMLDetailsElement>("[data-fonte] details").forEach((d) => {
        if (aperti.has(`${d.closest<HTMLElement>("[data-fonte]")!.dataset.fonte} ${d.querySelector("summary")?.textContent}`)) d.open = true;
      });
    };
  };
  let salvato = "";   // la fonte appena salvata con successo mostra i valori del server

  const disegna = () => {
    const ripristina = ricorda();
    disegnaTutto();
    ripristina();
  };
  const disegnaTutto = () => {
    if (!s) { radice.innerHTML = `<p class="fa-nota">${esc(msg)}</p>`; return; }
    radice.innerHTML = `<p class="fa-nota">Ogni 5 minuti si controlla se i file sono cambiati e, se sì, si aggiornano i dati dell'area.
      ${s.emailServizio ? `Ogni file va condiviso come «Visualizzatore» con <code>${esc(s.emailServizio)}</code>.` : ""}
      I dati si modificano solo nei file (Excel o Fogli Google): dal sito non si possono cambiare.</p>${s.fonti.map(riquadro).join("")}`;
  };

  const esegui = async (fonte: string, dati: Record<string, unknown>, ok = "") => {
    occupato = fonte; messaggi[fonte] = ""; salvato = ""; disegna();
    // «già in corso» non viene salvato tra gli esiti: si mostra qui, altrimenti sembrerebbe un aggiornamento riuscito
    try { s = await chiama({ ...dati, fonte }); messaggi[fonte] = ok || (s.ultimo?.esito === "errore" ? s.ultimo.messaggio : ""); if (dati.azione === "configura") salvato = fonte; } catch (e) { messaggi[fonte] = motivo(e); }
    occupato = ""; disegna(); salvato = "";
  };

  radice.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>("button"); if (!b) return;
    const fonte = b.closest<HTMLElement>("[data-fonte]")?.dataset.fonte; if (!fonte) return;
    if (b.hasAttribute("data-ora")) void esegui(fonte, { azione: "ora" });
    if (b.hasAttribute("data-forza") && confirm("Scrivere comunque i dati del file, anche se il controllo di sicurezza l'ha bloccato?")) void esegui(fonte, { azione: "ora", forza: true });
  });
  radice.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target as HTMLFormElement, fonte = f.closest<HTMLElement>("[data-fonte]")?.dataset.fonte; if (!fonte) return;
    const d = new FormData(f);
    void esegui(fonte, { azione: "configura", link: d.get("link"), alias: d.get("alias"), attiva: d.get("attiva") === "on" }, "Impostazioni salvate.");
  });

  void chiama({ azione: "stato" }).then((r) => { s = r; disegna(); }, (e) => { msg = motivo(e); disegna(); });
  disegna();
};
