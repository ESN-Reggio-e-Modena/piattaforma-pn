// Pack delle Fee Feste → serate comprese. Un solo posto per area riservata (avvio.ts) e pannello (accessiAdmin.ts).
// Legenda del file di check-in (scheda FESTE): Pack 1 = SP del venerdì sera (10€), 2 = sabato sera (30€), 3 = domenica pomeriggio (10€),
// 4 = 1 + 2 + 3 (50€), 5 = 1 + 2 (40€), 6 = 2 + 3 (40€).
export const GIORNI_PACK: Record<number, string[]> = {
  1: ["ven"], 2: ["sab"], 3: ["dom"],
  4: ["ven", "sab", "dom"], 5: ["ven", "sab"], 6: ["sab", "dom"],
};
