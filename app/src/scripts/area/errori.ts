// Quale messaggio mostrare quando una chiamata alle Functions fallisce (funzione pura: si prova con i test).

/** Errori che dipendono dalla connessione o dal carico (troppe richieste insieme): riprovare può servire. Gli altri (permessi, dati non validi) non si risolvono riprovando. */
const DI_RETE = new Set([
  "functions/unavailable", "functions/deadline-exceeded", "functions/internal", "functions/resource-exhausted", "functions/cancelled",
  "auth/network-request-failed", "auth/too-many-requests",
  // dopo il consenso la pagina rilegge Firestore: i suoi codici non hanno prefisso
  "unavailable", "deadline-exceeded", "resource-exhausted",
]);

export const chiaveErroreConsenso = (er: unknown): "errore-rete" | "errore-consenso" => {
  const codice = (er as { code?: string } | null)?.code;
  return codice && !DI_RETE.has(codice) ? "errore-consenso" : "errore-rete";
};
