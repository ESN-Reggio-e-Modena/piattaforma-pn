// Turni colazione nel database, a mano, dal terminale degli informatici.
//
//   npx tsx strumenti/importa-colazioni.ts --progetto prod --file ~/Downloads/colazioni.xlsx              → solo anteprima
//   npx tsx strumenti/importa-colazioni.ts --progetto prod --file ~/Downloads/colazioni.xlsx --conferma   → scrive i turni nei profili
//
// Il file è «TURNI COLAZIONE» del B&B Hotel: una scheda per giorno (Sabato, Domenica) con una tabella per turno
// («SABATO 12/12 - TURNO 1 (7:00 - 7:30)» sopra le colonne «NOME e COGNOME | RUOLO»).
// Scrive nel profilo partecipanti/{uid} il campo `colazione` (giorno, turno, orario): lo vede la persona nel riquadro dell'alloggio,
// quando è acceso «Rooming pubblicato». Il file vince: chi non c'è più nel file perde il campo. Si può rilanciare quante volte serve.
// Le persone si abbinano per nome e cognome come nel rooming; per nomi scritti diversi o omonimi:
//   --alias "Nome nel foglio=Nome nell'iscrizione"   oppure   --alias "Nome nel foglio=email"
// Il file resta fuori dalla repo (regola 2 di CLAUDE.md).
// Credenziali: `gcloud auth application-default login` con un account che ha accesso al progetto indicato in edizione/firebase.yaml.
import "./lib/aiuto.mjs";
import { readFileSync } from "node:fs";
import { userInfo } from "node:os";
import { basename } from "node:path";
import { argomento, preparaProgetto } from "./lib/progetto.js";

const progetto = preparaProgetto();
const file = argomento("file");
if (!file) throw new Error("Indica --file con il percorso dell'Excel dei turni colazione");
const conferma = process.argv.includes("--conferma");

const { leggiFogliExcel } = await import("../functions/src/lib/roomingExcel.js");
const { CAMPO_COLAZIONE, calcolaColazioni, conUnSoloGiorno, leggiColazioniDaFogli } = await import("../functions/src/lib/colazioni.js");
const { db, FieldValue } = await import("../functions/src/lib/admin.js");
const { leggiAlias } = await import("../functions/src/lib/nomi.js");
const { normalizzaEmail, uidDa } = await import("../functions/src/lib/uid.js");
const vociAlias = process.argv.flatMap((a, i) => (a === "--alias" ? [process.argv[i + 1] ?? ""] : []));
const alias = leggiAlias(vociAlias, (e) => uidDa(normalizzaEmail(e)));

const { righe, errori } = leggiColazioniDaFogli(await leggiFogliExcel(readFileSync(file)));
const snap = await db.collection("partecipanti").get();
const attivi = snap.docs.filter((d) => d.get("attivo") !== false);
const calcolato = calcolaColazioni(righe, attivi.map((d) => ({ uid: d.id, nome: String(d.get("nome") ?? ""), cognome: String(d.get("cognome") ?? "") })), alias);

// un alias scritto male non deve creare profili che non esistono
const idAttivi = new Set(attivi.map((d) => d.id));
const sconosciuti = [...calcolato.perUid.keys()].filter((u) => !idAttivi.has(u));
if (sconosciuti.length) throw new Error(`Un alias punta a ${sconosciuti.length} persona/e non iscritta/e: controlla le email degli --alias.`);

const nomeDi = (uid: string) => { const d = attivi.find((x) => x.id === uid); return d ? `${d.get("nome")} ${d.get("cognome")}` : uid; };
const emailDi = (uid: string) => String(attivi.find((d) => d.id === uid)?.get("email") ?? uid);
const perTurno = new Map<string, number>();
for (const v of calcolato.perUid.values()) {
  for (const c of v) {
    const t = `${c.giorno === "sab" ? "Sabato" : "Domenica"} turno ${c.turno} (${c.inizio}–${c.fine})`;
    perTurno.set(t, (perTurno.get(t) ?? 0) + 1);
  }
}

console.log(`\nProgetto: ${progetto}${process.env.FIRESTORE_EMULATOR_HOST ? " (EMULATORE)" : " (DATI VERI)"}   File: ${basename(file)}`);
if (vociAlias.length) console.log(`Alias applicati: ${vociAlias.length}`);
console.log(`Righe nel file: ${righe.length}   Iscritti attivi: ${attivi.length}   Abbinati: ${calcolato.perUid.size}   Non abbinati: ${calcolato.nonAbbinati.length}   Omonimi: ${calcolato.ambigui.length}`);
const elenco = (titolo: string, voci: string[]) => { if (voci.length) { console.log(`\n${titolo} (${voci.length}):`); voci.slice(0, 60).forEach((v) => console.log(`  - ${v}`)); if (voci.length > 60) console.log(`  … e altri ${voci.length - 60}`); } };
elenco("Schede illeggibili", errori);
elenco("Persone per turno", [...perTurno].sort().map(([t, n]) => `${t}: ${n}`));
elenco("Nel file ma non tra gli iscritti (nome scritto in modo diverso, o non iscritto): NON verranno scritti", calcolato.nonAbbinati.map((n) => `${n.nome}  [${n.scheda}]`));
elenco("Omonimi: NON verranno scritti (scegli con --alias \"Nome=email\")", calcolato.ambigui.map((n) => `${n.nome}  [${n.scheda}]  →  ${n.uids.map(emailDi).join("  oppure  ")}`));
elenco("Avvisi sul file", calcolato.avvisi);
elenco("Hanno la colazione solo un giorno su due", conUnSoloGiorno(calcolato, nomeDi));
const daSvuotare = attivi.filter((d) => !calcolato.perUid.has(d.id) && d.get(CAMPO_COLAZIONE) !== undefined);
elenco("Non sono più nel file: la loro colazione si cancella", daSvuotare.map((d) => nomeDi(d.id)));

if (!conferma) {
  console.log("\nSolo anteprima: nulla è stato scritto. Rilancia con --conferma per scrivere i profili abbinati.\n");
  process.exit(0);
}
if (errori.length) { console.log("\nImport annullato: correggi le schede illeggibili.\n"); process.exit(1); }

const scritture = [...calcolato.perUid.entries()].map(([uid, c]) => ({ uid, c: c as unknown })).concat(daSvuotare.map((d) => ({ uid: d.id, c: null })));
for (let i = 0; i < scritture.length; i += 400) {
  const lotto = db.batch();
  for (const { uid, c } of scritture.slice(i, i + 400)) {
    lotto.set(db.doc(`partecipanti/${uid}`), { [CAMPO_COLAZIONE]: c ?? FieldValue.delete(), aggiornato: FieldValue.serverTimestamp() }, { mergeFields: [CAMPO_COLAZIONE, "aggiornato"] });
  }
  await lotto.commit();
}
await db.doc("report/colazioni").set({ file: basename(file), quando: FieldValue.serverTimestamp(), autore: `terminale:${userInfo().username}`, scritti: calcolato.perUid.size, svuotati: daSvuotare.length, nonAbbinati: calcolato.nonAbbinati.length, omonimi: calcolato.ambigui.length });
console.log(`\nFatto: ${calcolato.perUid.size} profili aggiornati, ${daSvuotare.length} svuotati. La colazione si vede nell'area nel riquadro dell'alloggio (serve «Rooming pubblicato» acceso).\n`);
process.exit(0);
