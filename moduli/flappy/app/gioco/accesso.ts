// Regole di accesso al gioco e dati che il gioco eredita dall'area riservata. File puro: niente Firebase, niente DOM
// (si prova in app/test/accesso.test.ts). Lo usano l'area (scripts/area/flappyGioca.ts) e il modulo dati del gioco.

type Claims = Record<string, unknown>;

/** Ruoli del pannello che gestiscono il gioco (e giocano in classifica come gli altri). */
export const RUOLI_GESTIONE = ["dev", "comunicazione", "organizzatore"] as const;

/** Può giocare chi è nella lista degli iscritti e ha dato il consenso (gli stessi claim che aprono l'area). */
export const puoGiocare = (claims: Claims | null | undefined): boolean => claims?.iscritto === true && claims?.consenso === true;

/** Può gestire il gioco chi ha almeno un ruolo del pannello. */
export const puoGestire = (claims: Claims | null | undefined): boolean => RUOLI_GESTIONE.some((r) => claims?.[r] === true);

/** Lingua che il gioco prende dall'area: solo se chi gioca non l'ha mai scelta dentro il gioco. Restituisce `null` se non c'è nulla da impostare. */
export const linguaEreditata = (linguaNelGioco: string | null, linguaNellArea: string | null): "it" | "en" | null => {
  if (linguaNelGioco !== null) return null;
  return linguaNellArea === "it" || linguaNellArea === "en" ? linguaNellArea : null;
};

/** Passa dall'area (la pagina che ha già fatto l'accesso) al gioco aperto a tutto schermo dentro di essa. */
export type PonteArea = {
  uid: string;
  isAdmin: boolean;
  /** carica il modulo dati già usato dall'area: stesse istanze di Firebase, niente SDK da scaricare di nuovo nel gioco */
  dati: () => Promise<typeof import("./dati/datiGioco")>;
};
