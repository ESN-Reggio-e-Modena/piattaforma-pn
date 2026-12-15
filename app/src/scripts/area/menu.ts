// Menù a tendina dell'area riservata: elenca le sezioni che questa persona vede e porta alla sezione scelta.
// Le voci si costruiscono dai titoli (h2) delle sezioni visibili, copiando le due lingue: il cambio IT/EN funziona da solo.
const $ = (id: string) => document.getElementById(id);

const chiudi = () => {
  $("ar-menu-lista")?.setAttribute("hidden", "");
  $("ar-menu-btn")?.setAttribute("aria-expanded", "false");
};

/** Ricostruisce l'elenco dalle sezioni visibili (dipende dal ruolo: alcune sezioni sono solo per OC, partecipanti ecc.). */
export const costruisciMenu = () => {
  const lista = $("ar-menu-lista");
  if (!lista) return;
  const voci: HTMLElement[] = [];
  document.querySelectorAll<HTMLElement>("#riservata section.ar-sez").forEach((s, i) => {
    const titolo = s.querySelector(":scope > h2");
    if (!titolo || s.offsetParent === null) return;   // senza titolo o nascosta
    if (!s.id) s.id = `sez-auto-${i}`;
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = `#${s.id}`; a.setAttribute("role", "menuitem");
    a.append(...[...titolo.childNodes].map((n) => n.cloneNode(true)));
    li.appendChild(a); voci.push(li);
  });
  lista.replaceChildren(...voci);
};

/** Collega i pulsanti: da chiamare una volta sola. */
export const avviaMenu = () => {
  const btn = $("ar-menu-btn"), lista = $("ar-menu-lista");
  if (!btn || !lista) return;
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const apri = lista.hasAttribute("hidden");
    if (apri) { costruisciMenu(); lista.removeAttribute("hidden"); } else lista.setAttribute("hidden", "");
    btn.setAttribute("aria-expanded", String(apri));
  });
  lista.addEventListener("click", (e) => {
    const a = (e.target as HTMLElement).closest("a");
    if (!a) return;
    e.preventDefault();
    const dest = document.getElementById((a.getAttribute("href") ?? "").slice(1));
    chiudi();
    const ridotto = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    dest?.scrollIntoView({ behavior: ridotto ? "auto" : "smooth", block: "start" });
  });
  document.addEventListener("click", (e) => { if (!(e.target as HTMLElement).closest("#ar-menu")) chiudi(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !lista.hasAttribute("hidden")) { chiudi(); btn.focus(); } });
};
