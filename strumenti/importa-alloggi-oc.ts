// Alloggi e cene di OC e Staff nel database, dal file dell'OC «Alloggi e cene OC Staff», a mano, dal terminale degli informatici.
//
//   npx tsx strumenti/importa-alloggi-oc.ts --progetto prod --file private/alloggi-cene-oc.xlsx              → solo anteprima
//   npx tsx strumenti/importa-alloggi-oc.ts --progetto prod --file private/alloggi-cene-oc.xlsx --conferma   → scrive i profili
//
// Scrive nel profilo partecipanti/{uid} (lo legge solo la persona stessa e l'OC: nessuna regola nuova) tre campi:
// ocNotti (dove dorme e con chi), ocOspiti (chi ospita a casa sua) e ocCene (a quali cene va e se è in turno, invitato o paga).
// Il file vince: chi è OC/Staff e non è più nel file perde i tre campi. Si può rilanciare quante volte serve.
// Le persone si abbinano per nome e cognome come nel rooming; per nomi scritti diversi o omonimi:
//   --alias "Nome nel foglio=Nome nell'iscrizione"   oppure   --alias "Nome nel foglio=email"
// Il file resta in `private/` o fuori dalla repo (regola 2 di CLAUDE.md).
// Credenziali: `gcloud auth application-default login` con un account che ha accesso al progetto indicato in edizione/firebase.yaml.
import "./lib/aiuto.mjs";
import { readFileSync } from "node:fs";
import { userInfo } from "node:os";
import { basename } from "node:path";
import type { Alias, Persona } from "../functions/src/lib/nomi.js";
import type { Foglio } from "../functions/src/lib/rooming.js";
import { importaDalModulo } from "./lib/moduloGenerato.js";
import { argomento, preparaProgetto } from "./lib/progetto.js";

const progetto = preparaProgetto();
const file = argomento("file");
if (!file) throw new Error("Indica --file con il percorso dell'Excel «Alloggi e cene OC Staff»");
const conferma = process.argv.includes("--conferma");

const { leggiFogliExcel } = await import("../functions/src/lib/roomingExcel.js");
// Il codice degli alloggi OC sta nel modulo `alloggi-oc`: si carica dalla cartella generata (serve il modulo acceso e `npm run genera`).
// Qui sotto solo i tipi di ciò che questo comando usa.
type DatiOc = {
  ocNotti: { notte: string; dove: string }[]; ocOspiti: { notte: string; nomi: string[] }[];
  ocCene: { cena: string; stato: "turno" | "invitato" | "pagaTu" }[];
};
type RisultatoOc = {
  perUid: Map<string, DatiOc>; nonAbbinati: string[]; ambigui: { nome: string; uids: string[] }[]; cene: string[];
  errori: string[]; saltate: string[]; ignorate: string[]; titoliCorretti: string[];
};
const { CAMPI_OC, calcolaAlloggiCeneOc, caseSconosciute } = await importaDalModulo<{
  CAMPI_OC: readonly ("ocNotti" | "ocOspiti" | "ocCene")[];
  calcolaAlloggiCeneOc: (fogli: readonly Foglio[], persone: readonly Persona[], alias?: Alias) => RisultatoOc;
  caseSconosciute: (fogli: readonly Foglio[], persone: readonly Persona[], alias?: Alias) => string[];
}>("alloggi-oc", "alloggiCeneOc");
const { db, FieldValue } = await import("../functions/src/lib/admin.js");
const { leggiAlias } = await import("../functions/src/lib/nomi.js");
const { normalizzaEmail, uidDa } = await import("../functions/src/lib/uid.js");
const vociAlias = process.argv.flatMap((a, i) => (a === "--alias" ? [process.argv[i + 1] ?? ""] : []));
const alias = leggiAlias(vociAlias, (e) => uidDa(normalizzaEmail(e)));

const fogli = await leggiFogliExcel(readFileSync(file));
const snap = await db.collection("partecipanti").where("gruppo", "==", "oc").get();
const oc = snap.docs.filter((d) => d.get("attivo") !== false);
const persone = oc.map((d) => ({ uid: d.id, nome: String(d.get("nome") ?? ""), cognome: String(d.get("cognome") ?? "") }));
const calcolato = calcolaAlloggiCeneOc(fogli, persone, alias);

// un alias scritto male non deve scrivere nel profilo di chi non è OC/Staff
const idOc = new Set(oc.map((d) => d.id));
const estranei = [...calcolato.perUid.keys()].filter((u) => !idOc.has(u));
if (estranei.length) throw new Error(`Un alias punta a ${estranei.length} persona/e che non sono OC/Staff attivi: controlla le email degli --alias.`);

const elenco = (titolo: string, voci: string[]) => { if (voci.length) { console.log(`\n${titolo} (${voci.length}):`); voci.forEach((v) => console.log(`  - ${v}`)); } };
const nomeDi = (uid: string) => { const d = oc.find((x) => x.id === uid); return d ? `${d.get("nome")} ${d.get("cognome")}` : uid; };
const dati = [...calcolato.perUid.entries()];
console.log(`\nProgetto: ${progetto}${process.env.FIRESTORE_EMULATOR_HOST ? " (EMULATORE)" : " (DATI VERI)"}   File: ${basename(file)}`);
if (vociAlias.length) console.log(`Alias applicati: ${vociAlias.length}`);
console.log(`OC/Staff attivi: ${oc.length}   Con dati nel file: ${calcolato.perUid.size}`);
console.log(`Notti assegnate: ${dati.filter(([, d]) => d.ocNotti.length).length} persone   Ospitano: ${dati.filter(([, d]) => d.ocOspiti.length).length}   Cene: ${calcolato.cene.join(" · ")}`);
elenco("Schede illeggibili", calcolato.errori);
elenco("Righe con il nome ma senza «Ruolo» nelle cene: NON lette (compila il Ruolo)", calcolato.saltate);
elenco("Schede ignorate (senza la colonna «Nome» di una cena)", calcolato.ignorate);
elenco("Cene con il titolo in A1 uguale a un'altra scheda: distinte con il nome della scheda (meglio correggere A1 nel file)", calcolato.titoliCorretti);
elenco("Nel file ma non tra gli OC/Staff iscritti (nome scritto in modo diverso, o non iscritto): NON verranno scritti", calcolato.nonAbbinati);
const emailDi = (uid: string) => String(oc.find((d) => d.id === uid)?.get("email") ?? uid);
elenco("Omonimi: NON abbinati (scegli con --alias \"Nome=email\")", calcolato.ambigui.map((a) => `${a.nome}  →  ${a.uids.map(emailDi).join("  oppure  ")}`));
elenco("«Dorme da» che non è un OC/Staff iscritto né una «Casa …» (chi ospita non vedrà i suoi ospiti)", caseSconosciute(fogli, persone, alias));
const etichetta = { turno: "in turno", invitato: "paga l'OC", pagaTu: "paga sul posto" } as const;
elenco("Riepilogo per persona", dati.map(([uid, d]) => `${nomeDi(uid)}: ${[
  ...d.ocNotti.map((n) => `${n.notte} → ${n.dove}`), ...d.ocOspiti.map((o) => `ospita ${o.notte}: ${o.nomi.join(", ")}`),
  ...d.ocCene.map((c) => `${c.cena.split(" – ")[0]} (${etichetta[c.stato]})`),
].join(" | ")}`).sort());
const daSvuotare = oc.filter((d) => !calcolato.perUid.has(d.id) && CAMPI_OC.some((c) => d.get(c) !== undefined));
elenco("Non sono più nel file: i loro alloggi e cene si cancellano", daSvuotare.map((d) => nomeDi(d.id)));

if (!conferma) {
  console.log("\nSolo anteprima: nulla è stato scritto. Rilancia con --conferma per scrivere i profili.\n");
  process.exit(0);
}
if (calcolato.errori.length) { console.log("\nImport annullato: correggi le schede illeggibili.\n"); process.exit(1); }

const scritture = [...dati.map(([uid, d]) => ({ uid, d: d as Record<string, unknown> | null })), ...daSvuotare.map((d) => ({ uid: d.id, d: null }))];
for (let i = 0; i < scritture.length; i += 400) {
  const lotto = db.batch();
  for (const { uid, d } of scritture.slice(i, i + 400)) {
    const aggiornamento: Record<string, unknown> = { aggiornato: FieldValue.serverTimestamp() };
    for (const c of CAMPI_OC) aggiornamento[c] = d?.[c] ?? FieldValue.delete();
    lotto.set(db.doc(`partecipanti/${uid}`), aggiornamento, { mergeFields: [...CAMPI_OC, "aggiornato"] });
  }
  await lotto.commit();
}
await db.doc("report/alloggiOc").set({ file: basename(file), quando: FieldValue.serverTimestamp(), autore: `terminale:${userInfo().username}`, scritti: dati.length, svuotati: daSvuotare.length, nonAbbinati: calcolato.nonAbbinati.length });
console.log(`\nFatto: ${dati.length} profili aggiornati, ${daSvuotare.length} svuotati. Si vedono nell'area in «Alloggio e cene».\n`);
process.exit(0);
