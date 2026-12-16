// Fonte Drive «Turni navette del sabato»: la rilegge il motore di drive-sync e scrive `navettaSab` nel profilo.
import { FieldValue } from "firebase-admin/firestore";
import { db } from "../../../lib/admin.js";
import { motivoBloccoAuto } from "../../../lib/bloccoAuto.js";
import { calcolaNavette, leggiNavette } from "../../../lib/navette.js";
import { nomiSimili } from "../../../lib/nomi.js";
import { leggiFogliExcel } from "../../../lib/roomingExcel.js";
import { aLotti, persone, type Fonte } from "../../drive-sync/aiuti.js";

/** Turni navette del sabato (foglio del WG): ognuno trova nel profilo (`navettaSab`) la sua navetta, l'ora, il gruppo,
 *  i responsabili OC a bordo e gli orari dei ritorni. Vale per tutti i gruppi (partecipanti, OC/Staff, Fee Feste).
 *  Chi non è più nel foglio perde la navetta solo se tutti i nomi del foglio sono abbinati (come alloggi e cene OC). */
export const CAMPO_NAVETTA = "navettaSab";
export const fonte: Fonte = {
  nome: "Turni navette del sabato",
  leggi: async (contenuto, alias) => {
    const letto = leggiNavette(await leggiFogliExcel(contenuto));
    const attivi = await persone(false);
    const calcolato = calcolaNavette(letto, attivi.map((d) => ({ uid: d.id, nome: String(d.get("nome") ?? ""), cognome: String(d.get("cognome") ?? ""), sezione: String(d.get("sezione") ?? "") })), alias);
    const idAttivi = new Set(attivi.map((d) => d.id));
    const conNavetta = attivi.filter((d) => d.get(CAMPO_NAVETTA) !== undefined);
    const mancanti = conNavetta.filter((d) => !calcolato.perUid.has(d.id));
    const nome = (d: FirebaseFirestore.QueryDocumentSnapshot) => `${d.get("nome") ?? ""} ${d.get("cognome") ?? ""}`.trim();
    // Chi manca dal foglio perde la navetta, a meno che non sia solo scritto male: se somiglia a un nome del foglio rimasto senza
    // abbinamento (refuso, nome abbreviato, omonimo) la si tiene. Chi non somiglia a nessuno è uscito davvero e la perde subito,
    // anche se altri nomi del foglio sono ancora da abbinare (per esempio persone non iscritte): così una modifica al foglio non blocca le altre.
    const dubbi = [...calcolato.nonAbbinati, ...calcolato.ambigui];
    const simili = new Map(mancanti.map((d) => [d.id, nomiSimili(nome(d), dubbi)]));
    const daSvuotare = mancanti.filter((d) => !simili.get(d.id)!.length);
    return {
      errori: [...letto.errori, ...([...calcolato.perUid.keys()].some((u) => !idAttivi.has(u)) ? ["Un alias punta a chi non è iscritto: correggilo nel pannello."] : [])],
      avvisi: [
        ...letto.avvisi, ...calcolato.nonAbbinati.map((n) => `Non abbinato (non vedrà la sua navetta): ${n}`), ...calcolato.ambigui.map((n) => `Omonimi, non abbinati: ${n}`),
        ...calcolato.doppi.map((n) => `Su due navette: ${n}`),
        ...mancanti.map((d) => simili.get(d.id)!.length
          ? `Non più nel foglio, navetta NON tolta: somiglia a un nome non abbinato (${simili.get(d.id)!.join("; ")}). Se è la stessa persona, aggiungi l'alias nel pannello: ${nome(d)}`
          : `Non più nel foglio, navetta tolta: ${nome(d)}`),
      ],
      totale: calcolato.perUid.size, blocco: motivoBloccoAuto({ attuali: conNavetta.length, nuovi: calcolato.perUid.size }),
      scrivi: async () => {
        const scritture = [...[...calcolato.perUid].map(([uid, d]) => ({ uid, d: d as unknown })), ...daSvuotare.map((d) => ({ uid: d.id, d: null as unknown }))];
        await aLotti(scritture.map(({ uid, d }) => (b) => {
          b.set(db.doc(`partecipanti/${uid}`), { [CAMPO_NAVETTA]: d ?? FieldValue.delete(), aggiornato: FieldValue.serverTimestamp() }, { mergeFields: [CAMPO_NAVETTA, "aggiornato"] });
        }));
        return `${calcolato.perUid.size} persone con la navetta (${letto.corse.length} corse, ${letto.ritorni.length} ritorni), ${daSvuotare.length} tolte.`;
      },
    };
  },
};
