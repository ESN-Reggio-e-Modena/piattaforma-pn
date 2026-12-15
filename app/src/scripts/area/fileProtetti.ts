// File privati dell'area (badge, materiali) scaricati con le regole di Storage applicate, con copia in cache per l'uso con rete lenta o assente.
import { getBlob, getMetadata, ref } from "firebase/storage";
import { storage } from "../../lib/firebase";

/** Scarica un file privato con le regole applicate (mai getDownloadURL, R7). Prima la copia in cache (subito, anche
 *  con rete lenta o assente), poi l'aggiornamento in background; senza cache si scarica e si salva. */
export const fileProtetto = async (percorso: string, cacheNome?: string, aggiorna?: (url: string) => void, controllaVersione = false): Promise<string> => {
  const chiaveCache = `/__privato/${percorso}`;
  const versione = async () => { const m = await getMetadata(ref(storage, percorso)); return m.md5Hash ?? m.updated; };
  const scarica = async () => {
    const [blob, v] = await Promise.all([getBlob(ref(storage, percorso)), controllaVersione ? versione().catch(() => null) : null]);
    if (cacheNome && "caches" in window) { try { await (await caches.open(cacheNome)).put(chiaveCache, new Response(blob, v ? { headers: { "x-versione": v } } : undefined)); } catch { /* cache non disponibile */ } }
    return URL.createObjectURL(blob);
  };
  if (cacheNome && "caches" in window) {
    try {
      const vecchio = await (await caches.open(cacheNome)).match(chiaveCache);
      if (vecchio) {
        // un documento che l'organizzazione ha sostituito (e di cui è arrivata la notifica) si riscarica: la copia in cache non basta
        if (controllaVersione && navigator.onLine) {
          const nuova = await versione().catch(() => null);
          if (nuova && vecchio.headers.get("x-versione") !== nuova) return scarica();
        }
        if (aggiorna && navigator.onLine) scarica().then(aggiorna).catch(() => {});
        return URL.createObjectURL(await vecchio.blob());
      }
    } catch { /* cache non disponibile */ }
  }
  return scarica();
};
