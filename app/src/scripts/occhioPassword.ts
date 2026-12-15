// L'occhio accanto ai campi password: tocca per vedere quello che hai scritto, tocca di nuovo per nasconderlo.
// Si attiva da solo su ogni pulsante .pw-occhio della pagina (il campo è quello subito prima del pulsante).
const it = () => document.documentElement.dataset.lang !== "en";
const etichetta = (vista: boolean) => (vista ? (it() ? "Nascondi la password" : "Hide password") : (it() ? "Mostra la password" : "Show password"));
document.querySelectorAll<HTMLButtonElement>(".pw-occhio").forEach((b) => {
  const campo = b.previousElementSibling as HTMLInputElement | null;
  if (!campo) return;
  b.setAttribute("aria-label", etichetta(false));
  b.addEventListener("click", () => {
    const vista = campo.type === "password";
    campo.type = vista ? "text" : "password";
    b.classList.toggle("vista", vista); b.setAttribute("aria-pressed", String(vista)); b.setAttribute("aria-label", etichetta(vista));
    const fine = campo.value.length; campo.focus({ preventScroll: true }); try { campo.setSelectionRange(fine, fine); } catch { /* non tutti i campi lo permettono */ }
  });
});
