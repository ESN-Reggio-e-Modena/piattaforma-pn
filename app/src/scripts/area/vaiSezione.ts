// Dalle notifiche e dalla bacheca alla sezione giusta dell'area («sez-social», «sez-checkin»…).
/** Scorre fino alla sezione, se per questa persona c'è ed è visibile. Restituisce se l'ha trovata. */
export const vaiAllaSezione = (id: string): boolean => {
  if (!/^sez-[a-z0-9-]+$/.test(id)) return false;
  const el = document.getElementById(id);
  if (!el || el.offsetParent === null) return false;   // non esiste, o è nascosta (area diversa / non ancora a orario)
  el.scrollIntoView({ behavior: "smooth", block: "start" });
  el.classList.remove("sez-evidenziata"); void el.offsetWidth; el.classList.add("sez-evidenziata");   // un lampo per far capire dov'è
  return true;
};

/** Ascolta la notifica toccata a pagina già aperta (il service worker manda «vai-alla-sezione»), e i tocchi sugli avvisi della bacheca. */
export const avviaVaiAllaSezione = (): void => {
  navigator.serviceWorker?.addEventListener("message", (e) => { if (e.data?.tipo === "vai-alla-sezione") vaiAllaSezione(String(e.data.id ?? "")); });
  // un avviso porta a una sezione dell'area (data-vai) o a una pagina del sito (data-vai-url, es. la locandina nell'area pubblica)
  const apri = (el: HTMLElement) => { if (el.dataset.vai) vaiAllaSezione(el.dataset.vai); else if (el.dataset.vaiUrl) location.assign(el.dataset.vaiUrl); };
  document.addEventListener("click", (e) => {
    const li = (e.target as HTMLElement).closest<HTMLElement>("[data-vai], [data-vai-url]");
    if (li && !(e.target as HTMLElement).closest("a, button")) apri(li);
  });
  document.addEventListener("keydown", (e) => {
    const li = (e.target as HTMLElement).closest?.<HTMLElement>("[data-vai], [data-vai-url]");
    if (li && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); apri(li); }
  });
};

/** Se la pagina si è aperta da una notifica («/area#sez-social») si va alla sezione appena l'area è pronta. */
export const vaiAllaSezioneDelLink = (): void => {
  const h = location.hash.slice(1);
  if (h.startsWith("sez-")) setTimeout(() => { if (vaiAllaSezione(h)) history.replaceState(null, "", location.pathname + location.search); }, 500);
};
