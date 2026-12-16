// Fonte Drive «Rooming dei partecipanti»: la rilegge il motore di drive-sync e scrive il soggiorno nel profilo.
import { FieldValue } from "firebase-admin/firestore";
import { db } from "../../../lib/admin.js";
import { motivoBloccoAuto } from "../../drive-sync/bloccoAuto.js";
import { CAMPO_ALLOGGIO, calcolaRooming, leggiRoomingDaFogli } from "../../../lib/rooming.js";
import { leggiFogliRooming } from "../../../lib/roomingExcel.js";
import { aLotti, nomiDi, persone, type Fonte } from "../../drive-sync/aiuti.js";

export const fonte: Fonte = {
  nome: "Rooming dei partecipanti",
  leggi: async (contenuto, alias) => {
    const { righe, errori } = leggiRoomingDaFogli(await leggiFogliRooming(contenuto));
    const attivi = await persone(false);
    const calcolato = calcolaRooming(righe, nomiDi(attivi), alias);
    const idAttivi = new Set(attivi.map((d) => d.id));
    const campi = Object.values(CAMPO_ALLOGGIO);
    const conAlloggio = attivi.filter((d) => campi.some((c) => d.get(c))).length;
    // come nello script: chi non è più nel foglio non si tocca (il WG lo svuota a mano), si segnala soltanto
    const rimasti = attivi.filter((d) => !calcolato.perUid.has(d.id) && campi.some((c) => d.get(c)));
    const avvisi = [
      ...calcolato.nonAbbinati.map((n) => `Non abbinato: ${n.nome} [${n.scheda}]`), ...calcolato.ambigui.map((n) => `Omonimi, non abbinati: ${n.nome} [${n.scheda}]`),
      ...calcolato.avvisi, ...rimasti.map((d) => `Non più nel foglio, il soggiorno vecchio resta: ${d.get("nome")} ${d.get("cognome")}`),
    ];
    return {
      errori: [...errori, ...([...calcolato.perUid.keys()].some((u) => !idAttivi.has(u)) ? ["Un alias punta a chi non è iscritto: correggilo nel pannello."] : [])],
      avvisi, totale: calcolato.perUid.size, blocco: motivoBloccoAuto({ attuali: conAlloggio, nuovi: calcolato.perUid.size }),
      scrivi: async () => {
        await aLotti([...calcolato.perUid].map(([uid, dati]) => (b) => {
          const agg: Record<string, unknown> = { aggiornato: FieldValue.serverTimestamp() };
          for (const c of campi) agg[c] = dati[c] ?? FieldValue.delete();
          b.set(db.doc(`partecipanti/${uid}`), agg, { mergeFields: [...campi, "aggiornato"] });
        }));
        return `${calcolato.perUid.size} profili aggiornati.`;
      },
    };
  },
};
