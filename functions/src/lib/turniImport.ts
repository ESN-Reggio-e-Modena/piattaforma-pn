// Dalla «Bibbia OC Staff» (.xlsx) ai turni da scrivere in `turni/{id}` (R18): lo usano sia lo script del terminale
// (strumenti/importa-turni.ts, con anteprima) sia la sincronizzazione automatica da Drive (sincronizzaTurni.ts).
// Nessun accesso a Firestore qui: le persone OC/Staff e gli alias arrivano da fuori.
import { leggiUnioniExcel } from "./excelUnioni.js";
import type { Alias } from "./nomi.js";
import { leggiFogliExcel } from "./roomingExcel.js";
import { arricchisciRitiri, leggiNavette, sostituisciNavette } from "./turniAltriFogli.js";
import { calcolaTurni, leggiGriglia, leggiSpiegazioni } from "./turniBibbia.js";

type PersonaOc = { uid: string; nome: string; cognome: string };

export const leggiBibbia = async (contenuto: Buffer, oc: readonly PersonaOc[], o: { alias?: Alias; navetteDaGriglia?: boolean } = {}) => {
  const navetteDaGriglia = o.navetteDaGriglia ?? true;
  const [fogli, unioni] = [await leggiFogliExcel(contenuto), leggiUnioniExcel(contenuto)];
  const errori: string[] = [];
  const scheda = (nome: string) => fogli.find((f) => f.nome.trim().toLowerCase() === nome);
  const griglia = fogli.flatMap((f) => {
    const g = leggiGriglia({ ...f, unioni: unioni.get(f.nome) ?? [] });
    if (g?.errore) errori.push(g.errore);
    // senza unioni ogni turno durerebbe 15 minuti: meglio fermarsi e capire perché
    if (g?.blocchi.length && !unioni.get(f.nome)?.length) errori.push(`${f.nome}: nessuna cella unita letta (durate sbagliate)`);
    return g?.blocchi ?? [];
  });
  const schedaSpiegazioni = scheda("spiegazioni");
  if (!schedaSpiegazioni) errori.push("Manca la scheda «Spiegazioni»: i turni non avranno la descrizione");
  const spiegazioni = leggiSpiegazioni(schedaSpiegazioni?.righe ?? []);
  // Orari e persone vengono solo dalle schede dei giorni (deciso il 10/12): i nomi scritti solo in CHI di «Spiegazioni» non
  // aggiungono turni; da «Spiegazioni» resta la descrizione e da «Ritiri» luogo e note (mai l'orario: fa fede la griglia).
  const daChi: typeof griglia = [];
  const schedaNavette = scheda("turni navette");
  const navette = schedaNavette ? leggiNavette(schedaNavette, spiegazioni) : { blocchi: [], giorno: null };
  if (!navetteDaGriglia && "errore" in navette && navette.errore) errori.push(navette.errore);   // se non si usa, non blocca l'import
  const { blocchi: senzaRitiri, tolti: navetteGriglia } = sostituisciNavette(griglia, navetteDaGriglia ? [] : navette.blocchi, navette.giorno);
  const blocchi = arricchisciRitiri(senzaRitiri, scheda("ritiri")?.righe ?? []);
  const calcolato = calcolaTurni(blocchi, spiegazioni, oc, o.alias);
  // un alias scritto male non deve assegnare turni a chi non è OC/Staff
  const idOc = new Set(oc.map((p) => p.uid));
  const estranei = [...new Set(calcolato.turni.flatMap((t) => t.persone))].filter((u) => !idOc.has(u));
  return { ...calcolato, errori, estranei, blocchi, daChi, navette, navetteGriglia, navetteDaGriglia };
};

/** Controllo di sicurezza della sincronizzazione automatica (sincronizzaFile.ts), che scrive senza che nessuno guardi l'anteprima:
 *  come R8 per gli import a mano, se il file nuovo ha meno della metà dei dati attuali (una scheda svuotata, la colonna dei nomi
 *  spostata…) non si scrive. Restituisce il motivo, che il pannello mostra con «Aggiorna comunque»; null se si può procedere.
 *  attuali = turni o profili con dati ora nel database · nuovi = quelli letti dal file. Il primo giro (attuali 0) non blocca. */
export const motivoBloccoAuto = (o: { attuali: number; nuovi: number }): string | null =>
  o.attuali > 0 && o.nuovi < o.attuali / 2
    ? `Il file ha meno della metà dei dati attuali (${o.nuovi} contro ${o.attuali}): controlla che non manchi una scheda o una colonna.`
    : null;
