// Callable: mostra al WG Iscrizioni cosa cambierebbe l'import, senza scrivere nulla (R8).
import { onCall, type CallableRequest } from "firebase-functions/v2/https";
import { analizzaImport } from "./lib/analisiImport.js";
import { richiediRuolo } from "./lib/permessi.js";

const ESEMPI = 10;

export const anteprimaImportGestore = async (req: CallableRequest<{ percorso?: string }>) => {
  richiediRuolo(req, "iscrizioni");
  const a = await analizzaImport(req.data?.percorso);
  const nomi = (r: { email: string; nome?: string; cognome?: string }) => [r.nome, r.cognome].filter(Boolean).join(" ") || r.email;
  return {
    totale: a.righe.length,
    nuovi: a.differenze.nuovi.length,
    modificati: a.differenze.modificati.length,
    rimossi: a.differenze.rimossi.length,
    esempi: {
      nuovi: a.differenze.nuovi.slice(0, ESEMPI).map(nomi),
      modificati: a.differenze.modificati.slice(0, ESEMPI).map((m) => `${nomi(m.riga)}: ${m.campi.join(", ")}`),
      rimossi: a.differenze.rimossi.slice(0, ESEMPI).map((r) => r.email),
    },
    errori: a.errori,
    richiedeConferma: a.richiedeConferma,
  };
};

export const anteprimaImport = onCall({ region: "europe-west1", cors: true, invoker: "public", memory: "512MiB" }, anteprimaImportGestore);
