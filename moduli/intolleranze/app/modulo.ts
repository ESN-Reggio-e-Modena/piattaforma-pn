// Come si scrive un'intolleranza o preferenza alimentare (dal file iscritti, già in forma «slug»: «gluten-free», «tomato»…).
// Un alimento si scrive sempre con «NO» davanti («NO tomato»); le diete e le forme già complete restano come sono.
const DIETE = /vegan|vegetar|pescetar|pescatar|flexitar|halal|kosher|celiac|coeliac|^(none|nessuna|nessuno)$/;   // preferenze e diete: si scrivono direttamente
const GIA_COMPLETA = /^(no|non|senza|without|free|allergic|allergia|intolleranza|intolerant)(-|$)|(-free|-senza)$/;
export const etichettaIntolleranza = (slug: string): string => {
  const s = String(slug ?? "").trim().toLowerCase();
  if (!s) return "";
  const testo = s.replace(/-/g, " ");
  return DIETE.test(s) || GIA_COMPLETA.test(s) ? testo : `NO ${testo}`;
};

/** Scrive le preferenze alimentari della persona nel riquadro della sezione. */
export const scriviIntolleranze = (p: Record<string, unknown>): void => {
  const el = document.querySelector<HTMLElement>('[data-campo="intolleranze"]');
  if (!el) return;
  const lista = Array.isArray(p.intolleranze) ? p.intolleranze.map((x) => etichettaIntolleranza(String(x))).filter(Boolean) : [];
  el.textContent = lista.join(", ");
};
