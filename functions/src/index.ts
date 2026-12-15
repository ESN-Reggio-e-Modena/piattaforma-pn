// Punto d'ingresso: riesporta tutte le Cloud Functions del nucleo.
// Le Functions dei moduli accesi vengono aggiunte dal generatore (npm run genera).
export { anteprimaImport } from "./anteprimaImport.js";
export { confermaImport } from "./confermaImport.js";
export { registraConsensi } from "./registraConsensi.js";
export { invitaPartecipanti } from "./invitaPartecipanti.js";
export { linkAccesso } from "./linkAccesso.js";
export { elencoRuoli, impostaRuoli } from "./impostaRuoli.js";
export { esportaConsensi } from "./esportaConsensi.js";
export { statoAccessi } from "./statoAccessi.js";
export { traduciAvviso } from "./avvisiTraduzione.js";
