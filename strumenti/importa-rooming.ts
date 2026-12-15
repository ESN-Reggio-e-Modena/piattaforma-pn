// Rooming nel database, a mano, dal terminale degli informatici.
//
//   npx tsx strumenti/importa-rooming.ts --progetto prod --file private/rooming.xlsx              → solo anteprima, non scrive nulla
//   npx tsx strumenti/importa-rooming.ts --progetto prod --file private/rooming.xlsx --conferma   → scrive hotel, camera e compagni nei profili
//
// Il file è il foglio Google del WG Alloggi scaricato come .xlsx (File → Scarica → Microsoft Excel). Ha una scheda per struttura
// («DAUNIA», «MODERNO», «MODERNO (PRE)», «B&B (POST)»…) con le colonne «Nome e Cognome», «Tipo stanza», «N° stanza».
// I numeri dei documenti d'identità non si leggono. Il file resta in `private/` (fuori da Git, regola 2 di CLAUDE.md).
// Le persone si abbinano agli iscritti per nome e cognome (senza accenti né maiuscole, in qualsiasi ordine): omonimi e nomi scritti
// in modo diverso si elencano e NON si scrivono: si correggono nel foglio oppure, caso per caso, con --alias
//   --alias "Luke Rossi=Luca Rossi"       il nome del foglio è quello scritto così nell'iscrizione
//   --alias "Mario Rossi=mario@esn.it"    sceglie la persona giusta tra due omonimi (l'anteprima stampa le email)
// Si può rilanciare quante volte serve.
// Credenziali: `gcloud auth application-default login` con un account che ha accesso al progetto indicato in edizione/firebase.yaml.
import "./lib/aiuto.mjs";
import { readFileSync } from "node:fs";
import { userInfo } from "node:os";
import { basename } from "node:path";
import { argomento, preparaProgetto } from "./lib/progetto.js";

const progetto = preparaProgetto();
const file = argomento("file");
if (!file) throw new Error("Indica --file con il percorso dell'Excel del rooming");
const conferma = process.argv.includes("--conferma");

const { leggiFogliRooming } = await import("../functions/src/lib/roomingExcel.js");
const { calcolaRooming, CAMPO_ALLOGGIO, leggiRoomingDaFogli } = await import("../functions/src/lib/rooming.js");
const { db, FieldValue } = await import("../functions/src/lib/admin.js");
const { leggiAlias } = await import("../functions/src/lib/nomi.js");
const { normalizzaEmail, uidDa } = await import("../functions/src/lib/uid.js");
const vociAlias = process.argv.flatMap((a, i) => (a === "--alias" ? [process.argv[i + 1] ?? ""] : []));
const alias = leggiAlias(vociAlias, (e) => uidDa(normalizzaEmail(e)));

const { righe, errori } = leggiRoomingDaFogli(await leggiFogliRooming(readFileSync(file)));
const snap = await db.collection("partecipanti").get();
const attivi = snap.docs.filter((d) => d.get("attivo") !== false);
const calcolato = calcolaRooming(righe, attivi.map((d) => ({ uid: d.id, nome: String(d.get("nome") ?? ""), cognome: String(d.get("cognome") ?? "") })), alias);

// un alias scritto male non deve creare profili che non esistono
const idAttivi = new Set(attivi.map((d) => d.id));
const sconosciuti = [...calcolato.perUid.keys()].filter((u) => !idAttivi.has(u));
if (sconosciuti.length) throw new Error(`Un alias punta a ${sconosciuti.length} persona/e non iscritta/e: controlla le email degli --alias.`);

const perScheda = Object.entries(righe.reduce<Record<string, number>>((m, r) => ({ ...m, [r.scheda]: (m[r.scheda] ?? 0) + 1 }), {})).map(([s, n]) => `${s} ${n}`).join(", ");
console.log(`\nProgetto: ${progetto}${process.env.FIRESTORE_EMULATOR_HOST ? " (EMULATORE)" : " (DATI VERI)"}   File: ${basename(file)}`);
if (vociAlias.length) console.log(`Alias applicati: ${vociAlias.length}`);
console.log(`Righe nel foglio: ${righe.length} (${perScheda || "—"})   Iscritti attivi: ${attivi.length}`);
console.log(`Abbinati: ${calcolato.perUid.size}   Non abbinati: ${calcolato.nonAbbinati.length}   Omonimi: ${calcolato.ambigui.length}`);

const elenco = (titolo: string, voci: string[]) => { if (voci.length) { console.log(`\n${titolo} (${voci.length}):`); voci.slice(0, 60).forEach((v) => console.log(`  - ${v}`)); if (voci.length > 60) console.log(`  … e altri ${voci.length - 60}`); } };
elenco("Schede illeggibili", errori);
elenco("Nel foglio ma non tra gli iscritti (nome scritto in modo diverso, o non iscritto): NON verranno scritti", calcolato.nonAbbinati.map((n) => `${n.nome}  [${n.scheda}]`));
const emailDi = (uid: string) => String(attivi.find((d) => d.id === uid)?.get("email") ?? uid);
elenco("Omonimi tra gli iscritti: NON verranno scritti (scegli con --alias \"Nome=email\")", calcolato.ambigui.map((n) => `${n.nome}  [${n.scheda}]  →  ${n.uids.map(emailDi).join("  oppure  ")}`));
elenco("Avvisi sul foglio", calcolato.avvisi);

const senza = attivi.filter((d) => d.get("gruppo") === "partecipante" && !d.get("alloggio") && !calcolato.perUid.get(d.id)?.alloggio);
elenco("Partecipanti (blu) senza camera principale dopo questo import", senza.map((d) => `${d.get("nome")} ${d.get("cognome")}`));

// chi non è più nel foglio non viene toccato: il suo soggiorno vecchio resta. Si segnala, così il WG lo corregge a mano.
const rimasti = attivi.filter((d) => !calcolato.perUid.has(d.id) && (d.get("alloggio") || d.get("alloggioPre") || d.get("alloggioPost")));
elenco("Non sono più nel foglio ma hanno ancora un soggiorno scritto: restano com'erano (svuotali dal pannello se non dormono più)", rimasti.map((d) => `${d.get("nome")} ${d.get("cognome")}  →  ${[d.get("alloggio"), d.get("alloggioPre"), d.get("alloggioPost")].filter(Boolean).map((a) => `${a.hotel} ${a.camera}`).join(", ")}`));

if (!conferma) {
  console.log("\nSolo anteprima: nulla è stato scritto. Rilancia con --conferma per scrivere i profili abbinati.\n");
  process.exit(0);
}
if (errori.length) { console.log("\nImport annullato: correggi le schede illeggibili.\n"); process.exit(1); }

let scritti = 0;
const campiAlloggio = Object.values(CAMPO_ALLOGGIO);
const uids = [...calcolato.perUid.keys()];
for (let i = 0; i < uids.length; i += 400) {
  const lotto = db.batch();
  for (const uid of uids.slice(i, i + 400)) {
    const dati = calcolato.perUid.get(uid)!;
    // mergeFields su tutti e tre i periodi: sostituisce i soggiorni presenti e rimuove eventuali pre/post non più in lista
    const aggiornamento: Record<string, unknown> = { aggiornato: FieldValue.serverTimestamp() };
    for (const c of campiAlloggio) aggiornamento[c] = dati[c] ?? FieldValue.delete();
    lotto.set(db.doc(`partecipanti/${uid}`), aggiornamento, { mergeFields: [...campiAlloggio, "aggiornato"] });
    scritti++;
  }
  await lotto.commit();
}
await db.doc("report/rooming").set({ file: basename(file), quando: FieldValue.serverTimestamp(), autore: `terminale:${userInfo().username}`, scritti, nonAbbinati: calcolato.nonAbbinati.length, omonimi: calcolato.ambigui.length });
console.log(`\nFatto: ${scritti} profili aggiornati. Ora il rooming si vede nell'area solo se è acceso l'interruttore «Rooming pubblicato» del pannello.\n`);
