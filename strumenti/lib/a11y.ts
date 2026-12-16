// Regole pure del controllo di accessibilità e responsive: le usa strumenti/a11y.ts e le prova strumenti/test/a11y.test.ts.
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

/** Larghezze di verifica, in pixel: telefono, tablet, computer. */
export const LARGHEZZE = [360, 768, 1280] as const;

export type Impatto = "minor" | "moderate" | "serious" | "critical" | null;
export type Violazione = { regola: string; impatto: Impatto; nodi: number; pagina: string; larghezza: number };

/** Solo le violazioni che fanno fallire il controllo: serious e critical. */
export const gravi = (violazioni: Violazione[]): Violazione[] => violazioni.filter((x) => x.impatto === "serious" || x.impatto === "critical");

/** `etichetta` = come si chiama nel rapporto se diversa dal percorso; `attendi` = selettore da aspettare prima di controllare. */
export type Pagina = { percorso: string; accesso: "pubblica" | "partecipante" | "oc" | "dev"; etichetta?: string; attendi?: string };

const SEMPRE: Pagina[] = [
  { percorso: "/", accesso: "pubblica" },
  { percorso: "/accesso", accesso: "pubblica" },
  // le schermate di accesso, quelle che ogni persona vede per prime: si controllano prima di entrare
  { percorso: "/area", accesso: "pubblica", etichetta: "/area (non collegato)", attendi: "#login:not([hidden])" },
  { percorso: "/admin", accesso: "pubblica", etichetta: "/admin (non collegato)", attendi: "#login:not([hidden])" },
  { percorso: "/area", accesso: "partecipante" },
  { percorso: "/admin", accesso: "dev", attendi: "#schede:not([hidden])" },
];

/** Schermate che gli account di prova non raggiungono: restano dichiarate, mai saltate in silenzio. */
const NON_RAGGIUNGIBILI = [
  { percorso: "/area (consenso al primo accesso)", motivo: "tutti gli account di prova hanno già dato il consenso: il modulo si vede solo al primo accesso di una persona nuova" },
  { percorso: "/accesso (scelta della password)", motivo: "serve il codice monouso che arriva per email: senza codice la pagina mostra solo «caricamento» o «link scaduto»" },
];

/** Pagine da provare con i moduli accesi; una pagina che non si può provare va dichiarata, non saltata in silenzio. */
export function elencoPagine(moduliAccesi: string[]): { provate: Pagina[]; nonProvate: { percorso: string; motivo: string }[] } {
  const provate = [...SEMPRE];
  const nonProvate: { percorso: string; motivo: string }[] = [...NON_RAGGIUNGIBILI];
  if (moduliAccesi.includes("flappy")) provate.push({ percorso: "/gioco", accesso: "partecipante" });
  else nonProvate.push({ percorso: "/gioco", motivo: "modulo flappy spento: la pagina mostra solo «Gioco non disponibile»" });
  return { provate, nonProvate };
}

/** Eseguibile del Chromium «headless shell» di Playwright già presente nella cache (la versione più recente), o null. */
export function percorsoChromium(cacheDir: string): string | null {
  if (!existsSync(cacheDir)) return null;
  const versioni = readdirSync(cacheDir)
    .map((nome) => ({ nome, rev: /^chromium_headless_shell-(\d+)$/.exec(nome)?.[1] }))
    .filter((x): x is { nome: string; rev: string } => Boolean(x.rev))
    .sort((a, b) => Number(b.rev) - Number(a.rev));
  for (const { nome } of versioni) {
    const radice = join(cacheDir, nome);
    for (const sotto of readdirSync(radice).filter((s) => s.startsWith("chrome-headless-shell-"))) {
      const eseguibile = join(radice, sotto, "chrome-headless-shell");
      if (existsSync(eseguibile)) return eseguibile;
    }
  }
  return null;
}

/**
 * Chi o cosa esce dalla finestra a destra, o null se nulla esce. Vale per la pagina intera (barra di scorrimento orizzontale)
 * e per ogni elemento visibile che sfora: un `overflow-x: hidden` su un contenitore nasconde la barra ma taglia il contenuto.
 * Sono leciti: un elemento dentro un contenitore che scorre da solo (`overflow-x: auto|scroll`), uno fisso e una decorazione `aria-hidden`.
 */
export async function descriviOverflow(pagina: { evaluate: <T>(f: () => T) => Promise<T> }): Promise<string | null> {
  /* v8 ignore start -- questo corpo gira dentro Chromium, che la copertura di Node non vede: lo prova a11y.test.ts con un browser vero */
  return pagina.evaluate(() => {
    const larghezza = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > larghezza) return "la pagina è più larga della finestra (barra di scorrimento orizzontale)";
    for (const el of Array.from(document.body.querySelectorAll("*"))) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || r.right <= larghezza + 1) continue;
      const stile = getComputedStyle(el);
      if (stile.visibility === "hidden" || stile.display === "none" || stile.position === "fixed" || el.closest('[aria-hidden="true"]')) continue;   // le decorazioni (aria-hidden) possono volare fuori
      let sopra = el.parentElement, scorreDaSolo = false;
      while (sopra && sopra !== document.body) {
        const o = getComputedStyle(sopra).overflowX;
        if (o === "auto" || o === "scroll") { scorreDaSolo = true; break; }
        sopra = sopra.parentElement;
      }
      if (!scorreDaSolo) return `<${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}${typeof el.className === "string" && el.className ? "." + el.className.trim().split(/\s+/).join(".") : ""}> esce a destra dalla finestra di ${Math.round(r.right - larghezza)} px (contenuto tagliato): «${(el.textContent ?? "").trim().slice(0, 40)}»`;
    }
    return null;
  });
  /* v8 ignore stop */
}

/** Vero se qualcosa esce dalla finestra a destra (vedi descriviOverflow). */
export async function haOverflowOrizzontale(pagina: { evaluate: <T>(f: () => T) => Promise<T> }): Promise<boolean> {
  return (await descriviOverflow(pagina)) !== null;
}

/** Cosa scrivere se nella cache non c'è il Chromium: il comando usa il pacchetto che il progetto ha davvero e non scarica nulla da solo. */
export const messaggioSenzaChromium = (): string =>
  "Non trovo il Chromium di Playwright nella cache (ms-playwright). Non lo scarico da solo: chiedi a chi segue il progetto di lanciare " +
  "`npx playwright-core install chromium-headless-shell` e riprova.";
