// Fonte Drive «Alloggi e cene OC/Staff»: la rilegge il motore di drive-sync e scrive alloggi e cene nel profilo dell'OC.
import { FieldValue } from "firebase-admin/firestore";
import { db } from "../../../lib/admin.js";
import { CAMPI_OC, calcolaAlloggiCeneOc, caseSconosciute } from "../../../lib/alloggiCeneOc.js";
import { motivoBloccoAuto } from "../../../lib/bloccoAuto.js";
import { nomiSimili } from "../../../lib/nomi.js";
import { leggiFogliExcel } from "../../../lib/roomingExcel.js";
import { aLotti, nomiDi, persone, type Fonte } from "../../drive-sync/aiuti.js";

const quanti = (docs: FirebaseFirestore.QueryDocumentSnapshot[], c: string) =>
  docs.reduce((n, d) => n + (Array.isArray(d.get(c)) ? (d.get(c) as unknown[]).length : 0), 0);
const quantiNuovi = (perUid: Map<string, Record<string, unknown[]>>, c: string) => [...perUid.values()].reduce((n, d) => n + (d[c]?.length ?? 0), 0);

export const fonte: Fonte = {
  nome: "Alloggi e cene OC/Staff",
  leggi: async (contenuto, alias) => {
    const fogli = await leggiFogliExcel(contenuto);
    const oc = await persone(true);
    const calcolato = calcolaAlloggiCeneOc(fogli, nomiDi(oc), alias);
    const idOc = new Set(oc.map((d) => d.id));
    const conDati = oc.filter((d) => CAMPI_OC.some((c) => d.get(c) !== undefined));
    const mancanti = conDati.filter((d) => !calcolato.perUid.has(d.id));
    const nome = (d: FirebaseFirestore.QueryDocumentSnapshot) => `${d.get("nome") ?? ""} ${d.get("cognome") ?? ""}`.trim();
    // chi manca dal file perde alloggi e cene, a meno che non sia solo scritto male: se somiglia a un nome del file rimasto senza
    // abbinamento (o a una riga non letta) la persona «manca» solo in apparenza, e svuotarla le toglierebbe i dati veri.
    // Chi non somiglia a nessuno è uscito davvero e si svuota subito, anche se altri nomi del file sono ancora da abbinare.
    const dubbi = [...calcolato.nonAbbinati, ...calcolato.ambigui.map((a) => a.nome), ...calcolato.saltate];
    const simili = new Map(mancanti.map((d) => [d.id, nomiSimili(nome(d), dubbi)]));
    const daSvuotare = mancanti.filter((d) => !simili.get(d.id)!.length);
    const avvisi = [
      ...calcolato.nonAbbinati.map((n) => `Non abbinato: ${n}`), ...calcolato.ambigui.map((a) => `Omonimi, non abbinati: ${a.nome}`),
      ...calcolato.saltate.map((n) => `Senza «Ruolo», riga non letta: ${n}`),
      ...calcolato.ignorate.map((n) => `Scheda «${n}» ignorata: non ha la colonna «Nome» di una cena`),
      ...calcolato.titoliCorretti.map((t) => `Titolo duplicato, cena distinta lo stesso: ${t}`),
      ...caseSconosciute(fogli, nomiDi(oc), alias).map((c) => `«Dorme da» sconosciuto: ${c}`),
      ...mancanti.map((d) => simili.get(d.id)!.length
        ? `Non più nel file, NON svuotato: somiglia a un nome non abbinato (${simili.get(d.id)!.join("; ")}). Se è la stessa persona, aggiungi l'alias nel pannello: ${nome(d)}`
        : `Non più nel file, svuotato: ${nome(d)}`),
    ];
    return {
      errori: [...calcolato.errori, ...([...calcolato.perUid.keys()].some((u) => !idOc.has(u)) ? ["Un alias punta a chi non è OC/Staff attivo: correggilo nel pannello."] : [])],
      // la regola della metà sulle persone e anche su notti e cene: chi è in una cena resta tra le persone anche se le notti spariscono
      avvisi, totale: calcolato.perUid.size,
      blocco: motivoBloccoAuto({ attuali: conDati.length, nuovi: calcolato.perUid.size })
        ?? motivoBloccoAuto({ attuali: quanti(oc, "ocNotti"), nuovi: quantiNuovi(calcolato.perUid, "ocNotti") })
        ?? motivoBloccoAuto({ attuali: quanti(oc, "ocCene"), nuovi: quantiNuovi(calcolato.perUid, "ocCene") }),
      scrivi: async () => {
        const scritture = [...[...calcolato.perUid].map(([uid, d]) => ({ uid, d: d as Record<string, unknown> | null })), ...daSvuotare.map((d) => ({ uid: d.id, d: null }))];
        await aLotti(scritture.map(({ uid, d }) => (b) => {
          const agg: Record<string, unknown> = { aggiornato: FieldValue.serverTimestamp() };
          for (const c of CAMPI_OC) agg[c] = d?.[c] ?? FieldValue.delete();
          b.set(db.doc(`partecipanti/${uid}`), agg, { mergeFields: [...CAMPI_OC, "aggiornato"] });
        }));
        return `${calcolato.perUid.size} profili aggiornati, ${daSvuotare.length} svuotati.`;
      },
    };
  },
};
