// Biglietto del buffet (sezione Social Programme di sabato).
// Nome: nel font di titolo, rimpicciolito se è troppo lungo per lo spazio a sinistra (misure in cqw, così restano giuste anche a schermo intero).
export const scriviNomeBiglietto = (nome: string) => {
  // i biglietti sono due (Partecipanti/OC e Fee Feste con il Pack del sabato): il nome va su tutti
  document.querySelectorAll<HTMLElement>(".biglietto-nome").forEach((el) => scriviNome(el, nome));
};
const scriviNome = (el: HTMLElement, nome: string) => {
  el.textContent = nome;
  el.style.fontSize = "";
  // la sezione può essere nascosta (larghezza 0): si misura appena si vede
  const adatta = () => {
    const larg = el.parentElement?.clientWidth ?? 0, max = larg * 0.42;   // il nome sta a sinistra, prima dei cherubini
    if (!max || !el.scrollWidth) return false;
    const base = parseFloat(getComputedStyle(el).fontSize);
    if (el.scrollWidth > max) el.style.fontSize = `${Math.max(10, base * max / el.scrollWidth) / larg * 100}cqw`;
    return true;
  };
  if (!adatta()) new ResizeObserver((_, o) => { if (adatta()) o.disconnect(); }).observe(el.parentElement!);
};

// Al tocco il biglietto si apre a schermo intero (da telefono in verticale lo si gira per usare tutta l'altezza); un altro tocco o Esc lo chiude.
export const avviaBigliettoGrande = () => {
  document.querySelectorAll<HTMLElement>(".biglietto").forEach(apriAlTocco);
};
const apriAlTocco = (b: HTMLElement) => {
  b.tabIndex = 0; b.setAttribute("role", "button");
  b.setAttribute("aria-label", "Apri il biglietto a schermo intero · Open the ticket full screen");
  let sopra: HTMLElement | null = null;
  const chiudi = () => { sopra?.remove(); sopra = null; document.removeEventListener("keydown", tasto); };
  const tasto = (e: KeyboardEvent) => { if (e.key === "Escape") chiudi(); };
  const apri = () => {
    if (sopra) return;
    const copia = b.cloneNode(true) as HTMLElement;
    copia.removeAttribute("id"); copia.removeAttribute("tabindex"); copia.removeAttribute("role"); copia.removeAttribute("aria-label"); copia.hidden = false;
    sopra = document.createElement("div");
    sopra.className = "biglietto-grande"; sopra.setAttribute("role", "dialog"); sopra.setAttribute("aria-modal", "true");
    const chiudiTesto = document.createElement("span");
    chiudiTesto.className = "biglietto-chiudi"; chiudiTesto.textContent = "✕";
    sopra.append(copia, chiudiTesto);
    sopra.addEventListener("click", chiudi);
    document.addEventListener("keydown", tasto);
    document.body.appendChild(sopra);
  };
  b.addEventListener("click", apri);
  b.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); apri(); } });
};
