// Badge nel database e in Storage, a mano, dal terminale degli informatici.
//
//   npx tsx strumenti/carica-badge.ts --progetto prod --cartella ~/Downloads/badge                → solo anteprima, non scrive nulla
//   npx tsx strumenti/carica-badge.ts --progetto prod --cartella ~/Downloads/badge --conferma     → converte e carica fronte e retro
//   (facoltativi) --retro-blu retro-blu.png --retro-rosso retro-rosso.png                         → retro comune per categoria
//
// La cartella è quella scaricata da Drive con i badge di Canva: una cartella (o uno zip, anche dentro altri zip) per persona,
// chiamata «Nome Cognome», con fronte e retro. Gli zip si aprono da soli (serve il comando `unzip`, presente su macOS e Linux).
// Resta sul computer di chi carica: non va mai nella repo (regola 2 di CLAUDE.md).
// Le persone si abbinano agli iscritti per nome e cognome (senza accenti né maiuscole, in qualsiasi ordine): omonimi e nomi
// scritti in modo diverso si elencano e NON si caricano: si correggono nel nome della cartella oppure, caso per caso, con --alias
//   --alias "Luke Rossi=Luca Rossi"       la cartella è quella persona, scritta così nell'iscrizione
//   --alias "Mario Rossi=mario@esn.it"    sceglie la persona giusta tra due omonimi (l'anteprima stampa le email)
// Si può rilanciare quante volte serve: il badge si sostituisce.
// Il badge si vede nell'area appena caricato (l'interruttore «Badge visibile» è stato tolto il 5/12).
// Credenziali: `gcloud auth application-default login` con un account che ha accesso al progetto indicato in edizione/firebase.yaml.
import "./lib/aiuto.mjs";
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { userInfo } from "node:os";
import { join, relative, sep } from "node:path";
import { argomento, preparaProgetto } from "./lib/progetto.js";

const progetto = preparaProgetto();
const cartella = argomento("cartella");
if (!cartella) throw new Error("Indica --cartella con la cartella dei badge scaricata da Drive");
const conferma = process.argv.includes("--conferma");

/** Tutti i file sotto la cartella, come percorsi relativi con «/». */
const elenca = (radice: string): string[] => {
  const fuori: string[] = [];
  const visita = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) (e.isDirectory() ? visita : (p: string) => fuori.push(relative(radice, p).split(sep).join("/")))(join(dir, e.name));
  };
  visita(radice);
  return fuori;
};

// Canva esporta zip dentro zip: si aprono tutti, ognuno in una cartella accanto, finché non ce ne sono più di nuovi.
const aperti = new Set<string>();
for (let giro = 0; giro < 6; giro++) {
  const nuovi = elenca(cartella).filter((f) => /\.zip$/i.test(f) && !/(^|\/)(__MACOSX|\.)/.test(f) && !aperti.has(f));
  if (!nuovi.length) break;
  for (const z of nuovi) {
    aperti.add(z);
    const r = spawnSync("unzip", ["-qq", "-o", join(cartella, z), "-d", join(cartella, z.replace(/\.zip$/i, ""))], { stdio: "pipe" });
    if (r.status !== 0 && r.status !== 1) console.log(`Attenzione: non riesco ad aprire ${z} (${r.stderr?.toString().trim() || r.error?.message || "errore"})`);
  }
}
if (aperti.size) console.log(`Aperti ${aperti.size} file zip.`);

const { raggruppaBadge } = await import("../functions/src/lib/badgeFile.js");
const { indicePersone, leggiAlias, trovaPersona } = await import("../functions/src/lib/nomi.js");
const { normalizzaEmail, uidDa } = await import("../functions/src/lib/uid.js");
const vociAlias = process.argv.flatMap((a, i) => (a === "--alias" ? [process.argv[i + 1] ?? ""] : []));
const alias = leggiAlias(vociAlias, (e) => uidDa(normalizzaEmail(e)));
const { badgeInWebp } = await import("../functions/src/lib/convertiBadge.js");
const { bucket, db, FieldValue } = await import("../functions/src/lib/admin.js");

const { persone, ignorati } = raggruppaBadge(elenca(cartella));
const snap = await db.collection("partecipanti").get();
const attivi = snap.docs.filter((d) => d.get("attivo") !== false);
const indice = indicePersone(attivi.map((d) => ({ uid: d.id, nome: String(d.get("nome") ?? ""), cognome: String(d.get("cognome") ?? "") })));

type Voce = { uid: string; nome: string; fronte?: string; retro?: string };
const daCaricare: Voce[] = [], nonAbbinati: string[] = [], omonimi: string[] = [], senzaFronte: string[] = [];
const emailDi = (uid: string) => String(attivi.find((d) => d.id === uid)?.get("email") ?? uid);
for (const p of persone) {
  const t = trovaPersona(indice, p.nome, alias);
  if (!t) { nonAbbinati.push(p.nome); continue; }
  if ("ambiguo" in t) { omonimi.push(`${p.nome}  →  ${t.ambiguo.map(emailDi).join("  oppure  ")}`); continue; }
  if (!attivi.some((d) => d.id === t.uid)) { nonAbbinati.push(`${p.nome} (l'alias punta a una persona non iscritta)`); continue; }
  if (!p.fronte) { senzaFronte.push(p.nome); continue; }
  daCaricare.push({ uid: t.uid, nome: p.nome, fronte: p.fronte, retro: p.retro });
}

console.log(`\nProgetto: ${progetto}${process.env.FIRESTORE_EMULATOR_HOST ? " (EMULATORE)" : " (DATI VERI)"}   Cartella: ${cartella}`);
if (vociAlias.length) console.log(`Alias applicati: ${vociAlias.length}`);
console.log(`Persone trovate nelle cartelle: ${persone.length}   Iscritti attivi: ${attivi.length}`);
console.log(`Da caricare: ${daCaricare.length} (con retro: ${daCaricare.filter((v) => v.retro).length})   Non abbinati: ${nonAbbinati.length}   Omonimi: ${omonimi.length}   Senza fronte: ${senzaFronte.length}`);
const gia = daCaricare.filter((v) => snap.docs.find((d) => d.id === v.uid)?.get("badge")?.fronte).length;
if (gia) console.log(`Hanno già un badge (verrà sostituito): ${gia}`);

const elenco = (titolo: string, voci: string[]) => { if (voci.length) { console.log(`\n${titolo} (${voci.length}):`); voci.slice(0, 60).forEach((v) => console.log(`  - ${v}`)); if (voci.length > 60) console.log(`  … e altri ${voci.length - 60}`); } };
elenco("Cartelle senza un iscritto con quel nome (nome scritto in modo diverso, o non iscritto): NON verranno caricate", nonAbbinati);
elenco("Omonimi tra gli iscritti: NON verranno caricati (scegli con --alias \"Nome=email\")", omonimi);
elenco("Cartelle senza immagine del fronte: NON verranno caricate", senzaFronte);
elenco("Lato fronte/retro deciso dall'ordine dei file (controllali a mano)", persone.filter((p) => p.dubbi.length && daCaricare.some((v) => v.nome === p.nome)).map((p) => `${p.nome}: ${p.dubbi.join("; ")}`));
elenco("File ignorati (non sono immagini)", ignorati);

const caricati = new Set(daCaricare.map((v) => v.uid));
const senzaBadge = attivi.filter((d) => ["partecipante", "oc"].includes(String(d.get("gruppo"))) && !caricati.has(d.id) && !d.get("badge")?.fronte);
elenco("Partecipanti e OC/Staff che dopo questo caricamento non hanno ancora il badge", senzaBadge.map((d) => `${d.get("nome")} ${d.get("cognome")}`));

if (!conferma) {
  console.log("\nSolo anteprima: nulla è stato caricato. Rilancia con --conferma per caricare i badge abbinati.\n");
  process.exit(0);
}

const salva = async (destinazione: string, file: string, cache: string) => {
  const webp = await badgeInWebp(readFileSync(file));
  await bucket.file(destinazione).save(webp, { contentType: "image/webp", metadata: { cacheControl: cache } });
};
let fatti = 0; const falliti: string[] = [];
for (const v of daCaricare) {
  try {
    const badge: Record<string, string> = {};
    await salva(`badge/${v.uid}/fronte.webp`, join(cartella, v.fronte!), "private, max-age=3600");
    badge.fronte = `badge/${v.uid}/fronte.webp`;
    if (v.retro) { await salva(`badge/${v.uid}/retro.webp`, join(cartella, v.retro), "private, max-age=3600"); badge.retro = `badge/${v.uid}/retro.webp`; }
    // mergeFields: il campo badge si sostituisce per intero
    await db.doc(`partecipanti/${v.uid}`).set({ badge, aggiornato: FieldValue.serverTimestamp() }, { mergeFields: ["badge", "aggiornato"] });
    fatti++;
  } catch (e) { falliti.push(`${v.nome}: ${e instanceof Error ? e.message : String(e)}`); }
}
for (const colore of ["blu", "rosso"] as const) {
  const file = argomento(`retro-${colore}`);
  if (file) { await salva(`badge/retro-${colore}.webp`, file, "private, max-age=300"); console.log(`Retro comune ${colore} caricato.`); }
}
await db.doc("report/badge").set({ quando: FieldValue.serverTimestamp(), autore: `terminale:${userInfo().username}`, caricati: fatti, falliti: falliti.length, nonAbbinati: nonAbbinati.length, omonimi: omonimi.length });
elenco("Caricamento non riuscito", falliti);
console.log(`\nFatto: ${fatti} badge caricati. Per mostrarli ai partecipanti accendi «Badge visibile ai partecipanti» nel pannello /admin (Azioni rapide).\n`);
