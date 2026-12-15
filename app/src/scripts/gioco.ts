// Flappy Canary: avvio della pagina /gioco. Prepara il ponte FC per il gioco (moduli/flappy/app/gioco/gioco.js) e poi lo carica.
// Qui non si importa Firebase: sta tutto in ../gioco/dati/datiGioco.ts. Il motore del gioco è ../gioco/gioco.js.
// Aperto DENTRO l'area (il caso normale) eredita da lei chi è, le connessioni a Firebase già avviate e la lingua: non scarica né
// avvia Firebase una seconda volta. Aperto da solo (app sulla Home) carica il modulo dati e fa l'accesso da sé.
// FC contiene: la rete (FC.api), i valori del gioco (FC.config, da moduli/flappy/functions/lib/flappyConfig.ts) e la fisica pura (FC.fisica).
import { AMBIENTE } from "../lib/config";
import { indirizzoNelBrowser } from "../lib/apriNelBrowser";
import { FISICA, TOUR_COLONNE } from "../../../moduli/flappy/functions/lib/flappyConfig.js";
import { cadutaVerticale, velocita } from "../../../moduli/flappy/functions/lib/flappyFisica.js";
import { linguaEreditata, type PonteArea } from "../../../moduli/flappy/app/gioco/accesso";

type CreaApi = typeof import("../../../moduli/flappy/app/gioco/dati/datiGioco").creaApi;

/** Il motore del gioco (moduli/flappy/app/gioco/gioco.js) è un modulo dell'app: lo compila la build e il suo nome porta un'impronta, quindi la cache è sempre quella giusta.
 *  Importarlo lo scarica e lo interpreta, ma non lo avvia: parte solo con avviaGioco(). */
const caricaGioco = () => import("../../../moduli/flappy/app/gioco/gioco.js");

type PromptInstalla = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> };
// «Aggiungi alla Home»: il browser offre l'installazione con questo evento, che va tenuto da parte finché si tocca il pulsante
let promptInstalla: PromptInstalla | null = null;
// Android: gioco già installato (anche reinstallato) ma aperto da una scheda del browser: lo dice getInstalledRelatedApps (manifest del gioco).
// Se il browser offre l'installazione, invece, il gioco non c'è: l'evento vince su una risposta rimasta in cache.
let giaInstallato = false;
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); promptInstalla = e as PromptInstalla; giaInstallato = false; });
window.addEventListener("appinstalled", () => { promptInstalla = null; giaInstallato = true; });
const nav = navigator as Navigator & { getInstalledRelatedApps?: () => Promise<unknown[]> };
void nav.getInstalledRelatedApps?.().then((l) => { if (l.length && !promptInstalla) giaInstallato = true; }).catch(() => undefined);
const NELLA_HOME = (window.matchMedia?.("(display-mode: standalone)").matches ?? false) || (navigator as { standalone?: boolean }).standalone === true;

/** Versione dei termini che gioco.js scrive in FC appena parte (letta qui con un tipo semplice per non far girare il tipo di FC su se stesso). */
const versioneDeiTermini = (): string | undefined => (window as { FC?: { versione?: string } }).FC?.versione;

const crea = (uid: string, isAdmin: boolean, creaApi: CreaApi) => {
  const fc = {
    uid,
    isAdmin,
    /** valori del gioco: la fonte è moduli/flappy/functions/lib/flappyConfig.ts */
    config: { fisica: FISICA, tourColonne: TOUR_COLONNE },
    /** fisica pura (stesse funzioni del controllo dei punteggi sul server) */
    fisica: { velocita, cadutaVerticale },
    /** scorciatoie di prova (#debug): solo sugli emulatori, mai in produzione */
    debug: AMBIENTE === "locale",
    /** già aperto dalla Home (app installata)? */
    standalone: NELLA_HOME,
    /** dentro l'area, a tutto schermo: lì il browser non offre l'installazione */
    incorporato: window.parent !== window,
    /** arrivati dal pulsante «aggiungi alla Home» dell'area */
    apriInstalla: new URLSearchParams(location.search).get("installa") === "1",
    haPrompt: () => promptInstalla !== null,
    /** il browser dice che il gioco è già installato (si apre dall'icona, non c'è altro da aggiungere) */
    haIcona: () => giaInstallato,
    /** apre la pagina per aggiungere il gioco nel browser vero (quando ci si trova dentro l'app della PN) */
    apriNelBrowser: () => { location.href = indirizzoNelBrowser("/gioco?installa=1"); },
    installa: async (): Promise<string> => {
      const p = promptInstalla;
      if (!p) return "no";
      promptInstalla = null;
      await p.prompt();
      return (await p.userChoice).outcome;
    },
    /** versione dei termini del gioco: la imposta gioco.js appena parte */
    versione: undefined as string | undefined,
    api: creaApi(uid, versioneDeiTermini),
  };
  return fc;
};

declare global { interface Window { FC: ReturnType<typeof crea> } }

/** La lingua scelta nell'area («pn-lang») diventa quella del gioco la prima volta; poi vale la scelta fatta nel gioco. */
const ereditaLingua = () => {
  try {
    const l = linguaEreditata(localStorage.getItem("canarino_lingua"), localStorage.getItem("pn-lang"));
    if (l) localStorage.setItem("canarino_lingua", l);
  } catch { /* memoria bloccata: il gioco parte in italiano */ }
};

const avvia = (uid: string, isAdmin: boolean, creaApi: CreaApi, avviaGioco: () => void) => {
  ereditaLingua();
  window.FC = crea(uid, isAdmin, creaApi);
  avviaGioco();
};

/** Il ponte dell'area, se questa pagina è l'iframe del gioco aperto dall'area. */
const ponteDellArea = (): PonteArea | undefined => {
  try { return window.parent !== window ? (window.parent as Window & { __pnGioco?: PonteArea }).__pnGioco : undefined; } catch { return undefined; }
};

const avvio = async () => {
  // iframe nascosto dell'area: scarica e interpreta il gioco in anticipo (resta in cache) senza avviarlo, poi avvisa e si ferma
  if (new URLSearchParams(location.search).get("precarica") === "1") {
    await caricaGioco();
    window.parent.postMessage({ fc: "pronto" }, location.origin);
    return;
  }
  const ponte = ponteDellArea();
  // il gioco e i dati si scaricano insieme
  const [dati, gioco] = await Promise.all([ponte ? ponte.dati() : import("../../../moduli/flappy/app/gioco/dati/datiGioco"), caricaGioco()]);
  const { uid, isAdmin } = ponte ?? (await dati.attendiGiocatore());
  avvia(uid, isAdmin, dati.creaApi, gioco.avviaGioco);
};
void avvio();
