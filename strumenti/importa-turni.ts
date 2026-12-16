// Turni di OC e Staff nel database, dalla «Bibbia OC Staff» (Excel dell'OC), a mano, dal terminale degli informatici (R18).
//
//   npx tsx strumenti/importa-turni.ts --progetto prod --file private/bibbia-turni.xlsx              → solo anteprima, non scrive nulla
//   npx tsx strumenti/importa-turni.ts --progetto prod --file private/bibbia-turni.xlsx --conferma   → sostituisce TUTTI i turni
//
// Il file è il foglio Google dell'OC scaricato come .xlsx (File → Scarica → Microsoft Excel) e resta in `private/` (regola 2).
// Si leggono tutte le schede che servono: le griglie giornaliere («Mercoledì 9» … «Lunedì 14»: chi, quando), «Spiegazioni»
// (solo cosa fare), «Turni navette» (solo con --navette foglio)
// e «Ritiri» (solo luogo e note: dal 10/12 orari e persone vengono solo dalle schede dei giorni). Dei partecipanti elencati sotto le corse delle navette non si legge nulla.
// L'Excel vince sempre: con --conferma i turni attuali si cancellano e si riscrivono. Se i turni nuovi sono meno della metà di quelli attuali serve anche --conferma-rimozioni (R8).
// Le persone si abbinano agli iscritti OC/Staff per nome e cognome come nel rooming; per nomi scritti diversi o omonimi:
//   --alias "Nome nel foglio=Nome nell'iscrizione"   oppure   --alias "Nome nel foglio=email"
// Navette: di norma restano quelle della griglia del sabato; con --navette foglio vince «Turni navette» (il 6/12 era la versione
// vecchia: con quella 10 persone risultavano in due posti alla stessa ora). L'anteprima mostra le sovrapposizioni in ogni caso.
// La Bibbia si aggiorna anche da sola da Drive ogni 5 minuti (modulo drive-sync, fonte «turni»): questo script resta il piano B.
// Il codice dei turni sta nel modulo turni: serve averlo acceso e aver lanciato `npm run genera` (altrimenti lo script lo dice).
// Credenziali: `gcloud auth application-default login` con un account che ha accesso al progetto indicato in edizione/firebase.yaml.
import "./lib/aiuto.mjs";
import { readFileSync } from "node:fs";
import { userInfo } from "node:os";
import { basename } from "node:path";
import type { Alias } from "../functions/src/lib/nomi.js";
import { importaDalModulo } from "./lib/moduloGenerato.js";
import { argomento, preparaProgetto } from "./lib/progetto.js";

const progetto = preparaProgetto();
const file = argomento("file");
if (!file) throw new Error("Indica --file con il percorso dell'Excel della Bibbia");
const conferma = process.argv.includes("--conferma");
const confermaRimozioni = process.argv.includes("--conferma-rimozioni");

// Il codice dei turni sta nel modulo `turni`: si carica dalla cartella generata (serve il modulo acceso e `npm run genera`).
// Qui sotto solo i tipi di ciò che questo comando usa.
type Persona = { uid: string; nome: string; cognome: string };
type Blocco = { giornoScheda: string; inizio: string; fine: string; etichetta: string; nome: string; luogo?: string };
type Turno = { id: string; giorno: string; inizio: string; fine: string; attivita: string; persone: string[] };
type Calcolato = {
  turni: Turno[]; nonAbbinati: string[]; ambigui: { nome: string; uids: string[] }[]; senzaDescrizione: string[];
  errori: string[]; estranei: string[]; blocchi: Blocco[]; navette: { blocchi: unknown[] }; navetteGriglia: Blocco[]; navetteDaGriglia: boolean;
};
const { leggiBibbia } = await importaDalModulo<{
  leggiBibbia: (contenuto: Buffer, oc: Persona[], o: { alias?: Alias; navetteDaGriglia?: boolean }) => Promise<Calcolato>;
}>("turni", "turniImport");
const { sovrapposizioni } = await importaDalModulo<{ sovrapposizioni: (turni: Turno[]) => string[] }>("turni", "turniBibbia");
const { MARGINE_DOPO, MARGINE_PRIMA } = await importaDalModulo<{ MARGINE_DOPO: number; MARGINE_PRIMA: number }>("turni", "turniAltriFogli");
const { db, FieldValue } = await import("../functions/src/lib/admin.js");
const { leggiAlias } = await import("../functions/src/lib/nomi.js");
const { normalizzaEmail, uidDa } = await import("../functions/src/lib/uid.js");
const vociAlias = process.argv.flatMap((a, i) => (a === "--alias" ? [process.argv[i + 1] ?? ""] : []));
const alias = leggiAlias(vociAlias, (e) => uidDa(normalizzaEmail(e)));

const snap = await db.collection("partecipanti").where("gruppo", "==", "oc").get();
const oc = snap.docs.filter((d) => d.get("attivo") !== false);
const calcolato = await leggiBibbia(readFileSync(file), oc.map((d) => ({ uid: d.id, nome: String(d.get("nome") ?? ""), cognome: String(d.get("cognome") ?? "") })),
  { alias, navetteDaGriglia: argomento("navette") !== "foglio" });
const { errori, blocchi, navette, navetteGriglia, navetteDaGriglia } = calcolato;
if (calcolato.estranei.length) throw new Error(`Un alias punta a ${calcolato.estranei.length} persona/e che non sono OC/Staff attivi: controlla le email degli --alias.`);

const attuali = await db.collection("turni").get();

const elenco = (titolo: string, voci: string[]) => { if (voci.length) { console.log(`\n${titolo} (${voci.length}):`); voci.slice(0, 80).forEach((v) => console.log(`  - ${v}`)); if (voci.length > 80) console.log(`  … e altri ${voci.length - 80}`); } };
const perGiorno = Object.entries(calcolato.turni.reduce<Record<string, number>>((m, t) => ({ ...m, [t.giorno]: (m[t.giorno] ?? 0) + 1 }), {})).map(([g, n]) => `${g.slice(8)}/12 ${n}`).join(", ");
const conTurno = new Set(calcolato.turni.flatMap((t) => t.persone));
console.log(`\nProgetto: ${progetto}${process.env.FIRESTORE_EMULATOR_HOST ? " (EMULATORE)" : " (DATI VERI)"}   File: ${basename(file)}`);
if (vociAlias.length) console.log(`Alias applicati: ${vociAlias.length}`);
console.log(`Celle-turno nella griglia: ${blocchi.length}   Turni (giorno + orario + attività): ${calcolato.turni.length}   [${perGiorno || "—"}]`);
console.log(`OC/Staff attivi: ${oc.length}   con almeno un turno: ${conTurno.size}   Turni attuali nel database: ${attuali.size}`);
elenco("Schede illeggibili", errori);
elenco("Nella griglia ma non tra gli OC/Staff iscritti (nome scritto in modo diverso, o non iscritto): i loro turni NON li vedranno", calcolato.nonAbbinati);
const emailDi = (uid: string) => String(oc.find((d) => d.id === uid)?.get("email") ?? uid);
elenco("Omonimi: NON abbinati (scegli con --alias \"Nome=email\")", calcolato.ambigui.map((a) => `${a.nome}  →  ${a.uids.map(emailDi).join("  oppure  ")}`));
elenco("OC/Staff senza nessun turno", oc.filter((d) => !conTurno.has(d.id)).map((d) => `${d.get("nome")} ${d.get("cognome")}`));
elenco("Turni senza descrizione (nessuna riga di «Spiegazioni» corrisponde)", calcolato.senzaDescrizione);
const breve = (b: { giornoScheda: string; inizio: string; fine: string; etichetta: string; nome: string }) => `${b.giornoScheda.slice(8)}/12 ${b.inizio}–${b.fine} ${b.etichetta}: ${b.nome}`;
elenco("Ritiri con luogo e note da «Ritiri»", [...new Set(blocchi.filter((b) => b.luogo).map((b) => `${b.giornoScheda.slice(8)}/12 ${b.inizio}–${b.fine} ${b.etichetta} → ${b.luogo}`))]);
if (navetteDaGriglia) console.log(`\nNavette: restano quelle della griglia; con --navette foglio si userebbero i ${navette.blocchi.length} posti di «Turni navette».`);
else if (navette.blocchi.length) console.log(`\nNavette da «Turni navette»: ${navette.blocchi.length} posti (ogni corsa da ${MARGINE_PRIMA}' prima a ${MARGINE_DOPO}' dopo la partenza); tolti ${navetteGriglia.length} turni navette della griglia.`);
elenco("Turni navette della griglia SOSTITUITI da «Turni navette»", navetteGriglia.map(breve));
elenco("Turni da 15 minuti (cella non unita? controlla nella griglia)", [...new Set(calcolato.turni.filter((t) => { const [a, b] = [t.inizio, t.fine].map((x) => Number(x.slice(0, 2)) * 60 + Number(x.slice(3))); return (b! - a! + 1440) % 1440 === 15; }).map((t) => `${t.giorno.slice(8)}/12 ${t.inizio}–${t.fine} ${t.attivita}`))]);
elenco("ATTENZIONE: stessa persona in due turni nello stesso momento", sovrapposizioni(calcolato.turni));

const pochi = attuali.size > 0 && calcolato.turni.length < attuali.size / 2;
if (pochi) console.log(`\nIl file ha meno della metà dei turni attuali (${calcolato.turni.length} contro ${attuali.size}): per procedere serve anche --conferma-rimozioni.`);
if (!conferma) {
  console.log("\nSolo anteprima: nulla è stato scritto. Rilancia con --conferma per sostituire i turni.\n");
  process.exit(0);
}
if (errori.length) { console.log("\nImport annullato: correggi le schede illeggibili.\n"); process.exit(1); }
if (pochi && !confermaRimozioni) { console.log("\nImport annullato: manca --conferma-rimozioni.\n"); process.exit(1); }

// prima si scrivono tutti i turni nuovi (stesso id = stesso documento), poi si cancellano quelli che non esistono più:
// se un lotto fallisce a metà, nessuno resta senza turni (basta rilanciare)
const nuovi = new Set(calcolato.turni.map((t) => t.id));
const daTogliere = attuali.docs.filter((d) => !nuovi.has(d.id));
const operazioni = [
  ...calcolato.turni.map(({ id, ...t }) => ({ id, dati: { ...t, aggiornato: FieldValue.serverTimestamp() } as Record<string, unknown> | null })),
  ...daTogliere.map((d) => ({ id: d.id, dati: null })),
];
for (let i = 0; i < operazioni.length; i += 400) {
  const lotto = db.batch();
  for (const op of operazioni.slice(i, i + 400)) {
    if (op.dati) lotto.set(db.doc(`turni/${op.id}`), op.dati);
    else lotto.delete(db.doc(`turni/${op.id}`));
  }
  await lotto.commit();
}
await db.doc("report/turni").set({
  file: basename(file), quando: FieldValue.serverTimestamp(), autore: `terminale:${userInfo().username}`,
  turni: calcolato.turni.length, nonAbbinati: calcolato.nonAbbinati.length, omonimi: calcolato.ambigui.length,
});
console.log(`\nFatto: ${calcolato.turni.length} turni scritti, ${daTogliere.length} tolti. Ognuno li vede subito in «I miei turni».\n`);
process.exit(0);
