// Passo comune ad anteprima e conferma dell'import: scarica il file, lo legge e lo confronta con Firestore.
import { HttpsError } from "firebase-functions/v2/https";
import { bucket, db } from "./admin.js";
import { calcolaDifferenze, leggiLista, SOGLIA_RIMOZIONI, type Differenze, type ErroreRiga, type Riga } from "./lista.js";

export type Analisi = { righe: Riga[]; errori: ErroreRiga[]; differenze: Differenze; attivi: number; richiedeConferma: boolean };

const PERCORSO_VALIDO = /^import\/[\w.-]+\.xlsx$/;

export const analizzaImport = async (percorso: unknown): Promise<Analisi> => {
  if (typeof percorso !== "string" || !PERCORSO_VALIDO.test(percorso)) {
    throw new HttpsError("invalid-argument", "Percorso del file non valido: carica un file .xlsx nella cartella import/.");
  }
  const file = bucket.file(percorso);
  const [esiste] = await file.exists();
  if (!esiste) throw new HttpsError("not-found", "File non trovato: caricalo di nuovo.");
  const [contenuto] = await file.download();
  return analizzaContenuto(contenuto);
};

/** Analisi di un Excel già in memoria: la usano la Function e lo strumento a mano `strumenti/importa-iscritti.ts`. */
export const analizzaContenuto = async (contenuto: Buffer): Promise<Analisi> => {
  let letto: { righe: Riga[]; errori: ErroreRiga[] };
  try {
    letto = await leggiLista(contenuto);
  } catch (e) {
    const messaggio = e instanceof Error && e.message.startsWith("Nella lista") ? e.message : "Il file non è un Excel leggibile.";
    throw new HttpsError("invalid-argument", messaggio);
  }

  const snap = await db.collection("partecipanti").get();
  const attuali = new Map(snap.docs.map((d) => [d.id, d.data()]));
  const attivi = snap.docs.filter((d) => d.get("attivo") !== false).length;
  const differenze = calcolaDifferenze(attuali, letto.righe);
  const richiedeConferma = attivi > 0 && differenze.rimossi.length > SOGLIA_RIMOZIONI * attivi;
  return { ...letto, differenze, attivi, richiedeConferma };
};
