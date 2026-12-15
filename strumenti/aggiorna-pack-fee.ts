// Pack delle Fee Feste nel database, a mano, dal terminale degli informatici.
//
//   npx tsx strumenti/aggiorna-pack-fee.ts --progetto prod --file "~/Downloads/File CHECK-IN.xlsx"              → solo anteprima
//   npx tsx strumenti/aggiorna-pack-fee.ts --progetto prod --file "~/Downloads/File CHECK-IN.xlsx" --conferma   → scrive i pack cambiati
//
// Legge la scheda «FESTE» del file di check-in (NOME e COGNOME + PACCHETTO, «PACK 5») e aggiorna solo il campo `pack` dei profili
// con gruppo «fee». Le persone si abbinano per nome e cognome (il file non ha le email); per nomi scritti diversi o omonimi:
//   --alias "Nome nel file=Nome nell'iscrizione"   oppure   --alias "Nome nel file=email"
// Chi non è nel file non si tocca. Il file resta fuori dalla repo (regola 2 di CLAUDE.md).
// Credenziali: `gcloud auth application-default login` con un account che ha accesso al progetto indicato in edizione/firebase.yaml.
import "./lib/aiuto.mjs";
import { readFileSync } from "node:fs";
import { userInfo } from "node:os";
import { basename } from "node:path";
import { argomento, preparaProgetto } from "./lib/progetto.js";

const progetto = preparaProgetto();
const file = argomento("file");
if (!file) throw new Error("Indica --file con il percorso del file di check-in (Excel)");
const conferma = process.argv.includes("--conferma");

const { leggiFogliExcel } = await import("../functions/src/lib/roomingExcel.js");
const { calcolaPackFee, leggiPackFee } = await import("../functions/src/lib/packFee.js");
const { db, FieldValue } = await import("../functions/src/lib/admin.js");
const { leggiAlias } = await import("../functions/src/lib/nomi.js");
const { normalizzaEmail, uidDa } = await import("../functions/src/lib/uid.js");
const vociAlias = process.argv.flatMap((a, i) => (a === "--alias" ? [process.argv[i + 1] ?? ""] : []));
const alias = leggiAlias(vociAlias, (e) => uidDa(normalizzaEmail(e)));

const { righe, errori } = leggiPackFee(await leggiFogliExcel(readFileSync(file)));
const snap = await db.collection("partecipanti").get();
const fee = snap.docs.filter((d) => d.get("attivo") !== false && d.get("gruppo") === "fee").map((d) => ({
  uid: d.id, nome: String(d.get("nome") ?? ""), cognome: String(d.get("cognome") ?? ""),
  pack: typeof d.get("pack") === "number" ? (d.get("pack") as number) : null,
}));
const esito = calcolaPackFee(righe, fee, alias);

console.log(`\nProgetto: ${progetto}${process.env.FIRESTORE_EMULATOR_HOST ? " (EMULATORE)" : " (DATI VERI)"}   File: ${basename(file)}`);
console.log(`Righe nel file: ${righe.length}   Fee Feste nel database: ${fee.length}   Già giusti: ${esito.giaGiusti}   Da cambiare: ${esito.daScrivere.length}`);
const elenco = (titolo: string, voci: string[]) => { if (voci.length) { console.log(`\n${titolo} (${voci.length}):`); voci.forEach((v) => console.log(`  - ${v}`)); } };
elenco("Errori sul file", errori);
elenco("Pack da cambiare", esito.daScrivere.map((s) => `${s.nome}: ${s.prima == null ? "nessun pack" : `Pack ${s.prima}`} → Pack ${s.dopo}`));
elenco("Nel file senza un pack valido (1–6): NON verranno scritti", esito.senzaPack.map((r) => `${r.nome}  [${r.testo || "vuoto"}]`));
elenco("Nel file ma non tra le Fee Feste (nome scritto in modo diverso, o non iscritto): NON verranno scritti", esito.nonAbbinati.map((r) => `${r.nome}  [${r.sezione}]`));
elenco("Omonimi: NON verranno scritti (scegli con --alias \"Nome=email\")", esito.ambigui.map((a) => `${a.riga.nome}  →  ${a.uids.map((u) => String(snap.docs.find((d) => d.id === u)?.get("email") ?? u)).join("  oppure  ")}`));
elenco("Fee Feste nel database che NON sono nel file: restano come sono", esito.nonNelFile.map((p) => `${p.nome} ${p.cognome}  [${p.pack == null ? "nessun pack" : `Pack ${p.pack}`}]`));

if (!conferma) {
  console.log("\nSolo anteprima: nulla è stato scritto. Rilancia con --conferma per scrivere i pack da cambiare.\n");
  process.exit(0);
}
if (errori.length) { console.log("\nAggiornamento annullato: correggi gli errori sul file.\n"); process.exit(1); }

for (let i = 0; i < esito.daScrivere.length; i += 400) {
  const lotto = db.batch();
  for (const s of esito.daScrivere.slice(i, i + 400)) {
    lotto.set(db.doc(`partecipanti/${s.uid}`), { pack: s.dopo, aggiornato: FieldValue.serverTimestamp() }, { mergeFields: ["pack", "aggiornato"] });
  }
  await lotto.commit();
}
await db.doc("report/packFee").set({ file: basename(file), quando: FieldValue.serverTimestamp(), autore: `terminale:${userInfo().username}`, scritti: esito.daScrivere.length, giaGiusti: esito.giaGiusti, nonAbbinati: esito.nonAbbinati.length, omonimi: esito.ambigui.length });
console.log(`\nFatto: ${esito.daScrivere.length} pack aggiornati.\n`);
