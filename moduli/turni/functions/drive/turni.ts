// Fonte Drive «Bibbia dei turni OC/Staff»: la rilegge il motore di drive-sync (moduli/drive-sync) e scrive turni/{id}.
import { FieldValue } from "firebase-admin/firestore";
import { db } from "../../../lib/admin.js";
import { motivoBloccoAuto } from "../../../lib/bloccoAuto.js";
import { leggiBibbia } from "../../../lib/turniImport.js";
import { aLotti, LOTTO, nomiDi, persone, type Fonte } from "../../drive-sync/aiuti.js";

export const fonte: Fonte = {
  nome: "Bibbia dei turni OC/Staff",
  rilettura: false,
  soloOrganizzatore: true,
  leggi: async (contenuto, alias, imp) => {
    const letto = await leggiBibbia(contenuto, nomiDi(await persone(true)), { alias, navetteDaGriglia: imp.navette !== "foglio" });
    const avvisi = [...letto.nonAbbinati.map((n) => `Non abbinato (non vedrà i suoi turni): ${n}`), ...letto.ambigui.map((a) => `Omonimi, non abbinati: ${a.nome}`)];
    const attuali = await db.collection("turni").get();
    return {
      // un alias verso chi non è OC/Staff è un errore, non un blocco: «Aggiorna comunque» non deve poterlo scavalcare
      errori: [...letto.errori, ...(letto.estranei.length ? ["Un alias punta a chi non è OC/Staff attivo: correggilo nel pannello."] : [])],
      avvisi, totale: letto.turni.length, blocco: motivoBloccoAuto({ attuali: attuali.size, nuovi: letto.turni.length }),
      scrivi: async () => {
        // turni nuovi e cancellati nello stesso lotto atomico: se la scrittura si ferma non restano turni doppi
        // (un turno con l'orario cambiato ha un id nuovo: senza atomicità comparirebbe sia col vecchio sia col nuovo orario).
        // Solo oltre LOTTO operazioni si spezza, e allora prima i nuovi e poi le cancellazioni: nessuno resta senza turni.
        const nuovi = new Set(letto.turni.map((t) => t.id));
        const tolti = attuali.docs.filter((d) => !nuovi.has(d.id));
        await aLotti([
          ...letto.turni.map(({ id, ...t }) => (b: FirebaseFirestore.WriteBatch) => { b.set(db.doc(`turni/${id}`), { ...t, aggiornato: FieldValue.serverTimestamp() }); }),
          ...tolti.map((d) => (b: FirebaseFirestore.WriteBatch) => { b.delete(d.ref); }),
        ]);
        if (letto.turni.length + tolti.length > LOTTO) console.warn(`turni: ${letto.turni.length + tolti.length} scritture, oltre un lotto atomico`);
        return `${letto.turni.length} turni, tolti ${tolti.length}.`;
      },
    };
  },
};
