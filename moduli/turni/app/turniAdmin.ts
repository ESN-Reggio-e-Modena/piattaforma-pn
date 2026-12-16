// Scheda «Turni» del pannello /admin (organizzatore): calendario dei turni di OC e Staff, in sola lettura.
// I turni si modificano solo nella Bibbia (Excel su Drive): il sito la rilegge ogni 5 minuti.
// Parla solo con la callable turniGestione (moduli/turni/functions/turniGestione.ts), che ricontrolla il ruolo.
import { httpsCallable } from "firebase/functions";
import { functions } from "../../../app/src/lib/firebase";
import { giorniIntorno } from "../../../app/src/lib/date";
import { calendarioTurni, serataDi } from "./turni";

type Turno = { id: string; giorno: string; inizio: string; fine: string; attivita: string; descrizione?: string; luogo?: string; note?: string; persone: string[]; nomi?: string[]; origine?: string };
type Persona = { uid: string; nome: string; categoria: string };
// I giorni dei turni (dai due prima al giorno dopo l'evento), con il nome breve: «Mer 9».
const NOME_GIORNO = new Intl.DateTimeFormat("it-IT", { weekday: "short", day: "numeric", timeZone: "UTC" });
const GIORNI: [string, string][] = giorniIntorno(2, 1).map((g) => {
  const nome = NOME_GIORNO.format(new Date(`${g}T12:00:00Z`));
  return [g, nome.charAt(0).toUpperCase() + nome.slice(1)];
});
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const chiama = async <T,>(dati: Record<string, unknown>): Promise<T> => (await httpsCallable(functions, "turniGestione")(dati)).data as T;
const motivo = (e: unknown) => { const c = (e as { code?: string; message?: string }); return c.code?.endsWith("permission-denied") ? "Non hai i permessi per questa operazione." : c.code?.endsWith("invalid-argument") || c.code?.endsWith("not-found") ? String(c.message).replace(/\s*\[\d+\]$/, "") : "Operazione non riuscita: riprova tra poco."; };

export const avviaTurniAdmin = (radice: HTMLElement): void => {
  let turni: Turno[] = [], persone: Persona[] = [], caricato = false, aggiornato: number | null = null;
  let giorno = "tutti", chi = "", msg = "Caricamento…";
  let giornoCal: string | null = null;   // la giornata mostrata nel calendario (una alla volta, con le frecce)
  let scelto: string | null = null;   // turno aperto dal calendario (si vedono le info)
  const aperti = new Set<string>();   // giorni aperti (le tendine sono chiuse di default)

  const carica = async (esito = "") => {
    try { ({ turni, persone, aggiornato } = await chiama<{ turni: Turno[]; persone: Persona[]; aggiornato: number | null }>({ azione: "elenco" })); caricato = true; msg = esito; if (chi && !persone.some((p) => p.uid === chi)) chi = ""; }
    catch (e) { msg = motivo(e); }
    disegna();
  };

  const voce = (t: Turno) => `<li><b>${esc(t.inizio)}–${esc(t.fine)}${serataDi(t) !== t.giorno ? " (notte)" : ""} · ${esc(t.attivita)}</b>`
    + `<br>${esc((t.nomi ?? []).join(", ") || "nessuno")}${t.luogo ? `<br><small>📍 ${esc(t.luogo)}</small>` : ""}${t.descrizione ? `<br><small>${esc(t.descrizione).replace(/\n/g, "<br>")}</small>` : ""}${t.note ? `<br><small><i>${esc(t.note)}</i></small>` : ""}`
    + "</li>";

  const nomeGiorno = (g: string) => GIORNI.find(([v]) => v === g)?.[1] ?? g.slice(5);
  const ore = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  /** Calendario completo: una colonna per giorno (la notte sta con la sera prima), una riga per ora; si tocca un turno per vederne le info. */
  const calendario = (lista: Turno[]) => {
    const giorniCal = [...new Set(lista.map((t) => serataDi(t)))].sort();
    const c = calendarioTurni(lista, giorniCal);   // le ore sono quelle di tutte le giornate, così passando da una all'altra la griglia non cambia
    if (!c) return "";
    if (!giornoCal || !giorniCal.includes(giornoCal)) giornoCal = giorniCal[0]!;
    const pos = giorniCal.indexOf(giornoCal), corrente = c.giorni.find((g) => g.giorno === giornoCal)!;
    const PX = 44, LARGHEZZA_CORSIA = 170, alto = ((c.a - c.da) / 60) * PX;
    const righe = Array.from({ length: (c.a - c.da) / 60 }, (_, i) => `<i style="top:${i * PX}px"><span>${ore(c.da + i * 60)}</span></i>`).join("");
    const colonne = [corrente].map((g) => `<div class="cal-col"><b class="cal-giorno">${esc(nomeGiorno(g.giorno))}</b><div class="cal-corpo" style="height:${alto}px;background:repeating-linear-gradient(to bottom,#fff 0,#fff ${PX - 1}px,#ece6e2 ${PX - 1}px,#ece6e2 ${PX}px)">`
      + g.blocchi.map((b) => {
        const h = Math.max(((b.a - b.da) / 60) * PX - 2, 30);
        return `<button type="button" class="cal-turno${b.turno.id === scelto ? " scelto" : ""}" data-sel="${esc(b.turno.id)}" title="${esc(b.turno.attivita)}" style="top:${((b.da - c.da) / 60) * PX}px;height:${h}px;left:${(b.corsia / b.corsie) * 100}%;width:${100 / b.corsie}%">`
          + `<span>${esc(b.turno.attivita)}</span></button>`;
      }).join("") + "</div></div>").join("");
    const nav = `<div class="tg-nav"><button type="button" data-giorno="-1" aria-label="Giornata precedente"${pos === 0 ? " disabled" : ""}>‹</button><b>${esc(nomeGiorno(giornoCal))} dicembre · ${corrente.blocchi.length} ${corrente.blocchi.length === 1 ? "turno" : "turni"}</b><button type="button" data-giorno="1" aria-label="Giornata successiva"${pos === giorniCal.length - 1 ? " disabled" : ""}>›</button></div>`;
    return `${nav}<div class="tg-cal"><div class="cal-griglia" style="grid-template-columns:44px minmax(${Math.max(1, ...corrente.blocchi.map((b) => b.corsie)) * LARGHEZZA_CORSIA}px, 1fr)"><div class="cal-ore"><b class="cal-giorno">&nbsp;</b><div class="cal-corpo" style="height:${alto}px">${righe}</div></div>${colonne}</div></div>`;
  };
  const scheda = (t: Turno) => `<div class="tg-sheet" role="dialog" aria-label="Info sul turno"><button type="button" class="tg-chiudi" data-chiudi aria-label="Chiudi">×</button>
    <h3>${esc(t.attivita)}</h3>
    <p><b>${esc(nomeGiorno(serataDi(t)))}${serataDi(t) !== t.giorno ? " (notte)" : ""}</b> · ${esc(t.inizio)}–${esc(t.fine)}</p>
    ${t.luogo ? `<p>📍 ${esc(t.luogo)}</p>` : ""}${t.descrizione ? `<p>${esc(t.descrizione).replace(/\n/g, "<br>")}</p>` : ""}${t.note ? `<p><i>${esc(t.note)}</i></p>` : ""}
    <p><b>Persone (${t.persone.length}):</b> ${esc((t.nomi ?? []).join(", ") || "nessuno")}</p></div>`;

  const disegna = () => {
    if (!caricato) { radice.innerHTML = `<p class="fa-nota">${esc(msg)}</p>`; return; }
    // la notte (prima delle 6) sta con la sera prima, come nelle schede della Bibbia
    const filtrati = turni.filter((t) => (giorno === "tutti" || serataDi(t) === giorno) && (!chi || t.persone.includes(chi)))
      .sort((a, b) => `${a.giorno} ${a.inizio} ${a.attivita}`.localeCompare(`${b.giorno} ${b.inizio} ${b.attivita}`));
    const menu = (id: string, nome: string, val: string, voci: [string, string][]) => `<label class="acc-menu">${nome} <select data-menu="${id}">${voci.map(([v, n]) => `<option value="${esc(v)}"${v === val ? " selected" : ""}>${esc(n)}</option>`).join("")}</select></label>`;
    radice.innerHTML = `
      <p class="fa-nota">I turni si modificano solo nella Bibbia (Excel su Drive): il sito la rilegge ogni 5 minuti, oppure subito da «File da Drive» con «Aggiorna ora».</p>
      <div class="acc-filtri">
        ${menu("giorno", "Giorno", giorno, [["tutti", "Tutti"], ...GIORNI])}
        ${menu("chi", "Persona", chi, [["", "Tutti"], ...persone.map((p) => [p.uid, p.nome] as [string, string])])}
        <button type="button" data-aggiorna>Aggiorna</button>
      </div>
      <p class="fa-nota"><b>Ultimo aggiornamento dei turni: ${aggiornato ? esc(new Date(aggiornato).toLocaleString("it-IT", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })) : "non registrato"}</b></p>
      <p class="fa-nota">${filtrati.length} turni${msg ? ` · ${esc(msg)}` : ""}</p>
      <h3 class="tg-titolo">Calendario di tutti i turni</h3>
      ${calendario(turni.filter((t) => !chi || t.persone.includes(chi))) || "<p>Nessun turno.</p>"}
      <p class="fa-nota">Tocca un turno per vederne le info.</p>
      <div class="acc-oc">${GIORNI.filter(([g]) => filtrati.some((t) => serataDi(t) === g)).map(([g, n]) => {
        const del = filtrati.filter((t) => serataDi(t) === g);
        return `<details class="nt-tendina tg-tendina" data-g="${g}"${aperti.has(g) ? " open" : ""}><summary><span>${n} dicembre</span><em>${del.length}</em></summary><ul class="avvisi">${del.map(voce).join("")}</ul></details>`;
      }).join("") || "<p>Nessun turno.</p>"}</div>${scelto && turni.find((t) => t.id === scelto) ? scheda(turni.find((t) => t.id === scelto)!) : ""}`;
  };

  radice.addEventListener("toggle", (e) => {
    const d = e.target as HTMLDetailsElement, g = d.dataset?.g; if (!g) return;
    if (d.open) aperti.add(g); else aperti.delete(g);
  }, true);
  radice.addEventListener("change", (e) => {
    const s = (e.target as HTMLElement).closest<HTMLSelectElement>("select[data-menu]");
    if (s) { if (s.dataset.menu === "giorno") giorno = s.value; else chi = s.value; disegna(); }
  });
  radice.addEventListener("click", async (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>("button"); if (!b) return;
    if (b.dataset.giorno) {
      const tutti = [...new Set(turni.filter((t) => !chi || t.persone.includes(chi)).map((t) => serataDi(t)))].sort();
      const i = tutti.indexOf(giornoCal ?? "") + Number(b.dataset.giorno);
      if (i >= 0 && i < tutti.length) { giornoCal = tutti[i]!; scelto = null; }
      return disegna();
    }
    if (b.dataset.sel) { scelto = scelto === b.dataset.sel ? null : b.dataset.sel; return disegna(); }
    if (b.hasAttribute("data-chiudi")) { scelto = null; return disegna(); }
    if (b.hasAttribute("data-aggiorna")) { msg = "Caricamento…"; disegna(); return void carica(); }
  });
  void carica();
};
