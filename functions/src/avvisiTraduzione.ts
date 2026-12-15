// Traduzione automatica degli avvisi della Bacheca: l'italiano resta, l'inglese viene salvato nell'avviso.
// È l'unica parte delle vecchie notifiche che resta nel modello.
import { onDocumentWritten } from "firebase-functions/v2/firestore";
import { db } from "./lib/admin.js";
import { traduciInInglese, type Traduttore } from "./lib/traduci.js";

export type Avviso = {
  titolo?: Partial<Record<"it" | "en", unknown>>;
  testo?: Partial<Record<"it" | "en", unknown>>;
  traduci?: unknown;
};

const corto = (v: unknown): string => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");

/** Traduce un avviso scritto solo in italiano (traduci: true) e salva l'inglese nell'avviso stesso. */
export const traduciAvvisoGestore = async (
  id: string,
  dopo: Avviso | undefined,
  traduttore: Traduttore = traduciInInglese,
): Promise<void> => {
  if (!dopo || dopo.traduci !== true) return;
  const it = { titolo: corto(dopo.titolo?.it), testo: corto(dopo.testo?.it) };
  if (!it.titolo && !it.testo) return;
  try {
    const [titolo = "", testo = ""] = await traduttore([it.titolo, it.testo]);
    await db.doc(`avvisi/${id}`).update({
      titolo: { it: it.titolo, en: titolo || it.titolo },
      testo: { it: it.testo, en: testo || it.testo },
      traduci: false,
    });
  } catch (e) {
    console.error("Avviso non tradotto", id, e);
  }
};

export const traduciAvviso = onDocumentWritten({ document: "avvisi/{id}", region: "europe-west1" }, async (event) => {
  await traduciAvvisoGestore(event.params.id, event.data?.after.data() as Avviso | undefined);
});
