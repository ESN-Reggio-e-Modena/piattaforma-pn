// Carte del tema di venerdì (Rezdora / Umarell): al tocco si apre o si chiude la spiegazione; passando il mouse o toccando,
// la figura della carta si mette in risalto e l'altra va in trasparenza (data-sel sulla scena)
{
  const carte = [...document.querySelectorAll<HTMLButtonElement>(".tema-carta")];
  const scena = document.getElementById("tema-scena");
  let sopra = "";
  const aggiorna = () => {
    const aperta = carte.find((c) => c.getAttribute("aria-expanded") === "true")?.dataset.fig;
    const sel = aperta ?? sopra;
    if (scena) { if (sel) scena.dataset.sel = sel; else delete scena.dataset.sel; }
  };
  carte.forEach((c) => {
    c.addEventListener("click", () => {
      const apri = c.getAttribute("aria-expanded") !== "true";
      carte.forEach((x) => {   // una sola carta aperta alla volta
        const su = x === c && apri;
        x.setAttribute("aria-expanded", String(su));
        const d = x.querySelector<HTMLElement>(".tema-carta-desc");
        if (d) d.hidden = !su;
      });
      aggiorna();
    });
    c.addEventListener("mouseenter", () => { sopra = c.dataset.fig ?? ""; aggiorna(); });
    c.addEventListener("mouseleave", () => { sopra = ""; aggiorna(); });
    c.addEventListener("focus", () => { sopra = c.dataset.fig ?? ""; aggiorna(); });
    c.addEventListener("blur", () => { sopra = ""; aggiorna(); });
  });
}

export { scriviNomeBiglietto, avviaBigliettoGrande } from "./biglietto.js";
