// Uso (con gli emulatori accesi): npx tsx strumenti/semina-emulatore.ts
// Crea dati finti per provare sito, area e pannello in locale. Password di tutti: "password-prova".
import "./lib/aiuto.mjs";
process.env.GCLOUD_PROJECT = "demo-pn";
process.env.FIREBASE_AUTH_EMULATOR_HOST ??= "127.0.0.1:9099";
process.env.FIRESTORE_EMULATOR_HOST ??= "127.0.0.1:8080";
process.env.FIREBASE_STORAGE_EMULATOR_HOST ??= "127.0.0.1:9199";
process.env.FIREBASE_STORAGE_BUCKET ??= "demo-pn.appspot.com";

const { auth, db, bucket } = await import("../functions/src/lib/admin.js");
const { aggiornaClaims } = await import("../functions/src/lib/claims.js");
const { uidDa } = await import("../functions/src/lib/uid.js");
const { LINK_PREDEFINITI } = await import("../app/src/scripts/area/live.js");
const { createRequire } = await import("node:module");
const sharp = createRequire(new URL("../functions/package.json", import.meta.url))("sharp");

const PASSWORD = "password-prova";
const persone = [
  { email: "prova-partecipante@example.com", nome: "Paola", cognome: "Partecipante", categoria: "DELEGATO DI SEZIONE", gruppo: "partecipante", consenso: true, alloggio: { hotel: "Hotel di prova", camera: "12", compagni: ["Bea Rossi"] }, intolleranze: ["vegan", "gluten-free", "lactose-free"] },
  { email: "prova-fee@example.com", nome: "Franca", cognome: "Fee", categoria: "FEE FESTE", gruppo: "fee", pack: 5, consenso: true, alloggio: null, intolleranze: [] },
  { email: "prova-oc@example.com", nome: "Oscar", cognome: "Oc", categoria: "ORGANISING COMMITTEE", gruppo: "oc", consenso: true, alloggio: null, intolleranze: ["gluten-free"], ruoli: { comunicazione: true, iscrizioni: true, organizzatore: true, dev: true } },
  // Rosso senza ruoli: vede l'area dell'organizzazione ma non il pannello (prova-oc ha invece tutti i ruoli).
  { email: "prova-staff@example.com", nome: "Stefano", cognome: "Staff", categoria: "STAFF", gruppo: "oc", consenso: true, alloggio: null, intolleranze: [] },
  // Un account per ogni ruolo del pannello /admin (tutti nel gruppo rosso, come nella realtà): ogni scheda compare col ruolo giusto.
  { email: "prova-comunicazione@example.com", nome: "Carla", cognome: "Comunicazione", categoria: "ORGANISING COMMITTEE", gruppo: "oc", consenso: true, alloggio: null, intolleranze: [], ruoli: { comunicazione: true } },
  { email: "prova-organizzatore@example.com", nome: "Omar", cognome: "Organizzatore", categoria: "ORGANISING COMMITTEE", gruppo: "oc", consenso: true, alloggio: null, intolleranze: [], ruoli: { organizzatore: true } },
  { email: "prova-iscrizioni@example.com", nome: "Irene", cognome: "Iscrizioni", categoria: "ORGANISING COMMITTEE", gruppo: "oc", consenso: true, alloggio: null, intolleranze: [], ruoli: { iscrizioni: true } },
  { email: "prova-dev@example.com", nome: "OC", cognome: "Demo", categoria: "ORGANISING COMMITTEE", gruppo: "oc", consenso: true, alloggio: null, intolleranze: [], ruoli: { dev: true } },
  // Iscritti finti con email «normali»: nel pannello (Accessi, Presenze, Ruoli) contano come persone vere, non come account di prova.
  { email: "partecipante.demo@example.com", nome: "Partecipante", cognome: "Demo", categoria: "DELEGATO DI SEZIONE", gruppo: "partecipante", consenso: true, alloggio: null, intolleranze: ["no-lattosio"] },
  { email: "marco.finto@example.com", nome: "Marco", cognome: "Finto", categoria: "PARTECIPANTE A TITOLO INDIVIDUALE", gruppo: "partecipante", consenso: false, alloggio: null, intolleranze: [] },
  { email: "sara.finta@example.com", nome: "Sara", cognome: "Finta", categoria: "STAFF", gruppo: "oc", consenso: true, alloggio: null, intolleranze: ["vegetariano"] },
  { email: "luca.finto@example.com", nome: "Luca", cognome: "Finto", categoria: "FEE FESTE", gruppo: "fee", pack: 6, consenso: true, alloggio: null, intolleranze: [] },
];
for (const p of persone) {
  const uid = uidDa(p.email);
  await auth.deleteUser(uid).catch(() => {});
  await auth.createUser({ uid, email: p.email, password: PASSWORD, emailVerified: true });
  await aggiornaClaims(uid, { iscritto: true, gruppo: p.gruppo, consenso: p.consenso || null, ...(p.ruoli ?? {}) });
  await db.doc(`partecipanti/${uid}`).set({ email: p.email, nome: p.nome, cognome: p.cognome, sezione: "ESN Prova", categoria: p.categoria, gruppo: p.gruppo, intolleranze: p.intolleranze, alloggio: p.alloggio, ...("pack" in p ? { pack: p.pack } : {}), attivo: true });
  if (p.consenso) await db.doc(`consensi/${uid}`).set({ privacy: true, immagini: true, versioneInformativa: "prova", data: new Date(), origine: "prova" });
  const badge = await sharp({ create: { width: 600, height: 900, channels: 3, background: p.gruppo === "oc" ? "#A32100" : "#2E3192" } }).webp().toBuffer();
  if (p.gruppo !== "fee") {
    await bucket.file(`badge/${uid}/fronte.webp`).save(badge, { contentType: "image/webp" });
    await bucket.file(`badge/${uid}/retro.webp`).save(badge, { contentType: "image/webp" });
    await db.doc(`partecipanti/${uid}`).update({ badge: { fronte: `badge/${uid}/fronte.webp`, retro: `badge/${uid}/retro.webp` } });
  }
}
await db.doc("live/area").set({ ...LINK_PREDEFINITI, odgUrl: "https://example.com/odg", roomingPubblicato: true });
// ODG dell'Assemblea di prova (come lo scrive la sincronizzazione del foglio): nomi inventati; un orario spostato, un punto annullato e due sessioni nel sabato
{
  const v = (previsto: string, effettivo: string, argomento: string, sessione: string, extra: Record<string, unknown> = {}) => ({ previsto, effettivo, argomento, relatore: "", sessione, annullato: false, votazione: false, ...extra });
  await db.doc("odg/corrente").set({
    giorni: [
      { data: "2026-12-11", voci: [v("10:30", "10:30", "Conferenza d'apertura (+ pausa pranzo)", "Venerdì"), v("13:15", "13:40", "Primo appello - Quorum check", "Venerdì"), v("14:00", "14:00", "Approvazione Ordine del Giorno", "Venerdì", { votazione: true, relatore: "Chairing Team" })] },
      { data: "2026-12-12", voci: [v("08:00", "08:00", "Primo appello del sabato mattina", "Sabato M"), v("10:39", "10:39", "Pausa caffè", "Sabato M", { annullato: true }), v("14:15", "14:15", "Candidature Presidente 2027", "Sabato P", { relatore: "Anna Rossi - ESN Prova" })] },
      { data: "2026-12-13", voci: [v("08:00", "08:00", "Primo appello della domenica", "Domenica"), v("16:59", "16:59", "Fine Assemblea Generale", "Domenica")] },
    ],
    votazioni: [{ n: "1", domanda: "Approvate l'Ordine del Giorno della IV Assemblea Generale del 2026?", maggioranza: "Semplice", opzioni: ["Si", "No", "Astenuto"], tipo: "Palese Immediata" }],
    aggiornato: new Date(),
  });
}
await db.doc("avvisi/prova").set({ titolo: { it: "La plenaria riprende alle 14:30", en: "The plenary resumes at 14:30" }, testo: { it: "Aula Magna CS 1.7.", en: "Aula Magna CS 1.7." }, priorita: "alta", visibileA: ["oc", "fee", "partecipante"], pubblicato: true, creato: new Date() });
// Turni finti per provare il calendario di OC e Staff (prova-oc con prova-staff): venerdì, sabato e una notte
{
  const oc = uidDa("prova-oc@example.com"), st = uidDa("prova-staff@example.com");
  const turni = [
    ["2026-12-11", "09:00", "11:00", "ACCREDITO", [oc, st]], ["2026-12-11", "10:00", "12:30", "SALA PLENARIA", [oc]], ["2026-12-11", "17:00", "19:00", "COFFEE BREAK", [oc, st]],
    ["2026-12-12", "08:30", "10:00", "NAVETTA HOTEL", [oc]], ["2026-12-12", "13:00", "15:00", "PRANZO", [oc, st]], ["2026-12-12", "23:00", "01:00", "SERATA", [oc, st]],
    ["2026-12-13", "09:00", "12:00", "CHIUSURA E RITIRI", [oc]],
    // corse delle navette del sabato: nel pannello Turni restano le voci dei turni
    ["2026-12-12", "20:35", "21:15", "NAVETTA 1 – CORSA 1 (partenza 20:35)", [oc]], ["2026-12-12", "21:30", "22:10", "NAVETTA 2 – CORSA 1 (partenza 21:30)", [st]],
    ["2026-12-12", "01:30", "02:10", "NAVETTA 1 – RITORNO 1 (partenza 01:30)", [oc, st]],
  ] as const;
  for (const [giorno, inizio, fine, attivita, persone] of turni) {
    await db.collection("turni").add({ giorno, inizio, fine, attivita, descrizione: "", luogo: "", note: "", persone: [...persone], nomi: persone.map((u) => (u === oc ? "Oscar Oc" : "Stefano Staff")), origine: "foglio" });
  }
}
const colore = { partecipante: "blu", oc: "rosso", fee: "giallo" } as const;
console.log(`Dati di prova pronti · password di tutti: ${PASSWORD}`);
for (const p of persone) {
  const ruoli = Object.keys(p.ruoli ?? {}).join(", ");
  console.log(`  ${p.email.padEnd(36)} ${colore[p.gruppo as keyof typeof colore].padEnd(6)} ${p.consenso ? "" : "(senza consenso) "}${ruoli ? `pannello: ${ruoli}` : ""}`);
}
