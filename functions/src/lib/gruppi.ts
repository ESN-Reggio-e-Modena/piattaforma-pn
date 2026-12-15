// Unico punto in cui la categoria dell'Excel del WG Iscrizioni diventa un gruppo di visibilità (R6).
// Per aggiungere livelli più fini in futuro: nuovo valore in GRUPPI e nuova regola in gruppoDa.
export const GRUPPI = ["oc", "fee", "partecipante"] as const;
export type Gruppo = (typeof GRUPPI)[number];

// area rossa: OC, staff, fotografi e interpreti (la stessa regola sta in app/src/scripts/area/avvio.ts, coloreCategoria: un test le tiene uguali)
export const CATEGORIE_OC = /^(ORGANISING COMMITTEE|OC|STAFF|FOTOGRAF[OIAE]|INTERPRET[IE])$/;

export const gruppoDa = (categoria: string): Gruppo => {
  const c = String(categoria ?? "").toUpperCase().replace(/\s+/g, " ").trim();
  if (CATEGORIE_OC.test(c)) return "oc";
  if (/^FEE FEST/.test(c)) return "fee";
  return "partecipante";
};
